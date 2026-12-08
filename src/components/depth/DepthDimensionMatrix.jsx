import React from 'react';
import { DEPTH_DIMENSIONS, DEPTH_ORDER, DEPTH_TRACKS } from '../../data/depthTracks';
import { getDepthStyle } from './depthStyles';
import { DepthMeter } from './DepthBadge';

const ACTIVE_COL_TINT = {
  intro: 'bg-depth-1/[0.06]',
  advanced: 'bg-depth-2/[0.06]',
  principal: 'bg-depth-3/[0.08]',
};

export default function DepthDimensionMatrix({
  activeDepth = null,
  onSelectDepth,
  className = '',
}) {
  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="text-xs font-medium text-fg">
          三阶纵深差异矩阵 · <span className="text-fg-muted font-normal">不是简单 / 中等 / 困难，而是五维认知海拔跃迁</span>
        </div>
        <span className="text-[11px] font-mono text-fg-subtle">
          5 Axes × 3 Strata
        </span>
      </div>

      {/* Desktop: 4-column comparison table */}
      <div className="hidden md:block rounded-xl border border-line-soft overflow-hidden bg-surface">
        <table className="w-full table-fixed text-left border-collapse text-[12.5px]">
          <colgroup>
            <col style={{ width: '15%' }} />
            <col style={{ width: '28.34%' }} />
            <col style={{ width: '28.33%' }} />
            <col style={{ width: '28.33%' }} />
          </colgroup>
          <thead className="bg-surface-2/60 border-b border-line-soft">
            <tr>
              <th className="px-3.5 py-2.5 align-top sn-eyebrow text-fg-subtle break-words [overflow-wrap:anywhere]">
                对比维度
              </th>
              {DEPTH_ORDER.map((d) => {
                const s = getDepthStyle(d);
                const track = DEPTH_TRACKS[d];
                const isColActive = activeDepth === d;
                return (
                  <th
                    key={d}
                    className={`px-3.5 py-2.5 align-top transition-colors break-words [overflow-wrap:anywhere] ${
                      isColActive ? ACTIVE_COL_TINT[d] : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectDepth?.(d)}
                      className="text-left group focus:outline-none"
                    >
                      <span className={`inline-flex items-center gap-1.5 font-semibold ${s.text} group-hover:underline`}>
                        <DepthMeter depth={d} />
                        <span>{s.label}</span>
                      </span>
                      <span className="block text-[11px] font-normal text-fg-subtle mt-0.5">
                        {track?.layerName}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {DEPTH_DIMENSIONS.map((row) => (
              <tr key={row.id} className="hover:bg-surface-2/30 transition-colors">
                <th className="px-3.5 py-3 text-left align-top font-medium text-fg break-words [overflow-wrap:anywhere]">
                  <div>{row.label}</div>
                  <div className="text-[10.5px] font-mono font-normal text-fg-subtle mt-0.5">
                    {row.enLabel}
                  </div>
                </th>
                {DEPTH_ORDER.map((d) => {
                  const isColActive = activeDepth === d;
                  return (
                    <td
                      key={d}
                      className={`px-3.5 py-3 align-top leading-5 text-fg-muted transition-colors break-words [overflow-wrap:anywhere] ${
                        isColActive ? `${ACTIVE_COL_TINT[d]} text-fg` : ''
                      }`}
                    >
                      {row[d]}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: stacked dimension cards with 3 color-coded rows */}
      <div className="md:hidden space-y-2.5">
        {DEPTH_DIMENSIONS.map((row) => (
          <div
            key={row.id}
            className="rounded-xl border border-line-soft bg-surface p-3.5 space-y-2"
          >
            <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b border-line-soft">
              <span className="text-xs font-semibold text-fg">{row.label}</span>
              <span className="text-[10.5px] font-mono text-fg-subtle">{row.enLabel}</span>
            </div>
            <div className="space-y-1.5">
              {DEPTH_ORDER.map((d) => {
                const s = getDepthStyle(d);
                const isColActive = activeDepth === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onSelectDepth?.(d)}
                    className={`w-full text-left rounded-lg px-2.5 py-2 border transition-colors ${
                      isColActive
                        ? `${s.tint} ${s.border}`
                        : 'border-line-soft bg-well/60 hover:bg-surface-2/60'
                    }`}
                  >
                    <div className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${s.text}`}>
                      <DepthMeter depth={d} />
                      <span>{s.short} · {DEPTH_TRACKS[d]?.layerName}</span>
                    </div>
                    <p className="mt-1 text-xs leading-5 text-fg-muted">{row[d]}</p>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
