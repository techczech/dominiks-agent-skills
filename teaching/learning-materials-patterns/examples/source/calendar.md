
---
{
 "title":"A few days of learning",
 "intro":"Move the calendar clock to open a door, test what a visitor sees and download a reminder.",
 "checks":{
  "calendar-date-gate":["clock-lab","Move the simulated London time to just either side of midnight. Open Door 2.","The second door stays locked before midnight and opens at midnight on 2 December. This example runs the rule locally."],
  "calendar-locked-response":["response-lab","Select a future door and inspect its day, preview, feed, sitemap, image and media responses.","The simulated response omits the future content, uses no-store for locked requests and lists only open lessons in the feeds and sitemap."],
  "calendar-unavailable-day":["clock-lab","Set the simulated date to 3 December and open Door 3 and its day page.","The due draft gets its ordinary link and displays Currently unavailable."],
  "calendar-length":["length-lab","Set the start to 30 November and the count to 25, then try 32.","The schedule starts on the chosen date and accepts only 1–31 doors."],
  "calendar-popup-and-page":["doors","Open Door 1 from the grid and choose Open day page. Inspect an exported calendar entry.","The popup gives a short preview. The lesson has a stable page URL and calendar entries use that address."],
  "calendar-article-preview":["doors","Open the first popup and compare its paragraph with the day page.","The first paragraph is the same in both views. The full activity continues under its own heading."],
  "calendar-subscribe":["subscribe","Preview RSS and JSON Feed. Set a reminder time, select Start alarm and download the calendar file.","The feeds list only opened lessons. The .ics contains a London-local event time, a start alarm and stable day URLs."]
 }
}
---
<section class="box workbench" aria-label="Simulated three-day calendar">
<h2>Three December doors</h2>
<p class="muted">Invented lessons · <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a>. The date and response rules follow the <a href="https://github.com/techczech/advent-calendar-engine">Advent Calendar Engine</a>. All fixtures are public on this static site and the clock and responses below are simulated.</p>
<div class="toolbar" id="clock-lab">
<div class="controls"><label>Simulated instant (UTC) <input id="sim-time" type="datetime-local" value="2026-12-01T23:59"></label>
<button id="before">1 Dec · 23:59</button><button id="after">2 Dec · 00:00</button><button id="third">3 Dec · 00:00</button></div>
<p id="local-clock" role="status"></p>
</div>
<div id="doors" class="grid" style="margin-top:1rem"></div>
<dialog id="door-dialog" aria-labelledby="door-heading">
<h3 id="door-heading"></h3><div id="door-preview"></div>
<p><button id="close-door">Close</button></p>
</dialog>
</section>
<section class="box workbench" id="length-lab">
<h2>Plan a different schedule</h2>
<form id="length-form" class="controls">
<label>Start date <input id="plan-start" type="date" value="2026-11-30" required></label>
<label>Door count <input id="plan-count" type="number" min="1" max="31" value="25" required></label>
<button>Generate schedule</button></form>
<p id="length-result" role="status"></p>
</section>
<section class="box workbench" id="subscribe">
<h2>Feeds and calendar reminders</h2>
<p>Feed previews are snapshots of the simulated date. The calendar file can be imported in a calendar app and lists every scheduled reminder using neutral door labels.</p>
<div class="controls">
<button id="rss-download">Download RSS</button><button id="json-download">Download JSON Feed</button>
<label>Event time in London <input id="event-time" type="time" value="08:00" required></label>
<label><input id="start-alarm" type="checkbox"> Start alarm</label>
<button id="ics-download">Download calendar (.ics)</button></div>
<p id="feed-summary" aria-live="polite"></p>
<details><summary>Read the generated RSS and JSON Feed</summary><pre id="rss-preview"></pre><pre id="json-preview"></pre></details>
<details><summary>Read the generated calendar file</summary><pre id="ics-preview"></pre></details>
</section>
<section class="box workbench" id="response-lab">
<h2>Inspect the visitor response</h2>
<p>This inspector runs an example handler in the browser. A production lock needs a server, private raw storage and a check at the real public addresses.</p>
<div class="controls">
<label>Door <select id="check-door"><option value="one">Door 1</option><option value="two" selected>Door 2</option><option value="three">Door 3</option></select></label>
<label>Request <select id="check-route"><option>day</option><option>preview</option><option>feed</option><option>sitemap</option><option>image</option><option>media</option><option>raw</option></select></label>
<button id="send-request">Inspect response</button>
</div><pre id="response"></pre>
</section>
