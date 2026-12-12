import React, { useMemo } from 'react';
import {
  ArrowRight,
  Layers,
  Cpu,
  CheckCircle2,
  Compass,
  Sparkles,
  Activity,
} from 'lucide-react';
import {
  ROLE_WORKFLOW_STEPS,
  ROLE_COMPARISONS,
  SKILL_LAYERS,
  REFERENCE_ARCH_STAGES,
  REFERENCE_ARCH_LAYERS,
} from '../../data/fieldGuideData';

const BADGE_TONE_CLS = {
  accent: 'bg-accent/10 text-accent-fg border-accent/25',
  ok: 'bg-ok/10 text-ok-fg border-ok/25',
  d3: 'bg-depth-3/10 text-depth-3-fg border-depth-3/25',
  warn: 'bg-warn/10 text-warn-fg border-warn/25',
};

const ARCH_LAYER_TONE_CLS = {
  sky: {
    border: 'border-sky-400/25 hover:border-sky-400/50',
    badge: 'text-sky-300',
    dot: 'bg-sky-400',
  },
  amber: {
    border: 'border-amber-400/25 hover:border-amber-400/50',
    badge: 'text-amber-300',
    dot: 'bg-amber-400',
  },
  emerald: {
    border: 'border-emerald-400/25 hover:border-emerald-400/50',
    badge: 'text-emerald-300',
    dot: 'bg-emerald-400',
  },
};

