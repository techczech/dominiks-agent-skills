
---
{
 "title":"A two-chapter pocket reader",
 "intro":"Move between a poem and a short prose passage. Try the controls for finding, following and returning to a passage.",
 "checks":{
  "follow-reading":["reader-controls","Start playback with Follow on. Scroll the text pane manually, select text, then press Find current.","Normal playback keeps the current unit in view. Scrolling or selecting suspends Follow until you ask to return."],
  "focus-reading":["reader-controls","Select a passage and turn Focus on and off.","Surrounding passages hide and then return. The same passage stays selected and Focus keeps keyboard focus."],
  "slideshow":["reader-controls","Switch to Cards and use Previous and Next passage.","The reader shows one unit at a time and its audio cue matches the selected unit."],
  "section-navigation":["reader-controls","Jump to the bus chapter. Try Next passage in the dock and then Skip 2 seconds.","The chapter and passage controls change the reading unit. The media skip moves only by time."],
  "progress-and-resume":["reader-controls","Listen in both chapters, go back to the first, then reload.","Reading location and the time for each recording are stored separately. Swap chapters to check each clock."],
  "notes-and-marks":["reader-text","Select a passage and save a note or bookmark beneath it. Then export marks.","The note remains attached to the same passage and export includes the text version and stable ID."],
  "compact-responsive-dock":["reader-dock","At 390 px use Play, Previous passage and Next passage. Also try landscape and zoomed text.","The full button names remain usable. The dock stays reachable while the text pane scrolls."],
  "theme":["theme-area","Use Appearance in the page header to try System, Light and Dark. Select a passage and focus a button.","Highlights, glosses and focus remain visible across appearances."],
  "keyboard-controls":["reader-controls","Tab through the reader, activate a button with Enter and type arrows or spaces in a note.","Focus is visible and the dock, search and notes work with keyboard input. Typing and normal browser shortcuts retain their usual meaning."],
  "url-state":["reader-share","Select a passage and turn on Focus, then open the share address shown below.","The selected passage and display mode reopen. Private notes never appear in the URL. An unknown target opens a sensible default."],
  "framework-reader":["reader-controls","Search for foliage, open the result and turn off Word meanings.","The glossed passage shares the publication’s search, controls and reading position. This static example implements the reader behaviour."],
  "reading-unit-choice":["reader-controls","Choose Stanza in the poem. Switch to the bus chapter, where Sentence is the default.","The selected unit scale uses stable IDs and cue ranges. A stanza covers the cue range of both its lines."]
 }
}
---
<section id="theme-area" class="workbench box">
<h2>Poem and prose</h2>
<p class="muted">Invented text and synthetic recordings · <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a>. The reading controls are modelled on the <a href="https://github.com/techczech/onlinereaderframework">Online Reader Framework</a>.</p>
<div id="reader-controls" class="toolbar">
<div class="controls">
<label>Contents <select id="reader-section"><option value="verse">Quiet morning · verse</option><option value="bus">Waiting for the bus · prose</option></select></label>
<label>Step by <select id="reader-unit"></select></label>
<button id="cards-toggle" aria-pressed="false">Cards</button><button id="focus-toggle" aria-pressed="false">Focus</button>
<label><input type="checkbox" id="follow" checked> Follow</label>
<label><input type="checkbox" id="reader-gloss" checked> Word meanings</label>
<button id="find-current">Find current</button>
</div>
<form id="reader-search" role="search" class="controls"><label>Search text and glosses <input id="reader-query" type="search"></label><button>Search</button></form>
<div id="search-results"></div>
</div>
<div id="reader-text" tabindex="0" aria-label="Scrollable reading text" style="max-height:22rem;overflow:auto;overscroll-behavior:contain;margin:.5rem 0"></div>
<div id="reader-dock" class="dock">
<button id="reader-prev">Previous passage</button><button id="reader-play">Play</button><button id="reader-next">Next passage</button>
</div>
<audio id="reader-audio" controls preload="metadata" aria-label="Chapter recording"></audio>
<div class="controls"><button id="media-skip">Skip 2 seconds</button><button id="marks-export">Export notes and bookmarks</button></div>
<p class="muted" id="storage-status">Notes and bookmarks are stored in this browser. Export a copy to take them to another device.</p>
<p id="reader-share">Share this view <a id="reader-url" href="?chapter=verse">Open link to this passage</a> <code id="share-path"></code></p>
</section>
