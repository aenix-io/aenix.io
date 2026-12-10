"""Build the /brand/ downloads: logo files (SVG, PNG, EPS), the PDF guide
and the logo pack ZIP, into static/downloads/brand/.

    python3 scripts/generate-brand-assets.py [SPREADS_DIR]

Needs rsvg-convert (brew install librsvg) and Pillow. SPREADS_DIR holds the
brand book spreads for the PDF guide as 1920x1080 PNGs named in page order
(01.png, 02.png, ...), exported from Figma "Ænix & Cozystack — Brand books
2026" (5SUH03ABzrRM4pkWLEcjOs, page 2:2): cover 6:3, 7:71, 7:107, 7:140,
7:187, 7:231, 7:335, 8:167, 8:248, 9:273, 10:249. Without it the existing
PDF is kept and only the logo files and the ZIP are rebuilt.
"""
import glob
import os
import subprocess
import sys
import zipfile

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "static", "downloads", "brand")
SPREADS = sys.argv[1] if len(sys.argv) > 1 else None
os.makedirs(OUT, exist_ok=True)

# Artwork: the wordmark path is the one in themes/aenix-v2/layouts/partials/v2/logo.html
# (= static/images/logo-full.svg); the Æ mark is static/favicon.svg.
WORDMARK = (
    "M213.445 188.426H198.415V143.066H213.445V188.426ZM135.87 112V112.182L142.146 118.693L135.87 125.207V125.389H93.0537L96.8252 142.786H135.763V156.282H99.7754L103.824 174.864H135.87V188.253H91.5195L91.4893 188.109L87.9688 171.783H54.7891L45.1006 188.163L45.0479 188.253H27L27.1748 187.974L74.8643 112.085L74.918 112H135.87ZM235.407 142.736L245 154.886L254.519 142.736L254.573 142.667H271.461L271.216 142.965L253.206 164.757L272.521 187.954L272.768 188.252H255.787L255.732 188.184L244.926 174.675L234.194 188.184L234.14 188.252H217.252L217.499 187.954L236.727 164.764L218.712 142.965L218.465 142.667H235.353L235.407 142.736ZM173.044 141.833C176.852 141.833 179.999 142.541 182.474 143.971C184.951 145.34 186.805 147.456 188.039 150.307C189.272 153.095 189.884 156.646 189.884 160.951V188.251H174.98V161.595C174.98 159.525 174.693 157.868 174.13 156.613L174.126 156.604C173.626 155.29 172.85 154.379 171.807 153.852L171.801 153.849L171.796 153.845C170.805 153.254 169.523 152.952 167.94 152.952C165.912 152.952 164.146 153.375 162.637 154.216L162.635 154.217C161.191 154.996 160.06 156.134 159.241 157.637C158.423 159.138 158.012 160.885 158.012 162.882V188.251H143.108V142.752H157.724V148.953C159.089 147.042 160.829 145.503 162.941 144.338C165.924 142.667 169.293 141.833 173.044 141.833ZM62.6602 158.395H85.0879L79.0703 130.707L62.6602 158.395ZM214.025 134.724H197.835V121.438H214.025V134.724Z"
)
WORDMARK_BOX = (27, 112, 245.768, 76.426)   # tight bounds of the path
MARK = (
    "M57.5879 0V0.0957031L60.9072 3.54004L57.5879 6.98535V7.08203H34.9395L36.9346 16.2842H57.5303V23.4238H38.4951L40.6367 33.252H57.5879V40.334H34.1279L34.1123 40.2588L32.25 31.6221H14.6992L9.57422 40.2871L9.54688 40.334H0L0.0927734 40.1865L25.3184 0.0449219L25.3467 0H57.5879ZM18.8633 24.541H30.7266L27.543 9.89453L18.8633 24.541Z"
)
MARK_BOX = (0, 0, 60.9072, 40.334)

# Brand book 12 · Colour versions / 17 · Gradients: logo gradient
# #00A3FF → #00CCFF, left to right; Æ mark fill #009DFF (favicon.svg).
GRADIENT = (
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="0" '
    'gradientUnits="objectBoundingBox"><stop offset="0" stop-color="#00A3FF"/>'
    '<stop offset="1" stop-color="#00CCFF"/></linearGradient></defs>'
)
FILLS = {
    "cyan-gradient": ("url(#g)", GRADIENT),
    "cyan": ("#009DFF", ""),
    "white": ("#FFFFFF", ""),
    "black": ("#000000", ""),
}


def svg(path, box, fill, defs, title):
    x, y, w, h = box
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w:g}" height="{h:g}" '
        f'viewBox="{x:g} {y:g} {w:g} {h:g}" role="img"><title>{title}</title>'
        f'{defs}<path d="{path}" fill="{fill}"/></svg>\n'
    )


def write_all(name, text, png_width):
    base = os.path.join(OUT, name)
    with open(base + ".svg", "w") as f:
        f.write(text)
    subprocess.run(["rsvg-convert", "-w", str(png_width), "-o", base + ".png", base + ".svg"], check=True)
    subprocess.run(["rsvg-convert", "-f", "eps", "-o", base + ".eps", base + ".svg"], check=True)


files = []
for key, (fill, defs) in FILLS.items():
    name = f"aenix-logo-{key}"
    write_all(name, svg(WORDMARK, WORDMARK_BOX, fill, defs, "Ænix"), 2400)
    files.append(name)
for key in ("cyan", "white", "black"):
    fill, defs = FILLS[key]
    name = f"aenix-mark-{key}"
    write_all(name, svg(MARK, MARK_BOX, fill, defs, "Ænix mark"), 1200)
    files.append(name)

# Gradient tile (brand book 10 · Logo family, Figma 7:133), exported as SVG from Figma.
TILE = open(os.path.join(HERE, "brand-assets", "tile.svg")).read()
TILE = TILE.replace("<svg ", '<svg role="img" ', 1).replace('fill="none" xmlns', 'xmlns', 1)
write_all("aenix-avatar", TILE, 1024)
files.append("aenix-avatar")

# PDF guide: logo, colour and type spreads of the company brand book
# (Figma 5SUH03ABzrRM4pkWLEcjOs, page 2:2), 1920×1080 each.
pdf = os.path.join(OUT, "aenix-logo-guide.pdf")
if SPREADS:
    spreads = sorted(glob.glob(os.path.join(SPREADS, "*.png")))
    pages = [Image.open(p).convert("RGB") for p in spreads]
    pages[0].save(pdf, save_all=True, append_images=pages[1:], resolution=144, quality=88,
                  title="Ænix logo usage guide", author="Ænix",
                  subject="Logo, colour and typeface rules from the Ænix brand book 2026")

# One ZIP with every logo file and the guide.
zpath = os.path.join(OUT, "aenix-logo-pack.zip")
with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as z:
    for name in files:
        for ext in ("svg", "png", "eps"):
            z.write(os.path.join(OUT, f"{name}.{ext}"), f"aenix-logo-pack/{ext}/{name}.{ext}")
    z.write(pdf, "aenix-logo-pack/aenix-logo-guide.pdf")

for f in sorted(os.listdir(OUT)):
    print(f"{os.path.getsize(os.path.join(OUT, f)):>9}  {f}")
