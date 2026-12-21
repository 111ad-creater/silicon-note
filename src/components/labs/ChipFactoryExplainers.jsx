import React from 'react';
import { Zap, Thermometer, Compass, ArrowRight } from 'lucide-react';
import { THROTTLE_START_C, SHUTDOWN_C } from '../../data/chipFactoryEngine';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function PowerWallDiagram({ sim }) {
  const fillPct = clamp(sim.powerUtilPct / 100, 0.05, 1);
  const tankH = 74;
  const waterH = Math.round(tankH * fillPct);
  const waterY = 26 + (tankH - waterH);

  // Valve gate gap narrows visibly when power limited
  const gateOpenHalf = sim.isPowerLimited ? 5.5 : 15;
  const turbSpeed = sim.isShutdown ? 0 : Math.max(0.35, 2.8 / Math.max(0.4, sim.effectiveFreqGHz));

  const maxFreqScale = 3.0;
  const targetBarW = Math.round((clamp(sim.targetFreqGHz, 0, maxFreqScale) / maxFreqScale) * 208);
  const availBarW = Math.round((clamp(sim.powerCappedFreqGHz, 0, maxFreqScale) / maxFreqScale) * 208);
  const actualBarW = Math.round((clamp(sim.effectiveFreqGHz, 0, maxFreqScale) / maxFreqScale) * 208);

  return (
    <svg viewBox="0 0 360 180" className="w-full h-[180px] rounded-xl border border-slate-700/80 bg-[#060B17]">
      {/* Subtle blueprint grid */}
      <defs>
        <pattern id="cfe-grid-p" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.6" strokeOpacity="0.6" />
        </pattern>
      </defs>
      <rect width="360" height="180" fill="url(#cfe-grid-p)" />

      {/* Left: Power Water Tank */}
      <rect x="20" y="26" width="76" height={tankH} rx="8" fill="#0b1526" stroke={sim.isPowerLimited ? '#f59e0b' : '#38bdf8'} strokeWidth="1.5" />
      <rect
        x="23"
        y={waterY}
        width="70"
        height={Math.max(4, waterH - 3)}
        rx="5"
        fill={sim.isPowerLimited ? '#f59e0b' : '#0ea5e9'}
        fillOpacity="0.72"
      />
      <text x="58" y="19" textAnchor="middle" fontSize="9.5" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#cbd5e1">
        {`电源 ${sim.psuLimitW}W`}
      </text>
      <text x="58" y="61" textAnchor="middle" fontSize="13" fontWeight="800" fontFamily="ui-monospace, monospace" fill="#ffffff">
        {`${Math.round(sim.actualPowerW)}W`}
      </text>
      <text x="58" y="76" textAnchor="middle" fontSize="9" fontFamily="ui-monospace, monospace" fill="#e2e8f0">
        {`${Math.round(sim.powerUtilPct)}%`}
      </text>

      {/* Conduit Tank → Valve → Turbine */}
      <line x1="96" y1="63" x2="262" y2="63" stroke="#1e293b" strokeWidth="26" />
      <line
        x1="96"
        y1="63"
        x2="262"
        y2="63"
        stroke={sim.isPowerLimited ? '#f59e0b' : '#10b981'}
        strokeWidth={sim.isPowerLimited ? 6 : 12}
        strokeOpacity="0.45"
      />
      {!sim.isShutdown && (
        <line
          className="cfe-dash"
          x1="96"
          y1="63"
          x2="262"
          y2="63"
          stroke={sim.isPowerLimited ? '#fde68a' : '#6ee7b7'}
          strokeWidth="2.5"
          strokeDasharray="7 8"
          style={{ animationDuration: `${Math.max(0.5, 1.5 - sim.powerUtilPct * 0.008).toFixed(2)}s` }}
        />
      )}

      {/* Center: Dynamic Limiter Valve */}
      <g transform="translate(178, 63)">
        <rect
          x="-22"
          y="-31"
          width="44"
          height="62"
          rx="7"
          fill="#0b1526"
          stroke={sim.isPowerLimited ? '#fb923c' : '#10b981'}
          strokeWidth="1.6"
        />
        {/* Top shutter */}
        <rect
          x="-15"
          y="-26"
          width="30"
          height={26 - gateOpenHalf}
          rx="2"
          fill={sim.isPowerLimited ? '#f97316' : '#334155'}
        />
        {/* Bottom shutter */}
        <rect
          x="-15"
          y={gateOpenHalf}
          width="30"
          height={26 - gateOpenHalf}
          rx="2"
          fill={sim.isPowerLimited ? '#f97316' : '#334155'}
        />
        <text
          x="0"
          y="-36"
          textAnchor="middle"
          fontSize="9.5"
          fontWeight="800"
          fill={sim.isPowerLimited ? '#fdba74' : '#6ee7b7'}
        >
          {sim.isPowerLimited ? `压频 -${sim.powerCapPct}%` : '阀门全开'}
        </text>
      </g>

      {/* Right: Frequency Turbine */}
      <g transform="translate(300, 63)">
        <circle r="33" fill="#0b1526" stroke={sim.isPowerLimited ? '#f59e0b' : '#38bdf8'} strokeWidth="1.8" />
        <g
          className={!sim.isShutdown ? 'cfe-spin' : ''}
          style={{
            transformOrigin: '0px 0px',
            animationDuration: `${turbSpeed.toFixed(2)}s`,
          }}
        >
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <path
              key={deg}
              transform={`rotate(${deg})`}
              d="M 0,-5 L 8,-24 L -3,-26 Z"
              fill={sim.isShutdown ? '#475569' : sim.isPowerLimited ? '#fbbf24' : '#38bdf8'}
              fillOpacity="0.88"
            />
          ))}
        </g>
        <circle r="11" fill="#060B17" stroke="#94a3b8" strokeWidth="1.2" />
        <text x="0" y="3.5" textAnchor="middle" fontSize="8.5" fontWeight="800" fontFamily="ui-monospace, monospace" fill="#ffffff">
          GHz
        </text>
        <text x="0" y="-39" textAnchor="middle" fontSize="9.5" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#7dd3fc">
          {`${sim.effectiveFreqGHz.toFixed(2)} GHz`}
        </text>
      </g>

      {/* Bottom: 3-Layer Frequency Ruler */}
      <g transform="translate(20, 114)" fontFamily="ui-monospace, monospace" fontSize="9.2">
        <text x="0" y="10" fill="#94a3b8">目标</text>
        <rect x="64" y="2" width="208" height="9" rx="4.5" fill="#1e293b" />
        <rect x="64" y="2" width={targetBarW} height="9" rx="4.5" fill="#94a3b8" />
        <text x="320" y="10" textAnchor="end" fill="#e2e8f0" fontWeight="700">{`${sim.targetFreqGHz.toFixed(2)}G`}</text>

        <text x="0" y="29" fill={sim.isPowerLimited ? '#fbbf24' : '#94a3b8'}>供电可用</text>
        <rect x="64" y="21" width="208" height="9" rx="4.5" fill="#1e293b" />
        <rect x="64" y="21" width={availBarW} height="9" rx="4.5" fill={sim.isPowerLimited ? '#f59e0b' : '#10b981'} />
        <text x="320" y="29" textAnchor="end" fill={sim.isPowerLimited ? '#fcd34d' : '#6ee7b7'} fontWeight="700">{`${sim.powerCappedFreqGHz.toFixed(2)}G`}</text>

        <text x="0" y="48" fill="#38bdf8">实际频率</text>
        <rect x="64" y="40" width="208" height="9" rx="4.5" fill="#1e293b" />
        <rect
          x="64"
          y="40"
          width={actualBarW}
          height="9"
          rx="4.5"
          fill={sim.isShutdown ? '#ef4444' : sim.throttlePct > 0 ? '#f97316' : '#38bdf8'}
        />
        <text x="320" y="48" textAnchor="end" fill="#7dd3fc" fontWeight="800">{`${sim.effectiveFreqGHz.toFixed(2)}G`}</text>
      </g>
    </svg>
  );
}

