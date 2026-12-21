import React from 'react';
import HardwareStageFrame from '../HardwareStageFrame';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export default function Lab7BoardSvg({
  activeCase,
  isFixed,
  view,
  maxAxisMs,
  speedup,
}) {
  const caseId = activeCase?.id || 'sync_lock';
  const busyPct = clamp(view?.gpuBusyPct ?? 0, 0, 100);
  const bubblePct = clamp(view?.bubblePct ?? 0, 0, 100);
  const activeSmCount = Math.round((busyPct / 100) * 12);
  const msDigits = maxAxisMs < 20 ? 1 : 0;

  const statusTone = isFixed ? 'ok' : bubblePct >= 40 ? 'danger' : 'warn';
  const statusLabel = isFixed
    ? `已修复 · 利用率 ${busyPct.toFixed(0)}%`
    : `气泡告警 ${bubblePct.toFixed(0)}%`;

  // Circular gauge math (r=34 => circumference ≈ 213.63)
  const r = 34;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - busyPct / 100);
  const gaugeColor = busyPct >= 70 ? '#10b981' : busyPct >= 40 ? '#f59e0b' : '#f43f5e';

  const busLabel = isFixed
    ? caseId === 'sync_lock'
      ? '异步流无锁直通'
      : caseId === 'cuda_graph'
        ? 'CUDA Graph 单次激光发射'
        : caseId === 'no_overlap'
          ? '双 Stream 并发重叠'
          : '900 GB/s NVLink 高速桥'
    : caseId === 'sync_lock'
      ? '.item() 隐式同步锁阻塞'
      : caseId === 'cuda_graph'
        ? 'Python 逐条碎针阻塞'
        : caseId === 'no_overlap'
          ? '单车道串行干等'
          : '100 GB/s 跨机慢网卡堵车';

  const rightMeta = isFixed ? (
    <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-mono font-bold border border-emerald-400/50 bg-emerald-500/15 text-emerald-300">
      加速 {speedup.toFixed(2)}x
    </span>
  ) : (
    <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-mono font-bold border border-rose-400/45 bg-rose-500/15 text-rose-300">
      {activeCase?.badge} · 故障现场
    </span>
  );

  const footer = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2 text-slate-300">
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${
            isFixed ? 'bg-emerald-400' : 'bg-rose-400 hw-pulse'
          }`}
        />
        <span>
          {isFixed ? (
            <>
              <strong className="text-emerald-300">通畅：</strong>
              {busLabel}，GPU 空转气泡压至{' '}
              <strong className="font-mono text-emerald-300">{bubblePct.toFixed(1)}%</strong>
              ，单步 <strong className="font-mono text-sky-300">{view.totalMs.toFixed(msDigits)} ms</strong>。
            </>
          ) : (
            <>
              <strong className="text-rose-300">真凶定位：</strong>
              {busLabel}，右侧 SM 矩阵有{' '}
              <strong className="font-mono text-rose-300">{12 - activeSmCount}/12</strong> 格处于空等气泡态！
            </>
          )}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-[10.5px] font-mono text-slate-400">
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
          SM 满载
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm border border-dashed border-rose-400 bg-rose-500/20 inline-block" />
          气泡空等
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm bg-sky-400 inline-block" />
          通信流/NVLink
        </span>
      </div>
    </div>
  );

  return (
    <HardwareStageFrame
      badge="LIVE TRACE PCB"
      title="CPU 发射台 → 互连通道 → GPU SM 引擎"
      subtitle={busLabel}
      statusLabel={statusLabel}
      statusTone={statusTone}
      rightMeta={rightMeta}
      footer={footer}
    >
      <svg
        viewBox="0 0 920 265"
        className="w-full h-auto block select-none"
        role="img"
        aria-label={`Lab 7 硬件抓气泡实时电路图：${busLabel}`}
      >
        <defs>
          <marker id="l7-arr-grn" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#10b981" />
          </marker>
          <marker id="l7-arr-sky" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#38bdf8" />
          </marker>
          <marker id="l7-arr-red" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#f43f5e" />
          </marker>
          <marker id="l7-arr-amb" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#f59e0b" />
          </marker>
          <marker id="l7-arr-vio" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#a78bfa" />
          </marker>
          <linearGradient id="l7-laser-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="50%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#6ee7b7" />
          </linearGradient>
          <linearGradient id="l7-nvlink-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0ea5e9" />
            <stop offset="50%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#0ea5e9" />
          </linearGradient>
          <filter id="l7-glow-grn" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="l7-glow-red" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Subtle zone background labels */}
        <rect x="14" y="14" width="182" height="236" rx="14" fill="#0b1324" fillOpacity="0.85" stroke="#334155" strokeWidth="1" />
        <rect x="210" y="14" width="298" height="236" rx="14" fill="#081120" fillOpacity="0.72" stroke="#1e293b" strokeWidth="1" strokeDasharray="4 4" />
        <rect x="522" y="14" width="384" height="236" rx="14" fill="#0b1324" fillOpacity="0.85" stroke="#334155" strokeWidth="1" />

        {/* Zone Header Captions */}
        <text x="105" y="34" textAnchor="middle" fill="#c4b5fd" fontSize="11" fontWeight="700" fontFamily="ui-monospace, monospace">
          CPU 发射台
        </text>
        <text x="359" y="34" textAnchor="middle" fill="#94a3b8" fontSize="10.5" fontWeight="700" fontFamily="ui-monospace, monospace">
          {caseId === 'cross_node_tp' ? '多卡 / 跨机互连通道' : 'PCIe / CUDA Stream 通道'}
        </text>
        <text x="714" y="34" textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="700" fontFamily="ui-monospace, monospace">
          GPU SM 执行引擎 · 利用率仪表
        </text>

        {/* ==================== LEFT: CPU LAUNCH PAD ==================== */}
        {/* Outer pins on right edge (nozzle) */}
        <rect x="193" y="96" width="8" height="12" rx="2" fill="#475569" />
        <rect x="193" y="126" width="8" height="12" rx="2" fill="#475569" />
        <rect x="193" y="156" width="8" height="12" rx="2" fill="#475569" />

        {/* Host CPU Die Frame */}
        <rect
          x="32"
          y="50"
          width="146"
          height="140"
          rx="10"
          fill={isFixed ? '#0c1f30' : '#1b1429'}
          stroke={isFixed ? '#10b981' : caseId === 'sync_lock' || caseId === 'cuda_graph' ? '#f43f5e' : '#8b5cf6'}
          strokeWidth="1.6"
        />
        <text x="105" y="70" textAnchor="middle" fill="#e2e8f0" fontSize="11.5" fontWeight="700">
          Host Python / Driver
        </text>

        {/* Mini CPU Core Grid */}
        {[0, 1].map((row) =>
          [0, 1, 2].map((col) => {
            const idx = row * 3 + col;
            const active = isFixed || idx < 2;
            return (
              <rect
                key={`cpu-${idx}`}
                x={46 + col * 42}
                y={82 + row * 32}
                width="34"
                height="24"
                rx="4"
                fill={
                  !isFixed && (caseId === 'sync_lock' || caseId === 'cuda_graph') && idx === 0
                    ? '#4c0519'
                    : active
                      ? '#2e1065'
                      : '#0f172a'
                }
                stroke={
                  !isFixed && (caseId === 'sync_lock' || caseId === 'cuda_graph') && idx === 0
                    ? '#f43f5e'
                    : active
                      ? '#a78bfa'
                      : '#334155'
                }
                strokeWidth="1.1"
              />
            );
          })
        )}
        <text x="63" y="98" textAnchor="middle" fill="#ddd6fe" fontSize="8.5" fontFamily="monospace">Py</text>
        <text x="105" y="98" textAnchor="middle" fill="#ddd6fe" fontSize="8.5" fontFamily="monospace">RT</text>
        <text x="147" y="98" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">IO</text>
        <text x="63" y="130" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">Q1</text>
        <text x="105" y="130" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">Q2</text>
        <text x="147" y="130" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">Log</text>

        {/* CPU status pill */}
        <rect
          x="42"
          y="152"
          width="126"
          height="26"
          rx="6"
          fill={isFixed ? '#064e3b' : '#4c0519'}
          stroke={isFixed ? '#10b981' : '#f43f5e'}
          strokeWidth="1"
        />
        <text
          x="105"
          y="169"
          textAnchor="middle"
          fill={isFixed ? '#6ee7b7' : '#fecdd3'}
          fontSize="9.8"
          fontWeight="700"
        >
          {isFixed
            ? caseId === 'cuda_graph'
              ? '1 次 Graph 发射 ✓'
              : caseId === 'no_overlap'
                ? '双流并发派发 ✓'
                : '异步预取满队 ✓'
            : caseId === 'sync_lock'
              ? '刹车等 GPU 读数!'
              : caseId === 'cuda_graph'
                ? '逐条慢发 (10.2ms)'
                : caseId === 'no_overlap'
                  ? '串行派发 · 阻塞'
                  : '等待跨机同步'}
        </text>

        {/* Bottom Legend Hint under CPU */}
        <text x="105" y="216" textAnchor="middle" fill="#94a3b8" fontSize="9.8" fontFamily="monospace">
          单步耗时：{view.totalMs.toFixed(msDigits)} ms
        </text>
        <text x="105" y="233" textAnchor="middle" fill="#64748b" fontSize="9.2" fontFamily="monospace">
          修复前：{maxAxisMs.toFixed(msDigits)} ms
        </text>

        {/* ==================== MIDDLE: DYNAMIC CHANNEL BY CASE ==================== */}

        {/* CASE 1: sync_lock */}
        {caseId === 'sync_lock' && (
          <g>
            {/* Base rails */}
            <rect x="218" y="102" width="282" height="44" rx="10" fill="#0f172a" stroke="#334155" strokeWidth="1.2" />
            <text x="359" y="64" textAnchor="middle" fill={isFixed ? '#6ee7b7' : '#fda4af'} fontSize="10.5" fontWeight="700">
              {isFixed ? '✅ 异步日志解除锁死，指令连续灌满 GPU' : '⚠️ print(loss.item()) 强制 CPU/GPU 同步'}
            </text>

            {!isFixed ? (
              <g>
                {/* Incoming jammed flow from CPU to Lock */}
                <line x1="201" y1="124" x2="318" y2="124" stroke="#f59e0b" strokeWidth="4" className="hw-dash-slow" />
                {/* Starved trickling gap after Lock to GPU */}
                <line x1="400" y1="124" x2="514" y2="124" stroke="#475569" strokeWidth="2.5" strokeDasharray="3 9" />

                {/* Reverse feedback red arrow forcing brake */}
                <path
                  d="M495 152 Q359 194 218 152"
                  fill="none"
                  stroke="#f43f5e"
                  strokeWidth="2.2"
                  className="hw-dash"
                  markerEnd="url(#l7-arr-red)"
                />
                <rect x="278" y="168" width="162" height="22" rx="11" fill="#4c0519" stroke="#f43f5e" strokeWidth="1" />
                <text x="359" y="182.5" textAnchor="middle" fill="#fecdd3" fontSize="9.5" fontWeight="700">
                  读回标量 · 整条队列急刹车
                </text>

                {/* Blinking Red Padlock */}
                <g className="hw-pulse" filter="url(#l7-glow-red)">
                  {/* Shackle */}
                  <path
                    d="M343 114 V100 C343 88 375 88 375 100 V114"
                    fill="none"
                    stroke="#fb7185"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                  {/* Lock Body */}
                  <rect x="331" y="110" width="56" height="40" rx="8" fill="#881337" stroke="#fb7185" strokeWidth="2.2" />
                  <circle cx="359" cy="127" r="5" fill="#fecdd3" />
                  <rect x="357" y="131" width="4" height="9" rx="1.5" fill="#fecdd3" />
                </g>

                <rect x="282" y="206" width="154" height="24" rx="6" fill="#450a0a" stroke="#f43f5e" strokeWidth="1.2" />
                <text x="359" y="222" textAnchor="middle" fill="#fecdd3" fontSize="10" fontWeight="700" fontFamily="monospace">
                  .item() 隐式同步锁
                </text>
              </g>
            ) : (
              <g>
                {/* Shattered lock ghost outline */}
                <g opacity="0.45">
                  <path d="M343 96 L333 84" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M375 96 L386 83" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
                  <rect x="339" y="76" width="40" height="20" rx="5" fill="none" stroke="#64748b" strokeDasharray="3 3" />
                  <text x="359" y="90" textAnchor="middle" fill="#6ee7b7" fontSize="8.8" fontWeight="700">
                    锁已碎
                  </text>
                </g>
                {/* High-speed green laser stream */}
                <line x1="201" y1="117" x2="516" y2="117" stroke="#10b981" strokeWidth="4" className="hw-dash-fast" markerEnd="url(#l7-arr-grn)" filter="url(#l7-glow-grn)" />
                <line x1="201" y1="133" x2="516" y2="133" stroke="#38bdf8" strokeWidth="3" className="hw-dash-fast" markerEnd="url(#l7-arr-sky)" />
                <rect x="275" y="168" width="168" height="24" rx="12" fill="#064e3b" stroke="#10b981" strokeWidth="1.2" />
                <text x="359" y="184" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="700">
                  Async Queue 满载 · 气泡 5%
                </text>
                <text x="359" y="218" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontFamily="monospace" fontWeight="700">
                  100ms → 58ms (-42%)
                </text>
              </g>
            )}
          </g>
        )}

        {/* CASE 2: cuda_graph */}
        {caseId === 'cuda_graph' && (
          <g>
            <rect x="218" y="98" width="282" height="52" rx="10" fill="#0f172a" stroke="#334155" strokeWidth="1.2" />
            <text x="359" y="64" textAnchor="middle" fill={isFixed ? '#6ee7b7' : '#fcd34d'} fontSize="10.5" fontWeight="700">
              {isFixed ? '✅ 20 个零碎算子合体为一条宏指令激光束' : '⚠️ 发射口滴答吐小点，GPU 长期吃不饱'}
            </text>

            {!isFixed ? (
              <g>
                {/* Slow dashed background line */}
                <line x1="201" y1="124" x2="514" y2="124" stroke="#334155" strokeWidth="2" className="hw-dash-slow" />
                {/* Fragmented dripping kernel dots with big gaps */}
                {[226, 266, 306, 352, 404, 456, 494].map((cx, i) => (
                  <g key={`dot-${i}`}>
                    <circle
                      cx={cx}
                      cy="124"
                      r={i % 2 === 0 ? 5.5 : 4.2}
                      fill={i % 3 === 0 ? '#a78bfa' : '#f59e0b'}
                      className="hw-pulse"
                      style={{ animationDelay: `${i * 0.14}s` }}
                    />
                    {i < 6 && (
                      <text x={cx + 21} y="143" textAnchor="middle" fill="#64748b" fontSize="7.8" fontFamily="monospace">
                        缝隙
                      </text>
                    )}
                  </g>
                ))}
                <rect x="256" y="170" width="206" height="24" rx="12" fill="#451a03" stroke="#f59e0b" strokeWidth="1.1" />
                <text x="359" y="186" textAnchor="middle" fill="#fde68a" fontSize="9.8" fontWeight="700">
                  Launch 缝隙气泡 82% · 吃不饱
                </text>
                <text x="359" y="218" textAnchor="middle" fill="#fda4af" fontSize="10" fontFamily="monospace" fontWeight="700">
                  CPU 发射耗时 10.2 ms
                </text>
              </g>
            ) : (
              <g>
                {/* High-speed fused CUDA Graph laser beam */}
                <rect x="202" y="110" width="308" height="28" rx="14" fill="url(#l7-laser-grad)" fillOpacity="0.26" filter="url(#l7-glow-grn)" />
                <line x1="202" y1="124" x2="512" y2="124" stroke="url(#l7-laser-grad)" strokeWidth="10" strokeLinecap="round" filter="url(#l7-glow-grn)" />
                <line x1="202" y1="124" x2="516" y2="124" stroke="#ecfeff" strokeWidth="3" className="hw-dash-fast" markerEnd="url(#l7-arr-grn)" />
                <rect x="262" y="102" width="194" height="19" rx="9.5" fill="#064e3b" stroke="#6ee7b7" strokeWidth="1" />
                <text x="359" y="115" textAnchor="middle" fill="#ecfdf5" fontSize="9.2" fontWeight="700" fontFamily="monospace">
                  CUDA GRAPH × 20 Kernels
                </text>

                <rect x="260" y="170" width="198" height="24" rx="12" fill="#064e3b" stroke="#10b981" strokeWidth="1.2" />
                <text x="359" y="186" textAnchor="middle" fill="#6ee7b7" fontSize="9.8" fontWeight="700">
                  发射耗时暴降 85% (1.5 ms) ✓
                </text>
                <text x="359" y="218" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontFamily="monospace" fontWeight="700">
                  12.0ms → 3.2ms (3.75x 提速)
                </text>
              </g>
            )}
          </g>
        )}

        {/* CASE 3: no_overlap */}
        {caseId === 'no_overlap' && (
          <g>
            <text x="359" y="56" textAnchor="middle" fill={isFixed ? '#6ee7b7' : '#fcd34d'} fontSize="10.5" fontWeight="700">
              {isFixed ? '✅ 双 Stream 并行绿灯 · 通信藏入计算下方' : '⚠️ 计算与 NCCL 挤在单车道 · 排队干等'}
            </text>

            {!isFixed ? (
              <g>
                {/* Single jammed lane */}
                <text x="224" y="96" fill="#cbd5e1" fontSize="9.2" fontFamily="monospace" fontWeight="700">
                  单车道串行 (Stream 0)
                </text>
                <rect x="218" y="104" width="284" height="38" rx="8" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.4" />
                {/* Compute block then NCCL block serially */}
                <rect x="224" y="110" width="144" height="26" rx="5" fill="#10b981" fillOpacity="0.88" />
                <text x="296" y="127" textAnchor="middle" fill="#022c22" fontSize="9.8" fontWeight="700" fontFamily="monospace">
                  Compute 100ms
                </text>
                {/* Red stop wall between them */}
                <line x1="373" y1="106" x2="373" y2="140" stroke="#f43f5e" strokeWidth="3" className="hw-pulse" />
                <rect x="378" y="110" width="118" height="26" rx="5" fill="#0ea5e9" fillOpacity="0.88" />
                <text x="437" y="127" textAnchor="middle" fill="#082f49" fontSize="9.5" fontWeight="700" fontFamily="monospace">
                  NCCL 等 40ms
                </text>

                {/* Idle second lane */}
                <rect x="218" y="156" width="284" height="32" rx="8" fill="#0b1120" stroke="#475569" strokeDasharray="5 4" />
                <text x="360" y="176" textAnchor="middle" fill="#64748b" fontSize="9.8" fontFamily="monospace">
                  Stream 1 通信车道 · 闲置空转 ✗
                </text>

                <text x="359" y="218" textAnchor="middle" fill="#fda4af" fontSize="10" fontFamily="monospace" fontWeight="700">
                  总耗时：100 + 40 = 140 ms
                </text>
              </g>
            ) : (
              <g>
                {/* Lane 1: Compute Stream */}
                <text x="224" y="80" fill="#6ee7b7" fontSize="9.2" fontFamily="monospace" fontWeight="700">
                  Stream 0 · 计算车道 (绿灯)
                </text>
                <rect x="218" y="88" width="284" height="34" rx="8" fill="#052e2b" stroke="#10b981" strokeWidth="1.4" />
                <line x1="226" y1="105" x2="496" y2="105" stroke="#10b981" strokeWidth="5" className="hw-dash-fast" markerEnd="url(#l7-arr-grn)" filter="url(#l7-glow-grn)" />
                <rect x="294" y="95" width="130" height="20" rx="10" fill="#064e3b" stroke="#34d399" strokeWidth="0.9" />
                <text x="359" y="108.5" textAnchor="middle" fill="#a7f3d0" fontSize="9.2" fontWeight="700" fontFamily="monospace">
                  GEMM 100ms 满载
                </text>

                {/* Sync bracket showing overlap */}
                <line x1="359" y1="122" x2="359" y2="146" stroke="#34d399" strokeWidth="1.6" strokeDasharray="3 2" />

                {/* Lane 2: Comm Stream */}
                <text x="224" y="139" fill="#7dd3fc" fontSize="9.2" fontFamily="monospace" fontWeight="700">
                  Stream 1 · NCCL 通信车道 (绿灯)
                </text>
                <rect x="218" y="147" width="284" height="34" rx="8" fill="#082f49" stroke="#38bdf8" strokeWidth="1.4" />
                <line x1="226" y1="164" x2="496" y2="164" stroke="#38bdf8" strokeWidth="5" className="hw-dash-fast" markerEnd="url(#l7-arr-sky)" />
                <rect x="284" y="154" width="150" height="20" rx="10" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="0.9" />
                <text x="359" y="167.5" textAnchor="middle" fill="#e0f2fe" fontSize="9.2" fontWeight="700" fontFamily="monospace">
                  AllReduce 40ms 隐藏!
                </text>

                <rect x="268" y="198" width="182" height="24" rx="12" fill="#064e3b" stroke="#10b981" strokeWidth="1.2" />
                <text x="359" y="214" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="700" fontFamily="monospace">
                  140ms → 100ms (0% 气泡!)
                </text>
              </g>
            )}
          </g>
        )}

        {/* CASE 4: cross_node_tp */}
        {caseId === 'cross_node_tp' && (
          <g>
            <text x="359" y="56" textAnchor="middle" fill={isFixed ? '#6ee7b7' : '#fda4af'} fontSize="10.5" fontWeight="700">
              {isFixed ? '✅ TP 锁回单机内 NVLink · 带宽暴涨 9×' : '⚠️ TP 跨过慢速网卡 · 双机严重堵车'}
            </text>

            {/* Left Node Box */}
            <rect x="218" y="84" width="76" height="86" rx="8" fill="#0f172a" stroke={isFixed ? '#10b981' : '#38bdf8'} strokeWidth="1.4" />
            <text x="256" y="106" textAnchor="middle" fill="#e0f2fe" fontSize="10" fontWeight="700" fontFamily="monospace">
              {isFixed ? 'GPU 0-3' : 'Node A'}
            </text>
            <rect x="230" y="116" width="52" height="16" rx="3" fill="#082f49" stroke="#38bdf8" strokeWidth="0.9" />
            <text x="256" y="127" textAnchor="middle" fill="#7dd3fc" fontSize="8.2" fontFamily="monospace">TP Shard</text>
            <rect x="230" y="138" width="52" height="16" rx="3" fill="#064e3b" stroke="#10b981" strokeWidth="0.9" />
            <text x="256" y="149" textAnchor="middle" fill="#6ee7b7" fontSize="8.2" fontFamily="monospace">GEMM</text>

            {/* Right Node Box */}
            <rect x="424" y="84" width="76" height="86" rx="8" fill="#0f172a" stroke={isFixed ? '#10b981' : '#f43f5e'} strokeWidth="1.4" />
            <text x="462" y="106" textAnchor="middle" fill="#e0f2fe" fontSize="10" fontWeight="700" fontFamily="monospace">
              {isFixed ? 'GPU 4-7' : 'Node B'}
            </text>
            <rect x="436" y="116" width="52" height="16" rx="3" fill="#082f49" stroke="#38bdf8" strokeWidth="0.9" />
            <text x="462" y="127" textAnchor="middle" fill="#7dd3fc" fontSize="8.2" fontFamily="monospace">TP Shard</text>
            <rect x="436" y="138" width="52" height="16" rx="3" fill="#064e3b" stroke="#10b981" strokeWidth="0.9" />
            <text x="462" y="149" textAnchor="middle" fill="#6ee7b7" fontSize="8.2" fontFamily="monospace">GEMM</text>

            {!isFixed ? (
              <g>
                {/* Thin congested red cross-node NIC wire */}
                <line x1="294" y1="127" x2="424" y2="127" stroke="#f43f5e" strokeWidth="4.5" filter="url(#l7-glow-red)" />
                <line x1="294" y1="127" x2="424" y2="127" stroke="#fecdd3" strokeWidth="1.8" className="hw-dash-slow" />
                {/* Jammed packets piled up at both ends */}
                <circle cx="305" cy="118" r="4" fill="#fb7185" className="hw-pulse" />
                <circle cx="313" cy="136" r="4" fill="#fb7185" className="hw-pulse" />
                <circle cx="406" cy="118" r="4" fill="#fb7185" className="hw-pulse" />
                <circle cx="414" cy="136" r="4" fill="#fb7185" className="hw-pulse" />
                <rect x="303" y="88" width="112" height="22" rx="11" fill="#4c0519" stroke="#f43f5e" strokeWidth="1.1" />
                <text x="359" y="102.5" textAnchor="middle" fill="#fecdd3" fontSize="9.2" fontWeight="700" fontFamily="monospace">
                  100GB/s 慢网卡
                </text>
                <rect x="266" y="186" width="186" height="24" rx="12" fill="#450a0a" stroke="#f43f5e" strokeWidth="1.1" />
                <text x="359" y="202" textAnchor="middle" fill="#fecdd3" fontSize="9.8" fontWeight="700" fontFamily="monospace">
                  AllReduce 堵车 72ms (78%)
                </text>
                <text x="359" y="229" textAnchor="middle" fill="#fda4af" fontSize="9.5" fontFamily="monospace">
                  92ms 总耗时 · 仅 21.7% 忙碌
                </text>
              </g>
            ) : (
              <g>
                {/* Wide NVLink high-speed bridge */}
                <rect x="294" y="103" width="130" height="48" rx="6" fill="url(#l7-nvlink-grad)" fillOpacity="0.22" stroke="#10b981" strokeWidth="1.5" filter="url(#l7-glow-grn)" />
                <line x1="298" y1="115" x2="420" y2="115" stroke="#10b981" strokeWidth="3" className="hw-dash-fast" />
                <line x1="298" y1="127" x2="420" y2="127" stroke="#38bdf8" strokeWidth="3.5" className="hw-dash-fast" />
                <line x1="298" y1="139" x2="420" y2="139" stroke="#6ee7b7" strokeWidth="3" className="hw-dash-fast" />

                <rect x="303" y="75" width="112" height="22" rx="11" fill="#064e3b" stroke="#34d399" strokeWidth="1.1" />
                <text x="359" y="89.5" textAnchor="middle" fill="#a7f3d0" fontSize="9.2" fontWeight="700" fontFamily="monospace">
                  900GB/s NVLink
                </text>
                <rect x="266" y="186" width="186" height="24" rx="12" fill="#064e3b" stroke="#10b981" strokeWidth="1.2" />
                <text x="359" y="202" textAnchor="middle" fill="#6ee7b7" fontSize="9.8" fontWeight="700" fontFamily="monospace">
                  AllReduce 缩至 8ms (1/9!)
                </text>
                <text x="359" y="229" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontFamily="monospace" fontWeight="700">
                  92ms → 28ms (3.29x 加速)
                </text>
              </g>
            )}
          </g>
        )}

        {/* ==================== RIGHT: GPU SM MATRIX + GAUGE ==================== */}
        {/* SM Grid Frame */}
        <rect x="536" y="50" width="228" height="154" rx="10" fill="#07101f" stroke={isFixed ? '#10b981' : '#475569'} strokeWidth="1.5" />
        <text x="650" y="69" textAnchor="middle" fill="#cbd5e1" fontSize="10.2" fontWeight="700" fontFamily="monospace">
          Tensor Core SM 阵列 ({activeSmCount}/12 活跃)
        </text>

        {/* 4x3 SM Tiles */}
        {Array.from({ length: 12 }).map((_, i) => {
          const col = i % 4;
          const row = Math.floor(i / 4);
          const tx = 548 + col * 52;
          const ty = 80 + row * 38;
          const isBusy = i < activeSmCount;
          return (
            <g key={`sm-${i}`}>
              <rect
                x={tx}
                y={ty}
                width="44"
                height="30"
                rx="5"
                fill={isBusy ? '#064e3b' : '#161b26'}
                stroke={isBusy ? '#10b981' : '#fb7185'}
                strokeOpacity={isBusy ? 0.95 : 0.45}
                strokeWidth="1.2"
                strokeDasharray={isBusy ? undefined : '3 2.5'}
              />
              {isBusy ? (
                <>
                  <rect x={tx + 6} y={ty + 6} width="14" height="8" rx="1.5" fill="#10b981" fillOpacity="0.85" />
                  <rect x={tx + 24} y={ty + 6} width="14" height="8" rx="1.5" fill="#34d399" fillOpacity="0.8" />
                  <text
                    x={tx + 22}
                    y={ty + 25}
                    textAnchor="middle"
                    fill="#a7f3d0"
                    fontSize="7.8"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    SM{i}
                  </text>
                </>
              ) : (
                <text
                  x={tx + 22}
                  y={ty + 18.5}
                  textAnchor="middle"
                  fill="#fda4af"
                  fillOpacity="0.72"
                  fontSize="8.2"
                  fontWeight="700"
                >
                  气泡
                </text>
              )}
            </g>
          );
        })}

        {/* Status caption under SM grid */}
        <text x="650" y="223" textAnchor="middle" fill={isFixed ? '#6ee7b7' : '#fda4af'} fontSize="10" fontWeight="700">
          {isFixed ? '算力阵列基本吃饱 · 几乎零空等' : `有 ${12 - activeSmCount} 格 SM 正在干等气泡`}
        </text>
        <text x="650" y="239" textAnchor="middle" fill="#64748b" fontSize="9.2" fontFamily="monospace">
          有效计算 {busyPct.toFixed(1)}% · 浪费 {bubblePct.toFixed(1)}%
        </text>

        {/* Rightmost Circular Utilization Gauge */}
        <rect x="778" y="50" width="114" height="190" rx="10" fill="#07101f" stroke="#334155" strokeWidth="1.2" />
        <text x="835" y="70" textAnchor="middle" fill="#94a3b8" fontSize="9.8" fontWeight="700" fontFamily="monospace">
          GPU 利用率
        </text>

        <g transform="translate(835, 122)">
          <circle r={r} fill="none" stroke="#1e293b" strokeWidth="9" />
          <circle
            r={r}
            fill="none"
            stroke={gaugeColor}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
            transform="rotate(-90)"
            style={{ transition: 'stroke-dashoffset 0.55s ease-out, stroke 0.35s ease' }}
          />
          <text
            y="5"
            textAnchor="middle"
            fill={gaugeColor}
            fontSize="17"
            fontWeight="800"
            fontFamily="ui-monospace, monospace"
          >
            {busyPct.toFixed(0)}%
          </text>
        </g>

        <rect
          x="792"
          y="174"
          width="86"
          height="24"
          rx="12"
          fill={busyPct >= 70 ? '#064e3b' : busyPct >= 40 ? '#451a03' : '#4c0519'}
          stroke={gaugeColor}
          strokeWidth="1"
        />
        <text x="835" y="190" textAnchor="middle" fill={isFixed ? '#6ee7b7' : '#fde68a'} fontSize="9.6" fontWeight="700">
          {busyPct >= 70 ? '满载飙绿 ✓' : busyPct >= 40 ? '轻度饥饿' : '严重空转!'}
        </text>

        <text x="835" y="216" textAnchor="middle" fill="#94a3b8" fontSize="9.2" fontFamily="monospace">
          加速比 {speedup.toFixed(2)}x
        </text>
        <text x="835" y="231" textAnchor="middle" fill="#64748b" fontSize="8.8" fontFamily="monospace">
          气泡 {bubblePct.toFixed(0)}%
        </text>
      </svg>
    </HardwareStageFrame>
  );
}
