// Mis Manhwas: app para calificar, ordenar y seguir manhwas, mangas y libros.
'use strict';

const TYPES = [
  { id: 'manhwa', label: 'Manhwa', icon: 'panels-top-left' },
  { id: 'manga', label: 'Manga', icon: 'book-image' },
  { id: 'manhua', label: 'Manhua', icon: 'scroll-text' },
  { id: 'webtoon', label: 'Webtoon', icon: 'smartphone' },
  { id: 'libro', label: 'Libro', icon: 'book' },
  { id: 'novela', label: 'Novela ligera', icon: 'library-big' },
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

const $ = sel => document.querySelector(sel);
const app = $('#app');
let titles = [];
const ui = { q: '', status: 'todos', type: 'todos', reader: 'todos', genre: '', sort: localStorage.getItem('sort') || 'recent' };

// ---------- utilidades ----------
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const typeOf = id => TYPES.find(t => t.id === id) || TYPES[0];
const statusOf = id => STATUSES.find(s => s.id === id) || STATUSES[0];
const today = () => new Date().toISOString();
const fmtDate = iso => iso ? new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const unit = t => t.unit === 'pag' ? { one: 'Página', short: 'Pág.', many: 'páginas' } : { one: 'Capítulo', short: 'Cap.', many: 'capítulos' };
const readers = () => JSON.parse(localStorage.getItem('readers') || '["Yo","Mi hermana"]');
const numOr = (v, d = 0) => { const n = parseFloat(v); return isNaN(n) ? d : n; };

function hearts(value, cls = '') {
  let h = `<span class="hearts ${cls}">`;
  for (let i = 1; i <= 5; i++) h += `<span class="h ${i <= Math.round(value) ? 'on' : ''}" data-v="${i}">${icon('heart')}</span>`;
  return h + '</span>';
}
function avgChapters(t) {
  const r = (t.chapters || []).filter(c => c.rating > 0);
  return r.length ? r.reduce((a, c) => a + c.rating, 0) / r.length : 0;
}
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg; el.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 1800);
}
async function save(t) {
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
$('#fab').onclick = () => go('#/nuevo');
$('#menuBtn').onclick = openSettings;
$('#dHome').onclick = () => { closeSheet(); location.hash ? go('') : window.scrollTo({ top: 0, behavior: 'smooth' }); };
$('#dSearch').onclick = () => {
  closeSheet();
  const focus = () => { const q = $('#q'); if (q) { q.scrollIntoView({ block: 'center', behavior: 'smooth' }); q.focus(); } };
  if (location.hash && location.hash !== '#/') { go(''); setTimeout(focus, 80); } else focus();
};
$('#dTheme').onclick = () => {
  const now = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('theme', now); applyTheme(); toast(now === 'dark' ? 'Modo oscuro' : 'Modo claro');
};
window.addEventListener('scroll', () => $('#topbar').classList.toggle('scrolled', window.scrollY > 10), { passive: true });

// ---------- tema y decoración ----------
function applyTheme() {
  const pref = localStorage.getItem('theme') || 'auto';
  const dark = pref === 'dark' || (pref === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]').content = dark ? '#150d19' : '#fbeff4';
  $('#dTheme').innerHTML = icon(dark ? 'sun' : 'moon');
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
const GREETINGS = ['¿Qué leemos hoy?', '¡Un capítulo más no hace daño!', 'Tus historias te esperan', '¿Quién te hizo llorar hoy?', '¡No olvides tu marcador!'];
function heroHtml() {
  const reading = titles.filter(t => t.status === 'leyendo').length;
  const hello = titles.length ? `${reading ? `Estás leyendo ${reading} ${reading === 1 ? 'historia' : 'historias'}` : 'Elige qué leer'}` : '¡Bienvenida!';
  const ids = collageIds().slice(0, 6);
  const wave = '<svg class="wave-line" viewBox="0 0 300 22" preserveAspectRatio="none"><path d="M0 11 Q 18.75 0 37.5 11 T 75 11 T 112.5 11 T 150 11 T 187.5 11 T 225 11 T 262.5 11 T 300 11" fill="none" stroke-width="2"/></svg>';
  if (decor() === 'collage' && ids.length) {
    return `<section class="home-hero">
      <h2 class="big-title">Mis Manhwas</h2><p class="hello">${hello}</p>${Sync.configured ? `<button class="sync-pill pill" id="syncPill">${syncPillHtml()}</button>` : ''}
      <div class="collage n${ids.length}">${ids.map(id => `<img class="ph" data-img="${id}" data-ph="ph cover-ph" data-icon="image" alt="">`).join('')}
        <div class="mini-mascot">${mascot('saluda', 64)}</div></div>${wave}</section>`;
  }
  const g = GREETINGS[new Date().getDate() % GREETINGS.length];
  return `<section class="home-hero">
    <h2 class="big-title">Mis Manhwas</h2><p class="hello">${hello}</p>${Sync.configured ? `<button class="sync-pill pill" id="syncPill">${syncPillHtml()}</button>` : ''}
    <div class="mascot-row"><div class="bubble">${titles.length ? g : '¡Hola! Soy Mochi. Agrega tu primer título con el botón +'}</div>${mascot(titles.length ? 'saluda' : 'feliz', 120)}</div>${wave}</section>`;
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
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  window.scrollTo(0, 0);
  if (parts[0] === 'cuenta') return renderAccount();
  if (parts[0] === 'nuevo') return renderForm(null);
  if (parts[0] === 'editar') return renderForm(titles.find(t => t.id === parts[1]));
  if (parts[0] === 't') {
    const t = titles.find(x => x.id === parts[1]);
    if (t) return renderDetail(t, parts[2] || 'resumen');
  }
  renderLibrary();
}

// ---------- biblioteca ----------
function renderLibrary() {
  setHeader('', false);
  $('#dock').hidden = false;
  const rs = readers();
  app.innerHTML = `${heroHtml()}
    <div class="search-wrap"><input class="search" id="q" type="search" placeholder="Buscar por título, autor o género" value="${esc(ui.q)}"></div>
    <div class="chips" id="statusChips">
      <button class="chip ${ui.status === 'todos' ? 'on' : ''}" data-v="todos">Todos</button>
      ${STATUSES.map(s => `<button class="chip ${ui.status === s.id ? 'on' : ''}" data-v="${s.id}">${icon(s.icon)} ${s.label}</button>`).join('')}
    </div>
    <div class="chips" id="typeChips">
      <button class="chip ${ui.type === 'todos' ? 'on' : ''}" data-v="todos">Todo tipo</button>
      ${TYPES.map(s => `<button class="chip ${ui.type === s.id ? 'on' : ''}" data-v="${s.id}">${icon(s.icon)} ${s.label}</button>`).join('')}
    </div>
    ${rs.length ? `<div class="chips" id="readerChips">
      <button class="chip ${ui.reader === 'todos' ? 'on' : ''}" data-v="todos">${icon('users')} Todas</button>
      ${rs.map(r => `<button class="chip ${ui.reader === r ? 'on' : ''}" data-v="${esc(r)}">${esc(r)}</button>`).join('')}
    </div>` : ''}
    <div class="toolbar">
      <span id="count"></span>
      <div class="sorters"><select id="genre" aria-label="Género"><option value="">Todos los géneros</option>
        ${[...new Set([...GENRES, ...titles.flatMap(t => t.genres || [])])].filter(g => titles.some(t => (t.genres || []).includes(g))).map(g => `<option ${ui.genre === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>
      <select id="sort" aria-label="Ordenar">
        <option value="recent">Recientes</option>
        <option value="rating">Mejor calificados</option>
        <option value="name">Nombre (A-Z)</option>
        <option value="progress">Más avanzados</option>
        <option value="added">Agregados al último</option>
      </select></div>
    </div>
    <div id="results"></div>`;
  $('#sort').value = ui.sort;
  $('#q').oninput = e => { ui.q = e.target.value; drawResults(); };
  $('#genre').onchange = e => { ui.genre = e.target.value; drawResults(); };
  $('#sort').onchange = e => { ui.sort = e.target.value; localStorage.setItem('sort', ui.sort); drawResults(); };
  const chipGroup = (id, key) => {
    const g = $('#' + id); if (!g) return;
    g.onclick = e => {
      const b = e.target.closest('.chip'); if (!b) return;
      ui[key] = b.dataset.v;
      g.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b));
      drawResults();
    };
  };
  hydrateImages(app.querySelector('.home-hero'));
  app.querySelector('#syncPill')?.addEventListener('click', () => Sync.user ? Sync.now() : go('#/cuenta'));
  chipGroup('statusChips', 'status'); chipGroup('typeChips', 'type'); chipGroup('readerChips', 'reader');
  drawResults();
}

function drawResults() {
  const q = ui.q.trim().toLowerCase();
  let list = titles.filter(t =>
    (ui.status === 'todos' || t.status === ui.status) &&
    (ui.type === 'todos' || t.type === ui.type) &&
    (ui.reader === 'todos' || t.reader === ui.reader || t.reader === 'Ambas') &&
    (!ui.genre || (t.genres || []).includes(ui.genre)) &&
    (!q || [t.name, t.author, ...(t.genres || [])].join(' ').toLowerCase().includes(q)));
  const by = {
    recent: (a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''),
    added: (a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''),
    name: (a, b) => a.name.localeCompare(b.name, 'es'),
    rating: (a, b) => (b.rating || avgChapters(b)) - (a.rating || avgChapters(a)),
    progress: (a, b) => (b.current || 0) - (a.current || 0),
  };
  list.sort(by[ui.sort] || by.recent);
  $('#count').textContent = `${list.length} ${list.length === 1 ? 'título' : 'títulos'}`;
  const box = $('#results');
  if (!titles.length) {
    box.innerHTML = `<div class="empty"><p><b>Todavía no hay títulos</b></p><p>Toca el botón <b>+</b> de abajo para agregar tu primer manhwa o libro.</p></div>`;
    return;
  }
  if (!list.length) { box.innerHTML = `<div class="empty">${mascot('wow', 90)}<p>No encontré nada con esos filtros.</p></div>`; return; }
  box.innerHTML = `<div class="grid">${list.map(t => {
    const u = unit(t), r = t.rating || avgChapters(t);
    return `<article class="card" data-id="${t.id}">
      ${coverHtml(t)}
      <span class="badge">${icon(statusOf(t.status).icon)} ${statusOf(t.status).label}</span>
      <div class="card-body">
        <div class="card-title">${esc(t.name)}</div>
        <div class="card-meta"><span>${u.short} ${t.current || 0}${t.total ? '/' + t.total : ''}</span>
          <button class="plus1" data-plus="${t.id}" aria-label="Sumar uno">+1</button></div>
        <div class="card-meta">${r ? hearts(r) : '<span class="muted">Sin calificar</span>'}</div>
      </div></article>`;
  }).join('')}</div>`;
  box.onclick = async e => {
    const plus = e.target.closest('[data-plus]');
    if (plus) {
      e.stopPropagation();
      const t = titles.find(x => x.id === plus.dataset.plus);
      t.current = (t.current || 0) + 1;
      if (t.status === 'pendiente') t.status = 'leyendo';
      await save(t); toast(`${unit(t).one} ${t.current}`); drawResults(); return;
    }
    const card = e.target.closest('.card');
    if (card) go('#/t/' + card.dataset.id);
  };
  hydrateImages(box);
}

// ---------- formulario de título ----------
function renderForm(t) {
  const isNew = !t;
  t = t ? structuredClone(t) : { id: uid(), type: 'manhwa', status: 'leyendo', name: '', author: '', genres: [], rating: 0, current: 0, total: '', unit: 'cap', link: '', notes: '', reader: '', chapters: [], bookmarks: [], characters: [], createdAt: today(), addedBy: Sync.user ? Sync.name : '' };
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
      <div class="field"><label>Título *</label><input name="name" required value="${esc(t.name)}" placeholder="Ej. Solo Leveling"></div>
      <div class="field"><label>Tipo</label><div class="seg" id="typeSeg">
        ${TYPES.map(x => `<button type="button" data-v="${x.id}" class="${t.type === x.id ? 'on' : ''}">${icon(x.icon)} ${x.label}</button>`).join('')}</div></div>
      <div class="field"><label>Estado</label><div class="seg" id="statusSeg">
        ${STATUSES.map(x => `<button type="button" data-v="${x.id}" class="${t.status === x.id ? 'on' : ''}">${icon(x.icon)} ${x.label}</button>`).join('')}</div></div>
      ${rs.length ? `<div class="field"><label>¿Quién lo lee?</label><div class="seg" id="readerSeg">
        ${[...rs, 'Ambas'].map(x => `<button type="button" data-v="${esc(x)}" class="${t.reader === x ? 'on' : ''}">${esc(x)}</button>`).join('')}</div></div>` : ''}
      <div class="field"><label>Autor/a</label><input name="author" value="${esc(t.author)}"></div>
      <div class="field"><label>Géneros</label><div class="seg genre-pick" id="genreSeg"></div>
        <div class="row mt" style="gap:8px"><input id="newGenre" placeholder="Otro género..." style="flex:3"><button type="button" class="btn small" id="addGenre" style="flex:1">${icon('plus')} Agregar</button></div></div>
      <div class="field"><label>Llevar la cuenta por</label><div class="seg" id="unitSeg">
        <button type="button" data-v="cap" class="${t.unit !== 'pag' ? 'on' : ''}">Capítulos</button>
        <button type="button" data-v="pag" class="${t.unit === 'pag' ? 'on' : ''}">Páginas</button></div></div>
      <div class="row">
        <div class="field"><label id="curLbl">Voy en</label><input name="current" type="number" inputmode="numeric" min="0" value="${t.current || 0}"></div>
        <div class="field"><label>Total (si sabes)</label><input name="total" type="number" inputmode="numeric" min="0" value="${esc(t.total)}"></div>
      </div>
      <div class="field"><label>Calificación general</label><div id="rateBox">${hearts(t.rating, 'input')}</div></div>
      <div class="field"><label>Link para leer</label><input name="link" type="url" value="${esc(t.link)}" placeholder="https://..."></div>
      <div class="field"><label>Notas</label><textarea name="notes" placeholder="¿Qué te pareció? ¿Teorías?">${esc(t.notes)}</textarea></div>
      <button class="btn primary block" type="submit">${isNew ? 'Guardar' : 'Guardar cambios'}</button>
      ${isNew ? '' : '<button class="btn danger block mt" type="button" id="del">Eliminar título</button>'}
    </form>`;
  hydrateImages(app);
  const seg = (id, key) => {
    const g = $('#' + id); if (!g) return;
    g.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      t[key] = (key === 'reader' && t.reader === b.dataset.v) ? '' : b.dataset.v;
      g.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === t[key]));
      if (key === 'type' && isNew) { // los libros suelen ir por páginas
        t.unit = BOOK_TYPES.includes(t.type) ? 'pag' : 'cap';
        $('#unitSeg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === t.unit));
      }
    };
  };
  seg('typeSeg', 'type'); seg('statusSeg', 'status'); seg('readerSeg', 'reader'); seg('unitSeg', 'unit');
  bindHeartsInput($('#rateBox'), v => t.rating = v, () => t.rating);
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
  $('#newGenre').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); addGenre(); } };
  $('#pickCover').onclick = () => $('#coverFile').click();
  $('#coverFile').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    newCover = await resizeImage(file, 900); removeCover = false;
    const img = document.createElement('img'); img.className = 'preview'; img.id = 'cv'; img.src = URL.createObjectURL(newCover);
    $('#cv').replaceWith(img); $('#rmCover').hidden = false;
  };
  $('#rmCover').onclick = () => {
    newCover = null; removeCover = true;
    const d = document.createElement('div'); d.className = 'preview'; d.id = 'cv'; d.innerHTML = icon('image');
    $('#cv').replaceWith(d); $('#rmCover').hidden = true;
  };
  if (!isNew) $('#del').onclick = async () => {
    if (!confirm(`¿Eliminar "${t.name}" con todos sus capítulos, marcadores y personajes?`)) return;
    const imgs = [t.coverId, ...t.bookmarks.map(b => b.imageId), ...t.characters.map(c => c.imageId)];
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
    t.current = numOr(fd.get('current'));
    t.total = fd.get('total') ? numOr(fd.get('total')) : '';
    t.link = fd.get('link').trim();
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
  const u = unit(t), avg = avgChapters(t), pct = t.total ? Math.min(100, (t.current || 0) / t.total * 100) : 0;
  const ty = typeOf(t.type), st = statusOf(t.status);
  app.innerHTML = `
    <div class="hero">
      ${coverHtml(t)}
      <div style="flex:1;min-width:0">
        <h2>${esc(t.name)}</h2>
        <div class="sub">${t.author ? esc(t.author) + ' · ' : ''}${icon(ty.icon)} ${ty.label}</div>
        <span class="pill">${icon(st.icon)} ${st.label}</span>${t.reader ? `<span class="pill">${icon('user')} ${esc(t.reader)}</span>` : ''}
        <div class="mt">${hearts(t.rating || avg)}</div>
        ${avg ? `<div class="muted" style="font-size:.8rem;margin-top:4px">Promedio de capítulos: ${avg.toFixed(1)} de 5</div>` : ''}
        <div class="mt row" style="gap:8px">
          <button class="btn small" id="edit">${icon('pencil')} Editar</button>
          ${t.link ? `<a class="btn small" style="text-decoration:none;text-align:center" href="${esc(t.link)}" target="_blank" rel="noopener">${icon('external-link')} Leer</a>` : ''}
        </div>
      </div>
    </div>
    <div class="progress-box">
      <div><div class="muted" style="font-size:.8rem">Me quedé en</div>
        <div class="num">${u.short} ${t.current || 0}${t.total ? `<span class="muted" style="font-size:1rem"> / ${t.total}</span>` : ''}</div>
        ${t.total ? `<div class="bar"><i style="width:${pct}%"></i></div>` : ''}</div>
      <div class="stepper"><button id="minus" aria-label="Restar">−</button><button class="main" id="plus" aria-label="Sumar">+</button></div>
    </div>
    <nav class="tabs">
      ${[['resumen', 'Resumen'], ['caps', u.many[0].toUpperCase() + u.many.slice(1)], ['marcadores', 'Marcadores'], ['personajes', 'Personajes']]
        .map(([id, l]) => `<button class="tab ${tab === id ? 'on' : ''}" data-tab="${id}">${l}</button>`).join('')}
    </nav>
    <div id="tabBody"></div>`;
  hydrateImages(app);
  $('#edit').onclick = () => go('#/editar/' + t.id);
  const step = async d => {
    t.current = Math.max(0, (t.current || 0) + d);
    if (d > 0 && t.status === 'pendiente') t.status = 'leyendo';
    if (t.total && t.current >= t.total && t.status === 'leyendo') { t.status = 'terminado'; toast('¡Terminado!'); }
    await save(t); renderDetail(t, tab);
  };
  $('#minus').onclick = () => step(-1);
  $('#plus').onclick = () => step(1);
  app.querySelector('.tabs').onclick = e => {
    const b = e.target.closest('.tab'); if (!b) return;
    location.replace(`#/t/${t.id}/${b.dataset.tab}`);
  };
  const body = $('#tabBody');
  ({ resumen: tabSummary, caps: tabChapters, marcadores: tabBookmarks, personajes: tabCharacters }[tab] || tabSummary)(t, body);
  hydrateImages(body);
}

