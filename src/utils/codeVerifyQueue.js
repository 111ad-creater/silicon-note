import {
  isOwnerSessionActive,
  notifySyncedStorageChanged,
  emitOwnerBlocked,
} from './ownerSync.js';

const HOST_STORAGE_KEY = 'silicon-note-campus-progress-v1';
const SUB_KEY = '__code_verify_queue__';

export const CODE_VERIFY_UPDATED_EVENT = 'silicon-note-code-verify-updated';

function readHostObject() {
  try {
    const raw = localStorage.getItem(HOST_STORAGE_KEY);
    if (!raw) return { 'analog-cmos': [] };
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed
      : { 'analog-cmos': [] };
  } catch {
    return { 'analog-cmos': [] };
  }
}

export function loadCodeVerifyMap() {
  const host = readHostObject();
  const q = host[SUB_KEY];
  return q && typeof q === 'object' && !Array.isArray(q) ? q : {};
}

export function getCodeVerifyStatus(codeKey) {
  if (!codeKey) return 'none';
  const entry = loadCodeVerifyMap()[codeKey];
  if (entry?.status === 'queued' || entry?.status === 'verified') {
    return entry.status;
  }
  return 'none';
}

export function setCodeVerifyStatus(codeKey, nextStatus) {
  if (!codeKey) return loadCodeVerifyMap();
  if (!isOwnerSessionActive()) {
    emitOwnerBlocked('修改待上机验证清单');
    return loadCodeVerifyMap();
  }
  const host = readHostObject();
  const prevMap =
    host[SUB_KEY] && typeof host[SUB_KEY] === 'object' ? { ...host[SUB_KEY] } : {};

  if (nextStatus === 'queued' || nextStatus === 'verified') {
    prevMap[codeKey] = {
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };
  } else {
    delete prevMap[codeKey];
  }

  host[SUB_KEY] = prevMap;
  try {
    localStorage.setItem(HOST_STORAGE_KEY, JSON.stringify(host));
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new Event(CODE_VERIFY_UPDATED_EVENT));
  notifySyncedStorageChanged();
  return prevMap;
}

export function cycleCodeVerifyStatus(codeKey) {
  const cur = getCodeVerifyStatus(codeKey);
  const next = cur === 'none' ? 'queued' : cur === 'queued' ? 'verified' : 'none';
  return setCodeVerifyStatus(codeKey, next);
}

export function getCodeVerifyCounts() {
  const map = loadCodeVerifyMap();
  let queued = 0;
  let verified = 0;
  Object.values(map).forEach((v) => {
    if (v?.status === 'queued') queued += 1;
    else if (v?.status === 'verified') verified += 1;
  });
  return { queued, verified };
}
