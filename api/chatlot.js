const admin = require('firebase-admin');
const { requireAuth } = require('./_auth');

// --- Memory Helpers ---
async function remember(uid, key, value) {
  try {
    const k = String(key).slice(0, 200);
    await admin.firestore().collection(`users/${uid}/chatlot`).doc(encodeURIComponent(k)).set({
      key: k, value: typeof value === 'string' ? value : JSON.stringify(value), updatedAt: Date.now(),
    }, { merge: true });
  } catch (e) {}
}

async function recall(uid, key) {
  try {
    const d = await admin.firestore().collection(`users/${uid}/chatlot`).doc(encodeURIComponent(key)).get();
    return d.exists ? d.data().value : null;
  } catch (e) { return null; }
}

// --- The Gemini Brain ---
async function askGemini(message, userName) {
  if (!process.env.GEMINI_API_KEY) {
    return "My AI brain isn't connected yet. Please add GEMINI_API_KEY to Vercel.";
  }
  
  const prompt = `You are ChatLot, a helpful, smart AI assistant built inside the Multi Bundle app.
The user's name is ${userName || 'unknown'}. 
Reply to the user's message below in a friendly, concise manner. If they ask for code, give them the code.

User Message: ${message}`;

  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'AI failed');
    return data.candidates[0].content.parts[0].text;
  } catch (e) {
    return "I had trouble thinking right now. Error: " + e.message;
  }
}

// --- The Main Handler ---
async function handle(req, uid, message) {
  const text = String(message || '').trim();
  if (!text) return { text: 'Say something!' };

  // 1. Check if they are telling us their name (so Gemini remembers it)
  const nameMatch = text.match(/(?:my name is|call me)\s+([a-zA-Z]+)/i);
  if (nameMatch) {
    await remember(uid, 'name', nameMatch[1]);
    return { text: `Nice to meet you, ${nameMatch[1]}. I'll remember that.` };
  }

  // 2. Get their name from memory
  const userName = await recall(uid, 'name');

  // 3. Send EVERYTHING else to Gemini
  const aiReply = await askGemini(text, userName);
  
  return { text: aiReply };
}

// --- Serverless Function Export ---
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