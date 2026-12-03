
const dialogue = one('#dialogue');
const audition = one('#audition');
const cues = timing.dialogue;
let selected = Math.min(cues.length-1, Math.max(0, store.get('voice-turn', 0)));
let clip;
let clipPlayed = false;
let clipSaved = false;
let generation = 0;
let browserVoices = [];
const extracted = new Audio();
const speechEngine = window.speechSynthesis;

function pauseOthers(keep) {
  [dialogue, audition, extracted].filter(media => media !== keep).forEach(media => media.pause());
  if (keep !== 'speech') speechEngine?.cancel();
}
function showTurn(index) {
  selected = index;
  store.set('voice-turn', index);
  all('[data-turn]').forEach(button => button.setAttribute('aria-pressed', Number(button.dataset.turn) === index));
  const turn = material.dialogue[index];
  if (one('#turn-status').textContent !== `Selected turn · ${turn.role} · ${index+1}`) {
    statusText('#turn-status', `Selected turn · ${turn.role} · ${index+1}`);
  }
}
one('#turns').innerHTML = material.dialogue.map((row,index) =>
  `<button data-turn="${index}"><strong>${row.role}</strong> · ${escapeHtml(row.text)}</button>`).join('');
all('[data-turn]').forEach(button => button.addEventListener('click', () => {
  const index = Number(button.dataset.turn);
  pauseOthers(dialogue);
  showTurn(index);
  seek(dialogue, cues[index].start + .04, true);
}));
showTurn(selected);
seek(dialogue, cues[selected].start + .04);
dialogue.addEventListener('playing', () => pauseOthers(dialogue));
dialogue.addEventListener('timeupdate', () => {
  const index = cues.findIndex(cue => dialogue.currentTime >= cue.start && dialogue.currentTime < cue.end);
  if (index >= 0 && index !== selected) showTurn(index);
});
all('[data-audition]').forEach(button => button.addEventListener('click', () => {
  pauseOthers(audition);
  audition.src = 'media/audition-' + button.dataset.audition + '.mp3';
  audition.play().catch(() => {});
}));
audition.addEventListener('playing', () => pauseOthers(audition));
const review = store.get('voice-review', {choice: '', checked: false});
one('#preferred').value = review.choice;
one('#transcription').checked = review.checked;
function reviewVoice() {
  const choice = one('#preferred').value;
  const checked = one('#transcription').checked;
  const saved = store.set('voice-review', {choice, checked});
  statusText('#review-status', `${choice ? 'Voice ' + choice.toUpperCase() : 'Undecided'} · Words ${checked ? 'checked' : 'unchecked'} · ${saved ? 'stored in this browser' : 'current visit only'}`);
}
listen('#preferred','change',reviewVoice);
listen('#transcription','change',reviewVoice);
reviewVoice();

function resetClip() {
  generation++;
  extracted.pause();
  if (extracted.src.startsWith('blob:')) URL.revokeObjectURL(extracted.src);
  extracted.removeAttribute('src');
  clip = undefined;
  clipPlayed = false;
  clipSaved = false;
  one('#save-clip').disabled = true;
  one('#play-clip').disabled = true;
  statusText('#clip-status', 'No clip prepared for this selection.');
}
function showClip() {
  statusText('#clip-status', `Ready · ${clipPlayed ? 'played' : 'unplayed'} · ${clipSaved ? 'WAV download requested' : 'not saved'}`);
}
function waveBytes(buffer, cue) {
  const first = Math.round(cue.start * buffer.sampleRate);
  const last = Math.min(buffer.length, Math.round(cue.end * buffer.sampleRate));
  const samples = buffer.getChannelData(0).subarray(first,last);
  const bytes = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(bytes);
  for (const [offset, tag] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']]) {
    [...tag].forEach((character, index) => view.setUint8(offset+index,character.charCodeAt(0)));
  }
  for (const [offset,value] of [[4,bytes.byteLength-8],[16,16],[24,buffer.sampleRate],
    [28,buffer.sampleRate*2],[40,samples.length*2]]) view.setUint32(offset,value,true);
  for (const [offset,value] of [[20,1],[22,1],[32,2],[34,16]]) view.setUint16(offset,value,true);
  samples.forEach((sample,index) => view.setInt16(44+index*2,Math.max(-1,Math.min(1,sample))*32767,true));
  return bytes;
}
listen('#clip-turn','change',resetClip);
listen('#clip-voice','change',resetClip);
listen('#make-clip','click',async () => {
  resetClip();
  const requestId = generation;
  const voice = one('#clip-voice').value;
  const index = Number(one('#clip-turn').value);
  if (voice !== 'cast' && index > 0) {
    statusText('#clip-status','The audition voices only recorded the library question.');
    return;
  }
  statusText('#clip-status','Preparing…');
  let context;
  try {
    const stem = voice === 'cast' ? 'dialogue' : 'audition-' + voice;
    const encoded = recordingBytes[stem];
    const sound = Uint8Array.from(atob(encoded), byte => byte.charCodeAt(0));
    context = new AudioContext();
    const [decoded] = await Promise.all([context.decodeAudioData(sound.buffer),
      new Promise(resolve => setTimeout(resolve, 550))]);
    if (requestId !== generation) return;
    clip = waveBytes(decoded, timing[stem][voice === 'cast' ? index : 0]);
    extracted.src = URL.createObjectURL(new Blob([clip], {type:'audio/wav'}));
    one('#save-clip').disabled = false;
    one('#play-clip').disabled = false;
    showClip();
  } catch {
    if (requestId === generation) statusText('#clip-status','Audio extraction is unavailable in this browser.');
  } finally {
    if (context) await context.close();
  }
});
listen('#play-clip','click',() => { pauseOthers(extracted); extracted.play().catch(() => {}); });
extracted.addEventListener('playing', () => { clipPlayed = true; showClip(); });
listen('#save-clip','click',() => {
  download(`${material.dialogue[Number(one('#clip-turn').value)].id}-${one('#clip-voice').value}.wav`,clip,'audio/wav');
  clipSaved = true;
  showClip();
});
function pickVoices() {
  browserVoices = speechEngine?.getVoices() ?? [];
  one('#voice-list').innerHTML = '<option value="">Device default</option>' +
    browserVoices.map((voice,index) => `<option value="${index}">${escapeHtml(voice.name)} (${escapeHtml(voice.lang)})</option>`).join('');
  if (!browserVoices.length) statusText('#speech-status','No installed voices reported yet. You can still read the printed dialogue.');
}
speechEngine?.addEventListener('voiceschanged',pickVoices);
pickVoices();
listen('#read-turn','click',() => {
  pauseOthers('speech');
  if (!speechEngine || !browserVoices.length) {
    statusText('#speech-status','No browser voice available. The prepared recording and printed dialogue are above.');
    return;
  }
  speechEngine.cancel();
  const utterance = new SpeechSynthesisUtterance(material.dialogue[selected].text);
  const index = one('#voice-list').value;
  if (index !== '') utterance.voice = browserVoices[Number(index)];
  utterance.lang = utterance.voice?.lang ?? 'en-GB';
  utterance.onstart = () => statusText('#speech-status','Reading aloud…');
  utterance.onend = () => statusText('#speech-status','Finished reading.');
  utterance.onerror = () => statusText('#speech-status','Browser speech ended or was unavailable.');
  speechEngine.speak(utterance);
});
listen('#stop-speech','click',() => { speechEngine?.cancel(); statusText('#speech-status','Speech stopped.'); });
