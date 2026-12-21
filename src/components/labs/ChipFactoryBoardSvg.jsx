import React, { useEffect, useState } from 'react';
import { AlertOctagon, Droplets, Flame, RotateCcw } from 'lucide-react';
import {
  AMBIENT_TEMP_C,
  THROTTLE_START_C,
  SHUTDOWN_C,
  DIE_CELL_COUNT,
  CELL_TYPES,
} from '../../data/chipFactoryEngine';

const BRUSH_LABELS = {
  cycle: '轮换点击',
  compute: '算力格',
  sram: '缓存格',
  thermal: '导热格',
  empty: '清空槽',
};

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    if (mq.addEventListener) {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);
  return reduced;
}

function getTempColor(tempC, isShutdown) {
  if (isShutdown) return { main: '#ef4444', soft: '#fca5a5', glow: '#ef4444', bg: '#450a0a', label: '过热停机' };
  if (tempC >= THROTTLE_START_C) return { main: '#f97316', soft: '#fdba74', glow: '#ef4444', bg: '#431407', label: '过热降频' };
  if (tempC >= 65) return { main: '#f59e0b', soft: '#fcd34d', glow: '#f59e0b', bg: '#451a03', label: '温热负载' };
  return { main: '#10b981', soft: '#6ee7b7', glow: '#38bdf8', bg: '#052e2b', label: '清凉稳态' };
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function DieCellSvg({ x, y, size, cellType, dieLabel, offset, dieTempC, isShutdown, isAnimated, onClick }) {
  const meta = CELL_TYPES[cellType] || CELL_TYPES.empty;
  const isCompute = cellType === 'compute';
  const isSram = cellType === 'sram';
  const isThermal = cellType === 'thermal';
  const isHot = isCompute && !isShutdown && dieTempC >= THROTTLE_START_C;

  const frameStroke = isCompute
    ? isShutdown
      ? '#b91c1c'
      : isHot
        ? '#fb923c'
        : '#38bdf8'
    : isSram
      ? '#34d399'
      : isThermal
        ? '#a78bfa'
        : '#334155';

  const frameFill = isCompute
    ? isShutdown
      ? '#2b0d12'
      : isHot
        ? '#45170b'
        : '#08253a'
    : isSram
      ? '#062c22'
      : isThermal
        ? '#1d1638'
        : '#0a1120';

  const pinColor = isCompute
    ? isHot
      ? '#fdba74'
      : isShutdown
        ? '#991b1b'
        : '#7dd3fc'
    : isSram
      ? '#6ee7b7'
      : isThermal
        ? '#c4b5fd'
        : '#475569';

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  const labelShort = isCompute ? 'CORE' : isSram ? 'SRAM' : isThermal ? 'COLD' : '+';
  const mid = size / 2;

  return (
    <g
      className="cfb-cell"
      transform={`translate(${x}, ${y})`}
      role="button"
      tabIndex={0}
      aria-label={`${dieLabel} 槽位 ${offset + 1}：${meta.label}，点击切换`}
      onClick={onClick}
      onKeyDown={handleKeyDown}
    >
      <title>{`${dieLabel} 槽位 #${offset + 1}：${meta.label}（${meta.desc}）`}</title>

      {/* Outer micro pins for occupied silicon blocks */}
      {cellType !== 'empty' && (
        <g fill={pinColor} opacity={isShutdown ? 0.45 : 0.72}>
          <rect x="8" y="-2.5" width="4" height="3" rx="0.6" />
          <rect x={mid - 2} y="-2.5" width="4" height="3" rx="0.6" />
          <rect x={size - 12} y="-2.5" width="4" height="3" rx="0.6" />
          <rect x="8" y={size - 0.5} width="4" height="3" rx="0.6" />
          <rect x={mid - 2} y={size - 0.5} width="4" height="3" rx="0.6" />
          <rect x={size - 12} y={size - 0.5} width="4" height="3" rx="0.6" />
          <rect x="-2.5" y="10" width="3" height="4" rx="0.6" />
          <rect x="-2.5" y={size - 14} width="3" height="4" rx="0.6" />
          <rect x={size - 0.5} y="10" width="3" height="4" rx="0.6" />
          <rect x={size - 0.5} y={size - 14} width="3" height="4" rx="0.6" />
        </g>
      )}

      {/* Main tile frame */}
      <rect
        className="cfb-cell-frame"
        x="0"
        y="0"
        width={size}
        height={size}
        rx="6"
        fill={frameFill}
        stroke={frameStroke}
        strokeWidth={cellType === 'empty' ? 1 : 1.35}
        strokeDasharray={cellType === 'empty' ? '3.5 3' : undefined}
      />

      {/* Micro-architecture interior details */}
      {isCompute && (
        <g>
          <rect
            x="6"
            y="5"
            width={size - 12}
            height={size - 18}
            rx="3"
            fill={isHot ? '#7c2d12' : isShutdown ? '#3f1116' : '#0c4a6e'}
            stroke={isHot ? '#fdba74' : isShutdown ? '#ef4444' : '#38bdf8'}
            strokeOpacity="0.6"
            strokeWidth="0.8"
          />
          {/* 2x2 Tensor core matrix dots */}
          <g fill={isHot ? '#fed7aa' : isShutdown ? '#fca5a5' : '#bae6fd'} opacity={isShutdown ? 0.35 : 0.9}>
            <rect x="12" y="10" width="7" height="7" rx="1.2" />
            <rect x="27" y="10" width="7" height="7" rx="1.2" />
            <rect x="12" y="20" width="7" height="7" rx="1.2" />
            <rect x="27" y="20" width="7" height="7" rx="1.2" />
          </g>
          {/* Active pulsing beacon */}
          {isAnimated && (
            <circle
              className="cfb-pulse"
              cx={size - 6}
              cy="6"
              r="2.4"
              fill={isHot ? '#fb923c' : '#38bdf8'}
              style={{ animationDelay: `${(offset % 5) * 0.16}s` }}
            />
          )}
          <text
            x={mid}
            y={size - 4.5}
            textAnchor="middle"
            fontSize="7.8"
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fill={isHot ? '#fed7aa' : isShutdown ? '#fca5a5' : '#e0f2fe'}
            letterSpacing="0.4"
          >
            {labelShort}
          </text>
        </g>
      )}

      {isSram && (
        <g>
          {/* Dual-bank striped cache memory array */}
          {[0, 1, 2, 3].map((row) => (
            <g key={row}>
              <rect
                x="7"
                y={7 + row * 6}
                width="13"
                height="4"
                rx="0.9"
                fill="#10b981"
                fillOpacity={isShutdown ? 0.32 : 0.72 - row * 0.08}
              />
              <rect
                x="26"
                y={7 + row * 6}
                width="13"
                height="4"
                rx="0.9"
                fill="#34d399"
                fillOpacity={isShutdown ? 0.32 : 0.65 - row * 0.06}
              />
            </g>
          ))}
          <line x1={mid} y1="6" x2={mid} y2="31" stroke="#6ee7b7" strokeWidth="1" strokeOpacity="0.65" />
          <text
            x={mid}
            y={size - 4.5}
            textAnchor="middle"
            fontSize="7.8"
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fill="#a7f3d0"
            letterSpacing="0.4"
          >
            {labelShort}
          </text>
        </g>
      )}

      {isThermal && (
        <g>
          {/* Copper / violet cold-plate micro-fin channels */}
          <rect
            x="6"
            y="6"
            width={size - 12}
            height={size - 19}
            rx="2.5"
            fill="#2e1065"
            fillOpacity="0.85"
            stroke="#a78bfa"
            strokeOpacity="0.55"
            strokeWidth="0.8"
          />
          {[0, 1, 2, 3].map((fin) => (
            <line
              key={fin}
              x1={10 + fin * 8.5}
              y1="9"
              x2={10 + fin * 8.5}
              y2="30"
              stroke={fin % 2 === 0 ? '#67e8f9' : '#c4b5fd'}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeOpacity="0.82"
            />
          ))}
          <line x1="8" y1="19.5" x2={size - 8} y2="19.5" stroke="#22d3ee" strokeWidth="1.2" strokeOpacity="0.65" />
          <text
            x={mid}
            y={size - 4.5}
            textAnchor="middle"
            fontSize="7.8"
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fill="#ddd6fe"
            letterSpacing="0.3"
          >
            {labelShort}
          </text>
        </g>
      )}

      {cellType === 'empty' && (
        <g stroke="#475569" strokeWidth="1.4" strokeLinecap="round" opacity="0.65">
          <line x1={mid - 5} y1={mid} x2={mid + 5} y2={mid} />
          <line x1={mid} y1={mid - 5} x2={mid} y2={mid + 5} />
        </g>
      )}
    </g>
  );
}

function FanAssembly({ cx, cy, scale = 1, coolingType, spinSec, isAnimated, isShutdown }) {
  const isAir = coolingType === 'air';
  const isImmersion = coolingType === 'immersion';

  if (isAir) {
    const blades = [0, 51.4, 102.8, 154.2, 205.6, 257, 308.4];
    return (
      <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
        {/* Outer shroud */}
        <circle r="44" fill="#091326" stroke="#334155" strokeWidth="2.5" />
        <circle r="39" fill="#050b16" stroke="#1e293b" strokeWidth="1.2" />
        {/* Faint concentric air rings */}
        <circle r="28" fill="none" stroke="#38bdf8" strokeWidth="0.8" strokeOpacity="0.18" strokeDasharray="4 4" />
        {/* Rotating blades */}
        <g
          className={isAnimated ? 'cfb-spin' : ''}
          style={{
            transformOrigin: '0px 0px',
            animationDuration: `${Math.max(0.28, spinSec || 1.2).toFixed(2)}s`,
          }}
        >
          {blades.map((deg) => (
            <path
              key={deg}
              transform={`rotate(${deg})`}
              d="M 0,-7 C 14,-11 27,-21 29,-34 C 19,-37 7,-32 2,-17 Z"
              fill={isShutdown ? '#475569' : 'url(#cfb-blade-grad)'}
              fillOpacity={isShutdown ? 0.6 : 0.92}
              stroke={isShutdown ? '#64748b' : '#7dd3fc'}
              strokeWidth="0.7"
              strokeOpacity="0.7"
            />
          ))}
        </g>
        {/* Center hub */}
        <circle r="11" fill="#0f172a" stroke="#64748b" strokeWidth="1.8" />
        <circle r="4.5" fill={isShutdown ? '#ef4444' : '#38bdf8'} fillOpacity="0.85" />
        {/* Subtle airflow direction chevrons */}
        {isAnimated && (
          <g fill="none" stroke="#7dd3fc" strokeWidth="1.4" strokeLinecap="round" opacity="0.65">
            <path className="cfb-pulse" d="M -38,34 L -32,38 L -26,34" />
            <path className="cfb-pulse" d="M 26,34 L 32,38 L 38,34" style={{ animationDelay: '0.4s' }} />
          </g>
        )}
      </g>
    );
  }

  // Liquid / Immersion radiator + serpentine coolant loop + bubbles
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      <rect
        x="-43"
        y="-44"
        width="86"
        height="88"
        rx="10"
        fill={isImmersion ? '#082f49' : '#091529'}
        stroke={isImmersion ? '#22d3ee' : '#0ea5e9'}
        strokeWidth="1.8"
      />
      {/* Dielectric immersion fluid level */}
      {isImmersion && (
        <rect
          x="-40"
          y="-32"
          width="80"
          height="73"
          rx="7"
          fill="url(#cfb-immersion-grad)"
          opacity="0.58"
        />
      )}
      {/* Micro-channel radiator fins */}
      {[-30, -18, -6, 6, 18, 30].map((fx) => (
        <line
          key={fx}
          x1={fx}
          y1="-35"
          x2={fx}
          y2="35"
          stroke="#475569"
          strokeWidth="2.4"
          strokeOpacity="0.6"
        />
      ))}
      {/* Serpentine cooling pipe */}
      <path
        d="M -36,-24 H 32 C 36,-24 36,-8 32,-8 H -32 C -36,-8 -36,8 -32,8 H 32 C 36,8 36,24 32,24 H -36"
        fill="none"
        stroke="#0284c7"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.65"
      />
      <path
        className={isAnimated ? 'cfb-flow-fast' : ''}
        d="M -36,-24 H 32 C 36,-24 36,-8 32,-8 H -32 C -36,-8 -36,8 -32,8 H 32 C 36,8 36,24 32,24 H -36"
        fill="none"
        stroke="#67e8f9"
        strokeWidth="3"
        strokeDasharray="10 10"
        strokeLinecap="round"
        style={isAnimated ? { animationDuration: `${Math.max(0.45, (spinSec || 1) * 0.9).toFixed(2)}s` } : undefined}
      />
      {/* Rising bubbles */}
      {isAnimated &&
        [
          { bx: -22, delay: '0s', r: 2.3 },
          { bx: 0, delay: '0.55s', r: 2.8 },
          { bx: 20, delay: '1.1s', r: 2.1 },
          { bx: -10, delay: '1.4s', r: 1.8 },
        ].map((b, i) => (
          <circle
            key={i}
            className="cfb-bubble"
            cx={b.bx}
            cy="28"
            r={b.r}
            fill="#a5f3fc"
            fillOpacity="0.75"
            style={{ animationDelay: b.delay }}
          />
        ))}
      {/* Mini pump impeller badge */}
      <g transform="translate(26, -29)">
        <circle r="8.5" fill="#0f172a" stroke="#22d3ee" strokeWidth="1.2" />
        <g
          className={isAnimated ? 'cfb-spin' : ''}
          style={{
            transformOrigin: '0px 0px',
            animationDuration: `${Math.max(0.35, spinSec || 1).toFixed(2)}s`,
          }}
        >
          <line x1="-5" y1="0" x2="5" y2="0" stroke="#67e8f9" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="0" y1="-5" x2="0" y2="5" stroke="#67e8f9" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
}

export default function ChipFactoryBoardSvg({
  config,
  sim,
  dynamic,
  simSpeed,
  brush,
  onCellClick,
  onApplyDiagnosisPatch,
  onManualRestart,
}) {
  const reducedMotion = usePrefersReducedMotion();
  const isAnimated = !reducedMotion && simSpeed > 0 && !sim.isShutdown;
  const isFlowing = !reducedMotion && simSpeed > 0;

  const dieAPal = getTempColor(sim.dieATempC, sim.isShutdown);
  const dieBPal = getTempColor(sim.dieBTempC, sim.isShutdown);
  const sysPal = getTempColor(sim.tempC, sim.isShutdown);

  // Thermometer height mapping (28°C .. 115°C)
  const thermTop = 80;
  const thermBot = 230;
  const thermSpan = thermBot - thermTop;
  const tempToY = (t) => thermBot - (clamp(t, AMBIENT_TEMP_C, 115) - AMBIENT_TEMP_C) / (115 - AMBIENT_TEMP_C) * thermSpan;
  const mercuryY = tempToY(sim.tempC);
  const y85 = tempToY(THROTTLE_START_C);
  const y105 = tempToY(SHUTDOWN_C);

  // Power utilization segments (12 vertical bars)
  const totalPsuBars = 12;
  const filledPsuBars = Math.round(clamp(sim.powerUtilPct / 100, 0, 1) * totalPsuBars);

  // KV queue magazine (16 horizontal slots)
  const queueSlots = 16;
  const filledSlots = Math.round(clamp(sim.queuePct / 100, 0, 1) * queueSlots);

  // Token animation duration inversely proportional to speed
  const tokInDur = `${Math.max(0.55, Math.min(2.6, 860 / Math.max(90, sim.ingressTokS))).toFixed(2)}s`;
  const tokDieDur = `${Math.max(0.5, Math.min(2.4, 820 / Math.max(90, sim.outputTokS))).toFixed(2)}s`;
  const psuDur = `${Math.max(0.45, Math.min(2.1, 700 / Math.max(120, sim.actualPowerW))).toFixed(2)}s`;
  const pipeDur = `${Math.max(0.4, Math.min(2.0, (sim.fanSpinSec || 1.2) * 0.95)).toFixed(2)}s`;

  const isLiquid = sim.cooling.type === 'liquid' || sim.cooling.type === 'immersion';

  const renderDie = (dieLabel, startIndex, x, y, dieTempC, diePal, counts) => {
    const cellSize = 46;
    const gap = 6;
    const dieW = 222;
    const dieH = 250;
    const gridStartX = x + 10;
    const gridStartY = y + 32;

    return (
      <g>
        {/* Die Silicon Package Shadow & Halo */}
        <rect
          x={x - 3}
          y={y - 3}
          width={dieW + 6}
          height={dieH + 6}
          rx="14"
          fill={diePal.glow}
          fillOpacity={dieTempC >= THROTTLE_START_C || sim.isShutdown ? 0.24 : dieTempC >= 65 ? 0.14 : 0.1}
          filter="url(#cfb-blur-glow)"
        />
        {/* Rising Heat Shimmer Waves when >= 85°C */}
        {!sim.isShutdown && dieTempC >= THROTTLE_START_C && (
          <g fill="none" stroke="#fb923c" strokeWidth="2.2" strokeLinecap="round" opacity="0.82">
            {[42, 86, 130, 174].map((offset, i) => (
              <path
                key={offset}
                className={isAnimated ? 'cfb-heat-wave' : ''}
                d={`M ${x + offset},${y - 2} C ${x + offset - 7},${y - 12} ${x + offset + 7},${y - 20} ${x + offset},${y - 30}`}
                style={{ animationDelay: `${i * 0.24}s` }}
              />
            ))}
          </g>
        )}

        {/* Die Body */}
        <rect
          x={x}
          y={y}
          width={dieW}
          height={dieH}
          rx="12"
          fill="url(#cfb-die-bg)"
          stroke={diePal.main}
          strokeWidth={dieTempC >= THROTTLE_START_C || sim.isShutdown ? 2 : 1.5}
          strokeOpacity="0.85"
        />

        {/* Die Header */}
        <circle cx={x + 16} cy={y + 16} r="4" fill={diePal.main} />
        <text
          x={x + 26}
          y={y + 20}
          fontSize="11"
          fontWeight="800"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          fill="#e2e8f0"
          letterSpacing="0.8"
        >
          {dieLabel}
        </text>
        <rect
          x={x + dieW - 64}
          y={y + 7}
          width="54"
          height="18"
          rx="5"
          fill={diePal.bg}
          stroke={diePal.main}
          strokeOpacity="0.7"
          strokeWidth="1"
        />
        <text
          x={x + dieW - 37}
          y={y + 19.5}
          textAnchor="middle"
          fontSize="10.5"
          fontWeight="700"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          fill={diePal.soft}
        >
          {dieTempC.toFixed(1)}°C
        </text>

        {/* 4x4 Interactive Micro-Architecture Grid */}
        {Array.from({ length: DIE_CELL_COUNT }).map((_, offset) => {
          const row = Math.floor(offset / 4);
          const col = offset % 4;
          const idx = startIndex + offset;
          return (
            <DieCellSvg
              key={idx}
              x={gridStartX + col * (cellSize + gap)}
              y={gridStartY + row * (cellSize + gap)}
              size={cellSize}
              cellType={config.cells[idx] || 'empty'}
              dieLabel={dieLabel}
              offset={offset}
              dieTempC={dieTempC}
              isShutdown={sim.isShutdown}
              isAnimated={isAnimated && sim.outputTokS > 8}
              onClick={() => onCellClick && onCellClick(idx)}
            />
          );
        })}

        {/* Die Footer Counts */}
        <text
          x={x + dieW / 2}
          y={y + dieH - 6.5}
          textAnchor="middle"
          fontSize="9.5"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          fill="#94a3b8"
        >
          {`算 ${counts.compute}  ·  缓 ${counts.sram}  ·  导 ${counts.thermal}  ·  空 ${counts.empty}`}
        </text>
      </g>
    );
  };

  return (
    <div className="relative w-full select-none">
      <style>{`
        @keyframes cfb-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes cfb-dash {
          from { stroke-dashoffset: 36; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes cfb-dash-rev {
          from { stroke-dashoffset: 0; }
          to { stroke-dashoffset: 36; }
        }
        @keyframes cfb-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
        @keyframes cfb-heat-wave {
          0% { transform: translateY(4px); opacity: 0; }
          35% { opacity: 0.9; }
          100% { transform: translateY(-10px); opacity: 0; }
        }
        @keyframes cfb-bubble {
          0% { transform: translateY(0px); opacity: 0; }
          25% { opacity: 0.85; }
          100% { transform: translateY(-56px); opacity: 0; }
        }
        @keyframes cfb-drop {
          0% { transform: translate(0px, 0px); opacity: 1; }
          100% { transform: translate(16px, -34px); opacity: 0; }
        }
        .cfb-spin {
          animation-name: cfb-spin;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        .cfb-flow {
          animation: cfb-dash 1.1s linear infinite;
        }
        .cfb-flow-fast {
          animation: cfb-dash 0.75s linear infinite;
        }
        .cfb-flow-rev {
          animation: cfb-dash-rev 0.95s linear infinite;
        }
        .cfb-pulse {
          animation: cfb-pulse 1.2s ease-in-out infinite;
        }
        .cfb-heat-wave {
          animation: cfb-heat-wave 1.25s ease-in-out infinite;
        }
        .cfb-bubble {
          animation: cfb-bubble 1.8s ease-out infinite;
        }
        .cfb-drop {
          animation: cfb-drop 0.95s ease-out infinite;
        }
        .cfb-cell {
          cursor: pointer;
          outline: none;
        }
        .cfb-cell:hover .cfb-cell-frame,
        .cfb-cell:focus-visible .cfb-cell-frame {
          stroke: #ffffff !important;
          stroke-width: 2px !important;
          filter: brightness(1.18);
        }
        @media (prefers-reduced-motion: reduce) {
          .cfb-spin, .cfb-flow, .cfb-flow-fast, .cfb-flow-rev, .cfb-pulse, .cfb-heat-wave, .cfb-bubble, .cfb-drop {
            animation: none !important;
          }
        }
      `}</style>

      {/* Standalone Thermal Throttle Banner (positioned cleanly above SVG — zero overlap with substrate badges or heat waves) */}
      {!sim.isShutdown && sim.throttlePct > 0 && (
        <div className="mb-2.5 flex justify-center">
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border border-orange-400/85 bg-red-950/90 px-3.5 py-1 text-[12px] font-bold tracking-wide text-orange-50 shadow-[0_0_18px_rgba(249,115,22,0.38)] ${
              isFlowing ? 'cfb-pulse' : ''
            }`}
          >
            <Flame className="h-3.5 w-3.5 text-orange-300 shrink-0" />
            <span>{`降频中：热节流 -${sim.throttlePct}%（${sim.tempC.toFixed(1)}°C）`}</span>
          </div>
        </div>
      )}

      <div className="relative w-full overflow-x-auto scrollbar-none rounded-2xl border border-slate-700/80 bg-[#060B17] shadow-[0_14px_38px_rgba(0,0,0,0.48)]">
        <svg
          viewBox="0 0 980 510"
          className="block w-full min-w-[780px] h-auto"
          role="img"
          aria-label="交互式 AI 芯片组装运行电路板图：左侧供电 PSU，中央双核 Die A/B，右侧散热风扇与温度计，底部请求分流与 KV 队列弹匣"
        >
          <defs>
            {/* Subtle PCB micro-grid pattern */}
            <pattern id="cfb-pcb-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#1e3a5f" strokeWidth="0.6" strokeOpacity="0.34" />
              <circle cx="0" cy="0" r="0.8" fill="#38bdf8" fillOpacity="0.22" />
            </pattern>

            <radialGradient id="cfb-ambient-die" cx="50%" cy="36%" r="52%">
              <stop offset="0%" stopColor={sysPal.glow} stopOpacity={sim.tempC >= 85 ? '0.24' : '0.13'} />
              <stop offset="65%" stopColor="#0f172a" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#060B17" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="cfb-chassis-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#141e33" />
              <stop offset="100%" stopColor="#0a1120" />
            </linearGradient>

            <linearGradient id="cfb-substrate-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0d192b" />
              <stop offset="50%" stopColor="#091220" />
              <stop offset="100%" stopColor="#0b1526" />
            </linearGradient>

            <linearGradient id="cfb-die-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f1c30" />
              <stop offset="100%" stopColor="#070d18" />
            </linearGradient>

            <linearGradient id="cfb-copper-bus" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={sim.isPowerLimited ? '#f59e0b' : '#b45309'} />
              <stop offset="50%" stopColor={sim.isPowerLimited ? '#fb923c' : '#fbbf24'} />
              <stop offset="100%" stopColor={sim.isPowerLimited ? '#ef4444' : '#f59e0b'} />
            </linearGradient>

            <linearGradient id="cfb-blade-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#1d4ed8" />
            </linearGradient>

            <linearGradient id="cfb-immersion-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#0369a1" stopOpacity="0.72" />
            </linearGradient>

            <linearGradient id="cfb-pipe-hot" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={isLiquid ? '#0284c7' : '#d97706'} />
              <stop offset="100%" stopColor={sim.tempC >= 85 ? '#ef4444' : isLiquid ? '#38bdf8' : '#b45309'} />
            </linearGradient>

            <filter id="cfb-blur-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="8" />
            </filter>
          </defs>

          {/* ================= BASE PCB BOARD ================= */}
          <rect x="2" y="2" width="976" height="506" rx="16" fill="#060B17" stroke="#1e293b" strokeWidth="1.5" />
          <rect x="6" y="6" width="968" height="498" rx="14" fill="url(#cfb-pcb-grid)" />
          <rect x="6" y="6" width="968" height="498" rx="14" fill="url(#cfb-ambient-die)" />

          {/* Decorative etched PCB traces in background */}
          <g fill="none" stroke="#1e3a5f" strokeWidth="1.1" strokeOpacity="0.5">
            <path d="M 16,60 L 120,60 L 145,35 L 220,35" />
            <path d="M 16,338 L 195,338 L 210,320 L 225,320" />
            <path d="M 758,42 L 800,42 L 820,22 L 964,22" />
            <path d="M 758,322 L 810,322 L 830,342 L 964,342" />
            <path d="M 18,488 L 960,488" strokeDasharray="6 6" />
          </g>

          {/* Corner mounting holes */}
          {[
            [16, 16],
            [964, 16],
            [16, 494],
            [964, 494],
          ].map(([cx, cy], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r="6.5" fill="#0b1323" stroke="#ca8a04" strokeWidth="1.5" strokeOpacity="0.7" />
              <circle cx={cx} cy={cy} r="2.6" fill="#040812" stroke="#475569" strokeWidth="0.8" />
            </g>
          ))}

          {/* ================= COPPER POWER BUSBARS (PSU → Substrate) ================= */}
          <g>
            {/* Main Top & Bottom Busbars */}
            <path d="M 182,126 H 222" stroke="#451a03" strokeWidth="12" strokeLinecap="round" />
            <path d="M 182,126 H 222" stroke="url(#cfb-copper-bus)" strokeWidth="6" />
            <path d="M 182,226 H 222" stroke="#451a03" strokeWidth="12" strokeLinecap="round" />
            <path d="M 182,226 H 222" stroke="url(#cfb-copper-bus)" strokeWidth="6" />
            {/* Thin vertical tie bus */}
            <line x1="201" y1="126" x2="201" y2="226" stroke="#b45309" strokeWidth="2.2" strokeOpacity="0.7" />

            {/* Live current energy pulses */}
            {isAnimated && (
              <>
                <path
                  className="cfb-flow"
                  d="M 182,126 H 222"
                  stroke={sim.isPowerLimited ? '#fef08a' : '#fde68a'}
                  strokeWidth="2.6"
                  strokeDasharray="7 9"
                  style={{ animationDuration: psuDur }}
                />
                <path
                  className="cfb-flow"
                  d="M 182,226 H 222"
                  stroke={sim.isPowerLimited ? '#fef08a' : '#fde68a'}
                  strokeWidth="2.6"
                  strokeDasharray="7 9"
                  style={{ animationDuration: psuDur }}
                />
              </>
            )}

            {/* Inline Power Choke / Limiter Valve when Power Limited */}
            <g transform="translate(201, 176)">
              <rect
                x="-14"
                y="-15"
                width="28"
                height="30"
                rx="6"
                fill={sim.isPowerLimited ? '#7c2d12' : '#0f172a'}
                stroke={sim.isPowerLimited ? '#fb923c' : '#ca8a04'}
                strokeWidth={sim.isPowerLimited ? 2 : 1.2}
              />
              {/* Valve shutters */}
              {sim.isPowerLimited ? (
                <g fill="#fb923c">
                  <rect x="-10" y="-10" width="20" height="7" rx="1.5" />
                  <rect x="-10" y="3" width="20" height="7" rx="1.5" />
                  <line x1="-10" y1="0" x2="10" y2="0" stroke="#fef08a" strokeWidth="1.2" strokeDasharray="3 2" />
                </g>
              ) : (
                <g fill="#fbbf24" opacity="0.85">
                  <rect x="-8" y="-9" width="16" height="3" rx="1" />
                  <rect x="-8" y="6" width="16" height="3" rx="1" />
                  <path d="M -2,-4 L 3,-4 L 0,1 L 4,1 L -2,5 L -0.5,1 L -4,1 Z" fill="#fef08a" />
                </g>
              )}
            </g>
          </g>

          {/* ================= PHYSICAL THERMAL PIPES (Substrate → Cooling) ================= */}
          <g>
            {/* Upper Hot Pipe */}
            <path d="M 758,118 H 798" stroke="#0f172a" strokeWidth="14" />
            <path d="M 758,118 H 798" stroke="url(#cfb-pipe-hot)" strokeWidth="8.5" />
            {/* Lower Cool Return Pipe */}
            <path d="M 758,224 H 798" stroke="#0f172a" strokeWidth="14" />
            <path d="M 758,224 H 798" stroke={isLiquid ? '#0ea5e9' : '#64748b'} strokeWidth="8.5" />
            {/* Animated heat / coolant flow dashes */}
            {isAnimated && (
              <>
                <path
                  className="cfb-flow"
                  d="M 758,118 H 798"
                  stroke={sim.tempC >= 85 ? '#fecaca' : '#fed7aa'}
                  strokeWidth="2.8"
                  strokeDasharray="7 8"
                  style={{ animationDuration: pipeDur }}
                />
                <path
                  className="cfb-flow-rev"
                  d="M 758,224 H 798"
                  stroke="#bae6fd"
                  strokeWidth="2.8"
                  strokeDasharray="7 8"
                  style={{ animationDuration: pipeDur }}
                />
              </>
            )}
            {/* Brass pipe collar fittings */}
            <rect x="756" y="109" width="7" height="18" rx="2" fill="#475569" stroke="#94a3b8" strokeWidth="0.9" />
            <rect x="792" y="109" width="7" height="18" rx="2" fill="#475569" stroke="#94a3b8" strokeWidth="0.9" />
            <rect x="756" y="215" width="7" height="18" rx="2" fill="#475569" stroke="#94a3b8" strokeWidth="0.9" />
            <rect x="792" y="215" width="7" height="18" rx="2" fill="#475569" stroke="#94a3b8" strokeWidth="0.9" />
          </g>

          {/* ================= UPWARD DATA BUS TRACES (Bottom Pipeline → Dies) ================= */}
          <g fill="none">
            {/* Dispatcher → Die A */}
            <path
              id="cfb-path-disp-a"
              d="M 274,380 V 356 H 316 V 316"
              stroke="#0ea5e9"
              strokeWidth="4"
              strokeOpacity="0.32"
              strokeLinejoin="round"
            />
            <path
              d="M 274,380 V 356 H 316 V 316"
              stroke="#38bdf8"
              strokeWidth="1.5"
              strokeOpacity="0.85"
              strokeLinejoin="round"
            />

            {/* KV Queue → Die A */}
            <path
              id="cfb-path-q-a"
              d="M 468,384 V 352 H 390 V 316"
              stroke="#10b981"
              strokeWidth="4"
              strokeOpacity="0.3"
              strokeLinejoin="round"
            />
            <path
              d="M 468,384 V 352 H 390 V 316"
              stroke="#34d399"
              strokeWidth="1.5"
              strokeOpacity="0.85"
              strokeLinejoin="round"
            />

            {/* KV Queue → Die B */}
            <path
              id="cfb-path-q-b"
              d="M 604,384 V 316"
              stroke="#10b981"
              strokeWidth="4"
              strokeOpacity="0.3"
            />
            <path
              d="M 604,384 V 316"
              stroke="#34d399"
              strokeWidth="1.5"
              strokeOpacity="0.85"
            />

            {/* Die B → Output Telemetry Pod */}
            <path
              id="cfb-path-die-out"
              d="M 692,316 V 356 H 864 V 380"
              stroke="#38bdf8"
              strokeWidth="4"
              strokeOpacity="0.32"
              strokeLinejoin="round"
            />
            <path
              d="M 692,316 V 356 H 864 V 380"
              stroke="#67e8f9"
              strokeWidth="1.5"
              strokeOpacity="0.88"
              strokeLinejoin="round"
            />

            {/* Moving glowing Token particles along upward paths */}
            {isAnimated && sim.outputTokS > 5 && (
              <g>
                {[0, 0.5].map((delay, i) => (
                  <circle key={`da-${i}`} r="3.4" fill="#7dd3fc">
                    <animateMotion
                      dur={tokInDur}
                      begin={`${delay}s`}
                      repeatCount="indefinite"
                      path="M 274,380 V 356 H 316 V 316"
                    />
                  </circle>
                ))}
                {[0.15, 0.65].map((delay, i) => (
                  <circle key={`qa-${i}`} r="3.4" fill="#6ee7b7">
                    <animateMotion
                      dur={tokDieDur}
                      begin={`${delay}s`}
                      repeatCount="indefinite"
                      path="M 468,384 V 352 H 390 V 316"
                    />
                  </circle>
                ))}
                {[0.05, 0.55].map((delay, i) => (
                  <circle key={`qb-${i}`} r="3.4" fill="#6ee7b7">
                    <animateMotion
                      dur={tokDieDur}
                      begin={`${delay}s`}
                      repeatCount="indefinite"
                      path="M 604,384 V 316"
                    />
                  </circle>
                ))}
                {[0, 0.35, 0.7].map((delay, i) => (
                  <circle key={`out-${i}`} r="3.6" fill="#34d399">
                    <animateMotion
                      dur={tokDieDur}
                      begin={`${delay}s`}
                      repeatCount="indefinite"
                      path="M 692,316 V 356 H 864 V 380"
                    />
                  </circle>
                ))}
              </g>
            )}
          </g>

          {/* ================= ZONE 1: LEFT POWER PSU MODULE ================= */}
          <g>
            <rect
              x="18"
              y="32"
              width="166"
              height="292"
              rx="14"
              fill="url(#cfb-chassis-grad)"
              stroke={sim.isPowerLimited ? '#f59e0b' : '#334155'}
              strokeWidth={sim.isPowerLimited ? 2.2 : 1.5}
            />
            {sim.isPowerLimited && (
              <rect
                x="16"
                y="30"
                width="170"
                height="296"
                rx="16"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="1.5"
                strokeOpacity="0.45"
                className={isFlowing ? 'cfb-pulse' : ''}
              />
            )}

            {/* PSU Top Ventilation Louvers */}
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <rect
                key={i}
                x={30 + i * 16}
                y="43"
                width="10"
                height="4.5"
                rx="2"
                fill="#020617"
                stroke="#334155"
                strokeWidth="0.7"
              />
            ))}
            <circle cx="164" cy="45.5" r="3.8" fill={sim.isPowerLimited ? '#f59e0b' : '#10b981'} />

            {/* PSU Title */}
            <text
              x="30"
              y="72"
              fontSize="12"
              fontWeight="800"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill="#fbbf24"
            >
              ⚡ 电源模块 PSU
            </text>
            <text
              x="172"
              y="72"
              textAnchor="end"
              fontSize="10"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill="#94a3b8"
            >
              {sim.voltageV.toFixed(2)}V
            </text>

            {/* Digital Power Screen */}
            <rect x="28" y="83" width="106" height="60" rx="8" fill="#050b16" stroke="#1e293b" strokeWidth="1.2" />
            <text
              x="36"
              y="112"
              fontSize="24"
              fontWeight="800"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill={sim.isPowerLimited ? '#fbbf24' : '#f8fafc'}
            >
              {Math.round(sim.actualPowerW)}
              <tspan fontSize="11.5" fontWeight="600" fill="#94a3b8" dx="2">
                W
              </tspan>
            </text>
            <text
              x="36"
              y="132"
              fontSize="10"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill="#94a3b8"
            >
              上限 {sim.psuLimitW}W ({Math.round(sim.powerUtilPct)}%)
            </text>

            {/* Vertical 12-Bar Power Meter Column */}
            <rect x="142" y="83" width="30" height="122" rx="6" fill="#050b16" stroke="#1e293b" strokeWidth="1.2" />
            {Array.from({ length: totalPsuBars }).map((_, i) => {
              const barIdxFromBottom = totalPsuBars - 1 - i;
              const active = barIdxFromBottom < filledPsuBars;
              const barColor =
                barIdxFromBottom >= 10
                  ? '#ef4444'
                  : barIdxFromBottom >= 8
                    ? '#f59e0b'
                    : barIdxFromBottom >= 5
                      ? '#38bdf8'
                      : '#10b981';
              return (
                <rect
                  key={i}
                  x="147"
                  y={89 + i * 9.3}
                  width="20"
                  height="6.4"
                  rx="1.6"
                  fill={active ? barColor : '#1e293b'}
                  fillOpacity={active ? 0.95 : 0.45}
                />
              );
            })}

            {/* 3-Tier Frequency Breakdown Box */}
            <rect x="28" y="153" width="106" height="58" rx="7" fill="#050b16" stroke="#1e293b" strokeWidth="1" />
            <text x="35" y="168" fontSize="9.5" fontFamily="ui-monospace, monospace" fill="#94a3b8">
              目标
            </text>
            <text x="127" y="168" textAnchor="end" fontSize="10" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#e2e8f0">
              {sim.targetFreqGHz.toFixed(2)}G
            </text>
            <text x="35" y="184" fontSize="9.5" fontFamily="ui-monospace, monospace" fill="#94a3b8">
              供电上限
            </text>
            <text
              x="127"
              y="184"
              textAnchor="end"
              fontSize="10"
              fontWeight="700"
              fontFamily="ui-monospace, monospace"
              fill={sim.isPowerLimited ? '#fbbf24' : '#6ee7b7'}
            >
              {sim.powerCappedFreqGHz.toFixed(2)}G
            </text>
            <line x1="34" y1="191" x2="128" y2="191" stroke="#1e293b" strokeWidth="1" />
            <text x="35" y="204" fontSize="9.5" fontFamily="ui-monospace, monospace" fill="#94a3b8">
              实际运行
            </text>
            <text
              x="127"
              y="204"
              textAnchor="end"
              fontSize="10.5"
              fontWeight="800"
              fontFamily="ui-monospace, monospace"
              fill={sim.isShutdown ? '#f87171' : sim.throttlePct > 0 ? '#fb923c' : '#38bdf8'}
            >
              {sim.effectiveFreqGHz.toFixed(2)}G
            </text>

            {/* Power Wall Alert Box OR Healthy Status Box */}
            {sim.isPowerLimited ? (
              <g>
                <rect x="28" y="223" width="144" height="58" rx="8" fill="#451a03" stroke="#f59e0b" strokeWidth="1.4" />
                <text x="100" y="241" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#fde68a">
                  ⚠ 供电限流阀收紧
                </text>
                <text
                  x="100"
                  y="258"
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="ui-monospace, monospace"
                  fill="#fdba74"
                >
                  {`${sim.targetFreqGHz.toFixed(2)} → ${sim.powerCappedFreqGHz.toFixed(2)} GHz`}
                </text>
                <text x="100" y="273" textAnchor="middle" fontSize="9.2" fill="#fcd34d" opacity="0.9">
                  供电墙压频 -{sim.powerCapPct}%
                </text>
              </g>
            ) : (
              <g>
                <rect x="28" y="223" width="144" height="46" rx="8" fill="#071a18" stroke="#10b981" strokeOpacity="0.45" strokeWidth="1" />
                <text x="100" y="243" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#6ee7b7">
                  ✓ 供电充足 · 阀门全开
                </text>
                <text
                  x="100"
                  y="259"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontFamily="ui-monospace, monospace"
                  fill="#94a3b8"
                >
                  余量 {Math.round(sim.powerHeadroomPct)}% · 漏电 {Math.round(sim.pLeakW)}W
                </text>
              </g>
            )}

            {/* PSU Bottom Spec Strip */}
            <text x="30" y="307" fontSize="9.2" fontFamily="ui-monospace, monospace" fill="#64748b">
              DC-DC · {sim.node.label} VRM
            </text>
            <text x="172" y="307" textAnchor="end" fontSize="9.2" fontFamily="ui-monospace, monospace" fill="#fbbf24" opacity="0.85">
              P=V²f
            </text>
          </g>

          {/* ================= ZONE 2: CENTER PACKAGE SUBSTRATE & DUAL DIES ================= */}
          <g>
            {/* Gold BGA contact fingers along top & bottom edges */}
            <g fill="#ca8a04" fillOpacity="0.6">
              {Array.from({ length: 18 }).map((_, i) => (
                <React.Fragment key={i}>
                  <rect x={246 + i * 27} y="20" width="11" height="7" rx="1.2" />
                  <rect x={246 + i * 27} y="325" width="11" height="7" rx="1.2" />
                </React.Fragment>
              ))}
            </g>

            {/* Main IC Substrate Plate */}
            <rect
              x="222"
              y="26"
              width="536"
              height="300"
              rx="18"
              fill="url(#cfb-substrate-grad)"
              stroke={sim.isShutdown ? '#ef4444' : sim.throttlePct > 0 ? '#f97316' : '#334155'}
              strokeWidth="2"
            />
            {/* Pin-1 gold chamfer triangle */}
            <polygon points="228,42 228,32 238,32" fill="#eab308" />

            {/* Substrate Header Bar */}
            <text
              x="246"
              y="49"
              fontSize="11"
              fontWeight="700"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill="#cbd5e1"
            >
              {`封装基板 · ${sim.node.label}`}
            </text>
            <text
              x="360"
              y="49"
              fontSize="9.8"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill="#64748b"
            >
              {`画笔: ${BRUSH_LABELS[brush] || '轮换'}`}
            </text>

            {/* Feature Pills on right side of substrate header */}
            <g fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fontSize="9.5" fontWeight="700">
              <rect
                x="560"
                y="35"
                width="48"
                height="18"
                rx="5"
                fill={config.fp8Enabled ? '#0c4a6e' : '#0f172a'}
                stroke={config.fp8Enabled ? '#38bdf8' : '#334155'}
              />
              <text x="584" y="47.5" textAnchor="middle" fill={config.fp8Enabled ? '#7dd3fc' : '#64748b'}>
                FP8
              </text>

              <rect
                x="614"
                y="35"
                width="52"
                height="18"
                rx="5"
                fill={config.sparsityEnabled ? '#064e3b' : '#0f172a'}
                stroke={config.sparsityEnabled ? '#10b981' : '#334155'}
              />
              <text x="640" y="47.5" textAnchor="middle" fill={config.sparsityEnabled ? '#6ee7b7' : '#64748b'}>
                2:4稀疏
              </text>

              <rect
                x="672"
                y="35"
                width="68"
                height="18"
                rx="5"
                fill={sysPal.bg}
                stroke={sysPal.main}
                strokeOpacity="0.8"
              />
              <text x="706" y="47.5" textAnchor="middle" fill={sysPal.soft}>
                {sysPal.label}
              </text>
            </g>

            {/* NVLink Interconnect Trace Bundle between Die A & Die B */}
            <g>
              {[118, 138, 158, 198, 218, 238].map((ly, i) => (
                <React.Fragment key={ly}>
                  <line x1="462" y1={ly} x2="518" y2={ly} stroke="#0f172a" strokeWidth="5.5" />
                  <line
                    x1="462"
                    y1={ly}
                    x2="518"
                    y2={ly}
                    stroke={i % 2 === 0 ? '#0284c7' : '#059669'}
                    strokeWidth="2.5"
                    strokeOpacity="0.6"
                  />
                  {isAnimated && (
                    <line
                      className={i % 2 === 0 ? 'cfb-flow' : 'cfb-flow-rev'}
                      x1="462"
                      y1={ly}
                      x2="518"
                      y2={ly}
                      stroke={i % 2 === 0 ? '#bae6fd' : '#a7f3d0'}
                      strokeWidth="1.8"
                      strokeDasharray="6 7"
                    />
                  )}
                </React.Fragment>
              ))}
              {/* Center NVLink Bridge Badge */}
              <rect x="466" y="167" width="48" height="24" rx="6" fill="#071226" stroke="#38bdf8" strokeWidth="1.2" />
              <text
                x="490"
                y="182.5"
                textAnchor="middle"
                fontSize="9.2"
                fontWeight="800"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill="#7dd3fc"
              >
                NVLink
              </text>
            </g>

            {/* DIE A & DIE B */}
            {renderDie('CORE DIE A', 0, 240, 64, sim.dieATempC, dieAPal, sim.cells.dieA)}
            {renderDie('CORE DIE B', DIE_CELL_COUNT, 518, 64, sim.dieBTempC, dieBPal, sim.cells.dieB)}
          </g>

          {/* ================= ZONE 3: RIGHT COOLING SYSTEM & THERMOMETER ================= */}
          <g>
            <rect
              x="796"
              y="32"
              width="166"
              height="292"
              rx="14"
              fill="url(#cfb-chassis-grad)"
              stroke={sim.isShutdown ? '#ef4444' : isLiquid ? '#0ea5e9' : '#334155'}
              strokeWidth={sim.isShutdown ? 2.2 : 1.5}
            />

            {/* Header */}
            <text x="808" y="55" fontSize="11.5" fontWeight="800" fill={isLiquid ? '#67e8f9' : '#e2e8f0'}>
              {`散热 · ${sim.cooling.shortName}`}
            </text>
            <rect
              x="920"
              y="42"
              width="34"
              height="17"
              rx="5"
              fill={isLiquid ? '#082f49' : '#1e293b'}
              stroke={isLiquid ? '#22d3ee' : '#64748b'}
              strokeWidth="0.9"
            />
            <text x="937" y="54" textAnchor="middle" fontSize="9.2" fontWeight="700" fill={isLiquid ? '#67e8f9' : '#cbd5e1'}>
              {sim.cooling.type === 'immersion' ? '浸没' : sim.cooling.type === 'liquid' ? '液冷' : '风冷'}
            </text>

            {/* Fan / Liquid Radiator Assembly */}
            <FanAssembly
              cx={848}
              cy={132}
              scale={0.86}
              coolingType={sim.cooling.type}
              spinSec={sim.fanSpinSec}
              isAnimated={isAnimated}
              isShutdown={sim.isShutdown}
            />

            {/* Spin speed mini readout under fan */}
            <text
              x="848"
              y="194"
              textAnchor="middle"
              fontSize="9.3"
              fontFamily="ui-monospace, monospace"
              fill="#94a3b8"
            >
              {sim.isShutdown
                ? '熔断停转'
                : simSpeed === 0
                  ? '已暂停'
                  : isLiquid
                    ? `冷液循环 · ${sim.effectiveRth.toFixed(3)}°C/W`
                    : `转速 · ${(1 / Math.max(0.28, sim.fanSpinSec)).toFixed(1)}×`}
            </text>

            {/* Integrated Vertical Glass Thermometer */}
            <g>
              {/* Scale lines */}
              <line x1="922" y1={y85} x2="934" y2={y85} stroke="#fb923c" strokeWidth="1.4" strokeDasharray="2 1.5" />
              <text x="920" y={y85 + 3} textAnchor="end" fontSize="8" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#fb923c">
                85°
              </text>
              <line x1="922" y1={y105} x2="934" y2={y105} stroke="#ef4444" strokeWidth="1.6" />
              <text x="920" y={y105 + 3} textAnchor="end" fontSize="8" fontWeight="800" fontFamily="ui-monospace, monospace" fill="#f87171">
                105°
              </text>

              {/* Glass tube */}
              <rect x="934" y="74" width="14" height="164" rx="7" fill="#050b16" stroke="#64748b" strokeWidth="1.4" />
              {/* Mercury liquid column */}
              <rect
                x="937"
                y={mercuryY}
                width="8"
                height={Math.max(4, thermBot + 6 - mercuryY)}
                rx="4"
                fill={sysPal.main}
              />
              {/* Bottom bulb */}
              <circle cx="941" cy="242" r="10.5" fill={sysPal.main} stroke="#94a3b8" strokeWidth="1.4" />
              <circle cx="937.5" cy="238.5" r="2.4" fill="#ffffff" fillOpacity="0.45" />
              {/* Live Temp Pill */}
              <text
                x="941"
                y="269"
                textAnchor="middle"
                fontSize="10.2"
                fontWeight="800"
                fontFamily="ui-monospace, monospace"
                fill={sysPal.soft}
              >
                {`${sim.tempC.toFixed(0)}°C`}
              </text>
            </g>

            {/* Heat Balance Summary Panel */}
            <rect x="806" y="216" width="102" height="60" rx="8" fill="#050b16" stroke="#1e293b" strokeWidth="1" />
            <text x="814" y="233" fontSize="9.5" fontFamily="ui-monospace, monospace" fill="#94a3b8">
              产热
            </text>
            <text x="900" y="233" textAnchor="end" fontSize="10.5" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#fca5a5">
              {`${Math.round(sim.actualPowerW)} W`}
            </text>
            <text x="814" y="250" fontSize="9.5" fontFamily="ui-monospace, monospace" fill="#94a3b8">
              带走
            </text>
            <text x="900" y="250" textAnchor="end" fontSize="10.5" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#7dd3fc">
              {`${Math.round(sim.heatRemovedW)} W`}
            </text>
            <line x1="812" y1="257" x2="902" y2="257" stroke="#1e293b" strokeWidth="1" />
            <text
              x="857"
              y="269.5"
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="700"
              fill={sim.netHeatW > 8 ? '#fca5a5' : sim.netHeatW < -8 ? '#6ee7b7' : '#cbd5e1'}
            >
              {sim.netHeatW > 8 ? `▲ 升温 +${Math.round(sim.netHeatW)}W` : sim.netHeatW < -8 ? `▼ 降温 ${Math.round(sim.netHeatW)}W` : '● 热平衡稳态'}
            </text>

            {/* Cooling Footer */}
            <text x="808" y="306" fontSize="9.2" fontFamily="ui-monospace, monospace" fill="#64748b">
              {`热阻 ${sim.effectiveRth.toFixed(3)}`}
            </text>
            <text x="950" y="306" textAnchor="end" fontSize="9.2" fontFamily="ui-monospace, monospace" fill="#67e8f9">
              {`红线 85/105°`}
            </text>
          </g>

          {/* ================= ZONE 4: BOTTOM PIPELINE (REQ → DISPATCHER → KV QUEUE → OUTPUT) ================= */}
          <g>
            {/* Outer Pipeline Bus Container */}
            <rect
              x="18"
              y="366"
              width="944"
              height="114"
              rx="14"
              fill="#091121"
              stroke="#1e293b"
              strokeWidth="1.4"
            />
            <text
              x="34"
              y="381"
              fontSize="9"
              fontWeight="700"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill="#64748b"
              letterSpacing="0.6"
            >
              DATA PIPELINE · 请求入口 → 分流器 → KV 队列弹匣 → 双核 Die 吞吐输出
            </text>

            {/* Horizontal connecting conduits */}
            <line x1="164" y1="429" x2="202" y2="429" stroke="#0c4a6e" strokeWidth="6" />
            <line x1="346" y1="429" x2="384" y2="429" stroke="#0c4a6e" strokeWidth="6" />
            <line x1="738" y1="429" x2="776" y2="429" stroke="#064e3b" strokeWidth="6" />
            {isAnimated && (
              <>
                <line
                  className="cfb-flow"
                  x1="164"
                  y1="429"
                  x2="202"
                  y2="429"
                  stroke="#38bdf8"
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                  style={{ animationDuration: tokInDur }}
                />
                <line
                  className="cfb-flow"
                  x1="346"
                  y1="429"
                  x2="384"
                  y2="429"
                  stroke="#38bdf8"
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                  style={{ animationDuration: tokInDur }}
                />
                <line
                  className="cfb-flow"
                  x1="738"
                  y1="429"
                  x2="776"
                  y2="429"
                  stroke="#34d399"
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                  style={{ animationDuration: tokDieDur }}
                />
              </>
            )}

            {/* 4.1 User Request Terminal */}
            <g transform="translate(28, 391)">
              <rect width="136" height="76" rx="10" fill="#0d1729" stroke="#334155" strokeWidth="1.2" />
              {/* Mini terminal monitor glyph */}
              <rect x="12" y="11" width="22" height="16" rx="2.5" fill="#050b16" stroke="#38bdf8" strokeWidth="1.2" />
              <path d="M 16,17 L 19,19 L 16,21 M 21,21 H 26" stroke="#38bdf8" strokeWidth="1.1" fill="none" strokeLinecap="round" />
              <line x1="18" y1="29" x2="28" y2="29" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
              <text x="42" y="23" fontSize="11" fontWeight="700" fill="#e2e8f0">
                请求终端
              </text>
              <text x="12" y="46" fontSize="15" fontWeight="800" fontFamily="ui-monospace, monospace" fill="#38bdf8">
                {`${config.reqRate} REQ/s`}
              </text>
              <text x="12" y="64" fontSize="9.8" fontFamily="ui-monospace, monospace" fill="#94a3b8">
                {`1 req→${config.tokPerReq} tok · ${Math.round(sim.ingressTokS)}/s`}
              </text>
            </g>

            {/* 4.2 Trapezoidal Silicon Dispatcher Chip */}
            <g transform="translate(202, 391)">
              <polygon
                points="10,0 134,0 144,18 144,58 134,76 10,76 0,58 0,18"
                fill="#0c1c30"
                stroke="#38bdf8"
                strokeOpacity="0.65"
                strokeWidth="1.3"
              />
              {/* Side routing pins */}
              <line x1="28" y1="-4" x2="28" y2="0" stroke="#7dd3fc" strokeWidth="2" />
              <line x1="72" y1="-4" x2="72" y2="0" stroke="#7dd3fc" strokeWidth="2" />
              <line x1="116" y1="-4" x2="116" y2="0" stroke="#7dd3fc" strokeWidth="2" />
              <text x="72" y="24" textAnchor="middle" fontSize="11" fontWeight="800" fill="#7dd3fc">
                {`分流器 · T${sim.dispatcher.tier}`}
              </text>
              <text x="72" y="43" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#f8fafc">
                {sim.dispatcher.name}
              </text>
              <text x="72" y="61" textAnchor="middle" fontSize="9.8" fontFamily="ui-monospace, monospace" fill="#94a3b8">
                {`效率 ${Math.round(sim.dispatcher.eff * 100)}%`}
              </text>
            </g>

            {/* 4.3 16-Slot Visual KV Queue Magazine */}
            <g transform="translate(384, 391)">
              <rect
                width="354"
                height="76"
                rx="10"
                fill={sim.isBackpressure ? '#2a0c10' : '#0a1426'}
                stroke={sim.isBackpressure ? '#f87171' : '#334155'}
                strokeWidth={sim.isBackpressure ? 1.8 : 1.2}
              />
              <text x="12" y="21" fontSize="10.8" fontWeight="800" fill={sim.isBackpressure ? '#fca5a5' : '#e2e8f0'}>
                KV 队列弹匣（16 格）
              </text>
              <text
                x="342"
                y="21"
                textAnchor="end"
                fontSize="10"
                fontWeight="700"
                fontFamily="ui-monospace, monospace"
                fill={sim.isBackpressure ? '#fca5a5' : '#94a3b8'}
              >
                {`${Math.round(sim.queueTokens)} / ${sim.queueCapacity} tok (${Math.round(sim.queuePct)}%)`}
              </text>

              {/* 16 Physical Slots */}
              {Array.from({ length: queueSlots }).map((_, i) => {
                const active = i < filledSlots;
                const slotColor =
                  i >= 13 ? '#ef4444' : i >= 9 ? '#f59e0b' : i >= 5 ? '#38bdf8' : '#10b981';
                return (
                  <rect
                    key={i}
                    x={12 + i * 20.8}
                    y="30"
                    width="17"
                    height="27"
                    rx="3.5"
                    fill={active ? slotColor : '#0f172a'}
                    fillOpacity={active ? 0.92 : 0.7}
                    stroke={active ? slotColor : '#334155'}
                    strokeOpacity={active ? 1 : 0.6}
                    strokeWidth="1"
                  />
                );
              })}

              <text x="12" y="69" fontSize="9.2" fontFamily="ui-monospace, monospace" fill="#94a3b8">
                {sim.isBackpressure
                  ? '⚠ 队列接近爆仓！请增加算力格 / 开启 FP8 / 扩容 SRAM'
                  : sim.isStarved
                    ? '提示：弹匣偏空，核心吃不饱，可提高 REQ/s'
                    : `周期 #${dynamic?.cycleCount ?? 0} · 累计产出 ${Math.round(dynamic?.totalOutputTokens ?? 0).toLocaleString()} tok`}
              </text>

              {/* Overflow Red Drop Particles + Badge when Backpressure */}
              {sim.isBackpressure && (
                <g transform="translate(306, -4)">
                  {isFlowing &&
                    [0, 0.3, 0.6].map((delay, i) => (
                      <circle
                        key={i}
                        className="cfb-drop"
                        cx={i * 11 - 6}
                        cy="6"
                        r="3.8"
                        fill="#ef4444"
                        style={{ animationDelay: `${delay}s` }}
                      />
                    ))}
                  <rect x="-44" y="-22" width="96" height="20" rx="10" fill="#991b1b" stroke="#f87171" strokeWidth="1.2" />
                  <text x="4" y="-8.5" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fee2e2">
                    {sim.dropRateTokS > 0.5 ? `丢包 -${Math.round(sim.dropRateTokS)}/s` : '背压拥堵!'}
                  </text>
                </g>
              )}
            </g>

            {/* 4.4 Output Throughput Telemetry Pod */}
            <g transform="translate(776, 391)">
              <rect
                width="174"
                height="76"
                rx="10"
                fill={sim.isShutdown ? '#2a0c10' : '#05221d'}
                stroke={sim.isShutdown ? '#ef4444' : '#10b981'}
                strokeWidth="1.5"
              />
              <text x="12" y="20" fontSize="10.2" fontWeight="700" fill={sim.isShutdown ? '#fca5a5' : '#6ee7b7'}>
                ⚡ 实时吞吐产出
              </text>
              <text
                x="12"
                y="45"
                fontSize="21"
                fontWeight="800"
                fontFamily="ui-monospace, monospace"
                fill={sim.isShutdown ? '#f87171' : '#f8fafc'}
              >
                {`${Math.round(sim.outputTokS)}`}
                <tspan fontSize="10.5" fontWeight="700" fill={sim.isShutdown ? '#fca5a5' : '#34d399'} dx="4">
                  TOK/S
                </tspan>
              </text>
              {/* Efficiency + utilization mini bar */}
              <rect x="12" y="54" width="76" height="5" rx="2.5" fill="#061614" />
              <rect
                x="12"
                y="54"
                width={Math.round((clamp(sim.computeUtilPct, 0, 100) / 100) * 76)}
                height="5"
                rx="2.5"
                fill={sim.isShutdown ? '#ef4444' : '#10b981'}
              />
              <text
                x="162"
                y="62"
                textAnchor="end"
                fontSize="10"
                fontWeight="700"
                fontFamily="ui-monospace, monospace"
                fill="#6ee7b7"
              >
                {`${sim.tokPerJoule.toFixed(2)} TOK/J`}
              </text>
            </g>
          </g>
        </svg>

        {/* ================= THERMAL SHUTDOWN BREAKER OVERLAY ================= */}
        {sim.isShutdown && (
          <div
            className="absolute z-20 rounded-2xl border-2 border-red-400/85 bg-red-950/88 backdrop-blur-[3px] flex flex-col items-center justify-center p-4 text-center shadow-[0_0_40px_rgba(239,68,68,0.45)]"
            style={{
              left: '22.8%',
              right: '22.8%',
              top: '5.5%',
              bottom: '36.5%',
            }}
          >
            <AlertOctagon className="h-9 w-9 text-red-300 mb-1.5 animate-pulse" />
            <div className="text-[16px] sm:text-[18px] font-extrabold text-white tracking-tight">
              熔断闸门断开 · 过热停机保护
            </div>
            <p className="mt-1 text-[12px] sm:text-[12.5px] text-red-100/90 max-w-md leading-relaxed">
              结温曾触及 <strong>105°C</strong>（当前 <strong>{sim.tempC.toFixed(1)}°C</strong>），产出强制归零。
              降至 <strong>&lt;80°C</strong> 自动合闸重启（或 <strong>&lt;92°C</strong> 手动重启）。
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onApplyDiagnosisPatch}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white text-red-900 font-bold text-[12px] hover:bg-red-50 transition-transform active:scale-95"
              >
                <Droplets className="h-3.5 w-3.5" />
                一键升级冷板液冷并重启
              </button>
              <button
                type="button"
                onClick={onManualRestart}
                disabled={sim.tempC >= 92}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11.5px] font-semibold border transition-colors ${
                  sim.tempC < 92
                    ? 'border-red-200/75 bg-red-500/35 text-white hover:bg-red-500/50'
                    : 'border-red-400/30 bg-red-900/45 text-red-200/55 cursor-not-allowed'
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {sim.tempC < 92 ? '手动合闸重启' : '等待降温至 <92°C'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
