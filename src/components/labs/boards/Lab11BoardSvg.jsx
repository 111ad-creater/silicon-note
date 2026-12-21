import React from 'react';
import HardwareStageFrame from '../HardwareStageFrame';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function SchedulerBoardSvg({
  schedPolicy,
  promptLen,
  activeDecodes,
  tokenBudget,
  pdLinkBwGBs,
  specDecode,
  specAlpha,
  specGamma,
  schedSim,
}) {
  const {
    maxItlMs,
    ttftMs,
    goodputRatio,
    numChunks,
    kvSizeGB,
    kvTransferMs,
    specSpeedup,
    effectiveItlMs,
    sloBreached,
  } = schedSim;

  const promptK = promptLen >= 1024 ? `${promptLen / 1024}K` : `${promptLen}`;
  const isStatic = schedPolicy === 'static';
  const isCont = schedPolicy === 'continuous';
  const isChunked = schedPolicy === 'chunked';
  const isDisagg = schedPolicy === 'disagg';

  // Link visual style for disagg mode
  const linkColor = pdLinkBwGBs >= 450 ? '#10B981' : pdLinkBwGBs >= 50 ? '#F59E0B' : '#EF4444';
  const linkWidth = pdLinkBwGBs >= 450 ? 11 : pdLinkBwGBs >= 50 ? 6 : 2.5;
  const linkClass = pdLinkBwGBs >= 450 ? 'hw-dash-fast' : pdLinkBwGBs >= 50 ? 'hw-dash' : 'hw-dash-slow';
  const linkName = pdLinkBwGBs >= 450 ? 'NVLink 450G' : pdLinkBwGBs >= 50 ? 'RDMA 50G' : '100G Eth 堵车';

  // Speculative decoding tone
  const specTone = specSpeedup < 1 ? '#EF4444' : specSpeedup >= 1.5 ? '#10B981' : '#F59E0B';
  const specLabel =
    specSpeedup < 1
      ? `${specSpeedup.toFixed(2)}× 反降速!`
      : specSpeedup >= 1.5
        ? `${specSpeedup.toFixed(2)}× 加速!`
        : `${specSpeedup.toFixed(2)}× 微增`;

  const shownStreams = clamp(Math.round(activeDecodes / 14) + 1, 2, 4);
  const shownChunks = Math.min(numChunks, 5);
  const chunkOverflow = Math.max(0, numChunks - 5);

  const stageTone = sloBreached || isStatic ? 'danger' : isDisagg && pdLinkBwGBs < 50 ? 'warn' : 'ok';
  const stageStatus = sloBreached
    ? `ITL 违约 ${maxItlMs.toFixed(0)}ms (>50ms)`
    : isDisagg && pdLinkBwGBs < 50
      ? `KV 边界税 ${kvTransferMs.toFixed(1)}ms`
      : `顺滑运行 · ITL ${maxItlMs.toFixed(1)}ms`;

  const titleMap = {
    static: '推理引擎调度路由电路板 · 静态批处理 (Padding 空等气泡)',
    continuous: '推理引擎调度路由电路板 · 连续批处理 (长请求堵死吐字)',
    chunked: `推理引擎调度路由电路板 · 分块预填充 (Budget=${tokenBudget})`,
    disagg: '推理引擎调度路由电路板 · 物理 P/D 分离架构',
  };

  return (
    <HardwareStageFrame
      badge="LAB 11 · MODE A"
      title={titleMap[schedPolicy]}
      subtitle={`长 Prompt ${promptK} · ${activeDecodes} 路在线 Decode${specDecode ? ` · 投机采样 γ=${specGamma}` : ''}`}
      statusLabel={stageStatus}
      statusTone={stageTone}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
          <span className="text-slate-300">
            {isStatic && '大片灰色 Padding 空等气泡正在吞噬 GPU 算力，长短请求互相拖累！'}
            {isCont && `巨型 ${promptK} Prompt 一整块塞死 GPU，绿色吐字流直接撞墙卡顿！`}
            {isChunked && `切刀将 ${promptK} Prompt 切成 ${numChunks} 块整齐小块，与绿色吐字交替穿插。`}
            {isDisagg && `P 节点与 D 节点物理隔离，中间由 ${linkName} 搬运 ${kvSizeGB.toFixed(2)}GB KV Cache。`}
          </span>
          <span className={sloBreached ? 'text-rose-300 font-bold' : 'text-emerald-300 font-bold'}>
            Goodput {(goodputRatio * 100).toFixed(0)}% · TTFT {ttftMs.toFixed(0)}ms
          </span>
        </div>
      }
    >
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 920 268"
          className="w-full h-auto min-w-[680px] select-none"
          role="img"
          aria-label="推理引擎调度路由电路板"
        >
          <defs>
            <pattern id="l11-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="8" height="8" fill="#1E293B" />
              <line x1="0" y1="0" x2="0" y2="8" stroke="#475569" strokeWidth="2.5" />
            </pattern>
            <linearGradient id="l11-prompt-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>

          {/* ================= LEFT INCOMING LANES ================= */}
          <rect x="12" y="14" width="170" height="240" rx="12" fill="#081020" stroke="#1E3A5F" strokeWidth="1.2" />
          <text x="24" y="34" fill="#94A3B8" fontSize="10.5" fontWeight="bold" fontFamily="monospace">
            INCOMING · 实时涌入
          </text>

          {/* Giant Blue Long Prompt Block */}
          <rect x="24" y="48" width="146" height="58" rx="8" fill="url(#l11-prompt-grad)" stroke="#7DD3FC" strokeWidth="1.3" />
          <text x="97" y="72" textAnchor="middle" fill="#050811" fontSize="12" fontWeight="bold">
            长 Prompt {promptK}
          </text>
          <text x="97" y="90" textAnchor="middle" fill="#0C4A6E" fontSize="9.8" fontWeight="bold" fontFamily="monospace">
            突发新请求 ({promptLen})
          </text>

          {/* Blue flow trace into center */}
          <line x1="170" y1="77" x2="210" y2="77" stroke="#38BDF8" strokeWidth="5" className="hw-dash-fast" />

          {/* Green Online Decode Streams */}
          <text x="24" y="132" fill="#6EE7B7" fontSize="10" fontWeight="bold" fontFamily="monospace">
            在线吐字流 ×{activeDecodes}
          </text>
          {Array.from({ length: shownStreams }).map((_, i) => {
            const y = 148 + i * 18;
            return (
              <g key={`ds-${i}`}>
                <line x1="24" y1={y} x2="210" y2={y} stroke="#10B981" strokeWidth="2.8" className="hw-dash" />
                <circle cx="34" cy={y} r="3.2" fill="#6EE7B7" className="hw-pulse" />
              </g>
            );
          })}
          <rect x="24" y="218" width="146" height="24" rx="6" fill="#062C22" stroke="#10B981" strokeWidth="0.9" />
          <text x="97" y="234" textAnchor="middle" fill="#A7F3D0" fontSize="9.5" fontFamily="monospace">
            目标 SLO: ITL ≤ 50ms
          </text>

          {/* ================= CENTER HARDWARE STAGE ================= */}
          <rect
            x="210"
            y="14"
            width="498"
            height={specDecode ? 178 : 240}
            rx="12"
            fill="#07111E"
            stroke={sloBreached ? '#EF4444' : isDisagg ? '#10B981' : '#38BDF8'}
            strokeWidth="1.4"
          />

          {/* MODE 1: STATIC BATCHING */}
          {isStatic && (
            <g>
              <text x="228" y="36" fill="#FCA5A5" fontSize="11.5" fontWeight="bold" fontFamily="monospace">
                GPU 静态批处理仓 · 整批对齐锁死
              </text>
              <rect x="228" y="50" width="462" height={specDecode ? 112 : 148} rx="10" fill="#0B1626" stroke="#334155" />
              {/* Giant Prompt slab */}
              <rect x="240" y="64" width="180" height="44" rx="6" fill="#38BDF8" opacity="0.9" />
              <text x="330" y="90" textAnchor="middle" fill="#050811" fontSize="11" fontWeight="bold" fontFamily="monospace">
                Prompt 整批算完
              </text>
              {/* Huge hatched Padding bubble */}
              <rect x="428" y="64" width="248" height={specDecode ? 86 : 118} rx="6" fill="url(#l11-hatch)" stroke="#F43F5E" strokeWidth="1.6" strokeDasharray="6 4" />
              <text x="552" y={specDecode ? 102 : 116} textAnchor="middle" fill="#FCA5A5" fontSize="12.5" fontWeight="bold">
                Padding 空等气泡
              </text>
              <text x="552" y={specDecode ? 122 : 138} textAnchor="middle" fill="#FDA4AF" fontSize="10" fontFamily="monospace">
                浪费 {(100 - goodputRatio * 100).toFixed(0)}% 算力 · 陪跑最慢请求
              </text>
              {/* Short blocked decode lane */}
              <rect x="240" y="116" width="90" height="28" rx="5" fill="#10B981" opacity="0.7" />
              <text x="285" y="134" textAnchor="middle" fill="#050811" fontSize="9.5" fontWeight="bold">短请求完成</text>
              <text x="342" y="134" fill="#F87171" fontSize="9.5" fontFamily="monospace" fontWeight="bold">被迫罚站 →</text>
              {!specDecode && (
                <text x="459" y="226" textAnchor="middle" fill="#FCA5A5" fontSize="10.5" fontFamily="monospace">
                  ⚠️ 生产环境严禁使用静态批处理 · ITL 高达 {maxItlMs.toFixed(0)}ms
                </text>
              )}
            </g>
          )}

          {/* MODE 2: CONTINUOUS BATCHING (NO CHUNKING) */}
          {isCont && (
            <g>
              <text x="228" y="36" fill="#FCA5A5" fontSize="11.5" fontWeight="bold" fontFamily="monospace">
                GPU 连续批处理（无分块）· 长请求独占堵塞
              </text>
              <rect x="228" y="50" width="462" height={specDecode ? 112 : 148} rx="10" fill="#0B1626" stroke="#334155" />
              {/* Huge blocking Prompt block */}
              <rect x="292" y="64" width="286" height={specDecode ? 86 : 118} rx="8" fill="#0284C7" stroke="#7DD3FC" strokeWidth="1.6" />
              <text x="435" y={specDecode ? 100 : 114} textAnchor="middle" fill="#F8FAFC" fontSize="13.5" fontWeight="bold">
                长 Prompt ({promptK}) 塞死 GPU
              </text>
              <text x="435" y={specDecode ? 122 : 138} textAnchor="middle" fill="#BAE6FD" fontSize="10.2" fontFamily="monospace">
                一整块独占 {maxItlMs.toFixed(0)}ms 不让道！
              </text>
              {/* Red crash wall */}
              <rect x="276" y="60" width="14" height={specDecode ? 94 : 126} rx="3" fill="#EF4444" className="hw-pulse" />
              <text x="252" y={specDecode ? 108 : 124} textAnchor="middle" fill="#FCA5A5" fontSize="9.5" fontWeight="bold">撞墙</text>
              {/* Blocked decode dots */}
              {[0, 1, 2].map((i) => (
                <circle key={`blk-${i}`} cx={244 + i * 11} cy={specDecode ? 132 : 148} r="4.5" fill="#10B981" stroke="#050811" strokeWidth="1" />
              ))}
              {/* Output alert */}
              <text x="634" y={specDecode ? 102 : 116} textAnchor="middle" fill="#FCA5A5" fontSize="11.5" fontWeight="bold" fontFamily="monospace">
                卡顿 &gt;50ms
              </text>
              <text x="634" y={specDecode ? 120 : 136} textAnchor="middle" fill="#F87171" fontSize="10.5" fontWeight="bold" fontFamily="monospace">
                {maxItlMs.toFixed(0)}ms!
              </text>
              {!specDecode && (
                <text x="459" y="226" textAnchor="middle" fill="#FCA5A5" fontSize="10.5" fontFamily="monospace">
                  🚨 正在吐字的 {activeDecodes} 个用户集体冻结 {maxItlMs.toFixed(0)}ms（红线 50ms）
                </text>
              )}
            </g>
          )}

          {/* MODE 3: CHUNKED PREFILL */}
          {isChunked && (
            <g>
              <text x="228" y="36" fill="#7DD3FC" fontSize="11.5" fontWeight="bold" fontFamily="monospace">
                GPU 分块预填充 (Flat Batch) · Token Budget = {tokenBudget}
              </text>
              {/* Cutter blade zone */}
              <g transform="translate(228, 52)">
                <rect width="58" height={specDecode ? 108 : 138} rx="8" fill="#172554" stroke={sloBreached ? '#F59E0B' : '#38BDF8'} strokeWidth="1.4" />
                <line x1="29" y1="12" x2="29" y2={specDecode ? 96 : 126} stroke={sloBreached ? '#FBBF24' : '#7DD3FC'} strokeWidth="2.5" strokeDasharray="5 3" className="hw-pulse" />
                <polygon points="22,22 36,22 29,40" fill={sloBreached ? '#FBBF24' : '#38BDF8'} />
                <text x="29" y={specDecode ? 62 : 76} textAnchor="middle" fill="#E0F2FE" fontSize="10" fontWeight="bold">切刀</text>
                <text x="29" y={specDecode ? 78 : 94} textAnchor="middle" fill="#7DD3FC" fontSize="8.8" fontFamily="monospace">÷{numChunks}块</text>
              </g>
              {/* Interleaved flat batch lane */}
              <rect x="298" y="52" width="390" height={specDecode ? 108 : 138} rx="10" fill="#0B1626" stroke="#1E3A5F" />
              {Array.from({ length: shownChunks }).map((_, idx) => {
                const slotW = chunkOverflow > 0 ? 60 : Math.min(72, 360 / Math.max(shownChunks, 1) - 4);
                const x = 310 + idx * (slotW + 4);
                return (
                  <g key={`chk-${idx}`}>
                    <rect
                      x={x}
                      y={specDecode ? 66 : 74}
                      width={slotW * 0.56}
                      height={specDecode ? 64 : 80}
                      rx="5"
                      fill={sloBreached ? '#F59E0B' : '#38BDF8'}
                    />
                    <text x={x + slotW * 0.28} y={specDecode ? 102 : 118} textAnchor="middle" fill="#050811" fontSize="9.5" fontWeight="bold" fontFamily="monospace">
                      C{idx + 1}
                    </text>
                    <rect
                      x={x + slotW * 0.6}
                      y={specDecode ? 66 : 74}
                      width={slotW * 0.36}
                      height={specDecode ? 64 : 80}
                      rx="5"
                      fill={sloBreached ? '#F43F5E' : '#10B981'}
                    />
                    <text x={x + slotW * 0.78} y={specDecode ? 102 : 118} textAnchor="middle" fill="#050811" fontSize="9.5" fontWeight="bold" fontFamily="monospace">
                      D
                    </text>
                  </g>
                );
              })}
              {chunkOverflow > 0 && (
                <g transform="translate(632, 74)">
                  <rect width="46" height={specDecode ? 56 : 80} rx="6" fill="#0F2942" stroke="#38BDF8" strokeDasharray="3 2" />
                  <text x="23" y={specDecode ? 32 : 44} textAnchor="middle" fill="#BAE6FD" fontSize="10" fontWeight="bold" fontFamily="monospace">
                    +{chunkOverflow}
                  </text>
                </g>
              )}
              <text x="493" y={specDecode ? 148 : 176} textAnchor="middle" fill={sloBreached ? '#FCD34D' : '#6EE7B7'} fontSize="10" fontFamily="monospace">
                {sloBreached
                  ? `⚠️ Budget 过大：每步 ${maxItlMs.toFixed(1)}ms > 50ms`
                  : `顺滑交替穿插 · 每步 ${maxItlMs.toFixed(1)}ms ≤ 50ms ✓`}
              </text>
              {!specDecode && (
                <text x="459" y="226" textAnchor="middle" fill="#94A3B8" fontSize="10.2" fontFamily="monospace">
                  vLLM v1 默认调度：蓝块 (Prefill) + 绿块 (Decode) 混拼削平 ITL 毛刺
                </text>
              )}
            </g>
          )}

          {/* MODE 4: P/D DISAGGREGATION */}
          {isDisagg && (
            <g>
              <text x="228" y="36" fill="#6EE7B7" fontSize="11.5" fontWeight="bold" fontFamily="monospace">
                物理 P/D 分离集群 · Prefill 与 Decode 各跑各的卡
              </text>

              {/* P Node */}
              <g transform="translate(228, 54)">
                <rect width="144" height={specDecode ? 104 : 134} rx="10" fill="#0C2440" stroke="#38BDF8" strokeWidth="1.6" />
                <text x="72" y="24" textAnchor="middle" fill="#7DD3FC" fontSize="12" fontWeight="bold" fontFamily="monospace">
                  P 节点 (Prefill)
                </text>
                <rect x="18" y="36" width="108" height={specDecode ? 44 : 60} rx="6" fill="#0284C7" opacity="0.88" />
                <text x="72" y={specDecode ? 62 : 70} textAnchor="middle" fill="#F8FAFC" fontSize="10.5" fontWeight="bold">
                  专吃长 Prompt
                </text>
                <text x="72" y={specDecode ? 94 : 118} textAnchor="middle" fill="#BAE6FD" fontSize="9.2" fontFamily="monospace">
                  算力密集 · {promptK}
                </text>
              </g>

              {/* KV Transfer NIC Bridge */}
              <g>
                <text x="459" y={specDecode ? 76 : 90} textAnchor="middle" fill={linkColor} fontSize="10.2" fontWeight="bold" fontFamily="monospace">
                  KV 传输网卡桥
                </text>
                <line
                  x1="372"
                  y1={specDecode ? 106 : 121}
                  x2="546"
                  y2={specDecode ? 106 : 121}
                  stroke={linkColor}
                  strokeWidth={linkWidth}
                  className={linkClass}
                />
                <polygon
                  points={`539,${specDecode ? 98 : 113} 549,${specDecode ? 106 : 121} 539,${specDecode ? 114 : 129}`}
                  fill={linkColor}
                />
                <rect
                  x="390"
                  y={specDecode ? 120 : 138}
                  width="138"
                  height="28"
                  rx="6"
                  fill="#0B1526"
                  stroke={linkColor}
                  strokeWidth="1"
                />
                <text x="459" y={specDecode ? 138 : 156} textAnchor="middle" fill={linkColor} fontSize="9.8" fontWeight="bold" fontFamily="monospace">
                  {linkName} · {kvTransferMs.toFixed(1)}ms
                </text>
              </g>

              {/* D Node */}
              <g transform="translate(548, 54)">
                <rect width="144" height={specDecode ? 104 : 134} rx="10" fill="#052E23" stroke="#10B981" strokeWidth="1.6" />
                <text x="72" y="24" textAnchor="middle" fill="#6EE7B7" fontSize="12" fontWeight="bold" fontFamily="monospace">
                  D 节点 (Decode)
                </text>
                <rect x="18" y="36" width="108" height={specDecode ? 44 : 60} rx="6" fill="#059669" opacity="0.88" />
                <text x="72" y={specDecode ? 62 : 70} textAnchor="middle" fill="#F8FAFC" fontSize="10.5" fontWeight="bold">
                  零毛刺丝滑吐字
                </text>
                <text x="72" y={specDecode ? 94 : 118} textAnchor="middle" fill="#A7F3D0" fontSize="9.2" fontFamily="monospace">
                  ITL 恒定 {maxItlMs.toFixed(1)}ms
                </text>
              </g>

              {!specDecode && (
                <text x="459" y="226" textAnchor="middle" fill={pdLinkBwGBs < 50 ? '#FCD34D' : '#6EE7B7'} fontSize="10.2" fontFamily="monospace">
                  {pdLinkBwGBs < 50
                    ? `⚠️ 12.5 GB/s 细管堵车！搬运 ${kvSizeGB.toFixed(2)}GB KV 耗时 ${kvTransferMs.toFixed(1)}ms`
                    : `✓ 高速桥搬运 ${kvSizeGB.toFixed(2)}GB KV 仅 ${kvTransferMs.toFixed(1)}ms，Decode 零抖动`}
                </text>
              )}
            </g>
          )}

          {/* ================= SPECULATIVE DECODING DRAFT BOAT ================= */}
          {specDecode && (
            <g transform="translate(210, 200)">
              <rect
                width="498"
                height="54"
                rx="10"
                fill={specSpeedup < 1 ? '#2A0A0E' : '#191033'}
                stroke={specTone}
                strokeWidth="1.5"
              />
              {/* Draft boat icon */}
              <rect x="12" y="10" width="128" height="34" rx="7" fill="#2E1065" stroke="#A78BFA" strokeWidth="1.1" />
              <text x="76" y="25" textAnchor="middle" fill="#E9D5FF" fontSize="10.2" fontWeight="bold">
                Draft 草稿快艇
              </text>
              <text x="76" y="38" textAnchor="middle" fill="#C4B5FD" fontSize="8.8" fontFamily="monospace">
                α={specAlpha.toFixed(2)} · 连发 γ={specGamma}
              </text>

              {/* Gamma draft balls */}
              {Array.from({ length: Math.min(specGamma, 8) }).map((_, i) => (
                <g key={`ball-${i}`}>
                  <circle
                    cx={162 + i * 24}
                    cy="27"
                    r="8"
                    fill={specTone}
                    opacity="0.92"
                    className="hw-pulse"
                    style={{ animationDelay: `${i * 0.1}s` }}
                  />
                  <text x={162 + i * 24} y="30" textAnchor="middle" fill="#050811" fontSize="8" fontWeight="bold" fontFamily="monospace">
                    {i + 1}
                  </text>
                </g>
              ))}

              {/* Arrow to Verify badge */}
              <line x1="358" y1="27" x2="376" y2="27" stroke={specTone} strokeWidth="2.5" className="hw-dash-fast" />
              <rect x="378" y="10" width="108" height="34" rx="7" fill="#0B1526" stroke={specTone} strokeWidth="1.2" />
              <text x="432" y="24" textAnchor="middle" fill="#E2E8F0" fontSize="8.8" fontFamily="monospace">
                大模型一次验证
              </text>
              <text x="432" y="38" textAnchor="middle" fill={specTone} fontSize="10.2" fontWeight="bold" fontFamily="monospace">
                {specLabel}
              </text>
            </g>
          )}

          {/* Output stream arrow */}
          <line x1="708" y1="106" x2="726" y2="106" stroke={sloBreached ? '#EF4444' : '#10B981'} strokeWidth="4" className={sloBreached ? 'hw-dash-slow' : 'hw-dash-fast'} />

          {/* ================= RIGHT TELEMETRY PANEL ================= */}
          <rect x="726" y="14" width="182" height="240" rx="12" fill="#081020" stroke={sloBreached ? '#EF4444' : '#10B981'} strokeWidth="1.3" />
          <text x="740" y="34" fill="#94A3B8" fontSize="10.5" fontWeight="bold" fontFamily="monospace">
            OUTPUT · 实测指标
          </text>

          <rect x="740" y="48" width="154" height="66" rx="9" fill={sloBreached ? '#2B0D12' : '#052E23'} stroke={sloBreached ? '#EF4444' : '#10B981'} />
          <text x="752" y="67" fill="#CBD5E1" fontSize="9.5" fontFamily="monospace">最大间隔 ITL P99</text>
          <text x="752" y="96" fill={sloBreached ? '#FCA5A5' : '#6EE7B7'} fontSize="22" fontWeight="bold" fontFamily="monospace">
            {maxItlMs.toFixed(1)}
            <tspan fontSize="11" fill="#CBD5E1"> ms</tspan>
          </text>

          {/* 50ms Redline Mini Bar */}
          <text x="740" y="134" fill="#94A3B8" fontSize="9.2" fontFamily="monospace">50ms SLO 红线对比</text>
          <rect x="740" y="142" width="154" height="14" rx="4" fill="#0F172A" stroke="#1E293B" />
          <rect
            x="741"
            y="143"
            width={Math.min(152, Math.max(6, (maxItlMs / 150) * 152))}
            height="12"
            rx="3"
            fill={sloBreached ? '#EF4444' : '#10B981'}
          />
          <line x1={740 + (50 / 150) * 154} y1="138" x2={740 + (50 / 150) * 154} y2="160" stroke="#FBBF24" strokeWidth="2" strokeDasharray="3 2" />

          {/* Secondary metrics */}
          <g transform="translate(740, 170)" fontFamily="monospace">
            <text x="0" y="12" fill="#94A3B8" fontSize="9.5">首字 TTFT</text>
            <text x="154" y="12" textAnchor="end" fill="#7DD3FC" fontSize="11.5" fontWeight="bold">
              {ttftMs.toFixed(0)} ms
            </text>
            <text x="0" y="32" fill="#94A3B8" fontSize="9.5">Goodput</text>
            <text x="154" y="32" textAnchor="end" fill={goodputRatio >= 0.85 ? '#6EE7B7' : '#FCD34D'} fontSize="11.5" fontWeight="bold">
              {(goodputRatio * 100).toFixed(0)}%
            </text>
            <text x="0" y="52" fill="#94A3B8" fontSize="9.5">
              {specDecode ? '投机体感 ITL' : '基准 Decode'}
            </text>
            <text x="154" y="52" textAnchor="end" fill={specDecode ? specTone : '#E2E8F0'} fontSize="11.5" fontWeight="bold">
              {(specDecode ? effectiveItlMs : schedSim.baseDecodeMs).toFixed(1)} ms
            </text>
          </g>
        </svg>
      </div>
    </HardwareStageFrame>
  );
}

