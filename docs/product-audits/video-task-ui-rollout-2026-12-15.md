# Video task UI rollout — 2026-12-15

## Released scope

Public upload entry improvements ship universally. Signed-in accounts are assigned deterministically to the new video task flow at 10%; account **155** is always in treatment. There is no anonymous bucket or visitor identifier.

The same account assignment is used for the search `+`, sidebar video icon, homepage Create/Start video task button and SEO tool modals. Before login, a selected file remains in the same upload component; signing in updates the account assignment without replacing that component or losing the file.

- Treatment: automatic upload-to-settings handoff, compact centered two-column configuration, task icons, default ASL input and total-price submit button. Generic entries require choosing a task; SEO entries retain their task preset.
- Control: select a task and continue to the preserved production configuration dialog. `LegacyCreateNewModal.tsx` is the deployed main implementation plus experiment telemetry; it uses shared prices and retains its original ASL subtitle options.
- Public image upload uses the new attach-to-search confirmation for everyone.
- No backend, model, credit price or provider routing changes are included.

## Assignment and rollback

`lib/video-task-experiment.ts` hashes `video-task-ui-v1:user:<user_id>` into 10,000 buckets. Buckets below 1,000 receive treatment; account 155 is explicitly included. Anonymous visitors do not participate in the logged-in experiment.

`NEXT_PUBLIC_VIDEO_TASK_UI_PERCENT` defaults to `10`. Setting it to `0` and rebuilding disables treatment for all logged-in accounts, including 155; public entry improvements remain enabled. It is a public build-time setting, not a live remote flag.

## Observation

Existing `/interactions/track` receives `video-task-ui-v1:exposure:<arm>`, `video-task-ui-v1:settings:<arm>` and `video-task-ui-v1:created:<arm>` events. Exposure includes surface (plus/sidebar/homepage/tool), percentage, bucket and forced-account flag. Created events include job type. No email, video URL or transcript is added.

Compare distinct signed-in accounts/sessions reaching settings and creating jobs across arms; break down by entry surface and job type. Exclude forced account 155 from conversion comparisons. A created event indicates job acceptance, not successful transcription; use existing project outcomes to evaluate delivery and failures.

## Validation

- Media/camera/routing suite: **54 passed**, including forced account 155 on all four entry surfaces and preserved control settings.
- Account assignment + pricing: **14 passed**; 20,000 ordinary accounts fall within 9–11% treatment, numeric/string IDs agree, public scope and 0% rollback verified.
- TypeScript and locale schema checks completed before release.
- Tests mock processing services; no paid production task is created by these checks.

## Hover-preview follow-up

Treatment task icons remain neutral until selection or hover. Hover/focus waits 100 ms before showing a read-only default-configuration preview; it does not change the selected task, quote settings or project context. The preview remains while crossing the gap into the configuration pane, and clears when leaving the task layout, closing, changing account/context, or explicitly selecting a task. The selected form stays mounted so its language and voice settings survive a preview. A preview has an explicit Select this task action and cannot submit a job. Pending timers are cancelled on exit/selection/unmount.

Follow-up validation: 58 component/routing tests pass, including gap crossing, rapid hover changes, close during a pending timer, no implicit selection/creation and restoration of a selected voice option. The logged-in 10% allocation and forced account 155 are unchanged.

A pending hover is also cancelled when submission starts, and preview/selection handlers cannot change tasks while submission is in flight.
