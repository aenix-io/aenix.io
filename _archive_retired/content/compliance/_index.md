---
title: "Compliance evidence (moved to Certification)"
description: "The compliance evidence index moved to the Certification page; the evidence pages under /compliance/ stay where they are."
# /compliance/ (this index only) redirects to /certification/ — the site
# owner's URL-map decision (2026-12-02/03). The Certification page links every
# evidence page from its "Security & compliance" block
# (data/v2/certification.yaml); the pages under /compliance/<x>/ stay live.
# Production is GitHub Pages, which has no HTTP redirects, so this section
# page renders the site's redirect stub (meta refresh + canonical + noindex,
# out of the sitemap) instead of a 301.
layout: "redirect"
target: "/certification/"
page_type: "flag-page"
language: "en"
outputs: ["HTML"]
---
