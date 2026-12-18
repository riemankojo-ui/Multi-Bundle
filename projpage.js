/* Multi Bundle - Project page: tap a project card to open a clean page with actions, settings and a safe delete. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var view = $('projectDetailView'), cards = $('projectCards');
  if (!view || window.__mbProjPage) return;
  window.__mbProjPage = true;

  function toast(m, t) { if (window.showToast) window.showToast(m, t); }
  function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ico(d, col) { return '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="' + (col || 'currentColor') + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; }
  function nm(p) { return String(p).split('/').pop(); }
  function fx(p) { return (String(p).split('.').pop() || '').toLowerCase(); }
  function fs(n) { n = n || 0; return n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; }

  var st = document.createElement('style');
  st.textContent = '.pp-back{display:flex;align-items:center;justify-content:center;width:34px;height:34px;margin:-6px 0 0 -8px;padding:0;background:transparent;border:0;cursor:pointer}.pp-top{display:flex;align-items:center;gap:12px;margin-top:6px}.pp-name{font-size:18px;font-weight:600;color:#d4d5db;overflow-wrap:anywhere;margin:0}.pp-sub{font-size:13px;color:#8f919b;overflow-wrap:anywhere;margin-top:2px}.pp-chips{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}.pp-chip{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border:1px solid #2a2b32;border-radius:999px;background:#101115;color:#cfd0d8;font-size:12px;font-weight:600}.pp-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pp-btn{padding:13px 10px;border-radius:10px;border:1px solid #2e2f37;background:transparent;color:#e6e6e8;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer}.pp-btn.main{background:#ededed;color:#0a0a0a;border-color:#ededed}.pp-row{display:flex;align-items:center;gap:10px;padding:16px;border-bottom:1px solid #2a2b32}.pp-row:last-child{border-bottom:0}.vx-head.ps-head{border-bottom:1px solid #2a2b32}.pp-k{width:84px;flex:none;font-size:12px;color:#8f919b}.pp-v{flex:1;min-width:0;font-size:14px;color:#fff;overflow-wrap:anywhere}.pp-mini{flex:none;padding:7px 12px;border-radius:8px;border:1px solid #2e2f37;background:#1c1d22;color:#e6e6e8;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer}.pp-danger{border-color:#4a1d22!important}.pp-ic{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;padding:0}.pp-in{width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid #2e2f37;background:#0f1013;color:#fff;font-family:inherit;font-size:14px;margin:12px 0}.pp-del{width:100%;padding:13px;border-radius:10px;border:0;background:#f01424;color:#fff;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer}.pp-del:disabled{opacity:.35}';
  document.head.appendChild(st);

  function copy(text) {
    function fallback() {
      try { var t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); toast('Copied', 'success'); }
      catch (e) { toast('Could not copy', 'error'); }
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(function () { toast('Copied', 'success'); }, fallback); return; }
    } catch (e) {}
    fallback();
  }
  function norm(s) { return String(s || '').trim().replace(/\/+$/, '').replace(/\.git$/i, '').replace(/^https?:\/\/(www\.)?github\.com\//i, '').toLowerCase(); }
  function match(p, v) { return p.githubRepo ? norm(v) === p.githubRepo.toLowerCase() : String(v || '').trim() === (p.name || ''); }

  function row(k, v, btns) { return '<div class="pp-row"><div class="pp-k">' + k + '</div><div class="pp-v">' + v + '</div>' + (btns || '') + '</div>'; }
  function mini(act, label) { return '<button class="pp-mini" data-pp="' + act + '">' + label + '</button>'; }
  function miniIc(act, title, d) { return '<button class="pp-mini pp-ic" data-pp="' + act + '" title="' + title + '" aria-label="' + title + '">' + ico(d) + '</button>'; }

  async function removeLocal(id) {
    await dbDeleteProject(id);
    try { await __flushProjects(); } catch (e) {}
    if (currentProjectId === id) {
      currentProjectId = null; files = []; setCurrentProjectName('No project loaded');
      try { localStorage.removeItem('mb_active_project'); } catch (e) {}
    }
    await renderProjectCards();
    if (typeof render === 'function') render();
  }
  async function removeAll(p, btn, input) {
    var old = btn.textContent;
    btn.disabled = true; btn.textContent = 'Deleting...';
    function undo() { btn.textContent = old; btn.disabled = !match(p, input.value); }
    if (p.githubRepo) {
      var t = window.getToken ? window.getToken() : '';
      if (!t) { toast('Connect with GitHub first, then try again', 'error'); undo(); return; }
      var r;
      try { r = await fetch('https://api.github.com/repos/' + p.githubRepo, { method: 'DELETE', headers: { Authorization: 'Bearer ' + t, Accept: 'application/vnd.github+json' } }); }
      catch (e) { toast('No connection. Nothing was deleted.', 'error'); undo(); return; }
      if (r.status !== 204) {
        var msg = ''; try { msg = (await r.json()).message || ''; } catch (e) {}
        var hint = (r.status === 403 || r.status === 404) ? ' GitHub may need the delete permission: sign out in the GitHub tab, then tap Connect with GitHub again and allow it.' : '';
        if (window.showInfo) window.showInfo('GitHub did not delete it', 'GitHub said: ' + (msg || ('error ' + r.status)) + '. Nothing was deleted.' + hint);
        else toast('GitHub did not delete it', 'error');
        undo(); return;
      }
    }
    await removeLocal(p.id);
    toast('Project deleted', 'success');
    if (typeof showProjectsList === 'function') showProjectsList();
  }

  var vst = document.createElement('style');
  vst.textContent = '.vx-card{border-radius:0!important;border:2px solid #3a3c46!important;padding:0!important;overflow:hidden}.vx-head{padding:14px 16px;border-bottom:4px solid #2e2f37}.vx-row{display:flex;align-items:center;gap:10px;padding:16px}.vx-k{flex:1;min-width:0}.vx-k b{display:block;font-size:14px;color:#fff}.vx-k small{display:block;font-size:12px;color:#8f919b;margin-top:2px}.vx-btn{flex:none;padding:9px 18px;border-radius:0;border:2px solid #3a3c46;background:#1c1d22;color:#fff;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer}.vx-btn.on{background:#ededed;color:#0a0a0a;border-color:#ededed}.vx-panel{border-top:4px solid #2e2f37;padding:16px;background:#0b0c0f}.vx-panel[hidden]{display:none}.vx-lab{display:block;font-size:10px;font-weight:800;letter-spacing:1px;color:#8f919b;text-transform:uppercase;margin:12px 0 5px}.vx-in{width:100%;box-sizing:border-box;padding:12px;border-radius:0;border:2px solid #2e2f37;background:#0f1013;color:#fff;font-family:inherit;font-size:14px}.vx-chk{display:flex;align-items:center;gap:10px;margin-top:14px;font-size:13px;color:#cfd0d8}.vx-acts{display:flex;gap:8px;margin-top:16px}.vx-acts .vx-btn{flex:1}.vx-note{font-size:12px;color:#8f919b;line-height:1.5;margin:0}.vx-names{font-size:12px;color:#8f919b;margin-top:12px;overflow-wrap:anywhere}';
  document.head.appendChild(vst);
  var ast = document.createElement('style'); ast.textContent = '.pp-apk{flex:none;display:block;box-sizing:border-box;max-width:58%;padding:0;border-radius:0;border:0;background:transparent;color:#c9cbd3;font-family:system-ui,sans-serif;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}.pp-apk[hidden]{display:none}.pp-apkh{display:flex;align-items:center;gap:6px;font-size:14px;font-weight:600;line-height:1.2}.pp-apk .pp-wf{margin-top:1px;padding-top:0;border-top:0}.pp-apk .pp-wfr{padding:0}.pp-apk .pp-wfn{color:#fff;text-decoration:underline;text-decoration-color:#fff;text-underline-offset:3px;transition:color .25s ease,text-decoration-color .25s ease}.pp-apk:active .pp-wfn,.pp-apk.pp-tap .pp-wfn{color:#3b82f6!important;text-decoration-color:#3b82f6}.pp-apk,.pp-mini,.pp-btn,.pp-del,.vx-btn{transition:transform .14s ease,opacity .14s ease,background .14s ease}.pp-apk:active,.pp-mini:active,.pp-btn:active,.pp-del:active,.vx-btn:active{transform:scale(.96)}'; document.head.appendChild(ast);

  function ppWfInner() {
    var wf = []; try { wf = files.filter(isApkWf); } catch (e) {}
    if (!wf.length) return '';
    return wf.map(function (f) {
      var has = typeof f.text === 'string', r = null;
      try { r = has ? wfLint(f.text) : null; } catch (e) {}
      var col = (r || window.__apkRunBad) ? '#ff4d5a' : (has ? '#2fd27a' : '#6c6e78');
      var s = '<div class="pp-wfr"><span class="pp-wfd" style="background:' + col + '"></span><span class="pp-wfn"' + (r ? ' style="color:#ff8a93"' : '') + '>' + h(f.path.split('/').pop()) + '</span></div>';
      if (r) s += '<div class="pp-wfe">Line ' + r.line + ': ' + h(r.msg) + '</div><div class="pp-wfc">' + h(r.text) + '</div>';
      return s;
    }).join('');
  }
  var wst = document.createElement('style'); wst.textContent = '.pp-wf{margin-top:14px;padding-top:12px;border-top:1px solid #2a2b32}.pp-wf:empty{display:none}.pp-wfr{display:flex;align-items:center;gap:8px;padding:3px 0}.pp-wfd{width:7px;height:7px;border-radius:50%;flex:none}.pp-wfn{font-size:12px;color:#c9cbd3;overflow-wrap:anywhere}.pp-wfe{font-size:12px;color:#ff8a93;margin:3px 0 0 15px}.pp-wfc{font-size:12px;margin:3px 0 0 15px;padding:4px 8px;background:#2a0f13;color:#ffb3b9;font-family:ui-monospace,Menlo,monospace;overflow-wrap:anywhere}'; document.head.appendChild(wst);
  var VT = 'mb_vercel_token';
  function vTok() { try { return localStorage.getItem(VT) || ''; } catch (e) { return ''; } }
  
  // Detect if the URL has the tokens from the redirect
  var urlParams = new URLSearchParams(window.location.search); if (window.location.search) { setTimeout(function () { alert('Returned with: ' + Array.from(urlParams.keys()).join(', ') + (urlParams.get('vercel_error') ? ' = ' + urlParams.get('vercel_error') : '')); }, 2000); }
  if (urlParams.has('vercel_tokens')) { var vxTry = 0, vxIv = setInterval(function () { if (!firebase.auth().currentUser && ++vxTry < 40) { return; } clearInterval(vxIv); vxSave(); }, 500); }  function vxSave() {
    try {
      var tokenData = JSON.parse(urlParams.get('vercel_tokens'));
      var cu = firebase.auth().currentUser; alert('Vercel save: ' + (cu ? 'signed in, saving now' : 'NOT signed in'));
      if (cu) {
        // Save to Firestore securely
        ({ set: function (d) { return cu.getIdToken().then(function (t) { return fetch('/api/vercel-save', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ access: d.accessToken, refresh: d.refreshToken, team: d.teamId }) }); }).then(function (r) { if (!r.ok) { return r.json().then(function (j) { throw new Error(j.error || ('Error ' + r.status)); }); } }); } }).set({
          accessToken: tokenData.access,
          refreshToken: tokenData.refresh,
          teamId: tokenData.team || null,
          connectedAt: Date.now()
        }, { merge: true }).catch(function (e) { alert('Vercel save failed: ' + (e && e.message)); throw e; }).then(function() {
          alert('Vercel saved OK'); if (window.showToast) window.showToast('Vercel connected successfully!', 'success');
          window.history.replaceState({}, document.title, window.location.pathname);
          try { localStorage.setItem(VT, 'connected'); } catch(e) {}
          if (typeof openProjectDetail === 'function' && currentProjectId) openProjectDetail(currentProjectId);
        });
      }
    } catch(e) { console.error(e); }
  }

  function vSync() {
    var cu = null; try { cu = firebase.auth().currentUser; } catch (e) {}
    if (!cu) return;
    var was = !!vTok() && !!vProf();
    vSave({ action: 'status' }).then(function (r) {
      if (!r || !r.connected) return;
      try {
        localStorage.setItem(VT, 'connected');
        if (r.profile) { var o = r.profile; o.uid = cu.uid; localStorage.setItem('mb_vercel_prof', JSON.stringify(o)); }
      } catch (e) {}
      if (!was) { try { if (typeof openProjectDetail === 'function' && currentProjectId) openProjectDetail(currentProjectId); } catch (e) {} }
    }).catch(function () {});
  }
  try { firebase.auth().onAuthStateChanged(function (u) { if (u) vSync(); }); } catch (e) {}

  function vProf() { try { var o = JSON.parse(localStorage.getItem('mb_vercel_prof') || 'null'); var cu = firebase.auth().currentUser; if (o && cu && o.uid === cu.uid) return o; } catch (e) {} return null; }

  function vAvatar(o, size) {
    var ini = h((o.name || o.username || '?').charAt(0).toUpperCase());
    return '<div style="width:' + size + 'px;height:' + size + 'px;border-radius:50%;background:#2a2c34;color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center;overflow:hidden;flex:none;position:relative"><span>' + ini + '</span>' + (o.avatar ? '<img src="' + h(o.avatar) + '" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" onerror="this.remove()">' : '') + '</div>';
  }

  function vSave(body) {
    var cu = null; try { cu = firebase.auth().currentUser; } catch (e) {}
    if (!cu) return Promise.reject(new Error('Sign in to Multi Bundle first'));
    return cu.getIdToken().then(function (t) {
      return fetch('/api/vercel-save', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(body) });
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || ('Error ' + r.status)); return j; }); });
  }

  function openVercelToken(p) {
    var spin = '<span style="display:inline-block;width:16px;height:16px;border:2px solid #999;border-top-color:#000;border-radius:50%;animation:mb-spin .8s linear infinite"></span>';
    var ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:10003;background:#15161a;display:flex;flex-direction:column;font-family:system-ui,sans-serif;color:#fff;padding:calc(env(safe-area-inset-top, 0px) + 10px) 0 calc(env(safe-area-inset-bottom, 0px) + 10px);';
    ov.innerHTML = ''; if (window.__mbT0) { ov.style.display = 'none'; setTimeout(function () { if (ov.style.display === 'none') { ov.style.display = 'flex'; window.__mbT0 = 0; if (window.mbBar) window.mbBar.done(); } }, 5000); }
    document.body.appendChild(ov);

    function close() { ov.remove(); try { if (window.openProjectDetail) window.openProjectDetail(p.id); } catch (e) {} }

    function draw() {
      var pr = vProf();
      var body = '<div style="display:flex;align-items:center;padding:0 16px 12px;border-bottom:2px solid #2a2c34"><b style="flex:1;font-size:16px">Connect with token</b><button id="vtBack" style="background:transparent;border:0;color:#8f919b;font-weight:700;font-size:14px;padding:10px 0 10px 10px;cursor:pointer">Back</button></div><div style="flex:1;overflow-y:auto;padding:20px 16px">';
      if (pr) body += '<div style="display:flex;align-items:center;gap:14px;margin-bottom:20px">' + vAvatar(pr, 64) + '<div><b style="font-size:17px">' + h(pr.name || pr.username) + '</b><div style="color:#8f919b;font-size:13px;margin-top:2px">@' + h(pr.username) + ' - Connected</div></div></div>';
      body += '<div style="color:#8f919b;font-size:13px;line-height:1.6;margin-bottom:12px">In Vercel open Account Settings, then Tokens, then Create Token. Pick your account as the scope and no expiration, then paste the token here.</div>' +
        '<input id="vtInput" type="password" autocomplete="off" placeholder="' + (pr ? 'Token saved on your account. Paste a new one to replace it' : 'Paste your Vercel token') + '" style="width:100%;box-sizing:border-box;background:#1c1d22;border:1px solid #303139;color:#fff;border-radius:8px;padding:14px;font-size:14px;font-family:inherit;outline:none">' +
        '<button id="vtSave" style="width:100%;margin-top:14px;background:#ededed;color:#0a0a0a;border:0;border-radius:8px;padding:14px;font-weight:800;font-size:14px;cursor:pointer">Save</button>';
      if (pr) body += '<button id="vtClear" style="width:100%;margin-top:12px;background:transparent;color:#ff6b75;border:1px solid #3a2226;border-radius:8px;padding:14px;font-weight:700;font-size:14px;cursor:pointer">Clear token</button>';
      body += '</div>';
      ov.innerHTML = body;
      $('vtBack').onclick = close;
      $('vtSave').onclick = function () {
        var tk = $('vtInput').value.trim();
        if (!tk) { toast('Paste your token first', 'error'); return; }
        var btn = this; btn.innerHTML = spin;
        vSave({ action: 'token', access: tk }).then(function (r) {
          var o = r.profile || {}; o.uid = firebase.auth().currentUser.uid;
          try { localStorage.setItem('mb_vercel_prof', JSON.stringify(o)); localStorage.setItem(VT, 'connected'); localStorage.removeItem('mb_vercel_team'); } catch (e) {}
          toast('Vercel connected', 'success'); draw();
        }).catch(function (e) { toast(e.message, 'error'); btn.textContent = 'Save'; });
      };
      if ($('vtClear')) $('vtClear').onclick = function () {
        vSave({ action: 'clear' }).then(function () {
          try { localStorage.removeItem('mb_vercel_prof'); localStorage.removeItem(VT); } catch (e) {}
          toast('Token cleared', 'success'); draw();
        }).catch(function (e) { toast(e.message, 'error'); });
      };
    }
    setTimeout(draw, 450);
  }

  function vProj(p) {
    try { var s = localStorage.getItem('mb_vercel_proj_' + p.id); if (s) return s; } catch (e) {}
    return p.githubRepo ? p.githubRepo.split('/')[1] : (p.name || '');
  }
  
  function vCall(body) {
    var cu = null; try { cu = firebase.auth().currentUser; } catch (e) {}
    if (!cu) return Promise.reject(new Error('Sign in to Multi Bundle first'));
    return cu.getIdToken().then(function (t) {
      return fetch('/api/vercel-env', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(body) });
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || ('Error ' + r.status)); return j; }); });
  }
  
  function mkGh(path, method, body) {
    return fetch('https://api.github.com' + path, { method: method || 'GET', headers: { Authorization: 'Bearer ' + getToken(), Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }).then(function (r) { return r.json().then(function (j) { return { status: r.status, data: j }; }); });
  }
  function mkRepo(name) {
    return mkGh('/user/repos', 'POST', { name: name, private: true, auto_init: false, description: 'APK builds' }).then(function (r) {
      if (r.status !== 422) return r;
      return mkGh('/user').then(function (u) { return mkGh('/repos/' + u.data.login + '/' + name); });
    }).then(function (r) { if (!r.data.full_name) throw new Error(r.data.message || 'Could not create the repo'); return r.data.full_name; });
  }
  function mkAuth(path, method, body) {
    return firebase.auth().currentUser.getIdToken().then(function (t) {
      return fetch(path, { method: method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: body ? JSON.stringify(body) : undefined });
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || ('Error ' + r.status)); return j; }); });
  }
  async function mkKey(repo) {
    var all = await mkAuth('/api/keys', 'GET');
    for (var i = 0; i < all.keys.length; i++) {
      var k = all.keys[i];
      if (k.name === 'DropKit builds' && (k.repos || []).indexOf(repo) > -1) await mkAuth('/api/keys', 'DELETE', { key: k.key });
    }
    return mkAuth('/api/keys', 'POST', { name: 'DropKit builds', description: 'Builds APKs in ' + repo, permissions: { publish: true, workflow: true }, repos: [repo] });
  }
  async function mkVercel(p, nk, repo) {
    var pj = vProj(p);
    await vCall({ action: 'add', project: pj, key: 'MB_API_KEY', value: nk.key });
    await vCall({ action: 'add', project: pj, key: 'MB_API_SECRET', value: nk.secret, sensitive: true });
    await vCall({ action: 'add', project: pj, key: 'MB_BUILD_REPO', value: repo });
    try { await vCall({ action: 'redeploy', project: pj }); } catch (e) {}
  }
  async function makeTokens(p) {
    var btn = $('vxMk');
    if (!getToken()) { toast('Connect GitHub in Multi Bundle first', 'error'); return; }
    var name = await window.showPrompt('Name for the build repo', 'dropkit-apks', { confirmText: 'Create' });
    if (name == null) return;
    name = name.trim();
    if (!/^[\w.-]+$/.test(name)) { toast('Use letters, numbers, - . _ only', 'error'); return; }
    if (btn) { btn.disabled = true; btn.textContent = 'Working...'; }
    try {
      var repo = await mkRepo(name);
      var nk = await mkKey(repo);
      var txt = 'MB_API_KEY=' + nk.key + '\nMB_API_SECRET=' + nk.secret + '\nMB_BUILD_REPO=' + repo;
      await mkAuth('/api/vercel-env?inv=1', 'POST', { action: 'import', pid: String(p.id), overwrite: true, text: txt });
      var vm = '';
      if (vTok() || vProf()) { try { await mkVercel(p, nk, repo); vm = ' and Vercel'; } catch (e) { toast('Vercel was not updated: ' + e.message, 'error'); } }
      toast('Created ' + repo + ', saved 3 variables in Multi Bundle' + vm, 'success');
    } catch (e) { toast(String((e && e.message) || e), 'error'); }
    if (btn) { btn.disabled = false; btn.textContent = 'Create'; }
  }
  async function makeTokensOld(p) {
    var btn = $('vxMk');
    if (!getToken()) { toast('Connect GitHub in Multi Bundle first', 'error'); return; }
    var name = await window.showPrompt('Name for the build repo', 'dropkit-apks', { confirmText: 'Create' });
    if (name == null) return;
    name = name.trim();
    if (!/^[\w.-]+$/.test(name)) { toast('Use only letters, numbers, dashes, dots and underscores', 'error'); return; }
    if (btn) { btn.disabled = true; btn.textContent = 'Working...'; }
    try {
      var repo = await mkRepo(name);
      var nk = await mkKey(repo);
      var pj = vProj(p);
      await vCall({ action: 'add', project: pj, key: 'MB_API_KEY', value: nk.key });
      await vCall({ action: 'add', project: pj, key: 'MB_API_SECRET', value: nk.secret, sensitive: true });
      await vCall({ action: 'add', project: pj, key: 'MB_BUILD_REPO', value: repo });
      try { await vCall({ action: 'redeploy', project: pj }); } catch (e) {}
      toast('Created ' + repo + ' and saved 3 variables in Vercel', 'success');
    } catch (e) { toast(String((e && e.message) || e), 'error'); }
    if (btn) { btn.disabled = false; btn.textContent = 'Create'; }
  }
  function tokensCard() {
    return '<section class="card vx-card" style="padding:22px 18px"><div class="vx-head"><label class="eyebrow">BUILD TOKENS</label></div>' +
      '<div class="vx-row"><div class="vx-k"><b>Create tokens</b><small>Make a private build repo and its key, saved in Multi Bundle (and Vercel if connected)</small></div><button id="vxMk" class="vx-btn">Create</button></div></section>';
  }
  function vercelCard(p) {
    var pr = vProf(), has = !!vTok();
    var head = '<div class="vx-head"><label class="eyebrow">VERCEL</label></div>';
    var openRow = '<div class="vx-row"><div class="vx-k"><b>Environment variables</b><small>Manage secrets for your Vercel project</small></div><button id="vxOpen" class="vx-btn">Open</button></div>';
    var oldTokensRow =
      '<div class="vx-row"><div class="vx-k"><b>Create tokens</b><small>Make a private build repo and its key, then save them as variables</small></div><button id="vxMk" class="vx-btn">Create</button></div>';
    if (pr) {
      return '<section class="card vx-card" id="vxCard" style="padding:22px 18px">' + head +
        '<div id="vxProf" style="display:flex;align-items:center;gap:10px;margin:12px 0 14px;padding:0 14px;cursor:pointer">' + vAvatar(pr, 40) +
        '<div style="min-width:0;flex:1"><b style="font-size:13px;display:block;overflow-wrap:anywhere">' + h(pr.name || pr.username) + '</b><small style="color:#8f919b;font-size:11px">@' + h(pr.username) + ' - Connected with token</small></div></div>' +
        openRow +
        '<div style="font-size:11px;line-height:1.5;color:#8f919b;margin-top:12px;padding:0 14px 4px">Tap your profile to change or clear the token.</div>' +
        '</section>';
    }
    var top = has ? openRow : '<div class="vx-row"><div class="vx-k"><b>Connect to Vercel</b><small>Authorize Multi Bundle to manage your env vars</small></div><button id="vxConnect" class="vx-btn on">Connect</button></div>';
    var note = '<div style="font-size:12px;line-height:1.5;color:#8f919b;margin:14px 0">Variables you added yourself in Vercel cannot show here unless they were created in Multi Bundle. Connect with a token to see all of them.</div>';
    return '<section class="card vx-card" id="vxCard" style="padding:22px 18px">' + head + top + note +
      '<div class="vx-row"><div class="vx-k"><b>Connect with token</b><small>Use a Vercel token to see all your variables</small></div><button id="vxToken" class="vx-btn on">Connect</button></div>' +
      '</section>';
  }

  function vercelCardOld(p) {
    var has = !!vTok();
    if (!has) {
      return '<section class="card vx-card" id="vxCard">' +
        '<div class="vx-head"><label class="eyebrow">VERCEL</label></div>' +
        '<div class="vx-row"><div class="vx-k"><b>Connect to Vercel</b><small>Authorize Multi Bundle to manage your env vars</small></div><button id="vxConnect" class="vx-btn on">Connect</button></div>' +
        '</section>';
    }
    return '<section class="card vx-card" id="vxCard">' +
      '<div class="vx-head"><label class="eyebrow">VERCEL</label></div>' +
      '<div class="vx-row"><div class="vx-k"><b>Environment variables</b><small>Manage secrets for your Vercel project</small></div><button id="vxOpen" class="vx-btn">Open</button></div>' +
      '</section>';
  }
  
  function bindVercel(p) {
    var pf = $('vxProf'); if (pf) pf.onclick = function () { openVercelToken(p); };
    var tb = $('vxToken'); if (tb) tb.onclick = function () { openVercelToken(p); };
    var mk = $('vxMk'); if (mk) mk.onclick = function () { makeTokens(p); };
    bindVercelOld(p);
  }

  function bindVercelOld(p) {
    var connectBtn = $('vxConnect');
    if (connectBtn) {
      connectBtn.onclick = function() { 
        connectBtn.textContent = '...';
        fetch('/api/vercel-callback?mode=auth')
          .then(function(r) { return r.json(); })
          .then(function(data) { window.location.href = data.url; })
          .catch(function() { toast('Connection failed', 'error'); connectBtn.textContent = 'Connect'; });
      };
      return;
    }
    var open = $('vxOpen'); 
    if (!open) return;
    open.onclick = function () { if (window.mbHold) window.mbHold(); openVercelManager(p); };
  }

  function openVercelManager(p) {
    var saved = ''; try { saved = localStorage.getItem('mb_vercel_proj_' + p.id) || ''; } catch (e) {}
    if (saved) { return openVercelManager2(p); }
    vCall({ action: 'find', project: p.githubRepo ? p.githubRepo.split('/')[1] : String(p.name || '').trim().replace(/\s+/g, '-') }).then(function (r) {
      if (r && r.name) { try { localStorage.setItem('mb_vercel_proj_' + p.id, r.name); } catch (e) {} }
      openVercelManager2(p);
    }).catch(function () { openVercelManager2(p); });
  }

  function openVercelManager2(p) {
    var proj = vProj(p); try { if (!localStorage.getItem('mb_vercel_proj_' + p.id)) { var vn = prompt('Vercel project name (as shown in your Vercel dashboard):', 'multibundle'); if (vn) { localStorage.setItem('mb_vercel_proj_' + p.id, vn.trim()); proj = vn.trim(); } } } catch (e) {}
    document.querySelectorAll('.vx-ov').forEach(function (x) { x.remove(); });
    var team = '';
    try { team = localStorage.getItem('mb_vercel_team') || ''; } catch (e) {}

    var ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:10003;background:#15161a;display:flex;flex-direction:column;font-family:system-ui,sans-serif;color:#fff;padding:calc(env(safe-area-inset-top, 0px) + 10px) 0 calc(env(safe-area-inset-bottom, 0px) + 10px);';
    ov.innerHTML = ''; if (window.__mbT0) { ov.style.display = 'none'; setTimeout(function () { if (ov.style.display === 'none') { ov.style.display = 'flex'; window.__mbT0 = 0; if (window.mbBar) window.mbBar.done(); } }, 5000); }
    document.body.appendChild(ov);

    ov.className = 'vx-ov';
    vCall({ action: 'list', teamId: team, project: proj }).then(function(res) {
      var envs = res.envs || [];
      var html = 
        '<div style="display:flex;gap:8px;padding:0 16px 12px;align-items:center;border-bottom:2px solid #2a2c34">' +
          '<div style="flex:1;position:relative;display:flex;align-items:center">' +
            '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#8f919b" stroke-width="2" stroke-linecap="round" style="position:absolute;left:12px"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input id="vxSearch" type="text" placeholder="Search variables..." style="width:100%;background:#1c1d22;border:1px solid #303139;color:#fff;border-radius:8px;padding:10px 10px 10px 38px;font-size:14px;font-family:inherit;outline:none">' +
          '</div>' +
          '<button id="vxAddNew" style="background:#ededed;color:#0a0a0a;border:0;border-radius:8px;padding:10px 14px;font-weight:800;font-size:13px;cursor:pointer">+ Add</button>' +
          '<button id="vxClose" style="background:transparent;border:0;color:#8f919b;font-weight:700;font-size:14px;cursor:pointer;padding:10px 0 10px 10px">Close</button>' +
        '</div>' +
        '<div style="flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch"><div id="vxList" style="margin:16px 16px 40px;border:1px solid #303139;border-radius:4px;background:#0b0c0f"></div></div>';

      ov.innerHTML = html; var __rv = function () { ov.style.display = 'flex'; var c = $('vxClose'); if (c) c.onclick = function () { if (window.mbNavGo) window.mbNavGo(function () { ov.remove(); }); else ov.remove(); }; }; if (window.mbRelease) window.mbRelease(__rv); else __rv();
      $('vxClose').onclick = function() { ov.remove(); };
      
      $('vxAddNew').onclick = function() { vxAddSheet(); return;
        var k = prompt('Variable Name (e.g., API_KEY):');
        if (!k) return;
        var v = prompt('Variable Value:');
        if (v === null) return;
        vCall({ action: 'add', teamId: team, project: proj, key: k, value: v, sensitive: true }).then(function() {
          toast('Added ' + k, 'success');
          ov.remove();
          openVercelManager(p);
        }).catch(function(e) { toast(e.message, 'error'); });
      };

      function renderList(filter) {
        var listEl = $('vxList');
        var filtered = envs.filter(function(e) { return e.key.toLowerCase().indexOf(filter.toLowerCase()) > -1; });
        if (!filtered.length) {
          listEl.innerHTML = '<div style="padding:30px;text-align:center;color:#8f919b;font-size:14px">No variables found.</div>';
          return;
        }
        listEl.innerHTML = filtered.map(function(e, i) {
          var border = i === 0 ? '0' : '1px solid #303139';
          return '<div style="display:flex;align-items:center;gap:12px;padding:14px 16px;border-top:'+border+'">' +
            '<div style="flex:1;min-width:0">' +
              '<div style="font-weight:700;font-size:14px;color:#fff;overflow-wrap:anywhere">' + h(e.key) + '</div>' +
              '<div style="font-size:12px;color:#8f919b;margin-top:2px">' + (e.type === 'sensitive' ? 'Hidden value' : h(e.value)) + '</div>' +
            '</div>' +
            '<button data-k="'+h(e.key)+'" data-id="'+h(e.id)+'" data-t="'+h(e.type)+'" style="flex:none;background:transparent;border:0;padding:6px;cursor:pointer;color:#5b8def">' +
              '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>' +
            '</button>' +
          '</div>';
        }).join('');

        listEl.querySelectorAll('button[data-k]').forEach(function(btn) {
          btn.onclick = function() {
            var k = btn.getAttribute('data-k');
            var id = btn.getAttribute('data-id');
            var v = prompt('New value for ' + k + ':', '');
            if (v === null) return;
            vCall({ action: 'edit', teamId: team, project: proj, key: k, value: v, sensitive: true, envId: id }).then(function() {
              toast('Updated ' + k, 'success');
              ov.remove();
              openVercelManager(p);
            }).catch(function(e) { toast(e.message, 'error'); });
          };
        });
      }
      function vxAddSheet() {
        var saved = false;
        var bk = document.createElement('div');
        bk.style.cssText = 'position:fixed;inset:0;z-index:10004;background:rgba(0,0,0,.55);opacity:0;transition:opacity .2s ease';
        var sh = document.createElement('div');
        sh.style.cssText = 'position:absolute;left:0;right:0;bottom:0;height:88%;background:#15161a;border-top:1px solid #303139;border-radius:16px 16px 0 0;display:flex;flex-direction:column;transform:translateY(100%);transition:transform .24s cubic-bezier(.2,.8,.25,1);color:#fff;font-family:system-ui,sans-serif';
        var fld = 'width:100%;box-sizing:border-box;background:#1c1d22;border:1px solid #303139;color:#fff;border-radius:8px;padding:12px;font-size:14px;font-family:inherit;outline:none';
        var lbl = 'font-size:11px;font-weight:800;letter-spacing:.5px;color:#8f919b;margin-bottom:6px';
        var err = 'display:none;color:#ff6b75;font-size:12px;margin-top:6px';
        var spin = '<span style="display:inline-block;width:16px;height:16px;border:2px solid #999;border-top-color:#000;border-radius:50%;animation:mb-spin .8s linear infinite"></span>';
        var foot = 'padding:12px 16px calc(env(safe-area-inset-bottom, 0px) + 12px);border-top:1px solid #2a2c34';
        var pri = 'width:100%;background:#ededed;color:#0a0a0a;border:0;border-radius:10px;padding:14px;font-weight:800;font-size:15px;cursor:pointer';
        sh.innerHTML =
          '<div style="display:flex;align-items:center;padding:16px 16px 12px"><div style="flex:1;font-weight:800;font-size:16px">Add variable</div><button class="vxAX" style="background:transparent;border:0;color:#8f919b;font-weight:700;font-size:14px;padding:6px 0 6px 10px;cursor:pointer">Close</button></div>' +
          '<div style="flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:4px 16px 16px">' +
            '<div style="' + lbl + '">NAME</div>' +
            '<input class="vxAK" type="text" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="API_KEY" style="' + fld + '">' +
            '<div class="vxAKe" style="' + err + '"></div>' +
            '<div style="' + lbl + ';margin-top:18px">VALUE</div>' +
            '<textarea class="vxAV" rows="6" autocomplete="off" spellcheck="false" placeholder="Value" style="' + fld + ';resize:none"></textarea>' +
            '<div class="vxAVe" style="' + err + '"></div>' +
            '<div class="vxAVw" style="display:none;margin-top:8px;background:#2a2412;border:1px solid #6b5a1e;color:#f5c542;border-radius:8px;padding:10px 12px;font-size:12px;line-height:1.5">Extra space at the start or end of the value. Tap Remove spaces, or tap Save again to keep it. <button class="vxAT" style="background:transparent;border:0;color:#fff;font-weight:800;font-size:12px;padding:0 0 0 4px;cursor:pointer;text-decoration:underline">Remove spaces</button></div>' +
            '<div class="vxAE" style="' + err + ';margin-top:12px"></div>' +
          '</div>' +
          '<div style="' + foot + '"><button class="vxAS" style="' + pri + '">Save</button></div>';
        bk.appendChild(sh);
        document.body.appendChild(bk);
        window.setTimeout(function() { bk.style.opacity = '1'; sh.style.transform = 'none'; }, 20);
        function q(c) { return sh.querySelector('.' + c); }
        function show(el, m) { el.textContent = m; el.style.display = m ? 'block' : 'none'; }
        function close() { bk.style.opacity = '0'; sh.style.transform = 'translateY(100%)'; window.setTimeout(function() { bk.remove(); if (saved) { ov.remove(); openVercelManager(p); } }, 240); }
        bk.onclick = function(e) { if (e.target === bk) close(); };
        q('vxAX').onclick = close;
        var kEl = q('vxAK'), vEl = q('vxAV'), wEl = q('vxAVw'), warned = false;
        function spaced() { var bad = vEl.value !== vEl.value.trim(); wEl.style.display = bad ? 'block' : 'none'; if (!bad) warned = false; return bad; }
        kEl.oninput = function() { show(q('vxAKe'), ''); show(q('vxAE'), ''); };
        vEl.oninput = function() { show(q('vxAVe'), ''); show(q('vxAE'), ''); spaced(); };
        q('vxAT').onclick = function() { vEl.value = vEl.value.trim(); spaced(); };
        var sb = q('vxAS');
        sb.onclick = function() {
          var k = kEl.value.trim(), v = vEl.value, bad = false;
          show(q('vxAE'), '');
          if (!k) { show(q('vxAKe'), 'Type a name first'); bad = true; }
          else if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(k)) { show(q('vxAKe'), 'Name can only use letters, numbers and _ (no spaces)'); bad = true; }
          if (!v.trim()) { show(q('vxAVe'), 'Type a value first'); bad = true; }
          if (bad) return;
          if (spaced() && !warned) { warned = true; return; }
          sb.disabled = true; sb.innerHTML = spin;
          vCall({ action: 'add', teamId: team, project: proj, key: k, value: v, sensitive: true }).then(function() {
            saved = true;
            sh.innerHTML =
              '<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center"><div style="width:52px;height:52px;border-radius:50%;background:#16301f;color:#4ade80;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:800">✓</div><div style="font-weight:800;font-size:17px;margin-top:16px;overflow-wrap:anywhere">' + h(k) + ' saved</div><div style="color:#8f919b;font-size:13px;margin-top:8px;max-width:280px">Redeploy so your site starts using it.</div><div class="vxRE" style="' + err + ';margin-top:12px"></div></div>' +
              '<div style="' + foot + '"><button class="vxRD" style="' + pri + '">Redeploy</button><button class="vxLT" style="width:100%;background:transparent;border:0;color:#8f919b;font-weight:700;font-size:14px;padding:12px;margin-top:4px;cursor:pointer">Later</button></div>';
            q('vxLT').onclick = close;
            var rd = q('vxRD');
            rd.onclick = function() {
              rd.disabled = true; rd.innerHTML = spin; show(q('vxRE'), '');
              vCall({ action: 'redeploy', teamId: team, project: proj }).then(function() {
                toast('Redeploy started', 'success'); close();
              }).catch(function(e) { rd.disabled = false; rd.textContent = 'Redeploy'; show(q('vxRE'), (e && e.message) || 'Redeploy failed. Try again.'); });
            };
          }).catch(function(e) { sb.disabled = false; sb.textContent = 'Save'; show(q('vxAE'), (e && e.message) || 'Could not save. Try again.'); });
        };
      }
      var openId = '';
      function renderList(filter) {
        var listEl = $('vxList');
        var filtered = envs.filter(function(e) { return e.key.toLowerCase().indexOf(filter.toLowerCase()) > -1; });
        if (!filtered.length) { listEl.innerHTML = '<div style="padding:30px;text-align:center;color:#8f919b;font-size:14px">No variables found.</div>'; return; }
        var pen = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
        var xic = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>';
        listEl.innerHTML = filtered.map(function(e, i) {
          var border = i === 0 ? '0' : '1px solid #303139';
          var isOpen = openId === e.id;
          var val = e.type === 'sensitive' ? '' : String(e.value || '');
          var long = val.length > 120;
          var row;
          if (!isOpen) {
            row = '<div style="display:flex;align-items:center;gap:12px;padding:14px 16px">' +
              '<div style="flex:1;min-width:0"><div style="font-weight:700;font-size:14px;color:#fff;overflow-wrap:anywhere">' + h(e.key) + '</div>' +
              '<div style="font-size:12px;color:#8f919b;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + (e.type === 'sensitive' ? 'Hidden value' : h(val)) + '</div></div>' +
              '<button data-k="' + h(e.id) + '" style="flex:none;background:transparent;border:0;padding:6px;cursor:pointer;color:#5b8def">' + pen + '</button></div>';
          } else {
            row = '<div style="padding:12px 16px 16px;background:#101116">' +
              '<div style="display:flex;align-items:center;margin-bottom:8px"><div style="flex:1;min-width:0;font-size:11px;font-weight:800;letter-spacing:.5px;color:#8f919b;overflow-wrap:anywhere">' + h(e.key) + '</div>' +
              '<button data-k="' + h(e.id) + '" style="flex:none;background:transparent;border:0;padding:4px;cursor:pointer;color:#8f919b">' + xic + '</button></div>' +
              '<textarea id="vxVal" rows="3" placeholder="' + (e.type === 'sensitive' ? 'Hidden. Type a new value' : 'Value') + '" style="width:100%;box-sizing:border-box;background:#1c1d22;border:1px solid #303139;color:#fff;border-radius:8px;padding:10px;font-size:13px;font-family:inherit;outline:none;resize:none;' + (long ? 'height:72px;' : '') + '">' + h(val) + '</textarea>' +
              '<div style="display:flex;align-items:center;margin-top:10px">' + (long ? '<button id="vxMore" style="background:transparent;border:0;color:#5b8def;font-weight:700;font-size:12px;padding:6px 0;cursor:pointer">View more</button>' : '') +
              '<button id="vxSaveVal" style="margin-left:auto;background:#ededed;color:#0a0a0a;border:0;border-radius:8px;padding:9px 18px;font-weight:800;font-size:13px;cursor:pointer">Save</button></div></div>';
          }
          return '<div style="border-top:' + border + '">' + row + '</div>';
        }).join('');

        listEl.querySelectorAll('button[data-k]').forEach(function(btn) {
          btn.onclick = function() { var id = btn.getAttribute('data-k'); openId = openId === id ? '' : id; renderList($('vxSearch').value); };
        });
        var sv = $('vxSaveVal');
        if (sv) {
          var cur = envs.filter(function(e) { return e.id === openId; })[0];
          sv.onclick = function() {
            var v = $('vxVal').value;
            if (!v) { toast('Type a value first', 'error'); return; }
            sv.innerHTML = '<span style="display:inline-block;width:14px;height:14px;border:2px solid #999;border-top-color:#000;border-radius:50%;animation:mb-spin .8s linear infinite"></span>';
            vCall({ action: 'edit', teamId: team, project: proj, key: cur.key, value: v, sensitive: true, envId: cur.id }).then(function() {
              toast('Updated ' + cur.key, 'success');
              ov.remove();
              openVercelManager(p);
            }).catch(function(er) { toast(er.message, 'error'); sv.textContent = 'Save'; });
          };
        }
        var mo = $('vxMore');
        if (mo) mo.onclick = function() {
          var ta = $('vxVal');
          if (mo.textContent === 'View more') { ta.style.height = ta.scrollHeight + 'px'; mo.textContent = 'View less'; }
          else { ta.style.height = '72px'; mo.textContent = 'View more'; }
        };
      }

      renderList('');
      $('vxSearch').oninput = function() { renderList(this.value); };

    }).catch(function(e) {
      ov.innerHTML = '<div style="padding:20px;color:#ff6b75;text-align:center">' + e.message + '<br><br><button onclick="this.parentNode.parentNode.remove()" style="padding:10px;border-radius:8px;border:0;background:#20222a;color:#fff">Close</button></div>';
    });
  }

  function build(p) {
    var repo = p.githubRepo || '', link = repo ? 'https://github.com/' + repo : '', n = files.length;
    var chip1 = repo
      ? '<span class="pp-chip">' + ico('<line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>') + h(p.githubBranch || 'main') + '</span>'
      : '<span class="pp-chip">' + ico('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>') + 'This phone</span>';
    view.innerHTML =
      '<section class="card">' +
        '<button id="ppBack" class="pp-back" type="button" aria-label="Back"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#a2a3ad" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><polyline points="15 18 9 12 15 6"/></svg></button>' +
        '<div class="pp-top"><div style="min-width:0;flex:1"><h2 class="pp-name" id="detailProjectName">' + h(p.name || 'Untitled') + '</h2><div class="pp-sub">' + h(repo || 'Local project') + '</div></div>' + (function () { var o = false; try { o = files.some(isApkWf); } catch (e) {} return '<div class="pp-apk" id="ppApk" data-pp="apk"' + (o ? '' : ' hidden') + '><div class="pp-apkh"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14L21 3"/></svg><span>Build APK</span></div><div class="pp-wf" id="ppWf">' + ppWfInner() + '</div></div>'; })() + '</div>' +
        '<div class="pp-chips">' + chip1 + '<span class="pp-chip">' + n + ' file' + (n === 1 ? '' : 's') + '</span><span class="pp-chip">' + h(timeAgo(p.savedAt)) + '</span></div>' +
        '' +
        
      '</section>' +
      '<section class="card vx-card"><div class="vx-head"><label class="eyebrow">PROJECT SETTINGS</label></div>' +
        row('Name', h(p.name || 'Untitled'), miniIc('rename', 'Rename', '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 16.5z"/>')) +
        row('GitHub', repo ? h(repo) : 'Not linked', repo ? miniIc('copylink', 'Copy link', '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>') + miniIc('openlink', 'Open', '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>') : '') +
        row('Branch', h(p.githubBranch || (repo ? 'main' : '—'))) +
        row('Created', p.createdAt ? h(new Date(p.createdAt).toLocaleDateString()) : '—') +
        row('Last saved', h(timeAgo(p.savedAt))) +
        row('Files', n + ' file' + (n === 1 ? '' : 's')) +
      '</section>' +
      vercelCard(p) + tokensCard() +
      '<section class="card pp-danger">' +
        '<div class="heading"><div><label class="eyebrow" style="color:#ff6b75">DANGER ZONE</label><h2>Delete project</h2></div></div>' +
        '<p class="note">' + (repo ? 'This permanently deletes the GitHub repository <b>' + h(repo) + '</b> and removes the project from this app. It cannot be undone.' : 'This removes the project from this app. It cannot be undone.') + '</p>' +
        '<button id="ppCopy" class="pp-mini pp-ic" style="margin-top:10px" title="' + (repo ? 'Copy project link' : 'Copy project name') + '" aria-label="' + (repo ? 'Copy project link' : 'Copy project name') + '">' + ico('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>') + '</button>' +
        '<input id="ppConfirm" class="pp-in" type="text" placeholder="' + (repo ? 'Paste the project link here' : 'Type the project name here') + '" autocomplete="off" autocapitalize="off" spellcheck="false">' +
        '<button id="ppDelete" class="pp-del" disabled>Delete project</button>' +
        '<button id="ppLocal" class="pp-mini" style="width:100%;margin-top:10px;padding:11px">' + (repo ? 'Remove from this app only' : 'Remove from this app') + '</button>' +
      '</section>';


    $('ppBack').onclick = function () { var go = function () { if (typeof showProjectsList === 'function') showProjectsList(); }; if (window.mbNavGo) window.mbNavGo(go); else go(); };
    bindVercel(p);
    try { Promise.resolve(apkRunCheck()).then(function () { var b = $('ppWf'); if (b) b.innerHTML = ppWfInner(); }); } catch (e) {}

    view.querySelectorAll('[data-pp]').forEach(function (b) {
      b.onclick = async function () {
        var a = b.getAttribute('data-pp');
        if (a === 'copylink') copy(link);
        else if (a === 'openlink') window.open(link, '_blank');
        else if (a === 'apk') { b.classList.add('pp-tap'); setTimeout(function () { b.classList.remove('pp-tap'); }, 600); try { if (typeof currentProjectId !== 'undefined' && currentProjectId !== p.id) currentProjectId = p.id; } catch (e) {} openApkPage(); }
        else if (a === 'rename') {
          var v = await window.showPrompt('Rename project', p.name || '', { confirmText: 'Rename' });
          if (v == null) return; v = v.trim(); if (!v) return;
          var all = await dbGetAll();
          if (all.some(function (x) { return x.id !== p.id && x.name === v; })) { toast('A project with that name already exists', 'error'); return; }
          var cur = all.find(function (x) { return x.id === p.id; }); if (!cur) return;
          cur.name = v; await dbUpsertProject(cur);
          p.name = v; setCurrentProjectName(v); build(p); renderProjectCards();
          toast('Renamed', 'success');
        }
      };
    });

    var inp = $('ppConfirm'), del = $('ppDelete');
    inp.oninput = function () { del.disabled = !match(p, inp.value); };
    $('ppCopy').onclick = function () { copy(repo ? link : (p.name || '')); };
    del.onclick = function () { if (match(p, inp.value)) removeAll(p, del, inp); };
    var lo = $('ppLocal');
    if (lo) lo.onclick = async function () {
      var okk = await window.showConfirm(repo ? 'Remove "' + p.name + '" from this app only? The GitHub repository stays as it is.' : 'Remove "' + p.name + '" from this app? It is not on GitHub, so it cannot be restored.', { title: 'Remove from app', confirmText: 'Remove', cancelText: 'Keep' });
      if (!okk) return;
      await removeLocal(p.id);
      toast('Removed from this app', 'success');
      if (typeof showProjectsList === 'function') showProjectsList();
    };
  }

  async function open(id) {
    if ($('projectsListView')) $('projectsListView').hidden = true;
    view.hidden = false;
    var p = await loadProjectIntoMemory(id);
    if (!p) return;
    build(p);
    if (typeof populatePages === 'function') populatePages();
    if (typeof render === 'function') render();
    try { window.scrollTo(0, 0); } catch (e) {}
  }
  window.openProjectDetail = open;

  if (cards) cards.addEventListener('click', function (e) {
    var card = null;
    if (!card || e.target.closest('.pc-btn')) return;
    e.stopPropagation(); e.preventDefault();
    open(card.getAttribute('data-id'));
  }, true);
})();