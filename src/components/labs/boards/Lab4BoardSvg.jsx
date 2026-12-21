import React from 'react';
import HardwareStageFrame from '../HardwareStageFrame';

const RULER_MIN_LOG = Math.log10(0.25);
const RULER_MAX_LOG = Math.log10(16384);
const RULER_X1 = 44;
const RULER_X2 = 876;

function rulerX(val) {
  const clamped = Math.max(0.25, Math.min(16384, val));
  const ratio = (Math.log10(clamped) - RULER_MIN_LOG) / (RULER_MAX_LOG - RULER_MIN_LOG);
  return RULER_X1 + ratio * (RULER_X2 - RULER_X1);
}

function getBwTier(bwTBs) {
  if (bwTBs >= 6) return { lanes: 6, speedClass: 'hw-dash-fast', pipeH: 76, label: '超宽 HBM3e' };
  if (bwTBs >= 2.5) return { lanes: 4, speedClass: 'hw-dash', pipeH: 56, label: '宽通道 HBM3' };
  if (bwTBs >= 0.5) return { lanes: 2, speedClass: 'hw-dash-slow', pipeH: 34, label: '常规 GDDR6X' };
  return { lanes: 1, speedClass: 'hw-dash-slow', pipeH: 18, label: '窄道 LPDDR5X' };
}

const OP_MARKERS = [
  { id: 'SiLU', ai: 1.0, color: '#F59E0B' },
  { id: 'RMSNorm', ai: 1.8, color: '#FB7185' },
  { id: 'FlashAttn', ai: 96, color: '#38BDF8' },
  { id: 'GEMM', ai: 512, color: '#10B981' },
];