function CapacityBoardSvg({ capSim, prefixHitPct, targetQps, sloTpotMs }) {
  const {
    model,
    gpu,
    prec,
    minTpCards,
    kvBudgetGB,
    maxSeqsMem,
    optBatch,
    instanceOutTps,
    activeInstances,
    spareInstances,
    totalCards,
    clusterHourlyUsd,
    costPer1MOutputUsd,
    prefillShareFactor,
    sloAchievable,
  } = capSim;

  const shownActive = Math.min(activeInstances, 8);
  const overflowActive = Math.max(0, activeInstances - 8);
  const shownSpare = Math.min(spareInstances, 3);
  const overflowSpare = Math.max(0, spareInstances - 3);

  const bypassWidth = clamp(1.5 + (prefixHitPct / 100) * 10, 1.5, 11.5);
  const computeWidth = clamp(1.5 + ((100 - prefixHitPct) / 100) * 10, 1.5, 11.5);

  // Cost dial arc (0 -> $5/1M mapped cleanly)
  const costRatio = clamp(costPer1MOutputUsd / 3.0, 0.08, 1);
  const costColor = !sloAchievable
    ? '#EF4444'
    : costPer1MOutputUsd <= 0.6
      ? '#10B981'
      : costPer1MOutputUsd <= 1.8
        ? '#F59E0B'
        : '#EF4444';
  const arcLen = 176;

  return (
    <HardwareStageFrame
      badge="LAB 11 · MODE B"
      title="集群机柜与 6 层成本漏斗实时拓扑图"
      subtitle={`${model.name} (${prec.id}) · ${gpu.name} · ${targetQps} req/s · TPOT ≤ ${sloTpotMs}ms`}
      statusLabel={sloAchievable ? `$${costPer1MOutputUsd.toFixed(2)} / 1M Output` : 'SLO 无法达标!'}
      statusTone={!sloAchievable ? 'danger' : costPer1MOutputUsd <= 0.8 ? 'ok' : 'warn'}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
          <span className="text-slate-300">
            Prefix Cache 命中 {prefixHitPct}% → 绕开重算捷径 · 单实例留存 {(prefillShareFactor * 100).toFixed(1)}%
          </span>
          <span className="text-emerald-300 font-bold">
            {activeInstances} 在线机柜 + {spareInstances} 热备机柜 × {minTpCards} 卡 = 共 {totalCards} 张卡
          </span>
        </div>
      }
    >
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 920 268"
          className="w-full h-auto min-w-[680px] select-none"
          role="img"
          aria-label="集群机柜与6层成本漏斗图"
        >
          {/* ================= LEFT: TRAFFIC & PREFIX CACHE BYPASS ================= */}
          <rect x="12" y="14" width="244" height="240" rx="12" fill="#081020" stroke="#1E3A5F" strokeWidth="1.2" />
          <text x="26" y="34" fill="#7DD3FC" fontSize="11" fontWeight="bold" fontFamily="monospace">
            01 · 流量 &amp; Prefix 捷径
          </text>

          {/* Entry box */}
          <rect x="26" y="70" width="110" height="58" rx="8" fill="#0C2440" stroke="#38BDF8" strokeWidth="1.2" />
          <text x="81" y="95" textAnchor="middle" fill="#F8FAFC" fontSize="13.5" fontWeight="bold" fontFamily="monospace">
            {targetQps} QPS
          </text>
          <text x="81" y="114" textAnchor="middle" fill="#BAE6FD" fontSize="9.2" fontFamily="monospace">
            {(targetQps * 256).toLocaleString()} tok/s
          </text>

          {/* Prefix Cache Bypass Pipe (Upper Emerald) */}
          <path
            d="M 136,88 C 174,88 174,76 256,76"
            fill="none"
            stroke="#10B981"
            strokeWidth={bypassWidth}
            opacity={prefixHitPct > 0 ? 0.95 : 0.2}
            className={prefixHitPct >= 40 ? 'hw-dash-fast' : 'hw-dash'}
          />
          <rect x="150" y="44" width="94" height="22" rx="6" fill="#052E23" stroke="#10B981" strokeWidth="0.9" />
          <text x="197" y="58.5" textAnchor="middle" fill="#6EE7B7" fontSize="9.2" fontWeight="bold" fontFamily="monospace">
            命中 {prefixHitPct}% 旁路
          </text>

          {/* Non-cached Prefill Pipe (Lower Sky) */}
          <path
            d="M 136,110 C 174,110 174,136 256,136"
            fill="none"
            stroke="#38BDF8"
            strokeWidth={computeWidth}
            className="hw-dash"
          />
          <rect x="150" y="148" width="94" height="24" rx="6" fill="#0C1B33" stroke="#38BDF8" strokeWidth="0.9" />
          <text x="197" y="163.5" textAnchor="middle" fill="#7DD3FC" fontSize="9.2" fontWeight="bold" fontFamily="monospace">
            重算 {100 - prefixHitPct}%
          </text>

          {/* Prefix Savings Note */}
          <rect x="26" y="186" width="216" height="54" rx="8" fill="#0B1526" stroke="#1E293B" />
          <text x="38" y="206" fill="#6EE7B7" fontSize="10" fontWeight="bold" fontFamily="monospace">
            Prefill 折损留存: {(prefillShareFactor * 100).toFixed(1)}%
          </text>
          <text x="38" y="226" fill="#94A3B8" fontSize="9.2" fontFamily="monospace">
            {prefixHitPct >= 60 ? '高命中率！显著省卡降本' : '拉高命中率可大幅压低 $/1M'}
          </text>

          {/* ================= CENTER: CLUSTER RACKS + 6-LAYER FUNNEL ================= */}
          <rect x="268" y="14" width="390" height="240" rx="12" fill="#081020" stroke="#1E3A5F" strokeWidth="1.2" />
          <text x="282" y="34" fill="#E2E8F0" fontSize="11" fontWeight="bold" fontFamily="monospace">
            02 · 物理集群机柜（{minTpCards} 卡/实例 · 共 {totalCards} 卡）
          </text>

          {/* Active Instance Racks */}
          <text x="282" y="58" fill="#6EE7B7" fontSize="9.6" fontFamily="monospace">
            工作机柜 ({activeInstances} 台在线 · 70% 峰谷水位)
          </text>
          {Array.from({ length: shownActive }).map((_, i) => {
            const x = 282 + i * 44;
            return (
              <g key={`act-rk-${i}`} transform={`translate(${x}, 66)`}>
                <rect width="38" height="86" rx="5" fill="#062C22" stroke="#10B981" strokeWidth="1.3" />
                <circle cx="19" cy="11" r="2.8" fill="#34D399" className="hw-pulse" style={{ animationDelay: `${i * 0.12}s` }} />
                {[0, 1, 2, 3].map((slot) => (
                  <rect
                    key={slot}
                    x="6"
                    y={21 + slot * 12}
                    width="26"
                    height="8"
                    rx="1.5"
                    fill={slot < Math.min(minTpCards, 4) ? '#38BDF8' : '#0F2922'}
                  />
                ))}
                <text x="19" y="79" textAnchor="middle" fill="#A7F3D0" fontSize="8.2" fontWeight="bold" fontFamily="monospace">
                  {minTpCards}卡
                </text>
              </g>
            );
          })}
          {overflowActive > 0 && (
            <g transform="translate(282, 158)">
              <rect width="110" height="18" rx="9" fill="#052E23" stroke="#10B981" strokeWidth="0.9" />
              <text x="55" y="12.5" textAnchor="middle" fill="#6EE7B7" fontSize="9" fontWeight="bold" fontFamily="monospace">
                + 另有 {overflowActive} 台工作实例
              </text>
            </g>
          )}

          {/* Warm Spare Racks */}
          <text x="480" y="170" fill="#FCD34D" fontSize="9.2" fontFamily="monospace" textAnchor="start">
            热备 ({spareInstances} 台 · 10%)
          </text>
          {Array.from({ length: shownSpare }).map((_, i) => {
            const x = overflowSpare > 0 ? 574 + i * 18 : 582 + i * 21;
            return (
              <rect key={`spr-${i}`} x={x} y="158" width="15" height="18" rx="3" fill="#451A03" stroke="#F59E0B" strokeWidth="1" strokeDasharray="3 2" />
            );
          })}
          {overflowSpare > 0 && (
            <text x="647" y="171" textAnchor="end" fill="#FCD34D" fontSize="8.8" fontWeight="bold" fontFamily="monospace">
              +{overflowSpare}
            </text>
          )}

          {/* 6-Layer Cost Funnel Strip */}
          <g transform="translate(282, 188)">
            <rect width="362" height="54" rx="8" fill="#0B1526" stroke="#334155" />
            {[
              { k: 'TP卡', v: `${minTpCards}`, c: '#38BDF8' },
              { k: 'KV池', v: `${kvBudgetGB.toFixed(0)}G`, c: '#38BDF8' },
              { k: '显存限', v: `${maxSeqsMem}`, c: '#10B981' },
              { k: 'SLO批', v: `${optBatch}`, c: '#F59E0B' },
              { k: '单机', v: `${instanceOutTps.toFixed(0)}`, c: '#10B981' },
              { k: '总卡', v: `${totalCards}`, c: '#F43F5E' },
            ].map((s, idx) => {
              const bx = 6 + idx * 59;
              return (
                <g key={s.k} transform={`translate(${bx}, 8)`}>
                  <rect width="54" height="38" rx="5" fill="#0F1D32" stroke={s.c} strokeWidth="0.9" />
                  <text x="27" y="14" textAnchor="middle" fill="#94A3B8" fontSize="8.2" fontFamily="monospace">
                    {s.k}
                  </text>
                  <text x="27" y="30" textAnchor="middle" fill={s.c} fontSize="11" fontWeight="bold" fontFamily="monospace">
                    {s.v}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Connector to Dial */}
          <line x1="658" y1="120" x2="672" y2="120" stroke={costColor} strokeWidth="3" className="hw-dash-fast" />

          {/* ================= RIGHT: $/1M OUTPUT TOKEN DIAL ================= */}
          <rect x="672" y="14" width="236" height="240" rx="12" fill="#081020" stroke={costColor} strokeWidth="1.4" />
          <text x="686" y="34" fill="#E2E8F0" fontSize="11" fontWeight="bold" fontFamily="monospace">
            03 · $/1M Output Token 仪表
          </text>

          {/* Semicircle Gauge */}
          <g transform="translate(790, 134)">
            <path
              d="M -56,0 A 56,56 0 0,1 56,0"
              fill="none"
              stroke="#1E293B"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M -56,0 A 56,56 0 0,1 56,0"
              fill="none"
              stroke={costColor}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={`${arcLen * costRatio} ${arcLen}`}
            />
            <text x="0" y="-16" textAnchor="middle" fill="#F8FAFC" fontSize="22" fontWeight="bold" fontFamily="monospace">
              ${costPer1MOutputUsd.toFixed(2)}
            </text>
            <text x="0" y="6" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
              每百万输出 Token
            </text>
          </g>

          {/* Bottom Cost Details */}
          <rect x="686" y="156" width="208" height="40" rx="8" fill="#0B1526" stroke="#1E293B" />
          <text x="698" y="173" fill="#94A3B8" fontSize="9.2" fontFamily="monospace">集群小时租金</text>
          <text x="882" y="173" textAnchor="end" fill="#F8FAFC" fontSize="12" fontWeight="bold" fontFamily="monospace">
            ${clusterHourlyUsd.toFixed(2)}/h
          </text>
          <text x="698" y="189" fill="#94A3B8" fontSize="9.2" fontFamily="monospace">单卡小时租金</text>
          <text x="882" y="189" textAnchor="end" fill="#7DD3FC" fontSize="10.5" fontFamily="monospace">
            ${gpu.hourlyUsd.toFixed(2)}/h
          </text>

          <rect
            x="686"
            y="206"
            width="208"
            height="34"
            rx="8"
            fill={sloAchievable ? '#052E23' : '#2B0D12'}
            stroke={sloAchievable ? '#10B981' : '#EF4444'}
          />
          <text
            x="790"
            y="227"
            textAnchor="middle"
            fill={sloAchievable ? '#6EE7B7' : '#FCA5A5'}
            fontSize="10.5"
            fontWeight="bold"
            fontFamily="monospace"
          >
            {sloAchievable ? `✓ 满足 ${sloTpotMs}ms TPOT SLO` : `⚠️ 突破 ${sloTpotMs}ms SLO!`}
          </text>
        </svg>
      </div>
    </HardwareStageFrame>
  );
}

export default function Lab11BoardSvg(props) {
  if (props.mode === 'capacity') {
    return (
      <CapacityBoardSvg
        capSim={props.capSim}
        prefixHitPct={props.prefixHitPct}
        targetQps={props.targetQps}
        sloTpotMs={props.sloTpotMs}
      />
    );
  }
  return (
    <SchedulerBoardSvg
      schedPolicy={props.schedPolicy}
      promptLen={props.promptLen}
      activeDecodes={props.activeDecodes}
      tokenBudget={props.tokenBudget}
      pdLinkBwGBs={props.pdLinkBwGBs}
      specDecode={props.specDecode}
      specAlpha={props.specAlpha}
      specGamma={props.specGamma}
      schedSim={props.schedSim}
    />
  );
}
