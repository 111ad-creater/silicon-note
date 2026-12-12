import React, { useState, useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  Circle,
  ArrowRight,
  Lock,
  Cloud,
  Target,
} from 'lucide-react';
import { READINESS_ITEMS } from '../../data/fieldGuideData';
import {
  loadReadinessIds,
  toggleReadinessId,
  READINESS_UPDATED_EVENT,
} from '../../utils/readinessStore';
import { CLOUD_HYDRATED_EVENT } from '../../utils/ownerSync';
import { useOwnerMode } from '../../context/OwnerModeContext';

const LAYER_FILTERS = [
  '全部',
  '工程底座',
  '芯片存储',
  '数值算账',
  '算子编译',
  '推理系统',
  '训练集群',
  '性能交付',
];

export default function ReadinessChecklistSection({ onOpenLesson }) {
  const { isOwner } = useOwnerMode();
  const [checkedIds, setCheckedIds] = useState(() => loadReadinessIds());
  const [activeLayer, setActiveLayer] = useState('全部');

  useEffect(() => {
    const syncFromStore = () => setCheckedIds(loadReadinessIds());
    const onStorage = (e) => {
      if (!e || e.key === 'silicon-note-campus-progress-v1') {
        syncFromStore();
      }
    };
    window.addEventListener(READINESS_UPDATED_EVENT, syncFromStore);
    window.addEventListener(CLOUD_HYDRATED_EVENT, syncFromStore);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(READINESS_UPDATED_EVENT, syncFromStore);
      window.removeEventListener(CLOUD_HYDRATED_EVENT, syncFromStore);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const checkedSet = useMemo(() => new Set(checkedIds), [checkedIds]);
  const doneCount = useMemo(
    () => READINESS_ITEMS.filter((item) => checkedSet.has(item.id)).length,
    [checkedSet]
  );
  const pct = READINESS_ITEMS.length
    ? Math.round((doneCount / READINESS_ITEMS.length) * 100)
    : 0;

  const filteredItems = useMemo(() => {
    if (activeLayer === '全部') return READINESS_ITEMS;
    return READINESS_ITEMS.filter((item) => item.layer === activeLayer);
  }, [activeLayer]);

  const handleToggle = (itemId) => {
    const next = toggleReadinessId(itemId);
    setCheckedIds(next);
  };

  return (
    <section id="fg-readiness" className="scroll-mt-20 space-y-6">
      {/* Header + Right Progress Summary */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
        <div>
          <div className="sn-eyebrow text-ok-fg mb-1">
            05 / PORTFOLIO READINESS · 可验收求职证据清单
          </div>
          <h2 className="sn-h2">把学习变成面试官一眼能验真的 20 项硬核证据</h2>
          <p className="sn-lead">
            每条都对应可运行的脚本、Trace 截图或开源提交，勾选状态自动随站长账号同步至云端。
          </p>
        </div>

        <div className="sn-card p-4 min-w-[260px] lg:min-w-[300px] space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-mono font-semibold text-fg tabular-nums">
              <Target className="w-3.5 h-3.5 text-ok-fg" />
              <span>
                {doneCount} / {READINESS_ITEMS.length} 已完成 ({pct}%)
              </span>
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10.5px] font-mono ${
                isOwner
                  ? 'bg-ok/10 border-ok/30 text-ok-fg'
                  : 'bg-surface-2 border-line text-fg-subtle'
              }`}
            >
              {isOwner ? (
                <>
                  <Cloud className="w-3 h-3" />
                  <span>自动云端同步</span>
                </>
              ) : (
                <>
                  <Lock className="w-3 h-3" />
                  <span>访客只读</span>
                </>
              )}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-surface-2 overflow-hidden">
            <div
              className="h-full rounded-full bg-ok transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Layer Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="能力层筛选">
        {LAYER_FILTERS.map((layer) => {
          const active = activeLayer === layer;
          return (
            <button
              key={layer}
              type="button"
              onClick={() => setActiveLayer(layer)}
              className={`h-8 px-3 rounded-full text-[12px] font-medium border transition-all active:scale-[0.97] ${
                active
                  ? 'bg-fg text-canvas border-fg font-semibold shadow-sm'
                  : 'bg-surface border-line text-fg-muted hover:text-fg hover:bg-surface-2'
              }`}
            >
              {layer}
            </button>
          );
        })}
      </div>

      {/* 2-Column Grid of Interactive Evidence Rows */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {filteredItems.map((item) => {
          const checked = checkedSet.has(item.id);

          return (
            <div
              key={item.id}
              className={`sn-card px-4 py-3.5 flex items-start justify-between gap-3 transition-colors ${
                checked ? 'border-ok/35 bg-ok/[0.03]' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => handleToggle(item.id)}
                aria-pressed={checked}
                className="flex items-start gap-3 text-left min-w-0 flex-1 group"
              >
                <span className="mt-0.5 shrink-0">
                  {checked ? (
                    <CheckCircle2 className="w-4 h-4 text-ok-fg" />
                  ) : (
                    <Circle className="w-4 h-4 text-fg-subtle group-hover:text-accent-fg transition-colors" />
                  )}
                </span>
                <div className="space-y-1 min-w-0">
                  <div
                    className={`text-[13.5px] leading-snug font-medium ${
                      checked ? 'text-fg-muted line-through' : 'text-fg'
                    }`}
                  >
                    {item.title}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex px-2 py-0.5 rounded-chip bg-well border border-line-soft text-[10.5px] font-mono text-fg-subtle">
                      {item.layer}
                    </span>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onOpenLesson?.(item.lessonId)}
                className="shrink-0 inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-well hover:bg-surface-2 border border-line-soft text-[11px] font-mono text-accent-fg transition-colors active:scale-[0.97]"
                title={`跳转到课程 ${item.lessonId}`}
              >
                <span>课 {item.lessonId}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
