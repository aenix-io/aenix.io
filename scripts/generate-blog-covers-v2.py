#!/usr/bin/env python3
"""Blog covers in the brand card template, 1200x630, one per post.

The blog redesign (Figma "02 · Blog") draws every post cover from the same
template as the site's OG cards, so this script does not draw anything itself:
it feeds scripts/lib/og_card.py (the template generate-og-cards.py uses) with

  eyebrow  the post's primary topic, as its label (primary_topic: ai-gpu -> "AI & GPU")
  title    cover_title, falling back to title
  footer   "aenix.io · built on Cozystack (CNCF)"

and writes the result next to the post as a page-bundle resource:
content/blog/YYYY/MM/<slug>/cover.jpg. Hugo makes the 400/800/1200 renditions
from it. The same dark artwork is used in light and dark mode.

Format: JPEG, quality 90, no chroma subsampling (4:4:4), progressive. About
55-75 KB a cover, where the lossless PNG is 155-180 KB. Keeping the colour at
full resolution keeps the cyan eyebrow and the title edges clean on the dark
background, and the master stays good enough for Hugo to re-encode the smaller
renditions from it. Pass an --out path ending in .png to get a PNG instead.

Determinism: og_card loads Inter from Google Fonts and falls back to an Inter
installed on the machine, so its output depends on the network and the fonts
the machine has. Covers pin the template to the Inter files the site ships
(static/fonts/inter-var-*.woff2); same front matter + same Chrome version ->
byte-identical file. A cover whose bytes did not change is not rewritten.

Posts without primary_topic are skipped and listed. Nothing in the posts is
edited; the template does not read or change cover_image.

Run: python3 scripts/generate-blog-covers-v2.py                     # every EN post with primary_topic
     python3 scripts/generate-blog-covers-v2.py --dry-run           # what would be drawn, and what is skipped
     python3 scripts/generate-blog-covers-v2.py --only content/blog/2026/11/<slug> [--only ...]
     python3 scripts/generate-blog-covers-v2.py --only <post> --topic migration --out /tmp/x.jpg
                                                 # try a post that has no primary_topic yet, write elsewhere
     python3 scripts/generate-blog-covers-v2.py --series paleocomputing --title "Paleocomputing" \\
            --topic open-source-research --out content/blog/series/paleocomputing/cover.jpg
Requires: Pillow, and Google Chrome / Chromium (on PATH, the macOS app, or CHROME=...).
"""
import argparse
import glob
import io
import os
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

sys.dont_write_bytecode = True  # imports must not leave __pycache__ in scripts/
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib"))
import og_card  # noqa: E402  the brand card template, shared with the OG cards

try:
    from PIL import Image, ImageFont
except ImportError:  # pragma: no cover
    raise SystemExit("Pillow is required: python3 -m pip install --user Pillow (or use a venv)")

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
CONTENT = os.path.join(ROOT, "content", "blog")
FONT_DIR = os.path.join(ROOT, "static", "fonts")
INTER_LATIN = os.path.join(FONT_DIR, "inter-var-latin.woff2")
COVER_NAME = "cover.jpg"

# primary_topic slug -> label. The labels are the blog's topic chips (spec §2.2).
TOPICS = {
    "migration": "Migration",
    "compliance-sovereignty": "Compliance & sovereignty",
    "ai-gpu": "AI & GPU",
    "virtual-machines": "Virtual machines",
    "networking-storage": "Networking & storage",
    "platform-operations": "Platform operations",
    "cloud-providers": "For cloud providers",
    "open-source-research": "Open source & research",
}

JPEG_OPTS = dict(quality=90, subsampling=0, optimize=True, progressive=True)
TITLE_BOX = 1040  # og_card: .title max-width, the card's inner width


# --- template --------------------------------------------------------------------------------------
def _pin_local_inter():
    """Use the Inter the site ships instead of Google Fonts or a system Inter (see the docstring)."""
    for f in ("inter-var-latin.woff2", "inter-var-latin-ext.woff2"):
        if not os.path.exists(os.path.join(FONT_DIR, f)):
            raise SystemExit(f"missing {os.path.relpath(os.path.join(FONT_DIR, f), ROOT)}")
    t = og_card.TEMPLATE
    t, links = re.subn(r'<link[^>]*fonts\.googleapis\.com[^>]*>\s*', "", t)
    t, fams = re.subn(r"'Inter',\s*'Inter Local'", "'Inter Local'", t)
    if not (links and fams):
        print("warning: og_card.TEMPLATE changed, could not pin Inter to static/fonts; "
              "covers may differ between machines", file=sys.stderr)
    og_card.TEMPLATE = t


_FONTS = {}


def title_lines(title):
    """(estimated lines, line clamp) for the title as og_card sets it.

    Measured with the shipped Inter at the size og_card picks, without kerning, so
    it errs on the long side. Used only to warn about titles the clamp would cut.
    """
    size, clamp = og_card.title_size(title)
    font = _FONTS.get(size)
    if font is None:
        font = ImageFont.truetype(INTER_LATIN, size)
        font.set_variation_by_axes([800])
        _FONTS[size] = font
    track = -0.02 * size  # letter-spacing: -.02em

    def width(s):
        return font.getlength(s) + track * len(s)

    lines, cur = 1, ""
    for word in title.split():
        trial = f"{cur} {word}" if cur else word
        if not cur or width(trial) <= TITLE_BOX:
            cur = trial
        else:
            lines, cur = lines + 1, word
    return lines, clamp


