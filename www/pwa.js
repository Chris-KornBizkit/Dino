'use strict';
/* 웹 설치형(PWA)일 때만 오프라인 캐시를 켠다. 앱(Capacitor)에서는 필요 없다 */
if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.Capacitor) navigator.serviceWorker.register('sw.js').catch(e => console.warn('[pwa]', e));
