// Mis Historias: app para calificar, ordenar y seguir manhwas, libros, series y películas.
'use strict';

const TYPES = [
  { id: 'manhwa', label: 'Manhwa', icon: 'panels-top-left' },
  { id: 'manga', label: 'Manga', icon: 'book-image' },
  { id: 'manhua', label: 'Manhua', icon: 'scroll-text' },
  { id: 'webtoon', label: 'Webtoon', icon: 'smartphone' },
  { id: 'libro', label: 'Libro', icon: 'book' },
  { id: 'novela', label: 'Novela ligera', icon: 'library-big' },
  { id: 'serie', label: 'Serie', icon: 'tv' },
  { id: 'pelicula', label: 'Película', icon: 'clapperboard' },
];
const STATUSES = [
  { id: 'leyendo', label: 'Leyendo', icon: 'book-open' },
  { id: 'pendiente', label: 'Pendiente', icon: 'bookmark' },
  { id: 'terminado', label: 'Terminado', icon: 'circle-check' },
  { id: 'pausado', label: 'En pausa', icon: 'circle-pause' },
  { id: 'abandonado', label: 'Abandonado', icon: 'heart-crack' },
];
const MOODS = [
  { id: 'amor', label: 'Me encantó', icon: 'heart' },
  { id: 'llore', label: 'Lloré', icon: 'droplets' },
  { id: 'epico', label: 'Épico', icon: 'flame' },
  { id: 'risa', label: 'Me reí', icon: 'laugh' },
  { id: 'enojo', label: 'Me enojó', icon: 'angry' },
  { id: 'shock', label: 'Shock', icon: 'zap' },
  { id: 'ternura', label: 'Ternura', icon: 'sparkles' },
  { id: 'aburrido', label: 'Aburrido', icon: 'meh' },
];
// Calificaciones guardadas con la versión anterior (emojis) se convierten a la nueva.
const OLD_MOODS = { '😍': 'amor', '😭': 'llore', '🔥': 'epico', '😂': 'risa', '😡': 'enojo', '🤯': 'shock', '🥺': 'ternura', '😴': 'aburrido' };
const moodOf = m => MOODS.find(x => x.id === (OLD_MOODS[m] || m));
const GENRES = ['Romance', 'Fantasía', 'Acción', 'Aventura', 'Comedia', 'Drama', 'Romance histórico', 'Villana', 'Reencarnación', 'Regresión', 'Isekai', 'Realeza', 'Escolar', 'Oficina', 'Slice of life', 'Misterio', 'Suspenso', 'Psicológico', 'Terror', 'Sobrenatural', 'Artes marciales', 'Murim', 'Sistema / Juego', 'Ciencia ficción', 'Deportes', 'Música', 'BL', 'GL', 'Josei', 'Shoujo', 'Shounen', 'Seinen'];
const BOOK_TYPES = ['libro', 'novela'];
const WATCH_TYPES = ['serie', 'pelicula'];
const isWatch = t => WATCH_TYPES.includes(t?.type);
const isMovie = t => t?.type === 'pelicula';
// Secciones del inicio: cada una agrupa varios tipos.
const SECTIONS = [
  { id: 'todo', label: 'Todo', icon: 'layout-grid' },
  { id: 'manhwas', label: 'Manhwas', icon: 'panels-top-left', types: ['manhwa', 'manga', 'manhua', 'webtoon'], def: 'manhwa' },
  { id: 'libros', label: 'Libros', icon: 'book', types: BOOK_TYPES, def: 'libro' },
  { id: 'series', label: 'Series', icon: 'tv', types: ['serie'], def: 'serie' },
  { id: 'peliculas', label: 'Películas', icon: 'clapperboard', types: ['pelicula'], def: 'pelicula' },
];
const secOf = t => (SECTIONS.find(x => x.types?.includes(t.type)) || SECTIONS[1]).id;
const defaultUnit = type => BOOK_TYPES.includes(type) ? 'pag' : type === 'serie' ? 'ep' : type === 'pelicula' ? 'peli' : 'cap';
// Días en que sale capítulo nuevo (0 = domingo, como Date.getDay()).
const DAYS = [[1, 'Lun'], [2, 'Mar'], [3, 'Mié'], [4, 'Jue'], [5, 'Vie'], [6, 'Sáb'], [0, 'Dom']];
const DAY_NAMES = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'];

const $ = sel => document.querySelector(sel);
const app = $('#app');
let titles = [];
const ui = { sec: localStorage.getItem('sec') || 'todo', q: '', status: 'todos', type: 'todos', reader: 'todos', genre: '', emi: 'todos', lista: '', sort: localStorage.getItem('sort') || 'recent' };

// ---------- utilidades ----------
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const typeOf = id => TYPES.find(t => t.id === id) || TYPES[0];
// Con series y películas el estado se dice distinto ("Viendo", "Vista").
const statusOf = (id, t) => {
  const s = STATUSES.find(x => x.id === id) || STATUSES[0];
  if (s.id === 'leyendo' && isWatch(t)) return { ...s, label: 'Viendo', icon: 'tv' };
  if (s.id === 'terminado' && isMovie(t)) return { ...s, label: 'Vista' };
  if (s.id === 'terminado' && t?.type === 'serie') return { ...s, label: 'Terminada' };
  return s;
};
const today = () => new Date().toISOString();
const fmtDate = iso => iso ? new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const unit = t => isMovie(t) ? { one: 'Película', short: 'Peli', many: 'películas' }
  : t.unit === 'pag' ? { one: 'Página', short: 'Pág.', many: 'páginas' }
  : t.unit === 'ep' ? { one: 'Episodio', short: 'Ep.', many: 'episodios' }
  : { one: 'Capítulo', short: 'Cap.', many: 'capítulos' };
// Quienes leen: salen solos de las cuentas (cada una al entrar deja su nombre).
const readers = () => Sync.user ? [...new Set([Sync.name, ...Sync.people])].filter(Boolean) : JSON.parse(localStorage.getItem('readers') || '["Yo"]');
const numOr = (v, d = 0) => { const n = parseFloat(v); return isNaN(n) ? d : n; };

function hearts(value, cls = '') {
  let h = `<span class="hearts ${cls}">`;
  for (let i = 1; i <= 5; i++) h += `<span class="h ${i <= Math.round(value) ? 'on' : ''}" data-v="${i}">${icon('heart')}</span>`;
  return h + '</span>';
}
function avgChapters(t) {
  const r = (t.chapters || []).filter(c => c.rating > 0 && !c.extra);
  return r.length ? r.reduce((a, c) => a + c.rating, 0) / r.length : 0;
}
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg; el.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 1800);
}
// Quién está usando la app: el nombre de la cuenta, o el primer lector de Ajustes.
const me = () => (Sync.user ? Sync.name : (readers()[0] || 'Yo'));
// Fijados y orden propio: son de cada una, y no cuentan como "leído" (no tocan el progreso).
const pref = (t, who = me()) => t.prefs?.[who] || {};
function setPref(t, patch, who = me()) { t.prefs = { ...(t.prefs || {}), [who]: { ...pref(t, who), ...patch } }; }
const allLists = () => [...new Set(titles.flatMap(t => t.listas || []))].sort((a, b) => a.localeCompare(b, 'es'));

// ---------- fechas de actualización ----------
const localDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hasSchedule = t => (t.dias || []).length > 0 || !!t.proxima;
const updatesOn = (t, d) => (t.dias || []).includes(d.getDay()) || t.proxima === localDate(d);
// La próxima fecha (desde hoy) en que sale capítulo nuevo.
function nextUpdate(t) {
  if (!hasSchedule(t)) return null;
  const d = new Date(); d.setHours(12, 0, 0, 0);
  for (let i = 0; i < 400; i++) { if (updatesOn(t, d)) return new Date(d); d.setDate(d.getDate() + 1); }
  return null;
}
function whenText(d) {
  const diff = Math.round((d - new Date(new Date().setHours(12, 0, 0, 0))) / 864e5);
  if (diff === 0) return 'hoy';
  if (diff === 1) return 'mañana';
  return d.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'short' });
}
function scheduleText(t) {
  const ds = DAYS.filter(([n]) => (t.dias || []).includes(n)).map(([n]) => DAY_NAMES[n]);
  const list = ds.length > 1 ? ds.slice(0, -1).join(', ') + ' y ' + ds.at(-1) : ds[0];
  return ds.length === 7 ? 'Todos los días' : ds.length ? `Los ${list}` : '';
}

// ---------- progreso de cada lectora ----------
// Lo que va cada una (capítulo, estado y calificación general) es personal y se guarda
// en t.progress[nombre]. El resto del título (nombre, portada, total...) es compartido.
// Los títulos viejos tenían t.current/t.status/t.rating: son de quien lo agregó.
const hasLegacy = t => 'current' in t || 'status' in t || 'rating' in t;
const legacyOwner = t => Sync.user ? (t.addedBy || t.updatedBy || me()) : me();
const legacyProg = t => ({ current: t.current || 0, status: t.status || 'leyendo', rating: t.rating || 0, at: t.updatedAt });
function prog(t, who = me()) {
  const p = t.progress?.[who];
  if (p) return p;
  if (hasLegacy(t) && legacyOwner(t) === who) return legacyProg(t);
  if (!Sync.user && t.progress) { // sin cuenta: muestra lo último que se guardó
    const last = Object.values(t.progress).sort((a, b) => (b.at || '').localeCompare(a.at || ''))[0];
    if (last) return last;
  }
  return { current: 0, status: 'pendiente', rating: 0 };
}
function setProg(t, patch, who = me()) {
  const mine = { ...prog(t, who), ...patch, at: today() };
  migrateLegacy(t);
  t.progress[who] = mine;
}
function migrateLegacy(t) {
  t.progress = { ...(t.progress || {}) };
  if (!hasLegacy(t)) return;
  const owner = legacyOwner(t);
  if (!t.progress[owner]) t.progress[owner] = legacyProg(t);
  delete t.current; delete t.status; delete t.rating;
}
// Las demás lectoras que ya tienen progreso en este título.
function othersProg(t) {
  const names = new Set(Object.keys(t.progress || {}));
  if (hasLegacy(t)) names.add(legacyOwner(t));
  names.delete(me());
  return [...names].map(n => ({ name: n, ...prog(t, n) }));
}
const pAt = t => prog(t).at || t.updatedAt || '';
// Nunca más que el total (si se sabe el total).
const clampCur = (t, n) => Math.max(0, t.total ? Math.min(numOr(n), t.total) : numOr(n));
const atEnd = t => !!t.total && (prog(t).current || 0) >= t.total;

// Avanza el progreso y lo anota en el registro de lectura (para las estadísticas).
function advance(t, to) {
  const p = prog(t);
  const before = p.current || 0;
  const cur = clampCur(t, to);
  const d = cur - before;
  if (!d) return 0;
  const patch = { current: cur };
  let fin = false;
  if (d > 0) {
    t.log = [...(t.log || []), { d: today(), n: d, by: me() }].slice(-400);
    if (p.status === 'pendiente') patch.status = 'leyendo';
    if (t.total && cur >= t.total && (patch.status || p.status) === 'leyendo') { patch.status = 'terminado'; fin = true; }
  } else if (p.status === 'terminado' && t.total && cur < t.total) patch.status = 'leyendo';
  setProg(t, patch);
  return fin ? 'fin' : d;
}
async function save(t) {
  migrateLegacy(t); // antes de cambiar updatedBy, que decide de quién era el progreso viejo
  t.updatedAt = today();
  if (Sync.user) t.updatedBy = Sync.name;
  t._dirty = true;
  await DB.putTitle(t);
  Sync.schedule();
  const i = titles.findIndex(x => x.id === t.id);
  if (i >= 0) titles[i] = t; else titles.push(t);
}
// Achica la foto antes de guardarla para que no ocupe tanto espacio.
async function resizeImage(file, max = 900) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise(res => c.toBlob(res, 'image/jpeg', 0.85));
  } finally { URL.revokeObjectURL(url); }
}
// Carga las imágenes de forma perezosa en todos los <img data-img="id">
async function hydrateImages(root = document) {
  for (const el of root.querySelectorAll('img[data-img]')) {
    const url = await DB.imageUrl(el.dataset.img);
    if (url) el.src = url; else el.replaceWith(Object.assign(document.createElement('div'), { className: el.dataset.ph || 'cover-ph', innerHTML: icon(el.dataset.icon || 'image') }));
  }
}
function coverHtml(t, cls = 'cover') {
  const e = typeOf(t.type).icon;
  return t.coverId ? `<img class="${cls}" data-img="${t.coverId}" data-icon="${e}" alt="">` : `<div class="cover-ph">${icon(e)}</div>`;
}

