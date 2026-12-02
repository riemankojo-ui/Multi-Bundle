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