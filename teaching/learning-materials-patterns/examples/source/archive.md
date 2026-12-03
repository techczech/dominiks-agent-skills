
---
{
 "title":"Browse earlier editions",
 "intro":"Open a finished lesson from its thumbnail or browse an older edition in its original layout.",
 "checks":{
  "finished-calendar-grid":["finished-grid","Open each image tile in the completed edition.","All tiles stay available for browsing and each opens its own stable lesson address."],
  "finished-calendar-embed":["past-edition","Choose 2025 and use the link inside the embedded calendar.","The current archive presents the older edition in its own layout. You can also open the older page directly."],
  "calendar-year-address":["edition-route","Try the older long address and the short year address.","The example resolves both to the short path and shows the intended permanent redirect. GitHub Pages serves the controls but provides no HTTP redirect rule here."],
  "calendar-host-editions":["edition-route","Change the sample host and year, then resolve the address.","The host selects a site and the year selects that site’s edition. An unknown host or edition returns a clear fallback."]
 }
}
---
<section class="box workbench" id="finished-grid">
<h2>2026 · Finished collection</h2>
<p>Invented sample editions and illustrations · <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a>.</p>
<div class="grid cards">
<a class="demo-link" href="day.html?day=one"><img src="media/compass.png" alt=""><strong>A compass and a map</strong></a>
<a class="demo-link" href="day.html?day=two"><img src="media/bus.png" alt=""><strong>Waiting for the bus</strong></a>
<a class="demo-link" href="song.html"><img src="media/morning.png" alt=""><strong>Ráno svítí slunce</strong></a>
</div>
</section>
<section class="box workbench" id="past-edition">
<h2>Earlier editions</h2>
<div class="controls"><button id="show-earlier">Open 2025 edition</button><a href="original-edition.html">Open the original page directly</a></div>
<div id="archive-frame"></div>
</section>
<section class="box workbench" id="edition-route">
<h2>Try a host or year address</h2>
<p>These <code>.example</code> addresses are invented fixtures for testing routing. The results show what a deployed engine would return.</p>
<form id="year-form" class="controls">
<label>HTTPS address <input id="edition-url" type="url" value="https://reading.example/calendar/2025" size="38" required></label>
<button>Resolve address</button></form>
<div class="controls"><button data-url="https://reading.example/2026">Reading site · 2026</button>
<button data-url="https://stories.example/2026">Stories site · 2026</button>
<button data-url="https://reading.example/calendar/2025">Old long address</button></div>
<pre id="route-result" aria-live="polite"></pre>
</section>