// ---------- navegación ----------
function go(hash) { location.hash = hash; }
window.addEventListener('hashchange', render);
$('#backBtn').onclick = () => { closeSheet(); history.length > 1 ? history.back() : go(''); };
$('#fab').onclick = openNew;
$('#menuBtn').onclick = openSettings;
// Pantallas de la barra inferior: botón, dirección, ícono y nombre.
const DOCK = [['dHome', '', 'house', 'Inicio'], ['dFollow', 'seguir', 'book-open', 'Seguir'], ['dScenes', 'escenas', 'images', 'Escenas']];
const page = () => location.hash.replace(/^#\/?/, '').split('/')[0];
DOCK.forEach(([id, where]) => {
  $('#' + id).onclick = () => {
    closeSheet();
    page() === where ? window.scrollTo({ top: 0, behavior: 'smooth' }) : go(where && '#/' + where);
  };
});
function drawDock() {
  DOCK.forEach(([id, where]) => {
    const on = page() === where;
    $('#' + id).classList.toggle('on', on);
    on ? $('#' + id).setAttribute('aria-current', 'page') : $('#' + id).removeAttribute('aria-current');
  });
}
function toggleTheme() {
  const now = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('theme', now); applyTheme(); toast(now === 'dark' ? 'Modo oscuro' : 'Modo claro');
}
window.addEventListener('scroll', () => $('#topbar').classList.toggle('scrolled', window.scrollY > 10), { passive: true });

// ---------- tema y decoración ----------
const themeIcon = () => icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon');
function applyTheme() {
  const pref = localStorage.getItem('theme') || 'auto';
  const dark = pref === 'dark' || (pref === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]').content = dark ? '#000000' : '#ffffff';
  const b = $('#heroTheme'); if (b) b.innerHTML = themeIcon();
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
const decor = () => localStorage.getItem('decor') || 'mascota';
const collageIds = () => JSON.parse(localStorage.getItem('collage') || '[]');
async function applyBackground() {
  const layer = $('#bgLayer');
  layer.querySelector('.photo')?.remove();
  const ids = collageIds();
  if (decor() !== 'collage' || !ids.length) return;
  const url = await DB.imageUrl(ids[0]);
  if (!url) return;
  const d = document.createElement('div'); d.className = 'photo'; d.style.backgroundImage = `url("${url}")`;
  layer.appendChild(d);
}
const GREETINGS = ['¿Qué leemos o vemos hoy?', '¡Un capítulo más no hace daño!', '¿Maratón de series?', 'Tus historias te esperan', '¿Quién te hizo llorar hoy?', '¡No olvides tu marcador!'];
function heroHtml() {
  const reading = titles.filter(t => prog(t).status === 'leyendo').length;
  const hello = titles.length ? `${reading ? `Tienes ${reading} ${reading === 1 ? 'historia' : 'historias'} en curso` : 'Elige qué leer o ver'}` : '¡Bienvenida!';
  const ids = collageIds().slice(0, 6);
  const tools = `<div class="hero-tools"><button class="pill" id="heroStats">${icon('chart-column')} Estadísticas</button><button class="pill round" id="heroTheme" aria-label="Cambiar tema">${themeIcon()}</button></div>`;
  const wave = '<svg class="wave-line" viewBox="0 0 300 22" preserveAspectRatio="none"><path d="M0 11 Q 18.75 0 37.5 11 T 75 11 T 112.5 11 T 150 11 T 187.5 11 T 225 11 T 262.5 11 T 300 11" fill="none" stroke-width="2"/></svg>';
  if (decor() === 'collage' && ids.length) {
    return `<section class="home-hero">${tools}
      <h2 class="big-title">Mis Historias</h2><p class="hello">${hello}</p>${Sync.configured ? `<button class="sync-pill pill" id="syncPill">${syncPillHtml()}</button>` : ''}
      <div class="collage n${ids.length}">${ids.map(id => `<img class="ph" data-img="${id}" data-ph="ph cover-ph" data-icon="image" alt="">`).join('')}
        <div class="mini-mascot">${mascot('saluda', 64)}</div></div>${wave}</section>`;
  }
  const g = GREETINGS[new Date().getDate() % GREETINGS.length];
  return `<section class="home-hero">${tools}
    <h2 class="big-title">Mis Historias</h2><p class="hello">${hello}</p>${Sync.configured ? `<button class="sync-pill pill" id="syncPill">${syncPillHtml()}</button>` : ''}
    <div class="mascot-row"><div class="bubble">${titles.length ? g : '¡Hola! Somos tus perritos lectores. Agrega tu primer título con el botón +'}</div>${mascot(titles.length ? 'saluda' : 'feliz', 120)}</div>${wave}</section>`;
}

// Redibuja el inicio por detrás de la hoja de ajustes sin cerrarla.
function refreshHome() {
  if (location.hash && location.hash !== '#/') return;
  const hero = app.querySelector('.home-hero'); if (!hero) return;
  const tmp = document.createElement('div'); tmp.innerHTML = heroHtml();
  hero.replaceWith(tmp.firstElementChild); hydrateImages(app.querySelector('.home-hero'));
}

function setHeader(title, back) {
  $('#pageTitle').innerHTML = title;
  $('#backBtn').hidden = !back;
  $('#topbar').hidden = !back;
  document.body.classList.toggle('no-topbar', !back);
}

function render() {
  closeSheet();
  drawDock();
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  window.scrollTo(0, 0);
  if (parts[0] === 'cuenta') return renderAccount();
  if (parts[0] === 'seguir') return renderFollow();
  if (parts[0] === 'escenas') return renderScenes();
  if (parts[0] === 'estadisticas') return renderStats();
  if (parts[0] === 'resumen') return renderWrap();
  if (parts[0] === 'nuevo') return renderForm(null);
  if (parts[0] === 'editar') return renderForm(titles.find(t => t.id === parts[1]));
  if (parts[0] === 't') {
    const t = titles.find(x => x.id === parts[1]);
    if (t) return renderDetail(t, parts[2] || 'resumen');
  }
  renderLibrary();
}

// ---------- biblioteca ----------
const SORTS = [['mine', 'Mi orden'], ['recent', 'Recientes'], ['rating', 'Mejor calificados'], ['name', 'Nombre (A-Z)'], ['progress', 'Más avanzados'], ['added', 'Agregados al último']];
const daysSince = iso => iso ? Math.floor((Date.now() - new Date(iso)) / 86400000) : 0;

function remindersHtml() {
  const recos = titles.flatMap(t => (t.recos || []).filter(r => r.to === me() && !r.done).map(r => ({ t, r })));
  const now = new Date();
  const fresh = titles.filter(t => updatesOn(t, now) && ['leyendo', 'pausado', 'terminado'].includes(prog(t).status));
  if (!fresh.length && !recos.length) return '';
  return `<section class="reminders">
    ${recos.length ? `<div class="section-title"><h3>${icon('gift')} Te recomendaron</h3></div>
      <div class="list">${recos.map(({ t, r }) => `<div class="item reco" data-id="${t.id}">
        <div class="ch">${icon('gift')}</div>
        <div class="body"><b>${esc(t.name)}</b><div class="note">${esc(r.from)} te lo recomienda${r.note ? `: “${esc(r.note)}”` : ''}</div></div>
        <button class="x-btn" data-reco="${t.id}:${r.id}" aria-label="Quitar">${icon('x')}</button></div>`).join('')}</div>` : ''}
    ${fresh.length ? `<div class="section-title ${recos.length ? 'mt' : ''}"><h3>${icon('calendar-days')} Hoy se actualizan</h3></div>
      <div class="list fresh">${fresh.map(t => `<div class="item" data-id="${t.id}">
        <div class="ch">${icon('bell-ring')}</div>
        <div class="body"><b>${esc(t.name)}</b><div class="note">${unit(t).one} nuevo hoy · vas en ${unit(t).short.toLowerCase()} ${prog(t).current || 0}</div></div>
        <span class="go">${icon('chevron-right')}</span></div>`).join('')}</div>` : ''}
  </section>`;
}

function activeFilters() {
  const f = [];
  if (ui.status !== 'todos') f.push(['status', statusOf(ui.status).label]);
  if (ui.type !== 'todos') f.push(['type', typeOf(ui.type).label]);
  if (ui.reader !== 'todos') f.push(['reader', ui.reader]);
  if (ui.genre) f.push(['genre', ui.genre]);
  if (ui.lista) f.push(['lista', ui.lista]);
  if (ui.emi !== 'todos') f.push(['emi', ui.emi === 'emision' ? 'En emisión' : 'Completos']);
  return f;
}
const FILTER_RESET = { status: 'todos', type: 'todos', reader: 'todos', genre: '', emi: 'todos', lista: '' };

function renderLibrary() {
  setHeader('', false);
  $('#dock').hidden = false;
  app.innerHTML = `${heroHtml()}
    ${remindersHtml()}
    <div class="section-title mt"><h3>${icon('library-big')} Mi biblioteca</h3></div>
    <div class="sec-row" id="secRow">${SECTIONS.map(x => `<button class="sec ${ui.sec === x.id ? 'on' : ''}" data-s="${x.id}">${icon(x.icon)}<span>${x.label}</span></button>`).join('')}</div>
    <div class="search-row">
      <div class="search-wrap"><input class="search" id="q" type="search" placeholder="Buscar título, autor o género" value="${esc(ui.q)}"></div>
      <button class="filter-btn" id="filterBtn" aria-label="Filtrar y ordenar">${icon('sliders-horizontal')}<span class="fcount" id="fcount" hidden></span></button>
    </div>
    ${allLists().length ? `<div class="list-row" id="listRow">${allLists().map(l => `<button class="chip ${ui.lista === l ? 'on' : ''}" data-l="${esc(l)}">${icon('list')} ${esc(l)}</button>`).join('')}</div>` : ''}
    <div class="chips" id="activeChips"></div>
    <div class="toolbar"><span id="count"></span><span class="muted" id="sortLabel"></span></div>
    <div id="results"></div>`;
  $('#q').oninput = e => { ui.q = e.target.value; drawResults(); };
  $('#secRow').onclick = e => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    ui.sec = b.dataset.s; localStorage.setItem('sec', ui.sec);
    if (ui.type !== 'todos' && ui.sec !== 'todo' && secOf({ type: ui.type }) !== ui.sec) ui.type = 'todos';
    app.querySelectorAll('#secRow .sec').forEach(x => x.classList.toggle('on', x === b)); drawResults();
  };
  { const r = $('#secRow'), on = r.querySelector('.on'); if (on) r.scrollLeft = on.offsetLeft - (r.clientWidth - on.offsetWidth) / 2; }
  $('#filterBtn').onclick = openFilters;
  app.querySelector('#listRow')?.addEventListener('click', e => {
    const b = e.target.closest('[data-l]'); if (!b) return;
    ui.lista = ui.lista === b.dataset.l ? '' : b.dataset.l;
    app.querySelectorAll('#listRow .chip').forEach(x => x.classList.toggle('on', x.dataset.l === ui.lista)); drawResults();
  });
  $('#activeChips').onclick = e => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    ui[b.dataset.f] = FILTER_RESET[b.dataset.f]; drawResults();
  };
  hydrateImages(app.querySelector('.home-hero'));
  const rem = app.querySelector('.reminders');
  if (rem) {
    hydrateImages(rem);
    rem.onclick = async e => {
      const x = e.target.closest('[data-reco]');
      if (x) { // ya la vi: se quita del inicio
        const [tid, rid] = x.dataset.reco.split(':'); const t = titles.find(y => y.id === tid);
        t.recos = t.recos.map(r => r.id === rid ? { ...r, done: true } : r); await save(t);
        const y = window.scrollY; renderLibrary(); window.scrollTo(0, y); return;
      }
      const it = e.target.closest('[data-id]'); if (it) go('#/t/' + it.dataset.id);
    };
  }
  app.querySelector('.home-hero').onclick = e => {
    if (e.target.closest('#heroStats')) return go('#/estadisticas');
    if (e.target.closest('#heroTheme')) toggleTheme();
  };
  app.querySelector('#syncPill')?.addEventListener('click', () => Sync.user ? Sync.now() : go('#/cuenta'));
  drawResults();
}

// ---------- seguir: lo que está en curso y lo que quedó esperando, en una sola lista ----------
let followOrder = [];
function followList() {
  return titles.filter(t => !atEnd(t) && (prog(t).status === 'leyendo' || (prog(t).status === 'pausado' && daysSince(pAt(t)) >= 7)))
    .sort((a, b) => pAt(b).localeCompare(pAt(a)));
}
// keepOrder: al sumar un capítulo la tarjeta se queda en su sitio en vez de saltar arriba.
function renderFollow(keepOrder = false) {
  setHeader('', false);
  $('#dock').hidden = false;
  let list = followList();
  if (keepOrder) { const pos = t => { const i = followOrder.indexOf(t.id); return i < 0 ? 1e9 : i; }; list.sort((a, b) => pos(a) - pos(b)); }
  followOrder = list.map(t => t.id);
  const now = new Date();
  const tag = t => {
    const days = daysSince(pAt(t)), paused = prog(t).status === 'pausado';
    if (updatesOn(t, now)) return `<span class="f-tag hot">${icon('bell-ring')} ${unit(t).one} nuevo hoy</span>`;
    if (days >= 7) return `<span class="f-tag">${icon(paused ? 'circle-pause' : 'clock')} ${paused ? 'En pausa' : 'Te espera'} hace ${days} días</span>`;
    return '';
  };
  app.innerHTML = `<div class="page-head"><h2>Sigue donde ibas</h2>
      ${list.length ? `<p class="muted">${list.length} ${list.length === 1 ? 'historia' : 'historias'} por continuar</p>` : ''}</div>
    ${list.length ? `<div class="follow-list">${list.map(t => `<article class="cont" data-id="${t.id}">
      ${t.coverId ? `<img class="cont-cover" data-img="${t.coverId}" data-ph="cont-cover cover-ph" data-icon="${typeOf(t.type).icon}" alt="">` : `<div class="cont-cover cover-ph">${icon(typeOf(t.type).icon)}</div>`}
      <div class="cont-body"><div class="cont-title">${esc(t.name)}</div>
        <div class="muted cont-next">${isMovie(t) ? 'Por ver' : `Toca ${t.unit === 'pag' ? 'la' : 'el'} ${unit(t).one.toLowerCase()} ${(prog(t).current || 0) + 1}`}</div>${tag(t)}</div>
      <button class="plus1" data-plus="${t.id}">${isMovie(t) ? `${icon('eye')} Ya la vi` : `${icon('plus')} 1 ${unit(t).short.toLowerCase()}`}</button></article>`).join('')}</div>`
    : `<div class="empty">${mascot('lee', 100)}<p>No tienes nada en curso. Cuando empieces una historia, aquí verás en qué parte te quedaste.</p></div>`}`;
  hydrateImages(app);
  app.querySelector('.follow-list')?.addEventListener('click', e => {
    const plus = e.target.closest('[data-plus]'); if (plus) return plusOne(plus.dataset.plus);
    const it = e.target.closest('[data-id]'); if (it) go('#/t/' + it.dataset.id);
  });
}

// ---------- escenas de todos los títulos ----------
function renderScenes() {
  setHeader('', false);
  $('#dock').hidden = false;
  const all = titles.flatMap(t => (t.citas || []).filter(q => q.imageId).map(q => ({ t, q }))).sort((a, b) => (b.q.d || '').localeCompare(a.q.d || ''));
  const owners = [...new Set(all.map(x => x.t))];
  if (!owners.some(t => t.id === ui.scenesOf)) ui.scenesOf = '';
  const list = all.filter(x => !ui.scenesOf || x.t.id === ui.scenesOf);
  app.innerHTML = `<div class="page-head row-head"><div><h2>Escenas guardadas</h2>
      ${all.length ? `<p class="muted">${list.length} ${list.length === 1 ? 'escena' : 'escenas'}</p>` : ''}</div>
      ${titles.length ? `<button class="btn primary small" id="upScene">${icon('image-plus')} Subir</button>` : ''}</div>
    ${owners.length > 1 ? `<div class="chips" id="sceneChips"><button class="chip ${ui.scenesOf ? '' : 'on'}" data-o="">Todas</button>${owners.map(t => `<button class="chip ${ui.scenesOf === t.id ? 'on' : ''}" data-o="${t.id}">${esc(t.name)}</button>`).join('')}</div>` : ''}
    ${all.length ? `<div class="scene-grid mt">${list.map(({ t, q }) => sceneTile(t, q, true)).join('')}</div>`
    : `<div class="empty">${mascot('lee', 100)}<p>${titles.length ? 'Sube capturas de tus escenas favoritas y las verás todas juntas aquí.' : 'Agrega primero un título con el botón <b>+</b> y luego sube aquí tus escenas favoritas.'}</p></div>`}`;
  hydrateImages(app);
  $('#upScene')?.addEventListener('click', () => {
    const t = titles.find(x => x.id === ui.scenesOf) || (titles.length === 1 ? titles[0] : null);
    t ? sceneInput(t) : pickTitleForScene();
  });
  const chips = $('#sceneChips');
  if (chips) {
    const on = chips.querySelector('.on'); chips.scrollLeft = on.offsetLeft - (chips.clientWidth - on.offsetWidth) / 2;
    chips.onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; ui.scenesOf = b.dataset.o; renderScenes(); };
  }
  app.querySelector('.scene-grid')?.addEventListener('click', e => {
    const el = e.target.closest('[data-q]'); if (!el) return;
    const t = titles.find(x => x.id === el.dataset.t); sceneViewer(t, t.citas.find(c => c.id === el.dataset.q), true);
  });
}
// Botón +: historia nueva o escena nueva. Sin historias todavía, va directo al formulario.
function openNew() {
  if (!titles.length) return go('#/nuevo');
  const s = openSheet(`<h3>¿Qué quieres agregar?</h3><div class="list">
    <button class="item pick-title" id="newTitle">${icon('book-open')}<span><b>Nueva historia</b><small class="muted">Manhwa, libro, serie o película</small></span></button>
    <button class="item pick-title" id="newScene">${icon('image-plus')}<span><b>Nueva escena</b><small class="muted">Sube capturas de tu galería</small></span></button></div>`);
  s.querySelector('#newTitle').onclick = () => { closeSheet(); page() === 'nuevo' ? render() : go('#/nuevo'); };
  s.querySelector('#newScene').onclick = () => {
    // Dentro de una historia, la escena es de esa historia.
    const t = page() === 't' ? titles.find(x => x.id === location.hash.split('/')[2]) : titles.length === 1 ? titles[0] : null;
    t ? sceneInput(t) : pickTitleForScene();
  };
}
function pickTitleForScene() {
  const list = [...titles].sort((a, b) => pAt(b).localeCompare(pAt(a)));
  const s = openSheet(`<h3>¿De qué historia es?</h3><div class="list">${list.map(t => `<button class="item pick-title" data-id="${t.id}">${icon(typeOf(t.type).icon)}<b>${esc(t.name)}</b></button>`).join('')}</div>`);
  s.querySelector('.list').onclick = e => { const b = e.target.closest('[data-id]'); if (b) sceneInput(titles.find(t => t.id === b.dataset.id)); };
}
async function plusOne(id) {
  const t = titles.find(x => x.id === id);
  if (atEnd(t)) return toast(`Ya vas en el último ${unit(t).one.toLowerCase()}`);
  const r = advance(t, (prog(t).current || 0) + 1);
  if (isMovie(t)) setProg(t, { status: 'terminado' });
  await save(t);
  toast(isMovie(t) ? 'Marcada como vista' : r === 'fin' ? '¡Terminado!' : `${unit(t).one} ${prog(t).current}`);
  const y = window.scrollY; page() === 'seguir' ? renderFollow(true) : renderLibrary(); window.scrollTo(0, y);
}

function openFilters() {
  const rs = readers();
  const genres = [...new Set([...GENRES, ...titles.flatMap(t => t.genres || [])])].filter(g => titles.some(t => (t.genres || []).includes(g)));
  const draft = { sec: ui.sec, status: ui.status, type: ui.type, reader: ui.reader, genre: ui.genre, emi: ui.emi, lista: ui.lista, sort: ui.sort };
  const group = (key, opts) => `<div class="seg" data-key="${key}">${opts.map(([v, l, ic]) => `<button type="button" data-v="${esc(v)}" class="${draft[key] === v ? 'on' : ''}">${ic ? icon(ic) + ' ' : ''}${esc(l)}</button>`).join('')}</div>`;
  const s = openSheet(`
    <h3>Filtrar y ordenar</h3>
    <div class="field"><label>Ordenar por</label>${group('sort', SORTS)}</div>
    <div class="field"><label>Estado</label>${group('status', [['todos', 'Todos'], ...STATUSES.map(x => [x.id, x.id === 'leyendo' ? 'Leyendo o viendo' : x.label, x.icon])])}</div>
    ${allLists().length ? `<div class="field"><label>Lista</label>${group('lista', [['', 'Todas'], ...allLists().map(l => [l, l, 'list'])])}</div>` : ''}
    <div class="field"><label>Publicación</label>${group('emi', [['todos', 'Todos'], ['emision', 'En emisión', 'radio'], ['completo', 'Completos', 'flag']])}</div>
    <div class="field"><label>Tipo</label>${group('type', [['todos', 'Todos'], ...TYPES.filter(x => ui.sec === 'todo' || secOf({ type: x.id }) === ui.sec).map(x => [x.id, x.label, x.icon])])}</div>
    ${rs.length ? `<div class="field"><label>De quién es</label>${group('reader', [['todos', 'Todas', 'users'], ...rs.map(r => [r, r])])}</div>` : ''}
    ${genres.length ? `<div class="field"><label>Género</label>${group('genre', [['', 'Todos'], ...genres.map(g => [g, g])])}</div>` : ''}
    <div class="row"><button class="btn" id="fclear">Limpiar</button><button class="btn primary" id="fapply"></button></div>`);
  const count = () => titles.filter(t => matches(t, { ...ui, ...draft })).length;
  const upd = () => { s.querySelector('#fapply').textContent = `Ver ${count()} ${count() === 1 ? 'título' : 'títulos'}`; };
  s.querySelectorAll('.seg[data-key]').forEach(g => g.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    draft[g.dataset.key] = b.dataset.v;
    g.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); upd();
  });
  s.querySelector('#fclear').onclick = () => { Object.assign(ui, FILTER_RESET); closeSheet(); drawResults(); };
  s.querySelector('#fapply').onclick = () => { Object.assign(ui, draft); localStorage.setItem('sort', ui.sort); closeSheet(); drawResults(); };
  upd();
}

