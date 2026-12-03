
let snapshot = defaultDate;
let opener;
let currentDoor;
const clock = one('#sim-time');
const modal = one('#door-dialog');

function bodyFor(day) {
  const state = dayState(day,snapshot);
  const id = day.id;
  const page = `day.html?day=${id}&sim=${snapshot}`;
  if (state === 'locked') return `<p>Opens ${formatDay(day.date)} (Europe/London).</p><p><a href="#subscribe" id="subscribe-from-door">Get a reminder</a></p>`;
  const summary = state === 'open' ? day.article[0] : 'Currently unavailable.';
  return `<p>${escapeHtml(summary)}</p><p><a href="${page}">Open day page</a></p>`;
}
function showDoor(day) {
  currentDoor = day;
  statusText('#door-heading',dayState(day,snapshot) === 'open' ? day.title : 'Door '+(calendarDays.indexOf(day)+1));
  one('#door-preview').innerHTML = bodyFor(day);
}
function updateDate() {
  const raw = clock.value;
  if (!raw) return;
  const instant = new Date(raw+'Z');
  snapshot = londonDate(instant);
  statusText('#local-clock', `London clock · ${new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',dateStyle:'medium',timeStyle:'short'}).format(instant)}`);
  one('#doors').innerHTML = calendarDays.map((day,index) => {
    const state = dayState(day,snapshot);
    const caption = state === 'open' ? day.title : state === 'locked' ? `Locked · opens ${formatDay(day.date)}` : 'Currently unavailable';
    return `<button class="demo-link" data-door="${day.id}"><strong>Door ${index+1}</strong>${escapeHtml(caption)}</button>`;
  }).join('');
  if (modal.open) showDoor(currentDoor);
  updateFiles();
  response();
}
function updateFiles() {
  statusText('#feed-summary',`${opened(snapshot).length} open lessons in each feed.`);
  statusText('#rss-preview',feedRss(snapshot));
  statusText('#json-preview',feedJson(snapshot));
  const time = one('#event-time').value;
  statusText('#ics-preview',time ? scheduleFile(time,one('#start-alarm').checked) : 'Choose a reminder time.');
}
function response() {
  const day = dayById(one('#check-door').value);
  const route = one('#check-route').value;
  const state = dayState(day,snapshot);
  const headers = {'Cache-Control':'no-store','Content-Type':'application/json'};
  let status = 200;
  let body;
  if (route === 'feed') body = {items:opened(snapshot).map(lesson => ({title:lesson.title,url:canonicalDay(lesson.id)}))};
  else if (route === 'sitemap') body = {locations:opened(snapshot).map(lesson => canonicalDay(lesson.id))};
  else if (route === 'raw') {status = 404; body = {message:'No public raw route.'};}
  else if (state === 'locked') {
    if (['image','media'].includes(route)) status = 404;
    body = {opens:day.date,subscribe:'calendar.html#subscribe'};
  } else if (state === 'unavailable') {
    if (['image','media'].includes(route)) status = 404;
    body = {message:'Currently unavailable.'};
  } else if (route === 'day' || route === 'preview') {
    body = {title:day.title,text:route === 'preview' ? day.article[0] : day.article.join('\n\n')};
  } else {
    body = {asset:route === 'image' ? 'media/'+day.theme+'.png' :
      day.id === 'one' ? 'media/compass.mp4' : 'media/bilingual-en.mp3'};
  }
  statusText('#response', `GET /${route}/${day.id}\nStatus ${status}\n` +
    Object.entries(headers).map(([name,value]) => `${name}: ${value}`).join('\n') + '\n\n' + JSON.stringify(body,null,2));
}
listen('#sim-time','change',updateDate);
for (const [id,value] of [['before','2026-12-01T23:59'],['after','2026-12-02T00:00'],['third','2026-12-03T00:00']]) {
  listen('#'+id,'click',() => {clock.value=value;updateDate();});
}
listen('#doors','click',event => {
  const button = event.target.closest('[data-door]');
  if (!button) return;
  opener = button;
  showDoor(dayById(button.dataset.door));
  modal.showModal();
});
listen('#close-door','click',() => modal.close());
modal.addEventListener('close',() => { if (opener?.isConnected) opener.focus(); });
listen('#door-dialog','click',event => {
  if (event.target.id === 'subscribe-from-door') {
    modal.close();
    one('#rss-download').focus();
  }
});
listen('#length-form','submit',event => {
  event.preventDefault();
  const start = one('#plan-start').value;
  const count = Number(one('#plan-count').value);
  const dates = Array.from({length:count},(_,index) => formatDay(dateAt(start,index)));
  statusText('#length-result', `${count} doors · ${dates.join(' · ')}`);
});
listen('#send-request','click',response);
listen('#event-time','change',updateFiles);
listen('#start-alarm','change',updateFiles);
listen('#rss-download','click',() => download('learning-days.rss',feedRss(snapshot),'application/rss+xml'));
listen('#json-download','click',() => download('learning-days.json',feedJson(snapshot),'application/feed+json'));
listen('#ics-download','click',() => {
  if (one('#event-time').reportValidity()) download('learning-days.ics',scheduleFile(one('#event-time').value,one('#start-alarm').checked),'text/calendar');
});
if (params.has('sim')) clock.value = validateDate(params.get('sim'))+'T12:00';
updateDate();
