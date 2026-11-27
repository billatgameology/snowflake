"""Pack or verify the four external-evidence collections in the November 26 plan."""
import hashlib
import importlib.util
import json
import sys
import tarfile
import tempfile
from pathlib import Path, PurePosixPath

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[3]
MANIFESTS = ROOT / "docs/nas-assets/manifests"
TRANSFER = "hil-transfer@2026-11-22"
IDENTITIES = {"hil-growth-dynamics@2026-10-21-v1", "hil-adventures@2026-11-12",
              "hil-onset-followup@2026-11-13", TRANSFER, "hil-front-forecast@2026-11-26"}


def require(condition, message):
    if not condition:
        raise ValueError(str(message))


def read(path):
    return json.loads(path.read_bytes())


def save(path, value):
    data = (json.dumps(value, indent=2) + "\n").encode()
    if path.is_file():
        require(path.read_bytes() == data, f"Existing record differs: {path}")
    else:
        with path.open("xb") as stream:
            stream.write(data)


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def load_packer():
    location = MANIFESTS / "hil-exploration/2026-11-18-pack.py"
    spec = importlib.util.spec_from_file_location("nov18_pack", location)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def verify_group(payload, source, pinned=None):
    label = source["label"]
    index = payload / f"{label}-archive.json"
    if pinned:
        require(digest(index) == pinned["memberIndexSha256"], index)
    record = read(index)
    require(record["label"] == label and record["source"] == source, label)
    require(record["archive"] == f"{label}-output.tar.gz", label)
    archive = payload / record["archive"]
    require(archive.stat().st_size == record["archiveBytes"] and digest(archive) == record["archiveSha256"], archive)
    if pinned:
        require(record["archiveSha256"] == pinned["archiveSha256"], archive)
    entries = record["inventory"]["entries"]
    expected = {entry["path"]: entry for entry in entries}
    require(len(expected) == len(entries), f"Duplicate index member in {index}")
    seen = set()
    count = total = 0
    with tarfile.open(archive, "r|gz") as packed:
        for member in packed:
            name = member.name.rstrip("/")
            portable = PurePosixPath(name)
            require(name not in seen and name in expected and not portable.is_absolute()
                    and ".." not in portable.parts and "\\" not in name, (label, name))
            entry = expected[name]
            seen.add(name)
            if entry["kind"] == "directory":
                require(member.isdir(), name)
            else:
                require(entry["kind"] == "file" and member.isfile() and member.size == entry["bytes"], name)
                with packed.extractfile(member) as stream:
                    require(hashlib.file_digest(stream, "sha256").hexdigest() == entry["sha256"], name)
                count += 1
                total += member.size
    require(seen == expected.keys() and count == record["inventory"]["files"] and total == record["inventory"]["bytes"], label)
    return {"label": label, "files": count, "bytes": total, "archiveSha256": record["archiveSha256"],
            "memberIndexSha256": digest(index), "allMembersMatch": True}


def check_transfer_stopped():
    roster = read(ROOT/"evidence/hil-transfer-2026-11-22/registered-roster.json")
    out = ROOT/"out"
    ids = {row["id"] for row in roster["rows"]}
    require(len(ids) == 180 and ids == {row.name for row in (out/"hil-transfer-nov22/rows").iterdir() if row.is_dir()}, "Transfer roster")
    require(all((out/"hil-transfer-nov22/rows"/row/"exit.json").is_file() for row in ids), "Transfer exits missing")
    exit_record = read(out/"hil-transfer-nov22-controls/campaign-launch-20261122T130048856-exit.json")
    require(exit_record["exitCode"] == 0 and exit_record["finishedUtc"], "Transfer coordinator exit")


