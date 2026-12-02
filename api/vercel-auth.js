const crypto = require('crypto');

module.exports = async (req, res) => {
  const state = crypto.randomBytes(16).toString('hex');
  res.setHeader('Set-Cookie', `v_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
  
  const clientId = process.env.VERCEL_CLIENT_ID;
  const redirectUri = process.env.VERCEL_REDIRECT_URI;

  // Build the URL manually to avoid Vercel's strict encoding issues
  const url = 'https://vercel.com/oauth/authorize' + 
    '?client_id=' + clientId + 
    '&redirect_uri=' + encodeURIComponent(redirectUri) + 
    '&state=' + state + 
    '&response_type=code';

  res.status(200).json({ url: 'https://vercel.com/integrations/multi-bundle/new?state=' + state });
};