import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Bookmark,
  Globe,
  StickyNote,
  FileText,
  Code2,
  Wrench,
  Pin,
  Pencil,
  Trash2,
  Plus,
  Search,
  RotateCcw,
  ExternalLink,
  ArrowUpRight,
  X,
  Check,
  AlertTriangle,
  Tag,
  ArrowUpDown,
  Lock,
} from 'lucide-react';
import { useOwnerMode } from '../context/OwnerModeContext';
import { CLOUD_HYDRATED_EVENT } from '../utils/ownerSync';
import {
  RESOURCES_UPDATED_EVENT,
  normalizeSafeUrl,
  getDisplayHost,
  parseTagsInput,
  loadResources,
  sortResources,
  upsertResource,
  deleteResource,
  undoDeleteResource,
  togglePinResource,
  restoreDismissedSeeds,
  getDismissedSeedCount,
} from '../utils/resourcesStorage';
import {
  RESOURCE_KINDS,
  RESOURCE_KIND_MAP,
  DEFAULT_RESOURCE_CATEGORIES,
} from '../data/seedResources';
import {
  DEPTH_ORDER,
  DEPTH_TRACKS,
  DEPTH_PILLARS,
  PILLAR_MAP,
} from '../data/depthTracks';
import { DepthBadge } from '../components/depth/DepthBadge';

const KIND_STYLE_META = {
  site: {
    icon: Globe,
    badgeClass: 'bg-accent/10 text-accent-fg border-accent/25',
  },
  note: {
    icon: StickyNote,
    badgeClass: 'bg-warn/10 text-warn-fg border-warn/30',
  },
  paper: {
    icon: FileText,
    badgeClass: 'bg-depth-3/10 text-depth-3-fg border-depth-3/25',
  },
  repo: {
    icon: Code2,
    badgeClass: 'bg-ok/10 text-ok-fg border-ok/25',
  },
  tool: {
    icon: Wrench,
    badgeClass: 'bg-depth-1/10 text-depth-1-fg border-depth-1/25',
  },
};

function createEmptyDraft() {
  return {
    id: '',
    title: '',
    url: '',
    kind: 'site',
    category: '',
    depth: 'intro',
    pillarId: '',
    tagsInput: '',
    note: '',
    pinned: false,
  };
}

function toEditorDraft(item) {
  if (!item) return createEmptyDraft();
  return {
    id: item.id || '',
    title: item.title || '',
    url: item.url || '',
    kind: item.kind || 'site',
    category: item.category || '',
    depth: item.depth || 'intro',
    pillarId: item.pillarId || '',
    tagsInput: Array.isArray(item.tags) ? item.tags.join(', ') : '',
    note: item.note || '',
    pinned: Boolean(item.pinned),
  };
}

