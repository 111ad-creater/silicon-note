import React from 'react';
import HardwareStageFrame from '../HardwareStageFrame';

const HBM_CAPACITY_GB = 80;
const MODEL_WEIGHTS_GB = 16;
const CHIP_PEAK_TFLOPS = 312;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export default function Lab1BoardSvg({
  contextK,
  concurrency,
  bandwidthGBs,
  attentionId,
  agenticMode,
  agenticFp8Prefetch,
  sim,
}) {
  const isOOM = sim.isOOM;
  const isSloBreach = sim.isSloBreach;
  const agenticBlocked = agenticMode && !agenticFp8Prefetch;

  // Dynamic pipe dimensions & animation speed driven by HBM bandwidth (500..3000 GB/s)
  const bwNorm = clamp((bandwidthGBs - 500) / 2500, 0, 1);
  const pipeOuterH = 14 + bwNorm * 16; // 14..30px
  const pipeInnerW = 3 + bwNorm * 6; // 3..9px
  const flowDurSec = (2.1 - bwNorm * 1.55).toFixed(2); // 2.10s .. 0.55s
  const pulseClass = isOOM ? '' : bwNorm >= 0.65 ? 'hw-dash-fast' : bwNorm >= 0.25 ? 'hw-dash' : 'hw-dash-slow';

  // HBM 3D cabinet inner shelf geometry (0 .. 80 GB mapped linearly)
  const shelfX = 62;
  const shelfW = 146;
  const shelfTop = 58;
  const shelfBot = 214;
  const shelfH = shelfBot - shelfTop; // 156px

  const weightsH = (MODEL_WEIGHTS_GB / HBM_CAPACITY_GB) * shelfH; // 31.2px
  const weightsY = shelfBot - weightsH;
  const kvHeightRaw = (sim.kvCacheGB / HBM_CAPACITY_GB) * shelfH;
  const maxVisualKvH = shelfH - weightsH + 14; // allow slight dramatic overflow above red line on OOM
  const kvH = Math.min(maxVisualKvH, Math.max(sim.kvCacheGB > 0.2 ? 6 : 2, kvHeightRaw));
  const kvY = weightsY - kvH;

  // Colors for KV stack based on OOM & attention mode
  const kvPalette = isOOM
    ? { fillTop: '#f97316', fillBot: '#dc2626', stroke: '#fca5a5', label: '#fef2f2', tag: '爆仓!' }
    : attentionId === 'mla'
      ? { fillTop: '#22d3ee', fillBot: '#0284c7', stroke: '#a5f3fc', label: '#ecfeff', tag: 'MLA 浓缩' }
      : attentionId === 'mha'
        ? { fillTop: '#fbbf24', fillBot: '#d97706', stroke: '#fde68a', label: '#fffbeb', tag: 'MHA 膨胀' }
        : { fillTop: '#34d399', fillBot: '#059669', stroke: '#a7f3d0', label: '#ecfdf5', tag: 'GQA 拼桌' };

  // Main pipe center Y
  const pipeCenterY = 104;

  // TPOT semicircular gauge (right chip)
  const gaugeCx = 824;
  const gaugeCy = 128;
  const gaugeR = 40;
  const tpotDisplayMax = 100; // 0..100ms arc, red line at 50ms (top center = -90deg!)
  const tpotVal = isOOM ? tpotDisplayMax : clamp(sim.stepTimeMs, 0, tpotDisplayMax);
  const tpotRatio = tpotVal / tpotDisplayMax;
  const angleRad = Math.PI - tpotRatio * Math.PI; // PI (left) -> 0 (right)
  const needleX = gaugeCx + Math.cos(angleRad) * (gaugeR - 5);
  const needleY = gaugeCy - Math.sin(angleRad) * (gaugeR - 5);
  const gaugeColor = isOOM || isSloBreach ? '#f43f5e' : sim.stepTimeMs >= 35 ? '#f59e0b' : '#10b981';

  // Arc length helper for semicircle
  const semiCircumference = Math.PI * gaugeR;
  const arcOffset = semiCircumference * (1 - tpotRatio);

  // Heartbeat core speed based on per-user tok/s
  const corePulseDur = isOOM ? '0s' : `${clamp(2.2 - sim.perUserTps / 45, 0.35, 1.8).toFixed(2)}s`;

  // Status tone & badge
  let statusTone = 'ok';
  let statusLabel = '显存健康 · 流畅吐字';
  if (isOOM) {
    statusTone = 'danger';
    statusLabel = `OOM 爆仓 · 超出 ${(sim.totalMemGB - HBM_CAPACITY_GB).toFixed(1)} GB`;
  } else if (agenticBlocked) {
    statusTone = 'warn';
    statusLabel = 'Storage I/O 墙阻塞 · 等外部拉取';
  } else if (isSloBreach) {
    statusTone = 'warn';
    statusLabel = `TPOT ${sim.stepTimeMs.toFixed(1)}ms · 突破 50ms 红线`;
  } else if (sim.bottleneckStatus === 'compute') {
    statusTone = 'info';
    statusLabel = 'Compute-Bound · 算力吃满';
  }

  // Dynamic plain-Chinese causal verdict footer
  let footerText = '';
  if (isOOM) {
    footerText = `🛑 80GB 书柜已经被 ${sim.kvCacheGB.toFixed(1)} GB 的「备忘录 (KV Cache)」+ 16 GB 权重彻底撑爆！总线断路停摆，立刻切到 GQA / DeepSeek MLA 或降低并发。`;
  } else if (agenticMode && !agenticFp8Prefetch) {
    footerText = `🧱 100K 多轮 Agent 历史 KV 卸载到外部 DRAM/SSD 池后，限流阀被塞满（I/O 占耗时 70%），GPU 只能干等！点上方「开启 FP8 KV + 异步预取」打开阀门。`;
  } else if (agenticMode && agenticFp8Prefetch) {
    footerText = `🚀 开启 FP8 KV 压缩（体积减半）+ RDMA 异步预取后，外部 I/O 限流阀彻底畅通，TTFT 从 640ms 骤降到 210ms，吐字引擎恢复满血！`;
  } else if (sim.memTimeMs > sim.compTimeMs) {
    const idlePct = Math.max(0, 100 - (sim.compTimeMs / sim.memTimeMs) * 100).toFixed(0);
    footerText = `🚚 每吐一个字，搬运数据花 ${sim.memTimeMs.toFixed(2)}ms、算力只需 ${sim.compTimeMs.toFixed(2)}ms——大脑约 ${idlePct}% 的时间都在等 HBM 送货，拉高带宽或并发可加速！`;
  } else {
    footerText = `🔥 并发 ${concurrency} 路把搬运数据充分复用，算力耗时 (${sim.compTimeMs.toFixed(2)}ms) 追平并反超搬运 (${sim.memTimeMs.toFixed(2)}ms)，成功进入 Compute-Bound 甜点区！`;
  }

  return (
    <HardwareStageFrame
      badge="LAB 01 · LIVE PCB"
      title="HBM 显存书柜 → 高速总线管道 → Tensor Core 吐字引擎"
      subtitle={`${sim.mode.short} · ${contextK}K · ${concurrency}路并发 · ${bandwidthGBs} GB/s`}
      statusLabel={statusLabel}
      statusTone={statusTone}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>{footerText}</span>
          <span className="font-mono text-[10.5px] text-slate-400 shrink-0">
            总显存 {sim.totalMemGB.toFixed(1)}/80GB · 吞吐 {isOOM ? '中断' : `${sim.totalThroughputTps.toFixed(0)} tok/s`}
          </span>
        </div>
      }
    >
      <div className="w-full overflow-x-auto scrollbar-none">
        <svg
          viewBox="0 0 920 270"
          className="block w-full min-w-[680px] h-auto select-none"
          role="img"
          aria-label="HBM 显存书柜到高速总线管道再到 Tensor Core 吐字引擎的实时电路图"
        >
          <defs>
            <linearGradient id="l1-kv-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={kvPalette.fillTop} />
              <stop offset="100%" stopColor={kvPalette.fillBot} />
            </linearGradient>
            <linearGradient id="l1-wt-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
            <linearGradient id="l1-pipe-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="50%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
            <linearGradient id="l1-chip-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#111c33" />
              <stop offset="100%" stopColor="#070d19" />
            </linearGradient>
            <filter id="l1-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle mounting holes & etched background traces */}
          {[
            [12, 12],
            [908, 12],
            [12, 258],
            [908, 258],
          ].map(([cx, cy], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r="5" fill="#0b1323" stroke="#ca8a04" strokeWidth="1.2" strokeOpacity="0.65" />
              <circle cx={cx} cy={cy} r="2" fill="#050811" />
            </g>
          ))}
          <g fill="none" stroke="#1e3a5f" strokeWidth="1" strokeOpacity="0.45">
            <path d="M 24,26 H 248 L 264,42" />
            <path d="M 656,26 H 896" />
            <path d="M 24,242 H 248" />
            <path d="M 656,242 H 896" />
          </g>

          {/* ==================== LEFT: 80GB HBM 3D BOOKSHELF ==================== */}
          <g>
            {/* Outer cabinet title */}
            <text
              x="135"
              y="22"
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="800"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill={isOOM ? '#fca5a5' : '#bae6fd'}
              letterSpacing="0.5"
            >
              80GB HBM 立体书柜
            </text>

            {/* 3D Side & Top bevel */}
            <polygon
              points="52,48 64,38 220,38 208,48"
              fill={isOOM ? '#3f1116' : '#132238'}
              stroke={isOOM ? '#ef4444' : '#334155'}
              strokeWidth="1.2"
            />
            <polygon
              points="208,48 220,38 220,210 208,220"
              fill={isOOM ? '#2d0b10' : '#0b1526'}
              stroke={isOOM ? '#dc2626' : '#334155'}
              strokeWidth="1.2"
            />

            {/* Cabinet Main Front Chassis */}
            <rect
              x="52"
              y="48"
              width="166"
              height="172"
              rx="6"
              fill="#070e1c"
              stroke={isOOM ? '#ef4444' : '#38bdf8'}
              strokeWidth={isOOM ? 2 : 1.4}
              strokeOpacity={isOOM ? 0.95 : 0.65}
            />

            {/* Inner shelf cavity */}
            <rect x={shelfX} y={shelfTop} width={shelfW} height={shelfH} rx="3" fill="#040914" stroke="#1e293b" strokeWidth="1" />

            {/* Shelf level divider lines (20, 40, 60 GB) */}
            {[20, 40, 60].map((gb) => {
              const ly = shelfBot - (gb / HBM_CAPACITY_GB) * shelfH;
              return (
                <line
                  key={gb}
                  x1={shelfX + 2}
                  y1={ly}
                  x2={shelfX + shelfW - 2}
                  y2={ly}
                  stroke="#1e293b"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />
              );
            })}

            {/* Left Capacity Ticks */}
            {[
              { gb: 0, label: '0G', color: '#64748b' },
              { gb: 40, label: '40G', color: '#64748b' },
              { gb: 80, label: '80G', color: isOOM ? '#fb7185' : '#f87171' },
            ].map((t) => {
              const ty = shelfBot - (t.gb / HBM_CAPACITY_GB) * shelfH;
              return (
                <g key={t.gb}>
                  <line x1={shelfX - 8} y1={ty} x2={shelfX} y2={ty} stroke={t.color} strokeWidth="1.2" />
                  <text
                    x={shelfX - 12}
                    y={ty + 3.5}
                    textAnchor="end"
                    fontSize="9.5"
                    fontWeight={t.gb === 80 ? '800' : '600'}
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fill={t.color}
                  >
                    {t.label}
                  </text>
                </g>
              );
            })}

            {/* 16GB Fixed Model Weight Blue Bricks */}
            <g>
              <rect
                x={shelfX + 4}
                y={weightsY}
                width={shelfW - 8}
                height={weightsH - 1}
                rx="3"
                fill="url(#l1-wt-grad)"
                stroke="#7dd3fc"
                strokeWidth="1"
              />
              {/* Brick seam lines */}
              <line x1={shelfX + shelfW / 2} y1={weightsY + 2} x2={shelfX + shelfW / 2} y2={shelfBot - 2} stroke="#0284c7" strokeWidth="1" />
              <line x1={shelfX + 6} y1={weightsY + weightsH / 2} x2={shelfX + shelfW - 6} y2={weightsY + weightsH / 2} stroke="#0284c7" strokeWidth="0.9" />
              <text
                x={shelfX + shelfW / 2}
                y={weightsY + weightsH / 2 + 3.5}
                textAnchor="middle"
                fontSize="10"
                fontWeight="800"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill="#041827"
              >
                模型权重 16GB
              </text>
            </g>

            {/* Dynamic KV Cache Stack */}
            <g>
              <rect
                x={shelfX + 4}
                y={kvY}
                width={shelfW - 8}
                height={Math.max(4, kvH - 1)}
                rx="3"
                fill="url(#l1-kv-grad)"
                stroke={kvPalette.stroke}
                strokeWidth="1.2"
                filter={isOOM ? 'url(#l1-glow)' : undefined}
              />
              {/* Stacked memo stripes proportional to height */}
              {kvH >= 20 &&
                Array.from({ length: Math.min(8, Math.floor(kvH / 12)) }).map((_, i) => {
                  const sy = weightsY - 12 * (i + 1);
                  if (sy <= kvY + 4) return null;
                  return (
                    <line
                      key={i}
                      x1={shelfX + 10}
                      y1={sy}
                      x2={shelfX + shelfW - 10}
                      y2={sy}
                      stroke="#ffffff"
                      strokeOpacity="0.24"
                      strokeWidth="1"
                    />
                  );
                })}
              {/* KV Label inside if tall enough, else neatly right beside shelf */}
              {kvH >= 22 ? (
                <>
                  <text
                    x={shelfX + shelfW / 2}
                    y={kvY + kvH / 2 + (kvH >= 36 ? -2 : 3.5)}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="800"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fill={kvPalette.label}
                  >
                    {`KV ${sim.kvCacheGB.toFixed(1)}G`}
                  </text>
                  {kvH >= 36 && (
                    <text
                      x={shelfX + shelfW / 2}
                      y={kvY + kvH / 2 + 12}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="700"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                      fill={kvPalette.label}
                      opacity="0.9"
                    >
                      {kvPalette.tag}
                    </text>
                  )}
                </>
              ) : (
                <text
                  x={shelfX + shelfW / 2}
                  y={kvY - 6}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fill={kvPalette.stroke}
                >
                  {`KV ${sim.kvCacheGB.toFixed(1)}G (${sim.mode.short})`}
                </text>
              )}
            </g>

            {/* 80GB RED LIMIT LINE */}
            <line
              x1={shelfX - 4}
              y1={shelfTop}
              x2={shelfX + shelfW + 4}
              y2={shelfTop}
              stroke="#ef4444"
              strokeWidth={isOOM ? 2.4 : 1.5}
              strokeDasharray="5 4"
            />

            {/* Free space label when not OOM and space exists */}
            {!isOOM && kvY - shelfTop >= 22 && (
              <text
                x={shelfX + shelfW / 2}
                y={shelfTop + (kvY - shelfTop) / 2 + 3.5}
                textAnchor="middle"
                fontSize="9.5"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill="#64748b"
              >
                {`空闲 ${(HBM_CAPACITY_GB - sim.totalMemGB).toFixed(1)} GB`}
              </text>
            )}

            {/* OOM Alarm Badge */}
            {isOOM && (
              <g className="hw-pulse">
                <rect
                  x="64"
                  y="32"
                  width="142"
                  height="22"
                  rx="11"
                  fill="#991b1b"
                  stroke="#fca5a5"
                  strokeWidth="1.4"
                />
                <text
                  x="135"
                  y="46.5"
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="800"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fill="#fef2f2"
                >
                  OOM 显存爆仓!
                </text>
              </g>
            )}

            {/* Cabinet bottom caption */}
            <text
              x="135"
              y="240"
              textAnchor="middle"
              fontSize="10.5"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill={isOOM ? '#fda4af' : '#94a3b8'}
            >
              {`总占 ${sim.totalMemGB.toFixed(1)} GB (${sim.totalPct.toFixed(0)}%)`}
            </text>
            <text
              x="135"
              y="256"
              textAnchor="middle"
              fontSize="9.5"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill="#64748b"
            >
              {`${contextK}K × ${concurrency}路 · ${sim.mode.short}`}
            </text>
          </g>

          {/* ==================== CENTER: HBM → SRAM BUS PIPE ==================== */}
          <g>
            {/* Top label above pipe */}
            <text
              x="442"
              y="62"
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="700"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill={isOOM ? '#fca5a5' : '#7dd3fc'}
            >
              {`HBM → SRAM 高速搬运管道 · ${bandwidthGBs} GB/s`}
            </text>

            {/* Flange sockets at both ends */}
            <rect x="218" y={pipeCenterY - pipeOuterH / 2 - 5} width="12" height={pipeOuterH + 10} rx="2" fill="#334155" stroke="#64748b" strokeWidth="1" />
            <rect x="556" y={pipeCenterY - pipeOuterH / 2 - 5} width="10" height={pipeOuterH + 10} rx="2" fill="#334155" stroke="#64748b" strokeWidth="1" />

            {/* Outer conduit body (thickness scales with bandwidth!) */}
            <rect
              x="228"
              y={pipeCenterY - pipeOuterH / 2}
              width="330"
              height={pipeOuterH}
              rx="4"
              fill="url(#l1-pipe-bg)"
              stroke={isOOM ? '#ef4444' : agenticBlocked ? '#f59e0b' : '#38bdf8'}
              strokeWidth="1.4"
              strokeOpacity="0.8"
            />

            {/* Flowing glowing data particles inside pipe */}
            <line
              x1="234"
              y1={pipeCenterY}
              x2="552"
              y2={pipeCenterY}
              className={pulseClass}
              stroke={isOOM ? '#7f1d1d' : agenticBlocked ? '#fbbf24' : bwNorm >= 0.6 ? '#34d399' : '#38bdf8'}
              strokeWidth={pipeInnerW}
              strokeLinecap="round"
              strokeDasharray={isOOM ? '4 10' : undefined}
              style={!isOOM ? { animationDuration: `${flowDurSec}s` } : undefined}
            />

            {/* Secondary parallel highlight rail when high bandwidth */}
            {!isOOM && bwNorm >= 0.45 && (
              <line
                x1="234"
                y1={pipeCenterY + (pipeOuterH >= 24 ? 5 : 3.5)}
                x2="552"
                y2={pipeCenterY + (pipeOuterH >= 24 ? 5 : 3.5)}
                className="hw-dash-fast"
                stroke="#bae6fd"
                strokeOpacity="0.5"
                strokeWidth="1.8"
                strokeLinecap="round"
                style={{ animationDuration: `${(Number(flowDurSec) * 0.85).toFixed(2)}s` }}
              />
            )}

            {/* Pipe OOM Circuit Breaker Sign */}
            {isOOM && (
              <g className="hw-pulse">
                <rect x="346" y={pipeCenterY - 14} width="96" height="28" rx="6" fill="#7f1d1d" stroke="#fca5a5" strokeWidth="1.5" />
                <text
                  x="394"
                  y={pipeCenterY + 4}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="800"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fill="#fef2f2"
                >
                  断路停摆!
                </text>
              </g>
            )}

            {/* Inline SRAM Desk Pad (x=566..626) */}
            <rect
              x="566"
              y={pipeCenterY - 28}
              width="60"
              height="56"
              rx="7"
              fill="#052e2b"
              stroke={isOOM ? '#ef4444' : '#10b981'}
              strokeWidth="1.5"
            />
            <text x="596" y={pipeCenterY - 8} textAnchor="middle" fontSize="9.5" fontWeight="800" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#6ee7b7">
              SRAM
            </text>
            <text x="596" y={pipeCenterY + 6} textAnchor="middle" fontSize="8.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#a7f3d0">
              书桌缓存
            </text>
            <rect x="576" y={pipeCenterY + 13} width="40" height="5" rx="2" fill="#064e3b" />
            <rect
              x="576"
              y={pipeCenterY + 13}
              width={isOOM ? 0 : 14 + bwNorm * 26}
              height="5"
              rx="2"
              fill="#34d399"
            />

            {/* Short fast link SRAM -> Tensor Core */}
            <line
              x1="626"
              y1={pipeCenterY}
              x2="658"
              y2={pipeCenterY}
              stroke="#064e3b"
              strokeWidth="10"
            />
            <line
              x1="626"
              y1={pipeCenterY}
              x2="658"
              y2={pipeCenterY}
              className={isOOM ? '' : 'hw-dash-fast'}
              stroke={isOOM ? '#7f1d1d' : '#34d399'}
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            {/* ==================== LOWER CENTER BAY: Agentic Pool OR Time Balance ==================== */}
            {agenticMode ? (
              <g>
                {/* Rising pipe from External DRAM/SSD Pool -> Valve -> Main Bus */}
                <path
                  d="M 382,196 H 516 Q 528,196 528,184 V 119"
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="14"
                  strokeLinejoin="round"
                />
                <path
                  d="M 382,196 H 516 Q 528,196 528,184 V 119"
                  fill="none"
                  className={agenticFp8Prefetch ? 'hw-dash-fast' : 'hw-dash-slow'}
                  stroke={agenticFp8Prefetch ? '#10b981' : '#f43f5e'}
                  strokeWidth={agenticFp8Prefetch ? 5 : 2.6}
                  strokeLinecap="round"
                />
                {/* Junction dot on main pipe */}
                <circle cx="528" cy={pipeCenterY} r="4.5" fill={agenticFp8Prefetch ? '#34d399' : '#f59e0b'} stroke="#0f172a" strokeWidth="1.2" />

                {/* External DRAM / SSD Pool Box */}
                <rect
                  x="252"
                  y="162"
                  width="134"
                  height="68"
                  rx="8"
                  fill="#0b1526"
                  stroke={agenticFp8Prefetch ? '#34d399' : '#f59e0b'}
                  strokeWidth="1.5"
                />
                <text x="319" y="182" textAnchor="middle" fontSize="10" fontWeight="800" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#e2e8f0">
                  外部 DRAM/SSD 池
                </text>
                {/* Stacked storage platter bars */}
                {[0, 1, 2].map((i) => (
                  <rect
                    key={i}
                    x="266"
                    y={191 + i * 9}
                    width="106"
                    height="6"
                    rx="2"
                    fill={agenticFp8Prefetch ? '#059669' : '#92400e'}
                    stroke={agenticFp8Prefetch ? '#6ee7b7' : '#fbbf24'}
                    strokeWidth="0.6"
                  />
                ))}
                <text x="319" y="246" textAnchor="middle" fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#94a3b8">
                  100K 历史前缀卸载池
                </text>

                {/* Storage I/O Wall Throttle Valve */}
                <g transform="translate(454, 196)">
                  <rect
                    x="-44"
                    y="-22"
                    width="88"
                    height="44"
                    rx="8"
                    fill={agenticFp8Prefetch ? '#052e2b' : '#450a0a'}
                    stroke={agenticFp8Prefetch ? '#10b981' : '#f43f5e'}
                    strokeWidth="1.8"
                  />
                  {/* Valve gate bars */}
                  {agenticFp8Prefetch ? (
                    <g stroke="#6ee7b7" strokeWidth="2.2" strokeLinecap="round">
                      <line x1="-18" y1="-12" x2="-4" y2="-12" />
                      <line x1="4" y1="-12" x2="18" y2="-12" />
                    </g>
                  ) : (
                    <g stroke="#fb7185" strokeWidth="2.8" strokeLinecap="round">
                      <line x1="-10" y1="-17" x2="10" y2="-3" />
                      <line x1="10" y1="-17" x2="-10" y2="-3" />
                    </g>
                  )}
                  <text
                    x="0"
                    y="9"
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="800"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fill={agenticFp8Prefetch ? '#a7f3d0' : '#fecdd3'}
                  >
                    {agenticFp8Prefetch ? '限流阀已开' : 'I/O 墙限流'}
                  </text>
                </g>
                <text
                  x="454"
                  y="246"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fill={agenticFp8Prefetch ? '#34d399' : '#fb7185'}
                >
                  {agenticFp8Prefetch ? 'TTFT 210ms (FP8+预取)' : 'TTFT 640ms (干等 70%)'}
                </text>
              </g>
            ) : (
              /* Normal mode: Compact Live Time-Breakdown Monitor inside PCB Bay */
              <g>
                <rect x="256" y="156" width="356" height="82" rx="9" fill="#081120" stroke="#1e293b" strokeWidth="1.2" />
                <text x="272" y="176" fontSize="10" fontWeight="800" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#cbd5e1">
                  单步耗时实时对比 (搬运 vs 计算)
                </text>
                <rect
                  x="512"
                  y="163"
                  width="88"
                  height="18"
                  rx="9"
                  fill={
                    sim.bottleneckStatus === 'compute'
                      ? '#064e3b'
                      : sim.bottleneckStatus === 'balanced'
                        ? '#451a03'
                        : '#4c0519'
                  }
                  stroke={
                    sim.bottleneckStatus === 'compute'
                      ? '#10b981'
                      : sim.bottleneckStatus === 'balanced'
                        ? '#f59e0b'
                        : '#f43f5e'
                  }
                  strokeWidth="1"
                />
                <text
                  x="556"
                  y="175"
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="800"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fill={
                    sim.bottleneckStatus === 'compute'
                      ? '#6ee7b7'
                      : sim.bottleneckStatus === 'balanced'
                        ? '#fde68a'
                        : '#fda4af'
                  }
                >
                  {sim.bottleneckStatus === 'compute'
                    ? '算力吃满'
                    : sim.bottleneckStatus === 'balanced'
                      ? '趋近平衡'
                      : '内存墙瓶颈'}
                </text>

                {/* Mem Transfer Bar */}
                <text x="272" y="198" fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#fbbf24">
                  搬运 {sim.memTimeMs.toFixed(2)}ms
                </text>
                <rect x="374" y="189" width="224" height="11" rx="4" fill="#0f172a" stroke="#1e293b" strokeWidth="0.8" />
                <rect
                  x="375"
                  y="190"
                  width={Math.max(8, (sim.memBarPct / 100) * 222)}
                  height="9"
                  rx="3"
                  fill="#f59e0b"
                />

                {/* Compute Bar */}
                <text x="272" y="220" fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#38bdf8">
                  算力 {sim.compTimeMs.toFixed(2)}ms
                </text>
                <rect x="374" y="211" width="224" height="11" rx="4" fill="#0f172a" stroke="#1e293b" strokeWidth="0.8" />
                <rect
                  x="375"
                  y="212"
                  width={Math.max(6, (sim.compBarPct / 100) * 222)}
                  height="9"
                  rx="3"
                  fill="#38bdf8"
                />
                <text x="434" y="254" textAnchor="middle" fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#64748b">
                  {`算术强度 ${sim.arithmeticIntensity.toFixed(1)} FLOP/B · 脊点 ${sim.ridgePoint.toFixed(0)} FLOP/B`}
                </text>
              </g>
            )}
          </g>

          {/* ==================== RIGHT: TENSOR CORE ENGINE + TPOT GAUGE ==================== */}
          <g>
            {/* Outer chip shadow/pins */}
            {[68, 96, 124, 152, 180].map((py) => (
              <rect key={py} x="652" y={py} width="6" height="8" rx="1" fill="#38bdf8" opacity="0.65" />
            ))}
            {[690, 730, 770, 810, 850].map((px) => (
              <g key={px}>
                <rect x={px} y="32" width="8" height="6" rx="1" fill="#64748b" />
                <rect x={px} y="228" width="8" height="6" rx="1" fill="#64748b" />
              </g>
            ))}

            {/* Chip Main Package */}
            <rect
              x="658"
              y="38"
              width="238"
              height="190"
              rx="11"
              fill="url(#l1-chip-bg)"
              stroke={isOOM ? '#ef4444' : isSloBreach ? '#f59e0b' : '#10b981'}
              strokeWidth="1.6"
            />

            {/* Header */}
            <circle
              cx="676"
              cy="56"
              r="4"
              fill={isOOM ? '#ef4444' : isSloBreach ? '#f59e0b' : '#10b981'}
              className={isOOM ? '' : 'hw-pulse'}
            />
            <text
              x="686"
              y="60"
              fontSize="11"
              fontWeight="800"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill="#e2e8f0"
            >
              TENSOR CORE 吐字引擎
            </text>

            {/* 2x2 Matrix Core Die */}
            <rect
              x="674"
              y="76"
              width="86"
              height="82"
              rx="8"
              fill="#071324"
              stroke={isOOM ? '#7f1d1d' : '#0284c7'}
              strokeWidth="1.2"
            />
            {[
              [683, 85],
              [721, 85],
              [683, 121],
              [721, 121],
            ].map(([cx, cy], i) => (
              <rect
                key={i}
                x={cx}
                y={cy}
                width="30"
                height="28"
                rx="4"
                className={isOOM ? '' : 'hw-pulse'}
                fill={isOOM ? '#3f1116' : '#0c4a6e'}
                stroke={isOOM ? '#ef4444' : '#38bdf8'}
                strokeWidth="1.2"
                style={
                  !isOOM
                    ? {
                        animationDuration: corePulseDur,
                        animationDelay: `${i * 0.14}s`,
                      }
                    : undefined
                }
              />
            ))}
            <text x="717" y="114" textAnchor="middle" fontSize="8.5" fontWeight="800" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill={isOOM ? '#fca5a5' : '#e0f2fe'}>
              {isOOM ? '停摆' : '312 TF'}
            </text>
            <text x="717" y="143" textAnchor="middle" fontSize="8" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#7dd3fc">
              {isOOM ? 'ERR' : `${((sim.achievedTflops / CHIP_PEAK_TFLOPS) * 100).toFixed(0)}% 忙`}
            </text>

            {/* Semicircular TPOT vs 50ms SLO Gauge */}
            <g>
              <path
                d={`M ${gaugeCx - gaugeR},${gaugeCy} A ${gaugeR} ${gaugeR} 0 0 1 ${gaugeCx + gaugeR},${gaugeCy}`}
                fill="none"
                stroke="#1e293b"
                strokeWidth="9"
                strokeLinecap="round"
              />
              <path
                d={`M ${gaugeCx - gaugeR},${gaugeCy} A ${gaugeR} ${gaugeR} 0 0 1 ${gaugeCx + gaugeR},${gaugeCy}`}
                fill="none"
                stroke={gaugeColor}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={semiCircumference}
                strokeDashoffset={arcOffset}
              />
              {/* 50ms SLO Red Tick Mark right at top center */}
              <line
                x1={gaugeCx}
                y1={gaugeCy - gaugeR - 7}
                x2={gaugeCx}
                y2={gaugeCy - gaugeR + 7}
                stroke="#fb7185"
                strokeWidth="2.4"
              />
              <text
                x={gaugeCx}
                y={gaugeCy - gaugeR - 11}
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="800"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill="#fb7185"
              >
                50ms红线
              </text>
              {/* Needle */}
              <line x1={gaugeCx} y1={gaugeCy} x2={needleX} y2={needleY} stroke="#f8fafc" strokeWidth="2" strokeLinecap="round" />
              <circle cx={gaugeCx} cy={gaugeCy} r="3.5" fill={gaugeColor} stroke="#f8fafc" strokeWidth="1" />

              <text x={gaugeCx - gaugeR - 2} y={gaugeCy + 12} textAnchor="middle" fontSize="8" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#64748b">
                0
              </text>
              <text x={gaugeCx + gaugeR + 2} y={gaugeCy + 12} textAnchor="middle" fontSize="8" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#64748b">
                100
              </text>

              <text
                x={gaugeCx}
                y={gaugeCy + 19}
                textAnchor="middle"
                fontSize="12"
                fontWeight="800"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill={gaugeColor}
              >
                {isOOM ? 'OOM' : `${sim.stepTimeMs.toFixed(1)} ms`}
              </text>
              <text
                x={gaugeCx}
                y={gaugeCy + 31}
                textAnchor="middle"
                fontSize="8.5"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill={isOOM || isSloBreach ? '#fda4af' : '#6ee7b7'}
              >
                {isOOM ? '已中断' : isSloBreach ? '超红线卡顿' : 'TPOT 流畅'}
              </text>
            </g>

            {/* Output Metrics Footer Inside Chip */}
            <rect x="674" y="172" width="206" height="44" rx="7" fill="#060d1c" stroke="#1e293b" strokeWidth="1" />
            <line x1="777" y1="178" x2="777" y2="210" stroke="#1e293b" strokeWidth="1" />
            <text x="725" y="188" textAnchor="middle" fontSize="8.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#94a3b8">
              单用户吐字
            </text>
            <text x="725" y="206" textAnchor="middle" fontSize="11.5" fontWeight="800" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill={isOOM ? '#f87171' : '#38bdf8'}>
              {isOOM ? 'OOM' : `${sim.perUserTps.toFixed(1)} t/s`}
            </text>
            <text x="828" y="188" textAnchor="middle" fontSize="8.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#94a3b8">
              系统总吞吐
            </text>
            <text x="828" y="206" textAnchor="middle" fontSize="11.5" fontWeight="800" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill={isOOM ? '#f87171' : '#34d399'}>
              {isOOM ? '中断' : `${sim.totalThroughputTps.toFixed(0)} t/s`}
            </text>

            {/* Bottom caption under right chip */}
            <text x="777" y="248" textAnchor="middle" fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#94a3b8">
              {`等效算力 ${sim.achievedTflops.toFixed(1)} TFLOPS`}
            </text>
          </g>
        </svg>
      </div>
    </HardwareStageFrame>
  );
}
