#!/usr/bin/env bash
# Builds the Ænix Platform (cozyportal) demo into ../static/demo-app and wires
# it up for static hosting on GitHub Pages.
#
# The demo is a standalone app (aenix-org/cozyportal-demo, package
# @cozyportal/portal) with a fully in-memory mock — no backend, no oauth, no
# Keycloak. It is built as one bundle with the back-office inside
# (WITH_ADMIN=1, the Admin entry in the top bar) and the /demo-app/ sub-path
# base.
#
#   demo-src/build.sh [cozyportal-demo-ref]   # ref defaults to "master"
#
# The site page at /demo/ (layout demo-app) embeds this build in an iframe, so
# a refresh always reloads /demo/ (a real page) and the site nav stays on top.
# Cross-section links inside the app navigate client-side (see the shared
# Header), so the iframe never does a full page load that GitHub Pages (which
# has no sub-path fallback) would answer with a 404.
set -euo pipefail

REF="${1:-master}"
HERE="$(cd "$(dirname "$0")" && pwd)"
SITE="$(cd "$HERE/.." && pwd)"
WORK="$(mktemp -d)"; trap 'rm -rf "$WORK"' EXIT
SRC="$WORK/cozyportal"

echo "==> cloning cozyportal-demo @ $REF"
# cozyportal-demo is private and in a different org, so CI needs an explicit
# token; locally `gh auth` already covers it via the credential helper.
if [ -n "${DEMO_SRC_TOKEN:-}" ]; then
  CLONE_URL="https://x-access-token:${DEMO_SRC_TOKEN}@github.com/aenix-org/cozyportal-demo.git"
else
  CLONE_URL="https://github.com/aenix-org/cozyportal-demo.git"
fi
git clone --depth 1 --branch "$REF" "$CLONE_URL" "$SRC"

echo "==> patching the product name (title, sign-in mock-ups, mock data)"
# The portal demo is the Ænix Public Cloud Platform console. Upstream's demo
# ships the Ænix Platform identity: the stacked-cube logo with the
# "ÆnixPlatform" wordmark (a light and a dark variant) and the cube favicon.
# That logo is the default for the demo on aenix.io too, so the build keeps
# upstream's logo and favicons untouched and only names the product: the
# browser title (BRAND_NAME / BRAND_TITLE in public/env.js) and the title and
# footer of the static sign-in mock-ups under public/auth.
python3 - "$SRC" <<'PY'
import json, re, sys
from pathlib import Path
src = Path(sys.argv[1])
pub = src / "apps/portal/public"

def must_sub(pattern, repl, text, where, flags=0):
    new, n = re.subn(pattern, lambda _m: repl, text, count=1, flags=flags)
    if n != 1:
        sys.exit(f"branding patch: {pattern!r} not found in {where}")
    return new

PRODUCT = "Ænix Public Cloud Platform"

env = pub / "env.js"
js = env.read_text()
for key, val in (("BRAND_NAME", PRODUCT), ("BRAND_TITLE", f"{PRODUCT} — demo")):
    js = must_sub(rf"^(\s*){key}: .*,$", f"  {key}: {json.dumps(val, ensure_ascii=False)},", js, env, re.M)
env.write_text(js)

for page in sorted((pub / "auth").glob("*.html")):
    html = page.read_text()
    html = must_sub(r"<title>[^<]*</title>", f"<title>Sign in — {PRODUCT} demo</title>", html, page)
    html = must_sub(r"Ænix Platform ©", f"{PRODUCT} ©", html, page)
    page.write_text(html)

# Mock data names the product too: the Keycloak client in the session list
# and the payee on demo invoices.
kc = src / "apps/portal/src/demo/keycloak.ts"
kc.write_text(kc.read_text().replace('dashboard: "Ænix Platform"', f'dashboard: "{PRODUCT}"'))
acc = src / "apps/portal/src/demo/seed/accounting.ts"
acc.write_text(acc.read_text().replace('"Ænix Platform Demo LLC"', '"Ænix Demo LLC"'))
print("branded")
PY

echo "==> installing + building portal with the back-office (base /demo-app/)"
( cd "$SRC"
  corepack enable >/dev/null 2>&1 || true
  # pnpm 11 fails the install outright when a dependency's build script is
  # ignored (ERR_PNPM_IGNORED_BUILDS). The only one here is msw, whose
  # postinstall drops a service worker into a dev server's public dir — a
  # static production build never uses it, so the strictness buys nothing.
  pnpm install --frozen-lockfile=false --config.strict-dep-builds=false
  # Call the vite binary directly (skips pnpm's deps-status check and the
  # package build's tsc typecheck — this is a demo, not a type gate).
  VITE_BIN="$SRC/node_modules/.bin/vite"
  [ -x "$VITE_BIN" ] || VITE_BIN="$SRC/apps/portal/node_modules/.bin/vite"
  ( cd apps/portal && WITH_ADMIN=1 DEMO_BASE_PATH=/demo-app/ "$VITE_BIN" build )
  # SPA deep links: on refresh GitHub Pages serves the folder's 404.html.
  cp apps/portal/dist/index.html apps/portal/dist/404.html )

echo "==> publishing to static/demo-app"
rm -rf "$SITE/static/demo-app"; mkdir -p "$SITE/static/demo-app"
cp -R "$SRC/apps/portal/dist/." "$SITE/static/demo-app/"
echo "==> done: $(find "$SITE/static/demo-app" -type f | wc -l) files in static/demo-app"

echo "==> robots and the demo feedback popup for the vendored apps"
python3 "$SITE/scripts/harden-static-apps.py"
