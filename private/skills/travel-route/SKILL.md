---
name: travel-route
description: Make a silent, vertical three-stop rail itinerary video and stills from a trip plan and three local JPEGs.
---

Work in a fresh copy of the bundle. Read render.cjs before running. Require Node 20+, FFmpeg with libx264 on PATH and Sharp 0.34.5 (npm install --no-save sharp@0.34.5). Use a system font supporting the requested labels. The example uses Arial. No map account or location history is required.

1. Confirm exactly three cities in route order, a neighborhood and 1–9 nights for each. Ask for three approved local JPEGs. Never infer a hotel address or publish location history.
2. Copy JPEGs under assets with simple filenames. Edit trip.json using the example schema. Keep title under 19 characters, city names under 11, districts under 13. Use English for this version. The renderer computes check-in days and checkout from the nights.
3. Run node render.cjs in the bundle directory. Existing output files there are overwritten. The result is a schematic, not directions or a map to scale.
4. Inspect still0.jpg, still96.jpg, still216.jpg and still359.jpg, then play route.mp4. Check stop order, legibility, crop, rights and dates embedded in artwork. Replace conflicting illustrations before publication. Verify a 15-second 1080x1920 H.264 stream with ffprobe. Deliver the file for review. Do not post it automatically.
