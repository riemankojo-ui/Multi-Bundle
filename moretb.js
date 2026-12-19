/* moretb.js - editor toolbar: only Add, Preview, Save and a More button.
   Every other toolbar button is kept in the page (hidden) and the More
   menu clicks it for you, so all existing code keeps working. */
(function () {
  'use strict'; if (window.__mbMoreTb) return; window.__mbMoreTb = 1;

  var KEEP = ['editorNewBtn', 'editorPreviewBtn', 'editorFullBtn', 'editorSaveBtn'];
  var MORE = [
['editorProjectsBtn', 'Projects'],
['editorToolsBtn', 'Tools'],
['editorThemeBtn', 'Theme'],
['editorPublishBtn', 'Publish'],
['editorFilesBtn', 'Files'], ['editorSettingsBtn', 'Settings'],
['editorUndoBtn', 'Undo'],
['editorRedoBtn', 'Redo'],
['editorSearchBtn', 'Search'], ['editorCharsBtn', 'Code'],
['editorAiBtn', 'Add AI'],
['mbViewCommits', 'Commits'],
['mbViewLogs', 'View Logs'],
/* settings is listed after Files */
];

  function $(id) { return document.getElementById(id); }

  /* extra More-menu buttons: View Commits and View Logs (hidden, the menu clicks them) */
  (function () {
    var IC = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
    function mk(id, inner, fn) {
      if (document.getElementById(id)) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.id = id;
      b.style.display = 'none';
      b.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" ' + IC + '>' + inner + '</svg>';
      b.addEventListener('click', fn);
      document.body.appendChild(b);
    }
    mk('mbViewCommits', '<circle cx="6" cy="5" r="2.2"/><circle cx="6" cy="12" r="2.2"/><circle cx="6" cy="19" r="2.2"/><path d="M6 7.2v2.6M6 14.2v2.6"/><path d="M12 5h8M12 12h8M12 19h5"/>', function () {
      if (typeof window.openVersions === 'function') window.openVersions();
      else if (typeof window.openPublish === 'function') window.openPublish();
    });
    mk('mbViewLogs', '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 10l3 2.5L7 15"/><path d="M12.5 15H17"/>', function () {
      if (typeof window.recentLogOpen === 'function') window.recentLogOpen();
    });
  })();

  /* ---------- styles ---------- */
  var hid = MORE.map(function (m) { return '.editor-toolbar #' + m[0]; }).join(',');
  var css = [
    '.editor-toolbar{position:relative}',
    'body:has(#editorPage:not([hidden])) .mbRp{display:none!important}',
    '.editor-searchbar{column-gap:0!important;row-gap:4px!important}',
    '#editorSearchInput,#editorReplaceInput{border-radius:8px!important}', '.es-wrap:has(#editorReplaceInput){flex:1 1 45%!important}', '#editorSearchInput.es-active,#editorReplaceInput.es-active,#editorSearchInput:focus,#editorReplaceInput:focus{border-color:rgba(240,170,90,.45)!important;box-shadow:none!important}',
    '#editorSearchNext,#editorSearchClose,#editorReplaceOne,#editorReplaceAll,.editor-searchbar .editor-search-count{margin-left:0!important}',
    '#editorSearchPrev,#editorCutBtn{margin-left:6px!important;border-left:1px solid #3a3c46!important}',
    '#editorReplaceInput,#editorCutBtn,#editorReplaceOne,#editorReplaceAll{margin-top:0!important}',
    'body #mbFileSheet .mbf-search-wrap.open{height:46px!important;min-height:46px!important;padding:0 8px!important;gap:4px!important;border-bottom-width:1px!important}',
    'body #mbFileSheet .mbf-search-wrap .mbf-search{padding:8px 12px!important}',
    /* the second row of icons collapses to nothing */
    '.editor-toolbar .et-actions{height:0!important;min-height:0!important;padding:0!important;margin:0!important;border:0!important;overflow:hidden!important}',
    '.editor-toolbar .et-ghost{display:none!important}',
    /* hidden originals stay exactly where the More button is, so cards that open under them still land in the right place */
    hid + '{position:absolute!important;right:0!important;top:6px!important;width:42px!important;height:42px!important;min-width:0!important;margin:0!important;opacity:0!important;pointer-events:none!important;z-index:-1}',
    '.et-file-row #editorNewBtn,.et-file-row #editorPreviewBtn,.et-file-row #editorFullBtn,.et-file-row #editorSaveBtn,.et-file-row #mbMoreBtn{height:36px;width:36px;min-width:36px;flex:0 0 36px;padding:0;display:inline-flex;align-items:center;justify-content:center;border-radius:7px}',
    '.et-file-row #editorNewBtn svg,.et-file-row #editorPreviewBtn svg,.et-file-row #editorFullBtn svg,.et-file-row #editorSaveBtn svg,.et-file-row #mbMoreBtn svg{width:17px!important;height:17px!important}',
    '.et-file-row #mbMoreBtn{cursor:pointer}',
    '.et-file-row #editorNewBtn,.et-file-row #editorPreviewBtn,.et-file-row #editorFullBtn,.et-file-row #editorSaveBtn,.et-file-row #mbMoreBtn{color:#E9E7E2!important}',
    '.et-file-row #editorNewBtn,.et-file-row #editorPreviewBtn,.et-file-row #editorFullBtn,.et-file-row #editorSaveBtn,.et-file-row #mbMoreBtn{height:40px!important;width:40px!important;min-width:40px!important;flex:0 0 40px!important}',
    '.et-file-row #editorNewBtn svg,.et-file-row #editorPreviewBtn svg,.et-file-row #editorFullBtn svg,.et-file-row #editorSaveBtn svg,.et-file-row #mbMoreBtn svg{width:22px!important;height:22px!important}',
    '.et-file-row #editorNewBtn,.et-file-row #editorPreviewBtn,.et-file-row #editorFullBtn,.et-file-row #editorSaveBtn,.et-file-row #mbMoreBtn{background:transparent!important;border:0!important;box-shadow:none!important}',
    '.et-file-row #editorNewBtn:active,.et-file-row #editorPreviewBtn:active,.et-file-row #editorFullBtn:active,.et-file-row #editorSaveBtn:active,.et-file-row #mbMoreBtn:active{background:transparent!important}',
    '#mbMorePanel{display:none;position:fixed;z-index:10001;width:240px;padding:8px;background:#17181c;border:1px solid #2c2d34;border-radius:12px;box-shadow:0 14px 34px rgba(0,0,0,.55);grid-template-columns:repeat(3,1fr);gap:6px}',
    '#mbMorePanel.open{display:grid}',
    '#mbMorePanel button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:10px 2px;background:transparent;color:#E9E7E2;border:0;border-radius:8px;font-size:11px;font-weight:700;font-family:inherit;cursor:pointer}',
    '#mbMorePanel button:active{background:#2d303a}',
    '#mbMorePanel button:disabled{opacity:.35}',
    '#mbRail{display:none;position:fixed;left:290px;top:0;bottom:0;width:52px;z-index:60;flex-direction:column;align-items:center;gap:4px;padding:10px 0;background:#0e0e11;border-right:1px solid #1f2026}',
    'body.menu-closed #mbRail{left:0}',
    '@media(min-width:850px){body.editor-full .drawer{transform:translateX(-100%)!important}body.editor-full{padding-left:0!important}body.editor-full #mbRail{left:0!important;z-index:150}body.editor-full #editorPage #editorShell.fullscreen{left:52px!important}}',
    '#mbRail button{width:40px;height:40px;display:flex;align-items:center;justify-content:center;background:transparent;color:#E9E7E2;border:0;border-radius:8px;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '#mbRail button:hover{background:#1c1d23}',
    '#mbRail button:active{background:#262830}',
    '#mbRail button:disabled{opacity:.35;cursor:default;background:transparent}',
    '@media(min-width:850px){#mbMoreBtn{display:none!important}#mbMorePanel{display:none!important}body:has(#editorPage:not([hidden])) #mbRail{display:flex}main:has(#editorPage:not([hidden])){padding-left:64px!important}}'
  ].join('\n');
  var st = document.createElement('style');
  st.id = 'mbMoreStyle';(function(){var css=document.createElement('style');css.textContent='.mb-xrow{display:flex;justify-content:flex-end;margin:-2px 0 2px;position:sticky;top:0;z-index:3}.mb-x{width:30px;height:26px;padding:0;border:0!important;background:transparent!important;box-shadow:none!important;color:#cfcdc7;line-height:1;border-radius:6px!important;cursor:pointer;display:flex;align-items:center;justify-content:center}.mb-x:active{background:rgba(255,255,255,.1)!important}.ed-tools-card .mb-xrow{background:#17181c}';document.head.appendChild(css);var SEL='#editorSettingsCard,#editorToolsCard,#editorThemeCard';function add(){var n=0;[].forEach.call(document.querySelectorAll(SEL),function(c){n++;if(c.querySelector(':scope > .mb-xrow'))return;var r=document.createElement('div');r.className='mb-xrow';var b=document.createElement('button');b.type='button';b.className='mb-x';b.setAttribute('aria-label','Cancel');b.innerHTML='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>';b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();c.classList.remove('open')});b.addEventListener('mousedown',function(e){e.preventDefault()});r.appendChild(b);c.insertBefore(r,c.firstChild)});return n}var tries=0,t=setInterval(function(){tries++;if(add()>=3||tries>40)clearInterval(t)},250);add()})();
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------- the More button and menu ---------- */
  var DOTS = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="15" y2="18"/></svg>';
  var panel = document.createElement('div');
  panel.id = 'mbMorePanel';
  document.body.appendChild(panel);

  function closePanel() { panel.classList.remove('open'); }

  function fillPanel() {
panel.innerHTML = '';
MORE.forEach(function (m) {
var orig = $(m[0]);
if (m[0] === 'editorRedoBtn') return;
if (m[0] === 'editorAiBtn') {
var hasAi = false;
try { hasAi = !!(localStorage.getItem('mb_custom_ai_url') || localStorage.getItem('mb_custom_ai_key')); } catch (e0) {}
var b = document.createElement('button');
b.type = 'button';
b.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></svg><span>' + (hasAi ? 'AI' : 'Add AI') + '</span>';
b.addEventListener('click', function (e) {
e.stopPropagation();
closePanel();
openAiSheet();
});
panel.appendChild(b);
return;
}
if (!orig) return;
      var b = document.createElement('button');
      b.type = 'button';
      var svg = orig.querySelector('svg');
      if (svg) {
        var c = svg.cloneNode(true);
        c.setAttribute('width', '26');
        c.setAttribute('height', '26');
        if (m[0] === 'editorFilesBtn') {
          var fp = c.querySelector('path'); if (fp) fp.setAttribute('fill', 'currentColor');
        } else if (m[0] === 'editorPublishBtn') {
          c.innerHTML = '<circle cx="12" cy="12" r="10"/><polyline points="16 12 12 8 8 12"/><line x1="12" y1="16" x2="12" y2="8"/>';
        }
        b.appendChild(c);
      }
      var s = document.createElement('span');
      s.textContent = m[1];
      b.appendChild(s);
      b.disabled = m[0] === 'editorUndoBtn' ? false : !!orig.disabled;
      var lpT = null, lpHit = false;
      if (m[0] === 'editorFilesBtn') {
        b.style.webkitTouchCallout = 'none';
        b.style.userSelect = 'none';
        b.style.webkitUserSelect = 'none';
        b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        b.addEventListener('pointerdown', function () {
          lpHit = false; clearTimeout(lpT);
          lpT = setTimeout(function () {
            lpT = null; lpHit = true;
            try { if (navigator.vibrate) navigator.vibrate(15); } catch (_) {}
            if (window.__fmOpenLP) window.__fmOpenLP(b);
          }, 500);
        });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) {
          b.addEventListener(n, function () { clearTimeout(lpT); lpT = null; });
        });
      }
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        closePanel();
        if (lpHit) { lpHit = false; return; }
        if (m[0] === 'editorUndoBtn') { openUR(); return; }
        orig.click();
      });
      panel.appendChild(b);
    });
  }

  var urSheet = null;
  function closeUR() { if (urSheet) { urSheet.remove(); urSheet = null; } }
  function openUR() {
    closeUR();
    var bd = document.createElement('div');
    bd.style.cssText = 'position:fixed;left:0;right:0;top:0;bottom:0;z-index:10002;background:transparent';
    var sh = document.createElement('div');
    sh.style.cssText = 'position:absolute;left:0;right:0;bottom:0;height:56px;box-sizing:border-box;background:rgba(0,0,0,.88);border-top:1px solid rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;gap:2px;padding:0 12px env(safe-area-inset-bottom,0px);transform:translateY(100%);transition:transform .22s ease';
    [['editorUndoBtn', 'Undo'], ['editorRedoBtn', 'Redo']].forEach(function (m) {
      var orig = $(m[0]);
      if (!orig) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.style.cssText = 'flex:0 0 auto;min-width:96px;height:44px;display:flex;align-items:center;justify-content:center;gap:8px;background:transparent;color:#E9E7E2;border:0;font-size:14px;font-weight:700;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent';
      var svg = orig.querySelector('svg');
      if (svg) { var c = svg.cloneNode(true); c.setAttribute('width', '22'); c.setAttribute('height', '22'); b.appendChild(c); }
      var s = document.createElement('span'); s.textContent = m[1]; b.appendChild(s);
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });
      function sync() { b.disabled = !!orig.disabled; b.style.opacity = b.disabled ? '.35' : '1'; }
      sync();
      b._sync = sync;
      b.addEventListener('click', function (e) {
        e.stopPropagation(); orig.click();
        Array.prototype.forEach.call(sh.querySelectorAll('button'), function (x) { if (x._sync) x._sync(); });
      });
      sh.appendChild(b);
    });
    bd.appendChild(sh);
    bd.addEventListener('click', function (e) { if (e.target === bd) closeUR(); });
    document.body.appendChild(bd);
    urSheet = bd;
    requestAnimationFrame(function () { requestAnimationFrame(function () { sh.style.transform = 'translateY(0)'; }); });
  }
  var rail = document.createElement('div');
  rail.id = 'mbRail';
  document.body.appendChild(rail);
  var railKey = '';
  function fillRail() {
var key = MORE.filter(function (m) { return $(m[0]) || m[0] === 'editorAiBtn'; }).map(function (m) { return m[0]; }).join();
if (key !== railKey) {
railKey = key;
rail.innerHTML = '';
MORE.forEach(function (m) {
if (m[0] === 'editorAiBtn') {
var ab = document.createElement('button');
ab.type = 'button';
ab.title = 'AI';
ab.setAttribute('aria-label', 'AI');
ab.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/></svg>';
ab._o = { disabled: false };
ab.addEventListener('mousedown', function (e) { e.preventDefault(); });
ab.addEventListener('click', function (e) { e.stopPropagation(); openAiSheet(); });
rail.appendChild(ab);
return;
}
var orig = $(m[0]);
if (!orig) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.title = m[1];
        b.setAttribute('aria-label', m[1]);
        var svg = orig.querySelector('svg');
        if (svg) {
          var c = svg.cloneNode(true);
          c.setAttribute('width', '22');
          c.setAttribute('height', '22');
          b.appendChild(c);
        }
        b._o = orig;
        b.addEventListener('mousedown', function (e) { e.preventDefault(); });
        b.addEventListener('click', function (e) { e.stopPropagation(); orig.click(); });
        rail.appendChild(b);
      });
    }
    Array.prototype.forEach.call(rail.children, function (b) { b.disabled = !!b._o.disabled; });
  }
  fillRail();
  setInterval(fillRail, 400);

  function openPanel(more) {
    fillPanel();
    var r = more.getBoundingClientRect();
    panel.style.top = (r.bottom + 6) + 'px';
    panel.style.right = Math.max(6, window.innerWidth - r.right) + 'px';
    panel.style.left = 'auto';
    panel.classList.add('open');
  }

  /* ---------- put things in place ---------- */
  function place() {
    var row = document.querySelector('.et-file-row');
    if (!row) return;
    var more = $('mbMoreBtn');
    if (!more) {
      more = document.createElement('button');
      more.id = 'mbMoreBtn';
      more.type = 'button';
      more.className = 'editor-btn';
      more.title = 'More';
      more.setAttribute('aria-label', 'More');
      more.innerHTML = DOTS;
      more.addEventListener('click', function (e) {
        e.stopPropagation();
        if (panel.classList.contains('open')) { closePanel(); return; }
        var ae = null;
        if (ae && ae !== document.body && ae.blur) { ae.blur(); setTimeout(function () { openPanel(more); }, 150); }
        else openPanel(more);
      });
      more.addEventListener('mousedown', function (e) { e.preventDefault(); });
      row.appendChild(more);
    }
    KEEP.forEach(function (id) {
      var b = $(id);
      if (b && b.parentNode !== row) row.insertBefore(b, more);
    });
  }

  document.addEventListener('click', closePanel);
  var lastW = window.innerWidth;
  window.addEventListener('resize', function () { if (window.innerWidth !== lastW) { lastW = window.innerWidth; closePanel(); } });
  var ep = $('editorPage');
  if (ep) {
    new MutationObserver(function () { if (ep.hidden) closePanel(); })
      .observe(ep, { attributes: true, attributeFilter: ['hidden'] });
  }

  place();
  document.documentElement.classList.add('mbtb-ready');
  var tb = document.querySelector('.editor-toolbar');
  if (tb) {
    var t = null;
    new MutationObserver(function () {
      clearTimeout(t);
      t = setTimeout(place, 50);
    }).observe(tb, { childList: true, subtree: true });
  }
  var n = 0;
