const { requireUser } = require('./_auth');

const API = 'https://api.vercel.com';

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

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  const uid = await requireUser(req, res);
  if (!uid) return;
  try {
    const { action, token, teamId, project, key, value, sensitive } = req.body || {};
    if (typeof token !== 'string' || !token) return res.status(400).json({ error: 'Missing Vercel token' });
    if (typeof project !== 'string' || !/^[\w.-]+$/.test(project)) return res.status(400).json({ error: 'Bad project name' });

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