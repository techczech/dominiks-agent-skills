
---
{
 "title":"Check a calendar before it opens",
 "intro":"Inspect the sample release as a reviewer, then check the simulated visitor responses at the opening boundary.",
 "checks":{
  "calendar-private-source":["review-lab","Switch the review role from Visitor to Reviewer and back.","The example exposes a draft only in the reviewer view. An actual private source and access policy must be verified on a deployment."],
  "calendar-review-all":["review-lab","Select Reviewer and inspect each delivered day before Door 2 opens.","The review view shows all delivered fixtures and labels the draft. There is no link from the visitor calendar or its feeds to the review view."],
  "song-review-copy":["review-lab","Select Reviewer and expand the draft song. Check the public calendar on 3 December.","The review view labels the draft and shows its lyrics, timing and rights checks. The public day says Currently unavailable."],
  "calendar-day-folder":["contract-lab","Choose a day folder and inspect its article and metadata.","Each example lesson owns one source folder and uses the same fields and first-paragraph preview contract."],
  "calendar-deploy-ahead":["release-lab","Change the measured propagation delay and the planned lead time. Run the readiness check.","The result says whether the plan meets the measured delay and the ten-minute minimum."],
  "calendar-opening-checks":["release-lab","Compare just before midnight and midnight. Check the current door, next door and both feed counts.","The rehearsal runs all checks against the same simulated date. The live public URL still needs a check at release."],
  "hosted-media":["media-lab","Load the local file and seek. On GitHub Pages, use Check delivery headers and try a seek again.","The local clip plays. The hosted check reports actual content type and whether a byte-range request returns 206."]
 }
}
---
<section class="box workbench" id="review-lab">
<h2>Visitor and reviewer</h2>
<p>All lessons on this example site are public test material. The role picker illustrates the application states without signing anyone in.</p>
<label>View <select id="review-role"><option value="visitor">Visitor</option><option value="reviewer">Reviewer · simulated access</option></select></label>
<div id="review-output"></div>
</section>
<section class="box workbench" id="contract-lab">
<h2>One content folder per day</h2>
<p>Each day provides an ID, title, date, explicit readiness, thumbnail theme and article. The first article paragraph supplies the public preview.</p>
<label>Day folder <select id="folder-select"></select></label>
<pre id="folder-inspect"></pre>
</section>
<section class="box workbench" id="release-lab">
<h2>Readiness and opening checks</h2>
<form id="release-form" class="controls">
<label>Planned lead time in minutes <input id="lead-time" type="number" min="0" value="10" required></label>
<label>Measured propagation in minutes <input id="propagation" type="number" min="0" value="7" required></label>
<label>Opening check <select id="opening-clock"><option value="2026-12-01">1 Dec · 23:59</option><option value="2026-12-02">2 Dec · 00:00</option></select></label>
<button>Run rehearsal</button></form>
<pre id="release-result" aria-live="polite"></pre>
</section>
<section class="box workbench" id="media-lab">
<h2>Play and seek from the delivery address</h2>
<p>Local test file <code>media/cz.mp3</code> · <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a>. Published delivery needs its own HTTP check after release.</p>
<audio id="delivery-audio" src="media/cz.mp3" controls preload="metadata" aria-label="Delivery check audio"></audio>
<div class="controls"><button id="delivery-seek">Seek to 2 seconds</button><button id="delivery-headers">Check delivery headers</button></div>
<pre id="delivery-result" aria-live="polite"></pre>
</section>