var iv = setInterval(function () {
place();
if (++n > 40) clearInterval(iv);
}, 500);

function openAiSetupOld() {
if (document.getElementById('mbAiSetupCard')) return;
var savedKey = '';
try { savedKey = localStorage.getItem('mb_custom_ai_key') || ''; } catch(e) {}
var savedUrl = '';
try { savedUrl = localStorage.getItem('mb_custom_ai_url') || ''; } catch(e) {}

var card = document.createElement('div');
card.id = 'mbAiSetupCard';
card.style.cssText = 'position:fixed;z-index:10005;left:12px;right:12px;bottom:12px;max-width:400px;margin:0 auto;background:#17181c;border:1px solid #2c2d34;border-radius:16px;padding:16px;box-shadow:0 14px 34px rgba(0,0,0,.55);font-family:system-ui,sans-serif;color:#fff;';
card.innerHTML = '<div style="font-size:11px;font-weight:800;letter-spacing:1.2px;color:#f01424;margin-bottom:10px;">ADD AI</div>' +
  '<label style="display:block;font-size:10px;font-weight:700;color:#8f919b;margin-bottom:4px;">AI API KEY</label>' +
  '<input id="mbAiKeyIn" type="password" placeholder="Paste your AI API key" value="' + savedKey + '" style="width:100%;box-sizing:border-box;background:#0d0e12;border:1px solid #25262d;color:#fff;border-radius:8px;padding:10px;font-size:14px;margin-bottom:12px;outline:none;">' +
  '<label style="display:block;font-size:10px;font-weight:700;color:#8f919b;margin-bottom:4px;">AI WEBSITE URL</label>' +
  '<input id="mbAiUrlIn" type="url" placeholder="https://your-ai-site.com" value="' + savedUrl + '" style="width:100%;box-sizing:border-box;background:#0d0e12;border:1px solid #25262d;color:#fff;border-radius:8px;padding:10px;font-size:14px;margin-bottom:16px;outline:none;">' +
  '<div style="display:flex;gap:8px;">' +
  '<button id="mbAiCancel" style="flex:1;padding:12px;border-radius:10px;border:1px solid #303139;background:transparent;color:#fff;font-weight:700;cursor:pointer;">Cancel</button>' +
  '<button id="mbAiSave" style="flex:1;padding:12px;border-radius:10px;border:0;background:#f01424;color:#fff;font-weight:800;cursor:pointer;">Save</button>' +
  '</div>';
  
document.body.appendChild(card);

card.querySelector('#mbAiCancel').onclick = function() { card.remove(); };
card.querySelector('#mbAiSave').onclick = function() {
  var k = card.querySelector('#mbAiKeyIn').value.trim();
  var u = card.querySelector('#mbAiUrlIn').value.trim();
  try {
    if (k) localStorage.setItem('mb_custom_ai_key', k); else localStorage.removeItem('mb_custom_ai_key');
    if (u) {
      if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
      localStorage.setItem('mb_custom_ai_url', u);
      if (window.showToast) window.showToast('AI saved', 'success');
      card.remove();
      openAiSheet();
    } else {
      localStorage.removeItem('mb_custom_ai_url');
      if (window.showToast) window.showToast('AI removed', 'success');
      card.remove();
    }
  } catch(e) {}
};
}

