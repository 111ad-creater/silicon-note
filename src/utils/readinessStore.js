import {
  isOwnerSessionActive,
  notifySyncedStorageChanged,
  emitOwnerBlocked,
} from './ownerSync.js';

const HOST_STORAGE_KEY = 'silicon-note-campus-progress-v1';
const SUB_KEY = '__readiness_checklist__';

export const READINESS_UPDATED_EVENT = 'silicon-note-readiness-updated';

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

export function loadReadinessIds() {
  const host = readHostObject();
  const arr = host[SUB_KEY];
  return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : [];
}

export function toggleReadinessId(itemId) {
  if (!itemId) return loadReadinessIds();
  if (!isOwnerSessionActive()) {
    emitOwnerBlocked('勾选求职能力验收清单');
    return loadReadinessIds();
  }
  const host = readHostObject();
  const prev = Array.isArray(host[SUB_KEY]) ? host[SUB_KEY] : [];
  const next = prev.includes(itemId)
    ? prev.filter((id) => id !== itemId)
    : [...prev, itemId];

  host[SUB_KEY] = next;
  try {
    localStorage.setItem(HOST_STORAGE_KEY, JSON.stringify(host));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(READINESS_UPDATED_EVENT));
  notifySyncedStorageChanged();
  return next;
}
