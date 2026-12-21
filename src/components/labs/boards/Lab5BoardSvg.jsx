import React from 'react';
import HardwareStageFrame from '../HardwareStageFrame';

const SVG_PALETTE = [
  '#0EA5E9', // sky
  '#34D399', // emerald
  '#A78BFA', // violet
  '#FBBF24', // amber
  '#F472B6', // pink
  '#22D3EE', // cyan
  '#A3E635', // lime
  '#FB923C', // orange
];

export default function Lab5BoardSvg({ sim, metrics }) {
  const {
    nextId,
    leftBlocks,
    leftRequests,
    leftOomCount,
    leftLastOom,
    rightBlocks,
    rightRequests,
    rightOomCount,
  } = sim;

  const totalAttempted = Math.max(0, nextId - 1);
  const leftFreeDead = !metrics.leftHasContiguous16 && metrics.leftFree > 0;
  const statusTone = leftLastOom
    ? 'danger'
    : leftRequests.length < rightRequests.length
      ? 'warn'
      : 'ok';
  const statusLabel = leftLastOom
    ? `传统爆仓拒接 (${leftOomCount} 次)`
    : rightRequests.length === 0
      ? '待机中 · 点击接入请求'
      : `vLLM 领先 +${Math.max(0, rightRequests.length - leftRequests.length)} 并发`;

  // Geometry for Right 8x8 Physical Sticky-Note Pool
  const gridX0 = 656;
  const gridY0 = 96;
  const cellW = 24;
  const cellH = 13;
  const gapX = 4;
  const gapY = 3;

  const blockCenter = (idx) => {
    const r = Math.floor(idx / 8);
    const c = idx % 8;
    return {
      x: gridX0 + c * (cellW + gapX) + cellW / 2,
      y: gridY0 + r * (cellH + gapY) + cellH / 2,
    };
  };

  // Up to 5 rows in the miniature Page Table IC chip
  const visibleReqs = rightRequests.slice(0, 5);
  const extraReqCount = Math.max(0, rightRequests.length - visibleReqs.length);

  // Build glowing route curves from Page Table IC right pins -> physical blocks
  const routeLines = [];
  visibleReqs.forEach((req, rowIdx) => {
    const pinX = 613;
    const pinY = 120 + rowIdx * 19;
    const color = SVG_PALETTE[req.colorIdx % SVG_PALETTE.length];
    // Connect first block and latest block to keep visual circuit crisp
    const picks = [];
    if (req.blocks.length > 0) picks.push(req.blocks[0]);
    if (req.blocks.length > 1) picks.push(req.blocks[req.blocks.length - 1]);
    picks.forEach((bIdx, k) => {
      const dst = blockCenter(bIdx);
      const midX = pinX + 20 + (k * 7);
      routeLines.push({
        key: `${req.id}-${bIdx}`,
        d: `M ${pinX} ${pinY} C ${midX} ${pinY}, ${dst.x - 18} ${dst.y}, ${dst.x - cellW / 2} ${dst.y}`,
        color,
      });
    });
  });

  const footerContent = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span>
        {leftLastOom ? (
          <>
            <strong className="text-red-300">实时告警：</strong>
            传统连续分配器因无法找到连续 16 格空槽，当场触发{' '}
            <span className="font-mono text-red-300">OOM 拒接</span>（内部预留浪费{' '}
            <span className="font-mono text-amber-300">{metrics.leftInternalWaste} 格</span>
            ）；右侧 vLLM 页表芯片仅按需贴便利贴，仍在零拒接平稳接客！
          </>
        ) : rightRequests.length === 0 ? (
          <>
            <strong className="text-sky-300">实时提示：</strong>
            点击下方「+ 新接入用户请求」或「一键演示高并发对比」，实时观察左侧连续槽位锁死 vs 右侧页表便利贴路由的差距。
          </>
        ) : (
          <>
            <strong className="text-emerald-300">实时对比：</strong>
            同一块 64 格显存池，传统连续模式浪费率{' '}
            <span className="font-mono text-rose-300">{metrics.leftWastePct.toFixed(1)}%</span>（{leftRequests.length} 人），
            vLLM 页表仅浪费{' '}
            <span className="font-mono text-emerald-300">{metrics.rightWastePct.toFixed(1)}%</span>（{rightRequests.length} 人），
            零散便利贴由路由芯片无缝拼装！
          </>
        )}
      </span>
      <span className="font-mono text-[10.5px] text-slate-400 shrink-0">
        总尝试请求 {totalAttempted} · 拒接 左{leftOomCount} / 右{rightOomCount}
      </span>
    </div>
  );

  return (
    <HardwareStageFrame
      badge="LIVE MMU"
      title="传统连续分配器 vs vLLM 页表便利贴路由芯片"
      subtitle="同卡 64 Block 显存池实时分流对比"
      statusTone={statusTone}
      statusLabel={statusLabel}
      footer={footerContent}
    >
      <svg
        viewBox="0 0 920 265"
        className="w-full h-auto select-none block"
        role="img"
        aria-label="传统连续分配外部碎片与 vLLM PagedAttention 页表路由对比硬件图"
      >
        <defs>
          <pattern id="l5-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill="#2A0F14" />
            <line x1="0" y1="0" x2="0" y2="8" stroke="#FB7185" strokeWidth="2.6" strokeOpacity="0.6" />
          </pattern>
          <pattern id="l5-hatch-ext" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
            <rect width="8" height="8" fill="#2B1805" />
            <line x1="0" y1="0" x2="0" y2="8" stroke="#F59E0B" strokeWidth="2.2" strokeOpacity="0.55" />
          </pattern>
        </defs>

        {/* === TOP: Request Splitter Dispatcher Bus === */}
        <g>
          {/* Left bus line */}
          <path
            d="M 380 28 L 228 28 L 228 60"
            fill="none"
            stroke={leftLastOom ? '#EF4444' : '#38BDF8'}
            strokeWidth="2.2"
            className={leftLastOom ? 'hw-dash-fast' : totalAttempted > 0 ? 'hw-dash' : undefined}
          />
          {/* Right bus line */}
          <path
            d="M 540 28 L 688 28 L 688 60"
            fill="none"
            stroke="#10B981"
            strokeWidth="2.2"
            className={totalAttempted > 0 ? 'hw-dash-fast' : undefined}
          />

          {/* Center Dispatcher Chip */}
          <rect x="378" y="12" width="164" height="32" rx="16" fill="#0B192E" stroke="#38BDF8" strokeOpacity="0.7" strokeWidth="1.3" />
          <circle cx="398" cy="28" r="4" fill="#38BDF8" className={totalAttempted > 0 ? 'hw-pulse' : undefined} />
          <text x="466" y="32" textAnchor="middle" fill="#E0F2FE" fontSize="10.5" fontFamily="monospace" fontWeight="700">
            请求分流总线 ({totalAttempted} 笔)
          </text>

          {/* Left bus bounce-back spark when OOM */}
          {leftLastOom && (
            <g>
              <circle cx="228" cy="54" r="9" fill="#EF4444" opacity="0.35" className="hw-pulse" />
              <path d="M 220 48 L 236 60 M 236 48 L 220 60" stroke="#FCA5A5" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          )}
        </g>

        {/* Center VS Divider */}
        <g>
          <line x1="460" y1="62" x2="460" y2="254" stroke="#334155" strokeWidth="1.2" strokeDasharray="4 4" />
          <rect x="444" y="146" width="32" height="22" rx="11" fill="#0F172A" stroke="#475569" strokeWidth="1.2" />
          <text x="460" y="160.5" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="monospace" fontWeight="800">
            VS
          </text>
        </g>

        {/* === LEFT HALF: Traditional Contiguous Memory Controller === */}
        <g>
          <rect
            x="18"
            y="60"
            width="422"
            height="194"
            rx="12"
            fill="#0A101E"
            stroke={leftLastOom ? '#EF4444' : '#64748B'}
            strokeWidth={leftLastOom ? 2 : 1.3}
            className={leftLastOom ? 'hw-pulse' : undefined}
          />
          <text x="34" y="81" fill="#FCA5A5" fontSize="11" fontFamily="sans-serif" fontWeight="800">
            传统连续内存控制器（锁死 16 格/人）
          </text>
          <rect
            x="312"
            y="68"
            width="114"
            height="18"
            rx="9"
            fill={metrics.leftWastePct > 35 ? '#450A0A' : '#1E293B'}
            stroke={metrics.leftWastePct > 35 ? '#F43F5E' : '#475569'}
            strokeWidth="1"
          />
          <text x="369" y="80" textAnchor="middle" fill={metrics.leftWastePct > 35 ? '#FDA4AF' : '#CBD5E1'} fontSize="9" fontFamily="monospace" fontWeight="700">
            浪费率 {metrics.leftWastePct.toFixed(0)}%
          </text>

          {/* 4 Contiguous 16-Block Lanes */}
          {[0, 1, 2, 3].map((lane) => {
            const ly = 98 + lane * 30;
            return (
              <g key={lane}>
                <text x="32" y={ly + 14} fill="#64748B" fontSize="8.5" fontFamily="monospace">
                  槽{lane + 1}
                </text>
                {Array.from({ length: 16 }).map((_, col) => {
                  const idx = lane * 16 + col;
                  const cell = leftBlocks[idx];
                  const bx = 56 + col * 23;
                  if (!cell) {
                    return (
                      <rect
                        key={idx}
                        x={bx}
                        y={ly}
                        width="20"
                        height="20"
                        rx="3"
                        fill={leftFreeDead ? 'url(#l5-hatch-ext)' : '#0F172A'}
                        stroke={leftFreeDead ? '#F59E0B' : '#1E293B'}
                        strokeDasharray={leftFreeDead ? '2 2' : undefined}
                        strokeWidth="0.9"
                      />
                    );
                  }
                  const color = SVG_PALETTE[cell.colorIdx % SVG_PALETTE.length];
                  if (cell.kind === 'used') {
                    return (
                      <g key={idx}>
                        <rect
                          x={bx}
                          y={ly}
                          width="20"
                          height="20"
                          rx="3"
                          fill={color}
                          stroke="#FFFFFF"
                          strokeOpacity="0.45"
                          strokeWidth="0.8"
                        />
                        <text
                          x={bx + 10}
                          y={ly + 13}
                          textAnchor="middle"
                          fill="#020617"
                          fontSize="7.5"
                          fontFamily="monospace"
                          fontWeight="800"
                        >
                          {cell.reqId}
                        </text>
                      </g>
                    );
                  }
                  // Reserved internal/external fragmentation dead slot
                  return (
                    <g key={idx}>
                      <rect
                        x={bx}
                        y={ly}
                        width="20"
                        height="20"
                        rx="3"
                        fill="url(#l5-hatch)"
                        stroke="#FB7185"
                        strokeOpacity="0.6"
                        strokeDasharray="2.5 2"
                        strokeWidth="0.9"
                      />
                      <text x={bx + 10} y={ly + 13} textAnchor="middle" fill="#FDA4AF" fontSize="7.5" fontFamily="monospace" fontWeight="700">
                        碎
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* OOM Rejected Stamp Badge when hit */}
          {leftLastOom && (
            <g transform="translate(229, 156)">
              <rect x="-86" y="-17" width="172" height="34" rx="17" fill="#7F1D1D" stroke="#F87171" strokeWidth="1.8" />
              <text x="0" y="4" textAnchor="middle" fill="#FEE2E2" fontSize="12" fontFamily="sans-serif" fontWeight="900">
                碎片爆仓拒接 · OOM
              </text>
            </g>
          )}

          {/* Legend & Counters Bottom */}
          <g>
            <rect x="32" y="226" width="10" height="10" rx="2" fill="#0EA5E9" />
            <text x="46" y="234.5" fill="#CBD5E1" fontSize="9" fontFamily="monospace">
              已用 {metrics.leftUsedCount}
            </text>
            <rect x="100" y="226" width="10" height="10" rx="2" fill="url(#l5-hatch)" stroke="#FB7185" strokeWidth="0.8" />
            <text x="114" y="234.5" fill="#FDA4AF" fontSize="9" fontFamily="monospace">
              占座死角 {metrics.leftInternalWaste}
            </text>
            <text x="424" y="234.5" textAnchor="end" fill={leftOomCount > 0 ? '#FCA5A5' : '#94A3B8'} fontSize="9" fontFamily="monospace" fontWeight="700">
              并发 {leftRequests.length} 人 · 拒接 {leftOomCount} 次
            </text>
          </g>
        </g>

        {/* === RIGHT HALF: vLLM PagedAttention Page Table Router Chip === */}
        <g>
          <rect
            x="480"
            y="60"
            width="422"
            height="194"
            rx="12"
            fill="#07131B"
            stroke="#10B981"
            strokeOpacity="0.65"
            strokeWidth="1.4"
          />
          <text x="496" y="81" fill="#6EE7B7" fontSize="11" fontFamily="sans-serif" fontWeight="800">
            vLLM PagedAttention（页表便利贴芯片）
          </text>
          <rect x="772" y="68" width="114" height="18" rx="9" fill="#064E3B" stroke="#34D399" strokeWidth="1" />
          <text x="829" y="80" textAnchor="middle" fill="#A7F3D0" fontSize="9" fontFamily="monospace" fontWeight="700">
            浪费率 {metrics.rightWastePct > 0 ? '<4%' : '0%'} ({metrics.rightWastePct.toFixed(1)}%)
          </text>

          {/* Small Page Table Router IC */}
          <rect x="494" y="96" width="116" height="122" rx="8" fill="#0B1928" stroke="#38BDF8" strokeOpacity="0.7" strokeWidth="1.2" />
          <text x="552" y="109" textAnchor="middle" fill="#7DD3FC" fontSize="8.5" fontFamily="monospace" fontWeight="700">
            Page Table 芯片
          </text>
          <line x1="502" y1="114" x2="602" y2="114" stroke="#1E3A5F" strokeWidth="0.9" />

          {visibleReqs.length === 0 ? (
            <text x="552" y="162" textAnchor="middle" fill="#64748B" fontSize="8.5" fontFamily="monospace">
              等待映射请求...
            </text>
          ) : (
            visibleReqs.map((req, rowIdx) => {
              const ry = 123 + rowIdx * 19;
              const color = SVG_PALETTE[req.colorIdx % SVG_PALETTE.length];
              return (
                <g key={req.id}>
                  <circle cx="504" cy={ry - 3} r="3" fill={color} />
                  <text x="512" y={ry} fill="#E2E8F0" fontSize="8" fontFamily="monospace" fontWeight="700">
                    R{req.id} → {req.blocks.length}块
                  </text>
                  {/* Output terminal pin on right edge */}
                  <rect x="607" y={ry - 6} width="6" height="6" rx="1" fill={color} />
                </g>
              );
            })
          )}
          {extraReqCount > 0 && (
            <text x="552" y="213" textAnchor="middle" fill="#34D399" fontSize="8" fontFamily="monospace">
              +{extraReqCount} 组活跃映射...
            </text>
          )}

          {/* Glowing Routing Wires */}
          <g>
            {routeLines.map((rl) => (
              <path
                key={rl.key}
                d={rl.d}
                fill="none"
                stroke={rl.color}
                strokeWidth="1.4"
                strokeOpacity="0.82"
                className="hw-dash"
              />
            ))}
          </g>

          {/* Right 8x8 Physical Sticky-Note Blocks */}
          <g>
            {rightBlocks.map((cell, idx) => {
              const r = Math.floor(idx / 8);
              const c = idx % 8;
              const bx = gridX0 + c * (cellW + gapX);
              const by = gridY0 + r * (cellH + gapY);
              if (!cell) {
                return (
                  <rect
                    key={idx}
                    x={bx}
                    y={by}
                    width={cellW}
                    height={cellH}
                    rx="2.5"
                    fill="#0D1924"
                    stroke="#1E293B"
                    strokeWidth="0.8"
                  />
                );
              }
              const color = SVG_PALETTE[cell.colorIdx % SVG_PALETTE.length];
              return (
                <g key={idx}>
                  <rect
                    x={bx}
                    y={by}
                    width={cellW}
                    height={cellH}
                    rx="2.5"
                    fill={color}
                    stroke="#FFFFFF"
                    strokeOpacity="0.45"
                    strokeWidth="0.7"
                  />
                  <text
                    x={bx + cellW / 2}
                    y={by + cellH / 2 + 2.8}
                    textAnchor="middle"
                    fill="#020617"
                    fontSize="7"
                    fontFamily="monospace"
                    fontWeight="800"
                  >
                    R{cell.reqId}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Bottom Summary */}
          <g>
            <text x="496" y="238" fill="#6EE7B7" fontSize="9" fontFamily="monospace">
              已贴便利贴 {metrics.rightUsedCount}/64 · 空闲 {metrics.rightFree} 格
            </text>
            <text x="886" y="238" textAnchor="end" fill="#A7F3D0" fontSize="9" fontFamily="monospace" fontWeight="700">
              并发 {rightRequests.length} 人 · 拒接 {rightOomCount} 次
            </text>
          </g>
        </g>
      </svg>
    </HardwareStageFrame>
  );
}
