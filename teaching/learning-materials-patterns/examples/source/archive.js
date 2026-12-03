
const hosts = {
  'reading.example': {name:'Reading together', editions:{'2025':'embedded archive','2026':'finished grid'}},
  'stories.example': {name:'Stories and sketches', editions:{'2026':'current edition'}}
};
listen('#show-earlier','click',() => {
  const frame = document.createElement('iframe');
  frame.src = 'original-edition.html';
  frame.title = 'The 2025 calendar in its original layout';
  frame.style.cssText = 'width:100%;height:27rem;border:1px solid var(--line);margin-top:.7rem';
  one('#archive-frame').replaceChildren(frame);
});
function route() {
  const field = one('#edition-url');
  if (!field.reportValidity()) return;
  const address = new URL(field.value);
  const host = Object.hasOwn(hosts,address.hostname) ? hosts[address.hostname] : undefined;
  const path = address.pathname.match(/^\/(calendar\/)?(\d{4})\/?$/);
  if (address.protocol !== 'https:' || !host || !path || !host.editions[path[2]]) {
    statusText('#route-result','404 · This example host or edition does not exist.');
    return;
  }
  const year = path[2];
  const canonical = `https://${address.hostname}/${year}`;
  const redirect = path[1] ? `301 · Location: ${canonical}\n` : '';
  statusText('#route-result',`${redirect}200 · ${host.name} · ${year} · ${host.editions[year]}\nCanonical address · ${canonical}`);
}
listen('#year-form','submit',event => {event.preventDefault();route();});
all('[data-url]').forEach(button => button.addEventListener('click',() => {one('#edition-url').value=button.dataset.url;route();}));
route();
