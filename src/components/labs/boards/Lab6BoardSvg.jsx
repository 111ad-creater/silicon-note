import React from 'react';
import HardwareStageFrame from '../HardwareStageFrame';

const ZERO_LABELS = {
  ddp: 'DDP 不切分',
  zero1: 'ZeRO-1 切优化器',
  zero2: 'ZeRO-2 切优化器+梯度',
  zero3: 'ZeRO-3 全切分',
};

export default function Lab6BoardSvg({
  sim,
  modelId,
  gpuCount,
  zeroId,
  ckptMode,
  limitGb = 80,
}) {
  const {
    weights,
    grads,
    opt,
    act,
    currentTotal,
    isOOM,
    saveMultiplier,
    commOverhead,
    computeCost,
    baseAct,
  } = sim;

  const isZero1Plus = zeroId === 'zero1' || zeroId === 'zero2' || zeroId === 'zero3';
  const isZero2Plus = zeroId === 'zero2' || zeroId === 'zero3';
  const isZero3 = zeroId === 'zero3';
  const isShardingActive = gpuCount > 1 && zeroId !== 'ddp';
  const isCkptOn = ckptMode !== 'none';

  // Primary 80GB Tank Geometry
  const tankX = 36;
  const tankY = 58;
  const tankW = 128;
  const tankH = 166;
  const tankBottom = tankY + tankH;

  // Dynamic scale: keep 80GB line prominently visible even when overflowing moderately
  // If > 80GB, cap visible stack scale cleanly while showing overflow cap burst!
  const tankScaleMax = isOOM ? Math.max(115, currentTotal * 1.12) : 96;
  const pxPerGb = tankH / tankScaleMax;
  const redLineY = tankBottom - Math.min(tankH - 18, limitGb * pxPerGb);

  const hW = Math.max(2, weights * pxPerGb);
  const hG = Math.max(2, grads * pxPerGb);
  const hO = Math.max(2, opt * pxPerGb);
  const hA = Math.max(2, act * pxPerGb);

  const yW = tankBottom - hW;
  const yG = yW - hG;
  const yO = yG - hO;
  const yA = yO - hA;
  const stackTopY = Math.max(tankY - 8, yA);

  // Cluster Rack Rendering Config
  const clusterCols = gpuCount === 64 ? 8 : gpuCount === 16 ? 4 : 4;
  const totalSlots = gpuCount === 64 ? 64 : gpuCount === 16 ? 16 : 8;
  const rackX = 594;
  const rackY = 58;
  const rackW = 290;
  const rackH = 166;

  const cellGap = gpuCount === 64 ? 4 : 8;
  const innerPad = 14;
  const slotW = (rackW - innerPad * 2 - cellGap * (clusterCols - 1)) / clusterCols;
  const clusterRows = Math.ceil(totalSlots / clusterCols);
  const slotH = (rackH - innerPad * 2 - cellGap * (clusterRows - 1)) / clusterRows;

  const fillRatio = Math.min(1, currentTotal / limitGb);
  const statusTone = isOOM ? 'danger' : 'ok';
  const statusLabel = isOOM
    ? `单卡 OOM 爆舱 (+${(currentTotal - limitGb).toFixed(1)}G)`
    : `健康入舱 · 余 ${(limitGb - currentTotal).toFixed(1)}G`;

  const actCutPct = baseAct > 0 ? Math.round((1 - act / baseAct) * 100) : 0;

  const footerContent = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span>
        {isOOM ? (
          <>
            <strong className="text-red-300">实时告警：</strong>
            <span className="font-mono text-white">{modelId}</span> 在 {gpuCount} 卡 ·{' '}
            <span className="font-mono text-amber-300">{ZERO_LABELS[zeroId]}</span> 下单卡需{' '}
            <span className="font-mono text-red-300">{currentTotal.toFixed(1)} GB</span>，冲破 80GB H100 物理红线！
            建议增加卡数、切到更高 ZeRO 级别或打开重计算旁路。
          </>
        ) : (
          <>
            <strong className="text-emerald-300">实时稳态：</strong>
            相比单卡 DDP 基准已压缩{' '}
            <span className="font-mono text-emerald-300">{saveMultiplier.toFixed(2)}×</span>，
            单卡显存压入 <span className="font-mono text-white">{currentTotal.toFixed(1)} / 80 GB</span> 绿线内
            {isCkptOn ? `（重计算削掉 ${actCutPct}% 激活值）` : ''}
            {isShardingActive ? `，经 NVLink 均分至 ${gpuCount} 张卡` : ''}。
          </>
        )}
      </span>
      <span className="font-mono text-[10.5px] text-slate-400 shrink-0">
        通信 {commOverhead} · 算力 {computeCost}
      </span>
    </div>
  );

  return (
    <HardwareStageFrame
      badge="LIVE HBM"
      title="80GB H100 显存压舱 + 重计算回路 + ZeRO 跨卡总线"
      subtitle={`${modelId} · ${gpuCount} 卡 · ${ZERO_LABELS[zeroId]}`}
      statusTone={statusTone}
      statusLabel={statusLabel}
      footer={footerContent}
    >
      <svg
        viewBox="0 0 920 270"
        className="w-full h-auto select-none block"
        role="img"
        aria-label="80GB 训练显存压舱、激活值重计算回路与 ZeRO 跨卡 NVLink 切分电路图"
      >
        <defs>
          <pattern id="l6-oom-stripe" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill="#450A0A" />
            <line x1="0" y1="0" x2="0" y2="8" stroke="#EF4444" strokeWidth="3" strokeOpacity="0.6" />
          </pattern>
        </defs>

        {/* Zone Headers */}
        <text x="158" y="21" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="monospace" fontWeight="700">
          1. 主卡 GPU 0 · 80GB 显存压舱
        </text>
        <text x="438" y="21" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="monospace" fontWeight="700">
          2. 重计算旁路 & ZeRO 切分刀片
        </text>
        <text x="739" y="21" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="monospace" fontWeight="700">
          3. 多卡协作集群 ({gpuCount} × H100)
        </text>

        {/* === LEFT: Primary 80GB H100 Memory Tank === */}
        <g>
          {/* Outer frame */}
          <rect
            x="20"
            y="32"
            width="278"
            height="218"
            rx="12"
            fill={isOOM ? '#190B12' : '#07151C'}
            stroke={isOOM ? '#EF4444' : '#10B981'}
            strokeOpacity={isOOM ? 0.9 : 0.65}
            strokeWidth={isOOM ? 2 : 1.4}
            className={isOOM ? 'hw-pulse' : undefined}
          />

          {/* Tank header readout */}
          <text x="100" y="49" textAnchor="middle" fill={isOOM ? '#FCA5A5' : '#6EE7B7'} fontSize="10" fontFamily="monospace" fontWeight="800">
            {isOOM ? '单卡 OOM 爆舱！' : `总计 ${currentTotal.toFixed(1)} GB`}
          </text>

          {/* Tank vessel */}
          <rect x={tankX} y={tankY} width={tankW} height={tankH} rx="8" fill="#060C18" stroke="#334155" strokeWidth="1.4" />

          {/* Overflow hazard cap if OOM */}
          {isOOM && (
            <rect
              x={tankX + 2}
              y={tankY + 2}
              width={tankW - 4}
              height={Math.max(12, redLineY - tankY - 2)}
              rx="6"
              fill="url(#l6-oom-stripe)"
              opacity="0.7"
            />
          )}

          {/* Stacked Memory Bricks (bottom -> top) */}
          <g>
            <rect x={tankX + 6} y={Math.max(tankY + 2, yW)} width={tankW - 12} height={Math.min(tankH - 4, hW)} rx="2" fill="#38BDF8" />
            <rect x={tankX + 6} y={Math.max(tankY + 2, yG)} width={tankW - 12} height={Math.max(1.5, Math.min(tankBottom - tankY - 4, hG))} rx="2" fill="#FBBF24" />
            <rect x={tankX + 6} y={Math.max(tankY + 2, yO)} width={tankW - 12} height={Math.max(1.5, Math.min(tankBottom - tankY - 4, hO))} rx="2" fill="#818CF8" />
            <rect x={tankX + 6} y={Math.max(tankY + 2, yA)} width={tankW - 12} height={Math.max(1.5, Math.min(tankBottom - tankY - 4, hA))} rx="2" fill="#34D399" />

            {/* Top inner labels inside bricks if tall enough */}
            {hO >= 16 && (
              <text x={tankX + tankW / 2} y={Math.max(tankY + 14, yO + hO / 2 + 3)} textAnchor="middle" fill="#0F172A" fontSize="9" fontFamily="monospace" fontWeight="800">
                Opt {opt.toFixed(0)}G
              </text>
            )}
            {hW >= 15 && (
              <text x={tankX + tankW / 2} y={Math.max(tankY + 14, yW + hW / 2 + 3)} textAnchor="middle" fill="#020617" fontSize="8.5" fontFamily="monospace" fontWeight="800">
                W {weights.toFixed(0)}G
              </text>
            )}
            {hA >= 15 && (
              <text x={tankX + tankW / 2} y={Math.max(tankY + 14, yA + hA / 2 + 3)} textAnchor="middle" fill="#022C22" fontSize="8.5" fontFamily="monospace" fontWeight="800">
                Act {act.toFixed(0)}G
              </text>
            )}
          </g>

          {/* 80GB Physical Red Dashed Limit Line */}
          <line x1={tankX - 6} y1={redLineY} x2={tankX + tankW + 6} y2={redLineY} stroke="#EF4444" strokeWidth="2.2" strokeDasharray="5 3" />
          <rect x={tankX + 2} y={redLineY - 15} width="54" height="13" rx="3" fill="#991B1B" />
          <text x={tankX + 29} y={redLineY - 5.5} textAnchor="middle" fill="#FEE2E2" fontSize="8" fontFamily="monospace" fontWeight="800">
            80GB 红线
          </text>

          {/* Right side clean tabular ledger inside left box (zero overlap!) */}
          <g fontFamily="monospace" fontSize="9.5">
            {[
              { name: '激活值', tag: 'Act', val: act, color: '#34D399', y: 74, note: isCkptOn ? `-${actCutPct}%` : '原样' },
              { name: '优化器', tag: '12P', val: opt, color: '#818CF8', y: 112, note: isZero1Plus ? `÷${gpuCount}` : '完整' },
              { name: '梯度', tag: '2P', val: grads, color: '#FBBF24', y: 150, note: isZero2Plus ? `÷${gpuCount}` : '完整' },
              { name: '权重', tag: '2P', val: weights, color: '#38BDF8', y: 188, note: isZero3 ? `÷${gpuCount}` : '完整' },
            ].map((row) => (
              <g key={row.name}>
                <rect x="178" y={row.y - 10} width="108" height="31" rx="6" fill="#0B1324" stroke="#1E293B" strokeWidth="1" />
                <rect x="184" y={row.y - 3} width="7" height="17" rx="2" fill={row.color} />
                <text x="196" y={row.y + 3} fill="#E2E8F0" fontWeight="700" fontSize="9">
                  {row.name}
                </text>
                <text x="280" y={row.y + 3} textAnchor="end" fill="#94A3B8" fontSize="8">
                  {row.note}
                </text>
                <text x="196" y={row.y + 15.5} fill={row.color} fontWeight="800" fontSize="9.5">
                  {row.val.toFixed(1)} GB
                </text>
              </g>
            ))}
          </g>

          {/* Bottom total line */}
          <text x="159" y="240" textAnchor="middle" fill={isOOM ? '#FDA4AF' : '#A7F3D0'} fontSize="9.5" fontFamily="monospace" fontWeight="700">
            总需求 {currentTotal.toFixed(1)} GB / 80 GB {stackTopY <= tankY && isOOM ? '▲ 已顶爆' : ''}
          </text>
        </g>

        {/* === CENTER: Activation Checkpointing Loop + ZeRO Laser Blades === */}
        <g>
          {/* Top Panel: Activation Checkpointing Bypass */}
          <rect
            x="316"
            y="32"
            width="246"
            height="78"
            rx="12"
            fill={isCkptOn ? '#062420' : '#0B1220'}
            stroke={isCkptOn ? '#34D399' : '#334155'}
            strokeWidth={isCkptOn ? 1.5 : 1.1}
          />
          <text x="439" y="50" textAnchor="middle" fill={isCkptOn ? '#6EE7B7' : '#94A3B8'} fontSize="10" fontFamily="sans-serif" fontWeight="800">
            {isCkptOn ? '时间换空间重算旁路' : '激活值重计算旁路（未开启）'}
          </text>
          {/* Loop graphic path */}
          <path
            d="M 338 86 L 338 66 L 540 66 L 540 86 Z"
            fill="none"
            stroke={isCkptOn ? (ckptMode === 'full' ? '#FBBF24' : '#34D399') : '#334155'}
            strokeWidth={isCkptOn ? 2.2 : 1.2}
            strokeDasharray={isCkptOn ? undefined : '4 4'}
            className={isCkptOn ? (ckptMode === 'full' ? 'hw-dash-fast' : 'hw-dash') : undefined}
          />
          <rect x="366" y="74" width="146" height="22" rx="11" fill={isCkptOn ? '#064E3B' : '#0F172A'} stroke={isCkptOn ? '#10B981' : '#334155'} strokeWidth="1" />
          <text x="439" y="88.5" textAnchor="middle" fill={isCkptOn ? '#A7F3D0' : '#64748B'} fontSize="9" fontFamily="monospace" fontWeight="700">
            {ckptMode === 'full' ? '全量重算 -85% · 耗时+30%' : ckptMode === 'selective' ? '选择重算 -60% · 耗时+5%' : '原样保留 100% 激活值'}
          </text>

          {/* Bottom Panel: ZeRO Sharding Blades */}
          <rect
            x="316"
            y="122"
            width="246"
            height="128"
            rx="12"
            fill="#0A1324"
            stroke={isShardingActive ? '#38BDF8' : '#334155'}
            strokeWidth="1.4"
          />
          <text x="439" y="141" textAnchor="middle" fill="#E0F2FE" fontSize="10" fontFamily="sans-serif" fontWeight="800">
            ZeRO 跨卡切分刀片 ({ZERO_LABELS[zeroId]})
          </text>

          {[
            { label: '优化器 12P', active: isZero1Plus, y: 154, color: '#818CF8', level: 'Z1' },
            { label: '梯度 2P', active: isZero2Plus, y: 184, color: '#FBBF24', level: 'Z2' },
            { label: '权重 2P', active: isZero3, y: 214, color: '#38BDF8', level: 'Z3' },
          ].map((blade) => {
            const lit = blade.active && gpuCount > 1;
            return (
              <g key={blade.level}>
                <rect
                  x="332"
                  y={blade.y}
                  width="214"
                  height="22"
                  rx="6"
                  fill={lit ? '#0F253A' : '#0B1220'}
                  stroke={lit ? blade.color : '#334155'}
                  strokeWidth={lit ? 1.4 : 0.9}
                />
                <text x="344" y={blade.y + 14.5} fill={lit ? '#F8FAFC' : '#64748B'} fontSize="9" fontFamily="monospace" fontWeight="700">
                  {blade.level} · {blade.label}
                </text>
                {lit ? (
                  <>
                    <line x1="450" y1={blade.y + 11} x2="536" y2={blade.y + 11} stroke={blade.color} strokeWidth="2.4" className="hw-dash-fast" />
                    <text x="492" y={blade.y + 7} textAnchor="middle" fill={blade.color} fontSize="7.5" fontFamily="monospace" fontWeight="800">
                      切分 ÷{gpuCount}
                    </text>
                  </>
                ) : (
                  <text x="536" y={blade.y + 14} textAnchor="end" fill="#475569" fontSize="8" fontFamily="monospace">
                    {blade.active ? '需 >1 卡' : '未切分'}
                  </text>
                )}
              </g>
            );
          })}
        </g>

        {/* === NVLink Copper Bus Connecting Primary/Blades -> Cluster === */}
        <g>
          <path
            d="M 298 186 L 316 186"
            stroke={isShardingActive ? '#38BDF8' : '#334155'}
            strokeWidth="2.5"
            className={isShardingActive ? 'hw-dash' : undefined}
          />
          <line
            x1="562"
            y1="165"
            x2="584"
            y2="165"
            stroke={isZero3 && gpuCount > 1 ? '#F59E0B' : isShardingActive ? '#38BDF8' : '#334155'}
            strokeWidth="3.5"
            className={isShardingActive ? (isZero3 ? 'hw-dash-fast' : 'hw-dash') : undefined}
          />
          <line
            x1="562"
            y1="195"
            x2="584"
            y2="195"
            stroke={isZero3 && gpuCount > 1 ? '#F59E0B' : isShardingActive ? '#10B981' : '#334155'}
            strokeWidth="3.5"
            className={isShardingActive ? (isZero3 ? 'hw-dash-fast' : 'hw-dash') : undefined}
          />
        </g>

        {/* === RIGHT: Multi-GPU Cluster Rack === */}
        <g>
          <rect
            x="584"
            y="32"
            width="314"
            height="218"
            rx="12"
            fill={isOOM ? '#160B11' : '#061513'}
            stroke={isOOM ? '#F43F5E' : '#10B981'}
            strokeOpacity={isOOM ? 0.65 : 0.75}
            strokeWidth="1.5"
          />
          <text x="741" y="49" textAnchor="middle" fill={isOOM ? '#FDA4AF' : '#6EE7B7'} fontSize="10" fontFamily="monospace" fontWeight="800">
            {gpuCount === 1 ? '1 卡孤军奋战' : `${gpuCount} 卡齐亮协同`} · 单卡 {currentTotal.toFixed(0)}G
          </text>

          {/* Rack chassis */}
          <rect x={rackX} y={rackY} width={rackW} height={rackH} rx="8" fill="#050A14" stroke="#1E293B" strokeWidth="1.2" />

          {/* Dynamic GPU Slots */}
          {Array.from({ length: totalSlots }).map((_, idx) => {
            const r = Math.floor(idx / clusterCols);
            const c = idx % clusterCols;
            const x = rackX + innerPad + c * (slotW + cellGap);
            const y = rackY + innerPad + r * (slotH + cellGap);
            const active = idx < gpuCount;
            const barColor = isOOM ? '#EF4444' : '#10B981';

            if (!active) {
              return (
                <rect
                  key={idx}
                  x={x}
                  y={y}
                  width={slotW}
                  height={slotH}
                  rx="4"
                  fill="#0B1120"
                  stroke="#1E293B"
                  strokeDasharray="3 2"
                  strokeWidth="0.9"
                />
              );
            }

            if (gpuCount === 64) {
              return (
                <rect
                  key={idx}
                  x={x}
                  y={y}
                  width={slotW}
                  height={slotH}
                  rx="2.5"
                  fill={isOOM ? '#7F1D1D' : '#065F46'}
                  stroke={barColor}
                  strokeWidth="0.8"
                />
              );
            }

            return (
              <g key={idx}>
                <rect
                  x={x}
                  y={y}
                  width={slotW}
                  height={slotH}
                  rx="5"
                  fill={isOOM ? '#2A0F14' : '#082622'}
                  stroke={barColor}
                  strokeWidth={idx === 0 ? 1.6 : 1.1}
                />
                {/* Tiny HBM fill meter inside card */}
                <rect
                  x={x + 5}
                  y={y + slotH - (gpuCount === 16 ? 8 : 13)}
                  width={slotW - 10}
                  height={gpuCount === 16 ? 4 : 6}
                  rx="2"
                  fill="#0F172A"
                />
                <rect
                  x={x + 5}
                  y={y + slotH - (gpuCount === 16 ? 8 : 13)}
                  width={Math.max(4, (slotW - 10) * fillRatio)}
                  height={gpuCount === 16 ? 4 : 6}
                  rx="2"
                  fill={barColor}
                />
                <text
                  x={x + slotW / 2}
                  y={y + (gpuCount === 16 ? 13 : 22)}
                  textAnchor="middle"
                  fill={isOOM ? '#FECACA' : '#D1FAE5'}
                  fontSize={gpuCount === 16 ? 7.5 : 9.5}
                  fontFamily="monospace"
                  fontWeight="800"
                >
                  G{idx}
                </text>
                {gpuCount <= 8 && (
                  <text
                    x={x + slotW / 2}
                    y={y + 38}
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="8"
                    fontFamily="monospace"
                  >
                    {currentTotal.toFixed(0)}G
                  </text>
                )}
              </g>
            );
          })}

          <text x="741" y="240" textAnchor="middle" fill={isOOM ? '#FCA5A5' : '#A7F3D0'} fontSize="9.5" fontFamily="monospace" fontWeight="700">
            总集群显存池: {gpuCount * limitGb} GB ({isZero3 && gpuCount > 1 ? 'AllGather +50%通信' : isShardingActive ? '通信开销极低' : '单机独立副本'})
          </text>
        </g>

        {/* NVLink Bridge Label rendered on top layer so never clipped */}
        <g>
          <rect x="555" y="172" width="36" height="16" rx="4" fill="#0B192E" stroke={isShardingActive ? '#38BDF8' : '#334155'} strokeWidth="1" />
          <text x="573" y="183" textAnchor="middle" fill={isShardingActive ? '#7DD3FC' : '#64748B'} fontSize="7.5" fontFamily="monospace" fontWeight="700">
            NVLink
          </text>
        </g>
      </svg>
    </HardwareStageFrame>
  );
}
