/* Multi Bundle - INV: private environment variables. Step 1: full-page project list. */
(function () {
  'use strict';
  if (window.__mbInv) return;
  window.__mbInv = true;
  var btn = document.getElementById('invBtn');
  if (!btn) return;

  function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nav(fn) { if (window.mbNavGo) window.mbNavGo(fn); else fn(); }
  function toast(m, t) { if (window.showToast) window.showToast(m, t); }
  function curId() {
    var id = null;
    try { id = currentProjectId; } catch (e) {}
    if (!id) { try { id = localStorage.getItem('mb_active_project'); } catch (e) {} }
    return id || '';
  }

  var st = document.createElement('style');
  st.textContent =
    '#invPage{position:fixed;inset:0;z-index:10003;background:#0d0e12;display:flex;flex-direction:column;color:#fff;font-family:system-ui,-apple-system,sans-serif;padding-top:env(safe-area-inset-top,0px)}' +
    '#invPage .inv-top{display:flex;align-items:center;gap:6px;height:48px;padding:0 10px;border-bottom:1px solid #25262d;flex:none}' +
    '#invPage .inv-back{display:flex;align-items:center;justify-content:center;width:36px;height:36px;padding:0;background:transparent;border:0;color:#e6e6e8;cursor:pointer}' +
    '#invPage .inv-title{font-size:16px;font-weight:700}' +
    '#invPage .inv-hint{padding:14px 16px 8px;font-size:12px;color:#8f919b;flex:none}' +
    '#invPage .inv-list{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch}' +
    '#invPage .inv-row{display:flex;align-items:center;gap:12px;padding:14px 16px;border-bottom:1px solid #25262d;border-left:3px solid transparent;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '#invPage .inv-row.on{background:#14151a;border-left-color:#2f7bf6}' +
    '#invPage .inv-k{flex:1;min-width:0}' +
    '#invPage .inv-name{font-size:15px;font-weight:600;overflow-wrap:anywhere}' +
    '#invPage .inv-sub{font-size:12px;color:#8f919b;margin-top:2px;overflow-wrap:anywhere}' +
    '#invPage .inv-tag{flex:none;font-size:11px;font-weight:700;color:#2f7bf6}' +
    '#invPage .inv-empty{padding:30px 16px;font-size:14px;color:#8f919b}' +
    '#invPage .inv-foot{flex:none;padding:12px 16px calc(env(safe-area-inset-bottom,0px) + 12px);border-top:1px solid #25262d}' +
    '#invPage .inv-go{display:block;width:60%;max-width:240px;margin:0 auto;padding:10px;background:#fff;border:0;border-radius:12px;color:#0a0a0a;font-size:14px;font-weight:700;font-family:inherit;cursor:pointer}' +
    '#invPage .inv-go:disabled{opacity:.4}';
  document.head.appendChild(st);

  function show(list) {
    var cur = curId();
    list = list.slice().sort(function (a, b) { return (b.id === cur) - (a.id === cur); });
    var sel = (list[0] && list[0].id === cur) ? cur : null;
    try { var sv = localStorage.getItem('mb_inv_sel'); if (sv && list.some(function (p) { return p.id === sv; })) sel = sv; } catch (e) {}

    var pg = document.createElement('div');
    pg.id = 'invPage';
    pg.innerHTML =
      '<div class="inv-top"><button class="inv-back" aria-label="Back"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg></button><div class="inv-title">Environment</div></div>' +
      '<div class="inv-hint">Choose the project for your variables.</div>' +
      '<div class="inv-list">' +
      (list.length ? list.map(function (p) {
        var sub = p.githubRepo ? p.githubRepo : 'Not on GitHub';
        return '<div class="inv-row' + (p.id === sel ? ' on' : '') + '" data-id="' + h(p.id) + '"><div class="inv-k"><div class="inv-name">' + h(p.name || 'Project') + '</div><div class="inv-sub">' + h(sub) + '</div></div>' + (p.id === cur ? '<div class="inv-tag">Current</div>' : '') + '</div>';
      }).join('') : '<div class="inv-empty">No projects yet. Import one in the Projects tab.</div>') +
      '</div>' +
      '<div class="inv-foot"><button class="inv-go"' + (sel ? '' : ' disabled') + '>Continue</button></div>';
    document.body.appendChild(pg);
    try { localStorage.setItem('mb_inv_open', '1'); } catch (e) {}

    var go = pg.querySelector('.inv-go');
    pg.querySelector('.inv-back').onclick = function () { nav(function () { pg.remove(); try { localStorage.removeItem('mb_inv_open'); localStorage.removeItem('mb_inv_sel'); } catch (e) {} }); };
    pg.querySelectorAll('.inv-row').forEach(function (r) {
      r.onclick = function () {
        sel = r.getAttribute('data-id');
        try { localStorage.setItem('mb_inv_sel', sel); } catch (e) {}
        pg.querySelectorAll('.inv-row').forEach(function (x) { x.classList.toggle('on', x === r); });
        go.disabled = false;
      };
    });
    go.onclick = function () {
      if (!sel) return;
      var proj = list.filter(function (p) { return p.id === sel; })[0];
      nav(function () {
        if (window.mbInvNext) window.mbInvNext(proj, pg);
        else toast('Email check comes next.', 'success');
      });
    };
  }

  try {
    if (localStorage.getItem('mb_inv_open') === '1') {
      var tries = 0;
      (function again() {
        Promise.resolve().then(function () { return dbGetAll(); }).catch(function () { return null; }).then(function (l) {
          if (l && l.length) { if (!document.getElementById('invPage')) show(l); }
          else if (++tries < 8) setTimeout(again, 700);
        });
      })();
    }
  } catch (e) {}

  btn.addEventListener('click', function () {
    if (btn.__busy || document.getElementById('invPage')) return;
    btn.__busy = true;
    if (window.mbHold) window.mbHold();
    Promise.resolve().then(function () { return dbGetAll(); }).catch(function () { return []; }).then(function (l) {
      var open = function () { btn.__busy = false; show(l || []); };
      if (window.mbRelease) window.mbRelease(open); else open();
    });
  });
})();