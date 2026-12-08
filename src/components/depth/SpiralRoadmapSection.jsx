import React, { useMemo } from 'react';
import { ArrowRight, CheckCircle2, Route } from 'lucide-react';
import {
  SPIRAL_STAGES,
  getSpiralStageProgress,
} from '../../utils/depth';
import { getDepthStyle } from './depthStyles';
import { DepthMeter } from './DepthBadge';
import { DepthBar } from './DepthProgress';

export default function SpiralRoadmapSection({
  completedLessons = [],
  onOpenLesson,
  onOpenDepth,
}) {
  const stageRows = useMemo(
    () =>
      SPIRAL_STAGES.map((stage) => ({
        stage,
        progress: getSpiralStageProgress(stage.id, completedLessons),
      })),
    [completedLessons]
  );

  const totalLessons = stageRows.reduce((sum, r) => sum + r.progress.total, 0);
  const totalDone = stageRows.reduce((sum, r) => sum + r.progress.done, 0);
  const activeStageId =
    stageRows.find((r) => r.progress.done < r.progress.total)?.stage.id ||
    stageRows[stageRows.length - 1]?.stage.id ||
    'intro';

  const handleOpenStageEntry = (stageId, nextUndoneId) => {
    if (onOpenDepth) {
      onOpenDepth(stageId, nextUndoneId, { keepAllFilter: true });
    } else if (nextUndoneId) {
      onOpenLesson?.(nextUndoneId);
    }
  };

  return (
    <section aria-labelledby="spiral-roadmap-title" className="space-y-6">
      <div className="sn-section-head">
        <div>
          <div className="sn-eyebrow text-accent-fg mb-1 inline-flex items-center gap-1.5">
            <Route className="w-3.5 h-3.5" />
            <span>SPIRAL PROGRESSION · 入门所有 → 进阶所有 → 顶尖所有</span>
          </div>
          <h2 id="spiral-roadmap-title" className="sn-h2">
            三阶段螺旋学习主线
          </h2>
          <p className="sn-lead">
            先走完所有入门物理直觉，再集中攻克进阶生产引擎，最后跃升顶尖微架构深水区——同一核心领域三度重逢，但每一阶的抽象层级与工程手段彻底拉开代差。
          </p>
        </div>

        <div className="flex items-center gap-2 self-start lg:self-auto">
          <span className="sn-chip tabular-nums">
            <span>{stageRows.map((r) => `${r.stage.shortTitle.replace('所有', '')}${r.progress.total}`).join(' → ')}</span>
            <span className="text-line-strong">·</span>
            <strong className="text-fg font-semibold">{totalDone}/{totalLessons} 课</strong>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        {stageRows.map(({ stage, progress }, idx) => {
          const ds = getDepthStyle(stage.id);
          const isCompleted = progress.total > 0 && progress.done === progress.total;
          const isActive = stage.id === activeStageId && !isCompleted;
          const hasNext = idx < stageRows.length - 1;

          const ctaLabel = isCompleted
            ? `复习 ${stage.title}`
            : progress.done > 0
              ? `继续 ${stage.title} (${progress.nextUndoneId})`
              : `开始 ${stage.title}`;

          return (
            <div
              key={stage.id}
              className={`relative sn-card ${ds.accentTop} p-5 flex flex-col justify-between gap-4 ${
                isActive ? `ring-1 ${ds.ring}` : ''
              }`}
            >
              {hasNext && (
                <div
                  aria-hidden="true"
                  className="hidden lg:flex items-center justify-center w-6 h-6 rounded-full border border-line bg-surface text-fg-subtle shadow-sm absolute -right-6 top-1/2 -translate-y-1/2 z-10 pointer-events-none"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              )}

              <div className="space-y-3.5">
                {/* Stage Eyebrow & Status */}
                <div className="flex items-center justify-between gap-2">
                  <span className={`sn-eyebrow ${ds.text}`}>
                    {stage.code} · {stage.duration}
                  </span>
                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-ok/10 text-ok-fg border border-ok/25">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>已完成</span>
                    </span>
                  ) : isActive ? (
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium border ${ds.soft} ${ds.text} ${ds.border}`}>
                      <span>当前阶段</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-mono text-fg-subtle bg-surface-2 border border-line/80">
                      <span>后续跃迁</span>
                    </span>
                  )}
                </div>

                {/* Stage Title & Layer Description */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <DepthMeter depth={stage.id} />
                    <h3 className="text-lg font-bold text-fg tracking-tight">
                      {stage.title}
                    </h3>
                  </div>
                  <div className={`text-xs font-semibold ${ds.text}`}>
                    {stage.layerName}
                  </div>
                  <p className="text-xs text-fg-muted leading-relaxed line-clamp-2">
                    {stage.subtitle}
                  </p>
                </div>

                {/* Independent Stage Progress Bar */}
                <div className="sn-well p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums">
                    <span className="text-fg-muted font-medium">
                      {stage.shortTitle} · {progress.total} 课
                    </span>
                    <span className={isCompleted ? 'text-ok-fg font-semibold' : ds.text}>
                      {progress.done}/{progress.total} ({progress.pct}%)
                    </span>
                  </div>
                  <DepthBar depth={stage.id} pct={progress.pct} />
                </div>

                {/* 4 Sub-Chapters (Unified Apple inset list) */}
                <div className="rounded-2xl border border-line-soft bg-well/80 divide-y divide-line-soft overflow-hidden">
                  {progress.chapters.map((ch) => {
                    const chCompleted = ch.total > 0 && ch.done === ch.total;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => onOpenLesson?.(ch.nextLessonId)}
                        title={ch.subtitle}
                        className="group w-full flex items-center gap-2 px-3 py-2.5 hover:bg-surface-2/70 text-left transition-colors active:bg-surface-2"
                      >
                        <span className={`font-mono text-[11px] font-semibold shrink-0 tabular-nums ${ds.text}`}>
                          {ch.code}
                        </span>
                        <span className="flex-1 min-w-0 text-xs font-medium text-fg truncate">
                          {ch.title}
                        </span>
                        <span className="font-mono text-[11px] text-fg-subtle shrink-0 tabular-nums">
                          {ch.done}/{ch.total}
                        </span>
                        {chCompleted ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-ok-fg shrink-0" />
                        ) : (
                          <ArrowRight className="w-3.5 h-3.5 text-fg-subtle group-hover:text-fg group-hover:translate-x-0.5 transition-all shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Footer Primary CTA (Apple pill button) */}
              <button
                type="button"
                onClick={() => handleOpenStageEntry(stage.id, progress.nextUndoneId)}
                className={`w-full inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full text-xs sm:text-[13px] font-semibold transition-all duration-200 active:scale-[0.97] ${ds.cta}`}
              >
                <span className="truncate">{ctaLabel}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
