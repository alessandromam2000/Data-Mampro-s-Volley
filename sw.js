/* Data Mampro's Volley - aggiornamenti e uso offline.
   Con internet si apre SEMPRE l'ultima versione; la copia salvata serve solo se la rete manca o non risponde entro ATTESA.
   Il resto (motore, icone, font) parte dalla copia salvata e si aggiorna in sottofondo. */
var CACHE = 'mv-portale-v1', ATTESA = 8000;
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); })
    .then(function () { return caches.open(CACHE); }).then(function (c) { return c.delete(new URL('./', self.registration.scope).href); })   /* seconda copia, di chi apriva senza index.html */
    .then(function () { return self.clients.claim(); }));
});
/* «cartella/» e «cartella/index.html» sono la stessa pagina: una copia sola */
function chiave(u) { return u.origin + (/\/$/.test(u.pathname) ? u.pathname + 'index.html' : u.pathname); }
self.addEventListener('fetch', function (e) {
  var r = e.request; if (r.method !== 'GET') return;
  var u = new URL(r.url), nostro = u.origin === location.origin;
  if (!nostro && !/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return;
  var pagina = nostro && (r.mode === 'navigate' || /(\/|\.html)$/.test(u.pathname)), k = pagina ? chiave(u) : r, salvata = null;
  /* no-cache = chiede sempre al sito se c'e' una versione nuova (se e' la stessa non la riscarica) */
  var rete = (nostro ? fetch(pagina ? k : r.url, { cache: 'no-cache' }) : fetch(r)).then(function (res) {
    if (res && (res.ok || res.type === 'opaque')) { var cp = res.clone(); salvata = caches.open(CACHE).then(function (c) { return c.put(k, cp); }).catch(function () {}); }
    return res;
  });
  /* il salvataggio finisce anche se il programma viene chiuso subito */
  e.waitUntil(rete.then(function () { return salvata; }, function () {}));
  e.respondWith(caches.open(CACHE).then(function (c) { return c.match(k, { ignoreSearch: true }); }).then(function (hit) {
    if (!hit) return rete;
    if (!pagina) return hit;
    return new Promise(function (ok) {
      var t = setTimeout(function () { ok(hit); }, ATTESA);
      rete.then(function (res) { clearTimeout(t); ok(res && res.ok ? res : hit); }, function () { clearTimeout(t); ok(hit); });
    });
  }));
});
