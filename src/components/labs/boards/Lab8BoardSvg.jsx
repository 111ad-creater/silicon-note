import React from 'react';
import HardwareStageFrame from '../HardwareStageFrame';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export default function Lab8BoardSvg({
  fixFallback,
  graphCapture,
  doubleBuffer,
  quantW4,
  sim,
  competitor,
}) {
  const activeCount = [fixFallback, graphCapture, doubleBuffer, quantW4].filter(Boolean).length;
  const statusTone =
    activeCount === 4 ? 'ok' : activeCount >= 2 ? 'info' : activeCount === 1 ? 'warn' : 'danger';
  const statusLabel =
    activeCount === 4
      ? `4/4 满血通关 · MBU ${sim.mbu}%`
      : `${activeCount}/4 级打通 · MBU ${sim.mbu}%`;

  const maxTps = Math.max(sim.tps, competitor.tps, 120);
  const maxEff = Math.max(sim.eff, competitor.eff, 1.0);
  const npuTpsBar = clamp((sim.tps / maxTps) * 196, 12, 196);
  const gpuTpsBar = clamp((competitor.tps / maxTps) * 196, 12, 196);
  const npuEffBar = clamp((sim.eff / maxEff) * 196, 12, 196);
  const gpuEffBar = clamp((competitor.eff / maxEff) * 196, 12, 196);

  const npuWinsTps = sim.tps >= competitor.tps;
  const npuWinsEff = sim.eff >= competitor.eff;

  const footer = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2 text-slate-300">
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${
            activeCount === 4 ? 'bg-emerald-400' : 'bg-amber-400 hw-pulse'
          }`}
        />
        <span>{sim.verdict}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
        {[
          { label: '① 零回退', ok: fixFallback },
          { label: '② 图下沉', ok: graphCapture },
          { label: '③ 双缓冲', ok: doubleBuffer },
          { label: '④ W4量化', ok: quantW4 },
        ].map((p) => (
          <span
            key={p.label}
            className={`px-1.5 py-0.5 rounded border ${
              p.ok
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-700 bg-slate-900/70 text-slate-500'
            }`}
          >
            {p.label}
          </span>
        ))}
      </div>
    </div>
  );

  return (
    <HardwareStageFrame
      badge="NPU DATAPATH"
      title="自研 NPU 四级打通电路图 + 竞品 GPU 实时赛跑"
      subtitle="Qwen2.5-7B · Batch=1"
      statusLabel={statusLabel}
      statusTone={statusTone}
      footer={footer}
    >
      <svg
        viewBox="0 0 920 265"
        className="w-full h-auto block select-none"
        role="img"
        aria-label="Lab 8 自研 NPU 硬件数据通路四级打通与竞品 GPU 实时赛跑图"
      >
        <defs>
          <marker id="l8-arr-grn" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#10b981" />
          </marker>
          <marker id="l8-arr-sky" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#38bdf8" />
          </marker>
          <marker id="l8-arr-red" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#f43f5e" />
          </marker>
          <marker id="l8-arr-amb" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#f59e0b" />
          </marker>
          <filter id="l8-glow-grn" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="l8-glow-red" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Left Main Datapath Enclosure */}
        <rect x="14" y="14" width="626" height="236" rx="14" fill="#091121" fillOpacity="0.88" stroke="#334155" strokeWidth="1" />
        {/* Right Race Arena Enclosure */}
        <rect x="654" y="14" width="252" height="236" rx="14" fill="#0b1324" fillOpacity="0.92" stroke="#334155" strokeWidth="1" />

        {/* ==================== ① FALLBACK RED DETOUR ARC ==================== */}
        {!fixFallback ? (
          <g filter="url(#l8-glow-red)">
            <path
              d="M462 72 C428 18, 122 18, 76 80"
              fill="none"
              stroke="#f43f5e"
              strokeWidth="3.2"
              className="hw-dash-fast"
              markerEnd="url(#l8-arr-red)"
            />
            <rect x="172" y="23" width="224" height="22" rx="11" fill="#4c0519" stroke="#f43f5e" strokeWidth="1.2" className="hw-pulse" />
            <text x="284" y="37.5" textAnchor="middle" fill="#fecdd3" fontSize="9.8" fontWeight="700">
              ① ⚠️ RoPE/RMSNorm 回退 Host CPU!
            </text>
          </g>
        ) : (
          <g>
            <path
              d="M462 72 C428 24, 122 24, 76 80"
              fill="none"
              stroke="#334155"
              strokeWidth="1.8"
              strokeDasharray="4 6"
              opacity="0.55"
            />
            <rect x="182" y="23" width="204" height="22" rx="11" fill="#064e3b" stroke="#10b981" strokeWidth="1.1" />
            <text x="284" y="37.5" textAnchor="middle" fill="#6ee7b7" fontSize="9.8" fontWeight="700">
              ① ✓ 回退弯路已断开 · 全程留在 NPU
            </text>
          </g>
        )}

        {/* ==================== HOST CPU ==================== */}
        <rect
          x="28"
          y="82"
          width="96"
          height="92"
          rx="10"
          fill={fixFallback ? '#0f172a' : '#311022'}
          stroke={fixFallback ? '#475569' : '#f43f5e'}
          strokeWidth={fixFallback ? '1.3' : '1.8'}
        />
        <text x="76" y="106" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="700" fontFamily="monospace">
          Host CPU
        </text>
        <text x="76" y="122" textAnchor="middle" fill="#94a3b8" fontSize="9.2">
          vLLM / ONNX
        </text>
        <rect
          x="38"
          y="136"
          width="76"
          height="24"
          rx="6"
          fill={fixFallback ? '#064e3b' : '#4c0519'}
          stroke={fixFallback ? '#10b981' : '#f43f5e'}
          strokeWidth="0.9"
        />
        <text
          x="76"
          y="151.5"
          textAnchor="middle"
          fill={fixFallback ? '#6ee7b7' : '#fecdd3'}
          fontSize="8.8"
          fontWeight="700"
        >
          {fixFallback ? '零算子回退' : '反复接盘!'}
        </text>

        {/* ==================== ② DISPATCH CHANNEL ==================== */}
        <rect x="130" y="114" width="114" height="28" rx="6" fill="#0f172a" stroke={graphCapture ? '#10b981' : '#f59e0b'} strokeWidth="1.2" />
        {graphCapture ? (
          <g filter="url(#l8-glow-grn)">
            <line x1="126" y1="128" x2="246" y2="128" stroke="#10b981" strokeWidth="5.5" className="hw-dash-fast" markerEnd="url(#l8-arr-grn)" />
          </g>
        ) : (
          <g>
            <line x1="126" y1="128" x2="246" y2="128" stroke="#f59e0b" strokeWidth="2.4" className="hw-dash-slow" markerEnd="url(#l8-arr-amb)" />
            <circle cx="152" cy="128" r="3" fill="#fbbf24" className="hw-pulse" />
            <circle cx="186" cy="128" r="3" fill="#fbbf24" className="hw-pulse" style={{ animationDelay: '0.25s' }} />
            <circle cx="218" cy="128" r="3" fill="#fbbf24" className="hw-pulse" style={{ animationDelay: '0.5s' }} />
          </g>
        )}
        <text x="187" y="96" textAnchor="middle" fill={graphCapture ? '#6ee7b7' : '#fcd34d'} fontSize="9.4" fontWeight="700">
          {graphCapture ? '② 图下沉整发 ✓' : '② 逐条下发气泡'}
        </text>
        <text x="187" y="158" textAnchor="middle" fill="#94a3b8" fontSize="8.8" fontFamily="monospace">
          {graphCapture ? 'Graph Capture' : 'Launch 延迟高'}
        </text>

        {/* ==================== ③ ON-CHIP SRAM (Single vs Ping-Pong) ==================== */}
        <rect
          x="252"
          y="72"
          width="148"
          height="108"
          rx="10"
          fill="#0b1526"
          stroke={doubleBuffer ? '#10b981' : '#f59e0b'}
          strokeWidth="1.6"
        />
        <text x="326" y="90" textAnchor="middle" fill={doubleBuffer ? '#6ee7b7' : '#fde68a'} fontSize="10.2" fontWeight="700" fontFamily="monospace">
          {doubleBuffer ? '③ SRAM 双缓冲腔体' : '③ 片上 SRAM 单缓冲'}
        </text>

        {!doubleBuffer ? (
          <g>
            {/* Single Chamber */}
            <rect x="266" y="100" width="120" height="50" rx="6" fill="#451a03" fillOpacity="0.65" stroke="#f59e0b" strokeDasharray="4 3" strokeWidth="1.3" />
            <text x="326" y="121" textAnchor="middle" fill="#fde68a" fontSize="9.8" fontWeight="700">
              单一缓冲槽
            </text>
            <text x="326" y="138" textAnchor="middle" fill="#fda4af" fontSize="8.6">
              算完 → 等 DMA → 再算
            </text>
            <text x="326" y="169" textAnchor="middle" fill="#fcd34d" fontSize="8.6" fontFamily="monospace">
              搬运停顿 · 饿肚子
            </text>
          </g>
        ) : (
          <g>
            {/* Ping Chamber */}
            <rect x="262" y="100" width="60" height="54" rx="6" fill="#064e3b" stroke="#34d399" strokeWidth="1.4" className="hw-pulse" />
            <text x="292" y="121" textAnchor="middle" fill="#a7f3d0" fontSize="10.2" fontWeight="800" fontFamily="monospace">
              PING
            </text>
            <text x="292" y="137" textAnchor="middle" fill="#6ee7b7" fontSize="8.4">
              算 A 块
            </text>
            <text x="292" y="148" textAnchor="middle" fill="#6ee7b7" fontSize="7.4" fontFamily="monospace">
              EXEC
            </text>
            {/* Pong Chamber */}
            <rect x="330" y="100" width="60" height="54" rx="6" fill="#082f49" stroke="#38bdf8" strokeWidth="1.4" className="hw-pulse" style={{ animationDelay: '0.68s' }} />
            <text x="360" y="121" textAnchor="middle" fill="#bae6fd" fontSize="10.2" fontWeight="800" fontFamily="monospace">
              PONG
            </text>
            <text x="360" y="137" textAnchor="middle" fill="#7dd3fc" fontSize="8.4">
              预取 B 块
            </text>
            <text x="360" y="148" textAnchor="middle" fill="#7dd3fc" fontSize="7.4" fontFamily="monospace">
              DMA PRE
            </text>
            <text x="326" y="169" textAnchor="middle" fill="#6ee7b7" fontSize="8.6" fontFamily="monospace" fontWeight="700">
              交替无缝 · 隐藏搬运 ✓
            </text>
          </g>
        )}

        {/* Short bus SRAM -> Matrix Core */}
        <line
          x1="400"
          y1="126"
          x2="430"
          y2="126"
          stroke={doubleBuffer ? '#10b981' : '#f59e0b'}
          strokeWidth={doubleBuffer ? '4' : '2.5'}
          className={doubleBuffer ? 'hw-dash-fast' : 'hw-dash-slow'}
          markerEnd={doubleBuffer ? 'url(#l8-arr-grn)' : 'url(#l8-arr-amb)'}
        />

        {/* ==================== NPU MATRIX CORE ==================== */}
        <rect
          x="434"
          y="72"
          width="136"
          height="108"
          rx="10"
          fill="#071929"
          stroke={activeCount === 4 ? '#10b981' : '#38bdf8'}
          strokeWidth="1.7"
        />
        <text x="502" y="90" textAnchor="middle" fill="#e0f2fe" fontSize="10.2" fontWeight="700" fontFamily="monospace">
          NPU Matrix Core
        </text>

        {/* 4x3 Systolic Core Dots */}
        {Array.from({ length: 12 }).map((_, i) => {
          const col = i % 4;
          const row = Math.floor(i / 4);
          const lit = i < Math.round((sim.mbu / 100) * 12);
          return (
            <rect
              key={`npu-m-${i}`}
              x={452 + col * 26}
              y={99 + row * 17}
              width="20"
              height="12"
              rx="2.5"
              fill={lit ? (quantW4 ? '#10b981' : '#38bdf8') : '#1e293b'}
              fillOpacity={lit ? 0.88 : 0.65}
              stroke={lit ? '#a7f3d0' : '#334155'}
              strokeWidth="0.7"
            />
          );
        })}

        <rect
          x="448"
          y="153"
          width="108"
          height="19"
          rx="9.5"
          fill={sim.mbu >= 75 ? '#064e3b' : '#1e293b'}
          stroke={sim.mbu >= 75 ? '#10b981' : '#475569'}
          strokeWidth="0.9"
        />
        <text x="502" y="166" textAnchor="middle" fill={sim.mbu >= 75 ? '#6ee7b7' : '#cbd5e1'} fontSize="8.8" fontWeight="700" fontFamily="monospace">
          MBU {sim.mbu}% · {sim.powerW}W
        </text>

        {/* Small right side spec pill for quantization */}
        {quantW4 && (
          <g>
            <rect x="577" y="98" width="52" height="54" rx="7" fill="#064e3b" stroke="#34d399" strokeWidth="1.2" />
            <text x="603" y="117" textAnchor="middle" fill="#a7f3d0" fontSize="8.8" fontWeight="800" fontFamily="monospace">
              W4A16
            </text>
            <text x="603" y="130" textAnchor="middle" fill="#6ee7b7" fontSize="7.6" fontFamily="monospace">
              MXFP4
            </text>
            <text x="603" y="144" textAnchor="middle" fill="#ecfdf5" fontSize="8.2" fontWeight="700">
              4× 瘦身
            </text>
          </g>
        )}

        {/* ==================== ④ HBM WEIGHT CHANNEL ==================== */}
        {/* Vertical weight pipe from HBM up into SRAM */}
        {!quantW4 ? (
          <g>
            <rect x="314" y="180" width="24" height="28" fill="#7c2d12" fillOpacity="0.65" />
            <line x1="326" y1="208" x2="326" y2="180" stroke="#f59e0b" strokeWidth="14" className="hw-dash-slow" />
            <text x="348" y="198" fill="#fcd34d" fontSize="9.2" fontWeight="700" fontFamily="monospace">
              ④ BF16 胖权重 (搬运重)
            </text>
          </g>
        ) : (
          <g>
            {/* Ghosted old thick pipe showing 4x slim-down */}
            <rect x="314" y="180" width="24" height="28" fill="none" stroke="#475569" strokeDasharray="2 2" strokeWidth="1" opacity="0.6" />
            <line x1="326" y1="208" x2="326" y2="180" stroke="#10b981" strokeWidth="5.5" className="hw-dash-fast" filter="url(#l8-glow-grn)" />
            <text x="348" y="198" fill="#6ee7b7" fontSize="9.2" fontWeight="700" fontFamily="monospace">
              ④ W4 瘦身 4× · 搬运 -75% ✓
            </text>
          </g>
        )}

        {/* HBM Stack Block */}
        <rect x="252" y="208" width="318" height="30" rx="7" fill="#082f49" stroke={quantW4 ? '#10b981' : '#38bdf8'} strokeWidth="1.4" />
        <text x="411" y="227" textAnchor="middle" fill={quantW4 ? '#a7f3d0' : '#bae6fd'} fontSize="10" fontWeight="700" fontFamily="monospace">
          {quantW4 ? 'HBM 权重显存 · INT4/MXFP4 极速供粮' : 'HBM 权重显存 · BF16 原始体积'}
        </text>

        {/* Small note on left bottom under Host CPU */}
        <text x="128" y="223" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
          吐字速度：{sim.tps.toFixed(0)} tok/s
        </text>
        <text x="128" y="237" textAnchor="middle" fill="#64748b" fontSize="8.6" fontFamily="monospace">
          能效：{sim.eff.toFixed(2)} T/J
        </text>

        {/* ==================== RIGHT: LIVE RACE vs COMPETITOR GPU ==================== */}
        <text x="780" y="34" textAnchor="middle" fill="#e2e8f0" fontSize="10.8" fontWeight="700">
          实时赛跑 · vs 竞品 GPU
        </text>

        {/* Race 1: Throughput */}
        <rect x="668" y="46" width="224" height="66" rx="8" fill="#07101f" stroke="#1e293b" strokeWidth="1" />
        <text x="678" y="62" fill="#94a3b8" fontSize="9.2" fontWeight="700">
          吞吐速度 (tok/s)
        </text>
        <text x="882" y="62" textAnchor="end" fill={npuWinsTps ? '#6ee7b7' : '#38bdf8'} fontSize="9.2" fontWeight="700" fontFamily="monospace">
          {npuWinsTps ? `反超 ${(sim.tpsRatio).toFixed(2)}x!` : `${(sim.tpsRatio * 100).toFixed(0)}%`}
        </text>

        {/* NPU TPS track */}
        <text x="678" y="80" fill="#38bdf8" fontSize="8.4" fontWeight="700" fontFamily="monospace">NPU</text>
        <rect x="702" y="71" width="180" height="12" rx="6" fill="#1e293b" />
        <rect
          x="702"
          y="71"
          width={Math.min(180, (npuTpsBar / 196) * 180)}
          height="12"
          rx="6"
          fill={npuWinsTps ? '#10b981' : '#38bdf8'}
          style={{ transition: 'width 0.45s ease-out, fill 0.3s ease' }}
        />
        <line
          x1="706"
          y1="77"
          x2={Math.min(878, 702 + (npuTpsBar / 196) * 180 - 4)}
          y2="77"
          stroke="#ecfeff"
          strokeWidth="2"
          strokeOpacity="0.65"
          className={activeCount >= 3 ? 'hw-dash-fast' : activeCount >= 1 ? 'hw-dash' : 'hw-dash-slow'}
        />

        {/* GPU TPS track */}
        <text x="678" y="99" fill="#fbbf24" fontSize="8.4" fontWeight="700" fontFamily="monospace">GPU</text>
        <rect x="702" y="90" width="180" height="12" rx="6" fill="#1e293b" />
        <rect
          x="702"
          y="90"
          width={Math.min(180, (gpuTpsBar / 196) * 180)}
          height="12"
          rx="6"
          fill="#f59e0b"
          fillOpacity="0.82"
          style={{ transition: 'width 0.45s ease-out' }}
        />

        {/* Race 2: Energy Efficiency */}
        <rect x="668" y="122" width="224" height="66" rx="8" fill="#07101f" stroke={npuWinsEff ? '#10b981' : '#1e293b'} strokeWidth={npuWinsEff ? '1.3' : '1'} />
        <text x="678" y="138" fill="#94a3b8" fontSize="9.2" fontWeight="700">
          能效比 (Tokens/J)
        </text>
        <text x="882" y="138" textAnchor="end" fill={npuWinsEff ? '#6ee7b7' : '#fbbf24'} fontSize="9.2" fontWeight="700" fontFamily="monospace">
          {npuWinsEff ? `胜 ${(sim.effRatio).toFixed(2)}x ✓` : `${(sim.effRatio * 100).toFixed(0)}%`}
        </text>

        {/* NPU EFF track */}
        <text x="678" y="156" fill="#6ee7b7" fontSize="8.4" fontWeight="700" fontFamily="monospace">NPU</text>
        <rect x="702" y="147" width="180" height="12" rx="6" fill="#1e293b" />
        <rect
          x="702"
          y="147"
          width={Math.min(180, (npuEffBar / 196) * 180)}
          height="12"
          rx="6"
          fill="#10b981"
          style={{ transition: 'width 0.45s ease-out' }}
        />

        {/* GPU EFF track */}
        <text x="678" y="175" fill="#fbbf24" fontSize="8.4" fontWeight="700" fontFamily="monospace">GPU</text>
        <rect x="702" y="166" width="180" height="12" rx="6" fill="#1e293b" />
        <rect
          x="702"
          y="166"
          width={Math.min(180, (gpuEffBar / 196) * 180)}
          height="12"
          rx="6"
          fill="#f59e0b"
          fillOpacity="0.82"
          style={{ transition: 'width 0.45s ease-out' }}
        />

        {/* Bottom Telemetry Box */}
        <rect x="668" y="198" width="224" height="39" rx="8" fill="#0f172a" stroke="#334155" strokeWidth="1" />
        <text x="724" y="214" textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontWeight="700" fontFamily="monospace">
          {sim.tpotMs.toFixed(1)} ms
        </text>
        <text x="724" y="229" textAnchor="middle" fill="#64748b" fontSize="8.2">
          NPU TPOT
        </text>
        <line x1="780" y1="205" x2="780" y2="230" stroke="#334155" strokeWidth="1" />
        <text x="836" y="214" textAnchor="middle" fill="#fbbf24" fontSize="9.5" fontWeight="700" fontFamily="monospace">
          {competitor.tpotMs.toFixed(1)} ms
        </text>
        <text x="836" y="229" textAnchor="middle" fill="#64748b" fontSize="8.2">
          竞品 GPU
        </text>
      </svg>
    </HardwareStageFrame>
  );
}
