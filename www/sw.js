'use strict';
/* 파일을 고쳐 배포할 때마다 버전 숫자를 올린다 */
const V = 'moonfeather-10';
const FILES = ['./', 'index.html', 'css/style.css', 'pwa.js', 'manifest.json', 'icons/icon-192.png', ...['engine', 'textures', 'data', 'models', 'city', 'world', 'audio', 'battle', 'icons', 'ui', 'hq', 'skin', 'trike', 'toon', 'toonman', 'toonworld', 'toonprop', 'toontown', 'room', 'shell', 'main'].map(n => `js/${n}.js`), ...['sfx', 'title', 'village', 'field', 'mount', 'snow', 'b_field', 'b_mount', 'b_snow', 'l_field', 'l_mount', 'l_snow'].map(n => `audio/${n}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))); });
