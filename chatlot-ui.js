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
'#clxSend svg{width:20px;height:20px;display:block}',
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
    '.clx-title{display:none!important}',
    '@keyframes clxIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}',
    '.clx-tw{align-self:flex-start;width:min(86%,340px);background:#1b1c21;border:1px solid #2c2d34;border-radius:14px;overflow:hidden}',
    '.clx-tt{margin:9px 12px 4px;font-size:12px;font-weight:700;letter-spacing:.3px;display:inline-block;background:linear-gradient(90deg,#6b6d78 25%,#fff 50%,#6b6d78 75%);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;animation:clxShim 1.4s linear infinite}',
    '.clx-tf{padding:0 12px 6px;font-size:11px;color:#7d808c;font-family:monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.clx-tc{height:92px;overflow:hidden;position:relative;border-top:1px solid #25262d;-webkit-mask-image:linear-gradient(transparent,#000 22%,#000 78%,transparent);mask-image:linear-gradient(transparent,#000 22%,#000 78%,transparent)}',
    '.clx-tc div{padding:6px 12px;font-family:monospace;font-size:11px;line-height:16px;color:#8d90a0;white-space:pre;animation:clxScr 6s linear infinite}',
    '@keyframes clxShim{from{background-position:120% 0}to{background-position:-120% 0}}',
    '@keyframes clxScr{from{transform:translateY(0)}to{transform:translateY(-50%)}}',
    '.clx-row{animation:clxIn .28s ease-out both}',
    '#clxMsgs.clx-still .clx-row{animation:none}',
    '@media (prefers-reduced-motion:reduce){.clx-row{animation:none}}',
    '@media(min-width:850px){#clxRoot{left:290px}body.menu-closed #clxRoot{left:0}}',
    '.clx-rt{align-self:center;width:min(94%,560px);background:#14151a;border:1px solid #2c2d34;border-radius:14px;overflow:hidden;margin:6px auto}',
    '.clx-rt .clx-tt{margin:12px 14px 2px}',
    '.clx-rt .clx-tf{padding:0 14px 8px;font-size:12px}',
    '.clx-rb{height:min(52vh,440px);overflow:hidden;border-top:1px solid #25262d;padding:8px 14px;font-family:monospace;font-size:12px;line-height:18px;color:#9aa0b4;white-space:pre}',
    '#clxThinking{animation:none!important}',
    '.clx-rt .clx-tt{font-size:13px}',
    '.clx-rb div{white-space:pre;overflow:hidden;text-overflow:ellipsis}'
  ].join('\n');

  var WELCOME = "Hello! I'm ChatLot, running inside Multi Bundle.\n\nTry:\n• my repos\n• read repo owner/name\n• list commits owner/name\n• read file owner/name src/index.js\n• define ai";

  function el(tag, cls) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    return d;
  }

    function addMsg(who, text, images, fileData) {
    var row = el('div', 'clx-row');
    var m = el('div', 'clx-msg ' + who);
    if (who === 'bot' && /\n/.test(String(text)) && !((document.getElementById('clxMsgs') || {}).classList || { contains: function () { return false; } }).contains('clx-still')) {
      String(text).split('\n').forEach(function (ln, i, all) {
        var s = document.createElement('span');
        s.textContent = ln;
        s.style.cssText = 'display:inline-block;width:100%;vertical-align:top;min-height:1.6em;animation:clxIn .28s ease-out both;animation-delay:' + Math.min(i * 70, 1400) + 'ms';
        m.appendChild(s);
        if (i < all.length - 1) m.appendChild(document.createTextNode('\n'));
      });
    } else { m.textContent = text; }
    row.appendChild(m);
    if (who === 'user') {
      var cpIcon = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
      var cp = document.createElement('button');
      cp.type = 'button'; cp.setAttribute('aria-label', 'Copy message');
      cp.style.cssText = 'align-self:flex-end;background:none;border:0;padding:6px 4px 0;margin:0;cursor:pointer;color:#8f919b;line-height:0';
      cp.innerHTML = cpIcon;
      cp.onclick = function () {
        var t = m.textContent || '';
        function ok() {
          cp.style.color = '#4ade80';
          cp.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
          setTimeout(function () { cp.style.color = '#8f919b'; cp.innerHTML = cpIcon; }, 1200);
        }
        function old() { var ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); ok(); }
        try { navigator.clipboard.writeText(t).then(ok, old); } catch (e) { old(); }
      };
      row.appendChild(cp);
    }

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

    // --- NEW: File Editor Card ---
    if (fileData && fileData.original !== undefined) { clxFileCard(row, fileData); row.__fd = fileData; }
    if (fileData && fileData.original === undefined) {
      var card = el('div');
      card.style.cssText = "margin-top:10px; background:#1e1e1e; border:1px solid #333; border-radius:8px; overflow:hidden; display:flex; flex-direction:column; width:100%;";
      
      var editor = document.createElement("textarea");
      editor.value = fileData.content;
      editor.style.cssText = "width:100%; min-height:250px; background:#1e1e1e; color:#d4d4d4; font-family:monospace; font-size:13px; padding:12px; border:none; outline:none; resize:vertical; white-space:pre; overflow-wrap:normal; overflow-x:auto;";
      card.appendChild(editor);

      var actions = el('div');
      actions.style.cssText = "display:flex; justify-content:flex-end; gap:10px; padding:10px; background:#252526; border-top:1px solid #333; flex-wrap:wrap;";

      // Reset Button
      var resetBtn = document.createElement("button");
      resetBtn.innerHTML = "↩️ Reset";
      resetBtn.style.cssText = "background:#4b5563; color:#fff; border:none; padding:6px 12px; border-radius:6px; cursor:pointer; font-size:12px; font-weight:bold; margin-right:auto;";
      resetBtn.onclick = function() {
        if (confirm("Undo all your changes and restore the original file?")) editor.value = fileData.content;
      };
      actions.appendChild(resetBtn);

      // Download Button
      var dlBtn = document.createElement("button");
      dlBtn.innerHTML = "⬇️ Download";
      dlBtn.style.cssText = "background:#3b82f6; color:#fff; border:none; padding:6px 12px; border-radius:6px; cursor:pointer; font-size:12px; font-weight:bold;";
      dlBtn.onclick = function() {
        var blob = new Blob([editor.value], {type: "text/plain"});
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = fileData.path.split("/").pop();
        a.click();
        URL.revokeObjectURL(url);
      };
      actions.appendChild(dlBtn);

      // Commit Button
      var commitBtn = document.createElement("button");
      commitBtn.innerHTML = "📤 Commit";
      commitBtn.style.cssText = "background:#10b981; color:#fff; border:none; padding:6px 12px; border-radius:6px; cursor:pointer; font-size:12px; font-weight:bold;";
      commitBtn.onclick = async function() {
        if (editor.value === fileData.content) return alert("You haven't made any changes to the file.");
        if (!confirm("Are you sure you want to save these changes to GitHub?")) return;

        commitBtn.innerHTML = "Committing...";
        commitBtn.disabled = true;
        
        try {
          var h = await authHeaders();
          var res = await fetch('/api/publish', {
            method: 'POST',
            headers: h,
            body: JSON.stringify({
              repo: fileData.repo,
              message: `Update ${fileData.path} via ChatLot`,
              files: [{ path: fileData.path, content: editor.value }]
            })
          });
          
          var data = await res.json();
          if (data.ok) {
            commitBtn.innerHTML = "✅ Committed!";
            commitBtn.style.background = "#059669";
            editor.disabled = true;
          } else {
            throw new Error(data.error || "Failed to commit");
          }
        } catch (e) {
          commitBtn.innerHTML = "❌ Failed";
          commitBtn.style.background = "#ef4444";
          commitBtn.disabled = false;
          alert("Commit failed: " + e.message);
        }
      };
      actions.appendChild(commitBtn);

      card.appendChild(actions);
      row.appendChild(card);
    }

    msgs.appendChild(row);
    msgs.scrollTop = msgs.scrollHeight;
  }

  function showThinking(text) { return showThinkingOld();
    var cmd = String(text || '').trim();
    if (!/^(read repo|read file|list commits|find|explain file|my repos|list repos|show my repos)\b/i.test(cmd)) { return showThinkingOld(); }
    var parts = cmd.split(/\s+/);
    var tgt = parts.slice(1).join(' ').replace(/^(repo|file|commits)\s+/i, '');
    var lines = ['function load(repo) {', '  const files = tree(repo);', '  for (const f of files) {', '    if (f.name.match(term)) {', '      return read(f.path);', '    }', '  }', '}', 'export default async () => {', '  await fetch(url, opts);', '  return parse(data);', '};', 'const rows = list.map(x => x.id);', 'if (!found) next();'];
    var code = lines.join('\n');
    var row = el('div', 'clx-row');
    row.id = 'clxThinking';
    row.innerHTML = '<div class="clx-tw"><div class="clx-tt">Thinking</div><div class="clx-tf"></div><div class="clx-tc"><div></div></div></div>';
    row.querySelector('.clx-tf').textContent = tgt;
    var full = code + "\n// found it\nconst name = 'app.js';\nconst total = 42;";
    var esc = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
    var hl = esc(full).replace(/(\/\/[^\n]*)|('[^']*')|\b(function|const|for|of|if|return|export|default|async|await)\b|\b([a-zA-Z_]+)(?=\()|\b(repo|files|f|term|url|opts|data|list|x|rows|found|name|total)\b|\b(\d+)\b/g, function (m, c, s, k, fn, v) {
      var col = c ? '#6a9955' : s ? '#ce9178' : k ? '#c586c0' : fn ? '#dcdcaa' : v ? '#9cdcfe' : '#b5cea8';
      return '<span style="color:' + col + '">' + m + '</span>';
    });
    row.querySelector('.clx-tc div').innerHTML = hl + '\n' + hl + '\n';
    msgs.appendChild(row);
    msgs.scrollTop = msgs.scrollHeight;
  }

  var clxQ = [], clxTimer = 0, clxWin = null, clxBody = null, clxLbl = null, clxWaiters = [];
  function clxHl(line) {
    var s = line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return s.replace(/(\/\/[^\n]*)|('[^']*'|"[^"]*")|\b(function|const|let|var|for|of|if|else|return|export|default|async|await|import|from|class|new)\b|\b(\d+)\b/g, function (m, c, st, k, n) {
      var col = c ? '#6a9955' : st ? '#ce9178' : k ? '#c586c0' : '#9cdcfe';
      return '<span style="color:' + col + '">' + m + '</span>';
    });
  }
  function clxEnsureWin() {
    if (clxWin && clxWin.parentNode) return;
    hideThinking();
    clxWin = el('div', 'clx-row'); clxWin.id = 'clxThinking';
    clxWin.innerHTML = '<div class="clx-tw clx-rt"><div class="clx-tt">Thinking</div><div class="clx-tf"></div><div class="clx-rb"></div></div>';
    clxLbl = clxWin.querySelector('.clx-tf'); clxBody = clxWin.querySelector('.clx-rb');
    msgs.appendChild(clxWin); msgs.scrollTop = msgs.scrollHeight;
  }
  function clxTick() {
    var it = clxQ.shift();
    if (!it) { clearInterval(clxTimer); clxTimer = 0; clxWaiters.splice(0).forEach(function (f) { f(); }); return; }
    if (it.label !== undefined) { if (clxLbl) clxLbl.textContent = it.label; return; }
    if (!clxBody) return;
    var d = document.createElement('div');
    if (it.code) d.innerHTML = clxHl(it.line || ' '); else d.textContent = it.line || ' ';
    clxBody.appendChild(d);
    while (clxBody.children.length > 60) clxBody.removeChild(clxBody.firstChild);
    clxBody.scrollTop = clxBody.scrollHeight;
  }
  function clxStep(s) {
    clxEnsureWin();
    var code = /\.[A-Za-z0-9]{1,5}$/.test(String(s.label || ''));
    clxQ.push({ label: s.label || '' });
    (s.lines || []).forEach(function (ln) { clxQ.push({ line: String(ln).slice(0, 160), code: code }); });
    if (!clxTimer) clxTimer = setInterval(clxTick, 28);
  }
  function clxIdle() { return new Promise(function (res) { if (!clxQ.length && !clxTimer) res(); else clxWaiters.push(res); }); }
  function readStream(r) {
    clxQ = []; clxWin = null;
    if (!r.body || !r.body.getReader || !/ndjson/i.test(r.headers.get('content-type') || '')) return r.json().catch(function () { return {}; });
    var rd = r.body.getReader(), dec = new TextDecoder(), buf = '', last = {};
    function take(line) {
      line = line.trim(); if (!line) return;
      var o; try { o = JSON.parse(line); } catch (e) { return; }
      if (o.t === 'step') clxStep(o); else last = o;
    }
    function pump() {
      return rd.read().then(function (x) {
        if (x.done) { buf.split('\n').forEach(take); return Promise.race([clxIdle(), new Promise(function (res) { setTimeout(res, 2500); })]).then(function () { clxQ = []; return last; }); }
        buf += dec.decode(x.value, { stream: true });
        var parts = buf.split('\n'); buf = parts.pop();
        parts.forEach(take);
        return pump();
      });
    }
    return pump();
  }
  function clxFileCard(row, fd) {
    var BTN = 'background:#22242b;color:#e5e6ea;border:0;border-radius:999px;padding:8px 14px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit';
    var isHtml = /\.(html?|svg)$/i.test(fd.path);
    var added = 0, removed = 0;
    (fd.changes || []).forEach(function (c) { removed += c.find ? c.find.split('\n').length : 0; added += c.rep ? c.rep.split('\n').length : 0; });
    var card = document.createElement('div');
    card.style.cssText = 'margin-top:10px;width:100%;max-width:560px;background:#14151a;border:1px solid #2c2d34;border-radius:14px;overflow:hidden';
    card.innerHTML =
      '<div style="padding:12px 14px;display:flex;align-items:center;gap:10px;border-bottom:1px solid #25262d"><div style="flex:1;min-width:0"><div class="fc-path" style="font:700 13px monospace;overflow-wrap:anywhere"></div><div class="fc-repo" style="font-size:11px;color:#8f919b;margin-top:2px"></div></div><div style="font:700 12px monospace;white-space:nowrap"><span style="color:#4ade80">+' + added + '</span> <span style="color:#f87171">-' + removed + '</span></div></div>' +
      '<div class="fc-tabs" style="display:flex;gap:8px;padding:10px 14px;flex-wrap:wrap"></div>' +
      '<div class="fc-panel" style="display:none;border-top:1px solid #25262d"></div>' +
      '<div class="fc-acts" style="display:flex;gap:8px;padding:10px 14px;flex-wrap:wrap;border-top:1px solid #25262d"></div>' +
      '<div class="fc-msg" style="display:none;padding:0 14px 12px;font-size:12px"></div>';
    card.querySelector('.fc-path').textContent = fd.path;
    card.querySelector('.fc-repo').textContent = fd.repo;
    var panel = card.querySelector('.fc-panel'), tabs = card.querySelector('.fc-tabs'), acts = card.querySelector('.fc-acts'), msg = card.querySelector('.fc-msg');
    var editor = document.createElement('textarea');
    editor.value = fd.content; editor.spellcheck = false;
    editor.style.cssText = 'display:block;width:100%;box-sizing:border-box;height:300px;background:#0f1013;color:#d4d4d4;border:0;padding:12px 14px;font:12px/18px monospace;resize:vertical;outline:none;white-space:pre;overflow:auto';
    var view = '';
    function say(t, bad) { msg.style.display = t ? 'block' : 'none'; msg.style.color = bad ? '#f87171' : '#4ade80'; msg.textContent = t || ''; }
    function show(name) {
      if (view === name) { panel.style.display = 'none'; view = ''; return; }
      view = name; panel.style.cssText = 'display:block;border-top:1px solid #25262d'; panel.innerHTML = '';
      if (name === 'edit') { panel.appendChild(editor); return; }
      if (name === 'changes') {
        var box = document.createElement('div'); box.style.cssText = 'max-height:320px;overflow:auto;padding:10px 14px;font:12px/18px monospace;white-space:pre';
        (fd.changes || []).forEach(function (c, i) {
          var hd = document.createElement('div'); hd.style.cssText = 'color:#8f919b;margin:' + (i ? '12px' : '0') + ' 0 4px'; hd.textContent = 'Change ' + (i + 1); box.appendChild(hd);
          c.find.split('\n').forEach(function (l) { var d = document.createElement('div'); d.style.cssText = 'background:#2a1618;color:#f87171'; d.textContent = '- ' + l; box.appendChild(d); });
          if (c.rep !== '') c.rep.split('\n').forEach(function (l) { var d = document.createElement('div'); d.style.cssText = 'background:#112a1a;color:#4ade80'; d.textContent = '+ ' + l; box.appendChild(d); });
        });
        panel.appendChild(box); return;
      }
      var bar = document.createElement('div'); bar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 14px;font-size:11px;color:#8f919b';
      bar.innerHTML = '<span>Linked CSS, JS and images do not load in this preview.</span>';
      var fs = document.createElement('button'); fs.type = 'button'; fs.textContent = 'Full screen'; fs.style.cssText = BTN; bar.appendChild(fs);
      var fr = document.createElement('iframe');
      fr.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals');
      fr.style.cssText = 'width:100%;height:55vh;border:0;background:#fff;display:block';
      var html = editor.value;
      if (/\.svg$/i.test(fd.path)) html = '<body style="margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh">' + html + '</body>';
      if (/\.(js|mjs|css)$/i.test(fd.path)) { clxRealPreview(fr, fd, editor, panel); } else if (false) {
        fr.srcdoc = '<body style="font-family:sans-serif;color:#555;padding:20px">Building preview...</body>';
        Promise.resolve(authHeaders()).then(function (h) {
          return fetch('/api/chatlot', { method: 'POST', headers: h, body: JSON.stringify({ action: 'preview', repo: fd.repo, path: fd.path, content: editor.value }) });
        }).then(function (r) { return r.json(); }).then(function (d) {
          if (!d || d.error || !d.html) throw new Error((d && d.error) || 'No preview');
          fr.srcdoc = d.html;
        }).catch(function (e) {
          fr.srcdoc = '<body style="font-family:sans-serif;color:#b00;padding:20px">' + String((e && e.message) || 'No preview').replace(/</g, '&lt;') + '</body>';
        });
      } else { fr.srcdoc = html; }
      fs.onclick = function () {
        var on = panel.getAttribute('data-full') !== '1';
        panel.setAttribute('data-full', on ? '1' : '0');
        panel.style.cssText = on ? 'display:flex;flex-direction:column;position:fixed;inset:0;z-index:100000;background:#14151a;padding-top:env(safe-area-inset-top,0px)' : 'display:block;border-top:1px solid #25262d';
        fr.style.height = on ? 'auto' : '55vh'; fr.style.flex = on ? '1' : '';
        fs.textContent = on ? 'Close' : 'Full screen';
      };
      panel.appendChild(bar); if (fr.__box) panel.appendChild(fr.__box); panel.appendChild(fr);
    }
    function mk(parent, label, fn, primary) { var b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.style.cssText = BTN + (primary ? ';background:#10b981;color:#04130c' : ''); b.onclick = fn; parent.appendChild(b); return b; }
    if (/\.(html?|svg|js|mjs|css)$/i.test(fd.path)) mk(tabs, 'Preview', function () { show('preview'); });
    mk(tabs, 'Changes', function () { show('changes'); });
    mk(tabs, 'Edit', function () { show('edit'); });
    mk(acts, 'Copy', function () {
      var t = editor.value;
      function ok() { say('Copied'); }
      function old() { var ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); ok(); }
      try { navigator.clipboard.writeText(t).then(ok, old); } catch (e) { old(); }
    });
    mk(acts, 'Download', function () {
      var url = URL.createObjectURL(new Blob([editor.value], { type: 'text/plain' }));
      var a = document.createElement('a'); a.href = url; a.download = fd.path.split('/').pop(); a.click(); URL.revokeObjectURL(url);
    });
    mk(acts, 'Reset', function () { editor.value = fd.content; say('Back to the version ChatLot made'); });
    var armed = 0, cb;
    cb = mk(acts, 'Commit', function () {
      if (editor.value === fd.original) { say('Nothing to commit. The file is the same as on GitHub.', true); return; }
      if (!armed) { armed = 1; cb.textContent = 'Tap again to commit'; setTimeout(function () { armed = 0; if (!cb.disabled) cb.textContent = 'Commit'; }, 4000); return; }
      armed = 0; cb.textContent = 'Committing...'; cb.disabled = true; say('');
      Promise.resolve(authHeaders()).then(function (h) {
        return fetch('/api/publish', { method: 'POST', headers: h, body: JSON.stringify({ repo: fd.repo, message: 'Update ' + fd.path + ' via ChatLot', files: [{ path: fd.path, content: editor.value }] }) });
      }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok && d.ok !== false, d: d }; }); }).then(function (x) {
        if (!x.ok) throw new Error((x.d && x.d.error) || 'Failed to commit');
        cb.textContent = 'Committed'; editor.disabled = true; say('Committed to ' + fd.repo);
      }).catch(function (e) { cb.disabled = false; cb.textContent = 'Commit'; say(e.message || 'Commit failed', true); });
    }, true);
    card.appendChild(msg);
    row.appendChild(card);
  }
  function clxRealPreview(fr, fd, editor, panel) {
    fr.style.display = 'none';
    var box = document.createElement('div');
    box.style.cssText = 'padding:14px;font-size:12px;line-height:1.6;color:#c9cad1';
    box.innerHTML = '<div style="margin-bottom:10px">This runs your whole page <b>with your real login</b>, so you do not need to sign in. Check the <b>Changes</b> tab first. Only run changes you trust.</div>';
    var go = document.createElement('button'); go.type = 'button'; go.textContent = 'Run preview';
    go.style.cssText = 'background:#10b981;color:#04130c;border:0;border-radius:999px;padding:10px 18px;font-weight:800;font-size:13px;cursor:pointer;font-family:inherit';
    box.appendChild(go);
    fr.__box = box;
    go.onclick = function () {
      go.disabled = true; go.textContent = 'Building...';
      Promise.resolve(authHeaders()).then(function (h) {
        return fetch('/api/chatlot', { method: 'POST', headers: h, body: JSON.stringify({ action: 'preview', real: true, repo: fd.repo, path: fd.path, content: editor.value }) });
      }).then(function (r) { return r.json(); }).then(function (d) {
        if (!d || d.error || !d.html) throw new Error((d && d.error) || 'No preview');
        fr.removeAttribute('sandbox');
        fr.onload = function () {
          fr.onload = null;
          try { var doc = fr.contentDocument; doc.open(); doc.write(d.html); doc.close(); } catch (e) { box.textContent = 'Could not start the preview: ' + e.message; fr.style.display = 'none'; return; }
          box.style.display = 'none'; fr.style.display = 'block';
        };
        fr.src = '/blank.html';
      }).catch(function (e) {
        go.disabled = false; go.textContent = 'Run preview';
        var er = document.createElement('div'); er.style.cssText = 'color:#f87171;margin-top:8px'; er.textContent = (e && e.message) || 'No preview'; box.appendChild(er);
      });
    };
  }
  var cs = { busy: 0, timer: 0 };
  function csJ(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function csS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function csTitle(list) { for (var i = 0; i < list.length; i++) if (list[i].w === 'user' && list[i].t) return list[i].t.slice(0, 40); return ''; }
  function csPlain(list) { return (list || []).map(function (x) { return { w: x.w, t: String(x.t || '').slice(0, 8000) }; }).slice(-150); }
  function csApi(body) {
    return Promise.resolve(authHeaders()).then(function (h) {
      return fetch('/api/chatlot', { method: 'POST', headers: h, body: JSON.stringify(Object.assign({ action: 'chats' }, body)) });
    }).then(function (r) { return r.json(); });
  }
  window.clxMarkDel = function (id) { var d = csJ('clx_del', []); if (d.indexOf(id) < 0) d.push(id); csS('clx_del', d); };
  function csPush() {
    var sig = csJ('clx_sig', {}), del = csJ('clx_del', []), jobs = [];
    var cur = csJ('clx_chat', []), curT = csJ('clx_cur_t', 0);
    if (!curT && csTitle(cur)) { curT = Date.now(); csS('clx_cur_t', curT); }
    var docs = [{ id: 'cur', title: csTitle(cur), t: curT, msgs: cur }];
    csJ('clx_chats', []).forEach(function (c) { docs.push({ id: c.id, title: c.title, t: c.t || 0, msgs: c.msgs }); });
    docs.forEach(function (d) {
      if (!d.msgs || !d.msgs.length) return;
      if (d.id === 'cur' && !csTitle(cur)) return;
      var s = d.t + ':' + d.msgs.length;
      if (sig[d.id] === s) return;
      jobs.push(csApi({ op: 'put', id: d.id, title: d.title || '', t: d.t, msgs: csPlain(d.msgs) }).then(function (r) { if (r && !r.error) { sig[d.id] = s; if (d.id === 'cur') csS('clx_cur_base', d.t); } }));
    });
    if (!csTitle(cur) && sig.cur) jobs.push(csApi({ op: 'del', id: 'cur' }).then(function (r) { if (r && !r.error) { delete sig.cur; csS('clx_cur_base', csJ('clx_cur_t', 0)); } }));
    del.slice().forEach(function (id) { jobs.push(csApi({ op: 'del', id: id }).then(function (r) { if (r && !r.error) del = del.filter(function (x) { return x !== id; }); })); });
    return Promise.all(jobs).then(function () { csS('clx_sig', sig); csS('clx_del', del); });
  }
  function csReload() {
    if (typeof msgs === 'undefined' || !msgs || sending) return;
    window.__clxLoading = true;
    msgs.innerHTML = '';
    var list = csJ('clx_chat', []);
    if (!list.length) addMsg('bot', WELCOME);
    else list.forEach(function (x) { addMsg(x.w, x.t, x.i, x.f); });
    msgs.querySelectorAll('.clx-row').forEach(function (r) { r.style.animation = 'none'; });
    setTimeout(function () { window.__clxLoading = false; }, 50);
  }
  function csPull() {
    if (cs.busy) return Promise.resolve();
    cs.busy = 1;
    return csApi({ op: 'list' }).then(function (r) {
      if (!r || !Array.isArray(r.chats)) return;
      var sig = csJ('clx_sig', {}), delq = csJ('clx_del', []), arch = csJ('clx_chats', []);
      var cur = csJ('clx_chat', []), curT = csJ('clx_cur_t', 0), base = csJ('clx_cur_base', 0), reload = false;
      r.chats.forEach(function (d) {
        if (d.id === 'cur') {
          if (d.t > curT && !sending) {
            if (csTitle(cur) && (curT !== base || curT === 0)) arch.unshift({ id: 'l' + Date.now(), title: csTitle(cur), msgs: cur, t: Date.now() });
            cur = d.del ? [] : (d.msgs || []);
            curT = d.t; base = d.t; reload = true;
            if (d.del) delete sig.cur; else sig.cur = d.t + ':' + (d.msgs || []).length;
            csS('clx_chat', cur); csS('clx_cur_t', curT); csS('clx_cur_base', base);
          }
          return;
        }
        var i = -1; arch.forEach(function (c, k) { if (c.id === d.id) i = k; });
        if (d.del) { if (i > -1) arch.splice(i, 1); delete sig[d.id]; return; }
        if (delq.indexOf(d.id) > -1) return;
        var item = { id: d.id, title: d.title || 'Chat', msgs: d.msgs || [], t: d.t };
        if (i < 0) { arch.push(item); sig[d.id] = d.t + ':' + item.msgs.length; }
        else if (d.t > (arch[i].t || 0)) { arch[i] = item; sig[d.id] = d.t + ':' + item.msgs.length; }
      });
      arch.sort(function (a, b) { return (b.t || 0) - (a.t || 0); });
      csS('clx_chats', arch.slice(0, 30)); csS('clx_sig', sig);
      if (reload) csReload();
    }).catch(function () {}).then(function () { cs.busy = 0; return csPush().catch(function () {}); });
  }
  window.clxSyncSoon = function () { clearTimeout(cs.timer); cs.timer = setTimeout(function () { csPush().catch(function () {}); }, 2500); };
  window.clxSyncPull = function () { return csPull(); };
  setInterval(function () { if (root && root.classList.contains('open') && !sending && document.visibilityState === 'visible') csPull(); }, 25000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && root && root.classList.contains('open') && !sending) csPull(); });
  var cms = null, cmsList = [], cmsBusy = false;
  var CMS_PRESETS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-2.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.8-flash'];
  function cmsApi(body) {
    return Promise.resolve(authHeaders()).then(function (h) {
      return fetch('/api/chatlot', { method: 'POST', headers: h, body: JSON.stringify(Object.assign({ action: 'models' }, body)) });
    }).then(function (r) { return r.json(); });
  }
  function cmsSay(t, bad) { var m = cms.querySelector('.ms-msg'); m.textContent = t || ''; m.style.color = bad ? '#f87171' : '#4ade80'; }
  function cmsPaint() {
    var list = cms.querySelector('.ms-list'); list.innerHTML = '';
    cmsList.forEach(function (m, i) {
      var row = document.createElement('div'); row.className = 'ms-row';
      var t = document.createElement('div'); t.className = 'ms-t';
      var s = document.createElement('small'); s.textContent = i === 0 ? 'MAIN' : 'BACKUP ' + i;
      var b = document.createElement('b'); b.textContent = m;
      t.appendChild(s); t.appendChild(b); row.appendChild(t);
      if (i > 0) { var up = document.createElement('button'); up.type = 'button'; up.className = 'ms-b'; up.textContent = '\u2191'; up.setAttribute('aria-label', 'Move up'); up.onclick = function () { cmsDo({ op: 'up', id: m }); }; row.appendChild(up); }
      if (cmsList.length > 1) { var rm = document.createElement('button'); rm.type = 'button'; rm.className = 'ms-b'; rm.textContent = '\u2715'; rm.setAttribute('aria-label', 'Remove'); rm.onclick = function () { cmsDo({ op: 'remove', id: m }); }; row.appendChild(rm); }
      list.appendChild(row);
    });
  }
  function cmsDo(body) {
    if (cmsBusy) return null;
    cmsBusy = true; cmsSay('');
    return cmsApi(body).then(function (r) {
      if (r && r.models) { cmsList = r.models; cmsPaint(); }
      if (r && r.error) cmsSay(r.error, true);
      else if (body.op === 'add') { cms.querySelector('input').value = ''; cmsSay('Added'); }
    }).catch(function () { cmsSay('Could not reach the server', true); }).then(function () { cmsBusy = false; });
  }
  function cmsClose() { cms.classList.remove('show'); setTimeout(function () { cms.classList.remove('open'); }, 260); }
  function cmsBuild() {
    if (cms) return;
    var st = document.createElement('style');
    st.textContent = [
      '#clxMs{display:none;position:absolute;inset:0;z-index:7;background:rgba(0,0,0,.45)}',
      '#clxMs.open{display:block}',
      '#clxMs .ms-sheet{position:absolute;left:0;right:0;bottom:0;max-width:560px;margin:0 auto;max-height:78%;display:flex;flex-direction:column;background:#17181d;border-radius:22px 22px 0 0;box-shadow:0 -12px 40px rgba(0,0,0,.55);transform:translateY(100%);transition:transform .26s cubic-bezier(.2,.8,.25,1);padding-bottom:env(safe-area-inset-bottom,0px)}',
      '#clxMs.show .ms-sheet{transform:none}',
      '#clxMs .ms-grip{width:38px;height:4px;border-radius:2px;background:#3a3b43;margin:10px auto 6px;flex-shrink:0}',
      '#clxMs .ms-h{padding:4px 18px 10px;flex-shrink:0}',
      '#clxMs .ms-h b{display:block;font-size:17px;color:#E9E7E2}',
      '#clxMs .ms-h span{display:block;font-size:12px;color:#8f919b;margin-top:4px;line-height:1.5}',
      '#clxMs .ms-list{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:4px 14px 8px}',
      '#clxMs .ms-row{display:flex;align-items:center;gap:10px;background:#1e2026;border-radius:14px;padding:11px 12px;margin-bottom:8px}',
      '#clxMs .ms-t{flex:1;min-width:0}',
      '#clxMs .ms-t small{display:block;font-size:10px;font-weight:800;letter-spacing:.6px;color:#8f919b}',
      '#clxMs .ms-t b{display:block;font:600 13px monospace;color:#E9E7E2;overflow-wrap:anywhere;margin-top:2px}',
      '#clxMs .ms-b{background:#272932;color:#c9cad1;border:0;border-radius:10px;width:34px;height:34px;font-size:15px;cursor:pointer;flex-shrink:0}',
      '#clxMs .ms-f{flex-shrink:0;padding:10px 14px 12px;border-top:1px solid #25262d}',
      '#clxMs .ms-add{display:flex;gap:8px}',
      '#clxMs .ms-add input{flex:1;min-width:0;background:#1e2026;border:1px solid #2c2d34;color:#E9E7E2;border-radius:12px;padding:11px 12px;font:13px monospace;outline:none}',
      '#clxMs .ms-add button{background:#E9E7E2;color:#0a0a0a;border:0;border-radius:12px;padding:0 16px;font-weight:800;font-size:13px;cursor:pointer}',
      '#clxMs .ms-chips{display:flex;gap:6px;overflow-x:auto;margin-top:8px;padding-bottom:2px}',
      '#clxMs .ms-chips button{flex-shrink:0;background:#22242b;color:#c9cad1;border:0;border-radius:999px;padding:6px 11px;font:11px monospace;cursor:pointer}',
      '#clxMs .ms-msg{font-size:12px;margin-top:8px}'
    ].join('');
    document.head.appendChild(st);
    cms = document.createElement('div'); cms.id = 'clxMs';
    cms.innerHTML = '<div class="ms-sheet"><div class="ms-grip"></div><div class="ms-h"><b>Models</b><span>ChatLot asks the Main model first. If it hits its limit or fails, it tries the next one. You can have 1 main model and 5 backups.</span></div><div class="ms-list"></div><div class="ms-f"><div class="ms-add"><input type="text" placeholder="gemini-3.1-flash-lite" autocapitalize="none" autocomplete="off" spellcheck="false"><button type="button">Add</button></div><div class="ms-chips"></div><div class="ms-msg"></div></div></div>';
    root.appendChild(cms);
    var inp = cms.querySelector('input'), addBtn = cms.querySelector('.ms-add button'), chips = cms.querySelector('.ms-chips');
    CMS_PRESETS.forEach(function (p) { var c = document.createElement('button'); c.type = 'button'; c.textContent = p; c.onclick = function () { inp.value = p; }; chips.appendChild(c); });
    function add() { var v = inp.value.trim(); if (!v) return; addBtn.textContent = '...'; Promise.resolve(cmsDo({ op: 'add', id: v })).then(function () { addBtn.textContent = 'Add'; }); }
    addBtn.onclick = add;
    inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); add(); } };
    cms.addEventListener('click', function (e) { if (e.target === cms) cmsClose(); });
    var sheet = cms.querySelector('.ms-sheet'), y0 = 0, dy = 0, drag = false;
    function ds(e) { y0 = e.touches[0].clientY; dy = 0; drag = true; sheet.style.transition = 'none'; }
    function dm(e) { if (!drag) return; dy = Math.max(0, e.touches[0].clientY - y0); sheet.style.transform = 'translateY(' + dy + 'px)'; }
    function de() { if (!drag) return; drag = false; sheet.style.transition = ''; sheet.style.transform = ''; if (dy > 80) cmsClose(); }
    [cms.querySelector('.ms-grip'), cms.querySelector('.ms-h')].forEach(function (n) { n.addEventListener('touchstart', ds, { passive: true }); n.addEventListener('touchmove', dm, { passive: true }); n.addEventListener('touchend', de); });
  }
  window.clxModelsOpen = function () {
    cmsBuild();
    cms.classList.add('open'); void cms.offsetWidth; cms.classList.add('show');
    cmsSay('');
    cmsApi({ op: 'get' }).then(function (r) { if (r && r.models) { cmsList = r.models; cmsPaint(); } }).catch(function () { cmsSay('Could not load your models', true); });
  };
  function showThinkingOld() {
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
    if (u) {
      // If we have a user, get the fresh token
      return u.getIdToken(true).then(function (t) { 
        h.Authorization = 'Bearer ' + t; 
        return h; 
      });
    }
    var k = '', s = '';
    try { k = localStorage.getItem('mb_api_key') || ''; s = localStorage.getItem('mb_api_secret') || ''; } catch (e) {}
    if (k && s) { 
      h['x-api-key'] = k; 
      h['x-api-secret'] = s; 
      return Promise.resolve(h); 
    }
    return Promise.reject(new Error('Please go to the Home tab and sign in to Multi Bundle first.'));
  }

  function send(text) {
    if (!text || sending) return;
    addMsg('user', text);
    input.value = '';
    sending = true;
    sendBtn.disabled = true;
    showThinking(text);
    authHeaders().then(function (h) {
      h['x-stream'] = '1';
      var hist = Array.prototype.slice.call(msgs.querySelectorAll('.clx-msg')).slice(-61, -1).map(function (n) { return { role: n.classList.contains('user') ? 'user' : 'bot', text: (n.textContent || '').slice(0, 2000) }; });
      return fetch('/api/chatlot', { method: 'POST', headers: h, body: JSON.stringify({ message: text, history: hist }) });
    }).then(function (r) {
      return readStream(r).then(function (d) {
        return { ok: r.ok && d.ok !== false, status: r.status, data: d };
      });
    }).then(function (x) {
      hideThinking();
      if (!x.ok) {
        addMsg('system', '⚠️ ' + (x.data.error || ('HTTP ' + x.status)));
        return;
      }
      addMsg('bot', x.data.text || '(no response)', x.data.image ? [x.data.image] : [], x.data.file);
      if (Array.isArray(x.data.repos)) {
        x.data.repos.forEach(function (r) {
          addMsg('system', (r.private ? '🔒 ' : '📦 ') + r.full_name + ' — ' + (r.language || 'n/a')); if (msgs.lastChild) msgs.lastChild.style.animationDelay = (100 + Math.min(x.data.repos.indexOf(r), 12) * 60) + 'ms';
        });
      }
    }).catch(function (e) {
      hideThinking();
      addMsg('system', '⚠️ ' + (e && e.message ? e.message : e));
    }).then(function () {
      sending = false;
      sendBtn.disabled = false;
      if (window.matchMedia && window.matchMedia('(min-width:850px)').matches) input.focus();
    });
  }

  function uploadFile(file) {
    if (!file) return;
    addMsg('system', 'Reading file: ' + file.name + '... Please wait.');
    file.text().then(function (txt) {
      return authHeaders().then(function (h) {
        return fetch('/api/train', {
          method: 'POST',
          headers: h,
          body: JSON.stringify({ text: txt })
        });
      }).then(function (r) {
        return r.json().then(function(data) {
           if (!r.ok) throw new Error(data.error || 'Training failed');
           addMsg('bot', '✅ Success! I learned ' + data.learned + ' new conversations from "' + file.name + '".');
        });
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

    /* ===== chats, long-press delete, SVG icons ===== */
    (function () {
      var IC = {
        menu: '<path d="M4 7h16"/><path d="M4 12h11"/><path d="M4 17h16"/>',
        x: '<path d="M6 6l12 12"/><path d="M18 6L6 18"/>',
        plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
        edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
        chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
        folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
        book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
        commit: '<circle cx="12" cy="12" r="4"/><path d="M1.05 12H8"/><path d="M16 12h6.95"/>',
        file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
        back: '<path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/>',
        trash: '<path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>'
      };
      function ic(n) {
        return '<svg class="clxx-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + IC[n] + '</svg>';
      }

      var st2 = document.createElement('style');
      st2.textContent = [
        '#clxClose{display:flex!important}',
        '#clxRoot .clx-head{justify-content:space-between}',
        '#clxMenu{margin-right:auto}',
        '#clxRoot .clx-head .clx-ico{width:46px;height:46px;color:#E9E7E2;border:0;background:transparent}',
        '#clxRoot .clxx-ic{width:26px;height:26px;flex-shrink:0;color:#E9E7E2}',
        '#clxRoot .clx-head .clxx-ic{width:30px;height:30px}',
        '#clxPlus .clxx-ic{width:30px;height:30px}',
        '.clxx-item{display:flex;align-items:center;gap:14px;width:100%;text-align:left;background:transparent;border:0;color:#E9E7E2;font-size:16px;padding:12px 10px;border-radius:12px;cursor:pointer}',
        '.clxx-item:active{background:#25262d}',
        '.clxx-row{position:relative;display:flex;align-items:center;gap:8px;border-radius:12px;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:pan-y}',
        '.clxx-row.cur{background:#1d1e25}',
        '.clxx-main{flex:1;min-width:0;display:flex;align-items:center;gap:14px;padding:12px 10px;color:#E9E7E2;font-size:16px;cursor:pointer}',
        '.clxx-main span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.clxx-del{display:none;align-items:center;gap:6px;background:#3a1d1d;color:#ff8a80;border:0;border-radius:10px;padding:8px 12px;font-size:14px;margin-right:6px;cursor:pointer;flex-shrink:0}',
        '#clxRoot .clxx-del .clxx-ic{width:20px;height:20px;color:#ff8a80}',
        '.clxx-row.show-del .clxx-del{display:flex}',
        '.clxx-empty{color:#8f919b;font-size:13px;padding:6px 12px}'
      ].join('\n');
      document.head.appendChild(st2);

      /* header + form icons */
      var head = root.querySelector('.clx-head');
      var menuBtn = document.getElementById('clxMenu');
      var closeBtn = document.getElementById('clxClose');
      menuBtn.innerHTML = ic('menu');
      closeBtn.innerHTML = ic('x');
      document.getElementById('clxPlus').innerHTML = ic('plus');
      var newBtn = document.createElement('button');
      newBtn.type = 'button';
      newBtn.className = 'clx-ico';
      newBtn.id = 'clxNew';
      newBtn.setAttribute('aria-label', 'New chat');
      newBtn.innerHTML = ic('plus');
      head.insertBefore(newBtn, closeBtn);

      /* menu content */
      drawer = document.getElementById('clxDrawer');
      drawer.innerHTML =
        '<button type="button" class="clxx-item" data-clx="new">' + ic('edit') + '<span>New chat</span></button>' +
        '<div class="clx-dh">CHATS</div>' +
        '<div id="clxChats"></div>' +
        '<div class="clx-sep"></div>' +
        '<div class="clx-dh">QUICK</div>' +
        '<button type="button" class="clxx-item" data-clx="send" data-text="my repos">' + ic('folder') + '<span>My repos</span></button>' +
        '<button type="button" class="clxx-item" data-clx="fill" data-text="read repo ">' + ic('book') + '<span>Read a repo</span></button>' +
        '<button type="button" class="clxx-item" data-clx="fill" data-text="list commits ">' + ic('commit') + '<span>List commits</span></button>' +
        '<button type="button" class="clxx-item" data-clx="fill" data-text="read file ">' + ic('file') + '<span>Read a file</span></button>' +
        '<button type="button" class="clxx-item" data-clx="fill" data-text="define ">' + ic('search') + '<span>Define a word</span></button>' +
        '<button type="button" class="clxx-item" data-clx="models"><svg class="clxx-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></svg><span>Models</span></button>' +
        '<div class="clx-sep"></div>' +
        '<button type="button" class="clxx-item" data-clx="close">' + ic('back') + '<span>Back to Multi Bundle</span></button>';

      /* chat storage: current chat = clx_chat (saved automatically), older chats = clx_chats */
      function getArch() { try { return JSON.parse(localStorage.getItem('clx_chats') || '[]'); } catch (e) { return []; } }
      function setArch(a) { try { localStorage.setItem('clx_chats', JSON.stringify(a.slice(0, 30))); } catch (e) {} if (window.clxSyncSoon) window.clxSyncSoon(); }
      function snapshot() {
        var out = [];
        msgs.querySelectorAll('.clx-row').forEach(function (r) {
          var m = r.querySelector('.clx-msg');
          if (!m) return;
          var imgs = [].map.call(r.querySelectorAll('.clx-gal img'), function (i) { return i.src; });
          out.push({ w: m.className.replace('clx-msg', '').trim(), t: m.textContent, i: imgs });
        });
        return out;
      }
      function titleOf(list) {
        for (var i = 0; i < list.length; i++) if (list[i].w === 'user' && list[i].t) return list[i].t.slice(0, 40);
        return '';
      }
      function loadMsgs(list) {
        msgs.innerHTML = '';
        if (!list.length) { addMsg('bot', WELCOME); return; }
        list.forEach(function (x) { addMsg(x.w, x.t, x.i); }); msgs.querySelectorAll('.clx-row').forEach(function (r) { r.style.animation = 'none'; });
      }
      function archiveCurrent(arch) {
        var cur = snapshot();
        if (titleOf(cur)) arch.unshift({ id: String(Date.now()), title: titleOf(cur), msgs: cur, t: Date.now() });
        return arch;
      }
      function newChat() {
        if (sending) return;
        setArch(archiveCurrent(getArch()));
        loadMsgs([]);
        closeDrawer();
        setTimeout(function () { input.focus(); }, 150);
      }
      function switchTo(id) {
        if (sending) return;
        var arch = getArch(), idx = -1;
        for (var i = 0; i < arch.length; i++) if (arch[i].id === id) idx = i;
        if (idx < 0) return;
        var chat = arch.splice(idx, 1)[0];
        if (window.clxMarkDel) window.clxMarkDel(id);
        setArch(archiveCurrent(arch));
        loadMsgs(chat.msgs || []);
        closeDrawer();
      }
      function deleteChat(id) {
        if (id === 'cur') { if (sending) return; loadMsgs([]); }
        else { if (window.clxMarkDel) window.clxMarkDel(id); setArch(getArch().filter(function (c) { return c.id !== id; })); }
        renderList();
      }
      function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
      function rowHtml(id, title, cur) {
        return '<div class="clxx-row' + (cur ? ' cur' : '') + '" data-id="' + id + '">' +
          '<div class="clxx-main">' + ic('chat') + '<span>' + esc(title) + '</span></div>' +
          '<button type="button" class="clxx-del" data-id="' + id + '">' + ic('trash') + '<span>Delete</span></button></div>';
      }
      function renderList() {
        var box = document.getElementById('clxChats');
        if (!box) return;
        var html = '', cur = snapshot();
        if (titleOf(cur)) html += rowHtml('cur', titleOf(cur), true);
        getArch().forEach(function (c) { html += rowHtml(c.id, c.title || 'Chat', false); });
        box.innerHTML = html || '<div class="clxx-empty">No chats yet</div>';
      }
      function clearDel() {
        drawer.querySelectorAll('.clxx-row.show-del').forEach(function (r) { r.classList.remove('show-del'); });
      }

      menuBtn.addEventListener('click', renderList);
      newBtn.addEventListener('click', newChat);

      /* long press on a chat shows its Delete button */
      var lpTimer = null, lpFired = false, lpX = 0, lpY = 0;
      function cancelLp() { clearTimeout(lpTimer); }
      drawer.addEventListener('touchstart', function (e) {
        var row = e.target.closest ? e.target.closest('.clxx-row') : null;
        if (!row) return;
        lpFired = false;
        var t = e.touches[0]; lpX = t.clientX; lpY = t.clientY;
        cancelLp();
        lpTimer = setTimeout(function () { lpFired = true; clearDel(); row.classList.add('show-del'); }, 500);
      }, { passive: true });
      drawer.addEventListener('touchmove', function (e) {
        var t = e.touches[0];
        if (Math.abs(t.clientX - lpX) > 10 || Math.abs(t.clientY - lpY) > 10) cancelLp();
      }, { passive: true });
      drawer.addEventListener('touchend', cancelLp);
      drawer.addEventListener('touchcancel', cancelLp);
      drawer.addEventListener('click', function (e) {
        if (lpFired) { lpFired = false; return; }
        var del = e.target.closest('.clxx-del');
        if (del) { deleteChat(del.getAttribute('data-id')); return; }
        var main = e.target.closest('.clxx-main');
        if (main) {
          var id = main.parentNode.getAttribute('data-id');
          if (id === 'cur') closeDrawer(); else switchTo(id);
          return;
        }
        var b = e.target.closest('[data-clx]');
        if (!b) { clearDel(); return; }
        var act = b.getAttribute('data-clx');
        var txt = b.getAttribute('data-text') || '';
        if (act === 'new') { newChat(); return; }
        closeDrawer();
        if (act === 'send') send(txt);
        else if (act === 'fill') { input.value = txt; input.focus(); }
        else if (act === 'close') closeChat();
        else if (act === 'models') { if (window.clxModelsOpen) window.clxModelsOpen(); }
      });
    })();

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
        var fi = 0; for (var q = out.length - 1; q >= 0; q--) { if (out[q].f) { fi++; if (fi > 2) delete out[q].f; } }
        var oi = 0; msgs.querySelectorAll('.clx-row').forEach(function (r) { if (!r.querySelector('.clx-msg')) return; if (r.__fd && out[oi]) out[oi].f = r.__fd; oi++; });
        var fi = 0; for (var q = out.length - 1; q >= 0; q--) { if (out[q].f) { fi++; if (fi > 2) delete out[q].f; } }
        localStorage.setItem('clx_chat', JSON.stringify(out.slice(-100)));
        if (!window.__clxLoading) { localStorage.setItem('clx_cur_t', String(Date.now())); if (window.clxSyncSoon) window.clxSyncSoon(); }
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
          saved.forEach(function (x) { addMsg(x.w, x.t, x.i, x.f); }); msgs.querySelectorAll('.clx-row').forEach(function (r) { r.style.animation = 'none'; });
        }
      } catch (e) {}
    }
    if (window.clxSyncPull) window.clxSyncPull();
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