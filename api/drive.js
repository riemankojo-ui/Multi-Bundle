const admin = require('firebase-admin');
const crypto = require('crypto');
const { requireUser } = require('./_auth');

const CID = process.env.GOOGLE_DRIVE_CLIENT_ID, SEC = process.env.GOOGLE_DRIVE_CLIENT_SECRET;
const origin = (req) => 'https://' + (req.headers['x-forwarded-host'] || req.headers.host);
const sign = (s) => crypto.createHmac('sha256', String(SEC)).update(s).digest('hex');
const col = () => admin.firestore().collection('driveTokens');
const form = (o) => ({ method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(o) });

module.exports = async (req, res) => {
  try {
    const a = req.query.action;
    if (!CID || !SEC) return res.status(500).json({ error: 'Google Drive keys are not set on the server' });
    if (a === 'cb') return await callback(req, res);
    const uid = await requireUser(req, res); if (!uid) return;
    if (a === 'url') {
      const ts = Date.now();
      const q = new URLSearchParams({
        client_id: CID, redirect_uri: origin(req) + '/api/drive?action=cb', response_type: 'code',
        scope: 'https://www.googleapis.com/auth/drive.file', access_type: 'offline', prompt: 'consent',
        state: uid + '.' + ts + '.' + sign(uid + '.' + ts)
      });
      return res.status(200).json({ url: 'https://accounts.google.com/o/oauth2/v2/auth?' + q });
    }
    if (a === 'token') {
      const d = await col().doc(uid).get();
      if (!d.exists) return res.status(404).json({ error: 'not_connected' });
      const r = await fetch('https://oauth2.googleapis.com/token', form({ client_id: CID, client_secret: SEC, refresh_token: d.data().refresh, grant_type: 'refresh_token' }));
      const j = await r.json();
      if (!r.ok) { if (j.error === 'invalid_grant') await col().doc(uid).delete(); return res.status(401).json({ error: 'not_connected' }); }
      return res.status(200).json({ token: j.access_token, expires: j.expires_in });
    }
    if (a === 'disconnect') { await col().doc(uid).delete(); return res.status(200).json({ ok: true }); }
    res.status(400).json({ error: 'Unknown action' });
  } catch (e) { res.status(500).json({ error: String((e && e.message) || e) }); }
};

async function callback(req, res) {
  const { code, state, error } = req.query;
  if (error || !code || !state) return res.redirect('/?drive=error');
  const [uid, ts, sig] = String(state).split('.');
  if (!uid || !ts || sig !== sign(uid + '.' + ts) || Date.now() - Number(ts) > 600000) return res.redirect('/?drive=error');
  const r = await fetch('https://oauth2.googleapis.com/token', form({ client_id: CID, client_secret: SEC, code, grant_type: 'authorization_code', redirect_uri: origin(req) + '/api/drive?action=cb' }));
  const j = await r.json();
  if (!r.ok || !j.refresh_token) return res.redirect('/?drive=error');
  await col().doc(uid).set({ refresh: j.refresh_token, at: Date.now() });
  res.redirect('/?drive=connected');
}