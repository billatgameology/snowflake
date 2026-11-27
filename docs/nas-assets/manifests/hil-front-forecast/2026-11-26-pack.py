"""Terminal source freeze, pack and receipt logging only for hil-front-forecast@2026-11-26."""
from datetime import datetime, timezone
from pathlib import Path
import hashlib
import importlib.util
import json
import re
import subprocess
import sys
import tempfile

sys.dont_write_bytecode = True
ROOT = Path(subprocess.check_output(["git", "rev-parse", "--show-toplevel"], text=True).strip())
OUT = ROOT / "out"
ID = "hil-front-forecast@2026-11-26"
PREFIX = "hil-front-forecast-nov26"
OP = OUT / "nas-save-hil-front-forecast-2026-11-26"
DEST = "out/restores/hil-front-forecast-2026-11-26"
BASE = "docs/nas-assets/manifests/hil-front-forecast/2026-11-26"
ARCH = "docs/nas-assets/phase10-nov26/archives.py"
TRANSACTION = "docs/nas-assets/phase10-nov26/preserve.mjs"
CAMPAIGN = OUT/PREFIX
CONTROL = OUT/(PREFIX+"-controls")
VERIFY = OUT/(PREFIX+"-verification")
SCIENCE = CONTROL/"science"
REGISTRATION = ROOT/"evidence/hil-front-forecast-2026-11-26"
ROSTER = REGISTRATION/"registered-roster.json"
WITNESSES = ["closure-witness", "stage-witness-aR7VI7"]
REVIEW_REQUIRED = ["forecast-integrator.md", "forecast-integrator-readout.json", "forecast-integrator-readout.mjs",
                   "attachment-order-matrix.png","attachment-order-matrix-sources.json","plot-attachment-matrix.py",
                   "cutoff-race-margins.json","cutoff-race-margins.md","reconstruct-race.mjs",
                   "trace-after-axial.py","after-axial-branch.json"]
TERMINAL = {"size-target","other-terminal","ended-without-committed-generation"}


def check(value, diagnosis):
    if not value:
        raise ValueError(str(diagnosis))


def read(path):
    return json.loads(path.read_bytes())