function ThermalCrossSectionDiagram({ sim }) {
  const isHot = sim.tempC >= THROTTLE_START_C;
  const isLiquid = sim.cooling.type === 'liquid' || sim.cooling.type === 'immersion';
  const dieColor = sim.isShutdown ? '#ef4444' : isHot ? '#f97316' : sim.tempC >= 65 ? '#f59e0b' : '#10b981';

  const heatArrowCount = sim.isShutdown ? 1 : sim.actualPowerW >= 520 ? 5 : sim.actualPowerW >= 320 ? 4 : 3;
  const heatXs = [58, 96, 134, 172, 210].slice(0, heatArrowCount);

  return (
    <svg viewBox="0 0 360 180" className="w-full h-[180px] rounded-xl border border-slate-700/80 bg-[#060B17]">
      <defs>
        <pattern id="cfe-grid-t" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.6" strokeOpacity="0.6" />
        </pattern>
      </defs>
      <rect width="360" height="180" fill="url(#cfe-grid-t)" />

      {/* Top Cooling Layer: Fins or Liquid Micro-Channel */}
      <g>
        {isLiquid ? (
          <g>
            <rect x="34" y="28" width="200" height="36" rx="6" fill="#082f49" stroke="#22d3ee" strokeWidth="1.4" />
            {[46, 86, 126, 166, 206].map((lx) => (
              <rect key={lx} x={lx} y="34" width="14" height="24" rx="3" fill="#0369a1" stroke="#67e8f9" strokeWidth="0.8" />
            ))}
          </g>
        ) : (
          <g>
            <rect x="34" y="54" width="200" height="10" rx="2" fill="#475569" />
            {Array.from({ length: 12 }).map((_, i) => (
              <rect key={i} x={38 + i * 16.5} y="24" width="8" height="31" rx="2" fill="#64748b" stroke="#94a3b8" strokeWidth="0.6" />
            ))}
          </g>
        )}
        {/* Sweeping cool airflow/coolant arrows */}
        {!sim.isShutdown && (
          <path
            className="cfe-dash"
            d="M 18,43 H 246"
            stroke="#67e8f9"
            strokeWidth="2.8"
            strokeDasharray="10 9"
          />
        )}
        <text x="134" y="18" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#67e8f9">
          {`${sim.cooling.shortName} · 带走 ${Math.round(sim.heatRemovedW)}W`}
        </text>
      </g>

      {/* Thermal Interface + Cold-Plate Pads */}
      <rect x="34" y="68" width="200" height="14" rx="3" fill="#2e1065" stroke="#a78bfa" strokeWidth="1" />
      <text x="134" y="78" textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#ddd6fe">
        {`导热硅脂 + 冷板格 ×${sim.cells.thermal}`}
      </text>

      {/* Middle Layer: Silicon Die */}
      <rect
        x="38"
        y="88"
        width="192"
        height="34"
        rx="5"
        fill={dieColor}
        fillOpacity="0.32"
        stroke={dieColor}
        strokeWidth="1.8"
      />
      <text x="134" y="109" textAnchor="middle" fontSize="11" fontWeight="800" fontFamily="ui-monospace, monospace" fill="#f8fafc">
        {`硅晶圆 Die · ${sim.tempC.toFixed(1)}°C`}
      </text>

      {/* Rising heat arrows from Die into Cooling */}
      {heatXs.map((hx, i) => (
        <g key={hx} className={!sim.isShutdown ? 'cfe-rise' : ''} style={{ animationDelay: `${i * 0.2}s` }}>
          <line x1={hx} y1="88" x2={hx} y2="62" stroke="#fb923c" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points={`${hx},56 ${hx - 4},64 ${hx + 4},64`} fill="#fb923c" />
        </g>
      ))}

      {/* Bottom Layer: PCB Substrate + Solder Balls */}
      <g fill="#ca8a04">
        {[50, 74, 98, 122, 146, 170, 194, 218].map((bx) => (
          <circle key={bx} cx={bx} cy="126.5" r="3.2" />
        ))}
      </g>
      <rect x="24" y="131" width="220" height="28" rx="5" fill="#0f2922" stroke="#10b981" strokeOpacity="0.55" strokeWidth="1.2" />
      <text x="134" y="149" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#a7f3d0">
        {`PCB 基板 · 产热 ${Math.round(sim.actualPowerW)}W`}
      </text>

      {/* Right Side: 85°C Throttle Gate & 105°C Shutdown Breaker */}
      <g transform="translate(260, 26)">
        {/* 85°C Gate */}
        <rect
          x="0"
          y="46"
          width="84"
          height="46"
          rx="8"
          fill={isHot || sim.isShutdown ? '#431407' : '#0b1526'}
          stroke={isHot || sim.isShutdown ? '#fb923c' : '#334155'}
          strokeWidth="1.5"
        />
        <text x="42" y="63" textAnchor="middle" fontSize="9.5" fontWeight="800" fontFamily="ui-monospace, monospace" fill={isHot || sim.isShutdown ? '#fdba74' : '#94a3b8'}>
          85°C 降频闸
        </text>
        {/* Gate lever visual */}
        <circle cx="24" cy="79" r="3" fill={isHot || sim.isShutdown ? '#fb923c' : '#475569'} />
        <line
          x1="24"
          y1="79"
          x2={isHot || sim.isShutdown ? '56' : '60'}
          y2={isHot || sim.isShutdown ? '71' : '79'}
          stroke={isHot || sim.isShutdown ? '#fb923c' : '#10b981'}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx="60" cy="79" r="3" fill={isHot || sim.isShutdown ? '#fb923c' : '#10b981'} />

        {/* 105°C Shutdown Breaker */}
        <rect
          x="0"
          y="-4"
          width="84"
          height="42"
          rx="8"
          fill={sim.isShutdown ? '#450a0a' : '#0b1526'}
          stroke={sim.isShutdown ? '#ef4444' : '#334155'}
          strokeWidth="1.5"
        />
        <text x="42" y="13" textAnchor="middle" fontSize="9.5" fontWeight="800" fontFamily="ui-monospace, monospace" fill={sim.isShutdown ? '#fca5a5' : '#94a3b8'}>
          105°C 熔断
        </text>
        <circle cx="24" cy="27" r="3" fill={sim.isShutdown ? '#ef4444' : '#475569'} />
        <line
          x1="24"
          y1="27"
          x2={sim.isShutdown ? '53' : '60'}
          y2={sim.isShutdown ? '19' : '27'}
          stroke={sim.isShutdown ? '#ef4444' : '#10b981'}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx="60" cy="27" r="3" fill={sim.isShutdown ? '#ef4444' : '#10b981'} />

        {/* Heat trend summary */}
        <text x="42" y="114" textAnchor="middle" fontSize="9.2" fontWeight="700" fill={sim.netHeatW > 8 ? '#fca5a5' : sim.netHeatW < -8 ? '#6ee7b7' : '#cbd5e1'}>
          {sim.netHeatW > 8 ? '积热升温中 ▲' : sim.netHeatW < -8 ? '散热降温中 ▼' : '热流平衡 ●'}
        </text>
        <text x="42" y="129" textAnchor="middle" fontSize="8.8" fontFamily="ui-monospace, monospace" fill="#94a3b8">
          {`${SHUTDOWN_C}°C 硬保护`}
        </text>
      </g>
    </svg>
  );
}