function matches(t, f) {
  const q = (f.q || '').trim().toLowerCase();
  return (!f.sec || f.sec === 'todo' || secOf(t) === f.sec) &&
    (f.status === 'todos' || prog(t).status === f.status) &&
    (f.type === 'todos' || t.type === f.type) &&
    (!f.emi || f.emi === 'todos' || (f.emi === 'emision') === !!t.emision) &&
    (f.reader === 'todos' || t.reader === f.reader || t.reader === 'Ambas') &&
    (!f.genre || (t.genres || []).includes(f.genre)) &&
    (!f.lista || (t.listas || []).includes(f.lista)) &&
    (!q || [t.name, t.author, ...(t.genres || [])].join(' ').toLowerCase().includes(q));
}

function drawResults() {
  let list = titles.filter(t => matches(t, ui));
  const by = {
    recent: (a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''),
    added: (a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''),
    name: (a, b) => a.name.localeCompare(b.name, 'es'),
    rating: (a, b) => (prog(b).rating || avgChapters(b)) - (prog(a).rating || avgChapters(a)),
    progress: (a, b) => (prog(b).current || 0) - (prog(a).current || 0),
    mine: (a, b) => (pref(a).orden ?? 1e9) - (pref(b).orden ?? 1e9) || (b.createdAt || '').localeCompare(a.createdAt || ''),
  };
  const sorter = by[ui.sort] || by.recent;
  list.sort((a, b) => (pref(b).pin ? 1 : 0) - (pref(a).pin ? 1 : 0) || sorter(a, b)); // fijados siempre primero
  $('#count').textContent = `${list.length} ${list.length === 1 ? 'título' : 'títulos'}`;
  $('#sortLabel').textContent = (SORTS.find(x => x[0] === ui.sort) || SORTS[0])[1];
  const af = activeFilters();
  $('#fcount').hidden = !af.length; $('#fcount').textContent = af.length;
  $('#activeChips').innerHTML = af.map(([k, l]) => `<button class="chip on" data-f="${k}">${esc(l)} ${icon('x')}</button>`).join('');
  $('#activeChips').hidden = !af.length;
  const box = $('#results');
  if (!titles.length) {
    box.innerHTML = `<div class="empty"><p><b>Todavía no hay títulos</b></p><p>Toca el botón <b>+</b> de abajo para agregar tu primer manhwa, libro, serie o película.</p></div>`;
    return;
  }
  if (!list.length) {
    const sc = SECTIONS.find(x => x.id === ui.sec);
    const onlySec = ui.sec !== 'todo' && !titles.some(t => secOf(t) === ui.sec);
    box.innerHTML = `<div class="empty">${mascot('wow', 90)}<p>${onlySec ? `Todavía no tienes ${sc.label.toLowerCase()}. Toca el <b>+</b> para agregar.` : 'No encontré nada con esos filtros.'}</p></div>`; return;
  }
  box.innerHTML = `<div class="grid">${list.map(t => {
    const u = unit(t), p = prog(t), r = p.rating || avgChapters(t);
    return `<article class="card" data-id="${t.id}">
      ${coverHtml(t)}
      <span class="badge">${icon(statusOf(p.status, t).icon)} ${statusOf(p.status, t).label}</span>${pref(t).pin ? `<span class="pin-badge" title="Fijado">${icon('pin')}</span>` : ''}
      <div class="card-body">
        <div class="card-title">${esc(t.name)}</div>
        <div class="card-meta"><span>${isMovie(t) ? (atEnd(t) ? '' : 'Por ver') : `${u.short} ${p.current || 0}${t.total ? '/' + t.total : ''}`}${t.emision ? ` <span class="emi" title="En emisión">${icon('radio')}</span>` : ''}</span>${r ? hearts(r) : ''}</div>
        ${atEnd(t) ? `<div class="plus1 wide done">${icon('circle-check')} ${isMovie(t) ? 'Vista' : 'Completo'}</div>` : isMovie(t) ? `<button class="plus1 wide" data-plus="${t.id}">${icon('eye')} Ya la vi</button>` : `<button class="plus1 wide" data-plus="${t.id}" aria-label="Sumar un ${u.one.toLowerCase()}">${icon('plus')} 1 ${u.one.toLowerCase()}</button>`}
      </div></article>`;
  }).join('')}</div>`;
  box.onclick = async e => {
    const plus = e.target.closest('[data-plus]');
    if (plus) { e.stopPropagation(); return plusOne(plus.dataset.plus); }
    const card = e.target.closest('.card');
    if (card) go('#/t/' + card.dataset.id);
  };
  hydrateImages(box);
  // "Mi orden": mantener presionada una tarjeta y arrastrarla.
  if (ui.sort === 'mine' && window.Sortable) {
    box.insertAdjacentHTML('afterbegin', `<p class="muted drag-hint">${icon('grip-vertical')} Mantén presionada una tarjeta y arrástrala para ordenar.</p>`);
    Sortable.create(box.querySelector('.grid'), {
      animation: 160, delay: 220, delayOnTouchOnly: true, ghostClass: 'drag-ghost', chosenClass: 'drag-chosen',
      onEnd: async ev => {
        if (ev.oldIndex === ev.newIndex) return;
        const ids = [...box.querySelectorAll('.grid > .card')].map(c => c.dataset.id);
        for (const [i, id] of ids.entries()) {
          const t = titles.find(x => x.id === id);
          if (pref(t).orden !== i) { setPref(t, { orden: i }); await save(t); }
        }
      },
    });
  }
}

// ---------- formulario de título ----------
function renderForm(t) {
  const isNew = !t;
  const defType = SECTIONS.find(x => x.id === ui.sec)?.def || 'manhwa';
  t = t ? structuredClone(t) : { id: uid(), type: defType, name: '', author: '', genres: [], total: defType === 'pelicula' ? 1 : '', emision: !['libro', 'pelicula'].includes(defType), unit: defaultUnit(defType), link: '', notes: '', reader: '', chapters: [], bookmarks: [], characters: [], createdAt: today(), addedBy: Sync.user ? Sync.name : '' };
  // Estado, "voy en" y calificación son solo tuyos; lo demás lo comparten.
  const p = isNew ? { current: 0, status: 'leyendo', rating: 0 } : { ...prog(t) };
  setHeader(isNew ? 'Nuevo título' : 'Editar título', true);
  $('#dock').hidden = true;
  let newCover = null, removeCover = false;
  const rs = readers();
  app.innerHTML = `
    <form id="f" class="glass-form">
      <div class="field"><label>Portada</label>
        <div class="picker">
          ${t.coverId ? `<img class="preview" id="cv" data-img="${t.coverId}" alt="">` : `<div class="preview" id="cv">${icon('image')}</div>`}
          <div class="row" style="flex-direction:column;gap:8px">
            <button type="button" class="btn small" id="pickCover">${icon('camera')} Elegir de la galería</button>
            <button type="button" class="btn small danger" id="rmCover" ${t.coverId ? '' : 'hidden'}>Quitar</button>
          </div>
          <input type="file" accept="image/*" id="coverFile">
        </div></div>
      <div class="field"><label>Título *</label><div class="row" style="gap:8px"><input name="name" required value="${esc(t.name)}" placeholder="Ej. Solo Leveling" style="flex:3">
        <button type="button" class="btn small" id="lookup" style="flex:none">${icon('search')} Buscar datos</button></div></div>
      <div class="field"><label>Tipo</label><div class="seg" id="typeSeg">
        ${TYPES.map(x => `<button type="button" data-v="${x.id}" class="${t.type === x.id ? 'on' : ''}">${icon(x.icon)} ${x.label}</button>`).join('')}</div></div>
      <div class="field"><label>Mi estado</label><div class="seg" id="statusSeg"></div></div>
      ${rs.length ? `<div class="field"><label id="whoLbl">¿Quién lo lee?</label><div class="seg" id="readerSeg">
        ${[...rs, 'Ambas'].map(x => `<button type="button" data-v="${esc(x)}" class="${t.reader === x ? 'on' : ''}">${esc(x)}</button>`).join('')}</div></div>` : ''}
      <div class="field"><label>Autor/a</label><input name="author" value="${esc(t.author)}"></div>
      <div class="field"><label>Géneros</label><div class="seg genre-pick" id="genreSeg"></div>
        <div class="row mt" style="gap:8px"><input id="newGenre" placeholder="Otro género..." style="flex:3"><button type="button" class="btn small" id="addGenre" style="flex:1">${icon('plus')} Agregar</button></div></div>
      <div class="field"><label>${icon('list')} Listas</label><div class="seg genre-pick" id="listSeg"></div>
        <div class="row mt" style="gap:8px"><input id="newList" placeholder="Nueva lista, ej. Para vacaciones" style="flex:3"><button type="button" class="btn small" id="addList" style="flex:1">${icon('plus')} Crear</button></div></div>
      <div class="field" id="unitField"><label>Llevar la cuenta por</label><div class="seg" id="unitSeg">
        ${[['cap', 'Capítulos'], ['pag', 'Páginas'], ['ep', 'Episodios']].map(([v, l]) => `<button type="button" data-v="${v}" class="${(t.unit || 'cap') === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
      <div class="field" id="emiField"><label>Publicación</label><div class="seg" id="emiSeg">
        <button type="button" data-v="1" class="${t.emision ? 'on' : ''}">${icon('radio')} En emisión</button>
        <button type="button" data-v="0" class="${t.emision ? '' : 'on'}">${icon('flag')} Completo</button></div></div>
      <div class="row" id="curRow">
        <div class="field"><label id="curLbl">Voy en</label><input name="current" type="number" inputmode="numeric" min="0" ${t.total ? `max="${t.total}"` : ''} value="${p.current || 0}"></div>
        <div class="field" id="totField" ${t.emision ? 'hidden' : ''}><label>Total (si sabes)</label><input name="total" type="number" inputmode="numeric" min="0" value="${esc(t.total)}"></div>
      </div>
      <div class="field" id="diasField"><label>${icon('calendar-days')} Días en que sale <span id="diasUnit">capítulo</span> nuevo</label><div class="seg days-pick" id="diasSeg">
        ${DAYS.map(([n, l]) => `<button type="button" data-d="${n}" class="${(t.dias || []).includes(n) ? 'on' : ''}">${l}</button>`).join('')}</div>
        <div class="row mt" style="align-items:center;gap:8px"><span class="muted" style="font-size:.85rem;flex:none">o en una fecha:</span><input name="proxima" type="date" value="${esc(t.proxima || '')}"></div></div>
      <div class="field"><label>Mi calificación general</label><div id="rateBox">${hearts(p.rating, 'input')}</div></div>
      <div class="field"><label id="linkLbl">Link para leer</label><input name="link" type="url" value="${esc(t.link)}" placeholder="https://..."></div>
      <div class="field"><label>Notas</label><textarea name="notes" placeholder="¿Qué te pareció? ¿Teorías?">${esc(t.notes)}</textarea></div>
      <button class="btn primary block" type="submit">${isNew ? 'Guardar' : 'Guardar cambios'}</button>
      ${isNew ? '' : '<button class="btn danger block mt" type="button" id="del">Eliminar título</button>'}
    </form>`;
  hydrateImages(app);
  const seg = (id, key, obj = t) => {
    const g = $('#' + id); if (!g) return;
    g.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      obj[key] = (key === 'reader' && obj.reader === b.dataset.v) ? '' : b.dataset.v;
      g.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === obj[key]));
      if (key === 'type') { // libros por páginas, series por episodios, películas sin cuenta
        const was = t.unit;
        if (isNew || isMovie(t) || was === 'peli' || t.type === 'serie') t.unit = defaultUnit(t.type);
        if (isNew && (BOOK_TYPES.includes(t.type)) && t.emision) $('#emiSeg [data-v="0"]').click();
        applyType();
      }
    };
  };
  const drawStatus = () => {
    $('#statusSeg').innerHTML = STATUSES.map(x => { const st = statusOf(x.id, t); return `<button type="button" data-v="${x.id}" class="${p.status === x.id ? 'on' : ''}">${icon(st.icon)} ${st.label}</button>`; }).join('');
  };
  // Ajusta el formulario al tipo: una película no tiene capítulos ni días de estreno.
  const applyType = () => {
    const mv = isMovie(t), w = isWatch(t);
    $('#unitSeg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === t.unit));
    $('#unitField').hidden = mv; $('#emiField').hidden = mv; $('#curRow').hidden = mv; $('#diasField').hidden = mv;
    if (!mv) $('#totField').hidden = t.emision;
    $('#diasUnit').textContent = t.unit === 'ep' ? 'episodio' : 'capítulo';
    $('#linkLbl').textContent = w ? 'Link para ver' : 'Link para leer';
    if ($('#whoLbl')) $('#whoLbl').textContent = w ? '¿Quién lo ve?' : '¿Quién lo lee?';
    drawStatus();
  };
  applyType();
  seg('typeSeg', 'type'); seg('statusSeg', 'status', p); seg('readerSeg', 'reader'); seg('unitSeg', 'unit');
  bindHeartsInput($('#rateBox'), v => p.rating = v, () => p.rating);
  t.dias = [...(t.dias || [])];
  $('#diasSeg').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = +b.dataset.d;
    t.dias = t.dias.includes(d) ? t.dias.filter(x => x !== d) : [...t.dias, d];
    b.classList.toggle('on');
  };
  // El "voy en" no puede pasar del total.
  const curIn = $('#f [name=current]'), totIn = $('#f [name=total]');
  totIn.oninput = () => { const n = numOr(totIn.value); if (n > 0 && !t.emision) curIn.max = n; else curIn.removeAttribute('max'); };
  // En emisión: todavía salen capítulos, así que no hay total ni límite.
  $('#emiSeg').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    t.emision = b.dataset.v === '1';
    $('#emiSeg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    $('#totField').hidden = t.emision; totIn.oninput();
  };
  // Géneros: opciones para tocar, más los que ya usas y los que agregues.
  t.genres = [...(t.genres || [])];
  const drawGenres = () => {
    const used = titles.flatMap(x => x.genres || []);
    const all = [...new Set([...GENRES, ...used, ...t.genres])];
    $('#genreSeg').innerHTML = all.map(g => `<button type="button" data-g="${esc(g)}" class="${t.genres.includes(g) ? 'on' : ''}">${esc(g)}</button>`).join('');
  };
  drawGenres();
  $('#genreSeg').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const g = b.dataset.g;
    t.genres = t.genres.includes(g) ? t.genres.filter(x => x !== g) : [...t.genres, g];
    b.classList.toggle('on');
  };
  const addGenre = () => {
    const g = $('#newGenre').value.trim(); if (!g) return;
    const match = [...GENRES, ...t.genres].find(x => x.toLowerCase() === g.toLowerCase()) || g;
    if (!t.genres.includes(match)) t.genres.push(match);
    $('#newGenre').value = ''; drawGenres();
  };
  $('#addGenre').onclick = addGenre;
  t.listas = [...(t.listas || [])];
  const drawLists = () => {
    const all = [...new Set([...allLists(), ...t.listas])];
    $('#listSeg').innerHTML = all.length ? all.map(l => `<button type="button" data-l="${esc(l)}" class="${t.listas.includes(l) ? 'on' : ''}">${esc(l)}</button>`).join('')
      : '<span class="muted" style="font-size:.85rem">Todavía no hay listas. Crea una abajo.</span>';
  };
  drawLists();
  $('#listSeg').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const l = b.dataset.l; t.listas = t.listas.includes(l) ? t.listas.filter(x => x !== l) : [...t.listas, l]; b.classList.toggle('on');
  };
  const addList = () => {
    const l = $('#newList').value.trim(); if (!l) return;
    const match = allLists().find(x => x.toLowerCase() === l.toLowerCase()) || l;
    if (!t.listas.includes(match)) t.listas.push(match);
    $('#newList').value = ''; drawLists();
  };
  $('#addList').onclick = addList;
  $('#newList').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); addList(); } };
  $('#newGenre').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); addGenre(); } };
  $('#pickCover').onclick = () => $('#coverFile').click();
  const setCover = blob => {
    newCover = blob; removeCover = false;
    const img = document.createElement('img'); img.className = 'preview'; img.id = 'cv'; img.src = URL.createObjectURL(newCover);
    $('#cv').replaceWith(img); $('#rmCover').hidden = false;
  };
  $('#coverFile').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    setCover(await resizeImage(file, 900));
  };
  // Buscar portada y datos por nombre (AniList para manhwas/mangas, Google Books para libros).
  $('#lookup').onclick = () => {
    const q = $('#f [name=name]').value.trim();
    if (!q) { toast('Escribe primero el nombre'); $('#f [name=name]').focus(); return; }
    lookupSheet(q, BOOK_TYPES.includes(t.type) ? 'libros' : t.type === 'serie' ? 'series' : isMovie(t) ? 'peliculas' : 'manhwas', async r => {
      const f = $('#f').elements;
      f.name.value = r.name;
      if (r.author) f.author.value = r.author;
      if (r.type) { t.type = r.type; $('#typeSeg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === t.type)); }
      if (r.unit) t.unit = r.unit;
      applyType();
      if (r.genres?.length) { t.genres = [...new Set([...t.genres, ...r.genres])]; drawGenres(); }
      if (r.emision !== undefined && $(`#emiSeg [data-v="${r.emision ? 1 : 0}"]`)) $(`#emiSeg [data-v="${r.emision ? 1 : 0}"]`).click();
      if (r.total && !t.emision && !isMovie(t)) { f.total.value = r.total; f.total.oninput?.(); }
      if (r.notes && !f.notes.value.trim()) f.notes.value = r.notes;
      if (r.cover) {
        try { const res = await fetch(r.cover); if (!res.ok) throw 0; setCover(await resizeImage(await res.blob(), 900)); }
        catch { toast('No pude bajar la portada; puedes elegirla de la galería'); }
      }
    });
  };
  $('#rmCover').onclick = () => {
    newCover = null; removeCover = true;
    const d = document.createElement('div'); d.className = 'preview'; d.id = 'cv'; d.innerHTML = icon('image');
    $('#cv').replaceWith(d); $('#rmCover').hidden = true;
  };
  if (!isNew) $('#del').onclick = async () => {
    if (!confirm(`¿Eliminar "${t.name}" con todos sus capítulos, marcadores y personajes?`)) return;
    const imgs = [t.coverId, ...t.bookmarks.map(b => b.imageId), ...t.characters.map(c => c.imageId), ...(t.citas || []).map(c => c.imageId)];
    for (const id of imgs) await DB.deleteImage(id);
    await DB.deleteTitle(t.id);
    Sync.markDeleted(t.id);
    titles = titles.filter(x => x.id !== t.id);
    toast('Eliminado'); go('');
  };
  $('#f').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    t.name = fd.get('name').trim();
    if (!t.name) return;
    t.author = fd.get('author').trim();
    if (isMovie(t)) { t.emision = false; t.unit = 'peli'; t.dias = []; }
    t.total = isMovie(t) ? 1 : !t.emision && fd.get('total') ? numOr(fd.get('total')) : '';
    let cur = isMovie(t) ? (p.status === 'terminado' ? 1 : 0) : numOr(fd.get('current'));
    if (t.total && cur > t.total) { cur = t.total; toast(`Solo tiene ${t.total} ${unit(t).many}`); }
    if (t.total && p.status === 'terminado') cur = t.total;
    else if (t.total && cur >= t.total && p.status === 'leyendo') p.status = 'terminado';
    const was = prog(t).current || 0;
    if (cur > was && !isNew) t.log = [...(t.log || []), { d: today(), n: cur - was, by: me() }].slice(-400);
    if (cur !== was || p.status !== prog(t).status || p.rating !== prog(t).rating || isNew) setProg(t, { current: cur, status: p.status, rating: p.rating });
    t.link = fd.get('link').trim();
    t.proxima = fd.get('proxima') || '';
    t.notes = fd.get('notes');
    if (newCover) { await DB.deleteImage(t.coverId); t.coverId = uid(); await DB.putImage(t.coverId, newCover); }
    else if (removeCover) { await DB.deleteImage(t.coverId); t.coverId = null; }
    await save(t);
    toast(isNew ? '¡Agregado!' : 'Guardado');
    if (isNew) location.replace('#/t/' + t.id); else history.back();
  };
}

