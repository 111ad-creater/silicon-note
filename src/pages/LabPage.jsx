import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  FlaskConical,
  HardDrive,
  Cpu,
  Microscope,
  Activity,
  Layers,
  Flame,
  Clock,
  Zap,
  Thermometer,
  Trophy,
  Gauge,
  Network,
  LayoutGrid,
  Factory,
  Lightbulb,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Play,
} from 'lucide-react';
import { LAB_TABS } from '../data/labCatalog';
import { getLabDepth } from '../utils/depth';
import { DEPTH_ORDER, getDepthStyle } from '../components/depth/depthStyles';
import { DepthBadge, DepthMeter } from '../components/depth/DepthBadge';
import Lab1KvCache from '../components/labs/Lab1KvCache';
import Lab2GpuTpu from '../components/labs/Lab2GpuTpu';
import Lab3PrecisionQuant from '../components/labs/Lab3PrecisionQuant';
import Lab4Roofline from '../components/labs/Lab4Roofline';
import Lab5VllmPaged from '../components/labs/Lab5VllmPaged';
import Lab6TrainMemory from '../components/labs/Lab6TrainMemory';
import Lab7NsightTimeline from '../components/labs/Lab7NsightTimeline';
import Lab8NpuAdapter from '../components/labs/Lab8NpuAdapter';
import Lab9ArchDvfs from '../components/labs/Lab9ArchDvfs';
import Lab10ChipLadder from '../components/labs/Lab10ChipLadder';
import Lab11ServingCapacity from '../components/labs/Lab11ServingCapacity';
import Lab12MemoryMapScale from '../components/labs/Lab12MemoryMapScale';
import Lab13ChipFactory from '../components/labs/Lab13ChipFactory';
import LabIntuitionDiagram from '../components/labs/LabIntuitionDiagram';

const LAB_ICONS = {
  lab1: HardDrive,
  lab2: Cpu,
  lab3: Microscope,
  lab4: Activity,
  lab5: Layers,
  lab6: Flame,
  lab7: Clock,
  lab8: Zap,
  lab9: Thermometer,
  lab10: Trophy,
  lab11: Gauge,
  lab12: Network,
  lab13: Factory,
};

