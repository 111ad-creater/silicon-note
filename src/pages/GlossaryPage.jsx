import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  BookMarked,
  Lightbulb,
  Cpu,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { GLOSSARY_TERMS, GLOSSARY_CATEGORIES } from '../data/glossary';

const PAGE_SIZE_OPTIONS = [12, 24, 36];

function getPageNumbers(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  if (current > 3) pages.push('ellipsis-left');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) pages.push(p);
  if (current < total - 2) pages.push('ellipsis-right');
  pages.push(total);
  return pages;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlightMatch(text, query) {
  const q = query.trim();
  if (!q || !text) return text;
  const regex = new RegExp(`(${escapeRegExp(q)})`, 'gi');
  const parts = String(text).split(regex);
  return parts.map((part, i) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <mark
        key={i}
        className="px-0.5 rounded bg-amber-300/60 dark:bg-amber-400/30 text-slate-950 dark:text-amber-200 font-semibold"
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export default function GlossaryPage() {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('全部');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  const filteredTerms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_TERMS.filter((item) => {
      const catValue = item.filterCategory || item.category;
      const matchCat = activeCategory === '全部' || catValue === activeCategory;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        item.fullName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.plainDesc.toLowerCase().includes(q) ||
        item.analogy.toLowerCase().includes(q) ||
        item.spec.toLowerCase().includes(q)
      );
    });
  }, [query, activeCategory]);

  useEffect(() => {
    setCurrentPage(1);
  }, [query, activeCategory, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredTerms.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const endIdx = Math.min(startIdx + pageSize, filteredTerms.length);
  const pagedTerms = useMemo(
    () => filteredTerms.slice(startIdx, endIdx),
    [filteredTerms, startIdx, endIdx]
  );

  const handlePageChange = (page) => {
    const next = Math.max(1, Math.min(totalPages, page));
    if (next === safePage) return;
    setCurrentPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="py-6 sm:py-8 space-y-8">
      {/* Header & Search Bar */}
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-ok-fg">
            <BookMarked className="w-4 h-4" />
            <span>GLOSSARY · {GLOSSARY_TERMS.length} HIGH-FREQUENCY TERMS</span>
          </div>
          <h1 className="text-[clamp(24px,3.6vw,34px)] font-bold text-fg tracking-[-0.028em] leading-tight">
            AI 芯片与系统术语词典
          </h1>
          <p className="text-sm text-fg-muted">
            英文缩写不再劝退：每个术语都配齐英文全称、大白话翻译与一个真实生活类比
          </p>
        </div>

        {/* Search + Category Controls */}
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-fg-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索中英文术语（如 Golden Model、MXFP4、Rollout、Boundary Tax、HBM）..."
              className="w-full pl-10 pr-9 py-2.5 rounded-full text-sm border border-line/80 bg-surface text-fg shadow-card placeholder:text-fg-subtle focus:border-accent/70 focus:ring-2 focus:ring-accent/20 transition-all"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="清空搜索"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-subtle hover:text-fg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {GLOSSARY_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`h-8 px-3.5 rounded-full text-xs font-medium border transition-all active:scale-[0.97] ${
                  activeCategory === cat
                    ? 'bg-fg text-canvas border-transparent font-semibold shadow-sm'
                    : 'bg-surface text-fg-muted border-line/80 hover:text-fg hover:bg-surface-2'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results Count & Page Size Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-fg-subtle">
        <div>
          共找到 {filteredTerms.length} / {GLOSSARY_TERMS.length} 个术语卡片
          {filteredTerms.length > 0 && (
            <span className="ml-2 opacity-80">
              · 当前显示第 {startIdx + 1}–{endIdx} 条（第 {safePage}/{totalPages} 页）
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <span>每页：</span>
          {PAGE_SIZE_OPTIONS.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => setPageSize(size)}
              className={`px-2.5 py-0.5 rounded-full border transition-colors ${
                pageSize === size
                  ? 'bg-fg text-canvas border-transparent font-semibold'
                  : 'bg-surface border-line text-fg-muted hover:text-fg hover:border-line-strong'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Glossary Card Grid */}
      {filteredTerms.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong p-12 text-center space-y-2">
          <p className="text-base font-semibold text-fg">
            没有匹配到「{query}」相关术语
          </p>
          <p className="text-xs text-fg-subtle">试试搜 HBM、SRAM、KV Cache 或切换分类为“全部”</p>
        </div>
      ) : (
        <>
          <div className="grid md:grid-cols-2 gap-5">
            {pagedTerms.map((item) => {
            const isSky = item.badgeColor === 'sky';
            return (
              <div
                key={item.id}
                className="sn-card sn-card-hover rounded-card p-5 sm:p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-extrabold font-mono tracking-tight text-fg">
                        {highlightMatch(item.term, query)}
                      </h2>
                      <p className="text-xs font-mono text-accent-fg mt-0.5">
                        {highlightMatch(item.fullName, query)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                        isSky
                          ? 'bg-accent/10 text-accent-fg border-accent/25'
                          : 'bg-ok/10 text-ok-fg border-ok/25'
                      }`}
                    >
                      {item.category}
                    </span>
                  </div>

                  {/* One-sentence plain explanation */}
                  <p className="text-sm text-fg-muted leading-relaxed">
                    {highlightMatch(item.plainDesc, query)}
                  </p>

                  {/* Analogy Box */}
                  <div className="sn-well p-3.5 flex items-start gap-2.5">
                    <Lightbulb className="w-4 h-4 text-warn-fg shrink-0 mt-0.5" />
                    <p className="text-xs text-fg-muted leading-relaxed">
                      <span className="font-semibold text-fg">直觉 / 场景：</span>
                      {highlightMatch(item.analogy, query)}
                    </p>
                  </div>
                </div>

                {/* Spec Footer */}
                <div className="pt-3 border-t border-line flex items-center gap-2 text-[11px] font-mono text-fg-subtle">
                  <Cpu className="w-3.5 h-3.5 text-ok-fg shrink-0" />
                  <span>{highlightMatch(item.spec, query)}</span>
                </div>
              </div>
            );
          })}
          </div>

          {/* Pagination Bar */}
          {totalPages > 1 && (
            <nav
              aria-label="术语词典分页导航"
              className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3"
            >
              <span className="text-xs font-mono text-fg-subtle">
                第 {safePage} / {totalPages} 页 · 共 {filteredTerms.length} 个术语
              </span>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handlePageChange(safePage - 1)}
                  disabled={safePage <= 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-line bg-surface text-fg-muted hover:text-fg hover:border-line-strong disabled:opacity-40 disabled:pointer-events-none transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>上一页</span>
                </button>

                {getPageNumbers(safePage, totalPages).map((entry, idx) =>
                  typeof entry === 'string' ? (
                    <span
                      key={`${entry}-${idx}`}
                      className="px-2 py-1 text-xs font-mono text-fg-subtle"
                    >
                      ...
                    </span>
                  ) : (
                    <button
                      key={entry}
                      type="button"
                      onClick={() => handlePageChange(entry)}
                      aria-current={entry === safePage ? 'page' : undefined}
                      className={`min-w-[32px] h-8 px-2 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                        entry === safePage
                          ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40'
                          : 'bg-surface text-fg-muted border-line hover:text-fg hover:border-line-strong'
                      }`}
                    >
                      {entry}
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => handlePageChange(safePage + 1)}
                  disabled={safePage >= totalPages}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-line bg-surface text-fg-muted hover:text-fg hover:border-line-strong disabled:opacity-40 disabled:pointer-events-none transition-colors"
                >
                  <span>下一页</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
