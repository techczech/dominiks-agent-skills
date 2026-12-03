
const song = material.song;
const player = one('#song-audio');
const source = one('#song-source');
const layerState = {gloss:true, translation:true, grammar:false};
let lineIndex = 0;
let locale = 'en';
let mode = 'through';
let loopTimer;
let wordOpener;
let retryPosition = 0;
let currentMessage = '';

function songLabel(en, cs) { return locale === 'cs' ? cs : en; }
function songStatus(en, cs) {
  currentMessage = [en, cs];
  statusText('#song-status', songLabel(en, cs));
}
function lyricLine(line, index) {
  const words = line.words.map(([word, gloss, grammar], wordIndex) =>
    `<button class="word" data-word="${index}:${wordIndex}" aria-label="${escapeHtml(word)}">
      <span class="gloss" lang="en">${escapeHtml(gloss)}</span><strong lang="cs">${escapeHtml(word)}</strong>
      <span class="grammar" lang="en">${escapeHtml(grammar)}</span></button>`).join('');
  return `<article class="unit" data-lyric="${index}"><div class="controls">
    <button data-play-line="${index}">Play line ${index+1}</button></div>
    <div class="wordbank">${words}</div><p class="translation" lang="en">${escapeHtml(line.translation)}</p></article>`;
}
function syncLayers() {
  for (const [layer, active] of Object.entries(layerState)) {
    all(`#song-lab .${layer}`).forEach(node => { node.hidden = !active; });
    one(`[data-layer="${layer}"]`).setAttribute('aria-pressed', active);
  }
}
function drawPractice() {
  if (one('#practice-line').firstElementChild?.dataset.lyric !== String(lineIndex)) {
    one('#practice-line').innerHTML = lyricLine(song[lineIndex], lineIndex);
    syncLayers();
  }
}
function drawGaps() {
  const indices = one('#gap-mode').value === 'all' ? song.map((_, index) => index) : [lineIndex];
  one('#gap-list').innerHTML = indices.map(index => {
    const line = song[index];
    const position = line.gap;
    const prompt = line.words.map(([word], wordIndex) =>
      wordIndex === position ? '____' : escapeHtml(word)).join(' ');
    return `<div class="unit"><p lang="cs">${prompt}</p><div class="controls">
      ${line.options.map(option => `<button lang="cs" data-gap="${index}" data-option="${option}">${option}</button>`).join('')}
      <output id="answer-${index}" aria-live="polite"></output></div></div>`;
  }).join('');
}
function selectLine(index) {
  if (index === lineIndex) return;
  lineIndex = index;
  drawPractice();
  if (!one('#gaps').hidden && one('#gap-mode').value === 'line') drawGaps();
}
function cancelLoop() {
  clearTimeout(loopTimer);
  loopTimer = undefined;
}
function phrase(index, nextMode) {
  cancelLoop();
  const cues = timing[source.value];
  if (!cues) {
    songStatus('This source has no line cues.', 'Tato nahrávka nemá značky řádků.');
    return;
  }
  mode = nextMode;
  selectLine(index);
  seek(player, cues[index].start + .015, true);
}
function switchSource() {
  const resume = !player.paused;
  player.pause();
  cancelLoop();
  mode = 'through';
  retryPosition = timing[source.value]?.[lineIndex]?.start ?? 0;
  one('#song-retry').hidden = true;
  songStatus('Loading…', 'Načítání…');
  if (source.value === 'missing') {
    // A corrupt local data URL exercises the media-element failure path without a failed HTTP request.
    player.src = 'data:audio/mpeg;base64,AA==';
    return;
  }
  player.src = `media/${source.value}.mp3`;
  seek(player, retryPosition + .015, resume);
  syncSong();
}
function syncSong() {
  const cues = timing[source.value];
  const seconds = player.currentTime;
  if (!player.paused && mode !== 'through' && cues && seconds >= cues[lineIndex].end - .055) {
    const repeated = mode === 'loop';
    player.pause();
    if (repeated && loopTimer === undefined) {
      const target = lineIndex;
      loopTimer = setTimeout(() => phrase(target, 'loop'), 650);
    }
  }
  if (mode === 'through' && !player.seeking && cues && player.readyState > 0) {
    const index = cues.findIndex(cue => seconds >= cue.start && seconds < cue.end);
    if (index >= 0) selectLine(index);
  }
  const playing = !player.paused && !player.ended;
  const activeCue = cues?.[lineIndex];
  all('[data-lyric]').forEach(block => {
    const selected = Number(block.dataset.lyric) === lineIndex;
    block.classList.toggle('current', selected && Boolean(cues));
    const button = one('[data-play-line]', block);
    const action = playing && selected && cues ? songLabel('Pause line', 'Pozastavit řádek') : songLabel('Play line', 'Přehrát řádek');
    const label = `${action} ${Number(block.dataset.lyric)+1}`;
    if (button.textContent !== label) button.textContent = label;
    const wordIndex = selected && playing && activeCue && one('#word-cues').checked
      ? Math.min(2, Math.max(0, Math.floor((seconds - activeCue.start + .25) / ((activeCue.end - activeCue.start - .4) / 3))))
      : -1;
    all('[data-word]', block).forEach((word, index) => word.classList.toggle('current', index === wordIndex));
  });
  const action = playing ? songLabel('Pause', 'Pozastavit') : songLabel('Play', 'Přehrát');
  if (one('#song-toggle').textContent !== action) statusText('#song-toggle', action);
}
function changeLocale(language) {
  locale = language;
  one('#song-lab').lang = language;
  all('[data-language]').forEach(button => button.setAttribute('aria-pressed', button.dataset.language === language));
  all('#song-lab [data-en]').forEach(node => node.textContent = node.dataset[language]);
  one('#song-audio').setAttribute('aria-label',songLabel('Verse recording','Nahrávka sloky'));
  one('#song-tabs').setAttribute('aria-label',songLabel('Verse activities','Činnosti ke sloce'));
  if (currentMessage.length) songStatus(...currentMessage);
  syncSong();
}
one('#song-lines').innerHTML = song.map(lyricLine).join('');
one('#full-translation').innerHTML = song.map(line => `<div>${escapeHtml(line.translation)}</div>`).join('');
const vocab = [
  ['slunce', 'sun', 'Neuter noun'], ['tiše', 'quietly', 'Adverb'],
  ['listí', 'foliage', 'Collective noun'], ['probudit se', 'to wake up', 'Perfective verb']
];
one('#vocab-list').innerHTML = vocab.map(([word, gloss]) => `<li><strong lang="cs">${word}</strong> · ${gloss}</li>`).join('');
drawPractice();
drawGaps();
const chooseSongTab = tabs(one('#song-tabs'), 'lyrics');
function revealSongPanel() {
  const target = document.getElementById(location.hash.slice(1));
  const area = target?.dataset.demoArea ? document.getElementById(target.dataset.demoArea) : target;
  const panel = area?.closest('[role="tabpanel"]');
  if (panel) {
    chooseSongTab(panel.id);
    if (target === area) panel.scrollIntoView({block:'start'});
  }
}
window.addEventListener('hashchange',revealSongPanel);
one('.checks').addEventListener('click',event => {
  const link = event.target.closest('a[href^="#"]');
  const target = link && document.getElementById(link.hash.slice(1));
  if (target?.getAttribute('role') === 'tabpanel') chooseSongTab(target.id);
});
listen('#song-tabs', 'tab-change', event => {
  cancelLoop();
  if (mode === 'loop') mode = 'line';
  if (event.detail === 'gaps') drawGaps();
  if (event.detail === 'lyrics') syncSong();
});
syncLayers();
switchSource();
let previousTick = 0;
function smoothSync(now) {
  if (!player.paused && now - previousTick >= 45) {
    syncSong();
    previousTick = now;
  }
  requestAnimationFrame(smoothSync);
}
requestAnimationFrame(smoothSync);
mediaClock(player, syncSong);
player.addEventListener('ended', () => {
  if (mode === 'loop' && loopTimer === undefined) loopTimer = setTimeout(() => phrase(lineIndex, 'loop'), 650);
});
for (const [event, en, cs] of [['waiting','Loading…','Načítání…'],['canplay','Ready','Připraveno'],
  ['playing','Playing','Přehrává se'],['pause','Paused','Pozastaveno'],['ended','Ended','Konec']]) {
  player.addEventListener(event, () => songStatus(en, cs));
}
player.addEventListener('error', () => {
  songStatus('Recording unavailable.', 'Nahrávka není dostupná.');
  one('#song-retry').hidden = false;
});
listen('#song-source', 'change', switchSource);
listen('#song-speed', 'change', event => { player.playbackRate = Number(event.target.value); });
player.addEventListener('loadedmetadata', () => { player.playbackRate = Number(one('#song-speed').value); });
listen('#song-retry', 'click', switchSource);
listen('#song-toggle', 'click', () => {
  cancelLoop();
  if (!player.paused) { mode = 'line' === mode ? 'line' : 'through'; player.pause(); return; }
  if (mode === 'loop') mode = 'through';
  player.play().catch(() => {});
});
function stepLine(step) {
  cancelLoop();
  player.pause();
  mode = 'line';
  selectLine(Math.max(0,Math.min(song.length-1,lineIndex+step)));
  const cue = timing[source.value]?.[lineIndex];
  if (cue) seek(player,cue.start + .015);
  syncSong();
}
listen('#previous-line', 'click', () => stepLine(-1));
listen('#next-line', 'click', () => stepLine(1));
listen('#replay-line', 'click', () => phrase(lineIndex, 'line'));
listen('#loop-line', 'click', () => phrase(lineIndex, 'loop'));
listen('#stop-loop', 'click', () => { cancelLoop(); mode = 'line'; player.pause(); });
listen('#plain', 'click', () => { Object.keys(layerState).forEach(key => { layerState[key] = false; }); syncLayers(); });
listen('#gap-mode', 'change', drawGaps);
const wordHelp = one('#word-help');
wordHelp.addEventListener('close', () => wordOpener?.focus());
listen('#word-close', 'click', () => wordHelp.close());
document.addEventListener('keydown', event => { if (event.key === 'Escape' && wordHelp.open) wordHelp.close(); });
one('#song-lab').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) {
    if (wordHelp.open && !wordHelp.contains(event.target)) wordHelp.close();
    return;
  }
  if (button.dataset.layer) {
    layerState[button.dataset.layer] = !layerState[button.dataset.layer];
    syncLayers();
  }
  if (button.dataset.language) changeLocale(button.dataset.language);
  if (button.dataset.playLine !== undefined) {
    const index = Number(button.dataset.playLine);
    if (!player.paused && index === lineIndex) { cancelLoop(); mode = 'line'; player.pause(); }
    else phrase(index, 'line');
  }
  if (button.dataset.word) {
    const [line, index] = button.dataset.word.split(':').map(Number);
    const [word, gloss, grammar] = song[line].words[index];
    wordOpener = button;
    statusText('#word-title', word);
    statusText('#word-meaning', gloss);
    statusText('#word-grammar', grammar);
    if (!wordHelp.open) wordHelp.show();
    const rect = button.getBoundingClientRect();
    wordHelp.style.left = `${Math.max(8, Math.min(rect.left, innerWidth - wordHelp.offsetWidth - 8))}px`;
    wordHelp.style.top = `${Math.max(8, Math.min(rect.bottom + 6, innerHeight - wordHelp.offsetHeight - 8))}px`;
    one('#word-close').focus();
  } else if (wordHelp.open && !wordHelp.contains(button)) wordHelp.close();
  if (button.dataset.gap !== undefined) {
    const index = Number(button.dataset.gap);
    const line = song[index];
    const correct = line.words[line.gap][0].replace(/[.!?]$/, '') === button.dataset.option;
    statusText(`#answer-${index}`, correct ? songLabel('Correct.', 'Správně.') : songLabel('Try the line again.', 'Zkuste řádek znovu.'));
  }
  const format = button.dataset.export;
  if (format) {
    const rows = format === 'csv' ? [['Czech','English','Note'], ...vocab] : vocab.map(row => row.slice(0,2));
    const separator = format === 'quizlet' ? '\t' : ',';
    const data = rows.map(row => row.map(value => format === 'quizlet' ? value : `"${value.replaceAll('"','""')}"`).join(separator)).join('\r\n');
    download(`vocabulary-${format}.${format === 'quizlet' ? 'txt' : 'csv'}`, data);
  }
});
document.addEventListener('click', event => {
  if (wordHelp.open && !one('#song-lab').contains(event.target)) wordHelp.close();
});
revealSongPanel();
