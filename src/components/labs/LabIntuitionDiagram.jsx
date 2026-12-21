import React from 'react';

const SVG_PROPS = {
  viewBox: '0 0 240 104',
  className: 'w-full h-auto block select-none',
  role: 'img',
};

const DIAGRAMS = {
  lab1: {
    label: 'KV Cache 书柜与 MLA 14 倍瘦身示意图',
    render: () => (
      <svg {...SVG_PROPS} aria-label="KV Cache 书柜与 MLA 14 倍瘦身示意图">
        <defs>
          <linearGradient id="l1-hbm" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <marker id="l1-arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#10b981" />
          </marker>
        </defs>
        {/* Left Bookshelf: Overflowing MHA */}
        <rect x="14" y="14" width="66" height="72" rx="5" fill="url(#l1-hbm)" stroke="#475569" strokeWidth="1.2" />
        <text x="47" y="10" textAnchor="middle" fill="#94a3b8" fontSize="7.5" fontFamily="monospace">80GB 书柜</text>
        {/* Shelf dividers */}
        <line x1="16" y1="68" x2="78" y2="68" stroke="#334155" strokeWidth="1" />
        <line x1="16" y1="42" x2="78" y2="42" stroke="#334155" strokeWidth="1" />
        {/* Model Weights */}
        <rect x="19" y="71" width="56" height="12" rx="2" fill="#38bdf8" fillOpacity="0.85" />
        <text x="47" y="79.5" textAnchor="middle" fill="#082f49" fontSize="7" fontWeight="bold">权重 16G</text>
        {/* Thick KV memo overflowing */}
        <rect x="19" y="19" width="56" height="46" rx="2" fill="#f43f5e" fillOpacity="0.82" stroke="#fda4af" strokeWidth="0.8" />
        <line x1="23" y1="27" x2="71" y2="27" stroke="#ffe4e6" strokeWidth="1" strokeOpacity="0.6" />
        <line x1="23" y1="35" x2="71" y2="35" stroke="#ffe4e6" strokeWidth="1" strokeOpacity="0.6" />
        <line x1="23" y1="43" x2="71" y2="43" stroke="#ffe4e6" strokeWidth="1" strokeOpacity="0.6" />
        <line x1="23" y1="51" x2="71" y2="51" stroke="#ffe4e6" strokeWidth="1" strokeOpacity="0.6" />
        <text x="47" y="38" textAnchor="middle" fill="#ffffff" fontSize="7.5" fontWeight="bold">KV 备忘录</text>
        <text x="47" y="49" textAnchor="middle" fill="#ffe4e6" fontSize="6.8">爆满 OOM!</text>
        {/* Burst marks */}
        <path d="M12 18 L8 13 M82 18 L86 13" stroke="#fb7185" strokeWidth="1.2" strokeLinecap="round" />

        {/* Middle Arrow */}
        <path d="M88 50 Q120 30 150 52" fill="none" stroke="#10b981" strokeWidth="2.2" markerEnd="url(#l1-arr)" />
        <rect x="93" y="21" width="54" height="15" rx="7.5" fill="#064e3b" stroke="#10b981" strokeWidth="1" />
        <text x="120" y="31" textAnchor="middle" fill="#6ee7b7" fontSize="7.2" fontWeight="bold">MLA 14×瘦身</text>
        <text x="120" y="65" textAnchor="middle" fill="#94a3b8" fontSize="6.5">搬书压力骤降</text>

        {/* Right Bookshelf: Slim MLA */}
        <rect x="158" y="14" width="66" height="72" rx="5" fill="url(#l1-hbm)" stroke="#10b981" strokeWidth="1.2" strokeOpacity="0.8" />
        <text x="191" y="10" textAnchor="middle" fill="#6ee7b7" fontSize="7.5" fontFamily="monospace">轻松装下</text>
        <line x1="160" y1="68" x2="222" y2="68" stroke="#334155" strokeWidth="1" />
        <rect x="163" y="71" width="56" height="12" rx="2" fill="#38bdf8" fillOpacity="0.85" />
        <text x="191" y="79.5" textAnchor="middle" fill="#082f49" fontSize="7" fontWeight="bold">权重 16G</text>
        {/* Slim KV */}
        <rect x="163" y="55" width="56" height="10" rx="2" fill="#10b981" />
        <text x="191" y="62.2" textAnchor="middle" fill="#022c22" fontSize="6.6" fontWeight="bold">超薄 KV</text>
        {/* Empty headroom */}
        <rect x="164" y="20" width="54" height="31" rx="2" fill="none" stroke="#34d399" strokeWidth="0.9" strokeDasharray="3 2" strokeOpacity="0.55" />
        <text x="191" y="38" textAnchor="middle" fill="#6ee7b7" fontSize="7">大把空余</text>

        <text x="120" y="97" textAnchor="middle" fill="#94a3b8" fontSize="7.5">厚重备忘录 → 压缩潜向量 · 省显存提吞吐</text>
      </svg>
    ),
  },

  lab2: {
    label: 'GPU 32 人军训方阵与 TPU 4×4 脉动阵列示意图',
    render: () => (
      <svg {...SVG_PROPS} aria-label="GPU 32 人军训方阵与 TPU 4×4 脉动阵列示意图">
        <defs>
          <marker id="l2-arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#38bdf8" />
          </marker>
        </defs>
        {/* Left: GPU 32-thread Warp (4 rows x 8 cols) */}
        <rect x="8" y="16" width="106" height="68" rx="6" fill="#0f172a" stroke="#334155" strokeWidth="1" />
        <text x="61" y="12" textAnchor="middle" fill="#6ee7b7" fontSize="7.5" fontWeight="bold">GPU 32人军训方阵</text>
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3, 4, 5, 6, 7].map((c) => {
            const active = r < 2;
            return (
              <circle
                key={`${r}-${c}`}
                cx={20 + c * 11.7}
                cy={28 + r * 11.5}
                r={3.5}
                fill={active ? '#10b981' : '#334155'}
                stroke={active ? '#6ee7b7' : '#64748b'}
                strokeWidth="0.6"
              />
            );
          })
        )}
        <rect x="16" y="70" width="42" height="10" rx="2" fill="#064e3b" />
        <text x="37" y="77.2" textAnchor="middle" fill="#6ee7b7" fontSize="6.4" fontWeight="bold">前半齐步走</text>
        <rect x="64" y="70" width="42" height="10" rx="2" fill="#3f1d2e" />
        <text x="85" y="77.2" textAnchor="middle" fill="#fda4af" fontSize="6.4" fontWeight="bold">后半罚站!</text>

        {/* Center divider */}
        <line x1="120" y1="20" x2="120" y2="82" stroke="#334155" strokeDasharray="3 2" strokeWidth="1" />

        {/* Right: TPU 4x4 Systolic Array */}
        <rect x="128" y="16" width="104" height="68" rx="6" fill="#0f172a" stroke="#334155" strokeWidth="1" />
        <text x="180" y="12" textAnchor="middle" fill="#38bdf8" fontSize="7.5" fontWeight="bold">TPU 4×4 脉动波前</text>
        {/* Wave arrows */}
        <line x1="133" y1="31" x2="147" y2="31" stroke="#38bdf8" strokeWidth="1.2" markerEnd="url(#l2-arr)" />
        <line x1="133" y1="44" x2="147" y2="44" stroke="#38bdf8" strokeWidth="1.2" markerEnd="url(#l2-arr)" />
        <line x1="133" y1="57" x2="147" y2="57" stroke="#38bdf8" strokeWidth="1.2" markerEnd="url(#l2-arr)" />
        {/* 4x4 Grid */}
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3].map((c) => {
            const diag = r + c;
            const fill =
              diag === 2
                ? '#10b981'
                : diag === 3
                  ? '#38bdf8'
                  : diag === 4
                    ? '#f59e0b'
                    : '#1e293b';
            const stroke = diag >= 2 && diag <= 4 ? '#f8fafc' : '#475569';
            return (
              <rect
                key={`t-${r}-${c}`}
                x={152 + c * 15}
                y={23 + r * 12.5}
                width="11"
                height="9.5"
                rx="2"
                fill={fill}
                fillOpacity={diag >= 2 && diag <= 4 ? 0.92 : 1}
                stroke={stroke}
                strokeWidth="0.6"
              />
            );
          })
        )}
        <text x="182" y="79" textAnchor="middle" fill="#7dd3fc" fontSize="6.5">数据接力 · 不折返</text>

        <text x="120" y="97" textAnchor="middle" fill="#94a3b8" fontSize="7.5">分支发散减半算力 vs 脉动阵列接力流</text>
      </svg>
    ),
  },

  lab3: {
    label: 'FP32 FP16 FP8 乘法器面积平方级缩小对比',
    render: () => (
      <svg {...SVG_PROPS} aria-label="FP32 FP16 FP8 乘法器面积平方级缩小对比">
        <defs>
          <marker id="l3-arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#10b981" />
          </marker>
        </defs>
        {/* FP32 */}
        <rect x="20" y="20" width="54" height="54" rx="5" fill="#f43f5e" fillOpacity="0.22" stroke="#fb7185" strokeWidth="1.4" />
        <text x="47" y="45" textAnchor="middle" fill="#fecdd3" fontSize="9.5" fontWeight="bold" fontFamily="monospace">FP32</text>
        <text x="47" y="57" textAnchor="middle" fill="#fda4af" fontSize="6.8" fontFamily="monospace">24b 尾数</text>
        <text x="47" y="84" textAnchor="middle" fill="#fda4af" fontSize="7.2" fontWeight="bold">面积 100%</text>

        {/* Arrow 1 */}
        <line x1="80" y1="47" x2="102" y2="47" stroke="#10b981" strokeWidth="1.8" markerEnd="url(#l3-arr)" />
        <text x="91" y="41" textAnchor="middle" fill="#6ee7b7" fontSize="6.6" fontFamily="monospace">÷4</text>

        {/* FP16 */}
        <rect x="110" y="34" width="32" height="32" rx="4" fill="#38bdf8" fillOpacity="0.28" stroke="#38bdf8" strokeWidth="1.4" />
        <text x="126" y="49" textAnchor="middle" fill="#e0f2fe" fontSize="8" fontWeight="bold" fontFamily="monospace">FP16</text>
        <text x="126" y="58" textAnchor="middle" fill="#7dd3fc" fontSize="6" fontFamily="monospace">10b</text>
        <text x="126" y="84" textAnchor="middle" fill="#7dd3fc" fontSize="7.2" fontWeight="bold">面积 ~25%</text>

        {/* Arrow 2 */}
        <line x1="148" y1="50" x2="174" y2="50" stroke="#10b981" strokeWidth="1.8" markerEnd="url(#l3-arr)" />
        <text x="161" y="44" textAnchor="middle" fill="#6ee7b7" fontSize="6.6" fontFamily="monospace">÷3</text>

        {/* FP8 */}
        <rect x="184" y="41" width="18" height="18" rx="3" fill="#10b981" fillOpacity="0.45" stroke="#6ee7b7" strokeWidth="1.4" />
        <text x="193" y="35" textAnchor="middle" fill="#6ee7b7" fontSize="7.8" fontWeight="bold" fontFamily="monospace">FP8</text>
        <text x="215" y="53" textAnchor="middle" fill="#a7f3d0" fontSize="6.5" fontFamily="monospace">3b</text>
        <text x="193" y="84" textAnchor="middle" fill="#6ee7b7" fontSize="7.2" fontWeight="bold">面积 ~9%</text>

        {/* Top badge */}
        <rect x="44" y="4" width="152" height="13" rx="6.5" fill="#0f172a" stroke="#334155" strokeWidth="0.9" />
        <text x="120" y="12.8" textAnchor="middle" fill="#cbd5e1" fontSize="6.8">乘法器面积 ≈ 尾数位宽²（平方级缩小）</text>

        <text x="120" y="97" textAnchor="middle" fill="#94a3b8" fontSize="7.5">小数点位宽砍半 → 芯片面积与电费暴降</text>
      </svg>
    ),
  },

  lab4: {
    label: 'Roofline 屋顶线左斜坡搬运墙与右平顶算力顶',
    render: () => (
      <svg {...SVG_PROPS} aria-label="Roofline 屋顶线左斜坡搬运墙与右平顶算力顶">
        <defs>
          <marker id="l4-arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#f8fafc" />
          </marker>
        </defs>
        {/* Grid & Axes */}
        <line x1="26" y1="80" x2="224" y2="80" stroke="#475569" strokeWidth="1.2" />
        <line x1="26" y1="80" x2="26" y2="12" stroke="#475569" strokeWidth="1.2" />
        <text x="16" y="18" textAnchor="middle" fill="#94a3b8" fontSize="6.5">速度</text>
        <text x="206" y="88" textAnchor="middle" fill="#94a3b8" fontSize="6.5">算术强度 →</text>

        {/* Ridge point vertical guide */}
        <line x1="120" y1="24" x2="120" y2="80" stroke="#64748b" strokeWidth="0.9" strokeDasharray="3 2" />
        <text x="120" y="88" textAnchor="middle" fill="#cbd5e1" fontSize="6.4" fontFamily="monospace">脊点</text>

        {/* Roofline shading */}
        <polygon points="28,79 120,24 220,24 220,79" fill="#38bdf8" fillOpacity="0.06" />
        {/* Left Slope (Memory Bound) */}
        <line x1="28" y1="79" x2="120" y2="24" stroke="#f59e0b" strokeWidth="2.6" strokeLinecap="round" />
        <text x="59" y="39" textAnchor="middle" fill="#fcd34d" fontSize="7.4" fontWeight="bold">左斜坡: 搬运墙</text>
        <text x="54" y="49" textAnchor="middle" fill="#fde68a" fontSize="6.2">货车运料慢</text>

        {/* Right Flat Top (Compute Bound) */}
        <line x1="120" y1="24" x2="220" y2="24" stroke="#38bdf8" strokeWidth="2.6" strokeLinecap="round" />
        <text x="172" y="18" textAnchor="middle" fill="#7dd3fc" fontSize="7.4" fontWeight="bold">右平顶: 算力顶</text>

        {/* Climbing curved arrow */}
        <path d="M58 63 Q84 56 108 33" fill="none" stroke="#f8fafc" strokeWidth="1.4" strokeDasharray="3 2" markerEnd="url(#l4-arr)" />
        <path d="M116 29 Q142 36 168 27" fill="none" stroke="#f8fafc" strokeWidth="1.4" strokeDasharray="3 2" markerEnd="url(#l4-arr)" />
        <rect x="73" y="56" width="38" height="12" rx="6" fill="#0f172a" stroke="#f43f5e" strokeWidth="0.9" />
        <text x="92" y="64.5" textAnchor="middle" fill="#fda4af" fontSize="6.3" fontWeight="bold">Batch↑</text>

        {/* Dots */}
        <circle cx="52" cy="64.5" r="4.5" fill="#f43f5e" stroke="#ffe4e6" strokeWidth="1.1" />
        <text x="52" y="75.5" textAnchor="middle" fill="#fda4af" fontSize="6.2">Decode</text>
        <circle cx="176" cy="24" r="4.5" fill="#10b981" stroke="#d1fae5" strokeWidth="1.1" />
        <text x="176" y="38" textAnchor="middle" fill="#6ee7b7" fontSize="6.4" fontWeight="bold">Prefill</text>

        <text x="120" y="98" textAnchor="middle" fill="#94a3b8" fontSize="7.5">搞清撞哪面墙，优化才不花冤枉钱</text>
      </svg>
    ),
  },

  lab5: {
    label: '连续长桌红色碎片浪费 vs vLLM 便利贴严丝合缝',
    render: () => (
      <svg {...SVG_PROPS} aria-label="连续长桌红色碎片浪费 vs vLLM 便利贴严丝合缝">
        <defs>
          <marker id="l5-arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#10b981" />
          </marker>
        </defs>
        {/* Left: Contiguous table with waste */}
        <rect x="10" y="16" width="96" height="68" rx="6" fill="#0f172a" stroke="#f43f5e" strokeWidth="1" strokeOpacity="0.7" />
        <text x="58" y="11.5" textAnchor="middle" fill="#fda4af" fontSize="7.4" fontWeight="bold">连续长桌 (碎片浪费)</text>
        {/* Row 1 */}
        <rect x="16" y="23" width="38" height="16" rx="2.5" fill="#38bdf8" />
        <text x="35" y="33.5" textAnchor="middle" fill="#082f49" fontSize="6.5" fontWeight="bold">A</text>
        <rect x="56" y="23" width="44" height="16" rx="2.5" fill="#f43f5e" fillOpacity="0.22" stroke="#fb7185" strokeWidth="0.9" strokeDasharray="3 2" />
        <text x="78" y="33.5" textAnchor="middle" fill="#fda4af" fontSize="6.2">浪费空座</text>
        {/* Row 2 */}
        <rect x="16" y="43" width="28" height="16" rx="2.5" fill="#a78bfa" />
        <text x="30" y="53.5" textAnchor="middle" fill="#2e1065" fontSize="6.5" fontWeight="bold">B</text>
        <rect x="46" y="43" width="54" height="16" rx="2.5" fill="#f43f5e" fillOpacity="0.22" stroke="#fb7185" strokeWidth="0.9" strokeDasharray="3 2" />
        <text x="73" y="53.5" textAnchor="middle" fill="#fda4af" fontSize="6.2">碎片塞不下!</text>
        {/* Row 3 */}
        <rect x="16" y="63" width="84" height="14" rx="2.5" fill="#3f1d2e" stroke="#fb7185" strokeWidth="0.8" />
        <text x="58" y="72.5" textAnchor="middle" fill="#fecdd3" fontSize="6.4" fontWeight="bold">C 被拒 → 提前 OOM</text>

        {/* Center arrow */}
        <line x1="110" y1="50" x2="128" y2="50" stroke="#10b981" strokeWidth="2" markerEnd="url(#l5-arr)" />

        {/* Right: PagedAttention Sticky Notes */}
        <rect x="134" y="16" width="96" height="68" rx="6" fill="#0f172a" stroke="#10b981" strokeWidth="1" strokeOpacity="0.85" />
        <text x="182" y="11.5" textAnchor="middle" fill="#6ee7b7" fontSize="7.4" fontWeight="bold">vLLM 便利贴 (分页)</text>
        {[
          ['A1', '#38bdf8', '#082f49'], ['B1', '#a78bfa', '#2e1065'], ['A2', '#38bdf8', '#082f49'], ['C1', '#10b981', '#022c22'],
          ['C2', '#10b981', '#022c22'], ['A3', '#38bdf8', '#082f49'], ['D1', '#f59e0b', '#451a03'], ['B2', '#a78bfa', '#2e1065'],
          ['D2', '#f59e0b', '#451a03'], ['C3', '#10b981', '#022c22'], ['D3', '#f59e0b', '#451a03'], ['空', '#1e293b', '#64748b'],
        ].map(([txt, bg, fg], idx) => {
          const r = Math.floor(idx / 4);
          const c = idx % 4;
          const x = 140 + c * 21.5;
          const y = 23 + r * 18.5;
          return (
            <g key={txt + idx}>
              <rect x={x} y={y} width="19" height="15.5" rx="2.5" fill={bg} stroke="#0f172a" strokeWidth="0.6" />
              <text x={x + 9.5} y={y + 10.2} textAnchor="middle" fill={fg} fontSize="6.4" fontWeight="bold" fontFamily="monospace">{txt}</text>
            </g>
          );
        })}

        <text x="120" y="97" textAnchor="middle" fill="#94a3b8" fontSize="7.5">有空位就贴 · 告别外部碎片 OOM</text>
      </svg>
    ),
  },

  lab6: {
    label: '16P 训练显存大条与 ZeRO 切分箭头示意图',
    render: () => (
      <svg {...SVG_PROPS} aria-label="16P 训练显存大条与 ZeRO 切分箭头示意图">
        <defs>
          <marker id="l6-arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#10b981" />
          </marker>
        </defs>
        {/* Label */}
        <text x="14" y="13" fill="#cbd5e1" fontSize="7.4" fontWeight="bold">单卡 16P 账单 (爆显存!)</text>
        {/* 16P Big Bar */}
        <rect x="14" y="18" width="26" height="22" rx="3" fill="#38bdf8" />
        <text x="27" y="31.5" textAnchor="middle" fill="#082f49" fontSize="6.8" fontWeight="bold">2P权</text>
        <rect x="42" y="18" width="26" height="22" rx="3" fill="#818cf8" />
        <text x="55" y="31.5" textAnchor="middle" fill="#1e1b4b" fontSize="6.8" fontWeight="bold">2P梯</text>
        <rect x="70" y="18" width="154" height="22" rx="3" fill="#f43f5e" stroke="#fda4af" strokeWidth="0.9" />
        <text x="147" y="31.5" textAnchor="middle" fill="#fff" fontSize="7.6" fontWeight="bold">12P 优化器巨人 (占 75%!)</text>

        {/* 80GB Cap Line */}
        <line x1="128" y1="12" x2="128" y2="85" stroke="#10b981" strokeWidth="1.3" strokeDasharray="3 2" />
        <rect x="131" y="4" width="46" height="11" rx="3" fill="#064e3b" />
        <text x="154" y="11.8" textAnchor="middle" fill="#6ee7b7" fontSize="6.2" fontFamily="monospace">80GB 红线</text>

        {/* ZeRO Split Arrows */}
        <path d="M100 42 L38 56" fill="none" stroke="#10b981" strokeWidth="1.4" markerEnd="url(#l6-arr)" />
        <path d="M115 42 L91 56" fill="none" stroke="#10b981" strokeWidth="1.4" markerEnd="url(#l6-arr)" />
        <path d="M140 42 L144 56" fill="none" stroke="#10b981" strokeWidth="1.4" markerEnd="url(#l6-arr)" />
        <path d="M165 42 L197 56" fill="none" stroke="#10b981" strokeWidth="1.4" markerEnd="url(#l6-arr)" />
        <rect x="83" y="43" width="74" height="11" rx="5.5" fill="#0f172a" stroke="#10b981" strokeWidth="0.8" />
        <text x="120" y="50.8" textAnchor="middle" fill="#6ee7b7" fontSize="6.4" fontWeight="bold">ZeRO-1/2/3 切分</text>

        {/* 4 small GPU bars */}
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <rect x={16 + i * 53} y={60} width="46" height="19" rx="3" fill="#0f172a" stroke="#10b981" strokeWidth="1" />
            <rect x={19 + i * 53} y={63} width="8" height="13" rx="1.5" fill="#38bdf8" />
            <rect x={28 + i * 53} y={63} width="8" height="13" rx="1.5" fill="#818cf8" />
            <rect x={37 + i * 53} y={63} width="22" height="13" rx="1.5" fill="#10b981" />
            <text x={39 + i * 53} y={86.5} textAnchor="middle" fill="#6ee7b7" fontSize="6" fontFamily="monospace">GPU {i}</text>
          </g>
        ))}

        <text x="120" y="98" textAnchor="middle" fill="#94a3b8" fontSize="7.5">拆掉 12P 大沙发 → 多卡平摊压回 80G 内</text>
      </svg>
    ),
  },

  lab7: {
    label: 'Nsight 时间轴气泡到 CUDA Graph 气泡闭合对比',
    render: () => (
      <svg {...SVG_PROPS} aria-label="Nsight 时间轴气泡到 CUDA Graph 气泡闭合对比">
        <defs>
          <marker id="l7-arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#10b981" />
          </marker>
        </defs>
        {/* Top Lane: Eager with bubbles */}
        <text x="14" y="15" fill="#fda4af" fontSize="7.2" fontWeight="bold">关闭图优化 (红色空等气泡)</text>
        <rect x="14" y="20" width="212" height="20" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="1" />
        {[18, 62, 108, 152, 196].map((x, idx) => (
          <g key={x}>
            <rect x={x} y={24} width={idx === 2 ? 18 : 16} height="12" rx="2" fill="#10b981" />
            {idx < 4 && (
              <rect x={x + (idx === 2 ? 20 : 18)} y={24} width={22} height="12" rx="2" fill="#f43f5e" fillOpacity="0.28" stroke="#fb7185" strokeWidth="0.7" strokeDasharray="2 1.5" />
            )}
          </g>
        ))}
        <text x="48" y="32.2" textAnchor="middle" fill="#fda4af" fontSize="5.4">气泡</text>
        <text x="93" y="32.2" textAnchor="middle" fill="#fda4af" fontSize="5.4">气泡</text>
        <text x="139" y="32.2" textAnchor="middle" fill="#fda4af" fontSize="5.4">气泡</text>
        <text x="183" y="32.2" textAnchor="middle" fill="#fda4af" fontSize="5.4">气泡</text>

        {/* Arrow down */}
        <line x1="120" y1="42" x2="120" y2="55" stroke="#10b981" strokeWidth="1.8" markerEnd="url(#l7-arr)" />
        <rect x="128" y="42.5" width="76" height="12" rx="6" fill="#064e3b" stroke="#10b981" strokeWidth="0.8" />
        <text x="166" y="50.8" textAnchor="middle" fill="#6ee7b7" fontSize="6.4" fontWeight="bold">开启 CUDA Graph</text>

        {/* Bottom Lane: Packed CUDA Graph */}
        <text x="14" y="61" fill="#6ee7b7" fontSize="7.2" fontWeight="bold">气泡闭合 · 紧贴连跑</text>
        <rect x="14" y="65" width="212" height="20" rx="4" fill="#0f172a" stroke="#10b981" strokeWidth="1" />
        <rect x="18" y="69" width="8" height="12" rx="2" fill="#38bdf8" />
        {[28, 46, 64, 84, 102].map((x, idx) => (
          <rect key={x} x={x} y={69} width={idx === 2 ? 18 : 16} height="12" rx="2" fill="#10b981" stroke="#6ee7b7" strokeWidth="0.5" />
        ))}
        <rect x="126" y="69" width="94" height="12" rx="2" fill="#064e3b" stroke="#10b981" strokeWidth="0.8" strokeDasharray="3 2" />
        <text x="173" y="77.2" textAnchor="middle" fill="#6ee7b7" fontSize="6.4" fontWeight="bold">省下 50%+ 空等时间!</text>

        <text x="120" y="97" textAnchor="middle" fill="#94a3b8" fontSize="7.5">别被 99% 利用率骗了 · 拉开时间轴抓气泡</text>
      </svg>
    ),
  },

  lab8: {
    label: '自研 NPU 消除 CPU 回退绕路变成绿色全图下沉高速路',
    render: () => (
      <svg {...SVG_PROPS} aria-label="自研 NPU 消除 CPU 回退绕路变成绿色全图下沉高速路">
        <defs>
          <marker id="l8-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#fb7185" />
          </marker>
          <marker id="l8-grn" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#10b981" />
          </marker>
        </defs>
        {/* Top CPU Fallback detour */}
        <rect x="86" y="8" width="68" height="18" rx="4" fill="#3f1d2e" stroke="#fb7185" strokeWidth="1" />
        <text x="120" y="19.5" textAnchor="middle" fill="#fecdd3" fontSize="7" fontWeight="bold">CPU 翻译官</text>
        <path d="M40 42 C48 22 65 17 83 17" fill="none" stroke="#fb7185" strokeWidth="1.5" strokeDasharray="3 2" markerEnd="url(#l8-red)" />
        <path d="M156 17 C175 17 192 22 198 40" fill="none" stroke="#fb7185" strokeWidth="1.5" strokeDasharray="3 2" markerEnd="url(#l8-red)" />
        <text x="120" y="36" textAnchor="middle" fill="#fda4af" fontSize="6.4">✕ 算子回退绕路 (速度腰斩)</text>

        {/* Left & Right NPU Blocks */}
        <rect x="12" y="45" width="44" height="34" rx="5" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.2" />
        <text x="34" y="61" textAnchor="middle" fill="#7dd3fc" fontSize="7.4" fontWeight="bold">NPU</text>
        <text x="34" y="71" textAnchor="middle" fill="#94a3b8" fontSize="6">算子A</text>

        <rect x="184" y="45" width="44" height="34" rx="5" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.2" />
        <text x="206" y="61" textAnchor="middle" fill="#7dd3fc" fontSize="7.4" fontWeight="bold">NPU</text>
        <text x="206" y="71" textAnchor="middle" fill="#94a3b8" fontSize="6">算子B</text>

        {/* Direct Green Highway */}
        <rect x="60" y="54" width="120" height="16" rx="8" fill="#064e3b" stroke="#10b981" strokeWidth="1.2" />
        <line x1="62" y1="62" x2="176" y2="62" stroke="#10b981" strokeWidth="2.2" markerEnd="url(#l8-grn)" />
        <rect x="78" y="46" width="84" height="12" rx="6" fill="#0f172a" stroke="#10b981" strokeWidth="0.8" />
        <text x="120" y="54.2" textAnchor="middle" fill="#6ee7b7" fontSize="6.5" fontWeight="bold">✓ 全图下沉直通高速路</text>
        <text x="120" y="81" textAnchor="middle" fill="#a7f3d0" fontSize="6.6">SRAM 双缓冲 + W4A16 → 反超竞品!</text>

        <text x="120" y="97" textAnchor="middle" fill="#94a3b8" fontSize="7.5">软件栈决定真速度 · 消除来回找翻译官</text>
      </svg>
    ),
  },

  lab9: {
    label: '电源限流阀 3D 堆叠热点与芯片温度计红线示意图',
    render: () => (
      <svg {...SVG_PROPS} aria-label="电源限流阀 3D 堆叠热点与芯片温度计红线示意图">
        <defs>
          <marker id="l9-arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#f59e0b" />
          </marker>
          <radialGradient id="l9-hot" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Left: PSU Power Valve */}
        <rect x="12" y="34" width="44" height="32" rx="6" fill="#451a03" stroke="#f59e0b" strokeWidth="1.2" />
        <circle cx="34" cy="24" r="7" fill="none" stroke="#fcd34d" strokeWidth="1.6" />
        <line x1="27" y1="24" x2="41" y2="24" stroke="#fcd34d" strokeWidth="1.6" />
        <line x1="34" y1="24" x2="34" y2="34" stroke="#fcd34d" strokeWidth="1.6" />
        <text x="34" y="48" textAnchor="middle" fill="#fde68a" fontSize="7.2" fontWeight="bold">PSU</text>
        <text x="34" y="59" textAnchor="middle" fill="#fcd34d" fontSize="6.4">限流阀</text>
        <line x1="56" y1="50" x2="77" y2="50" stroke="#f59e0b" strokeWidth="2.2" markerEnd="url(#l9-arr)" />

        {/* Center: 3D Vertical Stacked Die + Hotspot */}
        <text x="118" y="13" textAnchor="middle" fill="#cbd5e1" fontSize="7.2" fontWeight="bold">3D 垂直堆叠热点</text>
        <polygon points="82,66 118,54 156,66 120,78" fill="#1e293b" stroke="#38bdf8" strokeWidth="1" />
        <polygon points="82,52 118,40 156,52 120,64" fill="#334155" stroke="#f59e0b" strokeWidth="1" />
        <polygon points="82,38 118,26 156,38 120,50" fill="#1e293b" stroke="#94a3b8" strokeWidth="1" />
        {/* Hotspot glow in middle sandwich layer */}
        <ellipse cx="119" cy="52" rx="18" ry="10" fill="url(#l9-hot)" />
        <circle cx="119" cy="52" r="3.5" fill="#fff1f2" />
        <text x="119" y="87" textAnchor="middle" fill="#fda4af" fontSize="6.2">夹心层易蓄热!</text>

        {/* Right: Thermometer with 85C / 105C lines */}
        <rect x="176" y="14" width="12" height="54" rx="6" fill="#0f172a" stroke="#64748b" strokeWidth="1.2" />
        <circle cx="182" cy="72" r="10" fill="#f43f5e" stroke="#fda4af" strokeWidth="1" />
        <rect x="179.5" y="25" width="5" height="44" rx="2.5" fill="#f43f5e" />
        {/* 85C line */}
        <line x1="172" y1="36" x2="195" y2="36" stroke="#f59e0b" strokeWidth="1.2" />
        <text x="198" y="38.5" fill="#fcd34d" fontSize="6.6" fontWeight="bold" fontFamily="monospace">85℃ 降频</text>
        {/* 105C line */}
        <line x1="172" y1="22" x2="195" y2="22" stroke="#fb7185" strokeWidth="1.3" />
        <text x="198" y="24.5" fill="#fda4af" fontSize="6.6" fontWeight="bold" fontFamily="monospace">105℃ 停机</text>

        <text x="120" y="98" textAnchor="middle" fill="#94a3b8" fontSize="7.5">供电是饭量 · 散热是汗腺 · 电压平方产热</text>
      </svg>
    ),
  },

  lab10: {
    label: '主流 AI 芯片算力带宽阶梯天梯与性价比拐点',
    render: () => (
      <svg {...SVG_PROPS} aria-label="主流 AI 芯片算力带宽阶梯天梯与性价比拐点">
        {/* Axes */}
        <line x1="20" y1="78" x2="222" y2="78" stroke="#475569" strokeWidth="1.2" />
        <line x1="20" y1="78" x2="20" y2="12" stroke="#475569" strokeWidth="1.2" />

        {/* Step bars */}
        {[
          { label: 'L4', x: 30, h: 16, fill: '#475569' },
          { label: '4090', x: 64, h: 28, fill: '#38bdf8' },
          { label: 'A100', x: 98, h: 36, fill: '#0ea5e9' },
          { label: 'H100', x: 132, h: 49, fill: '#10b981' },
          { label: 'B200', x: 166, h: 61, fill: '#f59e0b' },
        ].map((b) => (
          <g key={b.label}>
            <rect x={b.x} y={78 - b.h} width="24" height={b.h} rx="3" fill={b.fill} fillOpacity="0.88" />
            <text x={b.x + 12} y="86.5" textAnchor="middle" fill="#cbd5e1" fontSize="6.4" fontFamily="monospace">{b.label}</text>
          </g>
        ))}

        {/* Cost per 1M token curve */}
        <path d="M42 36 Q76 46 110 54 T144 58 Q166 56 196 30" fill="none" stroke="#a7f3d0" strokeWidth="1.6" strokeDasharray="3 2" />
        {/* Sweet spot marker */}
        <circle cx="144" cy="58" r="5.5" fill="#022c22" stroke="#6ee7b7" strokeWidth="1.6" />
        <circle cx="144" cy="58" r="2.2" fill="#6ee7b7" />
        <rect x="92" y="10" width="76" height="14" rx="7" fill="#064e3b" stroke="#10b981" strokeWidth="0.9" />
        <text x="130" y="19.5" textAnchor="middle" fill="#6ee7b7" fontSize="6.6" fontWeight="bold">★ 性价比拐点</text>
        <line x1="140" y1="24" x2="144" y2="51" stroke="#6ee7b7" strokeWidth="0.9" strokeDasharray="2 2" />

        <text x="206" y="22" textAnchor="middle" fill="#fcd34d" fontSize="6.2">算力/带宽</text>
        <text x="206" y="39" textAnchor="middle" fill="#a7f3d0" fontSize="6">$/1M Token</text>

        <text x="120" y="98" textAnchor="middle" fill="#94a3b8" fontSize="7.5">别只看纸面算力 · 算清百万 Token 真实成本</text>
      </svg>
    ),
  },

  lab11: {
    label: '长 Prompt 切块 Chunked Prefill 与 Decode 无缝混拼时间带',
    render: () => (
      <svg {...SVG_PROPS} aria-label="长 Prompt 切块 Chunked Prefill 与 Decode 无缝混拼时间带">
        {/* Top: Static batch blocking */}
        <text x="14" y="15" fill="#fda4af" fontSize="7.2" fontWeight="bold">传统整块: 长读题卡死吐字!</text>
        <rect x="14" y="20" width="212" height="18" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="1" />
        <rect x="18" y="23" width="142" height="12" rx="2.5" fill="#f59e0b" />
        <text x="89" y="31.5" textAnchor="middle" fill="#451a03" fontSize="6.6" fontWeight="bold">长 Prompt 独占 220ms</text>
        <rect x="163" y="23" width="58" height="12" rx="2.5" fill="#f43f5e" fillOpacity="0.3" stroke="#fb7185" strokeWidth="0.8" strokeDasharray="2 1.5" />
        <text x="192" y="31.5" textAnchor="middle" fill="#fda4af" fontSize="6">用户干等!</text>

        {/* Bottom: Chunked Prefill interleaved with Decode */}
        <text x="14" y="55" fill="#6ee7b7" fontSize="7.2" fontWeight="bold">Chunked 切块混拼: 丝滑不卡顿</text>
        <rect x="14" y="60" width="212" height="22" rx="4" fill="#0f172a" stroke="#10b981" strokeWidth="1" />
        {[
          { x: 18, w: 34, txt: '块1', bg: '#f59e0b', fg: '#451a03' },
          { x: 54, w: 18, txt: 'D', bg: '#10b981', fg: '#022c22' },
          { x: 74, w: 34, txt: '块2', bg: '#f59e0b', fg: '#451a03' },
          { x: 110, w: 18, txt: 'D', bg: '#10b981', fg: '#022c22' },
          { x: 130, w: 34, txt: '块3', bg: '#f59e0b', fg: '#451a03' },
          { x: 166, w: 18, txt: 'D', bg: '#10b981', fg: '#022c22' },
          { x: 186, w: 36, txt: '块4+D', bg: '#38bdf8', fg: '#082f49' },
        ].map((seg) => (
          <g key={seg.x}>
            <rect x={seg.x} y={64} width={seg.w} height="14" rx="2.5" fill={seg.bg} />
            <text x={seg.x + seg.w / 2} y="73.5" textAnchor="middle" fill={seg.fg} fontSize="6.4" fontWeight="bold" fontFamily="monospace">
              {seg.txt}
            </text>
          </g>
        ))}

        <text x="120" y="97" textAnchor="middle" fill="#94a3b8" fontSize="7.5">大菜切小块插空炒 · 老顾客不干等</text>
      </svg>
    ),
  },

  lab12: {
    label: '机内 NVLink 宽桥 vs 跨机窄走廊 18 倍通信堵车悬崖',
    render: () => (
      <svg {...SVG_PROPS} aria-label="机内 NVLink 宽桥 vs 跨机窄走廊 18 倍通信堵车悬崖">
        {/* Left: NVLink wide bridge */}
        <text x="60" y="13" textAnchor="middle" fill="#6ee7b7" fontSize="7.2" fontWeight="bold">机内 NVLink 宽桥</text>
        <rect x="10" y="28" width="26" height="44" rx="4" fill="#1e293b" stroke="#10b981" strokeWidth="1.2" />
        <text x="23" y="52.5" textAnchor="middle" fill="#6ee7b7" fontSize="6.8" fontWeight="bold">G0</text>
        <rect x="84" y="28" width="26" height="44" rx="4" fill="#1e293b" stroke="#10b981" strokeWidth="1.2" />
        <text x="97" y="52.5" textAnchor="middle" fill="#6ee7b7" fontSize="6.8" fontWeight="bold">G1</text>
        {/* Wide glowing highway */}
        <rect x="36" y="34" width="48" height="32" fill="#064e3b" />
        <line x1="36" y1="42" x2="84" y2="42" stroke="#10b981" strokeWidth="1.4" strokeDasharray="4 2" />
        <line x1="36" y1="50" x2="84" y2="50" stroke="#34d399" strokeWidth="1.8" />
        <line x1="36" y1="58" x2="84" y2="58" stroke="#10b981" strokeWidth="1.4" strokeDasharray="4 2" />
        <text x="60" y="81" textAnchor="middle" fill="#a7f3d0" fontSize="6.5" fontFamily="monospace">900 GB/s 畅通</text>

        {/* Center Cliff Badge */}
        <line x1="119" y1="29" x2="119" y2="82" stroke="#fb7185" strokeWidth="1.2" strokeDasharray="3 2" />
        <rect x="103" y="14" width="34" height="13" rx="6.5" fill="#4c0519" stroke="#fb7185" strokeWidth="0.9" />
        <text x="120" y="22.8" textAnchor="middle" fill="#fecdd3" fontSize="6.5" fontWeight="bold">18×悬崖</text>

        {/* Right: Cross-node narrow corridor traffic jam */}
        <text x="182" y="13" textAnchor="middle" fill="#fda4af" fontSize="7.2" fontWeight="bold">跨机窄走廊 (堵车)</text>
        <rect x="132" y="28" width="26" height="44" rx="4" fill="#1e293b" stroke="#fb7185" strokeWidth="1.2" />
        <text x="145" y="52.5" textAnchor="middle" fill="#fda4af" fontSize="6.5" fontWeight="bold">机1</text>
        <rect x="206" y="28" width="26" height="44" rx="4" fill="#1e293b" stroke="#fb7185" strokeWidth="1.2" />
        <text x="219" y="52.5" textAnchor="middle" fill="#fda4af" fontSize="6.5" fontWeight="bold">机2</text>
        {/* Bottleneck funnel */}
        <polygon points="158,34 176,47 188,47 206,34 206,66 188,53 176,53 158,66" fill="#4c0519" fillOpacity="0.65" stroke="#fb7185" strokeWidth="0.9" />
        {/* Jam dots */}
        <circle cx="163" cy="44" r="2.2" fill="#fda4af" />
        <circle cx="163" cy="50" r="2.2" fill="#fb7185" />
        <circle cx="163" cy="56" r="2.2" fill="#fda4af" />
        <circle cx="171" cy="50" r="2.2" fill="#f43f5e" />
        <circle cx="182" cy="50" r="2.2" fill="#fcd34d" />
        <text x="182" y="81" textAnchor="middle" fill="#fda4af" fontSize="6.5" fontFamily="monospace">50 GB/s 慢卡</text>

        <text x="120" y="97" textAnchor="middle" fill="#94a3b8" fontSize="7.5">加卡挤窄走廊 → 越加反而越慢</text>
      </svg>
    ),
  },

  lab13: {
    label: '芯片组装厂供电母线 双 Die 晶圆 旋转风扇与 Token 粒子流全景简图',
    render: () => (
      <svg {...SVG_PROPS} aria-label="芯片组装厂供电母线 双 Die 晶圆 旋转风扇与 Token 粒子流全景简图">
        <defs>
          <marker id="l13-arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto">
            <path d="M0 1 L9 5 L0 9 z" fill="#f59e0b" />
          </marker>
        </defs>
        {/* Outer PCB Frame */}
        <rect x="8" y="8" width="224" height="76" rx="8" fill="#07111f" stroke="#1e3a5f" strokeWidth="1.2" />

        {/* Left: Power Busbar */}
        <rect x="16" y="18" width="32" height="44" rx="5" fill="#451a03" stroke="#f59e0b" strokeWidth="1.2" />
        <text x="32" y="34" textAnchor="middle" fill="#fcd34d" fontSize="11">⚡</text>
        <text x="32" y="48" textAnchor="middle" fill="#fde68a" fontSize="6.2" fontWeight="bold">供电母线</text>
        <text x="32" y="56" textAnchor="middle" fill="#fcd34d" fontSize="5.8" fontFamily="monospace">PSU</text>
        <line x1="48" y1="36" x2="68" y2="36" stroke="#f59e0b" strokeWidth="1.8" markerEnd="url(#l13-arr)" />
        <line x1="48" y1="48" x2="68" y2="48" stroke="#f59e0b" strokeWidth="1.8" markerEnd="url(#l13-arr)" />

        {/* Center: Dual Die Wafer */}
        <rect x="70" y="17" width="100" height="45" rx="6" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
        <rect x="77" y="24" width="38" height="31" rx="4" fill="#082f49" stroke="#38bdf8" strokeWidth="1.1" />
        <text x="96" y="38.5" textAnchor="middle" fill="#7dd3fc" fontSize="7" fontWeight="bold" fontFamily="monospace">Die 0</text>
        <text x="96" y="48" textAnchor="middle" fill="#38bdf8" fontSize="5.6">算力核心</text>
        <rect x="125" y="24" width="38" height="31" rx="4" fill="#064e3b" stroke="#10b981" strokeWidth="1.1" />
        <text x="144" y="38.5" textAnchor="middle" fill="#6ee7b7" fontSize="7" fontWeight="bold" fontFamily="monospace">Die 1</text>
        <text x="144" y="48" textAnchor="middle" fill="#34d399" fontSize="5.6">算力核心</text>
        {/* Inter-die bridge */}
        <line x1="115" y1="36" x2="125" y2="36" stroke="#6ee7b7" strokeWidth="1.6" />
        <line x1="115" y1="43" x2="125" y2="43" stroke="#38bdf8" strokeWidth="1.6" />

        {/* Right: Cooling Fan */}
        <line x1="170" y1="40" x2="184" y2="40" stroke="#38bdf8" strokeWidth="1.2" strokeDasharray="2 1.5" />
        <circle cx="204" cy="40" r="18" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
        <g transform="translate(204,40)">
          <path d="M0 0 C5 -12 12 -6 0 0 M0 0 C12 5 6 12 0 0 M0 0 C-5 12 -12 6 0 0 M0 0 C-12 -5 -6 -12 0 0" fill="#38bdf8" fillOpacity="0.82" />
          <circle cx="0" cy="0" r="3" fill="#e0f2fe" />
        </g>
        <text x="204" y="65" textAnchor="middle" fill="#7dd3fc" fontSize="5.8" fontWeight="bold">散热风扇</text>

        {/* Bottom: Glowing Token Particle Stream */}
        <rect x="20" y="68" width="200" height="10" rx="5" fill="#022c22" stroke="#10b981" strokeWidth="0.8" strokeOpacity="0.8" />
        {[34, 58, 84, 110, 136, 162, 188].map((cx, idx) => (
          <circle
            key={cx}
            cx={cx}
            cy={73}
            r={idx % 2 === 0 ? 2.6 : 2}
            fill={idx % 3 === 0 ? '#38bdf8' : '#34d399'}
          />
        ))}
        <text x="120" y="97" textAnchor="middle" fill="#94a3b8" fontSize="7.5">供电 · 双 Die 晶圆 · 散热 · Token 全景流</text>
      </svg>
    ),
  },
};

export default function LabIntuitionDiagram({ labId = 'lab1' }) {
  const entry = DIAGRAMS[labId] || DIAGRAMS.lab1;
  return (
    <div
      className="rounded-xl bg-slate-950/95 border border-slate-800/80 p-2 shadow-inner overflow-hidden"
      title={entry.label}
    >
      {entry.render()}
    </div>
  );
}
