const { requireAuth } = require('./_auth');
const { getGithubToken, checkAccess, gh, validRepo } = require('./_github');

const MAX_FILES = 20;
const MAX_FILE_CHARS = 1000000;

async function writeFiles(res, token, repo, br, files, msg) {
  const base = '/repos/' + repo + '/contents/';
  let hasBranch = (await gh(token, '/repos/' + repo + '/branches/' + encodeURIComponent(br))).ok;
  const done = [];
  for (const f of files) {
    const enc = f.path.split('/').map(encodeURIComponent).join('/');
    const body = { message: msg, content: Buffer.from(f.content, 'utf8').toString('base64') };
    if (hasBranch) {
      body.branch = br;
      const cur = await gh(token, base + enc + '?ref=' + encodeURIComponent(br));
      if (cur.ok && cur.data && cur.data.sha) body.sha = cur.data.sha;
    }
    const put = await gh(token, base + enc, { method: 'PUT', body: JSON.stringify(body) });
    if (!put.ok) return res.status(502).json({ error: (put.data && put.data.message) || ('GitHub status ' + put.status), written: done });
    hasBranch = true;
    done.push(f.path);
  }
  return res.status(200).json({ ok: true, repo, branch: br, files: done });
}
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-api-key, x-api-secret');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    await handle(req, res);
  } catch (e) {
    res.status(500).json({ error: String((e && e.message) || e) });
  }
};

async function handle(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  const uid = await requireAuth(req, res);
  if (!uid) return;

  const { repo, files, message, branch } = req.body || {};
  if (!validRepo(repo)) {
    return res.status(400).json({ error: 'Send repo as owner/name, for example myname/my-repo' });
  }
  if (!Array.isArray(files) || files.length === 0 || files.length > MAX_FILES) {
    return res.status(400).json({ error: 'Send files: [{ path, content }], 1 to ' + MAX_FILES + ' files' });
  }
  for (const f of files) {
    const p = f && f.path;
    if (typeof p !== 'string' || !p || p.startsWith('/') || p.includes('..') || p.length > 200) {
      return res.status(400).json({ error: 'Bad file path: ' + String(p).slice(0, 60) });
    }
    if (typeof f.content !== 'string' || f.content.length > MAX_FILE_CHARS) {
      return res.status(400).json({ error: 'Each file needs text content under 1,000,000 characters: ' + p });
    }
  }

  const access = await checkAccess(req, 'publish', repo);
  if (!access.ok) return res.status(403).json({ error: access.error });
  if (files.some(f => f.path.startsWith('.git/'))) {
    return res.status(400).json({ error: 'Files cannot go inside .git' });
  }
  const token = await getGithubToken(uid);
  if (!token) return res.status(400).json({ error: 'Connect GitHub in Multi Bundle first' });
  const info = await gh(token, '/repos/' + repo);
  if (info.status === 401) return res.status(401).json({ error: 'Your saved GitHub access stopped working. Reconnect GitHub in Multi Bundle.' });
  if (!info.ok) return res.status(404).json({ error: 'Repo not found or no access: ' + repo });
  const br = String(branch || info.data.default_branch || 'main');
  return writeFiles(res, token, repo, br, files, String(message || 'Update from Multi Bundle API').slice(0, 200));
}