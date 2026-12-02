/* chatlot-ui.js - in-app ChatLot chat screen (opened by the Ask ChatLot card) */
(function () {
  'use strict';
  var root = null, msgs, input, sendBtn, drawer, backdrop, fileInput;
  var sending = false, pushed = false;

  var ICON_MENU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
  var ICON_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  var CSS = [
    '#clxRoot{position:fixed;inset:0;z-index:99999;display:none;flex-direction:column;background:#0b0c0f;color:#ececec;font-family:system-ui,-apple-system,sans-serif;height:100dvh}',
    '#clxRoot.open{display:flex}',
    '#clxRoot *{box-sizing:border-box}',
    '.clx-head{display:flex;align-items:center;gap:12px;padding:12px 14px;padding-top:calc(12px + env(safe-area-inset-top,0px));background:#14151a;border-bottom:1px solid #25262d;flex-shrink:0}',
    '.clx-ico{width:40px;height:40px;border-radius:10px;border:1px solid #25262d;background:transparent;color:#ececec;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;padding:0}',
    '.clx-ico svg{width:22px;height:22px}',
    '.clx-title{flex:1;min-width:0;font-size:17px;font-weight:800}',
    '.clx-title small{display:block;font-size:11px;font-weight:500;color:#8f919b;margin-top:1px}',
    '#clxMsgs{flex:1;overflow-y:auto;padding:18px 14px;display:flex;flex-direction:column;gap:18px}',
    '.clx-row{width:100%;max-width:768px;margin:0 auto;display:flex;flex-direction:column}',
    '.clx-msg{font-size:15px;line-height:1.6;white-space:pre-wrap;word-wrap:break-word;overflow-wrap:anywhere}',
    '.clx-msg.user{align-self:flex-end;background:#2f2f2f;border-radius:16px;padding:10px 14px;max-width:85%}',
    '.clx-msg.bot{align-self:flex-start;width:100%}',
    '.clx-msg.system{align-self:center;width:100%;background:#14151a;border:1px dashed #444;color:#aaa;font-family:monospace;font-size:13px;padding:10px 12px;border-radius:8px}',
    '.clx-gal{display:flex;gap:10px;margin-top:10px;overflow-x:auto}',
    '.clx-gal img{height:140px;border-radius:12px;object-fit:cover;border:1px solid #444}',
    '.clx-dots{display:inline-flex;gap:5px;align-items:center;background:#2f2f2f;padding:14px 18px;border-radius:16px;align-self:flex-start}',
    '.clx-dots i{width:8px;height:8px;background:#888;border-radius:50%;animation:clxB 1.4s infinite ease-in-out both}',
    '.clx-dots i:nth-child(1){animation-delay:-.32s}.clx-dots i:nth-child(2){animation-delay:-.16s}',
    '@keyframes clxB{0%,80%,100%{transform:scale(0)}40%{transform:scale(1)}}',
    '.clx-wrap{padding:10px 12px;padding-bottom:calc(10px + env(safe-area-inset-bottom,0px));background:#0b0c0f;flex-shrink:0}',
    '#clxForm{max-width:768px;margin:0 auto;display:flex;align-items:center;gap:6px;background:#2f2f2f;border:1px solid #444;border-radius:28px;padding:6px}',
    '#clxInput{flex:1;min-width:0;background:transparent;border:0;outline:0;color:#ececec;font-size:16px;padding:8px 4px}',
    '.clx-round{width:38px;height:38px;border-radius:50%;border:0;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;padding:0}',
    '#clxPlus{background:transparent;color:#e5e7eb;font-size:28px;font-weight:300;line-height:1}',
    '#clxSend{width:46px!important;height:46px!important;min-width:46px;border-radius:50%!important;background:#CD853F!important;color:#fff!important;border:0!important;padding:0!important;box-shadow:0 2px 8px rgba(205,133,63,.35)}',
'#clxSend svg{width:28px;height:28px;display:block}',
'#clxSend:active{background:#b9742f!important;transform:scale(.95)}',
    '#clxSend:disabled{opacity:.5}',
    '#clxBackdrop{position:absolute;inset:0;background:rgba(0,0,0,.55);opacity:0;pointer-events:none;transition:opacity .2s;z-index:2}',
    '#clxBackdrop.open{opacity:1;pointer-events:auto}',
    '#clxDrawer{position:absolute;top:0;bottom:0;left:0;width:270px;max-width:80%;background:#14151a;border-right:1px solid #25262d;transform:translateX(-100%);transition:transform .22s;z-index:3;display:flex;flex-direction:column;padding:calc(16px + env(safe-area-inset-top,0px)) 12px 16px;overflow-y:auto}',
    '#clxDrawer.open{transform:none}',
    '.clx-dh{font-size:11px;letter-spacing:2px;color:#8f919b;font-weight:800;margin:8px 8px}',
    '.clx-item{display:block;width:100%;text-align:left;background:transparent;border:0;color:#ececec;font-size:15px;padding:12px 10px;border-radius:10px;cursor:pointer}',
    '.clx-item:active{background:#25262d}',
    '.clx-sep{height:1px;background:#25262d;margin:10px 0}',
    '.clx-head{background:#0b0c0f!important;border-bottom:0!important}',
    '.clx-head .clx-ico{border:0!important;background:transparent!important}',
    '#clxClose{display:none!important}',
    '.clx-title{display:none!important}'
  ].join('\n');

  var WELCOME = "Hello! I'm ChatLot, running inside Multi Bundle.\n\nTry:\n• my repos\n• read repo owner/name\n• list commits owner/name\n• read file owner/name src/index.js\n• define ai";

  function el(tag, cls) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    return d;
  }

  function addMsg(who, text, images) {
    var row = el('div', 'clx-row');
    var m = el('div', 'clx-msg ' + who);
    m.textContent = text;
    row.appendChild(m);
    if (images && images.length) {
      var g = el('div', 'clx-gal');
      images.forEach(function (src) {
        var i = document.createElement('img');
        i.src = src;
        i.onerror = function () { i.style.display = 'none'; };
        g.appendChild(i);
      });
      row.appendChild(g);
    }
    msgs.appendChild(row);
    msgs.scrollTop = msgs.scrollHeight;
  }

  function showThinking() {
    var row = el('div', 'clx-row');
    row.id = 'clxThinking';
    row.innerHTML = '<div class="clx-dots"><i></i><i></i><i></i></div>';
    msgs.appendChild(row);
    msgs.scrollTop = msgs.scrollHeight;
  }
  function hideThinking() {
    var t = document.getElementById('clxThinking');
    if (t) t.remove();
  }

  function authHeaders() {
    var h = { 'Content-Type': 'application/json' };
    var u = null;
    try { u = firebase.auth().currentUser; } catch (e) {}
    if (u) return u.getIdToken().then(function (t) { h.Authorization = 'Bearer ' + t; return h; });
    var k = '', s = '';
    try { k = localStorage.getItem('mb_api_key') || ''; s = localStorage.getItem('mb_api_secret') || ''; } catch (e) {}
    if (k && s) { h['x-api-key'] = k; h['x-api-secret'] = s; return Promise.resolve(h); }
    return Promise.reject(new Error('Sign in to Multi Bundle first.'));
  }

  function send(text) {
    if (!text || sending) return;
    addMsg('user', text);
    input.value = '';
    sending = true;
    sendBtn.disabled = true;
    showThinking();
    authHeaders().then(function (h) {
      return fetch('/api/chatlot', { method: 'POST', headers: h, body: JSON.stringify({ message: text }) });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        return { ok: r.ok, status: r.status, data: d };
      });
    }).then(function (x) {
      hideThinking();
      if (!x.ok) {
        addMsg('system', '⚠️ ' + (x.data.error || ('HTTP ' + x.status)));
        return;
      }
      addMsg('bot', x.data.text || '(no response)', x.data.image ? [x.data.image] : []);
      if (Array.isArray(x.data.repos)) {
        x.data.repos.forEach(function (r) {
          addMsg('system', (r.private ? '🔒 ' : '📦 ') + r.full_name + ' — ' + (r.language || 'n/a'));
        });
      }
    }).catch(function (e) {
      hideThinking();
      addMsg('system', '⚠️ ' + (e && e.message ? e.message : e));
    }).then(function () {
      sending = false;
      sendBtn.disabled = false;
      input.focus();
    });
  }

  function uploadFile(file) {
    if (!file) return;
    addMsg('system', 'Reading file: ' + file.name + '...');
    file.text().then(function (txt) {
      return authHeaders().then(function (h) {
        return fetch('/api/chatlot-memory', {
          method: 'POST',
          headers: h,
          body: JSON.stringify({
            key: 'file_' + file.name.replace(/[^a-zA-Z0-9._-]/g, '_'),
            value: txt.slice(0, 50000)
          })
        });
      }).then(function (r) {
        if (!r.ok) throw new Error('Memory save failed');
        addMsg('bot', 'I memorized "' + file.name + '" (' + txt.length + ' chars).');
      });
    }).catch(function (e) {
      addMsg('system', '⚠️ ' + (e && e.message ? e.message : e));
    });
  }

  function openDrawer() { drawer.classList.add('open'); backdrop.classList.add('open'); }
  function closeDrawer() { drawer.classList.remove('open'); backdrop.classList.remove('open'); }

  function hide() {
    if (root) root.classList.remove('open');
    try { localStorage.removeItem('clx_open'); } catch (e) {}
    closeDrawer();
  }
  function closeChat() {
    hide();
    if (pushed) {
      pushed = false;
      try { history.back(); } catch (e) {}
    }
  }

  function build() {
    if (root) return;
    var st = document.createElement('style');
    st.id = 'clxStyle';
    st.textContent = CSS;
    document.head.appendChild(st);

    root = el('div');
    root.id = 'clxRoot';
    root.innerHTML =
      '<div class="clx-head">' +
        '<button type="button" class="clx-ico" id="clxMenu" aria-label="Menu">' + ICON_MENU + '</button>' +
        '<div class="clx-title">ChatLot<small>Ask about any repo</small></div>' +
        '<button type="button" class="clx-ico" id="clxClose" aria-label="Close">' + ICON_X + '</button>' +
      '</div>' +
      '<div id="clxMsgs"></div>' +
      '<div class="clx-wrap"><form id="clxForm" autocomplete="off">' +
        '<input type="file" id="clxFile" accept=".txt,.json,.md" style="display:none">' +
        '<button type="button" class="clx-round" id="clxPlus" aria-label="Upload a text file">+</button>' +
        '<input type="text" id="clxInput" placeholder="Try: my repos  •  read repo owner/name" autocomplete="off">' +
        '<button type="submit" class="clx-round" id="clxSend" aria-label="Send"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg></button>' +
      '</form></div>' +
      '<div id="clxBackdrop"></div>' +
      '<div id="clxDrawer">' +
        '<div class="clx-dh">CHATLOT</div>' +
        '<button type="button" class="clx-item" data-act="send" data-text="my repos">📦 My repos</button>' +
        '<button type="button" class="clx-item" data-act="fill" data-text="read repo ">📖 Read a repo</button>' +
        '<button type="button" class="clx-item" data-act="fill" data-text="list commits ">🕘 List commits</button>' +
        '<button type="button" class="clx-item" data-act="fill" data-text="read file ">📄 Read a file</button>' +
        '<button type="button" class="clx-item" data-act="fill" data-text="define ">🔎 Define a word</button>' +
        '<div class="clx-sep"></div>' +
        '<button type="button" class="clx-item" data-act="clear">🧹 Clear chat</button>' +
        '<button type="button" class="clx-item" data-act="close">← Back to Multi Bundle</button>' +
      '</div>';
    document.body.appendChild(root);

    msgs = document.getElementById('clxMsgs');
    new MutationObserver(function () {
      try {
        var out = [];
        msgs.querySelectorAll('.clx-row').forEach(function (r) {
          var m = r.querySelector('.clx-msg');
          if (!m) return;
          var imgs = [].map.call(r.querySelectorAll('.clx-gal img'), function (i) { return i.src; });
          out.push({ w: m.className.replace('clx-msg', '').trim(), t: m.textContent, i: imgs });
        });
        localStorage.setItem('clx_chat', JSON.stringify(out.slice(-100)));
      } catch (e) {}
    }).observe(msgs, { childList: true });
    input = document.getElementById('clxInput');
    sendBtn = document.getElementById('clxSend');
    drawer = document.getElementById('clxDrawer');
    backdrop = document.getElementById('clxBackdrop');
    fileInput = document.getElementById('clxFile');

    document.getElementById('clxMenu').onclick = openDrawer;
    document.getElementById('clxClose').onclick = closeChat;
    backdrop.onclick = closeDrawer;
    document.getElementById('clxPlus').onclick = function () { fileInput.click(); };
    fileInput.onchange = function () {
      uploadFile(fileInput.files[0]);
      fileInput.value = '';
    };
    document.getElementById('clxForm').addEventListener('submit', function (e) {
      e.preventDefault();
      send(input.value.trim());
    });
    drawer.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var act = b.getAttribute('data-act');
      var txt = b.getAttribute('data-text') || '';
      closeDrawer();
      if (act === 'send') send(txt);
      else if (act === 'fill') { input.value = txt; input.focus(); }
      else if (act === 'clear') { msgs.innerHTML = ''; addMsg('bot', WELCOME); }
      else if (act === 'close') closeChat();
    });

    addMsg('bot', WELCOME);
  }

  function open() {
    build();
    root.classList.add('open');
    if (!window.__clxRestored) {
      window.__clxRestored = 1;
      try {
        var saved = JSON.parse(localStorage.getItem('clx_chat') || '[]');
        if (saved.length) {
          msgs.innerHTML = '';
          saved.forEach(function (x) { addMsg(x.w, x.t, x.i); });
        }
      } catch (e) {}
    }
    try { localStorage.setItem('clx_open', '1'); } catch (e) {}
    try { if (!(history.state && history.state.clx)) history.pushState({ clx: 1 }, ''); pushed = true; } catch (e) {}
    setTimeout(function () { input.focus(); }, 100);
  }

  window.addEventListener('popstate', function () {
    if (root && root.classList.contains('open')) { pushed = false; hide(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && root && root.classList.contains('open')) closeChat();
  });

  window.openChatLot = open;

  /* tap handler for the Ask ChatLot card */
  if (!window.__clxCardHook) {
    window.__clxCardHook = 1;
    var tapGo = function (e) {
      var c = e.target.closest ? e.target.closest('#chatlotCard') : null;
      if (!c) return;
      e.preventDefault();
      e.stopPropagation();
      if (c.dataset.clxBusy) return;
      c.dataset.clxBusy = '1';
      c.classList.add('is-loading');
      var ar = c.querySelector('.cl-arrow');
      if (ar) ar.style.display = 'none';
      var sp = document.createElement('div');
      sp.className = 'cl-spinner';
      c.appendChild(sp);
      setTimeout(function () {
        try { open(); } catch (err) {
          if (window.showToast) showToast('ChatLot error: ' + (err && err.message ? err.message : err), 'error');
        }
        c.classList.remove('is-loading');
        delete c.dataset.clxBusy;
        sp.remove();
        if (ar) ar.style.display = '';
      }, 350);
    };
    document.addEventListener('click', tapGo, true);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') tapGo(e);
    }, true);
  }

