/* Imported tab: shows your GitHub repos (moved out of the Projects tab).
   Load AFTER app.js and backups.js in index.html:  <script src="imported.js"></script> */
(function () {
  'use strict';
  if (window.__mbImportedLoaded) return;
  window.__mbImportedLoaded = true;

  var TAB = 'imported';
  var CACHE_KEY = 'mb_imported_repos';
  var ADD_TO_BOTTOM_BAR = true; // set to false to show the tab only in the side menu
  var loading = false;
  var repos = [];

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(msg, type) {
    try { if (typeof window.showToast === 'function') return window.showToast(msg, type); } catch (e) {}
  }
  function user() { try { return window.getCloudUser && window.getCloudUser(); } catch (e) { return null; } }
  function token() {
    var t = '';
    try { t = localStorage.getItem('mb_gh_active_token') || ''; } catch (e) {}
    if (!t) { try { var g = window.getToken && window.getToken(); if (typeof g === 'string') t = g; } catch (e) {} }
    return t;
  }
  function page() { return $('importedPage'); }

  var GH_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>';
  var TAB_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
  var BOTTOM_ICON = '<svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';

  function knownUid() {
    var u = user();
    if (u && u.uid) return u.uid;
    try { return localStorage.getItem('mb_uid') || ''; } catch (e) { return ''; }
  }
  function loadCache() {
    try {
      var c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      var id = knownUid();
      if (c && Array.isArray(c.repos) && id && c.uid === id) return c.repos;
    } catch (e) {}
    return [];
  }
  function saveCache(list) {
    try {
      var id = knownUid();
      if (id) localStorage.setItem(CACHE_KEY, JSON.stringify({ uid: id, at: Date.now(), repos: list }));
    } catch (e) {}
  }
  function clearCache() { try { localStorage.removeItem(CACHE_KEY); } catch (e) {} }

  function build() {
    if (page()) return;
    var main = document.querySelector('main');
    if (!main) return;

    var pg = document.createElement('section');
    pg.id = 'importedPage';
    pg.className = 'tab-page';
    pg.hidden = true;
    pg.innerHTML =
      '<style>' +
        '.imp-wrap{background:#0b0c0f;border:2px solid #3a3c46;border-radius:0;overflow:hidden}' +
        '.imp-wrap .heading{border-bottom:2px solid #25262c!important}' +
        '.imp-wrap .note{border-bottom:2px solid #25262c!important}' +
        '.imp-row + .imp-row{border-top:2px solid #25262c!important}' +
        '.imp-wrap .eyebrow{color:#6e707a!important;font-weight:600}' +
        '.imp-wrap .heading{margin:0;padding:14px 16px;border-bottom:4px solid #2e2f37}' +
        '.imp-wrap .pill{border:0!important;background:transparent!important;border-radius:0;padding:0 2px;min-width:0;font-size:12px;font-weight:600;color:#8f919b!important}' +
        '.imp-wrap #impSearchBtn{order:1;padding:6px 8px;color:#b4b6c0!important}' +
        '.imp-wrap #impSearchBtn svg{width:19px;height:19px;stroke-width:2.5}' +
        '.imp-wrap #impCount{order:2}' +
        '.imp-wrap .note{margin:0;padding:12px 16px;border-bottom:4px solid #2e2f37}' +
        '.imp-wrap #impSearch{width:calc(100% - 32px)!important;margin:12px 16px!important;border-radius:0!important;border:2px solid #3a3c46!important}' +
        '.imp-list{margin:0!important}' +
        '.imp-row{display:flex;align-items:center;gap:12px;padding:16px;cursor:pointer}' +
        '.imp-row + .imp-row{border-top:4px solid #2e2f37}' +
        '.imp-row:active{background:#17181c}' +
        '.imp-ic{flex:none;width:38px;height:38px;border-radius:10px;background:#24292f;color:#fff;display:flex;align-items:center;justify-content:center}' +
        '.imp-nm{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}' +
        '.imp-nm b{font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
        '.imp-nm i{font-size:11px;color:var(--muted);font-style:normal}' +
        '.imp-go{flex:none;font-size:12px;font-weight:700;color:var(--text);border:1px solid #3a3c46;border-radius:0;padding:7px 14px}' +
      '</style>' +
      '<div class="imp-wrap">' +
        '<div class="heading">' +
          '<div><label class="eyebrow">GITHUB ACCOUNT</label><h2>Imported</h2></div>' +
          '<div style="display:flex;align-items:center;gap:8px">' +
            '<span id="impCount" class="pill">0</span>' +
            '<button id="impSearchBtn" type="button" aria-label="Search repos" style="background:none;border:0;color:var(--text);padding:6px;cursor:pointer;display:flex;align-items:center">' +
              '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<p class="note">Tap a repo to import it into Multi Bundle. It will appear in your Projects tab.</p>' +
        '<input id="impSearch" type="search" placeholder="Search repos" autocomplete="off" hidden ' +
          'style="width:100%;box-sizing:border-box;margin-top:10px;padding:11px 12px;border-radius:12px;border:1px solid var(--line);background:#17181c;color:var(--text);font-family:inherit;font-size:14px">' +
        '<div id="impCards" class="imp-list" style="margin-top:10px"></div>' +
      '</div>';
    main.appendChild(pg);

    pg.addEventListener('click', function (e) {
      var rb = e.target.closest && e.target.closest('#impReconnect');
      if (rb) {
        var ob = $('ghOauthBtn');
        if (ob) ob.click(); else { if (window.showTab) window.showTab('github'); }
        return;
      }
      var card = e.target.closest && e.target.closest('.imp-row[data-repo]');
      if (card) importOne(card.getAttribute('data-repo'), card.getAttribute('data-branch'));
    });
    $('impSearch').addEventListener('input', render);
    $('impSearchBtn').addEventListener('click', function () {
      var inp = $('impSearch');
      if (inp.hidden) {
        inp.hidden = false;
        inp.focus();
      } else {
        inp.value = '';
        inp.hidden = true;
        render();
      }
    });

    // Side menu item, right after Projects
    var nav = document.querySelector('.drawer-nav');
    if (nav && !nav.querySelector('[data-tab="' + TAB + '"]')) {
      var a = document.createElement('a');
      a.setAttribute('data-tab', TAB);
      a.innerHTML = TAB_ICON + '<span>Imported</span>';
      var projA = nav.querySelector('[data-tab="editor"]') || nav.querySelector('[data-tab="projects"]');
      nav.insertBefore(a, projA ? projA.nextSibling : (nav.querySelector('[data-tab="settings"]') || null));
    }

    // Bottom bar item, right after Projects
    if (ADD_TO_BOTTOM_BAR) {
      var bar = document.querySelector('.bottom');
      if (bar && !bar.querySelector('[data-tab="' + TAB + '"]')) {
        var s = document.createElement('span');
        s.setAttribute('data-tab', TAB);
        s.innerHTML = BOTTOM_ICON + '<small>Imported</small>';
        var projS = bar.querySelector('[data-tab="editor"]') || bar.querySelector('[data-tab="projects"]');
        bar.insertBefore(s, projS ? projS.nextSibling : null);
      }
    }
  }

  function render() {
    var box = $('impCards');
    if (!box) return;
    var q = (($('impSearch') && $('impSearch').value) || '').toLowerCase();
    var list = q ? repos.filter(function (r) { return r.full_name.toLowerCase().indexOf(q) !== -1; }) : repos;
    if ($('impCount')) $('impCount').textContent = repos.length;
    if (!list.length) {
      box.innerHTML = '<div style="color:var(--muted);font-size:12px;padding:6px 2px">' +
        (q ? 'No repos match your search.' : 'No repos found on your account.') + '</div>';
      return;
    }
    box.innerHTML = list.map(function (r) {
      return '<div class="imp-row" data-repo="' + esc(r.full_name) + '" data-branch="' + esc(r.default_branch || 'main') + '">' +
        '<div class="imp-ic">' + GH_ICON + '</div>' +
        '<div class="imp-nm">' +
          '<b>' + esc(r.name) + '</b>' +
          '<i>' + (r.private ? 'Private' : 'Public') + ' · ' + esc(r.language || 'Code') + '</i>' +
        '</div>' +
        '<span class="imp-go">Import</span>' +
      '</div>';
    }).join('');
  }

  function message(html) {
    var box = $('impCards');
    if (box) box.innerHTML = html;
  }

  async function load(force) {
    if (loading) return;
    var box = $('impCards');
    if (!box) return;

    if (!user()) {
      if (!knownUid()) {
        repos = [];
        clearCache();
        if ($('impCount')) $('impCount').textContent = '0';
        message('<div style="color:var(--muted);font-size:12px;">Sign in to see your GitHub repos here.</div>');
        return;
      }
      // Signed in before: show the saved list now and refresh once login is ready
      if (!repos.length) repos = loadCache();
      if (repos.length) render();
      else message('<div style="color:var(--muted);font-size:12px;">Loading your GitHub repos...</div>');
      if (!window.__impWait) {
        window.__impWait = true;
        var tries = 0;
        var iv = setInterval(function () {
          tries++;
          if (user() || tries > 40) {
            clearInterval(iv);
            window.__impWait = false;
            if (user()) load();
          }
        }, 500);
      }
      return;
    }

    // Show saved list instantly so it stays visible while refreshing
    if (!repos.length) repos = loadCache();
    if (repos.length) render();

    var tk = token();
    if (!tk) {
      if (!repos.length) {
        message('<div style="color:var(--muted);font-size:12px;margin-bottom:8px;">GitHub is not connected yet.</div>' +
          '<button id="impReconnect" class="pc-btn primary" style="width:100%;" type="button">Connect GitHub</button>');
      }
      return;
    }

    loading = true;
    if (!repos.length) message('<div style="color:var(--muted);font-size:12px;">Loading your GitHub repos...</div>');
    try {
      var all = [];
      for (var pgn = 1; pgn <= 5; pgn++) {
        var res = await fetch('https://api.github.com/user/repos?per_page=100&sort=updated&page=' + pgn, {
          headers: { 'Authorization': 'Bearer ' + tk }
        });
        if (res.status === 401) {
          if (!repos.length) {
            message('<div style="color:#ff8a8a;font-size:12px;margin-bottom:8px;">GitHub session expired.</div>' +
              '<button id="impReconnect" class="pc-btn primary" style="width:100%;" type="button">Reconnect GitHub</button>');
          }
          return;
        }
        if (!res.ok) throw new Error('Could not load repos');
        var batch = await res.json();
        all = all.concat(batch);
        if (batch.length < 100) break;
      }
      repos = all.map(function (r) {
        return { name: r.name, full_name: r.full_name, private: !!r.private, language: r.language, default_branch: r.default_branch };
      });
      saveCache(repos);
      render();
    } catch (e) {
      if (!repos.length) {
        message('<div style="color:#ff8a8a;font-size:12px;">Could not load repos. Check your connection and try again.</div>');
      }
    } finally {
      loading = false;
    }
  }

  async function importOne(fullName, branch) {
    if (typeof window.importGithubRepoAsProject === 'function') {
      await window.importGithubRepoAsProject(fullName, branch);
    } else {
      toast('Import is not ready yet. Try again in a moment.', 'error');
    }
  }

  function closeDrawer() {
    var d = $('drawer'), b = $('drawerBackdrop');
    if (d) d.classList.remove('open');
    if (b) b.classList.remove('open');
  }

  // Paint right away: show the saved repos and (if this was the last tab) the page itself
  function earlyShow() {
    try {
      var nav0 = JSON.parse(localStorage.getItem('mb_nav') || 'null');
      repos = loadCache();
      if (repos.length) render();
      if (nav0 && nav0.tab === TAB && knownUid()) {
        var p0 = page();
        if (p0) p0.hidden = false;
        var h0 = $('homePage');
        if (h0) h0.hidden = true;
        [].forEach.call(document.querySelectorAll('.bottom span, .drawer-nav a'), function (x) {
          x.classList.toggle('selected', x.getAttribute('data-tab') === TAB);
        });
      }
    } catch (e) {}
  }
  build();
  earlyShow();

  // The rest waits until app.js has loaded, because app.js replaces showTab
  function start() {
  var origShow = window.showTab;
  window.showTab = function (name) {
    if (typeof origShow === 'function') origShow.apply(this, arguments);
    var pg = page();
    if (pg) pg.hidden = (name !== TAB);
    if (name === TAB) load();
  };

  // Open this tab (the loading bar lets this click through after its short wait)
  [].forEach.call(document.querySelectorAll('[data-tab="' + TAB + '"]'), function (el) {
    el.onclick = function () { closeDrawer(); window.showTab(TAB); };
  });

  // Side menu and bottom bar taps: the page hides only when the other tab really opens (inside showTab above).
  // Any other tab button hides it right away.
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-tab]');
    if (!el || el.dataset.tab === TAB) return;
    if (el.matches('.bottom [data-tab],.drawer-nav a')) return;
    var pg = page();
    if (pg) pg.hidden = true;
  }, true);

  // Stay on this tab after refresh or reopen
  try {
    var nav = JSON.parse(localStorage.getItem('mb_nav') || 'null');
    if (nav && nav.tab === TAB) {
      window.showTab(TAB);
      setTimeout(function () {
        try {
          var n2 = JSON.parse(localStorage.getItem('mb_nav') || 'null');
          if (n2 && n2.tab === TAB) window.showTab(TAB);
        } catch (e) {}
      }, 400);
    }
  } catch (e) {}
  }

  // Run the rest once app.js has loaded (every normal script is done by DOMContentLoaded)
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
