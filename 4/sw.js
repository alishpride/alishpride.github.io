// Демо: если документ заменён в /demo-editor, постоянная ссылка /files/<файл>.pdf
// в этом браузере отдаёт заменённый файл из IndexedDB. Остальные запросы не трогаем.
// Сборка может лежать не в корне (вариант альбома: /3/), поэтому папка файлов — от места воркера.
const FILES = new URL('files/', self.registration.scope).pathname;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

function readOverride(file) {
  return new Promise((resolve) => {
    const r = indexedDB.open('sadik-demo-v3', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('overrides', { keyPath: 'slug' });
    r.onerror = () => resolve(null);
    r.onsuccess = () => {
      const db = r.result;
      try {
        const req = db.transaction('overrides').objectStore('overrides').getAll();
        req.onsuccess = () => { db.close(); resolve((req.result || []).find((o) => o.file === file && o.blob) || null); };
        req.onerror = () => { db.close(); resolve(null); };
      } catch { db.close(); resolve(null); }
    };
  });
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(FILES)) return;
  const file = decodeURIComponent(url.pathname.slice(FILES.length));
  e.respondWith(
    readOverride(file).then((o) =>
      o
        ? new Response(o.blob, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="${file}"`, 'Cache-Control': 'no-store' } })
        : fetch(e.request)
    )
  );
});
