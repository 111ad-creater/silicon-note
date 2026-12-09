// Central Owner-Only Auth & Cloudflare Worker+KV Cloud Progress Sync Engine

export const SYNCED_STORAGE_KEYS = [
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
];

export const SYNC_URL_STORAGE_KEY = 'silicon-note-sync-api-url-v1';
const OWNER_SESSION_KEY = 'silicon-note-owner-session-token-v1';
const OWNER_DEVICE_KEY = 'silicon-note-owner-device-token-v1';

export const CLOUD_HYDRATED_EVENT = 'silicon-note-cloud-hydrated';
export const LOCAL_SYNC_DIRTY_EVENT = 'silicon-note-local-dirty';
export const OWNER_BLOCKED_EVENT = 'silicon-note-owner-blocked';

export const DIRECT_WORKER_URL = 'https://silicon-note-sync.silicon-note-1004.workers.dev';
const PROXY_SYNC_PATH = '/api/sync';

function isLocalDevHost() {
  try {
    const host = window.location?.hostname || '';
    return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  } catch {
    return true;
  }
}

// 线上生产环境默认走 Netlify 同源反代 `/api/sync`（绕开国内对 *.workers.dev 的阻断与 CORS），
// 本地 localhost / 127.0.0.1 开发环境默认直连 Cloudflare Worker；也可通过 VITE_SYNC_API_URL 覆盖。
export function getDefaultSyncApiUrl() {
  const envUrl = (
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SYNC_API_URL) ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  if (envUrl) return envUrl;
  return isLocalDevHost() ? DIRECT_WORKER_URL : PROXY_SYNC_PATH;
}

export const DEFAULT_SYNC_API_URL = getDefaultSyncApiUrl();

export function normalizeSyncUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (!/^https?:\/\//i.test(trimmed) && !/^\/(?!\/)/.test(trimmed)) return '';
  return trimmed;
}

export function getSyncApiUrl() {
  try {
    const saved = localStorage.getItem(SYNC_URL_STORAGE_KEY);
    const norm = normalizeSyncUrl(saved || '');
    if (norm) {
      if (!isLocalDevHost() && norm === DIRECT_WORKER_URL) {
        try {
          localStorage.setItem(SYNC_URL_STORAGE_KEY, PROXY_SYNC_PATH);
        } catch {
          // ignore storage errors
        }
        return PROXY_SYNC_PATH;
      }
      return norm;
    }
  } catch {
    // ignore storage errors
  }
  return getDefaultSyncApiUrl();
}