function tabSummary(t, body) {
  const chs = t.chapters || [];
  const best = [...chs].filter(c => c.rating).sort((a, b) => b.rating - a.rating)[0];
  const lastBm = [...(t.bookmarks || [])].sort((a, b) => b.date.localeCompare(a.date))[0];
  const favs = (t.characters || []).filter(c => c.fav);
  body.innerHTML = `
    <div class="stats">
      <div class="stat"><b>${chs.length}</b><span>${unit(t).many} calificados</span></div>
      <div class="stat"><b>${(t.bookmarks || []).length}</b><span>marcadores</span></div>
      <div class="stat"><b>${(t.characters || []).length}</b><span>personajes</span></div>
    </div>
    ${t.genres?.length ? `<div>${t.genres.map(g => `<span class="pill">${esc(g)}</span>`).join('')}</div>` : ''}
    ${lastBm ? `<div class="mt"><div class="section-title"><h3>${icon('bookmark')} Último marcador</h3></div>${bookmarkItem(t, lastBm)}</div>` : ''}
    ${best ? `<div class="mt"><div class="section-title"><h3>${icon('trophy')} Mejor ${unit(t).one.toLowerCase()}</h3></div>${chapterItem(t, best)}</div>` : ''}
    ${favs.length ? `<div class="mt"><div class="section-title"><h3>${icon('heart')} Favoritos</h3></div><div class="chars">${favs.map(charItem).join('')}</div></div>` : ''}
    ${t.notes ? `<div class="notes-box">${esc(t.notes)}</div>` : ''}
    <p class="muted mt" style="font-size:.8rem">Agregado${t.addedBy ? ' por ' + esc(t.addedBy) : ''} el ${fmtDate(t.createdAt)} · Actualizado${t.updatedBy ? ' por ' + esc(t.updatedBy) : ''} el ${fmtDate(t.updatedAt)}</p>`;
  body.onclick = e => {
    const it = e.target.closest('[data-ch]'); if (it) return chapterSheet(t, t.chapters.find(c => c.id === it.dataset.ch));
    const bm = e.target.closest('[data-bm]'); if (bm) return bookmarkSheet(t, t.bookmarks.find(c => c.id === bm.dataset.bm));
    const ch = e.target.closest('[data-char]'); if (ch) return characterSheet(t, t.characters.find(c => c.id === ch.dataset.char));
  };
}

