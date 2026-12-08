import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  X,
  BookOpen,
  BookMarked,
  Bookmark,
  Rocket,
  AlertOctagon,
  FileText,
  Radio,
  ArrowRight,
  FlaskConical,
  ExternalLink,
} from 'lucide-react';
import { CURRICULUM_STAGES } from '../data/curriculum';
import { GLOSSARY_TERMS } from '../data/glossary';
import { TRAINING_TASKS } from '../data/trainingCamp';
import { INFRA_ERRORS } from '../data/infraErrors';
import { LAB_TABS } from '../data/labCatalog';
import { fetchDynamicData } from '../utils/dataLoader';
import { getLessonDepth, getLabDepth } from '../utils/depth';
import {
  loadResources,
  getDisplayHost,
  normalizeSafeUrl,
  RESOURCES_UPDATED_EVENT,
} from '../utils/resourcesStorage';
import { DepthBadge } from './depth/DepthBadge';

const TYPE_META = {
  lesson: { label: '课程', icon: BookOpen, color: 'text-sky-500' },
  lab: { label: '实验室', icon: FlaskConical, color: 'text-indigo-400' },
  glossary: { label: '术语', icon: BookMarked, color: 'text-emerald-500' },
  resource: { label: '好站笔记', icon: Bookmark, color: 'text-emerald-500' },
  camp: { label: '实战', icon: Rocket, color: 'text-indigo-400' },
  error: { label: '报错', icon: AlertOctagon, color: 'text-rose-500' },
  paper: { label: '论文', icon: FileText, color: 'text-emerald-400' },
  bench: { label: '日记', icon: FileText, color: 'text-sky-400' },
  radar: { label: 'AI雷达', icon: Radio, color: 'text-amber-500' },
};

