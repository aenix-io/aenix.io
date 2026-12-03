---
title: "Blog"
description: "Articles, deep dives, news, and field notes from the Ænix team — Cozystack, Kubernetes, sovereign cloud, DORA / NIS2, AI infrastructure."
hero_subtitle: "Deep dives on sovereign cloud, Kubernetes, and platform engineering"
# 2026 design (Figma "02 · Blog"): themes/aenix-v2/layouts/_default/v2-blog.html.
# `lead` is the subtitle under the H1; the body below is not rendered.
layout: "v2-blog"
lead: "Engineering notes, tutorials and product updates from the Ænix team."
bodyClass: "page-blog"
language: "en"
hreflang_de: /de/blog/
# JSON = /blog/index.json, the post index the filters and "Load more" read.
outputs: ["HTML", "RSS", "JSON"]
# Every English post renders with the 2026 article template. Posts set
# `type:` (article, tutorial, news, announcement), so the layout has to be
# named explicitly. The German blog (content/de/blog) keeps the old template.
cascade:
  - target:
      kind: page
      path: "/blog/**"
    layout: "v2-article"
---

Field notes from the team building Cozystack and the Ænix cloud platform products.
Filter by **type of material** (article, news, tutorial, case study,
opinion, announcement) or by **topic** (Cozystack, Kubernetes, VMware,
OpenStack, DORA, NIS2, sovereignty, AI/ML, GPU, KubeVirt, repatriation, …).
