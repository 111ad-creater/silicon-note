import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Cpu,
  Zap,
  Fan,
  Play,
  Pause,
  FastForward,
  RotateCcw,
  Sliders,
  Layers,
  Activity,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Sparkles,
  Trophy,
  Gauge,
  ArrowRight,
  Wind,
  Droplets,
  Plus,
  Minus,
  Info,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  PROCESS_NODES,
  PROCESS_NODE_LIST,
  COOLING_TIERS,
  PSU_TIERS,
  DISPATCHER_TIERS,
  CELL_CYCLE_ORDER,
  FACTORY_PRESETS,
  FACTORY_PRESET_MAP,
  DEFAULT_PRESET_ID,
  FACTORY_MISSIONS,
  cloneConfig,
  createInitialDynamic,
  computeChipFactoryState,
  stepChipFactoryDynamic,
} from '../../data/chipFactoryEngine';
import ChipFactoryBoardSvg from './ChipFactoryBoardSvg';
import ChipFactoryExplainers from './ChipFactoryExplainers';

const CONSOLE_TABS = [
  { id: 'compute', label: '算力', icon: Cpu },
  { id: 'cooling', label: '散热', icon: Wind },
  { id: 'power', label: '电源', icon: Zap },
  { id: 'ingress', label: '入口', icon: Activity },
  { id: 'node_preset', label: '工艺与预设', icon: Layers },
];

const BRUSH_OPTIONS = [
  { id: 'cycle', label: '轮换点击', color: '#94a3b8' },
  { id: 'compute', label: '算力格', color: '#38bdf8' },
  { id: 'sram', label: '缓存格', color: '#10b981' },
  { id: 'thermal', label: '导热格', color: '#a78bfa' },
  { id: 'empty', label: '清空槽', color: '#475569' },
];

