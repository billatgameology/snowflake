import re
import site
import sys

sys.path.append(site.getusersitepackages())
import pymupdf  # noqa: E402

sys.stdout.reconfigure(encoding="utf-8")
pdf = sys.argv[1]
patterns = [re.compile(p, re.IGNORECASE) for p in sys.argv[2:]]
doc = pymupdf.open(pdf)
for index in range(doc.page_count):
    text = doc[index].get_text()
    flat = " ".join(text.split())
    for pattern in patterns:
        for match in pattern.finditer(flat):
            start = max(0, match.start() - 220)
            end = min(len(flat), match.end() + 220)
            print(f"[PDF p.{index + 1}] /{pattern.pattern}/ ... {flat[start:end]} ...")
