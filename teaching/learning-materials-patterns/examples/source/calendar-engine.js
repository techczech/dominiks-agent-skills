
const dayById = id => calendarDays.find(day => day.id === id);
const publicRoot = 'https://techczech.github.io/dominiks-agent-skills/teaching/learning-materials-patterns/examples/';
const defaultDate = '2026-12-01';
const params = new URLSearchParams(location.search);
const canonicalDay = id => new URL(`day.html?day=${id}`, publicRoot).href;
const dateAt = (first, day) => {
  const date = new Date(first + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate()+day);
  return date.toISOString().slice(0,10);
};
const londonDate = instant => {
  const parts = new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'})
    .formatToParts(new Date(instant));
  const component = name => parts.find(part => part.type === name).value;
  return `${component('year')}-${component('month')}-${component('day')}`;
};
const dayState = (day, date) => !day ? 'unknown' : date < day.date ? 'locked' : day.ready ? 'open' : 'unavailable';
const opened = date => calendarDays.filter(day => dayState(day,date) === 'open');
function formatDay(date) {
  return new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'})
    .format(new Date(date+'T00:00:00Z'));
}
function validateDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) return defaultDate;
  const value = new Date(date+'T00:00:00Z');
  return Number.isFinite(value.getTime()) && value.toISOString().slice(0,10) === date ? date : defaultDate;
}
function articleHtml(day) {
  return day.article.map(piece =>
    piece.startsWith('## ') ? `<h3>${escapeHtml(piece.slice(3))}</h3>` : `<p>${escapeHtml(piece)}</p>`).join('');
}
function feedJson(date) {
  return JSON.stringify({version:'https://jsonfeed.org/version/1.1',title:'A few days of learning',
    home_page_url:new URL('calendar.html',publicRoot).href,
    items:opened(date).map(day => ({id:canonicalDay(day.id),url:canonicalDay(day.id),
      title:day.title,content_text:day.article[0],date_published:day.date+'T00:00:00+00:00'}))},null,2);
}
function feedRss(date) {
  return '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel>' +
    '<title>A few days of learning</title><description>Sample open lessons.</description>' +
    `<link>${escapeHtml(new URL('calendar.html',publicRoot).href)}</link>` +
    opened(date).map(day => `<item><title>${escapeHtml(day.title)}</title><description>${escapeHtml(day.article[0])}</description>
<link>${escapeHtml(canonicalDay(day.id))}</link><guid>${escapeHtml(canonicalDay(day.id))}</guid>
<pubDate>${new Date(day.date+'T00:00:00Z').toUTCString()}</pubDate></item>`).join('') + '</channel></rss>';
}
function scheduleFile(time, alarm) {
  const stamp = new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
  const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Learning materials patterns//Example//EN',
    'CALSCALE:GREGORIAN','BEGIN:VTIMEZONE','TZID:Europe/London',
    'BEGIN:STANDARD','DTSTART:19701025T020000','RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
    'TZOFFSETFROM:+0100','TZOFFSETTO:+0000','TZNAME:GMT','END:STANDARD',
    'BEGIN:DAYLIGHT','DTSTART:19700329T010000','RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
    'TZOFFSETFROM:+0000','TZOFFSETTO:+0100','TZNAME:BST','END:DAYLIGHT','END:VTIMEZONE'];
  calendarDays.forEach((day,index) => {
    const start = day.date.replaceAll('-','')+'T'+time.replace(':','')+'00';
    lines.push('BEGIN:VEVENT',`UID:lmp-2026-${day.id}@techczech.github.io`,`DTSTAMP:${stamp}`,
      `DTSTART;TZID=Europe/London:${start}`,`SUMMARY:Learning door ${index+1}`,
      `URL:${canonicalDay(day.id)}`);
    if (alarm) lines.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Learning door','TRIGGER:PT0M','END:VALARM');
    lines.push('END:VEVENT');
  });
  const folded = [...lines,'END:VCALENDAR'].map(line => {
    const pieces = line.match(/.{1,74}/g);
    return pieces.join('\r\n ');
  });
  return [...folded,''].join('\r\n');
}
