
const player = one('#reader-audio');
const versions = {
  verse: {file:'cz', defaultUnit:'line', supported:[['line','Line'],['stanza','Stanza']]},
  bus: {file:'bilingual-en',defaultUnit:'sentence', supported:[['sentence','Sentence'],['pair','Meaning pair']]}
};
const url = new URL(location.href);
const restored = store.get('reading-position', {});
let section = Object.hasOwn(versions,url.searchParams.get('chapter')) ? url.searchParams.get('chapter') :
  Object.hasOwn(versions,restored.chapter) ? restored.chapter : 'verse';
let scale = versions[section].defaultUnit;
const requestedScale = url.searchParams.get('unit') ?? restored.scale;
if (versions[section].supported.some(([id]) => id === requestedScale)) scale = requestedScale;
let index = 0;
let focusMode = url.searchParams.get('focus') === '1';
let cards = url.searchParams.get('cards') === '1';
let marks = store.get('reader-marks', {});
const clocks = store.get('reading-clock', {});
let loading = true;
let chapterRequest = 0;

function makeUnits() {
  if (section === 'verse') {
    const lines = material.song.map((line,i) => ({
      id:line.id, lines:[line], start:timing.cz[i].start, end:timing.cz[i].end
    }));
    if (scale === 'line') return lines;
    return [0,2].map(i => ({id:`stanza-${i/2+1}`, lines:[...lines[i].lines,...lines[i+1].lines],
      start:lines[i].start,end:lines[i+1].end}));
  }
  const rows = timing['bilingual-en'];
  if (scale === 'sentence') return rows.map(cue => ({...cue, id:`${cue.id}-${cue.index+1}`, plain:[cue.text]}));
  return material.pairs.map(pair => {
    const matching = rows.filter(cue => cue.id === pair.id);
    return {id:pair.id, start:matching[0].start, end:matching.at(-1).end, plain:pair.en};
  });
}
let units = makeUnits();
const initial = units.findIndex(unit => unit.id === (url.searchParams.get('at') ?? restored.at));
if (initial >= 0) index = initial;
else if (!url.searchParams.has('at') && clocks[versions[section].file]) {
  index = Math.max(0,units.findIndex(unit => clocks[versions[section].file] >= unit.start && clocks[versions[section].file] < unit.end));
}
function canonical() {
  const params = new URLSearchParams({chapter:section,unit:scale,at:units[index].id});
  if (focusMode) params.set('focus','1');
  if (cards) params.set('cards','1');
  one('#reader-url').href = `?${params}`;
  statusText('#share-path', `?${params}`);
  store.set('reading-position',{chapter:section, scale, at:units[index].id});
}
function selectedMarkup(unit) {
  const record = marks[`${section}:${unit.id}`] ?? {note:'',bookmark:false};
  return `<form data-mark="${unit.id}" class="controls" style="margin-top:.4rem">
    <label>Note on this passage <input name="note" value="${escapeHtml(record.note)}"></label>
    <button>Save note</button><button type="button" data-bookmark aria-pressed="${record.bookmark}">Bookmark</button>
    <output aria-live="polite"></output></form>`;
}
function drawReader() {
  one('#reader-section').value = section;
  one('#reader-unit').innerHTML = versions[section].supported.map(([id,label]) =>
    `<option value="${id}">${label}</option>`).join('');
  one('#reader-unit').value = scale;
  one('#reader-text').innerHTML = units.map((unit,i) => `<article class="unit" data-reader-unit="${i}">
    <button data-go="${i}">${scale[0].toUpperCase()+scale.slice(1)} ${i+1}</button>
    ${unit.lines ? unit.lines.map(line => `<div class="wordbank" lang="cs">${line.words.map(([word,gloss]) =>
      `<span class="word"><span>${escapeHtml(word)}</span><span class="gloss" lang="en">${escapeHtml(gloss)}</span></span>`).join('')}</div>`).join('')
      : unit.plain.map(sentence => `<p>${escapeHtml(sentence)}</p>`).join('')}
    ${selectedMarkup(unit)}</article>`).join('');
  updateDisplay();
}
function updateDisplay() {
  const narrow = focusMode || cards;
  all('[data-reader-unit]').forEach(block => {
    const active = Number(block.dataset.readerUnit) === index;
    block.hidden = narrow && !active;
    block.classList.toggle('current',active);
    one('[data-go]',block).setAttribute('aria-current',active);
  });
  one('#focus-toggle').setAttribute('aria-pressed',focusMode);
  one('#cards-toggle').setAttribute('aria-pressed',cards);
  all('#reader-text .gloss').forEach(gloss => {gloss.hidden = !one('#reader-gloss').checked;});
  one('#reader-prev').disabled = index === 0;
  one('#reader-next').disabled = index === units.length - 1;
  canonical();
}
function reveal() {
  const reader = one('#reader-text');
  const current = one(`[data-reader-unit="${index}"]`);
  const frame = reader.getBoundingClientRect();
  const rect = current.getBoundingClientRect();
  if (rect.top < frame.top || rect.bottom > frame.bottom) {
    const delta = rect.top - frame.top;
    reader.scrollBy({top:delta, behavior:'instant'});
  }
}
function jump(candidate, play = false) {
  index = Math.max(0,Math.min(units.length-1,candidate));
  updateDisplay();
  seek(player,units[index].start + .025,play);
  reveal();
}
function loadChapter(time, play = false) {
  const token = ++chapterRequest;
  loading = true;
  player.src = `media/${versions[section].file}.mp3`;
  player.addEventListener('loadedmetadata', () => {
    if (token !== chapterRequest) return;
    loading = false;
    seek(player,time,play);
  },{once:true});
}
function swapChapter(chapter) {
  section = chapter;
  scale = versions[section].defaultUnit;
  units = makeUnits();
  const time = clocks[versions[section].file] ?? 0;
  index = Math.max(0,units.findIndex(unit => time >= unit.start && time < unit.end));
  loadChapter(time);
  drawReader();
  reveal();
}
function toggleFollowOff() { one('#follow').checked = false; }
one('#reader-text').addEventListener('wheel',toggleFollowOff,{passive:true});
one('#reader-text').addEventListener('touchmove',toggleFollowOff,{passive:true});
one('#reader-text').addEventListener('pointerdown', event => {
  // A scrollbar drag also counts as manual browsing.
  if (event.target === event.currentTarget) toggleFollowOff();
});
one('#reader-text').addEventListener('keydown',event => {
  if (event.target === event.currentTarget && ['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(event.key)) toggleFollowOff();
});
document.addEventListener('selectionchange',() => {
  const selection = document.getSelection();
  if (!selection.isCollapsed && one('#reader-text').contains(selection.anchorNode)) toggleFollowOff();
});
listen('#find-current','click',() => {one('#follow').checked=true; reveal();});
listen('#reader-section','change',event => swapChapter(event.target.value));
listen('#reader-unit','change',event => {
  const old = units[index].start;
  scale = event.target.value;
  units = makeUnits();
  index = Math.max(0,units.findIndex(unit => old >= unit.start && old < unit.end));
  drawReader(); reveal();
});
listen('#cards-toggle','click',() => {cards=!cards;updateDisplay();reveal();});
listen('#focus-toggle','click',() => {focusMode=!focusMode;updateDisplay();reveal();});
listen('#reader-gloss','change',updateDisplay);
listen('#reader-prev','click',() => jump(index-1,!player.paused));
listen('#reader-next','click',() => jump(index+1,!player.paused));
listen('#reader-play','click',() => player.paused ? player.play().catch(() => {}) : player.pause());
listen('#media-skip','click',() => seek(player,Math.min(player.duration || 0,player.currentTime+2)));
listen('#reader-search','submit',event => {
  event.preventDefault();
  const query = one('#reader-query').value.trim().toLowerCase();
  if (!query) {statusText('#search-results','Enter a word or phrase.');return;}
  const found = [];
  material.song.forEach(row => {
    if ([...row.words.flat(),row.translation].some(text => text.toLowerCase().includes(query))) {
      found.push(['verse',row.id,row.words.map(word => word[0]).join(' ')]);
    }
  });
  timing['bilingual-en'].forEach(row => {
    if (row.text.toLowerCase().includes(query)) found.push(['bus',`${row.id}-${row.index+1}`,row.text]);
  });
  one('#search-results').innerHTML = found.length ? found.map(([chapter,id,text]) =>
    `<a href="?chapter=${chapter}&unit=${versions[chapter].defaultUnit}&at=${id}">${escapeHtml(text)}</a>`).join('<br>') : 'No matching passages.';
});
listen('#reader-text','click',event => {
  const button = event.target.closest('button');
  if (button?.dataset.go !== undefined) jump(Number(button.dataset.go),!player.paused);
  const form = button?.closest('[data-mark]');
  if (button?.hasAttribute('data-bookmark')) saveMark(form,true);
});
listen('#reader-text','submit',event => {event.preventDefault();saveMark(event.target,false);});
function saveMark(form, toggle) {
  const id = `${section}:${form.dataset.mark}`;
  const bookmark = one('[data-bookmark]',form);
  const marked = toggle ? bookmark.getAttribute('aria-pressed') !== 'true' : bookmark.getAttribute('aria-pressed') === 'true';
  marks[id] = {note:form.elements.note.value, bookmark:marked, version:'1'};
  bookmark.setAttribute('aria-pressed',marked);
  one('output',form).textContent = store.set('reader-marks',marks) ? 'Saved in this browser.' : 'Kept for this visit. Export to keep a copy.';
}
listen('#marks-export','click',() => download('pocket-reader-marks.json',JSON.stringify(marks,null,2),'application/json'));
mediaClock(player,() => {
  statusText('#reader-play',player.paused ? 'Play' : 'Pause');
  if (loading || player.seeking) return;
  const key = versions[section].file;
  clocks[key] = player.currentTime;
  store.set('reading-clock',clocks);
  const active = units.findIndex(unit => player.currentTime >= unit.start && player.currentTime < unit.end);
  if (active >= 0 && active !== index) {
    index = active;
    updateDisplay();
    if(one('#follow').checked) reveal();
  }
});
drawReader();
const file = versions[section].file;
const savedTime = Number(clocks[file]);
loadChapter(!url.searchParams.has('at') && savedTime >= units[index].start && savedTime < units[index].end
  ? savedTime : units[index].start+.025);
reveal();