export default function FieldGuideOverview({ completedLessons = [], onOpenLesson }) {
  const completedSet = useMemo(
    () => new Set(Array.isArray(completedLessons) ? completedLessons : []),
    [completedLessons]
  );

  return (
    <div className="space-y-12 sm:space-y-16 lg:space-y-[72px]">
      {/* 01 / ROLE CLARITY */}
      <section id="fg-role" className="scroll-mt-20 space-y-6">
        <div className="sn-section-head">
          <div>
            <div className="sn-eyebrow text-accent-fg mb-1">
              01 / ROLE CLARITY · 岗位定位与工作流
            </div>
            <h2 className="sn-h2">AI 推理与软硬协同工程师到底在解决什么问题？</h2>
            <p className="sn-lead">
              把论文里的模型结构榨干成生产级吞吐与延迟，靠的不是盲目调参，而是从硅片物理到线上集群的端到端工程直觉。
            </p>
          </div>
        </div>

        {/* Core Thesis Callout */}
        <div className="rounded-2xl p-4 sm:p-5 fg-lime-card">
          <div className="flex flex-col sm:flex-row sm:items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-[#4D7C0F]/15 dark:bg-[#A3E635]/15 border border-[#4D7C0F]/25 dark:border-[#A3E635]/30 flex items-center justify-center shrink-0">
              <Compass className="w-4 h-4" />
            </div>
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-mono font-bold uppercase tracking-[0.08em] opacity-85">
                  CORE THESIS · 为什么这是最稀缺的能力交集
                </span>
              </div>
              <p className="text-[14.5px] sm:text-[15px] leading-relaxed">
                写模型的同学往往把 GPU 当成透明黑盒，做芯片的同学未必摸过真实大模型的 KV Cache 与调度长尾。
                <strong className="font-bold">
                  真正能拿大厂高薪与做出系统突破的工程师，用物理带宽账单串联算法、算子、引擎与硅片。
                </strong>
              </p>
            </div>
          </div>
        </div>

        {/* 3-Step Workflow Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ROLE_WORKFLOW_STEPS.map((step) => (
            <div
              key={step.code}
              className="sn-card p-5 flex flex-col justify-between gap-3.5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-chip bg-well border border-line-soft font-mono text-[11px] font-semibold text-accent-fg">
                    STEP {step.code}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {step.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-full bg-surface-2 text-[10.5px] font-mono text-fg-muted"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <h3 className="text-[16px] font-bold text-fg tracking-tight">
                  {step.title}
                </h3>
                <p className="text-[13px] text-fg-muted leading-relaxed">
                  {step.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* 3-Column Role Comparison */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {ROLE_COMPARISONS.map((item) => (
            <div
              key={item.role}
              className={`sn-card p-5 flex flex-col gap-3.5 ${
                item.highlight
                  ? 'border-accent/45 dark:border-accent/45 ring-1 ring-accent/20 bg-accent/[0.025] dark:bg-accent/[0.04]'
                  : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[10.5px] font-mono font-semibold uppercase tracking-[0.09em] ${
                    item.highlight ? 'text-accent-fg' : 'text-fg-subtle'
                  }`}
                >
                  {item.role}
                </span>
                {item.highlight && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent/12 border border-accent/25 text-[10.5px] font-mono font-semibold text-accent-fg">
                    <Sparkles className="w-3 h-3" />
                    <span>本图鉴主战场</span>
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-[16px] font-bold text-fg">{item.title}</h3>
                <p className="mt-1 text-[12.5px] text-fg-muted leading-relaxed">
                  {item.focus}
                </p>
              </div>

              <ul className="space-y-2 pt-2 border-t border-line-soft text-[12.5px] text-fg-body">
                {item.bullets.map((b, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-relaxed">
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 mt-1 ${
                        item.highlight ? 'text-accent-fg' : 'text-fg-subtle'
                      }`}
                    />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 02 / SKILL MAP */}
      <section id="fg-skills" className="scroll-mt-20 space-y-6">
        <div className="sn-section-head">
          <div>
            <div className="sn-eyebrow text-ok-fg mb-1">
              02 / SKILL MAP · 6 层能力栈与课程映射
            </div>
            <h2 className="sn-h2">从编程底座到生产交付的 6 层能力地图</h2>
            <p className="sn-lead">
              按“先能写能测、再懂硅片与精度、后写算子与引擎、最后用火焰图拿线下结果”排序，每一层都直接绑定 SiliconNote 实操课程。
            </p>
          </div>
          <div className="sn-chip self-start lg:self-auto">
            <Layers className="w-3.5 h-3.5 text-accent-fg" />
            <span>点击卡片底部直达该层起点课</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SKILL_LAYERS.map((layer) => {
            const total = layer.lessonIds.length;
            const done = layer.lessonIds.filter((id) => completedSet.has(id)).length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            const badgeCls = BADGE_TONE_CLS[layer.badgeTone] || BADGE_TONE_CLS.accent;

            return (
              <div
                key={layer.code}
                className="sn-card p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="inline-flex items-center justify-center fg-pill-active px-2 py-0.5 rounded-md font-mono text-[11px] font-bold shrink-0">
                        {layer.code}
                      </span>
                      <h3 className="text-[15.5px] font-bold text-fg truncate">
                        {layer.title}
                      </h3>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-full border text-[10.5px] font-mono font-semibold ${badgeCls}`}
                    >
                      {layer.badge}
                    </span>
                  </div>

                  {/* Live Completion Progress */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-mono text-fg-subtle tabular-nums">
                      <span>层内掌握进度</span>
                      <span>
                        <strong className="text-fg font-semibold">{done}</strong> / {total} 课 ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-surface-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          pct === 100 ? 'bg-ok' : 'bg-accent'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <ul className="space-y-1.5 text-[12.5px] text-fg-muted leading-relaxed">
                    {layer.items.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="w-1.5 h-1.5 rounded-full bg-fg-subtle/70 shrink-0 mt-2"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-3 border-t border-line-soft">
                  <button
                    type="button"
                    onClick={() => onOpenLesson?.(layer.entryLessonId)}
                    className="group w-full flex items-center justify-between px-3 py-2 rounded-xl bg-well hover:bg-surface-2 border border-line-soft text-[12px] font-mono font-medium text-fg transition-colors active:scale-[0.99]"
                  >
                    <span>进入本层起点（课 {layer.entryLessonId}）</span>
                    <ArrowRight className="w-3.5 h-3.5 text-accent-fg group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 03 / SYSTEM ARCHITECTURE */}
      <section id="fg-arch" className="scroll-mt-20">
        <div className="rounded-hero bg-[#0B0F19] border border-white/10 text-slate-100 p-6 sm:p-8 shadow-panel space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-[0.1em] text-sky-400">
                <Cpu className="w-3.5 h-3.5" />
                <span>REFERENCE ARCHITECTURE · LLM INFERENCE FULL STACK</span>
              </div>
              <h2 className="text-[clamp(20px,2.8vw,28px)] font-bold tracking-[-0.025em] text-white leading-tight">
                一条请求从 HTTP 到硅片 HBM 的完整系统全景
              </h2>
            </div>
            <p className="text-xs font-mono text-slate-400">
              点击任意层级或横向底座，直达对应核心课程 →
            </p>
          </div>

          {/* 5-Stage Horizontal Flow */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {REFERENCE_ARCH_STAGES.map((stage, idx) => (
              <div key={stage.code} className="relative flex items-stretch">
                <button
                  type="button"
                  onClick={() => onOpenLesson?.(stage.lessonId)}
                  className="group w-full text-left rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-sky-400/50 p-4 flex flex-col justify-between gap-3 transition-all active:scale-[0.985]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-chip bg-sky-500/15 border border-sky-400/30 font-mono text-[10.5px] font-semibold text-sky-300">
                      {stage.code}
                    </span>
                    <span className="text-[10.5px] font-mono text-slate-400 group-hover:text-sky-300 transition-colors">
                      课 {stage.lessonId} →
                    </span>
                  </div>
                  <div>
                    <div className="text-[14px] font-bold text-white group-hover:text-sky-300 transition-colors leading-snug">
                      {stage.title}
                    </div>
                    <div className="mt-1.5 text-[11.5px] font-mono text-slate-400 leading-relaxed">
                      {stage.sub}
                    </div>
                  </div>
                </button>

                {idx < REFERENCE_ARCH_STAGES.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="hidden lg:flex items-center justify-center -mr-2.5 pl-0.5 z-10 pointer-events-none text-slate-500"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* 3 Cross-Cutting Platform Strips */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 pt-1">
            {REFERENCE_ARCH_LAYERS.map((layer) => {
              const tone = ARCH_LAYER_TONE_CLS[layer.tone] || ARCH_LAYER_TONE_CLS.sky;
              return (
                <button
                  key={layer.name}
                  type="button"
                  onClick={() => onOpenLesson?.(layer.lessonId)}
                  className={`group text-left rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border ${tone.border} px-4 py-3.5 flex flex-col justify-between gap-2 transition-all active:scale-[0.99]`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-2 text-[10.5px] font-mono font-semibold tracking-[0.08em] ${tone.badge}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${tone.dot}`} />
                      <span>{layer.name}</span>
                    </span>
                    <span className="text-[10.5px] font-mono text-slate-400 group-hover:text-white transition-colors inline-flex items-center gap-1">
                      <Activity className="w-3 h-3" />
                      <span>课 {layer.lessonId} →</span>
                    </span>
                  </div>
                  <div className="text-[12px] font-mono text-slate-300 leading-relaxed">
                    {layer.items}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
