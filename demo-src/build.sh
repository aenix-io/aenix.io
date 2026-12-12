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
# The site page at /demo/ (layout v2-demo) is a landing page: its buttons and
# preview card open this build at /demo-app/ in a new tab. GitHub Pages has no
# sub-path fallback, so a deep link under /demo-app/ would be a 404: the app
# keeps every navigation inside the document (cross-section links navigate
# client-side), and 404.html is a copy of index.html for a refresh.
#
# The demo keeps its own identity: the product name "Ænix Platform", the
# stacked-cube logo with the "ÆnixPlatform" wordmark (light and dark
# variants) and the cube favicon. The build does not rebrand it.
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

echo "==> patching the demo mock data"
# The payee on the demo invoices is a made-up company; keep the product name
# out of it.
ACC="$SRC/apps/portal/src/demo/seed/accounting.ts"
python3 - "$ACC" <<'PY'
import sys
from pathlib import Path
acc = Path(sys.argv[1])
acc.write_text(acc.read_text().replace('"Ænix Platform Demo LLC"', '"Ænix Demo LLC"'))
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
