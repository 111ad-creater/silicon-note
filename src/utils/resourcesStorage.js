// LocalStorage CRUD & 安全外链规范化工具（好站笔记中心）
import { SEED_RESOURCES, RESOURCE_KIND_MAP } from '../data/seedResources';
import { DEPTH_ORDER, PILLAR_MAP } from '../data/depthTracks';
import { isOwnerSessionActive, notifySyncedStorageChanged } from './ownerSync.js';

export const STORAGE_RESOURCES_KEY = 'silicon-note-resources-v1';
export const STORAGE_DISMISSED_SEEDS_KEY = 'silicon-note-resources-dismissed-seeds-v1';
export const RESOURCES_UPDATED_EVENT = 'silicon-note-resources-updated';

const SEED_MAP = SEED_RESOURCES.reduce((acc, item) => {
  acc[item.id] = item;
  return acc;
}, {});

function emitResourcesUpdated() {
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(RESOURCES_UPDATED_EVENT));
    }
  } catch {
    // ignore in non-browser environments
  }
}

/**
 * 规范化并校验外链 URL：
 * - 严格拦截 javascript: / data: / vbscript: / file: 等危险协议
 * - 若用户漏写协议头（如 docs.vllm.ai），自动补全 https://
 * - 个人笔记（kind === 'note'）允许留空 URL；其它类型必填合法 http/https URL
 */
