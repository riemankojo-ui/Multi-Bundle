const admin = require('firebase-admin');
const { requireUser } = require('./_auth');

module.exports = async (req, res) => {
  try {
    const { code, state } = req.query;
    
    // 1. Verify CSRF state
    const cookies = Object.fromEntries((req.headers.cookie || '').split('; ').map(c => c.split('=')));
    if (!state || state !== cookies.v_state) {
      return res.status(403).send('Invalid state parameter. Try again.');
    }

    // 2. Get the user's UID
    const uid = await requireUser(req, res);
    if (!uid) return;

    // 3. Exchange the code for tokens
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

    // 4. Save tokens to Firestore (Private document, never exposed to client)
    await admin.firestore().doc(`users/${uid}/private/vercel`).set({
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      teamId: tokens.team_id || null,
      connectedAt: Date.now()
    }, { merge: true });

    // 5. Clear cookie and redirect back to your app
    res.setHeader('Set-Cookie', 'v_state=; Path=/; Max-Age=0');
    res.redirect('/?vercel_connected=true');

  } catch (e) {
    console.error(e);
    res.redirect('/?vercel_error=true');
  }
};