export default function Lab4BoardSvg({
  sim,
  batch,
  stage,
  precisionId,
  modelId,
  showCompareGddr,
  showOpBreakdown,
}) {
  const { chip, ridgePoint, ai, achievedTflops, mfuPct, isComputeBound, weightsGB } = sim;
  const bwTier = getBwTier(chip.bwTBs);

  // Active Tensor Core count out of 16
  const litCores = Math.max(1, Math.round((mfuPct / 100) * 16));
  const coreGap = 8;
  const coreSize = 34;
  const coreStartX = 560;
  const coreStartY = 58;

  // Radial MFU gauge (220° arc from 160° to 380°/20°)
  const gaugeCx = 816;
  const gaugeCy = 126;
  const gaugeR = 44;
  const gaugeCirc = 2 * Math.PI * gaugeR;
  const arcSpan = gaugeCirc * 0.72; // 259 deg arc
  const arcFilled = arcSpan * Math.min(1, Math.max(0, mfuPct / 100));

  // Pipe vertical placement centered at y=114
  const pipeCenterY = 114;
  const pipeTop = pipeCenterY - bwTier.pipeH / 2;
  const pipeBot = pipeCenterY + bwTier.pipeH / 2;

  // Ruler markers
  const rxRidge = rulerX(ridgePoint);
  const rxAi = rulerX(ai);
  const aiToRidgeRatio = ai / Math.max(0.01, ridgePoint);

  // Avoid AI badge colliding with Ridge badge on the ruler
  const nearRidge = Math.abs(rxAi - rxRidge) < 76;
  const aiLabelX = nearRidge
    ? rxAi < rxRidge
      ? Math.max(RULER_X1 + 42, rxAi - 38)
      : Math.min(RULER_X2 - 42, rxAi + 38)
    : Math.max(RULER_X1 + 42, Math.min(RULER_X2 - 42, rxAi));

  const statusTone = isComputeBound ? 'ok' : mfuPct < 15 ? 'danger' : 'warn';
  const statusLabel = isComputeBound
    ? `冲上算力平顶 · MFU ${mfuPct.toFixed(0)}%`
    : `搬运墙卡死 · MFU ${mfuPct.toFixed(1)}%`;

  const flowStroke = isComputeBound ? '#10B981' : mfuPct < 15 ? '#EF4444' : '#F59E0B';
  const pipeGlow = isComputeBound ? '#34D399' : '#FBBF24';

  const footerContent = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span>
        {isComputeBound ? (
          <>
            <strong className="text-emerald-300">实时诊断：</strong>
            算术强度 <span className="font-mono text-white">{ai.toFixed(1)}</span> 已越过脊点{' '}
            <span className="font-mono text-sky-300">{ridgePoint.toFixed(1)}</span>，HBM 高速路供血充足，
            Tensor Core 阵全速运转在{' '}
            <span className="font-mono text-emerald-300">{achievedTflops.toFixed(0)} TFLOPS</span> 屋顶平顶。
          </>
        ) : (
          <>
            <strong className={mfuPct < 15 ? 'text-red-300' : 'text-amber-300'}>实时诊断：</strong>
            当前处于{' '}
            <span className="font-mono text-white">{stage === 'decode' ? 'Decode 逐字写字' : 'Prefill 读题'}</span>
            （Batch={batch} · {precisionId}），算术强度{' '}
            <span className="font-mono text-amber-300">{ai.toFixed(1)}</span> 距脊点{' '}
            <span className="font-mono text-sky-300">{ridgePoint.toFixed(1)}</span> 仍差{' '}
            <span className="font-mono text-white">{(ridgePoint / Math.max(0.01, ai)).toFixed(1)}×</span>，
            <span className="font-mono text-red-300">{16 - litCores}/16</span> 个核心组在等数据搬运！
          </>
        )}
      </span>
      <span className="font-mono text-[10.5px] text-slate-400 shrink-0">
        {chip.short} · 权重 {weightsGB.toFixed(1)} GB
      </span>
    </div>
  );

  return (
    <HardwareStageFrame
      badge="LIVE ROOF"
      title="物流高速路（搬运墙）vs 超级算力机床（算力顶）"
      subtitle={`${chip.short} · ${modelId} ${precisionId} · Batch ${batch}`}
      statusTone={statusTone}
      statusLabel={statusLabel}
      footer={footerContent}
    >
      <svg
        viewBox="0 0 920 265"
        className="w-full h-auto select-none block"
        role="img"
        aria-label="Roofline 物流高速路与算力机床实时硬件电路图"
      >
        <defs>
          <linearGradient id="l4-hbm-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f2942" />
            <stop offset="100%" stopColor="#081323" />
          </linearGradient>
          <linearGradient id="l4-pipe-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={flowStroke} stopOpacity="0.22" />
            <stop offset="100%" stopColor={flowStroke} stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="l4-ruler-amber" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#EF4444" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id="l4-ruler-green" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.85" />
          </linearGradient>
        </defs>

        {/* Zone Labels Top Row */}
        <text x="98" y="20" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="monospace" fontWeight="700">
          1. HBM 显存仓库
        </text>
        <text x="248" y="20" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="monospace" fontWeight="700">
          2. 带宽物流高速路 ({bwTier.lanes}车道)
        </text>
        <text x="415" y="20" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="monospace" fontWeight="700">
          3. 瓶颈分诊闸门
        </text>
        <text x="721" y="20" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="monospace" fontWeight="700">
          4. Tensor Core 算力机床阵 ({litCores}/16 运转)
        </text>

        {/* === LEFT: HBM Memory Bank === */}
        <g>
          <rect
            x="22"
            y="32"
            width="152"
            height="160"
            rx="12"
            fill="url(#l4-hbm-grad)"
            stroke="#38BDF8"
            strokeOpacity="0.48"
            strokeWidth="1.4"
          />
          {/* Memory Stack Bars */}
          {[0, 1, 2, 3].map((i) => (
            <rect
              key={i}
              x="36"
              y={50 + i * 21}
              width="124"
              height="15"
              rx="3"
              fill={i === 0 ? '#0ea5e9' : i === 1 ? '#0284c7' : '#0369a1'}
              fillOpacity={isComputeBound ? 0.85 : 0.65}
              stroke="#7dd3fc"
              strokeOpacity="0.35"
              strokeWidth="0.8"
            />
          ))}
          <text x="98" y="61" textAnchor="middle" fill="#F0F9FF" fontSize="9.5" fontFamily="monospace" fontWeight="700">
            {chip.memType}
          </text>
          <text x="98" y="82" textAnchor="middle" fill="#E0F2FE" fontSize="9" fontFamily="monospace">
            权重 {weightsGB.toFixed(1)} GB
          </text>
          <text x="98" y="103" textAnchor="middle" fill="#BAE6FD" fontSize="8.8" fontFamily="monospace">
            {bwTier.label}
          </text>
          <text x="98" y="124" textAnchor="middle" fill="#E0F2FE" fontSize="8.8" fontFamily="monospace">
            每步搬运 1 次权重
          </text>

          {/* Bandwidth Badge */}
          <rect x="36" y="140" width="124" height="40" rx="7" fill="#060D1A" stroke={flowStroke} strokeOpacity="0.65" strokeWidth="1.1" />
          <text x="98" y="157" textAnchor="middle" fill={pipeGlow} fontSize="14" fontFamily="monospace" fontWeight="800">
            {chip.bwTBs >= 1 ? `${chip.bwTBs.toFixed(2)}` : chip.bwTBs.toFixed(3)} TB/s
          </text>
          <text x="98" y="172" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="monospace">
            单卡极限搬运带宽
          </text>
        </g>

        {/* === PIPE: Dynamic Bandwidth Highway === */}
        <g>
          {/* Pipe outer casing scaled to bwTBs */}
          <rect
            x="174"
            y={pipeTop}
            width="148"
            height={bwTier.pipeH}
            rx="6"
            fill="url(#l4-pipe-grad)"
            stroke={flowStroke}
            strokeOpacity="0.65"
            strokeWidth="1.5"
          />
          {/* Lane dashed flows */}
          {Array.from({ length: bwTier.lanes }).map((_, idx) => {
            const spacing = bwTier.pipeH / (bwTier.lanes + 1);
            const ly = pipeTop + spacing * (idx + 1);
            return (
              <line
                key={idx}
                x1="178"
                y1={ly}
                x2="318"
                y2={ly}
                stroke={pipeGlow}
                strokeWidth={bwTier.lanes === 1 ? 2.8 : 2.1}
                strokeLinecap="round"
                className={bwTier.speedClass}
                style={{ animationDelay: `${idx * 0.12}s` }}
              />
            );
          })}

          {/* Pipe annotation above pipe */}
          <text x="248" y={Math.max(46, pipeTop - 10)} textAnchor="middle" fill={pipeGlow} fontSize="10" fontFamily="monospace" fontWeight="700">
            {isComputeBound ? '供血充足 · 畅通' : '排队搬运 · 受限'}
          </text>

          {/* Optional GDDR6X 1.0 TB/s Reference Comparison Bar */}
          {showCompareGddr && (
            <g>
              <rect x="180" y="164" width="136" height="24" rx="5" fill="#0B1324" stroke="#64748B" strokeDasharray="3 2" strokeWidth="1" />
              <text x="248" y="179" textAnchor="middle" fill="#CBD5E1" fontSize="9" fontFamily="monospace">
                对比 GDDR6X 1.0T ({(chip.bwTBs / 1.0).toFixed(2)}×)
              </text>
            </g>
          )}
        </g>

        {/* === CENTER: Ridge Point Triage Gate === */}
        <g>
          <rect
            x="322"
            y="32"
            width="186"
            height="160"
            rx="12"
            fill="#0A1324"
            stroke={flowStroke}
            strokeWidth={isComputeBound ? 1.5 : 2}
            className={!isComputeBound && mfuPct < 15 ? 'hw-pulse' : undefined}
          />
          {/* Gate header status pill */}
          <rect
            x="336"
            y="44"
            width="158"
            height="26"
            rx="13"
            fill={isComputeBound ? '#064E3B' : '#450A0A'}
            stroke={flowStroke}
            strokeWidth="1.2"
          />
          <text
            x="415"
            y="61"
            textAnchor="middle"
            fill={isComputeBound ? '#6EE7B7' : '#FCA5A5'}
            fontSize="11"
            fontFamily="sans-serif"
            fontWeight="800"
          >
            {isComputeBound ? '冲上算力平顶！' : '搬运墙卡死！'}
          </text>

          {/* Physical Gate Valve Icon */}
          <g transform="translate(415, 108)">
            <rect x="-46" y="-22" width="92" height="44" rx="8" fill="#0F172A" stroke="#334155" strokeWidth="1.2" />
            {isComputeBound ? (
              <>
                {/* Open emerald gate bars */}
                <rect x="-38" y="-14" width="76" height="6" rx="3" fill="#10B981" />
                <rect x="-38" y="8" width="76" height="6" rx="3" fill="#10B981" />
                <line x1="-30" y1="0" x2="30" y2="0" stroke="#6EE7B7" strokeWidth="3" className="hw-dash-fast" />
              </>
            ) : (
              <>
                {/* Closed/choked red-amber vertical gate blade */}
                <rect x="-6" y="-16" width="12" height="32" rx="3" fill={mfuPct < 15 ? '#EF4444' : '#F59E0B'} />
                <line x1="-36" y1="0" x2="-12" y2="0" stroke="#FBBF24" strokeWidth="2.5" className="hw-dash-slow" />
                <line x1="12" y1="0" x2="36" y2="0" stroke="#475569" strokeWidth="1.5" strokeDasharray="3 4" />
              </>
            )}
          </g>

          <text x="415" y="149" textAnchor="middle" fill={isComputeBound ? '#A7F3D0' : '#FDE68A'} fontSize="10" fontFamily="sans-serif" fontWeight="700">
            {isComputeBound ? 'Tensor Core 算力吃满' : '算力核心大批空转'}
          </text>
          <text x="415" y="166" textAnchor="middle" fill="#CBD5E1" fontSize="9.5" fontFamily="monospace">
            AI {ai.toFixed(1)} {isComputeBound ? '≥' : '<'} 脊点 {ridgePoint.toFixed(0)}
          </text>
          <text x="415" y="182" textAnchor="middle" fill="#7DD3FC" fontSize="9" fontFamily="monospace">
            {stage === 'prefill' ? 'Prefill (L=1024)' : 'Decode (L=1)'} · B={batch} · {precisionId}
          </text>
        </g>

        {/* Gate -> Compute Bus */}
        <g>
          <line x1="508" y1="88" x2="540" y2="88" stroke={flowStroke} strokeWidth="2.5" className={isComputeBound ? 'hw-dash-fast' : 'hw-dash-slow'} />
          <line x1="508" y1="114" x2="540" y2="114" stroke={flowStroke} strokeWidth="2.5" className={isComputeBound ? 'hw-dash-fast' : 'hw-dash-slow'} />
          <line x1="508" y1="140" x2="540" y2="140" stroke={flowStroke} strokeWidth="2.5" className={isComputeBound ? 'hw-dash-fast' : 'hw-dash-slow'} />
        </g>

        {/* === RIGHT: Tensor Core Array + MFU Gauge === */}
        <g>
          <rect
            x="540"
            y="32"
            width="360"
            height="160"
            rx="12"
            fill="#0A1324"
            stroke={isComputeBound ? '#10B981' : '#334155'}
            strokeOpacity={isComputeBound ? 0.65 : 0.9}
            strokeWidth="1.4"
          />

          <text x="640" y="49" textAnchor="middle" fill="#E2E8F0" fontSize="9.5" fontFamily="monospace" fontWeight="700">
            Tensor Core 阵列 ({litCores}/16 活跃)
          </text>

          {/* 4x4 Core Matrix */}
          {Array.from({ length: 16 }).map((_, idx) => {
            const row = Math.floor(idx / 4);
            const col = idx % 4;
            const cx = coreStartX + col * (coreSize + coreGap);
            const cy = coreStartY + row * (coreSize - 5 + coreGap);
            const active = idx < litCores;
            const tileFill = active
              ? isComputeBound
                ? '#065F46'
                : '#78350F'
              : '#0F172A';
            const tileStroke = active
              ? isComputeBound
                ? '#34D399'
                : '#FBBF24'
              : '#334155';

            return (
              <g key={idx}>
                <rect
                  x={cx}
                  y={cy}
                  width={coreSize}
                  height={coreSize - 5}
                  rx="5"
                  fill={tileFill}
                  stroke={tileStroke}
                  strokeWidth={active ? 1.4 : 0.9}
                />
                {active ? (
                  <>
                    <rect
                      x={cx + 6}
                      y={cy + 6}
                      width={coreSize - 12}
                      height={coreSize - 17}
                      rx="2"
                      fill={isComputeBound ? '#10B981' : '#F59E0B'}
                      fillOpacity="0.65"
                      className="hw-pulse"
                      style={{ animationDelay: `${(idx % 4) * 0.14}s` }}
                    />
                  </>
                ) : (
                  <text
                    x={cx + coreSize / 2}
                    y={cy + (coreSize - 5) / 2 + 3}
                    textAnchor="middle"
                    fill="#475569"
                    fontSize="8"
                    fontFamily="monospace"
                  >
                    闲
                  </text>
                )}
              </g>
            );
          })}

          {/* Separator */}
          <line x1="742" y1="48" x2="742" y2="178" stroke="#1E293B" strokeWidth="1" strokeDasharray="3 3" />

          {/* MFU Radial Gauge */}
          <text x={gaugeCx} y="49" textAnchor="middle" fill="#E2E8F0" fontSize="9.5" fontFamily="monospace" fontWeight="700">
            算力利用率 MFU
          </text>
          <g transform={`translate(${gaugeCx}, ${gaugeCy})`}>
            {/* Background arc */}
            <circle
              r={gaugeR}
              fill="none"
              stroke="#1E293B"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${arcSpan} ${gaugeCirc}`}
              transform="rotate(140)"
            />
            {/* Active arc */}
            <circle
              r={gaugeR}
              fill="none"
              stroke={isComputeBound ? '#10B981' : mfuPct < 15 ? '#EF4444' : '#F59E0B'}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${arcFilled} ${gaugeCirc}`}
              transform="rotate(140)"
            />
            <text
              x="0"
              y="-2"
              textAnchor="middle"
              fill={isComputeBound ? '#6EE7B7' : mfuPct < 15 ? '#FCA5A5' : '#FDE68A'}
              fontSize="19"
              fontFamily="monospace"
              fontWeight="800"
            >
              {mfuPct.toFixed(0)}%
            </text>
            <text x="0" y="14" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="monospace">
              {achievedTflops.toFixed(0)} TF
            </text>
            <text x="0" y="28" textAnchor="middle" fill="#64748B" fontSize="8" fontFamily="monospace">
              / {chip.peakTflops} TF
            </text>
          </g>
          <text x={gaugeCx} y="182" textAnchor="middle" fill={isComputeBound ? '#6EE7B7' : '#CBD5E1'} fontSize="9" fontFamily="monospace">
            {isComputeBound ? '满载平顶区' : '带宽等待中'}
          </text>
        </g>

        {/* === BOTTOM: Log-Scale Arithmetic Intensity vs Ridge Ruler === */}
        <g>
          <rect x="22" y="198" width="878" height="62" rx="10" fill="#08101E" stroke="#1E293B" strokeWidth="1.2" />

          {/* Region captions top lane */}
          <text x={RULER_X1 + 2} y="213" fill="#FBBF24" fontSize="9" fontFamily="monospace" fontWeight="700">
            ◀ 搬运墙斜坡区 (Memory-Bound)
          </text>
          <text x={RULER_X2 - 2} y="213" textAnchor="end" fill="#34D399" fontSize="9" fontFamily="monospace" fontWeight="700">
            算力平顶区 (Compute-Bound) ▶
          </text>

          {/* Track segments */}
          <rect x={RULER_X1} y="220" width={Math.max(4, rxRidge - RULER_X1)} height="8" rx="4" fill="url(#l4-ruler-amber)" />
          <rect x={rxRidge} y="220" width={Math.max(4, RULER_X2 - rxRidge)} height="8" rx="4" fill="url(#l4-ruler-green)" />

          {/* Tick labels lane */}
          {[0.25, 1, 4, 16, 64, 256, 1024, 4096, 16384].map((t) => {
            const tx = rulerX(t);
            return (
              <g key={t}>
                <line x1={tx} y1="228" x2={tx} y2="232" stroke="#475569" strokeWidth="1" />
                <text x={tx} y="241" textAnchor="middle" fill="#64748B" fontSize="8" fontFamily="monospace">
                  {t}
                </text>
              </g>
            );
          })}

          {/* Optional Operator Breakdown Dots (dots on track, clean pill legend below) */}
          {showOpBreakdown && (
            <g>
              {OP_MARKERS.map((op) => {
                const ox = rulerX(op.ai);
                return (
                  <circle
                    key={op.id}
                    cx={ox}
                    cy="224"
                    r="3.8"
                    fill={op.color}
                    stroke="#050811"
                    strokeWidth="1.2"
                  />
                );
              })}
              {/* Clean non-overlapping operator badge strip centered in bottom lane */}
              {OP_MARKERS.map((op, i) => {
                const bx = 56 + i * 102;
                return (
                  <g key={`leg-${op.id}`}>
                    <circle cx={bx} cy="251" r="3" fill={op.color} />
                    <text x={bx + 7} y="254" fill={op.color} fontSize="8" fontFamily="monospace" fontWeight="700">
                      {op.id} {op.ai}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* Ridge Point Marker */}
          <line x1={rxRidge} y1="214" x2={rxRidge} y2="232" stroke="#38BDF8" strokeWidth="2" strokeDasharray="3 2" />
          <rect x={rxRidge - 34} y="202" width="68" height="14" rx="4" fill="#082F49" stroke="#38BDF8" strokeWidth="1" />
          <text x={rxRidge} y="212" textAnchor="middle" fill="#7DD3FC" fontSize="8.5" fontFamily="monospace" fontWeight="700">
            脊点 {ridgePoint.toFixed(0)}
          </text>

          {/* Live AI Pointer Marker */}
          <circle cx={rxAi} cy="224" r="8" fill="#F43F5E" opacity="0.28" className="hw-pulse" />
          <circle cx={rxAi} cy="224" r="4.5" fill="#F43F5E" stroke="#FFFFFF" strokeWidth="1.5" />
          <rect
            x={showOpBreakdown ? 768 : aiLabelX - 46}
            y="243"
            width={showOpBreakdown ? 114 : 92}
            height="14"
            rx="4"
            fill="#4C0519"
            stroke="#FB7185"
            strokeWidth="0.9"
          />
          <text
            x={showOpBreakdown ? 825 : aiLabelX}
            y="253"
            textAnchor="middle"
            fill="#FFE4E6"
            fontSize="8"
            fontFamily="monospace"
            fontWeight="700"
          >
            当前 AI {ai.toFixed(0)} ({aiToRidgeRatio >= 1 ? `${aiToRidgeRatio.toFixed(1)}×` : `${(aiToRidgeRatio * 100).toFixed(0)}%`})
          </text>
        </g>
      </svg>
    </HardwareStageFrame>
  );
}
