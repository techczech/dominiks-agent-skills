
---
{
 "title":"A Czech verse to read and practise",
 "intro":"Play a line, switch the help layers, and try a gap without losing your place in this invented Czech verse.",
 "checks":{
   "interlinear-gloss":["lyrics","Turn on Word meanings and narrow the window.","Each gloss wraps with its word, including the displayed punctuation."],
   "layer-visibility":["layers","Start playback. Toggle Grammar and then use Original only.","The line and audio position stay put, and all optional help is hidden by Original only."],
   "line-translation":["layers","Toggle Line translation on and off.","The fluent English remains attached to its Czech line and can be hidden independently."],
   "word-lookup":["lyrics","Tab to a Czech word and press Enter. Close with Escape or click elsewhere.","The word help stays on screen and Escape returns focus to that word."],
   "grammar-help":["layers","Turn on Grammar or open spí.","The note explains the form in context and flags where the form could also be plural."],
   "playback-controls":["song-player","Play and pause. Choose Missing test file, then use Retry or switch back.","Controls follow the media state, and a failed recording shows a retry action."],
   "segment-playback":["song-player","Play the verse, then quickly play two different lines.","The last line selected plays alone, and the rest of the verse does not continue."],
   "whole-text-recording":["song-player","Choose Continuous reading and seek with the native player.","The single-take audio continues across lines. The uncued source has no moving highlight."],
   "speed-and-seek":["song-player","Scrub the player, then set a slower speed and resume.","The seek position stays in recording seconds and speed changes independently."],
   "repeat-segment":["practice","In One line at a time, try Replay, Loop and Stop loop.","Replay runs once. A loop waits between repetitions. Stop loop cancels a pending repeat."],
   "recording-switch":["song-player","Play a line on Rhythm reading, then choose Spoken reading.","The current line stays selected and each labelled source uses its own times. The uncued source still plays."],
   "line-sync":["lyrics","Play the verse and select the third line mid-playback.","The active line follows the player and selecting a line seeks to that line."],
   "word-sync":["lyrics","Play Spoken reading, then turn off Estimated word cues.","The highlight moves word by word with estimated cues and falls back to the active line without them."],
   "whole-page":["lyrics","Select The song, then use Original only.","The complete verse is readable in order even with playback stopped and the inline layers off."],
   "one-line-practice":["practice","Open One line at a time, go Next and switch back to The song.","Practice shows one line with replay and loop. The whole-text view marks the same line."],
   "reading-tabs":["song-tabs","Switch between The song, Exercises and One line at a time during playback.","The player remains available and the current line carries across the activities."],
   "study-activities":["gaps","Open Exercises, select an answer and go back to The song.","Answer feedback is available directly and answering does not alter the reading position."],
   "song-interlinear-lyrics":["lyrics","Turn on all three help layers.","Czech words show glosses with grammar notes and each line has a fluent translation."],
   "song-recording-sources":["song-player","Play the same line from Rhythm reading and Spoken reading.","The same text starts at a different cue in each source. An authorised sung embed would occupy the first source slot."],
   "song-line-playback":["lyrics","Play a lyric line from the line’s Play button.","The chosen source starts at that line and the current line stays marked."],
   "song-reading-layers":["layers","Reload, check the default Grammar setting and turn off Line translation.","Filled switches show visible layers. Grammar starts off and the full translation stays below the lyrics."],
   "song-line-spacing":["lyrics","Turn on Word meanings and Line translation.","In this song layout each gloss sits directly above its word and the translation stays close below its own line."],
   "song-word-timing":["lyrics","Play Spoken reading with Estimated word cues enabled.","Successive word highlights lead the estimated onsets by about ¼ second, with line-only fallback."],
   "song-play-pause":["song-player","Play a lyric line, then pause it from the same button.","The main and active line controls offer Pause while playing and return to Play when paused or ended."],
   "song-day-tabs":["song-tabs","Read the tab order and move across it with the arrow keys.","The song comes first, then line practice, exercises, vocabulary and background."],
   "song-vocabulary-export":["vocab","Open Vocabulary and download each format.","Each file contains the curated words. Anki and Quizlet use two fields, plain CSV adds a note."],
   "song-gap-fill":["gaps","Open Exercises and switch between current line and whole verse.","Each gap offers manually written alternatives and tells you how to check the choice."],
   "song-speed-menu":["song-player","Open the Speed menu.","Rates start at 0.5× and finish at 1.25×, with slower rates listed first."],
   "song-language-switch":["song-language","Switch to Čeština and back.","The language switch is near the top. Tabs and lesson controls change while the verse and English help remain the same."]
 }
}
---
<section class="workbench box" aria-label="Czech verse lesson" id="song-lab">
<p id="song-language" class="controls"><button data-language="cs" lang="cs" aria-pressed="false">Čeština</button><button data-language="en" aria-pressed="true">English</button></p>
<h2 lang="cs">Ráno svítí slunce</h2>
<p class="muted">Invented verse and synthetic recordings · <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a>. Glosses follow the <a href="https://github.com/techczech/Above-the-Line">Above the Line</a> word-by-word pattern. The lesson tabs follow the <a href="https://github.com/techczech/advent-calendar-engine">Advent Calendar Engine</a>.</p>
<div id="song-player">
<div class="controls toolbar">
<label><span data-en="Recording" data-cs="Nahrávka">Recording</span> <select id="song-source">
<option value="cz" data-en="Spoken reading" data-cs="Mluvená verze">Spoken reading</option>
<option value="rhythm" data-en="Rhythm reading" data-cs="Rytmická verze">Rhythm reading</option>
<option value="continuous" data-en="Continuous reading (without cues)" data-cs="Souvislé čtení (bez značek)">Continuous reading (without cues)</option>
<option value="missing" data-en="Missing test file" data-cs="Chybějící zkušební soubor">Missing test file</option>
</select></label>
<label><span data-en="Speed" data-cs="Rychlost">Speed</span> <select id="song-speed">
<option>0.5</option><option>0.65</option><option>0.8</option><option selected>1</option><option>1.25</option>
</select> ×</label>
<button id="song-toggle">Play</button>
<button id="song-retry" hidden data-en="Retry" data-cs="Zkusit znovu">Retry</button>
<output id="song-status" aria-live="polite">Ready</output>
</div>
<audio id="song-audio" controls preload="metadata" aria-label="Verse recording"></audio>
</div>
<div id="song-tabs" class="tabs" role="tablist" aria-label="Verse activities">
<button id="tab-song" role="tab" aria-controls="lyrics" data-panel="lyrics" data-en="The song" data-cs="Písnička">The song</button>
<button id="tab-practice" role="tab" aria-controls="practice" data-panel="practice" data-en="One line at a time" data-cs="Po řádcích">One line at a time</button>
<button id="tab-gaps" role="tab" aria-controls="gaps" data-panel="gaps" data-en="Exercises" data-cs="Cvičení">Exercises</button>
<button id="tab-vocab" role="tab" aria-controls="vocab" data-panel="vocab" data-en="Vocabulary" data-cs="Slovní zásoba">Vocabulary</button>
<button id="tab-about" role="tab" aria-controls="song-about" data-panel="song-about" data-en="About the song" data-cs="O písničce">About the song</button>
</div>
<div id="layers" class="controls toolbar">
<button data-layer="gloss" aria-pressed="true" data-en="Word meanings" data-cs="Významy slov">Word meanings</button>
<button data-layer="translation" aria-pressed="true" data-en="Line translation" data-cs="Překlad řádku">Line translation</button>
<button data-layer="grammar" aria-pressed="false" data-en="Grammar" data-cs="Gramatika">Grammar</button>
<button id="plain" data-en="Original only" data-cs="Jen originál">Original only</button>
<label><input id="word-cues" type="checkbox" checked> <span data-en="Estimated word cues" data-cs="Odhadované značky slov">Estimated word cues</span></label>
</div>
<div id="lyrics" role="tabpanel" aria-labelledby="tab-song">
<div id="song-lines"></div>
<h3 data-en="Full English translation" data-cs="Úplný anglický překlad">Full English translation</h3>
<div id="full-translation" lang="en"></div>
</div>
<div id="practice" role="tabpanel" aria-labelledby="tab-practice" hidden>
<div id="practice-line"></div>
<div class="controls">
<button id="previous-line" data-en="Previous line" data-cs="Předchozí řádek">Previous line</button>
<button id="replay-line" data-en="Replay" data-cs="Zopakovat">Replay</button>
<button id="loop-line" data-en="Loop" data-cs="Opakovat dokola">Loop</button>
<button id="stop-loop" data-en="Stop loop" data-cs="Ukončit opakování">Stop loop</button>
<button id="next-line" data-en="Next line" data-cs="Další řádek">Next line</button></div>
</div>
<div id="gaps" role="tabpanel" aria-labelledby="tab-gaps" hidden>
<p><label><span data-en="Practise" data-cs="Procvičit">Practise</span> <select id="gap-mode"><option value="line" data-en="Current line" data-cs="Aktuální řádek">Current line</option><option value="all" data-en="Whole verse" data-cs="Celá sloka">Whole verse</option></select></label></p>
<div id="gap-list"></div>
</div>
<div id="vocab" role="tabpanel" aria-labelledby="tab-vocab" hidden>
<ul id="vocab-list"></ul>
<div class="controls"><button data-export="anki">Anki CSV</button><button data-export="quizlet" data-en="Quizlet text" data-cs="Text pro Quizlet">Quizlet text</button><button data-export="csv" data-en="Plain CSV" data-cs="Běžný soubor CSV">Plain CSV</button></div></div>
<div id="song-about" role="tabpanel" aria-labelledby="tab-about" hidden>
<p data-en="This four-line verse describes a quiet morning. The recordings use synthetic Czech speech. Rhythm reading adds a simple tone and uses a slower delivery. A real song lesson needs an authorised sung performance and new timings for that performance." data-cs="Čtyři řádky popisují klidné ráno. Nahrávky používají syntetickou češtinu. Rytmická verze přidává jednoduchý tón a pomalejší přednes. Pro skutečnou píseň je třeba povolená zpívaná nahrávka a její vlastní časové značky.">This four-line verse describes a quiet morning. The recordings use synthetic Czech speech. Rhythm reading adds a simple tone and uses a slower delivery. A real song lesson needs an authorised sung performance and new timings for that performance.</p>
</div>
<dialog id="word-help" aria-labelledby="word-title" style="position:fixed;margin:0">
<h3 id="word-title" lang="cs"></h3><p id="word-meaning"></p><p id="word-grammar"></p>
<button id="word-close" data-en="Close word help" data-cs="Zavřít nápovědu">Close word help</button>
</dialog>
</section>