function openAiSheetOld() {
var url = '';
try { url = localStorage.getItem('mb_custom_ai_url') || ''; } catch(e) {}
if (!url) { openAiSetup(); return; }

if (document.getElementById('mbAiSheet')) return;

var bd = document.createElement('div');
bd.id = 'mbAiSheet';
bd.style.cssText = 'position:fixed;left:0;right:0;top:0;bottom:0;z-index:10003;background:transparent';

var sh = document.createElement('div');
sh.style.cssText = 'position:absolute;left:0;right:0;bottom:0;height:65vh;box-sizing:border-box;background:rgba(15,16,19,.92);border-top:1px solid rgba(255,255,255,.08);display:flex;flex-direction:column;transform:translateY(100%);transition:transform .26s cubic-bezier(.2,.8,.25,1);font-family:system-ui,sans-serif;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)';

sh.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-bottom:1px solid rgba(255,255,255,.08);background:rgba(0,0,0,.3);flex:none">' +
    '<b style="font-size:14px;color:#fff">AI</b>' +
    '<div style="display:flex;gap:8px">' +
    '<button id="mbAiRefresh" style="width:32px;height:32px;border-radius:8px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);color:#fff;font-size:16px;cursor:pointer;display:flex;align-items:center;justify-content:center" title="Refresh"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg></button>' +
    '<button id="mbAiSetup" style="height:32px;padding:0 10px;border-radius:8px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);color:#fff;font-size:12px;font-weight:700;cursor:pointer" title="Change AI">Change</button>' +
    '<button id="mbAiClose" style="width:32px;height:32px;border-radius:8px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);color:#fff;font-size:18px;cursor:pointer;display:flex;align-items:center;justify-content:center" title="Close">✕</button>' +
    '</div></div>' +
    '<iframe id="mbAiFrame" src="' + url + '" style="flex:1;width:100%;border:0;background:#fff"></iframe>';
    
bd.appendChild(sh);
document.body.appendChild(bd);

bd.addEventListener('click', function (e) { if (e.target === bd) closeAiSheet(); });
sh.querySelector('#mbAiClose').onclick = closeAiSheet;
sh.querySelector('#mbAiRefresh').onclick = function() { var f = sh.querySelector('#mbAiFrame'); f.src = f.src; };
sh.querySelector('#mbAiSetup').onclick = function() { closeAiSheet(); openAiSetup(); };

requestAnimationFrame(function () { requestAnimationFrame(function () { sh.style.transform = 'translateY(0)'; }); });
}

