(function(){
var css=''
+'.gl{display:flex;flex-direction:column;gap:0}'
+'.gg{border:0;border-bottom:1px solid #25262d;background:none}'
+'.gh{display:flex;align-items:center;gap:10px;padding:9px 10px;cursor:pointer;font:700 13px system-ui,sans-serif;color:#e4e6eb}'
+'.gh .gt{flex:1;min-width:0;overflow-wrap:anywhere}'
+'.gh .gc{color:#6c6e78;font-size:11px}'
+'.gx{flex:none;width:20px;height:20px;border:1.5px solid #5f626d;border-radius:50%;display:grid;place-items:center;font:800 12px system-ui,sans-serif;color:#d9dbe1;line-height:1}'
+'.gx.ok{border-color:#8f939e;color:#dfe1e6}'
+'.gx.err{border-color:#ff4d5a;color:#ff4d5a}'
+'.gx.warn{border-color:#f2c24b;color:#f2c24b}'
+'.gx.skip{border-color:#3a3b44;color:#6c6e78}'
+'.gx.run{border-color:#3a3b44;border-top-color:#d9dbe1;border-radius:50%;animation:glsp .8s linear infinite}'
+'@keyframes glsp{to{transform:rotate(360deg)}}'
+'.gb{padding:2px 10px 10px 40px;font:12.5px/1.6 ui-monospace,Menlo,Consolas,monospace;color:#c9cbd3}'
+'.gb.shut{display:none}'
+'.gl-l{display:block;white-space:pre-wrap;overflow-wrap:anywhere;margin:1px 0}'
+'.gl-l.dim{color:#7d7f89}'
+'.gl-l.err{color:#ff6b76}'
+'.gl-l.warn{color:#f2c24b}'
+'.gm{display:inline-grid;place-items:center;width:14px;height:14px;margin:0 6px 0 -22px;border:1.5px solid;border-radius:50%;font:800 10px system-ui,sans-serif;line-height:1;vertical-align:1px}'
+'.gm.err{border-color:#ff4d5a;color:#ff4d5a}'
+'.gm.warn{border-color:#f2c24b;color:#f2c24b}';
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function addCss(){
  if(document.getElementById('glCss'))return;
  var st=document.createElement('style');st.id='glCss';st.textContent=css;
  document.head.appendChild(st);
}
function build(entries){
  var gs=[],cur=null;
  function open(t){cur={t:t,lines:[],exp:null};gs.push(cur)}
  (entries||[]).forEach(function(e){
    var k=e.k||'',t=String(e.t==null?'':e.t);
    if(k==='step'||k==='grp'){open(t);return}
    if(/^(BUILD FAILED|APK is ready|AAB is ready)/i.test(t)&&(!cur||cur.t!=='Result'))open('Result');
    if(!cur)open('Build');
    if(k==='gend'){cur.exp=t;return}
    var l=(k==='err'||k==='e')?'err':((k==='warn'||k==='w')?'warn':'');
    cur.lines.push({t:t,l:l,k:k});
  });
  return gs;
}
function render(el,entries,running){
  if(!el)return;
  addCss();
  el.__ent=entries;el.__run=running;
  var shut=el.__shut||(el.__shut={});
  var gs=build(entries);
  var icons={ok:'\u2713',err:'\u2715',warn:'!',skip:'\u2013',run:''};
  el.className=(el.className.replace(/\bgl\b/,'')+' gl').trim();
  el.innerHTML=gs.map(function(g,i){
    var worst='';
    g.lines.forEach(function(l){if(l.l==='err')worst='err';else if(l.l==='warn'&&worst!=='err')worst='warn'});
    var st=g.exp||((i===gs.length-1&&running)?'run':'ok');
    if(worst==='err')st='err';
    else if(worst==='warn'&&(st==='ok'||st==='run'))st='warn';
    var h='<div class="gg"><div class="gh" data-g="'+i+'"><span class="gx '+st+'">'+icons[st]+'</span><span class="gt">'+esc(g.t)+'</span><span class="gc">'+(g.lines.length?g.lines.length:'')+'</span></div>';
    if(g.lines.length){
      h+='<div class="gb'+(shut[i]?' shut':'')+'">'+g.lines.map(function(l){
        var m=l.l==='err'?'<span class="gm err">\u2715</span>':(l.l==='warn'?'<span class="gm warn">!</span>':'');
        return '<span class="gl-l '+(l.l||(l.k==='dim'?'dim':''))+'">'+m+esc(l.t)+'</span>';
      }).join('')+'</div>';
    }
    return h+'</div>';
  }).join('');
  if(!el.__bound){
    el.__bound=1;
    el.addEventListener('click',function(ev){
      var h=ev.target.closest&&ev.target.closest('.gh');
      if(!h)return;
      var i=h.getAttribute('data-g');
      shut[i]=!shut[i];
      render(el,el.__ent,el.__run);
    });
  }
}
var seen={};
async function mirror(gh,repo,run,log){
  try{
    var jd=await gh('GET','/repos/'+repo+'/actions/runs/'+run.id+'/jobs');
    (jd.jobs||[]).forEach(function(j){
      (j.steps||[]).forEach(function(s){
        if(/^(Set up job|Complete job|Post )/i.test(s.name||''))return;
        var st=s.status==='completed'?(s.conclusion||'success'):s.status;
        if(st==='queued'||st==='pending')return;
        var key=repo+':'+run.id+':'+j.id+':'+s.number;
        if(seen[key]===st)return;
        if(!seen[key])log(s.name,'grp');
        seen[key]=st;
        if(st==='in_progress')return;
        log(st==='success'?'ok':(st==='skipped'?'skip':(st==='cancelled'?'warn':'err')),'gend');
      });
    });
  }catch(e){}
}
window.GHLog={render:render,mirror:mirror};
})();