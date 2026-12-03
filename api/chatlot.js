const admin = require('firebase-admin');
const { requireAuth } = require('./_auth');
const { getGithubToken, gh } = require('./_github');
const STOP = new Set('a an the is are am i you me my we to of in on for it and or can could would please do does did how what that this with your'.split(' '));
const kNorm = (s) => { const t = String(s).toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean); const f = t.filter((w) => !STOP.has(w)); return f.length ? f : t; };
function kScore(msg, q) { const a = new Set(kNorm(msg)), b = new Set(kNorm(q)); if (!a.size || !b.size) return 0; let n = 0; b.forEach((w) => { if (a.has(w)) n++; }); let score = n / Math.sqrt(a.size * b.size); if (n === 1 && b.size > 1) score = score * 0.5; return score; }
function kAnswer(msg) { let best = 0, ans = null; for (const e of KB) for (const q of (e.q || [])) { const s = kScore(msg, q); if (s > best) { best = s; ans = e.a; } } return best >= 0.5 ? ans : null; }

/* ---------- memory (users/<uid>/chatlot) ---------- */
async function remember(uid, key, value) {
  try {
    const k = String(key).slice(0, 200);
    await admin.firestore().collection(`users/${uid}/chatlot`).doc(encodeURIComponent(k)).set({
      key: k,
      value: typeof value === 'string' ? value : JSON.stringify(value),
      updatedAt: Date.now(),
    }, { merge: true });
  } catch (e) {}
}

async function recall(uid, key) {
  try {
    const d = await admin.firestore().collection(`users/${uid}/chatlot`).doc(encodeURIComponent(key)).get();
    return d.exists ? d.data().value : null;
  } catch (e) { return null; }
}

/* ---------- API-key callers may only touch their allowed repos ---------- */
async function allowedRepos(req) {
  const key = req.headers['x-api-key'];
  if (!key) return null; // signed-in owner: no limit
  const doc = await admin.firestore().collection('apiKeys').doc(String(key)).get();
  const repos = doc.exists && Array.isArray(doc.data().repos) ? doc.data().repos : [];
  return repos.map(r => String(r).toLowerCase());
}