# --- front matter ----------------------------------------------------------------------------------
_ESCAPES = {"n": "\n", "t": "\t", '"': '"', "\\": "\\", "/": "/", "0": "\0", " ": " ", "_": " "}


def _unquote_double(body):
    out, i = [], 0
    while i < len(body):
        c = body[i]
        if c == "\\" and i + 1 < len(body):
            n = body[i + 1]
            if n in "uUx":
                k = {"x": 2, "u": 4, "U": 8}[n]
                out.append(chr(int(body[i + 2:i + 2 + k], 16)))
                i += 2 + k
                continue
            out.append(_ESCAPES.get(n, n))
            i += 2
            continue
        out.append(c)
        i += 1
    return "".join(out)


def _scalar(first, rest):
    """A top-level YAML scalar: plain, '...', "..." or a > / | block. Returns the string."""
    v = first.strip()
    if v[:1] in (">", "|"):
        block = []
        for line in rest:
            if line.strip() and not line[:1].isspace():
                break
            block.append(line.strip())
        while block and not block[-1]:
            block.pop()
        return (" " if v[0] == ">" else "\n").join(block)
    if v.startswith('"'):
        quoted = re.compile(r'"((?:[^"\\]|\\.)*)"')
        text, more = v, iter(rest)
        while not quoted.match(text):  # a quoted scalar may continue on the next lines
            line = next(more, None)
            if line is None:
                raise ValueError(f"unclosed quote: {v[:40]}")
            text += " " + line.strip()
        return _unquote_double(quoted.match(text).group(1))
    if v.startswith("'"):
        m = re.match(r"'((?:[^']|'')*)'", v)
        return m.group(1).replace("''", "'") if m else v.strip("'")
    return re.sub(r"\s+#.*$", "", v)


def front_matter(path, keys=("title", "cover_title", "primary_topic")):
    """The given top-level keys of a post's YAML front matter (no PyYAML needed)."""
    with open(path, encoding="utf-8") as f:
        lines = f.read().split("\n")
    if not lines or lines[0].strip() != "---":
        raise ValueError("no YAML front matter")
    try:
        end = next(i for i in range(1, len(lines)) if lines[i].strip() == "---")
    except StopIteration:
        raise ValueError("front matter is not closed")
    fm = lines[1:end]
    out = {}
    for i, line in enumerate(fm):
        m = re.match(r"^([A-Za-z_][\w-]*):(.*)$", line)
        if m and m.group(1) in keys:
            out[m.group(1)] = _scalar(m.group(2), fm[i + 1:])
    return out


# --- jobs ------------------------------------------------------------------------------------------
class Job:
    def __init__(self, out, title, topic, src=None):
        self.out, self.title, self.topic, self.src = out, title, topic, src

    @property
    def eyebrow(self):
        return TOPICS[self.topic]


def rel(p):
    p = os.path.abspath(p)
    return os.path.relpath(p, ROOT) if p.startswith(ROOT + os.sep) else p


def all_posts():
    return sorted(glob.glob(os.path.join(CONTENT, "20*", "**", "index.md"), recursive=True))


def resolve_post(arg):
    """--only argument (post folder or its index.md, from cwd or the repo root) -> index.md."""
    for base in (os.getcwd(), ROOT):
        p = os.path.normpath(os.path.join(base, arg))
        if os.path.isdir(p):
            p = os.path.join(p, "index.md")
        if os.path.isfile(p):
            if not p.startswith(os.path.join(CONTENT, "20")) or os.path.basename(p) != "index.md":
                raise SystemExit(f"--only {arg}: not an EN post (content/blog/YYYY/MM/<slug>/index.md)")
            return p
    raise SystemExit(f"--only {arg}: no such post")


def clean(s):
    return " ".join((s or "").split())


def post_job(index_md, topic_override=None, out=None):
    """(job, None) or (None, reason it is skipped)."""
    fm = front_matter(index_md)
    title = clean(fm.get("cover_title")) or clean(fm.get("title"))
    topic = topic_override or clean(fm.get("primary_topic"))
    if not title:
        return None, "no title"
    if not topic:
        return None, "no primary_topic"
    if topic not in TOPICS:
        return None, f"unknown primary_topic {topic!r}"
    return Job(out or os.path.join(os.path.dirname(index_md), COVER_NAME), title, topic, index_md), None


def series_out(slug):
    """Default output of a series cover: the series page bundle, once it exists."""
    bundle = os.path.join(CONTENT, "series", slug)
    if os.path.exists(os.path.join(bundle, "_index.md")):
        return os.path.join(bundle, COVER_NAME)
    raise SystemExit(f"--series {slug}: {rel(bundle)}/_index.md does not exist yet, pass --out <path>")