function bindHeartsInput(box, set, get) {
  box.onclick = e => {
    const h = e.target.closest('.h'); if (!h) return;
    const v = +h.dataset.v;
    set(get() === v ? 0 : v); // tocar el mismo corazón lo quita
    box.innerHTML = hearts(get(), 'input');
  };
}

// ---------- detalle ----------
function renderDetail(t, tab) {
  setHeader('', true);
  $('#dock').hidden = false;
  const u = unit(t), avg = avgChapters(t), p = prog(t), pct = t.total ? Math.min(100, (p.current || 0) / t.total * 100) : 0;
  const ty = typeOf(t.type), st = statusOf(p.status, t), end = atEnd(t);
  const pctOf = c => t.total ? Math.min(100, (c || 0) / t.total * 100) : 0;
  const others = othersProg(t);
  app.innerHTML = `
    <div class="hero">
      ${coverHtml(t)}
      <div style="flex:1;min-width:0">
        <h2>${esc(t.name)}</h2>
        <div class="sub">${t.author ? esc(t.author) + ' · ' : ''}${icon(ty.icon)} ${ty.label}${t.emision ? ` · ${icon('radio')} En emisión` : ''}</div>
        <span class="pill">${icon(st.icon)} ${st.label}</span>${t.reader ? `<span class="pill">${icon('user')} ${esc(t.reader)}</span>` : ''}
        ${hasSchedule(t) ? `<div class="upd-line">${icon('calendar-days')} ${[scheduleText(t), nextUpdate(t) ? `próximo ${unit(t).one.toLowerCase()} ` + whenText(nextUpdate(t)) : ''].filter(Boolean).join(' · ')}</div>` : ''}
        <div class="mt">${hearts(p.rating || avg)}</div>
        ${avg ? `<div class="muted" style="font-size:.8rem;margin-top:4px">Promedio de ${unit(t).many}: ${avg.toFixed(1)} de 5</div>` : ''}
        <div class="mt hero-actions">
          <button class="btn small" id="edit">${icon('pencil')} Editar</button>
          <button class="btn small icon-only ${pref(t).pin ? 'on' : ''}" id="pin" aria-label="${pref(t).pin ? 'Quitar de fijados' : 'Fijar arriba'}" title="${pref(t).pin ? 'Quitar de fijados' : 'Fijar arriba'}">${icon(pref(t).pin ? 'pin-off' : 'pin')}</button>
          ${readers().filter(r => r !== me()).length ? `<button class="btn small" id="reco">${icon('send')} Recomendar</button>` : ''}
          ${t.link ? `<a class="btn small" style="text-decoration:none;text-align:center" href="${esc(t.link)}" target="_blank" rel="noopener">${icon('external-link')} ${isWatch(t) ? 'Ver' : 'Leer'}</a>` : ''}
        </div>
      </div>
    </div>
    ${(t.recos || []).filter(r => r.to === me()).slice(-1).map(r => `<div class="reco-note glass">${icon('gift')} <span><b>${esc(r.from)}</b> te lo recomendó${r.note ? `: “${esc(r.note)}”` : ''}</span></div>`).join('')}
    ${isMovie(t) ? `<div class="progress-box movie-box">
      <div><div class="muted" style="font-size:.8rem">Película</div><div class="num">${end ? 'Ya la vi' : 'Por ver'}</div></div>
      <button class="btn ${end ? '' : 'primary'}" id="seen">${icon(end ? 'eye-off' : 'eye')} ${end ? 'Desmarcar' : 'Ya la vi'}</button>
    </div>` : `<div class="progress-box">
      <div><div class="muted" style="font-size:.8rem">Me quedé en</div>
        <div class="num">${u.short} ${p.current || 0}${t.total ? `<span class="muted" style="font-size:1rem"> / ${t.total}</span>` : ''}</div>
        ${t.total ? `<div class="bar"><i style="width:${pct}%"></i></div>` : ''}</div>
      <div class="stepper"><button id="minus" aria-label="Restar" ${p.current > 0 ? '' : 'disabled'}>−</button><button class="main" id="plus" aria-label="Sumar" ${end ? 'disabled' : ''}>+</button></div>
    </div>`}
    ${others.length ? `<div class="others-prog">${others.map(o => `<div class="op glass">${icon(statusOf(o.status, t).icon)} <span><b>${esc(o.name)}</b> ${isMovie(t) ? '' : `va en ${u.short.toLowerCase()} ${o.current || 0}${t.total ? '/' + t.total : ''} · `}${statusOf(o.status, t).label}</span>${t.total && !isMovie(t) ? `<div class="bar"><i style="width:${pctOf(o.current)}%"></i></div>` : ''}</div>`).join('')}</div>` : ''}
    <nav class="tabs">
      ${[['resumen', 'Resumen'], ['citas', `Escenas${(t.citas || []).length ? ` (${t.citas.length})` : ''}`], ['caps', u.many[0].toUpperCase() + u.many.slice(1)], ['marcadores', 'Marcadores'], ['personajes', 'Personajes']]
        .filter(([id]) => !isMovie(t) || !['caps', 'marcadores'].includes(id)).map(([id, l]) => `<button class="tab ${tab === id || (id === 'caps' && tab === 'extras') ? 'on' : ''}" data-tab="${id}">${l}</button>`).join('')}
    </nav>
    <div id="tabBody"></div>`;
  hydrateImages(app);
  $('#edit').onclick = () => go('#/editar/' + t.id);
  app.querySelector('#reco')?.addEventListener('click', () => recoSheet(t));
  $('#pin').onclick = async () => { const on = !pref(t).pin; setPref(t, { pin: on }); await save(t); toast(on ? 'Fijado arriba en tu biblioteca' : 'Ya no está fijado'); renderDetail(t, tab); };
  const step = async d => {
    if (d > 0 && atEnd(t)) return;
    if (advance(t, (prog(t).current || 0) + d) === 'fin') toast('¡Terminado!');
    await save(t); renderDetail(t, tab);
  };
  if (isMovie(t)) $('#seen').onclick = async () => {
    if (end) { advance(t, 0); setProg(t, { status: 'pendiente' }); toast('Desmarcada'); } else { advance(t, 1); setProg(t, { status: 'terminado' }); toast('Marcada como vista'); }
    await save(t); renderDetail(t, tab);
  };
  else { $('#minus').onclick = () => step(-1); $('#plus').onclick = () => step(1); }
  { const tb = app.querySelector('.tabs'), on = tb.querySelector('.tab.on'); if (on) tb.scrollLeft = on.offsetLeft - (tb.clientWidth - on.offsetWidth) / 2; }
  app.querySelector('.tabs').onclick = e => {
    const b = e.target.closest('.tab'); if (!b) return;
    location.replace(`#/t/${t.id}/${b.dataset.tab}`);
  };
  const body = $('#tabBody');
  ({ resumen: tabSummary, caps: tabChapters, extras: (t, b) => tabChapters(t, b, true), marcadores: tabBookmarks, personajes: tabCharacters, citas: tabQuotes }[tab] || tabSummary)(t, body);
  hydrateImages(body);
}

function tabSummary(t, body) {
  const chs = t.chapters || [];
  const best = [...chs].filter(c => c.rating).sort((a, b) => b.rating - a.rating)[0];
  const lastBm = [...(t.bookmarks || [])].sort((a, b) => b.date.localeCompare(a.date))[0];
  const favs = (t.characters || []).filter(c => c.fav);
  const scenes = (t.citas || []).filter(q => q.imageId).sort((a, b) => (b.d || '').localeCompare(a.d || ''));
  body.innerHTML = `
    <div class="stats">
      ${isMovie(t) ? '' : `<div class="stat"><b>${chs.filter(c => !c.extra).length}</b><span>${unit(t).many} calificados</span></div>`}
      <div class="stat"><b>${(t.bookmarks || []).length}</b><span>marcadores</span></div>
      <div class="stat"><b>${(t.characters || []).length}</b><span>personajes</span></div>
    </div>
    ${t.genres?.length ? `<div>${t.genres.map(g => `<span class="pill">${esc(g)}</span>`).join('')}</div>` : ''}
    <div class="mt"><div class="section-title"><h3>${icon('images')} Escenas favoritas</h3><button class="btn small" id="sumScene">${icon('image-plus')} Subir</button></div>
      ${scenes.length ? `<div class="scene-strip">${scenes.slice(0, 10).map(q => sceneTile(t, q)).join('')}</div>` : `<p class="muted" style="margin:0;font-size:.88rem">Sube capturas de las escenas que más te gustaron.</p>`}</div>
    ${lastBm ? `<div class="mt"><div class="section-title"><h3>${icon('bookmark')} Último marcador</h3></div>${bookmarkItem(t, lastBm)}</div>` : ''}
    ${best ? `<div class="mt"><div class="section-title"><h3>${icon('trophy')} Mejor ${unit(t).one.toLowerCase()}</h3></div>${chapterItem(t, best)}</div>` : ''}
    ${favs.length ? `<div class="mt"><div class="section-title"><h3>${icon('heart')} Favoritos</h3></div><div class="chars">${favs.map(charItem).join('')}</div></div>` : ''}
    ${t.notes ? `<div class="notes-box">${esc(t.notes)}</div>` : ''}
    <p class="muted mt" style="font-size:.8rem">Agregado${t.addedBy ? ' por ' + esc(t.addedBy) : ''} el ${fmtDate(t.createdAt)} · Actualizado${t.updatedBy ? ' por ' + esc(t.updatedBy) : ''} el ${fmtDate(t.updatedAt)}</p>`;
  $('#sumScene').onclick = () => sceneInput(t);
  body.onclick = e => {
    const sc = e.target.closest('[data-q]'); if (sc) return sceneViewer(t, t.citas.find(c => c.id === sc.dataset.q));
    const it = e.target.closest('[data-ch]'); if (it) return chapterSheet(t, t.chapters.find(c => c.id === it.dataset.ch));
    const bm = e.target.closest('[data-bm]'); if (bm) return bookmarkSheet(t, t.bookmarks.find(c => c.id === bm.dataset.bm));
    const ch = e.target.closest('[data-char]'); if (ch) return characterSheet(t, t.characters.find(c => c.id === ch.dataset.char));
  };
}

function chapterItem(t, c) {
  const likes = c.likes || [], coms = c.comments || [];
  const social = (likes.length || coms.length || c.by) ? `<div class="social">
      ${c.by ? `<span class="by">${icon('user')} ${esc(c.by)}</span>` : ''}
      ${likes.length ? `<span class="${likes.includes(me()) ? 'liked' : ''}">${icon('heart', 'fill')} ${likes.length}</span>` : ''}
      ${coms.length ? `<span>${icon('message-circle')} ${coms.length}</span>` : ''}</div>` : '';
  return `<div class="item" data-ch="${c.id}">
    <div class="ch ${c.extra ? 'extra' : ''}">${c.extra ? 'Extra' : unit(t).short}<b>${esc(c.num)}</b></div>
    <div class="body">${c.extra && c.titulo ? `<div class="ex-name">${esc(c.titulo)}</div>` : ''}${social}${hearts(c.rating)}${c.moods?.length ? `<div class="moods">${c.moods.map(moodOf).filter(Boolean).map(m => `<span class="mood-tag">${icon(m.icon)} ${m.label}</span>`).join('')}</div>` : ''}
      ${c.note ? `<div class="note">${esc(c.note)}</div>` : ''}<div class="date">${fmtDate(c.date)}</div></div></div>`;
}
function bookmarkItem(t, b) {
  const where = [b.chapter !== '' && b.chapter != null ? `${unit(t).short} ${esc(b.chapter)}` : '', b.page ? `pág./panel ${esc(b.page)}` : ''].filter(Boolean).join(' · ');
  return `<div class="item" data-bm="${b.id}">
    ${b.imageId ? `<img class="thumb" data-img="${b.imageId}" data-ph="thumb" data-icon="bookmark" alt="">` : `<div class="ch">${icon('bookmark')}</div>`}
    <div class="body"><b>${where || 'Marcador'}</b>${b.note ? `<div class="note">${esc(b.note)}</div>` : ''}<div class="date">${fmtDate(b.date)}</div></div></div>`;
}
function charItem(c) {
  return `<div class="char" data-char="${c.id}">
    ${c.imageId ? `<img class="avatar" data-img="${c.imageId}" data-ph="avatar" data-icon="user" alt="">` : `<div class="avatar">${icon('user')}</div>`}
    <div class="name">${c.fav ? `<span class="fav">${icon('heart', 'fill')}</span> ` : ''}${esc(c.name)}</div>${c.role ? `<div class="role">${esc(c.role)}</div>` : ''}</div>`;
}

