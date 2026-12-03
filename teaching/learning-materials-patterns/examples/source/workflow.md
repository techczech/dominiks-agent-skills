
---
{
 "title":"How a lesson makes it into an edition",
 "intro":"Follow an invented hand-off from the platform contract to the owner’s choice of layout and the release record.",
 "checks":{
  "work-platform-and-content":["handoff","Switch from Platform owner to Series author and submit the sample ready day.","The platform owner maintains the contract. The series author can release a ready day with that contract."],
  "work-design-and-review":["directions","Compare three drawn layouts, pick one and inspect the recorded choice.","The design record names the owner’s dated choice and what a second reviewer checks."],
  "work-record-decisions":["decision-record","Expand the record and follow the related example link.","The fictional owner’s exact words, date, reviewed version, reason and working example are available together."]
 }
}
---
<section class="box workbench" id="handoff">
<h2>Owners and hand-off</h2>
<p>Fictional roles and decisions written for this demo.</p>
<label>Project role <select id="work-role"><option value="platform">Platform owner</option><option value="author">Series author</option></select></label>
<div id="work-description"></div>
<button id="submit-lesson" hidden>Submit ready day</button><p id="work-status" role="status"></p>
</section>
<section class="box workbench" id="directions">
<h2>Compare three lesson layouts</h2>
<div class="grid">
<div class="demo-link"><strong>Read first</strong><div aria-hidden="true" style="background:var(--wash);padding:.4rem;margin:.4rem 0 0">▤ Written lesson<br>▸ Video below</div><p>The explanation leads.</p><button data-direction="Read first" aria-pressed="false">Review Read first</button></div>
<div class="demo-link"><strong>Listen and read</strong><div aria-hidden="true" class="controls" style="background:var(--wash);padding:.4rem;margin:.4rem 0 0"><span>▸ Video</span><span>▤ Text</span></div><p>Player and text share the space.</p><button data-direction="Listen and read" aria-pressed="true">Review Listen and read</button></div>
<div class="demo-link"><strong>One idea per card</strong><div aria-hidden="true" style="background:var(--wash);padding:.4rem;margin:.4rem 0 0">[ 1 · One section ]<br>‹ Previous · Next ›</div><p>The learner steps through a sequence.</p><button data-direction="One idea per card" aria-pressed="false">Review One idea per card</button></div>
</div>
<p id="direction-review" role="status">Listen and read is the recorded choice. The reviewer checks both the wide view and phone order.</p>
</section>
<section class="box workbench" id="decision-record">
<h2>Decision record</h2>
<details><summary>Open the fictional owner’s recorded decision</summary>
<blockquote>“Keep the recording next to the written explanation so I can jump between them when I’m teaching.”</blockquote>
<dl><dt>Recorded by</dt><dd>Fictional lesson owner, 26 Nov 2026</dd><dt>Choice</dt><dd>Listen and read. Put the player first on narrow screens.</dd><dt>Why</dt><dd>The class can refer to the written section while the recording plays.</dd><dt>Status and scope</dt><dd>Example approval of design 2 for the compass lesson. A separate reviewer checks keyboard access and the reading order before release.</dd></dl>
<a href="video.html#media-beside-text">Try the implemented layout</a> · <a href="source/video.md">Read the example source</a>
</details>
</section>