/* keep the Ask ChatLot card directly under the Account card */
(function () {
  function fix() {
    var a = document.getElementById('authCard'), c = document.getElementById('chatlotCard');
    if (a && c && a.nextElementSibling !== c) a.parentNode.insertBefore(c, a.nextSibling);
  }
  fix();
  setInterval(fix, 700);
})();

  /* reopen the chat after a refresh if it was open */
  (function () {
    try {
      try { localStorage.removeItem('clx_open'); } catch (e) {} return;
      var tries = 0;
      (function wait() {
        if (document.body && document.getElementById('homePage')) { open(); return; }
        if (++tries < 40) setTimeout(wait, 100);
      })();
    } catch (e) {}
  })();

  /* hide the brain icon on the Ask ChatLot home card */
  (function () {
    var s = document.createElement('style');
    s.textContent = '#chatlotCard .cl-icon{display:none!important}';
    document.head.appendChild(s);
  })();

  /* Handle the Ask ChatLot card here, so app.js needs no change */
  function cardOpen(card) {
    if (card.dataset.clxBusy) return;
    card.dataset.clxBusy = '1';
    card.classList.add('is-loading');
    var a = card.querySelector('.cl-arrow');
    if (a) a.style.display = 'none';
    var sp = document.createElement('div');
    sp.className = 'cl-spinner';
    card.appendChild(sp);
    setTimeout(function () {
      try { open(); } catch (err) {
        if (window.showToast) showToast('ChatLot error: ' + (err && err.message ? err.message : err), 'error');
      }
      card.classList.remove('is-loading');
      delete card.dataset.clxBusy;
      sp.remove();
      if (a) a.style.display = '';
    }, 350);
  }
  document.addEventListener('click', function (e) {
    var card = e.target.closest ? e.target.closest('#chatlotCard') : null;
    if (!card) return;
    e.preventDefault();
    e.stopPropagation();
    cardOpen(card);
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var card = e.target.closest ? e.target.closest('#chatlotCard') : null;
    if (!card) return;
    e.preventDefault();
    e.stopPropagation();
    cardOpen(card);
  }, true);
})();