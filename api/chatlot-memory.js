const admin = require('firebase-admin');
const { requireUser } = require('./_auth');

module.exports = async (req, res) => {
  const uid = await requireUser(req, res);
  if (!uid) return;
  const col = admin.firestore().collection(`users/${uid}/chatlot`);

  if (req.method === 'GET') {
    const snap = await col.orderBy('updatedAt', 'desc').limit(200).get();
    return res.status(200).json({ ok: true, memories: snap.docs.map(d => d.data()) });
  }
  if (req.method === 'DELETE') {
    const key = req.body?.key;
    if (!key) return res.status(400).json({ error: 'Send { key }' });
    await col.doc(encodeURIComponent(key)).delete();
    return res.status(200).json({ ok: true });
  }
  if (req.method === 'POST') {
    const { key, value } = req.body || {};
    if (typeof key !== 'string' || !key) return res.status(400).json({ error: 'Send { key, value }' });
    if (typeof value !== 'string') return res.status(400).json({ error: 'value must be a string' });
    await col.doc(encodeURIComponent(key.slice(0, 200))).set({
      key: key.slice(0, 200),
      value: value.slice(0, 100000),
      updatedAt: Date.now(),
    }, { merge: true });
    return res.status(200).json({ ok: true });
  }
  res.status(405).json({ error: 'Use GET, POST or DELETE' });
};