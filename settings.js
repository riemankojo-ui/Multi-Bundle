/* Multi Bundle - Settings tab (deploy + domains). Saved per project on this device. */
(function(){
'use strict';
var $=function(id){return document.getElementById(id)};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function toast(m,t){if(window.showToast)window.showToast(m,t)}

var PROVIDERS={
  vercel:{name:'Vercel',dash:'https://vercel.com/dashboard',
    cmd:function(){return 'vercel --prod'},
    hint:'Connect your GitHub repo once. After that, every push to your production branch deploys by itself.',
    dns:'Open your project in Vercel and find the Domains section. It shows the exact DNS records to add at your domain registrar.'},
  netlify:{name:'Netlify',dash:'https://app.netlify.com',
    cmd:function(s){return 'netlify deploy --prod --dir='+(s.dir||'.')},
    hint:'Link the repo in Netlify and set the publish folder. Pushes to your production branch deploy by themselves.',
    dns:'Open your site in Netlify and find Domain management. Add the domain and follow the DNS records it shows.'},
  github:{name:'GitHub Pages',dash:'https://github.com',
    cmd:function(s){return 'git push origin '+(s.branch||'main')},
    hint:'Pages publishes the branch and folder chosen in the repo settings. Each push updates the live site.',
    dns:'Open the repo settings and find Pages, then set your custom domain. Add the DNS records GitHub lists.'},
  cloudflare:{name:'Cloudflare Pages',dash:'https://dash.cloudflare.com',
    cmd:function(s){return 'wrangler pages deploy '+(s.dir||'.')+' --project-name='+(s.name||'my-site')},
    hint:'Connect the repo in Pages and set the build output folder. Each push to your production branch deploys.',
    dns:'Open your Pages project in Cloudflare and find Custom domains. Add the domain and follow the steps shown.'}
};

function defaults(){return {provider:'vercel',name:'',repo:'',branch:'main',dir:'.',auto:true,url:'',domains:[]}}
function key(){var id=(typeof currentProjectId!=='undefined'&&currentProjectId)?currentProjectId:'global';return 'mb_deploy_'+id}
function load(){
  var s=defaults();
  try{var o=JSON.parse(localStorage.getItem(key())||'null');if(o&&typeof o==='object'){for(var k in o)s[k]=o[k]}}catch(e){}
  if(!Array.isArray(s.domains))s.domains=[];
  return s;
}
function save(s){s.t=Date.now();try{localStorage.setItem(key(),JSON.stringify(s))}catch(e){}mirror(s)}
function mirror(s){
  var id=(typeof currentProjectId!=='undefined')?currentProjectId:null;
  if(!id||typeof dbGetAll!=='function'||typeof dbSetAll!=='function')return;
  dbGetAll().then(function(all){
    var p=all.find(function(x){return x.id===id});if(!p)return;
    var j=s?JSON.stringify(s):'null';
    if(JSON.stringify(p.deploy||null)===j)return;
    p.deploy=s?JSON.parse(j):null;
    return dbSetAll(all);
  }).catch(function(){});
}
function hydrate(){
  var id=(typeof currentProjectId!=='undefined')?currentProjectId:null;
  if(!id||typeof dbGetAll!=='function')return;
  dbGetAll().then(function(all){
    var p=all.find(function(x){return x.id===id});if(!p)return;
    var raw=null;try{raw=localStorage.getItem(key())}catch(e){}
    if(!p.deploy){if(raw){try{mirror(JSON.parse(raw))}catch(e){}}return}
    var lt=0;try{var lo=JSON.parse(raw||'null');lt=(lo&&lo.t)||0}catch(e){}
    if(raw&&(p.deploy.t||0)<=lt)return;
    try{localStorage.setItem(key(),JSON.stringify(p.deploy))}catch(e){}
    renderHome();
    var sp=$('settingsPage');if(sp&&!sp.hidden)render();
  }).catch(function(){});
}
function fullUrl(u){u=(u||'').trim();if(!u)return '';return /^https?:\/\//i.test(u)?u:'https://'+u}
function go(u){if(u)window.open(u,'_blank','noopener')}
function isRepo(r){return /^[\w.-]+\/[\w.-]+$/.test(r||'')}
function dashUrl(s){var P=PROVIDERS[s.provider]||PROVIDERS.vercel;if(s.provider==='github'&&isRepo(s.repo))return 'https://github.com/'+s.repo+'/settings/pages';return P.dash}
function cleanDomain(v){return (v||'').trim().toLowerCase().replace(/^https?:\/\//,'').replace(/\/.*$/,'').replace(/^\.+|\.+$/g,'')}
function askConfirm(msg,title,yes){
  if(typeof window.showConfirm==='function')return window.showConfirm(msg,{title:title,confirmText:yes,cancelText:'Cancel'});
  return Promise.resolve(window.confirm(msg));
}
function copyText(t){
  function fb(){var a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();try{document.execCommand('copy')}catch(e){}document.body.removeChild(a)}
  try{
    if(navigator.clipboard&&window.isSecureContext){
      navigator.clipboard.writeText(t).then(function(){toast('Copied','success')},function(){fb();toast('Copied','success')});
      return;
    }
  }catch(e){}
  fb();toast('Copied','success');
}
function checkDomain(d,dot){
  if(dot)dot.className='st-dot wait';
  var ctl=new AbortController();var timer=setTimeout(function(){ctl.abort()},7000);
  return fetch('https://'+d,{mode:'no-cors',cache:'no-store',signal:ctl.signal}).then(function(){
    clearTimeout(timer);if(dot)dot.className='st-dot ok';return true;
  }).catch(function(){
    clearTimeout(timer);if(dot)dot.className='st-dot bad';return false;
  });
}

function domRow(d,i){
  return '<div class="st-dom" data-i="'+i+'">'+
    '<div class="st-dom-top"><span class="st-dot"></span><span class="st-dom-name">'+esc(d.d)+'</span>'+(d.primary?'<span class="st-badge">Primary</span>':'')+'</div>'+
    '<div class="st-dom-btns">'+
      '<button class="st-mini" data-a="check">Check</button>'+
      '<button class="st-mini" data-a="open">Open</button>'+
      '<button class="st-mini" data-a="copy">Copy</button>'+
      (d.primary?'':'<button class="st-mini" data-a="primary">Make primary</button>')+
      '<button class="st-mini del" data-a="del">Remove</button>'+
    '</div></div>';
}

function linksHtml(s){
  var site=fullUrl(s.url);
  var list=[
    {l:'Open live site',u:site},
    {l:(PROVIDERS[s.provider]||PROVIDERS.vercel).name+' dashboard',u:dashUrl(s)},
    {l:'GitHub repository',u:isRepo(s.repo)?'https://github.com/'+s.repo:''},
    {l:'Test speed (PageSpeed Insights)',u:site?'https://pagespeed.web.dev/analysis?url='+encodeURIComponent(site):''},
    {l:'Google Search Console',u:'https://search.google.com/search-console'}
  ].filter(function(x){return x.u});
  return '<div class="st-head"><div><label class="eyebrow">SHORTCUTS</label><h2>Quick links</h2></div></div>'+
    list.map(function(x){return '<a class="st-link" href="'+esc(x.u)+'" target="_blank" rel="noopener"><span>'+esc(x.l)+'</span><span>\u2197</span></a>'}).join('');
}

function render(){
  var root=$('settingsRoot');if(!root)return;
  var s=load(),P=PROVIDERS[s.provider]||PROVIDERS.vercel;
  var proj=window.__currentProjectName||'No project loaded';
  var chips=Object.keys(PROVIDERS).map(function(k){
    return '<button class="st-chip'+(k===s.provider?' on':'')+'" data-p="'+k+'">'+PROVIDERS[k].name+'</button>';
  }).join('');
  var doms=s.domains.length?s.domains.map(domRow).join(''):'<div class="st-empty">No domains yet. Add your first one above.</div>';

  root.innerHTML=
  '<section class="card hero"><label class="eyebrow">SETTINGS</label><h1>Deploy <span>&amp; Domains</span></h1>'+
    '<p>Keep your hosting details, domains and shortcuts in one place. Saved on this device for each project.</p>'+
    '<span class="pill">'+esc(proj)+'</span></section>'+

  '<section class="card"><div class="st-head"><div><label class="eyebrow">DEPLOYMENT</label><h2>Hosting</h2></div><span class="pill">'+esc(P.name)+'</span></div>'+
    '<div class="st-chips">'+chips+'</div>'+
    '<div class="st-grid">'+
      '<div class="st-field"><label>Site name</label><input id="stName" placeholder="flextune" value="'+esc(s.name)+'" autocomplete="off"></div>'+
      '<div class="st-field"><label>GitHub repo</label><input id="stRepo" placeholder="owner/repo" value="'+esc(s.repo)+'" autocomplete="off" autocapitalize="off"></div>'+
      '<div class="st-field"><label>Branch</label><input id="stBranch" placeholder="main" value="'+esc(s.branch)+'" autocomplete="off" autocapitalize="off"></div>'+
      '<div class="st-field"><label>Publish folder</label><input id="stDir" placeholder="." value="'+esc(s.dir)+'" autocomplete="off" autocapitalize="off"></div>'+
      '<div class="st-field full"><label>Live URL</label><input id="stUrl" placeholder="https://yoursite.com" value="'+esc(s.url)+'" autocomplete="off" autocapitalize="off"></div>'+
    '</div>'+
    '<div class="st-row"><div><b>Auto-deploy on push</b><small>A reminder of how this site is set up</small></div><label class="st-switch"><input type="checkbox" id="stAuto"'+(s.auto?' checked':'')+'><span></span></label></div>'+
    '<div class="st-hint" id="stHint">'+esc(P.hint)+'</div>'+
    '<div class="st-code"><code id="stCmd">'+esc(P.cmd(s))+'</code><button class="st-mini" id="stCopyCmd">Copy</button></div>'+
    '<div class="st-actions"><button class="btn primary" id="stSave">Save</button><button class="btn secondary" id="stOpenSite">Open live site</button><button class="btn secondary" id="stOpenDash">Open dashboard</button></div>'+
  '</section>'+

  '<section class="card"><div class="st-head"><div><label class="eyebrow">DOMAINS</label><h2>Custom domains</h2></div><span class="pill">'+s.domains.length+'</span></div>'+
    '<div class="st-add"><input id="stDomIn" placeholder="example.com" autocomplete="off" autocapitalize="off"><button class="btn primary" id="stDomAdd">Add</button></div>'+
    '<div id="stDomList">'+doms+'</div>'+
    (s.domains.length>1?'<div class="st-actions"><button class="st-mini" id="stCheckAll">Check all domains</button></div>':'')+
    '<div class="st-dns"><b>Connect a domain.</b> Use an A record for the main domain (example.com) and a CNAME record for www. '+esc(P.dns)+' Copy the exact values from there, because they can differ for each project.'+
    '<div class="st-actions"><button class="st-mini" id="stOpenDns">Open '+esc(P.name)+'</button></div></div>'+
  '</section>'+

  '<section class="card" id="stLinks">'+linksHtml(s)+'</section>'+

  '<section class="card"><div class="st-row" style="padding-top:0"><div><b>Reset this project\u2019s settings</b><small>Clears the hosting details and domain list</small></div><button class="st-mini del" id="stReset">Reset</button></div></section>';

  bind(s);
}

function bind(s){
  var root=$('settingsRoot');
  root.querySelectorAll('[data-p]').forEach(function(b){
    b.onclick=function(){s.provider=b.dataset.p;save(s);render()};
  });
  [['stName','name'],['stRepo','repo'],['stBranch','branch'],['stDir','dir'],['stUrl','url']].forEach(function(f){
    var el=$(f[0]);if(!el)return;
    el.oninput=function(){
      s[f[1]]=el.value.trim();save(s);
      var c=$('stCmd');if(c)c.textContent=(PROVIDERS[s.provider]||PROVIDERS.vercel).cmd(s);
      var l=$('stLinks');if(l)l.innerHTML=linksHtml(s);
    };
  });
  $('stAuto').onchange=function(){s.auto=this.checked;save(s)};
  $('stCopyCmd').onclick=function(){copyText($('stCmd').textContent)};
  $('stSave').onclick=function(){save(s);toast('Settings saved','success')};
  $('stOpenSite').onclick=function(){var u=fullUrl(s.url);if(!u){toast('Add your live URL first','error');return}go(u)};
  $('stOpenDash').onclick=function(){go(dashUrl(s))};
  $('stOpenDns').onclick=function(){go(dashUrl(s))};

  function addDomain(){
    var inp=$('stDomIn');var d=cleanDomain(inp.value);
    if(!/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(d)){toast('Enter a domain like example.com','error');return}
    if(s.domains.some(function(x){return x.d===d})){toast('That domain is already in the list','error');return}
    s.domains.push({d:d,primary:!s.domains.length});
    if(!s.url)s.url='https://'+d;
    save(s);render();toast('Added '+d,'success');
  }
  $('stDomAdd').onclick=addDomain;
  $('stDomIn').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();addDomain()}});

  $('stDomList').onclick=function(e){
    var b=e.target.closest('button[data-a]');if(!b)return;
    var row=b.closest('.st-dom');var i=parseInt(row.dataset.i,10);var d=s.domains[i];if(!d)return;
    var a=b.dataset.a;
    if(a==='open')go('https://'+d.d);
    else if(a==='copy')copyText(d.d);
    else if(a==='check'){checkDomain(d.d,row.querySelector('.st-dot')).then(function(ok){toast(ok?d.d+' is reachable':d.d+' is not reachable yet',ok?'success':'error')})}
    else if(a==='primary'){s.domains.forEach(function(x){x.primary=false});d.primary=true;s.url='https://'+d.d;save(s);render()}
    else if(a==='del'){
      askConfirm('Remove '+d.d+' from this list?','Remove domain','Remove').then(function(ok){
        if(!ok)return;
        s.domains.splice(i,1);
        if(s.domains.length&&!s.domains.some(function(x){return x.primary}))s.domains[0].primary=true;
        save(s);render();
      });
    }
  };
  var all=$('stCheckAll');
  if(all)all.onclick=function(){
    var rows=Array.prototype.slice.call(root.querySelectorAll('.st-dom'));
    rows.reduce(function(p,row){
      return p.then(function(){var d=s.domains[parseInt(row.dataset.i,10)];return d?checkDomain(d.d,row.querySelector('.st-dot')):null});
    },Promise.resolve()).then(function(){toast('Check finished')});
  };
  $('stReset').onclick=function(){
    askConfirm('Clear the hosting details and domain list for this project?','Reset settings','Reset').then(function(ok){
      if(!ok)return;
      try{localStorage.removeItem(key())}catch(e){}mirror(null);
      render();toast('Settings reset');
    });
  };
}

function injectCss(){
  if($('stStyle'))return;
  var st=document.createElement('style');st.id='stStyle';
  st.textContent=[
    '#settingsRoot{display:flex;flex-direction:column;gap:0}',
    '#settingsRoot .card,#settingsRoot section{background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;padding:16px 0!important;margin:0!important;border-bottom:1px solid var(--line)!important}',
    '#settingsRoot>:last-child{border-bottom:0!important}',
    '#settingsRoot .st-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px}',
    '#settingsRoot .st-head h2{margin:2px 0 0;font-size:17px}',
    '#homeDomains .st-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px}',
    '#homeDomains .st-head h2{margin:2px 0 0;font-size:17px}',
    '.st-chips{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 14px}',
    '.st-chip{padding:8px 13px;border-radius:999px;border:1px solid #303139;background:#1a1b20;color:#cfd0d8;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;transition:transform .14s ease,background .14s ease}',
    '.st-chip.on{background:#2f3a52;color:#cfe0ff;border-color:#3c4a68}',
    '.st-chip:active,.st-mini:active{transform:scale(.96)}',
    '.st-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
    '.st-field{display:flex;flex-direction:column;gap:5px;min-width:0}',
    '.st-field.full{grid-column:1/-1}',
    '.st-field label{font-size:10px;font-weight:800;letter-spacing:1px;color:var(--muted);text-transform:uppercase}',
    '.st-field input,.st-add input{width:100%;min-width:0;box-sizing:border-box;background:#101115;color:var(--text);border:1px solid var(--line);border-radius:10px;padding:11px 12px;font-size:13px;outline:0;font-family:inherit}',
    '.st-field input:focus,.st-add input:focus{border-color:var(--red)}',
    '.st-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 2px 4px}',
    '.st-row b{font-size:13px}',
    '.st-row small{display:block;color:var(--muted);font-size:11px;margin-top:2px}',
    '.st-switch{position:relative;width:44px;height:26px;flex-shrink:0}',
    '.st-switch input{opacity:0;width:100%;height:100%;position:absolute;margin:0;cursor:pointer;z-index:1}',
    '.st-switch span{position:absolute;inset:0;background:#2a2c34;border-radius:999px;transition:background .18s}',
    '.st-switch span::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .18s}',
    '.st-switch input:checked+span{background:var(--red)}',
    '.st-switch input:checked+span::after{transform:translateX(18px)}',
    '.st-hint{font-size:12px;color:var(--muted);line-height:1.5;margin:10px 0}',
    '.st-code{display:flex;align-items:center;gap:8px;background:#0d0e12;border:1px solid #23242a;border-radius:10px;padding:8px 8px 8px 12px}',
    '.st-code code{flex:1;min-width:0;overflow-x:auto;white-space:nowrap;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;color:#e6e6e8}',
    '.st-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}',
    '.st-mini{background:#20222a;color:#cfd0d8;border:1px solid #303139;border-radius:8px;padding:7px 10px;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit;transition:transform .14s ease,opacity .14s ease}',
    '.st-mini.del{color:#ff8a8a}',
    '.st-add{display:flex;gap:8px;margin:10px 0 12px}',
    '.st-dom{background:#15161a;border:1px solid #25262c;border-radius:12px;padding:11px 12px;margin-bottom:8px}',
    '.st-dom-top{display:flex;align-items:center;gap:8px;min-width:0}',
    '.st-dom-name{font-size:14px;font-weight:700;overflow-wrap:anywhere;min-width:0}',
    '.st-badge{font-size:9px;font-weight:800;letter-spacing:1px;text-transform:uppercase;background:#2f3a52;color:#cfe0ff;border-radius:999px;padding:3px 8px;flex-shrink:0}',
    '.st-dot{width:9px;height:9px;border-radius:50%;background:#4a4b55;flex-shrink:0}',
    '.st-dot.ok{background:#3ddc84}',
    '.st-dot.bad{background:#ff5d6c}',
    '.st-dot.wait{background:#f5b942;border-radius:2px;animation:mb-spin 1s linear infinite}',
    '.st-dom-btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}',
    '.st-empty{color:var(--muted);font-size:12px;text-align:center;padding:16px 0}',
    '.st-dns{font-size:12px;color:var(--muted);line-height:1.55;margin-top:12px;padding:12px;border-radius:10px;background:#101115;border:1px solid #1f2026}',
    '.st-dns b{color:var(--text)}',
    '.st-link{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:13px 4px;border-bottom:1px solid #1f2026;color:var(--text);text-decoration:none;font-size:13px;font-weight:600}',
    '.st-link:last-child{border-bottom:0}',
    '.st-link span:last-child{color:var(--muted)}',
    '.st-link:active{opacity:.7}'
  ].join('\n');
  document.head.appendChild(st);
}

function renderHome(){
  var page=$('homePage');if(!page)return;
  var card=$('homeDomains');
  if(!card){card=document.createElement('section');card.className='card';card.id='homeDomains';page.appendChild(card)}
  var s=load(),P=PROVIDERS[s.provider]||PROVIDERS.vercel;
  var doms=s.domains.length?s.domains.map(domRow).join(''):'<div class="st-empty">No domains yet. Add your first one above.</div>';
  card.innerHTML='<div class="st-head"><div><label class="eyebrow">DOMAINS</label><h2>Custom domains</h2></div><span class="pill">'+s.domains.length+'</span></div>'+
    '<div class="st-add"><input id="hdIn" placeholder="example.com" autocomplete="off" autocapitalize="off"><button class="btn primary" id="hdAdd">Add</button></div>'+
    '<div id="hdList">'+doms+'</div>'+
    (s.domains.length>1?'<div class="st-actions"><button class="st-mini" id="hdAll">Check all domains</button></div>':'')+
    '<div class="st-dns"><b>Connect a domain.</b> Use an A record for the main domain (example.com) and a CNAME record for www. '+esc(P.dns)+' Copy the exact values from there, because they can differ for each project.'+
    '<div class="st-actions"><button class="st-mini" id="hdDns">Open '+esc(P.name)+'</button></div></div>';

  function add(){
    var d=cleanDomain($('hdIn').value);
    if(!/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(d)){toast('Enter a domain like example.com','error');return}
    if(s.domains.some(function(x){return x.d===d})){toast('That domain is already in the list','error');return}
    s.domains.push({d:d,primary:!s.domains.length});
    if(!s.url)s.url='https://'+d;
    save(s);renderHome();toast('Added '+d,'success');
  }
  $('hdAdd').onclick=add;
  $('hdIn').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();add()}});
  $('hdDns').onclick=function(){go(dashUrl(s))};
  $('hdList').onclick=function(e){
    var b=e.target.closest('button[data-a]');if(!b)return;
    var row=b.closest('.st-dom');var i=parseInt(row.dataset.i,10);var d=s.domains[i];if(!d)return;
    var a=b.dataset.a;
    if(a==='open')go('https://'+d.d);
    else if(a==='copy')copyText(d.d);
    else if(a==='check'){checkDomain(d.d,row.querySelector('.st-dot')).then(function(ok){toast(ok?d.d+' is reachable':d.d+' is not reachable yet',ok?'success':'error')})}
    else if(a==='primary'){s.domains.forEach(function(x){x.primary=false});d.primary=true;s.url='https://'+d.d;save(s);renderHome()}
    else if(a==='del'){
      askConfirm('Remove '+d.d+' from this list?','Remove domain','Remove').then(function(ok){
        if(!ok)return;
        s.domains.splice(i,1);
        if(s.domains.length&&!s.domains.some(function(x){return x.primary}))s.domains[0].primary=true;
        save(s);renderHome();
      });
    }
  };
  var all=$('hdAll');
  if(all)all.onclick=function(){
    var rows=Array.prototype.slice.call(card.querySelectorAll('.st-dom'));
    rows.reduce(function(p,row){
      return p.then(function(){var d=s.domains[parseInt(row.dataset.i,10)];return d?checkDomain(d.d,row.querySelector('.st-dot')):null});
    },Promise.resolve()).then(function(){toast('Check finished')});
  };
}
/* ---- Recent card extra rows: Add Domain, Main logs, Recent edits ---- */
var __rr={k:'',t:0,v:0,n:0};
function rrAgo(ts){var s=Math.max(1,Math.round((Date.now()-ts)/1000));if(s<60)return s+'s ago';var m=Math.round(s/60);if(m<60)return m+' min ago';var h=Math.round(m/60);if(h<24)return h+' hr ago';var d=Math.round(h/24);return d+' day'+(d===1?'':'s')+' ago'}
async function rrCommitTime(repo,branch){
  var k=repo+'@'+branch;
  if(__rr.k===k&&Date.now()-__rr.t<300000)return __rr.v||0;
  __rr.k=k;__rr.t=Date.now();__rr.v=0;
  try{
    if(typeof ghFetch!=='function')return 0;
    var r=await ghFetch('https://api.github.com/repos/'+repo+'/commits?sha='+encodeURIComponent(branch||'main')+'&per_page=1');
    if(r.ok){var l=await r.json();var c=l[0]&&l[0].commit;var d=c&&((c.committer&&c.committer.date)||(c.author&&c.author.date));if(d)__rr.v=new Date(d).getTime()}
  }catch(e){}
  return __rr.v||0;
}
function rrHost(id,s,rec,live){
  var raw=null;try{raw=JSON.parse(localStorage.getItem('mb_deploy_'+id)||'null')}catch(e){}
  var saved=raw&&raw.provider||'';
  var vname='';try{vname=localStorage.getItem('mb_vercel_proj_'+id)||''}catch(e){}
  var hasVj=false;try{hasVj=files.some(function(f){return (f.path||'')==='vercel.json'})}catch(e){}
  var repo=(rec&&rec.githubRepo)||(isRepo(s.repo)?s.repo:'');
  var urls=(live||'')+' '+(s.url||'');
  if(vname||saved==='vercel'||hasVj||/vercel\.app/i.test(urls)){
    var prof=null;try{prof=JSON.parse(localStorage.getItem('mb_vercel_prof')||'null')}catch(e){}
    var nm=vname||s.name||'';
    var u=(prof&&prof.username&&nm)?'https://vercel.com/'+encodeURIComponent(prof.username)+'/'+encodeURIComponent(nm)+'/logs':'https://vercel.com/dashboard';
    return {name:'Vercel',url:u};
  }
  if(repo||saved==='github'||/github\.io/i.test(urls)){
    return {name:'GitHub',url:repo?'https://github.com/'+repo+'/actions':'https://github.com'};
  }
  if(saved&&PROVIDERS[saved])return {name:PROVIDERS[saved].name,url:PROVIDERS[saved].dash};
  return {name:'',url:''};
}
async function recentRows(){
  try{recentAnalysis()}catch(e){}var box=$('recentBox4');if(!box){var b3=$('recentBox3');if(b3&&b3.parentNode){box=document.createElement('div');box.id='recentBox4';box.className='rc-part';box.hidden=true;b3.parentNode.insertBefore(box,b3.nextSibling)}}if(!box)return;
  var id=null,has=false;
  try{id=(typeof currentProjectId!=='undefined')?currentProjectId:null;has=!!(id&&files&&files.length)}catch(e){}
  if(!has){var __ak2='';try{__ak2=localStorage.getItem('mb_active_project')||''}catch(e){}if(__ak2&&box.firstChild&&!box.hidden)return;box.hidden=true;box.textContent='';recentAnalysis();return}
recentAnalysis();
  var tk=++__rr.n;
  var s=load();
  var rec=null;try{rec=(await dbGetAll()).find(function(p){return p.id===id})}catch(e){}
  var a=$('homeLive');var live=(a&&!a.hidden&&a.href)?a.href:'';
  var host=rrHost(id,s,rec,live);
  var t=0;try{t=parseInt(localStorage.getItem('mb_lastdeploy_'+id)||'0',10)||0}catch(e){}
  if(!t&&rec&&rec.githubRepo)t=await rrCommitTime(rec.githubRepo,rec.githubBranch||'main');
  if(tk!==__rr.n)return;
  var prim=s.domains.filter(function(x){return x.primary})[0];
  var domSub=s.domains.length?(prim?prim.d:s.domains[0].d)+(s.domains.length>1?' +'+(s.domains.length-1):''):'No domain yet';
  var plus='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
  var ext='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14L21 3"/></svg>';
  function row(rid,label,sub,right){return '<button type="button" class="rr-row" id="'+rid+'"><span class="rr-l"><b>'+label+'</b><small>'+esc(sub)+'</small></span><span class="rr-r">'+right+'</span></button>'}
  box.innerHTML=
    row('rrDom','Add Domain',domSub,plus)+
    row('rrLogs','Main logs',host.name?host.name+' logs':'Connect Vercel or GitHub',host.name?ext:'')+
    row('rrEdit','Recent edits',t?'Last deployed':'No deploy yet',t?esc(rrAgo(t)):'');
  box.hidden=false;
  $('rrDom').onclick=async function(){
    var v=(typeof window.showPrompt==='function')?await window.showPrompt('Add domain','',{placeholder:'example.com',message:'Type your domain. Then add the DNS records at your registrar.',confirmText:'Add'}):window.prompt('Domain');
    if(v==null)return;
    var d=cleanDomain(v);
    if(!/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(d)){toast('Enter a domain like example.com','error');return}
    var s2=load();
    if(s2.domains.some(function(x){return x.d===d})){toast('That domain is already in the list','error');return}
    s2.domains.push({d:d,primary:!s2.domains.length});
    if(!s2.url)s2.url='https://'+d;
    save(s2);renderHome();recentRows();toast('Added '+d,'success');
  };
  $('rrLogs').onclick=function(){if(!host.url){toast('Connect Vercel or GitHub first','error');return}go(host.url)};
  $('rrEdit').onclick=function(){toast(t?'Last deployed '+new Date(t).toLocaleString():'No deploy yet')};
  try{localStorage.setItem('mb_rr_snap',JSON.stringify({id:localStorage.getItem('mb_active_project')||'',h:box.innerHTML}))}catch(e){}
}
/* ---- Analysis row ---- */
var __an={sig:'',open:false,res:null};
function anSize(n){return n<1024?n+' B':n<1048576?(n/1024).toFixed(0)+' KB':(n/1048576).toFixed(1)+' MB'}
function anScan(fl){
  var iss=[],pages=[],heavy=[],bigtxt=[],has={};
  fl.forEach(function(f){
    var p=f.path||'',e=(p.split('.').pop()||'').toLowerCase(),sz=f.size||(f.text?f.text.length:0)||0;
    has[p.toLowerCase()]=1;
    if(/^(png|jpe?g|gif|webp|avif|bmp)$/.test(e)){if(sz>307200)heavy.push({p:p,s:sz})}
    else if(/^(js|mjs|css|html|htm|json)$/.test(e)&&sz>512000)bigtxt.push({p:p,s:sz});
    if((e==='html'||e==='htm')&&typeof f.text==='string')pages.push(f);
  });
  var root=pages.find(function(f){return /^index\.html?$/i.test(f.path)})||null;
  if(pages.length&&!root)iss.push('No index.html in the project root, so the site may not open on its own.');
  var pg=root||pages[0];
  if(pg){
    var t=pg.text,n=pg.path;
    if(!/<title[^>]*>\s*[^<\s]/i.test(t))iss.push(n+' has no page title.');
    if(!/<meta[^>]+name=["']viewport["']/i.test(t))iss.push(n+' has no viewport tag, so it may look tiny on phones.');
    if(!/<meta[^>]+name=["']description["']/i.test(t))iss.push(n+' has no meta description for search results.');
    if(!/<link[^>]+rel=["'][^"']*icon/i.test(t)&&!has['favicon.ico'])iss.push('No favicon found.');
  }
  if(heavy.length){heavy.sort(function(a,b){return b.s-a.s});iss.push(heavy.length+' image'+(heavy.length===1?'':'s')+' over 300 KB (largest: '+heavy[0].p.split('/').pop()+', '+anSize(heavy[0].s)+'). Compress to load faster.')}
  if(bigtxt.length){bigtxt.sort(function(a,b){return b.s-a.s});iss.push(bigtxt[0].p+' is '+anSize(bigtxt[0].s)+'. Consider splitting it.')}
  var miss=[];
  pages.slice(0,60).forEach(function(f){
    var re=/(?:src|href)=["']([^"'#?][^"']*)["']/gi,m;
    while((m=re.exec(f.text))){
      var r=m[1].trim();
      if(/^(data:|blob:|https?:|\/\/|#|mailto:|tel:|javascript:)/i.test(r)||/[+{}$<\s]/.test(r)||!/\.[a-z0-9]{2,5}(?:[?#].*)?$/i.test(r))continue;
      var ok=true;try{ok=!!relative(f.path,r)}catch(e){}
      if(!ok&&miss.indexOf(r)<0)miss.push(r);
    }
  });
  if(miss.length)iss.push(miss.length+' linked file'+(miss.length===1?'':'s')+' not found in the project: '+miss.slice(0,3).join(', ')+(miss.length>3?'\u2026':'')+'.');
  return {issues:iss};
}
function anPaint(box,fl,total){
  var r=__an.res;
  var sub=fl.length?fl.length+' files \u00b7 '+anSize(total):'Open a project to scan it';
  var right=!fl.length?'':(r?(r.issues.length?r.issues.length+' to fix':'All good'):'Scan');
  var chev='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transition:transform .2s;transform:rotate('+(__an.open?90:0)+'deg)"><polyline points="9 18 15 12 9 6"/></svg>';
  var list='';
  if(r&&__an.open){
    list='<div class="an-list">'+(r.issues.length?r.issues.map(function(x){return '<div class="an-it"><i style="color:#ff8a93">!</i><span>'+esc(x)+'</span></div>'}).join(''):'<div class="an-it"><i style="color:#5ed69a">\u2713</i><span>Nothing to fix. The basics look good.</span></div>')+'</div>';
  }
  box.innerHTML='<button type="button" class="rr-row an-compact" id="anRow" title="'+esc(sub)+'"><span class="rr-l"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg><b>Analysis</b></span><span class="rr-r">'+right+(fl.length?chev:'')+'</span></button>'+list;
  if(fl.length&&!__an.open){try{localStorage.setItem('mb_an_snap',JSON.stringify({id:localStorage.getItem('mb_active_project')||'',h:box.innerHTML}))}catch(e){}}
  $('anRow').onclick=function(){
    if(!fl.length){toast('Open a project first');return}
    if(!__an.res)__an.res=anScan(fl);
    __an.open=!__an.open;
    anPaint(box,fl,total);
  };
}
function recentAnalysis(){
  var box=$('recentBox3');if(!box)return;
  var fl=[],id='';
  try{fl=files||[];id=(typeof currentProjectId!=='undefined'&&currentProjectId)||''}catch(e){}
  var total=0;fl.forEach(function(f){total+=f.size||(f.text?f.text.length:0)||0});
  var sig=id+'|'+fl.length+'|'+total;
  if(!fl.length){var __ak3='';try{__ak3=localStorage.getItem('mb_active_project')||''}catch(e){}if(__ak3&&box.querySelector('.rr-row'))return}
  if(__an.sig===sig&&box.querySelector('.rr-row'))return;
  __an.sig=sig;__an.open=false;__an.res=null;
  anPaint(box,fl,total);
}
window.mbRecentRows=recentRows;
/* nav loading bar lives in loadbar.js */
(function(){var st=document.createElement('style');st.textContent='.mbRp{position:fixed;overflow:hidden;pointer-events:none;z-index:2147482000;transition:opacity .14s ease-out}.mbRp.out{opacity:0}.mbRp i{position:absolute;left:0;top:0;will-change:transform}.mbRp b{display:block;width:100%;height:100%;border-radius:50%;background:rgba(79,140,255,.33);transform:scale(0);transition:transform .12s cubic-bezier(.1,.7,.3,1)}';document.head.appendChild(st);var cur=null;function move(q,e){q.i.style.transform='translate3d('+(e.clientX-q.r.left-q.rad)+'px,'+(e.clientY-q.r.top-q.rad)+'px,0)'}function begin(el,e){var r=el.getBoundingClientRect();if(r.height>140||r.width<8)return null;var w=document.createElement('div');w.className='mbRp';w.style.cssText='left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px;border-radius:'+getComputedStyle(el).borderRadius;var rad=Math.sqrt(r.width*r.width+r.height*r.height),i=document.createElement('i'),b=document.createElement('b');i.style.width=i.style.height=(rad*2)+'px';i.appendChild(b);w.appendChild(i);document.body.appendChild(w);var q={w:w,i:i,b:b,r:r,rad:rad,x:e.clientX,y:e.clientY};move(q,e);void b.offsetWidth;b.style.transform='scale(1)';return q}function kill(){var q=cur;cur=null;if(q)q.w.remove()}function finish(){var q=cur;cur=null;if(!q)return;q.w.classList.add('out');setTimeout(function(){q.w.remove()},170)}var p=null;document.addEventListener('pointerdown',function(e){kill();p=null;if(e.isPrimary===false)return;var el=e.target.closest&&e.target.closest('button,a[data-tab],.bottom span,.pill,.pc-btn,.rr-row,[role=button]');if(!el||el.disabled||el.closest('textarea,input'))return;p={el:el,x:e.clientX,y:e.clientY,t:Date.now()}},true);document.addEventListener('pointermove',function(e){if(p&&(Math.abs(e.clientX-p.x)>6||Math.abs(e.clientY-p.y)>6))p=null},true);document.addEventListener('pointerup',function(){var q=p;p=null;if(q&&Date.now()-q.t<300){cur=begin(q.el,{clientX:q.x,clientY:q.y});if(cur)setTimeout(finish,120)}},true);document.addEventListener('pointercancel',function(){p=null;kill()},true);document.addEventListener('scroll',function(){p=null;kill()},true)})();
renderHome();recentRows();setTimeout(function(){renderHome();hydrate();recentRows()},1200);setInterval(recentRows,60000);

injectCss();

var origShow=window.showTab;
window.showTab=function(name){
  if(typeof origShow==='function')origShow(name);
  var sp=$('settingsPage');if(sp)sp.hidden=(name!=='settings');
  if(name==='settings')render();
  if(name==='home')renderHome();
  if(name==='home'||name==='settings')hydrate();
};
document.addEventListener('click',function(e){
        var el=e.target.closest&&e.target.closest('[data-tab]');if(!el)return;if(!el.__mbGo&&el.matches('.bottom [data-tab],.drawer-nav a'))return; if (!el.__mbGo && el.matches('.bottom [data-tab],.drawer-nav a')) return;
  var name=el.dataset.tab;var sp=$('settingsPage');if(!sp)return;
  if(name==='settings')window.showTab('settings');else sp.hidden=true;
},true);

try{var nav=JSON.parse(localStorage.getItem('mb_nav')||'null');if(nav&&nav.tab==='settings')window.showTab('settings')}catch(e){}
})();
