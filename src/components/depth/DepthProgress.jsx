import React from 'react';
import { DEPTH_ORDER, getDepthStyle } from './depthStyles';
import { DepthMeter } from './DepthBadge';

/** Thin progress bar (h-1). */
export function DepthBar({ depth, pct, className = '' }) {
  const s = getDepthStyle(depth);
  return (
    <div className={`h-1 w-full rounded-full bg-surface-2 overflow-hidden ${className}`}>
      <div className={`h-full rounded-full ${s.bar} transition-[width] duration-500`} style={{ width: `${pct}%` }} />
    </div>
  );
}

/**
 * variant 'compact': 3 columns (sidebar). 'cards': 3 cards (Portfolio).
 * stats = getDepthStats(completed). activeDepth highlights one column.
 */
export default function DepthProgress({ stats, variant = 'compact', activeDepth = 'all', onSelect }) {
  if (variant === 'cards') {
    return (
      <div className="grid sm:grid-cols-3 gap-3">
        {DEPTH_ORDER.map((d) => {
          const s = getDepthStyle(d);
          const st = stats[d];
          return (
            <div key={d} className="rounded-xl border border-line bg-surface/80 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${s.text}`}>
                  <DepthMeter depth={d} /> {s.label}
                </span>
                <span className="text-[11px] font-mono text-fg-subtle">{s.duration}</span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-mono font-bold text-fg tabular-nums">{st.done}</span>
                <span className="text-xs font-mono text-fg-subtle">/ {st.total} 课 · {st.pct}%</span>
              </div>
              <DepthBar depth={d} pct={st.pct} />
            </div>
          );
        })}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-3 gap-2">
      {DEPTH_ORDER.map((d) => {
        const s = getDepthStyle(d);
        const st = stats[d];
        const dim = activeDepth !== 'all' && activeDepth !== d;
        return (
          <button
            key={d}
            type="button"
            onClick={() => onSelect && onSelect(d)}
            title={`${s.label}：已学 ${st.done}/${st.total}`}
            className={`text-left space-y-1 rounded-md px-1 py-0.5 transition-opacity ${dim ? 'opacity-40 hover:opacity-80' : ''}`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-medium ${s.text}`}>{s.short}</span>
              <span className="text-[10px] font-mono text-fg-subtle tabular-nums">{st.done}/{st.total}</span>
            </div>
            <DepthBar depth={d} pct={st.pct} />
          </button>
        );
      })}
    </div>
  );
}