function getActiveStepKey(sim) {
  if (sim.isShutdown || sim.throttlePct > 0 || sim.tempC >= THROTTLE_START_C - 1) return 'thermal';
  if (sim.isPowerLimited) return 'power';
  if (sim.isBackpressure) return 'queue';
  return 'ok';
}

function DecisionCompassDiagram({ sim }) {
  const activeKey = getActiveStepKey(sim);
  const rows = [
    {
      key: 'thermal',
      cond: '① 结温 ≥ 85°C?',
      action: '先加强散热 / 降压',
      accent: '#f97316',
      fill: '#431407',
      text: '#fed7aa',
    },
    {
      key: 'power',
      cond: '② 供电吃满压频?',
      action: '先补电源 PSU',
      accent: '#fbbf24',
      fill: '#451a03',
      text: '#fef08a',
    },
    {
      key: 'queue',
      cond: '③ KV 队列爆仓?',
      action: '加核心 / 开 FP8',
      accent: '#38bdf8',
      fill: '#0c4a6e',
      text: '#e0f2fe',
    },
    {
      key: 'ok',
      cond: '④ 全绿零瓶颈',
      action: '提入口 / 享 3nm',
      accent: '#10b981',
      fill: '#064e3b',
      text: '#d1fae5',
    },
  ];

  return (
    <svg viewBox="0 0 360 180" className="w-full h-[180px] rounded-xl border border-slate-700/80 bg-[#060B17]">
      <defs>
        <pattern id="cfe-grid-d" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.6" strokeOpacity="0.6" />
        </pattern>
      </defs>
      <rect width="360" height="180" fill="url(#cfe-grid-d)" />

      {rows.map((row, idx) => {
        const y = 16 + idx * 39;
        const isActive = row.key === activeKey;
        const passed = rows.findIndex((r) => r.key === activeKey) > idx;

        return (
          <g key={row.key}>
            {/* Vertical "No / 否" line connecting down to next node */}
            {idx < rows.length - 1 && (
              <>
                <line
                  x1="78"
                  y1={y + 28}
                  x2="78"
                  y2={y + 39}
                  stroke={passed ? '#64748b' : '#1e293b'}
                  strokeWidth="2"
                />
                <text x="84" y={y + 36.5} fontSize="7.5" fill={passed ? '#94a3b8' : '#475569'}>
                  否
                </text>
              </>
            )}

            {/* Condition Node */}
            <rect
              x="16"
              y={y}
              width="124"
              height="28"
              rx="7"
              fill={isActive ? row.fill : '#0b1526'}
              stroke={isActive ? row.accent : passed ? '#475569' : '#1e293b'}
              strokeWidth={isActive ? 2 : 1}
            />
            <text
              x="78"
              y={y + 17.5}
              textAnchor="middle"
              fontSize="10"
              fontWeight={isActive ? '800' : '600'}
              fill={isActive ? row.text : passed ? '#94a3b8' : '#64748b'}
            >
              {row.cond}
            </text>

            {/* Horizontal "Yes / 是" arrow */}
            <line
              x1="140"
              y1={y + 14}
              x2="168"
              y2={y + 14}
              stroke={isActive ? row.accent : '#334155'}
              strokeWidth={isActive ? 2.4 : 1.2}
            />
            <polygon
              points={`172,${y + 14} 165,${y + 10} 165,${y + 18}`}
              fill={isActive ? row.accent : '#334155'}
            />
            <text
              x="154"
              y={y + 10}
              textAnchor="middle"
              fontSize="7.5"
              fontWeight="700"
              fill={isActive ? row.accent : '#475569'}
            >
              {idx < 3 ? '是' : '✓'}
            </text>

            {/* Action Target Box */}
            <rect
              x="176"
              y={y}
              width="170"
              height="28"
              rx="7"
              fill={isActive ? row.fill : '#091220'}
              stroke={isActive ? row.accent : '#1e293b'}
              strokeWidth={isActive ? 2 : 1}
            />
            <text
              x={isActive ? 235 : 261}
              y={y + 17.5}
              textAnchor="middle"
              fontSize={isActive ? '9.3' : '10'}
              fontWeight={isActive ? '800' : '600'}
              fill={isActive ? '#ffffff' : '#64748b'}
            >
              {row.action}
            </text>

            {/* Live "当前在这里" Beacon Tag */}
            {isActive && (
              <g transform={`translate(317, ${y + 14})`}>
                <rect x="-24" y="-8.5" width="48" height="17" rx="8.5" fill={row.accent} />
                <text x="0" y="3.2" textAnchor="middle" fontSize="7.8" fontWeight="800" fill="#060B17">
                  当前在这
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export default function ChipFactoryExplainers({ config, sim, onOpenTab }) {
  const activeKey = getActiveStepKey(sim);
  const nextTabMap = {
    thermal: 'cooling',
    power: 'power',
    queue: 'compute',
    ok: 'ingress',
  };
  const compassTab = nextTabMap[activeKey] || 'cooling';
  const compassBtnText = {
    thermal: '去散热面板降温',
    power: '去电源面板补电',
    queue: '去算力面板扩容',
    ok: '去入口面板冲分',
  }[activeKey];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
      <style>{`
        @keyframes cfe-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes cfe-dash {
          from { stroke-dashoffset: 38; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes cfe-rise {
          0% { transform: translateY(4px); opacity: 0.25; }
          50% { opacity: 1; }
          100% { transform: translateY(-6px); opacity: 0.2; }
        }
        .cfe-spin {
          animation: cfe-spin 1.6s linear infinite;
        }
        .cfe-dash {
          animation: cfe-dash 1.1s linear infinite;
        }
        .cfe-rise {
          animation: cfe-rise 1.15s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .cfe-spin, .cfe-dash, .cfe-rise {
            animation: none !important;
          }
        }
      `}</style>

      {/* Card 1: Power Wall */}
      <div className="sn-card p-3.5 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 text-[13px] font-bold text-fg">
              <Zap className="h-4 w-4 text-amber-500" />
              <span>图解 1 · 供电墙与限流阀</span>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10.5px] font-mono font-bold border ${
                sim.isPowerLimited
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35'
                  : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35'
              }`}
            >
              {sim.isPowerLimited ? `压频 -${sim.powerCapPct}%` : '未撞墙'}
            </span>
          </div>
          <PowerWallDiagram sim={sim} />
          <p className="mt-2.5 text-[12.5px] text-fg-muted leading-relaxed">
            就像家里总电闸不够大，狂踩油门（拉高目标频率 {sim.targetFreqGHz.toFixed(1)}GHz）也会被<strong className="text-fg font-semibold">供电限流阀</strong>硬生生按住。
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenTab && onOpenTab('power')}
          className="w-full inline-flex items-center justify-center gap-1.5 h-8 rounded-xl border border-line bg-well text-[12px] font-semibold text-fg hover:border-amber-500/50 hover:bg-amber-500/10 transition-colors"
        >
          <span>去电源面板调 PSU / 欠压</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Card 2: Thermal Cross-section */}
      <div className="sn-card p-3.5 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 text-[13px] font-bold text-fg">
              <Thermometer className="h-4 w-4 text-orange-500" />
              <span>图解 2 · 散热剖面与熔断</span>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10.5px] font-mono font-bold border ${
                sim.isShutdown
                  ? 'bg-red-500/20 text-red-700 dark:text-red-300 border-red-500/40'
                  : sim.throttlePct > 0
                    ? 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/35'
                    : 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35'
              }`}
            >
              {sim.isShutdown ? '105° 停机' : sim.throttlePct > 0 ? `降频 -${sim.throttlePct}%` : `${sim.tempC.toFixed(0)}°C`}
            </span>
          </div>
          <ThermalCrossSectionDiagram sim={sim} />
          <p className="mt-2.5 text-[12.5px] text-fg-muted leading-relaxed">
            产热大于带走速度就会越攒越烫：<strong className="text-fg font-semibold">85°C 降频闸</strong>保命减速，<strong className="text-fg font-semibold">105°C 熔断开关</strong>直接拉闸停机。
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenTab && onOpenTab('cooling')}
          className="w-full inline-flex items-center justify-center gap-1.5 h-8 rounded-xl border border-line bg-well text-[12px] font-semibold text-fg hover:border-sky-500/50 hover:bg-sky-500/10 transition-colors"
        >
          <span>去散热面板升级风冷 / 液冷</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Card 3: Live Diagnosis Decision Compass */}
      <div className="sn-card p-3.5 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 text-[13px] font-bold text-fg">
              <Compass className="h-4 w-4 text-emerald-500" />
              <span>图解 3 · 先补电还是先散热？</span>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10.5px] font-mono font-bold border border-line bg-well text-fg-muted">
              {`${config.node.toUpperCase()} 实时`}
            </span>
          </div>
          <DecisionCompassDiagram sim={sim} />
          <p className="mt-2.5 text-[12.5px] text-fg-muted leading-relaxed">
            按图中亮灯顺序排障：<strong className="text-fg font-semibold">先压温度，再解供电，后扩队列</strong>，再喂满入口就能冲出高 TOK/S！
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenTab && onOpenTab(compassTab)}
          className="w-full inline-flex items-center justify-center gap-1.5 h-8 rounded-xl border border-line bg-well text-[12px] font-semibold text-fg hover:border-emerald-500/50 hover:bg-emerald-500/10 transition-colors"
        >
          <span>{compassBtnText}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
