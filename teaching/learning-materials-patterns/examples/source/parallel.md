
---
{
 "title":"At the bus stop",
 "intro":"Read Czech and English side by side. The recordings follow meaning pairs even when one language splits an idea into two sentences.",
 "checks":{
  "listening-and-display":["parallel-controls","Display English only and choose Czech for listening. Then select Both languages and English first.","The pair stays selected. Display and narration choices work independently."],
  "hide-listening-panel":["parallel-controls","Start listening, close the panel and reopen it from the same button.","The audio continues, and focus returns to the panel button when the controls close."],
  "spoken-form":["parallel-text-area","Play the middle Czech pair and select its written 8.","The text still shows 8, and the Czech recording says osm. The numeral is mapped to its estimated time inside the sentence."],
  "pause-at-segment":["parallel-controls","Choose Stop after each pair. Pause partway and resume, then wait for the boundary and resume again.","An ordinary pause resumes at the same time. A boundary stop starts the next pair."],
  "bilingual-listening":["parallel-controls","Choose English then Czech and use Replay pair.","Both sides of the same idea play in that order with a highlight on the speaking side, even for an unequal sentence count."],
  "sentence-sync":["parallel-text-area","Play the first English pair and then switch to Czech. Select a sentence while playing.","English advances across two ranges, Czech across one. Each language has its own cue clock."],
  "parallel-text":["parallel-text-area","Read the first pair at both widths.","The pair stays together in two labelled columns at wide widths and consecutive labelled blocks at phone width."]
 }
}
---
<section class="box workbench" aria-label="Bilingual bus stop lesson">
<h2>Waiting for the bus</h2>
<p class="muted">Invented parallel text and synthetic narration · <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a>. Sentence highlighting follows the behaviour described by the <a href="https://github.com/techczech/onlinereaderframework">Online Reader Framework</a>.</p>
<div id="parallel-controls" class="toolbar">
<div class="controls">
<label>Show text <select id="display-language"><option value="both">Both languages</option><option value="cs">Czech</option><option value="en">English</option></select></label>
<button id="listening-button" aria-expanded="true" aria-controls="listening">Hide listening controls</button>
<button id="pair-play">Play</button>
</div>
<div id="listening">
<div class="controls">
<label>Listen in <select id="listening-language"><option value="cs">Czech</option><option value="en">English</option><option value="cs,en">Czech then English</option><option value="en,cs">English then Czech</option></select></label>
<label>At a boundary <select id="boundary"><option value="through">Play through</option><option value="stop">Stop after each pair</option></select></label>
<button id="pair-replay">Replay pair</button></div>
<audio id="pair-audio" controls preload="metadata" aria-label="Current language recording"></audio>
</div>
<p id="pair-status" role="status"></p>
</div>
<div id="parallel-text-area"></div>
<p class="muted">The spoken <span lang="cs">osm</span> (eight) is mapped back to the written numeral 8. Its word onset inside the sentence is estimated.</p>
</section>
