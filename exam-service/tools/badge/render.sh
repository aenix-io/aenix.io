#!/bin/sh
# Renders the static badge images served from aenix.io:
#   static/certification/badge-ccf.png  600x600, the Open Badges image (baked by the exam service)
#   static/certification/og-ccf.png     1200x630, the social preview for short certificate links
# Requires rsvg-convert (librsvg); fonts are taken from the system.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
out="$here/../../../static/certification"
rsvg-convert -w 600 -h 600 "$here/badge-ccf.svg" -o "$out/badge-ccf.png"
rsvg-convert -w 1200 -h 630 "$here/og-ccf.svg" -o "$out/og-ccf.png"
