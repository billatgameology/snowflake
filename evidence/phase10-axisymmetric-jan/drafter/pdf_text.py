import site
import sys

sys.path.append(site.getusersitepackages())
import pymupdf  # noqa: E402

sys.stdout.reconfigure(encoding="utf-8")
pdf = sys.argv[1]
pages = [int(p) for p in sys.argv[2:]]
doc = pymupdf.open(pdf)
print(f"pages in file: {doc.page_count}")
for page in pages:
    text = doc[page - 1].get_text()
    print(f"===== PDF page {page} =====")
    print(text)
