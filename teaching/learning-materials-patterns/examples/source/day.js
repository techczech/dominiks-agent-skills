
const day = dayById(params.get('day'));
const date = params.has('sim') ? validateDate(params.get('sim')) : londonDate(Date.now());
const current = dayState(day,date);
const dayArticle = one('#day-article');
one('#calendar-back').href = `calendar.html?sim=${date}`;
if (current === 'open') {
  const lesson = day.id === 'one' ? ['video.html','Try the compass lesson'] : ['parallel.html','Try the bilingual lesson'];
  dayArticle.innerHTML = `<h2>${escapeHtml(day.title)}</h2><p class="muted">${formatDay(day.date)}</p>${articleHtml(day)}<p><a href="${lesson[0]}">${lesson[1]}</a></p>`;
} else if (current === 'locked') {
  dayArticle.innerHTML = `<h2>Door opens ${formatDay(day.date)}</h2><p>Opening time is midnight in Europe/London.</p><p><a href="calendar.html?sim=${date}#subscribe">Get a reminder</a></p>`;
} else {
  dayArticle.innerHTML = '<h2>Currently unavailable</h2>';
}