export function normalizeSafeUrl(rawUrl, { allowEmpty = false } = {}) {
  const cleaned = String(rawUrl || '').trim();
  if (!cleaned) {
    if (allowEmpty) return { ok: true, url: '', hostname: '' };
    return { ok: false, url: '', hostname: '', error: '请输入有效的网站链接（如 https://docs.vllm.ai/）' };
  }

  // 清除控制字符与空白后检测危险协议前缀
  const schemeProbe = cleaned.replace(/[\u0000-\u0020]+/g, '').toLowerCase();
  if (/^(javascript|data|vbscript|file|blob):/.test(schemeProbe)) {
    return { ok: false, url: '', hostname: '', error: '不支持不安全的链接协议，请使用 http:// 或 https://' };
  }

  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(cleaned);
  const candidate = hasScheme ? cleaned : `https://${cleaned}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false, url: '', hostname: '', error: '仅支持 http:// 或 https:// 协议链接' };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      // 允许 localhost 作为本地文档服务，拦截明显非法域名
      if (parsed.hostname !== 'localhost') {
        return { ok: false, url: '', hostname: '', error: '请输入包含有效域名的链接（例如 horace.io/brrr_intro.html）' };
      }
    }
    return { ok: true, url: parsed.href, hostname: parsed.hostname.replace(/^www\./, '') };
  } catch {
    return { ok: false, url: '', hostname: '', error: '链接格式无效，请检查拼写' };
  }
}

export function getDisplayHost(url) {
  if (!url) return '';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/**
 * 解析逗号 / 中文逗号 / 空格分隔的标签输入
 */
export function parseTagsInput(input) {
  if (Array.isArray(input)) {
    return Array.from(
      new Set(
        input
          .map((t) => String(t || '').trim().replace(/^#+/, ''))
          .filter(Boolean)
      )
    ).slice(0, 12);
  }
  return Array.from(
    new Set(
      String(input || '')
        .split(/[\s,，、;；]+/)
        .map((t) => t.trim().replace(/^#+/, ''))
        .filter(Boolean)
    )
  ).slice(0, 12);
}

function readStoredRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_RESOURCES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredRecords(records) {
  if (!isOwnerSessionActive()) return;
  try {
    localStorage.setItem(STORAGE_RESOURCES_KEY, JSON.stringify(records));
    emitResourcesUpdated();
    if (isOwnerSessionActive()) notifySyncedStorageChanged();
  } catch {
    // ignore quota / privacy mode errors
  }
}

export function readDismissedSeedIds() {
  try {
    const raw = localStorage.getItem(STORAGE_DISMISSED_SEEDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function writeDismissedSeedIds(ids) {
  if (!isOwnerSessionActive()) return;
  try {
    localStorage.setItem(STORAGE_DISMISSED_SEEDS_KEY, JSON.stringify(Array.from(new Set(ids))));
    emitResourcesUpdated();
    if (isOwnerSessionActive()) notifySyncedStorageChanged();
  } catch {
    // ignore storage errors
  }
}

function sanitizeRecord(item) {
  const kind = RESOURCE_KIND_MAP[item?.kind] ? item.kind : 'site';
  const depth = DEPTH_ORDER.includes(item?.depth) ? item.depth : 'intro';
  const pillarId = PILLAR_MAP[item?.pillarId] ? item.pillarId : '';
  const urlCheck = normalizeSafeUrl(item?.url, { allowEmpty: true });

  return {
    id: String(item?.id || ''),
    title: String(item?.title || '').trim(),
    url: urlCheck.ok ? urlCheck.url : '',
    kind,
    category: String(item?.category || '').trim() || (kind === 'note' ? '个人自建笔记' : '未分类'),
    depth,
    pillarId,
    note: String(item?.note || ''),
    tags: parseTagsInput(item?.tags),
    pinned: Boolean(item?.pinned),
    isBuiltIn: Boolean(item?.isBuiltIn || SEED_MAP[item?.id]),
    createdAt: item?.createdAt || new Date().toISOString(),
    updatedAt: item?.updatedAt || new Date().toISOString(),
  };
}

/**
 * 合并加载所有生效的资源：
 * - 用户自建项（isBuiltIn: false）
 * - 未被删除的内置推荐项（若用户编辑/置顶过，则优先取 localStorage 覆盖版）
 */
export function loadResources() {
  const saved = readStoredRecords().map(sanitizeRecord).filter((r) => r.id && r.title);
  const dismissedSet = new Set(readDismissedSeedIds());
  const savedById = new Map(saved.map((r) => [r.id, r]));

  const customItems = saved.filter((r) => !SEED_MAP[r.id]);
  const activeSeeds = [];

  SEED_RESOURCES.forEach((seed) => {
    if (dismissedSet.has(seed.id)) return;
    const override = savedById.get(seed.id);
    activeSeeds.push(override ? { ...override, isBuiltIn: true } : { ...seed });
  });

  return [...customItems, ...activeSeeds];
}

export function sortResources(items = [], sortBy = 'pinned_updated') {
  const copy = [...items];
  copy.sort((a, b) => {
    if (sortBy === 'title') {
      return a.title.localeCompare(b.title, 'zh-CN');
    }
    if (sortBy === 'pinned_updated') {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) {
        return a.pinned ? -1 : 1;
      }
    }
    const ta = new Date(a.updatedAt || a.createdAt || 0).getTime();
    const tb = new Date(b.updatedAt || b.createdAt || 0).getTime();
    return tb - ta;
  });
  return copy;
}

/**
 * 新增或更新任意一条资源（内置与自建均可完整编辑，含备注 note）
 */
export function upsertResource(draft) {
  const title = String(draft?.title || '').trim();
  if (!title) {
    return { ok: false, error: '请填写标题（网站名称或笔记标题）' };
  }

  const kind = RESOURCE_KIND_MAP[draft?.kind] ? draft.kind : 'site';
  const urlCheck = normalizeSafeUrl(draft?.url, { allowEmpty: kind === 'note' });
  if (!urlCheck.ok) {
    return { ok: false, error: urlCheck.error };
  }

  const now = new Date().toISOString();
  const isEditing = Boolean(draft?.id);
  const id = isEditing
    ? String(draft.id)
    : `res-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const isBuiltIn = Boolean(SEED_MAP[id]);

  const saved = readStoredRecords();
  const existingIdx = saved.findIndex((r) => r.id === id);
  const existing = existingIdx >= 0 ? saved[existingIdx] : SEED_MAP[id] || null;

  const nextRecord = sanitizeRecord({
    ...existing,
    ...draft,
    id,
    title,
    url: urlCheck.url,
    kind,
    isBuiltIn,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  });

  const nextSaved = [...saved];
  if (existingIdx >= 0) {
    nextSaved[existingIdx] = nextRecord;
  } else {
    nextSaved.unshift(nextRecord);
  }

  // 若编辑了曾被隐藏的种子项，将其从 dismissed 列表移除
  if (isBuiltIn) {
    const dismissed = readDismissedSeedIds();
    if (dismissed.includes(id)) {
      writeDismissedSeedIds(dismissed.filter((x) => x !== id));
    }
  }

  writeStoredRecords(nextSaved);
  return { ok: true, item: nextRecord, items: loadResources() };
}

