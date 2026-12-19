/* Multi Bundle - Files manager: a Files button next to + opens a big card to create, move, delete and save. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var newBtn = $('editorNewBtn'), ta = $('editorTextarea');
  if (!newBtn || !ta || $('editorFilesBtn')) return;

  function toast(m, t) { if (window.showToast) window.showToast(m, t); }
  function ask(title, def, opts) { return window.showPrompt ? window.showPrompt(title, def, opts) : Promise.resolve(null); }
  function sure(msg, opts) { return window.showConfirm ? window.showConfirm(msg, opts) : Promise.resolve(false); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pid() { return (typeof currentProjectId !== 'undefined' && currentProjectId) ? currentProjectId : ''; }
  function curPath() { var s = $('editorFileSelect'); return s ? s.value : ''; }
  function isDir(k) { return k.slice(-1) === '/'; }
  function base(p) { return p.split('/').pop(); }
  function clean(raw) {
    var s = String(raw || '').trim().replace(/\\/g, '/').replace(/\/{2,}/g, '/').replace(/^\/+|\/+$/g, '');
    if (!s || /(^|\/)\.\.?(\/|$)/.test(s) || /[\u0000-\u001f<>:"|?*\\]/.test(s)) return '';
    return s;
  }

  /* ---------- empty folders (kept per project in this phone) ---------- */
  function vfGet() { try { return JSON.parse(localStorage.getItem('mb_folders_' + pid()) || '[]'); } catch (e) { return []; } }
  function vfSet(a) { try { localStorage.setItem('mb_folders_' + pid(), JSON.stringify(a)); } catch (e) {} }
  function addPrefixes(path, set, includeSelf) {
    var parts = path.split('/'); if (!includeSelf) parts.pop();
    var acc = '';
    parts.forEach(function (s) { acc = acc ? acc + '/' + s : s; set[acc] = 1; });
  }
  function allFolders() {
    var set = {};
    files.forEach(function (f) { addPrefixes(f.path, set, false); });
    vfGet().forEach(function (p) { addPrefixes(p, set, true); });
    return Object.keys(set).sort();
  }
  function items() {
    var list = [];
    allFolders().forEach(function (p) { list.push({ key: p + '/', path: p, dir: true }); });
    files.forEach(function (f) { list.push({ key: f.path, path: f.path, dir: false, f: f }); });
    list.sort(cmpIt);
    return list;
  }

  /* ---------- selection ---------- */
  var sel = {}, selMode = false, openF = {}, destMode = 'move', lpDone = false, fmDir = '';
  var FSKEY = 'mb_fm_set', FS = { sort: 'folders', font: 14, icon: 20, editFirst: false };
  try { var fsv = JSON.parse(localStorage.getItem(FSKEY) || 'null'); if (fsv) for (var fk in FS) if (fsv[fk] !== undefined) FS[fk] = fsv[fk]; } catch (e) {}
  FS.font = Math.max(12, Math.min(24, +FS.font || 14)); FS.icon = Math.max(14, Math.min(40, +FS.icon || 20));
  function fsSave() { try { localStorage.setItem(FSKEY, JSON.stringify(FS)); } catch (e) {} }
  function eKey() { return 'mb_fm_e_' + pid(); }
  function eGet() { try { return JSON.parse(localStorage.getItem(eKey()) || '{}') || {}; } catch (e) { return {}; } }
  var eTm;
  if (ta) ta.addEventListener('input', function () { clearTimeout(eTm); eTm = setTimeout(function () { var p = curPath(); if (!p) return; var t = eGet(); t[p] = Date.now(); try { localStorage.setItem(eKey(), JSON.stringify(t)); } catch (e) {} }, 600); });
  function cmpIt(a, b) {
    var x = a.path.split('/'), y = b.path.split('/'), i = 0;
    while (i < x.length && i < y.length && x[i] === y[i]) i++;
    if (i === x.length || i === y.length) return x.length - y.length;
    var ad = i < x.length - 1 || a.dir, bd = i < y.length - 1 || b.dir;
    if (ad !== bd) return ad ? -1 : 1;
    return x[i].localeCompare(y[i]);
  }
  function visible(it) {
    var p = it.path.split('/'), acc = '';
    for (var i = 0; i < p.length - 1; i++) { acc = acc ? acc + '/' + p[i] : p[i]; if (!openF[acc]) return false; }
    return true;
  }
  function repaint() { var l = $('fmList'), st = l ? l.scrollTop : 0; paintAll(); l = $('fmList'); if (l) l.scrollTop = st; }
  function backRow() {
    if (!fmDir) return '';
    return '<div data-back="1" style="display:flex;align-items:center;gap:10px;padding:13px 12px;border-bottom:1px solid #1d1e24;cursor:pointer">' + ic('<polyline points="15 18 9 12 15 6"/>', '#c8c9d0') + '<span style="flex:1;min-width:0;overflow-wrap:anywhere;font-size:14px;font-weight:700;color:#fff">' + esc(fmDir) + '</span></div>';
  }
  function ringThen(ms, fn, hold) {
    if (!bk || !c) return;
    var r = c.getBoundingClientRect();
    var ring = document.createElement('div');
    ring.style.cssText = 'position:fixed;z-index:8;display:flex;align-items:center;justify-content:center;background:#15161a;border-radius:18px 18px 0 0;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    ring.innerHTML = '<div style="width:30px;height:30px;border:3px solid #2a2c34;border-top-color:var(--red);border-radius:50%;animation:mb-spin .8s linear infinite"></div>';
    bk.appendChild(ring);
    if (bk) fn(); ring.remove();
  }
  function ringThenOld(ms, fn) {
    if (!bk) return;
    var ring = document.createElement('div');
    ring.style.cssText = 'position:absolute;left:0;right:0;top:0;bottom:0;z-index:5;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45)';
    ring.innerHTML = '<div style="width:30px;height:30px;border:3px solid #2a2c34;border-top-color:var(--red);border-radius:50%;animation:mb-spin .8s linear infinite"></div>';
    bk.appendChild(ring);
    setTimeout(function () { ring.remove(); if (bk) fn(); }, ms);
  }
  function goDir(path) {
    ringThen(250, function () { fmDir = path; repaint(); var l = $('fmList'); if (l) l.scrollTop = 0; });
  }
  function showCode(path) {
  var setTimeout = function (f, t) { return window.setTimeout(f, t === 450 ? 0 : t); };
    var f0 = files.find(function (x) { return x.path === path; });
    if (f0) watchCard(f0);
    if (f0 && bk && showImage(f0)) return;
    showCodeText(path);
  }
  function savePlain(f) {
    var name = f.path.split('/').pop() || 'file';
    var blob = f.blob ? f.blob : new Blob([f.text == null ? '' : f.text], { type: f.type || 'text/plain' });
    dlBlob(blob, name);
    toast('Saved ' + name, 'success');
  }
  function svgToPng(f) {
    var name = (f.path.split('/').pop() || 'image').replace(/\.svg$/i, '') + '.png';
    var t = String(f.text == null ? '' : f.text).replace(/^\uFEFF/, '');
    var m = t.match(/<svg\b[^>]*>/i);
    if (!m) { toast('This is not a valid SVG', 'error'); return; }
    var head = m[0];
    var gw = head.match(/\swidth\s*=\s*["']\s*([\d.]+)\s*(?:px)?\s*["']/i), gh = head.match(/\sheight\s*=\s*["']\s*([\d.]+)\s*(?:px)?\s*["']/i);
    var vb = head.match(/viewBox\s*=\s*["']([^"']+)["']/i), w = gw ? parseFloat(gw[1]) : 0, h = gh ? parseFloat(gh[1]) : 0;
    if (vb) { var p = vb[1].trim().split(/[\s,]+/).map(Number); if (p.length === 4 && p[2] > 0 && p[3] > 0) { if (!w && !h) { w = p[2]; h = p[3]; } else if (!w) w = h * p[2] / p[3]; else if (!h) h = w * p[3] / p[2]; } }
    if (!w || !h) { w = w || h || 512; h = h || w; }
    var k = 1024 / Math.max(w, h), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k));
    var nh = head.replace(/\s(?:width|height)\s*=\s*("[^"]*"|'[^']*')/gi, '').replace(/<svg\b/i, '<svg width="' + W + '" height="' + H + '"');
    if (!/\sxmlns\s*=/.test(nh)) nh = nh.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    var u = URL.createObjectURL(new Blob([t.replace(head, function () { return nh; })], { type: 'image/svg+xml;charset=utf-8' })), im = new Image();
    im.onload = function () {
      try {
        var c = document.createElement('canvas'); c.width = W; c.height = H;
        c.getContext('2d').drawImage(im, 0, 0, W, H);
        c.toBlob(function (b) { URL.revokeObjectURL(u); if (!b) { toast('Could not make a PNG', 'error'); return; } dlBlob(b, name); toast('Saved ' + name, 'success'); }, 'image/png');
      } catch (e) { URL.revokeObjectURL(u); toast('Could not make a PNG from this SVG', 'error'); }
    };
    im.onerror = function () { URL.revokeObjectURL(u); toast('Could not make a PNG from this SVG', 'error'); };
    im.src = u;
  }
  function addSaveIcon(cd, f) {
    var isSvg = /\.svg$/i.test(f.path) && f.text != null;
    var head = cd.firstChild, close = head && head.querySelector('[data-cc="x"]');
    if (!head || !close) return;
    var ic = document.createElement('button'); ic.type = 'button'; ic.setAttribute('aria-label', 'Save');
    ic.style.cssText = 'flex:none;width:34px;height:34px;display:grid;place-items:center;border-radius:50%;border:0;background:#eef0f4;color:#4a4d57;cursor:pointer;padding:0';
    ic.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><polyline points="7 10 12 15 17 10"/><path d="M5 19h14"/></svg>';
    head.insertBefore(ic, close);
    var pop = null;
    function shut() { if (pop) { pop.remove(); pop = null; } }
    ic.onclick = function (e) {
      e.stopPropagation();
      if (!isSvg) { savePlain(f); return; }
      if (pop) { shut(); return; }
      pop = document.createElement('div');
      pop.style.cssText = 'position:absolute;right:14px;top:56px;z-index:8;background:#fff;border:1px solid #e3e4e8;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.18);padding:6px;display:flex;flex-direction:column;min-width:150px';
      [['Save as SVG', function () { savePlain(f); }], ['Save as PNG', function () { svgToPng(f); }]].forEach(function (o) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = o[0];
        b.style.cssText = 'text-align:left;padding:11px 12px;border:0;border-radius:8px;background:none;color:#15161a;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer';
        b.onclick = function (ev) { ev.stopPropagation(); shut(); o[1](); };
        pop.appendChild(b);
      });
      cd.appendChild(pop);
    };
    cd.addEventListener('click', function (e) { if (pop && !pop.contains(e.target) && !ic.contains(e.target)) shut(); });
  }
  function addSaveBar(cd, f) {
    var isSvg = /\.svg$/i.test(f.path) && f.text != null;
    var bar = document.createElement('div');
    bar.style.cssText = 'display:flex;gap:8px;padding:10px 14px;border-bottom:1px solid #e3e4e8;flex:none';
    var bs = 'flex:1;padding:9px 10px;border-radius:8px;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;border:1px solid #d5d6dc;background:#f3f4f7;color:#15161a';
    function mk(label, fn) { var b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.style.cssText = bs; b.onclick = fn; bar.appendChild(b); }
    if (isSvg) { mk('Save as SVG', function () { savePlain(f); }); mk('Save as PNG', function () { svgToPng(f); }); }
    else mk('Save to phone', function () { savePlain(f); });
    cd.insertBefore(bar, cd.firstChild.nextSibling);
  }
  function watchCard(f) {
    if (!bk || typeof MutationObserver === 'undefined') return;
    if (watchCard.mo) watchCard.mo.disconnect();
    clearTimeout(watchCard.t);
    var mo = new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) for (var j = 0; j < list[i].addedNodes.length; j++) {
        var n = list[i].addedNodes[j];
        if (n.nodeType === 1 && !n.__sv && n.querySelector && n.querySelector('[data-cc="x"]')) { n.__sv = 1; addSaveIcon(n, f); }
      }
    });
    mo.observe(bk, { childList: true });
    watchCard.mo = mo;
    watchCard.t = setTimeout(function () { mo.disconnect(); }, 6000);
  }
  function showImage(f) {
    var m = /\.([^.\/]+)$/.exec(f.path || ''), e = m ? m[1].toLowerCase() : '';
    var mt = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', ico: 'image/x-icon', avif: 'image/avif' };
    var svg = e === 'svg' && f.text != null, raster = !!mt[e] && !!f.blob;
    if (!svg && !raster) return false;
    syncCurrent();
    ringThen(250, function () {
      var u = '';
      try { u = URL.createObjectURL(svg ? new Blob([f.text], { type: 'image/svg+xml;charset=utf-8' }) : new Blob([f.blob], { type: mt[e] })); } catch (x) {}
      var cd = document.createElement('div');
      cd.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:calc(100% - 28px);max-width:540px;height:86%;background:#fff;color:#15161a;border-radius:0;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.6);z-index:6;font-family:system-ui,sans-serif';
      var bs = 'flex:none;padding:7px 12px;border-radius:8px;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer;border:1px solid #d5d6dc;background:#f3f4f7;color:#15161a';
      cd.innerHTML = '<div style="display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid #e3e4e8"><div style="flex:1;min-width:0;font-size:14px;font-weight:800;overflow-wrap:anywhere"></div>' + (svg ? '<button data-cc="edit" style="' + bs + '">Edit</button>' : '') + '<button data-cc="x" style="' + bs + '">Close</button></div><div style="flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:12px;overflow:auto;background:repeating-conic-gradient(#e6e6ea 0% 25%,#fff 0% 50%) 50%/20px 20px"><img alt="" style="' + (svg ? 'width:100%;height:100%;' : 'max-width:100%;max-height:100%;') + 'object-fit:contain"></div>';
      cd.firstChild.firstChild.textContent = f.path;
      var holder = cd.lastChild, im = holder.firstChild;
      function done() { try { cd.remove(); } catch (x) {} if (u) { try { URL.revokeObjectURL(u); } catch (x) {} } }
      im.onerror = function () { if (svg) { done(); showCodeText(f.path); } else { holder.textContent = 'This file cannot be shown as an image.'; holder.style.fontSize = '13px'; } };
      im.src = u;
      cd.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-cc]'); if (!b) return;
        if (b.getAttribute('data-cc') === 'x') { done(); return; }
        done(); close();
        var s3 = $('editorFileSelect'); if (s3) { s3.value = f.path; s3.dispatchEvent(new Event('change')); }
      });
      bk.appendChild(cd);
    }, 450);
    return true;
  }
  function showCodeText(path) {
    var f = files.find(function (x) { return x.path === path; });
    if (!f || !bk) return;
    syncCurrent();
    ringThen(250, function () {
      var txt = f.text != null ? f.text : 'This file is not text, so it cannot be shown here.';
      if (txt.length > 200000) txt = txt.slice(0, 200000) + '\n\n... (shortened)';
      var cd = document.createElement('div');
      cd.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:calc(100% - 28px);max-width:540px;height:86%;background:#fff;color:#15161a;border-radius:0;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.6);z-index:6;font-family:system-ui,sans-serif';
      var bs = 'flex:none;padding:7px 12px;border-radius:8px;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer;border:1px solid #d5d6dc;background:#f3f4f7;color:#15161a';
      cd.innerHTML = '<div style="display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid #e3e4e8"><div style="flex:1;min-width:0;font-size:14px;font-weight:800;overflow-wrap:anywhere"></div>' + (f.text != null ? '<button data-cc="edit" style="' + bs + '">Edit</button>' : '') + '<button data-cc="x" style="' + bs + '">Close</button></div><pre style="flex:1;min-height:0;margin:0;padding:12px 14px;overflow:auto;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;line-height:1.5;white-space:pre;color:#15161a;-webkit-user-select:text;user-select:text"></pre>';
      cd.firstChild.firstChild.textContent = path;
      cd.lastChild.textContent = txt;
      cd.addEventListener('click', function (e) {
        var b = e.target.closest('[data-cc]'); if (!b) return;
        if (b.getAttribute('data-cc') === 'x') { cd.remove(); return; }
        cd.remove(); close();
        var s3 = $('editorFileSelect'); if (s3) { s3.value = path; s3.dispatchEvent(new Event('change')); }
      });
      bk.appendChild(cd);
    }, 450);
  }
  function showCodeOld(path) {
    var f = files.find(function (x) { return x.path === path; });
    if (!f || !bk) return;
    syncCurrent();
    var ring = document.createElement('div');
    ring.style.cssText = 'position:absolute;left:0;right:0;top:0;bottom:0;z-index:5;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45)';
    ring.innerHTML = '<div style="width:30px;height:30px;border:3px solid #2a2c34;border-top-color:var(--red);border-radius:50%;animation:mb-spin .8s linear infinite"></div>';
    bk.appendChild(ring);
    setTimeout(function () {
      ring.remove();
      if (!bk) return;
      var txt = f.text != null ? f.text : 'This file is not text, so it cannot be shown here.';
      if (txt.length > 200000) txt = txt.slice(0, 200000) + '\n\n... (shortened)';
      var cd = document.createElement('div');
      cd.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:calc(100% - 28px);max-width:540px;height:86%;background:#fff;color:#15161a;border-radius:0;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.6);z-index:6;font-family:system-ui,sans-serif';
      var bs = 'flex:none;padding:7px 12px;border-radius:8px;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer;border:1px solid #d5d6dc;background:#f3f4f7;color:#15161a';
      cd.innerHTML = '<div style="display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid #e3e4e8"><div style="flex:1;min-width:0;font-size:14px;font-weight:800;overflow-wrap:anywhere"></div>' + (f.text != null ? '<button data-cc="edit" style="' + bs + '">Edit</button>' : '') + '<button data-cc="x" style="' + bs + '">Close</button></div><pre style="flex:1;min-height:0;margin:0;padding:12px 14px;overflow:auto;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;line-height:1.5;white-space:pre;color:#15161a;-webkit-user-select:text;user-select:text"></pre>';
      cd.firstChild.firstChild.textContent = path;
      cd.lastChild.textContent = txt;
      cd.addEventListener('click', function (e) {
        var b = e.target.closest('[data-cc]'); if (!b) return;
        if (b.getAttribute('data-cc') === 'x') { cd.remove(); return; }
        cd.remove(); close();
        var s3 = $('editorFileSelect'); if (s3) { s3.value = path; s3.dispatchEvent(new Event('change')); }
      });
      bk.appendChild(cd);
    }, 350);
  }
  function goDest(mode) {
    if (!selFiles().length && !selFolders().length) { toast('Select files first', 'error'); return; }
    ringThen(250, function () { destMode = mode; view = 'dest'; paintDest(); });
  }
  async function doCopy(dest) {
    var chosen = selFiles(), fk = selFolders(), made = [];
    if (!chosen.length) { toast('Select files first', 'error'); return; }
    syncCurrent();
    chosen.forEach(function (f) {
      var p = f.path, top = null;
      fk.forEach(function (k) { if (p.indexOf(k) === 0 && (!top || k.length < top.length)) top = k; });
      var rel = top ? p.slice(top.slice(0, -1).lastIndexOf('/') + 1) : base(p);
      var np = dest + rel;
      if (files.some(function (x) { return x.path === np; })) {
        var dot = np.lastIndexOf('.'), sl = np.lastIndexOf('/');
        var b0 = dot > sl ? np.slice(0, dot) : np, ex = dot > sl ? np.slice(dot) : '', i = 2;
        np = b0 + '-copy' + ex;
        while (files.some(function (x) { return x.path === np; })) np = b0 + '-copy' + (i++) + ex;
      }
      files.push({ path: np, name: base(np), size: f.size, type: f.type, blob: f.blob, text: f.text });
      made.push(np);
    });
    files.sort(function (a, b) { return a.path.localeCompare(b.path); });
    var cp = curPath();
    close();
    await finish(cp, 'new', 'Copied ' + made.length + ' file' + (made.length === 1 ? '' : 's'), made[0] || '');
    toast('Copied to ' + (dest ? dest.slice(0, -1) : 'project root'), 'success');
  }
  function selFolders() { return Object.keys(sel).filter(function (k) { return isDir(k) && sel[k]; }); }
  function selFiles() { return files.filter(function (f) { return sel[f.path]; }); }
  function selAllPaths() { var pp = {}; selFiles().forEach(function (f) { pp[f.path] = 1; }); selFolders().forEach(function (k) { files.forEach(function (f) { if (f.path.indexOf(k) === 0) pp[f.path] = 1; }); }); return Object.keys(pp); }
  function baseFolder() { var k = selFolders(); return k.length === 1 ? k[0] : (fmDir ? fmDir + '/' : ''); }
  function toggle(key) {
    var on = !sel[key];
    if (on) sel[key] = true; else delete sel[key];
    if (isDir(key)) {
      items().forEach(function (it) {
        if (it.key !== key && it.key.indexOf(key) === 0) { if (on) sel[it.key] = true; else delete sel[it.key]; }
      });
    }
    if (!on) Object.keys(sel).forEach(function (k) { if (isDir(k) && k !== key && key.indexOf(k) === 0) delete sel[k]; });
  }

  /* ---------- project helpers ---------- */
  function syncCurrent() {
    var cp = curPath(), f = files.find(function (x) { return x.path === cp; });
    if (f && f.text != null && ta.value !== f.text) { f.text = ta.value; f.size = f.text.length; }
  }
  async function snapshot(label, removed, added) {
    try {
      var all = await dbGetAll(), p = all.find(function (x) { return x.id === pid(); });
      if (p) {
        p.snapshots = p.snapshots || [];
        p.snapshots.unshift({ ts: Date.now(), label: label, files: files.map(function (f) { return { path: f.path, name: f.name, size: f.size, type: f.type, text: f.text, blob: f.blob }; }) });
        p.deletedPaths = (p.deletedPaths || []).filter(function (x) { return removed.indexOf(x) === -1 && added.indexOf(x) === -1; }).concat(removed);
        if (p.snapshots.length > 20) p.snapshots.length = 20;
        await dbSetAll(all);
      }
    } catch (e) {}
  }
  function dropDraft(path) { try { localStorage.removeItem('mb_draft_' + pid() + '_' + path); } catch (e) {} }
  async function finish(openPath, type, note, logPath) {
    try { localStorage.setItem('mb_file', JSON.stringify({ pid: pid(), path: openPath || '' })); } catch (e) {}
    if (openPath && window.__edOpenFile) window.__edOpenFile(openPath);
    else {
      if (!files.some(function (f) { return f.text != null; })) ta.value = '';
      if (window.__edReloadCurrent) window.__edReloadCurrent([]);
    }
    if (typeof populatePages === 'function') populatePages();
    if (typeof render === 'function') render();
    if (typeof window.saveCurrentProject === 'function') await window.saveCurrentProject();
    if (typeof window.logHistory === 'function') window.logHistory({ type: type, path: logPath, note: note });
  }

  /* ---------- actions ---------- */
  async function doCreateFile() {
    var b = baseFolder();
    var name = await ask('New text file', b, { message: 'Type a name like notes.txt or pages/about.txt', confirmText: 'Create' });
    if (name == null) return;
    var p = clean(name);
    if (!p) { toast('That name is not allowed', 'error'); return; }
    if (base(p).indexOf('.') < 0) p += '.txt';
    var low = p.toLowerCase();
    if (files.some(function (f) { return f.path.toLowerCase() === low; })) { toast('File already exists', 'error'); return; }
    if (allFolders().some(function (d) { return d.toLowerCase() === low; })) { toast('A folder has that name', 'error'); return; }
    syncCurrent();
    files.push({ path: p, name: base(p), size: 0, type: 'text/plain', blob: null, text: '' });
    files.sort(function (a, b) { return a.path.localeCompare(b.path); });
    close();
    await finish(p, 'new', 'Created file', p);
    toast('Created ' + p, 'success');
  }
  async function doCreateFolder() {
    var b = baseFolder();
    var name = await ask('New folder', '', { message: b ? 'It will be created inside ' + b : 'Type a folder name, like pages', confirmText: 'Create' });
    if (name == null) return;
    var n = clean(name);
    if (!n) { toast('That name is not allowed', 'error'); return; }
    var full = b + n, low = full.toLowerCase();
    if (files.some(function (f) { return f.path.toLowerCase() === low; })) { toast('A file has that name', 'error'); return; }
    if (allFolders().some(function (d) { return d.toLowerCase() === low; })) { toast('Folder already exists', 'error'); return; }
    var v = vfGet(); v.push(full); vfSet(v);
    toast('Created folder ' + full, 'success');
    var starter = full + '/index.html';
    if (!files.some(function (f) { return f.path.toLowerCase() === starter.toLowerCase(); })) {
      var html = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>New page</title>\n</head>\n<body>\n  <!-- Start your app here -->\n</body>\n</html>\n';
      syncCurrent();
      files.push({ path: starter, name: 'index.html', size: html.length, type: 'text/html', blob: null, text: html });
      files.sort(function (a, b) { return a.path.localeCompare(b.path); });
      close();
      await finish(starter, 'new', 'Created folder', full);
    }
    paintAll();
  }
  async function doDelete() {
    var chosen = selFiles(), fk = selFolders();
    if (!chosen.length && !fk.length) { toast('Select files first', 'error'); return; }
    var msg = chosen.length ? 'Delete ' + chosen.length + ' file' + (chosen.length === 1 ? '' : 's') + (fk.length ? ' and ' + fk.length + ' folder' + (fk.length === 1 ? '' : 's') : '') + '?' : 'Delete ' + fk.length + ' empty folder' + (fk.length === 1 ? '' : 's') + '?';
    var ok = await sure(msg, { title: 'Delete', confirmText: 'Delete', cancelText: 'Cancel' });
    if (!ok) return;
    await new Promise(function (r) { if (!bk || !c) r(); else ringThen(250, r); });
    var cp = curPath(), paths = chosen.map(function (f) { return f.path; });
    if (paths.length) await snapshot('Before delete', paths, []);
    files = files.filter(function (f) { return paths.indexOf(f.path) === -1; });
    paths.forEach(dropDraft);
    vfSet(vfGet().filter(function (v) { return !fk.some(function (k) { return (v + '/').indexOf(k) === 0; }); }));
    var keep = (paths.indexOf(cp) === -1 && files.some(function (f) { return f.path === cp; })) ? cp : '';
    if (!keep) { var nx = files.find(function (f) { return f.text != null; }); keep = nx ? nx.path : ''; }
    close();
    await finish(keep, 'delete', 'Deleted ' + paths.length + ' file' + (paths.length === 1 ? '' : 's'), paths[0] || '');
    toast('Deleted', 'success');
  }
  async function doMove(dest) {
    var chosen = selFiles(), fk = selFolders(), map = {};
    chosen.forEach(function (f) {
      var p = f.path, top = null;
      fk.forEach(function (k) { if (p.indexOf(k) === 0 && (!top || k.length < top.length)) top = k; });
      var rel = top ? p.slice(top.slice(0, -1).lastIndexOf('/') + 1) : base(p);
      var np = dest + rel;
      if (np !== p) map[p] = np;
    });
    var olds = Object.keys(map);
    var vf = vfGet(), vch = false;
    fk.forEach(function (k) {
      var fp = k.slice(0, -1);
      if (vf.indexOf(fp) > -1 && !files.some(function (f) { return f.path.indexOf(k) === 0; })) {
        var nf = dest + base(fp);
        if (nf !== fp) { vf = vf.filter(function (x) { return x !== fp; }); vf.push(nf); vch = true; }
      }
    });
    if (!olds.length && !vch) { toast('Nothing to move', 'error'); return; }
    var seen = {};
    for (var i = 0; i < olds.length; i++) {
      var np = map[olds[i]], low = np.toLowerCase();
      var clash = files.some(function (x) { return x.path.toLowerCase() === low && !map[x.path]; }) || seen[low] || allFolders().some(function (d) { return d.toLowerCase() === low; });
      if (clash) { toast('"' + np + '" already exists', 'error'); return; }
      seen[low] = 1;
    }
    syncCurrent();
    var news = olds.map(function (o) { return map[o]; });
    if (olds.length) await snapshot('Before move', olds, news);
    var cp = curPath();
    files.forEach(function (f) { if (map[f.path]) { dropDraft(f.path); f.path = map[f.path]; f.name = base(f.path); } });
    files.sort(function (a, b) { return a.path.localeCompare(b.path); });
    if (vch) vfSet(vf);
    if (typeof currentPagePath !== 'undefined' && map[currentPagePath]) currentPagePath = map[currentPagePath];
    if (olds.length) {
      var rx = new RegExp('(?<![\\w.\\-/])(?:' + olds.slice().sort(function (a, b) { return b.length - a.length; }).map(function (o) { return o.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')(?![\\w\\-.])', 'g');
      var hits = files.filter(function (f) { rx.lastIndex = 0; return f.text != null && rx.test(f.text); });
      if (hits.length) {
        var yes = await sure(hits.length + ' file' + (hits.length === 1 ? '' : 's') + ' mention the moved files (like a link or script tag). Update ' + (hits.length === 1 ? 'it' : 'them') + ' to the new location?', { title: 'Update links?', confirmText: 'Update', cancelText: 'Keep as is' });
        if (yes) hits.forEach(function (f) { f.text = f.text.replace(rx, function (m) { return map[m] || m; }); f.size = f.text.length; });
      }
    }
    var open = map[cp] || (files.some(function (f) { return f.path === cp; }) ? cp : '');
    if (!open) { var nx = files.find(function (f) { return f.text != null; }); open = nx ? nx.path : ''; }
    close();
    await finish(open, 'edit', 'Moved ' + olds.length + ' file' + (olds.length === 1 ? '' : 's'), news[0] || '');
    toast('Moved to ' + (dest ? dest.slice(0, -1) : 'project root'), 'success');
  }

  function chosenFiles() { var s = selFiles(); return s.length ? s : files.slice(); }
function dlBlob(blob, name) {
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
}
function projSafe() { return (typeof currentProjectName === 'function' ? currentProjectName() : 'project').replace(/[^\w\-]+/g, '_'); }
async function doZip() {
  if (!window.JSZip) { toast('ZIP tool did not load. Refresh and try again.', 'error'); return; }
  syncCurrent();
  var list = chosenFiles(), z = new JSZip();
  list.forEach(function (f) { z.file(f.path, f.blob || f.text || ''); });
  dlBlob(await z.generateAsync({ type: 'blob', compression: 'DEFLATE' }), projSafe() + '.zip');
  toast('ZIP ready: ' + list.length + ' file' + (list.length === 1 ? '' : 's'));
}
function doCopyList() {
  var list = chosenFiles();
  try { navigator.clipboard.writeText(list.map(function (f) { return f.path; }).join('\n')); toast('Copied ' + list.length + ' file name' + (list.length === 1 ? '' : 's'), 'success'); }
  catch (e) { toast('Could not copy', 'error'); }
}
async function doDuplicate() {
  var list = selFiles();
  if (!list.length) { toast('Select files first', 'error'); return; }
  syncCurrent();
  list.forEach(function (f) {
    var dot = f.path.lastIndexOf('.'), sl = f.path.lastIndexOf('/');
    var b = dot > sl ? f.path.slice(0, dot) : f.path, ex = dot > sl ? f.path.slice(dot) : '';
    var np = b + '-copy' + ex, i = 2;
    while (files.some(function (x) { return x.path === np; })) np = b + '-copy' + (i++) + ex;
    files.push({ path: np, name: np.split('/').pop(), size: f.size, type: f.type, blob: f.blob, text: f.text });
  });
  files.sort(function (a, b) { return a.path.localeCompare(b.path); });
  var n = list.length, cp = curPath();
  close();
  await finish(cp, 'new', 'Duplicated ' + n + ' file' + (n === 1 ? '' : 's'), '');
  toast('Duplicated ' + n + ' file' + (n === 1 ? '' : 's'), 'success');
}
function mArr(on) { var s = document.getElementById('fmMoreArr'); if (s) s.style.transform = on ? 'rotate(180deg)' : 'rotate(0deg)'; }
function openMore(btn) {
  var old = document.getElementById('fmMore'); if (old) { old.remove(); mArr(false); return; }
  var r = btn.getBoundingClientRect();
  var ov = document.createElement('div'); ov.id = 'fmMore';
  ov.style.cssText = 'position:fixed;inset:0;z-index:50';
  var card = document.createElement('div');
  card.style.cssText = 'position:absolute;top:' + (r.bottom + 6) + 'px;right:12px;width:230px;background:#1c1d22;border:1px solid #2e2f36;border-radius:14px;padding:6px;box-shadow:0 14px 40px rgba(0,0,0,.55);font-family:system-ui,sans-serif;color:#fff';
  var items = [
    ['txt', 'Download TXT', '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>', '#7dd68e'],
    ['zip', 'Download ZIP', '<rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="#6b6e75" stroke="none"/><rect x="9.2" y="5.5" width="2.8" height="2.2" rx=".5" fill="#fff" stroke="none"/><rect x="12" y="8" width="2.8" height="2.2" rx=".5" fill="#fff" stroke="none"/><rect x="9.2" y="10.5" width="2.8" height="2.2" rx=".5" fill="#fff" stroke="none"/><rect x="12" y="13" width="2.8" height="2.2" rx=".5" fill="#fff" stroke="none"/><rect x="9.2" y="15.5" width="2.8" height="2.2" rx=".5" fill="#fff" stroke="none"/>', '#ffd166'],
    ['list', 'Copy file list', '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>', '#7ec8ff'],
    ['dup', 'Duplicate', '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/>', '#ff6b75']
  ];
  var selN = Object.keys(sel).filter(function (x) { return sel[x]; }).length;
  var menu = btn.getAttribute('data-act') === 'menu';
  if (menu) items = [['folder', 'Create folder', '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/>', '#7ec8ff']];
  if (menu && selN) items = [
    ['move', 'Move', '<polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><polyline points="15 19 12 22 9 19"/><polyline points="19 9 22 12 19 15"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/>', '#ffd166'],
    ['copy', 'Copy', '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>', '#7dd68e'],
    ['del', 'Delete', '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>', '#ff6b75']
  ].concat(items);
  if (btn.getAttribute('data-act') === 'fmset') {
    var pg = document.createElement('div'); pg.id = 'fmMore';
    pg.style.cssText = 'position:fixed;inset:0;z-index:50;overflow-y:auto;background:#17181c;font-family:system-ui,sans-serif;color:#fff;padding-bottom:calc(24px + env(safe-area-inset-bottom,0px))';
    var MA = { folder: doCreateFolder, move: function () { goDest('move'); }, copy: function () { goDest('copy'); }, del: doDelete };
    pg.innerHTML = '<div style="position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;padding:12px;background:#17181c;border-bottom:1px solid #2c2d34"><button data-back="1" style="display:flex;align-items:center;justify-content:center;width:40px;height:40px;background:transparent;border:0;color:#d4d4d9;cursor:pointer;padding:0;margin-left:-8px">' + '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#d4d4d9" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 5 8 12 15 19"/></svg>' + '</button></div>' +
      '<div style="margin:14px 12px 0;background:#20222a;border:1px solid #303139;border-radius:14px;overflow:hidden"><div style="padding:12px 14px 8px;font-size:11px;font-weight:800;letter-spacing:.8px;text-transform:uppercase;color:#8b8c96">' + (selN ? 'Selected files' : 'Actions') + '</div>' +
      items.map(function (it) { return '<button data-m="' + it[0] + '" style="display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;padding:14px;border:0;border-top:1px solid #2c2d34;background:transparent;color:#e6e6e8;font-size:14px;font-weight:600;font-family:inherit;cursor:pointer;text-align:left">' + ic(it[2], menu ? '#a2a3ad' : it[3]) + '<span>' + it[1] + '</span></button>'; }).join('') + '</div>';
    pg.querySelector('[data-back]').onclick = function () { ringThen(250, function () { pg.remove(); }); };
    var fsCard = document.createElement('div');
    fsCard.style.cssText = 'margin:14px 12px 0;background:#20222a;border:1px solid #303139;border-radius:14px;overflow:hidden';
    function fsDraw() {
      var lb = 'padding:12px 14px 8px;font-size:11px;font-weight:800;letter-spacing:.8px;text-transform:uppercase;color:#8b8c96';
      var ln = 'display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;box-sizing:border-box;padding:14px;border:0;border-top:1px solid #2c2d34;background:transparent;font-size:14px;font-weight:600;font-family:inherit;text-align:left;cursor:pointer;color:';
      var sb = 'width:38px;height:38px;border-radius:10px;border:1px solid #303139;background:#17181c;color:#fff;font-size:20px;font-weight:700;cursor:pointer;font-family:inherit;padding:0';
      var h = '<div style="' + lb + '">Sort by</div>';
      [['folders', 'Folders first'], ['az', 'A - Z'], ['za', 'Z - A']].forEach(function (o) {
        h += '<button data-s="' + o[0] + '" style="' + ln + (FS.sort === o[0] ? '#f5d76e' : '#e6e6e8') + '"><span>' + o[1] + '</span>' + (FS.sort === o[0] ? '<span>&#10003;</span>' : '') + '</button>';
      });
      h += '<div style="' + lb + ';border-top:1px solid #2c2d34">Edited files</div>';
      h += '<button data-ef="1" style="' + ln + (FS.editFirst ? '#f5d76e' : '#e6e6e8') + '"><span>Edited file goes first<small style="display:block;margin-top:3px;font-size:11px;font-weight:500;color:#8b8c96">The file you edit moves to the top of the list</small></span><span style="flex:none;position:relative;width:46px;height:26px;border-radius:999px;background:' + (FS.editFirst ? 'var(--red,#f01424)' : '#3a3c46') + '"><span style="position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transform:translateX(' + (FS.editFirst ? 20 : 0) + 'px)"></span></span></button>';
      h += '<div style="' + lb + ';border-top:1px solid #2c2d34">Size</div>';
      [['font', 'File font size'], ['icon', 'File icon size']].forEach(function (o) {
        h += '<div style="' + ln + '#e6e6e8;cursor:default"><span>' + o[1] + '</span><span style="display:flex;align-items:center;gap:6px"><button data-d="-1" data-z="' + o[0] + '" style="' + sb + '">&minus;</button><span style="min-width:34px;text-align:center;font-weight:800;color:#fff">' + FS[o[0]] + '</span><button data-d="1" data-z="' + o[0] + '" style="' + sb + '">+</button></span></div>';
      });
      fsCard.innerHTML = h;
      var ef = fsCard.querySelector('[data-ef]'); if (ef) ef.onclick = function () { FS.editFirst = !FS.editFirst; fsSave(); fsDraw(); repaint(); };
      fsCard.querySelectorAll('[data-s]').forEach(function (b) { b.onclick = function () { FS.sort = b.getAttribute('data-s'); fsSave(); fsDraw(); repaint(); }; });
      fsCard.querySelectorAll('[data-z]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-z'), lim = k === 'font' ? [12, 24] : [14, 40]; FS[k] = Math.max(lim[0], Math.min(lim[1], FS[k] + (+b.getAttribute('data-d')))); fsSave(); fsDraw(); repaint(); }; });
    }
    if (pg.children[1]) pg.children[1].remove(); fsDraw(); pg.appendChild(fsCard);
    pg.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { pg.remove(); MA[b.getAttribute('data-m')](); }; });
    ringThen(250, function () { (bk || document.body).appendChild(pg); });
    return;
  }
  if (menu) items.push(['fmset', 'Settings', '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>', '#a2a3ad']);
  card.innerHTML = items.map(function (it) {
    return '<button data-m="' + it[0] + '" style="display:flex;align-items:center;gap:12px;width:100%;padding:12px 10px;border:0;border-radius:10px;background:transparent;color:#f0f0f2;font-size:14px;font-weight:600;font-family:inherit;cursor:pointer;text-align:left">' + ic(it[2], menu ? '#a2a3ad' : it[3]) + '<span>' + it[1] + '</span></button>';
  }).join('') + '<div style="padding:6px 10px 4px;font-size:11px;color:#8f919b">Uses selected files, or all if none selected.</div>';
  ov.appendChild(card); (bk || document.body).appendChild(ov);
  mArr(!menu); ov.onclick = function (e) { if (e.target === ov) { ov.remove(); mArr(false); } };
  var ACT = { fmset: function () { openMore({ getAttribute: function () { return 'fmset'; }, getBoundingClientRect: function () { return { bottom: 0 }; } }); }, txt: doCreateTxt, zip: doZip, list: doCopyList, dup: doDuplicate, folder: doCreateFolder, move: function () { goDest('move'); }, copy: function () { goDest('copy'); }, del: doDelete };
  card.querySelectorAll('[data-m]').forEach(function (b) {
    b.onclick = function () { ov.remove(); mArr(false); ACT[b.getAttribute('data-m')](); };
  });
}
/* ---------- the big card ---------- */
function doCreateTxt() {
  syncCurrent();
  var pick = selFiles().filter(function (f) { return f.text != null; });
  if (!pick.length) pick = files.filter(function (f) { return f.text != null; });
  if (!pick.length) { toast('No text files to bundle', 'error'); return; }
  var nm = (typeof currentProjectName === 'function' ? currentProjectName() : 'project');
  var out = 'Multi Bundle Export\nProject: ' + nm + '\nFiles: ' + pick.length +
    '\nExported: ' + new Date().toISOString() + '\n' + '='.repeat(60) + '\n\n';
  pick.forEach(function (f) {
    out += '\n' + '='.repeat(60) + '\nFILE: ' + f.path + '\n' + '='.repeat(60) + '\n\n' + f.text + '\n';
  });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([out], { type: 'text/plain' }));
  var pn = nm.replace(/[^\w\-]+/g, '_');
  var one = pick.length === 1 ? pick[0].path.split('/').pop().replace(/[^\w\-.]+/g, '_') : '';
  a.download = pn + (one ? '-' + one : '') + '.txt';
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  toast('TXT created with ' + pick.length + ' file' + (pick.length === 1 ? '' : 's'));
}
  var bk = null, c = null, view = 'main';
  function close() { var mm = document.getElementById('fmMore'); if (mm) mm.remove(); mArr(false); if (bk) { bk.remove(); bk = null; c = null; } sel = {}; view = 'main'; selMode = false; openF = {}; fmDir = ''; }
  function ic(d, col) { return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="' + col + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; }
  function tile(act, label, col, d, span) {
    return '<button data-act="' + act + '" style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;border:1px solid #2a2b32;background:#1c1d22;color:#fff;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer;text-align:left;' + (span ? 'grid-column:span 2;' : '') + '">' + ic(d, col) + '<span>' + label + '</span></button>';
  }
  var ICONS = {
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/>',
    folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/>',
    move: '<polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><polyline points="15 19 12 22 9 19"/><polyline points="19 9 22 12 19 15"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>'
  };
  var IC_DIR = '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>';
  var IC_FIL = '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><polyline points="14 3 14 8 19 8"/>';
  function rowHtml(it) {
    var on = !!sel[it.key], d = 0, nm = base(it.path), isO = false;
    var box = selMode ? '<span style="width:16px;height:16px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;border:1.5px solid ' + (on ? '#a9abb5' : '#4a4c56') + ';background:transparent;color:#e6e6e8">' + (on ? '✓' : '') + '</span>' : '';
    var icon = it.dir ? ic(IC_DIR, '#c4c1ba').replace('fill="none"', 'fill="#c4c1ba"') : ic(IC_FIL, '#a2a3ad');
    var chev = it.dir ? '<span data-exp="1" style="flex:none;display:flex;padding:6px;margin:-6px 0;transition:transform .2s ease;transform:rotate(' + (isO ? 90 : 0) + 'deg)">' + ic('<polyline points="9 6 15 12 9 18"/>', '#a2a3ad') + '</span>' : '';
    return '<div data-k="' + esc(it.key) + '" style="display:flex;align-items:center;gap:10px;padding:11px 12px 11px ' + (12 + d * 18) + 'px;border-bottom:1px solid #1d1e24;cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;' + (on ? 'background:#1c1d22;' : '') + '">' + box + icon.replace('width="20" height="20"', 'width="' + FS.icon + '" height="' + FS.icon + '"') + '<span style="flex:1;min-width:0;overflow-wrap:anywhere;font-size:' + FS.font + 'px;color:#fff">' + esc(nm) + '</span>' + chev + '</div>';
  }
  function rowHtmlOld(it) {
    var on = !!sel[it.key], d = it.path.split('/').length - 1, nm = base(it.path);
    return '<div data-k="' + esc(it.key) + '" style="display:flex;align-items:center;gap:10px;padding:11px 12px 11px ' + (12 + d * 18) + 'px;border-bottom:1px solid #1d1e24;cursor:pointer">' +
      '<span style="width:20px;height:20px;width:22px;height:22px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;border:2px solid ' + (on ? '#a9abb5' : '#4a4c56') + ';background:transparent;color:#e6e6e8">' + (on ? '✓' : '') + '</span>' +
      '<span style="flex:1;min-width:0;overflow-wrap:anywhere;font-size:13px;color:' + (it.dir ? '#7ec8ff' : '#fff') + '">' + esc(nm) + (it.dir ? '/' : '') + '</span>' +
      ((it.dir || it.f.text == null) ? '' : '<button data-open="' + esc(it.path) + '" style="flex:none;padding:5px 10px;border-radius:8px;border:1px solid #303139;background:#20222a;color:#a2a3ad;font-family:inherit;font-size:11px;font-weight:700;cursor:pointer">Open</button>') +
      '</div>';
  }
  function paintList() {
    var l = $('fmList'), n = $('fmCount'); if (!l) return;
    var list = items().filter(function (it) { var pre = fmDir ? fmDir + '/' : ''; return it.path.indexOf(pre) === 0 && it.path.slice(pre.length).indexOf('/') < 0 && it.path !== fmDir && (!window.__fmQ || base(it.path).toLowerCase().indexOf(window.__fmQ) >= 0); });
    if (FS.sort !== 'folders') list.sort(function (a, b) { var r = base(a.path).toLowerCase().localeCompare(base(b.path).toLowerCase(), undefined, { numeric: true }); return FS.sort === 'za' ? -r : r; });
    if (FS.editFirst) { var et = eGet(); list = list.map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) { var ta2 = a.x.dir ? 0 : (et[a.x.path] || 0), tb2 = b.x.dir ? 0 : (et[b.x.path] || 0); return (tb2 - ta2) || (a.i - b.i); }).map(function (o) { return o.x; }); }
    l.innerHTML = backRow() + (list.length ? list.map(rowHtml).join('') : '<div style="padding:22px;text-align:center;font-size:13px;color:#a2a3ad">No files yet</div>');
    var k = Object.keys(sel).filter(function (x) { return sel[x]; }).length;
    if (n) n.textContent = selMode ? k + ' selected' : '';
    try { var pb = c && c.querySelector('[data-act="priv"]'); if (pb && window.__mbPrivSync) window.__mbPrivSync(pb, selAllPaths()); } catch (e) {}
    if (c && !c.querySelector('#fmHead') && c.children.length > 4) { var k0 = c.children[0], k1 = c.children[1], k2 = c.children[2], hw = document.createElement('div'); hw.id = 'fmHead'; hw.style.cssText = 'flex:none;margin:calc(-12px - env(safe-area-inset-top, 0px)) -14px 12px;padding:calc(12px + env(safe-area-inset-top, 0px)) 14px 4px;background:#1e2026;border-bottom:3px solid #3a3c46'; c.insertBefore(hw, k0); hw.appendChild(k0); hw.appendChild(k1); hw.appendChild(k2); }
  }
  function paintAll() {
    if (!c) return;
    if (view === 'dest') { paintDest(); return; }
    c.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between"><button data-act="close" aria-label="Back" style="border:0;background:transparent;color:#d4d4d9;width:36px;height:30px;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;margin-left:-8px"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 5 8 12 15 19"/></svg></button><div style="display:flex;gap:8px;align-items:center"><button data-act="search" aria-label="Search" style="border:1px solid #303139;background:#1c1d22;color:#d4d4d9;border-radius:8px;width:36px;height:30px;display:flex;align-items:center;justify-content:center;cursor:pointer"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></button><button data-act="menu" aria-label="Menu" style="border:1px solid #303139;background:#1c1d22;color:#d4d4d9;border-radius:8px;width:36px;height:30px;display:flex;align-items:center;justify-content:center;cursor:pointer"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg></button><button data-act="more" style="border:1px solid #303139;background:#1c1d22;color:#d4d4d9;border-radius:8px;padding:6px 12px;font-size:12px;font-weight:700;font-family:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:6px">More<svg id="fmMoreArr" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="transition:transform .2s ease;transform:rotate(0deg)"><polyline points="6 9 12 15 18 9"/></svg></button></div></div>' +
      (window.__fmS ? '<div style="display:flex;gap:8px;align-items:center;margin:8px 0"><input id="fmSearchIn" type="text" placeholder="Search files..." value="' + esc(window.__fmQ || '') + '" style="flex:1;min-width:0;box-sizing:border-box;background:#20222a;border:1px solid #303139;color:#fff;border-radius:10px;padding:9px 12px;font-size:14px;font-family:inherit;outline:none"><button data-act="search" aria-label="Close search" style="flex:none;border:0;background:transparent;color:#d4d4d9;width:36px;height:36px;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg></button></div>' : '<div style="font-size:18px;font-weight:800;margin:4px 0 2px"></div>') +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px"><div style="display:flex;align-items:center;gap:8px"><button data-act="all" aria-label="Select all" style="border:0;background:transparent;color:' + ((selMode && window.__fmAll) ? '#a2a3ad' : '#6b6d77') + ';width:36px;height:34px;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;margin-left:-6px"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><polyline points="8 12 11 15 16 9" style="opacity:' + ((selMode && window.__fmAll) ? 1 : 0.35) + '"/></svg></button><div id="fmCount" style="font-size:12px;color:#a2a3ad"></div></div><div style="display:flex;gap:6px;align-items:center">' + (selMode ? '<button data-act="move" aria-label="Move" style="border:0;background:transparent;color:#a2a3ad;width:38px;height:34px;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICONS.move + '</svg></button><button data-act="del" aria-label="Delete" style="border:0;background:transparent;color:#a2a3ad;width:38px;height:34px;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICONS.trash + '</svg></button><button data-act="priv" aria-label="Private" style="border:0;background:transparent;color:#a2a3ad;width:38px;height:34px;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></button><button data-act="cancelsel" style="border:0;background:transparent;color:#a2a3ad;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;padding:4px 0">Cancel</button>' : '') + '</div></div>' +
      '<div style="display:none">' +
        tile('txt', 'Create TXT', '#ff6b75', ICONS.file) +
        tile('folder', 'Create folder', '#7ec8ff', ICONS.folder) +
        tile('move', 'Move', '#ffd166', ICONS.move) +
        tile('del', 'Delete', '#ff6b75', ICONS.trash) +
      '</div>' +
      '<div id="fmList" style="flex:1;min-height:0;overflow-y:auto;border:0;border-radius:0;background:transparent;margin:0 -14px"></div>' +
      '';
    paintList();
  }
  function paintDest() { return paintDestNew(); }