def digest(path):
    with path.open("rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def put(path, obj):
    data = (json.dumps(obj, indent=2)+"\n").encode()
    if path.exists():
        check(data == path.read_bytes(), f"Different existing file {path}")
    else:
        with path.open("xb") as f:
            f.write(data)


def direct_file_names(directory):
    return sorted(p.name for p in directory.iterdir() if p.is_file())


def inventory_summary(label, base, names):
    paths = []
    for name in names:
        path = base/name
        check(path.is_file(), path)
        paths.append({"path":name, "bytes":path.stat().st_size, "sha256":digest(path)})
    return {"label":label, "files":paths}


def freeze(grade_name, report_name, destination):
    check(Path(grade_name).name == grade_name and re.fullmatch(r"grade-\d{8}T\d{6}Z\.json",grade_name), "Give the dated final grade basename")
    check(Path(report_name).name == report_name and report_name.endswith(".md"), "Give the released terminal science report basename")
    roster = read(ROSTER)
    ids = {r["row"]["id"] for r in roster["rows"]}
    check(len(ids) == 13 and ids == {p.name for p in (CAMPAIGN/"rows").iterdir() if p.is_dir()},"Registered 13")
    check(all((CAMPAIGN/"rows"/id_/"exit.json").is_file() for id_ in ids), "Not all 13 workers have terminal exit records")
    check(not (CAMPAIGN/"campaign-owner.json").exists(), "Coordinator lease is still present")
    invocations = sorted(CONTROL.glob("campaign-*-invocation.json"))
    check(invocations and all(p.with_name(p.name.replace("-invocation.json","-exit.json")).is_file() for p in invocations),
          "An operational attempt still requires closure or explicit reconciliation before freeze")
    grade_file, report = CONTROL/grade_name, SCIENCE/report_name
    grade = read(grade_file)
    check(grade["rosterRows"] == 13 and len(grade["rows"])==13 and {r["id"] for r in grade["rows"]} == ids,
          "Final grade/registered identities")
    check(all(r["status"] in TERMINAL for r in grade["rows"]), "Incomplete scientific grade")
    for r in grade["rows"]:
        row_dir = CAMPAIGN/"rows"/r["id"]
        exit_ = read(row_dir/"exit.json")
        check(exit_["rowId"]==r["id"],r["id"])
        if r["source"] is not None:
            current=read(row_dir/"resume/latest.json")["current"]
            manifest=row_dir/"resume"/current["directory"]/"manifest.json"
            check(digest(manifest)==current["manifestSha256"]==r["source"]["manifestSha256"],"Grade cites a different final checkpoint: "+r["id"])
            check(read(manifest)["eventPrefix"]==r["source"]["eventPrefix"],"Grade cites a different event prefix: "+r["id"])
        if r["block"]=="A":
            check(digest(row_dir/"forecast/receipt.json")==r["forecast"]["receiptSha256"],"Missing one of the nine issued forecasts: "+r["id"])
        if r["status"]=="size-target":
            result=read(row_dir/"result.json")
            check(exit_["exitCode"]==0 and result["rowId"]==r["id"] and result["stopReason"]=="size-target" and result["admissible"],r["id"])
    check(any(CAMPAIGN.glob("*-complete.json")), "Missing coordinator completion")
    check(grade["graderSha256"]==digest(REGISTRATION/"grade.mjs"),"Final grader source")
    check(report.is_file() and report.stat().st_size>0, "Missing released terminal report")
    check(all((SCIENCE/n).is_file() for n in REVIEW_REQUIRED), "Existing scientific inputs or standalone figure files missing")
    figure=read(SCIENCE/"attachment-order-matrix-sources.json")
    check(digest(SCIENCE/figure["figure"])==figure["imageSha256"] and digest(SCIENCE/"plot-attachment-matrix.py")==figure["recipeSha256"],"Figure or recipe changed")
    for rel,h in figure["sourceFiles"].items():
        check(digest(ROOT/rel)==h,rel)
    check((VERIFY/"closure-witness-receipt.json").is_file() and (VERIFY/WITNESSES[1]/"verification.json").is_file(), "Release witnesses")
    check((VERIFY/"release-review.json").is_file() and any(VERIFY.glob("full-test-*.exit.json")),"Missing release receipts")
    # Review new subdirectories explicitly so dependency installs or operation archives cannot quietly enter a science owner.
    check({p.name for p in CONTROL.iterdir() if p.is_dir()}=={"science"},"New control subdirectory needs classification")
    check({p.name for p in VERIFY.iterdir() if p.is_dir()}<=set(WITNESSES+["recovery-draft","__pycache__"]),"New verification subdirectory needs classification")
    check(not any(p.is_dir() for p in SCIENCE.iterdir() if p.name!="__pycache__"),"New scientific subdirectory needs classification")
    control_files=direct_file_names(CONTROL)
    science_files=direct_file_names(SCIENCE)
    qa_files=direct_file_names(VERIFY)
    groups=[{"label":"fw26-campaign","root":str(OUT),"include":[PREFIX]},
            {"label":"fw26-controls","root":str(CONTROL),"include":control_files},
            {"label":"fw26-science","root":str(SCIENCE),"include":science_files},
            {"label":"fw26-verification","root":str(VERIFY),"include":sorted(qa_files+WITNESSES)}]
    parent_owners={"adv12":"hil-adventures@2026-11-12","on13":"hil-onset-followup@2026-11-13","ex18":"hil-exploration@2026-11-18","tr22":"hil-transfer@2026-11-22"}
    producer=read(CAMPAIGN/"campaign.json")["gitHead"]
    sources={"collection":ID,"inputProducer":producer,"sources":groups,"originalsRetained":True,
             "registeredRosterSha256":digest(ROSTER),"standaloneScienceReport":report_name,
             "terminalGrade":grade_name,"parentControlOwners":parent_owners,
             "terminalDispositions":[{"id":r["id"],"status":r["status"],"stopReason":r["stopReason"],
                  "exitSha256":digest(CAMPAIGN/"rows"/r["id"]/"exit.json")} for r in grade["rows"]],
             "frozenSupport":[inventory_summary("fw26-controls",CONTROL,control_files),
                              inventory_summary("fw26-science",SCIENCE,science_files),
                              inventory_summary("fw26-verification",VERIFY,qa_files)]}
    put(destination,sources)
    print("Terminal selector",destination,digest(destination),flush=True)


def pack():
    check(Path(__file__).resolve()==ROOT/(BASE+"-pack.py"),"Install and commit this bounded recipe before packing")
    record=ROOT/(BASE+"-sources.json")
    require_committed=["git","diff","--quiet","HEAD","--",str(record.relative_to(ROOT)),BASE+"-pack.py",ARCH,TRANSACTION]
    subprocess.run(require_committed,cwd=ROOT,check=True)
    subprocess.run(["git","ls-files","--error-unmatch",str(record.relative_to(ROOT))],cwd=ROOT,stdout=subprocess.DEVNULL,check=True)
    source=read(record)
    # Repeat the terminal proof and compare the selected science/operation hashes immediately before packing.
    freeze(source["terminalGrade"],source["standaloneScienceReport"],record)
    spec=importlib.util.spec_from_file_location("archive_common",ROOT/ARCH)
    shared=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(shared)
    packer=shared.load_packer()
    payload=OP/"payload"
    payload.mkdir(parents=True,exist_ok=True)
    for group in source["sources"]:
        label=group["label"]
        names=[label+"-archive.json",label+"-output.tar.gz"]
        if any((payload/n).exists() for n in names):
            check(all((payload/n).is_file() for n in names),"Partial stage requires exact inspection: "+label)
            result=shared.verify_group(payload,group)
        else:
            with tempfile.TemporaryDirectory(dir=OP,prefix="work-"+label+"-") as tmp:
                packer.PAYLOAD=Path(tmp)
                result=packer.pack(group)
                for n in names:
                    (Path(tmp)/n).rename(payload/n)
        print(json.dumps(result),flush=True)
    # Compare released science/operation files once more after the local archives close.
    freeze(source["terminalGrade"],source["standaloneScienceReport"],record)


def step(name):
    bound_recipe=BASE+"-pack.py"
    command={"pack":["python",bound_recipe,"pack"],
       "check-staged":["python",ARCH,ID,"check-staged"],"verify-restored":["python",ARCH,ID,"verify-restored"],
       "full-catalogue":["npm.cmd","run","assets:verify","--","--collection",ID,"--full"],
       "catalogue-restored":["npm.cmd","run","assets:verify-restored","--","--collection",ID,"--from",DEST]}
    for action in ("prepare","publish","restore","register","seal"):
        command[action]=["node",TRANSACTION,ID,action]
    check(name in command,"Unknown bounded step")
    check(Path(__file__).resolve()==ROOT/bound_recipe,"Use installed, committed recipe")
    OP.mkdir(exist_ok=True)
    started=datetime.now(timezone.utc)
    log=OP/(started.strftime("%Y%m%dT%H%M%S%fZ")+"-"+name+".log")
    args=command[name]
    scripts=[ROOT/s for s in args if s.endswith((".py",".mjs"))]
    if name=="pack":
        scripts.extend([ROOT/ARCH,ROOT/"docs/nas-assets/manifests/hil-exploration/2026-11-18-pack.py"])
    hashes={p.relative_to(ROOT).as_posix():digest(p) for p in scripts}
    with log.open("xb") as f: code=subprocess.run(args,cwd=ROOT,stdout=f,stderr=subprocess.STDOUT).returncode
    put(log.with_suffix(".json"),{"identity":ID,"action":name,"command":args,"startedUtc":started.isoformat(),
        "finishedUtc":datetime.now(timezone.utc).isoformat(),"exitCode":code,"log":log.relative_to(ROOT).as_posix(),
        "logSha256":digest(log),"executedRecipeSha256":hashes})
    print(name,code,log,flush=True)
    check(code==0,"Stop and inspect the step receipt")


if __name__ == "__main__":
    args=sys.argv[1:]
    if args and args[0]=="freeze" and len(args)==4:
        freeze(args[1],args[2],Path(args[3]))
    elif args==["pack"]: pack()
    elif len(args)==2 and args[0]=="step": step(args[1])
    else: raise SystemExit("Use freeze <grade basename> <released report basename> <source JSON path>, pack, or step <name>.")
