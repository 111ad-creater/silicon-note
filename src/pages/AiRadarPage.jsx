import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Radio,
  Search,
  X,
  ExternalLink,
  Cpu,
  Clock,
  RefreshCw,
  ArrowRight,
  Package,
  GitBranch,
  Maximize2,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { fetchDynamicDataWithSource } from '../utils/dataLoader';

const RETENTION_DAYS = 90;
const PAGE_SIZE_OPTIONS = [6, 10, 20];

const FALLBACK_RADAR = {
  updated_at: '本地内置快照',
  total_count: 0,
  items: [],
};

const FALLBACK_ENGINES = {
  updated_at: '本地内置快照',
  engines: [],
};

const CATEGORY_TABS = [
  { id: 'all', label: '全部' },
  { id: 'model_release', label: '新模型发布' },
  { id: 'ai_chip', label: 'AI 芯片与推理' },
  { id: 'ai_science', label: 'AI 科学突破' },
  { id: 'freebie', label: '工具羊毛' },
];

const VERIFICATION_BADGES = {
  official: {
    label: '官方实锤',
    cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35',
  },
  freebie: {
    label: '限时羊毛',
    cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35',
  },
  preprint: {
    label: '论文/预印本',
    cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35',
  },
  unverified: {
    label: '待证实',
    cls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35',
  },
};

const CATEGORY_LABELS = {
  model_release: '新模型发布',
  ai_chip: 'AI 芯片与推理',
  ai_science: 'AI 科学突破',
  freebie: '工具羊毛',
};

const CATEGORY_TAG_STYLES = {
  ai_science:
    'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/35',
};

const DEFAULT_CATEGORY_TAG_STYLE =
  'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800';

