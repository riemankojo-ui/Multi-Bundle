const admin = require('firebase-admin');
const { requireUser } = require('./_auth');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });

  const uid = await requireUser(req, res);
  if (!uid) return;

  try {
    const b = req.body || {};
    const ref = admin.firestore().doc('users/' + uid + '/private/vercel');
    if (b.action === 'status') {
      const sd = await ref.get();
      if (!sd.exists || !sd.data().accessToken) return res.status(200).json({ ok: true, connected: false });
      return res.status(200).json({ ok: true, connected: true, mode: sd.data().mode || 'oauth', profile: sd.data().profile || null });
    }
    if (b.action === 'clear') {
      await ref.delete();
      return res.status(200).json({ ok: true });
    }
    if (b.action === 'token') {
      const tk = String(b.access || '').trim();
      if (!tk) return res.status(400).json({ error: 'No token' });
      const vr = await fetch('https://api.vercel.com/v2/user', { 
  headers: { 
    Authorization: 'Bearer ' + tk,
    'User-Agent': 'MultiBundle-App'
  } 
});
      const vj = await vr.json().catch(() => ({}));
      if (!vr.ok || !vj.user) return res.status(400).json({ error: 'Vercel did not accept this token' });
      const u = vj.user;
      const profile = { name: u.name || u.username || '', username: u.username || '', avatar: u.username ? 'https://vercel.com/api/www/avatar/?u=' + encodeURIComponent(u.username) + '&s=96' : '' };
      await ref.set({ accessToken: tk, refreshToken: null, teamId: null, mode: 'token', profile: profile, connectedAt: Date.now() });
      return res.status(200).json({ ok: true, profile: profile });
    }
    if (!b.access) return res.status(400).json({ error: 'No token' });
    await admin.firestore().doc('users/' + uid + '/private/vercel').set({
      accessToken: b.access,
      refreshToken: b.refresh || null,
      teamId: b.team || null,
      connectedAt: Date.now()
    }, { merge: true });
    res.status(200).json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};