// Capítulos y extras (historias especiales, capítulos bonus) en la misma pestaña.
function tabChapters(t, body, extras = false) {
  const all = t.chapters || [];
  const nEx = all.filter(c => c.extra).length;
  const chs = all.filter(c => !!c.extra === extras).sort((a, b) => numOr(b.num) - numOr(a.num));
  const u1 = unit(t).one.toLowerCase();
  body.innerHTML = `
    <div class="seg ch-switch"><button type="button" data-v="caps" class="${extras ? '' : 'on'}">${unit(t).many[0].toUpperCase() + unit(t).many.slice(1)} (${all.length - nEx})</button><button type="button" data-v="extras" class="${extras ? 'on' : ''}">${icon('sparkles')} Extras (${nEx})</button></div>
    <div class="section-title mt"><h3>${extras ? 'Extras y especiales' : 'Calificación por ' + u1}</h3><button class="btn small primary" id="addCh">${icon('plus')} ${extras ? 'Agregar extra' : 'Calificar'}</button></div>
    ${chs.length ? `<div class="list">${chs.map(c => chapterItem(t, c)).join('')}</div>`
      : extras ? `<div class="empty">${mascot('lee', 100)}<p>Aquí van los capítulos extra, especiales o side stories. Califícalos aparte sin cambiar en qué ${u1} vas.</p></div>`
      : `<div class="empty">${mascot('lee', 100)}<p>Califica cada ${u1} con corazones, emociones y una nota.</p></div>`}`;
  body.querySelector('.ch-switch').onclick = e => { const b = e.target.closest('button'); if (b) location.replace(`#/t/${t.id}/${b.dataset.v}`); };
  $('#addCh').onclick = () => chapterSheet(t, null, extras);
  body.querySelectorAll('[data-ch]').forEach(el => el.onclick = () => chapterSheet(t, t.chapters.find(c => c.id === el.dataset.ch)));
}

function tabBookmarks(t, body) {
  const bms = [...(t.bookmarks || [])].sort((a, b) => b.date.localeCompare(a.date));
  body.innerHTML = `
    <div class="section-title"><h3>Dónde me quedé</h3><button class="btn small primary" id="addBm">${icon('plus')} Marcador</button></div>
    ${bms.length ? `<div class="list">${bms.map(b => bookmarkItem(t, b)).join('')}</div>`
      : `<div class="empty">${mascot('duerme', 100)}<p>Guarda el ${unit(t).one.toLowerCase()}, la página o el panel donde te quedaste, con una captura si quieres.</p></div>`}`;
  $('#addBm').onclick = () => bookmarkSheet(t, null);
  body.querySelectorAll('[data-bm]').forEach(el => el.onclick = () => bookmarkSheet(t, t.bookmarks.find(c => c.id === el.dataset.bm)));
}

function tabCharacters(t, body) {
  const cs = [...(t.characters || [])].sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || a.name.localeCompare(b.name, 'es'));
  body.innerHTML = `
    <div class="section-title"><h3>Personajes</h3><button class="btn small primary" id="addChar">${icon('plus')} Personaje</button></div>
    ${cs.length ? `<div class="chars">${cs.map(charItem).join('')}</div>`
      : `<div class="empty">${mascot('saluda', 100)}<p>Agrega a tus personajes con su foto de la galería.</p></div>`}`;
  $('#addChar').onclick = () => characterSheet(t, null);
  body.querySelectorAll('[data-char]').forEach(el => el.onclick = () => characterSheet(t, t.characters.find(c => c.id === el.dataset.char)));
}

// ---------- hojas (ventanas inferiores) ----------
function openSheet(html) {
  const s = $('#sheet');
  s.innerHTML = html; s.hidden = false; $('#sheetBackdrop').hidden = false;
  document.body.style.overflow = 'hidden';
  hydrateImages(s);
  return s;
}
function closeSheet() {
  $('#sheet').hidden = true; $('#sheetBackdrop').hidden = true; document.body.style.overflow = '';
}
$('#sheetBackdrop').onclick = closeSheet;

// Selector de imagen reutilizable dentro de una hoja
function imagePicker(s, currentId, round) {
  const state = { blob: null, remove: false };
  const pv = s.querySelector('.preview'), file = s.querySelector('input[type=file]'), rm = s.querySelector('[data-rm]');
  s.querySelector('[data-pick]').onclick = () => file.click();
  file.onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    state.blob = await resizeImage(f, round ? 600 : 1200); state.remove = false;
    const img = document.createElement('img'); img.className = pv.className; img.src = URL.createObjectURL(state.blob);
    s.querySelector('.preview').replaceWith(img); rm.hidden = false;
  };
  rm.onclick = () => {
    state.blob = null; state.remove = true;
    const d = document.createElement('div'); d.className = pv.className.replace(/\s*$/, ''); d.innerHTML = icon(round ? 'user' : 'image');
    s.querySelector('.preview').replaceWith(d); rm.hidden = true;
  };
  state.commit = async () => {
    if (state.blob) { await DB.deleteImage(currentId); const id = uid(); await DB.putImage(id, state.blob); return id; }
    if (state.remove) { await DB.deleteImage(currentId); return null; }
    return currentId || null;
  };
  return state;
}
const pickerHtml = (id, round, label) => `
  <div class="field"><label>${label}</label><div class="picker">
    ${id ? `<img class="preview ${round ? 'round' : ''}" data-img="${id}" data-ph="preview ${round ? 'round' : ''}" data-icon="image" alt="">` : `<div class="preview ${round ? 'round' : ''}">${icon(round ? 'user' : 'image')}</div>`}
    <div style="display:flex;flex-direction:column;gap:8px">
      <button type="button" class="btn small" data-pick>${icon('camera')} Elegir de la galería</button>
      <button type="button" class="btn small danger" data-rm ${id ? '' : 'hidden'}>Quitar</button>
    </div><input type="file" accept="image/*"></div></div>`;

function chapterSheet(t, c, extra = false) {
  const isNew = !c, u0 = unit(t);
  if (!isNew) extra = !!c.extra;
  const u = extra ? { one: 'Extra' } : u0;
  const nextExtra = Math.max(0, ...(t.chapters || []).filter(x => x.extra && x.by === me()).map(x => numOr(x.num))) + 1;
  c = c ? { ...c, moods: (c.moods || []).map(m => OLD_MOODS[m] || m) } : { id: uid(), num: extra ? nextExtra : (prog(t).current || 0) || 1, rating: 0, moods: [], note: '', date: today(), by: me(), ...(extra ? { extra: true, titulo: '' } : {}) };
  if (!isNew && c.by && c.by !== me()) return chapterView(t, c);
  const s = openSheet(`
    <h3>${isNew ? (extra ? 'Agregar' : 'Calificar') : 'Editar'} ${u.one.toLowerCase()}</h3>
    <form id="cf">
      <div class="${extra ? 'row' : ''}"><div class="field"><label>${u.one} #</label><input name="num" type="number" inputmode="decimal" step="any" min="0" value="${esc(c.num)}" required></div>
      ${extra ? `<div class="field" style="flex:2"><label>Nombre (opcional)</label><input name="titulo" value="${esc(c.titulo || '')}" placeholder="Ej. Especial de Navidad"></div>` : ''}</div>
      <div class="field"><label>¿Cuánto te gustó?</label><div id="crate">${hearts(c.rating, 'input')}</div></div>
      <div class="field"><label>¿Cómo te hizo sentir?</label><div class="seg mood-pick" id="moods">
        ${MOODS.map(m => `<button type="button" data-m="${m.id}" class="${c.moods.includes(m.id) ? 'on' : ''}">${icon(m.icon)} ${m.label}</button>`).join('')}</div></div>
      <div class="field"><label>Detalle de la calificación</label><textarea name="note" placeholder="Lo que pasó, lo que te gustó o no...">${esc(c.note)}</textarea></div>
      ${isNew && !extra ? `<label class="muted" style="display:flex;gap:8px;align-items:center;margin-bottom:14px"><input type="checkbox" name="adv" checked> Actualizar "me quedé en" a este ${u.one.toLowerCase()}</label>` : ''}
      <button class="btn primary block" type="submit">Guardar</button>
      ${isNew ? '' : '<button class="btn danger block mt" type="button" id="cdel">Eliminar</button>'}
    </form>
    ${isNew ? '' : '<div id="social" class="mt"></div>'}`);
  if (!isNew) drawSocial(t, c, s.querySelector('#social'));
  bindHeartsInput(s.querySelector('#crate'), v => c.rating = v, () => c.rating);
  s.querySelector('#moods').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const m = b.dataset.m; b.classList.toggle('on');
    c.moods = c.moods.includes(m) ? c.moods.filter(x => x !== m) : [...c.moods, m];
  };
  if (!isNew) s.querySelector('#cdel').onclick = async () => {
    if (!confirm('¿Eliminar esta calificación?')) return;
    t.chapters = t.chapters.filter(x => x.id !== c.id); await save(t); render();
  };
  s.querySelector('#cf').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    c.num = numOr(fd.get('num')); c.note = fd.get('note');
    if (extra) c.titulo = (fd.get('titulo') || '').trim();
    const others = t.chapters.filter(x => x.id !== c.id);
    const dup = others.find(x => x.num === c.num && !!x.extra === extra && (x.by || '') === (c.by || ''));
    if (dup && !confirm(`Ya calificaste el ${u.one.toLowerCase()} ${c.num}. ¿Reemplazarlo?`)) return;
    const fresh = t.chapters.find(x => x.id === c.id);
    if (fresh) { c.likes = fresh.likes; c.comments = fresh.comments; } // no pisar reacciones nuevas
    t.chapters = [...others.filter(x => x !== dup), c];
    if (fd.get('adv') && c.num > (prog(t).current || 0)) advance(t, c.num);
    await save(t); toast('Guardado'); render();
  };
}

// Ver la calificación de la otra lectora: corazón y comentarios.
function chapterView(t, c) {
  const u = unit(t);
  const s = openSheet(`
    <h3>${c.extra ? 'Extra' : u.one} ${esc(c.num)}${c.extra && c.titulo ? ': ' + esc(c.titulo) : ''} · calificación de ${esc(c.by)}</h3>
    <div class="item" style="cursor:default"><div class="body">${hearts(c.rating)}
      ${c.moods?.length ? `<div class="moods">${c.moods.map(moodOf).filter(Boolean).map(m => `<span class="mood-tag">${icon(m.icon)} ${m.label}</span>`).join('')}</div>` : ''}
      ${c.note ? `<div class="note">${esc(c.note)}</div>` : ''}<div class="date">${fmtDate(c.date)}</div></div></div>
    <div id="social" class="mt"></div>
    <button class="btn block mt" id="rateMine">${icon('heart')} Calificar yo también este ${c.extra ? 'extra' : u.one.toLowerCase()}</button>`);
  drawSocial(t, c, s.querySelector('#social'));
  s.querySelector('#rateMine').onclick = () => {
    const mine = t.chapters.find(x => x.num === c.num && !!x.extra === !!c.extra && x.by === me());
    chapterSheet(t, mine || null, !!c.extra);
    if (!mine) { $('#cf [name=num]').value = c.num; if (c.extra && $('#cf [name=titulo]')) $('#cf [name=titulo]').value = c.titulo || ''; }
  };
}

function drawSocial(t, c, box) {
  const T = () => titles.find(x => x.id === t.id) || t; // siempre la versión más nueva (puede llegar de la otra)
  const ch = () => T().chapters.find(x => x.id === c.id);
  const draw = () => {
    const keep = box.querySelector('#comIn')?.value || '';
    const cur = ch() || c, likes = cur.likes || [], coms = cur.comments || [];
    const liked = likes.includes(me());
    box.innerHTML = `
      <div class="react-row"><button class="btn small ${liked ? 'primary' : ''}" id="likeBtn">${icon('heart', liked ? 'fill' : '')} ${liked ? 'Te gusta' : 'Me gusta'}</button>
        <span class="muted" style="font-size:.85rem">${likes.length ? `${icon('heart', 'fill')} ${likes.map(esc).join(', ')}` : ''}</span></div>
      <div class="field mt" style="margin-bottom:6px"><label>${icon('message-circle')} Comentarios</label></div>
      <div class="comments">${coms.map(m => `<div class="comment ${m.by === me() ? 'mine' : ''}"><b>${esc(m.by)}</b> ${esc(m.text)}<div class="date">${fmtDate(m.date)}</div></div>`).join('') || '<p class="muted" style="font-size:.85rem;margin:0">Todavía no hay comentarios.</p>'}</div>
      <div class="comment-form"><input id="comIn" placeholder="Escribe un comentario..." maxlength="500"><button class="btn small primary" id="comSend" aria-label="Enviar">${icon('send')}</button></div>`;
    box.querySelector('#likeBtn').onclick = async () => {
      const cur = ch(); if (!cur) return;
      const l = cur.likes || [];
      cur.likes = l.includes(me()) ? l.filter(x => x !== me()) : [...l, me()];
      await save(T()); draw(); refreshBehindSheet();
    };
    const send = async () => {
      const txt = box.querySelector('#comIn').value.trim(); const cur = ch();
      if (!txt || !cur) return;
      box.querySelector('#comIn').value = '';
      cur.comments = [...(cur.comments || []), { id: uid(), by: me(), text: txt, date: today() }];
      await save(T()); draw(); refreshBehindSheet();
    };
    box.querySelector('#comIn').value = keep;
    box.querySelector('#comSend').onclick = send;
    box.querySelector('#comIn').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); send(); } };
  };
  draw();
  box._redraw = draw;
}
// Redibuja la pantalla de fondo sin cerrar la hoja abierta.
function refreshBehindSheet() {
  const body = $('#tabBody'); if (!body) return;
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  const t = titles.find(x => x.id === parts[1]); if (!t) return;
  const tab = parts[2] || 'resumen';
  ({ resumen: tabSummary, caps: tabChapters, extras: (t, b) => tabChapters(t, b, true), marcadores: tabBookmarks, personajes: tabCharacters, citas: tabQuotes }[tab] || tabSummary)(t, body);
  hydrateImages(body);
}

