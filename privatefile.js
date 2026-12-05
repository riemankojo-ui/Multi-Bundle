/* privatefile.js
   Long-press the editor Save button -> small popup (top right, under Save) with a
   "Private" switch and a "Delete" row.
   A private file is muted and unticked in the Publish list, and will not be
   published until you turn Private off again. The card's Delete row deletes the file.
   Also: tapping anywhere while the new-file name box is open creates the file if a name is typed, otherwise resets it (keyboard closes, tap does not reach the code).
   Also: window.__mbSwapName(open, newName) plays the name-swap animation when a file is imported. */
(function () {
  var sv = document.getElementById('editorSaveBtn');
  if (!sv || window.__mbPrivate) return;
  window.__mbPrivate = 1;

  function pid() { return (typeof currentProjectId !== 'undefined') ? currentProjectId : ''; }
  function curPath() { var s = document.getElementById('editorFileSelect'); return s ? s.value : ''; }
  function toast(m, t) { if (window.showToast) window.showToast(m, t); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- private list (per project) ---------- */
  function getList() { try { var a = JSON.parse(localStorage.getItem('mb_private_' + pid()) || '[]'); if (!a.length) { var b = JSON.parse(localStorage.getItem('mb_private_bk_' + pid()) || '[]'); if (b.length) { localStorage.setItem('mb_private_' + pid(), JSON.stringify(b)); a = b; } } return a; } catch (e) { return []; } }
  function setList(a) { try { localStorage.setItem('mb_private_' + pid(), JSON.stringify(a)); localStorage.setItem('mb_private_bk_' + pid(), JSON.stringify(a)); } catch (e) {} }
  function isPrivate(p) { return getList().indexOf(p) > -1; }
  function skipGet() { try { return JSON.parse(localStorage.getItem('mb_pb_skip_' + pid()) || '[]'); } catch (e) { return []; } }
  function skipSet(a) { try { localStorage.setItem('mb_pb_skip_' + pid(), JSON.stringify(a)); } catch (e) {} }
  function setPrivate(path, on) {
    var l = getList().filter(function (x) { return x !== path; });
    if (on) l.push(path);
    setList(l);
    try { if (window.__mbBlockSync) window.__mbBlockSync([path], on); } catch (e) {}
    var sk = skipGet().filter(function (x) { return x !== path; });
    if (on) sk.push(path);          /* keeps it unticked in the Publish list */
    skipSet(sk);
  }

  /* ---------- used by the file picker and file manager Private buttons ---------- */
  window.__mbIsPrivate = isPrivate;
  /* ---------- selection bars (file picker + file manager) ---------- */
  var UNLOCK_SVG = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/></svg>';
  var LOCK_SVG = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  /* sets the button icon: unlock icon + tiny red total when the selection holds locked files */
  window.__mbPrivSync = function (btn, paths) {
    if (!btn) return;
    var n = (paths || []).filter(isPrivate).length;
    btn.style.position = 'relative';
    if (n) {
      btn.innerHTML = UNLOCK_SVG + '<span style="position:absolute;top:2px;right:2px;min-width:12px;padding:0 2px;box-sizing:border-box;text-align:center;font:800 10px/12px system-ui,sans-serif;color:#ff3b47;pointer-events:none">' + n + '</span>';
      btn.setAttribute('aria-label', n + ' locked');
    } else {
      btn.innerHTML = LOCK_SVG;
      btn.setAttribute('aria-label', 'Private');
    }
  };

  function dropCard(rowsHtml, id) {
    var old = document.getElementById('mbPrivCard2'); if (old) old.remove();
    var anchor = document.querySelector('.mbfp-selbar .pv') || document.querySelector('[data-act="priv"]');
    var r = anchor ? anchor.getBoundingClientRect() : { bottom: 60, right: window.innerWidth - 8 };
    var ov = document.createElement('div');
    ov.id = 'mbPrivCard2';
    ov.style.cssText = 'position:fixed;inset:0;z-index:10060;background:transparent';
    var c = document.createElement('div');
    c.style.cssText = 'position:absolute;top:' + (r.bottom + 8) + 'px;right:' + Math.max(8, window.innerWidth - r.right) + 'px;min-width:220px;background:#252528;border:1px solid #333338;border-radius:10px;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,.55);font-family:system-ui,sans-serif;color:#fff';
    c.innerHTML = rowsHtml;
    ov.appendChild(c);
    ov.onclick = function (e) { if (e.target === ov) ov.remove(); };
    document.body.appendChild(ov);
    return { ov: ov, c: c };
  }
  var ROW = 'display:flex;align-items:center;gap:16px;width:100%;text-align:left;background:none;border:0;border-radius:0;padding:16px 18px;color:#ece9e2;font:inherit;font-weight:700;font-size:16px;cursor:pointer';

  window.__mbPrivToggle = function (paths, done) {
    paths = (paths || []).filter(Boolean); if (!paths.length) return;
    var locked = paths.filter(isPrivate), free = paths.filter(function (p) { return !isPrivate(p); });
    function finish(msg) { toast(msg, 'success'); return function () { var o = document.getElementById('mbPrivCard2'); if (o) o.remove(); if (typeof done === 'function') done(); }; }
    function plural(n) { return n + ' file' + (n === 1 ? '' : 's'); }

    if (!locked.length) {
      /* nothing locked yet: simple Private switch */
      var k = dropCard('<button type="button" id="mbPvSw" style="' + ROW + '"><span style="flex:none;display:block;width:24px;height:24px;color:#ece9e2">' + LOCK_SVG + '</span><span style="flex:1">Private</span>' +
        '<span id="mbPvSwT" style="flex:none;width:40px;height:22px;border-radius:11px;position:relative;background:#4a4b53;transition:background .15s"><i style="position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .15s"></i></span></button>');
      k.c.querySelector('#mbPvSw').onclick = function () {
        var t = k.c.querySelector('#mbPvSwT'); t.style.background = '#f01424'; t.firstChild.style.left = '20px';
        paths.forEach(function (x) { setPrivate(x, true); });
        setTimeout(finish(plural(paths.length) + ' locked'), 250);
      };
      return;
    }

    /* selection holds locked files: Unlock + Lock out files */
    var k2 = dropCard(
      '<button type="button" id="mbPvUn" style="' + ROW + '"><span style="flex:none;display:block;width:24px;height:24px">' + UNLOCK_SVG + '</span><span style="flex:1">Unlock files</span><span style="color:#ff3b47;font-size:13px;font-weight:800">' + locked.length + '</span></button>' +
      '<button type="button" id="mbPvLk" style="' + ROW + ';border-top:1px solid #333338' + (free.length ? '' : ';opacity:.4;cursor:default') + '"><span style="flex:none;display:block;width:24px;height:24px">' + LOCK_SVG + '</span><span style="flex:1">Lock out files</span><span style="color:#a2a3ad;font-size:13px;font-weight:800">' + free.length + '</span></button>');
    k2.c.querySelector('#mbPvUn').onclick = function () {
      locked.forEach(function (x) { setPrivate(x, false); });
      finish(plural(locked.length) + ' unlocked')();
    };
    k2.c.querySelector('#mbPvLk').onclick = function () {
      if (!free.length) { toast('Everything selected is already locked'); return; }
      free.forEach(function (x) { setPrivate(x, true); });
      finish(plural(free.length) + ' locked')();
    };
  };

  /* ---------- long press on Save ---------- */
  var timer = null, sx = 0, sy = 0, fired = false;
  sv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  sv.addEventListener('pointerdown', function (e) {
    fired = false; sx = e.clientX; sy = e.clientY; clearTimeout(timer);
    timer = setTimeout(function () { fired = true; if (navigator.vibrate) { try { navigator.vibrate(15); } catch (x) {} } openCard(); }, 550);
  });
  sv.addEventListener('pointermove', function (e) { if (timer && (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10)) { clearTimeout(timer); timer = null; } });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { sv.addEventListener(n, function () { clearTimeout(timer); timer = null; }); });
  /* a long press must not also save */
  sv.addEventListener('click', function (e) { if (fired) { fired = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);

  /* ---------- the card ---------- */
  var LOCK = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#ece9e2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  var TRASH_W = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#ece9e2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/></svg>';
  function openCard() {
    var path = curPath();
    if (!path) { toast('Open a file first', 'error'); return; }
    var old = document.getElementById('mbPrivCard'); if (old) { old.remove(); }
    var r = sv.getBoundingClientRect();
    var ov = document.createElement('div');
    ov.id = 'mbPrivCard';
    ov.style.cssText = 'position:fixed;inset:0;z-index:10002;background:transparent';
    var c = document.createElement('div');
    c.style.cssText = 'position:absolute;top:' + (r.bottom + 8) + 'px;right:' + Math.max(8, window.innerWidth - r.right) + 'px;min-width:200px;background:#252528;border:1px solid #333338;border-radius:10px;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,.55);font-family:system-ui,sans-serif;color:#fff';
    var on = isPrivate(path);
    var rowCss = 'display:flex;align-items:center;gap:16px;width:100%;text-align:left;background:none;border:0;border-radius:0;padding:16px 18px;color:#ece9e2;font:inherit;font-weight:700;font-size:16px;cursor:pointer';
    c.innerHTML =
      '<button type="button" id="mbPrivRow" style="' + rowCss + '"><span style="flex:none;display:block;width:24px;height:24px">' + LOCK + '</span>' +
      '<span style="flex:1">Private</span>' +
      '<span id="mbPrivSw" style="flex:none;width:40px;height:22px;border-radius:11px;position:relative;transition:background .15s"><i style="position:absolute;top:2px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .15s"></i></span></button>' +
      '<button type="button" id="mbPrivDel" style="' + rowCss + ';border-top:1px solid #333338"><span style="flex:none;display:block;width:24px;height:24px">' + TRASH_W + '</span><span style="flex:1">Delete</span></button>';
    ov.appendChild(c);
    ov.onclick = function (e) { if (e.target === ov) ov.remove(); };
    document.body.appendChild(ov);
    function paint() {
      var sw = c.querySelector('#mbPrivSw');
      sw.style.background = on ? '#f01424' : '#4a4b53';
      sw.firstChild.style.left = on ? '20px' : '2px';
    }
    paint();
    c.querySelector('#mbPrivRow').onclick = function () {
      on = !on; setPrivate(path, on); paint();
      toast(on ? 'Private: hidden from Publish' : 'Private off', 'success');
      setTimeout(function () { ov.remove(); }, 250);
    };
    c.querySelector('#mbPrivDel').onclick = function () { ov.remove(); deleteFile(path, null); };
  }

  /* ---------- Publish list: private files are muted and unticked ---------- */
  function decorate() {
    var box = document.getElementById('pbList'); if (!box) return;
    var priv = getList();
    [].forEach.call(box.querySelectorAll('label.pb-row'), function (lb) {
      var pe = lb.querySelector('.pb-path'), cb = lb.querySelector('input[type=checkbox]');
      if (!pe || !cb) return;
      var path = pe.textContent, mine = priv.indexOf(path) > -1, done = lb.getAttribute('data-pv');
      if (!mine) return;
      if (done === '1') return;
      lb.setAttribute('data-pv', '1');
      if (cb.checked) { cb.checked = false; cb.dispatchEvent(new Event('change', { bubbles: true })); }
      cb.disabled = true;           /* stays unticked while Private is on */
      lb.style.opacity = '.45';
      pe.style.textDecoration = 'line-through';
    });
  }
  var raf = 0;
  new MutationObserver(function () { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; decorate(); }); })
    .observe(document.body, { childList: true, subtree: true });

  /* ---------- delete the file ---------- */
  async function deleteFile(path, row) {
    var ok = typeof window.showConfirm === 'function'
      ? await window.showConfirm('Delete "' + path + '"? This removes the file from your project.', { title: 'Delete file', confirmText: 'Delete', cancelText: 'Cancel' })
      : confirm('Delete ' + path + '?');
    if (!ok) return;
    try {
      files = files.filter(function (f) { return f.path !== path; });
      try { localStorage.removeItem('mb_draft_' + pid() + '_' + path); } catch (e) {}
      setPrivate(path, false);
      var sk = skipGet().filter(function (x) { return x !== path; }); skipSet(sk);
      if (typeof window.saveCurrentProject === 'function') await window.saveCurrentProject();
      /* let GitHub know this file is gone */
      try {
        var all = await window.dbGetAll(), p = all.find(function (x) { return x.id === pid(); });
        if (p) { p.deletedPaths = (p.deletedPaths || []).filter(function (x) { return x !== path; }).concat(path); await window.dbSetAll(all); }
      } catch (e) {}
      if (curPath() === path) {
        var nx = files.find(function (f) { return f.text != null; });
        if (nx && window.__edOpenFile) window.__edOpenFile(nx.path);
        else if (window.__edReloadCurrent) window.__edReloadCurrent([]);
      }
      if (typeof populatePages === 'function') populatePages();
      if (typeof render === 'function') render();
      if (typeof window.logHistory === 'function') window.logHistory({ type: 'delete', path: path, note: 'Deleted private file' });
      if (row && row.remove) row.remove();
      toast('Deleted', 'success');
    } catch (err) { toast('Could not delete: ' + String(err && err.message || err), 'error'); }
  }

  /* ---------- import swap: old file name slides left, imported name lands in place (starts big, shrinks, no handoff) ---------- */
  window.__mbSwapName = function (open, newName) {
    var sel = document.getElementById('editorFileSelect'), row = sel && sel.parentNode;
    var oldName = (sel && sel.selectedIndex >= 0) ? sel.options[sel.selectedIndex].text : '';
    if (!sel || !row || !newName || newName === oldName) { open(); return; }
    var cs = getComputedStyle(sel), arr = document.getElementById('mbSelArr');
    var fs = parseFloat(cs.fontSize) || 13, h = sel.offsetHeight;
    var ov = document.createElement('div');
    ov.style.cssText = 'position:absolute;z-index:2;overflow:hidden;pointer-events:none;box-sizing:border-box;border-radius:' + cs.borderRadius + ';left:' + sel.offsetLeft + 'px;top:' + sel.offsetTop + 'px;width:' + sel.offsetWidth + 'px;height:' + h + 'px;font-size:' + cs.fontSize + ';font-weight:' + cs.fontWeight + ';font-family:' + cs.fontFamily + ';color:' + cs.color;
    var oldEl = document.createElement('div'); oldEl.textContent = oldName;
    oldEl.style.cssText = 'position:absolute;left:13px;right:34px;top:0;bottom:0;line-height:' + h + 'px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:transform .22s ease,opacity .22s ease';
    ov.appendChild(oldEl); row.appendChild(ov);
    sel.style.color = 'transparent';
    if (arr) { arr.style.transition = 'opacity .22s ease'; arr.style.opacity = '0'; }
    try { open(); } finally {
      requestAnimationFrame(function () { oldEl.style.transform = 'translateX(-110%)'; oldEl.style.opacity = '0'; });
      /* the real select text lands big and shrinks, so nothing swaps at the end */
      sel.style.transition = 'none'; sel.style.height = h + 'px'; sel.style.fontSize = (fs * 1.7) + 'px'; void sel.offsetWidth;
      sel.style.transition = 'font-size .26s cubic-bezier(.2,.8,.25,1),color .16s ease';
      sel.style.fontSize = fs + 'px'; sel.style.color = '';
      if (arr) arr.style.opacity = '1';
      setTimeout(function () { ov.remove(); sel.style.transition = ''; sel.style.height = ''; sel.style.fontSize = ''; sel.style.color = ''; if (arr) { arr.style.transition = ''; arr.style.opacity = ''; } }, 300);
    }
  };

  /* ---------- create-file name box: an outside tap creates the file if a name is typed (else resets), closes the keyboard, and never lands in the code ---------- */
  var swallowUntil = 0;
  function inCode(t) { return !!(t && t.closest && t.closest('.editor-body,.editor-pane,.editor-code,#editorTextarea,#editorHighlight,#editorGutter')); }
  function cancelNewName(e) {
    var inp = document.getElementById('mbNewFilePath');
    if (!inp || e.target === inp || (inp.contains && inp.contains(e.target))) return;
    /* name typed -> create the file; empty -> reset to the old file name */
    try { inp.dispatchEvent(new KeyboardEvent('keydown', { key: (inp.value || '').trim() ? 'Enter' : 'Escape', bubbles: true, cancelable: true })); } catch (x) {}
    try { inp.blur(); } catch (x) {}
    try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (x) {}
    if (inCode(e.target)) {
      swallowUntil = Date.now() + 600;
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
    }
  }
  ['pointerdown', 'touchstart', 'mousedown'].forEach(function (n) { document.addEventListener(n, cancelNewName, { capture: true, passive: false }); });
  ['click', 'focusin'].forEach(function (n) {
    document.addEventListener(n, function (e) {
      if (Date.now() < swallowUntil && inCode(e.target)) {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation(); e.stopImmediatePropagation();
        if (n === 'focusin') { try { e.target.blur(); } catch (x) {} }
      }
    }, true);
  });
})();