def check_replay_inputs(doc):
    group = next(g for g in doc["sources"] if g["label"] == doc["frozenReplayInputs"]["label"])
    base = Path(group["root"])
    bound = {entry["path"]: entry for entry in doc["frozenReplayInputs"]["members"]}
    present = {p.relative_to(base).as_posix(): p for p in (base/"replay-inputs").rglob("*") if p.is_file()}
    require(bound.keys() == present.keys(), "Frozen replay membership")
    for name, path in present.items():
        require(path.stat().st_size == bound[name]["bytes"] and digest(path) == bound[name]["sha256"], name)


def main(identity, mode, *args):
    require(identity in IDENTITIES, "Unregistered collection")
    require(sys.flags.optimize == 0, "Use ordinary Python for inherited pack checks")
    id_, version = identity.split("@")
    source_path = MANIFESTS/id_/f"{version}-sources.json"
    doc = read(source_path)
    require(doc["collection"] == identity, identity)
    op = ROOT/"out"/f"nas-save-{id_}-{version}"
    payload = op/"payload"
    sources = doc["sources"]
    frozen = MANIFESTS/id_/f"{version}-terminal-files.json"
    if mode == "freeze-review":
        require(identity == TRANSFER and not args, mode)
        from terminal_review import freeze_review
        check_transfer_stopped()
        freeze_review(doc, frozen, ROOT)
        return
    if identity == TRANSFER and mode != "pack-base":
        require(frozen.is_file(), "Missing terminal review freeze")
        record = read(frozen)
        require(record["collection"] == TRANSFER and record["sourceSelectionSha256"] == digest(source_path), frozen)
        sources = [dict(s, include=[f["path"] for f in record["files"]]) if
                   s["label"] == "tr22-phase-review" else s for s in sources]
    if mode in ("pack", "pack-base"):
        require(identity == TRANSFER and not args, mode)
        check_transfer_stopped()
        check_replay_inputs(doc)
        payload.mkdir(parents=True, exist_ok=True)
        packer = load_packer()
        if mode == "pack-base":
            sources = [s for s in sources if s["label"] != "tr22-phase-review"]
        for source in sources:
            label = source["label"]
            if label == "tr22-phase-review":
                for entry in record["files"]:
                    path = Path(source["root"])/entry["path"]
                    require(path.stat().st_size == entry["bytes"] and digest(path) == entry["sha256"], path)
            names = [f"{label}-archive.json", f"{label}-output.tar.gz"]
            if any((payload/name).exists() for name in names):
                require(all((payload/name).is_file() for name in names), f"Partial staged group requires inspection: {label}")
                result = verify_group(payload, source)
            else:
                with tempfile.TemporaryDirectory(prefix=f"pack-{label}-", dir=op) as working:
                    packer.PAYLOAD = Path(working)
                    result = packer.pack(source)
                    for name in names:
                        (Path(working)/name).rename(payload/name)
            print(json.dumps(result), flush=True)
        return
    require(mode in ("check-staged", "verify-restored", "verify"), mode)
    if mode == "check-staged":
        require(identity != TRANSFER and not args, mode)
        directory = payload
    elif mode == "verify-restored":
        require(not args, mode)
        directory = ROOT/"out/restores"/f"{id_}-{version}"
    else:
        require(len(args) == 1, "verify requires a recovered payload directory")
        directory = Path(args[0]).resolve()
    names = {f'{s["label"]}{suffix}' for s in sources for suffix in ("-archive.json", "-output.tar.gz")}
    require(names == {p.name for p in directory.iterdir()}, "Unexpected payload membership")
    pins = {g["label"]: g for g in doc.get("registeredStagedGroups", [])}
    results = [verify_group(directory, s, pins.get(s["label"])) for s in sources]
    result = {"identity": identity, "restoredPayload" if mode != "check-staged" else "stagedPayload": str(directory),
              "archives": results, "files": sum(g["files"] for g in results), "bytes": sum(g["bytes"] for g in results)}
    if mode != "verify":
        out = op / ("restored-members.json" if mode == "verify-restored" else "staged-members.json")
        save(out, result)
    print(json.dumps(result, indent=2), flush=True)


if __name__ == "__main__":
    main(*sys.argv[1:])