export default function SpotlightSearch({ isOpen, onClose, onSelectResult }) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const [dynamicItems, setDynamicItems] = useState({ papers: [], bench: [], radar: [] });
  const [resources, setResources] = useState([]);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    setQuery('');
    setActiveIdx(0);
    setResources(loadResources());
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 30);

    const refreshResources = () => setResources(loadResources());
    window.addEventListener(RESOURCES_UPDATED_EVENT, refreshResources);

    Promise.all([
      fetchDynamicData('read-papers.json', []),
      fetchDynamicData('bench-logs.json', []),
      fetchDynamicData('ai-radar.json', { items: [] }),
    ]).then(([papers, bench, radar]) => {
      setDynamicItems({
        papers: Array.isArray(papers) ? papers : [],
        bench: Array.isArray(bench) ? bench : [],
        radar: Array.isArray(radar?.items) ? radar.items : [],
      });
    });

    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener(RESOURCES_UPDATED_EVENT, refreshResources);
    };
  }, [isOpen]);

  const allEntries = useMemo(() => {
    const entries = [];
    CURRICULUM_STAGES.forEach((stage) => {
      stage.lessons.forEach((l) => {
        entries.push({
          type: 'lesson',
          id: `lesson-${l.id}`,
          depth: getLessonDepth(l.id),
          title: l.title,
          sub: `${stage.title} · ${l.goal || ''}`,
          payload: { page: 'docs', lessonId: l.id },
        });
      });
    });
    LAB_TABS.forEach((lab) => {
      entries.push({
        type: 'lab',
        id: `spotlight-${lab.id}`,
        depth: getLabDepth(lab.id),
        title: `${lab.number} · ${lab.title}`,
        sub: `${lab.moduleTag} · ${lab.desc}`,
        payload: { page: 'lab', labId: lab.id },
      });
    });
    GLOSSARY_TERMS.forEach((g) => {
      entries.push({
        type: 'glossary',
        id: `glossary-${g.id}`,
        title: `${g.term} — ${g.fullName}`,
        sub: g.plainDesc,
        payload: { page: 'glossary' },
      });
    });
    entries.push({
      type: 'resource',
      id: 'hub-resources',
      title: '好站笔记中心 — 收藏网站与个人笔记',
      sub: '查看、搜索、添加或编辑 AI 芯片与推理系统好站、源码及个人备注',
      searchExtra: '好站 笔记 书签 bookmarks resources notes 收藏',
      payload: { page: 'resources' },
    });
    resources.forEach((r) => {
      entries.push({
        type: 'resource',
        id: `resource-${r.id}`,
        depth: r.depth,
        title: r.title,
        sub: `${r.category}${r.url ? ` · ${getDisplayHost(r.url)}` : ''} · ${r.note || (r.tags || []).join(' ')}`,
        searchExtra: `${r.url || ''} ${(r.tags || []).join(' ')} ${r.note || ''}`,
        externalUrl: r.url || '',
        payload: { page: 'resources', resourceId: r.id },
      });
    });
    TRAINING_TASKS.forEach((t) => {
      entries.push({
        type: 'camp',
        id: `camp-${t.id}`,
        title: `${t.shortName} · ${t.title}`,
        sub: t.goal,
        payload: { page: 'benchmarks', tab: 'roadmap', taskId: t.id },
      });
    });
    INFRA_ERRORS.forEach((err) => {
      entries.push({
        type: 'error',
        id: err.id,
        title: err.keyword,
        sub: err.rootCause,
        payload: { page: 'benchmarks', tab: 'cheatsheet' },
      });
    });
    dynamicItems.bench.forEach((b) => {
      entries.push({
        type: 'bench',
        id: `bench-${b.id}`,
        title: b.title,
        sub: `${b.lab_id || ''} · ${b.subtitle || ''}`,
        payload: { page: 'benchmarks', tab: 'benchmarks' },
      });
    });
    dynamicItems.papers.forEach((p) => {
      entries.push({
        type: 'paper',
        id: `paper-${p.id}`,
        title: `${p.title_zh} (${p.venue})`,
        sub: `${p.title_en} · ${p.core_bottleneck}`,
        payload: { page: 'benchmarks', tab: 'papers' },
      });
    });
    dynamicItems.radar.forEach((r) => {
      entries.push({
        type: 'radar',
        id: `radar-${r.id}`,
        title: r.title_zh,
        sub: r.summary_zh,
        payload: { page: 'radar' },
      });
    });
    return entries;
  }, [dynamicItems, resources]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allEntries.slice(0, 12);
    return allEntries
      .filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          (e.sub || '').toLowerCase().includes(q) ||
          (e.searchExtra || '').toLowerCase().includes(q)
      )
      .slice(0, 18);
  }, [allEntries, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!isOpen) return null;

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter' && results[activeIdx]) {
      e.preventDefault();
      onSelectResult(results[activeIdx].payload);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4 bg-black/35 dark:bg-black/60 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-[22px] border border-line/80 sn-glass-modal overflow-hidden animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* macOS Spotlight Input */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-line-soft">
          <Search className="w-4 h-4 text-accent-fg shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="全局搜索课程、好站笔记、术语、实战、报错、论文…"
            className="flex-1 bg-transparent text-[15px] text-fg placeholder:text-fg-subtle focus:outline-none"
          />
          <kbd className="sn-kbd hidden sm:inline-flex">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭搜索"
            className="p-1 rounded-full text-fg-subtle hover:text-fg hover:bg-surface-2 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Inset Rounded Results List */}
        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-0.5">
          {results.length === 0 ? (
            <div className="py-12 text-center text-xs text-fg-subtle">
              未找到匹配「{query}」的内容
            </div>
          ) : (
            results.map((item, idx) => {
              const meta = TYPE_META[item.type] || TYPE_META.lesson;
              const Icon = meta.icon;
              const selected = idx === activeIdx;
              const safeExt = item.externalUrl
                ? normalizeSafeUrl(item.externalUrl, { allowEmpty: true })
                : null;
              const validExtUrl = safeExt?.ok && safeExt.url ? safeExt.url : '';

              return (
                <div
                  key={item.id}
                  onMouseEnter={() => setActiveIdx(idx)}
                  className={`flex items-center rounded-xl transition-colors ${
                    selected
                      ? 'bg-accent/12 ring-1 ring-inset ring-accent/25'
                      : 'hover:bg-surface-2/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectResult(item.payload);
                      onClose();
                    }}
                    className="flex-1 min-w-0 text-left px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${meta.color}`} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-surface-2 text-fg-muted shrink-0">
                            {meta.label}
                          </span>
                          {item.depth && <DepthBadge depth={item.depth} size="xs" />}
                          <span className="text-xs sm:text-sm font-semibold text-fg truncate">
                            {item.title}
                          </span>
                        </div>
                        <p className="text-[11px] text-fg-muted truncate mt-0.5">
                          {item.sub}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className={`w-3.5 h-3.5 shrink-0 transition-transform ${selected ? 'text-accent-fg translate-x-0.5' : 'text-fg-subtle'}`} />
                  </button>

                  {validExtUrl && (
                    <a
                      href={validExtUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      title="直接在新标签页打开原站"
                      aria-label="直接在新标签页打开原站"
                      className="mr-2.5 p-1.5 rounded-full text-fg-subtle hover:text-accent-fg hover:bg-surface-2 transition-colors shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-5 py-2.5 border-t border-line-soft bg-well/70 flex items-center justify-between text-[11px] font-mono text-fg-subtle">
          <span>↑↓ 选择 · Enter 直达</span>
          <span>共索引 {allEntries.length} 条全站知识</span>
        </div>
      </div>
    </div>
  );
}
