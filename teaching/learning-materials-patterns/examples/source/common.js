
const one = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const listen = (selector, event, fn) => one(selector)?.addEventListener(event, fn);
const statusText = (selector, text) => { one(selector).textContent = text; };
const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[character]));
const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem('lmp-v1-' + key)) ?? fallback; }
    catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem('lmp-v1-' + key, JSON.stringify(value)); return true; }
    catch { return false; }
  }
};
function download(name, payload, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([payload], {type}));
  const link = Object.assign(document.createElement('a'), {href: url, download: name});
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
function showTheme(value) {
  if (value === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = value;
  one('#theme').value = value;
}
showTheme(store.get('theme', 'system'));
listen('#theme', 'change', event => {
  showTheme(event.target.value);
  store.set('theme', event.target.value);
});
function tabs(root, selected) {
  const buttons = all('[role="tab"]', root);
  function choose(id, focus = false) {
    buttons.forEach(button => {
      const active = button.dataset.panel === id;
      button.setAttribute('aria-selected', active);
      button.tabIndex = active ? 0 : -1;
      document.getElementById(button.dataset.panel).hidden = !active;
      if (focus && active) button.focus();
    });
    root.dispatchEvent(new CustomEvent('tab-change', {detail: id}));
  }
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => choose(button.dataset.panel));
    button.addEventListener('keydown', event => {
      const key = event.key;
      const target = {ArrowLeft: (index + buttons.length - 1) % buttons.length,
        ArrowRight: (index + 1) % buttons.length, Home: 0, End: buttons.length - 1}[key];
      if (target === undefined) return;
      event.preventDefault();
      choose(buttons[target].dataset.panel, true);
    });
  });
  choose(buttons.some(button => button.dataset.panel === selected) ? selected : buttons[0].dataset.panel);
  return choose;
}
function mediaClock(audio, callback) {
  for (const event of ['timeupdate','seeked','play','pause','ended','loadedmetadata']) {
    audio.addEventListener(event, callback);
  }
}
const pendingSeeks = new WeakMap();
function seek(media, time, play = false) {
  if (!Number.isFinite(time)) return;
  const pending = pendingSeeks.get(media);
  if (pending) {
    media.removeEventListener('loadedmetadata', pending);
    pendingSeeks.delete(media);
  }
  if (media.readyState === 0) {
    const source = media.src;
    const afterLoad = () => {
      pendingSeeks.delete(media);
      if (media.src === source) seek(media, time, play);
    };
    pendingSeeks.set(media, afterLoad);
    media.addEventListener('loadedmetadata', afterLoad, {once:true});
    return;
  }
  media.currentTime = time;
  if (play) media.play().catch(() => {});
}
