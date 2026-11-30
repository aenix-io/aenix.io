---
name: new-content
description: Create a new aenix.io blog post or page end to end - pick the author by the rule, write the English file with correct slug and front matter, generate covers/OG cards, run the build and all content checks, and open one PR. Use whenever someone asks for a new blog post, article, news item, release announcement or landing page on aenix.io.
---

# New blog post or page

The rules are in the repo; this skill is the order of work. Read before writing:
`CLAUDE.md` (especially "Content rules (enforced by CI)" and Rule 10), `docs/CANONICAL_FACTS.md`, and for posts `docs/BLOG_AUTHORING.md`, for landings `docs/PAGE_CREATION_PLAYBOOK.md`.

## 1. Decide

- **Kind and location.** Blog post: `content/blog/YYYY/MM/<slug>/index.md` (`type:` per CLAUDE.md "Content type taxonomy"; quizzes only on `article`/`tutorial`). Page: `content/<section>/<slug>/_index.md`; `page_type` comes from the `hugo.yaml` cascade.
- **Author** (posts): Timur Tukaev for paleocomputing, "the inevitable future of Kubernetes", news, business, SEO materials and release announcements; Andrei Kvapil for deep technical articles. Never "Aenix Team". Ask if it is genuinely unclear.
- **English only.** The German site was retired on 2026-11-30 (team decision of 2026-11-27). Never write a German version or add `hreflang_de`; CI fails on both.
- **Facts.** Every claim, number, price and timeline must match `docs/CANONICAL_FACTS.md` and `data/pricing.yaml`; link `/pricing/` instead of restating prices.

## 2. Write the file on a feature branch

Branch from fresh `origin/main` (`git fetch origin && git switch -c <type>/<slug> origin/main`).

- Front matter: `title`, `description` (70–160 chars), `date`, `author`, `type`, `topics`, `language: "en"`, and for companion posts `companion_landing` / `companion_label` (shifted `parent_topic`, CLAUDE.md Rule 9).
- Landing types (`solution-landing`, `services-landing`, `industry-landing`, `compare`, `alternative`, `migration-hub`, `lead-magnet`, `product`) need: `direct_answer`, `quick_facts`, `faq` (at least 4), `primary_keyword`, `secondary_keywords`, `images: ["img/og/<slug>.png"]`. The build fails without the first three.
- Quiz, if any: exactly one `correct: true` per question.
- Major landing or top-30 post: add it to `static/llms.txt` (CLAUDE.md Rule 3); new landing: menu entries in `hugo.yaml` where the existing siblings have them.

URLs: posts are `/blog/YYYY/MM/<dir-name>/`; pages follow their path (or `slug:` / `url:`).

## 3. Images

- Blog covers: `python3 scripts/generate-blog-covers.py --only <slug>` (sets `cover_image`).
- OG cards for landings: `python3 scripts/generate-og-cards.py --cards` after adding the card to `CARDS` in the script; per-page fallbacks: `--pages`.
- Do not hand-write `cover_image` if the generator fails; report it.

## 4. Check

```bash
hugo --gc --minify -d /tmp/aenix-check     # no ERROR; the page is in the output
./scripts/validate-frontmatter.sh          # passes
python3 scripts/check-content-rules.py     # 0 errors; read the warnings for your files
```

Fix every error. For warnings on your own files (title/description length) fix them unless there is a reason not to.

## 5. Commit and open the PR

- Commits per logical step (English post, German post, images), `git commit -s`, English messages such as `feat(blog): <title>` / `feat(de): German translation of "<title>"`, ending with the trailer `Assisted-by: LLM` before `Signed-off-by`.
- Push the branch and open one PR containing both languages; body sections `## What` / `## Why` / `## Testing` (list the three checks). No AI attribution in the PR. Show the PR text to the user before creating it; do not merge.
