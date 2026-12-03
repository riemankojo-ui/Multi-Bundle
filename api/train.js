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
  
  let currentQuestion = "";
  let currentAnswers = [];
  let currentBuffer = "";

  const col = admin.firestore().collection(`users/${uid}/chatlot`);

  // Helper to save the current question and all its gathered answers
  const saveBlock = async () => {
    if (currentQuestion && currentAnswers.length > 0) {
      if (currentBuffer) {
        currentAnswers.push(currentBuffer.trim());
        currentBuffer = "";
      }
      // Filter out empty answers
      currentAnswers = currentAnswers.filter(a => a.length > 0);

      if (currentAnswers.length > 0) {
        await col.doc('learned_' + encodeURIComponent(currentQuestion.toLowerCase())).set({
          key: 'learned_' + currentQuestion.toLowerCase(),
          q: currentQuestion,
          answers: currentAnswers, // Array of strings
          updatedAt: Date.now()
        }, { merge: true });
        learnedCount++;
      }
    }
    currentQuestion = "";
    currentAnswers = [];
    currentBuffer = "";
  };

  for (let line of lines) {
    let trimmed = line.trim();
    
    // If it's a new question, save the previous block first
    if (/^(User:|Q:)/i.test(trimmed)) {
      await saveBlock();
      currentQuestion = trimmed.replace(/^(User:|Q:)\s*/i, "").trim();
    } 
    // If it's a new answer, push the buffer to answers and start a new one
    else if (/^(ChatLot:|A:)/i.test(trimmed)) {
      if (currentBuffer) currentAnswers.push(currentBuffer.trim());
      currentBuffer = trimmed.replace(/^(ChatLot:|A:)\s*/i, "").trim();
    } 
    // If it's a normal line (not User or ChatLot), it belongs to the previous answer (Long answer)
    else if (trimmed && currentQuestion) {
      if (!currentBuffer && currentAnswers.length > 0) {
        currentBuffer = trimmed;
      } else if (currentBuffer) {
        currentBuffer += "\n" + trimmed;
      } else {
        currentBuffer = trimmed;
      }
    }
  }
  
  // Save the final block
  await saveBlock();

  res.status(200).json({ ok: true, learned: learnedCount });
};