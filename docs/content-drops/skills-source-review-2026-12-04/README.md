# Skills article factual correction — December 4, 2026

Route retained: `/blog/best-claude-code-design-skills`. Existing source review found 39 candidates, deep-reviewed 19 and shortlisted 12 by reading SKILL.md, READMEs and code; it did not install or execute them. The former “Actually Tested” title contradicted that method.

Only this article's title and metaDescription were changed in all ten existing language namespaces; English catalog metadata and lastmod were synchronized. Body, URL, locale coverage, hero/CTA destinations and related links remain unchanged. English title including brand is 64 characters; description is 157. The new title calls this a source-based review, and descriptions explicitly state no installation/runtime testing. No new skill execution, generation or public page was introduced.

Validation: all ten title/description pairs parse as ICU. Browser checks at 390px passed HTTP200, expected localized H1/description, self-canonical, no page errors or horizontal overflow. `browser-checks.json` records results. JSON scope assertions verify no other namespace or body keys changed. `git diff --check` passed. A separate TypeScript/build run is not needed for these string/catalog-only edits. Production wording remains unchanged until this correction is merged and deployed.
