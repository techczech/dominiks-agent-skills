
---
{
 "title":"How to use a compass",
 "intro":"Use the chapter list to move between a short captioned video and its written explanation.",
 "checks":{
  "video-sync":["compass-controls","Play the movie, then select the last written section’s Go to video button.","Playback marks the matching section. Choosing a written section seeks the same recording."],
  "timed-chapters":["compass-controls","Choose a named chapter in the contents.","The movie seeks to the chapter and the page marks its written heading."],
  "media-beside-text":["video-layout","Compare the layout on a wide screen and a phone.","Player and text sit beside each other on wide screens and stack on a phone."],
  "external-media-fallback":["embed-lab","Open the example embed. Then choose Simulate blocked embed and use the direct recording link.","Even with the embed blocked, the source link and complete explanation still work."],
  "video-panel-toggle":["compass-controls","Play the movie, hide the video and then show it again.","Text uses the full width while the hidden player continues. The original position is retained."],
  "skip-and-captions":["video-layout","Use Back 5 seconds, Forward 5 seconds and Captions. Find volume and full screen in the native controls.","Time jumps change the movie clock by five seconds. Captions follow the spoken text."],
  "video-written-companion":["compass-article","Read the three sections with the video hidden. Turn on captions and compare the two.","The explanation and caption track cover the same ideas, and the text stands alone."],
  "video-chapter-contents":["compass-controls","Select Turn the map in Contents and watch until the next chapter.","The active chapter and written section follow playback."],
  "video-speed-menu":["compass-controls","Open the speed menu and try 1.5×.","The recording speeds up. There are more steps above 1× than below."],
  "video-single-language":["video-config","Inspect the edition settings, then look at the lesson controls.","The edition and lesson languages are both English and the lesson has no language switch."],
  "video-author-narration":["outline","Compare the three-point lesson outline with the written companion and the video.","The script and outline are inspectable. The recording is synthesised, so the teacher’s own narration remains to be demonstrated."]
 }
}
---
<section class="box workbench" aria-label="Compass explainer">
<h2>Use a compass with a map</h2>
<p class="muted">Original diagrams and script with synthetic narration · <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a>. Chapter controls follow the <a href="https://github.com/techczech/advent-calendar-engine">Advent Calendar Engine</a> video-day pattern.</p>
<div id="compass-controls" class="toolbar">
<div class="controls">
<button id="video-toggle" aria-controls="video-panel" aria-expanded="true">Hide video</button>
<button id="video-play">Play</button>
<label>Playback speed <select id="video-speed"><option>0.75</option><option selected>1</option><option>1.25</option><option>1.5</option><option>1.75</option><option>2</option></select> ×</label>
</div>
<div id="chapters" class="controls" aria-label="Chapter contents"></div>
<p id="video-state" class="muted"></p>
</div>
<div id="video-layout" class="split" style="margin-top:1rem">
<div id="video-panel">
<video id="compass" src="media/compass.mp4" poster="media/compass.png" controls preload="metadata" playsinline aria-label="Compass explainer video">
<track kind="captions" label="English" srclang="en" src="data:text/vtt;base64,{{captions}}">
</video>
<div class="controls">
<button data-skip="-5">Back 5 seconds</button><button data-skip="5">Forward 5 seconds</button>
<button id="caption-toggle" aria-pressed="false">Captions</button></div>
<p><a href="media/compass.mp4">Open the recording directly</a></p>
</div>
<article id="compass-article" aria-label="Written companion"></article>
</div>
<details id="video-config"><summary>Edition settings</summary><dl><dt>Interface languages</dt><dd>English</dd><dt>Language of the lesson</dt><dd>English</dd></dl></details>
<details id="outline"><summary>Lesson outline and recording source</summary><ol><li>Explain why the needle turns.</li><li>Show how to orient the map.</li><li>Give the reader one local check before using the compass.</li></ol><p>The recording uses synthetic narration. To test this pattern in full, record the teacher delivering their own outline, then check the captions and companion against that recording.</p></details>
</section>
<section class="box workbench" id="embed-lab">
<h2>When an embed is blocked</h2>
<div class="controls"><button id="show-embed">Open example embed</button><button id="block-embed">Simulate blocked embed</button></div>
<div id="embed-slot"></div>
<p><a href="media/compass.mp4">Open the CC0 recording directly</a> · <a href="#compass-article">Read the explanation</a></p>
</section>
