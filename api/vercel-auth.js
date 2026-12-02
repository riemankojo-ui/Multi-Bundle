const crypto = require('crypto');

module.exports = async (req, res) => {
  // 1. Create a state parameter (CSRF protection)
  const state = crypto.randomBytes(16).toString('hex');
  
  // 2. Store state in a secure cookie
  res.setHeader('Set-Cookie', `v_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
  
  // 3. Build Vercel OAuth URL
  const params = new URLSearchParams({
    client_id: process.env.VERCEL_CLIENT_ID,
    redirect_uri: process.env.VERCEL_REDIRECT_URI,
    state: state,
    response_type: 'code'
  });

  // 4. Return the URL instead of redirecting
  res.status(200).json({ url: `https://vercel.com/oauth/authorize?${params.toString()}` });
};