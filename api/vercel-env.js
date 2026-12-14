const admin = require('firebase-admin');
const { requireUser } = require('./_auth');

const API = 'https://api.vercel.com';

async function getVercelToken(uid) {
  const doc = await admin.firestore().doc(`users/${uid}/private/vercel`).get();
  if (!doc.exists) throw new Error('Vercel not connected');
  return { token: doc.data().accessToken, teamId: doc.data().teamId };
}

async function vc(token, path, teamId, opts) {
  opts = opts || {};
  const url = API + path + (teamId ? (path.includes('?') ? '&' : '?') + 'teamId=' + encodeURIComponent(teamId) : '');
  const r = await fetch(url, {
    method: opts.method || 'GET',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.error && j.error.message) || ('Vercel error ' + r.status));
  return j;
}

async function scopesOf(token) {
  const out = [null];
  try { const t = await vc(token, '/v2/teams?limit=50', null); (t.teams || []).forEach(x => out.push(x.id)); } catch (e) {}
  return out;
}

async function findTeam(token, project) {
  for (const id of await scopesOf(token)) {
    try { await vc(token, '/v9/projects/' + encodeURIComponent(project), id); return id; } catch (e) {}
  }
  return null;
}

module.exports = async (req, res) => {
  if (req.query && req.query.save) return require('./vsave')(req, res);
  if (req.query && req.query.inv) return require('./_inv')(req, res);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });

  const uid = await requireUser(req, res);
  if (!uid) return;

  try {
    const { action, project, key, value, sensitive, envId } = req.body || {};
    if (typeof project !== 'string' || !/^[\w.-]+$/.test(project)) return res.status(400).json({ error: 'Bad project name' });

    let { token, teamId } = await getVercelToken(uid);
    if (action !== 'find' && !teamId) teamId = await findTeam(token, project);

    if (action === 'find') {
      const want = project.toLowerCase();
      const scopes = teamId ? [teamId] : await scopesOf(token);
      for (const sid of scopes) {
        const fd = await vc(token, '/v9/projects?limit=100', sid).catch(() => ({}));
        const all = fd.projects || [];
        const hit = all.find(x => x.link && String(x.link.repo || '').toLowerCase() === want) || all.find(x => String(x.name || '').toLowerCase() === want.replace(/[^a-z0-9]/g, ''));
        if (hit) return res.status(200).json({ ok: true, name: hit.name });
      }
      return res.status(200).json({ ok: true, name: '' });
    }

    // 1. LIST EXISTING VARIABLES
    if (action === 'list') {
      const data = await vc(token, '/v9/projects/' + project + '/env', teamId);
      // Return only the essential info to keep it clean
      const envs = (data.envs || []).map(e => ({
        id: e.id,
        key: e.key,
        value: e.value || '',
        type: e.type,
        target: e.target
      }));
      return res.status(200).json({ ok: true, envs });
    }

    // 2. ADD NEW VARIABLE
    if (action === 'add') {
      if (typeof key !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) return res.status(400).json({ error: 'Bad variable name' });
      if (typeof value !== 'string' || !value) return res.status(400).json({ error: 'Missing value' });
      
      await vc(token, '/v10/projects/' + project + '/env?upsert=true', teamId, {
        method: 'POST',
        body: {
          key, value,
          type: sensitive ? 'sensitive' : 'encrypted',
          target: sensitive ? ['production', 'preview'] : ['production', 'preview', 'development'],
        },
      });
      return res.status(200).json({ ok: true });
    }

    // 3. EDIT EXISTING VARIABLE
    if (action === 'edit') {
      if (typeof key !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) return res.status(400).json({ error: 'Bad variable name' });
      
      // In Vercel, editing means deleting the old one and creating a new one
      if (envId) {
        await vc(token, '/v9/projects/' + project + '/env/' + envId, teamId, { method: 'DELETE' });
      }
      
      await vc(token, '/v10/projects/' + project + '/env', teamId, {
        method: 'POST',
        body: {
          key, value,
          type: sensitive ? 'sensitive' : 'encrypted',
          target: sensitive ? ['production', 'preview'] : ['production', 'preview', 'development'],
        },
      });
      return res.status(200).json({ ok: true });
    }

    // 4. REDEPLOY
    if (action === 'redeploy') {
      const p = await vc(token, '/v9/projects/' + project, teamId);
      const l = await vc(token, '/v6/deployments?projectId=' + p.id + '&limit=1&target=production&state=READY', teamId);
      const dep = l.deployments && l.deployments[0];
      if (!dep) return res.status(404).json({ error: 'No finished production deployment to redeploy yet' });
      
      const d = await vc(token, '/v13/deployments?forceNew=1', teamId, {
        method: 'POST',
        body: { name: project, deploymentId: dep.uid, target: 'production' },
      });
      return res.status(200).json({ ok: true, url: d.url });
    }

    return res.status(400).json({ error: 'Unknown action' });
  } catch (e) {
    return res.status(500).json({ error: String((e && e.message) || e) });
  }
};