async function handle(req, uid, message) {
  const text = String(message || '').trim();
  let m;
  if (!text) return { text: 'Say something, or try "my repos".' };

  const limit = await allowedRepos(req);
  const repoOk = (repo) => !limit || limit.includes(String(repo).toLowerCase());

  // 1. Greeting
  if (/^(hi|hello|hey|good (morning|afternoon|evening))\b/i.test(text)) {
    const name = await recall(uid, 'name');
    return { text: name ? `Hello again, ${name}!` : 'Hello! Tell me your name ("my name is ..."), or try "my repos".' };
  }

  // 2. Learn name
  m = text.match(/(?:my name is|call me)\s+([a-zA-Z]+)/i);
  if (m) {
    await remember(uid, 'name', m[1]);
    return { text: `Nice to meet you, ${m[1]}. I'll remember that.` };
  }

  // 2b. Taught answers (from Firestore Database)
  if (!/^(my\s+)?repos?(itories)?$/i.test(text) && !/^(define|search)\s/i.test(text) && !/[\w.-]+\/[\w.-]+/.test(text) && !/replace\s/i.test(text)) {
    try {
      const snap = await admin.firestore().collection(`users/${uid}/chatlot`).get();
      let best = 0, bestAnswers = null;
      
      snap.forEach(doc => {
        const d = doc.data();
        // Now checking for d.answers (array) or d.a (single string fallback)
        if (d.q && (d.answers || d.a)) {
          const s = kScore(text, d.q);
          if (s > best) { 
            best = s; 
            bestAnswers = d.answers || [d.a]; 
          }
        }
      });
      
      if (best >= 0.6 && bestAnswers && bestAnswers.length > 0) {
        // Pick a random answer from the list
        const randomAnswer = bestAnswers[Math.floor(Math.random() * bestAnswers.length)];
        return { text: randomAnswer };
      }
    } catch (e) {}
  }

  // 3. My repos
  if (/\brepos(?:itories)?\b|\brepo\b/i.test(text) && !/[\w.-]+\/[\w.-]+/.test(text)) {
    const token = await getGithubToken(uid);
    if (!token) return { text: 'Connect GitHub first in Multi Bundle (GitHub tab).' };
    const r = await gh(token, '/user/repos?per_page=40&sort=updated');
    if (!r.ok) return { text: `Couldn't list your repos (${r.status}).` };
    let list = Array.isArray(r.data) ? r.data : [];
    if (limit) list = list.filter(x => limit.includes(String(x.full_name).toLowerCase()));
    return {
      text: list.length ? `You have ${list.length} recent repos:` : 'No repos found.',
      repos: list.map(x => ({ full_name: x.full_name, private: !!x.private, language: x.language })),
    };
  }

  // 3b. List commits
  m = text.match(/(?:list|show|get)\s+commits\s+([\w.-]+\/[\w.-]+)/i);
  if (m) {
    const repo = m[1];
    if (!repoOk(repo)) return { text: `This key is not allowed to use ${repo}.` };
    const token = await getGithubToken(uid);
    if (!token) return { text: 'Connect GitHub first in Multi Bundle (GitHub tab).' };
    const r = await gh(token, `/repos/${repo}/commits?per_page=10`);
    if (!r.ok) return { text: `Couldn't read commits for ${repo} (${r.status}).` };
    const lines = (r.data || []).map(c =>
      `• ${String(c.sha).slice(0, 7)}  ${String((c.commit && c.commit.message) || '').split('\n')[0]}` +
      ` — ${(c.commit && c.commit.author && c.commit.author.name) || '?'}`
    );
    return { text: lines.length ? `Latest commits in ${repo}:\n\n${lines.join('\n')}` : `No commits found in ${repo}.` };
  }

  // 4. Read a repo — tree + README + package.json
  m = text.match(/(?:read|bundle|export)\s+repo\s+([\w.-]+\/[\w.-]+)/i);
  if (m) {
    const repo = m[1];
    if (!repoOk(repo)) return { text: `This key is not allowed to use ${repo}.` };
    const token = await getGithubToken(uid);
    if (!token) return { text: 'Connect GitHub first in Multi Bundle (GitHub tab).' };

    const tree = await gh(token, `/repos/${repo}/git/trees/HEAD?recursive=1`);
    if (!tree.ok) return { text: `Couldn't read ${repo} (${tree.status}).` };
    const blobs = (tree.data.tree || []).filter(x => x.type === 'blob');

    // README
    const readmeFile = blobs.find(f =>
      /^readme(\.md|\.markdown|\.txt)?$/i.test(f.path.split('/').pop())
    );
    let readmeText = '';
    if (readmeFile) {
      const r = await gh(token, `/repos/${repo}/git/blobs/${readmeFile.sha}`);
      if (r.ok) readmeText = Buffer.from(r.data.content, 'base64').toString('utf8').slice(0, 2500);
    }

    // package.json
    const pkgFile = blobs.find(f => f.path === 'package.json');
    let pkgInfo = '';
    if (pkgFile) {
      const r = await gh(token, `/repos/${repo}/git/blobs/${pkgFile.sha}`);
      if (r.ok) {
        try {
          const p = JSON.parse(Buffer.from(r.data.content, 'base64').toString('utf8'));
          pkgInfo = `📦 package.json: ${p.name || '?'} v${p.version || '?'}` +
            (p.description ? `\n${p.description}` : '') +
            (p.dependencies ? `\nDeps: ${Object.keys(p.dependencies).join(', ')}` : '');
        } catch {}
      }
    }

    await remember(uid, `repo_${repo}`, {
      readAt: Date.now(),
      fileCount: blobs.length,
    });

    return {
      text:
        `📦 ${repo}: ${blobs.length} files at HEAD\n\n` +
        (readmeText ? `README (excerpt):\n${readmeText}\n\n` : '') +
        (pkgInfo ? pkgInfo + '\n\n' : '') +
        `Tree (first 40):\n` +
        blobs.slice(0, 40).map(f => '• ' + f.path).join('\n') +
        (blobs.length > 40 ? `\n…and ${blobs.length - 40} more.` : '') +
        `\n\nTip: "read file ${repo} <path>" to dump a file.`,
    };
  }

  // 4b. Read a single file from a repo
  m = text.match(/(?:read|show|open|get|cat)\s+file\s+([\w.-]+\/[\w.-]+)\s+(.+)/i);
  if (m) {
    const repo = m[1];
    const path = m[2].trim();
    if (!repoOk(repo)) return { text: `This key is not allowed to use ${repo}.` };
    const token = await getGithubToken(uid);
    if (!token) return { text: 'Connect GitHub first.' };

    const r = await gh(token, `/repos/${repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}`);
    if (!r.ok) return { text: `Couldn't read ${repo}/${path} (${r.status}).` };
    if (Array.isArray(r.data)) {
      return { text: `${path} is a folder with ${r.data.length} entries:\n` +
        r.data.map(x => `• ${x.name}${x.type === 'dir' ? '/' : ''}`).join('\n') };
    }
    if (!r.data.content) {
      return { text: `${path} is not a text file (${r.data.size} bytes, encoding=${r.data.encoding}).` };
    }
    const txt = Buffer.from(r.data.content, 'base64').toString('utf8');
    return {
      text: `📄 ${repo}/${path}\n\n${txt.slice(0, 4000)}` + (txt.length > 4000 ? '\n\n…(truncated)' : ''),
    };
  }

  // 4c. Search and replace in a file
  m = text.match(/replace\s+["']?(.+?)["']?\s+with\s+["']?(.+?)["']?\s+in\s+([\w.-]+\/[\w.-]+)\s+(.+)/i);
  if (m) {
    const searchText = m[1];
    const replaceText = m[2];
    const repo = m[3];
    const path = m[4].trim();

    if (!repoOk(repo)) return { text: `This key is not allowed to use ${repo}.` };
    const token = await getGithubToken(uid);
    if (!token) return { text: 'Connect GitHub first.' };

    const cur = await gh(token, `/repos/${repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}`);
    if (!cur.ok) return { text: `Couldn't read ${repo}/${path} (${cur.status}).` };
    if (Array.isArray(cur.data)) return { text: `That is a folder. Please specify a file.` };

    const txt = Buffer.from(cur.data.content, 'base64').toString('utf8');
    if (!txt.includes(searchText)) return { text: `Could not find that exact text in ${path}.` };

    const newTxt = txt.replace(searchText, replaceText);
    
    const body = {
      message: `ChatLot: Replace "${searchText.slice(0, 20)}..." in ${path}`,
      content: Buffer.from(newTxt, 'utf8').toString('base64'),
      sha: cur.data.sha
    };
    
    const put = await gh(token, `/repos/${repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}`, { method: 'PUT', body: JSON.stringify(body) });
    if (!put.ok) return { text: `Failed to save changes (${put.status}): ${put.data.message}` };

    return { text: `✅ Replaced text in ${repo}/${path}!\nCommit: ${put.data.commit.sha.slice(0, 7)}` };
  }

  // 5. Define a word
  m = text.match(/^(?:define|what does)\s+([a-zA-Z-]+)/i);
  if (m) {
    const word = m[1].toLowerCase();
    try {
      const r = await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(word));
      if (!r.ok) return { text: `I couldn't find "${word}" in the dictionary.` };
      const d = await r.json();
      const meaning = d[0].meanings[0];
      return { text: `${word.toUpperCase()} (${meaning.partOfSpeech}): ${meaning.definitions[0].definition}` };
    } catch (e) {
      return { text: 'The dictionary is not reachable right now.' };
    }
  }

  // 6. Search (Wikipedia)
  m = text.match(/^search\s+(.+)/i);
  if (m) {
    const q = m[1].trim();
    try {
      const s = await fetch('https://en.wikipedia.org/w/api.php?action=opensearch&limit=1&format=json&search=' + encodeURIComponent(q));
      const sd = await s.json();
      const title = sd && sd[1] && sd[1][0];
      if (!title) return { text: `I found nothing for "${q}".` };
      const r = await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title.replace(/ /g, '_')));
      if (!r.ok) return { text: `I found nothing for "${q}".` };
      const d = await r.json();
      return {
        text: `${d.title}\n\n${d.extract || '(no summary)'}`,
        image: d.thumbnail && d.thumbnail.source ? d.thumbnail.source : undefined,
      };
    } catch (e) {
      return { text: 'Search is not reachable right now.' };
    }
  }

  // Fuzzy: the message names one of your repos (e.g. "multi bundle")
  {
    const token = await getGithubToken(uid);
    if (token) {
      const rr = await gh(token, '/user/repos?per_page=100&sort=updated');
      if (rr.ok && Array.isArray(rr.data)) {
        const words = (s) => ' ' + String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
        const squash = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
        const tw = words(text), ts = squash(text);
        const hit = rr.data
          .filter(x => repoOk(x.full_name) && (
            tw.includes(words(x.name)) ||
            (squash(x.name).length >= 6 && ts.includes(squash(x.name)))
          ))
          .sort((a, b) => squash(b.name).length - squash(a.name).length)[0];
        if (hit) return handle(req, uid, 'read repo ' + hit.full_name);
      }
    }
  }

  // Fallback
  return { text: 'I don\'t know that yet. Try: my repos, read repo owner/name, list commits owner/name, read file owner/name path, define ai, search photosynthesis.' };
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-api-key, x-api-secret');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });

  const uid = await requireAuth(req, res);
  if (!uid) return;

  try {
    const out = await handle(req, uid, (req.body || {}).message);
    return res.status(200).json(Object.assign({ ok: true }, out));
  } catch (e) {
    return res.status(500).json({ error: (e && e.message) || 'ChatLot failed' });
  }
};