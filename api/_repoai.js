const { gh, validRepo } = require('./_github');

const BLOCKED_NAME = /(^|\/)(\.env[^\/]*|\.npmrc|\.netrc|\.pypirc|\.git-credentials|id_rsa[^\/]*|id_ed25519[^\/]*|[^\/]*\.(pem|key|p12|pfx|jks|keystore)|[^\/]*(secret|credential|serviceaccount|service-account)[^\/]*\.(json|ya?ml|txt))$/i;
const BLOCKED_DIR = /(^|\/)\.(ssh|aws|gnupg)\//i;
const MAX_CHARS = 30000;

const PATTERNS = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
  /\b(?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9]{10,}\b/g,
  /\bAIza[0-9A-Za-z_\-]{30,}\b/g,
  /\bgh[pousr]_[A-Za-z0-9]{30,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{30,}\b/g,
  /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g,
  /\bAKIA[0-9A-Z]{16}\b/g,
  /\bsk-[A-Za-z0-9_\-]{20,}\b/g,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
  /\bwkml_[A-Za-z0-9_\-]{8,}\b/g
];
const ASSIGN = /((?:api[_-]?key|secret|token|password|passwd|pwd|private[_-]?key|client[_-]?secret|auth)[A-Za-z0-9_]*["']?\s*[:=]\s*["'`])([^"'`\n]{6,})(["'`])/gi;

function redact(text) {
  let t = String(text || '');
  PATTERNS.forEach(function (re) { t = t.replace(re, '[REDACTED]'); });
  return t.replace(ASSIGN, '$1[REDACTED]$3');
}

function okPath(p) {
  p = String(p || '').trim();
  if (!p || p.length > 300 || p.startsWith('/') || p.includes('..')) return false;
  return !BLOCKED_NAME.test(p) && !BLOCKED_DIR.test(p);
}

function enc(p) { return p.split('/').map(encodeURIComponent).join('/'); }
function oops(r) { return 'GitHub said: ' + ((r.data && r.data.message) || r.status); }

async function listRepos(token) {
  const r = await gh(token, '/user/repos?per_page=40&sort=updated');
  if (!r.ok) return oops(r);
  if (!r.data.length) return 'No repos found.';
  return r.data.map(function (x) { return (x.private ? '[private] ' : '') + x.full_name + (x.language ? ' - ' + x.language : ''); }).join('\n');
}

async function repoInfo(token, repo) {
  if (!validRepo(repo)) return 'Use the format owner/name';
  const r = await gh(token, '/repos/' + repo);
  if (!r.ok) return oops(r);
  const c = await gh(token, '/repos/' + repo + '/contents/');
  const names = Array.isArray(c.data) ? c.data.filter(function (f) { return okPath(f.path); }).slice(0, 60).map(function (f) { return f.name + (f.type === 'dir' ? '/' : ''); }).join('\n') : '';
  return r.data.full_name + (r.data.private ? ' (private)' : '') + '\n' + (r.data.description || '') + '\nBranch: ' + r.data.default_branch + '\n\nFiles:\n' + names;
}

async function listCommits(token, repo) {
  if (!validRepo(repo)) return 'Use the format owner/name';
  const r = await gh(token, '/repos/' + repo + '/commits?per_page=10');
  if (!r.ok) return oops(r);
  return r.data.map(function (c) { return c.sha.slice(0, 7) + ' ' + String(c.commit.message).split('\n')[0].slice(0, 90) + ' - ' + ((c.commit.author && c.commit.author.name) || ''); }).join('\n');
}

async function readFile(token, repo, path) {
  if (!validRepo(repo)) return { error: 'Use the format owner/name' };
  if (!okPath(path)) return { error: 'I cannot open that file. Secret files are blocked for safety.' };
  const r = await gh(token, '/repos/' + repo + '/contents/' + enc(path));
  if (!r.ok) return { error: oops(r) };
  if (Array.isArray(r.data)) return { text: r.data.filter(function (f) { return okPath(f.path); }).map(function (f) { return f.name + (f.type === 'dir' ? '/' : ''); }).join('\n') };
  if (r.data.type !== 'file' || !r.data.content) return { error: 'That is not a readable text file.' };
  if (r.data.size > 200000) return { error: 'That file is too big (over 200 KB).' };
  const raw = Buffer.from(r.data.content, 'base64').toString('utf8');
  if (raw.indexOf('\u0000') > -1) return { error: 'That looks like a binary file.' };
  let t = redact(raw);
  const cut = t.length > MAX_CHARS;
  if (cut) t = t.slice(0, MAX_CHARS);
  return { text: t, cut: cut };
}

async function searchCode(token, repo, term) {
  if (!validRepo(repo)) return 'Use the format owner/name';
  const q = encodeURIComponent(String(term || '').slice(0, 80) + ' repo:' + repo);
  const r = await gh(token, '/search/code?q=' + q + '&per_page=10');
  if (!r.ok) return oops(r);
  const items = (r.data.items || []).filter(function (i) { return okPath(i.path); });
  return items.length ? items.map(function (i) { return i.path; }).join('\n') : 'No matches.';
}

module.exports = { redact, okPath, listRepos, repoInfo, listCommits, readFile, searchCode };