function closeAiSheetOld() {
var bd = document.getElementById('mbAiSheet');
if (!bd) return;
var sh = bd.firstChild;
sh.style.transform = 'translateY(100%)';
setTimeout(function () { bd.remove(); }, 260);
}

/* ---------- Add Ai: light bottom sheet with Multi Bundle / AI tabs ---------- */
var AI_IC = {
refresh: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>',
edit: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
out: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14L21 3"/></svg>',
x: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>'
};
function aiRead(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
function aiStore(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }
function aiToast(m, t) { if (window.showToast) window.showToast(m, t); }
function aiFixUrl(v) {
var u = String(v || '').trim();
if (!u) return '';
if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
try { var p = new URL(u); if (p.hostname.indexOf('.') < 0 && p.hostname !== 'localhost') return ''; return p.href; } catch (e) { return ''; }
}
function aiCss() {
if (document.getElementById('mbAiStyle')) return;
var st = document.createElement('style');
st.id = 'mbAiStyle';
st.textContent = [
'#mbAiSheet{position:fixed;left:0;right:0;top:0;bottom:0;z-index:10002;background:transparent;pointer-events:none}',
'#mbAiSheet.open{pointer-events:auto}',
'#mbAiSheet .ai-sh{position:absolute;left:0;right:0;bottom:0;height:64%;max-height:620px;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;background:rgba(10,11,14,.92);border-top:1px solid rgba(255,255,255,.08);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);transform:translateY(102%);visibility:hidden;transition:transform .26s cubic-bezier(.2,.8,.25,1),visibility 0s linear .26s;padding-bottom:env(safe-area-inset-bottom,0px);font-family:system-ui,-apple-system,sans-serif;color:#E9E7E2}',
'#mbAiSheet.open .ai-sh{transform:none;visibility:visible;transition:transform .26s cubic-bezier(.2,.8,.25,1)}',
'#mbAiSheet .ai-tabs{display:flex;align-items:stretch;gap:2px;padding:0 6px;background:rgba(0,0,0,.35);border-bottom:1px solid rgba(255,255,255,.08);flex:none}',
'#mbAiSheet .ai-tab{flex:1;height:46px;background:transparent;border:0;border-bottom:2px solid transparent;color:#8f919b;font:700 14px system-ui,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent}',
'#mbAiSheet .ai-tab.on{color:#E9E7E2;border-bottom-color:var(--red,#f01424)}',
'#mbAiSheet .ai-ib{flex:none;width:40px;height:46px;display:flex;align-items:center;justify-content:center;background:transparent;border:0;color:#8f919b;cursor:pointer;padding:0}',
'#mbAiSheet .ai-ib:active{color:#E9E7E2}',
'#mbAiSheet .ai-note{display:flex;align-items:center;gap:8px;padding:7px 12px;font-size:11px;line-height:1.4;color:#8f919b;background:rgba(0,0,0,.3);border-bottom:1px solid rgba(255,255,255,.06);flex:none}',
'#mbAiSheet .ai-note span{flex:1;min-width:0}',
'#mbAiSheet .ai-note button{flex:none;background:transparent;border:0;color:#8f919b;cursor:pointer;padding:2px;display:flex}',
'#mbAiSheet .ai-note[hidden]{display:none}',
'#mbAiSheet iframe{flex:1;width:100%;border:0;background:#fff}',
'#mbAiSetupBd .ai-set{scrollbar-width:thin;scrollbar-color:#3a3c46 rgba(255,255,255,.05)}',
'#mbAiSetupBd .ai-set::-webkit-scrollbar{width:8px}',
'#mbAiSetupBd .ai-set::-webkit-scrollbar-track{background:rgba(255,255,255,.05)}',
'#mbAiSetupBd .ai-set::-webkit-scrollbar-thumb{background:#3a3c46;border-radius:4px}',
'#mbAiSetupBd .ai-set::-webkit-scrollbar-thumb:hover{background:#4a4c58}',
'body:has(#mbAiSheet.open) #toastRoot,body:has(#mbAiSetupBd) #toastRoot{z-index:10010}'
].join('');
document.head.appendChild(st);
}
var aiBd = null, aiSh = null, aiFrame = null;
var aivEl = null, aivFrame = null;
function aivCss() {
if (document.getElementById('mbAivStyle')) return;
var st = document.createElement('style');
st.id = 'mbAivStyle';
st.textContent = [
'#mbAiFull{position:fixed;left:0;right:0;top:0;bottom:0;z-index:10002;display:none;pointer-events:none;font-family:system-ui,-apple-system,sans-serif;color:#E9E7E2}',
'#mbAiFull.show{display:block}',
'#mbAiFull .aiv-pane{position:absolute;left:0;right:0;top:0;bottom:calc(56px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);background:#0a0b0e;visibility:hidden;pointer-events:none}',
'#mbAiFull.ai .aiv-pane{visibility:visible;pointer-events:auto}',
'#mbAiFull .aiv-note{display:flex;align-items:center;gap:8px;padding:7px 12px;font-size:11px;line-height:1.4;color:#8f919b;background:rgba(0,0,0,.3);border-bottom:1px solid rgba(255,255,255,.06);flex:none}',
'#mbAiFull .aiv-note span{flex:1;min-width:0}',
'#mbAiFull .aiv-note button{flex:none;background:transparent;border:0;color:#8f919b;cursor:pointer;padding:2px;display:flex}',
'#mbAiFull .aiv-note[hidden]{display:none}',
'#mbAiFull iframe{flex:1;width:100%;border:0;background:#fff}',
'#mbAiFull .aiv-bar{position:absolute;left:0;right:0;bottom:0;height:calc(56px + env(safe-area-inset-bottom,0px));box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:2px;padding:0 8px env(safe-area-inset-bottom,0px);background:rgba(0,0,0,.88);border-top:1px solid rgba(255,255,255,.08);pointer-events:auto}',
'#mbAiFull.ai .aiv-bar{background:#000}',
'#mbAiFull .aiv-tab{flex:1 1 0;min-width:0;max-width:150px;height:40px;background:transparent;border:0;border-radius:10px;color:#8f919b;font:700 13px system-ui,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent}',
'#mbAiFull .aiv-tab.on{color:#E9E7E2;background:rgba(255,255,255,.09)}',
'#mbAiFull .aiv-ib{flex:none;width:34px;height:40px;display:flex;align-items:center;justify-content:center;background:transparent;border:0;color:#8f919b;cursor:pointer;padding:0;-webkit-tap-highlight-color:transparent}',
'#mbAiFull .aiv-ib:active{color:#E9E7E2}',
'#mbAiFull .aiv-ai-only{display:none}',
'#mbAiFull.ai .aiv-ai-only{display:flex}',
'body:has(#mbAiFull.show) #toastRoot{z-index:10010}'
].join('');
document.head.appendChild(st);
}
function aivLift() {
if (!aivEl) return;
var vv = window.visualViewport;
aivEl.style.bottom = (vv && aivEl.classList.contains('ai')) ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) + 'px' : '0px';
}
function aivSet(m) {
if (!aivEl) return;
aivEl.classList.add('show');
aivEl.classList.toggle('ai', m === 'ai');
aivEl.querySelector('#aivTabAi').classList.toggle('on', m === 'ai');
aivEl.querySelector('#aivTabMb').classList.toggle('on', m !== 'ai');
try { var ae = document.activeElement; if (ae && ae !== document.body && ae.blur) ae.blur(); } catch (e) {}
aivLift();
}
function aivBuild() {
if (aivEl) return;
aivCss();
aivEl = document.createElement('div');
aivEl.id = 'mbAiFull';
aivEl.innerHTML =
'<div class="aiv-pane">' +
'<div class="aiv-note" id="aivNote"><span>If the site stays blank, it blocks embedding. Use the open-in-browser button below.</span><button type="button" id="aivNoteX" aria-label="Dismiss">' + AI_IC.x + '</button></div>' +
'<iframe id="aivFrame" title="AI" allow="clipboard-write; microphone; fullscreen"></iframe>' +
'</div>' +
'<div class="aiv-bar">' +
'<button type="button" class="aiv-tab" id="aivTabMb">Multi Bundle</button>' +
'<button type="button" class="aiv-tab on" id="aivTabAi">AI</button>' +
'<button type="button" class="aiv-ib aiv-ai-only" id="aivRefresh" title="Reload AI" aria-label="Reload AI">' + AI_IC.refresh + '</button>' +
'<button type="button" class="aiv-ib aiv-ai-only" id="aivChange" title="Change AI" aria-label="Change AI">' + AI_IC.edit + '</button>' +
'<button type="button" class="aiv-ib aiv-ai-only" id="aivOut" title="Open in browser" aria-label="Open in browser">' + AI_IC.out + '</button>' +
'<button type="button" class="aiv-ib" id="aivClose" title="Close AI" aria-label="Close AI">' + AI_IC.x + '</button>' +
'</div>';
document.body.appendChild(aivEl);
aivFrame = aivEl.querySelector('#aivFrame');
Array.prototype.forEach.call(aivEl.querySelectorAll('.aiv-bar button'), function (b) { b.addEventListener('mousedown', function (e) { e.preventDefault(); }); });
aivEl.querySelector('#aivTabMb').addEventListener('click', function () { aivSet('mb'); });
aivEl.querySelector('#aivTabAi').addEventListener('click', function () { aivSet('ai'); });
aivEl.querySelector('#aivRefresh').addEventListener('click', function () { var u = aivFrame.getAttribute('data-src'); if (u) aivFrame.src = u; });
aivEl.querySelector('#aivChange').addEventListener('click', function () { closeAiSheet(); openAiSetup(); });
aivEl.querySelector('#aivOut').addEventListener('click', function () { var u = aiRead('mb_custom_ai_url'); if (u) window.open(u, '_blank', 'noopener'); });
aivEl.querySelector('#aivClose').addEventListener('click', closeAiSheet);
aivEl.querySelector('#aivNoteX').addEventListener('click', function () { aiStore('mb_ai_note_x', '1'); aivEl.querySelector('#aivNote').hidden = true; });
document.addEventListener('keydown', function (e) {
if (e.key === 'Escape' && aivEl && aivEl.classList.contains('ai')) aivSet('mb');
});
var ep3 = document.getElementById('editorPage');
if (ep3) new MutationObserver(function () { if (ep3.hidden) closeAiSheet(); }).observe(ep3, { attributes: true, attributeFilter: ['hidden'] });
if (window.visualViewport) { visualViewport.addEventListener('resize', aivLift); visualViewport.addEventListener('scroll', aivLift); }
}
function openAiSheet() {
if (aivIsApi()) { aivBuild(); aivChatBuild(); aivEl.classList.add('api'); aivSet('ai'); return; }
if (aivEl) aivEl.classList.remove('api');
var url = aiRead('mb_custom_ai_url');
if (!url) { openAiSetup(); return; }
aivBuild();
if (aivFrame.getAttribute('data-src') !== url) { aivFrame.setAttribute('data-src', url); aivFrame.src = url; }
aivEl.querySelector('#aivNote').hidden = aiRead('mb_ai_note_x') === '1';
aivSet('ai');
}
function closeAiSheet() {
if (!aivEl) return;
aivEl.classList.remove('show', 'ai');
aivEl.style.bottom = '0px';
}
function openAiSetup() { openAiSetupOld(); }

