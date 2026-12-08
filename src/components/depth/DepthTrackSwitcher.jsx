import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, FlaskConical, Info, Target } from 'lucide-react';
import { LAB_TABS } from '../../data/labCatalog';
import { TRACKS, DEPTH_IDS, getDepthStats, getTrackEntryLesson } from '../../utils/depth';
import { getDepthStyle } from './depthStyles';
import { DEPTH_ICONS } from './DepthBadge';
import { DepthBar } from './DepthProgress';
import DepthDimensionMatrix from './DepthDimensionMatrix';

export default function DepthTrackSwitcher({ completedLessons = [], onOpenDepth, onOpenLab }) {
  const [active, setActive] = useState('intro');
  const [matrixOpen, setMatrixOpen] = useState(true);
  const tabRefs = useRef({});
  const stats = useMemo(() => getDepthStats(completedLessons), [completedLessons]);
  const track = TRACKS[active];
  const s = getDepthStyle(active);
  const st = stats[active];
  const coreLabs = (track.coreLabIds || [])
    .map((id) => LAB_TABS.find((t) => t.id === id))
    .filter(Boolean);
  const milestones = Array.isArray(track.milestones) ? track.milestones : [];

  const recommendedDisplay = useMemo(() => {
    if (typeof track.recommendedHours === 'number') return `${track.recommendedHours}h`;
    if (typeof track.recommendedHours === 'string' && track.recommendedHours.trim()) {
      return track.recommendedHours.replace(/\s*小时$/, 'h');
    }
    return st.minutes ? `${Math.round(st.minutes / 60)}h` : '—';
  }, [track.recommendedHours, st.minutes]);

  const onKeyDown = (e) => {
    const idx = DEPTH_IDS.indexOf(active);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = DEPTH_IDS[(idx + (e.key === 'ArrowRight' ? 1 : DEPTH_IDS.length - 1)) % DEPTH_IDS.length];
      setActive(next);
      tabRefs.current[next]?.focus();
    }
  };

  return (
    <section aria-labelledby="depth-roadmap-title" className="space-y-5">
      <div className="space-y-1.5">
        <div className="sn-eyebrow text-accent-fg">Vertical Cognitive Depth · 3 Strata</div>
        <h2 id="depth-roadmap-title" className="sn-h2">
          三阶纵深路线：同一技术主轴的认知海拔跃迁
        </h2>
        <p className="sn-lead">
          不是“简单 / 中等 / 困难”的题目分级，而是从物理直觉算账、到系统实现与生产调优、再到微架构极限的纵向钻取。
        </p>
      </div>

      {/* Station rail */}
      <div role="tablist" aria-label="学习深度" onKeyDown={onKeyDown} className="relative grid grid-cols-1 md:grid-cols-3 gap-3">
        <div aria-hidden="true" className="hidden md:block absolute top-[38px] left-[16.66%] right-[16.66%] h-px bg-gradient-to-r from-depth-1/50 via-depth-2/50 to-depth-3/50" />
        {DEPTH_IDS.map((d) => {
          const ds = getDepthStyle(d);
          const Icon = DEPTH_ICONS[d];
          const isActive = d === active;
          const dst = stats[d];
          return (
            <button
              key={d}
              ref={(el) => { tabRefs.current[d] = el; }}
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActive(d)}
              className={`group relative text-left rounded-2xl border p-4 sm:p-5 bg-surface transition duration-200 ${
                isActive ? `border-transparent ${ds.activeCard}` : 'border-line hover:border-line-strong hover:-translate-y-0.5'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`relative z-10 w-9 h-9 rounded-full grid place-items-center ${ds.node}`}>
                  <Icon className="w-4 h-4" />
                </span>
                <span className={`text-[11px] font-mono ${ds.text}`}>{ds.duration}</span>
              </div>
              <div className="mt-3 text-base font-bold text-fg">
                {TRACKS[d].label}
                {TRACKS[d].layerName && (
                  <span className="ml-1.5 text-xs font-normal text-fg-subtle">
                    · {TRACKS[d].layerName}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[13px] leading-5 text-fg-muted line-clamp-2 min-h-[40px]">
                {TRACKS[d].subtitle || TRACKS[d].tagline || ''}
              </p>
              <div className="mt-3 space-y-1.5">
                <DepthBar depth={d} pct={dst.pct} />
                <div className="text-[11px] font-mono text-fg-subtle tabular-nums">
                  {dst.done}/{dst.total} 课 · {dst.moduleCount} 个模块
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Detail panel */}
      <div key={active} role="tabpanel" className={`sn-card ${s.accentTop} p-5 sm:p-6 grid lg:grid-cols-12 gap-6 animate-fade-in-up`}>
        <div className="lg:col-span-7 space-y-4">
          <div className={`sn-eyebrow ${s.text}`}>
            Stratum {String(s.level).padStart(2, '0')} · {track.label} · {track.layerName || track.duration}
          </div>
          {track.capstoneGoal && (
            <div className="flex items-start gap-2.5">
              <Target className={`w-4 h-4 mt-1 shrink-0 ${s.text}`} />
              <p className="text-[15px] leading-7 font-semibold text-fg">{track.capstoneGoal}</p>
            </div>
          )}
          {track.targetAudience && <p className="text-sm leading-6 text-fg-muted">适合：{track.targetAudience}</p>}
          {milestones.length > 0 && (
            <ol className="relative space-y-3 before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-px before:bg-line-soft">
              {milestones.map((m, i) => (
                <li key={i} className="relative pl-6 text-sm leading-6 text-fg/85">
                  <span className={`absolute left-0 top-[7px] w-[11px] h-[11px] rounded-full ring-2 ring-[rgb(var(--sn-surface))] ${s.solid}`} />
                  {typeof m === 'string' ? m : m.title || m.label}
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {[
              { k: '模块', v: st.moduleCount },
              { k: '课程', v: st.total },
              { k: '建议投入', v: recommendedDisplay },
            ].map((x) => (
              <div key={x.k} className="sn-well p-3 text-center flex flex-col justify-center">
                <div className={`${String(x.v).length > 7 ? 'text-sm leading-tight' : 'text-lg sm:text-xl'} font-mono font-bold tabular-nums ${s.text}`}>{x.v}</div>
                <div className="text-[11px] text-fg-subtle mt-0.5">{x.k}</div>
              </div>
            ))}
          </div>

          {coreLabs.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-fg-muted">核心实验</div>
              <div className="flex flex-wrap gap-1.5">
                {coreLabs.map((lab) => (
                  <button
                    key={lab.id}
                    type="button"
                    onClick={() => onOpenLab && onOpenLab(lab.id)}
                    className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg border border-line-soft bg-surface text-xs text-fg-muted hover:text-fg hover:border-line-strong transition-colors"
                  >
                    <FlaskConical className="w-3.5 h-3.5 text-fg-subtle" />
                    <span className="font-mono text-fg-subtle">{lab.number.replace('Lab ', 'L')}</span>
                    <span>{lab.shortTitle}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] font-mono text-fg-subtle tabular-nums">
              <span>本段进度</span><span>{st.done}/{st.total} · {st.pct}%</span>
            </div>
            <DepthBar depth={active} pct={st.pct} />
          </div>

          <button
            type="button"
            onClick={() => onOpenDepth && onOpenDepth(active, getTrackEntryLesson(active, completedLessons))}
            className={`w-full inline-flex items-center justify-center gap-2 h-11 rounded-xl text-sm font-semibold transition active:scale-[0.99] ${s.cta}`}
          >
            <span>{st.done > 0 && st.done < st.total ? `继续「${track.label}」` : `进入「${track.label}」路线`}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 5-Axis Vertical Depth Comparison Matrix */}
      <div className="sn-card p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMatrixOpen((v) => !v)}
            aria-expanded={matrixOpen}
            className="inline-flex items-center gap-2 text-xs font-medium text-fg-muted hover:text-fg transition-colors"
          >
            <Info className="w-3.5 h-3.5 text-accent-fg shrink-0" />
            <span>
              {matrixOpen
                ? '收起：为什么三阶是「纵深」而非「难度」？（5 维认知对比矩阵）'
                : '展开：为什么三阶是「纵深」而非「难度」？（5 维认知对比矩阵）'}
            </span>
            {matrixOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {matrixOpen && (
          <DepthDimensionMatrix
            activeDepth={active}
            onSelectDepth={setActive}
          />
        )}
      </div>
    </section>
  );
}
