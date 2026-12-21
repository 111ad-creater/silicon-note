import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Terminal,
  FlaskConical,
  BookOpen,
  Cpu,
  HardDrive,
  Calculator,
  Code2,
  Layers,
  Flame,
  Network,
  Activity,
  Compass,
  CheckCircle2,
  BookMarked,
  Bookmark,
  Star,
  Factory,
} from 'lucide-react';
import { CURRICULUM_STAGES } from '../data/curriculum';
import LearningHeatmap from '../components/LearningHeatmap';
import ResumeBlueprintCard from '../components/ResumeBlueprintCard';
import SpiralRoadmapSection from '../components/depth/SpiralRoadmapSection';
import DepthPillarExplorer from '../components/depth/DepthPillarExplorer';
import QuickBookmarks from '../components/home/QuickBookmarks';
import FieldGuideOverview from '../components/fieldguide/FieldGuideOverview';
import DeliveryTemplatesSection from '../components/fieldguide/DeliveryTemplatesSection';
import ReadinessChecklistSection from '../components/fieldguide/ReadinessChecklistSection';
import { MODULE_DELIVERABLES } from '../data/fieldGuideData';
import { DEPTH_ORDER, getDepthStyle } from '../components/depth/depthStyles';
import { SPIRAL_STAGES, getContinueLesson, getStageDepthMix } from '../utils/depth';

const MODULE_ICONS = [
  Terminal,
  Cpu,
  HardDrive,
  Calculator,
  Code2,
  Layers,
  Flame,
  Network,
  Activity,
  Compass,
];

const FIELD_GUIDE_JUMPS = [
  { id: 'fg-role', label: '01 角色与 6 层能力地图' },
  { id: 'fg-arch', label: '02 系统架构全景' },
  { id: 'fg-roadmap', label: '03 螺旋路线与 10 模块' },
  { id: 'fg-templates', label: '04 工程交付模板' },
  { id: 'fg-readiness', label: '05 20 项求职验收' },
];

