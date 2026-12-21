import React from 'react';
import HardwareStageFrame from '../HardwareStageFrame';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function shortChipName(name = '') {
  return name
    .replace('NVIDIA ', '')
    .replace('Google ', '')
    .replace('华为', '')
    .replace('AMD ', '');
}

function truncText(str = '', max = 20) {
  return str.length > max ? `${str.slice(0, max - 1)}…` : str;
}

export default function Lab10BoardSvg({
  focusedRow,
  rankIndex = 0,
  totalChips = 10,
  bestCostId,
  selectedModel,
  precisionId,
  totalWeightsGB,
  kvCacheTotalGB,
  totalVramNeededGB,
  contextK,
  concurrency,
  allChips = [],
  onSelectChip,
}) {
  if (!focusedRow || !focusedRow.chip) return null;

  const {
    chip,
    minCards,
    singleUserLimitTps,
    costPer1MTokens,
    tokensPerJoule,
    hourlyClusterUsd,
  } = focusedRow;

  const isBest = chip.id === bestCostId;
  const isSingleCard = minCards === 1;
  const isMultiWarn = minCards > 8;
  const isSram = chip.vramGB < 1;

  // Scaling references across the 10-chip ladder
  const MAX_TF = 2250; // B200
  const MAX_VRAM = 192; // B200 / MI300X
  const tfRatio = clamp(Math.log10(chip.bf16Tflops + 10) / Math.log10(MAX_TF + 10), 0.14, 1);
  const vramRatio = isSram ? 0.08 : clamp(chip.vramGB / MAX_VRAM, 0.12, 1);
  const bwTBs = chip.bwGBs / 1000;
  const bwRatio = clamp(Math.log10(chip.bwGBs / 100 + 1) / Math.log10(80000 / 100 + 1), 0.16, 1);
  const pipeStroke = isSram ? 13 : bwTBs >= 5 ? 11 : bwTBs >= 3 ? 8 : bwTBs >= 1.5 ? 6 : 4;
  const pipeClass = bwTBs >= 4 ? 'hw-dash-fast' : bwTBs >= 1.6 ? 'hw-dash' : 'hw-dash-slow';
  const pipeColor = isSram ? '#F59E0B' : bwTBs >= 4.5 ? '#10B981' : bwTBs >= 2 ? '#38BDF8' : '#F59E0B';

  // Cost metrics
  const costPer1kTfHour = chip.hourlyUsd / Math.max(chip.bf16Tflops / 1000, 0.01);
  const costPerTbBwHour = chip.hourlyUsd / Math.max(bwTBs, 0.01);

  // Tier badge based on rank
  let tierLabel = 'B 级';
  let tierColor = '#38BDF8';
  if (isBest) {
    tierLabel = 'S+ 性价比王者';
    tierColor = '#10B981';
  } else if (isSram) {
    tierLabel = 'S 极速特化';
    tierColor = '#F59E0B';
  } else if (rankIndex <= 2) {
    tierLabel = 'S 级旗舰';
    tierColor = '#10B981';
  } else if (rankIndex <= 5) {
    tierLabel = 'A 级主力';
    tierColor = '#38BDF8';
  } else if (rankIndex >= totalChips - 2) {
    tierLabel = 'C 级/偏贵';
    tierColor = '#F59E0B';
  }

  // Fit bar fractions for single card mode
  const singleCap = Math.max(chip.vramGB, 0.01);
  const wPct = clamp((totalWeightsGB / singleCap) * 100, 0, 100);
  const kvPct = clamp((kvCacheTotalGB / singleCap) * 100, 0, 100 - wPct);
  const freeGB = Math.max(0, chip.vramGB - totalVramNeededGB);

  // Visual card slots when minCards > 1
  const shownSlots = Math.min(minCards, 6);
  const overflowCount = Math.max(0, minCards - 6);

  // Status badge for frame
  const statusTone = isMultiWarn ? 'danger' : isBest ? 'ok' : isSingleCard ? 'info' : 'warn';
  const statusLabel = isMultiWarn
    ? `需 ${minCards} 卡 · 跨机通信警告`
    : isBest
      ? `最佳性价比 · ${minCards} 卡`
      : isSingleCard
        ? '单卡直通 ✓'
        : `需 ×${minCards} 卡并行拆分`;

  const footer = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-mono text-slate-400 mr-1">点击切换 X 光解剖芯片:</span>
        {allChips.map((item) => {
          const active = item.chip.id === chip.id;
          return (
            <button
              key={item.chip.id}
              type="button"
              onClick={() => onSelectChip?.(item.chip.id)}
              className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono border transition-colors ${
                active
                  ? 'bg-sky-500/25 border-sky-400 text-sky-200 font-bold'
                  : 'bg-slate-900/70 border-slate-700/80 text-slate-400 hover:text-slate-200 hover:border-slate-500'
              }`}
            >
              {shortChipName(item.chip.name)}
            </button>
          );
        })}
      </div>
      <span className="text-[11px] font-mono text-slate-400">
        {isSram
          ? '片上 SRAM 带宽逆天，但单颗仅 230MB 需超大规模集群'
          : isSingleCard
            ? `单卡余量 ${freeGB.toFixed(1)} GB，可留给更高并发 KV Cache`
            : `${selectedModel.name} (${precisionId}) 合计 ${totalVramNeededGB.toFixed(1)}G，已自动拆为 ×${minCards} 卡`}
      </span>
    </div>
  );

  return (
    <HardwareStageFrame
      badge="LAB 10 · X-RAY BENCH"
      title="AI 芯片硬件 X 光解剖台 & 模型装机实景图"
      subtitle={`${shortChipName(chip.name)} · ${selectedModel.name} · ${precisionId} · ${contextK}K × ${concurrency}路`}
      statusLabel={statusLabel}
      statusTone={statusTone}
      footer={footer}
    >
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 920 265"
          className="w-full h-auto min-w-[680px] select-none"
          role="img"
          aria-label="AI 芯片硬件 X 光解剖台与模型装机适配管道"
        >
          <defs>
            <linearGradient id="l10-die-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0C2440" />
              <stop offset="100%" stopColor="#06111F" />
            </linearGradient>
            <linearGradient id="l10-tf-bar" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
            <linearGradient id="l10-vram-bar" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#059669" />
              <stop offset="100%" stopColor="#34D399" />
            </linearGradient>
            <linearGradient id="l10-card-ok" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#064E3B" />
              <stop offset="100%" stopColor="#04241C" />
            </linearGradient>
            <linearGradient id="l10-card-warn" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#451A03" />
              <stop offset="100%" stopColor="#1E0B02" />
            </linearGradient>
          </defs>

          {/* ================= LEFT PANEL: SILICON DIE X-RAY ================= */}
          <rect x="12" y="10" width="284" height="245" rx="12" fill="#081020" stroke="#1E3A5F" strokeWidth="1.2" />
          <text x="26" y="30" fill="#7DD3FC" fontSize="11.5" fontWeight="bold" fontFamily="monospace">
            01 · 硅片规格 X 光解剖
          </text>
          <rect x="206" y="17" width="76" height="18" rx="9" fill="#0F2942" stroke="#38BDF8" strokeWidth="0.9" />
          <text x="244" y="29" textAnchor="middle" fill="#BAE6FD" fontSize="9.5" fontWeight="bold" fontFamily="monospace">
            {chip.supportsFp4 ? '原生 FP4' : chip.supportsFp8 ? '支持 FP8' : 'BF16/FP16'}
          </text>

          {/* Die Package with micro pins */}
          <g transform="translate(26, 42)">
            {[28, 66, 104, 142, 180, 218].map((px) => (
              <g key={`pin-${px}`} fill="#475569">
                <rect x={px} y="-4" width="10" height="4" rx="1" />
                <rect x={px} y="154" width="10" height="4" rx="1" />
              </g>
            ))}
            {[26, 60, 94, 128].map((py) => (
              <g key={`spin-${py}`} fill="#475569">
                <rect x="-4" y={py} width="4" height="10" rx="1" />
                <rect x="256" y={py} width="4" height="10" rx="1" />
              </g>
            ))}
            <rect width="256" height="154" rx="10" fill="url(#l10-die-grad)" stroke={isBest ? '#10B981' : '#38BDF8'} strokeWidth="1.5" />

            {/* Chip Name & Vendor */}
            <text x="14" y="24" fill="#F8FAFC" fontSize="14" fontWeight="bold">
              {shortChipName(chip.name)}
            </text>
            <text x="242" y="23" textAnchor="end" fill="#94A3B8" fontSize="10" fontFamily="monospace">
              {chip.tdpW}W · ${chip.hourlyUsd.toFixed(2)}/h
            </text>
            <text x="14" y="40" fill="#94A3B8" fontSize="9.8">
              {truncText(chip.positioning, 22)}
            </text>

            {/* Metric 1: Compute TFLOPS */}
            <text x="14" y="63" fill="#CBD5E1" fontSize="10" fontFamily="monospace">
              核心算力阵 (BF16)
            </text>
            <text x="242" y="63" textAnchor="end" fill="#7DD3FC" fontSize="10.5" fontWeight="bold" fontFamily="monospace">
              {chip.bf16Tflops.toLocaleString()} TF
            </text>
            <rect x="14" y="69" width="228" height="12" rx="4" fill="#0F172A" stroke="#1E293B" />
            <rect x="15" y="70" width={Math.max(12, 226 * tfRatio)} height="10" rx="3" fill="url(#l10-tf-bar)" />

            {/* Metric 2: VRAM Capacity */}
            <text x="14" y="99" fill="#CBD5E1" fontSize="10" fontFamily="monospace">
              显存容积 ({isSram ? 'SRAM' : chip.memType})
            </text>
            <text x="242" y="99" textAnchor="end" fill="#6EE7B7" fontSize="10.5" fontWeight="bold" fontFamily="monospace">
              {isSram ? `${Math.round(chip.vramGB * 1000)} MB` : `${chip.vramGB} GB`}
            </text>
            <rect x="14" y="105" width="228" height="12" rx="4" fill="#0F172A" stroke="#1E293B" />
            <rect
              x="15"
              y="106"
              width={Math.max(10, 226 * vramRatio)}
              height="10"
              rx="3"
              fill={isSram ? '#F59E0B' : 'url(#l10-vram-bar)'}
            />

            {/* Metric 3: Bandwidth Channel Pipe */}
            <text x="14" y="132" fill="#CBD5E1" fontSize="10" fontFamily="monospace">
              带宽通道流速
            </text>
            <text x="242" y="132" textAnchor="end" fill={pipeColor} fontSize="10.5" fontWeight="bold" fontFamily="monospace">
              {bwTBs >= 10 ? `${bwTBs.toFixed(0)} TB/s` : `${bwTBs.toFixed(2)} TB/s`}
            </text>
            <rect x="14" y="137" width="228" height="12" rx="6" fill="#050B16" stroke="#1E293B" />
            <line
              x1="20"
              y1="143"
              x2={20 + clamp(216 * bwRatio, 24, 216)}
              y2="143"
              stroke={pipeColor}
              strokeWidth={Math.min(pipeStroke, 9)}
              strokeLinecap="round"
              className={pipeClass}
            />
          </g>

          {/* Bottom micro legend */}
          <text x="26" y="218" fill="#64748B" fontSize="9.5" fontFamily="monospace">
            单卡带宽: {chip.bwGBs.toLocaleString()} GB/s
          </text>
          <text x="26" y="236" fill="#94A3B8" fontSize="9.8" fontFamily="monospace">
            全盘扫描耗时:{' '}
            <tspan fill={isSram ? '#FCD34D' : '#38BDF8'} fontWeight="bold">
              {((chip.vramGB / chip.bwGBs) * 1000).toFixed(isSram ? 3 : 1)} ms
            </tspan>
          </text>

          {/* Connector 1 -> 2 */}
          <line x1="296" y1="132" x2="310" y2="132" stroke="#38BDF8" strokeWidth="2.5" className="hw-dash" />

          {/* ================= CENTER PANEL: MODEL FIT PIPELINE ================= */}
          <rect x="310" y="10" width="312" height="245" rx="12" fill="#081020" stroke={isMultiWarn ? '#EF4444' : isSingleCard ? '#10B981' : '#F59E0B'} strokeWidth="1.25" strokeOpacity="0.8" />
          <text x="324" y="30" fill="#E2E8F0" fontSize="11.5" fontWeight="bold" fontFamily="monospace">
            02 · 模型装机适配管道
          </text>
          <rect
            x="512"
            y="17"
            width="96"
            height="18"
            rx="9"
            fill={isMultiWarn ? '#450A0A' : isSingleCard ? '#064E3B' : '#451A03'}
            stroke={isMultiWarn ? '#EF4444' : isSingleCard ? '#10B981' : '#F59E0B'}
            strokeWidth="0.9"
          />
          <text
            x="560"
            y="29"
            textAnchor="middle"
            fill={isMultiWarn ? '#FCA5A5' : isSingleCard ? '#6EE7B7' : '#FCD34D'}
            fontSize="9.5"
            fontWeight="bold"
            fontFamily="monospace"
          >
            {isSingleCard ? '单卡直通 ✓' : `×${minCards} 卡并行拆分`}
          </text>

          {/* Incoming Model Box */}
          <rect x="328" y="44" width="276" height="52" rx="8" fill="#0C1B33" stroke="#38BDF8" strokeWidth="1.2" />
          <text x="342" y="63" fill="#F8FAFC" fontSize="11.5" fontWeight="bold">
            {truncText(selectedModel.name, 22)}
          </text>
          <text x="590" y="63" textAnchor="end" fill="#38BDF8" fontSize="10" fontWeight="bold" fontFamily="monospace">
            {precisionId} · {selectedModel.isMoe ? 'MoE' : 'Dense'}
          </text>
          <text x="342" y="83" fill="#CBD5E1" fontSize="10" fontFamily="monospace">
            权重 {totalWeightsGB.toFixed(1)}G + KV {kvCacheTotalGB.toFixed(1)}G ={' '}
            <tspan fill="#FCD34D" fontWeight="bold">{totalVramNeededGB.toFixed(1)} GB</tspan>
          </text>

          {/* Animated vertical feed pipes */}
          {isSingleCard ? (
            <g>
              <line x1="466" y1="96" x2="466" y2="128" stroke="#10B981" strokeWidth="4" className="hw-dash-fast" />
              <polygon points="460,124 472,124 466,133" fill="#10B981" />
            </g>
          ) : (
            <g>
              {Array.from({ length: Math.min(shownSlots, 4) }).map((_, i) => {
                const targetX = 358 + (i * 216) / Math.max(Math.min(shownSlots, 4) - 1, 1);
                return (
                  <path
                    key={`feed-${i}`}
                    d={`M 466,96 C 466,112 ${targetX},106 ${targetX},128`}
                    fill="none"
                    stroke={isMultiWarn ? '#F87171' : '#F59E0B'}
                    strokeWidth="2.2"
                    className="hw-dash"
                  />
                );
              })}
            </g>
          )}

          {/* Socket / Rack Visual */}
          {isSingleCard ? (
            <g transform="translate(328, 134)">
              <rect width="276" height="84" rx="10" fill="url(#l10-card-ok)" stroke="#10B981" strokeWidth="1.6" />
              <text x="14" y="21" fill="#A7F3D0" fontSize="11" fontWeight="bold" fontFamily="monospace">
                单卡装机仓 · {shortChipName(chip.name)} ({chip.vramGB} GB)
              </text>
              <text x="262" y="21" textAnchor="end" fill="#6EE7B7" fontSize="10" fontWeight="bold" fontFamily="monospace">
                余 {freeGB.toFixed(1)}G
              </text>
              {/* Stacked VRAM fill bar */}
              <rect x="14" y="34" width="248" height="22" rx="5" fill="#05130E" stroke="#065F46" />
              <rect x="15" y="35" width={Math.max(4, (246 * wPct) / 100)} height="20" rx="4" fill="#38BDF8" />
              {kvPct > 0.5 && (
                <rect
                  x={15 + (246 * wPct) / 100}
                  y="35"
                  width={Math.max(3, (246 * kvPct) / 100)}
                  height="20"
                  rx="2"
                  fill="#10B981"
                />
              )}
              <g transform="translate(14, 72)" fontSize="9.2" fontFamily="monospace">
                <rect x="0" y="-7" width="8" height="8" rx="2" fill="#38BDF8" />
                <text x="12" y="0" fill="#CBD5E1">权重 {wPct.toFixed(0)}%</text>
                <rect x="86" y="-7" width="8" height="8" rx="2" fill="#10B981" />
                <text x="98" y="0" fill="#CBD5E1">KV {kvPct.toFixed(0)}%</text>
                <rect x="164" y="-7" width="8" height="8" rx="2" fill="#0F2922" stroke="#065F46" />
                <text x="176" y="0" fill="#6EE7B7">空闲 {((freeGB / singleCap) * 100).toFixed(0)}%</text>
              </g>
            </g>
          ) : (
            <g transform="translate(328, 134)">
              <rect width="276" height="84" rx="10" fill={isMultiWarn ? '#1F0909' : '#1A1206'} stroke={isMultiWarn ? '#EF4444' : '#F59E0B'} strokeWidth="1.2" strokeDasharray="5 3" />
              {/* Interconnect copper trace bar */}
              <line
                x1="24"
                y1="42"
                x2="252"
                y2="42"
                stroke={isMultiWarn ? '#EF4444' : '#F59E0B'}
                strokeWidth="3.5"
                className={isMultiWarn ? 'hw-dash-slow' : 'hw-dash-fast'}
              />
              {Array.from({ length: shownSlots }).map((_, i) => {
                const count = overflowCount > 0 ? 5 : shownSlots;
                if (overflowCount > 0 && i === 5) {
                  return (
                    <g key="overflow" transform="translate(226, 16)">
                      <rect width="40" height="52" rx="6" fill="#2A0F0F" stroke="#F87171" strokeWidth="1.2" />
                      <text x="20" y="29" textAnchor="middle" fill="#FCA5A5" fontSize="10.5" fontWeight="bold" fontFamily="monospace">
                        +{overflowCount + 1}
                      </text>
                      <text x="20" y="43" textAnchor="middle" fill="#94A3B8" fontSize="8" fontFamily="monospace">
                        卡
                      </text>
                    </g>
                  );
                }
                const gap = 6;
                const availW = overflowCount > 0 ? 208 : 254;
                const cardW = Math.min(54, (availW - gap * (count - 1)) / count);
                const totalW = count * cardW + (count - 1) * gap;
                const startX = overflowCount > 0 ? 10 : (276 - totalW) / 2;
                const x = startX + i * (cardW + gap);
                return (
                  <g key={`gpu-slot-${i}`} transform={`translate(${x}, 16)`}>
                    <rect
                      width={cardW}
                      height="52"
                      rx="6"
                      fill={isMultiWarn ? '#2B0D12' : 'url(#l10-card-warn)'}
                      stroke={isMultiWarn ? '#F87171' : '#F59E0B'}
                      strokeWidth="1.2"
                    />
                    <text x={cardW / 2} y="24" textAnchor="middle" fill="#FDE68A" fontSize="9.5" fontWeight="bold" fontFamily="monospace">
                      #{i + 1}
                    </text>
                    <text x={cardW / 2} y="39" textAnchor="middle" fill="#CBD5E1" fontSize="8" fontFamily="monospace">
                      {isSram ? '230M' : `${chip.vramGB}G`}
                    </text>
                    <circle cx={cardW / 2} cy="46" r="2" fill={isMultiWarn ? '#EF4444' : '#34D399'} className="hw-pulse" />
                  </g>
                );
              })}
            </g>
          )}

          {/* Bottom Pipeline Note */}
          <text x="466" y="239" textAnchor="middle" fill={isMultiWarn ? '#FCA5A5' : '#94A3B8'} fontSize="9.8" fontFamily="monospace">
            {isMultiWarn
              ? `⚠️ 超过单机 8 卡，触发跨机互联成本 · 时租 $${hourlyClusterUsd.toFixed(2)}/h`
              : isSingleCard
                ? `无需张量并行通信税 · 集群时租 $${hourlyClusterUsd.toFixed(2)}/h`
                : `卡间互联同步权重 · 集群时租 $${hourlyClusterUsd.toFixed(2)}/h`}
          </text>

          {/* Connector 2 -> 3 */}
          <line x1="622" y1="132" x2="636" y2="132" stroke={isBest ? '#10B981' : '#38BDF8'} strokeWidth="2.5" className="hw-dash" />

          {/* ================= RIGHT PANEL: VALUE GAUGE ================= */}
          <rect x="636" y="10" width="272" height="245" rx="12" fill="#081020" stroke={isBest ? '#10B981' : '#1E3A5F'} strokeWidth="1.3" />
          <text x="650" y="30" fill="#6EE7B7" fontSize="11.5" fontWeight="bold" fontFamily="monospace">
            03 · 算力平权性价比仪表
          </text>

          {/* Tier Badge Banner */}
          <rect x="650" y="42" width="244" height="36" rx="9" fill="#0B192C" stroke={tierColor} strokeWidth="1.3" />
          <text x="664" y="65" fill={tierColor} fontSize="13.5" fontWeight="bold" fontFamily="monospace">
            {tierLabel}
          </text>
          <text x="880" y="64" textAnchor="end" fill="#CBD5E1" fontSize="10" fontFamily="monospace">
            排名 #{rankIndex + 1}/{totalChips}
          </text>

          {/* 3 Metric Cards */}
          <g transform="translate(650, 90)">
            <rect width="118" height="58" rx="8" fill="#0B1526" stroke="#1E293B" />
            <text x="10" y="18" fill="#94A3B8" fontSize="9.3" fontFamily="monospace">单 TFLOPS 时租</text>
            <text x="10" y="40" fill="#7DD3FC" fontSize="13.5" fontWeight="bold" fontFamily="monospace">
              ${costPer1kTfHour.toFixed(2)}
            </text>
            <text x="10" y="52" fill="#64748B" fontSize="8.5" fontFamily="monospace">per 1K TF·h</text>
          </g>

          <g transform="translate(776, 90)">
            <rect width="118" height="58" rx="8" fill="#0B1526" stroke="#1E293B" />
            <text x="10" y="18" fill="#94A3B8" fontSize="9.3" fontFamily="monospace">单 TB/s 带宽成本</text>
            <text x="10" y="40" fill="#FCD34D" fontSize="13.5" fontWeight="bold" fontFamily="monospace">
              ${costPerTbBwHour.toFixed(2)}
            </text>
            <text x="10" y="52" fill="#64748B" fontSize="8.5" fontFamily="monospace">per TB/s·h</text>
          </g>

          {/* Big Output Token Cost Strip */}
          <rect
            x="650"
            y="158"
            width="244"
            height="48"
            rx="9"
            fill={isBest ? '#052E23' : '#0B1526'}
            stroke={isBest ? '#10B981' : '#334155'}
            strokeWidth="1.2"
          />
          <text x="664" y="177" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
            每百万 Token 综合成本
          </text>
          <text x="664" y="197" fill={isBest ? '#34D399' : '#F8FAFC'} fontSize="16" fontWeight="bold" fontFamily="monospace">
            ${costPer1MTokens.toFixed(3)}
          </text>
          <text x="880" y="182" textAnchor="end" fill="#7DD3FC" fontSize="10" fontWeight="bold" fontFamily="monospace">
            {singleUserLimitTps.toFixed(0)} tok/s
          </text>
          <text x="880" y="196" textAnchor="end" fill="#FCD34D" fontSize="9.5" fontFamily="monospace">
            {tokensPerJoule.toFixed(2)} T/J
          </text>

          {/* Bottom summary meter */}
          <text x="650" y="226" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
            带宽 ÷ 显存比值: {(chip.bwGBs / Math.max(chip.vramGB, 0.01)).toFixed(isSram ? 0 : 1)} s⁻¹
          </text>
          <text x="650" y="242" fill={isBest ? '#6EE7B7' : '#CBD5E1'} fontSize="9.5">
            {isBest
              ? '当前负载下每美元产出最多 Token！'
              : `点击表格任意行可即时切换对比芯片`}
          </text>
        </svg>
      </div>
    </HardwareStageFrame>
  );
}
