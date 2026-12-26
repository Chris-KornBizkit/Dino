'use strict';
/* 인터넷이 되면 늘 새 파일을 받고, 끊기면 저장해 둔 파일로 연다. 그래서 올리면 다음에 열 때 바로 새 버전이 나온다.
   버전 숫자는 파일 목록이 바뀌었을 때 올린다 */
const V = 'moonfeather-33';
const FILES = ['./', 'index.html', 'css/style.css', 'pwa.js', 'manifest.json', 'icons/dino-192.png', 'img/title.webp', 'img/title-wide.webp', 'icons/favicon-32.png', 'dino/0.js', 'dino/1.js', 'dino/2.js', 'dino/3.js', 'dino/4.js', 'dino/5.js', 'dino/6.js', 'dino/7.js', 'dino/8.js', 'dino/9.js', 'dino/10.js', 'dino/11.js', 'dino/12.js', 'dino/13.js', 'dino/14.js', 'dino/15.js', 'dino/16.js', 'dino/17.js', 'dino/18.js', 'dino/19.js', 'dino/20.js', 'dino/21.js', 'dino/22.js', 'dino/23.js', 'dino/24.js', 'dino/25.js', 'dino/26.js', 'dino/27.js', 'dino/28.js', 'dino/29.js', 'dino/30.js', 'dino/boy.js', ...['engine', 'textures', 'data', 'models', 'city', 'world', 'audio', 'battle', 'icons', 'ui', 'hq', 'skin', 'trike', 'toon', 'toonman', 'folk', 'toonworld', 'toonprop', 'toontown', 'room', 'story', 'nest', 'box', 'boss', 'cave', 'guide', 'hunt', 'daily', 'shell', 'main'].map(n => `js/${n}.js`), ...['sfx', 'title', 'village', 'field', 'mount', 'snow', 'b_field', 'b_mount', 'b_snow', 'l_field', 'l_mount', 'l_snow', 'cave', 'b_cave', 'l_cave'].map(n => `audio/${n}.js`)];
const fresh = r => fetch(r, { cache: 'no-cache' });
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
/* 같은 주소(github.io)를 쓰는 다른 게임의 캐시는 건드리지 않는다 */
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('moonfeather-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  /* 바뀐 것이 없으면 서버가 내용 없이 답하므로 다시 받는 양은 적다 */
  e.respondWith(fresh(q.mode === 'navigate' ? q.url : q).then(r => { if (r.ok && r.status === 200) { const c = r.clone(); e.waitUntil(caches.open(V).then(o => o.put(q, c)).catch(() => { })); } return r; }).catch(() => caches.open(V).then(o => o.match(q, { ignoreSearch: true })).then(r => r || Response.error())));
});
