
---
{
 "title":"Take the annotated text with you",
 "intro":"Disconnect the network, play the bundled recording, edit a cue and export a backup you can import in a fresh browser.",
 "checks":{
  "portable-bundle":["portable-reader","Save this handout as a single HTML file. Open it with the network disabled and toggle Word meanings, then play the audio.","The English glosses, lyric text and bundled recording work from the single file."],
  "export-audio":["backup-lab","Mark the clip pending and try Export. Mark it ready, export and import into a fresh browser profile.","Pending clips are reported. The restored annotation and audio share the same stable ID and the restored recording plays."],
  "script-to-timing":["transcript-lab","Compare the sample transcript with the published line. Replay the line and confirm the correction.","The discrepancy stays flagged until you confirm it. The timing attaches to the exact authored line."],
  "cue-editing":["cue-lab","Enter a valid start/end pair and use Preview line, then try an end that overlaps the next line.","The selected span plays. The saved bounds stay unchanged after an invalid edit."],
  "export-image-print":["portable-reader","Switch off Grammar and export a stanza image or open Print preview.","The PNG and printed text reflect the visible layers. Printing includes the full annotated text."]
 }
}
---
<section class="box workbench" id="portable-reader">
<h2>Quiet morning · a portable edition</h2>
<p class="muted">Invented verse and synthetic spoken recording · <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a>. The standalone glossed-text packaging follows the <a href="https://github.com/techczech/Above-the-Line">Above the Line</a> portable example.</p>
<audio id="portable-audio" src="data:audio/mpeg;base64,{{clip}}" controls preload="metadata" aria-label="Bundled spoken reading"></audio>
<div class="controls">
<label><input id="portable-gloss" type="checkbox" checked> Word meanings</label>
<label><input id="portable-grammar" type="checkbox" checked> Grammar</label>
<label><input id="portable-translation" type="checkbox" checked> Line translation</label>
</div>
<div id="portable-lyrics"></div>
<div class="controls"><button id="portable-download">Save this handout as HTML</button><button id="make-image">Export first stanza as PNG</button><button id="print-verse">Print whole verse</button></div>
</section>
<section class="box workbench" id="cue-lab">
<h2>Correct the cue for a line</h2>
<p>Times are seconds in the bundled recording. A line can sit between adjacent cues without overlapping them.</p>
<div class="controls"><label>Line <select id="cue-line"></select></label></div>
<form id="cue-form" class="controls">
<label>Start <input id="cue-start" type="number" min="0" step=".001" required></label>
<label>End <input id="cue-end" type="number" min="0" step=".001" required></label>
<button type="button" id="cue-preview">Preview line</button><button>Save bounds</button>
</form>
<p id="cue-result" role="status"></p>
</section>
<section class="box workbench" id="transcript-lab">
<h2>Map a transcript to the published words</h2>
<dl><dt>Authored line</dt><dd lang="cs">Ráno svítí slunce.</dd><dt>Example automated transcript</dt><dd lang="cs">Ráno svítí měsíc.</dd></dl>
<div class="controls"><button id="verify-listen">Listen to the first line</button><button id="verify-cue">Confirm the recording says slunce</button></div>
<p id="verify-result" role="status">Uncertain match · transcript substitutes měsíc for slunce.</p>
</section>
<section class="box workbench" id="backup-lab">
<h2>Export and restore the annotation and audio</h2>
<p>The attachment contains annotation ID <code>quiet-morning-v1</code>, line IDs and a linked CC0 recording with its voice settings. The export button distinguishes pending audio from ready audio.</p>
<div class="controls">
<label><input id="pending-clip" type="checkbox"> Mark clip pending</label><button id="save-bundle">Export backup</button>
<label>Restore a backup <input id="restore-bundle" type="file" accept=".json,application/json"></label>
</div>
<p id="bundle-result" role="status"></p>
</section>
