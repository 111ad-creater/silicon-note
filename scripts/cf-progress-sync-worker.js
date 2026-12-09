/**
 * Cloudflare Worker + KV: SiliconNote Owner-Only Progress Sync API
 *
 * 部署步骤（3 分钟，永久免费额度：100,000 次读/天 + 1,000 次写/天）：
 * 1. 登录 Cloudflare Dashboard -> Storage & Databases -> KV -> Create a namespace，名称填 `SILICON_NOTE_PROGRESS`。
 * 2. 进入 Workers & Pages -> Create -> Create Worker，名称填 `silicon-note-sync`，粘贴本文件全部内容并部署。
 * 3. 在 Worker 的 Settings -> Bindings -> Add binding -> KV namespace：
 *    - Variable name: `PROGRESS_KV`
 *    - KV namespace : 选择刚建的 `SILICON_NOTE_PROGRESS`
 * 4. 在 Worker 的 Settings -> Variables and Secrets -> Add：
 *    - `OWNER_PASSWORD` (勾选 Encrypt 加密 Secret)：设置你自己的站长切换密码（仅存云端，绝不出现在前端代码）
 *    - `ALLOWED_ORIGINS` (可选普通变量)：默认留空即允许 `https://silicon-note.netlify.app` 与本地 `localhost`/`127.0.0.1`
 * 5. 复制 Worker 域名（如 `https://silicon-note-sync.<你的子域>.workers.dev`），填进 SiliconNote 网站右上角小锁弹窗或 `VITE_SYNC_API_URL`。
 */

const STATE_KV_KEY = 'owner_state_v1';
const MAX_PAYLOAD_BYTES = 512 * 1024; // 512 KB

const ALLOWED_STORAGE_KEYS = new Set([
  'silicon-note-completed-lessons-v4',
  'silicon-note-activity-log-v1',
  'silicon-note-wrong-book-v1',
  'silicon-note-training-checklist-v1',
  'silicon-note-campus-progress-v1',
  'silicon-note-806-chapters-v1',
  'silicon-note-806-terms-v1',
  'silicon-note-806-question-marks-v1',
  'silicon-note-resources-v1',
  'silicon-note-resources-dismissed-seeds-v1',
  'sn_resume_blueprint_v1',
]);

function resolveCorsOrigin(request, env) {
  const origin = request.headers.get('Origin') || '';
  if (!origin) return '*';

  const custom = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (custom.length > 0) {
    if (custom.includes('*') || custom.includes(origin)) return origin;
    return custom[0];
  }

  if (
    origin === 'https://silicon-note.netlify.app' ||
    /^https:\/\/[a-z0-9-]+--silicon-note\.netlify\.app$/i.test(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
  ) {
    return origin;
  }
  return 'https://silicon-note.netlify.app';
}

function buildHeaders(request, env, extra = {}) {
  return {
    'Access-Control-Allow-Origin': resolveCorsOrigin(request, env),
    'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    Vary: 'Origin',
    ...extra,
  };
}

function jsonResp(request, env, body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: buildHeaders(request, env, {
      'Content-Type': 'application/json; charset=utf-8',
    }),
  });
}

async function sha256Bytes(str) {
  const buf = new TextEncoder().encode(String(str));
  return new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
}

async function verifyPassword(provided, expected) {
  if (!provided || !expected) return false;
  const [a, b] = await Promise.all([sha256Bytes(provided), sha256Bytes(expected)]);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function extractBearer(request) {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return '';
  return auth.slice(7).trim();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: buildHeaders(request, env) });
    }

    if (!env.PROGRESS_KV) {
      return jsonResp(request, env, { ok: false, error: 'Missing PROGRESS_KV binding' }, 500);
    }

    // 1. Public Read: GET / or GET /state
    if (request.method === 'GET' && (path === '/' || path === '/state')) {
      const raw = await env.PROGRESS_KV.get(STATE_KV_KEY);
      if (!raw) {
        return jsonResp(request, env, {
          ok: true,
          updatedAt: null,
          revision: 0,
          data: {},
        });
      }
      try {
        const parsed = JSON.parse(raw);
        return jsonResp(request, env, {
          ok: true,
          updatedAt: parsed.updatedAt || null,
          revision: Number(parsed.revision) || 1,
          data: parsed.data && typeof parsed.data === 'object' ? parsed.data : {},
        });
      } catch {
        return jsonResp(request, env, { ok: true, updatedAt: null, revision: 0, data: {} });
      }
    }

    // 2. Owner Password Verification: POST /verify
    if (request.method === 'POST' && path === '/verify') {
      if (!env.OWNER_PASSWORD) {
        return jsonResp(request, env, { ok: false, error: 'Worker 未配置 OWNER_PASSWORD Secret' }, 500);
      }
      let candidate = extractBearer(request);
      if (!candidate) {
        try {
          const body = await request.json();
          candidate = typeof body?.password === 'string' ? body.password : '';
        } catch {
          candidate = '';
        }
      }
      const valid = await verifyPassword(candidate, env.OWNER_PASSWORD);
      if (!valid) {
        return jsonResp(request, env, { ok: false, error: '站长密码错误' }, 401);
      }
      return jsonResp(request, env, { ok: true, verifiedAt: new Date().toISOString() }, 200);
    }

    // 3. Owner-Only Write: PUT /state
    if (request.method === 'PUT' && (path === '/' || path === '/state')) {
      if (!env.OWNER_PASSWORD) {
        return jsonResp(request, env, { ok: false, error: 'Worker 未配置 OWNER_PASSWORD Secret' }, 500);
      }
      const token = extractBearer(request);
      const valid = await verifyPassword(token, env.OWNER_PASSWORD);
      if (!valid) {
        return jsonResp(request, env, { ok: false, error: '未授权：仅站长可写入云端进度' }, 401);
      }

      const rawText = await request.text();
      if (rawText.length > MAX_PAYLOAD_BYTES) {
        return jsonResp(request, env, { ok: false, error: '同步数据超过 512KB 上限' }, 413);
      }

      let body;
      try {
        body = JSON.parse(rawText);
      } catch {
        return jsonResp(request, env, { ok: false, error: '非法 JSON 格式' }, 400);
      }

      const incoming = body?.data;
      if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
        return jsonResp(request, env, { ok: false, error: '缺少 data 对象' }, 400);
      }

      const sanitized = {};
      for (const [k, v] of Object.entries(incoming)) {
        if (ALLOWED_STORAGE_KEYS.has(k) && typeof v === 'string') {
          sanitized[k] = v;
        }
      }

      let prevRevision = 0;
      const existingRaw = await env.PROGRESS_KV.get(STATE_KV_KEY);
      if (existingRaw) {
        try {
          prevRevision = Number(JSON.parse(existingRaw)?.revision) || 0;
        } catch {
          prevRevision = 0;
        }
      }

      const record = {
        app: 'SiliconNote',
        updatedAt: new Date().toISOString(),
        revision: prevRevision + 1,
        data: sanitized,
      };
      await env.PROGRESS_KV.put(STATE_KV_KEY, JSON.stringify(record));

      return jsonResp(request, env, {
        ok: true,
        updatedAt: record.updatedAt,
        revision: record.revision,
        keyCount: Object.keys(sanitized).length,
      });
    }

    return jsonResp(request, env, { ok: false, error: 'Not Found' }, 404);
  },
};
