import React from 'react';
import HardwareStageFrame from '../HardwareStageFrame';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export default function Lab9ModeABoardSvg({
  tensorTflops,
  sramMb,
  memBwTBs,
  storageMode,
  archSim,
}) {
  // Single source of truth from archSim (with matching fallback if omitted)
  const computeAreaMm2 =
    archSim?.computeAreaMm2 ?? 180 + (tensorTflops / 2000) * 320;
  const sramAreaMm2 = archSim?.sramAreaMm2 ?? (sramMb / 256) * 210;
  const ioAreaMm2 = archSim?.ioAreaMm2 ?? 60 + (memBwTBs / 8.0) * 110;
  const totalAreaMm2 =
    archSim?.totalAreaMm2 ?? computeAreaMm2 + sramAreaMm2 + ioAreaMm2;
  const estTdpW = archSim?.estTdpW ?? 0;
  const activeStorage = archSim?.activeStorage || {
    id: storageMode,
    label:
      storageMode === '3d_ic'
        ? '3D IC 垂直堆叠'
        : storageMode === 'cim'
          ? '存算一体 CIM'
          : '2.5D HBM3e',
    moveEnergyPct: storageMode === '3d_ic' ? 26 : storageMode === 'cim' ? 8 : 58,
  };

  const isOverWarn = totalAreaMm2 > 780;
  const isOverReticle = totalAreaMm2 > 858;
  const statusTone = isOverWarn
    ? 'danger'
    : storageMode === '3d_ic'
      ? 'warn'
      : 'ok';
  const statusLabel = isOverReticle
    ? `超光罩红线 ${totalAreaMm2.toFixed(0)} mm²`
    : isOverWarn
      ? `逼近红线 ${totalAreaMm2.toFixed(0)} / 858 mm²`
      : `面积 ${totalAreaMm2.toFixed(0)} / 858 mm²`;

  // Left Reticle Floorplan math
  const reticleX = 36;
  const reticleY = 48;
  const reticleW = 408;
  const reticleH = 158;
  const innerPad = 8;
  const maxDieW = reticleW - innerPad * 2; // 392px represents 858 mm²
  const dieX = reticleX + innerPad;
  const dieY = reticleY + innerPad;
  const dieH = reticleH - innerPad * 2; // 142px
  const dieW = clamp((totalAreaMm2 / 858) * maxDieW, 110, maxDieW + 14);

  const cFrac = computeAreaMm2 / Math.max(1, totalAreaMm2);
  const sFrac = sramAreaMm2 / Math.max(1, totalAreaMm2);
  const rawCW = dieW * cFrac;
  const rawSW = dieW * sFrac;
  const rawIW = Math.max(0, dieW - rawCW - rawSW);
  // Enforce minimum visible widths without any block overlap
  const minW = 18;
  const preW = [Math.max(minW, rawCW), Math.max(minW, rawSW), Math.max(minW, rawIW)];
  const preSum = preW[0] + preW[1] + preW[2];
  const cW = (preW[0] / preSum) * dieW;
  const sW = (preW[1] / preSum) * dieW;
  const iW = Math.max(0, dieW - cW - sW);

  const footer = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2 text-slate-300">
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${
            isOverWarn
              ? 'bg-rose-400 hw-pulse'
              : storageMode === '3d_ic'
                ? 'bg-amber-400 hw-pulse'
                : 'bg-emerald-400'
          }`}
        />
        <span>
          <strong className={isOverWarn ? 'text-rose-300' : 'text-sky-300'}>
            {isOverWarn ? '光罩告警：' : '实时蓝图：'}
          </strong>
          {isOverWarn
            ? `估算面积 ${totalAreaMm2.toFixed(0)} mm² 逼近 858 mm² 物理上限，建议拆 Chiplet！`
            : `算力区 ${computeAreaMm2.toFixed(0)} + SRAM ${sramAreaMm2.toFixed(0)} + I/O ${ioAreaMm2.toFixed(0)} = ${totalAreaMm2.toFixed(0)} mm²（TDP ${estTdpW.toFixed(0)}W）。`}
        </span>
      </div>
      <span className="font-mono text-[10.5px] text-slate-400">
        当前封装：<strong className="text-emerald-300">{activeStorage.label}</strong> · 搬运能耗{' '}
        <strong className="text-amber-300">{activeStorage.moveEnergyPct}%</strong>
      </span>
    </div>
  );

  return (
    <HardwareStageFrame
      badge="GOLDEN MODEL PCB"
      title="芯片光罩面积蓝图（858 mm²）+ 存储封装剖面联动"
      subtitle={activeStorage.label}
      statusLabel={statusLabel}
      statusTone={statusTone}
      footer={footer}
    >
      <svg
        viewBox="0 0 920 270"
        className="w-full h-auto block select-none"
        role="img"
        aria-label="Lab 9A 芯片光罩面积规划蓝图与三种存储封装剖面图"
      >
        <defs>
          <marker id="l9a-arr-grn" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#10b981" />
          </marker>
          <marker id="l9a-arr-amb" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#f59e0b" />
          </marker>
          <marker id="l9a-arr-sky" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#38bdf8" />
          </marker>
          <radialGradient id="l9a-hotspot" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ef4444" stopOpacity="0.82" />
            <stop offset="55%" stopColor="#f97316" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
          </radialGradient>
          <filter id="l9a-glow-red" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Left & Right Enclosures */}
        <rect x="14" y="14" width="456" height="242" rx="14" fill="#091121" fillOpacity="0.88" stroke="#334155" strokeWidth="1" />
        <rect x="486" y="14" width="420" height="242" rx="14" fill="#0b1324" fillOpacity="0.9" stroke="#334155" strokeWidth="1" />

        {/* ==================== LEFT: 858 mm² RETICLE FLOORPLAN ==================== */}
        <text x="242" y="36" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="700">
          硅片光罩面积规划图（单光罩红线 858 mm²）
        </text>

        {/* 780 mm² Warning Reference Line */}
        <line
          x1={dieX + (780 / 858) * maxDieW}
          y1={reticleY - 2}
          x2={dieX + (780 / 858) * maxDieW}
          y2={reticleY + reticleH + 6}
          stroke="#f59e0b"
          strokeWidth="1.2"
          strokeDasharray="3 3"
          opacity="0.7"
        />

        {/* 858 mm² Dashed Red Reticle Frame */}
        <rect
          x={reticleX}
          y={reticleY}
          width={reticleW}
          height={reticleH}
          rx="10"
          fill={isOverWarn ? '#450a0a' : '#050b16'}
          fillOpacity={isOverWarn ? 0.55 : 0.85}
          stroke="#ef4444"
          strokeWidth={isOverWarn ? '2.5' : '1.6'}
          strokeDasharray="7 5"
          className={isOverWarn ? 'hw-pulse' : undefined}
          filter={isOverWarn ? 'url(#l9a-glow-red)' : undefined}
        />

        {/* Active Silicon Die Blocks */}
        <g>
          {/* 1. Tensor Core Compute Area */}
          <rect
            x={dieX}
            y={dieY}
            width={Math.max(8, cW - 2)}
            height={dieH}
            rx="7"
            fill="#0c4a6e"
            fillOpacity="0.9"
            stroke="#38bdf8"
            strokeWidth="1.5"
            style={{ transition: 'width 0.3s ease-out' }}
          />
          {/* Subtle systolic grid texture inside compute block */}
          {cW >= 80 && (
            <g opacity="0.28" stroke="#7dd3fc" strokeWidth="0.8">
              <line x1={dieX + cW * 0.33} y1={dieY + 12} x2={dieX + cW * 0.33} y2={dieY + dieH - 12} />
              <line x1={dieX + cW * 0.66} y1={dieY + 12} x2={dieX + cW * 0.66} y2={dieY + dieH - 12} />
              <line x1={dieX + 12} y1={dieY + dieH * 0.33} x2={dieX + cW - 14} y2={dieY + dieH * 0.33} />
              <line x1={dieX + 12} y1={dieY + dieH * 0.66} x2={dieX + cW - 14} y2={dieY + dieH * 0.66} />
            </g>
          )}
          <text
            x={dieX + Math.max(20, cW - 2) / 2}
            y={dieY + 56}
            textAnchor="middle"
            fill="#e0f2fe"
            fontSize={cW >= 100 ? '11' : '9.2'}
            fontWeight="700"
          >
            {cW >= 78 ? 'Tensor Core' : '算力'}
          </text>
          <text
            x={dieX + Math.max(20, cW - 2) / 2}
            y={dieY + 76}
            textAnchor="middle"
            fill="#7dd3fc"
            fontSize={cW >= 90 ? '10' : '8.5'}
            fontFamily="monospace"
            fontWeight="700"
          >
            {computeAreaMm2.toFixed(0)} mm²
          </text>
          {cW >= 110 && (
            <text
              x={dieX + cW / 2}
              y={dieY + 95}
              textAnchor="middle"
              fill="#bae6fd"
              fontSize="8.8"
              fontFamily="monospace"
            >
              {tensorTflops} TF
            </text>
          )}

          {/* 2. On-Chip SRAM Area */}
          <rect
            x={dieX + cW + 2}
            y={dieY}
            width={Math.max(8, sW - 4)}
            height={dieH}
            rx="6"
            fill="#064e3b"
            fillOpacity="0.92"
            stroke="#10b981"
            strokeWidth="1.5"
            style={{ transition: 'x 0.3s ease-out, width 0.3s ease-out' }}
          />
          {sW >= 54 && (
            <>
              <text
                x={dieX + cW + sW / 2}
                y={dieY + 56}
                textAnchor="middle"
                fill="#d1fae5"
                fontSize={sW >= 82 ? '10.6' : '9'}
                fontWeight="700"
              >
                SRAM
              </text>
              <text
                x={dieX + cW + sW / 2}
                y={dieY + 76}
                textAnchor="middle"
                fill="#6ee7b7"
                fontSize={sW >= 78 ? '9.6' : '8.2'}
                fontFamily="monospace"
                fontWeight="700"
              >
                {sramAreaMm2.toFixed(0)} mm²
              </text>
              {sW >= 78 && (
                <text
                  x={dieX + cW + sW / 2}
                  y={dieY + 95}
                  textAnchor="middle"
                  fill="#a7f3d0"
                  fontSize="8.6"
                  fontFamily="monospace"
                >
                  {sramMb} MB
                </text>
              )}
            </>
          )}

          {/* 3. HBM I/O PHY Interface Area */}
          <rect
            x={dieX + cW + sW + 2}
            y={dieY}
            width={Math.max(8, iW - 2)}
            height={dieH}
            rx="6"
            fill="#451a03"
            fillOpacity="0.92"
            stroke="#f59e0b"
            strokeWidth="1.5"
            style={{ transition: 'x 0.3s ease-out, width 0.3s ease-out' }}
          />
          {iW >= 44 && (
            <>
              <text
                x={dieX + cW + sW + iW / 2}
                y={dieY + 56}
                textAnchor="middle"
                fill="#fef3c7"
                fontSize={iW >= 68 ? '10' : '8.4'}
                fontWeight="700"
              >
                {iW >= 68 ? 'HBM I/O' : 'I/O'}
              </text>
              <text
                x={dieX + cW + sW + iW / 2}
                y={dieY + 76}
                textAnchor="middle"
                fill="#fcd34d"
                fontSize={iW >= 68 ? '9.2' : '7.8'}
                fontFamily="monospace"
                fontWeight="700"
              >
                {ioAreaMm2.toFixed(0)}
              </text>
              {iW >= 68 && (
                <text
                  x={dieX + cW + sW + iW / 2}
                  y={dieY + 95}
                  textAnchor="middle"
                  fill="#fde68a"
                  fontSize="8.2"
                  fontFamily="monospace"
                >
                  {memBwTBs.toFixed(1)}TB/s
                </text>
              )}
            </>
          )}
        </g>

        {/* Chiplet Warning Banner inside reticle when > 780 */}
        {isOverWarn && (
          <g>
            <rect
              x="74"
              y="164"
              width="336"
              height="26"
              rx="13"
              fill="#7f1d1d"
              fillOpacity="0.95"
              stroke="#fb7185"
              strokeWidth="1.5"
            />
            <text x="242" y="180.5" textAnchor="middle" fill="#ffe4e6" fontSize="10.2" fontWeight="800">
              ⚠️ 逼近光罩红线，建议拆 Chiplet！
            </text>
          </g>
        )}

        {/* Bottom Ruler Scale */}
        <line x1={dieX} y1="222" x2={dieX + maxDieW} y2="222" stroke="#475569" strokeWidth="1.2" />
        <text x={dieX} y="238" fill="#64748b" fontSize="8.6" fontFamily="monospace">
          0 mm²
        </text>
        <text x={dieX + maxDieW * 0.5} y="238" textAnchor="middle" fill="#64748b" fontSize="8.6" fontFamily="monospace">
          429 mm²
        </text>
        <text x={dieX + (780 / 858) * maxDieW - 4} y="238" textAnchor="end" fill="#f59e0b" fontSize="8.6" fontFamily="monospace">
          780 警戒
        </text>
        <text x={dieX + maxDieW} y="238" textAnchor="end" fill="#f87171" fontSize="8.6" fontWeight="700" fontFamily="monospace">
          858 红线
        </text>

        {/* ==================== RIGHT: 3 PACKAGING CROSS-SECTIONS ==================== */}
        <text x="696" y="36" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="700">
          封装剖面 · {activeStorage.label}
        </text>

        {/* Cross-section View Window */}
        <rect x="502" y="48" width="388" height="162" rx="10" fill="#060c18" stroke="#1e293b" strokeWidth="1.2" />

        {/* MODE 1: 2.5D HBM3e */}
        {storageMode === '25d_hbm' && (
          <g>
            {/* Package Substrate */}
            <rect x="524" y="182" width="344" height="16" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1" />
            <text x="696" y="193.5" textAnchor="middle" fill="#94a3b8" fontSize="8.4" fontFamily="monospace">
              封装基板 (Package Substrate)
            </text>

            {/* Silicon Interposer */}
            <rect x="536" y="156" width="320" height="22" rx="3" fill="#0f2942" stroke="#38bdf8" strokeWidth="1.2" />
            <text x="696" y="170.5" textAnchor="middle" fill="#7dd3fc" fontSize="8.8" fontWeight="700" fontFamily="monospace">
              硅中介层 (Silicon Interposer)
            </text>

            {/* Logic Die (Left) */}
            <rect x="546" y="96" width="136" height="54" rx="6" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="1.5" />
            <text x="614" y="120" textAnchor="middle" fill="#e0f2fe" fontSize="10.4" fontWeight="700">
              Logic Die
            </text>
            <text x="614" y="136" textAnchor="middle" fill="#7dd3fc" fontSize="8.6" fontFamily="monospace">
              计算核心
            </text>

            {/* HBM Stack (Right) */}
            {[0, 1, 2, 3].map((layer) => (
              <rect
                key={`hbm-${layer}`}
                x="726"
                y={88 + layer * 16}
                width="118"
                height="13"
                rx="2.5"
                fill="#064e3b"
                stroke="#34d399"
                strokeWidth="1"
              />
            ))}
            <text x="785" y="80" textAnchor="middle" fill="#6ee7b7" fontSize="9.4" fontWeight="700" fontFamily="monospace">
              HBM3e 堆栈 (3.35 TB/s)
            </text>

            {/* Horizontal long-distance data bus across interposer */}
            <path
              d="M726 130 H706 V163 H666 V150"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="3.2"
              className="hw-dash"
              markerEnd="url(#l9a-arr-amb)"
            />

            {/* Energy Badge */}
            <rect x="524" y="56" width="168" height="22" rx="11" fill="#451a03" stroke="#f59e0b" strokeWidth="1.1" />
            <text x="608" y="70.5" textAnchor="middle" fill="#fde68a" fontSize="9.2" fontWeight="700">
              横向搬运 · 耗能 58%
            </text>
          </g>
        )}

        {/* MODE 2: 3D IC Vertical Stacking */}
        {storageMode === '3d_ic' && (
          <g>
            {/* Package Substrate */}
            <rect x="546" y="182" width="300" height="16" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1" />
            <text x="696" y="193.5" textAnchor="middle" fill="#94a3b8" fontSize="8.4" fontFamily="monospace">
              封装基板 (Substrate)
            </text>

            {/* Hotspot Glow in Sandwiched Interface */}
            <ellipse cx="696" cy="128" rx="118" ry="26" fill="url(#l9a-hotspot)" className="hw-pulse" />

            {/* Bottom Die: Logic */}
            <rect x="572" y="136" width="248" height="40" rx="6" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="1.5" />
            <text x="696" y="159" textAnchor="middle" fill="#e0f2fe" fontSize="10" fontWeight="700">
              底层 Logic Die（高发热计算层）
            </text>

            {/* Vertical TSV Pillars */}
            {[606, 650, 696, 742, 786].map((tx, idx) => (
              <line
                key={`tsv-${idx}`}
                x1={tx}
                y1="138"
                x2={tx}
                y2="114"
                stroke="#34d399"
                strokeWidth="3.5"
                className="hw-dash-fast"
              />
            ))}

            {/* Top Die: Memory */}
            <rect x="572" y="76" width="248" height="38" rx="6" fill="#064e3b" stroke="#10b981" strokeWidth="1.5" />
            <text x="696" y="99" textAnchor="middle" fill="#d1fae5" fontSize="10" fontWeight="700">
              顶层 SRAM / HBM 垂直堆叠
            </text>

            {/* Hotspot Callout Badge */}
            <rect x="588" y="114" width="216" height="22" rx="11" fill="#7c2d12" stroke="#fb923c" strokeWidth="1.3" className="hw-pulse" />
            <text x="696" y="128.5" textAnchor="middle" fill="#ffedd5" fontSize="9.2" fontWeight="800">
              🔥 夹心局部热点警示 · 易蓄热!
            </text>

            {/* Top Info Pill */}
            <rect x="574" y="52" width="244" height="20" rx="10" fill="#082f49" stroke="#38bdf8" strokeWidth="1" />
            <text x="696" y="65.5" textAnchor="middle" fill="#7dd3fc" fontSize="8.8" fontWeight="700" fontFamily="monospace">
              TSV 硅通孔直连 · 6.8 TB/s · 能耗 26%
            </text>
          </g>
        )}

        {/* MODE 3: Compute-in-Memory (CIM) */}
        {storageMode === 'cim' && (
          <g>
            {/* Substrate */}
            <rect x="546" y="182" width="300" height="16" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1" />
            <text x="696" y="193.5" textAnchor="middle" fill="#94a3b8" fontSize="8.4" fontFamily="monospace">
              低功耗融合基板 (Co-Simulation 校准)
            </text>

            {/* Monolithic CIM Array */}
            <rect x="548" y="84" width="296" height="90" rx="8" fill="#062c22" stroke="#10b981" strokeWidth="1.8" />

            {/* 4x2 Hybrid Memory + MAC Cells */}
            {Array.from({ length: 8 }).map((_, idx) => {
              const col = idx % 4;
              const row = Math.floor(idx / 4);
              const cx = 562 + col * 68;
              const cy = 96 + row * 36;
              return (
                <g key={`cim-${idx}`}>
                  <rect x={cx} y={cy} width="60" height="28" rx="5" fill="#0f3d33" stroke="#34d399" strokeWidth="1.1" />
                  <circle
                    cx={cx + 16}
                    cy={cy + 14}
                    r="6"
                    fill="#38bdf8"
                    className="hw-pulse"
                    style={{ animationDelay: `${idx * 0.12}s` }}
                  />
                  <text x={cx + 16} y={cy + 17} textAnchor="middle" fill="#082f49" fontSize="8" fontWeight="900">
                    ×
                  </text>
                  <text x={cx + 40} y={cy + 17.5} textAnchor="middle" fill="#a7f3d0" fontSize="7.8" fontWeight="700" fontFamily="monospace">
                    MAC
                  </text>
                </g>
              );
            })}

            {/* Top Emerald Badge */}
            <rect x="560" y="55" width="272" height="23" rx="11.5" fill="#064e3b" stroke="#34d399" strokeWidth="1.3" />
            <text x="696" y="70" textAnchor="middle" fill="#ecfdf5" fontSize="9.4" fontWeight="800">
              ✓ 原地乘加计算 · 搬运能耗骤降至 8%！
            </text>
          </g>
        )}

        {/* Bottom 3-Mode Energy Mini Comparison Strip */}
        <text x="504" y="232" fill="#94a3b8" fontSize="8.8" fontFamily="monospace">
          搬运能耗对比:
        </text>
        {[
          { id: '25d_hbm', label: '2.5D 58%', x: 586, w: 94, color: '#f59e0b' },
          { id: '3d_ic', label: '3D 26%', x: 690, w: 94, color: '#fb923c' },
          { id: 'cim', label: 'CIM 8%', x: 794, w: 94, color: '#10b981' },
        ].map((item) => {
          const active = storageMode === item.id;
          return (
            <g key={item.id}>
              <rect
                x={item.x}
                y="218"
                width={item.w}
                height="22"
                rx="6"
                fill={active ? item.color : '#0f172a'}
                fillOpacity={active ? 0.24 : 0.85}
                stroke={active ? item.color : '#334155'}
                strokeWidth={active ? '1.5' : '1'}
              />
              <text
                x={item.x + item.w / 2}
                y="232.5"
                textAnchor="middle"
                fill={active ? '#f8fafc' : '#64748b'}
                fontSize="8.8"
                fontWeight={active ? '800' : '600'}
                fontFamily="monospace"
              >
                {item.label}
              </text>
            </g>
          );
        })}
      </svg>
    </HardwareStageFrame>
  );
}
