const admin = require('firebase-admin');
const { requireAuth } = require('./_auth');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });

  const uid = await requireAuth(req, res);
  if (!uid) return;

  const { text } = req.body || {};
  if (!text) return res.status(400).json({ error: 'Send text file content' });

  const lines = text.split('\n');
  let learnedCount = 0;
  let currentUser = "";
  const col = admin.firestore().collection(`users/${uid}/chatlot`);

  for (let line of lines) {
    line = line.trim();
    if (!line) continue;

    if (line.startsWith("User:") || line.startsWith("Q:")) {
      currentUser = line.replace(/^(User:|Q:)\s*/i, "").trim();
    } else if ((line.startsWith("ChatLot:") || line.startsWith("A:")) && currentUser) {
      const botReply = line.replace(/^(ChatLot:|A:)\s*/i, "").trim();
      
      if (currentUser && botReply) {
        // Save to Firestore
        await col.doc('learned_' + encodeURIComponent(currentUser.toLowerCase())).set({
          key: 'learned_' + currentUser.toLowerCase(),
          q: currentUser,
          a: botReply,
          updatedAt: Date.now()
        }, { merge: true });
        learnedCount++;
        currentUser = ""; 
      }
    }
  }

  res.status(200).json({ ok: true, learned: learnedCount });
};