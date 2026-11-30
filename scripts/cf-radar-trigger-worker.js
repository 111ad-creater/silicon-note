/**
 * Cloudflare Worker: Daily 16:17 (UTC+8) Trigger for SiliconNote AI Radar
 *
 * 1. Create a Worker in Cloudflare Dashboard -> Workers & Pages.
 * 2. Paste this file into the Worker editor.
 * 3. In Settings -> Variables and Secrets, add:
 *    - GITHUB_PAT (Secret): GitHub Fine-grained PAT with `Actions: Read and write` on `111ad-creater/silicon-note`
 *    - TRIGGER_KEY (Optional Secret): used only if you want to trigger manually via HTTP GET/POST ?key=...
 * 4. In Settings -> Triggers -> Cron Triggers, add:
 *    - `17 8 * * *`  (UTC 08:17 = Beijing Time 16:17 every day)
 */

const GITHUB_OWNER = '111ad-creater';
const GITHUB_REPO = 'silicon-note';
const WORKFLOW_FILE = 'update-ai-radar.yml';
const TARGET_REF = 'main';

async function dispatchRadarWorkflow(env) {
  if (!env.GITHUB_PAT) {
    throw new Error('Missing GITHUB_PAT secret in Cloudflare Worker environment.');
  }
  const url = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/actions/workflows/${WORKFLOW_FILE}/dispatches`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.GITHUB_PAT}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'SiliconNote-Cloudflare-Cron',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ ref: TARGET_REF }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`GitHub dispatch failed (${resp.status}): ${errText}`);
  }
  return { ok: true, status: resp.status, triggeredAt: new Date().toISOString() };
}

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(
      dispatchRadarWorkflow(env).then((res) => {
        console.log('Scheduled dispatch succeeded:', JSON.stringify(res));
      })
    );
  },

  async fetch(request, env) {
    const url = new URL(request.url);
    if (env.TRIGGER_KEY && url.searchParams.get('key') !== env.TRIGGER_KEY) {
      return new Response('Unauthorized', { status: 401 });
    }
    if (!env.TRIGGER_KEY && request.method === 'GET') {
      return new Response('SiliconNote Radar Cron Worker is active. Use POST or set TRIGGER_KEY.', {
        status: 200,
      });
    }
    try {
      const result = await dispatchRadarWorkflow(env);
      return Response.json(result, { status: 200 });
    } catch (err) {
      return Response.json({ ok: false, error: String(err?.message || err) }, { status: 500 });
    }
  },
};
