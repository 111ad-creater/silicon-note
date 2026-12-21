import React from 'react';
import HardwareStageFrame from '../HardwareStageFrame';

function getAreaPct(fmt) {
  if (fmt.isInt) return ((3 / 23) ** 2) * 100;
  return ((fmt.m / 23) ** 2) * 100;
}

// Pick 12 evenly spaced normal channel indices from the 20 normal activations for crisp SVG bars
const SAMPLE_IDXS = [0, 1, 2, 3, 4, 5, 6, 8, 9, 11, 13, 14];

export default function Lab3BoardSvg({
  fmtAObj,
  fmtBObj,
  outlierK,
  smoothQuant,
  quantSim,
}) {
  // ---- LEFT CHAMBER: Silicon Die Multiplier Area & Parallel Core Packing ----
  const areaPctA = getAreaPct(fmtAObj);
  const areaPctB = getAreaPct(fmtBObj);
  const dieBoxSize = 152;
  const dieX = 36;
  const dieY = 46;

  // Theoretical total cores fit inside 1x FP32 die area
  const coreMultiplier = Math.max(1, Math.floor(100 / Math.max(areaPctA, 1.5)));
  const extraCores = Math.max(0, coreMultiplier - 1);

  // Visual tile grid inside die box (clean capped grid so squares are always legible)
  const sqrtRatioA = Math.sqrt(Math.max(areaPctA, 1.5) / 100);
  const rawSide = Math.round(sqrtRatioA * (dieBoxSize - 8));
  const visualGridCols = Math.min(5, Math.max(1, Math.floor((dieBoxSize - 10) / Math.max(24, rawSide + 4))));
  const visualTileCount = Math.min(visualGridCols * visualGridCols, coreMultiplier);
  const cellGap = 4;
  const tileSide = Math.max(
    18,
    visualTileCount === 1
      ? Math.max(28, rawSide)
      : Math.floor((dieBoxSize - 14 - (visualGridCols - 1) * cellGap) / visualGridCols)
  );

  // ---- RIGHT CHAMBER: SmoothQuant Outlier Hydraulic Press ----
  const floorY = 200;
  const plotTopY = 58;
  const plotH = floorY - plotTopY; // 142px
  const scaleMax = Math.max(outlierK, 2);

  // Active outlier height inside plot
  const outlierItem = quantSim.activePass.quantized[quantSim.activePass.quantized.length - 1];
  const outlierOrigH = Math.min(plotH, Math.max(10, (Math.abs(outlierItem.orig) / scaleMax) * plotH));
  const outlierTopY = floorY - outlierOrigH;

  // Hydraulic press bar Y position: rests near top when off, presses right ON TOP of the flattened outlier when on
  const pressBarY = smoothQuant ? Math.max(plotTopY - 6, outlierTopY - 22) : 44;

  // Show INT4 ruler step spacing (relative to base plot)
  const stepRatio = Math.min(1, quantSim.activePass.scale / (outlierK / 7));

  const statusTone = smoothQuant ? 'ok' : quantSim.activePass.zeroSquashedCount > 6 ? 'danger' : 'warn';
  const statusLabel = smoothQuant
    ? `SmoothQuant 开启 · 误差暴降 ${quantSim.mseReductionPct.toFixed(0)}%`
    : `${quantSim.activePass.zeroSquashedCount}/20 正常值被压扁归零`;

  const footerText = smoothQuant
    ? `🪄 左边 ${fmtAObj.label} 乘法器仅占 FP32 面积的 ${areaPctA.toFixed(1)}%（同面积最多可多塞 +${extraCores} 个并行核心）；右边 ÷√${outlierK}=${quantSim.sqrtK.toFixed(2)} 平滑迁移杠把巨人削平、权重接棒 ×√K，正常激活满血复活！`
    : `⚠️ 左边 ${fmtAObj.label} 乘法器占 FP32 面积 ${areaPctA.toFixed(1)}%（可扩容至 ${coreMultiplier}× 核心）；右边 K=${outlierK}x 巨人拉爆 INT4 尺子，压死了 ${quantSim.activePass.zeroSquashedCount} 个正常值！快点开启 SmoothQuant 降下削峰杠！`;

  return (
    <HardwareStageFrame
      badge="LAB 03 · SILICON & PRESS PCB"
      title="硅片乘法器面积实景对比 + SmoothQuant 离群值削峰压榨机"
      subtitle={`${fmtAObj.label} vs FP32 · 离群倍数 K=${outlierK}x`}
      statusLabel={statusLabel}
      statusTone={statusTone}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>{footerText}</span>
          <span className="font-mono text-[10.5px] text-slate-400 shrink-0">
            {`面积 ${areaPctA.toFixed(1)}% · MSE ${quantSim.activePass.allMse.toFixed(4)}`}
          </span>
        </div>
      }
    >
      <div className="w-full overflow-x-auto scrollbar-none">
        <svg
          viewBox="0 0 920 270"
          className="block w-full min-w-[680px] h-auto select-none"
          role="img"
          aria-label="左侧硅片乘法器面积对比与右侧 SmoothQuant 削平离群值压榨机动态电路图"
        >
          {/* Mounting holes */}
          {[
            [12, 12],
            [908, 12],
            [12, 258],
            [908, 258],
          ].map(([cx, cy], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r="4.5" fill="#0b1323" stroke="#ca8a04" strokeWidth="1.2" strokeOpacity="0.6" />
              <circle cx={cx} cy={cy} r="1.8" fill="#050811" />
            </g>
          ))}

          {/* Vertical chamber divider */}
          <line x1="454" y1="16" x2="454" y2="254" stroke="#1e3a5f" strokeWidth="1.4" strokeDasharray="5 5" />

          {/* ==================== LEFT CHAMBER: SILICON DIE MULTIPLIER AREA ==================== */}
          <g>
            <text
              x="234"
              y="28"
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="800"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill="#bae6fd"
            >
              硅片乘法器面积实景对比（同尺寸晶圆框）
            </text>

            {/* Outer FP32 Dashed Reference Box */}
            <rect
              x={dieX}
              y={dieY}
              width={dieBoxSize}
              height={dieBoxSize}
              rx="10"
              fill="#060e1d"
              stroke="#64748b"
              strokeWidth="1.6"
              strokeDasharray="6 4"
            />
            <text
              x={dieX + dieBoxSize / 2}
              y={dieY + dieBoxSize + 15}
              textAnchor="middle"
              fontSize="9"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill="#94a3b8"
            >
              FP32 基准框 (100% 面积)
            </text>

            {/* Packed multiplier core squares inside wafer frame */}
            {visualTileCount === 1 ? (
              <g>
                <rect
                  x={dieX + (dieBoxSize - tileSide) / 2}
                  y={dieY + (dieBoxSize - tileSide) / 2}
                  width={tileSide}
                  height={tileSide}
                  rx="6"
                  fill="#0c4a6e"
                  stroke="#38bdf8"
                  strokeWidth="2"
                />
                <text
                  x={dieX + dieBoxSize / 2}
                  y={dieY + dieBoxSize / 2 + 4}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="800"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fill="#e0f2fe"
                >
                  {fmtAObj.label.replace(' (E4M3)', '').replace(' (E5M2)', '')}
                </text>
              </g>
            ) : (
              Array.from({ length: visualTileCount }).map((_, idx) => {
                const row = Math.floor(idx / visualGridCols);
                const col = idx % visualGridCols;
                const tx = dieX + 7 + col * (tileSide + cellGap);
                const ty = dieY + 7 + row * (tileSide + cellGap);
                const isPrimary = idx === 0;
                return (
                  <g key={idx}>
                    <rect
                      x={tx}
                      y={ty}
                      width={tileSide}
                      height={tileSide}
                      rx="4"
                      className={!isPrimary ? 'hw-pulse' : ''}
                      fill={isPrimary ? '#0c4a6e' : '#064e3b'}
                      stroke={isPrimary ? '#38bdf8' : '#34d399'}
                      strokeWidth={isPrimary ? 1.8 : 1.1}
                      style={
                        !isPrimary
                          ? { animationDelay: `${(idx % 6) * 0.14}s` }
                          : undefined
                      }
                    />
                    {tileSide >= 24 && (
                      <text
                        x={tx + tileSide / 2}
                        y={ty + tileSide / 2 + 3}
                        textAnchor="middle"
                        fontSize={tileSide >= 40 ? '9.5' : '7.5'}
                        fontWeight="800"
                        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                        fill={isPrimary ? '#bae6fd' : '#a7f3d0'}
                      >
                        {isPrimary ? '主核' : '+核'}
                      </text>
                    )}
                  </g>
                );
              })
            )}

            {/* Right Info Telemetry Panel */}
            <rect x="208" y="46" width="228" height="152" rx="10" fill="#081224" stroke="#1e293b" strokeWidth="1.2" />

            <rect x="222" y="58" width="118" height="22" rx="6" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="1" />
            <text x="281" y="73" textAnchor="middle" fontSize="10" fontWeight="800" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#e0f2fe">
              {`主选: ${fmtAObj.label}`}
            </text>
            <text x="424" y="73" textAnchor="end" fontSize="10" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#94a3b8">
              {`${fmtAObj.bits}-bit`}
            </text>

            <text x="222" y="102" fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#94a3b8">
              相对 FP32 乘法器面积
            </text>
            <text x="222" y="124" fontSize="20" fontWeight="800" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#38bdf8">
              {`${areaPctA.toFixed(1)}%`}
            </text>
            <text x="424" y="122" textAnchor="end" fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#64748b">
              {`对照 ${fmtBObj.label.split(' ')[0]}: ${areaPctB.toFixed(1)}%`}
            </text>

            {/* Unlocked Cores Pill */}
            <rect
              x="222"
              y="136"
              width="200"
              height="30"
              rx="6"
              fill={extraCores > 0 ? '#052e2b' : '#1e293b'}
              stroke={extraCores > 0 ? '#10b981' : '#475569'}
              strokeWidth="1.2"
            />
            <text
              x="322"
              y="155"
              textAnchor="middle"
              fontSize="10"
              fontWeight="800"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill={extraCores > 0 ? '#6ee7b7' : '#cbd5e1'}
            >
              {extraCores > 0
                ? `省出面积多塞 +${extraCores} 个并行核心`
                : '满尺寸 FP32，无额外扩容空间'}
            </text>

            {/* Legend */}
            <rect x="222" y="177" width="8" height="8" rx="1.5" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="1" />
            <text x="234" y="185" fontSize="8.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#94a3b8">
              主乘法核
            </text>
            <rect x="292" y="177" width="8" height="8" rx="1.5" fill="#064e3b" stroke="#34d399" strokeWidth="1" />
            <text x="304" y="185" fontSize="8.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#94a3b8">
              扩容核心 ({coreMultiplier}×)
            </text>

            {/* Left bottom formula */}
            <text x="234" y="246" textAnchor="middle" fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#64748b">
              {`硬件公式: 面积 ∝ (尾数 M / 23)²  ·  ${fmtAObj.m}位尾数`}
            </text>
          </g>

          {/* ==================== RIGHT CHAMBER: SMOOTHQUANT HYDRAULIC PRESS ==================== */}
          <g>
            <text
              x="686"
              y="28"
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="800"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill={smoothQuant ? '#6ee7b7' : '#fda4af'}
            >
              {`SmoothQuant 离群值削峰压榨机 (K = ${outlierK}x)`}
            </text>

            {/* Press Chamber Background */}
            <rect
              x="472"
              y="40"
              width="426"
              height="182"
              rx="10"
              fill="#060d1c"
              stroke={smoothQuant ? '#10b981' : '#f43f5e'}
              strokeWidth="1.4"
              strokeOpacity="0.65"
            />

            {/* INT4 Ruler Horizontal Dashed Grid Lines */}
            {[1, 2, 3].map((step) => {
              const ly = floorY - Math.max(12, stepRatio * (plotH / 3) * step);
              if (ly < 54) return null;
              return (
                <line
                  key={step}
                  x1="484"
                  y1={ly}
                  x2="884"
                  y2={ly}
                  stroke={smoothQuant ? '#10b981' : '#fb7185'}
                  strokeOpacity={smoothQuant ? '0.25' : '0.2'}
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
              );
            })}

            {/* Green High-Precision Safe Band indicator when smoothed */}
            {smoothQuant && (
              <rect
                x="482"
                y={floorY - 46}
                width="302"
                height="46"
                rx="4"
                fill="#10b981"
                fillOpacity="0.09"
              />
            )}

            {/* Hydraulic Piston Rods from ceiling down to press bar */}
            <line
              x1="768"
              y1="40"
              x2="768"
              y2={pressBarY}
              stroke={smoothQuant ? '#34d399' : '#64748b'}
              strokeWidth="4.5"
            />
            <line
              x1="802"
              y1="40"
              x2="802"
              y2={pressBarY}
              stroke={smoothQuant ? '#34d399' : '#64748b'}
              strokeWidth="4.5"
            />

            {/* Baseline Floor */}
            <line x1="482" y1={floorY} x2="886" y2={floorY} stroke="#475569" strokeWidth="1.6" />

            {/* 12 Representative Normal Activation Bars */}
            {SAMPLE_IDXS.map((origIdx, i) => {
              const item = quantSim.activePass.quantized[origIdx];
              const squashed = item.q === 0;
              const bx = 484 + i * 21.5;
              // Exaggerate slightly on smoothed view so lifting into green zone is unmistakable
              const visualScale = smoothQuant ? 1.85 : 1;
              const h = Math.min(
                plotH - 22,
                squashed ? 3 : Math.max(8, (Math.abs(item.deq) / scaleMax) * plotH * visualScale)
              );
              const origH = Math.min(plotH - 22, Math.max(6, (Math.abs(item.orig) / scaleMax) * plotH * visualScale));
              return (
                <g key={origIdx}>
                  {/* Faint original blue ghost bar */}
                  <rect
                    x={bx}
                    y={floorY - origH}
                    width="6.5"
                    height={origH}
                    rx="1.5"
                    fill="#38bdf8"
                    opacity="0.65"
                  />
                  {/* Quantized bar */}
                  <rect
                    x={bx + 7.5}
                    y={floorY - h}
                    width="7.5"
                    height={h}
                    rx="1.5"
                    fill={squashed ? '#ef4444' : smoothQuant ? '#34d399' : '#fbbf24'}
                    opacity={squashed ? 0.6 : 0.95}
                  />
                  {squashed && (
                    <text
                      x={bx + 11.2}
                      y={floorY - 6}
                      textAnchor="middle"
                      fontSize="7.5"
                      fontWeight="800"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                      fill="#fb7185"
                    >
                      0
                    </text>
                  )}
                </g>
              );
            })}

            {/* Towering Outlier Giant Bar (channel 21) */}
            <g>
              {/* Faint original ghost outline when smoothed to show how much was chopped off! */}
              {smoothQuant && (
                <rect
                  x="766"
                  y={floorY - Math.min(plotH, (outlierK / scaleMax) * plotH)}
                  width="38"
                  height={Math.min(plotH, (outlierK / scaleMax) * plotH)}
                  rx="4"
                  fill="none"
                  stroke="#fb7185"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                  opacity="0.55"
                />
              )}
              <rect
                x="766"
                y={outlierTopY}
                width="38"
                height={outlierOrigH}
                rx="4"
                fill={smoothQuant ? '#10b981' : '#e11d48'}
                stroke={smoothQuant ? '#a7f3d0' : '#fda4af'}
                strokeWidth="1.5"
              />
              <text
                x="785"
                y={Math.min(floorY - 6, outlierTopY + 14)}
                textAnchor="middle"
                fontSize="8.8"
                fontWeight="800"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill="#ffffff"
              >
                {outlierItem.orig.toFixed(1)}
              </text>
            </g>

            {/* Glowing Cyan/Emerald SmoothQuant Press Bar (never overlaps normal bars or weight box) */}
            <g transform={`translate(744, ${pressBarY})`}>
              <rect
                x="0"
                y="0"
                width="82"
                height="20"
                rx="5"
                fill={smoothQuant ? '#059669' : '#1e293b'}
                stroke={smoothQuant ? '#6ee7b7' : '#38bdf8'}
                strokeWidth="1.5"
              />
              <text
                x="41"
                y="13.5"
                textAnchor="middle"
                fontSize="8.8"
                fontWeight="800"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill={smoothQuant ? '#ecfdf5' : '#7dd3fc'}
              >
                {smoothQuant ? `÷√K ${quantSim.sqrtK.toFixed(2)}` : '÷√K 待机'}
              </text>
            </g>

            {/* Weight receiver box (shows mathematical equivalence W * sqrt(K)) */}
            <g transform="translate(838, 128)">
              <rect
                x="0"
                y="0"
                width="52"
                height="50"
                rx="6"
                fill={smoothQuant ? '#052e2b' : '#0f172a'}
                stroke={smoothQuant ? '#34d399' : '#334155'}
                strokeWidth="1.2"
              />
              <text x="26" y="16" textAnchor="middle" fontSize="8" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#94a3b8">
                权重 W
              </text>
              <text
                x="26"
                y="31"
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="800"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill={smoothQuant ? '#6ee7b7' : '#cbd5e1'}
              >
                {smoothQuant ? quantSim.weightAfterSmooth.toFixed(2) : '0.50'}
              </text>
              <text x="26" y="43" textAnchor="middle" fontSize="7.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill={smoothQuant ? '#34d399' : '#64748b'}>
                {smoothQuant ? '×√K 守恒' : '原始'}
              </text>
            </g>

            {/* Flying energy arrow from press bar to Weight receiver when smoothed */}
            {smoothQuant && (
              <path
                d={`M 826,${pressBarY + 10} Q 864,${pressBarY + 12} 864,126`}
                fill="none"
                stroke="#34d399"
                strokeWidth="2.2"
                className="hw-dash-fast"
                strokeLinecap="round"
              />
            )}

            {/* Chamber Floor Labels */}
            <text x="610" y="215" textAnchor="middle" fontSize="8.6" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#94a3b8">
              12 路采样 (蓝=原值 · {smoothQuant ? '绿=满血恢复' : '红0=归零报废'})
            </text>
            <text x="785" y="215" textAnchor="middle" fontSize="8.8" fontWeight="700" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill={smoothQuant ? '#6ee7b7' : '#fda4af'}>
              巨人柱
            </text>

            {/* Right chamber bottom caption */}
            <text x="686" y="246" textAnchor="middle" fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill={smoothQuant ? '#6ee7b7' : '#fb7185'}>
              {`INT4 尺子步长 scale = ${quantSim.activePass.scale.toFixed(2)}  ·  归零丢失 ${quantSim.activePass.zeroSquashedCount}/20 个`}
            </text>
          </g>
        </svg>
      </div>
    </HardwareStageFrame>
  );
}
