"""Select the completed November 22 analysis files after both scientific owners release them."""
import hashlib
import json
from pathlib import Path


def freeze_review(doc, destination, root):
    from archives import digest, read, require, save

    # These names identify the released readout. A later campaign or newer snapshot has no authority here.
    tag = "20261126T214021Z"
    selector = doc["terminalReviewSelector"]
    out = root/selector["rootRelativeToRepo"]
    review = out/selector["base"]
    forecast_dir = review/"preterminal-forecasts"
    transfer = review/"transfer-analysis"
    closure = review/"closure-mechanism"
    opening = review/"opening-prediction"
    snapshot = transfer/f"snapshot-{tag}.json"
    snapshot_hash = digest(snapshot)
    roster = read(root/"evidence/hil-transfer-2026-11-22/registered-roster.json")
    ids = {row["id"] for row in roster["rows"]}
    require(read(snapshot)["newRows"] == {"size-endpoint": len(ids)} and len(ids) == 180, "Released terminal snapshot")
    science_receipt = transfer/f"terminal-receipt-{tag}.json"
    for item in read(science_receipt)["files"]:
        path = root/item["path"]
        require(path.stat().st_size == item["bytes"] and digest(path) == item["sha256"], path)
    selection = forecast_dir/"selection.json"
    targets = {r["id"] for r in read(selection)["targets"]}
    score_path = forecast_dir/f"score-{tag}.json"
    scores = read(score_path)
    require(scores["snapshotSha256"] == snapshot_hash and scores["selectionSha256"] == digest(selection)
            and not scores["awaiting"] and len(scores["rows"]) == len(targets) == 17
            and {row["id"] for row in scores["rows"]} == targets, "Forecast identity or eligibility")
    for row in scores["rows"]:
        path = forecast_dir/(row["id"]+".json")
        require(digest(path) == row["forecastSha256"] and "openAtSize" in row and "openAt20" in row, path)
    elapsed_dir = opening/"elapsed-terminal"
    elapsed = read(elapsed_dir/"scores.json")
    require(elapsed["inputs"].get(str(snapshot)) == snapshot_hash and
            set(elapsed["reports"]["transfer"]["horizons"]) == {"5", "10", "20"}, "Elapsed horizons or source")
    require({r["id"] for r in read(elapsed_dir/"rows.json")["transfer"]} == ids, "Elapsed rows")
    require({r["id"] for r in read(opening/"nov22-terminal180.json")["rows"]} == ids, "Terminal size rows")
    require(read(closure/f"summary-snapshot-{tag}.json")["groups"]["transfer"]["rows"] == 180, "Closure rows")

    required = {
        "review.md", "terminal-review.md", "physical-comparison.md", "portfolio-review.md", "fine-review.md",
        "fine-front-race.json", "fine-switch-witness.json", "cold-transfer/findings.md", "prereg/registered-roster.json",
        "figure/one-layer-closure.png", "figure/warm-growth-review.png", "figure/provenance.json",
        "figure/one-layer-closure-provenance.json", "figure/plot-closure.py", "figure/plot.py",
        "preterminal-forecasts/issue.mjs", "preterminal-forecasts/score.py", "preterminal-forecasts/selection.json",
        "opening-prediction/nov22-terminal180.json", "opening-prediction/nov22-frozen144.json",
        "opening-prediction/elapsed/scores.json", "opening-prediction/elapsed/rows.json",
        "opening-prediction/elapsed-terminal/elapsed.py", "opening-prediction/elapsed-terminal/scores.json",
        "opening-prediction/elapsed-terminal/rows.json",
    }
    for path in (science_receipt, score_path, *(forecast_dir/(id_+".json") for id_ in targets)):
        required.add(path.relative_to(review).as_posix())
    for f in read(science_receipt)["files"]:
        path = root/f["path"]
        if path.is_relative_to(review):
            required.add(path.relative_to(review).as_posix())
    dirs = selector["recursiveScientificSubdirectories"]
    actual_dirs = {p.name for p in review.iterdir() if p.is_dir()}
    require(actual_dirs <= set(dirs) | {"nas-prep","__pycache__"}, "New scientific directory requires named selection")
    candidates = [p for p in review.iterdir() if p.is_file() and p.suffix in selector["regularFilesAtBase"]]
    for name in dirs:
        department = review/name
        require(department.is_dir() and not department.is_symlink() and not department.is_junction(), department)
        candidates.extend(p for p in department.rglob("*") if p.is_file() and "__pycache__" not in p.parts and p.suffix != ".pyc")
    require(required <= {p.relative_to(review).as_posix() for p in candidates}, f"Missing {required - {p.relative_to(review).as_posix() for p in candidates}}")
    files=[]
    for path in sorted(candidates, key=lambda p: p.relative_to(out).as_posix()):
        require(not path.is_symlink() and not path.is_junction() and not path.is_relative_to(review/"nas-prep"), path)
        files.append({"path": path.relative_to(out).as_posix(), "bytes": path.stat().st_size, "sha256": digest(path)})
    source_path=destination.with_name(destination.name.replace("-terminal-files.json","-sources.json"))
    record={"collection":doc["collection"], "label":selector["label"], "sourceSelectionSha256":digest(source_path),
            "snapshot":snapshot.relative_to(out).as_posix(), "snapshotSha256":snapshot_hash,
            "terminalDispositions":read(snapshot)["newRows"], "forecastRows":len(targets), "elapsedSeconds":[5,10,20],
            "scienceReceipt":science_receipt.relative_to(out).as_posix(), "scienceReceiptSha256":digest(science_receipt),
            "requiredScientificFiles":sorted(required), "fileCount":len(files), "totalBytes":sum(f["bytes"] for f in files),
            "files":files}
    save(destination, record)
    print(f"Froze {len(files)} files, {record['totalBytes']} bytes, {digest(destination)}",flush=True)
