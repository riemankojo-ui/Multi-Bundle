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
    ['editorSearchBtn', 'Search'],
    /* settings is listed after Files */
  ];

  function $(id) { return document.getElementById(id); }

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
    '#mbMorePanel button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:10px 2px;background:#20222a;color:#e5e6ea;border:1px solid #303139;border-radius:8px;font-size:11px;font-weight:700;font-family:inherit;cursor:pointer}',
    '#mbMorePanel button:active{background:#2d303a}',
    '#mbMorePanel button:disabled{opacity:.35}'
  ].join('\n');
  var st = document.createElement('style');
  st.id = 'mbMoreStyle';
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------- the More button and menu ---------- */
  var DOTS = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>';
  var panel = document.createElement('div');
  panel.id = 'mbMorePanel';
  document.body.appendChild(panel);

  function closePanel() { panel.classList.remove('open'); }

  function fillPanel() {
    panel.innerHTML = '';
    MORE.forEach(function (m) {
      var orig = $(m[0]);
      if (m[0] === 'editorRedoBtn') return;
      if (!orig) return;
      var b = document.createElement('button');
      b.type = 'button';
      var svg = orig.querySelector('svg');
      if (svg) {
        var c = svg.cloneNode(true);
        c.setAttribute('width', '20');
        c.setAttribute('height', '20');
        b.appendChild(c);
      }
      var s = document.createElement('span');
      s.textContent = m[1];
      b.appendChild(s);
      b.disabled = m[0] === 'editorUndoBtn' ? false : !!orig.disabled;
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        closePanel();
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
})();
