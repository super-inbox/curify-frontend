export function PublishingWorkflowBody() {
  return (
    <>
      <p>This <strong>social media content workflow</strong> starts with the publishing handoff from production to operations. It assigns each post an account, an owner and a time, then records the outcome and links performance back to the exact asset. For a small team, the minimum setup is a shared queue, one release path per account, an archive and a way to review each post at a consistent age. If making the videos is still your bottleneck, start with <a href="/blog/ai-faceless-channel-pipeline">the faceless channel production pipeline</a>.</p>

      <p>Two recent client briefs show why this matters. An engineering services marketplace wanted one operator to coordinate Xiaohongshu, WeChat Official Accounts and industry publishing sites. A TikTok Shop team selling in Thailand wanted to join its creative versions with Product GMV Max reporting so its operators could decide what to test next. The examples below translate those requirements into workflows. Both teams were evaluating what to build.</p>

      <h2>1. Accept one finished package per episode</h2>

      <p>Give every approved episode an ID and a folder with the final video, cover and approved copy. A finished article can use the same handoff with text and images in place of video. Add the target platform, handle or Page, owner, time zone and planned release time. Start with a shared spreadsheet, a watched folder or a simple upload form.</p>

      <p>Create one queue row per <strong>episode, platform and account</strong>. If a clip goes to two accounts, those two rows can use the same source file and track separate captions, times and outcomes. For the engineering team, a post about what to prepare before commissioning design work could go to WeChat as an article and to Xiaohongshu as a checklist. Each gets its own package and owner.</p>

      <pre aria-label="Sample publishing queue CSV"><code>{"episode_id,platform,account,owner,scheduled_at,release_path,status\nEP-027,YouTube,Field Notes,Maya,2026-12-05T09:00:00+08:00,native_schedule,published\nEP-027,Xiaohongshu,Field Notes CN,Lin,2026-12-05T18:30:00+08:00,human_confirm,waiting\nEP-028,Pinterest,Studio Ideas,Maya,2026-12-05T19:00:00+08:00,api_queue,ready"}</code></pre>

      <h2>2. Choose a release path for each destination</h2>

      <p>A calendar tells you when a post is due. In a social media publishing workflow, the release path tells you who sends it. Choose a path for each account and content type before committing to a publishing schedule. If a teammate needs to sign off, record the approver and the approved version in the queue so the release job can enforce your social media approval workflow.</p>

      <div className="my-6 overflow-x-auto rounded-xl border border-slate-200" tabIndex={0} role="region" aria-label="Release paths">
        <table className="w-full min-w-[36rem] border-collapse text-left text-sm leading-6">
          <thead className="bg-slate-100">
            <tr>
              <th scope="col" className="p-3">Release path</th>
              <th scope="col" className="p-3">How timing works</th>
              <th scope="col" className="p-3">What counts as success</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-slate-200">
              <th scope="row" className="p-3 align-top font-medium"><strong>Platform-native scheduling</strong></th>
              <td className="p-3 align-top">An operator or approved integration schedules the asset in advance. The platform releases it at the selected time.</td>
              <td className="p-3 align-top">Record the platform's scheduled time and check that the post goes live.</td>
            </tr>
            <tr className="border-t border-slate-200">
              <th scope="row" className="p-3 align-top font-medium"><strong>Scheduled API job</strong></th>
              <td className="p-3 align-top">A service runs when the queue row is due and calls the platform's official publishing API for an authorized account.</td>
              <td className="p-3 align-top">Save the response ID and check the final state through the platform's supported status mechanism.</td>
            </tr>
            <tr className="border-t border-slate-200">
              <th scope="row" className="p-3 align-top font-medium"><strong>Reminder and human confirmation</strong></th>
              <td className="p-3 align-top">The workbench sends the operator the asset, caption, account and due time. The operator schedules or publishes it in the creator portal.</td>
              <td className="p-3 align-top">The operator records the public link and actual publish time in the same queue row.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p>This is how the paths map to commonly used platforms. Account type, permissions, media format and availability can vary by platform and integration.</p>

      <div className="my-6 overflow-x-auto rounded-xl border border-slate-200" tabIndex={0} role="region" aria-label="Platform publishing options">
        <table className="w-full min-w-[36rem] border-collapse text-left text-sm leading-6">
          <thead className="bg-slate-100">
            <tr>
              <th scope="col" className="p-3">Platform</th>
              <th scope="col" className="p-3">What the official path supports</th>
              <th scope="col" className="p-3">What to verify first</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-slate-200">
              <th scope="row" className="p-3 align-top font-medium"><strong>YouTube</strong></th>
              <td className="p-3 align-top">Native scheduled release through <code>status.publishAt</code> on a private video that has never been published.</td>
              <td className="p-3 align-top">The video is uploaded, the intended time is saved, and it becomes public on schedule. <a href="https://developers.google.com/youtube/data/reference/rest/v3/videos" target="_blank" rel="noopener noreferrer">YouTube video resource</a></td>
            </tr>
            <tr className="border-t border-slate-200">
              <th scope="row" className="p-3 align-top font-medium"><strong>Pinterest</strong></th>
              <td className="p-3 align-top">Create image and video Pins through the API. Video Pins involve a media upload and status check before Pin creation.</td>
              <td className="p-3 align-top">Board, write permission, media status and returned Pin ID. <a href="https://developers.pinterest.com/docs/work-with-organic-content-and-users/create-boards-and-pins/" target="_blank" rel="noopener noreferrer">Pinterest guide</a></td>
            </tr>
            <tr className="border-t border-slate-200">
              <th scope="row" className="p-3 align-top font-medium"><strong>TikTok</strong></th>
              <td className="p-3 align-top">Content Posting API supports Direct Post for eligible apps and Draft Upload for creator completion.</td>
              <td className="p-3 align-top">Check authorization, app audit, creator consent and final status. TikTok lists a private utility for accounts your own team manages as an ineligible use of Direct Post. Start with the creator portal or an approved integration. <a href="https://developers.tiktok.com/docs/en/content-posting-api-get-started" target="_blank" rel="noopener noreferrer">Direct Post guide</a> · <a href="https://developers.tiktok.com/docs/en/content-sharing-guidelines" target="_blank" rel="noopener noreferrer">Sharing guidelines</a></td>
            </tr>
            <tr className="border-t border-slate-200">
              <th scope="row" className="p-3 align-top font-medium"><strong>Instagram</strong></th>
              <td className="p-3 align-top">Meta's Content Publishing API supports eligible professional accounts, including Reels.</td>
              <td className="p-3 align-top">Account type, applicable permissions and whether Meta can fetch the asset for the upload method you use. <a href="https://developers.facebook.com/documentation/instagram-platform/content-publishing" target="_blank" rel="noopener noreferrer">Instagram publishing guide</a></td>
            </tr>
            <tr className="border-t border-slate-200">
              <th scope="row" className="p-3 align-top font-medium"><strong>Facebook</strong></th>
              <td className="p-3 align-top">Meta's Reels Publishing API uploads and publishes Reels to eligible Pages.</td>
              <td className="p-3 align-top">Page access token, posting permissions and final processing status. <a href="https://developers.facebook.com/documentation/video-api/guides/reels-publishing" target="_blank" rel="noopener noreferrer">Facebook Reels publishing guide</a></td>
            </tr>
            <tr className="border-t border-slate-200">
              <th scope="row" className="p-3 align-top font-medium"><strong>X</strong></th>
              <td className="p-3 align-top">Upload media and use the media ID when creating a post through the API.</td>
              <td className="p-3 align-top">App access, authorized account and completion of video processing. <a href="https://docs.x.com/x-api/media/introduction" target="_blank" rel="noopener noreferrer">X media upload</a> · <a href="https://docs.x.com/x-api/posts/create-post" target="_blank" rel="noopener noreferrer">Create a post</a></td>
            </tr>
            <tr className="border-t border-slate-200">
              <th scope="row" className="p-3 align-top font-medium"><strong>Xiaohongshu, WeChat and industry portals</strong></th>
              <td className="p-3 align-top">Start with a per-account publishing checklist, creator portal and link backfill. Use whatever official scheduling or integration the actual account and content type support.</td>
              <td className="p-3 align-top">Confirm the operator can schedule or publish under the intended account.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p>For a small team, schedule in the platform whenever its native calendar serves the job. Run a timed API job where the approved integration supports the requested operation. Use a reminder where publishing requires a person. For an implementation example, see <a href="/blog/ai-content-distribution-system">how we built our content distribution system</a>.</p>

      <h2>3. Schedule the action and verify it went live</h2>

      <p>Keep <strong>scheduled time</strong>, <strong>submission time</strong> and <strong>live time</strong> as separate fields. Store a time zone with the schedule. For a Thailand account, 19:00 in Bangkok means 20:00 in Shanghai. Give the operator a view that shows times in the market they run.</p>

      <p>For an API queue, a cloud scheduler, cron process or workflow tool can pick up due, approved rows. Use a stable key built from the episode, destination and account. Claim the row before submitting and save the platform's request or post ID as soon as you have it. If the network times out after submission, look up the attempt before retrying. Send ambiguous attempts to an operator when the platform offers no way to check. Move jobs from <strong>Ready</strong> to <strong>Submitted</strong> or <strong>Processing</strong>, then to <strong>Published</strong> after confirmation. Add distinct states for human confirmation and blocked jobs so they can surface in the operator's reminders. TikTok, for example, provides a status lookup for Content Posting API jobs. <a href="https://developers.tiktok.com/docs/en/content-posting-api-reference-get-video-status" target="_blank" rel="noopener noreferrer">TikTok post status</a></p>

      <p>On a manual route, send one reminder with the correct publish package and account. A creator editor may let the operator schedule the post ahead of time. Save that schedule and check the actual live result in the queue.</p>

      <h3>What happened when a browser-assisted batch stalled</h3>

      <p>In a December pilot, a small short-video team tried browser-assisted scheduling across several accounts. The operator reported repeated interruptions and said the batch stayed on its first Xiaohongshu job until they asked it to move to another page. In one attempt, the assistant stopped because it could not reliably identify the final submit button. When the operator stepped away, they could no longer tell how many posts had gone live.</p>

      <p>On our own Xiaohongshu posts, we have used an assistant to fill the form and an operator to click publish. To make that handoff repeatable, save the account, asset version, scheduled time, last verified step, and next person responsible. If the result of an earlier submission is unclear, mark the job as <strong>Needs verification</strong> and check the creator dashboard before retrying. Other eligible jobs can continue while that one waits.</p>

      <p>The team later reported getting the workflow running with a different browser assistant. Keep the queue and archive in files both tools can read so a change of assistant carries the same account, asset and status records forward. To judge whether the change helped, compare confirmed scheduling or publication results and the time an operator spends watching or recovering a run.</p>

      <h2>4. Archive each post with the exact file that went out</h2>

      <p>Keep video and images in shared cloud storage. In the archive row, store the final version, cover, caption, published URL, platform ID and actual live time. Give the operator a way to find the original file from the post URL. If a link or caption changes after publication, record the new revision alongside the original values. Git is useful for the small text files around the work, such as scripts, captions and workflow templates. <a href="https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github" target="_blank" rel="noopener noreferrer">GitHub file and repository limits</a></p>

      <p>In an October 2026 review of our own Pinterest publishing, we reconciled analytics against a registry of 264 Pins. That registry made it possible to distinguish a missing row in an account listing from a failed Pin. The same audit found a separate permission issue when editing links on published Pins. A create operation, a successful publish and a later edit each need their own confirmation.</p>

      <h2>5. Create a per-episode report from comparable data</h2>

      <p>Start with a creator or seller report, or a small manual entry when exports are limited. Add API collection after the team verifies account access and field definitions. Match on the platform post ID, or a canonical URL where the report lacks an ID. Save the source and collection time so the review can be reproduced. Schedule reviews at 24 hours and seven days after each post actually goes live, where reporting availability allows. Keep missing metrics empty and label late data with its true collection time.</p>

      <div className="my-6 overflow-x-auto rounded-xl border border-slate-200" tabIndex={0} role="region" aria-label="Per-episode report fields">
        <table className="w-full min-w-[36rem] border-collapse text-left text-sm leading-6">
          <thead className="bg-slate-100">
            <tr>
              <th scope="col" className="p-3">Report field</th>
              <th scope="col" className="p-3">What the operator uses it for</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-slate-200">
              <th scope="row" className="p-3 align-top font-medium">Account, platform and live time</th>
              <td className="p-3 align-top">Find the correct post and use a comparable review window.</td>
            </tr>
            <tr className="border-t border-slate-200">
              <th scope="row" className="p-3 align-top font-medium">Views or reach, with platform definitions</th>
              <td className="p-3 align-top">Compare distribution within the same account and platform.</td>
            </tr>
            <tr className="border-t border-slate-200">
              <th scope="row" className="p-3 align-top font-medium">Watch time, completion, saves or clicks, where available</th>
              <td className="p-3 align-top">Identify whether the post held attention or drove the intended action.</td>
            </tr>
            <tr className="border-t border-slate-200">
              <th scope="row" className="p-3 align-top font-medium">Paid status and campaign or creative ID</th>
              <td className="p-3 align-top">Join ad reporting to the correct creative and keep paid and organic comparisons meaningful.</td>
            </tr>
            <tr className="border-t border-slate-200">
              <th scope="row" className="p-3 align-top font-medium">One observation and one next test</th>
              <td className="p-3 align-top">Give production a brief for the next batch.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p>For the Thailand TikTok Shop brief, join the approved clip version to its creative and product records. Use the Product GMV Max creative report for available fields such as product ad impressions, clicks or two-second ad video view rate. Keep shop revenue, orders and margin in separate shop-level views. Margin requires the team's product cost, fees and other agreed inputs. <a href="https://ads.tiktok.com/resources/help/article/how-to-see-reporting-for-your-product-gmv-max-campaign" target="_blank" rel="noopener noreferrer">TikTok Product GMV Max reporting</a></p>

      <h2>6. Turn the report into a test for the next batch</h2>

      <p>Use one observation to set one test. If two similarly distributed clips get comparable reach but the product-demo opener holds viewers longer, ask for two new versions that change only the opener. Keep the account, product and review window constant. For the engineering team, a WeChat article might produce visits to the new site while the Xiaohongshu checklist earns saves. Each can be reviewed against the goal set for that channel.</p>

      <p>A Codex, Antigravity or WorkBuddy workflow can turn the review into a short brief with the episode IDs, evidence, proposed edit and next review date. Use the shared queue to drive deadlines and status. A reusable skill can document how to interpret the data and generate the next brief. The operator decides which experiment enters production. <a href="/blog/agents-vs-workflows">Curify's guide to agents and workflows</a></p>

      <h2>Three publishing mistakes to check before the next release</h2>
      <ul className="list-disc space-y-2 pl-6">
        <li><strong>One row for several accounts.</strong> If one upload fails, split the destinations and retry only the failed row.</li>
        <li><strong>A scheduled time without a time zone.</strong> Save the offset alongside the intended release time, then check the platform preview.</li>
        <li><strong>Metrics from different post ages.</strong> Compare two posts at the same age on the same platform. Leave a missing number blank.</li>
      </ul>
      <h2>What does a small team need to run its social media workflow?</h2>

      <div className="my-6 overflow-x-auto rounded-xl border border-slate-200" tabIndex={0} role="region" aria-label="Workbench setup by team">
        <table className="w-full min-w-[36rem] border-collapse text-left text-sm leading-6">
          <thead className="bg-slate-100">
            <tr>
              <th scope="col" className="p-3">Situation</th>
              <th scope="col" className="p-3">A workable setup</th>
              <th scope="col" className="p-3">What to test first</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-slate-200">
              <th scope="row" className="p-3 align-top font-medium">One operator or a small team</th>
              <td className="p-3 align-top">A shared table, native platform scheduler, cloud folder and weekly report import</td>
              <td className="p-3 align-top">A real post moves from due to live to archived, with the correct URL.</td>
            </tr>
            <tr className="border-t border-slate-200">
              <th scope="row" className="p-3 align-top font-medium">The team already uses WorkBuddy, Codex or Antigravity</th>
              <td className="p-3 align-top">Keep a shared table for status and assets. Give the assistant a repeatable handoff and report procedure.</td>
              <td className="p-3 align-top">A second operator can run the same review and find the same source data.</td>
            </tr>
            <tr className="border-t border-slate-200">
              <th scope="row" className="p-3 align-top font-medium">Several accounts have approved API access</th>
              <td className="p-3 align-top">A queue with a small scheduled worker and a connector for each eligible platform operation</td>
              <td className="p-3 align-top">Expired authorization, late processing and retries surface the right task without duplicate posts.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p>Curify's <a href="/tools/video-dubbing">video dubbing tool</a> can prepare a localized version before it enters this queue. The <a href="/use-cases/for-creators">creator tools page</a> covers other ways to prepare assets for a publishing plan. If carousels are part of the mix, explore <a href="/topics/social-media-posts">social media post templates</a> for that part of the handoff.</p>

      <h2>Frequently asked questions</h2>

      <h3>How do I schedule social media posts for multiple accounts?</h3>
      <p>Create a queue entry per episode, platform and account. Use the account's time zone and make the release path explicit. Save the actual live time and post ID or link when each post is verified.</p>

      <h3>Can I automate publishing to every platform through an API?</h3>
      <p>Check the target account, media format and application permissions for each destination. A queue can also handle native scheduling and human confirmation so the team can track all channels in the same place.</p>

      <h3>What is the difference between uploaded, scheduled and published?</h3>
      <p>Uploaded means the platform received the asset. Scheduled means a release time is saved. Published means the post has gone live, which you confirm with a platform status or the live post.</p>

      <h3>How do I recover a social media publishing batch after the browser stops?</h3>
      <p>Check each interrupted job in its creator dashboard and save the last verified state in the queue. Have the operator finish a prepared submission or verify an uncertain one before retrying. Continue jobs that can run independently.</p>

      <h3>How do I automate a social media performance report?</h3>
      <p>Start with one report export that includes a usable post identifier. Match rows to published posts, retain the source and metric definitions, and read each post at a common age where possible. Replace the manual import with an authorized interface once the report works.</p>

      <h3>Can I track TikTok Shop GMV Max creative performance in this workflow?</h3>
      <p>Yes, when the seller has access to the relevant creative or product report. Use the creative and product IDs to join the report to the correct published versions. Track shop economics with a separate cost and order source.</p>

      <h3>What is the smallest useful pilot?</h3>
      <p>Use one account and one real finished episode. Schedule or publish it, record its live link, find the exact archived file and create one report from available data. Add the next account after another operator can repeat the process.</p>
    </>
  );
}
