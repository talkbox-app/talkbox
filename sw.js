// 화면 파일만 저장해 두고(빨리 열리게), 데이터는 항상 서버에서 새로 받습니다.
// 주간생산계획 사진도 「sotong8-prod」 칸에 최근 6장만 보관해요.
// v19.2: 식사메뉴 사진은 앱이 따로 「sotong8-meal」 칸에 최근 6장만 보관해요(오프라인에서 보기용). 업데이트 때 지우지 않아요.
var V='sotong8-v32',MEAL='sotong8-meal',PROD='sotong8-prod',DISTC='sotong8-dist',SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
// 새 버전은 바로 바꾸지 않고 기다려요. 앱이 가운데 「새 버전으로 업데이트할까요?」 팝업을 보여 주고, 「지금 업데이트」를 누르면 'skip'을 보내요.
// (예전 방식 v11 이하에서 넘어올 때만 한 번 바로 바꿔요: 예전 화면은 이 신호를 모르기 때문)
self.addEventListener('install',function(e){e.waitUntil(caches.open(V).then(function(c){return c.addAll(SHELL)}).then(function(){return caches.keys()}).then(function(ks){if(ks.some(function(k){return /^sotong8-v([0-9]|1[01])$/.test(k)}))return self.skipWaiting()}))});
self.addEventListener('message',function(e){if(e.data==='skip'||(e.data&&e.data.type==='SKIP_WAITING'))self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==V&&k!==MEAL&&k!==PROD&&k!==DISTC}).map(function(k){return caches.delete(k)}))}));self.clients.claim()});
self.addEventListener('fetch',function(e){var u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  var nav=e.request.mode==='navigate';
  // v31: ?d=1 같은 선거구 주소도 오프라인이면 저장해 둔 같은 화면(index.html)을 보여 줘요 (화면은 하나, 선거구는 주소로만 구분)
  e.respondWith(fetch(e.request).then(function(r){if(r&&r.ok&&!u.search){var c=r.clone();caches.open(V).then(function(x){x.put(e.request,c)})}else if(r&&r.ok&&nav){var c2=r.clone();caches.open(V).then(function(x){x.put('./index.html',c2)})}return r}).catch(function(){return caches.match(e.request,{ignoreSearch:nav}).then(function(m){return m||(nav?caches.match('./index.html').then(function(x){return x||caches.match('./')}):m)})}))});
// 새 소식 알림: 서버는 내용 없는 신호만 보내요. 휴대폰은 늘 같은 문구만 띄워요 (글 내용은 알림에 안 나감)
// v28: 종류별 문구. 서버는 여전히 내용 없는 신호만 보내고, 휴대폰이 서버에 「마지막 알림 종류」 한 단어만 물어봐요 (내용·시각 없음).
// 주소는 index.html의 window.SOTONG_API와 같은 배포 주소예요.
var API_URL='https://sotong8.sotong8.workers.dev/';
// v31: 이 휴대폰에서 마지막으로 연 선거구 번호 (앱이 「sotong8-dist」 칸에 적어 둠). 없으면 8선거구
function dist_(){return caches.open(DISTC).then(function(c){return c.match('./__dist')}).then(function(r){return r?r.text():'8'}).then(function(d){return /^[a-z0-9_-]{1,12}$/.test(d)?d:'8'},function(){return '8'})}
function apiFor_(d){return d==='8'?API_URL:API_URL+'?d='+encodeURIComponent(d)}
var PUSH_BODY={news:'새 소식이 올라왔어요',issue:'새 안건이 올라왔어요 · 의견을 남겨 보세요',prod:'주간생산계획이 올라왔어요',meal:'이번 주 식사메뉴가 올라왔어요',event:'새 일정이 올라왔어요'};
var PUSH_FALLBACK='소통창구에 새 소식이 올라왔어요',PUSH_WAIT=2500;
function pushAsk_(url,opt,ac){opt.redirect='follow';opt.cache='no-store';if(ac)opt.signal=ac.signal;
  return fetch(url,opt).then(function(r){if(!r.ok)throw new Error('bad');return r.json()}).then(function(j){var k=j&&typeof j.kind==='string'?j.kind:(j&&j.data&&typeof j.data.kind==='string'?j.data.kind:'');return PUSH_BODY[k]?k:''})}
function pushKind_(d){var API=apiFor_(d||'8'),ac=typeof AbortController!=='undefined'?new AbortController():null,done=false;
  var work=pushAsk_(API+(API.indexOf('?')<0?'?':'&')+'fn=pushKind',{method:'GET'},ac).catch(function(){if(done)return '';return pushAsk_(API,{method:'POST',body:JSON.stringify({fn:'pushKind',args:[]})},ac)}).catch(function(){return ''});
  var late=new Promise(function(res){setTimeout(function(){done=true;if(ac)try{ac.abort()}catch(e){}res('')},PUSH_WAIT)});
  return Promise.race([work,late]).then(function(k){done=true;return k||''},function(){return ''})}
self.addEventListener('push',function(e){e.waitUntil(dist_().then(pushKind_).then(function(kind){
  return self.registration.showNotification('소통창구',{body:kind?PUSH_BODY[kind]:PUSH_FALLBACK,icon:'./icon-192.png',badge:'./icon-192.png',tag:'sotong8-'+(kind||'news'),renotify:true})}))});
self.addEventListener('notificationclick',function(e){e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(l){for(var i=0;i<l.length;i++){if(l[i].url.indexOf(self.registration.scope)===0&&'focus' in l[i])return l[i].focus()}return dist_().then(function(d){return self.clients.openWindow(d==='8'?'./':'./?d='+encodeURIComponent(d))})}))});
