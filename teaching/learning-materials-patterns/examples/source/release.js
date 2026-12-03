
const folders = one('#folder-select');
folders.innerHTML = calendarDays.map(day => `<option value="${day.id}">${day.date}/article.md</option>`).join('');
function inspectFolder() {
  const day = dayById(folders.value);
  const {article,...meta} = day;
  statusText('#folder-inspect',`source/days/${day.date}/article.md\n---\n${JSON.stringify(meta,null,2)}\n---\n${article.join('\n\n')}`);
}
function checkReview() {
  const allow = one('#review-role').value === 'reviewer';
  const output = one('#review-output');
  if (!allow) {
    output.innerHTML = '<p>Visitor view · Only the due, ready lesson is visible.</p><p><a href="calendar.html">Open the visitor calendar</a></p>';
    return;
  }
  output.innerHTML = calendarDays.map(day => `<details><summary>${escapeHtml(day.title)} · ${day.ready ? 'Ready' : 'Draft'}</summary>
    ${articleHtml(day)}${day.ready ? '' : '<p>Lyrics · Invented verse available. Timing · Separate cue check pending. Rights · Choose an authorised source before release.</p><p><a href="song.html">Open the review verse</a></p>'}</details>`).join('');
}
function checkRelease() {
  const date = one('#opening-clock').value;
  const lead = Number(one('#lead-time').value);
  const propagation = Number(one('#propagation').value);
  const needed = Math.max(10,propagation);
  const available = opened(date);
  const current = calendarDays.find(day => day.date === date);
  const next = calendarDays.find(day => day.date > date);
  const rss = new DOMParser().parseFromString(feedRss(date),'application/xml');
  const json = JSON.parse(feedJson(date));
  const rssCount = rss.querySelectorAll('item').length;
  const jsonCount = json.items.length;
  statusText('#release-result',
    `Deployment lead · ${lead >= needed ? 'passes' : 'too short'} · ${lead} min planned / ${needed} min required\n`+
    `Current door · ${dayState(current,date)}\nNext door · ${dayState(next,date)}\nRSS · ${rssCount} open lessons\nJSON Feed · ${jsonCount} open lessons\n`+
    `Consistency · ${rssCount === available.length && jsonCount === available.length ? 'passes' : 'check feed items'}`);
}
listen('#folder-select','change',inspectFolder);
listen('#review-role','change',checkReview);
listen('#release-form','submit',event => {event.preventDefault();checkRelease();});
listen('#delivery-seek','click',() => seek(one('#delivery-audio'),2));
one('#delivery-audio').addEventListener('seeked',event => {
  statusText('#delivery-result',`Recording position · ${event.target.currentTime.toFixed(2)} s`);
});
listen('#delivery-headers','click',async () => {
  if (location.protocol === 'file:') {
    statusText('#delivery-result','This file opened from disk. HTTP Content-Type and Range checks become available at the published address.');
    return;
  }
  try {
    const result = await fetch('media/cz.mp3',{headers:{Range:'bytes=0-15'}});
    const type = result.headers.get('Content-Type') ?? '(missing)';
    const range = result.headers.get('Content-Range') ?? '(missing)';
    await result.body?.cancel();
    statusText('#delivery-result',`HTTP ${result.status}\nContent-Type: ${type}\nContent-Range: ${range}\n`+
      (result.status === 206 && range.startsWith('bytes 0-15/') && type.split(';')[0] === 'audio/mpeg' ?
        'Range and media type pass.' : 'Check the range response and media type on this host.'));
  } catch { statusText('#delivery-result','HTTP delivery check failed. Try the native player or confirm the published media URL.'); }
});
inspectFolder();
checkReview();
checkRelease();
