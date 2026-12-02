# Template preview asset contract

`public/data/template_preview_assets.json` is the reviewed source for generation-enabled template previews. It does not change example IDs, page slugs or example asset URLs.

For a new or changed preview:

1. Upload the intended image through the existing content workflow and verify it is visually suitable.
2. Add a manifest entry referencing an existing example owned by the same template. Legacy origin assets require an explicit path and provenance. Do not invent filenames or silently pick a different subject.
3. Run `npm run preview:sync`. This checks ownership and remotely verifies HTTP success and image MIME before writing catalog `og_image` fields.
4. Rebuild template embeddings using the existing embedding build script, then run `npm run preview:check` and review the diff.

When an intended asset cannot be established, use `state: unavailable`, the neutral `/template-preview-unavailable.svg`, and a specific reason. Do not mark a placeholder ready. Runtime load failures also show this neutral placeholder, never a different example.

The prebuild and dedicated PR workflow gate active-template preview references. Network errors fail verification rather than being counted as missing assets; retry when connectivity is restored. These checks do not add search request latency. HTTP and MIME checks are not substitutes for visual QA. The scope is generation-enabled template previews, not all site assets.

`add-og-images.cjs` is now a compatibility wrapper for this workflow. `update-og-images.cjs` uses the same verified manifest if explicitly run to update SEO previews. Neither script changes example URLs or uploads/deletes CDN objects.
