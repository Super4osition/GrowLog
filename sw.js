// Grow Log를 인터넷 없이도 열리게 함 — 앱 파일만 기기에 보관 (기록·사진·구글 드라이브는 건드리지 않음)
// 화면(index.html): 늘 웹의 새것을 먼저 받고, 못 받거나 3초 넘게 걸리면 보관해 둔 것으로 엶
// vendor/ 등: 보관해 둔 것을 먼저 씀 (파일 이름에 버전이 있음). 파일을 바꾸거나 더하면 CACHE 숫자를 올릴 것
const CACHE = 'growlog-1', PAGE = './', FILES = [PAGE, 'vendor/tailwind-3.4.17.js', 'favicon.svg', 'favicon.png'];
const url = f => new URL(f, self.registration.scope).href;

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(url(f), { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('growlog-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const r = e.request, at = r.url.split(/[?#]/)[0];
  if (r.method !== 'GET') return;
  if (r.mode === 'navigate' && (at === url(PAGE) || at === url('index.html'))) {
    const fresh = fetch(url(PAGE), { cache: 'no-cache' }).then(async res => {
      if (res.ok) await (await caches.open(CACHE)).put(url(PAGE), res.clone());
      return res;
    });
    e.waitUntil(fresh.catch(() => {}));
    e.respondWith((async () => {
      const kept = await caches.match(url(PAGE)); if (!kept) return fresh;
      const late = new Promise(ok => setTimeout(ok, 3000));
      const res = await Promise.race([fresh.catch(() => null), late]);
      return res && res.ok ? res : kept;
    })());
  } else if (FILES.slice(1).some(f => url(f) === at)) {
    e.respondWith(caches.match(at).then(x => x || fetch(r)));
  }
});
