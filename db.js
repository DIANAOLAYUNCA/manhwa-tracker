// Almacenamiento local en el celular (IndexedDB): títulos e imágenes.
const DB = (() => {
  let dbp;
  function open() {
    if (!dbp) dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open('mis-manhwas', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        db.createObjectStore('titles', { keyPath: 'id' });
        db.createObjectStore('images', { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const t = db.transaction(store, mode);
      const s = t.objectStore(store);
      const r = fn(s);
      t.oncomplete = () => resolve(r && 'result' in r ? r.result : undefined);
      t.onerror = () => reject(t.error);
    });
  }
  const urlCache = new Map();
  return {
    allTitles: () => tx('titles', 'readonly', s => s.getAll()),
    putTitle: t => tx('titles', 'readwrite', s => s.put(t)),
    deleteTitle: id => tx('titles', 'readwrite', s => s.delete(id)),
    allImages: () => tx('images', 'readonly', s => s.getAll()),
    getImage: id => tx('images', 'readonly', s => s.get(id)),
    putImage: (id, blob) => { urlCache.delete(id); return tx('images', 'readwrite', s => s.put({ id, blob })); },
    deleteImage: id => {
      if (!id) return Promise.resolve();
      if (urlCache.has(id)) { URL.revokeObjectURL(urlCache.get(id)); urlCache.delete(id); }
      return tx('images', 'readwrite', s => s.delete(id));
    },
    async imageUrl(id) {
      if (!id) return null;
      if (urlCache.has(id)) return urlCache.get(id);
      const rec = await this.getImage(id);
      if (!rec) return null;
      const url = URL.createObjectURL(rec.blob);
      urlCache.set(id, url);
      return url;
    },
    async clearAll() {
      await tx('titles', 'readwrite', s => s.clear());
      await tx('images', 'readwrite', s => s.clear());
      urlCache.clear();
    }
  };
})();