# --- rendering -------------------------------------------------------------------------------------
def encode(png_path, out):
    im = Image.open(png_path)
    im.load()
    buf = io.BytesIO()
    if out.lower().endswith(".png"):
        im.save(buf, "PNG", optimize=True)
    else:
        im.convert("RGB").save(buf, "JPEG", **JPEG_OPTS)
    return buf.getvalue()


def render(job, chrome):
    """Draw one cover. Returns (status, size in bytes)."""
    with tempfile.TemporaryDirectory(prefix="aenix-cover-") as tmp:
        png = os.path.join(tmp, "cover.png")
        og_card.render(png, job.title, job.eyebrow, og_card.default_footer("en"), lang="en", chrome=chrome)
        data = encode(png, job.out)
    if os.path.exists(job.out):
        with open(job.out, "rb") as f:
            if f.read() == data:
                return "unchanged", len(data)
    os.makedirs(os.path.dirname(os.path.abspath(job.out)), exist_ok=True)
    tmp_out = job.out + ".tmp"
    with open(tmp_out, "wb") as f:
        f.write(data)
    os.replace(tmp_out, job.out)
    return "wrote", len(data)


def warn_for(job):
    lines, clamp = title_lines(job.title)
    if lines > clamp:
        what = "cover_title" if job.src else "--title"
        return f"title runs to ~{lines} lines and will be cut after {clamp}: set a shorter {what}"
    return ""


# --- cli -------------------------------------------------------------------------------------------
def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0],
                                 formatter_class=argparse.RawDescriptionHelpFormatter,
                                 epilog="Topics: " + ", ".join(TOPICS))
    ap.add_argument("--only", action="append", metavar="PATH",
                    help="a post folder or its index.md; repeat for several (default: every EN post)")
    ap.add_argument("--dry-run", action="store_true", help="list what would be drawn and skipped, draw nothing")
    ap.add_argument("--out", metavar="PATH", help="write here instead of the post bundle (one cover only; .png for PNG)")
    ap.add_argument("--topic", metavar="SLUG", choices=sorted(TOPICS),
                    help="primary topic for a series cover, or to override a post's primary_topic")
    ap.add_argument("--title", help="cover title for a series or one-off cover, with --topic and --out "
                                    "(posts use cover_title / title)")
    ap.add_argument("--series", metavar="SLUG", help="draw a series cover; needs --title and --topic "
                                                     "(--out defaults to content/blog/series/SLUG/cover.jpg "
                                                     "once that bundle has an _index.md)")
    ap.add_argument("--jobs", type=int, default=4, help="covers drawn in parallel (default 4)")
    args = ap.parse_args()
    if args.out and not args.out.lower().endswith((".jpg", ".jpeg", ".png")):
        ap.error("--out must end in .jpg, .jpeg or .png")

    jobs, skipped, errors = [], [], []
    if args.series or args.title:
        if args.only:
            ap.error("--series/--title draw one cover on their own; do not combine with --only")
        if not (args.title and args.topic):
            ap.error("a series cover needs --title and --topic")
        if not args.series and not args.out:
            ap.error("--title without --series needs --out")
        out = args.out or series_out(args.series)
        jobs.append(Job(out, clean(args.title), args.topic))
    else:
        posts = [resolve_post(p) for p in args.only] if args.only else all_posts()
        if args.out and len(posts) != 1:
            ap.error("--out writes one cover: pass exactly one --only <post>")
        if args.topic and not args.only:
            ap.error("--topic overrides primary_topic only together with --only")
        for p in posts:
            try:
                job, reason = post_job(p, args.topic, args.out)
            except (OSError, ValueError) as e:
                errors.append((p, str(e)))
                continue
            if job:
                jobs.append(job)
            elif reason.startswith("unknown"):
                errors.append((p, reason))
            else:
                skipped.append((p, reason))

    _pin_local_inter()
    warnings = [(j, w) for j in jobs for w in [warn_for(j)] if w]

    if args.dry_run:
        for j in jobs:
            print(f"{rel(j.out)}\n    {og_card.eyebrow_case(j.eyebrow)} | {j.title}")
    else:
        chrome = og_card.find_chrome()

        def run(j):
            try:
                return (j, *render(j, chrome))
            except (OSError, subprocess.CalledProcessError) as e:
                return j, "failed", e

        with ThreadPoolExecutor(max_workers=max(1, args.jobs)) as pool:
            for j, status, info in pool.map(run, jobs):
                if status == "failed":
                    errors.append((j.src or j.out, f"render failed: {info}"))
                else:
                    print(f"{status:9} {rel(j.out)}  {info / 1024:.0f} KB")

    for j, w in warnings:
        print(f"warning: {rel(j.src or j.out)}: {w}", file=sys.stderr)
    if skipped:
        print(f"\nskipped {len(skipped)} post(s):")
        for p, reason in skipped:
            print(f"  {rel(os.path.dirname(p))}  ({reason})")
    for p, e in errors:
        print(f"error: {rel(p)}: {e}", file=sys.stderr)
    verb = "would draw" if args.dry_run else "drew"
    print(f"\n{verb} {len(jobs)} cover(s), skipped {len(skipped)}, errors {len(errors)}")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
