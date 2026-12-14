// 오프라인 지원: 한 번 열어 두면 인터넷이 끊겨도 일정이 열린다.
// 페이지(index.html)는 '네트워크 먼저' — 연결되면 항상 최신, 끊기면(또는 4초 넘게 느리면) 저장본.
// 아이콘·CSV·바우처 PDF 같은 파일과 글꼴은 '저장본 먼저'.
// 아이콘·CSV·PDF를 바꾸면 CACHE 이름의 숫자를 올린다.
// PDF는 설치할 때 미리 저장 (목록은 tools/build_maps.mjs 의 DOCS 가 아래 DOCS 구간에 씀). 하나가 실패해도 설치는 계속.
const CACHE = 'honeymoon-v8';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './data/honeymoon_places.csv',
];
// DOCS
const DOCS = [
  './doc-img/adria-1.webp',
  './doc-img/oldinn-1.webp',
  './doc-img/leonardo-1.webp',
  './doc-img/nemzeti-1.webp',
  './doc-img/nemzeti-2.webp',
  './doc-img/shuttle-1.webp',
  './doc-img/shuttle-2.webp',
  './doc-img/shuttle-3.webp',
  './doc-img/shuttle-4.webp',
  './doc-img/westbahn-1.webp',
  './doc-img/westbahn-2.webp',
  './doc-img/oebb-1.webp',
  './doc-img/oebb-2.webp',
  './doc-img/oebb-3.webp',
  './doc-img/oebb-4.webp',
  './doc-img/oebb-5.webp',
  './doc-img/rjx-1.webp',
  './doc-img/rjx-2.webp',
  './doc-img/rjx-3.webp',
  './doc-img/bath-1.webp',
  './doc-img/bath-2.webp',
  './doc-img/ins_en-1.webp',
  './doc-img/ins_en-2.webp',
  './doc-img/ins_ko-1.webp',
  './doc-img/ins_ko-2.webp',
  './doc-img/ins_sum-1.webp',
  './doc-img/ins_sum-2.webp',
  './doc-img/ins_sum-3.webp',
  './doc-img/ins_sum-4.webp',
];
// /DOCS

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(CORE).then(() => Promise.allSettled(DOCS.map((u) => c.add(u)))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function pageFirst(req) {
  const cache = await caches.open(CACHE);
  const cached = () => cache.match(req, { ignoreSearch: true }).then((r) => r || cache.match('./index.html'));
  const net = fetch(req).then((res) => {
    if (res.ok) cache.put('./index.html', res.clone());
    return res;
  });
  net.catch(() => {});  // 저장본이 먼저 나간 뒤 네트워크가 실패해도 조용히
  const slow = new Promise((resolve) => setTimeout(resolve, 4000)).then(cached);
  try {
    const res = await Promise.race([net, slow]);
    return res || (await net);
  } catch (err) {
    const r = await cached();
    if (r) return r;
    throw err;
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req, { ignoreSearch: true });
  const update = fetch(req).then((res) => {
    if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
    return res;
  }).catch(() => hit);
  return hit || update;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // PDF를 새 창으로 열 때도 navigate 요청이라, 페이지 저장본(index.html)을 덮어쓰지 않게 따로 처리
  if (req.mode === 'navigate' && !/\.pdf$/i.test(url.pathname)) { e.respondWith(pageFirst(req)); return; }
  if (url.origin === self.location.origin || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(cacheFirst(req));
  }
  // 구글맵 등 외부 링크는 그대로 둔다
});
