// Sincronización con Supabase: cuentas y lista compartida entre las dos lectoras.
// Si config.js no tiene datos, la app funciona solo en este celular, como antes.
'use strict';

const Sync = (() => {
  const configured = !!(window.SUPABASE_URL && window.SUPABASE_KEY && window.supabase);
  const client = configured ? window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY) : null;
  const BUCKET = 'imagenes';
  let user = null;
  let running = null, again = false, timer = null, channel = null;
  const listeners = new Set();
  let status = { state: configured ? 'sin-sesion' : 'sin-configurar', last: localStorage.getItem('lastSync') || '', error: '' };

  const getSet = k => new Set(JSON.parse(localStorage.getItem(k) || '[]'));
  const putSet = (k, s) => localStorage.setItem(k, JSON.stringify([...s]));
  const emit = () => listeners.forEach(fn => fn(status));
  const setStatus = patch => { status = { ...status, ...patch }; emit(); };
  const imageIdsOf = t => [t.coverId, ...(t.bookmarks || []).map(b => b.imageId), ...(t.characters || []).map(c => c.imageId), ...(t.citas || []).map(c => c.imageId)].filter(Boolean);
  const clean = t => { const c = { ...t }; delete c._dirty; return c; };
  const userName = () => user?.user_metadata?.name || (user?.email || '').split('@')[0];

  // ---------- subir ----------
  async function uploadImages(t) {
    const done = getSet('uploadedImgs');
    for (const id of imageIdsOf(t)) {
      if (done.has(id)) continue;
      const rec = await DB.getImage(id);
      if (!rec) continue;
      const { error } = await client.storage.from(BUCKET).upload(id, rec.blob, { upsert: true, contentType: rec.blob.type || 'image/jpeg' });
      if (error) throw error;
      done.add(id); putSet('uploadedImgs', done);
    }
  }
  async function push() {
    const titles = await DB.allTitles();
    for (const t of titles.filter(x => x._dirty)) {
      await uploadImages(t);
      const { error } = await client.from('titulos').upsert({ id: t.id, data: clean(t), borrado: false, actualizado: t.updatedAt || new Date().toISOString() });
      if (error) throw error;
      // Solo se limpia la marca si nadie lo cambió mientras subía.
      const now = (await DB.allTitles()).find(x => x.id === t.id);
      if (now && now.updatedAt === t.updatedAt) { delete now._dirty; await DB.putTitle(now); }
    }
    const dels = getSet('pendingDeletes');
    for (const id of dels) {
      const { error } = await client.from('titulos').upsert({ id, data: { id }, borrado: true, actualizado: new Date().toISOString() });
      if (error) throw error;
      dels.delete(id); putSet('pendingDeletes', dels);
    }
  }

  // ---------- bajar ----------
  // Cada cuenta deja una fila "persona:<id>" con su nombre, así la app conoce a las dos
  // lectoras sin tener que escribir los nombres a mano.
  const isPerson = id => String(id).startsWith('persona:');
  const getPeople = () => JSON.parse(localStorage.getItem('people') || '{}');
  function applyPerson(row) {
    const people = getPeople(), id = row.id.slice(8), name = row.borrado ? null : row.data?.name;
    if ((people[id] || null) === name) return false;
    if (name) people[id] = name; else delete people[id];
    localStorage.setItem('people', JSON.stringify(people));
    return true;
  }
  async function announce() {
    const name = userName(); if (!name) return;
    const people = getPeople();
    if (people[user.id] === name && localStorage.getItem('announced') === user.id) return;
    const { error } = await client.from('titulos').upsert({ id: 'persona:' + user.id, data: { id: 'persona:' + user.id, persona: true, name }, borrado: false, actualizado: new Date().toISOString() });
    if (error) throw error;
    people[user.id] = name; localStorage.setItem('people', JSON.stringify(people)); localStorage.setItem('announced', user.id);
  }
  async function applyRow(row) {
    if (isPerson(row.id)) return applyPerson(row);
    const local = (await DB.allTitles()).find(x => x.id === row.id);
    if (row.borrado) {
      if (local) { for (const id of imageIdsOf(local)) await DB.deleteImage(id); await DB.deleteTitle(row.id); return true; }
      return false;
    }
    const remote = row.data;
    // El progreso de cada una se junta por persona, para no pisar el de la otra.
    if (local && local._dirty && (local.updatedAt || '') >= (remote.updatedAt || '')) { // lo mío es más nuevo
      const merged = mergeProgress(local.progress, remote.progress);
      if (!merged.changedA) return false;
      local.progress = merged.p; await DB.putTitle(local); return true;
    }
    if (local && !local._dirty && (local.updatedAt || '') === (remote.updatedAt || '')) return false; // ya está igual
    if (local) { // si lo de aquí tenía un progreso más nuevo, se conserva y se vuelve a subir
      const merged = mergeProgress(remote.progress, local.progress);
      if (merged.changedA) { remote.progress = merged.p; remote._dirty = true; remote.updatedAt = new Date().toISOString(); Promise.resolve().then(() => schedule()); }
    }
    if (local) for (const id of imageIdsOf(local)) if (!imageIdsOf(remote).includes(id)) await DB.deleteImage(id);
    await DB.putTitle(remote);
    await downloadImages(remote);
    return true;
  }
  // Junta dos mapas de progreso: por persona gana el más reciente. changedA: si b aportó algo a a.
  function mergeProgress(a = {}, b = {}) {
    const p = { ...(a || {}) }; let changedA = false;
    for (const [k, v] of Object.entries(b || {})) {
      if (!p[k] || (v.at || '') > (p[k].at || '')) { p[k] = v; changedA = true; }
    }
    return { p, changedA };
  }
  async function downloadImages(t) {
    const done = getSet('uploadedImgs');
    for (const id of imageIdsOf(t)) {
      if (await DB.getImage(id)) continue;
      const { data, error } = await client.storage.from(BUCKET).download(id);
      if (error || !data) continue; // puede que aún no se haya subido; se intenta en la próxima
      await DB.putImage(id, data);
      done.add(id);
    }
    putSet('uploadedImgs', done);
  }
  async function pull() {
    const rows = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await client.from('titulos').select('id,data,borrado,actualizado').range(from, from + 999);
      if (error) throw error;
      rows.push(...data);
      if (data.length < 1000) break;
    }
    let changed = false;
    for (const r of rows) changed = (await applyRow(r)) || changed;
    // Reintenta imágenes que faltaron en otra sincronización.
    for (const t of await DB.allTitles()) await downloadImages(t);
    return changed;
  }

  // ---------- ciclo ----------
  async function run() {
    if (!client || !user) return;
    if (running) { again = true; return running; }
    if (!navigator.onLine) { setStatus({ state: 'sin-internet' }); return; }
    setStatus({ state: 'sincronizando', error: '' });
    running = (async () => {
      try {
        // Primera vez con esta cuenta en este aparato: sube todo lo que ya había guardado.
        const key = 'syncedUser';
        if (localStorage.getItem(key) !== user.id) {
          for (const t of await DB.allTitles()) { t._dirty = true; await DB.putTitle(t); }
          localStorage.setItem(key, user.id);
        }
        await announce();
        await push();
        const changed = await pull();
        const last = new Date().toISOString();
        localStorage.setItem('lastSync', last);
        setStatus({ state: 'al-dia', last });
        if (changed) window.dispatchEvent(new CustomEvent('sync-changed'));
      } catch (e) {
        console.warn('sync', e);
        setStatus({ state: 'error', error: e.message || String(e) });
      } finally {
        running = null;
        if (again) { again = false; schedule(500); }
      }
    })();
    return running;
  }
  function schedule(ms = 1200) {
    if (!client || !user) return;
    clearTimeout(timer); timer = setTimeout(run, ms);
  }
  function listen() {
    if (channel || !client) return;
    channel = client.channel('titulos')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'titulos' }, async payload => {
        if (!payload.new?.id) return;
        if (await applyRow(payload.new)) window.dispatchEvent(new CustomEvent('sync-changed'));
      })
      .subscribe();
  }
  function stopListening() { if (channel) { client.removeChannel(channel); channel = null; } }

  async function onSession(session) {
    const prev = user?.id;
    user = session?.user || null;
    if (user) {
      setStatus({ state: status.state === 'sin-sesion' ? 'al-dia' : status.state });
      listen();
      if (prev !== user.id) run();
    } else {
      stopListening();
      setStatus({ state: 'sin-sesion' });
    }
  }

  if (client) {
    client.auth.onAuthStateChange((_e, session) => onSession(session));
    window.addEventListener('online', () => schedule(300));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') schedule(300); });
  }

  const errMsg = e => {
    const m = (e?.message || '').toLowerCase();
    if (m.includes('invalid login')) return 'Correo o contraseña incorrectos.';
    if (m.includes('already registered') || m.includes('already been registered')) return 'Ese correo ya tiene cuenta. Usa "Entrar".';
    if (m.includes('password')) return 'La contraseña debe tener al menos 6 caracteres.';
    if (m.includes('signups not allowed') || m.includes('signup is disabled')) return 'Ya no se pueden crear cuentas nuevas.';
    if (m.includes('email not confirmed')) return 'Falta confirmar el correo (revisa tu bandeja).';
    if (m.includes('fetch')) return 'No hay conexión a internet.';
    return e?.message || 'Algo salió mal.';
  };

  return {
    configured,
    get user() { return user; },
    get name() { return userName(); },
    get people() { return Object.values(getPeople()); },
    get client() { return client; },
    async token() { const { data } = await client.auth.getSession(); return data.session?.access_token || ''; },
    get status() { return status; },
    onStatus: fn => { listeners.add(fn); return () => listeners.delete(fn); },
    async init() { if (client) { const { data } = await client.auth.getSession(); await onSession(data.session); } },
    async login(email, password) {
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw new Error(errMsg(error));
    },
    async signup(email, password, name) {
      const { data, error } = await client.auth.signUp({ email, password, options: { data: { name } } });
      if (error) throw new Error(errMsg(error));
      if (!data.session) throw new Error('Cuenta creada. Revisa tu correo para confirmarla y luego entra.');
    },
    async logout() { await client.auth.signOut(); },
    markDeleted(id) { const d = getSet('pendingDeletes'); d.add(id); putSet('pendingDeletes', d); schedule(); },
    schedule,
    now: run,
  };
})();