/**
 * 删除任意资源：
 * - 自建项：从 STORAGE_RESOURCES_KEY 移除
 * - 内置种子项：同步写入 STORAGE_DISMISSED_SEEDS_KEY，确保刷新后保持删除状态
 * 返回 deletedItem 以便 UI 提供 5 秒内一键撤销（Undo）
 */
export function deleteResource(id) {
  if (!id) return { ok: false, items: loadResources(), deletedItem: null };
  const currentAll = loadResources();
  const target = currentAll.find((r) => r.id === id) || null;

  const nextSaved = readStoredRecords().filter((r) => r.id !== id);
  writeStoredRecords(nextSaved);

  if (SEED_MAP[id]) {
    const dismissed = readDismissedSeedIds();
    if (!dismissed.includes(id)) {
      writeDismissedSeedIds([...dismissed, id]);
    }
  }

  return { ok: true, deletedItem: target, items: loadResources() };
}

/**
 * 撤销刚刚删除的单条资源（支持自建项与内置项）
 */
export function undoDeleteResource(deletedItem) {
  if (!deletedItem || !deletedItem.id) return loadResources();
  const id = deletedItem.id;

  if (SEED_MAP[id]) {
    const dismissed = readDismissedSeedIds().filter((x) => x !== id);
    writeDismissedSeedIds(dismissed);
  }

  const saved = readStoredRecords().filter((r) => r.id !== id);
  // 若与内置种子内容不同或是自建项，写回 STORAGE_RESOURCES_KEY 以保留用户备注与置顶状态
  if (!SEED_MAP[id] || JSON.stringify(deletedItem) !== JSON.stringify(SEED_MAP[id])) {
    saved.unshift(sanitizeRecord(deletedItem));
    writeStoredRecords(saved);
  } else {
    emitResourcesUpdated();
  }

  return loadResources();
}

/**
 * 切换置顶状态
 */
export function togglePinResource(id) {
  const current = loadResources().find((r) => r.id === id);
  if (!current) return loadResources();
  const res = upsertResource({
    ...current,
    pinned: !current.pinned,
  });
  return res.ok ? res.items : loadResources();
}

/**
 * 恢复被删除的内置默认推荐，绝不覆盖或清空用户自建书签/笔记及已有修改
 */
export function restoreDismissedSeeds() {
  const dismissed = readDismissedSeedIds();
  const restoredCount = dismissed.filter((id) => Boolean(SEED_MAP[id])).length;
  if (restoredCount > 0) {
    writeDismissedSeedIds([]);
  }
  return {
    restoredCount,
    items: loadResources(),
  };
}

export function getDismissedSeedCount() {
  return readDismissedSeedIds().filter((id) => Boolean(SEED_MAP[id])).length;
}

export function getResourcesBackupStats() {
  const all = loadResources();
  const customCount = all.filter((r) => !r.isBuiltIn).length;
  const savedRaw = readStoredRecords();
  const editedSeedCount = savedRaw.filter((r) => Boolean(SEED_MAP[r.id])).length;
  const dismissedCount = getDismissedSeedCount();
  return {
    totalActive: all.length,
    customCount,
    editedSeedCount,
    dismissedCount,
  };
}
