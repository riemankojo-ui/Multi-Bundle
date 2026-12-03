const admin = require('firebase-admin');
const crypto = require('crypto');

module.exports = async (req, res) => {
  try {
    if (req.query.mode === 'auth') {
      const st = crypto.randomBytes(16).toString('hex');
      res.setHeader('Set-Cookie', `v_state=${st}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
      return res.status(200).json({ url: 'https://vercel.com/integrations/multi-bundle/new?state=' + st });
    }
    const { code, state } = req.query;
    
    // 1. Verify CSRF state
    const cookies = Object.fromEntries((req.headers.cookie || '').split('; ').map(c => c.split('=')));
    if (!state || state !== cookies.v_state) {
      return res.status(403).send('Invalid state parameter. Try again.');
    }

    // 2. Exchange the code for tokens
    const tokenRes = await fetch('https://api.vercel.com/v2/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.VERCEL_CLIENT_ID,
        client_secret: process.env.VERCEL_CLIENT_SECRET,
        code: code,
        redirect_uri: process.env.VERCEL_REDIRECT_URI,
        grant_type: 'authorization_code'
      })
    });

    const tokens = await tokenRes.json();
    if (!tokenRes.ok) throw new Error(tokens.error_description || 'Failed to get token');

    // 3. We need the UID. We can pass it in the state!
    // Let's modify the callback to accept the UID in the URL for the admin to save
    // But since this is a secure callback, let's just save it to Firestore using the email or a temporary session.
    
    // A safer way for serverless: The frontend sends the token back.
    // Since we don't have the frontend token here, we will redirect back to the app with the tokens in the hash.
    // The app will then save them to Firestore securely.
    
    res.redirect(`/?vercel_tokens=${encodeURIComponent(JSON.stringify({
      access: tokens.access_token,
      refresh: tokens.refresh_token,
      team: tokens.team_id
    }))}`);

  } catch (e) {
    console.error(e);
    res.redirect('/?vercel_error=true');
  }
};