function MiniSparkline({ values = [], min, max, stroke, height = 28 }) {
  const pts = values.length > 1 ? values : [min, min];
  const width = 100;
  const span = Math.max(1, max - min);
  const d = pts
    .map((v, idx) => {
      const x = (idx / Math.max(1, pts.length - 1)) * width;
      const clamped = Math.max(min, Math.min(max, v));
      const y = height - 2 - ((clamped - min) / span) * (height - 4);
      return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-7 overflow-visible" preserveAspectRatio="none">
      <path d={d} fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Lab13ChipFactory({ preset, presetNonce, onOpenLab }) {
  const [activePresetId, setActivePresetId] = useState(DEFAULT_PRESET_ID);
  const [config, setConfig] = useState(() => cloneConfig(FACTORY_PRESET_MAP[DEFAULT_PRESET_ID].config));
  const [dynamic, setDynamic] = useState(() => createInitialDynamic(DEFAULT_PRESET_ID));
  const [simSpeed, setSimSpeed] = useState(1); // 0 = paused, 1 = 1x, 2 = 2x
  const [activeTab, setActiveTab] = useState('compute');
  const [brush, setBrush] = useState('cycle');
  const [clearedMissions, setClearedMissions] = useState({});
  const [selectedMissionId, setSelectedMissionId] = useState(FACTORY_MISSIONS[0].id);
  const [recentClearBanner, setRecentClearBanner] = useState(null);
  const [showExplainers, setShowExplainers] = useState(true);

  const configRef = useRef(config);
  configRef.current = config;
  const consoleRef = useRef(null);

  const loadPreset = useCallback((presetId) => {
    const target = FACTORY_PRESET_MAP[presetId] || FACTORY_PRESETS[0];
    setActivePresetId(target.id);
    setConfig(cloneConfig(target.config));
    setDynamic(createInitialDynamic(target.id));
    setSimSpeed((s) => (s === 0 ? 1 : s));
  }, []);

  // Respond to external navigation presets
  useEffect(() => {
    if (!preset) return;
    if (preset.presetId && FACTORY_PRESET_MAP[preset.presetId]) {
      loadPreset(preset.presetId);
    } else if (preset.node && PROCESS_NODES[preset.node]) {
      setConfig((prev) => ({ ...prev, node: preset.node }));
      setActiveTab('node_preset');
    }
  }, [preset, presetNonce, loadPreset]);

  // Real-time thermal & queue simulation loop (180ms ticks)
  useEffect(() => {
    if (simSpeed === 0) return undefined;
    const dtSec = 0.18 * simSpeed;
    const id = setInterval(() => {
      setDynamic((prev) => stepChipFactoryDynamic(configRef.current, prev, dtSec));
    }, 180);
    return () => clearInterval(id);
  }, [simSpeed]);

  const sim = useMemo(() => computeChipFactoryState(config, dynamic), [config, dynamic]);

  // Track mission completion automatically
  useEffect(() => {
    const newlyCleared = [];
    FACTORY_MISSIONS.forEach((m) => {
      if (!clearedMissions[m.id] && m.check(sim)) {
        newlyCleared.push(m);
      }
    });
    if (newlyCleared.length > 0) {
      setClearedMissions((prev) => {
        const next = { ...prev };
        newlyCleared.forEach((m) => {
          next[m.id] = true;
        });
        return next;
      });
      const firstNew = newlyCleared[0];
      setRecentClearBanner(`已通关「任务 ${firstNew.step} · ${firstNew.title}」！`);
      const nextUncleared = FACTORY_MISSIONS.find(
        (m) => !clearedMissions[m.id] && !newlyCleared.some((nc) => nc.id === m.id)
      );
      if (nextUncleared) {
        setSelectedMissionId(nextUncleared.id);
      }
    }
  }, [sim, clearedMissions]);

  // Auto-dismiss mission celebration banner
  useEffect(() => {
    if (!recentClearBanner) return undefined;
    const t = setTimeout(() => setRecentClearBanner(null), 4200);
    return () => clearTimeout(t);
  }, [recentClearBanner]);

  const clearedCount = Object.keys(clearedMissions).length;
  const currentMission = FACTORY_MISSIONS.find((m) => m.id === selectedMissionId) || FACTORY_MISSIONS[0];

  const handleCellClick = (index) => {
    setConfig((prev) => {
      const nextCells = [...prev.cells];
      const cur = nextCells[index] || 'empty';
      if (brush === 'cycle') {
        const pos = CELL_CYCLE_ORDER.indexOf(cur);
        nextCells[index] = CELL_CYCLE_ORDER[(pos + 1) % CELL_CYCLE_ORDER.length];
      } else {
        nextCells[index] = brush;
      }
      return { ...prev, cells: nextCells };
    });
  };

  const handleBatchAddCell = (type, count = 1) => {
    setConfig((prev) => {
      const nextCells = [...prev.cells];
      let remaining = count;
      for (let i = 0; i < nextCells.length && remaining > 0; i += 1) {
        if (nextCells[i] === 'empty') {
          nextCells[i] = type;
          remaining -= 1;
        }
      }
      return { ...prev, cells: nextCells };
    });
  };

  const handleBatchRemoveCell = (type) => {
    setConfig((prev) => {
      const nextCells = [...prev.cells];
      for (let i = nextCells.length - 1; i >= 0; i -= 1) {
        if (nextCells[i] === type) {
          nextCells[i] = 'empty';
          break;
        }
      }
      return { ...prev, cells: nextCells };
    });
  };

  const handleApplyDiagnosisPatch = () => {
    const patch = sim.diagnosis?.patch;
    if (!patch) return;
    const { __restartCool, ...cfgPatch } = patch;
    setConfig((prev) => ({
      ...prev,
      ...cfgPatch,
      cells: cfgPatch.cells ? [...cfgPatch.cells] : prev.cells,
    }));
    if (__restartCool) {
      setDynamic((prev) => ({
        ...prev,
        tempC: Math.min(prev.tempC, 76),
        isShutdown: false,
      }));
    }
  };

  const handleManualRestart = () => {
    if (sim.tempC >= 92) return;
    setDynamic((prev) => ({ ...prev, isShutdown: false }));
  };

  const handleReset = () => {
    loadPreset(activePresetId);
  };

  const handleOpenExplainerTab = useCallback((tabId) => {
    if (!CONSOLE_TABS.some((t) => t.id === tabId)) return;
    setActiveTab(tabId);
    consoleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, []);

  const tempStrokeColor = sim.isShutdown
    ? '#ef4444'
    : sim.tempC >= 85
      ? '#f87171'
      : sim.tempC >= 65
        ? '#f59e0b'
        : '#10b981';
  const vSavingsPct = Math.round((1 - Math.pow(sim.voltageV / sim.node.vNominal, 2)) * 100);

  const diagStyles =
    sim.diagnosis.severity === 'danger'
      ? 'border-red-500/40 bg-red-500/[0.08] text-fg'
      : sim.diagnosis.severity === 'warn'
        ? 'border-amber-500/40 bg-amber-500/[0.08] text-fg'
        : sim.diagnosis.severity === 'info'
          ? 'border-sky-500/40 bg-sky-500/[0.08] text-fg'
          : 'border-emerald-500/40 bg-emerald-500/[0.08] text-fg';

  const diagBadgeStyles =
    sim.diagnosis.severity === 'danger'
      ? 'bg-red-500/20 text-red-600 dark:text-red-300 border-red-500/35'
      : sim.diagnosis.severity === 'warn'
        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/35'
        : sim.diagnosis.severity === 'info'
          ? 'bg-sky-500/20 text-sky-700 dark:text-sky-300 border-sky-500/35'
          : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/35';

  return (
    <div className="space-y-4">
      <style>{`
        @keyframes cf-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes cf-dash-flow {
          from { stroke-dashoffset: 36; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes cf-soft-pulse {
          0%, 100% { opacity: 0.95; transform: scale(1); }
          50% { opacity: 0.45; transform: scale(0.86); }
        }
        @keyframes cf-alert-glow {
          0%, 100% { box-shadow: 0 0 0 0 rgba(239,68,68,0.45); }
          50% { box-shadow: 0 0 22px 2px rgba(239,68,68,0.62); }
        }
        .cf-spin {
          animation-name: cf-spin;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        .cf-dash {
          stroke-dasharray: 8 10;
          animation-name: cf-dash-flow;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        .cf-pulse {
          animation: cf-soft-pulse 1.3s ease-in-out infinite;
        }
        .cf-alert-pulse {
          animation: cf-alert-glow 1.2s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .cf-spin, .cf-dash, .cf-pulse, .cf-alert-pulse {
            animation: none !important;
          }
        }
      `}</style>

      {/* Top Status Bar & Hero Headline */}
      <div className="sn-card p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('node_preset')}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border border-accent/30 bg-accent/10 text-accent-fg hover:bg-accent/20 transition-colors"
                title="点击切换 7nm / 5nm / 3nm 工艺"
              >
                <Sparkles className="h-3 w-3" />
                {sim.node.label}
              </button>
              <h3 className="text-[15px] sm:text-[17px] font-bold tracking-tight text-fg">
                芯片封装运行沙盒 · 脑洞组装厂
              </h3>
              <span className="sn-chip">
                <Trophy className="h-3 w-3 text-amber-500" />
                任务 {clearedCount}/{FACTORY_MISSIONS.length}
              </span>
            </div>
            <p className="mt-1 text-[12.5px] sm:text-[13px] text-fg-muted leading-relaxed">
              别只盯着频率按钮！<strong className="text-fg font-semibold">先看供电上限和温度</strong>：功率不够会压低可用频率，过热会降频甚至停机。
            </p>
          </div>

          {/* Live KPI Readouts */}
          <div className="grid grid-cols-3 sm:flex sm:items-center gap-2 shrink-0">
            <div className="rounded-xl border border-line-soft bg-well px-3 py-1.5 min-w-[78px]">
              <div className="text-[10px] font-mono text-fg-subtle uppercase tracking-wider">BENCH</div>
              <div className="font-mono text-[15px] font-bold text-fg tabular-nums">
                {sim.benchScore.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl border border-line-soft bg-well px-3 py-1.5 min-w-[84px]">
              <div className="text-[10px] font-mono text-fg-subtle uppercase tracking-wider">TOK/S</div>
              <div
                className={`font-mono text-[15px] font-bold tabular-nums ${
                  sim.isShutdown
                    ? 'text-red-500'
                    : sim.outputTokS >= 1000
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-accent-fg'
                }`}
              >
                {Math.round(sim.outputTokS)}
              </div>
            </div>
            <div className="rounded-xl border border-line-soft bg-well px-3 py-1.5 min-w-[80px]">
              <div className="text-[10px] font-mono text-fg-subtle uppercase tracking-wider">TOK/J</div>
              <div className="font-mono text-[15px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {sim.tokPerJoule.toFixed(2)}
              </div>
            </div>
          </div>
        </div>

        {/* Speed controls + Mission Progress Bar */}
        <div className="mt-3 pt-3 border-t border-line-soft flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="sn-segmented" role="group" aria-label="模拟倍速">
              {[
                { val: 0, label: '暂停', icon: Pause },
                { val: 1, label: '1×', icon: Play },
                { val: 2, label: '2×', icon: FastForward },
              ].map((sp) => {
                const Icon = sp.icon;
                const active = simSpeed === sp.val;
                return (
                  <button
                    key={sp.val}
                    type="button"
                    onClick={() => setSimSpeed(sp.val)}
                    className={`sn-seg-btn ${active ? 'sn-seg-btn-active' : ''}`}
                  >
                    <Icon className="h-3 w-3" />
                    <span>{sp.label}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="sn-btn-ghost border border-line-soft"
              title="重置当前预设场景"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>重置场景</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5 flex-1 sm:max-w-[340px]">
            <span className="text-[11px] font-mono text-fg-muted whitespace-nowrap">通关进度</span>
            <div className="flex-1 h-2 rounded-full bg-surface-2 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-500"
                style={{ width: `${(clearedCount / FACTORY_MISSIONS.length) * 100}%` }}
              />
            </div>
            <span className="text-[11px] font-mono font-semibold text-fg tabular-nums">
              {clearedCount}/{FACTORY_MISSIONS.length}
            </span>
          </div>
        </div>

        {/* Quick Scenario Pills (1-click instant switching right from top bar) */}
        <div className="mt-2.5 pt-2.5 border-t border-line-soft flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-none">
          <span className="text-[11px] font-mono text-fg-subtle whitespace-nowrap shrink-0">一键现场</span>
          {FACTORY_PRESETS.map((p) => {
            const active = activePresetId === p.id;
            const badgeTone =
              p.id === 'thermal_crisis' || p.id === 'overclock_trap'
                ? active
                  ? 'border-red-500/70 bg-red-500/15 text-red-700 dark:text-red-200'
                  : 'border-line bg-well text-fg-muted hover:border-red-400/50 hover:text-fg'
                : p.id === 'power_wall'
                  ? active
                    ? 'border-amber-500/70 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                    : 'border-line bg-well text-fg-muted hover:border-amber-400/50 hover:text-fg'
                  : p.id === 'flagship_3nm'
                    ? active
                      ? 'border-emerald-500/70 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200'
                      : 'border-line bg-well text-fg-muted hover:border-emerald-400/50 hover:text-fg'
                    : active
                      ? 'border-sky-500/70 bg-sky-500/15 text-sky-700 dark:text-sky-200'
                      : 'border-line bg-well text-fg-muted hover:border-sky-400/50 hover:text-fg';
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => loadPreset(p.id)}
                title={p.desc}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium border whitespace-nowrap transition-all shrink-0 ${badgeTone} ${
                  active ? 'font-semibold shadow-sm' : ''
                }`}
              >
                <span>{p.shortName}</span>
                <span className="text-[10px] font-mono opacity-75">{p.badge}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mission Clear Celebration Toast */}
      {recentClearBanner && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 flex items-center justify-between gap-2 animate-fade-in-up">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-emerald-700 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{recentClearBanner}</span>
          </div>
          <span className="text-[11px] font-mono text-emerald-700/80 dark:text-emerald-300/80">继续挑战下一关 →</span>
        </div>
      )}

      {/* CENTRAL LIVE CHIP HARDWARE BOARD SVG THEATER */}
      <div
        className="relative rounded-panel border border-slate-700/70 p-2.5 sm:p-4 overflow-hidden text-slate-100 shadow-lift"
        style={{
          background:
            'radial-gradient(circle at 50% 18%, rgba(14,165,233,0.12) 0%, rgba(10,16,30,0.97) 52%, #050811 100%)',
        }}
      >
        {/* Top Toolbar: Wafer Cell Brush + Live Cycle & Output */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 mb-2.5 pb-2.5 border-b border-slate-700/60">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10.5px] font-mono uppercase tracking-wider text-slate-400 mr-1">晶圆点击画笔</span>
            {BRUSH_OPTIONS.map((opt) => {
              const active = brush === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBrush(opt.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono border transition-all ${
                    active
                      ? 'bg-slate-100 text-slate-950 border-white font-bold shadow-sm'
                      : 'bg-slate-900/70 text-slate-300 border-slate-700/80 hover:border-slate-500'
                  }`}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: opt.color }} />
                  {opt.label}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono text-slate-400">
            <span>周期 #{dynamic.cycleCount}</span>
            <span className="text-sky-300 tabular-nums">累计 {Math.round(dynamic.totalOutputTokens).toLocaleString()} tok</span>
          </div>
        </div>

        {/* All-in-one Interactive PCB Hardware Diagram */}
        <div className="relative z-10 overflow-hidden rounded-2xl border border-slate-800/80 bg-[#060B17]">
          <ChipFactoryBoardSvg
            config={config}
            sim={sim}
            dynamic={dynamic}
            simSpeed={simSpeed}
            brush={brush}
            onCellClick={handleCellClick}
            onApplyDiagnosisPatch={handleApplyDiagnosisPatch}
            onManualRestart={handleManualRestart}
          />
        </div>

        {/* Inline Micro Sparklines: Junction Temp & Throughput */}
        <div className="relative z-10 mt-2.5 pt-2 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-3 px-1">
          <div className="flex items-center gap-2.5">
            <span className="text-[10.5px] font-mono text-slate-400 shrink-0 w-16">结温趋势</span>
            <div className="flex-1 min-w-0">
              <MiniSparkline values={dynamic.historyTemp} min={28} max={110} stroke={tempStrokeColor} />
            </div>
            <span className="text-[10.5px] font-mono font-semibold shrink-0 w-12 text-right tabular-nums" style={{ color: tempStrokeColor }}>
              {sim.tempC.toFixed(1)}°C
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-[10.5px] font-mono text-slate-400 shrink-0 w-16">吞吐趋势</span>
            <div className="flex-1 min-w-0">
              <MiniSparkline values={dynamic.historyTokS} min={0} max={1600} stroke="#38bdf8" />
            </div>
            <span className="text-[10.5px] font-mono font-semibold text-sky-300 shrink-0 w-16 text-right tabular-nums">
              {Math.round(sim.outputTokS)} /s
            </span>
          </div>
        </div>
      </div>

      {/* Real-time Plain-Chinese Diagnosis Bar */}
      <div className={`rounded-card border p-3.5 sm:p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between transition-colors ${diagStyles}`}>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-bold border ${diagBadgeStyles}`}>
              {sim.diagnosis.severity === 'danger' ? (
                <AlertOctagon className="h-3 w-3" />
              ) : sim.diagnosis.severity === 'warn' ? (
                <AlertTriangle className="h-3 w-3" />
              ) : sim.diagnosis.severity === 'info' ? (
                <Info className="h-3 w-3" />
              ) : (
                <CheckCircle2 className="h-3 w-3" />
              )}
              {sim.diagnosis.tag}
            </span>
            <span className="text-[13.5px] sm:text-[14.5px] font-bold text-fg leading-snug">
              {sim.diagnosis.headline}
            </span>
          </div>
          <p className="text-[12.5px] text-fg-muted leading-relaxed">{sim.diagnosis.detail}</p>
        </div>

        {sim.diagnosis.actionLabel && sim.diagnosis.patch && (
          <button
            type="button"
            onClick={handleApplyDiagnosisPatch}
            className="sn-btn-primary h-10 px-4 text-[13px] shrink-0 whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{sim.diagnosis.actionLabel}</span>
          </button>
        )}
      </div>

      {/* Live Visual Principle Explainers (Collapsible, Expanded by Default) */}
      <div className="sn-card overflow-hidden">
        <button
          type="button"
          onClick={() => setShowExplainers((v) => !v)}
          className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-well/60 transition-colors"
          aria-expanded={showExplainers}
        >
          <span className="text-[13px] sm:text-[13.5px] font-bold text-fg leading-snug">
            📖 图文原理实时拆解（调参数时，下面三张原理图会同步动起来！）
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-line-soft bg-well text-[11px] font-mono font-semibold text-fg-muted shrink-0">
            <span>{showExplainers ? '收起图解' : '展开图解'}</span>
            {showExplainers ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </span>
        </button>

        {showExplainers && (
          <div className="border-t border-line-soft p-3 sm:p-4 bg-well/30">
            <ChipFactoryExplainers config={config} sim={sim} onOpenTab={handleOpenExplainerTab} />
          </div>
        )}
      </div>

      {/* 5-Mission Gamified Strip */}
      <div className="sn-card p-3.5 sm:p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[13px] font-bold text-fg">
            <Trophy className="h-4 w-4 text-amber-500" />
            <span>5 关闯关任务 · 先补电源还是先加强散热，看当前状态！</span>
          </div>
          <span className="text-[11px] font-mono text-fg-subtle">
            {clearedCount === FACTORY_MISSIONS.length ? '全部通关！' : '点击任务查看提示'}
          </span>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {FACTORY_MISSIONS.map((m) => {
            const done = Boolean(clearedMissions[m.id]);
            const selected = m.id === selectedMissionId;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMissionId(m.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium border whitespace-nowrap transition-all shrink-0 ${
                  done
                    ? 'border-emerald-500/45 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : selected
                      ? 'border-accent/60 bg-accent/12 text-accent-fg font-semibold'
                      : 'border-line bg-well text-fg-muted hover:text-fg hover:border-line-strong'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <span className="font-mono text-[11px] opacity-75">#{m.step}</span>
                )}
                <span>{m.title}</span>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-line-soft bg-well px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[12.5px]">
          <div className="min-w-0">
            <div className="font-semibold text-fg">
              任务 {currentMission.step}：{currentMission.goal}
            </div>
            <div className="text-[12px] text-fg-muted mt-0.5">{currentMission.hint}</div>
          </div>
          <span
            className={`font-mono text-[11.5px] font-semibold px-2.5 py-1 rounded-full shrink-0 ${
              clearedMissions[currentMission.id]
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-surface-2 text-fg-muted'
            }`}
          >
            {clearedMissions[currentMission.id] ? '已达成 ✓' : currentMission.progressText(sim)}
          </span>
        </div>
      </div>

      {/* Bottom Modular Assembly Console (5 Tabs) */}
      <div ref={consoleRef} className="sn-card overflow-hidden scroll-mt-4">
        {/* Tabs Header */}
        <div className="border-b border-line-soft bg-well/60 px-3 pt-2 flex gap-1 overflow-x-auto scrollbar-none">
          {CONSOLE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-t-xl text-[13px] font-semibold border-b-2 transition-all whitespace-nowrap ${
                  active
                    ? 'border-accent text-fg bg-surface'
                    : 'border-transparent text-fg-muted hover:text-fg hover:bg-surface/50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="p-4 sm:p-5">
          {activeTab === 'compute' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Frequency Dial */}
              <div className="rounded-2xl border border-line-soft bg-well p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[13.5px] font-bold text-fg flex items-center gap-1.5">
                      <Gauge className="h-4 w-4 text-accent-fg" />
                      目标频率拨盘
                    </div>
                    <p className="text-[12px] text-fg-muted mt-0.5">故意拉到 2.7–3.0 GHz 试试，看供电墙与散热墙怎么教你做人！</p>
                  </div>
                  <span className="font-mono text-[20px] font-bold text-accent-fg tabular-nums shrink-0">
                    {config.targetFreqGHz.toFixed(1)}
                    <span className="text-[11px] font-normal text-fg-muted ml-0.5">GHz</span>
                  </span>
                </div>

                <input
                  type="range"
                  min={0.8}
                  max={3.0}
                  step={0.1}
                  value={config.targetFreqGHz}
                  onChange={(e) => setConfig((prev) => ({ ...prev, targetFreqGHz: Number(e.target.value) }))}
                  className="w-full silicon-slider"
                  style={{
                    background: `linear-gradient(to right, rgb(var(--sn-accent)) 0%, rgb(var(--sn-accent)) ${((config.targetFreqGHz - 0.8) / 2.2) * 100}%, rgb(var(--sn-surface-2)) ${((config.targetFreqGHz - 0.8) / 2.2) * 100}%)`,
                  }}
                />
                <div className="flex justify-between text-[11px] font-mono text-fg-subtle">
                  <span>0.8 节能</span>
                  <span className={sim.isPowerLimited ? 'text-amber-600 dark:text-amber-400 font-semibold' : ''}>
                    供电可用 {sim.powerCappedFreqGHz.toFixed(2)} GHz
                  </span>
                  <span className={sim.throttlePct > 0 ? 'text-red-500 font-semibold' : ''}>
                    实际 {sim.effectiveFreqGHz.toFixed(2)} GHz
                  </span>
                </div>
              </div>

              {/* Compute Cells + FP8 + Sparsity */}
              <div className="rounded-2xl border border-line-soft bg-well p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[13.5px] font-bold text-fg">Tensor 算力格部署</div>
                    <div className="text-[12px] text-fg-muted mt-0.5">
                      当前 <strong className="font-mono text-fg">{sim.cells.compute}</strong> 格（空槽 {sim.cells.empty} 格）
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleBatchRemoveCell('compute')}
                      className="h-8 w-8 rounded-full border border-line bg-surface hover:bg-surface-2 flex items-center justify-center text-fg"
                      title="移除 1 个算力格"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBatchAddCell('compute', 2)}
                      className="h-8 px-3 rounded-full bg-accent text-white text-[12px] font-semibold hover:brightness-110 inline-flex items-center gap-1"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      加 2 格
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, fp8Enabled: !prev.fp8Enabled }))}
                    className={`rounded-xl border px-3 py-2.5 text-left transition-all ${
                      config.fp8Enabled
                        ? 'border-sky-500/50 bg-sky-500/12 text-fg'
                        : 'border-line bg-surface text-fg-muted hover:border-line-strong'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[12.5px] font-bold">
                      <span>FP8 低精度加速</span>
                      <span className={`text-[10.5px] font-mono ${config.fp8Enabled ? 'text-sky-600 dark:text-sky-300' : 'text-fg-subtle'}`}>
                        {config.fp8Enabled ? '已开启' : '关闭'}
                      </span>
                    </div>
                    <div className="text-[11px] text-fg-muted mt-0.5">吞吐 ×1.55 · 功耗 -12%</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, sparsityEnabled: !prev.sparsityEnabled }))}
                    className={`rounded-xl border px-3 py-2.5 text-left transition-all ${
                      config.sparsityEnabled
                        ? 'border-emerald-500/50 bg-emerald-500/12 text-fg'
                        : 'border-line bg-surface text-fg-muted hover:border-line-strong'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[12.5px] font-bold">
                      <span>2:4 结构稀疏</span>
                      <span className={`text-[10.5px] font-mono ${config.sparsityEnabled ? 'text-emerald-600 dark:text-emerald-300' : 'text-fg-subtle'}`}>
                        {config.sparsityEnabled ? '已开启' : '关闭'}
                      </span>
                    </div>
                    <div className="text-[11px] text-fg-muted mt-0.5">吞吐 ×1.32 · 功耗 -8%</div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'cooling' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {COOLING_TIERS.map((tier) => {
                  const active = config.coolingId === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, coolingId: tier.id }))}
                      className={`rounded-2xl border p-3 text-left transition-all flex flex-col justify-between ${
                        active
                          ? 'border-cyan-500/70 bg-cyan-500/12 ring-1 ring-cyan-500/30 shadow-sm'
                          : 'border-line-soft bg-well hover:border-line-strong'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[13px] font-bold text-fg">{tier.shortName}</span>
                          {tier.type === 'air' ? (
                            <Fan className="h-3.5 w-3.5 text-cyan-500" />
                          ) : (
                            <Droplets className="h-3.5 w-3.5 text-violet-500" />
                          )}
                        </div>
                        <div className="mt-1 font-mono text-[11.5px] font-bold text-emerald-600 dark:text-emerald-400">
                          {tier.deltaW} 散热能力
                        </div>
                        <p className="mt-1 text-[11px] text-fg-muted leading-snug">{tier.desc}</p>
                      </div>
                      <div className="mt-2 pt-1.5 border-t border-line-soft font-mono text-[10.5px] text-fg-subtle">
                        Rth = {tier.rth.toFixed(3)} °C/W
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-line-soft bg-well px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <div className="text-[12.5px] text-fg-muted">
                  片上导热冷板格：当前 <strong className="font-mono text-fg">{sim.cells.thermal}</strong> 格（每格额外削减热阻 0.0042 °C/W 并抑制局部热点）
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleBatchRemoveCell('thermal')}
                    className="h-8 px-3 rounded-full border border-line bg-surface text-[12px] font-medium text-fg hover:bg-surface-2"
                  >
                    减 1 格
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBatchAddCell('thermal', 2)}
                    className="h-8 px-3 rounded-full bg-violet-600 text-white text-[12px] font-semibold hover:brightness-110"
                  >
                    + 加 2 导热格
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'power' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {PSU_TIERS.map((p) => {
                  const active = config.psuLimitW === p.watts;
                  return (
                    <button
                      key={p.watts}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, psuLimitW: p.watts }))}
                      className={`rounded-2xl border p-3 text-left transition-all ${
                        active
                          ? 'border-amber-500/75 bg-amber-500/12 ring-1 ring-amber-500/30'
                          : 'border-line-soft bg-well hover:border-line-strong'
                      }`}
                    >
                      <div className="font-mono text-[16px] font-bold text-fg">{p.watts}W</div>
                      <div className="text-[11.5px] font-semibold text-amber-600 dark:text-amber-400 mt-0.5">{p.label.split(' ')[1]}</div>
                      <p className="text-[11px] text-fg-muted mt-1 leading-snug">{p.desc}</p>
                    </button>
                  );
                })}
              </div>

              {/* Undervolt Optimizer */}
              <div className="rounded-2xl border border-line-soft bg-well p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[13.5px] font-bold text-fg flex items-center gap-1.5">
                      <Zap className="h-4 w-4 text-amber-500" />
                      欠压优化（Undervolt）· 体验 <span className="font-mono">P = α·C·V²·f</span>
                    </div>
                    <p className="text-[12px] text-fg-muted mt-0.5">
                      电压是平方项！稍微降低电压就能大幅省电降温，却不牺牲目标频率。
                    </p>
                  </div>
                  <div className="text-right font-mono shrink-0">
                    <div className="text-[17px] font-bold text-fg">{sim.voltageV.toFixed(2)}V</div>
                    <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
                      {vSavingsPct >= 0 ? `动态功耗省 ${vSavingsPct}%` : `加压多耗 ${Math.abs(vSavingsPct)}%`}
                    </div>
                  </div>
                </div>

                <input
                  type="range"
                  min={-140}
                  max={40}
                  step={10}
                  value={config.undervoltMv}
                  onChange={(e) => setConfig((prev) => ({ ...prev, undervoltMv: Number(e.target.value) }))}
                  className="w-full silicon-slider"
                  style={{
                    background: `linear-gradient(to right, #10b981 0%, #10b981 ${((config.undervoltMv + 140) / 180) * 100}%, rgb(var(--sn-surface-2)) ${((config.undervoltMv + 140) / 180) * 100}%)`,
                  }}
                />
                <div className="flex justify-between text-[11px] font-mono text-fg-subtle">
                  <span>-140mV 极限省电</span>
                  <span>0mV 默认 ({sim.node.vNominal.toFixed(2)}V)</span>
                  <span>+40mV 超压发热</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ingress' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-line-soft bg-well p-4 space-y-4">
                <div>
                  <div className="flex items-center justify-between text-[13px] font-semibold text-fg mb-1.5">
                    <span>用户请求速率 REQ/s</span>
                    <span className="font-mono text-accent-fg">{config.reqRate} REQ/s</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={80}
                    step={1}
                    value={config.reqRate}
                    onChange={(e) => setConfig((prev) => ({ ...prev, reqRate: Number(e.target.value) }))}
                    className="w-full silicon-slider"
                    style={{
                      background: `linear-gradient(to right, rgb(var(--sn-accent)) 0%, rgb(var(--sn-accent)) ${((config.reqRate - 4) / 76) * 100}%, rgb(var(--sn-surface-2)) ${((config.reqRate - 4) / 76) * 100}%)`,
                    }}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[13px] font-semibold text-fg mb-1.5">
                    <span>每请求输出 Token 数（1 req → N tok）</span>
                    <span className="font-mono text-emerald-600 dark:text-emerald-400">{config.tokPerReq} tok</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={48}
                    step={1}
                    value={config.tokPerReq}
                    onChange={(e) => setConfig((prev) => ({ ...prev, tokPerReq: Number(e.target.value) }))}
                    className="w-full silicon-slider"
                    style={{
                      background: `linear-gradient(to right, #10b981 0%, #10b981 ${((config.tokPerReq - 4) / 44) * 100}%, rgb(var(--sn-surface-2)) ${((config.tokPerReq - 4) / 44) * 100}%)`,
                    }}
                  />
                </div>

                <div className="text-[12px] font-mono text-fg-muted pt-1 border-t border-line-soft flex justify-between">
                  <span>总流入压力：{sim.ingressTokS} tok/s</span>
                  <span>当前消化：{Math.round(sim.outputTokS)} tok/s</span>
                </div>
              </div>

              <div className="rounded-2xl border border-line-soft bg-well p-4 space-y-3">
                <div className="text-[13px] font-bold text-fg">分流器档位与 KV 缓存扩容</div>
                <div className="grid grid-cols-3 gap-2">
                  {DISPATCHER_TIERS.map((d) => {
                    const active = config.dispatcherTier === d.tier;
                    return (
                      <button
                        key={d.tier}
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, dispatcherTier: d.tier }))}
                        className={`rounded-xl border p-2.5 text-left transition-all ${
                          active
                            ? 'border-emerald-500/70 bg-emerald-500/12'
                            : 'border-line bg-surface hover:border-line-strong'
                        }`}
                      >
                        <div className="text-[11.5px] font-bold text-fg leading-snug">{d.name}</div>
                        <div className="font-mono text-[10.5px] text-emerald-600 dark:text-emerald-400 mt-1">
                          效率 {Math.round(d.eff * 100)}%
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-line-soft">
                  <div className="text-[12px] text-fg-muted">
                    片上 SRAM 缓存：<strong className="font-mono text-fg">{sim.cells.sram}</strong> 格 · 队列 {sim.queueCapacity} tok
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleBatchRemoveCell('sram')}
                      className="h-8 px-2.5 rounded-full border border-line bg-surface text-[11.5px] text-fg hover:bg-surface-2"
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBatchAddCell('sram', 2)}
                      className="h-8 px-3 rounded-full bg-emerald-600 text-white text-[11.5px] font-semibold hover:brightness-110"
                    >
                      +2 缓存格
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'node_preset' && (
            <div className="space-y-4">
              {/* Process Nodes */}
              <div>
                <div className="text-[12px] font-mono uppercase tracking-wider text-fg-subtle mb-2">选择芯片制程工艺</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {PROCESS_NODE_LIST.map((node) => {
                    const active = config.node === node.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, node: node.id }))}
                        className={`rounded-2xl border p-3.5 text-left transition-all ${
                          active
                            ? 'border-accent bg-accent/10 ring-1 ring-accent/30'
                            : 'border-line-soft bg-well hover:border-line-strong'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[16px] font-bold text-fg">{node.label}</span>
                          <span className="text-[11px] font-mono text-fg-muted">
                            标称 {node.vNominal.toFixed(2)}V
                          </span>
                        </div>
                        <p className="text-[11.5px] text-fg-muted mt-1 leading-snug">{node.desc}</p>
                        <div className="mt-2 pt-1.5 border-t border-line-soft flex items-center justify-between text-[10.5px] font-mono">
                          <span className="text-emerald-600 dark:text-emerald-400">密度 ×{node.densityBonus}</span>
                          <span className="text-sky-600 dark:text-sky-400">功耗 ×{node.powerScale}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scenario Presets */}
              <div>
                <div className="text-[12px] font-mono uppercase tracking-wider text-fg-subtle mb-2">一键故障 / 标杆场景预设</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {FACTORY_PRESETS.map((p) => {
                    const active = activePresetId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => loadPreset(p.id)}
                        className={`rounded-2xl border p-3 text-left transition-all flex flex-col justify-between ${
                          active
                            ? 'border-fg/40 bg-raised shadow-sm'
                            : 'border-line-soft bg-well hover:border-line-strong'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="text-[12.5px] font-bold text-fg">{p.shortName}</span>
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-surface-2 text-fg-muted">
                              {p.badge}
                            </span>
                          </div>
                          <p className="text-[11px] text-fg-muted leading-snug">{p.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Deep-Dive Bridge to Lab 9 */}
        <div className="border-t border-line-soft bg-well/50 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-[12px] text-fg-muted">
          <div className="flex items-center gap-2">
            <Sliders className="h-3.5 w-3.5 text-accent-fg shrink-0" />
            <span>想拆开看 DVFS 降频公式 <span className="font-mono text-fg">P = α·C·V²·f</span> 和热阻 <span className="font-mono text-fg">Tj = Ta + P·Rth</span>？</span>
          </div>
          {onOpenLab && (
            <button
              type="button"
              onClick={() => onOpenLab('lab9', { mode: 'os_dvfs', subPreset: 'dvfs_thermal' })}
              className="inline-flex items-center gap-1.5 font-semibold text-accent-fg hover:underline whitespace-nowrap shrink-0"
            >
              <span>前往 Lab 9 深入算账</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
