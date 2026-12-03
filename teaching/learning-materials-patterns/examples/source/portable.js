
const audio = one('#portable-audio');
const sourceBytes = audio.getAttribute('src').split(',')[1];
const clip = {annotationId:'quiet-morning-v1', recordingId:'spoken-cs-v1', mime:'audio/mpeg',
  settings:{engine:'eSpeak NG',voice:'cs',rate:127,licence:'CC0-1.0'}, bytes:sourceBytes};
let cues = timing.cz.map(({id,start,end}) => ({id,start,end}));
let informed = false;
let stopAt;
const layers = {gloss:'#portable-gloss',grammar:'#portable-grammar',translation:'#portable-translation'};
const enabled = name => one(layers[name]).checked;
function drawPortable() {
  one('#portable-lyrics').innerHTML = material.song.map((line,index) =>
    `<div class="unit" data-portable-line="${index}"><div class="wordbank" lang="cs">
    ${line.words.map(([word,gloss,grammar]) =>
      `<span class="word"><strong>${escapeHtml(word)}</strong><span class="gloss" lang="en" ${enabled('gloss')?'':'hidden'}>${escapeHtml(gloss)}</span>
      <span class="grammar" lang="en" ${enabled('grammar')?'':'hidden'}>${escapeHtml(grammar)}</span></span>`).join('')}
    </div><p class="translation" lang="en" ${enabled('translation')?'':'hidden'}>${escapeHtml(line.translation)}</p></div>`).join('');
}
function currentBounds() {
  const index = Number(one('#cue-line').value);
  const from = one('#cue-start');
  const to = one('#cue-end');
  if (!one('#cue-form').reportValidity()) return null;
  const start = Number(from.value);
  const end = Number(to.value);
  const previous = index ? cues[index-1].end : 0;
  const next = cues[index+1]?.start ?? audio.duration ?? timing.cz.at(-1).end;
  if (!(start >= previous && end > start && end <= next + .0001)) {
    statusText('#cue-result','Bounds must be ordered, inside the recording and clear of the adjacent lines.');
    return null;
  }
  return {id:cues[index].id,start,end};
}
function setFields() {
  const cue = cues[Number(one('#cue-line').value)];
  one('#cue-start').value = cue.start;
  one('#cue-end').value = cue.end;
  statusText('#cue-result', `Saved bounds · ${cue.start.toFixed(3)}–${cue.end.toFixed(3)} s`);
}
function playSpan(cue) {
  stopAt = cue.end;
  seek(audio, cue.start+.015, true);
}
mediaClock(audio,() => {
  if (stopAt !== undefined && audio.currentTime >= stopAt - .09 && !audio.paused && !audio.seeking) {
    audio.pause(); stopAt=undefined;
  }
  all('[data-portable-line]').forEach((node,index) => {
    const cue = cues[index];
    node.classList.toggle('current',audio.currentTime>=cue.start && audio.currentTime<cue.end);
  });
});
for (const selector of Object.values(layers)) listen(selector,'change',drawPortable);
one('#cue-line').innerHTML = material.song.map((line,index) =>
  `<option value="${index}">${escapeHtml(line.words.map(word => word[0]).join(' '))}</option>`).join('');
listen('#cue-line','change',setFields);
listen('#cue-preview','click',() => {const cue=currentBounds();if(cue)playSpan(cue);});
listen('#cue-form','submit',event => {
  event.preventDefault();
  const cue = currentBounds();
  if (!cue) return;
  cues[Number(one('#cue-line').value)] = cue;
  setFields();
});
listen('#verify-listen','click',() => playSpan(cues[0]));
listen('#verify-cue','click',() => {
  informed = true;
  statusText('#verify-result','Confirmed · cue attached to the authored line “Ráno svítí slunce.”');
});
listen('#portable-download','click',() => {
  const copy = document.documentElement.cloneNode(true);
  copy.querySelector('#portable-audio').setAttribute('src','data:audio/mpeg;base64,'+sourceBytes);
  download('quiet-morning.html','<!doctype html>\n'+copy.outerHTML,'text/html');
});
listen('#print-verse','click',() => window.print());
listen('#make-image','click',() => {
  const canvas = document.createElement('canvas');
  canvas.width=960; canvas.height=460;
  const context = canvas.getContext('2d');
  context.fillStyle='#f9f7f0';context.fillRect(0,0,960,460);
  context.fillStyle='#222a22'; context.font='36px Georgia';context.fillText('Ráno svítí slunce',42,66);
  let y=126;
  material.song.slice(0,2).forEach(line => {
    let x=42;
    line.words.forEach(([word,gloss,grammar]) => {
      context.font='27px Georgia';context.fillStyle='#222a22';context.fillText(word,x,y);
      context.font='16px system-ui';context.fillStyle='#49564b';
      if(enabled('gloss'))context.fillText(gloss,x,y+24);
      if(enabled('grammar'))context.fillText(grammar,x,y+(enabled('gloss')?49:24),268);
      x+=292;
    });
    if(enabled('translation')) {context.font='italic 21px Georgia';context.fillText(line.translation,42,y+79);}
    y+=132;
  });
  context.font='16px system-ui';context.fillText('Invented verse · CC0 1.0',42,424);
  canvas.toBlob(file => {if(file)download('quiet-morning-stanza.png',file,'image/png');});
});
listen('#save-bundle','click',() => {
  if(one('#pending-clip').checked) {
    statusText('#bundle-result','Audio pending. Wait or mark the prepared clip ready before exporting.');
    return;
  }
  const annotation = {id:clip.annotationId,version:1,cues,alignmentConfirmed:informed};
  download('quiet-morning-backup.json',JSON.stringify({schema:1,annotation,recording:clip},null,2),'application/json');
  statusText('#bundle-result','Exported annotation quiet-morning-v1 and its linked recording.');
});
listen('#restore-bundle','change',async event => {
  const file=event.target.files[0];
  if(!file)return;
  try {
    if (file.size > 2000000) throw new Error('File too large');
    const saved=JSON.parse(await file.text());
    const {annotation,recording}=saved;
    if(saved.schema!==1 || annotation.id!==clip.annotationId || annotation.version!==1 ||
      recording.annotationId!==annotation.id || recording.recordingId!==clip.recordingId ||
      recording.mime!==clip.mime || recording.bytes!==sourceBytes) throw new Error('Unmatched recording');
    if(!Array.isArray(annotation.cues) || annotation.cues.length!==cues.length ||
      annotation.cues.some((cue,i) => cue.id!==timing.cz[i].id || !Number.isFinite(cue.start) ||
        !Number.isFinite(cue.end) || cue.start<(i ? annotation.cues[i-1].end : 0) ||
        cue.end<=cue.start || cue.end>timing.cz.at(-1).end+.3)) throw new Error('Invalid line cues');
    cues=annotation.cues;
    informed=Boolean(annotation.alignmentConfirmed);
    statusText('#verify-result',informed ? 'Confirmed · saved cue attached to the authored line.' :
      'Uncertain match · transcript substitutes měsíc for slunce.');
    audio.pause();
    audio.src='data:audio/mpeg;base64,'+recording.bytes;
    setFields();
    statusText('#bundle-result','Restored quiet-morning-v1. The annotation IDs and recording bytes match.');
  } catch {statusText('#bundle-result','Could not restore this file. The annotation IDs, cue bounds or recording did not match this edition.');}
});
drawPortable();
setFields();