// ---------- citas y escenas favoritas ----------
// Escenas (capturas) y citas (frases). Una escena puede llevar también la frase.
const qMeta = (t, q) => [q.quien ? esc(q.quien) : '', q.chapter !== '' && q.chapter != null && !isMovie(t) ? `${unit(t).short} ${esc(q.chapter)}` : '', q.by ? 'de ' + esc(q.by) : ''].filter(Boolean).join(' · ');
function quoteItem(t, q) {
  return `<div class="quote-card glass" data-q="${q.id}">${icon('quote')}<div class="q-text">“${esc(q.text)}”</div><div class="note">${qMeta(t, q)}</div></div>`;
}
function sceneTile(t, q, withTitle = false) {
  return `<figure class="scene" data-q="${q.id}" data-t="${t.id}"><img data-img="${q.imageId}" data-ph="scene-ph cover-ph" data-icon="image" alt="">
    ${q.text || withTitle ? `<figcaption>${withTitle ? `<b>${esc(t.name)}</b>` : ''}${q.text ? `<span>“${esc(q.text)}”</span>` : ''}</figcaption>` : ''}</figure>`;
}
// Sube varias capturas a la vez: cada una queda como una escena.
async function addScenes(t, files) {
  if (!files.length) return;
  toast(files.length > 1 ? `Subiendo ${files.length} escenas...` : 'Subiendo escena...');
  const add = [];
  for (const f of files) {
    const id = uid(); await DB.putImage(id, await resizeImage(f, 1400));
    add.push({ id: uid(), text: '', quien: '', chapter: isMovie(t) ? '' : prog(t).current || '', imageId: id, by: me(), d: today() });
  }
  t.citas = [...(t.citas || []), ...add]; await save(t);
  toast(add.length > 1 ? `${add.length} escenas guardadas` : 'Escena guardada');
  // Al terminar se ve la escena: en su historia, o en la pantalla Escenas.
  if (['t', 'escenas'].includes(page())) return render();
  ui.scenesOf = ''; go('#/escenas');
}
function sceneInput(t) {
  const inp = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', multiple: true });
  inp.onchange = () => addScenes(t, [...inp.files]);
  inp.click();
}
function tabQuotes(t, body) {
  const all = [...(t.citas || [])].sort((a, b) => (b.d || '').localeCompare(a.d || ''));
  const scenes = all.filter(q => q.imageId), quotes = all.filter(q => !q.imageId);
  body.innerHTML = `
    <div class="scene-actions">
      <button class="btn primary" id="addScene">${icon('image-plus')} Subir escenas</button>
      <button class="btn" id="addQ">${icon('quote')} Escribir cita</button></div>
    ${scenes.length ? `<div class="section-title mt"><h3>${icon('images')} Escenas (${scenes.length})</h3></div><div class="scene-grid">${scenes.map(q => sceneTile(t, q)).join('')}</div>` : ''}
    ${quotes.length ? `<div class="section-title mt"><h3>${icon('quote')} Citas (${quotes.length})</h3></div><div class="quote-list">${quotes.map(q => quoteItem(t, q)).join('')}</div>` : ''}
    ${all.length ? '' : `<div class="empty">${mascot('lee', 100)}<p>Sube capturas de tus escenas favoritas (puedes elegir varias a la vez) o escribe las frases que te marcaron.</p></div>`}`;
  $('#addScene').onclick = () => sceneInput(t);
  $('#addQ').onclick = () => quoteSheet(t, null);
  body.onclick = e => {
    const el = e.target.closest('[data-q]'); if (!el) return;
    const q = t.citas.find(c => c.id === el.dataset.q);
    q.imageId ? sceneViewer(t, q) : quoteSheet(t, q);
  };
}
// Ver una escena en grande.
function sceneViewer(t, q, fromHome = false) {
  const mine = !q.by || q.by === me();
  const s = openSheet(`<div class="scene-view"><img data-img="${q.imageId}" alt="">
    ${q.text ? `<div class="q-text">“${esc(q.text)}”</div>` : ''}
    <div class="note muted">${[fromHome ? `<b>${esc(t.name)}</b>` : '', qMeta(t, q), fmtDate(q.d)].filter(Boolean).join(' · ')}</div>
    <div class="row mt">
      ${fromHome ? `<button class="btn" id="svGo">${icon(typeOf(t.type).icon)} Ver título</button>` : ''}
      ${mine ? `<button class="btn" id="svEdit">${icon('pencil')} ${q.text ? 'Editar' : 'Agregar frase'}</button>` : ''}</div></div>`);
  s.querySelector('#svGo')?.addEventListener('click', () => { closeSheet(); go(`#/t/${t.id}/citas`); });
  s.querySelector('#svEdit')?.addEventListener('click', () => quoteSheet(t, q));
}
function quoteSheet(t, q) {
  const isNew = !q, u = unit(t);
  q = q ? { ...q } : { id: uid(), text: '', quien: '', chapter: prog(t).current || '', imageId: null, by: me(), d: today() };
  const mine = !q.by || q.by === me();
  const s = openSheet(`
    <h3>${isNew ? 'Nueva cita' : !mine ? 'De ' + esc(q.by) : q.imageId ? 'Editar escena' : 'Editar cita'}</h3>
    <form id="qf">
      <div class="field"><label>Frase</label><textarea name="text" placeholder="Escribe la frase tal cual..." ${mine ? '' : 'readonly'}>${esc(q.text)}</textarea></div>
      <div class="row">
        <div class="field"><label>¿Quién lo dice?</label><input name="quien" value="${esc(q.quien)}" placeholder="opcional" ${mine ? '' : 'readonly'}></div>
        <div class="field"><label>${u.one}</label><input name="chapter" type="number" inputmode="decimal" step="any" min="0" value="${esc(q.chapter)}" ${mine ? '' : 'readonly'}></div>
      </div>
      ${mine ? pickerHtml(q.imageId, false, 'Captura de la escena') : q.imageId ? `<img class="q-img" data-img="${q.imageId}" alt="">` : ''}
      ${mine ? `<button class="btn primary block" type="submit">Guardar</button>${isNew ? '' : '<button class="btn danger block mt" type="button" id="qdel">Eliminar</button>'}` : ''}
    </form>`);
  hydrateImages(s);
  if (!mine) return;
  const pic = imagePicker(s, q.imageId, false);
  if (!isNew) s.querySelector('#qdel').onclick = async () => {
    if (!confirm(q.imageId ? '¿Eliminar esta escena?' : '¿Eliminar esta cita?')) return;
    await DB.deleteImage(q.imageId);
    t.citas = t.citas.filter(x => x.id !== q.id); await save(t); render();
  };
  s.querySelector('#qf').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    q.text = fd.get('text').trim(); q.quien = fd.get('quien').trim();
    q.chapter = fd.get('chapter') === '' ? '' : numOr(fd.get('chapter'));
    q.imageId = await pic.commit();
    if (!q.text && !q.imageId) { toast('Escribe la frase o elige una captura'); return; }
    t.citas = [...(t.citas || []).filter(x => x.id !== q.id), q];
    await save(t); toast(q.imageId ? 'Escena guardada' : 'Cita guardada'); closeSheet(); render();
  };
}

function bookmarkSheet(t, b) {
  const isNew = !b, u = unit(t);
  b = b ? { ...b } : { id: uid(), chapter: prog(t).current || '', page: '', note: '', imageId: null, date: today() };
  const s = openSheet(`
    <h3>${isNew ? 'Nuevo marcador' : 'Editar marcador'}</h3>
    <form id="bf">
      <div class="row">
        <div class="field"><label>${u.one}</label><input name="chapter" type="number" inputmode="decimal" step="any" min="0" value="${esc(b.chapter)}"></div>
        <div class="field"><label>Página / panel</label><input name="page" value="${esc(b.page)}" placeholder="opcional"></div>
      </div>
      <div class="field"><label>Nota</label><textarea name="note" placeholder="Ej. justo cuando aparece el villano">${esc(b.note)}</textarea></div>
      ${pickerHtml(b.imageId, false, 'Captura (opcional)')}
      ${isNew ? `<label class="muted" style="display:flex;gap:8px;align-items:center;margin-bottom:14px"><input type="checkbox" name="adv" checked> Actualizar "me quedé en"</label>` : ''}
      <button class="btn primary block" type="submit">Guardar</button>
      ${isNew ? '' : '<button class="btn danger block mt" type="button" id="bdel">Eliminar</button>'}
    </form>`);
  const pic = imagePicker(s, b.imageId, false);
  if (!isNew) s.querySelector('#bdel').onclick = async () => {
    if (!confirm('¿Eliminar este marcador?')) return;
    await DB.deleteImage(b.imageId);
    t.bookmarks = t.bookmarks.filter(x => x.id !== b.id); await save(t); render();
  };
  s.querySelector('#bf').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    b.chapter = fd.get('chapter') === '' ? '' : numOr(fd.get('chapter'));
    b.page = fd.get('page').trim(); b.note = fd.get('note');
    b.imageId = await pic.commit();
    if (isNew) b.date = today();
    t.bookmarks = [...t.bookmarks.filter(x => x.id !== b.id), b];
    if (fd.get('adv') && b.chapter !== '') advance(t, b.chapter);
    await save(t); toast('Marcador guardado'); render();
  };
}

function characterSheet(t, c) {
  const isNew = !c;
  c = c ? { ...c } : { id: uid(), name: '', role: '', note: '', imageId: null, fav: false };
  const s = openSheet(`
    <h3>${isNew ? 'Nuevo personaje' : esc(c.name)}</h3>
    <form id="pf">
      ${pickerHtml(c.imageId, true, 'Foto')}
      <div class="field"><label>Nombre *</label><input name="name" required value="${esc(c.name)}"></div>
      <div class="field"><label>Rol</label><input name="role" list="roles" value="${esc(c.role)}" placeholder="Protagonista, villano, interés amoroso...">
        <datalist id="roles"><option>Protagonista</option><option>Interés amoroso</option><option>Villano/a</option><option>Secundario/a</option><option>Mejor amigo/a</option></datalist></div>
      <div class="field"><label>Notas</label><textarea name="note" placeholder="Lo que amas (u odias) de este personaje">${esc(c.note)}</textarea></div>
      <label class="muted" style="display:flex;gap:8px;align-items:center;margin-bottom:14px"><input type="checkbox" name="fav" ${c.fav ? 'checked' : ''}> Es de mis favoritos/label>
      <button class="btn primary block" type="submit">Guardar</button>
      ${isNew ? '' : '<button class="btn danger block mt" type="button" id="pdel">Eliminar</button>'}
    </form>`);
  const pic = imagePicker(s, c.imageId, true);
  if (!isNew) s.querySelector('#pdel').onclick = async () => {
    if (!confirm(`¿Eliminar a ${c.name}?`)) return;
    await DB.deleteImage(c.imageId);
    t.characters = t.characters.filter(x => x.id !== c.id); await save(t); render();
  };
  s.querySelector('#pf').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    c.name = fd.get('name').trim(); if (!c.name) return;
    c.role = fd.get('role').trim(); c.note = fd.get('note'); c.fav = !!fd.get('fav');
    c.imageId = await pic.commit();
    t.characters = [...t.characters.filter(x => x.id !== c.id), c];
    await save(t); toast('Personaje guardado'); render();
  };
}

// ---------- estadísticas ----------
function renderStats() {
  setHeader('Estadísticas', true);
  $('#dock').hidden = false;
  const now = new Date(), month = now.toISOString().slice(0, 7);
  const logs = titles.flatMap(t => (t.log || []).map(l => ({ ...l, t })));
  const monthLogs = logs.filter(l => l.d.slice(0, 7) === month);
  const sum = arr => arr.reduce((a, l) => a + l.n, 0);
  const chaptersMonth = sum(monthLogs);
  const done = titles.filter(t => prog(t).status === 'terminado').length;
  const reading = titles.filter(t => prog(t).status === 'leyendo').length;
  const rated = titles.map(t => prog(t).rating || avgChapters(t)).filter(Boolean);
  const avg = rated.length ? rated.reduce((a, b) => a + b, 0) / rated.length : 0;

  // Por persona: quien leyó (registro), quien agregó, quien calificó.
  const people = [...new Set([...logs.map(l => l.by), ...titles.map(t => t.addedBy), ...titles.flatMap(t => (t.chapters || []).map(c => c.by))].filter(Boolean))].slice(0, 4);
  const per = people.map(name => {
    const mine = titles.flatMap(t => (t.chapters || []).filter(c => c.by === name));
    return {
      name,
      month: sum(monthLogs.filter(l => l.by === name)),
      total: sum(logs.filter(l => l.by === name)),
      added: titles.filter(t => t.addedBy === name).length,
      ratings: mine.length,
      avg: mine.length ? mine.reduce((a, c) => a + (c.rating || 0), 0) / mine.length : 0,
      hearts: titles.flatMap(t => (t.chapters || []).filter(c => c.by === name)).reduce((a, c) => a + (c.likes || []).length, 0),
    };
  });

  // Géneros favoritos: cuántos títulos tiene cada género.
  const gcount = {};
  titles.forEach(t => (t.genres || []).forEach(g => gcount[g] = (gcount[g] || 0) + 1));
  const topG = Object.entries(gcount).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const gmax = topG[0]?.[1] || 1;

  // Capítulos por semana (últimas 8 semanas).
  const weeks = [...Array(8)].map((_, i) => {
    const end = new Date(now); end.setHours(23, 59, 59, 999); end.setDate(end.getDate() - 7 * (7 - i));
    const start = new Date(end); start.setDate(start.getDate() - 6); start.setHours(0, 0, 0, 0);
    return { start, end, n: sum(logs.filter(l => { const d = new Date(l.d); return d >= start && d <= end; })) };
  });
  const wmax = Math.max(1, ...weeks.map(w => w.n));
  const fmtShort = d => d.toLocaleDateString('es', { day: 'numeric', month: 'short' });

  const bubble = chaptersMonth
    ? `¡Este mes ${people.length > 1 ? 'leyeron' : 'leíste'} ${chaptersMonth} ${chaptersMonth === 1 ? 'capítulo' : 'capítulos'}!`
    : titles.length ? 'Este mes todavía no hay capítulos. ¿Leemos uno?' : 'Agrega títulos y aquí verás tus números.';
  const row = (label, key, fmt = v => v) => `<tr><th scope="row">${label}</th>${per.map(p => `<td>${fmt(p[key])}</td>`).join('')}</tr>`;
  app.innerHTML = `
    <section class="home-hero"><div class="mascot-row"><div class="bubble">${bubble}</div>${mascot(chaptersMonth ? 'lee' : 'duerme', 110)}</div></section>
    <div class="stats stats4">
      <div class="stat"><b>${chaptersMonth}</b><span>caps. y episodios este mes</span></div>
      <div class="stat"><b>${reading}</b><span>en curso ahora</span></div>
      <div class="stat"><b>${done}</b><span>terminados</span></div>
      <div class="stat"><b>${avg ? avg.toFixed(1) : '–'}</b><span>calificación promedio</span></div>
    </div>
    ${streakGoalHtml()}
    <button class="glass-card mt wrap-btn" id="openWrap">${icon('party-popper')} <span><b>Tu resumen ${new Date().getFullYear()}</b><span class="muted">Tus géneros, tu mejor historia y cuánto leyeron</span></span>${icon('chevron-right')}</button>
    ${per.length ? `<div class="glass-card mt"><div class="section-title"><h3>${icon('users')} ${per.length > 1 ? 'Entre las dos' : 'Tus números'}</h3></div>
      <table class="vs"><thead><tr><th></th>${per.map(p => `<th scope="col">${esc(p.name)}</th>`).join('')}</tr></thead><tbody>
        ${row('Capítulos este mes', 'month')}${row('Capítulos en total', 'total')}${row('Títulos agregados', 'added')}
        ${row('Capítulos calificados', 'ratings')}${row('Corazones que da', 'avg', v => v ? v.toFixed(1) : '–')}${row('Me gusta recibidos', 'hearts')}
      </tbody></table></div>` : ''}
    <div class="glass-card mt"><div class="section-title"><h3>${icon('chart-column')} Capítulos por semana</h3></div>
      <div class="weeks" role="img" aria-label="Capítulos leídos por semana en las últimas 8 semanas">
        ${weeks.map((w, i) => `<div class="wk" title="${fmtShort(w.start)} – ${fmtShort(w.end)}: ${w.n} ${w.n === 1 ? 'capítulo' : 'capítulos'}">
          <span class="wv">${w.n === wmax && w.n ? w.n : ''}</span><i style="height:${Math.max(w.n ? 6 : 2, w.n / wmax * 100)}%"></i><span class="wl">${i === 7 ? 'Esta' : fmtShort(w.start).split(' ')[0]}</span></div>`).join('')}
      </div>
      <table class="sr-only"><tr><th>Semana</th><th>Capítulos</th></tr>${weeks.map(w => `<tr><td>${fmtShort(w.start)}</td><td>${w.n}</td></tr>`).join('')}</table>
    </div>
    ${topG.length ? `<div class="glass-card mt"><div class="section-title"><h3>${icon('heart')} Géneros favoritos</h3></div>
      <div class="hbars">${topG.map(([g, n]) => `<div class="hb" title="${esc(g)}: ${n} ${n === 1 ? 'título' : 'títulos'}"><span class="hl">${esc(g)}</span><span class="ht"><i style="width:${n / gmax * 100}%"></i></span><span class="hn">${n}</span></div>`).join('')}</div></div>` : ''}
    <p class="muted" style="font-size:.78rem;text-align:center;margin-top:14px">Los capítulos se cuentan desde que se usa el botón +1 o se avanza el "me quedé en".</p>`;
  $('#openWrap').onclick = () => go('#/resumen');
  $('#editGoal').onclick = goalSheet;
}

// ---------- racha y meta ----------
const myLogs = (who = me()) => titles.flatMap(t => (t.log || []).filter(l => l.by === who).map(l => ({ ...l, t })));
function streakOf(who = me()) {
  const days = new Set(myLogs(who).map(l => localDate(new Date(l.d))));
  const d = new Date(); let n = 0;
  if (!days.has(localDate(d))) d.setDate(d.getDate() - 1); // hoy todavía puede leer
  while (days.has(localDate(d))) { n++; d.setDate(d.getDate() - 1); }
  // mejor racha
  const sorted = [...days].sort(); let best = 0, run = 0, prev = null;
  for (const k of sorted) { const cur = new Date(k + 'T12:00'); run = prev && (cur - prev) / 864e5 === 1 ? run + 1 : 1; best = Math.max(best, run); prev = cur; }
  return { n, best, today: days.has(localDate()) };
}
const goalKey = () => 'goal:' + me();
const getGoal = () => +(localStorage.getItem(goalKey()) || 0);
function streakGoalHtml() {
  const st = streakOf(), goal = getGoal(), month = new Date().toISOString().slice(0, 7);
  const readM = myLogs().filter(l => l.d.slice(0, 7) === month).reduce((a, l) => a + l.n, 0);
  const pct = goal ? Math.min(100, readM / goal * 100) : 0;
  return `<div class="stats goal-row mt">
    <div class="stat streak ${st.n ? 'on' : ''}">${icon('flame')}<b>${st.n}</b><span>${st.n === 1 ? 'día seguido' : 'días seguidos'}${st.n && !st.today ? ' · lee hoy para no perderla' : ''}</span>${st.best > st.n ? `<span class="muted mini">Mejor: ${st.best}</span>` : ''}</div>
    <div class="stat goal">${icon('target')}<b>${goal ? `${readM}<small>/${goal}</small>` : '–'}</b><span>${goal ? (readM >= goal ? '¡Meta del mes cumplida!' : 'meta de capítulos del mes') : 'Sin meta este mes'}</span>
      ${goal ? `<div class="bar"><i style="width:${pct}%"></i></div>` : ''}<button class="btn small mt" id="editGoal">${goal ? 'Cambiar meta' : 'Poner meta'}</button></div>
  </div>`;
}
function goalSheet() {
  const s = openSheet(`<h3>${icon('target')} Meta del mes</h3>
    <div class="field"><label>¿Cuántos capítulos quieres leer al mes?</label><input id="goalIn" type="number" inputmode="numeric" min="0" value="${getGoal() || ''}" placeholder="Ej. 40"></div>
    <div class="seg" id="goalQuick">${[20, 40, 60, 100].map(n => `<button type="button" data-v="${n}">${n}</button>`).join('')}</div>
    <button class="btn primary block mt" id="goalSave">Guardar</button>`);
  s.querySelector('#goalQuick').onclick = e => { const b = e.target.closest('button'); if (b) s.querySelector('#goalIn').value = b.dataset.v; };
  s.querySelector('#goalSave').onclick = () => { localStorage.setItem(goalKey(), Math.max(0, numOr(s.querySelector('#goalIn').value))); closeSheet(); renderStats(); toast('Meta guardada'); };
}