export function saveSyncApiUrl(url) {
  const norm = normalizeSyncUrl(url);
  try {
    if (norm) {
      localStorage.setItem(SYNC_URL_STORAGE_KEY, norm);
    } else {
      localStorage.removeItem(SYNC_URL_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
  return norm;
}

export function getOwnerSessionToken() {
  try {
    const sessionTok = sessionStorage.getItem(OWNER_SESSION_KEY);
    if (sessionTok) return sessionTok;
    const deviceTok = localStorage.getItem(OWNER_DEVICE_KEY);
    if (deviceTok) return deviceTok;
    return '';
  } catch {
    return '';
  }
}

export function isDeviceRemembered() {
  try {
    return Boolean(localStorage.getItem(OWNER_DEVICE_KEY));
  } catch {
    return false;
  }
}

export function setOwnerSessionToken(token, { rememberDevice = true } = {}) {
  try {
    if (token) {
      sessionStorage.setItem(OWNER_SESSION_KEY, token);
      if (rememberDevice) {
        localStorage.setItem(OWNER_DEVICE_KEY, token);
      } else {
        localStorage.removeItem(OWNER_DEVICE_KEY);
      }
    } else {
      sessionStorage.removeItem(OWNER_SESSION_KEY);
      localStorage.removeItem(OWNER_DEVICE_KEY);
    }
  } catch {
    // ignore
  }
}

export function clearOwnerSessionToken() {
  setOwnerSessionToken('', { rememberDevice: false });
}

export function isOwnerSessionActive() {
  return Boolean(getOwnerSessionToken());
}

export function notifySyncedStorageChanged() {
  if (!isOwnerSessionActive()) return;
  try {
    window.dispatchEvent(new Event(LOCAL_SYNC_DIRTY_EVENT));
  } catch {
    // ignore
  }
}

export function emitOwnerBlocked(actionLabel = '修改内容') {
  try {
    window.dispatchEvent(
      new CustomEvent(OWNER_BLOCKED_EVENT, { detail: { actionLabel } })
    );
  } catch {
    // ignore
  }
}

export function collectSyncedSnapshot() {
  const data = {};
  try {
    SYNCED_STORAGE_KEYS.forEach((key) => {
      const val = localStorage.getItem(key);
      if (val !== null) {
        data[key] = val;
      }
    });
  } catch {
    // ignore
  }
  return data;
}

export function applyCloudSnapshot(data) {
  if (!data || typeof data !== 'object') return 0;
  let applied = 0;
  try {
    SYNCED_STORAGE_KEYS.forEach((key) => {
      if (typeof data[key] === 'string') {
        localStorage.setItem(key, data[key]);
        applied += 1;
      }
    });
    window.dispatchEvent(new CustomEvent(CLOUD_HYDRATED_EVENT, { detail: { applied } }));
    window.dispatchEvent(new Event('silicon-note-activity-updated'));
    window.dispatchEvent(new Event('silicon-note-wrongbook-updated'));
    window.dispatchEvent(new Event('silicon-note-resources-updated'));
  } catch {
    // ignore
  }
  return applied;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function verifyOwnerPasswordApi(apiUrl, password) {
  const base = normalizeSyncUrl(apiUrl);
  if (!base) {
    return { ok: false, error: '请先填写 Cloudflare Worker 同步地址' };
  }
  try {
    const res = await fetchWithTimeout(`${base}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) {
      return {
        ok: false,
        unauthorized: res.status === 401 || res.status === 403,
        error: json.error || `验证失败 (HTTP ${res.status})`,
      };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: `无法连接同步服务：${err?.message || '网络超时'}` };
  }
}

export async function pullCloudStateApi(apiUrl) {
  const base = normalizeSyncUrl(apiUrl);
  if (!base) {
    return { ok: false, unconfigured: true, error: '尚未配置同步地址' };
  }
  try {
    const res = await fetchWithTimeout(`${base}/state?t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) {
      return { ok: false, error: json.error || `拉取失败 (HTTP ${res.status})` };
    }
    return {
      ok: true,
      updatedAt: json.updatedAt || null,
      revision: Number(json.revision) || 0,
      data: json.data && typeof json.data === 'object' ? json.data : {},
    };
  } catch (err) {
    return { ok: false, error: `云端拉取失败：${err?.message || '网络异常'}` };
  }
}

export async function pushCloudStateApi(apiUrl, password, data) {
  const base = normalizeSyncUrl(apiUrl);
  if (!base) {
    return { ok: false, error: '尚未配置同步地址' };
  }
  if (!password) {
    return { ok: false, error: '站长会话已锁定，请重新输入密码' };
  }
  try {
    const res = await fetchWithTimeout(`${base}/state`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${password}`,
      },
      body: JSON.stringify({ data }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) {
      return {
        ok: false,
        unauthorized: res.status === 401,
        error: json.error || `同步失败 (HTTP ${res.status})`,
      };
    }
    return {
      ok: true,
      updatedAt: json.updatedAt || new Date().toISOString(),
      revision: Number(json.revision) || 1,
      keyCount: Number(json.keyCount) || Object.keys(data || {}).length,
    };
  } catch (err) {
    return { ok: false, error: `云端推送失败：${err?.message || '网络异常'}` };
  }
}
