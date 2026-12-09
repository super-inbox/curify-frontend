# Reviewing an ASL video-to-English draft

Curify engineering team · Resource version 2026-12-09

This is a reusable review procedure, not a validated scoring instrument, an endorsement or a substitute for qualified interpretation. A fluent ASL reviewer must check the signing for a video-level correctness claim. No new expert review is implied by this resource.

## 1. Freeze and authorize the input

Use a permission-cleared clip. Record its version or hash, source interval, model/version and prompt configuration. Keep source videos and personal information outside any public worksheet. Record the reference translation's origin and how it was checked. Do not use machine output as ground truth.

## 2. Review with model names hidden

Inspect the source signing before reading scores. Check hands, face, upper body and relevant time context. Review objects, actions, relationships, names, numbers, questions and negation. Record the source time supporting a judgment. Mark unclear or unavailable evidence UNKNOWN; do not guess from fluent English.

## 3. Compare propositions, not just words

For each draft, record omissions, unsupported additions and changes in who did what to whom. Separate natural English style from meaning. Check subtitles against the signing after meaning review; an SRT file inside the video duration is not proof of alignment.

## 4. Record corrections and uncertainty

Use preserved / changed / mixed / UNKNOWN for meaning. Record an independently supported correction only when a reviewer can substantiate it. Keep reviewer qualifications and permission to attribute their contribution explicit. AI/reference-assisted text review must be labeled separately from fluent ASL video review. Leave publication approval false until the relevant review is actually complete.

## 5. Keep the denominator and failure cases

Publish sample selection, attempted/completed counts and technical failures separately. Selected strong or weak examples cannot estimate population accuracy. Use source/article-separated confirmation data for claims about generalization. Do not report BLEURT or chrF as a percentage of videos translated correctly.

## A documented failure to look for

In our December 4 reference-assisted text review, a draft retained Nobel, Bob Dylan and the Swedish Academy but changed failed attempts to contact the winner into committee turmoil. Entity matching did not preserve the event. This is a paraphrased diagnostic example, not a new blind ASL video judgment or an error-rate estimate.

## Read, inspect and cite

- [Methods and paired results](https://www.curify-ai.com/blog/building-asl-video-translator#neon-fleurs-271)
- [Aggregate summary](https://www.curify-ai.com/resources/asl-evaluation/2026-12-04/summary.json)
- [Blank review worksheet](https://www.curify-ai.com/resources/asl-evaluation/2026-12-04/review-template.json)
- [Experimental video tool](https://www.curify-ai.com/tools/asl-video-translator)

Suggested citation: Curify engineering team. “Building an ASL Video Translator: Experiments, Failures and Evaluation,” December 4, 2026 paired-evaluation update; review resource version December 9, 2026. Cite the methods URL above and retain the scope limits.

No source videos, private transcripts, model weights or datasets are included. This resource does not grant rights to upstream material. The 271 completed / 252 not attempted counts describe the dated December 4 snapshot, not a live training or production status.
