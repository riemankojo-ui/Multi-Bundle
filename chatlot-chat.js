(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function() {
    var authScreen = document.getElementById('authScreen');
    var chatScreen = document.getElementById('chatScreen');
    var messagesEl = document.getElementById('messages');
    var input      = document.getElementById('input');
    var sendBtn    = document.getElementById('sendBtn');
    var keyInput   = document.getElementById('keyInput');
    var secretInput= document.getElementById('secretInput');
    var backBtn    = document.getElementById('backBtn');
    
    var apiKey = localStorage.getItem('mb_api_key') || '';
    var apiSecret = localStorage.getItem('mb_api_secret') || '';

    if (backBtn) {
      backBtn.onclick = function () {
        location.href = '/';
      };
    }

    function addMsg(who, text) {
      var d = document.createElement('div');
      d.className = 'msg ' + who;
      d.textContent = text;
      messagesEl.appendChild(d);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function showThinking() {
      var d = document.createElement('div');
      d.id = 'thinking';
      d.className = 'thinking';
      d.innerHTML = '<div class="dot"></div><div class="dot"></div><div class="dot"></div>';
      messagesEl.appendChild(d);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function hideThinking() {
      var t = document.getElementById('thinking');
      if (t) t.remove();
    }

    async function send(text) {
      if (!text) return;
      addMsg('user', text);
      input.value = '';
      sendBtn.disabled = true;
      showThinking();

      try {
        var r = await fetch('/api/chatlot', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'x-api-secret': apiSecret
          },
          body: JSON.stringify({ message: text })
        });
        
        var data = await r.json().catch(function () { return {}; });
        hideThinking();
        
        if (!r.ok) {
          addMsg('system', '⚠️ ' + (data.error || ('HTTP ' + r.status)));
        } else {
          addMsg('bot', data.text || '(no response)');
          
          // If it's a repo list, print them out line by line
          if (Array.isArray(data.repos) && data.repos.length) {
            data.repos.forEach(function(r) {
              addMsg('system', (r.private ? '🔒 ' : '📦 ') + r.full_name + ' — ' + (r.language || 'n/a'));
            });
          }
        }
      } catch (e) {
        hideThinking();
        addMsg('system', '⚠️ ' + (e && e.message ? e.message : e));
      }
      sendBtn.disabled = false;
      input.focus();
    }

    function showChat() {
      authScreen.style.display = 'none';
      chatScreen.style.display = 'flex';
      addMsg('bot', "Hello! I am connected to your Multi Bundle API.\n\nTry:\n• my repos\n• read repo owner/name\n• list commits owner/name\n• read file owner/name package.json");
      input.focus();
    }

    document.getElementById('connectBtn').onclick = function() {
      var k = keyInput.value.trim();
      var s = secretInput.value.trim();
      if (!k.startsWith('wkml_') || !s) {
        alert('Key must start with wkml_ and the secret cannot be empty.');
        return;
      }
      apiKey = k;
      apiSecret = s;
      localStorage.setItem('mb_api_key', apiKey);
      localStorage.setItem('mb_api_secret', apiSecret);
      showChat();
    };

    sendBtn.onclick = function () { send(input.value.trim()); };
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { 
        e.preventDefault(); 
        send(input.value.trim()); 
      }
    });

    // Start screen logic
    if (apiKey && apiSecret) {
      showChat();
    } else {
      authScreen.style.display = 'flex';
    }
  });
})();