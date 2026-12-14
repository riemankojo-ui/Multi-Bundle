/* Multi Bundle - INV vault: encrypted variables per project + email code check.
   Called through /api/vercel-env?inv=1 so it does not add a new serverless function. */
const admin = require('firebase-admin');
const crypto = require('crypto');
const { requireUser } = require('./_auth');

const GATE = false; // set to true once the email check is live in the app
const NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const ENVS = ['production', 'preview', 'development'];
const MAX_VARS = 200;
const MAX_VALUE = 20000;
const CODE_MINUTES = 10;
const OPEN_MINUTES = 30;

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const usr = (m, status) => { const e = new Error(m); e.user = true; e.status = status || 400; return e; };
const aad = (uid, pid, k) => Buffer.from(uid + '|' + pid + '|' + k);
const gateRef = (uid) => admin.firestore().doc('users/' + uid + '/private/invGate');
const cleanEnv = (e) => { const x = (Array.isArray(e) ? e : ENVS).filter((v) => ENVS.includes(v)); return x.length ? x : ENVS.slice(); };

function masterKey() {
  const m = process.env.INV_MASTER_KEY;
  if (!m || m.length < 16) throw usr('INV_MASTER_KEY is not set in Vercel', 500);
  return crypto.createHash('sha256').update(m).digest();
}
function enc(text, ad) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', masterKey(), iv);
  c.setAAD(ad);
  const ct = Buffer.concat([c.update(String(text), 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), ct].map((b) => b.toString('base64')).join('.');
}
function dec(s, ad) {
  const p = String(s).split('.').map((x) => Buffer.from(x, 'base64'));
  const d = crypto.createDecipheriv('aes-256-gcm', masterKey(), p[0]);
  d.setAAD(ad);
  d.setAuthTag(p[1]);
  return Buffer.concat([d.update(p[2]), d.final()]).toString('utf8');
}

async function gateOk(uid) {
  if (!GATE) return true;
  const d = await gateRef(uid).get();
  return d.exists && (d.data().until || 0) > Date.now();
}

async function sendCode(uid, emailIn) {
  const user = await admin.auth().getUser(uid);
  const acc = String(user.email || '').toLowerCase();
  if (!acc) throw usr('Your account has no email address');
  if (String(emailIn || '').trim().toLowerCase() !== acc) throw usr('That is not the email of this account');
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) throw usr('Email is not set up on the server', 500);
  const ref = gateRef(uid);
  const snap = await ref.get();
  const g = snap.exists ? snap.data() : {};
  const now = Date.now();
  const sent = (g.sent || []).filter((t) => now - t < 3600000);
  if (sent.length >= 5) throw usr('Too many codes. Try again in an hour.', 429);
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: [acc],
      subject: 'Your Multi Bundle code: ' + code,
      text: 'Your Multi Bundle verification code is ' + code + '. It works for ' + CODE_MINUTES + ' minutes. If you did not ask for it, ignore this email.',
    }),
  });
  if (!r.ok) throw usr('The email could not be sent', 502);
  sent.push(now);
  await ref.set({ codeHash: sha(code + uid), exp: now + CODE_MINUTES * 60000, tries: 0, sent }, { merge: true });
  return { ok: true };
}

async function checkCode(uid, code) {
  const ref = gateRef(uid);
  const snap = await ref.get();
  const g = snap.exists ? snap.data() : {};
  const now = Date.now();
  if (!g.codeHash || (g.exp || 0) < now) throw usr('The code expired. Send a new one.');
  if ((g.tries || 0) >= 5) throw usr('Too many wrong tries. Send a new code.', 429);
  const a = Buffer.from(g.codeHash);
  const b = Buffer.from(sha(String(code || '').trim() + uid));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    await ref.set({ tries: (g.tries || 0) + 1 }, { merge: true });
    throw usr('Wrong code');
  }
  const until = now + OPEN_MINUTES * 60000;
  await ref.set({ codeHash: null, exp: 0, tries: 0, until }, { merge: true });
  return { ok: true, until };
}

function upsert(items, uid, pid, o) {
  const k = o.k;
  const oldK = o.oldK || o.k;
  const oi = items.findIndex((x) => x.k === oldK);
  const ci = items.findIndex((x) => x.k === k);
  if (ci > -1 && ci !== oi) throw usr(k + ' already exists');
  let v;
  if (typeof o.value === 'string' && o.value !== '') {
    if (o.value.length > MAX_VALUE) throw usr('That value is too long');
    v = enc(o.value, aad(uid, pid, k));
  } else if (oi > -1) {
    v = enc(dec(items[oi].v, aad(uid, pid, oldK)), aad(uid, pid, k));
  } else throw usr('Add a value');
  const entry = { k, v, env: o.env, note: o.note, u: Date.now() };
  if (oi > -1) { items[oi] = entry; return 'updated'; }
  if (items.length >= MAX_VARS) throw usr('You can keep up to ' + MAX_VARS + ' variables per project');
  items.push(entry);
  return 'added';
}

