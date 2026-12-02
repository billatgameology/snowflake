import sys, site
sys.path.append(site.getusersitepackages())
import pymupdf
d = pymupdf.open(sys.argv[1])
out = sys.argv[2]
for p in sys.argv[3:]:
    pg = d[int(p) - 1]
    r = pg.rect
    clip = pymupdf.Rect(r.x0, r.y0 + r.height * 0.45, r.x0 + r.width * 0.55, r.y0 + r.height * 0.75)
    pg.get_pixmap(dpi=170, clip=clip).save(f"{out}/p{p}.png")
