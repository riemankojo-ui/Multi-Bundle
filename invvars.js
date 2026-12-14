/* Multi Bundle - INV: the Variables page (opens from the project list). */
(function () {
  'use strict';
  if (window.__mbInvVars) return;
  window.__mbInvVars = true;

  var ENVS = [['production', 'Production'], ['preview', 'Preview'], ['development', 'Development']];
  var MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
  var NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

  function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(m, t) { if (window.showToast) window.showToast(m, t); }
  function nav(fn) { if (window.mbNavGo) window.mbNavGo(fn); else fn(); }
  function svg(d) { return '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; }
  var I_BACK = svg('<polyline points="15 18 9 12 15 6"/>');
  var I_EYE = svg('<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>');
  var I_EYE_OFF = svg('<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>');
  var I_COPY = svg('<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>');
  var I_DOTS = svg('<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>');

  function call(body) {
    var cu = null;
    try { cu = firebase.auth().currentUser; } catch (e) {}
    if (!cu) return Promise.reject(new Error('Sign in to Multi Bundle first'));
    return cu.getIdToken().then(function (t) {
      return fetch('/api/vercel-env?inv=1', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(body) });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error(j.error || ('Error ' + r.status)); e.locked = !!j.locked; throw e; }
        return j;
      });
    });
  }
  function copyText(text) {
    function fallback() {
      try { var t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); toast('Copied', 'success'); }
      catch (e) { toast('Could not copy', 'error'); }
    }
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(function () { toast('Copied', 'success'); }, fallback); return; } } catch (e) {}
    fallback();
  }
  function ago(ms) {
    if (!ms) return '';
    var s = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    if (s < 2592000) return Math.floor(s / 86400) + 'd ago';
    return new Date(ms).toLocaleDateString();
  }
  function envText(env) {
    env = env || [];
    if (env.length >= 3) return 'All environments';
    return ENVS.filter(function (e) { return env.indexOf(e[0]) > -1; }).map(function (e) { return e[1]; }).join(' \u00b7 ');
  }

  var st = document.createElement('style');
  st.textContent =
    '#invVars{position:fixed;inset:0;z-index:10004;background:#0d0e12;display:flex;flex-direction:column;color:#fff;font-family:system-ui,-apple-system,sans-serif;padding-top:env(safe-area-inset-top,0px)}' +
    '#invVars button{font-family:inherit;-webkit-tap-highlight-color:transparent}' +
    '#invVars .iv-top{display:flex;align-items:center;gap:6px;min-height:52px;padding:0 10px;border-bottom:1px solid #25262d;flex:none}' +
    '#invVars .iv-ib{width:36px;height:36px;display:flex;align-items:center;justify-content:center;padding:0;background:transparent;border:0;color:#c8c9d0;cursor:pointer;flex:none}' +
    '#invVars .iv-ttl{flex:1;min-width:0}' +
    '#invVars .iv-ttl b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#invVars .iv-ttl small{font-size:11px;color:#8f919b}' +
    '#invVars .iv-add{flex:none;background:#fff;color:#0a0a0a;border:0;padding:8px 14px;font-size:13px;font-weight:800;cursor:pointer;border-radius:10px!important}' +
    '#invVars .iv-bar{padding:12px 14px 4px;flex:none}' +
    '#invVars .iv-search{width:100%;box-sizing:border-box;background:#14151a;border:1px solid #25262d;color:#fff;border-radius:10px;padding:11px 12px;font-size:14px;font-family:inherit;outline:none}' +
    '#invVars .iv-chips{display:flex;gap:8px;padding:10px 14px 12px;overflow-x:auto;scrollbar-width:none;flex:none;border-bottom:1px solid #25262d}' +
    '#invVars .iv-chip{flex:none;background:transparent;border:1px solid #25262d;color:#9198a1;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;border-radius:999px!important}' +
    '#invVars .iv-chip.on{border-color:#2f5fb3;background:#16233d;color:#6ea8ff}' +
    '#invVars .iv-chip i{font-style:normal;opacity:.7;margin-left:5px;font-weight:600}' +
    '#invVars .iv-list{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding-bottom:calc(env(safe-area-inset-bottom,0px) + 24px)}' +
    '#invVars .iv-row{display:flex;gap:6px;align-items:flex-start;padding:14px 6px 14px 16px;border-bottom:1px solid #1b1c21}' +
    '#invVars .iv-main{flex:1;min-width:0}' +
    '#invVars .iv-name{font-family:' + MONO + ';font-size:13.5px;font-weight:700;color:#fff;overflow-wrap:anywhere}' +
    '#invVars .iv-val{font-family:' + MONO + ';font-size:12.5px;color:#8f919b;margin-top:5px;letter-spacing:1px;overflow-wrap:anywhere}' +
    '#invVars .iv-val.shown{color:#d6d7de;letter-spacing:0;white-space:pre-wrap;max-height:130px;overflow-y:auto;user-select:text;-webkit-user-select:text}' +
    '#invVars .iv-meta{font-size:11px;color:#6f717c;margin-top:6px}' +
    '#invVars .iv-note{font-size:12px;color:#9a9ca6;margin-top:4px;overflow-wrap:anywhere}' +
    '#invVars .iv-acts{display:flex;flex:none;align-items:center}' +
    '#invVars .iv-msg{padding:48px 24px;text-align:center;color:#8f919b;font-size:14px;line-height:1.6}' +
    '#invVars .iv-msg b{display:block;color:#e6e6e8;font-size:16px;margin-bottom:6px}' +
    '#invVars .iv-msg button{margin-top:16px;background:#fff;color:#0a0a0a;border:0;padding:10px 18px;font-size:14px;font-weight:800;cursor:pointer;border-radius:10px!important}' +
    '.iv-bk{position:fixed;inset:0;z-index:10006;background:rgba(0,0,0,.55);opacity:0;transition:opacity .2s ease;font-family:system-ui,-apple-system,sans-serif;color:#fff}' +
    '.iv-bk.open{opacity:1}' +
    '.iv-bk .iv-sh{position:absolute;left:0;right:0;bottom:0;max-height:92%;display:flex;flex-direction:column;background:#14151a;border-top:1px solid #25262d;border-radius:16px 16px 0 0;transform:translateY(100%);transition:transform .24s cubic-bezier(.2,.8,.25,1)}' +
    '.iv-bk.open .iv-sh{transform:none}' +
    '.iv-bk .iv-sh-h{display:flex;align-items:center;padding:16px 16px 10px;flex:none}' +
    '.iv-bk .iv-sh-t{flex:1;font-size:16px;font-weight:800}' +
    '.iv-bk .iv-sh-x{background:transparent;border:0;color:#8f919b;font-weight:700;font-size:14px;padding:6px 0 6px 10px;cursor:pointer}' +
    '.iv-bk .iv-sh-b{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:4px 16px 16px}' +
    '.iv-bk .iv-sh-f{flex:none;display:flex;gap:10px;padding:12px 16px calc(env(safe-area-inset-bottom,0px) + 12px);border-top:1px solid #25262d}' +
    '.iv-bk .iv-l{display:block;font-size:11px;font-weight:800;letter-spacing:.5px;color:#8f919b;margin:16px 0 6px}' +
    '.iv-bk .iv-l:first-child{margin-top:4px}' +
    '.iv-bk .iv-in{width:100%;box-sizing:border-box;background:#0d0e12;border:1px solid #25262d;color:#fff;border-radius:10px;padding:12px;font-size:14px;font-family:inherit;outline:none}' +
    '.iv-bk .iv-in:focus{border-color:#2f5fb3}' +
    '.iv-bk .iv-mono{font-family:' + MONO + '}' +
    '.iv-bk textarea.iv-in{resize:none}' +
    '.iv-bk .iv-err{display:none;color:#ff6b75;font-size:12px;margin-top:6px}' +
    '.iv-bk .iv-warn{display:none;margin-top:8px;background:#2a2412;border:1px solid #6b5a1e;color:#f5c542;border-radius:8px;padding:10px 12px;font-size:12px;line-height:1.5}' +
    '.iv-bk .iv-warn button{background:transparent;border:0;color:#fff;font-weight:800;font-size:12px;padding:0 0 0 4px;cursor:pointer}' +
    '.iv-bk .iv-envs{display:flex;gap:8px;flex-wrap:wrap}' +
    '.iv-bk .iv-env{background:transparent;border:1px solid #25262d;color:#9198a1;padding:8px 14px;font-size:13px;font-weight:700;cursor:pointer;border-radius:999px!important}' +
    '.iv-bk .iv-env.on{border-color:#2f5fb3;background:#16233d;color:#6ea8ff}' +
    '.iv-bk .iv-chk{display:flex;align-items:center;gap:10px;margin-top:16px;font-size:13px;color:#c8c9d0}' +
    '.iv-bk .iv-btn{flex:1;padding:13px;font-size:15px;font-weight:800;border:0;cursor:pointer;background:#fff;color:#0a0a0a;border-radius:12px!important}' +
    '.iv-bk .iv-btn.ghost{background:#20222a;color:#fff}' +
    '.iv-bk .iv-btn.red{background:#f01424;color:#fff}' +
    '.iv-bk .iv-btn:disabled{opacity:.5}' +
    '.iv-bk .iv-act{display:block;width:100%;text-align:left;background:transparent;border:0;border-top:1px solid #25262d;color:#e6e6e8;padding:16px;font-size:15px;font-weight:600;cursor:pointer;border-radius:0!important}' +
    '.iv-bk .iv-act.red{color:#ff6b75}' +
    '.iv-bk .iv-txt{padding:4px 16px 16px;font-size:14px;line-height:1.6;color:#c8c9d0;overflow-wrap:anywhere}';
  document.head.appendChild(st);

  function sheet(title, bodyHtml, footHtml) {
    var bk = document.createElement('div');
    bk.className = 'iv-bk';
    var sh = document.createElement('div');
    sh.className = 'iv-sh';
    sh.innerHTML = '<div class="iv-sh-h"><div class="iv-sh-t">' + h(title) + '</div><button class="iv-sh-x" type="button">Close</button></div>' + bodyHtml + (footHtml || '');
    bk.appendChild(sh);
    document.body.appendChild(bk);
    window.setTimeout(function () { bk.classList.add('open'); }, 20);
    function close() { bk.classList.remove('open'); window.setTimeout(function () { bk.remove(); }, 240); }
    bk.onclick = function (e) { if (e.target === bk) close(); };
    sh.querySelector('.iv-sh-x').onclick = close;
    return { sh: sh, close: close, q: function (c) { return sh.querySelector(c); }, qa: function (c) { return sh.querySelectorAll(c); } };
  }
  function show(el, m) { el.textContent = m || ''; el.style.display = m ? 'block' : 'none'; }
  function envChips(sel) {
    return '<div class="iv-envs">' + ENVS.map(function (e) { return '<button type="button" class="iv-env' + (sel.indexOf(e[0]) > -1 ? ' on' : '') + '" data-e="' + e[0] + '">' + e[1] + '</button>'; }).join('') + '</div>';
  }
  function bindEnvs(s, sel) {
    s.qa('.iv-env').forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-e'), i = sel.indexOf(k);
        if (i > -1) sel.splice(i, 1); else sel.push(k);
        b.classList.toggle('on', i === -1);
      };
    });
  }

  function openVars(proj) {
    var old = document.getElementById('invVars');
    if (old) old.remove();
    var pid = String(proj.id);
    var items = [], filter = 'all', query = '', shown = {}, state = 'loading', loadErr = '';

    var root = document.createElement('div');
    root.id = 'invVars';
    root.innerHTML =
      '<div class="iv-top"><button class="iv-ib iv-back" aria-label="Back">' + I_BACK + '</button>' +
      '<div class="iv-ttl"><b>' + h(proj.name || 'Project') + '</b><small class="iv-count">Loading...</small></div>' +
      '<button class="iv-add">+ Add</button><button class="iv-ib iv-more" aria-label="More">' + I_DOTS + '</button></div>' +
      '<div class="iv-bar"><input class="iv-search" type="text" placeholder="Search variables" autocomplete="off" autocapitalize="off" spellcheck="false"></div>' +
      '<div class="iv-chips"></div><div class="iv-list"></div>';
    document.body.appendChild(root);
    var list = root.querySelector('.iv-list'), chips = root.querySelector('.iv-chips'), countEl = root.querySelector('.iv-count');

    function hideAll() { Object.keys(shown).forEach(function (k) { clearTimeout(shown[k].t); }); shown = {}; }
    function visible() {
      var q = query.toLowerCase();
      return items.filter(function (i) {
        if (filter !== 'all' && (i.env || []).indexOf(filter) < 0) return false;
        if (q && i.k.toLowerCase().indexOf(q) < 0 && String(i.note || '').toLowerCase().indexOf(q) < 0) return false;
        return true;
      });
    }
    function drawChips() {
      var all = [['all', 'All', items.length]].concat(ENVS.map(function (e) { return [e[0], e[1], items.filter(function (i) { return (i.env || []).indexOf(e[0]) > -1; }).length]; }));
      chips.innerHTML = all.map(function (c) { return '<button class="iv-chip' + (filter === c[0] ? ' on' : '') + '" data-f="' + c[0] + '">' + c[1] + '<i>' + c[2] + '</i></button>'; }).join('');
    }
    function draw() {
      var top = list.scrollTop;
      countEl.textContent = state === 'ok' ? (items.length + (items.length === 1 ? ' variable' : ' variables')) : (state === 'loading' ? 'Loading...' : 'Could not load');
      drawChips();
      if (state === 'loading') { list.innerHTML = '<div class="iv-msg">Loading your variables...</div>'; return; }
      if (state === 'error') { list.innerHTML = '<div class="iv-msg"><b>Could not load</b>' + h(loadErr) + '<br><button data-a="retry">Try again</button></div>'; return; }
      if (!items.length) { list.innerHTML = '<div class="iv-msg"><b>No variables yet</b>Add your first secret, or import a whole .env file from the menu.<br><button data-a="add">+ Add variable</button></div>'; return; }
      var v = visible();
      if (!v.length) { list.innerHTML = '<div class="iv-msg">Nothing matches.</div>'; return; }
      list.innerHTML = v.map(function (i) {
        var sv = shown[i.k];
        var meta = [envText(i.env), i.u ? 'Updated ' + ago(i.u) : ''].filter(Boolean).join(' \u00b7 ');
        return '<div class="iv-row" data-k="' + h(i.k) + '"><div class="iv-main"><div class="iv-name">' + h(i.k) + '</div>' +
          '<div class="iv-val' + (sv ? ' shown' : '') + '">' + (sv ? h(sv.v) : '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022') + '</div>' +
          (i.note ? '<div class="iv-note">' + h(i.note) + '</div>' : '') +
          '<div class="iv-meta">' + h(meta) + '</div></div>' +
          '<div class="iv-acts"><button class="iv-ib" data-a="eye" aria-label="Show or hide">' + (sv ? I_EYE_OFF : I_EYE) + '</button>' +
          '<button class="iv-ib" data-a="copy" aria-label="Copy value">' + I_COPY + '</button>' +
          '<button class="iv-ib" data-a="menu" aria-label="More">' + I_DOTS + '</button></div></div>';
      }).join('');
      list.scrollTop = top;
    }
    function load() {
      state = 'loading'; draw();
      call({ action: 'list', pid: pid }).then(function (r) { items = r.items || []; state = 'ok'; draw(); })
        .catch(function (e) { state = 'error'; loadErr = e.message; draw(); });
    }

    function reveal(k) { return call({ action: 'reveal', pid: pid, k: k }).then(function (r) { return r.value; }); }
    function toggleEye(k) {
      if (shown[k]) { clearTimeout(shown[k].t); delete shown[k]; draw(); return; }
      reveal(k).then(function (v) {
        shown[k] = { v: v, t: setTimeout(function () { delete shown[k]; draw(); }, 15000) };
        draw();
      }).catch(function (e) { toast(e.message, 'error'); });
    }
    function copyVar(k) {
      if (shown[k]) { copyText(shown[k].v); return; }
      reveal(k).then(copyText).catch(function (e) { toast(e.message, 'error'); });
    }

    function openForm(item) {
      var sel = item ? (item.env || []).slice() : ENVS.map(function (e) { return e[0]; });
      var warned = false, busy = false;
      var s = sheet(item ? 'Edit variable' : 'Add variable',
        '<div class="iv-sh-b"><label class="iv-l">NAME</label>' +
        '<input class="iv-in iv-mono ivK" type="text" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="API_KEY">' +
        '<div class="iv-err eK"></div>' +
        '<label class="iv-l">VALUE</label>' +
        '<textarea class="iv-in iv-mono ivV" rows="5" autocomplete="off" spellcheck="false" placeholder="' + (item ? 'Loading current value...' : 'Paste the secret value') + '"></textarea>' +
        '<div class="iv-err eV"></div>' +
        '<div class="iv-warn ivW">Extra space at the start or end of the value. Tap Save again to keep it. <button type="button" class="ivT">Remove spaces</button></div>' +
        '<label class="iv-l">ENVIRONMENTS</label>' + envChips(sel) +
        '<div class="iv-err eE"></div>' +
        '<label class="iv-l">NOTE (OPTIONAL)</label>' +
        '<input class="iv-in ivN" type="text" maxlength="200" autocomplete="off" placeholder="What is this for?">' +
        '<div class="iv-err eG"></div></div>',
        '<div class="iv-sh-f"><button class="iv-btn ivS" type="button">Save</button></div>');
      var kEl = s.q('.ivK'), vEl = s.q('.ivV'), nEl = s.q('.ivN'), wEl = s.q('.ivW'), saveBtn = s.q('.ivS');
      bindEnvs(s, sel);
      if (item) {
        kEl.value = item.k; nEl.value = item.note || '';
        vEl.disabled = true;
        reveal(item.k).then(function (v) { vEl.value = v; vEl.disabled = false; vEl.placeholder = ''; })
          .catch(function () { vEl.disabled = false; vEl.placeholder = 'Could not load it. Leave empty to keep the current value.'; });
      }
      function spaced() { var bad = vEl.value !== vEl.value.trim() && vEl.value !== ''; wEl.style.display = bad ? 'block' : 'none'; if (!bad) warned = false; return bad; }
      kEl.oninput = function () { show(s.q('.eK'), ''); show(s.q('.eG'), ''); };
      vEl.oninput = function () { show(s.q('.eV'), ''); show(s.q('.eG'), ''); spaced(); };
      s.q('.ivT').onclick = function () { vEl.value = vEl.value.trim(); spaced(); };
      saveBtn.onclick = function () {
        if (busy) return;
        var k = kEl.value.trim(), ok = true;
        if (!NAME_RE.test(k)) { show(s.q('.eK'), 'Use letters, numbers and _ only. Do not start with a number.'); ok = false; }
        if (!item && !vEl.value) { show(s.q('.eV'), 'Add a value.'); ok = false; }
        if (!sel.length) { show(s.q('.eE'), 'Pick at least one environment.'); ok = false; } else show(s.q('.eE'), '');
        if (!ok) return;
        if (spaced() && !warned) { warned = true; return; }
        busy = true; saveBtn.disabled = true; saveBtn.textContent = 'Saving...';
        call({ action: 'save', pid: pid, k: k, oldK: item ? item.k : undefined, value: vEl.value, env: sel, note: nEl.value.trim() }).then(function (r) {
          delete shown[k]; if (item) delete shown[item.k];
          toast((r.result === 'updated' ? 'Updated ' : 'Added ') + k, 'success');
          s.close(); load();
        }).catch(function (e) {
          busy = false; saveBtn.disabled = false; saveBtn.textContent = 'Save';
          var m = e.message || 'Could not save';
          show(/already exists/.test(m) ? s.q('.eK') : s.q('.eG'), m);
        });
      };
    }

    function openImport() {
      var sel = ENVS.map(function (e) { return e[0]; }), busy = false;
      var s = sheet('Import .env',
        '<div class="iv-sh-b"><label class="iv-l">PASTE YOUR .ENV FILE</label>' +
        '<textarea class="iv-in iv-mono ivT2" rows="9" autocomplete="off" spellcheck="false" placeholder="API_KEY=abc123&#10;DB_URL=postgres://..."></textarea>' +
        '<label class="iv-l">ENVIRONMENTS</label>' + envChips(sel) +
        '<label class="iv-chk"><input type="checkbox" class="ivO"> Replace variables that already exist</label>' +
        '<div class="iv-err eG"></div></div>',
        '<div class="iv-sh-f"><button class="iv-btn ivS" type="button">Import</button></div>');
      bindEnvs(s, sel);
      var btn = s.q('.ivS');
      btn.onclick = function () {
        if (busy) return;
        var txt = s.q('.ivT2').value;
        if (!txt.trim()) { show(s.q('.eG'), 'Paste your .env text first.'); return; }
        if (!sel.length) { show(s.q('.eG'), 'Pick at least one environment.'); return; }
        busy = true; btn.disabled = true; btn.textContent = 'Importing...';
        call({ action: 'import', pid: pid, text: txt, env: sel, overwrite: s.q('.ivO').checked }).then(function (r) {
          toast('Added ' + r.added + ', updated ' + r.updated + ', skipped ' + r.skipped, 'success');
          hideAll(); s.close(); load();
        }).catch(function (e) {
          busy = false; btn.disabled = false; btn.textContent = 'Import'; show(s.q('.eG'), e.message);
        });
      };
    }

    function confirmDelete(item) {
      var s = sheet('Delete variable', '<div class="iv-txt">Delete <b style="font-family:' + MONO + '">' + h(item.k) + '</b>? This cannot be undone.</div>',
        '<div class="iv-sh-f"><button class="iv-btn ghost ivC" type="button">Cancel</button><button class="iv-btn red ivD" type="button">Delete</button></div>');
      s.q('.ivC').onclick = s.close;
      s.q('.ivD').onclick = function () {
        var b = s.q('.ivD'); b.disabled = true; b.textContent = 'Deleting...';
        call({ action: 'delete', pid: pid, k: item.k }).then(function () {
          delete shown[item.k]; toast('Deleted ' + item.k, 'success'); s.close(); load();
        }).catch(function (e) { b.disabled = false; b.textContent = 'Delete'; toast(e.message, 'error'); });
      };
    }

    function actions(title, acts) {
      var s = sheet(title, '<div style="padding-bottom:6px">' + acts.map(function (a, i) { return '<button class="iv-act' + (a.red ? ' red' : '') + '" data-i="' + i + '" type="button">' + h(a.label) + '</button>'; }).join('') + '</div>');
      s.qa('.iv-act').forEach(function (b) { b.onclick = function () { s.close(); acts[+b.getAttribute('data-i')].fn(); }; });
    }

    root.querySelector('.iv-back').onclick = function () { nav(function () { hideAll(); root.remove(); }); };
    root.querySelector('.iv-add').onclick = function () { openForm(null); };
    root.querySelector('.iv-more').onclick = function () {
      var envName = filter === 'all' ? 'all environments' : (ENVS.filter(function (e) { return e[0] === filter; })[0] || [])[1];
      actions('More', [
        { label: 'Import .env file', fn: openImport },
        { label: 'Copy as .env (' + envName + ')', fn: function () {
          call({ action: 'export', pid: pid, env: filter === 'all' ? '' : filter }).then(function (r) {
            if (!r.count) { toast('Nothing to copy', 'error'); return; }
            copyText(r.text);
          }).catch(function (e) { toast(e.message, 'error'); });
        } }
      ]);
    };
    root.querySelector('.iv-search').oninput = function (e) { query = e.target.value; draw(); };
    chips.onclick = function (e) {
      var b = e.target.closest('[data-f]');
      if (!b) return;
      filter = b.getAttribute('data-f'); draw();
    };
    list.onclick = function (e) {
      var b = e.target.closest('[data-a]');
      if (!b) return;
      var a = b.getAttribute('data-a');
      if (a === 'retry') { load(); return; }
      if (a === 'add') { openForm(null); return; }
      var row = b.closest('[data-k]');
      var k = row && row.getAttribute('data-k');
      var item = items.filter(function (i) { return i.k === k; })[0];
      if (!item) return;
      if (a === 'eye') toggleEye(k);
      else if (a === 'copy') copyVar(k);
      else if (a === 'menu') actions(k, [{ label: 'Edit', fn: function () { openForm(item); } }, { label: 'Delete', red: true, fn: function () { confirmDelete(item); } }]);
    };
    load();
  }

  window.mbInvNext = function (proj) { openVars(proj); };
})();