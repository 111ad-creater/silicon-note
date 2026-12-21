import React from 'react';
import HardwareStageFrame from '../HardwareStageFrame';

const TPU_N = 4;

export default function Lab2BoardSvg({
  mode,
  branchAPct,
  sparsityEnabled,
  warpStep,
  warpStats,
  tpuBatch,
  tpuTick,
  tpuStats,
  activePeCount,
}) {
  if (mode === 'gpu_warp') {
    const isDiverged = warpStats.isDiverged;
    const isRound1 = warpStep === 1;
    const isRound2 = warpStep === 2;

    // Which lane is active right now?
    const laneAActive = isRound1 && warpStats.branchACount > 0;
    const laneBActive = (isRound1 && warpStats.branchACount === 0) || isRound2;
    const laneAStalled = isDiverged && isRound2;
    const laneBStalled = isDiverged && isRound1;

    const statusTone = isDiverged ? 'warn' : 'ok';
    const statusLabel = isDiverged
      ? `分支发散 · 串行 2 轮 · 利用率 ${warpStats.warpUtilPct}%`
      : `齐步同步 · 1 轮收工 · 利用率 100%`;

    const flowSpeedClass = sparsityEnabled ? 'hw-dash-fast' : 'hw-dash';

    const footerText = isDiverged
      ? `⚠️ 同一 Warp 里只要同时存在 if (${warpStats.branchACount} 人) 与 else (${warpStats.branchBCount} 人)，红色物理分闸门就必须在第 ${isRound2 ? '2' : '1'} 拍锁住另一路罚站！${sparsityEnabled ? ' 已开启 2:4 稀疏，单轮有效算力 ×2.0 补偿回 ' + warpStats.effectiveSpeedup.toFixed(1) + 'x。' : ' 试试把滑块推到 0%/100% 或开启 2:4 稀疏！'}`
      : `✅ 全员 32 线程齐步走，无分闸锁死！${sparsityEnabled ? ' 叠加 2:4 稀疏零值跳过引擎，等效吞吐飙升至 ' + warpStats.effectiveSpeedup.toFixed(1) + 'x！' : ' 开启 2:4 稀疏可跳过一半零值权重，算力再翻倍！'}`;

    const cmdText =
      warpStep === 0
        ? '指令待命：准备广播 Warp 统一口令'
        : isRound1
          ? warpStats.branchACount > 0
            ? '第 1 拍广播：EXEC IF 分支（else 路锁闸罚站）'
            : '第 1 拍广播：EXEC ELSE 全员满载直通'
          : '第 2 拍广播：EXEC ELSE 补跑（if 路锁闸罚站）';

    return (
      <HardwareStageFrame
        badge="LAB 02 · SIMT PCB"
        title="Warp Scheduler 广播总线 & 分支发散串行闸门电路板"
        subtitle={`if ${branchAPct}% (${warpStats.branchACount}人) / else ${100 - branchAPct}% (${warpStats.branchBCount}人)`}
        statusLabel={statusLabel}
        statusTone={statusTone}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{footerText}</span>
            <span className="font-mono text-[10.5px] text-slate-400 shrink-0">
              {`等效吞吐 ${warpStats.effectiveSpeedup.toFixed(1)}x`}
            </span>
          </div>
        }
      >
        <div className="w-full overflow-x-auto scrollbar-none">
          <svg
            viewBox="0 0 920 265"
            className="block w-full min-w-[680px] h-auto select-none"
            role="img"
            aria-label="GPU SIMT Warp Scheduler 广播总线与 if-else 串行分闸门电路板"
          >
            <defs>
              <linearGradient id="l2-copper" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#b45309" />
                <stop offset="50%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
              <linearGradient id="l2-sparse-bg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#062c22" />
                <stop offset="100%" stopColor="#041814" />
              </linearGradient>
            </defs>

            {/* Mounting holes */}
            {[
              [12, 12],
              [908, 12],
              [12, 253],
              [908, 253],
            ].map(([cx, cy], i) => (
              <g key={i}>
                <circle cx={cx} cy={cy} r="4.5" fill="#0b1323" stroke="#ca8a04" strokeWidth="1.2" strokeOpacity="0.6" />
                <circle cx={cx} cy={cy} r="1.8" fill="#050811" />
              </g>
            ))}

            {/* TOP: Warp Scheduler Broadcast Transmitter */}
            <g>
              <rect
                x="148"
                y="14"
                width="368"
                height="48"
                rx="10"
                fill="#0b1930"
                stroke="#38bdf8"
                strokeWidth="1.6"
              />
              {/* Pulsing broadcast beacon rings */}
              <circle cx="176" cy="38" r="10" fill="none" stroke="#38bdf8" strokeWidth="1.2" strokeOpacity="0.5" className="hw-pulse" />
              <circle cx="176" cy="38" r="4.5" fill="#38bdf8" />
              <text
                x="196"
                y="34"
                fontSize="11.5"
                fontWeight="800"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill="#e0f2fe"
              >
                Warp Scheduler 教官广播发射器
              </text>
              <text
                x="196"
                y="51"
                fontSize="9.8"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill={isDiverged ? '#fcd34d' : '#6ee7b7'}
              >
                {cmdText}
              </text>
            </g>

            {/* Copper Instruction Bus splitting into Lane A (top) & Lane B (bottom) */}
            <g fill="none">
              {/* Vertical stem from scheduler */}
              <path d="M 102,126 V 38 H 148" stroke="#78350f" strokeWidth="10" strokeLinejoin="round" />
              <path d="M 102,126 V 38 H 148" stroke="url(#l2-copper)" strokeWidth="4" strokeLinejoin="round" />
              {/* Lower branch stem */}
              <path d="M 102,126 V 202" stroke="#78350f" strokeWidth="10" />
              <path d="M 102,126 V 202" stroke="url(#l2-copper)" strokeWidth="4" />
              {/* Horizontal instruction feed pulses */}
              <path
                d="M 148,38 H 102 V 126"
                className={laneAActive ? 'hw-dash-fast' : 'hw-dash-slow'}
                stroke={laneAActive ? '#34d399' : '#fde68a'}
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              {laneBActive && (
                <path
                  d="M 102,126 V 202"
                  className="hw-dash-fast"
                  stroke="#34d399"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              )}
              <circle cx="102" cy="126" r="6" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />
            </g>

            {/* ================= LANE A: if BRANCH ================= */}
            <g>
              {/* Track background */}
              <rect
                x="114"
                y="94"
                width="490"
                height="62"
                rx="9"
                fill={laneAActive ? '#052e2b' : laneAStalled ? '#1c1218' : '#0a1222'}
                stroke={laneAActive ? '#10b981' : laneAStalled ? '#ef4444' : '#334155'}
                strokeWidth={laneAActive || laneAStalled ? 1.8 : 1.2}
                strokeOpacity={warpStats.branchACount === 0 ? 0.45 : 0.95}
              />
              {/* Lane Title */}
              <text
                x="130"
                y="115"
                fontSize="11"
                fontWeight="800"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill={laneAActive ? '#6ee7b7' : laneAStalled ? '#fca5a5' : '#94a3b8'}
              >
                {`分支 A (if) · ${warpStats.branchACount}/32`}
              </text>
              <text
                x="130"
                y="134"
                fontSize="9.2"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill="#94a3b8"
              >
                {warpStats.branchACount === 0 ? '无线程进入' : laneAActive ? '⚡ 齐步执行中' : laneAStalled ? '⛔ 原地罚站等待' : '等待广播'}
              </text>

              {/* Serial Gate (Physical Lock Valve at x=276) */}
              <g transform="translate(276, 125)">
                <rect
                  x="-26"
                  y="-22"
                  width="52"
                  height="44"
                  rx="6"
                  fill={laneAStalled ? '#7f1d1d' : laneAActive ? '#064e3b' : '#1e293b'}
                  stroke={laneAStalled ? '#f87171' : laneAActive ? '#34d399' : '#475569'}
                  strokeWidth="1.5"
                />
                {laneAStalled ? (
                  <g className="hw-pulse">
                    <line x1="-18" y1="-8" x2="18" y2="-8" stroke="#fca5a5" strokeWidth="3.2" strokeLinecap="round" />
                    <line x1="-18" y1="8" x2="18" y2="8" stroke="#fca5a5" strokeWidth="3.2" strokeLinecap="round" />
                    <text x="0" y="3" textAnchor="middle" fontSize="8.5" fontWeight="800" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#fef2f2">
                      锁闸
                    </text>
                  </g>
                ) : (
                  <text
                    x="0"
                    y="3.5"
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="800"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fill={laneAActive ? '#6ee7b7' : '#94a3b8'}
                  >
                    {laneAActive ? '开闸' : '待机'}
                  </text>
                )}
              </g>

              {/* Execution Bus & Proportional Thread Bar */}
              <line x1="308" y1="125" x2="588" y2="125" stroke="#1e293b" strokeWidth="14" strokeLinecap="round" />
              <line
                x1="314"
                y1="125"
                x2="582"
                y2="125"
                className={laneAActive ? flowSpeedClass : ''}
                stroke={laneAActive ? '#10b981' : laneAStalled ? '#7f1d1d' : '#334155'}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={laneAStalled ? '4 10' : undefined}
              />
              {/* 16 mini thread indicator ticks */}
              {Array.from({ length: 16 }).map((_, i) => {
                const filled = i < Math.round(warpStats.branchACount / 2);
                return (
                  <rect
                    key={i}
                    x={318 + i * 16.2}
                    y="102"
                    width="11"
                    height="7"
                    rx="1.5"
                    fill={filled ? (laneAActive ? '#34d399' : laneAStalled ? '#ef4444' : '#38bdf8') : '#0f172a'}
                    opacity={filled ? (laneAStalled ? 0.45 : 0.95) : 0.5}
                  />
                );
              })}
              <text x="448" y="146" textAnchor="middle" fontSize="9" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill={laneAActive ? '#a7f3d0' : '#64748b'}>
                {laneAActive && sparsityEnabled ? '2:4 稀疏加速 ×2.0 飞驰中' : `占比 ${branchAPct}%`}
              </text>
            </g>

            {/* ================= LANE B: else BRANCH ================= */}
            <g>
              <rect
                x="114"
                y="172"
                width="490"
                height="62"
                rx="9"
                fill={laneBActive ? '#052e2b' : laneBStalled ? '#1c1218' : '#0a1222'}
                stroke={laneBActive ? '#10b981' : laneBStalled ? '#ef4444' : '#334155'}
                strokeWidth={laneBActive || laneBStalled ? 1.8 : 1.2}
                strokeOpacity={warpStats.branchBCount === 0 ? 0.45 : 0.95}
              />
              <text
                x="130"
                y="193"
                fontSize="11"
                fontWeight="800"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill={laneBActive ? '#6ee7b7' : laneBStalled ? '#fca5a5' : '#94a3b8'}
              >
                {`分支 B (else) · ${warpStats.branchBCount}/32`}
              </text>
              <text
                x="130"
                y="212"
                fontSize="9.2"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill="#94a3b8"
              >
                {warpStats.branchBCount === 0 ? '无线程进入' : laneBActive ? '⚡ 齐步执行中' : laneBStalled ? '⛔ 原地罚站等待' : '等待广播'}
              </text>

              {/* Serial Gate B */}
              <g transform="translate(276, 203)">
                <rect
                  x="-26"
                  y="-22"
                  width="52"
                  height="44"
                  rx="6"
                  fill={laneBStalled ? '#7f1d1d' : laneBActive ? '#064e3b' : '#1e293b'}
                  stroke={laneBStalled ? '#f87171' : laneBActive ? '#34d399' : '#475569'}
                  strokeWidth="1.5"
                />
                {laneBStalled ? (
                  <g className="hw-pulse">
                    <line x1="-18" y1="-8" x2="18" y2="-8" stroke="#fca5a5" strokeWidth="3.2" strokeLinecap="round" />
                    <line x1="-18" y1="8" x2="18" y2="8" stroke="#fca5a5" strokeWidth="3.2" strokeLinecap="round" />
                    <text x="0" y="3" textAnchor="middle" fontSize="8.5" fontWeight="800" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#fef2f2">
                      锁闸
                    </text>
                  </g>
                ) : (
                  <text
                    x="0"
                    y="3.5"
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="800"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fill={laneBActive ? '#6ee7b7' : '#94a3b8'}
                  >
                    {laneBActive ? '开闸' : '待机'}
                  </text>
                )}
              </g>

              {/* Execution Bus B */}
              <line x1="308" y1="203" x2="588" y2="203" stroke="#1e293b" strokeWidth="14" strokeLinecap="round" />
              <line
                x1="314"
                y1="203"
                x2="582"
                y2="203"
                className={laneBActive ? flowSpeedClass : ''}
                stroke={laneBActive ? '#10b981' : laneBStalled ? '#7f1d1d' : '#334155'}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={laneBStalled ? '4 10' : undefined}
              />
              {Array.from({ length: 16 }).map((_, i) => {
                const filled = i < Math.round(warpStats.branchBCount / 2);
                return (
                  <rect
                    key={i}
                    x={318 + i * 16.2}
                    y="180"
                    width="11"
                    height="7"
                    rx="1.5"
                    fill={filled ? (laneBActive ? '#34d399' : laneBStalled ? '#ef4444' : '#38bdf8') : '#0f172a'}
                    opacity={filled ? (laneBStalled ? 0.45 : 0.95) : 0.5}
                  />
                );
              })}
              <text x="448" y="224" textAnchor="middle" fontSize="9" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill={laneBActive ? '#a7f3d0' : '#64748b'}>
                {laneBActive && sparsityEnabled ? '2:4 稀疏加速 ×2.0 飞驰中' : `占比 ${100 - branchAPct}%`}
              </text>
            </g>

            {/* Convergence traces to Right Engine */}
            <path
              d="M 604,125 H 632 V 164 H 662"
              fill="none"
              stroke={laneAActive ? '#10b981' : '#334155'}
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <path
              d="M 604,203 H 632 V 164 H 662"
              fill="none"
              stroke={laneBActive ? '#10b981' : '#334155'}
              strokeWidth="4"
              strokeLinejoin="round"
            />

            {/* ================= RIGHT: 2:4 SPARSE COMPRESSION ENGINE ================= */}
            <g>
              <rect
                x="662"
                y="62"
                width="234"
                height="174"
                rx="11"
                fill={sparsityEnabled ? 'url(#l2-sparse-bg)' : '#0b1323'}
                stroke={sparsityEnabled ? '#10b981' : '#475569'}
                strokeWidth={sparsityEnabled ? 2 : 1.4}
              />
              <circle
                cx="682"
                cy="82"
                r="4"
                fill={sparsityEnabled ? '#34d399' : '#64748b'}
                className={sparsityEnabled ? 'hw-pulse' : ''}
              />
              <text
                x="692"
                y="86"
                fontSize="11"
                fontWeight="800"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill={sparsityEnabled ? '#a7f3d0' : '#cbd5e1'}
              >
                {sparsityEnabled ? '零值跳过压缩引擎 ×2.0' : '稠密 Tensor Core ×1.0'}
              </text>

              {/* 4 incoming weights -> compressed 2 active */}
              <text x="680" y="109" fontSize="9" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#94a3b8">
                输入权重 (4选2):
              </text>
              {[
                { lbl: 'W0', zero: false },
                { lbl: '0', zero: true },
                { lbl: 'W2', zero: false },
                { lbl: '0', zero: true },
              ].map((w, i) => (
                <g key={i} transform={`translate(${680 + i * 50}, 118)`}>
                  <rect
                    width="42"
                    height="24"
                    rx="4"
                    fill={w.zero && sparsityEnabled ? '#0f172a' : w.zero ? '#334155' : '#065f46'}
                    stroke={w.zero && sparsityEnabled ? '#475569' : w.zero ? '#64748b' : '#34d399'}
                    strokeDasharray={w.zero && sparsityEnabled ? '3 3' : undefined}
                    strokeWidth="1.2"
                  />
                  <text
                    x="21"
                    y="15.5"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="800"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fill={w.zero && sparsityEnabled ? '#475569' : '#ecfdf5'}
                    textDecoration={w.zero && sparsityEnabled ? 'line-through' : undefined}
                  >
                    {w.lbl}
                  </text>
                </g>
              ))}

              {/* Arrow down */}
              <line
                x1="779"
                y1="146"
                x2="779"
                y2="167"
                className={sparsityEnabled ? 'hw-dash-fast' : 'hw-dash'}
                stroke={sparsityEnabled ? '#34d399' : '#64748b'}
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Output throughput pill */}
              <rect
                x="680"
                y="172"
                width="198"
                height="48"
                rx="8"
                fill="#040914"
                stroke={sparsityEnabled ? '#10b981' : '#334155'}
                strokeWidth="1"
              />
              <text x="729" y="191" textAnchor="middle" fontSize="9" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#94a3b8">
                Warp 利用率
              </text>
              <text
                x="729"
                y="210"
                textAnchor="middle"
                fontSize="13"
                fontWeight="800"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill={warpStats.warpUtilPct === 100 ? '#34d399' : '#fbbf24'}
              >
                {`${warpStats.warpUtilPct}%`}
              </text>
              <line x1="779" y1="180" x2="779" y2="212" stroke="#1e293b" strokeWidth="1" />
              <text x="829" y="191" textAnchor="middle" fontSize="9" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#94a3b8">
                等效吞吐
              </text>
              <text
                x="829"
                y="210"
                textAnchor="middle"
                fontSize="13"
                fontWeight="800"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill={sparsityEnabled ? '#38bdf8' : '#cbd5e1'}
              >
                {`${warpStats.effectiveSpeedup.toFixed(1)}x`}
              </text>
            </g>

            {/* Bottom caption */}
            <text x="358" y="254" textAnchor="middle" fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#64748b">
              {`单拍同时发射统一指令 · 当前第 ${warpStep === 0 ? '0(就绪)' : warpStep} 拍 / 共 ${warpStats.rounds} 轮`}
            </text>
          </svg>
        </div>
      </HardwareStageFrame>
    );
  }

  // ==================== MODE B: TPU 4×4 SYSTOLIC ARRAY ====================
  const isLowUtil = tpuStats.avgUtilPct < 35;
  const statusTone = tpuStats.avgUtilPct >= 45 ? 'ok' : isLowUtil ? 'warn' : 'info';
  const statusLabel = `CLK ${tpuTick}/${tpuStats.totalCycles} · 活跃 ${activePeCount}/16 · 平均 ${tpuStats.avgUtilPct.toFixed(1)}%`;

  const footerText =
    tpuBatch === 1
      ? '🫧 Batch=1 时斜向波前一次最多只点亮 4 个格子，大片 PE 在干等气泡！平均利用率仅 14.3%——把 Batch 拉到 8 看看满载波浪！'
      : tpuBatch >= 8
        ? '🌊 Batch=8 持续泵血！输入队列首尾相接，斜向算力波浪填满 MXU 矩阵，平均利用率飙升至 57.1%，把起跑气泡摊薄！'
        : `⚡ Batch=${tpuBatch} 下斜向波前正在 4×4 MXU 里接力传递，权重原地不动，部分和纵向累加直达底部 Accumulator 汇总槽。`;

  const cellW = 78;
  const cellH = 30;
  const gapX = 14;
  const gapY = 9;
  const gridStartX = 282;
  const gridStartY = 44;

  return (
    <HardwareStageFrame
      badge="LAB 02 · SYSTOLIC PCB"
      title="Unified Buffer → 4×4 MXU 权重驻留脉动阵列 → Accumulator 汇总槽"
      subtitle={`Batch = ${tpuBatch} · 2N+B-2 = ${tpuStats.totalCycles} 拍`}
      statusLabel={statusLabel}
      statusTone={statusTone}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>{footerText}</span>
          <span className="font-mono text-[10.5px] text-slate-400 shrink-0">
            {`活跃格 ${activePeCount}/16 · 均值 ${tpuStats.avgUtilPct.toFixed(1)}%`}
          </span>
        </div>
      }
    >
      <div className="w-full overflow-x-auto scrollbar-none">
        <svg
          viewBox="0 0 920 265"
          className="block w-full min-w-[680px] h-auto select-none"
          role="img"
          aria-label="TPU 4x4 脉动阵列实时泵血电路图"
        >
          {/* Mounting holes */}
          {[
            [12, 12],
            [908, 12],
            [12, 253],
            [908, 253],
          ].map(([cx, cy], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r="4.5" fill="#0b1323" stroke="#ca8a04" strokeWidth="1.2" strokeOpacity="0.6" />
              <circle cx={cx} cy={cy} r="1.8" fill="#050811" />
            </g>
          ))}

          {/* Top Weight-Stationary Badge */}
          <rect x="282" y="12" width="354" height="22" rx="11" fill="#052e2b" stroke="#10b981" strokeWidth="1.1" />
          <text
            x="459"
            y="26.5"
            textAnchor="middle"
            fontSize="10"
            fontWeight="800"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fill="#6ee7b7"
          >
            4×4 MXU 硅片矩阵 · 权重原地驻留 (Weight-Stationary)
          </text>

          {/* ================= LEFT: Unified Buffer (Skewed Queue) ================= */}
          <rect x="24" y="38" width="194" height="162" rx="10" fill="#0a1628" stroke="#38bdf8" strokeWidth="1.4" />
          <text x="121" y="26" textAnchor="middle" fontSize="11" fontWeight="800" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#bae6fd">
            Unified Buffer 错位队列
          </text>

          {Array.from({ length: TPU_N }).map((_, r) => {
            const ry = gridStartY + r * (cellH + gapY);
            const cy = ry + cellH / 2;
            const leftIdx = tpuTick - 1 - r;
            const hasToken = leftIdx >= 0 && leftIdx < tpuBatch;
            const skewOffset = r * 14; // visually shows stair-step skewing!

            return (
              <g key={r}>
                {/* Row skew slot */}
                <rect x="34" y={ry + 3} width="174" height={cellH - 6} rx="5" fill="#040b18" stroke="#1e293b" strokeWidth="1" />
                {/* Skew indicator bar */}
                <rect x={40} y={ry + 11} width={skewOffset + 4} height="8" rx="2" fill="#1e293b" />
                {/* Token pill if active */}
                {hasToken ? (
                  <g className="hw-pulse">
                    <rect
                      x={132}
                      y={ry + 5}
                      width="70"
                      height={cellH - 10}
                      rx="5"
                      fill="#0284c7"
                      stroke="#7dd3fc"
                      strokeWidth="1.2"
                    />
                    <text x="167" y={cy + 3.5} textAnchor="middle" fontSize="9.5" fontWeight="800" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#e0f2fe">
                      {`X[b=${leftIdx}] →`}
                    </text>
                  </g>
                ) : (
                  <text x="167" y={cy + 3.5} textAnchor="middle" fontSize="9" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#475569">
                    {`Row${r} 待机`}
                  </text>
                )}

                {/* Horizontal bus pipe into MXU */}
                <line x1="218" y1={cy} x2={gridStartX} y2={cy} stroke="#1e293b" strokeWidth="8" />
                <line
                  x1="220"
                  y1={cy}
                  x2={gridStartX - 2}
                  y2={cy}
                  className={hasToken ? 'hw-dash-fast' : ''}
                  stroke={hasToken ? '#38bdf8' : '#334155'}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          <text x="116" y="216" textAnchor="middle" fontSize="8.8" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#64748b">
            阶梯错位注入，确保斜向相遇
          </text>

          {/* ================= CENTER: 4x4 MXU MATRIX ================= */}
          <rect
            x={gridStartX - 10}
            y={gridStartY - 6}
            width={TPU_N * cellW + (TPU_N - 1) * gapX + 20}
            height={TPU_N * cellH + (TPU_N - 1) * gapY + 12}
            rx="10"
            fill="#060d1c"
            stroke="#334155"
            strokeWidth="1.4"
          />

          {/* Horizontal & Vertical neighbor links */}
          {Array.from({ length: TPU_N }).map((_, r) =>
            Array.from({ length: TPU_N }).map((__, c) => {
              const px = gridStartX + c * (cellW + gapX);
              const py = gridStartY + r * (cellH + gapY);
              const b = tpuTick - 1 - r - c;
              const isActive = b >= 0 && b < tpuBatch;
              return (
                <g key={`links-${r}-${c}`}>
                  {c < TPU_N - 1 && (
                    <line
                      x1={px + cellW}
                      y1={py + cellH / 2}
                      x2={px + cellW + gapX}
                      y2={py + cellH / 2}
                      className={isActive ? 'hw-dash-fast' : ''}
                      stroke={isActive ? '#38bdf8' : '#1e293b'}
                      strokeWidth={isActive ? 3.2 : 2}
                    />
                  )}
                  <line
                    x1={px + cellW / 2}
                    y1={py + cellH}
                    x2={px + cellW / 2}
                    y2={r < TPU_N - 1 ? py + cellH + gapY : 208}
                    className={isActive ? 'hw-dash-fast' : ''}
                    stroke={isActive ? '#f59e0b' : '#1e293b'}
                    strokeWidth={isActive ? 3 : 2}
                  />
                </g>
              );
            })
          )}

          {/* 4x4 PE Cells */}
          {Array.from({ length: TPU_N }).map((_, r) =>
            Array.from({ length: TPU_N }).map((__, c) => {
              const px = gridStartX + c * (cellW + gapX);
              const py = gridStartY + r * (cellH + gapY);
              const b = tpuTick - 1 - r - c;
              const isActive = b >= 0 && b < tpuBatch;
              const alreadyPassed = b >= tpuBatch;
              return (
                <g key={`pe-${r}-${c}`}>
                  <rect
                    x={px}
                    y={py}
                    width={cellW}
                    height={cellH}
                    rx="6"
                    fill={isActive ? '#065f46' : alreadyPassed ? '#0f172a' : '#080f1d'}
                    stroke={isActive ? '#34d399' : alreadyPassed ? '#334155' : '#1e293b'}
                    strokeWidth={isActive ? 1.8 : 1}
                    strokeDasharray={!isActive && !alreadyPassed ? '3 3' : undefined}
                  />
                  <text
                    x={px + cellW / 2}
                    y={py + 12}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fill={isActive ? '#a7f3d0' : '#64748b'}
                  >
                    {`W[${r},${c}]`}
                  </text>
                  <text
                    x={px + cellW / 2}
                    y={py + 23.5}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="800"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fill={isActive ? '#ecfdf5' : alreadyPassed ? '#475569' : '#334155'}
                  >
                    {isActive ? `⚡ b${b}` : alreadyPassed ? '已传出' : '气泡'}
                  </text>
                </g>
              );
            })
          )}

          {/* ================= BOTTOM: Accumulator Buckets ================= */}
          <text x="268" y="232" textAnchor="end" fontSize="9" fontWeight="700" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#fbbf24">
            Accumulator ↓
          </text>
          {Array.from({ length: TPU_N }).map((_, c) => {
            const px = gridStartX + c * (cellW + gapX);
            const finishedCount = Math.max(0, Math.min(tpuBatch, tpuTick - (TPU_N - 1 + c)));
            const pct = finishedCount / tpuBatch;
            return (
              <g key={`acc-${c}`}>
                <rect
                  x={px}
                  y="208"
                  width={cellW}
                  height="36"
                  rx="6"
                  fill={finishedCount > 0 ? '#451a03' : '#0b1323'}
                  stroke={finishedCount > 0 ? '#f59e0b' : '#334155'}
                  strokeWidth="1.2"
                />
                <rect x={px + 6} y="231" width={cellW - 12} height="6" rx="2" fill="#0f172a" />
                <rect x={px + 6} y="231" width={Math.max(0, (cellW - 12) * pct)} height="6" rx="2" fill="#fbbf24" />
                <text
                  x={px + cellW / 2}
                  y="224"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="800"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fill={finishedCount > 0 ? '#fde68a' : '#64748b'}
                >
                  {`Y${c}: ${finishedCount}/${tpuBatch}`}
                </text>
              </g>
            );
          })}

          {/* ================= RIGHT: Heartbeat & Utilization Panel ================= */}
          <g>
            <rect x="674" y="38" width="222" height="206" rx="11" fill="#0a1526" stroke={statusTone === 'ok' ? '#10b981' : '#f59e0b'} strokeWidth="1.5" />
            <text x="785" y="60" textAnchor="middle" fontSize="11" fontWeight="800" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#e2e8f0">
              脉动泵血实时遥测
            </text>

            {/* Mini 4x4 active dot radar */}
            <g transform="translate(700, 74)">
              <rect x="0" y="0" width="76" height="76" rx="7" fill="#040914" stroke="#1e293b" strokeWidth="1" />
              {Array.from({ length: TPU_N }).map((_, r) =>
                Array.from({ length: TPU_N }).map((__, c) => {
                  const b = tpuTick - 1 - r - c;
                  const on = b >= 0 && b < tpuBatch;
                  return (
                    <rect
                      key={`dot-${r}-${c}`}
                      x={10 + c * 15}
                      y={10 + r * 15}
                      width="11"
                      height="11"
                      rx="2.5"
                      fill={on ? '#34d399' : '#1e293b'}
                    />
                  );
                })
              )}
            </g>

            {/* Big KPI beside mini radar */}
            <text x="836" y="96" textAnchor="middle" fontSize="9" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#94a3b8">
              活跃单元
            </text>
            <text x="836" y="117" textAnchor="middle" fontSize="17" fontWeight="800" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#34d399">
              {`${activePeCount}/16`}
            </text>
            <text x="836" y="138" textAnchor="middle" fontSize="10" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#38bdf8">
              {`CLK t=${tpuTick}/${tpuStats.totalCycles}`}
            </text>

            {/* Utilization Bar */}
            <text x="694" y="174" fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#cbd5e1">
              平均阵列利用率
            </text>
            <text
              x="876"
              y="174"
              textAnchor="end"
              fontSize="11"
              fontWeight="800"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill={tpuStats.avgUtilPct >= 40 ? '#34d399' : '#fb7185'}
            >
              {`${tpuStats.avgUtilPct.toFixed(1)}%`}
            </text>
            <rect x="694" y="182" width="182" height="12" rx="4" fill="#040914" stroke="#1e293b" strokeWidth="0.9" />
            <rect
              x="695"
              y="183"
              width={Math.max(10, (tpuStats.avgUtilPct / 100) * 180)}
              height="10"
              rx="3"
              fill={tpuStats.avgUtilPct >= 40 ? '#10b981' : '#f43f5e'}
            />

            {/* Heartbeat ECG wave */}
            <path
              d="M 694,218 H 724 L 732,205 L 742,230 L 752,212 L 760,218 H 804 L 812,205 L 822,230 L 832,212 L 840,218 H 876"
              fill="none"
              stroke={tpuStats.avgUtilPct >= 40 ? '#34d399' : '#f59e0b'}
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="hw-dash"
            />
          </g>
        </svg>
      </div>
    </HardwareStageFrame>
  );
}
