import React, { useState, useEffect, useMemo } from 'react';
import {
  Cpu,
  Activity,
  FileText,
  FlaskConical,
  ArrowRight,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import LearningHeatmap from './LearningHeatmap';
import ResumeBlueprintCard from './ResumeBlueprintCard';
import { DepthMeter } from './depth/DepthBadge';
import { DepthBar } from './depth/DepthProgress';
import { getDepthStyle } from './depth/depthStyles';
import { SPIRAL_STAGES, getSpiralStageProgress } from '../utils/depth';
import { fetchDynamicData } from '../utils/dataLoader';
import { BENCHMARK_POSTS } from '../data/benchmarks';
import { CURRICULUM_STAGES } from '../data/curriculum';
import { LAB_TABS } from '../data/labCatalog';

export default function PortfolioView({
  completedLessons = [],
  onOpenLab,
  onNavigate,
  onExitPortfolio,
  onOpenDepth,
}) {
  const totalLessons = CURRICULUM_STAGES.reduce((acc, s) => acc + s.lessons.length, 0);
  const spiralProgressList = useMemo(
    () =>
      SPIRAL_STAGES.map((stage) => ({
        stage,
        progress: getSpiralStageProgress(stage.id, completedLessons),
      })),
    [completedLessons]
  );
  const [benchLogs, setBenchLogs] = useState(BENCHMARK_POSTS);
  const [readPapers, setReadPapers] = useState([]);

  useEffect(() => {
    fetchDynamicData('bench-logs.json', BENCHMARK_POSTS).then((d) => {
      if (Array.isArray(d)) setBenchLogs(d);
    });
    fetchDynamicData('read-papers.json', []).then((d) => {
      if (Array.isArray(d)) setReadPapers(d);
    });
  }, []);

  return (
    <div className="py-8 sm:py-10 space-y-8">
      {/* Top Executive Identity Banner (Restrained Apple Hero Surface) */}
      <section className="sn-card rounded-hero p-6 sm:p-9 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-[0.1em] text-ok-fg">
            <span className="w-2 h-2 rounded-full bg-[#30D158] animate-pulse-dot" />
            <span>PORTFOLIO MODE · 个人工程成果与研究总览屏</span>
          </div>
          <button
            type="button"
            onClick={onExitPortfolio}
            className="h-9 px-4 rounded-full text-xs font-semibold border border-line bg-well text-fg hover:bg-surface-2 transition-all active:scale-[0.97]"
          >
            退出总览 · 恢复完整学习模式
          </button>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <h1 className="text-[clamp(24px,3.6vw,38px)] font-bold text-fg tracking-[-0.028em] leading-[1.14]">
              AI 芯片架构建模 × 大模型推理系统性能工程师
            </h1>
            <p className="text-sm sm:text-base text-fg-muted leading-relaxed">
              研究方向聚焦于 <strong className="text-fg">GPU/NPU 算力建模（Golden Model / PPA）</strong>、
              <strong className="text-fg">vLLM / Nano-vLLM 推理系统显存与前缀缓存优化</strong>、
              <strong className="text-fg">Triton 融合算子与 Nsight / DCGM 全栈性能剖析</strong>。
            </p>
          </div>

          <div className="lg:col-span-4 grid grid-cols-2 gap-3">
            <div className="sn-well p-3.5 text-center">
              <div className="text-xl font-mono font-bold tabular-nums text-sky-600 dark:text-sky-400">
                {completedLessons.length}/{totalLessons}
              </div>
              <div className="text-[11px] text-fg-subtle mt-0.5">核心知识体系</div>
            </div>
            <div className="sn-well p-3.5 text-center">
              <div className="text-xl font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {benchLogs.length} 篇
              </div>
              <div className="text-[11px] text-fg-subtle mt-0.5">真机实测与排障</div>
            </div>
            <div className="sn-well p-3.5 text-center">
              <div className="text-xl font-mono font-bold tabular-nums text-violet-600 dark:text-violet-400">
                {readPapers.length} 篇
              </div>
              <div className="text-[11px] text-fg-subtle mt-0.5">精读顶会论文</div>
            </div>
            <div className="sn-well p-3.5 text-center">
              <div className="text-xl font-mono font-bold tabular-nums text-amber-600 dark:text-amber-400">
                {LAB_TABS.length} 合 1
              </div>
              <div className="text-[11px] text-fg-subtle mt-0.5">交互实验室 & 天梯</div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Stage Spiral Progression */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-fg">
            三阶段螺旋学习进度（入门所有 → 进阶所有 → 顶尖所有）
          </h2>
          <button
            type="button"
            onClick={() =>
              onOpenDepth
                ? onOpenDepth('all', spiralProgressList.find((x) => x.progress.done < x.progress.total)?.progress.nextUndoneId || '1.1', { keepAllFilter: true })
                : onNavigate('docs')
            }
            className="text-xs font-mono text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
          >
            <span>进入螺旋学习路径</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          {spiralProgressList.map(({ stage, progress }) => {
            const ds = getDepthStyle(stage.id);
            const isComplete = progress.total > 0 && progress.done === progress.total;
            const isStarted = progress.done > 0 && !isComplete;
            const statusLabel = isComplete ? '已通关' : isStarted ? '进行中' : '待开启';
            const statusCls = isComplete
              ? 'bg-ok/15 text-ok-fg border-ok/30'
              : isStarted
                ? `${ds.soft} ${ds.text} ${ds.border}`
                : 'bg-surface-2 text-fg-subtle border-line';

            const handleCardClick = () => {
              if (onOpenDepth) {
                onOpenDepth(stage.id, progress.nextUndoneId, { keepAllFilter: true });
              } else {
                onNavigate('docs');
              }
            };

            return (
              <button
                key={stage.id}
                type="button"
                onClick={handleCardClick}
                className={`text-left sn-card sn-card-hover ${ds.accentTop} p-4 space-y-3 transition-all`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${ds.text}`}>
                    <DepthMeter depth={stage.id} />
                    <span>{stage.shortTitle}</span>
                  </span>
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-medium border ${statusCls}`}>
                    {isComplete && <CheckCircle2 className="w-3 h-3" />}
                    <span>{statusLabel}</span>
                  </span>
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-mono font-bold text-fg tabular-nums">
                      {progress.done}
                    </span>
                    <span className="text-xs font-mono text-fg-subtle tabular-nums">
                      / {progress.total} 课 · {progress.pct}%
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-fg-subtle">{stage.duration}</span>
                </div>

                <DepthBar depth={stage.id} pct={progress.pct} />

                <div className="flex items-center justify-between gap-2 text-[11px] text-fg-muted">
                  <span className="truncate">{stage.layerName}</span>
                  <ArrowRight className="w-3 h-3 text-fg-subtle shrink-0" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Benchmarks */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-fg flex items-center gap-2">
            <Activity className="w-5 h-5 text-sky-500 dark:text-sky-400" />
            <span>真机实测核心数据精选</span>
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('benchmarks')}
            className="text-xs font-mono text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
          >
            <span>进入训练营查看全部</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {benchLogs.slice(0, 4).map((post) => (
            <div key={post.id} className="sn-card p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-bold">
                  {post.lab_id || 'L1'} 实测
                </span>
                <span className="text-fg-subtle">{post.hardware}</span>
              </div>
              <h3 className="text-base font-bold text-fg">{post.title}</h3>
              <p className="text-xs text-fg-muted leading-relaxed">{post.subtitle}</p>
              <div className="flex items-center gap-2 text-xs font-mono text-emerald-600 dark:text-emerald-400 pt-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{post.modelTested}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Read Papers */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-fg flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
            <span>已精读论文与个人理解精选</span>
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {readPapers.map((p) => (
            <div key={p.id} className="sn-card p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30 font-bold">
                  {p.venue} · {p.domain}
                </span>
                <a
                  href={p.paper_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
                >
                  <span>arXiv</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <h3 className="text-base font-bold text-fg">{p.title_zh}</h3>
              <div className="border-l-4 border-l-emerald-500 pl-3 text-xs text-fg-muted leading-relaxed">
                <strong className="text-fg">个人批判与延伸：</strong>
                {p.personal_understanding?.critique_and_thought}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Quick Sandbox Launchers */}
      <section className="grid sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onOpenLab('lab10')}
          className="text-left sn-card sn-card-hover p-5 space-y-2"
        >
          <Cpu className="w-5 h-5 text-sky-500 dark:text-sky-400" />
          <div className="font-bold text-sm text-fg">10 款 AI 芯片天梯 & 成本计算</div>
          <p className="text-xs text-fg-subtle">支持任意模型 config.json X 光解剖</p>
        </button>
        <button
          type="button"
          onClick={() => onOpenLab('lab8')}
          className="text-left sn-card sn-card-hover p-5 space-y-2"
        >
          <FlaskConical className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
          <div className="font-bold text-sm text-fg">自研 NPU 软件栈对标沙盒</div>
          <p className="text-xs text-fg-subtle">4 级调优追平并反超能效比</p>
        </button>
        <button
          type="button"
          onClick={() => onOpenLab('lab9')}
          className="text-left sn-card sn-card-hover p-5 space-y-2"
        >
          <FlaskConical className="w-5 h-5 text-amber-500 dark:text-amber-400" />
          <div className="font-bold text-sm text-fg">GPU 架构建模 PPA & DVFS 双模台</div>
          <p className="text-xs text-fg-subtle">Golden Model + 85℃ 热节流排障</p>
        </button>
      </section>

      {/* Target Internship Resume Blueprint */}
      <ResumeBlueprintCard defaultExpanded={true} />

      <LearningHeatmap completedCount={completedLessons.length} />
    </div>
  );
}