/* ---------- Built-in AI chat (Anthropic API key) ---------- */
var aivChat = { msgs: [], busy: false, err: '' };
var AIV_SYS = 'You are a coding assistant inside a phone code editor. Keep answers short. When code must change, give the full line to search for and the full replacement line, each in its own code block, one edit at a time, so they can be copied into search and replace.';
var AIV_SEND = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>';
function aivIsApi() { return /^sk-ant-/.test(aiRead('mb_custom_ai_key').trim()); }
function aivCopy(t) {
function ok() { aiToast('Copied', 'success'); }
function fb() {
var x = document.createElement('textarea');
x.value = t;
x.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
document.body.appendChild(x);
x.select();
try { document.execCommand('copy'); ok(); } catch (e) {}
x.remove();
}
try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(ok, fb); return; } } catch (e) {}
fb();
}
function aivChatCss() {
if (document.getElementById('mbAivChatStyle')) return;
var st = document.createElement('style');
st.id = 'mbAivChatStyle';
st.textContent = [
'#mbAiFull .aiv-chat{flex:1;min-height:0;display:none;flex-direction:column}',
'#mbAiFull.api .aiv-chat{display:flex}',
'#mbAiFull.api iframe,#mbAiFull.api .aiv-note,#mbAiFull.api #aivOut{display:none}',
'#mbAiFull .aiv-log{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px 12px 6px}',
'#mbAiFull .aiv-hint{color:#8f919b;font-size:13px;line-height:1.5;padding:8px 2px}',
'#mbAiFull .aiv-m{margin:0 0 14px;font-size:14px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}',
'#mbAiFull .aiv-m.u{background:#1c1d23;border-radius:12px;padding:9px 12px;margin-left:34px}',
'#mbAiFull .aiv-think,#mbAiFull .aiv-err{color:#8f919b}',
'#mbAiFull .aiv-err{color:#ff8a93}',
'#mbAiFull .aiv-cb{position:relative;margin:8px 0;background:#13141a;border:1px solid #25262d;border-radius:10px}',
'#mbAiFull .aiv-cb pre{margin:0;padding:10px 62px 10px 12px;overflow-x:auto;white-space:pre;font:12.5px/1.45 ui-monospace,Menlo,Consolas,monospace;color:#E9E7E2}',
'#mbAiFull .aiv-cpy{position:absolute;top:6px;right:6px;height:26px;padding:0 10px;border-radius:8px;border:1px solid #303139;background:#20222a;color:#E9E7E2;font:700 11px system-ui,sans-serif;cursor:pointer}',
'#mbAiFull .aiv-cpy:active{background:#2d303a}',
'#mbAiFull .aiv-all{display:inline-block;margin-top:4px;padding:0;border:0;background:transparent;color:#8f919b;font:700 11px system-ui,sans-serif;cursor:pointer}',
'#mbAiFull .aiv-inrow{display:flex;align-items:flex-end;gap:8px;padding:8px 10px 10px;border-top:1px solid rgba(255,255,255,.08);background:#0a0b0e;flex:none}',
'#mbAiFull .aiv-inrow textarea{flex:1;min-width:0;max-height:120px;resize:none;box-sizing:border-box;background:#0d0e12;border:1px solid #2c2d34;color:#fff;border-radius:12px;padding:10px 12px;font:16px/1.35 system-ui,sans-serif;outline:none}',
'#mbAiFull .aiv-inrow button{flex:none;width:40px;height:40px;border-radius:50%;border:0;background:#E9E7E2;color:#0a0b0e;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}'
].join('');
document.head.appendChild(st);
}
function aivMsgEl(role, text) {
var d = document.createElement('div');
d.className = 'aiv-m ' + (role === 'user' ? 'u' : 'a');
if (role === 'user') { d.textContent = text; return d; }
function addText(s) {
s = s.replace(/^\n+|\n+$/g, '');
if (!s) return;
var p = document.createElement('div');
p.textContent = s;
d.appendChild(p);
}
var re = /```[^\n]*\n([\s\S]*?)```/g, last = 0, m;
while ((m = re.exec(text))) {
addText(text.slice(last, m.index));
var code = m[1].replace(/\n$/, '');
var w = document.createElement('div');
w.className = 'aiv-cb';
var pre = document.createElement('pre');
pre.textContent = code;
var b = document.createElement('button');
b.type = 'button';
b.className = 'aiv-cpy';
b.textContent = 'Copy';
b.addEventListener('mousedown', function (e) { e.preventDefault(); });
(function (c) { b.addEventListener('click', function () { aivCopy(c); }); })(code);
w.appendChild(pre);
w.appendChild(b);
d.appendChild(w);
last = re.lastIndex;
}
addText(text.slice(last));
var all = document.createElement('button');
all.type = 'button';
all.className = 'aiv-all';
all.textContent = 'Copy all';
all.addEventListener('mousedown', function (e) { e.preventDefault(); });
all.addEventListener('click', function () { aivCopy(text); });
d.appendChild(all);
return d;
}
function aivChatPaint() {
var log = aivEl && aivEl.querySelector('#aivLog');
if (!log) return;
log.textContent = '';
if (!aivChat.msgs.length && !aivChat.busy) {
var h = document.createElement('div');
h.className = 'aiv-hint';
h.textContent = 'Ask for code help. Answers come with Copy buttons for search and replace. Tap the reload button for a new chat.';
log.appendChild(h);
}
aivChat.msgs.forEach(function (m) { log.appendChild(aivMsgEl(m.role, m.content)); });
if (aivChat.busy) {
var t = document.createElement('div');
t.className = 'aiv-m aiv-think';
t.textContent = 'Thinking...';
log.appendChild(t);
}
if (aivChat.err) {
var er = document.createElement('div');
er.className = 'aiv-m aiv-err';
er.textContent = aivChat.err;
log.appendChild(er);
}
log.scrollTop = log.scrollHeight;
}
async function aivChatSend() {
if (aivChat.busy) return;
var ta = aivEl.querySelector('#aivIn'), text = ta.value.trim();
if (!text) return;
var key = aiRead('mb_custom_ai_key').trim();
aivChat.msgs.push({ role: 'user', content: text });
ta.value = '';
ta.style.height = '';
aivChat.busy = true;
aivChat.err = '';
aivChatPaint();
try {
var r = await fetch('https://api.anthropic.com/v1/messages', {
method: 'POST',
headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
body: JSON.stringify({ model: aiRead('mb_ai_model') || 'claude-sonnet-5-5', max_tokens: 4096, system: AIV_SYS, messages: aivChat.msgs })
});
var j = {};
try { j = await r.json(); } catch (e1) {}
if (!r.ok) throw new Error((j && j.error && j.error.message) || ('Error ' + r.status));
var out = (j.content || []).map(function (c) { return c.type === 'text' ? c.text : ''; }).join('');
aivChat.msgs.push({ role: 'assistant', content: out || '(empty answer)' });
} catch (e) {
aivChat.msgs.pop();
ta.value = text;
aivChat.err = /failed to fetch|network/i.test((e && e.message) || '') ? 'No connection. Check your internet and try again.' : ((e && e.message) || 'Could not reach the AI');
}
aivChat.busy = false;
aivChatPaint();
}
function aivChatBuild() {
aivChatCss();
if (aivEl.querySelector('.aiv-chat')) return;
var c = document.createElement('div');
c.className = 'aiv-chat';
c.innerHTML = '<div class="aiv-log" id="aivLog"></div><div class="aiv-inrow"><textarea id="aivIn" rows="1" placeholder="Ask AI"></textarea><button type="button" id="aivSend" aria-label="Send">' + AIV_SEND + '</button></div>';
aivEl.querySelector('.aiv-pane').appendChild(c);
var ta = c.querySelector('#aivIn'), sb = c.querySelector('#aivSend');
ta.addEventListener('input', function () { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; });
sb.addEventListener('mousedown', function (e) { e.preventDefault(); });
sb.addEventListener('click', aivChatSend);
aivEl.querySelector('#aivRefresh').addEventListener('click', function () {
if (aivEl.classList.contains('api') && !aivChat.busy) { aivChat.msgs = []; aivChat.err = ''; aivChatPaint(); }
});
aivChatPaint();
}
function aiLift() {
if (!aiBd) return;
var vv = window.visualViewport;
aiBd.style.bottom = (vv && aiBd.classList.contains('open')) ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) + 'px' : '0px';
}
function aiBuild() {
if (aiBd) return;
aiCss();
aiBd = document.createElement('div');
aiBd.id = 'mbAiSheet';
aiSh = document.createElement('div');
aiSh.className = 'ai-sh';
aiSh.innerHTML =
'<div class="ai-tabs">' +
'<button type="button" class="ai-tab" id="aiTabMb">Multi Bundle</button>' +
'<button type="button" class="ai-tab on" id="aiTabAi">AI</button>' +
'<button type="button" class="ai-ib" id="aiRefresh" title="Reload AI" aria-label="Reload AI">' + AI_IC.refresh + '</button>' +
'<button type="button" class="ai-ib" id="aiChange" title="Change AI" aria-label="Change AI">' + AI_IC.edit + '</button>' +
'<button type="button" class="ai-ib" id="aiOut" title="Open in browser" aria-label="Open in browser">' + AI_IC.out + '</button>' +
'</div>' +
'<div class="ai-note" id="aiNote"><span>If the site stays blank, it blocks embedding. Use the open-in-browser button above.</span><button type="button" id="aiNoteX" aria-label="Dismiss">' + AI_IC.x + '</button></div>' +
'<iframe id="aiFrame" title="AI" allow="clipboard-write; microphone; fullscreen"></iframe>';
aiBd.appendChild(aiSh);
document.body.appendChild(aiBd);
aiFrame = aiSh.querySelector('#aiFrame');
aiBd.addEventListener('click', function (e) { if (e.target === aiBd) closeAiSheet(); });
aiSh.querySelector('#aiTabMb').addEventListener('click', closeAiSheet);
aiSh.querySelector('#aiTabAi').addEventListener('click', function () { aiBd.classList.add('open'); aiLift(); });
aiSh.querySelector('#aiRefresh').addEventListener('click', function () { var u = aiFrame.getAttribute('data-src'); if (u) aiFrame.src = u; });
aiSh.querySelector('#aiChange').addEventListener('click', function () { closeAiSheet(); openAiSetup(); });
aiSh.querySelector('#aiOut').addEventListener('click', function () { var u = aiRead('mb_custom_ai_url'); if (u) window.open(u, '_blank', 'noopener'); });
aiSh.querySelector('#aiNoteX').addEventListener('click', function () { aiStore('mb_ai_note_x', '1'); aiSh.querySelector('#aiNote').hidden = true; });
document.addEventListener('keydown', function (e) {
if (e.key === 'Escape' && aiBd && aiBd.classList.contains('open')) closeAiSheet();
});
var ep2 = document.getElementById('editorPage');
if (ep2) new MutationObserver(function () { if (ep2.hidden) closeAiSheet(); }).observe(ep2, { attributes: true, attributeFilter: ['hidden'] });
if (window.visualViewport) { visualViewport.addEventListener('resize', aiLift); visualViewport.addEventListener('scroll', aiLift); }
}
function openAiSetupOld() {
aiCss();
var old = document.getElementById('mbAiSetupBd'); if (old) old.remove();
closeAiSheet();
var key = aiRead('mb_custom_ai_key'), url = aiRead('mb_custom_ai_url');
var bd = document.createElement('div');
bd.id = 'mbAiSetupBd';
bd.style.cssText = 'position:fixed;left:0;right:0;top:0;bottom:0;z-index:10004;background:transparent';
var sh = document.createElement('div');
sh.className = 'ai-set';
sh.style.cssText = 'position:absolute;left:0;right:0;bottom:0;box-sizing:border-box;max-height:100%;overflow-y:auto;background:rgba(10,11,14,.92);border-top:1px solid rgba(255,255,255,.08);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);padding:14px 16px calc(env(safe-area-inset-bottom,0px) + 16px);transform:translateY(102%);transition:transform .26s cubic-bezier(.2,.8,.25,1);font-family:system-ui,-apple-system,sans-serif;color:#E9E7E2';
var lbl = 'display:block;font-size:10px;font-weight:800;letter-spacing:1.2px;color:#8f919b;margin:12px 0 5px';
var inp = 'width:100%;box-sizing:border-box;background:#0d0e12;border:1px solid #2c2d34;color:#fff;border-radius:10px;padding:12px 13px;font-size:15px;font-family:inherit;outline:none';
sh.innerHTML =
'<div style="display:flex;align-items:center;justify-content:space-between">' +
'<b style="font-size:11px;font-weight:800;letter-spacing:2px;color:var(--red,#f01424)">ADD AI</b>' +
'<button type="button" id="aiSetUpX" aria-label="Close" style="width:32px;height:32px;display:flex;align-items:center;justify-content:center;background:transparent;border:0;color:#8f919b;cursor:pointer;padding:0">' + AI_IC.x + '</button></div>' +
'<label style="' + lbl + '" for="aiSetKey">AI API KEY</label>' +
'<input id="aiSetKey" type="password" autocomplete="off" placeholder="Paste your AI API key" style="' + inp + '">' +
'<label style="' + lbl + '" for="aiSetUrl">AI WEBSITE URL</label>' +
'<input id="aiSetUrl" type="url" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="https://chat.openai.com" style="' + inp + '">' +
'<div id="aiSetErr" style="display:none;color:#ff6b75;font-size:12px;margin-top:8px"></div>' +
'<div style="font-size:12px;color:#8f919b;line-height:1.55;margin-top:12px">The API key is saved for AI Chat. The link opens right here inside Multi Bundle, in a light card over your code. Tap Multi Bundle any time to go back, and your AI chat stays as you left it.</div>' +
'<div style="display:flex;gap:8px;margin-top:14px">' +
'<button type="button" id="aiSetCancel" style="flex:1;height:46px;border-radius:12px;border:1px solid #3a3c46;background:transparent;color:#E9E7E2;font-size:14px;font-weight:700;font-family:inherit;cursor:pointer">Cancel</button>' +
'<button type="button" id="aiSetSave" style="flex:2;height:46px;border-radius:12px;border:0;background:var(--red,#f01424);color:#fff;font-size:14px;font-weight:800;font-family:inherit;cursor:pointer">Save</button>' +
'</div>';
bd.appendChild(sh);
document.body.appendChild(bd);
var kEl = sh.querySelector('#aiSetKey'), uEl = sh.querySelector('#aiSetUrl'), er = sh.querySelector('#aiSetErr');
kEl.value = key; uEl.value = url;
var gone = false;
function lift() { var vv = window.visualViewport; bd.style.bottom = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) + 'px' : '0px'; }
function onKey(e) { if (e.key === 'Escape') shut(); }
function shut() {
if (gone) return; gone = true;
document.removeEventListener('keydown', onKey);
if (window.visualViewport) { visualViewport.removeEventListener('resize', lift); visualViewport.removeEventListener('scroll', lift); }
sh.style.transform = 'translateY(102%)';
setTimeout(function () { bd.remove(); }, 270);
}
bd.__shut = shut;
bd.addEventListener('click', function (e) { if (e.target === bd) shut(); });
sh.querySelector('#aiSetUpX').onclick = shut;
sh.querySelector('#aiSetCancel').onclick = shut;
kEl.oninput = function () { er.style.display = 'none'; };
uEl.oninput = function () { er.style.display = 'none'; };
sh.querySelector('#aiSetSave').onclick = function () {
var k = kEl.value.trim(), raw = uEl.value.trim(), u = raw ? aiFixUrl(raw) : '';
if (raw && !u) { er.textContent = 'That link does not look right. Try something like https://chat.openai.com'; er.style.display = 'block'; return; }
aiStore('mb_custom_ai_key', k);
aiStore('mb_custom_ai_url', u);
shut();
if (u) { aiToast('AI saved', 'success'); setTimeout(openAiSheet, 140); }
else if (k) { aiToast('AI API key saved', 'success'); }
else { aiToast('AI removed'); }
};
document.addEventListener('keydown', onKey);
if (window.visualViewport) { visualViewport.addEventListener('resize', lift); visualViewport.addEventListener('scroll', lift); }
try { var ae = document.activeElement; if (ae && ae !== document.body && ae.blur) ae.blur(); } catch (e) {}
requestAnimationFrame(function () { requestAnimationFrame(function () { sh.style.transform = 'translateY(0)'; }); });
setTimeout(function () { if (gone) return; try { (key ? uEl : kEl).focus(); } catch (e) {} }, 320);
}
function openAiSheetOld() {
var url = aiRead('mb_custom_ai_url');
if (!url) { openAiSetup(); return; }
aiBuild();
if (aiFrame.getAttribute('data-src') !== url) { aiFrame.setAttribute('data-src', url); aiFrame.src = url; }
aiSh.querySelector('#aiNote').hidden = aiRead('mb_ai_note_x') === '1';
try { var ae = document.activeElement; if (ae && ae !== document.body && ae.blur) ae.blur(); } catch (e) {}
aiBd.classList.add('open');
aiLift();
}
function closeAiSheetOld() {
if (!aiBd) return;
aiBd.classList.remove('open');
aiLift();
}
})();