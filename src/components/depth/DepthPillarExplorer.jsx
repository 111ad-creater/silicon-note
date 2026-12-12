import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Code2,
  Cpu,
  Flame,
  FlaskConical,
  HardDrive,
  Info,
  Infinity as InfinityIcon,
  Layers,
  Network,
} from 'lucide-react';
import { CURRICULUM_STAGES } from '../../data/curriculum';
import { LAB_TABS } from '../../data/labCatalog';
import {
  DEPTH_ORDER,
  DEPTH_PILLARS,
  getLessonPillar,
  getPillarProgress,
} from '../../data/depthTracks';
import { getContinueLesson, getDepthStats, getTrackEntryLesson } from '../../utils/depth';
import { getDepthStyle } from './depthStyles';
import { DepthMeter } from './DepthBadge';
import DepthDimensionMatrix from './DepthDimensionMatrix';

const PILLAR_ICONS = {
  'chip-arch': Cpu,
  'memory-numerics': HardDrive,
  'compiler-kernel': Code2,
  'inference-engine': Layers,
  'training-rl': Flame,
  'interconnect-cluster': Network,
  'profiling-reliability': Activity,
};

export default function DepthPillarExplorer({
  completedLessons = [],
  onOpenLesson,
  onOpenLab,
  onOpenDepth,
}) {
  const [dimsOpen, setDimsOpen] = useState(false);
  const wellRefs = useRef({});

  const lessonMap = useMemo(() => {
    const map = {};
    CURRICULUM_STAGES.forEach((stage) => {
      (stage.lessons || []).forEach((lesson) => {
        map[lesson.id] = {
          ...lesson,
          cleanTitle: lesson.title.replace(/^\d+\.\d+\s*/, ''),
        };
      });
    });
    return map;
  }, []);

  const labMap = useMemo(() => {
    const map = {};
    LAB_TABS.forEach((lab) => {
      map[lab.id] = {
        ...lab,
        numShort: lab.number.replace('Lab ', 'L'),
      };
    });
    return map;
  }, []);

  const continueLesson = useMemo(
    () => getContinueLesson(completedLessons),
    [completedLessons]
  );

  const defaultPillarId = useMemo(() => {
    if (continueLesson?.id) {
      const p = getLessonPillar(continueLesson.id);
      if (p) return p.id;
    }
    return DEPTH_PILLARS[0]?.id || 'chip-arch';
  }, [continueLesson]);

  const [selectedPillarId, setSelectedPillarId] = useState(defaultPillarId);
  const [hoveredPillarId, setHoveredPillarId] = useState(null);
  const completedSet = useMemo(() => new Set(completedLessons), [completedLessons]);
  const depthStats = useMemo(() => getDepthStats(completedLessons), [completedLessons]);

  const selectedPillar = useMemo(
    () => DEPTH_PILLARS.find((p) => p.id === selectedPillarId) || DEPTH_PILLARS[0],
    [selectedPillarId]
  );
  const selectedIdx = DEPTH_PILLARS.findIndex((p) => p.id === selectedPillar.id);
  const selectedProgress = useMemo(
    () => getPillarProgress(selectedPillar.id, completedLessons),
    [selectedPillar.id, completedLessons]
  );

  const firstUndoneIn = (ids = []) => ids.find((id) => !completedSet.has(id)) || ids[0];

  const handleWellKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const nextIdx =
        (idx + (e.key === 'ArrowRight' ? 1 : DEPTH_PILLARS.length - 1)) % DEPTH_PILLARS.length;
      const nextId = DEPTH_PILLARS[nextIdx].id;
      setSelectedPillarId(nextId);
      wellRefs.current[nextId]?.focus();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const p = DEPTH_PILLARS[idx];
      const allIds = DEPTH_ORDER.flatMap((d) => p.layers?.[d]?.lessonIds || []);
      const target = firstUndoneIn(allIds);
      if (target) onOpenLesson?.(target);
    }
  };

  const selectedAllIds = DEPTH_ORDER.flatMap(
    (d) => selectedPillar.layers?.[d]?.lessonIds || []
  );
  const nextInSelected = firstUndoneIn(selectedAllIds);
  const principalIds = selectedPillar.layers?.principal?.lessonIds || [];
  const firstPrincipalId = firstUndoneIn(principalIds) || principalIds[0];

  const pct1 = selectedProgress.total
    ? `${(selectedProgress.byDepth.intro.completed / selectedProgress.total) * 100}%`
    : '0%';
  const pct2 = selectedProgress.total
    ? `${(selectedProgress.byDepth.advanced.completed / selectedProgress.total) * 100}%`
    : '0%';
  const pct3 = selectedProgress.total
    ? `${(selectedProgress.byDepth.principal.completed / selectedProgress.total) * 100}%`
    : '0%';

  return (
    <section aria-labelledby="depth-matrix-title" className="sn-card overflow-hidden">
      {/* Header */}
      <div className="p-5 sm:p-6 sn-section-head">
        <div>
          <div className="sn-eyebrow text-accent-fg">
            VERTICAL DEPTH SPINES · 7 ENGINEERING PILLARS
          </div>
          <h2 id="depth-matrix-title" className="sn-h2 mt-1">
            同一技术主轴，三层纵向钻透
          </h2>
          <p className="sn-lead">
            选定一条核心技术支柱，看同一领域如何从「物理直觉与算账」演进到「引擎实现与调优」，最终直抵「微架构极限与软硬协同研究」。
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-3 text-[11px] font-mono text-fg-subtle">
            <span className="inline-flex items-center gap-1">
              <i className="w-1.5 h-1.5 rounded-full bg-fg-muted" />
              已学
            </span>
            <span className="inline-flex items-center gap-1">
              <i className="w-1.5 h-1.5 rounded-full ring-1 ring-inset ring-fg-subtle" />
              待学
            </span>
          </span>
          <button
            type="button"
            onClick={() => setDimsOpen((v) => !v)}
            aria-expanded={dimsOpen}
            className={`sn-btn-ghost border ${
              dimsOpen
                ? 'border-accent/35 bg-accent/10 text-accent-fg'
                : 'border-line-soft'
            }`}
          >
            <Info className="w-3.5 h-3.5" />
            <span>纵深 ≠ 难度 · 5 维对比</span>
          </button>
        </div>
      </div>

      {/* Collapsible 5-Axis Dimension Matrix */}
      {dimsOpen && (
        <div className="px-5 sm:px-6 pb-5 animate-fade-in-up">
          <DepthDimensionMatrix
            onSelectDepth={(d) =>
              onOpenDepth?.(d, getTrackEntryLesson(d, completedLessons))
            }
          />
        </div>
      )}

      {/* Desktop/Tablet 7×3 Drilling Cross-Section Matrix */}
      <div className="px-5 sm:px-6 pb-5">
        <div
          onMouseLeave={() => setHoveredPillarId(null)}
          className="hidden md:grid grid-cols-[6.5rem_repeat(7,minmax(0,1fr))] lg:grid-cols-[9.5rem_repeat(7,minmax(0,1fr))] gap-x-2"
        >
          {/* Col 0: Stratum row headers */}
          <div
            onMouseEnter={() => setHoveredPillarId(null)}
            className="grid grid-rows-[3.75rem_repeat(3,6rem)] gap-y-2"
          >
            <div className="flex items-end pb-1.5 px-2 text-[10.5px] font-mono uppercase tracking-[0.08em] text-fg-subtle">
              Strata ↓ / Pillars →
            </div>
            {DEPTH_ORDER.map((d) => {
              const s = getDepthStyle(d);
              const st = depthStats[d];
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() =>
                    onOpenDepth?.(d, getTrackEntryLesson(d, completedLessons))
                  }
                  title={`按「${s.label}」层浏览课程`}
                  className="group h-full rounded-xl px-2.5 lg:px-3 py-2.5 text-left flex flex-col justify-between border border-transparent hover:border-line hover:bg-surface-2/50 transition"
                >
                  <span className={`inline-flex items-center gap-1.5 text-[12.5px] lg:text-[13px] font-semibold ${s.text}`}>
                    <DepthMeter depth={d} />
                    <span>{s.lens}</span>
                  </span>
                  <span className="hidden lg:block text-[11px] leading-4 text-fg-subtle line-clamp-2">
                    {s.stratum}
                  </span>
                  <span className="flex items-center justify-between text-[11px] font-mono text-fg-subtle tabular-nums">
                    <span>{st.done}/{st.total}</span>
                    <span>{s.durationShort}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Cols 1-7: Pillar Wells */}
          {DEPTH_PILLARS.map((pillar, idx) => {
            const selected = pillar.id === selectedPillar.id;
            const isHighlighted = pillar.id === hoveredPillarId;
            const PillarIcon = PILLAR_ICONS[pillar.id] || Cpu;
            const pProg = getPillarProgress(pillar.id, completedLessons);

            return (
              <div
                key={pillar.id}
                ref={(el) => {
                  wellRefs.current[pillar.id] = el;
                }}
                tabIndex={selected ? 0 : -1}
                role="group"
                aria-label={`${pillar.code} ${pillar.title}`}
                onKeyDown={(e) => handleWellKeyDown(e, idx)}
                onMouseEnter={() => setHoveredPillarId(pillar.id)}
                onClick={() => setSelectedPillarId(pillar.id)}
                className={`group/well relative grid grid-rows-[3.75rem_repeat(3,6rem)] gap-y-2 rounded-xl p-1 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60
                  before:pointer-events-none before:absolute before:left-1/2 before:top-14 before:bottom-3 before:w-px before:-translate-x-1/2
                  before:bg-gradient-to-b before:from-depth-1/0 before:via-depth-2/50 before:to-depth-3/70
                  before:opacity-0 ${
                    isHighlighted
                      ? 'before:opacity-100 bg-surface-2/40 ring-1 ring-inset ring-line'
                      : ''
                  }`}
              >
                {/* Well Head */}
                <div className="relative z-10 px-1 pt-1 flex flex-col items-center justify-center text-center">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-6 h-6 rounded-lg grid place-items-center ring-1 ring-inset transition-colors ${
                        isHighlighted
                          ? 'bg-accent/10 text-accent-fg ring-accent/30'
                          : 'bg-surface-2 text-fg-muted ring-line'
                      }`}
                    >
                      <PillarIcon className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-[10.5px] font-mono text-fg-subtle tabular-nums">
                      {pProg.completed}/{pProg.total}
                    </span>
                  </div>
                  <span className="mt-1 text-[11.5px] font-semibold text-fg leading-tight line-clamp-1">
                    {pillar.code} · {pillar.shortTitle}
                  </span>
                </div>

                {/* 3 Depth Cells */}
                {DEPTH_ORDER.map((d) => {
                  const s = getDepthStyle(d);
                  const layer = pillar.layers?.[d];
                  const ids = layer?.lessonIds || [];
                  const doneCount = ids.filter((id) => completedSet.has(id)).length;
                  const allDone = ids.length > 0 && doneCount === ids.length;
                  const hasContinue = continueLesson && ids.includes(continueLesson.id);
                  const lab = layer?.coreLabId ? labMap[layer.coreLabId] : null;

                  if (ids.length === 0) {
                    return (
                      <div
                        key={d}
                        className="relative z-10 rounded-lg border border-dashed border-line grid place-items-center text-[11px] font-mono text-fg-subtle/60"
                      >
                        —
                      </div>
                    );
                  }

                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPillarId(pillar.id);
                        const target = firstUndoneIn(ids);
                        if (target) onOpenLesson?.(target);
                      }}
                      title={`${pillar.code} ${pillar.shortTitle} · ${s.lens} · ${ids.length} 课（点击打开）`}
                      className={`relative z-10 rounded-lg border border-line-soft ${s.tint} ${s.tintHover} ${s.borderHover} px-2.5 py-2 text-left flex flex-col justify-between transition-colors ${
                        allDone ? 'ring-1 ring-inset ring-ok/40' : ''
                      }`}
                    >
                      {hasContinue && (
                        <i
                          aria-label="当前推荐继续"
                          className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-accent animate-pulse"
                        />
                      )}
                      <span className="flex items-center justify-between gap-1 text-[11px] font-mono tabular-nums pr-2">
                        <span className={allDone ? 'text-ok-fg font-semibold' : s.text}>
                          {allDone ? '✓' : `${doneCount}/${ids.length}`}
                        </span>
                        {lab && (
                          <span className="text-[10px] text-fg-subtle">{lab.numShort}</span>
                        )}
                      </span>
                      <span className="hidden lg:block font-mono text-[11px] text-fg-muted truncate">
                        {ids.slice(0, 3).join(' · ')}
                        {ids.length > 3 ? ' …' : ''}
                      </span>
                      <span className="flex flex-wrap gap-1">
                        {ids.map((id) => (
                          <i
                            key={id}
                            className={`w-1.5 h-1.5 rounded-full ${
                              completedSet.has(id) ? s.solid : s.dotTodo
                            }`}
                          />
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Mobile (< md): Transposed Pillar Selector Rows + 3 Stratum Cells */}
        <div className="md:hidden border border-line-soft rounded-xl overflow-hidden bg-surface">
          <div className="grid grid-cols-[minmax(0,1fr)_repeat(3,3.1rem)] items-center gap-2 px-3.5 py-2 bg-surface-2/60 border-b border-line-soft text-[11px] font-mono text-fg-subtle">
            <span>技术支柱</span>
            {DEPTH_ORDER.map((d) => (
              <span key={d} className="flex justify-center">
                <DepthMeter depth={d} />
              </span>
            ))}
          </div>
          <ul className="divide-y divide-line-soft">
            {DEPTH_PILLARS.map((pillar) => {
              const selected = pillar.id === selectedPillar.id;
              return (
                <li
                  key={pillar.id}
                  className={`grid grid-cols-[minmax(0,1fr)_repeat(3,3.1rem)] items-center gap-2 px-3.5 py-2.5 transition-colors ${
                    selected ? 'bg-surface-2/50' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedPillarId(pillar.id)}
                    className="text-left min-w-0"
                  >
                    <div className={`text-[13px] font-semibold truncate ${selected ? 'text-accent-fg' : 'text-fg'}`}>
                      {pillar.code} · {pillar.shortTitle}
                    </div>
                  </button>
                  {DEPTH_ORDER.map((d) => {
                    const s = getDepthStyle(d);
                    const ids = pillar.layers?.[d]?.lessonIds || [];
                    const doneCount = ids.filter((id) => completedSet.has(id)).length;
                    const allDone = ids.length > 0 && doneCount === ids.length;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => {
                          setSelectedPillarId(pillar.id);
                          const target = firstUndoneIn(ids);
                          if (target) onOpenLesson?.(target);
                        }}
                        className={`h-9 rounded-lg ${s.tint} border border-line-soft grid place-items-center text-[11px] font-mono tabular-nums ${
                          allDone ? 'text-ok-fg ring-1 ring-inset ring-ok/40' : s.text
                        }`}
                      >
                        {allDone ? '✓' : `${doneCount}/${ids.length}`}
                      </button>
                    );
                  })}
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Selected Pillar Core Sample: 3-Layer Vertical Ladder Panel */}
      <div
        key={selectedPillar.id}
        className="border-t border-line-soft bg-well/60 p-5 sm:p-6 grid lg:grid-cols-12 gap-6 animate-fade-in-up"
      >
        {/* Left 4 cols: Pillar Identity, Progress & CTAs */}
        <div className="lg:col-span-4 space-y-4">
          <div className="space-y-1.5">
            <div className="sn-eyebrow text-fg-subtle">
              Pillar {String(selectedIdx + 1).padStart(2, '0')} · {selectedPillar.enTitle}
            </div>
            <h3 className="text-lg font-bold text-fg leading-snug">
              {selectedPillar.code} · {selectedPillar.title}
            </h3>
            <p className="text-[13px] leading-6 text-fg-muted">
              {selectedPillar.tagline}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-fg-subtle tabular-nums">
              <span>本支柱掌握进度</span>
              <span>
                {selectedProgress.completed}/{selectedProgress.total} 课 ({selectedProgress.pct}%)
              </span>
            </div>
            <div className="flex h-1.5 rounded-full overflow-hidden bg-surface-2">
              <span className="bg-depth-1 transition-all duration-300" style={{ width: pct1 }} />
              <span className="bg-depth-2 transition-all duration-300" style={{ width: pct2 }} />
              <span className="bg-depth-3 transition-all duration-300" style={{ width: pct3 }} />
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            {nextInSelected && (
              <button
                type="button"
                onClick={() => onOpenLesson?.(nextInSelected)}
                className="sn-btn-sm w-full bg-sky-500 hover:bg-sky-400 text-slate-950"
              >
                <span>
                  {selectedProgress.completed > 0
                    ? `沿「${selectedPillar.shortTitle}」继续下钻 (${nextInSelected})`
                    : `从「${selectedPillar.shortTitle}」入门开始 (${nextInSelected})`}
                </span>
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            )}
            {firstPrincipalId && (
              <button
                type="button"
                onClick={() =>
                  onOpenLesson?.(firstPrincipalId, { readingLens: 'principal' })
                }
                className="sn-btn-sm w-full border border-depth-3/30 bg-depth-3/10 text-depth-3-fg hover:bg-depth-3/15"
              >
                <InfinityIcon className="w-3.5 h-3.5 shrink-0" />
                <span>带「顶尖深潜」视角直达本支柱深水区</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            )}
          </div>
        </div>

        {/* Right 8 cols: 3-Stratum Vertical Shaft */}
        <ol className="lg:col-span-8 relative space-y-2.5 before:absolute before:left-[11px] before:top-3 before:bottom-3 before:w-px before:bg-gradient-to-b before:from-depth-1/60 before:via-depth-2/60 before:to-depth-3/60">
          {DEPTH_ORDER.map((d) => {
            const s = getDepthStyle(d);
            const layer = selectedPillar.layers?.[d];
            if (!layer) return null;
            const ids = layer.lessonIds || [];
            const lab = layer.coreLabId ? labMap[layer.coreLabId] : null;
            const lProg = selectedProgress.byDepth[d] || { completed: 0, total: ids.length };

            return (
              <li
                key={d}
                className="relative grid grid-cols-[1.5rem_minmax(0,1fr)] gap-3"
              >
                <span
                  className={`relative z-10 mt-3 w-[23px] h-[23px] rounded-full grid place-items-center ${s.node}`}
                >
                  <DepthMeter depth={d} />
                </span>

                <div
                  className={`rounded-xl border border-line-soft bg-surface p-3.5 sm:p-4 space-y-2.5 ${
                    d === 'principal' ? 'bg-depth-3/[0.04]' : ''
                  }`}
                >
                  {/* Layer header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`text-[12.5px] font-semibold ${s.text}`}>
                        {s.label} · {s.stratum}
                      </span>
                      <span className="text-[11px] font-mono text-fg-subtle tabular-nums">
                        {lProg.completed}/{lProg.total}
                      </span>
                    </div>

                    {lab && (
                      <button
                        type="button"
                        onClick={() => onOpenLab?.(lab.id)}
                        className="inline-flex items-center gap-1 h-6 px-2 rounded-md border border-line-soft bg-well text-[11px] font-mono text-accent-fg hover:border-accent/40 transition-colors"
                      >
                        <FlaskConical className="w-3 h-3" />
                        <span>{lab.numShort} · {lab.shortTitle} ↗</span>
                      </button>
                    )}
                  </div>

                  {/* Summary & mental model */}
                  <div className="space-y-1">
                    <p className="text-[13px] leading-6 text-fg">{layer.summary}</p>
                    {layer.mentalModel && (
                      <p className="text-[12px] leading-5 text-fg-muted">
                        <span className="font-mono text-fg-subtle">核心心智模型：</span>
                        {layer.mentalModel}
                      </p>
                    )}
                  </div>

                  {/* Clickable lesson chips */}
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {ids.map((id) => {
                      const done = completedSet.has(id);
                      const lesson = lessonMap[id];
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onOpenLesson?.(id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs transition-colors ${
                            done
                              ? 'border-ok/35 bg-ok/10 text-ok-fg hover:bg-ok/15'
                              : 'border-line-soft bg-well text-fg-muted hover:text-fg hover:border-line-strong'
                          }`}
                        >
                          {done && <CheckCircle2 className="w-3 h-3 shrink-0" />}
                          <span className="font-mono text-[11px]">{id}</span>
                          <span className="truncate max-w-[14rem]">
                            {lesson?.cleanTitle || id}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Principal Deep-Dive preview strip */}
                  {d === 'principal' && selectedPillar.principalDeepDive && (
                    <div className="pt-2 border-t border-line-soft flex flex-wrap items-center justify-between gap-2 text-[12px]">
                      <span className="inline-flex items-center gap-1.5 text-depth-3-fg">
                        <InfinityIcon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {selectedPillar.principalDeepDive.title}（
                          {selectedPillar.principalDeepDive.openQuestions?.length || 0} 个开放设计题）
                        </span>
                      </span>
                      {firstPrincipalId && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenLesson?.(firstPrincipalId, { readingLens: 'principal' })
                          }
                          className="font-mono text-[11.5px] text-depth-3-fg hover:underline shrink-0"
                        >
                          带顶尖深潜视角打开 →
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
