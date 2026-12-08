/* Multi Bundle live server */
var C='mb-live',P='/__live/';
var CATCH='(function(){if(window.__mbc)return;window.__mbc=1;var ID=Date.now(),n=0;function send(o){if(n>=8)return;n++;o.type="mb-err";o.id=ID;try{parent.postMessage(o,"*")}catch(x){}}window.addEventListener("error",function(e){var t=e.target;if(t&&t!==window&&(t.src||t.href)){send({kind:"load",tag:t.tagName,url:String(t.src||t.href)});return}send({kind:"js",msg:e.message||"Script error",line:e.lineno||0,col:e.colno||0,file:e.filename||""})},true);window.addEventListener("unhandledrejection",function(e){var r=e.reason;send({kind:"promise",msg:(r&&r.message)||String(r),line:0,col:0})});window.addEventListener("load",function(){try{parent.postMessage({type:"mb-err",id:ID,kind:"ok"},"*")}catch(x){}setTimeout(function(){var b=document.body;if(!b)return;if(!(b.innerText||"").replace(/\\s+/g,"")&&!b.querySelector("img,canvas,svg,video,iframe,input,button,textarea,select"))send({kind:"blank"})},1200)})})();';
self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',function(e){
  var r=e.request;
  if(r.method!=='GET'&&r.method!=='HEAD')return;
  var u=new URL(r.url);
  if(u.origin!==location.origin)return;
  if(u.pathname.indexOf(P)!==0){if((r.referrer||'').indexOf(location.origin+P)===0)e.respondWith(Response.redirect(location.origin+P+u.pathname.slice(1)+u.search,302));return}e.respondWith(serve(r,u));
});
async function find(c,p){
  var list=[p];
  if(/\/$/.test(p))list=[p+'index.html'];
  else if(!/\.[a-z0-9]+$/i.test(p))list=[p,p+'.html',p+'/index.html'];
  for(var i=0;i<list.length;i++){var m=await c.match(list[i]);if(m)return m}
  return null;
}
async function serve(r,u){
  var c=await caches.open(C),p=u.pathname;
  if(p.indexOf(P)!==0)p=P+p.replace(/^\//,'');
  var hit=await find(c,p);
  if(!hit&&r.mode==='navigate'&&!/\.[a-z0-9]+$/i.test(p))hit=await find(c,P+'index.html');
  if(!hit&&r.mode!=='navigate'){var bm=await c.match('/__live-base');if(bm){var base=(await bm.text()).replace(/\/$/,'');try{return await fetch(base+'/'+p.slice(P.length),{mode:r.mode==='cors'?'cors':'no-cors'})}catch(err){}}} if(!hit)return new Response('404 Not found: '+p.slice(P.length-1),{status:404,headers:{'Content-Type':'text/plain'}});
  var rg=r.headers.get('range'),m=rg&&/bytes=(\d*)-(\d*)/.exec(rg);
  if(m){
    var b=await hit.blob(),s,en;
    if(m[1]===''&&m[2]!==''){s=Math.max(0,b.size-(+m[2]));en=b.size-1}
    else{s=+m[1]||0;en=m[2]?Math.min(+m[2],b.size-1):b.size-1}
    return new Response(b.slice(s,en+1),{status:206,headers:{'Content-Type':b.type||'application/octet-stream','Content-Range':'bytes '+s+'-'+en+'/'+b.size,'Content-Length':String(en-s+1),'Accept-Ranges':'bytes'}});
  }
  if(/text\/html/i.test(hit.headers.get('Content-Type')||'')){
    var t=await hit.clone().text(),inj='<script>'+CATCH+'<\/script>',d=t;
    d=t.replace(/<head[^>]*>/i,function(m){return m+inj});
    if(d===t)d=t.replace(/<html[^>]*>/i,function(m){return m+inj});
    if(d===t)d=t.replace(/<!doctype[^>]*>/i,function(m){return m+inj});
    if(d===t)d=inj+t;
    return new Response(d,{status:hit.status,headers:{'Content-Type':'text/html'}});
  }
  return hit;
}