// ---------- resumen del año ----------
function renderWrap() {
  const year = new Date().getFullYear(), Y = String(year);
  setHeader(`Resumen ${year}`, true);
  $('#dock').hidden = false;
  const logs = myLogs().filter(l => l.d.startsWith(Y));
  const total = logs.reduce((a, l) => a + l.n, 0);
  const byTitle = {}; logs.forEach(l => byTitle[l.t.id] = (byTitle[l.t.id] || 0) + l.n);
  const topT = Object.entries(byTitle).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => ({ t: titles.find(x => x.id === id), n })).filter(x => x.t);
  const finished = titles.filter(t => prog(t).status === 'terminado' && (prog(t).at || '').startsWith(Y));
  const best = titles.filter(t => prog(t).rating && (byTitle[t.id] || (prog(t).at || '').startsWith(Y))).sort((a, b) => prog(b).rating - prog(a).rating)[0];
  const gc = {}; Object.entries(byTitle).forEach(([id, n]) => (titles.find(x => x.id === id)?.genres || []).forEach(g => gc[g] = (gc[g] || 0) + n));
  const topG = Object.entries(gc).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const months = {}; logs.forEach(l => { const m = l.d.slice(5, 7); months[m] = (months[m] || 0) + l.n; });
  const topM = Object.entries(months).sort((a, b) => b[1] - a[1])[0];
  const monthName = m => new Date(year, +m - 1, 1).toLocaleDateString('es', { month: 'long' });
  const mine = titles.flatMap(t => (t.chapters || []).filter(c => c.by === me() && (c.date || '').startsWith(Y)));
  const mc = {}; mine.forEach(c => (c.moods || []).forEach(m => { const o = moodOf(m); if (o) mc[o.id] = (mc[o.id] || 0) + 1; }));
  const topMood = Object.entries(mc).sort((a, b) => b[1] - a[1])[0];
  const others = readers().filter(r => r !== me()).map(r => ({ r, n: myLogs(r).filter(l => l.d.startsWith(Y)).reduce((a, l) => a + l.n, 0) }));
  const st = streakOf();
  const slide = (cls, inner) => `<section class="wrap-slide ${cls}">${inner}</section>`;
  if (!total && !finished.length && !mine.length) {
    app.innerHTML = `<div class="empty">${mascot('lee', 110)}<p>Todavía no hay lecturas registradas este año. Usa el botón +1 o avanza tus capítulos y aquí aparecerá tu resumen.</p></div>`;
    return;
  }
  app.innerHTML = `<div class="wrap">
    ${slide('red', `<p class="wk-k">${esc(me())}, este año leíste</p><p class="wk-big">${total}</p><p class="wk-k">${total === 1 ? 'capítulo' : 'capítulos'}</p>${mascot('feliz', 110)}`)}
    ${topT.length ? slide('', `<p class="wk-k">Tu historia del año</p>${coverHtml(topT[0].t)}<p class="wk-name">${esc(topT[0].t.name)}</p><p class="wk-k">${topT[0].n} capítulos</p>
      ${topT.length > 1 ? `<ol class="wk-list">${topT.slice(1).map(x => `<li>${esc(x.t.name)} <span class="muted">· ${x.n}</span></li>`).join('')}</ol>` : ''}`) : ''}
    ${topG.length ? slide('black', `<p class="wk-k">Tus géneros</p><ol class="wk-list big">${topG.map(([g]) => `<li>${esc(g)}</li>`).join('')}</ol>`) : ''}
    ${slide('', `<div class="wk-grid">
      <div><b>${finished.length}</b><span>${finished.length === 1 ? 'historia terminada' : 'historias terminadas'}</span></div>
      <div><b>${mine.length}</b><span>capítulos calificados</span></div>
      <div><b>${st.best}</b><span>días de tu mejor racha</span></div>
      <div><b>${topM ? monthName(topM[0]) : '–'}</b><span>tu mes más lector</span></div></div>
      ${topMood ? `<p class="wk-k mt">Lo que más sentiste: <b>${moodOf(topMood[0]).label}</b> ${icon(moodOf(topMood[0]).icon)}</p>` : ''}`)}
    ${best ? slide('red', `<p class="wk-k">Tu calificación más alta</p>${coverHtml(best)}<p class="wk-name">${esc(best.name)}</p>${hearts(prog(best).rating)}`) : ''}
    ${others.length ? slide('black', `<p class="wk-k">Entre las dos</p><div class="wk-vs">${[{ r: me(), n: total }, ...others].map(o => `<div><b>${o.n}</b><span>${esc(o.r)}</span></div>`).join('')}</div>
      <p class="wk-k">${(() => { const all = [{ r: me(), n: total }, ...others].sort((a, b) => b.n - a.n); return all[0].n === (all[1]?.n ?? -1) ? '¡Empate!' : `¡${esc(all[0].r)} leyó más!`; })()}</p>`) : ''}
  </div>`;
  hydrateImages(app);
}

// ---------- cuenta compartida ----------
async function reloadTitles() {
  titles = (await DB.allTitles()).map(t => ({ chapters: [], bookmarks: [], characters: [], genres: [], ...t }));
}
window.addEventListener('sync-changed', async () => {
  await reloadTitles();
  const editing = !$('#sheet').hidden || /^#\/(nuevo|editar|cuenta)/.test(location.hash);
  if (editing) { if (!$('#sheet').hidden) { refreshBehindSheet(); $('#social')?._redraw?.(); } return; }
  const y = window.scrollY; render(); window.scrollTo(0, y);
});
const SYNC_TEXT = {
  'sin-configurar': ['cloud-off', 'Solo en este aparato'],
  'sin-sesion': ['cloud-off', 'Sin sesión: solo en este aparato'],
  'sincronizando': ['refresh-cw', 'Sincronizando...'],
  'al-dia': ['cloud', 'Compartido y al día'],
  'sin-internet': ['cloud-off', 'Sin internet: se guarda y se sube después'],
  'error': ['cloud-off', 'No se pudo sincronizar'],
};
function syncPillHtml() {
  const [ic, txt] = SYNC_TEXT[Sync.status.state] || SYNC_TEXT['sin-configurar'];
  const who = Sync.user ? ` · ${esc(Sync.name)}` : '';
  return `${icon(ic, Sync.status.state === 'sincronizando' ? 'spin' : '')} ${txt}${who}`;
}
function drawSyncPill() {
  document.querySelectorAll('.sync-pill').forEach(el => el.innerHTML = syncPillHtml());
  const box = document.querySelector('#accountBox'); if (box) drawAccountBox(box);
}
function drawAccountBox(box) {
  if (!Sync.configured) {
    box.innerHTML = `<p class="muted" style="font-size:.88rem;margin-top:0">Todavía no está conectada la base de datos compartida, así que tus títulos se guardan solo en este aparato.</p>`;
    return;
  }
  if (!Sync.user) {
    box.innerHTML = `<p class="muted" style="font-size:.88rem;margin-top:0">Entra con tu cuenta para ver la misma lista en el celular, en la PC y con tu hermana.</p>
      <button class="btn primary block" id="goLogin">${icon('log-in')} Entrar o crear cuenta</button>`;
    box.querySelector('#goLogin').onclick = () => { closeSheet(); go('#/cuenta'); };
    return;
  }
  const st = Sync.status;
  box.innerHTML = `<div class="sync-pill pill" style="margin-bottom:8px">${syncPillHtml()}</div>
    <p class="muted" style="font-size:.85rem;margin:0 0 10px">${esc(Sync.user.email)}${st.last ? ` · última vez ${new Date(st.last).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}` : ''}${st.state === 'error' ? `<br>${esc(st.error)}` : ''}</p>
    <div class="row"><button class="btn" id="syncNow">${icon('refresh-cw')} Sincronizar</button><button class="btn" id="logout">${icon('log-out')} Salir</button></div>`;
  box.querySelector('#syncNow').onclick = () => Sync.now();
  box.querySelector('#logout').onclick = async () => {
    if (!confirm('¿Cerrar sesión? Tus títulos quedan guardados en este aparato, pero dejarán de compartirse hasta que vuelvas a entrar.')) return;
    await Sync.logout(); closeSheet(); toast('Sesión cerrada');
  };
}
function renderAccount() {
  setHeader('', true);
  $('#dock').hidden = true;
  if (!Sync.configured) { app.innerHTML = `<div class="empty">${mascot('duerme', 110)}<p>Las cuentas todavía no están activadas.</p></div>`; return; }
  if (Sync.user) { go(''); return; }
  let mode = 'login';
  const draw = () => {
    app.innerHTML = `
      <section class="home-hero"><h2 class="big-title">Mis Historias</h2>
        <p class="hello">Una lista para las dos, en el celular y en la PC</p>
        <div class="mascot-row"><div class="bubble">${mode === 'login' ? '¡Hola de nuevo! Entra con tu cuenta.' : 'Cada una crea su cuenta una sola vez.'}</div>${mascot('saluda', 110)}</div></section>
      <form id="af" class="glass-form mt">
        <div class="seg" id="modeSeg" style="margin-bottom:14px">
          <button type="button" data-v="login" class="${mode === 'login' ? 'on' : ''}">${icon('log-in')} Entrar</button>
          <button type="button" data-v="signup" class="${mode === 'signup' ? 'on' : ''}">${icon('user-plus')} Crear cuenta</button></div>
        ${mode === 'signup' ? `<div class="field"><label>Tu nombre</label><input name="name" required placeholder="Ej. Betzabe" autocomplete="nickname"></div>` : ''}
        <div class="field"><label>Correo</label><input name="email" type="email" required autocomplete="email" inputmode="email"></div>
        <div class="field"><label>Contraseña</label><input name="password" type="password" required minlength="6" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}"></div>
        <p class="muted" id="aerr" style="color:#e05578;min-height:1.2em;margin:0 0 10px;font-size:.9rem"></p>
        <button class="btn primary block" type="submit">${mode === 'login' ? 'Entrar' : 'Crear mi cuenta'}</button>
        <button class="btn block mt" type="button" id="skip" style="box-shadow:none;background:transparent;border:0;color:var(--muted)">Ahora no, usar solo en este aparato</button>
      </form>`;
    $('#modeSeg').onclick = e => { const b = e.target.closest('button'); if (b) { mode = b.dataset.v; draw(); } };
    $('#skip').onclick = () => { sessionStorage.setItem('skipLogin', '1'); go(''); };
    $('#af').onsubmit = async e => {
      e.preventDefault();
      const fd = new FormData(e.target), btn = e.target.querySelector('[type=submit]');
      btn.disabled = true; $('#aerr').textContent = '';
      try {
        if (mode === 'login') await Sync.login(fd.get('email').trim(), fd.get('password'));
        else await Sync.signup(fd.get('email').trim(), fd.get('password'), fd.get('name').trim());
        toast(`¡Hola, ${Sync.name}!`); go('');
      } catch (err) { $('#aerr').textContent = err.message; btn.disabled = false; }
    };
  };
  draw();
}

// ---------- ajustes y copia de seguridad ----------
function openSettings() {
  const theme = localStorage.getItem('theme') || 'auto';
  const s = openSheet(`
    <h3>Ajustes</h3>
    <div class="field"><label>Tema</label><div class="seg" id="themeSeg">
      ${[['light', 'sun', 'Claro'], ['dark', 'moon', 'Oscuro'], ['auto', 'smartphone', 'Como el celular']].map(([v, ic, l]) => `<button type="button" data-v="${v}" class="${theme === v ? 'on' : ''}">${icon(ic)} ${l}</button>`).join('')}</div></div>
    <div class="field"><label>Decoración de inicio</label><div class="seg" id="decorSeg">
      <button type="button" data-v="mascota" class="${decor() === 'mascota' ? 'on' : ''}">${icon('heart')} Los perritos</button>
      <button type="button" data-v="collage" class="${decor() === 'collage' ? 'on' : ''}">${icon('image')} Collage de mi protagonista</button></div></div>
    <div id="collageBox" ${decor() === 'collage' ? '' : 'hidden'}>
      <p class="muted" style="font-size:.85rem;margin:0 0 8px">Elige hasta 6 imágenes de tu galería. La primera también se usa como fondo difuminado.</p>
      <div class="collage-pick" id="collagePick"></div>
      <input type="file" accept="image/*" multiple id="collageFile" hidden>
    </div>
    <h3 class="mt">${icon('bell')} Notificaciones</h3>
    <div id="notifBox" class="notif-box"></div>
    <h3 class="mt">Cuenta compartida</h3>
    <div id="accountBox"></div>
    <h3 class="mt">Copia de seguridad</h3>
    <p class="muted" style="font-size:.88rem;margin-top:0">Descarga una copia de vez en cuando para tener un respaldo de tus títulos y fotos.</p>
    <div class="row"><button class="btn" id="exp">${icon('download')} Descargar copia</button><button class="btn" id="imp">${icon('upload')} Cargar copia</button></div>
    <input type="file" id="impFile" accept=".json,application/json" hidden>
    <button class="btn danger block mt" id="wipe">Borrar todo</button>
    <div style="text-align:center;margin-top:18px">${mascot('feliz', 70)}<p class="muted" style="font-size:.75rem;margin:4px 0 0">Hecho con cariño para dos lectoras</p></div>`);
  s.querySelector('#themeSeg').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    localStorage.setItem('theme', b.dataset.v); applyTheme();
    s.querySelectorAll('#themeSeg button').forEach(x => x.classList.toggle('on', x === b));
  };
  s.querySelector('#decorSeg').onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    localStorage.setItem('decor', b.dataset.v);
    s.querySelectorAll('#decorSeg button').forEach(x => x.classList.toggle('on', x === b));
    s.querySelector('#collageBox').hidden = b.dataset.v !== 'collage';
    await applyBackground(); refreshHome();
  };
  const drawCollage = async () => {
    const ids = collageIds(), box = s.querySelector('#collagePick');
    box.innerHTML = ids.map(id => `<div class="slot"><img data-img="${id}" alt=""><button class="x" data-x="${id}" aria-label="Quitar">${icon('x')}</button></div>`).join('')
      + (ids.length < 6 ? `<div class="slot" id="addSlot">${icon('plus')}</div>` : '');
    await hydrateImages(box);
    box.onclick = async e => {
      const x = e.target.closest('[data-x]');
      if (x) {
        await DB.deleteImage(x.dataset.x);
        localStorage.setItem('collage', JSON.stringify(collageIds().filter(i => i !== x.dataset.x)));
        await applyBackground(); refreshHome(); return drawCollage();
      }
      if (e.target.closest('#addSlot')) s.querySelector('#collageFile').click();
    };
  };
  s.querySelector('#collageFile').onchange = async e => {
    const ids = collageIds();
    for (const f of [...e.target.files].slice(0, 6 - ids.length)) {
      const id = uid(); await DB.putImage(id, await resizeImage(f, 1000)); ids.push(id);
    }
    e.target.value = '';
    localStorage.setItem('collage', JSON.stringify(ids));
    await applyBackground(); refreshHome(); drawCollage();
  };
  drawCollage();
  drawAccountBox(s.querySelector('#accountBox'));
  drawNotifBox(s.querySelector('#notifBox'));
  s.querySelector('#exp').onclick = exportBackup;
  s.querySelector('#imp').onclick = () => s.querySelector('#impFile').click();
  s.querySelector('#impFile').onchange = e => e.target.files[0] && importBackup(e.target.files[0]);
  s.querySelector('#wipe').onclick = async () => {
    if (!confirm('¿Borrar TODOS los títulos de este celular? Esto no se puede deshacer.')) return;
    await DB.clearAll(); titles = []; localStorage.removeItem('collage'); applyBackground(); toast('Todo borrado'); go(''); render();
  };
}