const SOURCE_BADGES = {
  raw: {
    label: '在线同步 · GitHub Raw',
    cls: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  'cdn-main': {
    label: '在线同步 · jsDelivr CDN',
    cls: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  'fastly-cdn': {
    label: '在线同步 · Fastly CDN',
    cls: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
  },
  local: {
    label: '本地构建数据',
    cls: 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  fallback: {
    label: '内置快照',
    cls: 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  },
};

function parseDateMs(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const m = raw.trim().match(/(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
  if (!m) return null;
  const [, y, mo, d, hh = '00', mm = '00'] = m;
  const ts = Date.parse(`${y}-${mo}-${d}T${hh}:${mm}:00+08:00`);
  return Number.isNaN(ts) ? null : ts;
}

function getItemTimestamp(item, fallbackUpdatedAt) {
  return (
    parseDateMs(item?.published_at) ??
    parseDateMs(item?.collected_at) ??
    parseDateMs(fallbackUpdatedAt) ??
    0
  );
}

function formatExplicitDate(item, updatedAt) {
  const pub = typeof item?.published_at === 'string' ? item.published_at.trim() : '';
  if (/^\d{4}-\d{2}-\d{2}/.test(pub)) {
    return `发布：${pub}`;
  }
  const col = typeof item?.collected_at === 'string' ? item.collected_at.trim() : '';
  if (/^\d{4}-\d{2}-\d{2}/.test(col)) {
    return `收录：${col}`;
  }
  const upd = typeof updatedAt === 'string' ? updatedAt : '';
  const m = upd.match(/(\d{4}-\d{2}-\d{2})/);
  if (m) {
    return `收录：${m[1]}`;
  }
  return '待同步日期';
}

function buildPageNumbers(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = Array.from(pages)
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);

  const result = [];
  for (let i = 0; i < sorted.length; i += 1) {
    const p = sorted[i];
    if (i > 0) {
      const prev = sorted[i - 1];
      if (p - prev === 2) {
        result.push(prev + 1);
      } else if (p - prev > 2) {
        result.push('...');
      }
    }
    result.push(p);
  }
  return result;
}

export default function AiRadarPage({ onSendToChipLadder }) {
  const listTopRef = useRef(null);
  const [subTab, setSubTab] = useState('radar'); // 'radar' | 'engines'
  const [radarState, setRadarState] = useState({ data: FALLBACK_RADAR, source: 'fallback', sha: '', loading: true });
  const [enginesState, setEnginesState] = useState({ data: FALLBACK_ENGINES, source: 'fallback', sha: '', loading: true });

  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [verFilter, setVerFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('desc'); // 'desc' | 'asc'
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [failedImages, setFailedImages] = useState({});

  const loadAll = async () => {
    setRadarState((s) => ({ ...s, loading: true }));
    setEnginesState((s) => ({ ...s, loading: true }));
    const [rRes, eRes] = await Promise.all([
      fetchDynamicDataWithSource('ai-radar.json', FALLBACK_RADAR),
      fetchDynamicDataWithSource('engine-releases.json', FALLBACK_ENGINES),
    ]);
    setRadarState({ data: rRes.data, source: rRes.source, sha: rRes.sha || '', loading: false });
    setEnginesState({ data: eRes.data, source: eRes.source, sha: eRes.sha || '', loading: false });
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [query, catFilter, verFilter, sortOrder, pageSize, subTab, radarState.data]);

  const recentRadarItems = useMemo(() => {
    const items = radarState.data?.items || [];
    const updatedAt = radarState.data?.updated_at;
    const updatedMs = parseDateMs(updatedAt) || 0;
    const anchorMs = Math.max(Date.now(), updatedMs);
    const cutoffMs = anchorMs - RETENTION_DAYS * 24 * 60 * 60 * 1000;
    return items.filter((item) => {
      const ts = getItemTimestamp(item, updatedAt);
      return ts === 0 || ts >= cutoffMs;
    });
  }, [radarState.data]);

  const filteredItems = useMemo(() => {
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const updatedAt = radarState.data?.updated_at;

    const matched = recentRadarItems.filter((item) => {
      if (catFilter !== 'all' && item.category !== catFilter) return false;
      if (verFilter !== 'all' && item.verification !== verFilter) return false;
      if (tokens.length === 0) return true;

      const haystack = [
        item.title_zh,
        item.summary_zh,
        item.original_en,
        item.author_handle,
        item.source_platform,
        item.published_at,
        item.collected_at,
        ...(item.tags || []),
        item.model_spec?.hf_repo,
        item.model_spec?.params_summary,
        item.model_spec?.highlights,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return tokens.every((tok) => haystack.includes(tok));
    });

    return matched
      .map((item, idx) => ({
        item,
        idx,
        ts: getItemTimestamp(item, updatedAt),
      }))
      .sort((a, b) => {
        if (a.ts !== b.ts) {
          return sortOrder === 'asc' ? a.ts - b.ts : b.ts - a.ts;
        }
        return a.idx - b.idx;
      })
      .map((entry) => entry.item);
  }, [recentRadarItems, radarState.data, catFilter, verFilter, query, sortOrder]);

  const totalItems = filteredItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pagedItems = filteredItems.slice(startIdx, startIdx + pageSize);
  const pageNumbers = useMemo(() => buildPageNumbers(safePage, totalPages), [safePage, totalPages]);

  const goToPage = (nextPage) => {
    const clamped = Math.max(1, Math.min(nextPage, totalPages));
    setPage(clamped);
    listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const hasActiveFilters = Boolean(query.trim()) || catFilter !== 'all' || verFilter !== 'all';

  const clearAllFilters = () => {
    setQuery('');
    setCatFilter('all');
    setVerFilter('all');
  };

  const enginesList = useMemo(() => {
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = enginesState.data?.engines || [];
    const matched =
      tokens.length === 0
        ? list
        : list.filter((e) => {
            const haystack = [
              e.name,
              e.repo,
              e.highlights_zh,
              e.category,
              e.latest_version,
              e.released_at,
            ]
              .filter(Boolean)
              .join(' ')
              .toLowerCase();
            return tokens.every((tok) => haystack.includes(tok));
          });

    return matched
      .map((eng, idx) => ({
        eng,
        idx,
        ts: parseDateMs(eng.released_at) || 0,
      }))
      .sort((a, b) => {
        if (a.ts !== b.ts) {
          return sortOrder === 'asc' ? a.ts - b.ts : b.ts - a.ts;
        }
        return a.idx - b.idx;
      })
      .map((entry) => entry.eng);
  }, [enginesState.data, query, sortOrder]);

  return (
    <div className="py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-amber-600 dark:text-[#F59E0B]">
            <Radio className="w-4 h-4" />
            <span>16:17 ZERO-BUILD AI RADAR · 零构建 CDN 动态情报台</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            AI 雷达 & 开源引擎追踪
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
            每日 16:17 自动多路精选 10~12 条（新模型发布 + AI 芯片与推理 + AI 科学突破 + 工具羊毛），自动滚动保留最近 3 个月（90天）情报，支持多关键词搜索、时间排序与分页浏览，开源模型自动抓取 HuggingFace <code className="font-mono text-sky-500">config.json</code> 并支持一键送入芯片天梯算成本。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface text-slate-600 dark:text-slate-300">
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            <span>同步时间：{radarState.data?.updated_at || '-'}</span>
          </span>
          <span className="px-2.5 py-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300">
            保留近 3 个月（90天）
          </span>
          {(() => {
            const sBadge = SOURCE_BADGES[radarState.source] || SOURCE_BADGES.fallback;
            const tooltip = `来源: ${radarState.source}${radarState.sha ? ` (${radarState.sha.slice(0, 7)})` : ''} | 数据时间: ${radarState.data?.updated_at || '-'}`;
            return (
              <span
                title={tooltip}
                className={`px-2.5 py-1.5 rounded-xl border ${sBadge.cls}`}
              >
                {sBadge.label}
              </span>
            );
          })()}
          <button
            type="button"
            onClick={loadAll}
            disabled={radarState.loading}
            title="绕过内存状态重新拉取最新数据"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface hover:border-amber-400/60 text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${radarState.loading ? 'animate-spin' : ''}`} />
            <span>刷新</span>
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-surface p-1.5">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab('radar')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${
              subTab === 'radar'
                ? 'bg-amber-500/15 border-amber-500/50 text-amber-700 dark:text-[#F59E0B]'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Radio className="w-4 h-4" />
            <span>16:17 AI 雷达情报 ({recentRadarItems.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('engines')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${
              subTab === 'engines'
                ? 'bg-sky-500/15 border-sky-500/50 text-sky-700 dark:text-sky-300'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <GitBranch className="w-4 h-4" />
            <span>开源引擎 Release 追踪 ({enginesState.data?.engines?.length || 0})</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-96">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索关键词（空格分词：如 DeepSeek 1M / vLLM FP8 / 芯片）..."
            className="w-full pl-8 pr-7 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-400"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ==================== TAB 1: AI RADAR ==================== */}
      {subTab === 'radar' && (
        <div ref={listTopRef} className="space-y-5 scroll-mt-20">
          {/* Category, Verification & Time Sort Filters */}
          <div className="space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {CATEGORY_TABS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCatFilter(c.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      catFilter === c.id
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                        : 'bg-white dark:bg-surface text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-amber-400/50'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-mono text-slate-400 mr-1">状态筛选：</span>
                {[
                  { id: 'all', label: '全部状态' },
                  { id: 'official', label: '官方实锤' },
                  { id: 'freebie', label: '限时羊毛' },
                  { id: 'preprint', label: '论文/预印本' },
                  { id: 'unverified', label: '待证实' },
                ].map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVerFilter(v.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors ${
                      verFilter === v.id
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 border-slate-700 dark:border-slate-200 font-semibold'
                        : 'bg-white dark:bg-surface text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Time Sort & Match Summary Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <div className="flex flex-wrap items-center gap-2 text-slate-500 dark:text-slate-400">
                <span>
                  共 {totalItems} 条 · 当前第 {safePage}/{totalPages} 页
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 transition-colors"
                  >
                    <X className="w-3 h-3" />
                    <span>清除筛选</span>
                  </button>
                )}
              </div>

              <div className="inline-flex items-center gap-1.5">
                <span className="text-[11px] text-slate-400">时间排序：</span>
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-0.5">
                  <button
                    type="button"
                    onClick={() => setSortOrder('desc')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] transition-colors ${
                      sortOrder === 'desc'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-[#F59E0B] font-semibold'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <ArrowDownWideNarrow className="w-3.5 h-3.5" />
                    <span>最新优先</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortOrder('asc')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] transition-colors ${
                      sortOrder === 'asc'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-[#F59E0B] font-semibold'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <ArrowUpNarrowWide className="w-3.5 h-3.5" />
                    <span>最早优先</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {totalItems === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center text-sm text-slate-500">
              当前筛选条件下暂无匹配情报
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid md:grid-cols-2 gap-5">
                {pagedItems.map((item) => {
                const vBadge =
                  VERIFICATION_BADGES[item.verification] || VERIFICATION_BADGES.official;
                const spec = item.model_spec;
                const hasVerifiedConfig = Boolean(
                  spec &&
                    spec.is_open_weight &&
                    Number(spec.num_layers) > 0 &&
                    Number(spec.hidden_size) > 0 &&
                    spec.raw_config &&
                    Object.keys(spec.raw_config).length > 0
                );
                const showImage = Boolean(item.image_url && !failedImages[item.id]);

                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-5 sm:p-6 flex flex-col justify-between gap-4 hover:border-amber-400/50 transition-all shadow-sm"
                  >
                    <div className="space-y-3.5">
                      {/* Meta & Pure Solid Badges (Zero Emoji) */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded border font-semibold ${vBadge.cls}`}>
                            {vBadge.label}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border ${
                              CATEGORY_TAG_STYLES[item.category] || DEFAULT_CATEGORY_TAG_STYLE
                            }`}
                          >
                            {CATEGORY_LABELS[item.category] || item.category}
                          </span>
                        </div>
                        <span className="text-slate-400">
                          {formatExplicitDate(item, radarState.data?.updated_at)}
                        </span>
                      </div>

                      {/* Title & Summary */}
                      <div className="space-y-2">
                        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                          {item.title_zh}
                        </h2>
                        <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                          {item.summary_zh}
                        </p>
                      </div>

                      {/* Model X-Ray Parameter Bar */}
                      {spec && (
                        <div className="rounded-xl border border-sky-500/30 bg-sky-500/[0.06] dark:bg-sky-950/25 p-3.5 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-mono font-bold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                              <Cpu className="w-3.5 h-3.5" />
                              <span>
                                {spec.is_open_weight ? '开源模型 X 光参数条' : '闭源 API 规格条'}
                              </span>
                            </span>
                            {spec.hf_repo && (
                              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                                {spec.hf_repo}
                              </span>
                            )}
                          </div>

                          {spec.is_open_weight ? (
                            hasVerifiedConfig ? (
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
                                <div className="p-2 rounded bg-white/80 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800">
                                  <div className="text-slate-400">参数规模</div>
                                  <div className="font-bold text-slate-900 dark:text-white truncate">
                                    {spec.params_summary || `${spec.num_layers}L`}
                                  </div>
                                </div>
                                <div className="p-2 rounded bg-white/80 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800">
                                  <div className="text-slate-400">GQA 倍率</div>
                                  <div className="font-bold text-sky-600 dark:text-sky-400">
                                    {spec.gqa_ratio ? `${spec.gqa_ratio}:1` : '-'}
                                  </div>
                                </div>
                                <div className="p-2 rounded bg-white/80 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800">
                                  <div className="text-slate-400">KV/Token (BF16)</div>
                                  <div className="font-bold text-emerald-600 dark:text-emerald-400">
                                    {spec.kv_kb_per_token_bf16 ? `${spec.kv_kb_per_token_bf16} KB` : '-'}
                                  </div>
                                </div>
                                <div className="p-2 rounded bg-white/80 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800">
                                  <div className="text-slate-400">上下文窗口</div>
                                  <div className="font-bold text-slate-900 dark:text-white">
                                    {spec.context_window || (spec.max_context ? `${Math.round(spec.max_context / 1024)}K` : '-')}
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-1 text-xs font-mono text-slate-700 dark:text-slate-300">
                                <div>
                                  规模：{spec.params_summary || '未标明'} · 上下文：{spec.context_window || '-'}
                                </div>
                                <div className="text-[11px] text-amber-600 dark:text-amber-400">
                                  未抓取到完整 HuggingFace config.json，暂不显示物理参数与天梯导入
                                </div>
                              </div>
                            )
                          ) : (
                            <div className="space-y-1 text-xs font-mono text-slate-700 dark:text-slate-300">
                              <div>上下文：{spec.context_window || '-'} · 定价：{spec.api_pricing || '未公布'}</div>
                              {spec.highlights && (
                                <div className="text-slate-500 dark:text-slate-400 font-sans">
                                  特性：{spec.highlights}
                                </div>
                              )}
                            </div>
                          )}

                          {hasVerifiedConfig && (
                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() =>
                                  onSendToChipLadder &&
                                  onSendToChipLadder({
                                    name: item.title_zh,
                                    hf_repo: spec.hf_repo,
                                    raw_config: spec.raw_config,
                                    params_summary: spec.params_summary,
                                  })
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors"
                              >
                                <span>送入芯片天梯算成本</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Dual-Form Media: 16:9 Image OR X/Twitter Original Quote Card */}
                      {showImage ? (
                        <button
                          type="button"
                          onClick={() => setLightboxImage({ url: item.image_url, title: item.title_zh })}
                          className="group relative w-full aspect-video rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950"
                        >
                          <img
                            src={item.image_url}
                            alt={item.title_zh}
                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                            loading="lazy"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                            }
                          />
                          <span className="absolute bottom-2 right-2 px-2 py-1 rounded-md bg-slate-950/75 text-white text-[10px] font-mono inline-flex items-center gap-1">
                            <Maximize2 className="w-3 h-3" />
                            <span>点击放大</span>
                          </span>
                        </button>
                      ) : (
                        item.original_en && (
                          <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/80 dark:bg-well p-3.5 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                              <span>{item.source_platform}</span>
                              <span className="text-sky-600 dark:text-sky-400">{item.author_handle}</span>
                            </div>
                            <p className="text-xs italic text-slate-700 dark:text-slate-300 leading-relaxed">
                              "{item.original_en}"
                            </p>
                          </div>
                        )
                      )}
                    </div>

                    {/* Footer Tags & Source Link */}
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {(item.tags || []).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setQuery(t)}
                            title="按此标签搜索"
                            className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:border-amber-400/60 hover:text-amber-600 dark:hover:text-amber-300 transition-colors"
                          >
                            #{t}
                          </button>
                        ))}
                      </div>
                      {item.source_url && (
                        <a
                          href={item.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-amber-600 dark:text-[#F59E0B] hover:underline"
                        >
                          <span>原文溯源</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
              </div>

              {/* Pagination Bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-surface px-4 py-3 text-xs font-mono">
                <div className="flex flex-wrap items-center gap-3 text-slate-500 dark:text-slate-400">
                  <span>
                    显示第 {startIdx + 1}–{Math.min(startIdx + pageSize, totalItems)} 条，共 {totalItems} 条（近 3 个月）
                  </span>
                  <div className="inline-flex items-center gap-1">
                    {PAGE_SIZE_OPTIONS.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setPageSize(size)}
                        className={`px-2 py-1 rounded-md border transition-colors ${
                          pageSize === size
                            ? 'bg-amber-500/15 border-amber-500/50 text-amber-700 dark:text-[#F59E0B] font-semibold'
                            : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:border-amber-400/50'
                        }`}
                      >
                        {size} 条/页
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => goToPage(safePage - 1)}
                    disabled={safePage <= 1}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-amber-400/50 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>上一页</span>
                  </button>

                  {pageNumbers.map((p, idx) =>
                    p === '...' ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="px-2 py-1 text-slate-400 select-none"
                      >
                        ...
                      </span>
                    ) : (
                      <button
                        key={p}
                        type="button"
                        onClick={() => goToPage(p)}
                        className={`min-w-[2rem] px-2.5 py-1.5 rounded-lg border transition-colors ${
                          p === safePage
                            ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-amber-400/50'
                        }`}
                      >
                        {p}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() => goToPage(safePage + 1)}
                    disabled={safePage >= totalPages}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-amber-400/50 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                  >
                    <span>下一页</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: ENGINE RELEASES ==================== */}
      {subTab === 'engines' && (
        <div className="space-y-4">
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            追踪 6 大核心开源推理与算子框架最新版本（更新于 {enginesState.data?.updated_at || '-'}）
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {enginesList.map((eng) => (
              <div
                key={eng.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-5 flex flex-col justify-between gap-4 hover:border-sky-400/50 transition-all shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-sky-400" />
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                          {eng.name}
                        </h3>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                        {eng.repo}
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                      {eng.latest_version}
                    </span>
                  </div>

                  <div className="inline-block px-2 py-0.5 rounded text-[10px] font-mono bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/20">
                    {eng.category}
                  </div>

                  <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {eng.highlights_zh}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-400">发布：{eng.released_at}</span>
                  <a
                    href={eng.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 hover:underline font-semibold"
                  >
                    <span>Release Notes</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Image Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm"
          onClick={() => setLightboxImage(null)}
        >
          <div className="relative max-w-4xl w-full space-y-2" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute -top-10 right-0 px-3 py-1 rounded-lg bg-slate-800 text-white text-xs font-mono inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>关闭</span>
            </button>
            <img
              src={lightboxImage.url}
              alt={lightboxImage.title}
              className="w-full max-h-[82vh] object-contain rounded-xl border border-slate-700 bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
}
