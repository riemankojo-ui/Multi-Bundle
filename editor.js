(function(){
const $=id=>document.getElementById(id);
const ta=$('editorTextarea'),gutter=$('editorGutter'),hl=$('editorHighlight'),
      fileSelect=$('editorFileSelect'),status=$('editorStatus'),cursorInfo=$('editorCursor'),
      undoBtn=$('editorUndoBtn'),redoBtn=$('editorRedoBtn'),
      searchBar=$('editorSearchBar'),searchInput=$('editorSearchInput'),
      searchCount=$('editorSearchCount'),
      previewFrame=$('editorPreviewFrame'),shell=$('editorShell'),
      editorPage=$('editorPage');
let currentPath='',dirty=false,undoStack=[],redoStack=[],lastPush=0,fileHistories={},
    matches=[],matchLens=[],matchIndex=-1,originalText='';

const toast=window.showToast||function(){};
const promptFn=window.showPrompt||function(){return Promise.resolve(null)};
function smoothDrag(b,c){
  var id=null,sx=0,sy=0,bx=0,by=0,tx=0,ty=0,minX=0,maxX=0,minY=0,maxY=0,moving=false,pending=false;
  c.style.touchAction='none';c.style.willChange='transform';
  function apply(){pending=false;c.style.transform='translate3d('+tx+'px,'+ty+'px,0)'}
  c.addEventListener('pointerdown',function(e){
    if(id!==null)return;
    id=e.pointerId;sx=e.clientX;sy=e.clientY;bx=tx;by=ty;moving=false;
    var r=c.getBoundingClientRect();
    minX=tx-r.left;maxX=tx+(window.innerWidth-r.right);
    minY=ty-r.top;maxY=ty+(window.innerHeight-r.bottom);
  });
  c.addEventListener('pointermove',function(e){
    if(e.pointerId!==id)return;
    var dx=e.clientX-sx,dy=e.clientY-sy;
    if(!moving){
      if(Math.abs(dx)+Math.abs(dy)<6)return;
      moving=true;c.__moved=true;
      try{c.setPointerCapture(e.pointerId)}catch(_){}
    }
    tx=Math.max(minX,Math.min(maxX,bx+dx));
    ty=Math.max(minY,Math.min(maxY,by+dy));
    if(!pending){pending=true;requestAnimationFrame(apply)}
    e.preventDefault();
  });
  function end(e){
    if(e.pointerId!==id)return;
    id=null;moving=false;
    setTimeout(function(){c.__moved=false},60);
  }
  c.addEventListener('pointerup',end);
  c.addEventListener('pointercancel',end);
  c.addEventListener('click',function(e){if(c.__moved){e.stopPropagation();e.preventDefault()}},true);
}
window.__addChoice=function(){return new Promise(function(res){
  var b=document.createElement('div');
  b.style.cssText='position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.4)';
  var c=document.createElement('div');
  c.style.cssText='position:fixed;left:12px;top:120px;width:auto;min-width:160px;max-width:200px;background:#1c1d22;border:1px solid #2e2f36;border-radius:16px;padding:4px 4px 6px;box-sizing:border-box;font-family:system-ui,sans-serif;box-shadow:0 14px 40px rgba(0,0,0,.5);touch-action:none;user-select:none;-webkit-user-select:none';
  var row='display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;margin:0;border:0;border-radius:11px;background:transparent;color:#f0f0f2;font-size:14px;font-weight:600;font-family:inherit;cursor:pointer;text-align:left;white-space:nowrap';
  c.innerHTML=
    '<div id="addDragHandle" style="padding:14px 0 10px;cursor:grab;text-align:center">'+
      '<div style="width:32px;height:4px;border-radius:4px;background:#55565f;margin:0 auto"></div>'+
    '</div>'+
    '<button data-c="create" style="'+row+'">'+
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#a2a3ad" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>'+
      '<span>Create file</span></button>'+
    '<button data-c="folder" style="'+row+'">'+
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="#a2a3ad" stroke="#a2a3ad" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>'+
      '<span>New Project</span></button>'+
    '<button data-c="import" style="'+row+'">'+
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#a2a3ad" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>'+
      '<span>Import</span></button>'+
    '<div style="height:1px;background:#2a2b32;margin:2px 8px"></div>'+
    '<button data-c="x" style="'+row+';color:#a2a3ad;justify-content:center;padding:9px 12px">Cancel</button>';
  b.appendChild(c);document.body.appendChild(b);

  // Strong finger drag — grab handle or any empty part of card
  var dragging=false, moved=false, ox=0, oy=0, sx=0, sy=0;
  function getPoint(e){return e.touches&&e.touches[0]?e.touches[0]:e.changedTouches&&e.changedTouches[0]?e.changedTouches[0]:e}
  function start(e){
    if(e.target.closest&&e.target.closest('button'))return;
    var t=getPoint(e);
    dragging=true; moved=false;
    sx=t.clientX; sy=t.clientY;
    var r=c.getBoundingClientRect();
    ox=r.left; oy=r.top;
    c.style.left=ox+'px';
    c.style.top=oy+'px';
    c.style.transform='none';
    c.style.transition='none';
    e.preventDefault();
    e.stopPropagation();
  }
  function move(e){
    if(!dragging)return;
    var t=getPoint(e);
    var dx=t.clientX-sx, dy=t.clientY-sy;
    if(Math.abs(dx)>4||Math.abs(dy)>4)moved=true;
    var nx=ox+dx, ny=oy+dy;
    // keep card on screen
    var maxX=window.innerWidth-c.offsetWidth;
    var maxY=window.innerHeight-c.offsetHeight;
    if(nx<0)nx=0; if(ny<0)ny=0;
    if(nx>maxX)nx=maxX; if(ny>maxY)ny=maxY;
    c.style.left=nx+'px';
    c.style.top=ny+'px';
    e.preventDefault();
  }
  function end(e){
    if(!dragging)return;
    dragging=false;
  }
  // Touch + mouse on card and handle
  smoothDrag(b,c);
  /* old mouse drag removed, smoothDrag handles it */
  window.addEventListener('touchmove',move,{passive:false});
  window.addEventListener('mousemove',move);
  window.addEventListener('touchend',end);
  window.addEventListener('mouseup',end);
  window.addEventListener('touchcancel',end);

  function done(v){
    window.removeEventListener('touchmove',move);
    window.removeEventListener('mousemove',move);
    window.removeEventListener('touchend',end);
    window.removeEventListener('mouseup',end);
    window.removeEventListener('touchcancel',end);
    b.remove();
    res(v);
  }
  b.onclick=function(e){if(e.target===b)done('x')};
  c.querySelectorAll('button').forEach(function(btn){
    btn.addEventListener('click',function(e){
      if(moved){e.preventDefault();e.stopPropagation();return}
      done(btn.dataset.c);
    });
  });
})};
window.__newFolderApp=async function(){
  if(typeof dirty!=='undefined'&&dirty){var okd=await confirmFn('You have unsaved changes. Discard them?',{title:'Unsaved changes',confirmText:'Discard',cancelText:'Keep editing'});if(!okd)return}
  var name=await promptFn('New folder','',{message:'Name your app folder. It becomes a new project in the Projects tab.'});
  if(!name||!name.trim())return;name=name.trim();
  var all=await dbGetAll();
  if(all.find(function(p){return p.name===name})){toast('A project named "'+name+'" already exists','error');return}
  if(all.length>=PROJECT_LIMIT){toast('Project limit reached. Delete one first.','error');return}
  if(typeof window.saveCurrentProject==='function'&&currentProjectId)await window.saveCurrentProject();
  var safe=name.replace(/[&<>]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c]});
  function mk(p,t,ty){return {path:p,name:p,size:t.length,type:ty,blob:null,text:t}}
  files=[
    mk('index.html','<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>'+safe+'</title>\n<link rel="stylesheet" href="style.css">\n</head>\n<body>\n<h1>'+safe+'</h1>\n<p>Start building your app here.</p>\n<script src="app.js"><\/script>\n</body>\n</html>\n','text/html'),
    mk('style.css','body{font-family:system-ui,sans-serif;margin:0;padding:24px;background:#0d0e12;color:#fff}\nh1{color:#f01424}\n','text/css'),
    mk('app.js','console.log("App ready");\n','text/javascript')
  ];
  files.forEach(function(f){f.text='';f.size=0});currentProjectId=Date.now().toString();setCurrentProjectName(name);
  await dbUpsertProject({id:currentProjectId,name:name,files:serializeFiles(),savedAt:Date.now(),createdAt:Date.now(),history:[]});
  try{localStorage.setItem('mb_active_project',currentProjectId)}catch(e0){}
  refreshFileList();loadFile('index.html');
  if(typeof populatePages==='function')populatePages();
  if(typeof render==='function')render();
  if(typeof renderProjectCards==='function')renderProjectCards();
  toast('Created "'+name+'"','success');
};
window.__importFromPhone=function(){
  if(typeof currentProjectId==='undefined'||!currentProjectId){toast('Open a project first','error');return}
  var inp=document.createElement('input');inp.type='file';inp.multiple=true;
  inp.onchange=async function(){
    var list=[].slice.call(inp.files||[]);if(!list.length)return;
    var zl=list.filter(function(f){return /\.zip$/i.test(f.name)});
    if(zl.length&&window.JSZip&&typeof loadZipBlob==='function'){
      list=list.filter(function(f){return zl.indexOf(f)===-1});
      var za=0;
      for(var zi=0;zi<zl.length;zi++){
        var zr;try{zr=await loadZipBlob(zl[zi],zl[zi].name)}catch(ez){toast('Could not read '+zl[zi].name,'error');continue}
        var zf=cleanIncoming(zr.result);
        var zd=zf.filter(function(n){return files.find(function(x){return x.path===n.path})});
        if(zd.length){var zok=await confirmFn(zd.length+' file'+(zd.length===1?'':'s')+' from '+zl[zi].name+' already exist. Replace them?',{title:'Replace files?',confirmText:'Replace',cancelText:'Skip those'});if(!zok)zf=zf.filter(function(n){return zd.indexOf(n)===-1})}
        zf.forEach(function(n){var ix=files.findIndex(function(x){return x.path===n.path});if(ix>-1)files[ix]=n;else files.push(n);za++});
      }
      if(za){files.sort(function(a,b){return a.path.localeCompare(b.path)});refreshFileList();if(typeof render==='function')render();if(typeof window.saveCurrentProject==='function')await window.saveCurrentProject();toast('Unpacked '+za+' file'+(za===1?'':'s')+' from ZIP','success')}
      if(!list.length)return;
    }
    var dup=list.filter(function(f){return files.find(function(x){return x.path===f.name})});
    if(dup.length){var ok=await confirmFn(dup.length+' file'+(dup.length===1?'':'s')+' already exist: '+dup.map(function(f){return f.name}).join(', ')+'. Replace them?',{title:'Replace files?',confirmText:'Replace',cancelText:'Skip those'});if(!ok)list=list.filter(function(f){return dup.indexOf(f)===-1})}
    var added=0;
    for(var i=0;i<list.length;i++){
      var f=list[i];var t=textExt.has(ext(f.name))?await f.text():null;
      var nf={path:f.name,name:f.name,size:f.size,type:f.type||'application/octet-stream',blob:f,text:t};
      var idx=files.findIndex(function(x){return x.path===nf.path});
      if(idx>-1)files[idx]=nf;else files.push(nf);added++;
    }
    if(!added)return;
    files.sort(function(a,b){return a.path.localeCompare(b.path)});
    var __op=(list.find(function(f){return textExt.has(ext(f.name))})||{}).name;
    refreshFileList();if(__op&&typeof window.__edOpenFile==='function'){if(typeof window.__mbSwapName==='function')window.__mbSwapName(function(){window.__edOpenFile(__op)},__op);else window.__edOpenFile(__op)}if(typeof render==='function')render();
    if(typeof window.saveCurrentProject==='function')await window.saveCurrentProject();
    try{var all=await dbGetAll();var p=all.find(function(x){return x.id===currentProjectId});var lg=detectProjectLogo(files);if(p&&lg&&lg!==p.logo){p.logo=lg;await dbSetAll(all);if(typeof renderProjectCards==='function')renderProjectCards()}}catch(e0){}
    if(typeof window.logHistory==='function')window.logHistory({type:'new',path:list[0].name,note:'Imported '+added+' file'+(added===1?'':'s')+' from phone'});
    toast('Imported '+added+' file'+(added===1?'':'s'),'success');
  };
  inp.click();
};
const confirmFn=window.showConfirm||function(){return Promise.resolve(false)};
async function __doDelete(paths){
  if(!paths.length)return false;
  const pid=(typeof currentProjectId!=='undefined')?currentProjectId:null;
  if(!pid){toast('Open a project first','error');return false}
  try{
    const all0=await dbGetAll();const p0=all0.find(function(x){return x.id===pid});
    if(p0){
      p0.snapshots=p0.snapshots||[];
      p0.snapshots.unshift({ts:Date.now(),label:'Before delete',files:files.map(function(f){return{path:f.path,name:f.name,size:f.size,type:f.type,text:f.text,blob:f.blob}})});
      p0.deletedPaths=(p0.deletedPaths||[]).filter(function(x){return paths.indexOf(x)===-1}).concat(paths);
      if(p0.snapshots.length>20)p0.snapshots.length=20;
      await dbSetAll(all0);
    }
  }catch(e0){}
  const cur=currentPath;
  paths.forEach(function(path){
    for(let i=files.length-1;i>=0;i--){if(files[i].path===path)files.splice(i,1)}
    try{localStorage.removeItem('mb_draft_'+pid+'_'+path)}catch(e1){}
    delete fileHistories[path];
  });
  if(paths.indexOf(cur)>-1){currentPath='';dirty=false;originalText=''}
  refreshFileList();
  if(!files.some(function(f){return f.text!=null})){
    ta.value='';currentPath='';dirty=false;originalText='';
    updateGutter();refreshHighlight();status.textContent='No file open';
  }
  if(typeof render==='function')render();
  if(typeof window.saveCurrentProject==='function')await window.saveCurrentProject();
  try{
    const all1=await dbGetAll();const p1=all1.find(function(x){return x.id===pid});
    const lg=(typeof detectProjectLogo==='function')?detectProjectLogo(files):null;
    if(p1&&(lg||null)!==(p1.logo||null)){p1.logo=lg||null;await dbSetAll(all1);if(typeof renderProjectCards==='function')renderProjectCards()}
  }catch(e2){}
  if(typeof window.logHistory==='function')window.logHistory({type:'delete',path:paths[0],note:'Deleted '+paths.length+' file'+(paths.length===1?'':'s')});
  return true;
}
async function __doRename(oldPath,raw){
  const np=String(raw||'').trim().replace(/\\/g,'/').replace(/\/{2,}/g,'/').replace(/^\/+/,'').replace(/\/+$/,'');
  if(!np){toast('Type a new name','error');return false}
  if(np===oldPath){toast('That is already the name','error');return false}
  if(/(^|\/)\.\.?(\/|$)/.test(np)||/[\u0000-\u001f<>:"|?*\\]/.test(np)){toast('That name is not allowed','error');return false}
  if(files.some(function(x){return x.path.toLowerCase()===np.toLowerCase()&&x.path!==oldPath})){toast('A file with that name already exists','error');return false}
  const f=files.find(function(x){return x.path===oldPath});
  if(!f){toast('File not found','error');return false}
  const pid=(typeof currentProjectId!=='undefined')?currentProjectId:null;
  if(!pid){toast('Open a project first','error');return false}
  if(oldPath===currentPath&&f.text!=null&&ta.value!==f.text){f.text=ta.value;f.size=f.text.length;dirty=false;originalText=f.text}
  try{
    const all0=await dbGetAll();const p0=all0.find(function(x){return x.id===pid});
    if(p0){
      p0.snapshots=p0.snapshots||[];
      p0.snapshots.unshift({ts:Date.now(),label:'Before rename',files:files.map(function(x){return{path:x.path,name:x.name,size:x.size,type:x.type,text:x.text,blob:x.blob}})});
      p0.deletedPaths=(p0.deletedPaths||[]).filter(function(x){return x!==oldPath}).concat([oldPath]);
      if(p0.snapshots.length>20)p0.snapshots.length=20;
      await dbSetAll(all0);
    }
  }catch(e0){}
  const esc=oldPath.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const src='(?<![\\w.\\-])'+esc+'(?![\\w\\-.])';
  const rt=new RegExp(src),rg=new RegExp(src,'g');
  const hits=files.filter(function(x){return x!==f&&x.text!=null&&rt.test(x.text)});
  f.path=np;f.name=np.split('/').pop();
  if(hits.length){
    const yes=await confirmFn(hits.length+' other file'+(hits.length===1?'':'s')+' mention "'+oldPath+'" (like a link or script tag). Update '+(hits.length===1?'it':'them')+' to "'+np+'"?',{title:'Update links?',confirmText:'Update',cancelText:'Keep as is'});
    if(yes)hits.forEach(function(x){x.text=x.text.replace(rg,function(){return np});x.size=x.text.length});
  }
  if(oldPath===currentPath)currentPath=np;
  if(fileHistories[oldPath]){fileHistories[np]=fileHistories[oldPath];delete fileHistories[oldPath]}
  if(typeof currentPagePath!=='undefined'&&currentPagePath===oldPath)currentPagePath=np;
  try{localStorage.removeItem('mb_draft_'+pid+'_'+oldPath)}catch(e1){}
  try{const sf=JSON.parse(localStorage.getItem('mb_file')||'null');if(sf&&sf.pid===pid&&sf.path===oldPath){sf.path=np;localStorage.setItem('mb_file',JSON.stringify(sf))}}catch(e2){}
  refreshFileList();
  if(typeof populatePages==='function')populatePages();
  if(typeof render==='function')render();
  if(typeof window.saveCurrentProject==='function')await window.saveCurrentProject();
  try{
    const all1=await dbGetAll();const p1=all1.find(function(x){return x.id===pid});
    const lg=(typeof detectProjectLogo==='function')?detectProjectLogo(files):null;
    if(p1&&(lg||null)!==(p1.logo||null)){p1.logo=lg||null;await dbSetAll(all1);if(typeof renderProjectCards==='function')renderProjectCards()}
  }catch(e3){}
  if(typeof window.logHistory==='function')window.logHistory({type:'edit',path:np,note:'Renamed from '+oldPath,text:(f.text!=null&&f.text.length<300000)?f.text:undefined});
  return true;
}
window.__renameCurrentFile=async function(){
  if(!currentPath){toast('Open a file first','error');return}
  const old=currentPath;
  if(!document.getElementById('mbLpNoSel')){const __st=document.createElement('style');__st.id='mbLpNoSel';__st.textContent='#editorFileSelect{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}';document.head.appendChild(__st)}const __pr=window.__inlineFileName();const __i=document.getElementById('mbNewFilePath');if(__i){__i.value=old;setTimeout(function(){try{__i.focus();__i.setSelectionRange(old.length,old.length)}catch(e){}},250)}const nn=await __pr;if(nn!=null&&String(nn).trim()===old)return;
  if(nn==null)return;
  if(await __doRename(old,nn))toast('Renamed to '+String(nn).trim(),'success');
};
window.__openRenameFiles=function(){
  if(typeof currentProjectId==='undefined'||!currentProjectId||!files.length){toast('Open a project with files first','error');return}
  const list=files.map(function(f){return f.path}).sort(function(a,b){return a.localeCompare(b)});
  const bk=document.createElement('div');
  bk.style.cssText='position:fixed;inset:0;z-index:400;background:rgba(0,0,0,.62);display:flex;align-items:flex-end;justify-content:center';
  const c=document.createElement('div');
  c.style.cssText='width:100%;max-width:560px;max-height:85vh;overflow-y:auto;background:#15161a;border:1px solid #2a2b32;border-radius:18px 18px 0 0;padding:16px 16px 24px;box-sizing:border-box;font-family:system-ui,sans-serif;color:#fff';
  bk.appendChild(c);document.body.appendChild(bk);
  function close(){bk.remove()}
  bk.onclick=function(e){if(e.target===bk)close()};
  c.innerHTML='<div style="font-size:11px;font-weight:800;letter-spacing:2px;color:#f01424">RENAME FILE</div>'+
    '<div style="font-size:18px;font-weight:800;margin:4px 0 4px">Tap the file to rename</div>'+
    '<div style="font-size:12px;color:#a2a3ad;margin-bottom:10px">Pick one file, then type its new name.</div>'+
    '<div style="border:1px solid #25262c;border-radius:12px;background:#101115;overflow:hidden">'+list.map(function(p,i){
      return '<button data-i="'+i+'" style="display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:13px 12px;border:0;border-bottom:1px solid #1d1e24;background:transparent;color:#fff;font-family:inherit;font-size:13px;cursor:pointer"><span style="flex:1;overflow-wrap:anywhere">'+escHtml(p)+'</span>'+(p===currentPath?'<span style="font-size:10px;color:#a2a3ad">open now</span>':'')+'</button>';
    }).join('')+'</div>'+
    '<button id="rfX" style="display:block;width:100%;margin-top:10px;padding:14px;border-radius:12px;font-size:14px;font-weight:800;font-family:inherit;cursor:pointer;border:1px solid #303139;background:transparent;color:#a2a3ad">Cancel</button>';
  $('rfX').onclick=close;
  c.querySelectorAll('button[data-i]').forEach(function(b){
    b.onclick=async function(){
      const old=list[+b.dataset.i];
      const nn=await promptFn('Rename file',old,{message:'Type the new name. A folder path like pages/about.html moves it.',confirmText:'Rename'});
      if(nn==null)return;
      if(await __doRename(old,nn)){close();toast('Renamed to '+String(nn).trim(),'success')}
    };
  });
};
window.__edDeletePaths=__doDelete;
window.__deleteCurrentFile=async function(){
  if(!currentPath){toast('Open a file first','error');return}
  const name=currentPath;
  const ok=await confirmFn('Delete '+name+' from this project? A backup snapshot is saved first, so you can bring it back from Backups.',{title:'Delete this file?',confirmText:'Delete',cancelText:'Cancel'});
  if(!ok)return;
  if(await __doDelete([name]))toast('Deleted '+name,'success');
};
window.__openDeleteFiles=function(){
  if(typeof currentProjectId==='undefined'||!currentProjectId||!files.length){toast('Open a project with files first','error');return}
  const list=files.map(function(f){return f.path}).sort(function(a,b){return a.localeCompare(b)});
  const sel={};
  const bk=document.createElement('div');
  bk.style.cssText='position:fixed;inset:0;z-index:400;background:rgba(0,0,0,.62);display:flex;align-items:flex-end;justify-content:center';
  const c=document.createElement('div');
  c.style.cssText='width:100%;max-width:560px;max-height:85vh;overflow-y:auto;background:#15161a;border:1px solid #2a2b32;border-radius:18px 18px 0 0;padding:16px 16px 24px;box-sizing:border-box;font-family:system-ui,sans-serif;color:#fff';
  bk.appendChild(c);document.body.appendChild(bk);
  function close(){bk.remove()}
  bk.onclick=function(e){if(e.target===bk)close()};
  const bs='display:block;width:100%;margin-top:10px;padding:14px;border-radius:12px;font-size:14px;font-weight:800;font-family:inherit;cursor:pointer;border:1px solid #303139;background:#20222a;color:#fff';
  const sm='background:#20222a;color:#cfd0d8;border:1px solid #303139;border-radius:10px;padding:8px 12px;font-size:12px;font-weight:700;font-family:inherit;cursor:pointer';
  c.innerHTML='<div style="display:flex;align-items:center;gap:10px"><div style="font-size:11px;font-weight:800;letter-spacing:2px;color:#f01424;flex:1">DELETE FILES</div><button id="dfAll" style="'+sm+'">Select all</button></div>'+
    '<div style="font-size:18px;font-weight:800;margin:4px 0 4px">Select files to delete</div>'+
    '<div style="font-size:12px;color:#a2a3ad;margin-bottom:10px">Tap the files you want to remove from this project.</div>'+
    '<div style="border:1px solid #25262c;border-radius:12px;background:#101115;overflow:hidden">'+list.map(function(p,i){
      return '<label style="display:flex;align-items:center;gap:10px;padding:11px 12px;border-bottom:1px solid #1d1e24;cursor:pointer"><input type="checkbox" data-i="'+i+'" style="width:18px;height:18px;accent-color:#ff2d46;flex-shrink:0"><span style="flex:1;font-size:13px;overflow-wrap:anywhere">'+escHtml(p)+'</span>'+(p===currentPath?'<span style="font-size:10px;color:#a2a3ad">open now</span>':'')+'</label>';
    }).join('')+'</div>'+
    '<button id="dfGo" style="'+bs+';background:#f01424;border:0"></button>'+
    '<button id="dfX" style="'+bs+';background:transparent;color:#a2a3ad">Cancel</button>';
  function count(){return Object.keys(sel).filter(function(k){return sel[k]}).length}
  function refresh(){
    const n=count();
    const go=$('dfGo');go.textContent='Delete '+n+' file'+(n===1?'':'s');
    go.disabled=!n;go.style.opacity=n?'1':'.4';
    $('dfAll').textContent=(n===list.length)?'Select none':'Select all';
  }
  c.querySelectorAll('input[type=checkbox]').forEach(function(cb){cb.onchange=function(){sel[cb.dataset.i]=cb.checked;refresh()}});
  $('dfAll').onclick=function(){
    const on=count()!==list.length;
    c.querySelectorAll('input[type=checkbox]').forEach(function(cb){cb.checked=on;sel[cb.dataset.i]=on});
    refresh();
  };
  $('dfX').onclick=close;
  $('dfGo').onclick=async function(){
    const chosen=list.filter(function(p,i){return sel[i]});
    if(!chosen.length)return;
    const ok=await confirmFn('Delete '+chosen.length+' file'+(chosen.length===1?'':'s')+' from this project? A backup snapshot is saved first, so you can bring them back from Backups.',{title:'Delete files?',confirmText:'Delete',cancelText:'Cancel'});
    if(!ok)return;
    if(await __doDelete(chosen)){close();toast('Deleted '+chosen.length+' file'+(chosen.length===1?'':'s'),'success')}
  };
  refresh();
};

function escHtml(s){return String(s).replace(/[&<>]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})}

function highlightJS(code){
  const re=/(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\b(function|const|let|var|if|else|for|while|return|class|new|this|true|false|null|undefined|async|await|import|export|from|of|in|try|catch|finally|throw|typeof|instanceof|delete|void|yield|switch|case|break|continue|default|do|extends|super|static|get|set)\b|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_$][\w$]*)(?=\s*\()/g;
  let out='',last=0,m;
  while((m=re.exec(code))!==null){
    out+=escHtml(code.slice(last,m.index));
    const t=m[0]
    if(m[1])out+='<span class="tk-cmt">'+escHtml(t)+'</span>';
    else if(m[2])out+='<span class="tk-str">'+escHtml(t)+'</span>';
    else if(m[3])out+='<span class="tk-kw">'+escHtml(t)+'</span>';
    else if(m[4])out+='<span class="tk-num">'+escHtml(t)+'</span>';
    else if(m[5])out+='<span class="tk-fn">'+escHtml(t)+'</span>';
    else out+=escHtml(t);
    last=m.index+t.length;
  }
  out+=escHtml(code.slice(last));
  return out;
}
function highlightCSS(code){
  const re=/(\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw|s|ms|deg|fr)?\b)|(@[A-Za-z\-]+)|([a-zA-Z\-]+)(?=\s*:)/g;
  let out='',last=0,m;
  while((m=re.exec(code))!==null){
    out+=escHtml(code.slice(last,m.index));
    const t=m[0];
    if(m[1])out+='<span class="tk-cmt">'+escHtml(t)+'</span>';
    else if(m[2])out+='<span class="tk-str">'+escHtml(t)+'</span>';
    else if(m[3])out+='<span class="tk-num">'+escHtml(t)+'</span>';
    else if(m[4])out+='<span class="tk-kw">'+escHtml(t)+'</span>';
    else if(m[5])out+='<span class="tk-attr">'+escHtml(t)+'</span>';
    else out+=escHtml(t);
    last=m.index+t.length;
  }
  out+=escHtml(code.slice(last));
  return out;
}
function highlightHTML(code){
  const re=/(<!--[\s\S]*?-->)|(<\/?[A-Za-z][\w\-]*)|([A-Za-z\-:]+)(?==)|("(?:[^"]*)")|(>)/g;
  let out='',last=0,m;
  while((m=re.exec(code))!==null){
    out+=escHtml(code.slice(last,m.index));
    const t=m[0];
    if(m[1])out+='<span class="tk-cmt">'+escHtml(t)+'</span>';
    else if(m[2])out+='<span class="tk-tag">'+escHtml(t)+'</span>';
    else if(m[3])out+='<span class="tk-attr">'+escHtml(t)+'</span>';
    else if(m[4])out+='<span class="tk-str">'+escHtml(t)+'</span>';
    else if(m[5])out+='<span class="tk-tag">'+escHtml(t)+'</span>';
    else out+=escHtml(t);
    last=m.index+t.length;
  }
  out+=escHtml(code.slice(last));
  return out;
}
var __LANGS={
  py:{cmt:/#[^\n]*/,str:/"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/,kw:'def|class|if|elif|else|for|while|return|import|from|as|try|except|finally|with|lambda|pass|break|continue|in|is|not|and|or|None|True|False|yield|async|await|raise|global|nonlocal|del|assert'},
  php:{cmt:/\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\//,str:/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/,kw:'function|class|if|else|elseif|foreach|for|while|return|echo|print|new|public|private|protected|static|const|use|namespace|extends|implements|try|catch|finally|throw|require|require_once|include|include_once|true|false|null|array|isset|empty|as|switch|case|break|continue|default'},
  sql:{cmt:/--[^\n]*|\/\*[\s\S]*?\*\//,str:/'(?:''|[^'])*'/,flags:'gmi',kw:'select|from|where|insert|into|values|update|set|delete|create|table|alter|drop|join|left|right|inner|outer|on|group|by|order|having|limit|as|and|or|not|null|primary|key|index|distinct|union|like|in|is|case|when|then|else|end|default|foreign|references'},
  sh:{cmt:/#[^\n]*/,str:/"(?:\\.|[^"\\])*"|'[^']*'/,kw:'if|then|else|elif|fi|for|while|do|done|case|esac|function|return|in|export|local|echo|exit|cd|source'},
  yml:{cmt:/#[^\n]*/,str:/"(?:\\.|[^"\\\n])*"|'[^'\n]*'/,key:/^[ \t-]*[\w.\-\/]+(?=\s*:)/,kw:'true|false|null|yes|no'},
  ini:{cmt:/[#;][^\n]*/,str:/"(?:\\.|[^"\\\n])*"|'[^'\n]*'/,key:/^[ \t]*[\w.\-]+(?=\s*=)/,kw:'true|false'},
  clike:{cmt:/\/\/[^\n]*|\/\*[\s\S]*?\*\//,str:/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/,kw:'if|else|for|while|do|return|class|struct|enum|interface|new|this|true|false|null|void|int|long|float|double|char|bool|boolean|string|public|private|protected|static|final|const|let|var|val|fun|func|fn|mut|use|import|package|try|catch|finally|throw|switch|case|break|continue|default|extends|implements|namespace|using|include|define|typedef|async|await|override|abstract'}
};
var __EXT={py:'py',php:'php',sql:'sql',sh:'sh',bash:'sh',yml:'yml',yaml:'yml',toml:'ini',ini:'ini',env:'ini',cfg:'ini',conf:'ini',java:'clike',c:'clike',cpp:'clike',h:'clike',cs:'clike',go:'clike',rs:'clike',kt:'clike',swift:'clike',gradle:'clike',kts:'clike',groovy:'clike',dart:'clike',scala:'clike',properties:'ini',pro:'ini',prop:'ini',gitconfig:'ini',npmrc:'ini',editorconfig:'ini',hpp:'clike',cc:'clike',cxx:'clike',hh:'clike',m:'clike',mm:'clike',proto:'clike',glsl:'clike',zsh:'sh',ksh:'sh',gitignore:'sh',dockerignore:'sh',gitattributes:'sh',htaccess:'sh',dockerfile:'sh',makefile:'sh',mk:'sh',gradlew:'sh',procfile:'sh',pl:'sh',ps1:'sh',r:'py',rb:'rb',gemfile:'rb',rakefile:'rb',lua:'lua',bat:'bat',cmd:'bat'};
__LANGS.rb={cmt:/#[^\n]*/,str:/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/,kw:'def|end|class|module|if|elsif|else|unless|while|until|for|do|begin|rescue|ensure|return|yield|require|include|nil|true|false|self|puts|then|case|when|in|and|or|not'};
__LANGS.lua={cmt:/--[^\n]*/,str:/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/,kw:'function|end|if|then|else|elseif|for|while|do|repeat|until|return|local|nil|true|false|and|or|not|in|break'};
__LANGS.bat={cmt:/^[ \t]*(?:REM|rem|::)[^\n]*/,str:/"[^"\n]*"/,kw:'if|else|for|do|in|goto|call|set|echo|exit|not|exist|setlocal|endlocal|off|on|pause'};
__LANGS.gen={cmt:/^[ \t]*(?:#|\/\/)[^\n]*/,str:/"(?:\\.|[^"\\\n])*"/,kw:'true|false|null|if|else|for|while|return|function|class|import|from|const|let|var|def|end|then|do|in'};
function highlightLang(code,o){
  const re=new RegExp('('+o.cmt.source+')|('+o.str.source+')|('+(o.key?o.key.source:'(?!)')+')|\\b('+o.kw+')\\b|(\\b\\d+(?:\\.\\d+)?\\b)|(\\b[A-Za-z_]\\w*)(?=\\()|(\\$[A-Za-z_]\\w*)',o.flags||'gm');
  const cls=['','tk-cmt','tk-str','tk-attr','tk-kw','tk-num','tk-fn','tk-attr'];
  let out='',last=0,m;
  while((m=re.exec(code))!==null){
    if(m[0].length===0){re.lastIndex++;continue}
    out+=escHtml(code.slice(last,m.index));
    let g=1;while(g<8&&!m[g])g++;
    out+=g<8?'<span class="'+cls[g]+'">'+escHtml(m[0])+'</span>':escHtml(m[0]);
    last=m.index+m[0].length;
  }
  out+=escHtml(code.slice(last));
  return out;
}
function highlightMD(code){
  let inCode=false;
  return code.split('\n').map(function(line){
    let e=escHtml(line);
    if(/^\s*```/.test(line)){inCode=!inCode;return '<span class="tk-cmt">'+e+'</span>'}
    if(inCode)return '<span class="tk-str">'+e+'</span>';
    if(/^#{1,6}\s/.test(line))return '<span class="tk-kw">'+e+'</span>';
    if(/^\s*>/.test(line))return '<span class="tk-cmt">'+e+'</span>';
    e=e.replace(/(`[^`]+`)/g,'<span class="tk-str">$1</span>').replace(/(\*\*[^*]+\*\*)/g,'<span class="tk-kw">$1</span>').replace(/(\[[^\]]*\]\([^)]*\))/g,'<span class="tk-fn">$1</span>');
    return e.replace(/^(\s*(?:[-*+]|\d+\.)\s)/,'<span class="tk-attr">$1</span>');
  }).join('\n');
}
function highlightExtra(code,e){
  if(e==='md'||e==='markdown')return highlightMD(code);
  const k=__EXT[e];
  return k?highlightLang(code,__LANGS[k]):null;
}
function highlightAll(code){
  const e=(currentPath.split('/').pop().split('.').pop()||'').toLowerCase();
  if(e==='css'||e==='scss'||e==='less')return highlightCSS(code);
  var __g=highlightExtra(code,e);if(__g!==null)return __g;
  if(['html','htm','svg','xml','vue','svelte','xhtml','xsl','xsd','plist','storyboard','xib','csproj','resx','iml','axml','jsp','ejs','hbs'].includes(e))return highlightHTML(code);
  if(['js','mjs','cjs','ts','jsx','tsx','json','json5','jsonc','webmanifest','map','babelrc','eslintrc','prettierrc'].includes(e))return highlightJS(code);
  if(e==='txt'||e==='log'||e==='csv')return escHtml(code);
  return highlightLang(code,__LANGS.gen);
  return escHtml(code);
}
function __addColorSwatches(root){
  var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[],text='',n;
  while((n=w.nextNode())){nodes.push({n:n,s:text.length});text+=n.nodeValue}
  var re=/(?<![\w&#])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?!\w)|\b(?:rgba?|hsla?)\([^()\n]{5,60}\)/g;
  var hits=[],m;
  while((m=re.exec(text))&&hits.length<400){
    if(window.CSS&&CSS.supports&&!CSS.supports('color',m[0]))continue;
    hits.push({e:m.index+m[0].length,c:m[0]});
  }
  for(var k=hits.length-1;k>=0;k--){
    var h=hits[k],lo=0,hi=nodes.length-1;
    while(lo<hi){var mid=(lo+hi+1)>>1;if(nodes[mid].s<=h.e-1)lo=mid;else hi=mid-1}
    var nd=nodes[lo],off=h.e-nd.s;
    if(off<nd.n.nodeValue.length)nd.n.splitText(off);
    var i=document.createElement('i');
    i.className='tk-sw';
    i.style.setProperty('--c',h.c);
    nd.n.parentNode.insertBefore(i,nd.n.nextSibling);
  }
}
var __hlBig=null;
function __hlBigRender(v){
  var L=v.split('\n'),n=L.length,li=Math.floor((ta.scrollTop/Math.max(1,ta.scrollHeight))*n),a=Math.max(0,li-250),b=Math.min(n,li+350);
  hl.innerHTML=escHtml(L.slice(0,a).join('\n'))+(a?'\n':'')+highlightAll(L.slice(a,b).join('\n'))+(b<n?'\n':'')+escHtml(L.slice(b).join('\n'))+(v.endsWith('\n')?' ':'')+'\n\n\n';
  hl.scrollTop=ta.scrollTop;hl.scrollLeft=ta.scrollLeft;
  __hlBig={v:v,a:a,b:b,n:n};
}
var __hlScT=0;
ta.addEventListener('scroll',function(){
  var v=ta.value;if(v.length<=100000||ta.__plain)return;
  clearTimeout(__hlScT);
  __hlScT=setTimeout(function(){
    if(ta.value!==v||ta.__plain)return;
    var b=__hlBig;
    if(b&&b.v===v){
      var li=Math.floor((ta.scrollTop/Math.max(1,ta.scrollHeight))*b.n);
      if((b.a===0||li>=b.a+60)&&(b.b>=b.n||li<=b.b-120))return;
    }
    __hlBigRender(v);
  },90);
},{passive:true});
var __lastHlText=null;
function __plainMode(on){
  if(on){
    if(!ta.__plain){
      ta.__plain=1;
      var c=getComputedStyle(hl).color;
      ta.style.setProperty('-webkit-text-fill-color',c,'important');
      ta.style.setProperty('color',c,'important');
      hl.style.visibility='hidden';
    }
  }else if(ta.__plain){
    ta.__plain=0;
    ta.style.removeProperty('-webkit-text-fill-color');
    ta.style.removeProperty('color');
    hl.style.visibility='';
  }
}
function refreshHighlight(){
  if(!hl)return;
  var v0=ta.value;
  if(v0!==__lastHlText){__lastHlText=v0;__refreshHighlightCore()}
  __plainMode(false);
}
var __hlFullT=0,__hlFull=0;
function __refreshHighlightCore(){
  if(!hl)return;
  const v=ta.value;
  clearTimeout(__hlFullT);
  if(ta.__plain&&!__hlFull&&v.length>15000&&v.length<=100000){
    var L=v.split('\n'),n=L.length,li=Math.floor((ta.scrollTop/Math.max(1,ta.scrollHeight))*n),a=Math.max(0,li-30),b=Math.min(n,li+150);
    hl.innerHTML=escHtml(L.slice(0,a).join('\n'))+(a?'\n':'')+highlightAll(L.slice(a,b).join('\n'))+(b<n?'\n':'')+escHtml(L.slice(b).join('\n'))+(v.endsWith('\n')?' ':'')+'\n\n\n';
    hl.scrollTop=ta.scrollTop;hl.scrollLeft=ta.scrollLeft;
    __hlFullT=setTimeout(function(){if(ta.value!==v)return;__hlFull=1;try{__refreshHighlightCore()}finally{__hlFull=0}},60);
    return;
  }
  if(v.length>100000){__hlBigRender(v);return}
  hl.innerHTML=(v.length>100000?escHtml(v):highlightAll(v))+(v.endsWith('\n')?' ':'')+'\n\n\n';
  if(v.length<=100000){try{__addColorSwatches(hl)}catch(e){}}
  hl.scrollTop=ta.scrollTop;hl.scrollLeft=ta.scrollLeft;
}

function updateGutter(){
  const n=ta.value.split('\n').length;let s='';
  for(let i=1;i<=n;i++)s+=i+'\n';
  gutter.textContent=s;gutter.scrollTop=ta.scrollTop;
}
function syncScroll(){gutter.scrollTop=ta.scrollTop;hl.scrollTop=ta.scrollTop;hl.scrollLeft=ta.scrollLeft}
ta.addEventListener('scroll',syncScroll);
(function(){
  if(!(window.CSS&&CSS.highlights&&typeof Highlight!=='undefined'))return;
  var st=document.createElement('style');
  st.textContent='::highlight(mbsel){background-color:rgba(122,162,255,.38)}#editorTextarea::selection{background:transparent!important}';
  document.head.appendChild(st);
  function pos(off){
    var w=document.createTreeWalker(hl,NodeFilter.SHOW_TEXT),n,acc=0,last=null;
    while((n=w.nextNode())){var l=n.nodeValue.length;if(off<=acc+l)return [n,off-acc];acc+=l;last=n}
    return last?[last,last.nodeValue.length]:null;
  }
  function upd(){
    try{
      if(document.activeElement!==ta||ta.selectionStart===ta.selectionEnd){CSS.highlights.delete('mbsel');return}
      if(searchBar.classList.contains('open')&&matchIndex>=0&&matches[matchIndex]===ta.selectionStart&&ta.selectionEnd-ta.selectionStart===matchLens[matchIndex]){CSS.highlights.delete('mbsel');return}
      var a=pos(ta.selectionStart),b=pos(ta.selectionEnd);
      if(!a||!b){CSS.highlights.delete('mbsel');return}
      var r=new Range();r.setStart(a[0],a[1]);r.setEnd(b[0],b[1]);
      CSS.highlights.set('mbsel',new Highlight(r));
    }catch(e){}
  }
  document.addEventListener('selectionchange',upd);
  ta.addEventListener('blur',upd);
  ta.addEventListener('input',function(){setTimeout(upd,80)});
})();
(function(){
  var st=document.createElement('style');st.id='mbSelStyle';
  st.textContent='.editor-code.mb-sel .editor-hl{visibility:hidden!important}.editor-code.mb-sel #editorTextarea{color:var(--mb-sel-fg,#e6e6e8)!important;-webkit-text-fill-color:var(--mb-sel-fg,#e6e6e8)!important}';
  document.head.appendChild(st);
  function upd(){
    var code=ta.parentNode;if(!code)return;
    var on=false;
    if(on&&!code.classList.contains('mb-sel')){try{ta.style.setProperty('--mb-sel-fg',getComputedStyle(hl).color)}catch(e){}}
    code.classList.toggle('mb-sel',on);
    if(on)syncScroll();
  }
  document.addEventListener('selectionchange',upd);
  ta.addEventListener('blur',upd);
  ta.addEventListener('focus',upd);
})();
var __ksRaf=0,__ksUntil=0;
function __keepSynced(){
  __ksUntil=Date.now()+1200;
  if(__ksRaf)return;
  (function loop(){syncScroll();if(Date.now()<__ksUntil)__ksRaf=requestAnimationFrame(loop);else __ksRaf=0})();
}
ta.addEventListener('scroll',__keepSynced,{passive:true});
ta.addEventListener('touchmove',__keepSynced,{passive:true});
function __kbFix(){
  [0,120,350,700].forEach(function(ms){setTimeout(function(){
    try{if(ta.__plain)return;__lastHlText=ta.value;__refreshHighlightCore();updateGutter();syncScroll()}catch(e){}
  },ms)});
}
var __fullH=0,__fhT=0;
ta.addEventListener('focus',function(){var h=shell.offsetHeight;if(h>300&&!__fhT&&!shell.classList.contains('fullscreen'))__fullH=h});
ta.addEventListener('blur',function(){
  if(!__fullH||shell.classList.contains('fullscreen'))return;
  shell.style.height=__fullH+'px';
  clearTimeout(__fhT);
  __fhT=setTimeout(function(){shell.style.height='';__fhT=0},1300);
});

let highlightTimer;
let draftTimer;
let lastLineCount = 0;

ta.addEventListener('input', function() {
  // 1. FAST UPDATES (Instant, but light on the processor)
  updateCursor();
  pushHistory(); 
  markDirty();

  // 2. SMART GUTTER (Only update line numbers if we actually added/removed a line)
  const currentLines = ta.value.split('\n').length;
  if (currentLines !== lastLineCount) {
    updateGutter();
    lastLineCount = currentLines;
  }

  // 3. DELAYED HIGHLIGHT (Wait 200ms after you stop typing to color the text)
  clearTimeout(highlightTimer);
if(ta.value.length<=15000){refreshHighlight()}else{__plainMode(true)}
  highlightTimer = setTimeout(function() {
    refreshHighlight();
  }, 200);

  // 4. DELAYED SAVE (Wait a full second before writing to phone storage)
  clearTimeout(draftTimer);
  draftTimer = setTimeout(function() {
    try{
      if(typeof currentProjectId!=='undefined' && currentProjectId && currentPath){
        localStorage.setItem('mb_draft_'+currentProjectId+'_'+currentPath, ta.value);
      }
    }catch(e){if(!window.__draftWarned){window.__draftWarned=1;toast('File is too big for auto draft. Tap Save often.','error')}}
  }, 1000);
});
/* Long files: check that a big paste was not cut short */
ta.addEventListener('paste',function(e){
  var cd=e.clipboardData,t=cd&&cd.getData?cd.getData('text'):'';
  if(!t||t.length<5000)return;
  t=t.replace(/\r\n?/g,'\n');
  var want=ta.value.length-(ta.selectionEnd-ta.selectionStart)+t.length;
  setTimeout(function(){
    var got=ta.value.length;
    if(got<want)toast('Paste cut short: got '+got+' of '+want+' characters. Paste in smaller parts.','error');
    else toast('Pasted '+t.split('\n').length+' lines','success');
  },400);
});
ta.addEventListener('click',updateCursor);
ta.addEventListener('keyup',updateCursor);

/* Long files: keep undo history under about 6 million characters so big files do not eat the phone memory */
function trimHist(){
  var tot=0,i;
  for(i=0;i<undoStack.length;i++)tot+=undoStack[i].length;
  while(undoStack.length>2&&(undoStack.length>60||tot>6000000)){tot-=undoStack[0].length;undoStack.shift()}
}
function pushHistory(force){
  const now=Date.now();
  if(!force&&now-lastPush<300)return;lastPush=now;
  const v=ta.value;
  if(undoStack.length&&undoStack[undoStack.length-1]===v)return;
  undoStack.push(v);trimHist();
redoStack=[];
if(currentPath) fileHistories[currentPath] = { undo: undoStack.slice(), redo: [] };
updateBtns();
}
function updateBtns(){undoBtn.disabled=undoStack.length<2;redoBtn.disabled=!redoStack.length}
undoBtn.onclick=function(){
  if(undoStack.length<2)return;
  redoStack.push(undoStack.pop());
  ta.value=undoStack[undoStack.length-1];
  if(currentPath) fileHistories[currentPath] = { undo: undoStack.slice(), redo: redoStack.slice() };
  updateGutter();refreshHighlight();markDirty();updateBtns()
};
redoBtn.onclick=function(){
  if(!redoStack.length)return;
  const n=redoStack.pop();
  undoStack.push(n);
  ta.value=n;
  if(currentPath) fileHistories[currentPath] = { undo: undoStack.slice(), redo: redoStack.slice() };
  updateGutter();refreshHighlight();markDirty();updateBtns()
};
ta.addEventListener('keydown',function(e){
  if((e.ctrlKey||e.metaKey)&&e.key==='z'&&!e.shiftKey){e.preventDefault();undoBtn.click()}
  if((e.ctrlKey||e.metaKey)&&(e.key==='y'||(e.key==='z'&&e.shiftKey))){e.preventDefault();redoBtn.click()}
  if((e.ctrlKey||e.metaKey)&&e.key==='f'){e.preventDefault();openSearch()}
  if(e.key==='Tab'){e.preventDefault();const s=ta.selectionStart,en=ta.selectionEnd;
    ta.value=ta.value.slice(0,s)+'  '+ta.value.slice(en);
    ta.selectionStart=ta.selectionEnd=s+2;updateGutter();refreshHighlight();pushHistory(true);markDirty()}
});

function openSearch(){searchBar.classList.add('open');searchInput.focus();searchInput.select()}
function clearMatchSel(){try{var e0=ta.selectionEnd;ta.setSelectionRange(e0,e0);saveEdSel()}catch(x){}}
function closeSearch(){window.__edLastFocus=null;__esMark(null);searchBar.classList.remove('open');matches=[];matchIndex=-1;updateSearchCount();paintMatches();clearMatchSel()}
var __lcC={s:null,l:''},__wsC={s:null,n:'',m:null};
function __lcText(){var s=ta.value;if(s!==__lcC.s){__lcC.s=s;__lcC.l=s.toLowerCase()}return __lcC.l}
function __isWs(c){return c===32||(c>=9&&c<=13)||c===160||c===5760||(c>=8192&&c<=8202)||c===8232||c===8233||c===8239||c===8287||c===12288||c===65279}
function __wsSearch(q){
  try{
    var s=ta.value;
    if(s!==__wsC.s){
      var norm=s.replace(/\s+/g,''),low=norm.toLowerCase(),map=new Int32Array(norm.length),c=0;
      for(var i=0;i<s.length;i++){if(!__isWs(s.charCodeAt(i)))map[c++]=i}
      __wsC={s:s,n:low,m:(c===norm.length&&low.length===norm.length)?map:null};
    }
    if(!__wsC.m)return false;
    var nq0=q.replace(/\s+/g,''),nq=nq0.toLowerCase();
    if(!nq||nq.length!==nq0.length)return false;
    var p=0,ix;
    while((ix=__wsC.n.indexOf(nq,p))!==-1){var st=__wsC.m[ix],en=__wsC.m[ix+nq.length-1]+1;matches.push(st);matchLens.push(en-st);p=ix+nq.length}
    return true;
  }catch(e){return false}
}
function runSearch(){
  const q=searchInput.value;matches=[];matchLens=[];matchIndex=-1;
  const gl=q.match(/^:(\d+)$/);if(gl){goToLine(parseInt(gl[1],10));searchCount.textContent='line '+gl[1];return}
  if(q){const t=__lcText(),n=q.toLowerCase();let i=0;
    while((i=t.indexOf(n,i))!==-1){matches.push(i);matchLens.push(n.length);i+=n.length}
    if(!matches.length&&/\s/.test(q.trim())&&!__wsSearch(q)){
      try{const re=new RegExp(q.trim().split(/\s+/).map(function(w){return w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}).join('\\s+'),'gi');let m;
        while((m=re.exec(ta.value))!==null){matches.push(m.index);matchLens.push(m[0].length);if(m[0].length===0)re.lastIndex++}}catch(e){}
    }}
  updateSearchCount();
  if(matches.length){matchIndex=0;selectMatch()}else{paintMatches();if(!q)clearMatchSel()}
}
function updateSearchCount(){searchCount.textContent=matches.length?(matchIndex+1)+'/'+matches.length:'0/0';try{__dupCheck()}catch(e){}}
function paintMatches(){
  if(!(window.CSS&&CSS.highlights&&window.Highlight))return;
  try{
    CSS.highlights.delete('srch-all');CSS.highlights.delete('srch');
    if(!matches.length)return;
    const nodes=[];let acc=0;const w=document.createTreeWalker(hl,NodeFilter.SHOW_TEXT);let nd;
    while((nd=w.nextNode())){nodes.push({n:nd,a:acc});acc+=nd.nodeValue.length}
    function loc(p,end){for(let i=0;i<nodes.length;i++){const o=nodes[i],L=o.n.nodeValue.length;if(end?p<=o.a+L:p<o.a+L)return [o.n,p-o.a]}return null}
    const all=[];let cur=null;
    matches.forEach(function(s,i){
      if(i>300&&i!==matchIndex)return;
      const a=loc(s,false),b=loc(s+(matchLens[i]||0),true);if(!a||!b)return;
      const r=new Range();r.setStart(a[0],a[1]);r.setEnd(b[0],b[1]);
      if(i===matchIndex)cur=r;else all.push(r);
    });
    if(all.length)CSS.highlights.set('srch-all',new Highlight(...all));
    if(cur)CSS.highlights.set('srch',new Highlight(cur));
  }catch(e){}
}
function goToLine(n){
  const lines=ta.value.split('\n');n=Math.max(1,Math.min(n,lines.length));
  let pos=0;for(let i=0;i<n-1;i++)pos+=lines[i].length+1;
  ta.setSelectionRange(pos,pos+lines[n-1].length);scrollToPosition(pos);updateCursor();
}
function focusSel(){const s=ta.selectionStart,e=ta.selectionEnd;ta.focus({preventScroll:true});ta.setSelectionRange(s,e)}
function edited(){ta.dispatchEvent(new Event('input'));pushHistory(true)}
function replaceOne(){
  if(!matches.length||matchIndex<0){toast('No match to replace','error');return}
  const rv=$('editorReplaceInput').value,s=matches[matchIndex],e=s+(matchLens[matchIndex]||0);
  ta.value=ta.value.slice(0,s)+rv+ta.value.slice(e);
  edited();runSearch();
  const k=matches.findIndex(function(p){return p>=s+rv.length});
  if(matches.length){matchIndex=k<0?0:k;selectMatch();focusSel()}
}
function replaceAll(){
  if(!matches.length){toast('No match to replace','error');return}
  const rv=$('editorReplaceInput').value;let v=ta.value;const n=matches.length;
  for(let i=matches.length-1;i>=0;i--){v=v.slice(0,matches[i])+rv+v.slice(matches[i]+(matchLens[i]||0))}
  ta.value=v;edited();runSearch();toast('Replaced '+n,'success');
}
async function cutMatch(){
  const g=searchInput.value.match(/^:(\d+)$/);
  let s,e;
  if(g){
    const lines=ta.value.split('\n');const n=Math.max(1,Math.min(parseInt(g[1],10),lines.length));
    s=0;for(let i=0;i<n-1;i++)s+=lines[i].length+1;
    e=s+lines[n-1].length+(n<lines.length?1:0);
  }else{
    if(!matches.length||matchIndex<0){if(searchInput.value){toast('No match to cut','error');return}
var __p=ta.selectionStart,__v0=ta.value,__s0=__p>0?__v0.lastIndexOf('\n',__p-1)+1:0,__e0=__v0.indexOf('\n',__p);__e0=__e0<0?__v0.length:__e0+1;if(__e0===__v0.length&&__s0>0&&__v0.charAt(__s0-1)==='\n')__s0--;
window.__edSkipRestore=Date.now()+1500;ta.value=__v0.slice(0,__s0)+__v0.slice(__e0);edited();toast('Deleted line','success');return}
    s=matches[matchIndex];e=s+(matchLens[matchIndex]||0);
{var __v=ta.value,__ls=s>0?__v.lastIndexOf('\n',s-1)+1:0,__le=__v.indexOf('\n',e);if(__le<0)__le=__v.length;if(__ls===s&&__le===e){if(e<__v.length)e=e+1;else if(s>0)s=s-1;}}
{}
  }
  const piece=ta.value.slice(s,e);
  try{
    if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(piece);
    else{const t=document.createElement('textarea');t.value=piece;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();document.execCommand('copy');document.body.removeChild(t)}
  }catch(err){}
  window.__edSkipRestore=Date.now()+1500;
  ta.value=ta.value.slice(0,s)+ta.value.slice(e);
  edited();runSearch();
  const k=matches.findIndex(function(p){return p>=s});
  if(matches.length){matchIndex=k<0?0:k;selectMatch()}
  toast('Cut '+piece.length+' characters','success');
}
if($('editorCutBtn'))$('editorCutBtn').onclick=cutMatch;
(function(){var cb=$('editorCutBtn');if(!cb)return;var t=null,fired=false,swallow=false,sx=0,sy=0;
cb.style.userSelect='none';cb.style.webkitUserSelect='none';cb.style.webkitTouchCallout='none';cb.style.touchAction='none';
async function cutAll(){
  var all=ta.value;
  if(!all){toast('File is empty','error');return}
  var ok=false;
  try{
    if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(all);ok=true}
    else{var x=document.createElement('textarea');x.value=all;x.style.cssText='position:fixed;opacity:0';document.body.appendChild(x);x.select();ok=document.execCommand('copy');document.body.removeChild(x)}
  }catch(err){ok=false}
  if(!ok){toast('Could not copy, nothing was cut','error');return}
  window.__edSkipRestore=Date.now()+1500;
  ta.value='';edited();runSearch();
  toast('Cut all '+all.length+' characters');
}
function clr(){if(t){clearTimeout(t);t=null}}
cb.addEventListener('click',function(e){if(swallow){swallow=false;e.stopImmediatePropagation();e.preventDefault()}},true);
cb.addEventListener('pointerdown',function(e){clr();fired=false;swallow=false;sx=e.clientX;sy=e.clientY;t=setTimeout(function(){t=null;fired=true;try{if(navigator.vibrate)navigator.vibrate(15)}catch(_){}cb.style.background='#34363d'},500)});
cb.addEventListener('pointermove',function(e){if(t&&Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy)>10)clr()});
cb.addEventListener('pointerup',function(){clr();cb.style.background='';if(fired){fired=false;swallow=true;cutAll()}});
['pointercancel','pointerleave'].forEach(function(n){cb.addEventListener(n,function(){clr();fired=false;cb.style.background=''})});
cb.addEventListener('contextmenu',function(e){e.preventDefault()});
})();if($('editorCutBtn'))$('editorCutBtn').onclick=cutMatch;
(function(){var cb=$('editorCutBtn');if(!cb)return;var t=null,fired=false,swallow=false,sx=0,sy=0;
cb.style.userSelect='none';cb.style.webkitUserSelect='none';cb.style.webkitTouchCallout='none';cb.style.touchAction='none';
async function cutAll(){
  var all=ta.value;
  if(!all){toast('File is empty','error');return}
  var ok=false;
  try{
    if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(all);ok=true}
    else{var x=document.createElement('textarea');x.value=all;x.style.cssText='position:fixed;opacity:0';document.body.appendChild(x);x.select();ok=document.execCommand('copy');document.body.removeChild(x)}
  }catch(err){ok=false}
  if(!ok){toast('Could not copy, nothing was cut','error');return}
  window.__edSkipRestore=Date.now()+1500;
  ta.value='';edited();runSearch();
  toast('Cut all '+all.length+' characters');
}
function clr(){if(t){clearTimeout(t);t=null}}
cb.addEventListener('click',function(e){if(swallow){swallow=false;e.stopImmediatePropagation();e.preventDefault()}},true);
cb.addEventListener('pointerdown',function(e){clr();fired=false;swallow=false;sx=e.clientX;sy=e.clientY;t=setTimeout(function(){t=null;fired=true;try{if(navigator.vibrate)navigator.vibrate(15)}catch(_){}cb.style.background='#34363d'},500)});
cb.addEventListener('pointermove',function(e){if(t&&Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy)>10)clr()});
cb.addEventListener('pointerup',function(){clr();cb.style.background='';if(fired){fired=false;swallow=true;cutAll()}});
['pointercancel','pointerleave'].forEach(function(n){cb.addEventListener(n,function(){clr();fired=false;cb.style.background=''})});
cb.addEventListener('contextmenu',function(e){e.preventDefault()});
})();
if($('editorReplaceOne'))$('editorReplaceOne').onclick=replaceOne;
if($('editorReplaceAll'))$('editorReplaceAll').onclick=replaceAll;
var __dupOn=false;
function __dupInfo(){
  var rin=$('editorReplaceInput');if(!rin)return null;
  var rv=rin.value,q=searchInput.value;
  if(!q||/^:\d+$/.test(q)||rv.trim().length<10)return null;
  var v=ta.value,at=[],i=-1,m,k,s,e,bad=[];
  while((i=v.indexOf(rv,i+1))!==-1&&at.length<300)at.push(i);
  if(!at.length)return null;
  for(m=0;m<matches.length;m++){s=matches[m];e=s+(matchLens[m]||0);
    for(k=0;k<at.length;k++){if(at[k]<=s&&e<=at[k]+rv.length){bad.push(m);break}}}
  return {bad:bad,none:!matches.length};
}
function __dupPaint(info){
  var rin=$('editorReplaceInput');if(!rin)return;
  if(!$('editorDupCss')){var st=document.createElement('style');st.id='editorDupCss';st.textContent='#editorReplaceInput.es-dup{border-color:#ff3b4a!important;box-shadow:0 0 0 2px rgba(255,59,74,.35)!important}#editorDupMsg{display:none;flex-basis:100%;box-sizing:border-box;padding:6px 4px 2px;font-size:12px;font-weight:700;line-height:1.4;color:#ff6b75}#editorDupMsg.on{display:block}';document.head.appendChild(st)}
  var msg=$('editorDupMsg');
  if(!msg){msg=document.createElement('div');msg.id='editorDupMsg';searchBar.appendChild(msg)}
  var on=!!(info&&(info.bad.length||info.none));
  rin.classList.toggle('es-dup',on);msg.classList.toggle('on',on);
  if(on)msg.textContent=info.bad.length?(info.bad.length===matches.length?'Already in the file. Replacing here would add it twice, so it was not applied.':info.bad.length+' of '+matches.length+' matches already contain this text. Those will be skipped.'):'This text is already in the file. This edit was probably applied before.';
}
function __dupCheck(){var info=__dupInfo();__dupOn=!!(info&&info.bad.length);__dupPaint(info)}
function __dupGuard(idx){
  var info=__dupInfo();__dupOn=!!(info&&info.bad.length);__dupPaint(info);
  if(info&&info.bad.indexOf(idx)>-1){toast('Already in the file. Not applied again.','error');return true}
  return false;
}
(function(){var r=$('editorReplaceInput');if(r)r.addEventListener('input',function(){__dupCheck()})})();
function __esClear(){var r=$('editorReplaceInput');searchInput.value='';if(r)r.value='';searchInput.dispatchEvent(new Event('input'));if(r)r.dispatchEvent(new Event('input'));searchInput.focus();setTimeout(function(){searchInput.focus()},60)}
void 0;
(function(){function wrap(b){if(!b)return;var n=0;b.addEventListener('click',function(){n=matches.length},true);b.addEventListener('click',function(){if(n&&!__dupOn)__esClear();n=0})}wrap($('editorReplaceOne'));wrap($('editorReplaceAll'))})();
(function(){var r=$('editorReplaceInput'),t=0,pl={s:0,r:0};if(!r)return;function go(e){var el=e&&e.target,k=el===r?'r':'s',L=el?el.value.length:0,jump=L-pl[k];pl[k]=L;var fast=e&&(/^insertFrom(Paste|Drop)/.test(e.inputType||'')||(e.data&&e.data.length>1)||jump>1);clearTimeout(t);t=setTimeout(function(){var q=searchInput.value;if(!searchBar.classList.contains('open')||!q||!r.value||/^:\d+$/.test(q))return;runSearch();if(matches.length===1&&!__dupOn){replaceOne();__esClear()}},fast?0:450)}searchInput.addEventListener('input',go);r.addEventListener('input',go)})();
function __quiet(pos){
  try{if(window.__edSetCaret)window.__edSetCaret(pos)}catch(_){}
  function go(){
    try{CSS.highlights.delete('srch-all');CSS.highlights.delete('srch')}catch(_){}
    try{ta.setSelectionRange(pos,pos)}catch(_){}
  }
  go();requestAnimationFrame(go);setTimeout(go,80);
}
function replaceOne(){
  if(!matches.length||matchIndex<0){toast('No match to replace','error');return}
  const rv=$('editorReplaceInput').value,s=matches[matchIndex],e=s+(matchLens[matchIndex]||0);
  const st=ta.scrollTop,sl=ta.scrollLeft;
  ta.value=ta.value.slice(0,s)+rv+ta.value.slice(e);
  edited();runSearch();
  const end=s+rv.length;
  let k=matches.findIndex(function(p){return p>=end});
  if(k<0)k=matches.findIndex(function(p){return p<s});
  matchIndex=k;
  ta.scrollTop=st;ta.scrollLeft=sl;syncScroll();
  updateSearchCount();
  __quiet(end);if(!matches.length)__esClear();
}
function replaceAll(){
  if(!matches.length){toast('No match to replace','error');return}
  const rv=$('editorReplaceInput').value;let v=ta.value;const n=matches.length;
  const st=ta.scrollTop,sl=ta.scrollLeft;
  for(let i=matches.length-1;i>=0;i--){v=v.slice(0,matches[i])+rv+v.slice(matches[i]+(matchLens[i]||0))}
  ta.value=v;edited();
  matches=[];matchLens=[];matchIndex=-1;updateSearchCount();
  ta.scrollTop=st;ta.scrollLeft=sl;syncScroll();
  __quiet(0);__esClear();
  toast('Replaced '+n,'success');
}
var __fastT=0;
function __fastApply(nv,caret){
  var old=ta.value,st=ta.scrollTop,sl=ta.scrollLeft;
  ta.value=nv;ta.scrollTop=st;ta.scrollLeft=sl;
  try{sideSched()}catch(_){}
  __plainMode(true);
  if(undoStack[undoStack.length-1]!==old)undoStack.push(old);
  undoStack.push(nv);trimHist();redoStack=[];
  if(currentPath)fileHistories[currentPath]={undo:undoStack.slice(),redo:[]};
  updateBtns();markDirty();
  try{ta.setSelectionRange(caret,caret);if(window.__edSetCaret)window.__edSetCaret(caret)}catch(_){}
  clearTimeout(__fastT);
  __fastT=setTimeout(function(){
    __lastHlText=null;updateGutter();refreshHighlight();updateCursor();
    try{if(typeof currentProjectId!=='undefined'&&currentProjectId&&currentPath)localStorage.setItem('mb_draft_'+currentProjectId+'_'+currentPath,ta.value)}catch(e){}
  },120);
}
function __fastDone(){
  matches=[];matchLens=[];matchIndex=-1;updateSearchCount();
  try{CSS.highlights.delete('srch-all');CSS.highlights.delete('srch')}catch(_){}
}
function replaceOne(){
  if(!matches.length||matchIndex<0){toast('No match to replace','error');return}
  var rv=$('editorReplaceInput').value,v=ta.value,s=matches[matchIndex],e=s+(matchLens[matchIndex]||0);
  if(__dupGuard(matchIndex))return;
  __fastApply(v.slice(0,s)+rv+v.slice(e),s+rv.length);
  __fastDone();
}
function replaceAll(){
  if(!matches.length){toast('No match to replace','error');return}
  var rv=$('editorReplaceInput').value,v=ta.value,n=matches.length,parts=[],last=0;
  var __di=__dupInfo(),sk={},nsk=0;
  if(__di&&__di.bad.length){__di.bad.forEach(function(b){sk[b]=1;nsk++});if(nsk===n){__dupOn=true;__dupPaint(__di);toast('Already in the file. Nothing was applied.','error');return}}
  for(var i=0;i<n;i++){parts.push(v.slice(last,matches[i]));parts.push(sk[i]?v.slice(matches[i],matches[i]+(matchLens[i]||0)):rv);last=matches[i]+(matchLens[i]||0)}n-=nsk;if(nsk)toast(nsk+' already applied, skipped','error');
  parts.push(v.slice(last));
  __fastApply(parts.join(''),0);
  __fastDone();
  toast('Replaced '+n,'success');
}
function scrollToPosition(pos){
  const cs=getComputedStyle(ta);
  const lh=parseFloat(cs.lineHeight)||(parseFloat(cs.fontSize)*1.55)||20;
  const before=ta.value.slice(0,pos);
  const lineNum=before.split('\n').length;
  ta.scrollTop=Math.max(0,((typeof window.__mbWrapRow==='function'&&window.__mbWrapRow(pos)||lineNum)-3)*lh);
  const col=pos-before.lastIndexOf('\n')-1;
  ta.scrollLeft=Math.max(0,col*(parseFloat(cs.fontSize)||13)*0.6-ta.clientWidth/3);
  syncScroll();
}
function selectMatch(){
  if(matchIndex<0||matchIndex>=matches.length)return;
   const s=matches[matchIndex],en=s+(matchLens[matchIndex]||searchInput.value.length);
  ta.setSelectionRange(s,en);
   scrollToPosition(s);[60,250,600].forEach(function(ms){setTimeout(function(){if(matches[matchIndex]===s)scrollToPosition(s)},ms)});paintMatches();
  updateSearchCount();
}
var __rsN=0;
function __jumpIfPending(){if(!window.__srchJump)return;window.__srchJump=false;var r=$('editorReplaceInput');if(r&&matches.length>0&&!/^:\d+$/.test(searchInput.value))r.focus()}
searchInput.addEventListener('input',function(e){
  var big=searchInput.value.length>150||/^insertFrom(Paste|Drop)/.test((e&&e.inputType)||'');
  window.__srchDeferred=big;
  if(!big||/^:\d+$/.test(searchInput.value)){runSearch();return}
  var tok=++__rsN;
  requestAnimationFrame(function(){setTimeout(function(){if(tok!==__rsN)return;runSearch();__jumpIfPending()},0)});
});
try{(function(){var pv='';window.__srchMode=null;searchInput.addEventListener('input',function(e){var v=searchInput.value,it=(e&&e.inputType)||'';if(!v){pv='';window.__srchMode=null;return}var bulkOp=/^insertFrom(Paste|Drop)/.test(it);if(pv===''||(bulkOp&&v.indexOf(pv)<0)){var m=(v.length>=2)?'bulk':'hand';window.__srchMode=m;pv=v;if(m==='bulk'){window.__srchJump=true;if(!window.__srchDeferred)setTimeout(__jumpIfPending,0)}return}pv=v})})()}catch(e){}
(function(){
  // 1. INSTANT PASTE: Check the actual text instantly to bypass search lag

  var n=0, pv='';
  searchInput.addEventListener('input', function(e){
    n++;
    var v = searchInput.value;
    var jump = v.length - pv.length;
    pv = v;
    
    if (v.length < 3 && jump < 3) return;
    if (false) {
      setTimeout(function(){
        var r = $('editorReplaceInput');
        if (r && matches.length > 0 && !/^:\d+$/.test(searchInput.value)) r.focus();
      }, 60);
      return;
    }
    
    var k = n;
    setTimeout(function(){
      var r = $('editorReplaceInput');
      // 2. TYPING: Ensure there are matches before jumping
      if(false) {
        r.focus();
      }
    }, 10); 
  });
})();
(function(){var pl=0,tk=0;searchInput.addEventListener('input',function(){var v=searchInput.value,jump=v.length-pl;pl=v.length;if(!v||/^:\d+$/.test(v)||jump<3)return;var my=++tk,tries=0,r=$('editorReplaceInput');var iv=setInterval(function(){tries++;if(my!==tk||!r||tries>30){clearInterval(iv);return}if(matches.length>0){clearInterval(iv);if(document.activeElement!==r)r.focus()}},50)})})();
[searchInput,$('editorReplaceInput')].forEach(function(el){if(!el)return;function top0(){el.scrollTop=0}el.addEventListener('blur',function(){top0();setTimeout(top0,50)})});
var __esInputs=[searchInput,$('editorReplaceInput')];
function __esMark(el){__esInputs.forEach(function(i){if(i)i.classList.toggle('es-active',i===el)})}
__esInputs.forEach(function(i){if(i)i.addEventListener('focus',function(){__esMark(i)})});
ta.addEventListener('focus',function(){__esMark(null)});
(function(){var lastTouch=0,done=false;document.addEventListener('touchstart',function(){lastTouch=Date.now();done=false},true);__esInputs.forEach(function(el){if(!el)return;el.addEventListener('blur',function(){setTimeout(function(){if(done||document.hidden||(window.__pvOn&&window.__pvOn())||Date.now()-lastTouch<500)return;if(!searchBar.classList.contains('open')||el.className.indexOf('es-active')<0)return;if(document.activeElement&&document.activeElement!==document.body)return;done=true;el.focus({preventScroll:true})},150)})})})();
searchInput.addEventListener('keydown',function(e){
  if(e.key==='Enter'){e.preventDefault();e.shiftKey?prevMatch():nextMatch()}
  if(e.key==='Escape')closeSearch();
});
function nextMatch(){const g=searchInput.value.match(/^:(\d+)$/);if(g){goToLine(parseInt(g[1],10));return}if(!matches.length)return;matchIndex=(matchIndex+1)%matches.length;selectMatch()}
function prevMatch(){if(!matches.length)return;matchIndex=(matchIndex-1+matches.length)%matches.length;selectMatch()}
$('editorSearchNext').onclick=function(){nextMatch();focusSel()};
$('editorSearchPrev').onclick=function(){prevMatch();focusSel()};
$('editorSearchClose').onclick=closeSearch;
(function(){
  function jump(top){
    try{ta.focus({preventScroll:true})}catch(_){}
    var p=top?0:ta.value.length;
    ta.setSelectionRange(p,p);
    function go(){ta.scrollTop=top?0:ta.scrollHeight;ta.scrollLeft=0;syncScroll()}
    go();setTimeout(go,30);
  }
  function lp(btn,top){
    if(!btn)return;
    var t=null,swallow=false,sx=0,sy=0;
    btn.style.userSelect='none';btn.style.webkitUserSelect='none';btn.style.webkitTouchCallout='none';btn.style.touchAction='none';
    function clr(){if(t){clearTimeout(t);t=null}}
    btn.addEventListener('click',function(e){if(swallow){swallow=false;e.stopImmediatePropagation();e.preventDefault()}},true);
    btn.addEventListener('pointerdown',function(e){clr();swallow=false;sx=e.clientX;sy=e.clientY;t=setTimeout(function(){t=null;swallow=true;try{if(navigator.vibrate)navigator.vibrate(15)}catch(_){}jump(top)},500)});
    btn.addEventListener('pointermove',function(e){if(t&&Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy)>10)clr()});
    ['pointerup','pointercancel','pointerleave'].forEach(function(n){btn.addEventListener(n,clr)});
    btn.addEventListener('contextmenu',function(e){e.preventDefault()});
  }
  lp($('editorSearchPrev'),true);
  lp($('editorSearchNext'),false);
})();
$('editorSearchBtn').onclick=function(){searchBar.classList.contains('open')?closeSearch():openSearch()};

var __ucT=0;
function updateCursor(){
  if(__ucT)return;
  __ucT=requestAnimationFrame(function(){__ucT=0;updateCursorNow()});
}
function updateCursorNow(){
  const p=ta.selectionStart,b=ta.value.slice(0,p);
  const line=b.split('\n').length,col=p-b.lastIndexOf('\n');
  cursorInfo.textContent='Ln '+line+', Col '+col;
}

function refreshFileList(){
  if(typeof files==='undefined')return;
  const tf=files.filter(function(f){return f.text!=null});
  const cur=currentPath;fileSelect.innerHTML='';
  if(!tf.length){fileSelect.add(new Option(window.__edLoading?'':'No files loaded',''));fileSelect.classList.toggle('ed-skel',!!window.__edLoading);return}
  fileSelect.classList.remove('ed-skel');
  tf.forEach(function(f){fileSelect.add(new Option(f.path,f.path))});
  const pid=(typeof currentProjectId!=='undefined')?currentProjectId:'';
  const cf=cur?tf.find(function(f){return f.path===cur}):null;
  if(cf&&pid===window.__edPid){fileSelect.value=cur;if(!dirty&&cf.text!==originalText)loadFile(cur);return}
  window.__edPid=pid;
  let want='';try{const sf=JSON.parse(localStorage.getItem('mb_file')||'null');if(sf&&sf.pid===pid)want=sf.path}catch(e){}
  const pick=tf.find(function(f){return f.path===want})||tf[0];
  if(pick)loadFile(pick.path);
}
function loadFile(path){
  const f=files.find(function(x){return x.path===path});if(!f||f.text==null)return;
  if(path!==currentPath&&searchBar.classList.contains('open')){
  var q=searchInput.value;
  if(q&&!/^:\d+$/.test(q)){
    runSearch();
    // Auto jump to replace when switching files with an active search query
    if(false){
      var r=$('editorReplaceInput');
      if(r) r.focus();
    }
  }else{
    matches=[];matchLens=[];matchIndex=-1;updateSearchCount();paintMatches();
  }
}
  if(currentPath&&currentPath!==path)window.__mbPrevFile=currentPath;currentPath=path;
  
  let savedText = f.text;
  try{
    const draft = localStorage.getItem('mb_draft_'+(typeof currentProjectId!=='undefined'?currentProjectId:'')+'_'+path);
    if(draft !== null && draft !== undefined) savedText = draft;
  }catch(e){}

  ta.value=savedText;originalText=f.text;dirty=(savedText !== f.text);

// RESTORE UNDO/REDO HISTORY FOR THIS FILE
if(!fileHistories[path]) fileHistories[path] = { undo: [savedText], redo: [] };
undoStack = fileHistories[path].undo.slice();
redoStack = fileHistories[path].redo.slice();
updateBtns();
  updateGutter();updateCursor();refreshHighlight();
  status.textContent=path;fileSelect.value=path;
  if(searchBar.classList.contains('open')){
    var q2=searchInput.value;
    if(q2&&!/^:\d+$/.test(q2)){
      runSearch();
      if(matches.length){
        var r2=(window.__srchMode==='bulk')?$('editorReplaceInput'):null,tries=0;
        var iv2=setInterval(function(){
          tries++;
          if(!r2||document.activeElement===r2||tries>40){clearInterval(iv2);return}
          r2.focus({preventScroll:true});
        },100);
      }
    }
  }
  try{localStorage.setItem('mb_file',JSON.stringify({pid:(typeof currentProjectId!=='undefined'?currentProjectId:''),path:path}))}catch(e){}
  renderPreview();
}
function markDirty(){dirty=(ta.value!==originalText);status.textContent=currentPath+(dirty?' •':'');if(!dirty){try{if(typeof currentProjectId!=='undefined'&&currentProjectId&&currentPath)localStorage.removeItem('mb_draft_'+currentProjectId+'_'+currentPath)}catch(e){}}}

(function(){var M={js:['JS','#F7DF1E','#111'],mjs:['JS','#F7DF1E','#111'],cjs:['JS','#F7DF1E','#111'],jsx:['JSX','#20232A','#61DAFB'],ts:['TS','#3178C6','#fff'],tsx:['TSX','#20232A','#3FA9F5'],html:['<>','#E34F26','#fff'],htm:['<>','#E34F26','#fff'],css:['CSS','#2965F1','#fff'],scss:['SC','#CF649A','#fff'],json:['{}','#CBCB41','#222'],py:['PY','#3776AB','#FFD43B'],md:['MD','#6B7280','#fff'],txt:['TXT','#7B8089','#fff'],xml:['XML','#F08A24','#fff'],svg:['SVG','#FFB13B','#222'],png:['IMG','#2FA66A','#fff'],jpg:['IMG','#2FA66A','#fff'],jpeg:['IMG','#2FA66A','#fff'],gif:['GIF','#2FA66A','#fff'],webp:['IMG','#2FA66A','#fff'],ico:['ICO','#2FA66A','#fff'],java:['JV','#E76F00','#fff'],kt:['KT','#7F52FF','#fff'],php:['PHP','#777BB4','#fff'],sh:['$_','#3B3F47','#7CFC9A'],yml:['YML','#CB171E','#fff'],yaml:['YML','#CB171E','#fff'],sql:['SQL','#E38C00','#fff'],c:['C','#5C6BC0','#fff'],cpp:['C+','#00599C','#fff'],h:['H','#5C6BC0','#fff'],go:['GO','#00ADD8','#fff'],rs:['RS','#B7410E','#fff'],rb:['RB','#CC342D','#fff'],csv:['CSV','#1E8E5A','#fff']};window.__mbFI=function(p,s){var n=String(p||'').split('/').pop().toLowerCase(),e=n.indexOf('.')>-1?n.split('.').pop():'',d=M.hasOwnProperty(e)?M[e]:[e?e.slice(0,3).toUpperCase():'\u2022','#5A5E69','#fff'],l=d[0],f=l.length===1?14:l.length===2?11:l.length===3?8.2:7;l=l.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');return '<svg viewBox="0 0 24 24" width="'+s+'" height="'+s+'" style="flex:none"><rect x="1" y="1" width="22" height="22" rx="5.5" fill="'+d[1]+'"/><text x="12" y="'+(12+f*0.36)+'" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="'+f+'" fill="'+d[2]+'">'+l+'</text></svg>'};var sel=fileSelect,row=sel.parentNode;if(!row)return;var cs2=document.createElement('style');cs2.textContent='#editorFileSelect{padding-left:38px!important}';document.head.appendChild(cs2);var ic=document.createElement('span');ic.id='mbSelIc';ic.style.cssText='position:absolute;pointer-events:none;display:flex;z-index:3;opacity:0;transition:opacity .15s ease';row.appendChild(ic);var last='';function pos(){var r=sel.getBoundingClientRect(),q=row.getBoundingClientRect();ic.style.left=(r.left-q.left+11)+'px';ic.style.top=(r.top-q.top+(r.height-20)/2)+'px'}function upd(){var p=sel.value||'';if(!p||sel.classList.contains('ed-skel')){ic.style.opacity='0';last='';return}if(p!==last){last=p;ic.innerHTML=window.__mbFI(p,20)}ic.style.opacity='1';pos()}sel.addEventListener('change',upd);window.addEventListener('resize',pos);if(window.ResizeObserver)new ResizeObserver(pos).observe(sel);setInterval(upd,350);upd();setTimeout(upd,300);new MutationObserver(function(ms){ms.forEach(function(m){[].slice.call(m.addedNodes).forEach(function(n){if(n.nodeType===1&&n.tagName==='DIV'&&n.style.position==='absolute'){var o=n.firstChild;if(o&&o.style)o.style.left='38px';var i=n.querySelector('input');if(i)i.style.paddingLeft='38px'}})})}).observe(row,{childList:true})})();async function saveFile(){
  if(!currentPath)return;
  const f=files.find(function(x){return x.path===currentPath});
  if(!f)return;

  const changed=(ta.value!==originalText);
  if(!changed){
    dirty=false;
    status.textContent=currentPath;
    toast('No changes');
    return;
  }

  f.text=ta.value;f.blob=null;dirty=false;
  try{var __ep=(typeof currentProjectId!=='undefined'&&currentProjectId)||'',__en=Date.now();['mb_fp_e_','mb_fm_e_'].forEach(function(k){var o={};try{o=JSON.parse(localStorage.getItem(k+__ep)||'{}')||{}}catch(e0){}o[currentPath]=__en;localStorage.setItem(k+__ep,JSON.stringify(o))})}catch(e){}
  if(f.uri&&window.FolderAccess&&FolderAccess.available){try{await FolderAccess.saveFile(f,f.text);toast('Saved to phone file','success')}catch(err){toast('Could not save to phone file: '+String(err&&err.message||err),'error')}}
originalText=ta.value;

try{
  if(typeof currentProjectId!=='undefined' && currentProjectId){
    localStorage.removeItem('mb_draft_'+currentProjectId+'_'+currentPath);
  }
}catch(e){}
status.textContent=currentPath+' •';
  if(typeof window.saveCurrentProject==='function'){
    try{
      toast('Saved');status.textContent=currentPath+' Saved';await window.saveCurrentProject();
      if(typeof window.logHistory==='function'){
        window.logHistory({type:'edit',path:currentPath,note:'Edited file',text:f.text.length<300000?f.text:undefined});
      }
      status.textContent=currentPath+' Saved';
      void 0;
      setTimeout(function(){status.textContent=currentPath},1500);
    }catch(e){toast('Save failed: '+((e&&e.message)||e),'error')}
  }
  if(typeof render==='function')render();
}
(function(){var nb=$('editorNewBtn'),t=null,sx=0,sy=0;if(!nb)return;
function clr(){if(t){clearTimeout(t);t=null}}
nb.addEventListener('click',function(e){if(nb.__lpFire)return;if(nb.__swallow){nb.__swallow=false;e.stopImmediatePropagation();e.preventDefault()}},true);
nb.addEventListener('pointerdown',function(e){clr();nb.__swallow=false;sx=e.clientX;sy=e.clientY;t=setTimeout(function(){t=null;try{if(navigator.vibrate)navigator.vibrate(15)}catch(_){}window.__mbForceCreate=true;nb.__lpFire=true;nb.click();nb.__lpFire=false;nb.__swallow=true},500)});
nb.addEventListener('pointermove',function(e){if(t&&Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy)>10)clr()});
['pointerup','pointercancel','pointerleave'].forEach(function(n){nb.addEventListener(n,clr)});
nb.addEventListener('contextmenu',function(e){e.preventDefault()});
})();
window.__inlineFileName=function(){return new Promise(function(res){
  var sel=fileSelect,done=false,row=sel.parentNode,arr=document.getElementById('mbSelArr');
  var cs=getComputedStyle(sel);var setTimeout=function(f,t){return window.setTimeout(f,t===160?0:t)};
  function curText(){return sel.selectedIndex>=0?sel.options[sel.selectedIndex].text:''}
  var ov=document.createElement('div');
  ov.style.cssText='position:absolute;z-index:2;overflow:hidden;box-sizing:border-box;border-radius:'+cs.borderRadius+';left:'+sel.offsetLeft+'px;top:'+sel.offsetTop+'px;width:'+sel.offsetWidth+'px;height:'+sel.offsetHeight+'px;font-size:'+cs.fontSize+';font-weight:'+cs.fontWeight+';font-family:'+cs.fontFamily+';color:'+cs.color;
  var old=document.createElement('div');
  old.textContent=curText();
  old.style.cssText='position:absolute;left:13px;right:34px;top:0;bottom:0;line-height:'+sel.offsetHeight+'px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:transform .22s ease,opacity .22s ease';
  var inp=document.createElement('input');
  inp.type='text';inp.placeholder='File name, e.g. pages/about.html';inp.setAttribute('autocomplete','off');inp.setAttribute('autocapitalize','off');inp.spellcheck=false;
  inp.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;box-sizing:border-box;margin:0;background:transparent;border:0;outline:0;box-shadow:none;appearance:none;-webkit-appearance:none;color:inherit;font:inherit;padding:0 12px 0 13px;opacity:0;transform:translateX(100%);transition:transform .22s ease,opacity .22s ease;';
  inp.name='mb_new_file_path';inp.id='mbNewFilePath';inp.setAttribute('autocomplete','nope');inp.setAttribute('aria-autocomplete','none');inp.setAttribute('data-lpignore','true');inp.setAttribute('data-form-type','other');inp.setAttribute('enterkeyhint','done');
ov.appendChild(old);ov.appendChild(inp);row.appendChild(ov);
  sel.style.color='transparent';
  if(arr){arr.style.transition='transform .2s ease,opacity .22s ease';arr.style.opacity='0'}
  void old.offsetWidth;
  old.style.transform='translateX(-110%)';old.style.opacity='0';inp.style.opacity='1';inp.style.transform='none';setTimeout(function(){inp.focus()},50);
  setTimeout(function(){
    if(done)return;
    void inp.offsetWidth;
    inp.style.opacity='1';inp.style.transform='none';
    inp.focus();
  },200);
  function end(commit){
    if(done)return;done=true;
    document.removeEventListener('pointerdown',away,true);
    var v=inp.value;
    inp.style.opacity='0';inp.style.transform='translateX(40%)';
    setTimeout(function(){
      old.textContent=curText();
      old.style.transition='none';old.style.transform='translateX(-35%)';void old.offsetWidth;old.style.transition='transform .12s ease-out';old.style.transform='none';old.style.opacity='1';inp.style.pointerEvents='none';      old.style.transition='none';old.style.transform='translateX(-35%)';void old.offsetWidth;old.style.transition='transform .12s ease-out';old.style.transform='none';old.style.opacity='1';inp.style.pointerEvents='none';
      var __fs=parseFloat(getComputedStyle(sel).fontSize)||13,__h=sel.offsetHeight;
      sel.style.transition='none';sel.style.height=__h+'px';sel.style.fontSize=__fs+'px';sel.style.color='transparent';void sel.offsetWidth;
      sel.style.transition='none';sel.style.color='transparent';sel.style.fontSize=__fs+'px';
      if(arr)arr.style.opacity='1';
      window.setTimeout(function(){ov.remove();sel.style.transition='';sel.style.height='';sel.style.fontSize='';sel.style.color='';if(arr){arr.style.transition='';arr.style.opacity=''}},130);
    },160);
    res(commit?v:null);
  }
  function away(e){if(e.target!==inp)end(true)}
  inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();end(true)}else if(e.key==='Escape'){end(false)}});
  setTimeout(function(){document.addEventListener('pointerdown',away,true)},350);
})};
window.__inlineFileNameOld=function(){return new Promise(function(res){
  var sel=fileSelect,done=false;
  var inp=document.createElement('input');
  inp.type='text';inp.placeholder='File name, e.g. pages/about.html';inp.setAttribute('autocomplete','off');inp.setAttribute('autocapitalize','off');inp.spellcheck=false;
  inp.className=sel.className.replace('ed-skel','');
  inp.style.cssText='appearance:none;-webkit-appearance:none;background-image:none;color:inherit;font:inherit;padding:0 10px;';
  sel.style.display='none';
  sel.insertAdjacentElement('afterend',inp);
  inp.focus();
  function end(commit){
    if(done)return;done=true;
    document.removeEventListener('pointerdown',away,true);
    var v=inp.value;
    inp.remove();sel.style.display='';
    res(commit?v:null);
  }
  function away(e){if(e.target!==inp)end(true)}
  inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();end(true)}else if(e.key==='Escape'){end(false)}});
  setTimeout(function(){document.addEventListener('pointerdown',away,true)},350);
})};
fileSelect.addEventListener('change',function(e){
  dirty=(ta.value!==originalText);
  if(dirty){fileSelect.value=currentPath;if(window.__nudgeUnsaved)window.__nudgeUnsaved();return}
  loadFile(e.target.value);
});
(function(){
  var row=fileSelect.parentNode,btn=$('editorSaveBtn'),T=[],css=document.createElement('style');
  css.textContent='@keyframes mbUnBounce{0%,100%{transform:translateY(0) scale(1) rotate(0)}12%{transform:translateY(-11px) scale(1.18) rotate(-8deg)}24%{transform:translateY(0) scale(.92) rotate(6deg)}36%{transform:translateY(-5px) scale(1.06) rotate(-4deg)}48%{transform:translateY(0) scale(1) rotate(0)}}'+
  '@keyframes mbUnTxt{0%{opacity:0;transform:translate(-50%,6px) scale(.8)}25%{opacity:1;transform:translate(-50%,-14px) scale(1.05)}75%{opacity:1;transform:translate(-50%,-22px) scale(1)}100%{opacity:0;transform:translate(-50%,-30px) scale(.9)}}'+
  '#editorSaveBtn.mb-unsaved,.et-file-row #editorSaveBtn.mb-unsaved{background:#f01424!important;color:#fff!important;border-radius:50%!important;transition:background .25s ease,color .25s ease}'+
  '#editorSaveBtn.mb-unsaved.mb-b{animation:mbUnBounce .7s ease-out}'+
  '.mbUnTxt{position:fixed;z-index:10050;pointer-events:none;transform:translate(-50%,0);background:#f01424;color:#fff;font:800 12px system-ui,sans-serif;letter-spacing:.3px;padding:4px 10px;border-radius:999px;white-space:nowrap;animation:mbUnTxt .7s ease-out forwards}';
  document.head.appendChild(css);
  function clr(){T.forEach(function(t){clearTimeout(t)});T=[];btn.classList.remove('mb-unsaved','mb-b')}
  function bounce(){
    btn.classList.remove('mb-b');void btn.offsetWidth;btn.classList.add('mb-b');
    try{if(navigator.vibrate)navigator.vibrate(20)}catch(_){}
    var r=btn.getBoundingClientRect(),t=document.createElement('div');
    t.className='mbUnTxt';t.textContent='Unsaved';
    t.style.left=(r.left+r.width/2)+'px';t.style.top=(r.top+2)+'px';
    document.body.appendChild(t);setTimeout(function(){t.remove()},800);
  }
  window.__nudgeUnsaved=function(){
    if(!btn)return;
    clr();btn.classList.add('mb-unsaved');bounce();
    T.push(setTimeout(bounce,900));
    T.push(setTimeout(clr,900+700+2500));
  };
  if(btn)btn.addEventListener('click',clr);
  if(row)row.addEventListener('click',function(e){
    if(e.target!==fileSelect||ta.value===originalText)return;
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
    window.__nudgeUnsaved();
  },true);
})();
$('editorSaveBtn').onclick=saveFile;(function(){var x0=0,y0=0,t0=0,on=false,fired=false;function inBody(t){return !!(t&&t.closest&&t.closest('.editor-body'))}function go(){if(ta.selectionStart!==ta.selectionEnd)return;if(document.getElementById('mbNewFilePath'))return;var pv=window.__mbPrevFile;if(!pv||pv===currentPath)return;if(!Array.prototype.some.call(fileSelect.options,function(o){return o.value===pv}))return;window.__edSkipRestore=Date.now()+1500;try{if(navigator.vibrate)navigator.vibrate(10)}catch(_){}fileSelect.value=pv;fileSelect.dispatchEvent(new Event('change',{bubbles:true}))}document.addEventListener('touchstart',function(e){on=false;fired=false;if(e.touches.length!==1||!inBody(e.target))return;var p=e.touches[0];x0=p.clientX;y0=p.clientY;t0=Date.now();on=true},{passive:true,capture:true});document.addEventListener('touchmove',function(e){if(!on||fired)return;var p=e.touches[0],dx=p.clientX-x0,dy=p.clientY-y0;if(Date.now()-t0>600||Math.abs(dy)>45){on=false;return}if(dx>-80)return;fired=true;on=false;go()},{passive:true,capture:true});['touchend','touchcancel'].forEach(function(n){document.addEventListener(n,function(){on=false},{passive:true,capture:true})})})();
(function(){
  try{ta.setAttribute('autocomplete','off')}catch(_){}
  try{if(!localStorage.getItem('mb_active_project'))ta.value=''}catch(_){}
  function flush(){
    try{
      if(typeof currentProjectId==='undefined'||!currentProjectId||!currentPath)return;
      if(ta.value===originalText)return;
      localStorage.setItem('mb_draft_'+currentProjectId+'_'+currentPath,ta.value);
    }catch(e){}
  }
  window.addEventListener('pagehide',flush);
  window.addEventListener('beforeunload',flush);
  document.addEventListener('visibilitychange',function(){if(document.hidden)flush()});
})();
$('editorNewBtn').onclick=async function(){const choice=window.__mbForceCreate?(window.__mbForceCreate=false,'create'):(window.__addChoice?await window.__addChoice():'create');if(choice==='folder'){window.__newFolderApp();return}if(choice==='import'){window.__importFromPhone();return}if(choice!=='create')return;
  const name=await window.__inlineFileName();
  if(!name||!name.trim())return;
  const p=name.trim();
  if(files.find(function(f){return f.path===p})){toast('File already exists','error');return}
  files.push({path:p,name:p.split('/').pop(),size:0,type:'text/plain',blob:null,text:''});
  files.sort(function(a,b){return a.path.localeCompare(b.path)});
  refreshFileList();loadFile(p);
  if(typeof render==='function')render();
  if(typeof window.saveCurrentProject==='function')window.saveCurrentProject();
  if(typeof window.logHistory==='function')window.logHistory({type:'new',path:p,note:'Created file'});
  toast('Created '+p,'success');
};

(function(){var row=fileSelect.parentNode;if(!row)return;var st=document.createElement('style');st.textContent='#mbSelIc{transition:opacity .2s ease,transform .22s ease!important}#mbSelIc.mbgo{opacity:0!important;transform:translateX(-46px)!important}';document.head.appendChild(st);new MutationObserver(function(ms){ms.forEach(function(m){var i=document.getElementById('mbSelIc');if(!i)return;[].slice.call(m.addedNodes).forEach(function(n){if(n.nodeType===1&&n.tagName==='DIV'&&n.style.position==='absolute')i.classList.add('mbgo')});[].slice.call(m.removedNodes).forEach(function(n){if(n.nodeType===1&&n.tagName==='DIV'&&n.style.position==='absolute'){if(fileSelect.value&&window.__mbFI)i.innerHTML=window.__mbFI(fileSelect.value,20);i.classList.remove('mbgo')}})})}).observe(row,{childList:true})})();function renderPreview(){
  if(window.self!==window.top)return;
  var __pp=$('editorPreviewPane');if(!__pp||!__pp.classList.contains('open')||__pp.classList.contains('away'))return;if(__pp.classList.contains('side')&&sideLive&&!window.__mbForcePv&&sideHot())return;
  if(!currentPath)return;
  const loader=$('editorPreviewLoader');
  if(loader)loader.classList.add('show');
  if(window.__mbSetLd)window.__mbSetLd(true);previewFrame.onload=function(){previewFrame.onload=null};
  pvDraw();
}
$('editorPreviewRefresh').onclick=function(){renderPreview();if(sideLive)sideMark()};
(function(){
var mode='local',cur='',loaded=false,synced=false,tok=0,q=Promise.resolve();
var K='mbLiveUrl',P='/__live/',ui=$('editorPreviewUrl'),od=pvDraw,rf=$('editorPreviewRefresh'),ready=null;
var M={html:'text/html',htm:'text/html',css:'text/css',js:'text/javascript',mjs:'text/javascript',json:'application/json',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',ico:'image/x-icon',mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',m4a:'audio/mp4',mp4:'video/mp4',webm:'video/webm',woff:'font/woff',woff2:'font/woff2',ttf:'font/ttf',txt:'text/plain',xml:'application/xml'};
function gu(){try{return localStorage.getItem(K)||''}catch(e){return ''}}
function su(u){try{localStorage.setItem(K,u)}catch(e){}}
function lurl(p){return P+p.split('/').map(encodeURIComponent).join('/')}
function bs(){var a=$('homeLive');return(a&&!a.hidden&&/^https?:/i.test(a.href))?a.href:gu()}
function host(){try{return new URL(bs()).host}catch(e){return location.host}}
function show(){if(!ui||document.activeElement===ui)return;var v='';if(mode==='ext')v=cur;else if(mode==='local'&&loaded){var l=null,p=pvPath||'';try{l=previewFrame.contentWindow.location}catch(e){}try{if(l&&l.pathname&&l.pathname.indexOf(P)===0)p=decodeURIComponent(l.pathname.slice(P.length))+l.search+l.hash}catch(e){}v=host()+'/'+p}else v=pvPath||'';ui.value=v}
function setLd(on){var ld=$('editorPreviewLoader');if(!ld)return;clearInterval(window.__pvPoll);if(!on){ld.classList.remove('show');ld.classList.remove('cover');return}ld.classList.add('show');var o0=null,t0=Date.now(),r0=0;try{o0=previewFrame.contentDocument}catch(e){}var hide=function(){clearInterval(window.__pvPoll);ld.classList.remove('show');ld.classList.remove('cover')};previewFrame.addEventListener('load',hide,{once:true});window.__pvPoll=setInterval(function(){var d=null;try{d=previewFrame.contentDocument}catch(e){}if(!r0&&d&&d!==o0&&d.readyState!=='loading'&&(d.body||d.documentElement))r0=Date.now();if((r0&&Date.now()-r0>=120)||Date.now()-t0>3500)hide()},40)}
window.__mbSetLd=setLd;
function load(u){setLd(true);previewFrame.removeAttribute('srcdoc');previewFrame.onload=onl;previewFrame.src=u}
function hook(){try{var d=previewFrame.contentDocument;if(!d||d.__mb)return;d.__mb=1;d.addEventListener('click',function(e){if(e.defaultPrevented)return;var t=e.target;if(t&&t.nodeType===3)t=t.parentElement;var a=t&&t.closest?t.closest('a[href]'):null;if(!a||(a.target&&a.target!=='_self'))return;var h=a.getAttribute('href')||'';if(!h||h.charAt(0)==='#'||/^(javascript|mailto|tel|sms|data|blob):/i.test(h))return;var u;try{u=new URL(a.href,d.baseURI)}catch(z){return}if(u.origin===d.location.origin&&u.pathname===d.location.pathname&&u.search===d.location.search&&u.hash)return;e.preventDefault();var ld=$('editorPreviewLoader');if(ld)ld.classList.add('cover');load(u.origin===location.origin&&u.pathname.indexOf(P)!==0?P+u.pathname.replace(/^\//,'')+u.search+u.hash:u.href)},true)}catch(x){}}
function onl(){setLd(false);if(mode!=='local')return;try{var l=previewFrame.contentWindow.location;if(l.protocol!=='about:'&&l.origin===location.origin&&l.pathname.indexOf(P)!==0){previewFrame.src=P+l.pathname.replace(/^\//,'')+l.search;return}}catch(e){}hook();try{var l3=previewFrame.contentWindow.location;if(l3.pathname.indexOf(P)===0)localStorage.setItem('mb_live_pg_'+(typeof currentProjectId!=='undefined'?currentProjectId:''),decodeURIComponent(l3.pathname.slice(P.length))+l3.search+l3.hash)}catch(e){}show()}
function sw(){if(ready)return ready;ready=(async function(){if(!('serviceWorker' in navigator)||!window.caches)throw 0;var r=await navigator.serviceWorker.register('/live-sw.js',{scope:P});var w=r.installing||r.waiting||r.active;if(w&&w.state!=='activated')await new Promise(function(ok){w.addEventListener('statechange',function(){if(w.state==='activated')ok()});setTimeout(ok,4000)})})();ready.catch(function(){ready=null});return ready}
async function sync(all){var c=await caches.open('mb-live');if(all){await caches.delete('mb-live');c=await caches.open('mb-live');var o='';try{o=new URL(bs()).origin}catch(e){}if(o)await c.put('/__live-base',new Response(o,{headers:{'Content-Type':'text/plain'}}))}var list=all?files:files.filter(function(f){return f.path===currentPath});for(var i=0;i<list.length;i++){var f=list[i],x=(f.path.split('.').pop()||'').toLowerCase(),t=M[x]||f.type||'application/octet-stream',body=(f.path===currentPath&&f.text!=null&&ta)?ta.value:(f.blob||(f.text!=null?f.text:''));await c.put(lurl(f.path),new Response(body,{headers:{'Content-Type':t}}))}}
function syncQ(a){q=q.then(function(){return sync(a)},function(){return sync(a)});return q}
function rl(){var u=lurl(pvPath||currentPath||'index.html');setLd(true);previewFrame.onload=onl;try{var l=previewFrame.contentWindow.location;if(l.protocol!=='about:'&&l.pathname.indexOf(P)===0){l.reload();return}}catch(e){}load(u)}
async function loadLocal(p){
mode='local';var my=++tok,qi=p.search(/[?#]/),pp=qi<0?p:p.slice(0,qi),rs=qi<0?'':p.slice(qi);
try{await sw();if(!synced){await syncQ(true);synced=true}}catch(e){mode='doc';loaded=false;toast('Live server not available here. Using the basic preview.','error');od();show();return}
if(my!==tok)return;
loaded=true;if(files.some(function(f){return f.path===pp}))pvPath=pp;
load(lurl(pp)+rs);
setTimeout(function(){if(my!==tok||mode!=='local')return;try{if(previewFrame.contentWindow.location.protocol==='about:'){previewFrame.removeAttribute('srcdoc');previewFrame.removeAttribute('src');load(lurl(pp)+rs)}}catch(e){}},1500)
}
function ext(u){mode='ext';loaded=false;synced=false;tok++;cur=u;su(u);setLd(true);previewFrame.removeAttribute('srcdoc');previewFrame.onload=onl;previewFrame.src=u;if(ui)ui.value=u}
pvDraw=function(){
if(mode==='ext')return;
if(typeof pvIsSvg==='function'&&(pvIsSvg(currentPath)||pvIsSvg(pvPath))){loaded=false;od();return}
var pvT=pvPath||currentPath;
if(pvT&&!/\.(html?|svg|png|jpe?g|gif|webp|ico|mp3|wav|ogg|m4a|mp4|webm|pdf)$/i.test(pvT)){var __pg=(lastPage&&files.some(function(f){return f.path===lastPage})?lastPage:'')||rp('index.html');if(__pg&&mode!=='doc'){pvPath=__pg;pvT=__pg}}
if(pvT&&!/\.(html?|svg|png|jpe?g|gif|webp|ico|mp3|wav|ogg|m4a|mp4|webm|pdf)$/i.test(pvT)){
var pf=files.find(function(x){return x.path===pvT});
var pt=(pvT===currentPath&&ta)?ta.value:(pf&&pf.text!=null?pf.text:null);
var pe=function(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')};
var pm=pt==null?'This file is not text, so it cannot be shown here.':'Preview is not supported for this file type. Showing it as plain text.';
loaded=false;setLd(false);if(window.__mbSetLd)window.__mbSetLd(false);
try{previewFrame.removeAttribute('src')}catch(x){}
try{previewFrame.srcdoc='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;background:#0d0e12;color:#d7d8de}.n{position:sticky;top:0;background:#2a1d10;color:#f5b301;font:700 13px system-ui,sans-serif;padding:12px 14px;border-bottom:1px solid #4a3418}.n small{display:block;margin-top:3px;color:#c9a14a;font-weight:600}pre{margin:0;padding:14px;font:12px/1.55 ui-monospace,Menlo,Consolas,monospace;white-space:pre;overflow:auto;tab-size:2}</style></head><body><div class="n">'+pe(pm)+'<small>'+pe(pvT)+'</small></div><pre>'+(pt==null?'':pe(pt))+'</pre></body></html>'}catch(x){}
try{show()}catch(x){}
return}
if(mode==='doc'){od();show();return}
if(!loaded){var p=pvPath||currentPath,lv='';try{lv=localStorage.getItem('mb_live_pg_'+(typeof currentProjectId!=='undefined'?currentProjectId:''))||''}catch(e){}if(lv&&files.some(function(f){return f.path===lv.split(/[?#]/)[0]}))p=lv;if(p)loadLocal(p);return}
syncQ(false).then(rl)
};
function opn(v){v=(v||'').trim();if(!v)return;if(/^https?:\/\//i.test(v)){ext(v);return}var s=v,h=host();if(s.indexOf(h)===0&&(s.length===h.length||s.charAt(h.length)==='/'))s=s.slice(h.length);var p=s.replace(/^\.?\//,'');if(!/\.(html?|css|js|json|svg|png|jpe?g|gif|webp|ico|mp3|wav|mp4|txt|xml)([?#]|$)/i.test(p)&&/^[^\s\/]+\.[a-z]{2,}([\/?#]|$)/i.test(p)){ext('https://'+v);return}loadLocal(p||pvPath||currentPath||'index.html')}
if(ui){ui.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();opn(ui.value);ui.blur()}};ui.onfocus=function(){setTimeout(function(){try{ui.select()}catch(e){}},0)};ui.onblur=function(){setTimeout(show,50)}}
rf.onclick=function(){if(mode==='ext'&&cur)ext(cur);else if(mode==='local'&&loaded){syncQ(true).then(rl)}else renderPreview()};
$('editorPreviewClose').addEventListener('click',function(){mode='local';loaded=false;synced=false;cur='';tok++;previewFrame.removeAttribute('src');show()});
setInterval(function(){var z=$('editorPreviewPane');if(z&&z.classList.contains('open'))show()},700);
var lastSig='',pd=pvDraw;
function sig(){var n=files.length;return (typeof currentProjectId!=='undefined'?currentProjectId:'')+'|'+n+'|'+(n?files[0].path+'|'+files[n-1].path:'')}
function fresh(){var s=sig();if(s!==lastSig){lastSig=s;synced=false;loaded=false;tok++;if(!files.some(function(f){return f.path===pvPath}))pvPath=currentPath}}
pvDraw=function(){fresh();return pd()};
var r0=rf.onclick;rf.onclick=function(){window.__mbForcePv=1;try{fresh();return r0.apply(this,arguments)}finally{window.__mbForcePv=0}};
function rs0(){mode='local';loaded=false;synced=false;cur='';tok++;previewFrame.removeAttribute('src');show()}
var lastPage='';
var quiet=0,bgBusy=0,pd2=pvDraw;
pvDraw=function(){if(quiet)return;return pd2()};
function rp(p){if(!p||/\/$/.test(p))p=(p||'')+'index.html';var c=[p,p+'.html',p+'/index.html'];for(var i=0;i<c.length;i++){var x=c[i];if(files.some(function(f){return f.path===x}))return x}return ''}
function bg(p){if(!p||p===currentPath)return;if(bgBusy){setTimeout(function(){if(p===lastPage)bg(p)},350);return}var f=files.find(function(x){return x.path===p});if(!f||f.text==null||typeof loadFile!=='function')return;bgBusy=1;setTimeout(function(){if(p!==lastPage||mode!=='local'){bgBusy=0;return}try{quiet=1;loadFile(p)}catch(e){}quiet=0;if(mode==='local')previewFrame.onload=onl;try{if(previewFrame.contentDocument.readyState==='complete')setLd(false)}catch(e){}bgBusy=0},300)}
function track(){if(mode!=='local'||!loaded)return;try{var l=previewFrame.contentWindow.location;if(l.protocol!=='about:'&&l.pathname.indexOf(P)===0){var np=rp(decodeURIComponent(l.pathname.slice(P.length)));if(np&&np!==lastPage){lastPage=np;bg(np)}}}catch(e){}}
var onl0=onl;onl=function(){onl0.apply(this,arguments)};
function spin(){var r={left:0,top:44,width:innerWidth,height:innerHeight-104};try{var b=(ta.parentElement||ta).getBoundingClientRect();if(b.height>80)r=b}catch(e){}var o=document.createElement('div');o.style.cssText='position:fixed;left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px;z-index:10001;background:#0d0e12;display:flex;align-items:center;justify-content:center;opacity:1;transition:opacity .35s ease';o.innerHTML='<div style="width:26px;height:26px;border:3px solid #2a2c34;border-top-color:#CD853F;border-radius:50%;animation:mb-spin .8s linear infinite"></div>';document.body.appendChild(o);return o}
function unspin(o){setTimeout(function(){o.style.opacity='0';setTimeout(function(){o.remove()},380)},450)}
var hk0=hook;
/* link spinner removed */
try{var pn=$('editorPreviewPane');new MutationObserver(function(){if(!pn.classList.contains('open')&&(loaded||synced||mode!=='local')){var lp=lastPage;lastPage='';rs0();var f=lp&&files.find(function(x){return x.path===lp});if(f&&f.text!=null&&lp!==currentPath&&typeof loadFile==='function')setTimeout(function(){loadFile(lp)},50)}}).observe(pn,{attributes:true,attributeFilter:['class']})}catch(e){}
})();
window.__pvOn=function(){var ep=document.getElementById('editorPage');return !!document.querySelector('#editorPreviewPane.open:not(.away):not(.dock),#mbFileSheetBd.open,#mbProjSheetBd.open,#drawer.open')||!!(ep&&ep.hidden)};
(function(){
  function kill(){var a=document.activeElement,m=document.getElementById('modalRoot');if(m&&!m.hidden)return;if(a&&a!==document.body&&/^(TEXTAREA|INPUT|SELECT)$/.test(a.tagName)&&a.blur)a.blur()}
  function killLater(){[0,120,350,700,1200].forEach(function(ms){setTimeout(function(){if(window.__pvOn())kill()},ms)})}
  document.addEventListener('visibilitychange',function(){if(document.hidden)kill();else killLater()});
  window.addEventListener('pagehide',kill);
  window.addEventListener('pageshow',killLater);
var want=null,prevOv=false,KN='#editorPreviewPane.open:not(.away):not(.dock),#mbFileSheetBd.open,#mbProjSheetBd.open,#drawer.open';
function genOv(){var k=document.body.children;for(var i=0;i<k.length;i++){var e=k[i];if(e.tagName!=='DIV'||e.id==='modalRoot'||e.contains(ta)||e.contains(searchInput))continue;var cs=getComputedStyle(e);if(cs.position!=='fixed'||cs.display==='none'||cs.visibility==='hidden'||cs.pointerEvents==='none'||+cs.opacity===0)continue;var r=e.getBoundingClientRect();if(r.width>innerWidth*.8&&r.height>innerHeight*.4)return true}return false}
function ovOpen(){return !!document.querySelector(KN)||genOv()}
function isEd(t){return t===ta||t===searchInput||t===$('editorReplaceInput')}
[ta,searchInput,$('editorReplaceInput')].forEach(function(el){if(!el)return;var f=el.focus;el.focus=function(o){if(ovOpen())return;return f.call(el,o)}});
document.addEventListener('focusin',function(e){if(isEd(e.target)&&ovOpen()){try{e.target.blur()}catch(x){}}},true);
document.addEventListener('focusin',function(e){if(isEd(e.target))want=e.target},true);
document.addEventListener('focusout',function(e){var t=e.target;if(!isEd(t))return;setTimeout(function(){if(want===t&&!ovOpen()&&!document.hidden&&document.activeElement!==t)want=null},400)},true);
setInterval(function(){
  var now=ovOpen(),ep=$('editorPage');
  if(prevOv&&!now&&!document.hidden&&want&&!(ep&&ep.hidden)&&!(document.activeElement&&isEd(document.activeElement))){
    var el=want;
    try{
      if(el===ta)ta.readOnly=false;
      el.focus({preventScroll:true});
      if(el===ta){try{ta.setSelectionRange(__edSel.start,__edSel.end)}catch(x){}}
      else{try{__esMark(el)}catch(x){}}
    }catch(x){}
  }
  prevOv=now;
},150);
})();
window.__pvKbOff=function(){[0,80,200,450,800].forEach(function(ms){setTimeout(function(){var a=document.activeElement;if(a&&a!==document.body&&a.tagName!=='IFRAME'&&a.blur)a.blur();ta.blur()},ms)})};
/* Keyboard guard: the code, search and replace boxes only take focus when you tap them */
(function(){
  var rin=$('editorReplaceInput'),fields=[ta,searchInput,rin].filter(Boolean);
  var tapEl=null,tapAt=0,keepUntil=0,maxH=window.innerHeight,lastW=window.innerWidth;
  function isField(x){return fields.indexOf(x)>-1}
  function kbUp(){
    if(window.innerWidth!==lastW){lastW=window.innerWidth;maxH=window.innerHeight}
    if(window.innerHeight>maxH)maxH=window.innerHeight;
    var h=Math.min(window.innerHeight,(window.visualViewport&&window.visualViewport.height)||window.innerHeight);
    return h<maxH-120;
  }
  function onTap(e){
    var t=e.target,now=Date.now();
    if(!t||!t.closest)return;
    if(isField(t)){tapEl=t;tapAt=now;return}
    if(t.closest('#mbMoreBtn')){
      keepUntil=0;tapEl=null;tapAt=0;
      fields.forEach(function(x){if(document.activeElement===x)x.blur()});
      return;
    }
    if(t.closest('#editorSearchBtn,#editorSearchClear')){tapEl=searchInput;tapAt=now;return}
    keepUntil=(isField(document.activeElement)&&kbUp())?now+900:0;
  }
  ['pointerdown','touchstart','mousedown'].forEach(function(ev){document.addEventListener(ev,onTap,true)});
  fields.forEach(function(el){
    var f=el.focus;
    el.focus=function(o){
      var now=Date.now();
      if(tapEl===el&&now-tapAt<900)return f.call(el,o);
      if(now<keepUntil)return f.call(el,o);
      if(isField(document.activeElement)&&kbUp())return f.call(el,o);
      return;
    };
  });
})();
$('editorPreviewBtn').onclick=function(){if(sideOn()){sideOpen();return}pvOpen();$('editorPreviewPane').classList.add('open');ta.readOnly=true;window.__pvKbOff();renderPreview()};
var pvPath='',pvHist=[];
function sideOn(){try{return localStorage.getItem('mbSidePv')==='1'}catch(e){return false}}
function sideWide(){return !!(window.matchMedia&&window.matchMedia('(min-width:850px)').matches)}
var sideLive=false,sideLast='';window.__mbSide={on:function(){return sideOn()},set:function(v){sideSet(v)}};
var sideSeen={},sideT=0,sideJsAt=0;
var sideDocBase='',sideDocLast='';
function sideScripts(h){var o=new DOMParser().parseFromString(h,'text/html');return [].map.call(o.querySelectorAll('script'),function(s){return s.textContent}).join('\u0001')}
function sideDoc(){
  var d;try{d=previewFrame.contentDocument}catch(e){return false}
  var cur=previewFrame.srcdoc;
  if(!d||!d.body||!cur||!pvIsHtml(pvPath))return false;
  var f=files.find(function(x){return x.path===pvPath}),txt=(pvPath===currentPath||!f||f.text==null)?ta.value:f.text;
  var cf=files.find(function(x){return x.path===currentPath}),keep,swap=false,out;
  if(cf&&cf.text!=null&&ta.value!==cf.text){keep=cf.text;cf.text=ta.value;swap=true}
  try{out=htmlRewrite(txt,pvPath||currentPath)}finally{if(swap)cf.text=keep}
  if(sideDocBase!==cur){sideDocBase=cur;sideDocLast=cur}
  if(out===sideDocLast)return true;
  var nd=new DOMParser().parseFromString(out,'text/html'),se=d.scrollingElement,sy=se?se.scrollTop:0;
  var os=d.head.querySelectorAll('style'),ns=nd.head.querySelectorAll('style');
  if(os.length===ns.length)[].forEach.call(os,function(s,i){if(s.textContent!==ns[i].textContent)s.textContent=ns[i].textContent});
  else{[].forEach.call(os,function(s){s.remove()});[].forEach.call(ns,function(s){d.head.appendChild(d.importNode(s,true))})}
  d.body.className=nd.body.className;
  d.body.innerHTML=nd.body.innerHTML;
  if(se)se.scrollTop=sy;
  if(sideScripts(out)!==sideScripts(sideDocLast)&&Date.now()-sideJsAt>4000){sideJsAt=Date.now();toast('JS saved. Tap the refresh button to run it','success')}
  sideDocLast=out;
  return true;
}
function sideH(t){var h=5381,i;for(i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))|0;return t.length+':'+h}
function sideTxt(f){return f.path===currentPath?ta.value:f.text}
function sideMark(){files.forEach(function(f){var t=sideTxt(f);if(t!=null){sideSeen[f.path]=sideH(t);if(/\.(html?|m?js)$/i.test(f.path))sideTxtPrev[f.path]=t}})}
function sideCache(p,t){var x=(p.split('.').pop()||'').toLowerCase(),T={html:'text/html',htm:'text/html',css:'text/css',js:'text/javascript',mjs:'text/javascript',json:'application/json',svg:'image/svg+xml',xml:'application/xml'};try{return caches.open('mb-live').then(function(c){return c.put('/__live/'+p.split('/').map(encodeURIComponent).join('/'),new Response(t,{headers:{'Content-Type':T[x]||'text/plain'}}))}).catch(function(){})}catch(e){return Promise.resolve()}}
function sideHotOld(){
  var w,d,l;
  try{w=previewFrame.contentWindow;l=w.location;d=w.document}catch(e){return false}
  if(l&&l.protocol==='about:')return sideDoc();
  if(!l||l.pathname.indexOf('/__live/')!==0||!d||!d.body)return false;
  var shown=decodeURIComponent(l.pathname.slice(8)),js=false;
  files.forEach(function(f){
    var t=sideTxt(f);if(t==null)return;
    var h=sideH(t);if(sideSeen[f.path]===h)return;
    sideSeen[f.path]=h;
    var x=(f.path.split('.').pop()||'').toLowerCase(),pr=sideCache(f.path,t);
    if(x==='css'){
      pr.then(function(){[].forEach.call(d.querySelectorAll('link[rel~="stylesheet"]'),function(a){var u;try{u=new URL(a.href,d.baseURI)}catch(e){return}if(decodeURIComponent(u.pathname)!=='/__live/'+f.path)return;a.href=u.pathname+'?mbv='+Date.now()})});
    }else if(/^html?$/.test(x)&&(f.path===shown||((shown===''||/\/$/.test(shown))&&f.path===shown+'index.html'))){
      var nd=new DOMParser().parseFromString(t,'text/html'),se=d.scrollingElement,sy=se?se.scrollTop:0;
      var os=d.head.querySelectorAll('style'),ns=nd.head.querySelectorAll('style');
      if(os.length===ns.length)[].forEach.call(os,function(s,i){if(s.textContent!==ns[i].textContent)s.textContent=ns[i].textContent});
      d.body.className=nd.body.className;
      d.body.innerHTML=nd.body.innerHTML;
      if(se)se.scrollTop=sy;
    }else if(x==='js'||x==='mjs')js=true;
  });
  if(js&&Date.now()-sideJsAt>4000){sideJsAt=Date.now();toast('JS saved. Tap the refresh button to run it','success')}
  return true;
}
function sideReload(){
  var sx=0,sy=0,fn;
  try{var se=previewFrame.contentDocument.scrollingElement;sx=se.scrollLeft;sy=se.scrollTop}catch(e){}
  fn=function(){try{var s2=previewFrame.contentDocument.scrollingElement;s2.scrollLeft=sx;s2.scrollTop=sy}catch(e){}};
  previewFrame.addEventListener('load',fn,{once:true});
  setTimeout(function(){previewFrame.removeEventListener('load',fn)},4000);
  pvDraw();
}
var sideTxtPrev={};
function sideAttrs(live,o,n){
  if(!live||live.nodeType!==1||!o||!n)return;
  var i,a;
  for(i=0;i<n.attributes.length;i++){a=n.attributes[i];if(o.getAttribute(a.name)!==a.value)live.setAttribute(a.name,a.value)}
  for(i=0;i<o.attributes.length;i++){a=o.attributes[i];if(!n.hasAttribute(a.name))live.removeAttribute(a.name)}
}
function sideMorph(live,o,n){
  var L=[].slice.call(live.childNodes),O=[].slice.call(o.childNodes),N=[].slice.call(n.childNodes),doc=live.ownerDocument,i,j,p=0,s=0;
  var L0=L,k=0,m,q;L=[];
  for(i=0;i<O.length;i++){
    q=-1;
    for(m=k;m<L0.length;m++){if(L0[m].isEqualNode(O[i])){q=m;break}}
    if(q<0)for(m=k;m<L0.length;m++){if(L0[m].nodeType===O[i].nodeType&&(O[i].nodeType!==1||(L0[m].nodeName===O[i].nodeName&&L0[m].id===O[i].id))){q=m;break}}
    if(q<0){window.__mbBad=1;return}
    L.push(L0[q]);k=q+1;
  }
  while(p<O.length&&p<N.length&&O[p].isEqualNode(N[p]))p++;
  while(s<O.length-p&&s<N.length-p&&O[O.length-1-s].isEqualNode(N[N.length-1-s]))s++;
  var oe=O.length-s,ne=N.length-s,T=[];
  for(i=p;i<=oe;i++){T[i-p]=[];for(j=p;j<=ne;j++)T[i-p][j-p]=0}
  for(i=oe-1;i>=p;i--)for(j=ne-1;j>=p;j--)T[i-p][j-p]=O[i].isEqualNode(N[j])?T[i-p+1][j-p+1]+1:Math.max(T[i-p+1][j-p],T[i-p][j-p+1]);
  function gap(D,I,ref){
    var q=Math.min(D.length,I.length),t;
    for(t=0;t<q;t++){
      var Lo=L[D[t]],Oo=O[D[t]],No=N[I[t]];
      if(Oo.nodeType===1&&No.nodeType===1&&Oo.nodeName===No.nodeName){sideAttrs(Lo,Oo,No);sideMorph(Lo,Oo,No)}
      else if(Oo.nodeType===No.nodeType&&Oo.nodeType!==1)Lo.data=No.data;
      else live.replaceChild(doc.importNode(No,true),Lo);
    }
    for(t=q;t<D.length;t++)live.removeChild(L[D[t]]);
    for(t=q;t<I.length;t++)live.insertBefore(doc.importNode(N[I[t]],true),ref);
  }
  var D=[],I=[];i=p;j=p;
  while(i<oe||j<ne){
    if(i<oe&&j<ne&&O[i].isEqualNode(N[j])){gap(D,I,L[i]);D=[];I=[];i++;j++}
    else if(j>=ne||(i<oe&&T[i-p+1][j-p]>=T[i-p][j-p+1])){D.push(i);i++}
    else{I.push(j);j++}
  }
  gap(D,I,L[oe]||null);
}
var sideRunT=0;
function sideAutoRun(){
  clearTimeout(sideRunT);
  sideRunT=setTimeout(function(){
    var pn=$('editorPreviewPane'),rb=$('editorPreviewRefresh');
    if(!pn||!rb||!rb.onclick)return;if(!pn.classList.contains('open')||pn.classList.contains('away')){window.__mbStale=1;return}
    var sx=0,sy=0;
    try{var se=previewFrame.contentDocument.scrollingElement;sx=se.scrollLeft;sy=se.scrollTop}catch(e){}
    var fn=function(){try{var s2=previewFrame.contentDocument.scrollingElement;s2.scrollLeft=sx;s2.scrollTop=sy}catch(e){}};
    previewFrame.addEventListener('load',fn,{once:true});
    setTimeout(function(){previewFrame.removeEventListener('load',fn)},4000);
    rb.onclick();
  },500);
}
function sideShow(d,od,nd,out,old){
  var se=d.scrollingElement,sy=se?se.scrollTop:0;
  var ls=d.head.querySelectorAll('style'),os=od.head.querySelectorAll('style'),ns=nd.head.querySelectorAll('style');
  if(ls.length===os.length){
    if(os.length===ns.length)[].forEach.call(ls,function(s,i){if(s.textContent!==ns[i].textContent)s.textContent=ns[i].textContent});
    else{[].forEach.call(ls,function(s){s.remove()});[].forEach.call(ns,function(s){d.head.appendChild(d.importNode(s,true))})}
  }
  if(nd.title&&d.title!==nd.title)d.title=nd.title;
  sideAttrs(d.documentElement,od.documentElement,nd.documentElement);
  sideAttrs(d.body,od.body,nd.body);
  if(d.querySelector('script')&&od.body.innerHTML!==nd.body.innerHTML){sideAutoRun();return}
  window.__mbBad=0;
  sideMorph(d.body,od.body,nd.body);
  if(window.__mbBad){window.__mbBad=0;sideAutoRun()}
  if(se)se.scrollTop=sy;
  if(sideScripts(out)!==sideScripts(old))sideAutoRun();
}
function sideDoc2(){
  var d;try{d=previewFrame.contentDocument}catch(e){return false}
  var cur=previewFrame.srcdoc;
  if(!d||!d.body||!cur||!pvIsHtml(pvPath))return false;
  var f=files.find(function(x){return x.path===pvPath}),txt=(pvPath===currentPath||!f||f.text==null)?ta.value:f.text;
  var cf=files.find(function(x){return x.path===currentPath}),keep,swap=false,out;
  if(cf&&cf.text!=null&&ta.value!==cf.text){keep=cf.text;cf.text=ta.value;swap=true}
  try{out=htmlRewrite(txt,pvPath||currentPath)}finally{if(swap)cf.text=keep}
  if(sideDocBase!==cur){sideDocBase=cur;sideDocLast=cur}
  if(out===sideDocLast)return true;
  var P=new DOMParser();
  sideShow(d,P.parseFromString(sideDocLast,'text/html'),P.parseFromString(out,'text/html'),out,sideDocLast);
  sideDocLast=out;
  return true;
}
function sideJs(d,ps){
  var w=previewFrame.contentWindow,bad=false,done=0,list=[].slice.call(d.querySelectorAll('script[src]'));
  function onerr(e){if(/already been declared|redeclaration/i.test(String(e&&e.message||'')))bad=true}
  try{w.addEventListener('error',onerr,true)}catch(x){}
  ps.forEach(function(p){
    list.forEach(function(s){
      var u;try{u=new URL(s.getAttribute('src'),d.baseURI)}catch(e){return}
      if(decodeURIComponent(u.pathname)!=='/__live/'+p)return;
      var n=d.createElement('script');
      [].forEach.call(s.attributes,function(a){if(a.name!=='src')n.setAttribute(a.name,a.value)});
      n.src=u.pathname+'?mbv='+Date.now();
      s.parentNode.replaceChild(n,s);done++;
    });
  });
  setTimeout(function(){try{w.removeEventListener('error',onerr,true)}catch(x){}if(bad||!done)sideAutoRun()},800);
}
function sideApply(doc,d,l){
  if(doc){sideDoc2();return}
  var shown=decodeURIComponent(l.pathname.slice(8)),js=false;
  files.forEach(function(f){
    var x=(f.path.split('.').pop()||'').toLowerCase(),t=sideTxt(f),o=sideTxtPrev[f.path];
    if(t==null||o===t)return;
    sideTxtPrev[f.path]=t;
    if(/^html?$/.test(x)){
      if(o!=null&&(f.path===shown||((shown===''||/\/$/.test(shown))&&f.path===shown+'index.html'))){var P=new DOMParser();sideShow(d,P.parseFromString(o,'text/html'),P.parseFromString(t,'text/html'),t,o)}
    }else if(x==='js'||x==='mjs')js=(js||[]).concat(f.path);
  });
  if(js)sideAutoRun();
}
function sideHot(){
  var w,d,l;
  try{w=previewFrame.contentWindow;l=w.location;d=w.document}catch(e){return false}
  if(!l||!d||!d.body)return false;
  var doc=l.protocol==='about:';
  if(!doc&&l.pathname.indexOf('/__live/')!==0)return false;
  if(doc&&!previewFrame.srcdoc)return false;
  var css=[],ps=[],hard=false;
  files.forEach(function(f){
    var t=sideTxt(f);if(t==null)return;
    var h=sideH(t);if(sideSeen[f.path]===h)return;
    sideSeen[f.path]=h;
    var x=(f.path.split('.').pop()||'').toLowerCase(),pr=null;
    if(!doc){pr=sideCache(f.path,t);ps.push(pr)}
    if(x==='css'&&!doc)css.push({p:f.path,pr:pr});
    else if(!/^(md|txt|java|kt|xml|gradle|yml|yaml|properties)$/.test(x))hard=true;
  });
  if(hard){if(doc)sideApply(doc,d,l);else Promise.all(ps).then(function(){sideApply(doc,d,l)})}
  css.forEach(function(c){c.pr.then(function(){[].forEach.call(d.querySelectorAll('link[rel~="stylesheet"]'),function(a){var u;try{u=new URL(a.href,d.baseURI)}catch(e){return}if(decodeURIComponent(u.pathname)!=='/__live/'+c.p)return;a.href=u.pathname+'?mbv='+Date.now()})})});
  return true;
}
function sideSched(){var pn=$('editorPreviewPane');if(!sideLive||!pn||!pn.classList.contains('side'))return;clearTimeout(sideT);sideT=setTimeout(sideHot,350)}
ta.addEventListener('input',sideSched);
var sideLen=-1;setInterval(function(){if(!sideLive)return;var n=ta.value.length;if(sideLen!==n){if(sideLen>=0)sideSched();sideLen=n}},400);
function sideSig(){var t=ta.value,h=5381,n=0,i;for(i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))|0;files.forEach(function(f){if(f.text!=null)n+=f.text.length});return currentPath+'|'+t.length+'|'+h+'|'+n}
function sideOpen(){
  var pn=$('editorPreviewPane');
  var first=!sideLive||!files.some(function(f){return f.path===pvPath});
  if(!pn.classList.contains('side')){pn.classList.add('side','away');void pn.offsetWidth}
  if(first)pvOpen();
  pn.classList.add('open');pn.classList.remove('away');
  if(sideWide()){pn.classList.add('dock');document.body.classList.add('pv-dock')}
  else{pn.classList.remove('dock');ta.readOnly=true;window.__pvKbOff()}
  var sg=sideSig();
  if(first){sideLive=false;sideSeen={};sideLast=sg;renderPreview();sideLive=true;sideMark();return}
  sideLast=sg;if(!sideHot())renderPreview();
  if(window.__mbStale){window.__mbStale=0;sideAutoRun()}
  if(sg!==sideLast){sideLast=sg;var rb=$('editorPreviewRefresh');if(rb&&rb.onclick)rb.onclick()}
  if(sg!==sideLast){sideLast=sg;var rb=$('editorPreviewRefresh');if(rb&&rb.onclick)rb.onclick()}
}
function sideHide(){var pn=$('editorPreviewPane');pn.classList.add('away');pn.classList.remove('pvfull');document.body.classList.remove('pv-dock');ta.readOnly=false}
function sideSet(on){
  var pn=$('editorPreviewPane');
  try{localStorage.setItem('mbSidePv',on?'1':'0')}catch(e){}
  sideLive=false;
  if(on){pn.classList.add('side','away');if(sideWide()){void pn.offsetWidth;sideOpen()}}
  else{document.body.classList.remove('pv-dock');pn.classList.remove('side','away','dock','open','pvfull');ta.readOnly=false;try{previewFrame.srcdoc=''}catch(e){}}
}
(function(){
  var pn=$('editorPreviewPane'),b=$('editorPreviewBtn'),timer=null,sx=0,sy=0,fired=false;
  var st=document.createElement('style');
  st.textContent='.editor-preview-pane.side{display:flex!important;transform:translateX(100%);visibility:hidden;transition:transform .28s ease,visibility 0s linear .28s}.editor-preview-pane.side.open:not(.away){transform:none;visibility:visible;transition:transform .28s ease}@media(min-width:850px){.editor-preview-pane.side.dock{left:auto;width:34vw;border-left:1px solid #2a2c34}body.pv-dock{padding-right:34vw!important}body.pv-dock:has(#editorPage[hidden]){padding-right:0!important}}';
  document.head.appendChild(st);
  if(sideOn())pn.classList.add('side','away');
  ['click','touchend'].forEach(function(n){pn.addEventListener(n,function(e){var t=e.target;if(!t||!t.closest||!t.closest('#editorPreviewClose'))return;if(!pn.classList.contains('side'))return;e.stopPropagation();e.preventDefault();sideHide()},true)});
  function card(){
    var old=$('mbSideCard');if(old)old.remove();
    var r=b.getBoundingClientRect(),W=250,left=Math.max(8,Math.min(r.left,innerWidth-W-8)),on=sideOn();
    var ov=document.createElement('div');ov.id='mbSideCard';
    ov.style.cssText='position:fixed;inset:0;z-index:10002;background:transparent';
    var c=document.createElement('div');
    c.style.cssText='position:absolute;top:'+(r.bottom+8)+'px;left:'+left+'px;width:'+W+'px;background:#252528;border:1px solid #333338;border-radius:0;box-shadow:0 8px 24px rgba(0,0,0,.55);font-family:system-ui,sans-serif;color:#fff';
    c.innerHTML='<button type="button" id="mbSideRow" style="display:flex;align-items:center;gap:14px;width:100%;text-align:left;background:none;border:0;border-radius:0;padding:16px 18px;color:#ece9e2;font:inherit;font-weight:700;font-size:16px;cursor:pointer"><span style="flex:none;display:block;width:24px;height:24px"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#ece9e2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16"/><path d="M14 4v16"/></svg></span><span style="flex:1">Side preview</span><span id="mbSideSw" style="flex:none;width:40px;height:22px;border-radius:0;position:relative;transition:background .15s"><i style="position:absolute;top:2px;width:18px;height:18px;border-radius:0;background:#fff;transition:left .15s"></i></span></button><div style="padding:0 18px 14px;color:#a2a3ad;font-size:12px;line-height:1.4">Preview slides in from the right and never restarts.</div>';
    ov.appendChild(c);
    ov.onclick=function(e){if(e.target===ov)ov.remove()};
    document.body.appendChild(ov);
    function paint(){var sw=c.querySelector('#mbSideSw');sw.style.background=on?'#f01424':'#4a4b53';sw.firstChild.style.left=on?'20px':'2px'}
    paint();
    c.querySelector('#mbSideRow').onclick=function(){on=!on;sideSet(on);paint();toast(on?'Side preview on':'Side preview off','success');setTimeout(function(){ov.remove()},250)};
  }
  b.addEventListener('contextmenu',function(e){e.preventDefault()});
  b.addEventListener('pointerdown',function(e){fired=false;sx=e.clientX;sy=e.clientY;clearTimeout(timer);timer=setTimeout(function(){fired=true;try{if(navigator.vibrate)navigator.vibrate(15)}catch(x){}card()},500)});
  b.addEventListener('pointermove',function(e){if(timer&&(Math.abs(e.clientX-sx)>10||Math.abs(e.clientY-sy)>10)){clearTimeout(timer);timer=null}});
  ['pointerup','pointercancel','pointerleave'].forEach(function(n){b.addEventListener(n,function(){clearTimeout(timer);timer=null})});
  b.addEventListener('click',function(e){if(fired){fired=false;e.stopImmediatePropagation();e.preventDefault()}},true);
})();
function pvIsHtml(p){return /\.html?$/i.test(p||'')}
function pvIsSvg(p){return /\.svg$/i.test(p||'')}
function pvSvgDoc(code){
  var s=String(code||'').replace(/^\uFEFF/,'').replace(/<\?xml[\s\S]*?\?>/i,'').replace(/<!DOCTYPE[\s\S]*?>/i,'').trim();
  var body=s?s:'<p style="font:14px system-ui;color:#666">Empty SVG file</p>';
  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;overflow:hidden}body{display:flex;align-items:center;justify-content:center;background:repeating-conic-gradient(#e6e6ea 0% 25%,#fff 0% 50%) 50%/20px 20px}body>svg{width:100%;height:100%;max-width:100%;max-height:100%}</style></head><body>'+body+'</body></html>';
}
function pvPages(){return (typeof htmlPages==='function')?htmlPages():[]}
setInterval(function(){if(pvIsHtml(currentPath))window.__lastHtmlPath=currentPath},400);
function pvOpen(){
  pvHist=[];
  if(pvIsHtml(currentPath)||pvIsSvg(currentPath)){pvPath=currentPath;return}
  var pg=pvPages();
  var lh=window.__lastHtmlPath&&pg.find(function(f){return f.path===window.__lastHtmlPath});var ix=lh||pg.find(function(f){return /(^|\/)index\.html?$/i.test(f.path)})||pg[0];
  pvPath=ix?ix.path:currentPath;
}
function pvFill(){
  var sel=$('editorPreviewPage'),bk=$('editorPreviewBack');if(!sel)return;
  var pg=pvPages();sel.innerHTML='';
  pg.forEach(function(f){sel.add(new Option(f.path,f.path))});
  if(pvPath&&!pg.some(function(f){return f.path===pvPath}))sel.add(new Option(pvPath,pvPath));
  sel.value=pvPath;
  if(bk)bk.disabled=!pvHist.length;
}
function pvDraw(){
  if(pvIsSvg(currentPath)){pvPath=currentPath;if(window.__mbErrClose)window.__mbErrClose()}else if(pvIsSvg(pvPath))pvOpen();
  var f=files.find(function(x){return x.path===pvPath});
  var txt=(pvPath===currentPath||!f||f.text==null)?ta.value:f.text;
  pvFill();
  var cf=files.find(function(x){return x.path===currentPath}),keep,swap=false;
  if(cf&&cf.text!=null&&ta.value!==cf.text){keep=cf.text;cf.text=ta.value;swap=true}
  try{previewFrame.srcdoc=pvIsSvg(pvPath)?pvSvgDoc(txt):((typeof htmlRewrite==='function')?htmlRewrite(txt,pvPath||currentPath):txt)}
  finally{if(swap)cf.text=keep}
}
function pvGo(p,push){
  if(!p)return;
  if(push!==false&&pvPath&&pvPath!==p)pvHist.push(pvPath);
  pvPath=p;renderPreview();
}
window.__edPvNav=function(href){
  var t=(typeof relative==='function')?relative(pvPath||currentPath,href):null;
  if(t&&t.text!=null&&pvIsHtml(t.path)){pvPath=t.path;loadFile(t.path)}
  else toast('Page not found: '+href,'error');
};

(function(){
  var cb=$('editorPreviewClose'),pane=$('editorPreviewPane');
  function closePv(){
    pane.classList.remove('pvfull');
    pane.classList.remove('open');
    ta.readOnly=false;
    try{previewFrame.srcdoc=''}catch(_){}
  }
  cb.onclick=closePv;
  (function(){var m=document.querySelector('meta[name="theme-color"]'),old='';function col(){try{var w=previewFrame.contentWindow,d=w.document,c='';[d.body,d.documentElement].forEach(function(e){if(!c&&e){var v=w.getComputedStyle(e).backgroundColor;if(v&&v!=='rgba(0, 0, 0, 0)'&&v!=='transparent')c=v}});return c||'#0d0e12'}catch(e){return '#0d0e12'}}new MutationObserver(function(){if(!m)return;if(pane.classList.contains('pvfull')){if(!old)old=m.getAttribute('content')||'#f01424';m.setAttribute('content',col())}else if(old){m.setAttribute('content',old);old=''}}).observe(pane,{attributes:true,attributeFilter:['class']})})();
  (function(){var fb=$('editorPreviewFull'),ex=document.createElement('button');ex.id='editorPvExit';ex.setAttribute('aria-label','Exit full screen');ex.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>';pane.appendChild(ex);if(fb)fb.onclick=function(){pane.classList.add('pvfull')};ex.onclick=function(){pane.classList.remove('pvfull')}})();
  var tsx=0,tsy=0,tmoved=false;
cb.addEventListener('touchstart',function(e){var t=e.touches[0];tsx=t.clientX;tsy=t.clientY;tmoved=false},{passive:true});
cb.addEventListener('touchmove',function(e){var t=e.touches[0];if(Math.abs(t.clientX-tsx)+Math.abs(t.clientY-tsy)>10)tmoved=true},{passive:true});
cb.addEventListener('touchend',function(e){e.preventDefault();if(!tmoved)closePv()},{passive:false});
})();
ta.addEventListener('input',function(){
  if(/\.(html?|svg)$/i.test(currentPath)){
    clearTimeout(window.__pvT);
    // Wait 1.5 seconds after you stop typing to refresh the preview
    window.__pvT=setTimeout(function(){
       // Only refresh if the editor is actually visible to save battery
       if (!$('editorPage').hidden && $('editorPreviewPane') && $('editorPreviewPane').classList.contains('open')) renderPreview();
    }, 1500); 
  }
});

$('editorFullBtn').onclick=function(){
  const on=shell.classList.toggle('fullscreen');
  document.body.classList.toggle('editor-full',on);
  $('editorFullBtn').classList.toggle('active',on);
};

if(editorPage){
  const obs=new MutationObserver(function(){if(!editorPage.hidden)refreshFileList()});
  obs.observe(editorPage,{attributes:true,attributeFilter:['hidden']});
}

(function(){
  if(!searchInput||$('editorSearchClear'))return;
  var wrap=document.createElement('div');wrap.className='es-wrap';
  searchInput.parentNode.insertBefore(wrap,searchInput);wrap.appendChild(searchInput);
  var b=document.createElement('button');b.id='editorSearchClear';b.type='button';b.className='es-clear';b.setAttribute('aria-label','Clear search');b.hidden=true;b.textContent='\u00d7';
  wrap.appendChild(b);
  function sync(){b.hidden=!searchInput.value}
  searchInput.addEventListener('input',sync);
  b.addEventListener('mousedown',function(e){e.preventDefault()});
  b.onclick=function(){searchInput.value='';sync();runSearch();searchInput.focus()};
  sync();
})();
(function(){
  if(!searchInput||$('editorSearchClear'))return;
  var wrap=document.createElement('div');wrap.className='es-wrap';
  searchInput.parentNode.insertBefore(wrap,searchInput);wrap.appendChild(searchInput);
  var b=document.createElement('button');b.id='editorSearchClear';b.type='button';b.className='es-clear';b.setAttribute('aria-label','Clear search');b.hidden=true;b.textContent='\u00d7';
  wrap.appendChild(b);
  function sync(){b.hidden=!searchInput.value}
  searchInput.addEventListener('input',sync);
  b.addEventListener('mousedown',function(e){e.preventDefault()});
  b.onclick=function(){searchInput.value='';sync();runSearch();searchInput.focus()};
  sync();
})();
(function(){
  if(!searchInput||$('editorSearchClear'))return;
  var wrap=document.createElement('div');wrap.className='es-wrap';
  searchInput.parentNode.insertBefore(wrap,searchInput);wrap.appendChild(searchInput);
  var b=document.createElement('button');b.id='editorSearchClear';b.type='button';b.className='es-clear';b.setAttribute('aria-label','Clear search');b.hidden=true;b.textContent='\u00d7';
  wrap.appendChild(b);
  function sync(){b.hidden=!searchInput.value}
  searchInput.addEventListener('input',sync);
  b.addEventListener('mousedown',function(e){e.preventDefault()});
  b.onclick=function(){searchInput.value='';sync();runSearch();searchInput.focus()};
  sync();
})();
(function(){
  var rin=$('editorReplaceInput');if(!rin||$('editorReplaceClear'))return;
  var wrap=document.createElement('div');wrap.className='es-wrap';
  rin.parentNode.insertBefore(wrap,rin);wrap.appendChild(rin);
  var b=document.createElement('button');b.id='editorReplaceClear';b.type='button';b.className='es-clear';b.setAttribute('aria-label','Clear replace');b.hidden=true;b.textContent='\u00d7';
  wrap.appendChild(b);
  function sync(){b.hidden=!rin.value}
  rin.addEventListener('input',sync);
  b.addEventListener('mousedown',function(e){e.preventDefault()});
  b.onclick=function(){rin.value='';sync();rin.focus()};
  sync();
})();
const themeBtn=$('editorThemeBtn'),themeCard=$('editorThemeCard');
function applyEdTheme(t){
  ['lb','pw','sb','sw','pb','vw'].forEach(function(k){shell.classList.remove('th-'+k)});
  if(t)shell.classList.add('th-'+t);
  if(themeCard)themeCard.querySelectorAll('[data-th]').forEach(function(b){b.classList.toggle('on',b.dataset.th===t)});
  try{localStorage.setItem('mb_edtheme',t||'')}catch(e){}
}
if(themeBtn&&themeCard){
  themeBtn.onclick=function(e){e.stopPropagation();var ps0=document.getElementById('mbProjSheetBd');if(ps0)ps0.classList.remove('open');var fs0=document.getElementById('mbFileSheetBd');if(fs0)fs0.classList.remove('open');themeCard.classList.toggle('open')};
  themeCard.onclick=function(e){e.stopPropagation()};
  themeCard.querySelectorAll('[data-th]').forEach(function(b){b.onclick=function(){applyEdTheme(b.dataset.th)}});
  document.addEventListener('click',function(){themeCard.classList.remove('open')});
  let savedTheme='';try{savedTheme=localStorage.getItem('mb_edtheme')||''}catch(e){}
  applyEdTheme(savedTheme);
}
updateGutter();refreshFileList();refreshHighlight();
// Remember highlighted text when you leave the Editor tab
var __edSel = { start: 0, end: 0, path: '' };
function saveEdSel() {
  try {
    if (!ta) return;
    __edSel = { start: ta.selectionStart || 0, end: ta.selectionEnd || 0, path: currentPath || '' };
  } catch (e) {}
}
function restoreEdSel() {
  try {
    if (!ta || !__edSel) return;
    if (__edSel.path && currentPath && __edSel.path !== currentPath) return;
    var a = __edSel.start, b = __edSel.end;
    if (a == null || b == null) return;
    if (a > ta.value.length) a = ta.value.length;
    if (b > ta.value.length) b = ta.value.length;
    if (document.activeElement === ta) ta.focus({ preventScroll: true });
    ta.setSelectionRange(a, b);
  } catch (e) {}
}
if (ta) {
  ta.addEventListener('blur', saveEdSel);
  ta.addEventListener('select', saveEdSel);
  ta.addEventListener('keyup', saveEdSel);
  ta.addEventListener('mouseup', saveEdSel);
}
if (editorPage) {
  var __edObs = new MutationObserver(function () {
    if (!editorPage.hidden) {
      setTimeout(restoreEdSel, 30);
      setTimeout(restoreEdSel, 120);
    } else {
      saveEdSel();
    }
  });
  __edObs.observe(editorPage, { attributes: true, attributeFilter: ['hidden'] });
}
var __edSel = { start: 0, end: 0, path: '' };
function saveEdSel() {
  try {
    if (!ta) return;
    __edSel = {
      start: ta.selectionStart || 0,
      end: ta.selectionEnd || 0,
      path: currentPath || '',
      scroll: ta.scrollTop || 0
    };
  } catch (e) {}
}
function restoreEdSel() {
  try {
    if (!ta || !__edSel) return;
    if (__edSel.path && currentPath && __edSel.path !== currentPath) return;
    var a = __edSel.start, b = __edSel.end;
    if (a == null || b == null) return;
    if (a > ta.value.length) a = ta.value.length;
    if (b > ta.value.length) b = ta.value.length;
    if (window.__edSkipRestore && Date.now() < window.__edSkipRestore) return;
if (window.__pvOn && window.__pvOn()) return;
var __mr = document.getElementById('modalRoot'); if (__mr && !__mr.hidden) return;
if (document.querySelector('#mbFileSheetBd.open,#mbProjSheetBd.open')) return;
if (window.__edLastFocus && window.__edLastFocus !== ta && searchBar.contains(window.__edLastFocus)) return;
    if (document.activeElement === ta) ta.focus({ preventScroll: true });
    ta.setSelectionRange(a, b);
    if (__edSel.scroll != null && !window.__edKeepScroll) ta.scrollTop = __edSel.scroll;
  } catch (e) {}
}
if (ta) {
  ['blur', 'select', 'keyup', 'mouseup', 'touchend', 'input'].forEach(function (ev) {
    ta.addEventListener(ev, saveEdSel);
  });
}
var __lastSrch=null;
document.addEventListener('focusin',function(e){
  var t=e.target;
  if(t===searchInput||t===$('editorReplaceInput'))__lastSrch=t;
  else if(t===ta)__lastSrch=null;
},true);
function __backToSearch(){
  if(document.hidden||(window.__pvOn&&window.__pvOn())||!__lastSrch||!searchBar.classList.contains('open'))return;
  try{__lastSrch.focus({preventScroll:true});__esMark(__lastSrch)}catch(e){}
}
function __returned(){[100,300,700].forEach(function(ms){setTimeout(__backToSearch,ms)})}
document.addEventListener('visibilitychange',function(){if(!document.hidden)__returned()});
window.addEventListener('pageshow',__returned);
var __srchEl=null;
document.addEventListener('focusin',function(e){
  var t=e.target;
  if(t===searchInput||t===$('editorReplaceInput'))__srchEl=t;
  else if(t===ta)__srchEl=null;
},true);
function __srchBack(){
  if(document.hidden||(window.__pvOn&&window.__pvOn())||!__srchEl||!searchBar.classList.contains('open'))return;
  try{
    var el=__srchEl,a=el.selectionStart,b=el.selectionEnd;
    el.blur();
    el.focus({preventScroll:true});
    try{el.setSelectionRange(a,b)}catch(x){}
    __esMark(el);
  }catch(x){}
}
function __srchReturn(){[60,250,600,1200].forEach(function(ms){setTimeout(__srchBack,ms)})}
document.addEventListener('visibilitychange',function(){if(!document.hidden)__srchReturn()});
window.addEventListener('focus',__srchReturn);
window.addEventListener('pageshow',__srchReturn);
// Save when you leave the app, restore when you come back
document.addEventListener('visibilitychange', function () {
  if (!document.hidden && window.__edHad) { [200, 500].forEach(function (ms) { setTimeout(function () { if (document.hidden || (window.__pvOn && window.__pvOn())) return; try { ta.focus({ preventScroll: true }); restoreEdSel(); } catch (e) {} }, ms); }); }
  if (document.hidden) { window.__edHad = (document.activeElement === ta); saveEdSel(); }
  else setTimeout(function () {
    restoreEdSel();
    try { var c0 = ta.parentNode; if (c0) c0.classList.remove('mb-sel'); refreshHighlight(); syncScroll(); paintMatches(); document.dispatchEvent(new Event('selectionchange')); } catch (e) {}
  }, 80);
});
window.addEventListener('pageshow', function () { setTimeout(function () { restoreEdSel(); try { refreshHighlight(); syncScroll(); paintMatches(); } catch (e) {} }, 80); });
var __edRestoring = false, __edTouching = false;
document.addEventListener('focusin', function (e) { window.__edLastFocus = e.target; });
if (ta) {
  ta.addEventListener('touchstart', function () { __edTouching = true; }, { passive: true });
  ta.addEventListener('scroll', function () { window.__edLastScroll = Date.now(); }, { passive: true });
  ta.addEventListener('touchend', function () { setTimeout(function () { __edTouching = false; }, 350); }, { passive: true });
}
document.addEventListener('selectionchange', function () {
  if (!ta || __edRestoring) return;
  if (editorPage && editorPage.hidden) return;
  if (ta.selectionStart !== ta.selectionEnd) { saveEdSel(); return; }
  if (__edTouching || Date.now() - (window.__edLastScroll || 0) < 700) return;
  if (__edSel && __edSel.start !== __edSel.end && (!__edSel.path || __edSel.path === currentPath)) {
    __edRestoring = true;
    setTimeout(function () { window.__edKeepScroll = true; restoreEdSel(); window.__edKeepScroll = false; __edRestoring = false; }, 0);
  }
});
if (editorPage) {
  var __edObs = new MutationObserver(function () {
    if (editorPage.hidden) saveEdSel();
    else {
      setTimeout(restoreEdSel, 40);
      setTimeout(restoreEdSel, 150);
    }
  });
  __edObs.observe(editorPage, { attributes: true, attributeFilter: ['hidden'] });
}
window.__edSetCaret = function (pos) {
  __edSel = { start: pos, end: pos, path: currentPath || '', scroll: ta.scrollTop || 0 };
};
window.__edClear = function () {
  try {
    ta.value = ''; currentPath = ''; dirty = false; originalText = '';
    undoStack = []; redoStack = []; fileHistories = {};
    window.__edPid = '';
    try { localStorage.removeItem('mb_file'); } catch (e) {}
    updateGutter(); refreshHighlight(); updateBtns();
    status.textContent = 'No file open';
    refreshFileList();
  } catch (e) {}
};
window.__edOpenFile = function (path) {
  try {
    delete fileHistories[path];
    try { localStorage.removeItem('mb_draft_' + (typeof currentProjectId !== 'undefined' ? currentProjectId : '') + '_' + path); } catch (e) {}
    dirty = false;
    refreshFileList();
    loadFile(path);
    __edSel = { start: 0, end: 0, path: path };
  } catch (e) {}
};
window.__edReloadCurrent = function (paths) {
  try {
    paths = paths || [];
    paths.forEach(function (p) { delete fileHistories[p]; try { localStorage.removeItem('mb_draft_' + (typeof currentProjectId !== 'undefined' ? currentProjectId : '') + '_' + p); } catch (e0) {} });
    var cp = currentPath, hit = paths.indexOf(cp) > -1;
    if (hit) dirty = false;
    refreshFileList();
    if (hit) { loadFile(cp); __edSel = { start: 0, end: 0, path: cp }; }
  } catch (e) {}
};
window.__restoreEditor = function () {
  if (typeof refreshFileList === 'function') refreshFileList();
  setTimeout(restoreEdSel, 50);
  setTimeout(restoreEdSel, 200);
};
})();