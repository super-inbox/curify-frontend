# ASL quiz content drop · 2026-12-20

Three reusable layout records and 45 existing illustrated quiz drafts from the user-provided `asl-gtm/roadmap.md` (2026-12-19). Stable examples A01–A15, B01–B15 and C01–C15. Existing LOVE/COW posts and the abandoned layout comparison are excluded.

## Frontend entry

- English `/asl-quiz-review`, Chinese `/zh/asl-quiz-review`.
- Three series, full-resolution images, reusable fields, editorial answers/captions and item-specific review notes.
- This is a **review-only** drop. All records remain `pending_asl_review`, generation disabled. It does not enter `nano_templates`, `nano_inspiration`, public search, navigation or any publishing queue. `noindex,nofollow` is present; the review URL and JSON are not access-controlled.
- No production merge/deployment is included. The new route becomes available on a branch preview or after a separately authorized release.

## Artwork and review

45 source JPEGs (8,671,924 bytes) were copied without alteration to `public/images/asl-quiz/20261220/` (large assets are gitignored) and uploaded to `gs://curify-static/images/asl-quiz/20261220/`. `assets.json` records SHA-256, bytes and CDN URLs; `cdn-verification.json` records all 45 HTTP/length/type checks. The CDN remains independent of this worktree.

Editorial answer positions are preserved from the source builder, **not validated as ASL**. A fluent signer must check handshape, palm orientation, contact/location, movement/repetition, expression and regional variation. Replace questions whose distinction needs motion; C02/C03/C15 have explicit notes. Publishing requires per-example sign review and a separate catalog/generation integration; changing a status alone does not enable publishing.

## Reimport and validation

```sh
python3 scripts/content-drops/import_asl_quiz_20261220.py --source /path/to/asl-gtm
npx tsc --noEmit --incremental false
```

Actual local HTTP render passed for English and Chinese: 45 cards per page, all quiz IDs present, noindex. See `render-verification.json`. Asset uploads are content storage only; no frontend deployment was performed.
