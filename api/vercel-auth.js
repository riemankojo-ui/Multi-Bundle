const crypto = require('crypto');
const { requireUser } = require('./_auth');

module.exports = async (req, res) => {
  // Verify the user is logged into Multi Bundle first
  const uid = await requireUser(req, res);
  if (!uid) return;

  // 1. Create a state parameter (CSRF protection)
  const state = crypto.randomBytes(16).toString('hex');
  
  // 2. Store state and UID in a secure, short-lived cookie
  res.setHeader('Set-Cookie', `v_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
  
  // 3. Build Vercel OAuth URL
  const params = new URLSearchParams({
    client_id: process.env.VERCEL_CLIENT_ID,
    redirect_uri: process.env.VERCEL_REDIRECT_URI,
    state: state,
    response_type: 'code'
  });

  // 4. Redirect the user to Vercel
  res.redirect(`https://vercel.com/oauth/authorize?${params.toString()}`);
};