export default function HomePage({
  completedLessons = [],
  onStartLessonOne,
  onOpenStage,
  onOpenLesson,
  onOpenDepth,
  onOpenLab,
  onNavigate,
}) {
  const [roadmapFilter, setRoadmapFilter] = useState('all'); // 'all' | 'core'

  const totalLessons = CURRICULUM_STAGES.reduce((acc, s) => acc + s.lessons.length, 0);
  const coreLessonsTotal = CURRICULUM_STAGES.reduce(
    (acc, s) => acc + s.lessons.filter((l) => l.isCore).length,
    0
  );
  const completedCount = completedLessons.length;
  const isCoreMode = roadmapFilter === 'core';

  const continueLesson = useMemo(
    () => getContinueLesson(completedLessons),
    [completedLessons]
  );

  const spiralStatsText = useMemo(
    () =>
      SPIRAL_STAGES.map((s) => {
        const count = s.chapters.reduce((sum, ch) => sum + ch.lessonIds.length, 0);
        return `${s.shortTitle.replace('所有', '')}${count}`;
      }).join(' → '),
    []
  );

  const toolboxItems = [
    {
      id: 'lab',
      label: 'KV Cache 模拟器',
      meta: '80GB HBM',
      icon: FlaskConical,
    },
    {
      id: 'benchmarks',
      label: 'vLLM 压测实录',
      meta: 'RTX 4090',
      icon: Activity,
    },
    {
      id: 'glossary',
      label: '核心黑话词典',
      meta: '116 术语',
      icon: BookMarked,
    },
    {
      id: 'resources',
      label: '好站笔记',
      meta: '收藏与备注',
      icon: Bookmark,
    },
  ];

  return (
    <div className="space-y-12 sm:space-y-16 lg:space-y-[72px] pb-24">
      {/* Z-A: Hero & Primary Action (Apple Display Typography, Live Dot & Calm Whitespace) */}
      <section id="fg-top" className="relative pt-4 sm:pt-7 pb-1 scroll-mt-20">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[11px] font-mono font-bold uppercase tracking-[0.08em] fg-lime-pill">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4D7C0F] dark:bg-[#A3E635] animate-pulse-dot shrink-0" />
              <span>A PRACTICAL AI INFRA FIELD GUIDE · 2026 EDITION</span>
            </div>

            <h1 className="text-[clamp(30px,4.8vw,50px)] font-bold tracking-[-0.032em] text-fg leading-[1.08]">
              看懂 AI 芯片与推理系统
              <span className="block mt-1.5 text-fg-muted font-semibold">
                从物理直觉到生产深水区
              </span>
            </h1>

            <p className="text-[clamp(15px,2vw,17px)] text-fg-muted max-w-xl leading-[1.68]">
              抛开枯燥公式与 Verilog，用大白话、算账直觉与交互沙盒，看懂 GPU / TPU 架构与大模型推理瓶颈。
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {[
                '69 节核心课程',
                '13 个交互实验室',
                '98 段精读代码',
                '4 份工程交付模板',
              ].map((metric) => (
                <span
                  key={metric}
                  className="bg-surface border border-line text-fg font-mono text-xs px-2.5 py-1 rounded-lg"
                >
                  {metric}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {completedCount > 0 && continueLesson ? (
                <button
                  type="button"
                  onClick={() => onOpenLesson?.(continueLesson.id)}
                  className="sn-btn-primary"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>继续学习 {continueLesson.id}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    onOpenDepth
                      ? onOpenDepth('intro', '0.1', { keepAllFilter: true })
                      : onStartLessonOne?.()
                  }
                  className="sn-btn-primary"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>从阶段一 · 入门所有开始</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigate?.('lab')}
                className="sn-btn-secondary"
              >
                <FlaskConical className="w-4 h-4 text-fg-subtle" />
                <span>进入 13 合 1 交互实验室</span>
              </button>
            </div>

            {/* Quick Stats Strip */}
            <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs font-mono text-fg-subtle tabular-nums">
              <span>3 阶螺旋（{spiralStatsText}）</span>
              <span aria-hidden="true" className="text-line-strong">/</span>
              <span>{CURRICULUM_STAGES.length} 模块 · {totalLessons} 课</span>
              <span aria-hidden="true" className="text-line-strong">/</span>
              <span>
                已掌握 <strong className="text-fg font-semibold">{completedCount}</strong>/{totalLessons}
              </span>
            </div>
          </div>

          {/* Right Hardware Telemetry Panel (macOS grouped surface) */}
          <div className="lg:col-span-5">
            <div className="sn-card p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-line-soft pb-3">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
                  <span className="ml-2 text-xs font-mono text-fg-subtle">
                    roofline_intuition.sys
                  </span>
                </div>
                <span className="sn-chip text-accent-fg">
                  H100 SXM 参考账本
                </span>
              </div>

              <div className="grid grid-cols-2 rounded-2xl border border-line-soft bg-well divide-x divide-line-soft overflow-hidden">
                <div className="p-3.5">
                  <div className="text-[11px] text-fg-subtle">大脑 (Tensor Core)</div>
                  <div className="text-[19px] font-mono font-bold tracking-tight text-fg mt-0.5 tabular-nums">
                    989 <span className="text-xs font-medium text-accent-fg">TFLOPS</span>
                  </div>
                  <div className="text-[11px] text-fg-subtle mt-1">FP16 算得极快</div>
                </div>
                <div className="p-3.5">
                  <div className="text-[11px] text-fg-subtle">大书柜 (HBM3 带宽)</div>
                  <div className="text-[19px] font-mono font-bold tracking-tight text-fg mt-0.5 tabular-nums">
                    3.35 <span className="text-xs font-medium text-ok-fg">TB/s</span>
                  </div>
                  <div className="text-[11px] text-fg-subtle mt-1">搬运工跑断腿</div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-term border border-white/[0.06] text-neutral-200 font-mono text-xs space-y-2.5">
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-400">// 芯片脊点 Ridge Point</span>
                  <span className="text-[#409CFF]">989 ÷ 3.35 ≈ 295 FLOPs/B</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-400">// 单用户 Decode 强度</span>
                  <span className="text-[#FF6961]">~1.0 FLOPs/B (内存墙)</span>
                </div>
                <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden mt-1">
                  <div className="bg-[#FF453A] rounded-full h-full w-[12%]" />
                </div>
                <p className="text-[11px] text-neutral-400 font-sans pt-0.5 leading-relaxed">
                  大脑 99% 的时间在等搬运工？点下方纵深矩阵或进入实验室亲手调参验证。
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Field Guide Quick Jump Strip */}
      <nav
        aria-label="Field Guide 快速定位"
        className="print:hidden sn-card px-3 py-2.5 flex flex-wrap items-center gap-1.5"
      >
        {FIELD_GUIDE_JUMPS.map((jump) => (
          <button
            key={jump.id}
            type="button"
            onClick={() =>
              document.getElementById(jump.id)?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
              })
            }
            className="h-8 px-3 rounded-full bg-well border border-line-soft text-xs font-medium text-fg-muted hover:text-fg hover:bg-surface-2 hover:border-line-strong transition-all whitespace-nowrap active:scale-[0.97]"
          >
            {jump.label}
          </button>
        ))}
      </nav>

      {/* Field Guide: 01 Role Clarity, 02 Skill Map, 03 Reference Architecture */}
      <FieldGuideOverview
        completedLessons={completedLessons}
        onOpenLesson={onOpenLesson}
      />

      {/* Z-B: Strict 3-Stage Spiral Progression Roadmap */}
      <div id="fg-roadmap" className="scroll-mt-20">
        <SpiralRoadmapSection
          completedLessons={completedLessons}
          onOpenLesson={onOpenLesson}
          onOpenDepth={onOpenDepth}
        />
      </div>

      {/* Z-C: Vertical Depth Matrix & 7 Engineering Pillars */}
      <DepthPillarExplorer
        completedLessons={completedLessons}
        onOpenLesson={onOpenLesson}
        onOpenLab={onOpenLab}
        onOpenDepth={onOpenDepth}
      />

      {/* Z-C: 9-Module Curriculum Grid */}
      <section className="space-y-6">
        <div className="sn-section-head">
          <div>
            <div className="sn-eyebrow text-accent-fg mb-1">
              CURRICULUM · {CURRICULUM_STAGES.length} MODULES / {totalLessons} LESSONS
            </div>
            <h2 className="sn-h2">
              按模块浏览全景课程
            </h2>
            <p className="sn-lead">
              由硅片微架构一路打通到集群压测与算力经济学，点击任意模块卡片即可直达对应课程
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
            <div role="group" aria-label="课程视图筛选" className="sn-segmented">
              <button
                type="button"
                onClick={() => setRoadmapFilter('all')}
                className={`sn-seg-btn ${roadmapFilter === 'all' ? 'sn-seg-btn-active' : ''}`}
              >
                全部 {totalLessons} 课
              </button>
              <button
                type="button"
                onClick={() => setRoadmapFilter('core')}
                className={`sn-seg-btn ${
                  roadmapFilter === 'core'
                    ? 'sn-seg-btn-active text-warn-fg'
                    : ''
                }`}
              >
                <Star className="w-3.5 h-3.5 text-warn" />
                <span>★ 核心主线 {coreLessonsTotal} 课</span>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CURRICULUM_STAGES.map((stage, idx) => {
            const Icon = MODULE_ICONS[idx % MODULE_ICONS.length];
            const coreLessons = stage.lessons.filter((l) => l.isCore);
            const hasCore = coreLessons.length > 0;
            const stageCompleted = stage.lessons.filter((l) =>
              completedLessons.includes(l.id)
            ).length;
            const stageTotal = stage.lessons.length;
            const progressPct = stageTotal ? Math.round((stageCompleted / stageTotal) * 100) : 0;
            const isSky = stage.accent === 'sky';
            const cleanTitle = stage.title.replace(/^模块[零一二三四五六七八九十\d]+[：:]/, '');
            const dimmedInCoreMode = isCoreMode && !hasCore;
            const highlightedInCoreMode = isCoreMode && hasCore;
            const depthMix = getStageDepthMix(stage);
            const moduleCode = `M${String(idx).padStart(2, '0')}`;
            const deliverable = MODULE_DELIVERABLES[stage.id];

            const targetLesson =
              isCoreMode && hasCore ? coreLessons[0] : stage.lessons[0];

            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => onOpenStage?.(stage, targetLesson?.id)}
                className={`group sn-card sn-card-hover p-5 flex flex-col justify-between gap-4 text-left ${
                  highlightedInCoreMode
                    ? 'border-warn/50'
                    : dimmedInCoreMode
                      ? 'opacity-55 hover:opacity-90'
                      : ''
                }`}
              >
                <div className="space-y-3">
                  {/* Module Header */}
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 ${
                        highlightedInCoreMode
                          ? 'bg-warn/15 border-warn/40 text-warn-fg'
                          : isSky
                            ? 'bg-accent/10 border-accent/30 text-accent-fg'
                            : 'bg-ok/10 border-ok/30 text-ok-fg'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-mono text-fg-subtle">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-well border border-line-soft font-semibold text-fg">
                        {moduleCode}
                      </span>
                      <span>{stage.perspectiveTag}</span>
                      {highlightedInCoreMode && (
                        <span className="font-semibold text-warn-fg">
                          ★ {coreLessons.length}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Module Title & Short Desc */}
                  <div className="space-y-1.5">
                    <h3 className="text-[15.5px] font-bold text-fg group-hover:text-accent-fg transition-colors leading-snug">
                      {cleanTitle}
                    </h3>
                    <p className="text-xs text-fg-muted leading-relaxed line-clamp-2">
                      {stage.shortDesc}
                    </p>
                  </div>

                  {/* Core lessons highlighted list when filter is 'core' */}
                  {isCoreMode && (
                    <div className="pt-1 space-y-1">
                      {hasCore ? (
                        coreLessons.map((lesson) => {
                          const done = completedLessons.includes(lesson.id);
                          return (
                            <div
                              key={lesson.id}
                              className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-well border border-line-soft text-[11px] text-fg"
                            >
                              {done ? (
                                <CheckCircle2 className="w-3 h-3 text-ok-fg shrink-0" />
                              ) : (
                                <Star className="w-3 h-3 text-warn fill-current shrink-0" />
                              )}
                              <span className="truncate font-medium">{lesson.title}</span>
                            </div>
                          );
                        })
                      ) : (
                        <div className="text-[11px] font-mono text-fg-subtle py-1">
                          含 {stageTotal} 节进阶专题（非核心主线）
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Footer: Depth Composition + Progress Bar + Concrete Deliverable */}
                <div className="pt-3 border-t border-line-soft space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-fg-subtle tabular-nums">
                    <div className="flex items-center gap-2">
                      {DEPTH_ORDER.filter((d) => depthMix[d] > 0).map((d) => {
                        const ds = getDepthStyle(d);
                        return (
                          <span key={d} className="inline-flex items-center gap-1" title={`${ds.label} ${depthMix[d]} 课`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${ds.solid}`} aria-hidden="true" />
                            <span>{depthMix[d]}</span>
                          </span>
                        );
                      })}
                    </div>
                    <span>{stageCompleted}/{stageTotal}</span>
                  </div>
                  <div className="h-1 w-full rounded-full bg-surface-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        progressPct === 100 ? 'bg-ok' : 'bg-accent'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  {deliverable && (
                    <div className="rounded-xl border px-3 py-2 text-[11.5px] leading-snug fg-lime-pill">
                      <span className="font-mono font-bold">产出：</span>
                      <span>{deliverable}</span>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Z-D: Practical Toolbox + Quick Bookmarks */}
      <section aria-label="工具与好站" className="grid lg:grid-cols-12 gap-4">
        {/* Toolbox, lg:5 (Unified Apple inset grouped list) */}
        <div className="lg:col-span-5 sn-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="sn-eyebrow text-ok-fg">实战直觉工具箱</span>
            <span className="text-[11px] text-fg-subtle">边学边算</span>
          </div>
          <div className="rounded-2xl border border-line-soft bg-well divide-y divide-line-soft overflow-hidden">
            {toolboxItems.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onNavigate?.(t.id)}
                  className="group w-full flex items-center gap-3 h-12 px-3.5 hover:bg-surface-2/70 transition-colors active:bg-surface-2"
                >
                  <span className="w-7 h-7 rounded-lg bg-surface border border-line-soft grid place-items-center text-fg-subtle group-hover:text-accent-fg transition-colors shrink-0">
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <span className="flex-1 text-left text-[13.5px] font-medium text-fg truncate">
                    {t.label}
                  </span>
                  <span className="text-[11px] font-mono text-fg-subtle shrink-0">
                    {t.meta}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-fg-subtle group-hover:text-fg group-hover:translate-x-0.5 transition-all shrink-0" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Pinned / Quick Bookmarks, lg:7 */}
        <div className="lg:col-span-7">
          <QuickBookmarks onNavigate={onNavigate} />
        </div>
      </section>

      {/* Field Guide: 04 Delivery Templates & 05 20-Item Readiness Checklist */}
      <DeliveryTemplatesSection />
      <ReadinessChecklistSection onOpenLesson={onOpenLesson} />

      {/* Z-E: Signature Apple Liquid-Glass CTA (one focal bold moment per apple-design-skill) */}
      <section
        aria-label="进入交互实验室与实战营"
        className="relative overflow-hidden rounded-hero sn-glass-cta p-7 sm:p-10 text-white"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-10 w-64 h-64 rounded-full bg-white/20 blur-[48px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-[14%] w-52 h-52 rounded-full bg-[#7850FF]/55 blur-[52px]"
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2.5 max-w-xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-white/75">
              <FlaskConical className="w-3.5 h-3.5" />
              <span>INTERACTIVE SANDBOXES &amp; BENCHMARKS</span>
            </div>
            <h2 className="text-[clamp(20px,3vw,28px)] font-bold tracking-[-0.024em] leading-tight text-white">
              别只靠想象，亲手拖滑块算清每一 GB 显存与带宽
            </h2>
            <p className="text-sm text-white/80 leading-relaxed">
              13 套交互式硬件沙盒（含全新动态芯片组装厂沙盒：供电/散热/热节流/Token 流，以及 KV Cache、Roofline、MLA、5D 并行、容量规划）与 9 关实战训练营，全部免费离线即用。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenLab?.('lab13')}
              className="inline-flex items-center gap-2 h-11 px-5 rounded-full text-[13.5px] font-semibold bg-white text-slate-950 hover:bg-white/90 shadow-sm transition-all active:scale-[0.97]"
            >
              <Factory className="w-4 h-4 text-emerald-600" />
              <span>试玩芯片组装厂</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('lab')}
              className="sn-glass-chip inline-flex items-center gap-2 h-11 px-5 rounded-full text-[13.5px] font-semibold text-white hover:bg-white/25 transition-all active:scale-[0.97]"
            >
              <FlaskConical className="w-4 h-4" />
              <span>打开 13 合 1 实验室</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('benchmarks')}
              className="sn-glass-chip inline-flex items-center gap-2 h-11 px-5 rounded-full text-[13.5px] font-semibold text-white hover:bg-white/25 transition-all active:scale-[0.97]"
            >
              <Activity className="w-4 h-4" />
              <span>实战训练营</span>
            </button>
          </div>
        </div>
      </section>

      {/* Z-E2: Compact Collapsible Internship Resume Blueprint */}
      <div id="fg-resume" className="scroll-mt-20">
        <ResumeBlueprintCard defaultExpanded={false} />
      </div>

      {/* Z-F: 26-Week Apple-Green Learning Heatmap */}
      <LearningHeatmap completedCount={completedCount} />
    </div>
  );
}