function ResourceEditorModal({
  isOpen,
  initialItem,
  focusField = 'title',
  onClose,
  onSaved,
}) {
  const [draft, setDraft] = useState(() => toEditorDraft(initialItem));
  const [error, setError] = useState('');
  const titleInputRef = useRef(null);
  const noteTextareaRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraft(toEditorDraft(initialItem));
    setError('');
    const timer = setTimeout(() => {
      if (focusField === 'note') {
        noteTextareaRef.current?.focus();
      } else {
        titleInputRef.current?.focus();
      }
    }, 30);
    return () => clearTimeout(timer);
  }, [isOpen, initialItem, focusField]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isEditing = Boolean(draft.id);
  const isPureNote = draft.kind === 'note';

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const res = upsertResource({
      id: draft.id || undefined,
      title: draft.title,
      url: draft.url,
      kind: draft.kind,
      category: draft.category,
      depth: draft.depth,
      pillarId: draft.pillarId,
      tags: parseTagsInput(draft.tagsInput),
      note: draft.note,
      pinned: draft.pinned,
    });
    if (!res.ok) {
      setError(res.error || '保存失败，请检查填写内容');
      return;
    }
    onSaved(res.items, res.item);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/35 dark:bg-black/60 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="resource-editor-title"
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-panel border border-line/80 sn-glass-modal p-6 space-y-5 animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-line-soft">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/25 grid place-items-center text-accent-fg">
              <Bookmark className="w-4 h-4" />
            </span>
            <div>
              <h2 id="resource-editor-title" className="text-base font-bold text-fg">
                {isEditing ? '编辑好站与个人笔记' : '添加好站 / 个人笔记'}
              </h2>
              <p className="text-[11px] text-fg-subtle">
                {initialItem?.isBuiltIn
                  ? '内置推荐支持随时修改标题、标签或补充你的个人精读备注'
                  : '支持外部网站链接、源码论文或纯个人精读笔记（本地浏览器持久保存）'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭弹窗"
            className="sn-icon-btn"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-danger/35 bg-danger/10 px-3.5 py-2.5 flex items-center gap-2 text-xs text-danger-fg"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Kind pills */}
          <div>
            <span className="sn-label">资源类型</span>
            <div className="flex flex-wrap gap-1.5">
              {RESOURCE_KINDS.map((k) => {
                const selected = draft.kind === k.id;
                const Icon = KIND_STYLE_META[k.id]?.icon || Globe;
                return (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, kind: k.id }))}
                    className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium border transition-colors ${
                      selected
                        ? 'bg-accent/12 border-accent/45 text-accent-fg font-semibold'
                        : 'bg-well border-line text-fg-muted hover:text-fg hover:border-line-strong'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{k.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title & URL */}
          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="res-title" className="sn-label">
                标题 <span className="text-danger-fg">*</span>
              </label>
              <input
                ref={titleInputRef}
                id="res-title"
                type="text"
                value={draft.title}
                onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="例如：vLLM PagedAttention 官方文档"
                className="sn-input"
              />
            </div>

            <div>
              <label htmlFor="res-url" className="sn-label">
                网址 URL{' '}
                <span className="text-fg-subtle font-normal">
                  {isPureNote ? '（纯个人笔记可留空）' : '（自动补全 https://）'}
                </span>
              </label>
              <input
                id="res-url"
                type="text"
                value={draft.url}
                onChange={(e) => setDraft((prev) => ({ ...prev, url: e.target.value }))}
                placeholder={isPureNote ? '选填：可附上参考链接' : '例如：docs.vllm.ai'}
                className="sn-input font-mono text-xs"
              />
            </div>
          </div>

          {/* Category, Depth, Pillar */}
          <div className="grid sm:grid-cols-3 gap-3.5">
            <div>
              <label htmlFor="res-category" className="sn-label">
                分类专栏
              </label>
              <input
                id="res-category"
                type="text"
                list="resource-categories-list"
                value={draft.category}
                onChange={(e) => setDraft((prev) => ({ ...prev, category: e.target.value }))}
                placeholder={isPureNote ? '个人自建笔记' : '例如：推理引擎文档'}
                className="sn-input"
              />
              <datalist id="resource-categories-list">
                {DEFAULT_RESOURCE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="res-depth" className="sn-label">
                对应纵深层级
              </label>
              <select
                id="res-depth"
                value={draft.depth}
                onChange={(e) => setDraft((prev) => ({ ...prev, depth: e.target.value }))}
                className="sn-input"
              >
                {DEPTH_ORDER.map((d) => (
                  <option key={d} value={d}>
                    {DEPTH_TRACKS[d]?.label || d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="res-pillar" className="sn-label">
                关联技术支柱
              </label>
              <select
                id="res-pillar"
                value={draft.pillarId}
                onChange={(e) => setDraft((prev) => ({ ...prev, pillarId: e.target.value }))}
                className="sn-input"
              >
                <option value="">不关联支柱</option>
                {DEPTH_PILLARS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} · {p.shortTitle}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label htmlFor="res-tags" className="sn-label">
              标签 <span className="text-fg-subtle font-normal">（用逗号或空格分隔）</span>
            </label>
            <input
              id="res-tags"
              type="text"
              value={draft.tagsInput}
              onChange={(e) => setDraft((prev) => ({ ...prev, tagsInput: e.target.value }))}
              placeholder="例如：vLLM, KV Cache, Roofline"
              className="sn-input font-mono text-xs"
            />
          </div>

          {/* Multi-line Personal Note */}
          <div>
            <label htmlFor="res-note" className="sn-label flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-warn-fg font-semibold">
                <StickyNote className="w-3.5 h-3.5" />
                <span>我的备注 / 精读笔记</span>
              </span>
              <span className="text-[11px] font-normal text-fg-subtle">支持多行换行保存</span>
            </label>
            <textarea
              ref={noteTextareaRef}
              id="res-note"
              rows={5}
              value={draft.note}
              onChange={(e) => setDraft((prev) => ({ ...prev, note: e.target.value }))}
              placeholder="记录为什么值得看、核心公式/结论、踩坑记录或阅读进度..."
              className="sn-textarea"
            />
          </div>

          {/* Pin toggle + Submit */}
          <div className="pt-2 border-t border-line-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-fg-muted cursor-pointer select-none">
              <input
                type="checkbox"
                checked={draft.pinned}
                onChange={(e) => setDraft((prev) => ({ ...prev, pinned: e.target.checked }))}
                className="w-4 h-4 rounded border-line bg-well text-amber-500 focus:ring-warn/40"
              />
              <Pin className="w-3.5 h-3.5 text-warn-fg" />
              <span>置顶显示（同步展示在首页「好站速达」）</span>
            </label>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="sn-btn-sm border border-line bg-surface text-fg-muted hover:text-fg hover:border-line-strong"
              >
                取消
              </button>
              <button
                type="submit"
                className="sn-btn-sm bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-glow-cyber"
              >
                <Check className="w-4 h-4" />
                <span>{isEditing ? '保存修改' : '确认添加'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ResourcesPage({
  onOpenLesson,
  onOpenDepth,
  focusedResourceId = null,
  onClearFocus,
}) {
  const { isOwner, requireOwnerAction } = useOwnerMode();
  const [items, setItems] = useState(() => loadResources());
  const [dismissedCount, setDismissedCount] = useState(() => getDismissedSeedCount());

  const [searchQuery, setSearchQuery] = useState('');
  const [kindFilter, setKindFilter] = useState('all');
  const [depthFilter, setDepthFilter] = useState('all');
  const [pillarFilter, setPillarFilter] = useState('all');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [sortBy, setSortBy] = useState('pinned_updated');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editorFocusField, setEditorFocusField] = useState('title');

  const [undoToast, setUndoToast] = useState(null);
  const [statusBanner, setStatusBanner] = useState(null);

  const undoTimerRef = useRef(null);
  const bannerTimerRef = useRef(null);
  const cardRefs = useRef({});

  useEffect(() => {
    if (!isOwner && editorOpen) {
      setEditorOpen(false);
    }
  }, [isOwner, editorOpen]);

  useEffect(() => {
    const syncFromStorage = () => {
      setItems(loadResources());
      setDismissedCount(getDismissedSeedCount());
    };
    window.addEventListener(RESOURCES_UPDATED_EVENT, syncFromStorage);
    window.addEventListener(CLOUD_HYDRATED_EVENT, syncFromStorage);
    return () => {
      window.removeEventListener(RESOURCES_UPDATED_EVENT, syncFromStorage);
      window.removeEventListener(CLOUD_HYDRATED_EVENT, syncFromStorage);
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, []);

  // Scroll to and highlight focused item when navigated from SpotlightSearch or HomePage
  useEffect(() => {
    if (!focusedResourceId) return undefined;
    const exists = items.some((it) => it.id === focusedResourceId);
    if (!exists) return undefined;

    // Reset filters if needed so the focused item is visible
    setSearchQuery('');
    setKindFilter('all');
    setDepthFilter('all');
    setPillarFilter('all');
    setPinnedOnly(false);

    const scrollTimer = setTimeout(() => {
      cardRefs.current[focusedResourceId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 60);

    const clearTimer = setTimeout(() => {
      onClearFocus?.();
    }, 2500);

    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(clearTimer);
    };
  }, [focusedResourceId, items, onClearFocus]);

  const stats = useMemo(() => {
    const pinnedCount = items.filter((r) => r.pinned).length;
    const customCount = items.filter((r) => !r.isBuiltIn).length;
    return { total: items.length, pinnedCount, customCount };
  }, [items]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      kindFilter !== 'all' ||
      depthFilter !== 'all' ||
      pillarFilter !== 'all' ||
      pinnedOnly
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = items.filter((item) => {
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (depthFilter !== 'all' && item.depth !== depthFilter) return false;
      if (pillarFilter !== 'all' && item.pillarId !== pillarFilter) return false;
      if (pinnedOnly && !item.pinned) return false;
      if (q) {
        const haystack = [
          item.title,
          item.url,
          item.note,
          item.category,
          ...(item.tags || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
    return sortResources(matched, sortBy);
  }, [items, searchQuery, kindFilter, depthFilter, pillarFilter, pinnedOnly, sortBy]);

  const resetFilters = () => {
    setSearchQuery('');
    setKindFilter('all');
    setDepthFilter('all');
    setPillarFilter('all');
    setPinnedOnly(false);
  };

  const openCreateModal = () => {
    if (!requireOwnerAction('编辑好站与笔记')) return;
    setEditingItem(null);
    setEditorFocusField('title');
    setEditorOpen(true);
  };

  const openEditModal = (item, focusField = 'title') => {
    if (!requireOwnerAction('编辑好站与笔记')) return;
    setEditingItem(item);
    setEditorFocusField(focusField);
    setEditorOpen(true);
  };

  const handleTogglePin = (id) => {
    if (!requireOwnerAction('编辑好站与笔记')) return;
    const next = togglePinResource(id);
    setItems(next);
  };

  const handleDelete = (id) => {
    if (!requireOwnerAction('编辑好站与笔记')) return;
    const res = deleteResource(id);
    if (!res.ok) return;
    setItems(res.items);
    setDismissedCount(getDismissedSeedCount());

    if (res.deletedItem) {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      setUndoToast({
        item: res.deletedItem,
        message: `已删除「${res.deletedItem.title}」`,
      });
      undoTimerRef.current = setTimeout(() => {
        setUndoToast(null);
      }, 5000);
    }
  };

  const handleUndoDelete = () => {
    if (!requireOwnerAction('编辑好站与笔记')) return;
    if (!undoToast?.item) return;
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    const next = undoDeleteResource(undoToast.item);
    setItems(next);
    setDismissedCount(getDismissedSeedCount());
    setUndoToast(null);
  };

  const handleRestoreDefaults = () => {
    if (!requireOwnerAction('编辑好站与笔记')) return;
    const res = restoreDismissedSeeds();
    setItems(res.items);
    setDismissedCount(getDismissedSeedCount());
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    setStatusBanner(
      res.restoredCount > 0
        ? `已恢复 ${res.restoredCount} 条默认推荐（你的自建笔记与已有修改均完好保留）。`
        : '当前所有默认推荐均已在列表中，未丢失任何条目。'
    );
    bannerTimerRef.current = setTimeout(() => setStatusBanner(null), 4000);
  };

  return (
    <div className="py-8 sm:py-10 space-y-6 pb-20">
      {/* Hero / Header Bar */}
      <header className="sn-section-head">
        <div>
          <div className="sn-eyebrow text-accent-fg">
            CURATED HUB &amp; PERSONAL NOTES · 好站与个人笔记
          </div>
          <h1 className="mt-1 text-2xl sm:text-[28px] font-extrabold tracking-tight text-fg leading-tight">
            好站笔记中心
          </h1>
          <p className="sn-lead">
            收藏高信噪比 AI 芯片与推理系统网站、源码与个人精读备注；点击直达原站，支持随时增删改与跨设备 JSON 备份。
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-mono text-fg-muted">
            <span className="sn-chip">共 {stats.total} 条</span>
            <span className="sn-chip text-warn-fg border-warn/30 bg-warn/10">
              已置顶 {stats.pinnedCount}
            </span>
            <span className="sn-chip text-ok-fg border-ok/25 bg-ok/10">
              自建 {stats.customCount}
            </span>
            {hasActiveFilters && (
              <span className="sn-chip text-accent-fg border-accent/30 bg-accent/10">
                当前匹配 {filteredItems.length} 条
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isOwner ? (
            <>
              <button
                type="button"
                onClick={handleRestoreDefaults}
                disabled={dismissedCount === 0}
                title={
                  dismissedCount > 0
                    ? '恢复曾被删除的内置默认推荐（保留所有自建与修改）'
                    : '当前没有已移除的内置推荐'
                }
                className={`sn-btn-sm border transition-colors ${
                  dismissedCount > 0
                    ? 'border-line bg-surface text-fg hover:border-line-strong hover:bg-surface-2'
                    : 'border-line-soft bg-well text-fg-subtle opacity-65 cursor-not-allowed'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>恢复默认推荐 ({dismissedCount})</span>
              </button>

              <button
                type="button"
                onClick={openCreateModal}
                className="sn-btn-primary h-10 px-4 text-[13px]"
              >
                <Plus className="w-4 h-4" />
                <span>添加好站 / 笔记</span>
              </button>
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs font-mono border border-line bg-well text-fg-subtle">
              <Lock className="w-3.5 h-3.5" />
              <span>访客只读 · 仅站长可增删改</span>
            </span>
          )}
        </div>
      </header>

      {/* Restore defaults status banner */}
      {statusBanner && (
        <div className="rounded-xl border border-ok/35 bg-ok/10 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-ok-fg animate-fade-in-up">
          <span className="inline-flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{statusBanner}</span>
          </span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            aria-label="关闭提示"
            className="hover:opacity-80"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Search & Multi-Facet Filter Bar */}
      <section aria-label="筛选与检索" className="sn-card p-4 sm:p-5 space-y-3.5">
        {/* Row 1: Search + Pinned Only + Sort */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-fg-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索标题、网址、标签或个人备注..."
              className="sn-input pl-9 pr-8"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="清空搜索"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-fg-subtle hover:text-fg"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPinnedOnly((v) => !v)}
              aria-pressed={pinnedOnly}
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium border transition-colors ${
                pinnedOnly
                  ? 'bg-warn/15 border-warn/40 text-warn-fg font-semibold'
                  : 'bg-well border-line text-fg-muted hover:text-fg hover:border-line-strong'
              }`}
            >
              <Pin className="w-3.5 h-3.5" />
              <span>仅看置顶</span>
            </button>

            <div className="relative flex items-center">
              <ArrowUpDown className="w-3.5 h-3.5 text-fg-subtle absolute left-2.5 pointer-events-none" />
              <select
                aria-label="排序方式"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-9 pl-8 pr-3 rounded-lg border border-line bg-well text-xs font-medium text-fg focus-visible:outline-none focus:border-accent/60"
              >
                <option value="pinned_updated">置顶与最近更新</option>
                <option value="newest">最新修改</option>
                <option value="title">标题 A-Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Row 2: Kind chips, Depth chips, Pillar select */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-line-soft">
          {/* Kind Filter */}
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setKindFilter('all')}
              className={`h-7 px-2.5 rounded-md text-xs font-medium transition-colors ${
                kindFilter === 'all'
                  ? 'bg-accent/15 text-accent-fg border border-accent/35 font-semibold'
                  : 'text-fg-muted hover:text-fg hover:bg-surface-2 border border-transparent'
              }`}
            >
              全部
            </button>
            {RESOURCE_KINDS.map((k) => {
              const active = kindFilter === k.id;
              return (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setKindFilter(active ? 'all' : k.id)}
                  className={`h-7 px-2.5 rounded-md text-xs font-medium transition-colors ${
                    active
                      ? 'bg-accent/15 text-accent-fg border border-accent/35 font-semibold'
                      : 'text-fg-muted hover:text-fg hover:bg-surface-2 border border-transparent'
                  }`}
                >
                  {k.label}
                </button>
              );
            })}
          </div>

          <span aria-hidden="true" className="hidden sm:inline-block w-px h-4 bg-line mx-0.5" />

          {/* Depth Filter */}
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setDepthFilter('all')}
              className={`h-7 px-2.5 rounded-md text-xs font-medium transition-colors ${
                depthFilter === 'all'
                  ? 'bg-surface-2 text-fg border border-line-strong font-semibold'
                  : 'text-fg-muted hover:text-fg hover:bg-surface-2 border border-transparent'
              }`}
            >
              全部深度
            </button>
            {DEPTH_ORDER.map((d) => {
              const active = depthFilter === d;
              const shortText =
                d === 'intro' ? '入门' : d === 'advanced' ? '进阶' : '顶尖';
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDepthFilter(active ? 'all' : d)}
                  className={`h-7 px-2.5 rounded-md text-xs font-medium transition-colors ${
                    active
                      ? 'bg-surface-2 text-fg border border-line-strong font-semibold'
                      : 'text-fg-muted hover:text-fg hover:bg-surface-2 border border-transparent'
                  }`}
                >
                  {shortText}
                </button>
              );
            })}
          </div>

          <span aria-hidden="true" className="hidden sm:inline-block w-px h-4 bg-line mx-0.5" />

          {/* Pillar Filter */}
          <select
            aria-label="按技术支柱筛选"
            value={pillarFilter}
            onChange={(e) => setPillarFilter(e.target.value)}
            className="h-7 px-2.5 rounded-md border border-line bg-well text-xs text-fg focus-visible:outline-none focus:border-accent/60"
          >
            <option value="all">全部技术支柱</option>
            {DEPTH_PILLARS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} · {p.shortTitle}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto text-xs font-medium text-accent-fg hover:underline"
            >
              重置筛选
            </button>
          )}
        </div>
      </section>

      {/* Resource Cards Grid or Empty State */}
      {filteredItems.length === 0 ? (
        <div className="sn-card p-10 text-center space-y-3">
          <div className="w-11 h-11 rounded-xl bg-well border border-line mx-auto grid place-items-center text-fg-subtle">
            <Bookmark className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-fg">
            {items.length === 0 ? '好站与笔记列表为空' : '没有符合当前筛选条件的好站或笔记'}
          </h2>
          <p className="text-xs text-fg-muted max-w-md mx-auto">
            {items.length === 0
              ? '你可以点击下方按钮添加第一条收藏好站或个人精读笔记，也可以恢复内置精选推荐。'
              : '尝试清空搜索关键词或放宽深度、类型与支柱筛选条件。'}
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="sn-btn-sm border border-line bg-surface text-fg hover:border-line-strong"
              >
                重置筛选
              </button>
            )}
            {isOwner && (
              <button
                type="button"
                onClick={openCreateModal}
                className="sn-btn-sm bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-glow-cyber"
              >
                <Plus className="w-4 h-4" />
                <span>添加第一条好站 / 笔记</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filteredItems.map((item) => {
            const kindInfo = RESOURCE_KIND_MAP[item.kind] || RESOURCE_KIND_MAP.site;
            const kindStyle = KIND_STYLE_META[item.kind] || KIND_STYLE_META.site;
            const KindIcon = kindStyle.icon;
            const pillar = item.pillarId ? PILLAR_MAP[item.pillarId] : null;
            const safeUrlCheck = item.url
              ? normalizeSafeUrl(item.url, { allowEmpty: true })
              : { ok: false, url: '' };
            const hasValidUrl = Boolean(safeUrlCheck.ok && safeUrlCheck.url);
            const isFocused = item.id === focusedResourceId;

            return (
              <article
                key={item.id}
                ref={(el) => {
                  if (el) cardRefs.current[item.id] = el;
                }}
                className={`sn-card sn-card-hover p-5 flex flex-col justify-between gap-4 ${
                  isFocused ? 'ring-2 ring-accent/70 shadow-glow-cyber' : ''
                }`}
              >
                <div className="space-y-3.5">
                  {/* Top Meta Row */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span
                        className={`inline-flex items-center gap-1 h-5 px-2 rounded-md border text-[11px] font-medium whitespace-nowrap ${kindStyle.badgeClass}`}
                      >
                        <KindIcon className="w-3 h-3" />
                        <span>{kindInfo.label}</span>
                      </span>

                      <DepthBadge depth={item.depth} size="sm" />

                      {pillar && (
                        <button
                          type="button"
                          onClick={() =>
                            setPillarFilter((prev) => (prev === pillar.id ? 'all' : pillar.id))
                          }
                          title={`按 ${pillar.code} ${pillar.title} 筛选`}
                          className="sn-chip hover:border-accent/40 hover:text-accent-fg transition-colors"
                        >
                          {pillar.code} · {pillar.shortTitle}
                        </button>
                      )}

                      {item.category && <span className="sn-chip">{item.category}</span>}

                      <span className="text-[10px] font-mono text-fg-subtle px-1">
                        {item.isBuiltIn ? '内置推荐' : '自建'}
                      </span>
                    </div>

                    {/* Quick Actions */}
                    {isOwner ? (
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleTogglePin(item.id)}
                          title={item.pinned ? '取消置顶' : '置顶'}
                          aria-label={item.pinned ? '取消置顶' : '置顶'}
                          aria-pressed={item.pinned}
                          className={`h-7 w-7 rounded-lg grid place-items-center transition-colors ${
                            item.pinned
                              ? 'bg-warn/15 text-warn-fg border border-warn/30'
                              : 'text-fg-subtle hover:text-fg hover:bg-surface-2'
                          }`}
                        >
                          <Pin className={`w-3.5 h-3.5 ${item.pinned ? 'fill-current' : ''}`} />
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditModal(item, 'title')}
                          title="编辑内容与备注"
                          aria-label="编辑内容与备注"
                          className="h-7 w-7 rounded-lg grid place-items-center text-fg-subtle hover:text-accent-fg hover:bg-surface-2 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          title="删除此条"
                          aria-label="删除此条"
                          className="h-7 w-7 rounded-lg grid place-items-center text-fg-subtle hover:text-danger-fg hover:bg-danger/10 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      item.pinned && (
                        <span
                          title="已置顶"
                          className="h-7 w-7 rounded-lg grid place-items-center bg-warn/15 text-warn-fg border border-warn/30 shrink-0"
                        >
                          <Pin className="w-3.5 h-3.5 fill-current" />
                        </span>
                      )
                    )}
                  </div>

                  {/* Title & Safe URL */}
                  <div>
                    {hasValidUrl ? (
                      <a
                        href={safeUrlCheck.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group/link block space-y-1"
                      >
                        <h3 className="text-[15px] font-semibold leading-snug text-fg group-hover/link:text-accent-fg transition-colors inline-flex items-start gap-1.5">
                          <span>{item.title}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0 mt-1 opacity-70 group-hover/link:opacity-100" />
                        </h3>
                        <div className="text-[11.5px] font-mono text-fg-subtle truncate">
                          {getDisplayHost(safeUrlCheck.url)}
                        </div>
                      </a>
                    ) : (
                      <div className="space-y-1">
                        <h3 className="text-[15px] font-semibold leading-snug text-fg">
                          {item.title}
                        </h3>
                        <div className="text-[11.5px] font-mono text-warn-fg">
                          本地个人笔记 · 无外链
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Personal Note Annotation Box */}
                  <div className="sn-well border-l-[3px] border-l-warn p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-warn-fg">
                        <StickyNote className="w-3 h-3" />
                        <span>我的备注</span>
                      </span>
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => openEditModal(item, 'note')}
                          className="text-[11px] font-medium text-fg-subtle hover:text-accent-fg transition-colors"
                        >
                          编辑备注
                        </button>
                      )}
                    </div>

                    {item.note ? (
                      <p className="text-[13px] leading-relaxed text-fg-muted whitespace-pre-wrap break-words">
                        {item.note}
                      </p>
                    ) : isOwner ? (
                      <button
                        type="button"
                        onClick={() => openEditModal(item, 'note')}
                        className="w-full text-left text-xs italic text-fg-subtle hover:text-fg-muted transition-colors"
                      >
                        暂无备注 — 点击添加你的精读笔记或踩坑记录...
                      </button>
                    ) : (
                      <p className="text-xs italic text-fg-subtle">暂无备注</p>
                    )}
                  </div>
                </div>

                {/* Footer Row */}
                <div className="pt-3 border-t border-line-soft flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    {(item.tags || []).slice(0, 4).map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSearchQuery(tag)}
                        title={`按标签 #${tag} 搜索`}
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-surface-2/80 text-[11px] font-mono text-fg-muted hover:text-accent-fg hover:bg-accent/10 transition-colors"
                      >
                        <Tag className="w-2.5 h-2.5 opacity-60" />
                        <span>#{tag}</span>
                      </button>
                    ))}

                    {pillar && onOpenLesson && (
                      <button
                        type="button"
                        onClick={() => {
                          const targetLesson =
                            pillar.layers?.[item.depth]?.lessonIds?.[0] ||
                            pillar.layers?.intro?.lessonIds?.[0];
                          if (targetLesson) {
                            onOpenLesson(targetLesson);
                          } else if (onOpenDepth) {
                            onOpenDepth(item.depth);
                          }
                        }}
                        className="text-[11px] font-mono text-fg-subtle hover:text-accent-fg hover:underline px-1"
                      >
                        关联课程 →
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 ml-auto">
                    <span className="text-[11px] font-mono text-fg-subtle tabular-nums">
                      {(item.updatedAt || item.createdAt || '').slice(0, 10)}
                    </span>

                    {hasValidUrl && (
                      <a
                        href={safeUrlCheck.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg text-xs font-medium bg-accent/10 text-accent-fg border border-accent/25 hover:bg-accent/20 transition-colors"
                      >
                        <span>访问原站</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <ResourceEditorModal
        isOpen={editorOpen}
        initialItem={editingItem}
        focusField={editorFocusField}
        onClose={() => setEditorOpen(false)}
        onSaved={(nextItems) => {
          setItems(nextItems);
          setDismissedCount(getDismissedSeedCount());
        }}
      />

      {/* Floating 5-Second Undo Toast */}
      {undoToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[70] max-w-sm rounded-xl border border-line bg-raised shadow-pop px-4 py-3 flex items-center gap-3 animate-fade-in-up"
        >
          <span className="text-xs text-fg truncate">{undoToast.message}</span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="shrink-0 h-7 px-2.5 rounded-lg text-xs font-semibold bg-accent/15 text-accent-fg border border-accent/30 hover:bg-accent/25 transition-colors"
          >
            撤销删除
          </button>
          <button
            type="button"
            onClick={() => {
              if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
              setUndoToast(null);
            }}
            aria-label="关闭撤销提示"
            className="text-fg-subtle hover:text-fg"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
