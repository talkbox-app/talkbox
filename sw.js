// 예전 주소의 서비스워커를 정리하고, 저장해 둔 화면 대신 새 주소 안내(index.html)가 보이게 해요.
var RV='sotong8-v33-redirect'; // 예전 sotong8-v32 보다 새 버전: 바이트가 달라 바로 새 서비스워커로 바뀌어요
var KEEP=['sotong8-meal','sotong8-prod','sotong8-dist'];
self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return KEEP.indexOf(k)<0}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){var u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;if(e.request.mode==='navigate'){e.respondWith(fetch('./index.html',{cache:'no-store'}))}});
