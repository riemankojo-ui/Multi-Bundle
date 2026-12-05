const admin = require('firebase-admin');

// Reads the GitHub token you saved by connecting GitHub in Multi Bundle
const GUARD_OPEN_MS = 60 * 1000;
const GUARD_LOCK_MS = 3 * 60 * 1000;

async function guardRead(uid) {
  const d = await admin.firestore().doc('users/' + uid + '/private/guard').get();
  const s = d.exists ? d.data() : {};
  return { on: !!s.on, openedAt: s.openedAt || 0, closedAt: s.closedAt || 0, lockUntil: s.lockUntil || 0 };
}

// Where the guard stands now. A window opened but never closed counts as "not sent" once its minute is over, and starts the 3 minute lock.
function guardView(s, now) {
  now = now || Date.now();
  let lockUntil = s.lockUntil;
  if (s.openedAt && !s.closedAt && now > s.openedAt + GUARD_OPEN_MS) lockUntil = Math.max(lockUntil, s.openedAt + GUARD_OPEN_MS + GUARD_LOCK_MS);
  const open = !!(s.openedAt && !s.closedAt && now <= s.openedAt + GUARD_OPEN_MS);
  const locked = now < lockUntil;
  return {
    on: s.on, open: open, locked: locked, lockUntil: lockUntil,
    secondsLeft: open ? Math.ceil((s.openedAt + GUARD_OPEN_MS - now) / 1000) : 0,
    lockSeconds: locked ? Math.ceil((lockUntil - now) / 1000) : 0
  };
}

const ATTACK_STRIKES = 5;
const ATTACK_WINDOW_MS = 10 * 60 * 1000;
const ATTACK_LOCKS = [15 * 60 * 1000, 60 * 60 * 1000, 24 * 60 * 60 * 1000];

async function attackRead(uid) {
  const d = await admin.firestore().doc('users/' + uid + '/private/attack').get();
  const s = d.exists ? d.data() : {};
  return { on: !!s.on, strikes: Array.isArray(s.strikes) ? s.strikes : [], level: s.level || 0, lockUntil: s.lockUntil || 0, lastLockAt: s.lastLockAt || 0 };
}

function attackView(s, now) {
  now = now || Date.now();
  const locked = !!s.on && now < s.lockUntil;
  return { on: !!s.on, locked: locked, lockSeconds: locked ? Math.ceil((s.lockUntil - now) / 1000) : 0 };
}

// Call this when something suspicious happens. Five strikes in 10 minutes locks the account, longer each time.
async function attackStrike(uid, why) {
  try {
    const s = await attackRead(uid);
    if (!s.on) return;
    const now = Date.now();
    if (now < s.lockUntil) return;
    const strikes = s.strikes.filter(function (t) { return now - t < ATTACK_WINDOW_MS; });
    strikes.push(now);
    const upd = { strikes: strikes.slice(-20) };
    if (strikes.length >= ATTACK_STRIKES) {
      const idx = (s.lastLockAt && now - s.lastLockAt < 24 * 60 * 60 * 1000) ? Math.min(s.level, ATTACK_LOCKS.length - 1) : 0;
      upd.lockUntil = now + ATTACK_LOCKS[idx];
      upd.level = idx + 1;
      upd.lastLockAt = now;
      upd.strikes = [];
      upd.why = String(why || '').slice(0, 80);
    }
    await admin.firestore().doc('users/' + uid + '/private/attack').set(upd, { merge: true });
  } catch (e) {}
}

async function guardOn(uid) {
  try { return (await guardRead(uid)).on; } catch (e) { return true; }
}

async function getGithubToken(uid) {
  const av = attackView(await attackRead(uid));
  if (av.locked) throw new Error('Auto block attack locked this account for ' + av.lockSeconds + ' more seconds.');
  const gs = await guardRead(uid);
  if (gs.on && !guardView(gs).open) { await attackStrike(uid, 'github while guard closed'); throw new Error('Auto guard secret is on. Tap Publish in Multi Bundle to open GitHub for 1 minute.'); }
  const doc = await admin.firestore().doc('users/' + uid + '/private/github').get();
  return doc.exists ? (doc.data().token || '') : '';
}

// Signed-in owner: always allowed.
// API key: needs the permission switched on AND the repo in its allowed list.
async function checkAccess(req, perm, repo) {
  const key = req.headers['x-api-key'];
  if (!key) return { ok: true };
  const doc = await admin.firestore().collection('apiKeys').doc(String(key)).get();
  const d = doc.exists ? doc.data() : {};
  const perms = d.permissions || {};
  if (!perms[perm]) return { ok: false, error: 'This key is not allowed to use ' + perm };
  const repos = Array.isArray(d.repos) ? d.repos : [];
  const allowed = repos.map(r => String(r).toLowerCase());
  if (!allowed.includes(String(repo).toLowerCase())) {
    return { ok: false, error: 'This key is not allowed to use the repo ' + repo };
  }
  return { ok: true };
}

async function gh(token, path, opts) {
  const r = await fetch('https://api.github.com' + path, Object.assign({}, opts, {
    headers: Object.assign({
      'Authorization': 'Bearer ' + token,
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'multi-bundle-api',
      'Content-Type': 'application/json',
    }, (opts && opts.headers) || {}),
  }));
  const data = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data };
}

function validRepo(repo) {
  return /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(String(repo || ''));
}

module.exports = { getGithubToken, checkAccess, gh, validRepo, guardRead, guardView, guardOn, GUARD_OPEN_MS, GUARD_LOCK_MS, attackRead, attackView, attackStrike };