function parseEnv(text) {
  const out = [];
  String(text || '').split(/\r?\n/).forEach((line) => {
    let s = line.trim();
    if (!s || s[0] === '#') return;
    s = s.replace(/^export\s+/, '');
    const i = s.indexOf('=');
    if (i < 1) return;
    const k = s.slice(0, i).trim();
    let v = s.slice(i + 1).trim();
    if (!NAME_RE.test(k)) return;
    if (v.length > 1 && v[0] === '"' && v[v.length - 1] === '"') v = v.slice(1, -1).replace(/\\(n|"|\\)/g, (m, c) => (c === 'n' ? '\n' : c));
    else if (v.length > 1 && v[0] === "'" && v[v.length - 1] === "'") v = v.slice(1, -1);
    else v = v.replace(/\s+#.*$/, '');
    if (v === '') return;
    out.push([k, v]);
  });
  return out;
}

const q = (v) => (/[\s#"'\\$]/.test(v) ? '"' + v.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, '\\n') + '"' : v);

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  const uid = await requireUser(req, res);
  if (!uid) return;
  try {
    const b = req.body || {};
    const a = b.action;
    if (a === 'status') return res.status(200).json({ ok: true, gate: GATE, unlocked: await gateOk(uid) });
    if (a === 'sendcode') return res.status(200).json(await sendCode(uid, b.email));
    if (a === 'checkcode') return res.status(200).json(await checkCode(uid, b.code));
    if (!(await gateOk(uid))) return res.status(403).json({ error: 'Verify your email first', locked: true });

    const pid = String(b.pid || '');
    if (!/^[\w.-]{1,100}$/.test(pid)) throw usr('Bad project');
    const db = admin.firestore();
    const ref = db.doc('users/' + uid + '/inv/' + pid);
    const read = async () => { const s = await ref.get(); return s.exists ? (s.data().items || []) : []; };
    const mutate = (fn) => db.runTransaction(async (t) => {
      const s = await t.get(ref);
      const items = s.exists ? (s.data().items || []) : [];
      const out = fn(items);
      t.set(ref, { items, updated: Date.now() });
      return out;
    });

    if (a === 'list') {
      const items = await read();
      return res.status(200).json({ ok: true, items: items.map((i) => ({ k: i.k, env: i.env, note: i.note || '', u: i.u })) });
    }
    if (a === 'reveal') {
      const it = (await read()).find((x) => x.k === b.k);
      if (!it) throw usr('Variable not found', 404);
      return res.status(200).json({ ok: true, value: dec(it.v, aad(uid, pid, it.k)) });
    }
    if (a === 'save') {
      const k = String(b.k || '').trim();
      if (!NAME_RE.test(k)) throw usr('Use letters, numbers and _ only, and do not start with a number');
      const o = { k, oldK: b.oldK ? String(b.oldK) : k, value: b.value, env: cleanEnv(b.env), note: String(b.note || '').slice(0, 200) };
      const r = await mutate((items) => upsert(items, uid, pid, o));
      return res.status(200).json({ ok: true, result: r });
    }
    if (a === 'delete') {
      await mutate((items) => { const i = items.findIndex((x) => x.k === b.k); if (i > -1) items.splice(i, 1); });
      return res.status(200).json({ ok: true });
    }
    if (a === 'import') {
      const pairs = parseEnv(b.text);
      if (!pairs.length) throw usr('No variables found in that text');
      const env = cleanEnv(b.env);
      const r = await mutate((items) => {
        const c = { added: 0, updated: 0, skipped: 0 };
        pairs.forEach((p) => {
          if (items.some((x) => x.k === p[0]) && !b.overwrite) { c.skipped++; return; }
          c[upsert(items, uid, pid, { k: p[0], value: p[1], env, note: '' })]++;
        });
        return c;
      });
      return res.status(200).json(Object.assign({ ok: true }, r));
    }
    if (a === 'export') {
      const want = ENVS.includes(b.env) ? b.env : '';
      const items = (await read()).filter((i) => !want || (i.env || []).includes(want));
      const text = items.map((i) => i.k + '=' + q(dec(i.v, aad(uid, pid, i.k)))).join('\n');
      return res.status(200).json({ ok: true, text, count: items.length });
    }
    throw usr('Unknown action');
  } catch (e) {
    return res.status(e.user ? e.status : 500).json({ error: String((e && e.message) || e) });
  }
};