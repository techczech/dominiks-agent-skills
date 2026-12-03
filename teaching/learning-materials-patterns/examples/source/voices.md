
---
{
 "title":"Voices for a short dialogue",
 "intro":"Compare two versions of the same sentence, then listen to the finished conversation or prepare an extract.",
 "checks":{
  "prepared-speech":["prepared","Play the saved conversation twice, select a different turn and reload.","The file is unchanged, the version and voices are shown and the selected text turn is restored."],
  "on-demand-speech":["clip-lab","Prepare an extract, then change the turn or voice while it says Preparing. Prepare again, Play and Save.","A stale request cannot replace the selected clip. Ready, played and saved are reported separately."],
  "browser-read-aloud":["browser-voice","Choose an available browser voice and read the selected turn.","The recording pauses before browser speech starts. The printed script is available without a voice."],
  "voice-audition":["audition-lab","Play both versions. Choose a voice and tick whether you checked the words.","Both clips say the same words. The delivery choice and transcription check are recorded separately."],
  "speaker-label":["prepared","Play the first two turns.","Ada and Bo label the turns but the narrator does not speak their names."],
  "speaker-voice":["prepared","Play the conversation and compare Ada’s first and last turn with Bo’s answer.","Ada keeps the same synthetic voice across turns, while Bo has a distinct voice."]
 }
}
---
<section class="box workbench" id="prepared">
<h2>Does this bus stop at the library?</h2>
<p class="muted">Invented dialogue and prepared eSpeak NG audio · <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a>. Script v1. Ada uses English US + f3, Bo English GB + m3. Both use rate 145.</p>
<audio id="dialogue" src="media/dialogue.mp3" controls preload="metadata" aria-label="Prepared conversation"></audio>
<div id="turns" class="controls"></div>
<p id="turn-status" role="status"></p>
</section>
<section class="box workbench" id="audition-lab">
<h2>Compare two readings</h2>
<p>Both voices read “Does this bus stop at the library?” Listen for the stress on “library” and the pace.</p>
<div class="controls"><button data-audition="a">Play voice A · US English</button><button data-audition="b">Play voice B · UK English</button></div>
<audio id="audition" controls preload="none" aria-label="Voice comparison recording"></audio>
<div class="controls">
<label>Preferred delivery <select id="preferred"><option value="">Undecided</option><option value="a">Voice A</option><option value="b">Voice B</option></select></label>
<label><input type="checkbox" id="transcription"> I checked the recording against the printed sentence</label>
</div>
<p id="review-status" role="status"></p>
</section>
<section class="box workbench" id="clip-lab">
<h2>Prepare an audio extract</h2>
<p>The extract uses an authorised sample voice already in this page. Preparing it decodes and cuts a new WAV from that source. Free-text speech generation would need an audio-producing voice service.</p>
<div class="controls">
<label>Script <select id="clip-turn"><option value="0">Library question</option><option value="1">Clock tower answer</option><option value="2">Thanks</option></select></label>
<label>Source voice <select id="clip-voice"><option value="cast">Original cast</option><option value="a">Voice A · question only</option><option value="b">Voice B · question only</option></select></label>
<button id="make-clip">Prepare clip</button><button id="play-clip" disabled>Play clip</button><button id="save-clip" disabled>Save WAV</button></div>
<p id="clip-status" role="status">No clip prepared.</p>
</section>
<section class="box workbench" id="browser-voice">
<h2>Read a turn with a browser voice</h2>
<div class="controls"><label>Installed voice <select id="voice-list"><option value="">Device default</option></select></label>
<button id="read-turn">Read selected turn</button><button id="stop-speech">Stop speech</button></div>
<p id="speech-status" role="status"></p>
</section>
