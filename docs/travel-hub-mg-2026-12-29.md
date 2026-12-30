# Travel hub and three-stop rail animation

The Travel topic uses the existing exploration chips and a single standard strip for all 23 templates tagged travel in public/data/nano_templates.json. The map template keeps its existing URL and prompt copy flow. The itinerary is an illustrative five-night plan, not a hotel recommendation, train timetable or geographic map. Legacy artwork can contain unrelated dates and labels. Use fresh, rights-cleared city art for a dated campaign.

## Indexing audit

Across ten message dictionaries, 21 of 23 have title, description and a nonempty content.sections.what field. The 3D region landmark map and whimsical travel map lack that last section. This field check cannot establish translation quality. The index policy still uses template.locales in lib/nano_seo_utils.ts. Travel and city-miniature have ten locales, weather and country-tourism-collage-poster have en/zh, and the other 19 have English only. That gives 43 eligible template/locale combinations out of 230 before any further checks. Do not enable the rest based on UI labels alone. Sample localized traffic and inspect the form, example, result and body before expanding eligibility.

## Reproduction

- From scripts/travel-route run node render.cjs with Sharp and FFmpeg. Copy route.mp4 and still*.jpg into public/illustrations/travel. Keep SKILL.md synced to private/skills/travel-route. Rebuild the download from this folder with zip -X ../../private/skills/travel-route.zip SKILL.md trip.json render.cjs assets/*.jpg.
- Art sources are Curify nano_inspiration previews for template-city-miniature-tokyo, template-series-travel-kyoto-10-9-15-9-2026 and template-travel-osaka. The Japan map thumbnail belongs to template-3d-region-landmark-map-japan. No third-party renderer code is bundled.
- Run node scripts/check-travel-hub.cjs against a local production server using TRAVEL_BASE. Inspect mobile layout, open both Skill cards from the related articles section, play the video on the travel article and download both Skills. The social handoff checklist has no publishing or account access.
- After deployment verify HTML and crawl selection for /topics/travel and /blog/animated-travel-map. Track Image and Web separately. Compare complete 14/28-day windows after recrawl. Keep the prior map title change separate. The image query itinerary accommodation map infographic had 461 impressions, 0 clicks and position 4.2 (Nov 29–Dec 26). This is not a video demand estimate. Track download and generation only where instrumentation exists.

## Next decision

Use the article downloads to test reuse before adding a Skills directory. For coordinates, zoom and geography, compare the existing Remotion setup with https://www.remotion.dev/docs/maps and https://github.com/remotion-dev/skills. Compare https://github.com/heygen-com/hyperframes for an HTML-based motion workflow. Check licenses and external map tile terms before integrating.

Keep the articles and MP4 public. Verify anonymous clicks open sign-in on the noindex download page, then confirm the chosen file downloads after sign-in. Never copy gated files to public/. Run scripts/check-travel-hub.cjs against next start and the skill-download unit tests.