function paintDestNew() {
    var fk = selFolders();
    var dests = allFolders().filter(function (d) { return !fk.some(function (k) { return (d + '/').indexOf(k) === 0; }); });
    dests.sort(function (a, b) { var x = a.replace(/\//g, '\u0001'), y = b.replace(/\//g, '\u0001'); return x < y ? -1 : x > y ? 1 : 0; });
    function fic(col) { return ic(IC_DIR, col).replace('fill="none"', 'fill="' + col + '"'); }
    function dirOf(p) { var i = p.lastIndexOf('/'); return i < 0 ? '' : p.slice(0, i); }
    var rowCss = 'display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;text-align:left;border:0;border-bottom:1px solid #1d1e24;background:transparent;font-family:inherit;font-size:13px;overflow-wrap:anywhere;';
    function dirRow(attr, icon, label, col, d) {
      return '<button ' + attr + ' style="' + rowCss + 'padding:13px 12px 13px ' + (12 + d * 18) + 'px;color:' + col + ';cursor:pointer">' + icon + '<span style="flex:1;min-width:0">' + label + '</span></button>';
    }
    function fileRow(p, d) {
      return '<div style="' + rowCss + 'padding:9px 12px 9px ' + (12 + d * 18) + 'px;background:#111216;color:#8b8c96;font-size:12px;cursor:default">' + ic(IC_FIL, '#6b6d77') + '<span style="flex:1;min-width:0">' + esc(base(p)) + '</span></div>';
    }
    var html = dirRow('data-dest=""', fic('#c4c1ba'), 'Project root', '#fff', 0);
    dests.forEach(function (d) {
      var depth = d.split('/').length - 1;
      var kids = files.filter(function (f) { return dirOf(f.path) === d; })
        .sort(function (a, b) { return base(a.path).toLowerCase().localeCompare(base(b.path).toLowerCase(), undefined, { numeric: true }); });
      var opened = !!(window.__fmDO && window.__fmDO[d]);
      html += '<div style="display:flex;align-items:center;border-bottom:1px solid #1d1e24"><button data-dest="' + esc(d) + '/" style="' + rowCss + 'border-bottom:0;flex:1;min-width:0;padding:13px 12px 13px ' + (12 + depth * 18) + 'px;color:#7ec8ff;cursor:pointer">' + fic('#c4c1ba') + '<span style="flex:1;min-width:0">' + esc(base(d)) + '/</span></button>' +
        (kids.length ? '<button data-fexp="' + esc(d) + '" aria-label="Show files" style="flex:none;border:0;background:transparent;color:#a2a3ad;padding:13px 14px;cursor:pointer;display:flex;align-items:center;gap:6px;font-family:inherit;font-size:11px"><span>' + kids.length + '</span><span style="display:flex;transition:transform .2s;transform:rotate(' + (opened ? 90 : 0) + 'deg)">' + ic('<polyline points="9 6 15 12 9 18"/>', '#a2a3ad') + '</span></button>' : '') + '</div>';
      if (opened) kids.forEach(function (f) { html += fileRow(f.path, depth + 1); });
    });
    html += dirRow('data-act="newdest"', ic(ICONS.folder, '#7dd68e'), 'New folder', '#7dd68e', 0);
    c.innerHTML =
      '<div style="flex:none;margin:calc(-12px - env(safe-area-inset-top, 0px)) -14px 0;padding:calc(12px + env(safe-area-inset-top, 0px)) 14px 12px;display:flex;align-items:center;justify-content:space-between;background:#1e2026;border-bottom:3px solid #3a3c46"><div style="font-size:11px;font-weight:800;letter-spacing:2px;color:#f01424">' + (destMode === 'copy' ? 'COPY' : 'MOVE') + '</div><button data-act="back" aria-label="Back" style="border:0;background:transparent;color:#d4d4d9;width:36px;height:30px;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;margin-right:-8px"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 5 8 12 15 19"/></svg></button></div>' +
      '<div style="flex:1;min-height:0;overflow-y:auto;margin:0 -14px">' + html + '</div>';
  }
  async function onTap(e) {
    var t = e.target, o = t.closest('[data-open]');
    if (o) {
      var p = o.getAttribute('data-open'); close();
      var s = $('editorFileSelect'); if (s) { s.value = p; s.dispatchEvent(new Event('change')); }
      return;
    }
    var fx = t.closest('[data-fexp]');
    if (fx) { var fp = fx.getAttribute('data-fexp'); window.__fmDO = window.__fmDO || {}; window.__fmDO[fp] = !window.__fmDO[fp]; var ls = c.querySelector('div[style*="overflow-y:auto"]'); var st0 = ls ? ls.scrollTop : 0; paintDest(); ls = c.querySelector('div[style*="overflow-y:auto"]'); if (ls) ls.scrollTop = st0; return; }
    var d = t.closest('[data-dest]');
    if (d) { var dv = d.getAttribute('data-dest'); if (destMode === 'copy') doCopy(dv); else doMove(dv); return; }
    var a = t.closest('[data-act]');
    if (a) {
      var act = a.getAttribute('data-act');
      if (act === 'close') { window.__fmS = false; window.__fmQ = '';
  var o = document.createElement('div');
  o.style.cssText = 'position:fixed;inset:0;z-index:10002;background:#0d0e12;display:flex;align-items:center;justify-content:center';
  o.innerHTML = '<div style="width:30px;height:30px;border:3px solid #2a2c34;border-top-color:var(--red);border-radius:50%;animation:mb-spin .8s linear infinite"></div>';
  document.body.appendChild(o);
  setTimeout(function(){
    close();
    o.remove();
  }, 350);
}
      else if (act === 'txt') doCreateTxt(); else if (act === 'search') { window.__fmS = !window.__fmS; if (!window.__fmS) window.__fmQ = ''; paintAll(); var si = $('fmSearchIn'); if (si) si.focus(); if (!window.__fmB) { window.__fmB = 1; document.addEventListener('input', function (ev) { if (ev.target && ev.target.id === 'fmSearchIn') { window.__fmQ = ev.target.value.toLowerCase().trim(); paintList(); } }); } } else if (act === 'more' || act === 'menu') openMore(a); else if (act === 'file') doCreateFile();
      else if (act === 'folder') doCreateFolder();
      else if (act === 'del') doDelete();
      else if (act === 'priv') {
        var pl = selAllPaths();
        if (!pl.length) { toast('Select files first', 'error'); return; }
        if (window.__mbPrivToggle) window.__mbPrivToggle(pl, function () { sel = {}; selMode = false; repaint(); });
      }
      else if (act === 'save') { close(); $('editorSaveBtn').click(); }
      else if (act === 'all') {
        var every = items().every(function (it) { return sel[it.key]; });
        sel = {}; if (!every) items().forEach(function (it) { sel[it.key] = true; }); window.__fmAll = !every; selMode = !every; repaint(); return;
        paintList();
      }
      else if (act === 'move') { goDest('move'); return;
        if (!selFiles().length && !selFolders().length) { toast('Select files first', 'error'); return; }
        view = 'dest'; paintDest();
      }
      else if (act === 'cancelsel') { sel = {}; selMode = false; repaint(); }
      else if (act === 'back') { ringThen(250, function () { view = 'main'; paintAll(); }); }
      else if (act === 'newdest') {
        var name = await ask('New folder', '', { message: 'Files will move into this new folder', confirmText: 'Create & move' });
        if (name == null) return;
        var n = clean(name);
        if (!n) { toast('That name is not allowed', 'error'); return; }
        if (destMode === 'copy') doCopy(n + '/'); else doMove(n + '/');
      }
      return;
    }
    var r = t.closest('[data-k]'), bkr = t.closest('[data-back]');
    if (bkr) { goDir(fmDir.split('/').slice(0, -1).join('/')); return; }
    if (r) {
      if (lpDone) { lpDone = false; return; }
      var k = r.getAttribute('data-k'), kd = k.slice(0, -1);
      if (t.closest('[data-exp]')) { goDir(kd); return; }
      if (selMode) {
        toggle(k);
        if (!Object.keys(sel).some(function (x) { return sel[x]; })) { selMode = false; repaint(); } else paintList();
        return;
      }
      if (isDir(k)) { goDir(kd); return; }
      showCode(k); return;
      close();
      var s2 = $('editorFileSelect'); if (s2) { s2.value = k; s2.dispatchEvent(new Event('change')); }
    }
  }
  function openCard() {
    if (!pid()) { toast('Open a project first', 'error'); return; }
    if (bk) close();
    sel = {}; view = 'main';
    bk = document.createElement('div');
    bk.style.cssText = 'position:fixed;inset:0;z-index:10002;background:#15161a;display:flex;align-items:stretch;justify-content:center';
c = document.createElement('div');
c.style.cssText = 'width:100%;height:100dvh;display:flex;flex-direction:column;background:#15161a;border:none;border-radius:0;padding:calc(env(safe-area-inset-top, 0px) + 12px) 14px calc(env(safe-area-inset-bottom, 0px) + 14px);box-sizing:border-box;font-family:system-ui,sans-serif;color:#fff';
    bk.appendChild(c); document.body.appendChild(bk);
    bk.onclick = function (e) { if (e.target === bk) close(); };
    c.addEventListener('click', onTap);
    c.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    var lpT = null, lx = 0, ly = 0;
    c.addEventListener('pointerdown', function (e) {
      lpDone = false;
      var r = e.target.closest && e.target.closest('[data-k]');
      if (!r || e.target.closest('[data-exp]')) return;
      lx = e.clientX; ly = e.clientY; clearTimeout(lpT);
      lpT = setTimeout(function () {
        lpDone = true;
        var k = r.getAttribute('data-k');
        if (!selMode) { selMode = true; sel = {}; window.__fmAll = false; }
        if (!sel[k]) toggle(k);
        repaint();
        try { if (navigator.vibrate) navigator.vibrate(30); } catch (er) {}
      }, 450);
    });
    c.addEventListener('pointermove', function (e) { if (lpT && (Math.abs(e.clientX - lx) > 10 || Math.abs(e.clientY - ly) > 10)) { clearTimeout(lpT); lpT = null; } });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { c.addEventListener(n, function () { clearTimeout(lpT); lpT = null; }); });
    paintAll();
  }

  /* ---------- the button, right after + ---------- */
  var b = document.createElement('button');
  b.id = 'editorFilesBtn'; b.className = 'editor-btn'; b.title = 'Files'; b.setAttribute('aria-label', 'Files');
  b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>';
  b.onclick = openCard;
(function () {
  var soft = '#e8e8e3', t = null, sx = 0, sy = 0, swallow = false, fired = false;
  b.style.userSelect = 'none'; b.style.webkitUserSelect = 'none'; b.style.webkitTouchCallout = 'none';
  function svg(d) { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="' + soft + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; }
  var I_DL = svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>');
  var I_ZIP = svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M10 3v1.5M12 6v1.5M10 9v1.5"/><rect x="9.5" y="13" width="3" height="4" rx="1"/>');
  var I_TXT = '<span style="box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:20px;height:15px;border:1.5px solid ' + soft + ';border-radius:3px;font-size:8px;font-weight:800;letter-spacing:.4px;line-height:1;color:' + soft + '">TXT</span>';
  async function dlFolder() {
    if (!window.showDirectoryPicker) {
      if (!window.JSZip) { toast('This browser cannot save a folder', 'error'); return; }
      syncCurrent();
      var nm0 = projSafe(), z0 = new JSZip(), fo0 = z0.folder(nm0);
      files.forEach(function (f) { fo0.file(f.path, f.blob || f.text || ''); });
      dlBlob(await z0.generateAsync({ type: 'blob', compression: 'DEFLATE' }), nm0 + '.zip');
      toast('This browser cannot create folders, so your folder came inside ' + nm0 + '.zip');
      return;
    }
    syncCurrent();
    var root;
    try { root = await window.showDirectoryPicker({ mode: 'readwrite' }); } catch (e) { return; }
    try {
      var nm = projSafe(), top = await root.getDirectoryHandle(nm, { create: true }), n = 0;
      for (var i = 0; i < files.length; i++) {
        var f = files[i], parts = f.path.split('/'), dh = top;
        for (var j = 0; j < parts.length - 1; j++) dh = await dh.getDirectoryHandle(parts[j], { create: true });
        var fh = await dh.getFileHandle(parts[parts.length - 1], { create: true });
        var w = await fh.createWritable(); await w.write(f.blob || f.text || ''); await w.close(); n++;
      }
      toast('Saved ' + n + ' file' + (n === 1 ? '' : 's') + ' in folder ' + nm);
    } catch (e) { toast('Could not save the folder: ' + ((e && e.message) || e), 'error'); }
  }
  function dlCur() {
    var p = curPath();
    if (!p) { toast('Open a file first', 'error'); return; }
    syncCurrent();
    var f = files.find(function (x) { return x.path === p; });
    var blob = (f && f.blob && f.text == null) ? f.blob : new Blob([ta.value], { type: 'text/plain' });
    dlBlob(blob, base(p));
    toast('Downloaded ' + base(p));
  }
  function openLP(anchor) {
    var old = document.getElementById('fmLP'); if (old) old.remove();
    var bd = document.createElement('div'); bd.id = 'fmLP';
    bd.style.cssText = 'position:fixed;inset:0;z-index:10010;background:transparent;pointer-events:none';
    var cd = document.createElement('div');
    var r = (anchor || b).getBoundingClientRect();
    cd.style.cssText = 'position:absolute;min-width:150px;background:#202226;border:1px solid #34363d;border-radius:2px;box-shadow:0 8px 24px rgba(0,0,0,.55);overflow:hidden;opacity:0;transform:translateY(-4px);transition:opacity .12s ease,transform .12s ease;left:' + Math.max(8, Math.min(r.left, window.innerWidth - 168)) + 'px;top:' + (r.bottom + 6) + 'px';
    function shut() { bd.remove(); }
    [['Download', I_DL, dlCur], ['ZIP', I_ZIP, doZip], ['TXT', I_TXT, doCreateTxt]].forEach(function (it, i, arr) {
      var row = document.createElement('button'); row.type = 'button';
      row.style.cssText = 'display:flex;align-items:center;gap:14px;width:100%;margin:0;padding:13px 16px;background:transparent;border:0;' + (i < arr.length - 1 ? 'border-bottom:1px solid #2e3036;' : '') + 'border-radius:0;color:' + soft + ';font:600 14px system-ui,sans-serif;text-align:left;cursor:pointer;white-space:nowrap';
      row.innerHTML = '<span style="width:22px;display:flex;justify-content:center">' + it[1] + '</span><span>' + it[0] + '</span>';
      row.onpointerdown = function () { row.style.background = '#2a2c32'; };
      row.onpointerup = row.onpointerleave = row.onpointercancel = function () { row.style.background = 'transparent'; };
      var rlp = null, rfired = false;
      row.onclick = function () { if (rfired) return; shut(); try { var rv = it[2](); if (rv && rv.catch) rv.catch(function () {}); } catch (e) { toast('Failed', 'error'); } };
      if (i === 0) {
        row.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        row.style.userSelect = 'none'; row.style.webkitUserSelect = 'none'; row.style.webkitTouchCallout = 'none'; row.style.touchAction = 'none';
        row.addEventListener('pointerdown', function () { rfired = false; clearTimeout(rlp); rlp = setTimeout(function () { rfired = true; row.style.background = '#34363d'; try { if (navigator.vibrate) navigator.vibrate(15); } catch (_) {} }, 500); });
        row.addEventListener('pointerup', function () { clearTimeout(rlp); if (rfired) { shut(); dlFolder(); } });
        ['pointercancel', 'pointerleave'].forEach(function (n) { row.addEventListener(n, function () { clearTimeout(rlp); rfired = false; }); });
      }
      cd.appendChild(row);
    });
    bd.appendChild(cd); document.body.appendChild(bd);
    bd.addEventListener('pointerdown', function (e) { if (e.target === bd) { e.preventDefault(); shut(); } });
    requestAnimationFrame(function () { cd.style.opacity = '1'; cd.style.transform = 'none'; });
    setTimeout(function () { bd.style.pointerEvents = 'auto'; }, 350);
  }
  window.__fmOpenLP = openLP;
  function clr() { if (t) { clearTimeout(t); t = null; } }
  b.addEventListener('click', function (e) { if (swallow) { swallow = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  b.addEventListener('pointerdown', function (e) {
    clr(); swallow = false; sx = e.clientX; sy = e.clientY;
    t = setTimeout(function () { t = null; swallow = true; try { if (navigator.vibrate) navigator.vibrate(15); } catch (_) {} openLP(); }, 500);
  });
  b.addEventListener('pointermove', function (e) { if (t && Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 10) clr(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { b.addEventListener(n, clr); });
  b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
})();
  newBtn.insertAdjacentElement('afterend', b);
})();