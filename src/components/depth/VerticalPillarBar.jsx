import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  FlaskConical,
  Infinity as InfinityIcon,
  MapPin,
} from 'lucide-react';
import { CURRICULUM_STAGES } from '../../data/curriculum';
import { LAB_TABS } from '../../data/labCatalog';
import {
  DEPTH_ORDER,
  DEPTH_TRACKS,
  getPillarProgress,
  getVerticalJumpTargets,
} from '../../data/depthTracks';
import { getDepthStyle } from './depthStyles';
import { DepthMeter } from './DepthBadge';

export default function VerticalPillarBar({
  lessonId,
  completedLessons = [],
  readingLens = 'all',
  onChangeReadingLens,
  onVerticalJump,
  onNavigateLab,
  variant = 'inline',
}) {
  const [expandedLayer, setExpandedLayer] = useState(null);

  const targets = useMemo(() => getVerticalJumpTargets(lessonId), [lessonId]);
  const { pillar, currentDepth, introIds, advancedIds, principalIds, siblings, coreLabId } =
    targets;

  const lessonTitleMap = useMemo(() => {
    const map = {};
    CURRICULUM_STAGES.forEach((stage) => {
      (stage.lessons || []).forEach((lesson) => {
        map[lesson.id] = lesson.title.replace(/^\d+\.\d+\s*/, '');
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

  const completedSet = useMemo(() => new Set(completedLessons), [completedLessons]);

  if (!pillar) return null;

  const curStyle = getDepthStyle(currentDepth);
  const curTrack = DEPTH_TRACKS[currentDepth];
  const coreLab = coreLabId ? labMap[coreLabId] : null;
  const pillarProg = getPillarProgress(pillar.id, completedLessons);

  const firstUndone = (ids = []) => ids.find((id) => !completedSet.has(id)) || ids[0];
  const upTargetId = currentDepth !== 'intro' ? firstUndone(introIds) : null;
  const downTargetId = currentDepth !== 'principal' ? firstUndone(principalIds) : null;

  const idsForDepth = (d) => {
    if (d === 'intro') return introIds;
    if (d === 'advanced') return advancedIds;
    return principalIds;
  };

  if (variant === 'inline') {
    return (
      <nav
        aria-label="纵向支柱"
        className="max-w-wide-zh flex flex-wrap items-center gap-x-3 gap-y-1.5 min-h-[2.25rem] px-3 py-1.5 rounded-lg bg-well border border-line-soft text-[12px]"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="sn-eyebrow text-fg-subtle shrink-0">支柱 {pillar.code}</span>
          <span className="font-medium text-fg truncate">{pillar.shortTitle}</span>
          <span className="hidden sm:inline text-fg-subtle">·</span>
          <span className={`hidden sm:inline-flex items-center gap-1 text-[11px] font-mono ${curStyle.text}`}>
            <DepthMeter depth={currentDepth} />
            <span>{curStyle.label}</span>
          </span>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-1 shrink-0 font-mono">
          {upTargetId ? (
            <button
              type="button"
              onClick={() => onVerticalJump?.(upTargetId, 'intro')}
              title={`回看本支柱入门直觉 · ${upTargetId} ${lessonTitleMap[upTargetId] || ''}`}
              className="inline-flex items-center gap-1 h-7 px-2 rounded-md text-fg-muted hover:bg-surface-2 hover:text-depth-1-fg transition-colors"
            >
              <ArrowUp className="w-3 h-3" />
              <span>{upTargetId}</span>
            </button>
          ) : (
            <span className="inline-flex items-center h-7 px-1.5 text-fg-subtle/50">—</span>
          )}

          <span className={`inline-flex items-center gap-1 h-7 px-1.5 text-[11px] ${curStyle.text}`}>
            <DepthMeter depth={currentDepth} />
            <span>当前</span>
          </span>

          {downTargetId ? (
            <button
              type="button"
              onClick={() => onVerticalJump?.(downTargetId, 'principal')}
              title={`下钻本支柱顶尖深水区 · ${downTargetId} ${lessonTitleMap[downTargetId] || ''}`}
              className="inline-flex items-center gap-1 h-7 px-2 rounded-md text-fg-muted hover:bg-surface-2 hover:text-depth-3-fg transition-colors"
            >
              <ArrowDown className="w-3 h-3" />
              <span>{downTargetId}</span>
            </button>
          ) : currentDepth === 'principal' && readingLens !== 'principal' ? (
            <button
              type="button"
              onClick={() => onChangeReadingLens?.('principal')}
              className="inline-flex items-center gap-1 h-7 px-2 rounded-md text-[11px] font-sans font-medium text-depth-3-fg hover:bg-depth-3/10 transition-colors"
            >
              <InfinityIcon className="w-3 h-3" />
              <span>开启深潜 ↓</span>
            </button>
          ) : (
            <span className="inline-flex items-center h-7 px-1.5 text-fg-subtle/50">—</span>
          )}

          {coreLab && (
            <button
              type="button"
              onClick={() => onNavigateLab?.(coreLab.id)}
              title={`本层核心实验：${coreLab.title}`}
              className="inline-flex items-center gap-1 h-7 px-2 rounded-md text-accent-fg hover:bg-accent/10 transition-colors"
            >
              <FlaskConical className="w-3 h-3" />
              <span>{coreLab.numShort} ↗</span>
            </button>
          )}
        </div>
      </nav>
    );
  }

  // variant === 'dock'
  return (
    <section
      id="pillar-dock"
      aria-label="纵向钻井导航"
      className="max-w-wide-zh rounded-2xl border border-line bg-well p-4 sm:p-5 scroll-mt-28 space-y-4"
    >
      {/* Top Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="sn-eyebrow text-fg-subtle">
            纵向支柱 {pillar.code} · {pillar.title}
          </span>
          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-mono ${curStyle.soft} ${curStyle.text} border ${curStyle.border}`}>
            <DepthMeter depth={currentDepth} />
            <span>
              当前位于：{curStyle.label}（{curTrack?.layerName}）
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-fg-subtle tabular-nums">
            {pillarProg.completed}/{pillarProg.total}
          </span>
          {coreLab && (
            <button
              type="button"
              onClick={() => onNavigateLab?.(coreLab.id)}
              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg border border-line bg-surface text-[11.5px] font-medium text-accent-fg hover:border-accent/40 transition-colors"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>本层核心实验：{coreLab.shortTitle} ↗</span>
            </button>
          )}
        </div>
      </div>

      {/* 3-Stratum Vertical Shaft + 同阶 Siblings */}
      <div className="grid md:grid-cols-[minmax(0,1fr)_14rem] gap-4">
        <ol className="relative space-y-2 before:absolute before:left-[11px] before:top-4 before:bottom-4 before:w-px before:bg-gradient-to-b before:from-depth-1/60 before:via-depth-2/60 before:to-depth-3/60">
          {DEPTH_ORDER.map((d) => {
            const s = getDepthStyle(d);
            const here = d === currentDepth;
            const ids = idsForDepth(d);
            const showAll = expandedLayer === d;
            const visibleIds = showAll ? ids : ids.slice(0, 2);
            const hiddenCount = Math.max(0, ids.length - 2);
            const dirLabel =
              d === 'intro'
                ? '↑ 回看本支柱入门直觉'
                : d === 'principal'
                  ? '↓ 下钻本支柱顶尖深水区'
                  : '→ 进阶实战';

            return (
              <li
                key={d}
                className="relative grid grid-cols-[1.5rem_minmax(0,1fr)] gap-3 items-start"
              >
                <span
                  className={`relative z-10 mt-3 w-[23px] h-[23px] rounded-full grid place-items-center ${
                    here ? `${s.solid} text-white dark:text-slate-950` : s.node
                  }`}
                >
                  {here ? <MapPin className="w-3 h-3" /> : <DepthMeter depth={d} />}
                </span>

                {here ? (
                  <div
                    className={`min-h-[3.5rem] px-3.5 py-2.5 rounded-xl border ${s.border} ${s.soft} flex flex-wrap items-center justify-between gap-2`}
                  >
                    <div>
                      <div className={`text-[12px] font-semibold ${s.text}`}>
                        {s.label} · 当前所在层
                      </div>
                      <div className="text-[11px] font-mono text-fg-subtle mt-0.5">
                        {lessonId} · {lessonTitleMap[lessonId] || ''}
                      </div>
                    </div>
                    {currentDepth === 'principal' && readingLens !== 'principal' && (
                      <button
                        type="button"
                        onClick={() => onChangeReadingLens?.('principal')}
                        className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-depth-3/15 text-depth-3-fg text-[11.5px] font-medium hover:bg-depth-3/25 transition-colors"
                      >
                        <InfinityIcon className="w-3.5 h-3.5" />
                        <span>开启顶尖深潜卡片 ↓</span>
                      </button>
                    )}
                  </div>
                ) : ids.length > 0 ? (
                  <div className="rounded-xl border border-line-soft bg-surface p-3 space-y-2">
                    <div className={`text-[11px] font-mono ${s.text}`}>{dirLabel}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {visibleIds.map((tid) => {
                        const done = completedSet.has(tid);
                        return (
                          <button
                            key={tid}
                            type="button"
                            onClick={() => onVerticalJump?.(tid, d)}
                            className={`group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-line-soft bg-well text-left text-[12px] text-fg ${s.borderHover} hover:bg-surface-2/60 transition-colors`}
                          >
                            {done && <CheckCircle2 className="w-3 h-3 text-ok-fg shrink-0" />}
                            <span className={`font-mono text-[11px] ${s.text}`}>{tid}</span>
                            <span className="truncate max-w-[13rem]">
                              {lessonTitleMap[tid] || tid}
                            </span>
                            <ArrowRight className="w-3 h-3 text-fg-subtle group-hover:translate-x-0.5 transition-transform shrink-0" />
                          </button>
                        );
                      })}
                      {hiddenCount > 0 && !showAll && (
                        <button
                          type="button"
                          onClick={() => setExpandedLayer(d)}
                          className="inline-flex items-center px-2 py-1 rounded-lg border border-dashed border-line text-[11px] font-mono text-fg-subtle hover:text-fg"
                        >
                          +{hiddenCount} 课
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="h-12 px-3.5 rounded-xl border border-dashed border-line grid items-center text-[12px] text-fg-subtle">
                    该支柱此层暂无课程
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        {/* Right: 同阶课程 Siblings */}
        <div className="border-t pt-3 md:border-t-0 md:pt-0 md:border-l border-line-soft md:pl-4 space-y-1.5">
          <div className="text-[11px] font-mono text-fg-subtle mb-1">
            → 同阶课程 · {curStyle.lens}
          </div>
          {siblings.length > 0 ? (
            <div className="space-y-1">
              {siblings.map((sid) => {
                const done = completedSet.has(sid);
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => onVerticalJump?.(sid, currentDepth)}
                    className="w-full flex items-center gap-2 min-h-[2rem] px-2 py-1 rounded-md text-left text-[12px] text-fg-muted hover:text-fg hover:bg-surface-2 transition-colors"
                  >
                    {done && <CheckCircle2 className="w-3 h-3 text-ok-fg shrink-0" />}
                    <span className="font-mono text-[11px] text-fg-subtle w-7 shrink-0">
                      {sid}
                    </span>
                    <span className="truncate">{lessonTitleMap[sid] || sid}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-[12px] text-fg-subtle leading-5">
              本支柱「{curStyle.short}」层仅此 1 课，可直接上下钻取相邻深度。
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
