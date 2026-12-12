import React, { useEffect, useMemo, useState } from 'react';
import {
  PanelLeftClose,
  PanelLeftOpen,
  X,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { CURRICULUM_STAGES } from '../../data/curriculum';
import { READINESS_ITEMS } from '../../data/fieldGuideData';
import {
  loadReadinessIds,
  READINESS_UPDATED_EVENT,
} from '../../utils/readinessStore';
import { CLOUD_HYDRATED_EVENT } from '../../utils/ownerSync';

const START_HERE_ITEMS = [
  { code: '00', label: '学习总览', anchor: 'fg-top' },
  { code: '01', label: '认识 AI Infra 岗位', anchor: 'fg-role' },
  { code: '02', label: '6 层能力地图', anchor: 'fg-skills' },
  { code: '03', label: '系统架构全景', anchor: 'fg-arch' },
];

const MODULE_SHORT_LABELS = {
  'module-0': '工程底座 Python/C++/Linux',
  'module-1': '芯片微架构 GPU/TPU/NPU',
  'module-2': 'SRAM / HBM 与先进封装',
  'module-3': '低精度量化与 Roofline',
  'module-4': 'CUDA / Triton / 昇腾编译',
  'module-5': '推理引擎与 PagedAttn/MoE',
  'module-6': '训练系统与 ZeRO/FSDP',
  'module-7': '多卡互联与 5D 并行',
  'module-8': 'Profiling 实战与排障',
  'module-9': 'Principal 前沿与容灾',
};

const BUILD_SHIP_ITEMS = [
  { code: '08', label: '12 合 1 交互实验室', page: 'lab' },
  { code: '09', label: '实战训练营与压测', page: 'benchmarks' },
  { code: '10', label: '统一上机验证台', action: 'verifyQueue' },
  { code: '11', label: '4 份工程交付模板', anchor: 'fg-templates' },
  { code: '12', label: '20 项求职验收清单', anchor: 'fg-readiness', showReadiness: true },
  { code: '13', label: '简历目标蓝图', anchor: 'fg-resume' },
  { code: '14', label: '好站与开源项目库', page: 'resources' },
  { code: '15', label: '核心术语词典', page: 'glossary' },
  { code: '16', label: 'AI 雷达情报', page: 'radar' },
  { code: '17', label: '校内课程 (806/CMOS)', page: 'campus' },
];

function SidebarContent({
  activePage,
  activeAnchor,
  completedSet,
  completedCount,
  totalLessons,
  readinessDoneCount,
  overallPct,
  verifyQueuedCount,
  isMobile = false,
  onToggleCollapse,
  onCloseMobile,
  onNavigate,
  onJumpHomeSection,
  onOpenLesson,
  onOpenVerifyQueue,
}) {
  const closeDrawerIfMobile = () => {
    if (isMobile) onCloseMobile?.();
  };

  const handleAnchorClick = (anchor) => {
    onJumpHomeSection?.(anchor);
    closeDrawerIfMobile();
  };

  const handleBuildItemClick = (item) => {
    if (item.page) {
      onNavigate?.(item.page);
    } else if (item.anchor) {
      onJumpHomeSection?.(item.anchor);
    } else if (item.action === 'verifyQueue') {
      onOpenVerifyQueue?.();
    }
    closeDrawerIfMobile();
  };

  const normalizedAnchor = activeAnchor || 'fg-top';

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header & Live Progress */}
      <div className="px-3.5 pt-3.5 pb-3 border-b border-line-soft shrink-0 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-fg shrink-0" />
            <span className="text-[11px] font-mono font-bold uppercase tracking-[0.09em] text-fg truncate">
              FIELD GUIDE · 全站目录
            </span>
          </div>
          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="关闭全站目录"
              className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-fg-muted hover:text-fg hover:bg-surface-2 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="收起左侧全站目录"
              aria-label="收起左侧全站目录"
              className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-fg-muted hover:text-fg hover:bg-surface-2 transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono text-fg-muted">
            <span>主线推进度</span>
            <span className="text-fg font-semibold">
              {completedCount + readinessDoneCount}/{totalLessons + READINESS_ITEMS.length} · {overallPct}%
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden">
            <div
              className="h-full rounded-full bg-accent transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, overallPct))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Scrollable 3-Stage Directory */}
      <nav
        aria-label="SiliconNote Field Guide 全站目录"
        className="flex-1 overflow-y-auto fg-sidebar-scroll px-2.5 py-3 space-y-4"
      >
        {/* Group 1: START HERE */}
        <div>
          <div className="px-2 pb-1.5 text-[10px] font-mono font-bold uppercase tracking-[0.1em] text-fg-subtle">
            START HERE · 基本认识
          </div>
          <div className="space-y-0.5">
            {START_HERE_ITEMS.map((item) => {
              const isActive =
                activePage === 'home' && normalizedAnchor === item.anchor;
              return (
                <button
                  key={item.anchor}
                  type="button"
                  onClick={() => handleAnchorClick(item.anchor)}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-xl text-left text-[12.5px] transition-colors ${
                    isActive
                      ? 'fg-pill-active font-semibold'
                      : 'text-fg-muted hover:text-fg hover:bg-surface-2/75 font-medium'
                  }`}
                >
                  <span
                    className={`w-7 text-[10.5px] font-mono shrink-0 ${
                      isActive ? 'opacity-85' : 'text-fg-subtle'
                    }`}
                  >
                    {item.code}
                  </span>
                  <span className="truncate flex-1">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Group 2: KNOWLEDGE BASE */}
        <div>
          <div className="px-2 pb-1.5 text-[10px] font-mono font-bold uppercase tracking-[0.1em] text-fg-subtle">
            KNOWLEDGE BASE · 理论底座
          </div>
          <div className="space-y-0.5">
            {CURRICULUM_STAGES.map((stage, idx) => {
              const code = `M${String(idx).padStart(2, '0')}`;
              const shortLabel = MODULE_SHORT_LABELS[stage.id] || stage.title;
              const stageTotal = stage.lessons.length;
              const stageDone = stage.lessons.reduce(
                (cnt, lesson) => (completedSet.has(lesson.id) ? cnt + 1 : cnt),
                0
              );
              const allDone = stageTotal > 0 && stageDone === stageTotal;

              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => {
                    const firstId = stage.lessons[0]?.id;
                    if (firstId) onOpenLesson?.(firstId);
                    closeDrawerIfMobile();
                  }}
                  title={stage.title}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-xl text-left text-[12.5px] font-medium text-fg-muted hover:text-fg hover:bg-surface-2/75 transition-colors"
                >
                  <span className="w-7 text-[10.5px] font-mono shrink-0 text-fg-subtle">
                    {code}
                  </span>
                  <span className="truncate flex-1">{shortLabel}</span>
                  <span
                    className={`inline-flex items-center gap-0.5 text-[10px] font-mono shrink-0 ${
                      allDone ? 'text-ok-fg font-semibold' : 'text-fg-subtle'
                    }`}
                  >
                    {allDone && <CheckCircle2 className="w-3 h-3" />}
                    {stageDone}/{stageTotal}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Group 3: BUILD & SHIP */}
        <div>
          <div className="px-2 pb-1.5 text-[10px] font-mono font-bold uppercase tracking-[0.1em] text-fg-subtle">
            BUILD &amp; SHIP · 实践与交付
          </div>
          <div className="space-y-0.5">
            {BUILD_SHIP_ITEMS.map((item) => {
              const isActive = item.page
                ? activePage === item.page
                : item.anchor
                  ? activePage === 'home' && normalizedAnchor === item.anchor
                  : false;

              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleBuildItemClick(item)}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-xl text-left text-[12.5px] transition-colors ${
                    isActive
                      ? 'fg-pill-active font-semibold'
                      : 'text-fg-muted hover:text-fg hover:bg-surface-2/75 font-medium'
                  }`}
                >
                  <span
                    className={`w-7 text-[10.5px] font-mono shrink-0 ${
                      isActive ? 'opacity-85' : 'text-fg-subtle'
                    }`}
                  >
                    {item.code}
                  </span>
                  <span className="truncate flex-1">{item.label}</span>

                  {item.action === 'verifyQueue' && verifyQueuedCount > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold leading-none shrink-0 ${
                        isActive
                          ? 'bg-amber-400/25 text-current'
                          : 'bg-warn/15 text-warn-fg border border-warn/30'
                      }`}
                    >
                      {verifyQueuedCount}
                    </span>
                  )}

                  {item.showReadiness && (
                    <span
                      className={`text-[10px] font-mono shrink-0 ${
                        isActive ? 'opacity-85' : 'text-fg-subtle'
                      }`}
                    >
                      {readinessDoneCount}/{READINESS_ITEMS.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Manifesto Card */}
        <div className="pt-1">
          <div className="fg-lime-card rounded-2xl p-3.5 space-y-1.5">
            <div className="text-[12px] font-bold leading-snug">
              学习目标不是&quot;背完架构图&quot;
            </div>
            <p className="text-[11.5px] leading-relaxed opacity-90">
              而是把大模型推理看穿到每一 GB 显存与每一微秒气泡，亲手优化并交付可复现的工程证据。
            </p>
            <div className="pt-0.5 text-[10px] font-mono font-bold tracking-[0.08em] uppercase opacity-80">
              THINK → PROFILE → SHIP
            </div>
          </div>
        </div>
      </nav>
    </div>
  );
}

export default function FieldGuideSidebar({
  activePage,
  activeAnchor,
  completedLessons = [],
  verifyQueuedCount = 0,
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  onJumpHomeSection,
  onOpenLesson,
  onOpenVerifyQueue,
  mobileOpen = false,
  onCloseMobile,
}) {
  const [readinessDone, setReadinessDone] = useState(() => loadReadinessIds());

  useEffect(() => {
    const syncReadiness = () => setReadinessDone(loadReadinessIds());
    window.addEventListener(READINESS_UPDATED_EVENT, syncReadiness);
    window.addEventListener(CLOUD_HYDRATED_EVENT, syncReadiness);
    return () => {
      window.removeEventListener(READINESS_UPDATED_EVENT, syncReadiness);
      window.removeEventListener(CLOUD_HYDRATED_EVENT, syncReadiness);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCloseMobile?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const totalLessons = useMemo(
    () => CURRICULUM_STAGES.reduce((acc, s) => acc + s.lessons.length, 0),
    []
  );
  const completedSet = useMemo(() => new Set(completedLessons), [completedLessons]);
  const totalTargets = totalLessons + READINESS_ITEMS.length;
  const overallPct =
    totalTargets > 0
      ? Math.min(
          100,
          Math.round(
            ((completedLessons.length + readinessDone.length) / totalTargets) * 100
          )
        )
      : 0;

  const sharedProps = {
    activePage,
    activeAnchor,
    completedSet,
    completedCount: completedLessons.length,
    totalLessons,
    readinessDoneCount: readinessDone.length,
    overallPct,
    verifyQueuedCount,
    onToggleCollapse,
    onCloseMobile,
    onNavigate,
    onJumpHomeSection,
    onOpenLesson,
    onOpenVerifyQueue,
  };

  return (
    <>
      {/* Desktop Sticky Sidebar / Collapsed Rail */}
      {collapsed ? (
        <aside
          aria-label="左侧全站目录（已收起）"
          className="w-11 shrink-0 hidden lg:flex flex-col items-center py-3 gap-3 sticky top-[68px] rounded-2xl border border-line bg-surface/95 shadow-card print:hidden"
        >
          <button
            type="button"
            onClick={onToggleCollapse}
            title="展开左侧全站目录"
            aria-label="展开左侧全站目录"
            className="inline-flex items-center justify-center w-8 h-8 rounded-xl text-fg-muted hover:text-fg hover:bg-surface-2 transition-colors"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
          <div
            className="text-[10px] font-mono font-semibold text-fg-subtle"
            title={`主线推进度 ${overallPct}%`}
          >
            {overallPct}%
          </div>
        </aside>
      ) : (
        <aside
          aria-label="左侧全站目录"
          className="w-[254px] shrink-0 hidden lg:flex flex-col sticky top-[68px] h-[calc(100vh-84px)] rounded-2xl border border-line bg-surface/95 shadow-card overflow-hidden print:hidden"
        >
          <SidebarContent {...sharedProps} />
        </aside>
      )}

      {/* Mobile / Tablet Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-[60] flex print:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="SiliconNote 全站目录"
        >
          <button
            type="button"
            aria-label="关闭目录遮罩"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
          />
          <aside className="relative z-10 w-[280px] max-w-[84vw] h-full bg-surface border-r border-line shadow-pop flex flex-col overflow-hidden animate-fade-in-up">
            <SidebarContent {...sharedProps} isMobile />
          </aside>
        </div>
      )}
    </>
  );
}
