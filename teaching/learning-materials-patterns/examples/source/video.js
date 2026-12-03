
const compass = one('#compass');
const chapters = timing.video;
let chapterIndex = 0;
one('#chapters').innerHTML = chapters.map((chapter,index) =>
  `<button data-chapter="${index}">${escapeHtml(chapter.title)}</button>`).join('');
one('#compass-article').innerHTML = chapters.map((chapter,index) =>
  `<section class="unit" data-video-section="${index}" id="${chapter.id}" tabindex="-1"><h3>${escapeHtml(chapter.title)}</h3>
    <p>${escapeHtml(chapter.text)}</p><button data-text-chapter="${index}">Go to video · ${escapeHtml(chapter.title)}</button></section>`).join('');

function setChapter(index) {
  chapterIndex = index;
  all('[data-chapter]').forEach(button => {
    const active = Number(button.dataset.chapter) === index;
    button.setAttribute('aria-current',active);
    button.classList.toggle('current',active);
  });
  all('[data-video-section]').forEach(section => section.classList.toggle('current',Number(section.dataset.videoSection) === index));
}
function chapterJump(index, scroll) {
  const play = !compass.paused;
  seek(compass,chapters[index].start + .03,play);
  setChapter(index);
  if (scroll) one(`[data-video-section="${index}"]`).scrollIntoView({block:'nearest'});
}
mediaClock(compass,() => {
  const match = chapters.findLastIndex(chapter => compass.currentTime >= chapter.start);
  if (match >= 0 && match !== chapterIndex) setChapter(match);
  statusText('#video-play',compass.paused ? 'Play' : 'Pause');
  statusText('#video-state', `Compass explainer · ${compass.paused ? 'Paused' : 'Playing'} · ${chapters[chapterIndex].title}`);
});
listen('#video-play','click',() => compass.paused ? compass.play().catch(() => {}) : compass.pause());
listen('#video-speed','change',event => {compass.playbackRate=Number(event.target.value);});
listen('#video-toggle','click',event => {
  const panel = one('#video-panel');
  panel.hidden = !panel.hidden;
  one('#video-layout').classList.toggle('split',!panel.hidden);
  event.currentTarget.setAttribute('aria-expanded',!panel.hidden);
  event.currentTarget.textContent = panel.hidden ? 'Show video' : 'Hide video';
});
listen('#caption-toggle','click',event => {
  const active = event.currentTarget.getAttribute('aria-pressed') !== 'true';
  compass.textTracks[0].mode = active ? 'showing' : 'disabled';
  event.currentTarget.setAttribute('aria-pressed',active);
});
compass.textTracks.addEventListener('change',() => {
  one('#caption-toggle').setAttribute('aria-pressed',compass.textTracks[0].mode === 'showing');
});
all('[data-skip]').forEach(button => button.addEventListener('click',() => {
  seek(compass,Math.max(0,Math.min(compass.duration,compass.currentTime+Number(button.dataset.skip))));
}));
all('[data-chapter]').forEach(button => button.addEventListener('click',() => chapterJump(Number(button.dataset.chapter),true)));
all('[data-text-chapter]').forEach(button => button.addEventListener('click',() => chapterJump(Number(button.dataset.textChapter),false)));
listen('#show-embed','click',() => {
  const embedded = document.createElement('iframe');
  embedded.title = 'Compass video inside an embed';
  embedded.style.cssText = 'width:100%;max-width:36rem;aspect-ratio:16/9;border:0';
  embedded.srcdoc = '<!doctype html><html lang="en"><body style="margin:0;background:#181f1b"><video style="width:100%" controls src="media/compass.mp4" aria-label="Compass video"></video></body></html>';
  one('#embed-slot').replaceChildren(embedded);
});
listen('#block-embed','click',() => statusText('#embed-slot','Embed blocked in this simulation.'));
setChapter(0);
