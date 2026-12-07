#!/usr/bin/env python3
"""Post-process the vendored single-page apps under static/ after a sync.

The apps (live demos, the modern-cloud quiz) are built in other repositories
and copied in by demo-src/build.sh and idp-demo-src/build.sh. Their index.html
files come without the robots meta aenix.io needs, so a fresh copy would
silently undo it:

  * robots: the raw app URLs are widgets, not pages. Demo shells (including the
    mock "Sign in to cozy" screens) get noindex; the quiz gets
    noindex,indexifembedded so it still counts for the Hugo page that embeds it.
  * feedback popup: the Marketplace demo's app shell (demo-app index.html and
    its 404.html copy) loads /js/demo-feedback.js, the "Did you like the
    demo?" card. The mock sign-in screens under auth/ don't get it.

Idempotent; run it after every sync:

    python3 scripts/harden-static-apps.py
"""
import re
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
STATIC = SITE / "static"

DEMOS = ["demo-app", "idp-app"]
WIDGETS = ["quiz-app"]


def set_robots(html: str, content: str) -> str:
    if re.search(r'<meta name="robots"', html):
        return re.sub(r'<meta name="robots" content="[^"]*"\s*/?>', f'<meta name="robots" content="{content}" />', html, count=1)
    return re.sub(r'(<meta charset="[^"]*"\s*/?>)', rf'\1\n    <meta name="robots" content="{content}" />', html, count=1, flags=re.I)


FEEDBACK_TAG = '<script src="/js/demo-feedback.js" defer></script>'
FEEDBACK_PAGES = {"demo-app": ["index.html", "404.html"]}


def add_feedback(html: str) -> str:
    if FEEDBACK_TAG in html:
        return html
    return re.sub(r"(\s*)</head>", rf"\1  {FEEDBACK_TAG}\1</head>", html, count=1, flags=re.I)


def main() -> int:
    changed = 0
    for app in DEMOS + WIDGETS:
        root = STATIC / app
        if not root.is_dir():
            continue
        robots = "noindex" if app in DEMOS else "noindex,indexifembedded"
        for f in sorted(root.rglob("*.html")):
            if app in DEMOS and "/docs/" in str(f):
                continue  # mock docs tree: robots.txt keeps crawlers out
            html = f.read_text()
            new = set_robots(html, robots)
            if f.name in FEEDBACK_PAGES.get(app, []) and f.parent == root:
                new = add_feedback(new)
            if new != html:
                f.write_text(new)
                changed += 1
                print("updated", f.relative_to(SITE))
    print(f"{changed} file(s) changed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