function chapterItem(t, c) {
  return `<div class="item" data-ch="${c.id}">
    <div class="ch">${unit(t).short}<b>${esc(c.num)}</b></div>
    <div class="body">${hearts(c.rating)}${c.moods?.length ? `<div class="moods">${c.moods.map(moodOf).filter(Boolean).map(m => `<span class="mood-tag">${icon(m.icon)} ${m.label}</span>`).join('')}</div>` : ''}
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

function tabChapters(t, body) {
  const chs = [...(t.chapters || [])].sort((a, b) => numOr(b.num) - numOr(a.num));
  body.innerHTML = `
    <div class="section-title"><h3>Calificación por ${unit(t).one.toLowerCase()}</h3><button class="btn small primary" id="addCh">${icon('plus')} Calificar</button></div>
    ${chs.length ? `<div class="list">${chs.map(c => chapterItem(t, c)).join('')}</div>`
      : `<div class="empty">${mascot('lee', 100)}<p>Califica cada ${unit(t).one.toLowerCase()} con corazones, emociones y una nota.</p></div>`}`;
  $('#addCh').onclick = () => chapterSheet(t, null);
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

function chapterSheet(t, c) {
  const isNew = !c, u = unit(t);
  c = c ? { ...c, moods: (c.moods || []).map(m => OLD_MOODS[m] || m) } : { id: uid(), num: (t.current || 0) || 1, rating: 0, moods: [], note: '', date: today() };
  const s = openSheet(`
    <h3>${isNew ? 'Calificar' : 'Editar'} ${u.one.toLowerCase()}</h3>
    <form id="cf">
      <div class="field"><label>${u.one} #</label><input name="num" type="number" inputmode="decimal" step="any" min="0" value="${esc(c.num)}" required></div>
      <div class="field"><label>¿Cuánto te gustó?</label><div id="crate">${hearts(c.rating, 'input')}</div></div>
      <div class="field"><label>¿Cómo te hizo sentir?</label><div class="seg mood-pick" id="moods">
        ${MOODS.map(m => `<button type="button" data-m="${m.id}" class="${c.moods.includes(m.id) ? 'on' : ''}">${icon(m.icon)} ${m.label}</button>`).join('')}</div></div>
      <div class="field"><label>Detalle de la calificación</label><textarea name="note" placeholder="Lo que pasó, lo que te gustó o no...">${esc(c.note)}</textarea></div>
      ${isNew ? `<label class="muted" style="display:flex;gap:8px;align-items:center;margin-bottom:14px"><input type="checkbox" name="adv" checked> Actualizar "me quedé en" a este ${u.one.toLowerCase()}</label>` : ''}
      <button class="btn primary block" type="submit">Guardar</button>
      ${isNew ? '' : '<button class="btn danger block mt" type="button" id="cdel">Eliminar</button>'}
    </form>`);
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
    const others = t.chapters.filter(x => x.id !== c.id);
    const dup = others.find(x => x.num === c.num);
    if (dup && !confirm(`Ya calificaste el ${u.one.toLowerCase()} ${c.num}. ¿Reemplazarlo?`)) return;
    t.chapters = [...others.filter(x => x !== dup), c];
    if (fd.get('adv') && c.num > (t.current || 0)) t.current = c.num;
    await save(t); toast('Guardado'); render();
  };
}

function bookmarkSheet(t, b) {
  const isNew = !b, u = unit(t);
  b = b ? { ...b } : { id: uid(), chapter: t.current || '', page: '', note: '', imageId: null, date: today() };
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
    if (fd.get('adv') && b.chapter !== '') t.current = b.chapter;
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

// ---------- cuenta compartida ----------
async function reloadTitles() {
  titles = (await DB.allTitles()).map(t => ({ chapters: [], bookmarks: [], characters: [], genres: [], ...t }));
}
window.addEventListener('sync-changed', async () => {
  await reloadTitles();
  const editing = !$('#sheet').hidden || /^#\/(nuevo|editar|cuenta)/.test(location.hash);
  if (editing) return;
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
      <section class="home-hero"><h2 class="big-title">Mis Manhwas</h2>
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
      <button type="button" data-v="mascota" class="${decor() === 'mascota' ? 'on' : ''}">${icon('sparkles')} Mochi, la mascota</button>
      <button type="button" data-v="collage" class="${decor() === 'collage' ? 'on' : ''}">${icon('image')} Collage de mi protagonista</button></div></div>
    <div id="collageBox" ${decor() === 'collage' ? '' : 'hidden'}>
      <p class="muted" style="font-size:.85rem;margin:0 0 8px">Elige hasta 6 imágenes de tu galería. La primera también se usa como fondo difuminado.</p>
      <div class="collage-pick" id="collagePick"></div>
      <input type="file" accept="image/*" multiple id="collageFile" hidden>
    </div>
    <div class="field mt"><label>Nombres de quienes leen (separados por coma)</label>
      <input id="rd" value="${esc(readers().join(', '))}" placeholder="Yo, Mi hermana"></div>
    <button class="btn block" id="saveRd">Guardar nombres</button>
    <h3 class="mt">Cuenta compartida</h3>
    <div id="accountBox"></div>
    <h3 class="mt">Copia de seguridad</h3>
    <p class="muted" style="font-size:.88rem;margin-top:0">Descarga una copia de vez en cuando para tener un respaldo de tus títulos y fotos.</p>
    <div class="row"><button class="btn" id="exp">⬇️ Descargar copia</button><button class="btn" id="imp">⬆️ Cargar copia</button></div>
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
  s.querySelector('#saveRd').onclick = () => {
    const v = s.querySelector('#rd').value.split(',').map(x => x.trim()).filter(Boolean);
    localStorage.setItem('readers', JSON.stringify(v)); ui.reader = 'todos'; toast('Guardado'); render();
  };
  s.querySelector('#exp').onclick = exportBackup;
  s.querySelector('#imp').onclick = () => s.querySelector('#impFile').click();
  s.querySelector('#impFile').onchange = e => e.target.files[0] && importBackup(e.target.files[0]);
  s.querySelector('#wipe').onclick = async () => {
    if (!confirm('¿Borrar TODOS los títulos de este celular? Esto no se puede deshacer.')) return;
    await DB.clearAll(); titles = []; localStorage.removeItem('collage'); applyBackground(); toast('Todo borrado'); go(''); render();
  };
}

const blobToDataUrl = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
async function exportBackup() {
  const imgs = await DB.allImages();
  const images = {};
  for (const i of imgs) images[i.id] = await blobToDataUrl(i.blob);
  const data = { app: 'mis-manhwas', version: 1, exportedAt: today(), readers: readers(), collage: collageIds(), decor: decor(), titles, images };
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const name = `mis-manhwas-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Copia de Mis Manhwas' }); return; } catch (e) { if (e.name === 'AbortError') return; }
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
  } catch (e) { alert('Ese archivo no parece una copia de Mis Manhwas.'); }
}

// ---------- inicio ----------
(async () => {
  $('#backBtn').innerHTML = icon('chevron-left');
  $('#dHome').innerHTML = icon('house'); $('#dSearch').innerHTML = icon('search');
  $('#fab').innerHTML = icon('plus'); $('#menuBtn').innerHTML = icon('settings');
  applyTheme(); applyBackground();
  await reloadTitles();
  Sync.onStatus(drawSyncPill);
  await Sync.init();
  if (Sync.configured && !Sync.user && !sessionStorage.getItem('skipLogin') && !location.hash) location.replace('#/cuenta');
  render();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (navigator.storage?.persist) navigator.storage.persist();
})();
