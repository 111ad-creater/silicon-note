import React from 'react';
import { Sprout, Route, Infinity as InfinityIcon, Atom, Factory, Sparkles } from 'lucide-react';
import { getDepthStyle } from './depthStyles';

export const DEPTH_ICONS = { intro: Sprout, advanced: Route, principal: InfinityIcon };

export function DepthMeter({ depth, className = '' }) {
  const s = getDepthStyle(depth);
  return (
    <span aria-hidden="true" className={`inline-flex items-end gap-[2px] h-3 shrink-0 ${className}`}>
      {[5, 8, 11].map((h, i) => (
        <span
          key={h}
          style={{ height: h }}
          className={`w-[3px] rounded-[1px] ${i < s.level ? s.solid : 'bg-fg-subtle/25'}`}
        />
      ))}
    </span>
  );
}

/** size: 'xs' (meter only) | 'sm' (meter + short) | 'md' (meter + label · duration) */
export function DepthBadge({ depth, size = 'sm', className = '' }) {
  const s = getDepthStyle(depth);
  if (size === 'xs') {
    return (
      <span title={`${s.label} · ${s.duration}`} className={`inline-flex ${className}`}>
        <DepthMeter depth={depth} />
        <span className="sr-only">{s.label}</span>
      </span>
    );
  }
  const geom = size === 'md' ? 'h-6 px-2 gap-1.5 text-xs' : 'h-5 px-1.5 gap-1 text-[11px]';
  return (
    <span
      title={`${s.label} · ${s.duration}`}
      className={`inline-flex items-center rounded-md border font-medium whitespace-nowrap ${geom} ${s.soft} ${s.border} ${s.text} ${className}`}
    >
      <DepthMeter depth={depth} />
      {size === 'md' ? (
        <span>
          {s.label}
          <span className="opacity-60 font-mono"> · {s.duration}</span>
        </span>
      ) : (
        <span>{s.short}</span>
      )}
    </span>
  );
}

export const STABILITY_META = {
  fundamental: { label: '常青 · 底层物理', icon: Atom, hint: '知识半衰期很长：物理与体系结构规律' },
  established: { label: '工业标配 · 生产', icon: Factory, hint: '当前工业界主流做法' },
  emerging: { label: '前沿演进 · 2026', icon: Sparkles, hint: '快速变化中，注意时效' },
};

export function StabilityChip({ tier, className = '' }) {
  const m = STABILITY_META[tier];
  if (!m) return null;
  const Icon = m.icon;
  return (
    <span
      title={`知识稳定度：${m.hint}`}
      className={`inline-flex items-center gap-1 h-6 px-2 rounded-md border border-dashed border-line-strong text-[11px] font-medium text-fg-muted whitespace-nowrap ${className}`}
    >
      <Icon className="w-3 h-3" />
      <span>{m.label}</span>
    </span>
  );
}
