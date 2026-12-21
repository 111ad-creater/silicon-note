import React from 'react';
import HardwareStageFrame from '../HardwareStageFrame';

function MemoryMapBoardSvg({
  clsFilter,
  selectedChip,
  modelFitB,
  precision,
  requiredVramGB,
  selectedReadAllMs,
  showSparseTrap,
  selectedSparseRatio,
}) {
  const isEdgeSelected = selectedChip.id === 'm3-ultra';
  const isGddrSelected = selectedChip.id === 'rtx-5090';
  const isHbmSelected = selectedChip.cls === 'hbm';
  const isSramSelected = selectedChip.cls === 'sram';

  const bays = [
    {
      id: 'unified',
      title: '端侧统一内存',
      metaphor: '大水池 + 窄管',
      chipLabel: isEdgeSelected ? selectedChip.name.replace('Apple ', '') : 'M3 Ultra 代表',
      vramGB: isEdgeSelected ? selectedChip.vramGB : 512,
      bwTBs: isEdgeSelected ? selectedChip.bwTBs : 0.819,
      scanMs: isEdgeSelected ? selectedReadAllMs : 625.2,
      pipeW: 3.5,
      pipeClass: 'hw-dash-slow',
      color: '#10B981',
      active: isEdgeSelected || clsFilter === 'edge',
      tankType: 'pool',
    },
    {
      id: 'gddr',
      title: '消费级 GDDR',
      metaphor: '小桶 + 中管',
      chipLabel: isGddrSelected ? selectedChip.name : 'RTX 5090 代表',
      vramGB: isGddrSelected ? selectedChip.vramGB : 32,
      bwTBs: isGddrSelected ? selectedChip.bwTBs : 1.79,
      scanMs: isGddrSelected ? selectedReadAllMs : 17.9,
      pipeW: 7,
      pipeClass: 'hw-dash',
      color: '#F59E0B',
      active: isGddrSelected || clsFilter === 'edge',
      tankType: 'bucket',
    },
    {
      id: 'hbm',
      title: '数据中心 HBM3e',
      metaphor: '巨缸 + 超宽高速管',
      chipLabel: isHbmSelected ? selectedChip.name.replace('NVIDIA ', '').replace('AMD ', '') : 'H100 / B200 代表',
      vramGB: isHbmSelected ? selectedChip.vramGB : 192,
      bwTBs: isHbmSelected ? selectedChip.bwTBs : 8.0,
      scanMs: isHbmSelected ? selectedReadAllMs : 24.0,
      pipeW: 13,
      pipeClass: 'hw-dash-fast',
      color: '#38BDF8',
      active: isHbmSelected || clsFilter === 'hbm',
      tankType: 'rack',
    },
  ];

  const statusTone = showSparseTrap ? 'warn' : isSramSelected ? 'info' : 'ok';
  const statusLabel = showSparseTrap
    ? `2:4 稀疏虚标 ${selectedSparseRatio.toFixed(1)}×`
    : `聚焦: ${selectedChip.name.replace('NVIDIA ', '').replace('AMD ', '')} · ${
        selectedReadAllMs < 1 ? `${selectedReadAllMs.toFixed(3)}ms` : `${selectedReadAllMs.toFixed(1)}ms`
      }`;

  return (
    <HardwareStageFrame
      badge="LAB 12 · MODE A"
      title="三代显存架构同框对比图（水池容量 vs 水管带宽）"
      subtitle={`全盘扫描公式 = Capacity ÷ BW${modelFitB > 0 ? ` · 装模门槛 ${modelFitB}B ${precision} (${requiredVramGB.toFixed(0)}G)` : ''}`}
      statusLabel={statusLabel}
      statusTone={statusTone}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
          <span className="text-slate-300">
            {isSramSelected
              ? `⚡ 当前选中纯片上 SRAM 极速派：${selectedChip.name} (${selectedChip.vramGB}GB / ${selectedChip.bwTBs} TB/s，全盘扫描仅 ${selectedReadAllMs.toFixed(4)}ms！)`
              : `选卡铁律：先看缸能不能装下 ${modelFitB > 0 ? `${requiredVramGB.toFixed(0)}GB` : '模型'}，再看管子抽干一次要几毫秒！`}
          </span>
          {showSparseTrap && (
            <span className="text-amber-300 font-bold">
              ⚠️ 宣传页 2:4 Sparse ≠ 真实 Dense 推理算力
            </span>
          )}
        </div>
      }
    >
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 920 265"
          className="w-full h-auto min-w-[680px] select-none"
          role="img"
          aria-label="三代显存架构同框对比图"
        >
          {bays.map((bay, idx) => {
            const x0 = 14 + idx * 302;
            const w = 288;
            const fits = requiredVramGB === 0 || bay.vramGB >= requiredVramGB;
            const highlighted = bay.active;
            const fillColor = bay.color;

            return (
              <g
                key={bay.id}
                transform={`translate(${x0}, 12)`}
                opacity={clsFilter === 'all' || highlighted ? 1 : 0.45}
              >
                <rect
                  width={w}
                  height="240"
                  rx="12"
                  fill={highlighted ? '#091528' : '#060C18'}
                  stroke={highlighted ? fillColor : '#1E293B'}
                  strokeWidth={highlighted ? 2 : 1}
                />

                {/* Top Badge */}
                <text x="16" y="26" fill={highlighted ? '#F8FAFC' : '#CBD5E1'} fontSize="12.5" fontWeight="bold">
                  {bay.title}
                </text>
                <rect x="184" y="12" width="90" height="19" rx="9" fill="#0B192C" stroke={fillColor} strokeWidth="0.9" />
                <text x="229" y="25" textAnchor="middle" fill={fillColor} fontSize="9.2" fontWeight="bold">
                  {bay.metaphor}
                </text>

                {/* Active highlight indicator */}
                <text x="16" y="45" fill={highlighted ? fillColor : '#64748B'} fontSize="10" fontFamily="monospace" fontWeight={highlighted ? 'bold' : 'normal'}>
                  {highlighted ? `● 当前聚焦: ${bay.chipLabel}` : bay.chipLabel}
                </text>

                {/* Tank Cutaway Visual */}
                {bay.tankType === 'pool' && (
                  <g transform="translate(18, 58)">
                    <rect width="124" height="90" rx="10" fill="#052E23" stroke="#10B981" strokeWidth="1.5" />
                    <rect x="6" y="18" width="112" height="66" rx="6" fill="#047857" opacity="0.68" />
                    <text x="62" y="52" textAnchor="middle" fill="#ECFDF5" fontSize="14" fontWeight="bold" fontFamily="monospace">
                      {bay.vramGB}GB
                    </text>
                    <text x="62" y="70" textAnchor="middle" fill="#A7F3D0" fontSize="9" fontFamily="monospace">
                      超大统一水池
                    </text>
                  </g>
                )}

                {bay.tankType === 'bucket' && (
                  <g transform="translate(38, 88)">
                    <rect width="84" height="60" rx="8" fill="#451A03" stroke="#F59E0B" strokeWidth="1.5" />
                    <rect x="6" y="14" width="72" height="40" rx="5" fill="#D97706" opacity="0.72" />
                    <text x="42" y="38" textAnchor="middle" fill="#FFFBEB" fontSize="13" fontWeight="bold" fontFamily="monospace">
                      {bay.vramGB}GB
                    </text>
                    <text x="42" y="-10" textAnchor="middle" fill="#FCD34D" fontSize="9" fontFamily="monospace">
                      紧凑独立小桶
                    </text>
                  </g>
                )}

                {bay.tankType === 'rack' && (
                  <g transform="translate(18, 56)">
                    <rect width="124" height="94" rx="8" fill="#08253A" stroke="#38BDF8" strokeWidth="1.6" />
                    {[0, 1, 2, 3].map((stack) => (
                      <rect
                        key={stack}
                        x="12"
                        y={10 + stack * 18}
                        width="100"
                        height="13"
                        rx="3"
                        fill="#0284C7"
                        opacity={0.92 - stack * 0.12}
                        stroke="#7DD3FC"
                        strokeWidth="0.6"
                      />
                    ))}
                    <text x="62" y="88" textAnchor="middle" fill="#E0F2FE" fontSize="11" fontWeight="bold" fontFamily="monospace">
                      {bay.vramGB}GB HBM 堆叠
                    </text>
                  </g>
                )}

                {/* Bandwidth Pipe Flowing Right -> Compute */}
                <line
                  x1="142"
                  y1="106"
                  x2="236"
                  y2="106"
                  stroke={fillColor}
                  strokeWidth={bay.pipeW}
                  strokeLinecap="round"
                  className={bay.pipeClass}
                />
                <polygon points="229,98 242,106 229,114" fill={fillColor} />
                <text x="188" y="86" textAnchor="middle" fill={fillColor} fontSize="10.2" fontWeight="bold" fontFamily="monospace">
                  {bay.bwTBs >= 1 ? `${bay.bwTBs.toFixed(1)}` : bay.bwTBs.toFixed(2)} TB/s
                </text>

                {/* Mini Core Sink */}
                <rect x="242" y="82" width="32" height="48" rx="6" fill="#0F172A" stroke={fillColor} strokeWidth="1.2" />
                <text x="258" y="103" textAnchor="middle" fill="#E2E8F0" fontSize="8" fontWeight="bold" fontFamily="monospace">
                  SM
                </text>
                <text x="258" y="116" textAnchor="middle" fill={fillColor} fontSize="7.5" fontFamily="monospace">
                  核心
                </text>

                {/* Full-Scan Time Box */}
                <rect x="16" y="162" width="256" height="36" rx="8" fill="#0B1526" stroke="#1E293B" />
                <text x="28" y="184" fill="#94A3B8" fontSize="9.8" fontFamily="monospace">
                  全盘扫描 (Cap÷BW)
                </text>
                <text
                  x="260"
                  y="185"
                  textAnchor="end"
                  fill={bay.scanMs > 100 ? '#FCD34D' : '#6EE7B7'}
                  fontSize="13.5"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {bay.scanMs.toFixed(1)} ms
                </text>

                {/* Fit Verdict Pill */}
                <rect
                  x="16"
                  y="206"
                  width="256"
                  height="24"
                  rx="6"
                  fill={requiredVramGB === 0 ? '#0F172A' : fits ? '#052E23' : '#2B0D12'}
                  stroke={requiredVramGB === 0 ? '#334155' : fits ? '#10B981' : '#EF4444'}
                />
                <text
                  x="144"
                  y="222"
                  textAnchor="middle"
                  fill={requiredVramGB === 0 ? '#94A3B8' : fits ? '#6EE7B7' : '#FCA5A5'}
                  fontSize="9.8"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {requiredVramGB === 0
                    ? '打开上方门槛线查看装机状态'
                    : fits
                      ? `✓ 单卡装得下 ${modelFitB}B ${precision}`
                      : `✗ 单卡装不下 ${modelFitB}B (需 TP)`}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </HardwareStageFrame>
  );
}

function TpCliffBoardSvg({ tpModel, tpSize, batchSize, interconnect, tpSim }) {
  const { current, model } = tpSim;
  const isCrossNode = tpSize > 8;
  const isHgxCliff = isCrossNode && interconnect === 'hgx_nvlink';
  const isNvl72 = interconnect === 'nvl72';
  const isEth = interconnect === 'eth_100g';
  const isIb = interconnect === 'ib_only';

  const node1Active = Math.min(tpSize, 8);
  const node2Active = Math.max(0, Math.min(tpSize - 8, 8));
  const extraCards = Math.max(0, tpSize - 16);

  // Intra-node link style
  const intraColor = isNvl72 || interconnect === 'hgx_nvlink' ? '#10B981' : isIb ? '#F59E0B' : '#EF4444';
  const intraW = isNvl72 || interconnect === 'hgx_nvlink' ? 4.5 : isIb ? 2.5 : 1.5;
  const intraClass = isNvl72 || interconnect === 'hgx_nvlink' ? 'hw-dash-fast' : isIb ? 'hw-dash' : 'hw-dash-slow';

  // Inter-node bridge style
  const bridgeColor = !isCrossNode
    ? '#334155'
    : isNvl72
      ? '#10B981'
      : isHgxCliff || isEth
        ? '#EF4444'
        : '#F59E0B';
  const bridgeW = !isCrossNode ? 2 : isNvl72 ? 15 : isHgxCliff || isEth ? 3 : 6;
  const bridgeClass = !isCrossNode
    ? ''
    : isNvl72
      ? 'hw-dash-fast'
      : isHgxCliff || isEth
        ? 'hw-dash-slow'
        : 'hw-dash';

  const statusTone = isHgxCliff || isEth
    ? 'danger'
    : current.commSharePct > 40
      ? 'warn'
      : 'ok';
  const statusLabel = isHgxCliff
    ? '⚠️ 跨机 18× 悬崖暴跌!'
    : isNvl72 && isCrossNode
      ? 'NVL72 超节点零悬崖 ✓'
      : `通信占比 ${current.commSharePct.toFixed(0)}%`;

  // Stacked Compute vs Comm bar fractions
  const BAR_W = 880;
  const localShare = 1 - current.commSharePct / 100;
  const localW = Math.max(24, BAR_W * localShare);
  const commW = Math.max(0, BAR_W - localW);

  const renderGpuGrid = (startX, activeCount, labelPrefix, nodeActive) => {
    return Array.from({ length: 8 }).map((_, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const gx = startX + col * 86;
      const gy = 76 + row * 64;
      const isOn = idx < activeCount;

      return (
        <g key={`${labelPrefix}-${idx}`} transform={`translate(${gx}, ${gy})`}>
          <rect
            width="74"
            height="48"
            rx="7"
            fill={isOn ? (isHgxCliff && labelPrefix === 'N2' ? '#2B0D12' : '#08253A') : '#0A101D'}
            stroke={isOn ? (isHgxCliff && labelPrefix === 'N2' ? '#EF4444' : '#38BDF8') : nodeActive ? '#1E293B' : '#111827'}
            strokeWidth={isOn ? 1.5 : 1}
          />
          <text
            x="37"
            y="22"
            textAnchor="middle"
            fill={isOn ? '#F8FAFC' : '#475569'}
            fontSize="10.5"
            fontWeight="bold"
            fontFamily="monospace"
          >
            GPU {labelPrefix === 'N1' ? idx : idx + 8}
          </text>
          <text
            x="37"
            y="38"
            textAnchor="middle"
            fill={isOn ? '#7DD3FC' : '#334155'}
            fontSize="8.5"
            fontFamily="monospace"
          >
            {isOn ? 'AllReduce' : '空闲'}
          </text>
          {isOn && (
            <circle
              cx="64"
              cy="10"
              r="2.8"
              fill={isHgxCliff && labelPrefix === 'N2' ? '#EF4444' : '#10B981'}
              className="hw-pulse"
              style={{ animationDelay: `${idx * 0.08}s` }}
            />
          )}
        </g>
      );
    });
  };

  return (
    <HardwareStageFrame
      badge="LAB 12 · MODE B"
      title="机内 NVLink vs 跨机 18× 通信悬崖实景图"
      subtitle={`${tpModel} (${model.L}L) · TP=${tpSize} · B=${batchSize} · ${current.linkBwGBs} GB/s`}
      statusLabel={statusLabel}
      statusTone={statusTone}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
          <span className={isHgxCliff ? 'text-rose-300 font-bold' : 'text-slate-300'}>
            {isHgxCliff
              ? 'HGX 跨过第 8 张卡瞬间从 450 GB/s NVLink 暴跌至 50 GB/s IB 网卡，AllReduce 堵满桥梁！'
              : isNvl72
                ? 'GB200 NVL72 全机柜 900 GB/s 直连，TP 扩到 72 卡依旧无跨机断崖！'
                : `每层 2 次 AllReduce（共 ${2 * model.L} 次握手 · α=${(current.alphaMs * 1000).toFixed(0)}μs）`}
          </span>
          <span className="text-emerald-300 font-bold">
            单用户 {current.perUserTps.toFixed(1)} tok/s · {current.costEfficiencyIndex.toFixed(1)} tok/s/卡
          </span>
        </div>
      }
    >
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 920 265"
          className="w-full h-auto min-w-[680px] select-none"
          role="img"
          aria-label="机内NVLink与跨机18倍通信悬崖实景图"
        >
          {/* ================= NODE 1 ================= */}
          <rect x="16" y="18" width="364" height="190" rx="12" fill="#081224" stroke="#38BDF8" strokeWidth="1.4" />
          <text x="30" y="42" fill="#7DD3FC" fontSize="12" fontWeight="bold" fontFamily="monospace">
            NODE 1 · 主机箱 ({node1Active}/8 GPU 激活)
          </text>
          <text x="366" y="42" textAnchor="end" fill={intraColor} fontSize="9.5" fontWeight="bold" fontFamily="monospace">
            {isNvl72 ? 'NVLink 900G' : interconnect === 'hgx_nvlink' ? 'NVLink 450G' : isIb ? 'RDMA 50G' : 'Eth 12.5G'}
          </text>

          {/* Intra-node NVLink copper bridge bars behind cards */}
          <line x1="65" y1="100" x2="335" y2="100" stroke={intraColor} strokeWidth={intraW} className={intraClass} opacity="0.85" />
          <line x1="65" y1="164" x2="335" y2="164" stroke={intraColor} strokeWidth={intraW} className={intraClass} opacity="0.85" />
          <line x1="200" y1="100" x2="200" y2="164" stroke={intraColor} strokeWidth={intraW} className={intraClass} opacity="0.85" />

          {renderGpuGrid(30, node1Active, 'N1', true)}

          {/* ================= INTER-NODE BRIDGE ================= */}
          <g>
            {isCrossNode && (isHgxCliff || isEth) && (
              <rect x="386" y="48" width="148" height="134" rx="10" fill="#450A0A" opacity="0.32" stroke="#EF4444" strokeWidth="1.2" strokeDasharray="5 3" className="hw-pulse" />
            )}

            <line
              x1="380"
              y1="118"
              x2="540"
              y2="118"
              stroke={bridgeColor}
              strokeWidth={bridgeW}
              className={bridgeClass}
            />

            {/* Jammed sparks on cliff */}
            {isCrossNode && (isHgxCliff || isEth) && (
              <>
                <circle cx="424" cy="118" r="5" fill="#EF4444" className="hw-pulse" />
                <circle cx="460" cy="118" r="6" fill="#FCA5A5" className="hw-pulse" style={{ animationDelay: '0.2s' }} />
                <circle cx="496" cy="118" r="5" fill="#EF4444" className="hw-pulse" style={{ animationDelay: '0.4s' }} />
              </>
            )}

            {/* Bridge Label Badge */}
            <rect
              x="388"
              y="62"
              width="144"
              height="38"
              rx="8"
              fill={isHgxCliff || isEth ? '#2B0D12' : isNvl72 && isCrossNode ? '#052E23' : '#0F172A'}
              stroke={bridgeColor}
              strokeWidth="1.3"
            />
            <text x="460" y="79" textAnchor="middle" fill={isHgxCliff || isEth ? '#FCA5A5' : isNvl72 && isCrossNode ? '#6EE7B7' : '#CBD5E1'} fontSize="9.8" fontWeight="bold">
              {!isCrossNode
                ? '单机内运行'
                : isHgxCliff
                  ? '⚠️ 跨机网卡悬崖'
                  : isNvl72
                    ? 'NVL72 超高速桥'
                    : isEth
                      ? '⚠️ 100G 严重堵车'
                      : 'IB RDMA 跨机'}
            </text>
            <text x="460" y="94" textAnchor="middle" fill={bridgeColor} fontSize="9" fontWeight="bold" fontFamily="monospace">
              {!isCrossNode
                ? '无跨机损耗'
                : isHgxCliff
                  ? '18× 暴跌! 50 GB/s'
                  : `${current.linkBwGBs} GB/s`}
            </text>

            {/* Extra badge below line */}
            <text x="460" y="150" textAnchor="middle" fill="#94A3B8" fontSize="9.2" fontFamily="monospace">
              {isCrossNode ? `α = ${(current.alphaMs * 1000).toFixed(0)}μs` : 'TP ≤ 8'}
            </text>
            {extraCards > 0 && (
              <rect x="412" y="162" width="96" height="22" rx="11" fill="#172554" stroke="#38BDF8" strokeWidth="1" />
            )}
            {extraCards > 0 && (
              <text x="460" y="177" textAnchor="middle" fill="#BAE6FD" fontSize="9.5" fontWeight="bold" fontFamily="monospace">
                + {extraCards} 张后续节点卡
              </text>
            )}
          </g>

          {/* ================= NODE 2 ================= */}
          <rect
            x="540"
            y="18"
            width="364"
            height="190"
            rx="12"
            fill={isCrossNode ? '#081224' : '#050A14'}
            stroke={isHgxCliff ? '#EF4444' : isCrossNode ? (isNvl72 ? '#10B981' : '#F59E0B') : '#1E293B'}
            strokeWidth={isCrossNode ? 1.5 : 1}
            strokeDasharray={isCrossNode ? undefined : '6 4'}
            opacity={isCrossNode ? 1 : 0.55}
          />
          <text
            x="554"
            y="42"
            fill={isCrossNode ? (isHgxCliff ? '#FCA5A5' : '#6EE7B7') : '#64748B'}
            fontSize="12"
            fontWeight="bold"
            fontFamily="monospace"
          >
            {isCrossNode ? `NODE 2 · 扩展机箱 (${node2Active}/8 GPU)` : 'NODE 2 · 待机 (TP ≤ 8 无需启用)'}
          </text>

          {isCrossNode && (
            <>
              <line x1="590" y1="100" x2="860" y2="100" stroke={intraColor} strokeWidth={intraW} className={intraClass} opacity="0.85" />
              <line x1="590" y1="164" x2="860" y2="164" stroke={intraColor} strokeWidth={intraW} className={intraClass} opacity="0.85" />
              <line x1="724" y1="100" x2="724" y2="164" stroke={intraColor} strokeWidth={intraW} className={intraClass} opacity="0.85" />
            </>
          )}

          {renderGpuGrid(554, node2Active, 'N2', isCrossNode)}

          {/* ================= BOTTOM LIVE COMPUTE vs COMM STACKED BAR ================= */}
          <g transform="translate(20, 222)">
            <rect width={BAR_W} height="30" rx="7" fill="#0F172A" stroke="#334155" />
            <rect x="2" y="2" width={Math.max(10, localW - 2)} height="26" rx="5" fill="#0284C7" />
            {commW > 4 && (
              <rect
                x={localW}
                y="2"
                width={Math.max(4, commW - 2)}
                height="26"
                rx="5"
                fill={current.commSharePct > 40 ? '#DC2626' : '#B45309'}
              />
            )}
            <text x="14" y="19" fill="#F8FAFC" fontSize="10.2" fontWeight="bold" fontFamily="monospace">
              本地计算+访存 {current.tLocalMs.toFixed(2)}ms ({(localShare * 100).toFixed(0)}%)
            </text>
            <text x={BAR_W - 14} y="19" textAnchor="end" fill="#F8FAFC" fontSize="10.2" fontWeight="bold" fontFamily="monospace">
              AllReduce 通信 {current.tCommMs.toFixed(2)}ms ({current.commSharePct.toFixed(0)}%)
            </text>
          </g>
        </svg>
      </div>
    </HardwareStageFrame>
  );
}

export default function Lab12BoardSvg(props) {
  if (props.mode === 'tp_cliff') {
    return (
      <TpCliffBoardSvg
        tpModel={props.tpModel}
        tpSize={props.tpSize}
        batchSize={props.batchSize}
        interconnect={props.interconnect}
        tpSim={props.tpSim}
      />
    );
  }
  return (
    <MemoryMapBoardSvg
      clsFilter={props.clsFilter}
      selectedChip={props.selectedChip}
      modelFitB={props.modelFitB}
      precision={props.precision}
      requiredVramGB={props.requiredVramGB}
      selectedReadAllMs={props.selectedReadAllMs}
      showSparseTrap={props.showSparseTrap}
      selectedSparseRatio={props.selectedSparseRatio}
    />
  );
}
