import React from 'react';

/**
 * Shared Dark-PCB Hardware Visual Theater shell matching Lab 13's iconic aesthetic.
 * Ensures visual unity across Lab 1 ~ Lab 13 in both Dark and Light site themes.
 */
export default function HardwareStageFrame({
  badge = 'LIVE PCB',
  title,
  subtitle,
  statusLabel,
  statusTone = 'ok', // 'ok' | 'info' | 'warn' | 'danger'
  rightMeta = null,
  footer = null,
  children,
}) {
  const toneClass =
    statusTone === 'danger'
      ? 'border-red-400/65 bg-red-500/20 text-red-200'
      : statusTone === 'warn'
        ? 'border-amber-400/65 bg-amber-500/20 text-amber-200'
        : statusTone === 'info'
          ? 'border-sky-400/55 bg-sky-500/18 text-sky-200'
          : 'border-emerald-400/55 bg-emerald-500/18 text-emerald-200';

  const dotClass =
    statusTone === 'danger'
      ? 'bg-red-400'
      : statusTone === 'warn'
        ? 'bg-amber-400'
        : statusTone === 'info'
          ? 'bg-sky-400'
          : 'bg-emerald-400';

  return (
    <div
      className="relative rounded-2xl border border-slate-700/75 p-3 sm:p-4 overflow-hidden text-slate-100 shadow-lg"
      style={{
        background:
          'radial-gradient(circle at 50% 15%, rgba(14,165,233,0.13) 0%, rgba(10,16,30,0.97) 54%, #050811 100%)',
      }}
    >
      <style>{`
        @keyframes hw-dash-flow {
          from { stroke-dashoffset: 36; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes hw-pulse {
          0%, 100% { opacity: 0.95; }
          50% { opacity: 0.42; }
        }
        @keyframes hw-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes hw-alert {
          0%, 100% { box-shadow: 0 0 0 0 rgba(239,68,68,0.42); }
          50% { box-shadow: 0 0 18px 2px rgba(239,68,68,0.58); }
        }
        .hw-dash {
          stroke-dasharray: 8 10;
          animation: hw-dash-flow 1.15s linear infinite;
        }
        .hw-dash-fast {
          stroke-dasharray: 7 9;
          animation: hw-dash-flow 0.62s linear infinite;
        }
        .hw-dash-slow {
          stroke-dasharray: 6 12;
          animation: hw-dash-flow 2.1s linear infinite;
        }
        .hw-pulse {
          animation: hw-pulse 1.35s ease-in-out infinite;
        }
        .hw-spin {
          transform-box: fill-box;
          transform-origin: center;
          animation: hw-spin 1.6s linear infinite;
        }
        .hw-alert {
          animation: hw-alert 1.25s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .hw-dash, .hw-dash-fast, .hw-dash-slow, .hw-pulse, .hw-spin, .hw-alert {
            animation: none !important;
          }
        }
      `}</style>

      {/* Subtle PCB Etched Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundSize: '24px 24px',
          backgroundImage:
            'linear-gradient(to right, rgba(56,189,248,0.24) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.24) 1px, transparent 1px)',
        }}
      />

      {/* Top PCB Chrome Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-700/60">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider uppercase border border-sky-400/40 bg-sky-500/15 text-sky-300 shrink-0">
            {badge}
          </span>
          {title && (
            <h3 className="text-[13px] sm:text-[14px] font-bold text-slate-100 tracking-tight truncate">
              {title}
            </h3>
          )}
          {subtitle && (
            <span className="text-[11px] font-mono text-slate-300/90 hidden md:inline truncate">
              · {subtitle}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {rightMeta}
          {statusLabel && (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border ${toneClass} ${
                statusTone === 'danger' ? 'hw-alert' : ''
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${dotClass} hw-pulse`} />
              <span>{statusLabel}</span>
            </span>
          )}
        </div>
      </div>

      {/* Interactive Live SVG Canvas Slot */}
      <div className="relative z-10">{children}</div>

      {/* Optional Bottom Plain-Chinese Live Verdict / Legend */}
      {footer && (
        <div className="relative z-10 mt-2.5 pt-2.5 border-t border-slate-800/90 text-[11.5px] text-slate-300">
          {footer}
        </div>
      )}
    </div>
  );
}