export default function LabPage({
  activeLab = 'lab1',
  onSelectLab,
  preset = null,
  presetNonce = 0,
  onOpenLesson,
  onOpenLab,
}) {
  const [depthFilter, setDepthFilter] = useState('all');
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [tipOpen, setTipOpen] = useState(true);
  const [railStuck, setRailStuck] = useState(false);

  const navigateLab = onOpenLab || onSelectLab;
  const currentTab = LAB_TABS.find((t) => t.id === activeLab) || LAB_TABS[0];

  const activeChipRef = useRef(null);
  const sentinelRef = useRef(null);
  const railRef = useRef(null);
  const stageRef = useRef(null);
  const prevLabIdRef = useRef(currentTab.id);

  const visibleTabs = useMemo(() => {
    if (depthFilter === 'all') return LAB_TABS;
    return LAB_TABS.filter((t) => getLabDepth(t.id) === depthFilter);
  }, [depthFilter]);

  // Auto-reveal active chip in the horizontal rail
  useEffect(() => {
    activeChipRef.current?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [currentTab.id]);

  // Detect sticky rail state for subtle drop shadow
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setRailStuck(!entry.isIntersecting);
      },
      { rootMargin: '-54px 0px 0px 0px', threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // On lab change, scroll stage into view only if stage top is scrolled above the rail
  useEffect(() => {
    if (prevLabIdRef.current === currentTab.id) return;
    prevLabIdRef.current = currentTab.id;
    const stageEl = stageRef.current;
    const railEl = railRef.current;
    if (!stageEl || !railEl) return;
    const railBottom = railEl.getBoundingClientRect().bottom;
    const stageTop = stageEl.getBoundingClientRect().top;
    if (stageTop < railBottom) {
      window.scrollTo({
        top: Math.max(0, window.scrollY + stageTop - railBottom - 16),
        behavior: 'smooth',
      });
    }
  }, [currentTab.id]);

  return (
    <div className="py-5 sm:py-6 space-y-5">
      {/* Compact Lab Center Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <DepthBadge depth={getLabDepth(currentTab.id)} size="sm" />
            <span className="text-xs font-mono text-fg-subtle">
              {currentTab.number} · {currentTab.moduleTag}
            </span>
          </div>
          <h1 className="text-[clamp(22px,3vw,28px)] font-bold tracking-[-0.024em] text-fg leading-tight">
            {currentTab.title}
          </h1>
          <p className="text-[13px] text-fg-muted max-w-3xl">
            {currentTab.desc}
          </p>
        </div>

        {/* Linked Curriculum Lessons + Lab13 Pill + Overview Toggle */}
        <div className="flex flex-wrap items-center gap-2 lg:max-w-[52%] lg:justify-end">
          {currentTab.id !== 'lab13' && (
            <button
              type="button"
              onClick={() => navigateLab && navigateLab('lab13')}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-semibold border border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/20 transition-all active:scale-[0.97]"
              title="直达全新动态芯片组装厂沙盒"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>新：芯片组装厂动态沙盒 (L13)</span>
            </button>
          )}
          {currentTab.linkedLessons &&
            currentTab.linkedLessons.map((lid) => (
              <button
                key={lid}
                type="button"
                onClick={() => onOpenLesson && onOpenLesson(lid)}
                className="sn-chip hover:border-accent/50 hover:text-accent-fg transition-colors"
                title={`返回第 ${lid} 课正文`}
              >
                第 {lid} 课 ↗
              </button>
            ))}
          <button
            type="button"
            onClick={() => setOverviewOpen((v) => !v)}
            aria-expanded={overviewOpen}
            className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-xs font-medium border transition-all active:scale-[0.97] ${
              overviewOpen
                ? 'bg-accent/10 border-accent/35 text-accent-fg font-semibold'
                : 'bg-surface border-line/80 text-fg-muted hover:text-fg hover:bg-surface-2'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>全部 {LAB_TABS.length} 个实验</span>
          </button>
        </div>
      </div>

      {/* Sentinel for sticky LabRail shadow */}
      <div ref={sentinelRef} aria-hidden="true" className="h-px !mt-5 pointer-events-none" />

      {/* Sticky Single-Row Liquid Glass LabRail */}
      <div
        ref={railRef}
        className={`!mt-0 sticky top-[54px] z-30 -mx-5 sm:-mx-6 px-5 sm:px-6 py-2.5 sn-glass-bar ${
          railStuck ? 'sn-nav-scrolled' : 'sn-nav-flush'
        }`}
      >
        <div className="flex items-center gap-2.5">
          {/* Depth Filter (meters only on < sm) */}
          <div role="tablist" aria-label="按深度筛选实验" className="sn-segmented shrink-0">
            {[
              { id: 'all', label: '全部' },
              { id: 'intro', label: '入门' },
              { id: 'advanced', label: '进阶' },
              { id: 'principal', label: '顶尖' },
            ].map((opt) => {
              const active = depthFilter === opt.id;
              const tone = opt.id !== 'all' ? getDepthStyle(opt.id) : null;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={opt.label}
                  title={opt.label}
                  onClick={() => setDepthFilter(opt.id)}
                  className={`sn-seg-btn px-2 text-[11px] ${
                    active ? `sn-seg-btn-active ${tone ? tone.text : 'text-fg'}` : ''
                  }`}
                >
                  {tone ? (
                    <>
                      <DepthMeter depth={opt.id} />
                      <span className="hidden sm:inline">{opt.label}</span>
                    </>
                  ) : (
                    <>
                      <span className="sm:hidden">全</span>
                      <span className="hidden sm:inline">{opt.label}</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          {/* Single-Row Scrollable Lab Strip (3 glyphs: numShort + shortTitle + DepthMeter) */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none mask-fade-x pr-6 py-0.5 flex-1 min-w-0">
            {visibleTabs.map((tab) => {
              const isActive = tab.id === currentTab.id;
              const numShort = tab.number.replace('Lab ', 'L');
              return (
                <button
                  key={tab.id}
                  ref={isActive ? activeChipRef : null}
                  type="button"
                  onClick={() => onSelectLab && onSelectLab(tab.id)}
                  title={`${tab.number} · ${tab.title}`}
                  className={`shrink-0 inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs border whitespace-nowrap transition-all active:scale-[0.97] ${
                    isActive
                      ? 'bg-fg text-canvas border-transparent font-semibold shadow-sm'
                      : 'bg-surface border-line/80 text-fg-muted hover:text-fg hover:bg-surface-2'
                  }`}
                >
                  <span className={`font-mono text-[11px] ${isActive ? 'opacity-75' : 'text-fg-subtle'}`}>{numShort}</span>
                  <span>{tab.shortTitle}</span>
                  {tab.isNew && (
                    <span
                      aria-label="全新实验室"
                      className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0"
                    />
                  )}
                  {depthFilter === 'all' && <DepthMeter depth={getLabDepth(tab.id)} />}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Collapsible 3-Tier Overview Grid */}
      {overviewOpen && (
        <div className="sn-card p-4 sm:p-5 space-y-5 animate-fade-in-up">
          {DEPTH_ORDER.map((d) => {
            const tabs = LAB_TABS.filter((t) => getLabDepth(t.id) === d);
            if (tabs.length === 0) return null;
            const s = getDepthStyle(d);
            return (
              <div key={d} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <DepthBadge depth={d} size="md" />
                    <span className="text-[11px] text-fg-subtle truncate hidden sm:inline">{s.stratum}</span>
                  </div>
                  <span className="text-xs font-mono text-fg-subtle shrink-0">{tabs.length} 个实验</span>
                </div>
                <div className="sn-panel-list">
                  {tabs.map((tab) => {
                    const Icon = LAB_ICONS[tab.id] || FlaskConical;
                    const isActive = tab.id === currentTab.id;
                    const numShort = tab.number.replace('Lab ', 'L');
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          onSelectLab && onSelectLab(tab.id);
                          setOverviewOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                          isActive
                            ? 'bg-accent/10'
                            : 'hover:bg-surface-2/70 active:bg-surface-2'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-accent-fg' : 'text-fg-subtle'}`} />
                        <span className="font-mono text-[11px] text-fg-subtle w-7 shrink-0 tabular-nums">{numShort}</span>
                        <div className="min-w-0 flex-1">
                          <div className={`text-[13.5px] font-semibold truncate flex items-center gap-1.5 ${isActive ? 'text-accent-fg' : 'text-fg'}`}>
                            <span className="truncate">{tab.title}</span>
                            {tab.isNew && (
                              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 shrink-0">
                                NEW
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-fg-muted truncate mt-0.5">{tab.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Collapsible "10-Second Intuition Cheat Sheet" Bar */}
      {(currentTab.intuitionTip || currentTab.tryThis) && (
        <div className="rounded-2xl border border-line bg-surface/90 overflow-hidden transition-all">
          <div className="flex items-center justify-between gap-3 px-4 py-2.5">
            <button
              type="button"
              onClick={() => setTipOpen((v) => !v)}
              aria-expanded={tipOpen}
              className="flex items-center gap-2 min-w-0 flex-1 text-left group"
            >
              <span className="w-6 h-6 rounded-lg bg-sky-500/12 border border-sky-500/25 grid place-items-center shrink-0">
                <Lightbulb className="w-3.5 h-3.5 text-sky-500 dark:text-sky-400" />
              </span>
              <span className="text-xs font-semibold text-fg shrink-0">
                直觉小抄 · 10 秒看懂本实验
              </span>
              {!tipOpen && currentTab.intuitionTip && (
                <span className="text-xs text-fg-muted truncate hidden sm:inline">
                  — {currentTab.intuitionTip}
                </span>
              )}
              <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-mono text-fg-subtle group-hover:text-fg shrink-0">
                <span className="hidden sm:inline">{tipOpen ? '收起' : '展开'}</span>
                {tipOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </span>
            </button>
          </div>
          {tipOpen && (
            <div className="px-4 py-3 border-t border-line-soft/70 bg-well/40 grid md:grid-cols-12 gap-3.5 items-center">
              {/* Left: Dedicated Vector Intuition Illustration */}
              <div className="md:col-span-4 lg:col-span-3 w-full max-w-[272px] mx-auto md:mx-0">
                <LabIntuitionDiagram labId={currentTab.id} />
              </div>

              {/* Right: Analogy + First Hands-On Step */}
              <div className="md:col-span-8 lg:col-span-9 flex flex-col justify-center gap-2.5 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-mono text-fg-subtle">
                  <span className="px-1.5 py-0.5 rounded bg-surface-2 border border-line/70 text-fg-muted font-semibold">
                    {currentTab.number}
                  </span>
                  {currentTab.moduleTag && (
                    <span className="px-1.5 py-0.5 rounded bg-sky-500/10 border border-sky-500/20 text-sky-600 dark:text-sky-300">
                      {currentTab.moduleTag}
                    </span>
                  )}
                  <span className="text-fg-subtle">· 图文速览 · 3 秒抓住核心瓶颈</span>
                </div>

                {currentTab.intuitionTip && (
                  <div className="flex items-start gap-2">
                    <span className="px-1.5 py-0.5 rounded bg-sky-500/12 text-sky-600 dark:text-sky-300 font-mono text-[10px] font-bold shrink-0 mt-0.5">
                      大白话
                    </span>
                    <p className="text-xs sm:text-[13px] leading-relaxed text-fg">
                      {currentTab.intuitionTip}
                    </p>
                  </div>
                )}

                {currentTab.tryThis && (
                  <div className="flex items-start gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] px-2.5 py-2">
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-mono text-[10px] font-bold shrink-0 mt-0.5">
                      <Play className="w-2.5 h-2.5 fill-current" />
                      动手
                    </span>
                    <p className="text-xs leading-relaxed text-fg-muted">
                      {currentTab.tryThis}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Active Sandbox Content */}
      <div ref={stageRef} className="scroll-mt-32 min-h-[60vh]">
        {currentTab.id === 'lab1' && (
          <Lab1KvCache preset={preset} presetNonce={presetNonce} />
        )}
        {currentTab.id === 'lab2' && (
          <Lab2GpuTpu preset={preset} presetNonce={presetNonce} />
        )}
        {currentTab.id === 'lab3' && (
          <Lab3PrecisionQuant preset={preset} presetNonce={presetNonce} />
        )}
        {currentTab.id === 'lab4' && (
          <Lab4Roofline preset={preset} presetNonce={presetNonce} />
        )}
        {currentTab.id === 'lab5' && (
          <Lab5VllmPaged preset={preset} presetNonce={presetNonce} />
        )}
        {currentTab.id === 'lab6' && (
          <Lab6TrainMemory preset={preset} presetNonce={presetNonce} />
        )}
        {currentTab.id === 'lab7' && (
          <Lab7NsightTimeline preset={preset} presetNonce={presetNonce} />
        )}
        {currentTab.id === 'lab8' && (
          <Lab8NpuAdapter preset={preset} presetNonce={presetNonce} />
        )}
        {currentTab.id === 'lab9' && (
          <Lab9ArchDvfs preset={preset} presetNonce={presetNonce} onOpenLab={navigateLab} />
        )}
        {currentTab.id === 'lab10' && (
          <Lab10ChipLadder preset={preset} presetNonce={presetNonce} />
        )}
        {currentTab.id === 'lab11' && (
          <Lab11ServingCapacity preset={preset} presetNonce={presetNonce} />
        )}
        {currentTab.id === 'lab12' && (
          <Lab12MemoryMapScale preset={preset} presetNonce={presetNonce} />
        )}
        {currentTab.id === 'lab13' && (
          <Lab13ChipFactory preset={preset} presetNonce={presetNonce} onOpenLab={navigateLab} />
        )}
      </div>
    </div>
  );
}