// ---------- notificaciones al celular ----------
// El servidor (función "recordatorios" de Supabase) revisa cada hora y avisa, a la hora elegida,
// de los títulos que se actualizan ese día.
const FN_URL = () => (window.SUPABASE_URL || '') + '/functions/v1/recordatorios';
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const b64ToBytes = b64 => { const s = atob((b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, c => c.charCodeAt(0)); };
async function fnCall(method, body) {
  const headers = { apikey: window.SUPABASE_KEY || '', 'Content-Type': 'application/json' };
  const tk = Sync.user ? await Sync.token() : '';
  if (tk) headers.Authorization = 'Bearer ' + tk;
  let res;
  try { res = await fetch(FN_URL(), { method, headers, body: body ? JSON.stringify(body) : undefined }); }
  catch { throw new Error('No se pudo conectar con el servidor de notificaciones. Si es la primera vez, falta crear la función "recordatorios" en Supabase.'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(res.status === 404 ? 'Falta crear la función "recordatorios" en Supabase.' : (data.error || 'Error ' + res.status));
  return data;
}
async function currentPushSub() {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}
async function enablePush(hora) {
  if (Notification.permission === 'denied') throw new Error('Las notificaciones están bloqueadas para esta app. Actívalas en los ajustes del celular.');
  if (await Notification.requestPermission() !== 'granted') throw new Error('No se dio permiso para las notificaciones.');
  const { publicKey } = await fnCall('GET');
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) });
  await savePushSub(sub, hora);
}
async function savePushSub(sub, hora) {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { error } = await Sync.client.from('push_subs').upsert({ endpoint: sub.endpoint, user_id: Sync.user.id, sub: sub.toJSON(), tz, hora });
  if (error) throw new Error(/push_subs/.test(error.message || '') ? 'Falta correr el código de notificaciones en Supabase (notificaciones.sql).' : error.message);
  localStorage.setItem('pushHora', hora);
}
async function disablePush() {
  const sub = await currentPushSub();
  if (!sub) return;
  await Sync.client.from('push_subs').delete().eq('endpoint', sub.endpoint);
  await sub.unsubscribe();
}
async function drawNotifBox(box) {
  if (!box) return;
  const p = (t, extra = '') => `<p class="muted" style="font-size:.88rem;margin:0 0 10px">${t}</p>${extra}`;
  if (!Sync.configured || !Sync.user) { box.innerHTML = p('Entra con tu cuenta para recibir avisos cuando salgan capítulos nuevos.'); return; }
  if (isIOS() && !isStandalone()) {
    box.innerHTML = p(`En iPhone las notificaciones solo funcionan con la app instalada. Toca ${icon('share')} <b>Compartir</b> en Safari, elige <b>Agregar a inicio</b> y abre la app desde ese icono. Luego vuelve aquí.`);
    return;
  }
  if (!pushSupported()) { box.innerHTML = p('Este navegador no permite notificaciones.'); return; }
  const sub = await currentPushSub();
  const on = !!sub && Notification.permission === 'granted';
  const hora = +(localStorage.getItem('pushHora') || 19);
  const opts = Array.from({ length: 16 }, (_, i) => i + 7).map(h => `<option value="${h}" ${h === hora ? 'selected' : ''}>${h <= 12 ? h : h - 12}:00 ${h < 12 ? 'a. m.' : 'p. m.'}</option>`).join('');
  box.innerHTML = p(on ? 'Activadas en este aparato. Te avisamos los días en que sale capítulo nuevo de lo que lees, y los sábados de lo que dejaste esperando.'
      : 'Recibe un aviso los días en que sale capítulo nuevo (según los días que pongas en cada título).')
    + `<div class="field"><label>Hora del aviso</label><select id="pushHora">${opts}</select></div>
    ${on ? `<div class="row"><button class="btn" id="pushTest">${icon('bell-ring')} Probar</button><button class="btn" id="pushOff">${icon('bell-off')} Desactivar</button></div>`
        : `<button class="btn primary block" id="pushOn">${icon('bell')} Activar notificaciones</button>`}
    <p class="muted" id="pushMsg" style="font-size:.85rem;margin:8px 0 0" hidden></p>`;
  const msg = t => { const m = box.querySelector('#pushMsg'); m.hidden = !t; m.textContent = t || ''; };
  const busy = async (btn, fn) => { btn.disabled = true; msg(''); try { await fn(); } catch (e) { msg(e.message || String(e)); } finally { btn.disabled = false; } };
  const selHora = () => +box.querySelector('#pushHora').value;
  box.querySelector('#pushOn')?.addEventListener('click', e => busy(e.currentTarget, async () => { await enablePush(selHora()); toast('Notificaciones activadas'); await drawNotifBox(box); }));
  box.querySelector('#pushOff')?.addEventListener('click', e => busy(e.currentTarget, async () => { await disablePush(); toast('Notificaciones desactivadas'); await drawNotifBox(box); }));
  box.querySelector('#pushTest')?.addEventListener('click', e => busy(e.currentTarget, async () => {
    const r = await fnCall('POST', { prueba: true });
    msg(r.sent ? 'Listo, debería llegarte en unos segundos.' : 'No se pudo enviar. Desactiva y vuelve a activar.');
  }));
  box.querySelector('#pushHora').onchange = () => { if (on) busy(box.querySelector('#pushHora'), async () => { await savePushSub(sub, selHora()); toast('Hora guardada'); }); else localStorage.setItem('pushHora', selHora()); };
}

// ---------- recomendar a la otra ----------
function recoSheet(t) {
  const others = readers().filter(r => r !== me());
  let to = others[0];
  const s = openSheet(`<h3>${icon('send')} Recomendar "${esc(t.name)}"</h3>
    ${others.length > 1 ? `<div class="field"><label>Para</label><div class="seg" id="toSeg">${others.map(o => `<button type="button" data-v="${esc(o)}" class="${o === to ? 'on' : ''}">${esc(o)}</button>`).join('')}</div></div>` : `<p class="muted" style="margin-top:0">Para <b>${esc(to)}</b>. Le aparecerá en su inicio.</p>`}
    <div class="field"><label>¿Por qué le va a gustar?</label><textarea id="recoNote" placeholder="Ej. El protagonista te va a encantar, ¡y llorarás en el capítulo 40!"></textarea></div>
    <button class="btn primary block" id="recoSend">${icon('send')} Enviar recomendación</button>`);
  s.querySelector('#toSeg')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; to = b.dataset.v; s.querySelectorAll('#toSeg button').forEach(x => x.classList.toggle('on', x === b)); });
  s.querySelector('#recoSend').onclick = async () => {
    t.recos = [...(t.recos || []).filter(r => !(r.to === to && r.from === me())), { id: uid(), from: me(), to, note: s.querySelector('#recoNote').value.trim(), d: today(), done: false }];
    await save(t); closeSheet(); toast(`Se lo recomendaste a ${to}`);
  };
}

// ---------- buscar datos por nombre ----------
const GENRE_ES = { Action: 'Acción', Adventure: 'Aventura', Comedy: 'Comedia', Drama: 'Drama', Fantasy: 'Fantasía', Horror: 'Terror', Mystery: 'Misterio',
  Psychological: 'Psicológico', Romance: 'Romance', 'Sci-Fi': 'Ciencia ficción', 'Slice of Life': 'Slice of life', Sports: 'Deportes', Supernatural: 'Sobrenatural',
  Thriller: 'Suspenso', Music: 'Música', Fiction: '', 'Science Fiction': 'Ciencia ficción', 'Young Adult Fiction': '', Juvenile: '' };
const ANILIST_TAGS = { Isekai: 'Isekai', Reincarnation: 'Reencarnación', 'Time Manipulation': 'Regresión', Villainess: 'Villana', 'Martial Arts': 'Artes marciales',
  Royalty: 'Realeza', School: 'Escolar', Workplace: 'Oficina', 'Boys\' Love': 'BL', Yuri: 'GL', Josei: 'Josei', Shoujo: 'Shoujo', Shounen: 'Shounen', Seinen: 'Seinen', 'Video Games': 'Sistema / Juego' };
const stripHtml = h => { const d = document.createElement('div'); d.innerHTML = h || ''; return d.textContent.trim(); };
async function searchAniList(q) {
  const query = `query($q:String){Page(perPage:8){media(search:$q,type:MANGA,sort:SEARCH_MATCH){id title{romaji english native} countryOfOrigin format status chapters genres
    tags{name rank} startDate{year} coverImage{extraLarge large} description(asHtml:false) staff(perPage:2,sort:RELEVANCE){nodes{name{full}}}}}}`;
  const res = await fetch('https://graphql.anilist.co', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ query, variables: { q } }) });
  if (!res.ok) throw new Error('AniList ' + res.status);
  const { data } = await res.json();
  return (data?.Page?.media || []).map(m => ({
    name: m.title.english || m.title.romaji || m.title.native,
    alt: [m.title.romaji, m.title.native].filter(x => x && x !== (m.title.english || m.title.romaji)).join(' · '),
    author: (m.staff?.nodes || []).map(n => n.name.full).join(', '),
    type: m.format === 'NOVEL' ? 'novela' : m.countryOfOrigin === 'KR' ? 'manhwa' : m.countryOfOrigin === 'CN' || m.countryOfOrigin === 'TW' ? 'manhua' : 'manga',
    unit: m.format === 'NOVEL' ? 'cap' : 'cap',
    emision: m.status === 'RELEASING' || m.status === 'HIATUS' || m.status === 'NOT_YET_RELEASED',
    total: m.status === 'FINISHED' && m.chapters ? m.chapters : '',
    genres: [...new Set([...(m.genres || []).map(g => GENRE_ES[g]), ...(m.tags || []).filter(x => x.rank >= 60).map(x => ANILIST_TAGS[x.name])].filter(Boolean))],
    year: m.startDate?.year || '',
    cover: m.coverImage?.extraLarge || m.coverImage?.large || '',
    notes: stripHtml(m.description).slice(0, 600),
  }));
}
async function searchBooks(q) {
  const res = await fetch('https://www.googleapis.com/books/v1/volumes?maxResults=8&printType=books&q=' + encodeURIComponent(q));
  if (!res.ok) throw new Error('Google Books ' + res.status);
  const { items = [] } = await res.json();
  return items.map(({ volumeInfo: v }) => ({
    name: v.title + (v.subtitle ? ': ' + v.subtitle : ''),
    alt: v.publisher || '',
    author: (v.authors || []).join(', '),
    type: 'libro', unit: 'pag', emision: false,
    total: v.pageCount || '',
    genres: [...new Set((v.categories || []).map(c => GENRE_ES[c]).filter(Boolean))],
    year: (v.publishedDate || '').slice(0, 4),
    cover: (v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail || '').replace('http://', 'https://').replace('&edge=curl', '').replace('zoom=1', 'zoom=2'),
    notes: (v.description || '').slice(0, 600),
  }));
}
// Series: TVmaze. Películas: iTunes. Ninguna pide clave.
const SERIES_GENRES = { ...GENRE_ES, Anime: '', Family: '', Crime: 'Suspenso', History: 'Romance histórico', Legal: 'Drama', Medical: 'Drama', War: 'Acción', Western: 'Aventura' };
async function searchSeries(q) {
  const res = await fetch('https://api.tvmaze.com/search/shows?q=' + encodeURIComponent(q));
  if (!res.ok) throw new Error('TVmaze ' + res.status);
  return (await res.json()).slice(0, 8).map(({ show: m }) => ({
    name: m.name,
    alt: [m.network?.name || m.webChannel?.name, m.language].filter(Boolean).join(' · '),
    author: '',
    type: 'serie', unit: 'ep',
    emision: m.status === 'Running' || m.status === 'In Development' || m.status === 'To Be Determined',
    total: '',
    genres: [...new Set((m.genres || []).map(g => SERIES_GENRES[g]).filter(Boolean))],
    year: (m.premiered || '').slice(0, 4),
    cover: (m.image?.original || m.image?.medium || '').replace('http://', 'https://'),
    notes: stripHtml(m.summary).slice(0, 600),
  }));
}
async function searchMovies(q) {
  const res = await fetch('https://itunes.apple.com/search?media=movie&entity=movie&limit=8&country=US&term=' + encodeURIComponent(q));
  if (!res.ok) throw new Error('iTunes ' + res.status);
  const { results = [] } = await res.json();
  return results.map(m => ({
    name: m.trackName,
    alt: m.primaryGenreName || '',
    author: m.artistName || '',
    type: 'pelicula', unit: 'peli', emision: false, total: 1,
    genres: [...new Set([GENRE_ES[m.primaryGenreName] || ({ 'Action & Adventure': 'Acción', Kids: '', Romance: 'Romance', Comedy: 'Comedia', Horror: 'Terror', Thriller: 'Suspenso' })[m.primaryGenreName]].filter(Boolean))],
    year: (m.releaseDate || '').slice(0, 4),
    cover: (m.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
    notes: (m.longDescription || m.shortDescription || '').slice(0, 600),
  }));
}
const LOOKUP = {
  manhwas: { label: 'Manhwa / manga', fn: q => searchAniList(q), src: 'AniList' },
  libros: { label: 'Libros', fn: q => searchBooks(q), src: 'Google Books' },
  series: { label: 'Series', fn: q => searchSeries(q), src: 'TVmaze' },
  peliculas: { label: 'Películas', fn: q => searchMovies(q), src: 'iTunes' },
};
function lookupSheet(q, src, pick) {
  const s = openSheet(`<h3>${icon('search')} Resultados para "${esc(q)}"</h3>
    <div class="seg" id="srcSeg">${Object.entries(LOOKUP).map(([k, v]) => `<button type="button" data-v="${k}" class="${src === k ? 'on' : ''}">${v.label}</button>`).join('')}</div>
    <div id="lkBody" class="mt"></div>`);
  const draw = async () => {
    const body = s.querySelector('#lkBody');
    body.innerHTML = `<p class="muted">${icon('refresh-cw', 'spin')} Buscando...</p>`;
    try {
      const list = await LOOKUP[src].fn(q);
      if (!list.length) { body.innerHTML = '<p class="muted">No encontré nada con ese nombre. Prueba con el nombre en inglés o el original.</p>'; return; }
      body.innerHTML = `<div class="list">${list.map((r, i) => `<div class="item lk" data-i="${i}">
        ${r.cover ? `<img class="lk-cover" src="${esc(r.cover)}" alt="" loading="lazy">` : `<div class="lk-cover cover-ph">${icon('image')}</div>`}
        <div class="body"><b>${esc(r.name)}</b>${r.alt ? `<div class="note">${esc(r.alt)}</div>` : ''}
          <div class="note">${[typeOf(r.type).label, r.year, r.emision ? 'En emisión' : r.total && r.type !== 'pelicula' ? `${r.total} ${r.unit === 'pag' ? 'páginas' : 'capítulos'}` : '', r.author].filter(Boolean).map(esc).join(' · ')}</div></div></div>`).join('')}</div>
        <p class="muted" style="font-size:.75rem">Datos de ${LOOKUP[src].src}. Revisa que estén bien antes de guardar.</p>`;
      body.onclick = e => { const it = e.target.closest('[data-i]'); if (!it) return; closeSheet(); pick(list[+it.dataset.i]); toast('Datos completados'); };
    } catch { body.innerHTML = '<p class="muted">No pude buscar ahora. Revisa tu conexión e inténtalo otra vez.</p>'; }
  };
  s.querySelector('#srcSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; src = b.dataset.v; s.querySelectorAll('#srcSeg button').forEach(x => x.classList.toggle('on', x === b)); draw(); };
  draw();
}

const blobToDataUrl = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
async function exportBackup() {
  const imgs = await DB.allImages();
  const images = {};
  for (const i of imgs) images[i.id] = await blobToDataUrl(i.blob);
  const data = { app: 'mis-manhwas', version: 1, exportedAt: today(), readers: readers(), collage: collageIds(), decor: decor(), titles, images };
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const name = `mis-historias-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Copia de Mis Historias' }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function importBackup(file) {
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'mis-manhwas') throw new Error('archivo');
    // Se suma a lo que ya hay: si un título ya existe, gana el más reciente.
    let added = 0;
    for (const [id, url] of Object.entries(data.images || {})) await DB.putImage(id, await (await fetch(url)).blob());
    for (const t of data.titles || []) {
      const mine = titles.find(x => x.id === t.id);
      if (!mine || (t.updatedAt || '') > (mine.updatedAt || '')) { t._dirty = true; await DB.putTitle(t); added++; }
    }
    titles = await DB.allTitles(); Sync.schedule();
    if (!collageIds().length && data.collage?.length) { localStorage.setItem('collage', JSON.stringify(data.collage)); localStorage.setItem('decor', data.decor || 'collage'); applyBackground(); }
    if (!localStorage.getItem('readers') && data.readers) localStorage.setItem('readers', JSON.stringify(data.readers));
    toast(`Copia cargada: ${added} títulos`); go(''); render();
  } catch (e) { alert('Ese archivo no parece una copia de la app.'); }
}

// ---------- inicio ----------
(async () => {
  $('#backBtn').innerHTML = icon('chevron-left');
  DOCK.forEach(([id, , ic, label]) => { $('#' + id).innerHTML = `${icon(ic)}<span>${label}</span>`; });
  $('#fab').innerHTML = icon('plus'); $('#menuBtn').innerHTML = `${icon('settings')}<span>Ajustes</span>`;
  applyTheme(); applyBackground();
  await reloadTitles();
  Sync.onStatus(drawSyncPill);
  await Sync.init();
  if (Sync.configured && !Sync.user && !sessionStorage.getItem('skipLogin') && !location.hash) location.replace('#/cuenta');
  render();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (navigator.storage?.persist) navigator.storage.persist();
})();
