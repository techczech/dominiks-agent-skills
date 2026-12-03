
const pairs = material.pairs;
const player = one('#pair-audio');
let pairIndex = 0;
let languageIndex = 0;
let activeLanguage = 'cs';
let activeSentence = 0;
let boundaryStop = false;
let replay = false;
let loading = false;
let request = 0;
let shown = 'both';
const clocks = {cs: timing['bilingual-cs'], en: timing['bilingual-en']};
const order = () => one('#listening-language').value.split(',');
const range = (language, pair) => clocks[language].filter(cue => cue.id === pairs[pair].id);
const label = language => language === 'cs' ? 'Czech' : 'English';
const numeralOffset = .55;

function drawPairs() {
  one('#parallel-text-area').innerHTML = pairs.map((pair, index) =>
    `<article data-pair="${index}" class="unit"><h3>Pair ${index+1}</h3><div class="${shown === 'both' ? 'split' : ''}">
      ${['cs','en'].filter(language => shown === 'both' || shown === language).map(language =>
        `<div lang="${language}" data-side="${language}"><div class="lang" lang="en">${label(language)}</div>
          ${pair[language].map((sentence, sentenceIndex) =>
          `<button data-sentence="${index}:${language}:${sentenceIndex}"
            style="margin:.25rem .2rem .25rem 0;text-align:left">${escapeHtml(sentence)}</button>`).join('')}
          ${language === 'cs' && pair.id === 'time' ? '<button id="written-eight" lang="en">Hear written <strong>8</strong></button>' : ''}
        </div>`).join('')}
    </div></article>`).join('');
  renderState();
}
function renderState() {
  all('[data-pair]').forEach(block => {
    const match = Number(block.dataset.pair) === pairIndex;
    block.classList.toggle('matched', match);
    all('[data-sentence]', block).forEach(button => {
      const active = button.dataset.sentence === `${pairIndex}:${activeLanguage}:${activeSentence}`;
      button.classList.toggle('current', active);
      button.setAttribute('aria-current', active);
    });
    const eight = one('#written-eight', block);
    if (eight) {
      const wordStart = clocks.cs.find(cue => cue.id === 'time').start + numeralOffset;
      eight.classList.toggle('current', match && activeLanguage === 'cs' &&
        player.currentTime >= wordStart - .09 && player.currentTime <= wordStart + .38);
    }
  });
  const action = player.paused ? 'Play' : 'Pause';
  if (one('#pair-play').textContent !== action) statusText('#pair-play', action);
  const message = `${label(activeLanguage)} · pair ${pairIndex+1}${boundaryStop ? ' · stopped at end of pair' : ''}`;
  if (one('#pair-status').textContent !== message) statusText('#pair-status', message);
}
function playTarget(index, language, sentence = 0, auto = true, offset = 0) {
  const token = ++request;
  pairIndex = index;
  activeLanguage = language;
  activeSentence = sentence;
  boundaryStop = false;
  const cue = range(language, index)[sentence];
  if (player.getAttribute('src') !== `media/bilingual-${language}.mp3`) {
    loading = true;
    player.src = `media/bilingual-${language}.mp3`;
  }
  const ready = () => {
    if (token !== request) return;
    loading = false;
    seek(player, cue.start + offset + .02, auto);
  };
  if (player.readyState > 0) ready();
  else player.addEventListener('loadedmetadata', ready, {once:true});
  renderState();
}
function nextPair() {
  languageIndex = 0;
  playTarget((pairIndex + 1) % pairs.length, order()[0]);
}
function timeChanged() {
  if (loading || player.seeking) return;
  if (boundaryStop) {
    renderState();
    return;
  }
  const cues = range(activeLanguage, pairIndex);
  const end = cues.at(-1).end;
  if (!player.paused && player.currentTime >= end - .09) {
    if (languageIndex >= 0 && languageIndex + 1 < order().length) {
      languageIndex++;
      playTarget(pairIndex, order()[languageIndex]);
      return;
    }
    if (replay || one('#boundary').value === 'stop' || pairIndex === pairs.length - 1) {
      boundaryStop = !replay && pairIndex < pairs.length - 1;
      replay = false;
      player.pause();
      player.currentTime = end - .10;
    } else { nextPair(); return; }
  } else {
    const cue = clocks[activeLanguage].find(item => player.currentTime >= item.start && player.currentTime < item.end);
    if (cue) {
      activeSentence = cue.index;
      pairIndex = pairs.findIndex(pair => pair.id === cue.id);
    }
  }
  renderState();
}
mediaClock(player, timeChanged);
let tick = 0;
function keepInSync(now) {
  if (!player.paused && now - tick >= 45) {
    timeChanged();
    tick = now;
  }
  requestAnimationFrame(keepInSync);
}
requestAnimationFrame(keepInSync);
player.addEventListener('error', () => statusText('#pair-status','The recording could not be loaded.'));
listen('#pair-play', 'click', () => {
  if (!player.paused) player.pause();
  else if (boundaryStop) nextPair();
  else if (player.ended || player.currentTime >= range(activeLanguage,pairIndex).at(-1).end - .13) {
    languageIndex = 0;
    playTarget(pairIndex, order()[0]);
  } else player.play().catch(() => {});
});
listen('#listening-button', 'click', event => {
  const panel = one('#listening');
  panel.hidden = !panel.hidden;
  event.currentTarget.setAttribute('aria-expanded', !panel.hidden);
  event.currentTarget.textContent = panel.hidden ? 'Show listening controls' : 'Hide listening controls';
  event.currentTarget.focus();
});
listen('#pair-replay', 'click', () => { replay = true; languageIndex = 0; playTarget(pairIndex, order()[0]); });
listen('#listening-language', 'change', () => {
  const auto = !player.paused;
  languageIndex = 0;
  replay = false;
  playTarget(pairIndex, order()[0], 0, auto);
});
listen('#display-language', 'change', event => { shown = event.target.value; drawPairs(); });
listen('#parallel-text-area', 'click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  replay = false;
  if (button.id === 'written-eight') {
    languageIndex = order().indexOf('cs');
    playTarget(1, 'cs', 0, true, numeralOffset - .12);
  } else if (button.dataset.sentence) {
    const [pair, language, sentence] = button.dataset.sentence.split(':');
    languageIndex = order().indexOf(language);
    playTarget(Number(pair), language, Number(sentence));
  }
});
drawPairs();
playTarget(0, 'cs', 0, false);
