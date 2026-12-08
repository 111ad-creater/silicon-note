export const module3 = {
  id: 'module-3',
  number: '03',
  title: '模块三：数值表示与性能算账底座',
  perspectiveTag: '性能建模视角',
  shortDesc: '掌握性能工程师最值钱的“纸面算账能力”：看懂低精度量化与 Roofline 模型，5 分钟算出任意模型的物理极限。',
  accent: 'sky',
  lessons: [
    {
      id: '3.1',
      title: '3.1 计算机里的“小数”（IEEE 754 结构）',
      isCore: false,
      tier: 'fundamental',
      readTime: '10 分钟',
      tags: ['IEEE 754', 'FP32', '指数位', '尾数位'],
      goal: '拆解 Sign / Exponent / Mantissa（符号位、指数位与尾数位），用硬件乘法器面积与 ULP 精度公式彻底告别浮点数黑盒。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Exponent / Dynamic Range',
              brief: '指数位与动态范围：指数位宽 `E` 决定浮点数的数量级跨度（`±2^(2^(E-1))`）；位宽不足会在训练中触发梯度溢出（Overflow → `Inf`/`NaN`）或下溢（Underflow → `0`）。',
              refLessonId: '3.2',
            },
            {
              term: 'Mantissa / ULP (精度分辨率)',
              brief: '尾数位与末位精度单位（Unit in the Last Place）：尾数位宽 `M` 决定相邻两个可表示浮点数的间距，同时主导芯片乘法器的逻辑门面积（近似 ∝ `O(M²)`）。',
              refLessonId: '1.3',
            },
            {
              term: 'Subnormal (非规格化数)',
              brief: '指数位全为 0 时的渐进下溢（Gradual Underflow）机制，取消隐含前导 1，用牺牲精度换取更接近 0 的极小梯度表达，避免权重更新突然归零。',
              refLessonId: '6.2',
            },
            {
              term: 'FMA Accumulator (乘加累加器)',
              brief: 'Tensor Core 在执行低精度矩阵乘（如 FP16/FP8）时，内部通常采用更高精度的 FP32 Accumulator 做连续累加，防止长向量内积产生大数吃小数（Catastrophic Cancellation）。',
              refLessonId: '1.3',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '计算机里不存在真正连续的实数轴，工业界统一采用 **IEEE 754** 科学计数法标准把有限比特切成三段：**1-bit Sign（符号位 S）** 决定正负方向，**Exponent（指数位 E，配合偏移量 Bias）** 决定数值上下限跨度（Dynamic Range），**Mantissa / Significand（尾数位 M，规格化数自带隐含前导 `1.`）** 决定小数刻度精细度（Precision），其数学编码为 `(-1)^S × (1.Mantissa)_2 × 2^(E - Bias)`。浮点数不是均匀分布的——数值越靠近 0，刻度越密集；数值越大，相邻两个数之间的台阶（ULP）越宽，一旦超出指数上限就会 **Overflow（上溢成 `Inf`/`NaN`）**，低于下限则 **Underflow（下溢归零）**。',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: 'FP32（Single Precision, 1/8/23, Bias=127）：',
              body: '8 位指数提供约 `10^±38` 的超大动态范围，23 位尾数提供约 7 位十进制有效数字（Machine Epsilon `ε = 2^-23 ≈ 1.19e-7`）。它是科学计算与大模型 Master Weights（主权重）/ Accumulator（累加器）的黄金底座，但单元素占 4 Bytes，直接拿它搬运和计算太吃 HBM 带宽与硅片面积。',
            },
            {
              lead: 'Dynamic Range vs Precision 的生死权衡：',
              body: '当总位宽锁死在 16 bit 时，必须在“量程”和“刻度”间做取舍：传统 **FP16 (1/5/10, Bias=15)** 刻度细（10-bit 尾数），但最大数仅 `65504`、最小规格化数仅 `6.10e-5`，大模型反向传播的梯度动辄跨越 `10^-8 ~ 10^6`，极易爆成 `NaN` 或下溢归零；相反神经网络对微小舍入噪声极其宽容，这直接催生了牺牲尾数换指数的 BF16。',
            },
            {
              lead: '硅片面积的平方级红利（`O(M²)` Multiplier Scaling）：',
              body: '在数字电路层面，指数相加只需要极小的 5–8 bit 加法器，但尾数相乘需要 `(M+1)×(M+1)` 的阵列乘法器（Wallace Tree / Booth Multiplier），其晶体管面积与动态功耗近似与尾数位宽的**平方**成正比！把尾数从 FP32 的 23 bit 砍到 FP16 的 10 bit 或 BF16 的 7 bit，单个乘法器面积骤降 **4× ~ 10×**，同一块 Die 面积下 Tensor Core 峰值吞吐得以成倍暴涨。',
            },
            {
              lead: '累加器位宽与大数吃小数（Swamping / Accumulation Drift）：',
              body: '在大模型隐藏维度 `d = 4096 ~ 8192` 的内积求和中，若用 FP16 累加，当累加和涨到 `2048` 以上时，FP16 的 ULP 台阶已放大到 `2.0`，此时所有小于 `1.0` 的微小乘积都会在四舍五入中彻底蒸发！因此现代 GPU Tensor Core 标配 **Mixed-Precision FMA（如 FP16/BF16/FP8 输入 → FP32 累加器）**，用极小代价守住数值底线。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '矩阵乘累加器精度（FP32 Accumulator vs FP16 Accumulator）选型决策卡',
          problem: '部分消费级或老旧芯片（以及某些低精度推理开关）宣称“启用 FP16 Accumulator 可再提速 2×”，线上大模型推理到底能不能开？',
          why: 'FP16 累加器在 `K ≥ 4096` 的大维度 GEMM 中会因大数吃小数和 `65504` 上限触发严重的精度漂移甚至输出乱码（`NaN`）；而 Hopper/Blackwell 数据中心卡的 FP32 Accumulator 往往已与输入吞吐匹配（或损失极小）。',
          fix: '训练、长上下文 Attention 累加以及所有 7B+ 模型的核心 GEMM，**默认强制开启 FP32 Accumulator**；仅在经过严格 PPL/MMLU 回归验证的短序列小模型或特定视觉卷积场景下，才评估 FP16 Accumulator。',
          tradeoffs: '保留 FP32 Accumulator 会增加片上寄存器（RF）或 TMEM 的累加器占用（每元素 4B vs 2B），在某些消费级 GeForce 显卡上峰值 TFLOPS 可能减半，但换来了全量程数值稳定性。',
          whenToUse: '任何大模型训练、FP8/INT4 量化推理的内部累加，以及长上下文在线 Softmax 归约。',
          whenNotToUse: '仅在边缘端固定量程、短内积（`K ≤ 512`）且经过 QAT 校准确认无溢出的专用轻量化模型中才考虑 FP16 累加。',
        },
        {
          type: 'code',
          title: 'Python 动手解剖 IEEE 754 比特结构、ULP 间隔与 FP16 溢出陷阱',
          filename: 'ieee754_lab.py',
          language: 'python',
          defaultExpanded: true,
          code: `import struct, numpy as np

def show_fp32_bits(x: float):
    bits = f"{struct.unpack('>I', struct.pack('>f', x))[0]:032b}"
    s, e, m = bits[0], bits[1:9], bits[9:]
    print(f"FP32 {x:>10} | S={s} E={e}({int(e,2)-127:+d}) M={m[:10]}...")

show_fp32_bits(1.0)     # S=0 E=01111111(+0) M=0000000000...
show_fp32_bits(-3.5)    # -1.75 * 2^1 -> S=1 E=10000000(+1) M=1100000000...

# 1. FP16 的 ULP 台阶暴涨与“大数吃小数”演示
big = np.float16(2048.0)
print("FP16 2048 + 0.5 =", np.float16(big + np.float16(0.5)))   # 仍是 2048.0! 0.5 直接蒸发
print("FP16 2048 的 ULP =", np.spacing(big))                  # ULP = 2.0
print("FP16 65504 + 32 =", np.float16(65504.0) + np.float16(32.0))  # Overflow -> inf!

# 2. 乘法器面积粗算: (M + 1)^2 比例
for name, m in [("FP32", 23), ("FP16", 10), ("BF16", 7), ("FP8-E4M3", 3)]:
    ratio = ((m + 1) ** 2) / (24 ** 2)
    print(f"{name:<9} | Mantissa={m:>2}b | 相对 FP32 乘法器面积 ≈ {ratio*100:5.1f}%")`,
        },
        {
          type: 'table',
          title: '核心对比表 · IEEE 754 核心组成部分与常见格式边界',
          headers: ['组成部分 / 格式', '比特结构（S / E / M）', '数值范围与 ULP 特征', '硬件开销与典型风险'],
          rows: [
            ['符号位（Sign, S）', '固定 1 bit', '决定正负号 `(-1)^S`', '单门电路几乎零开销'],
            ['指数位（Exponent, E）', '决定 `Bias = 2^(E-1) - 1`', '决定 Dynamic Range（上下限数量级）', '位宽过窄易引发梯度 **Overflow (`Inf`/`NaN`) / Underflow**'],
            ['尾数位（Mantissa, M）', '规格化含隐含前导 `1.`', '决定 Precision（分辨率 `ε = 2^-M`）', '阵列乘法器面积 ∝ `O(M²)`，是芯片算力/功耗大头'],
            ['FP32（Single）', '1 / 8 / 23（Bias=127）', '最大 `3.40e38`，最小规格化 `1.18e-38`', '4B/元素，带宽重；作 Master Weights 与 Accumulator'],
            ['FP16（Half）', '1 / 5 / 10（Bias=15）', '最大 `65504`，最小规格化 `6.10e-5`', '2B/元素，乘法器面积仅为 FP32 的 ~21%，但极易溢出'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角',
          content:
            '理解 **IEEE 754（Sign / Exponent / Mantissa）** 与 **Dynamic Range vs Precision（动态范围与精度权衡）** 是看懂所有 AI 低精度格式的钥匙。神经网络天生对轻微的舍入噪声不敏感（尾数可以很短），但极其害怕 **Overflow / Underflow（上下溢）** 导致梯度归零或变成 `NaN`（指数位不能太短），同时也离不开高精度的 FP32 Accumulator 守住大维度内积底线。\n核心工程表达：AI 数值格式设计的核心是平衡 Dynamic Range vs Precision，通过缩短 Mantissa 换取 `O(M²)` 硬件面积缩减，同时保留足够 Exponent 与 FP32 Accumulator 防止上下溢与累加漂移。',
        },
        {
          type: 'quiz',
          question:
            '思考题：为什么把数据从 FP32 降到 FP16，不仅显存占用减半，芯片的理论峰值算力往往能翻 4 倍甚至 8 倍？',
          answer:
            '显存占用和 HBM 搬运量减半只是 2× 线性收益（32 bit → 16 bit）；但硬件矩阵乘法器的组合逻辑门数量与尾数位宽 `(M+1)` 呈近似**平方关系**（FP32 为 `24²=576`，FP16 仅 `11²=121`，面积缩小近 5 倍），叠加更低的布线翻转功耗，使芯片在同等硅片面积与 TDP 功耗预算下，能在 Tensor Core 内堆叠多得多的乘加单元。',
        },
      ],
    },
    {
      id: '3.2',
      title: '3.2 AI 专用低精度家族（FP16 / BF16 / FP8 / FP4）',
      isCore: false,
      tier: 'established',
      readTime: '11 分钟',
      tags: ['BF16', 'FP8', 'MXFP4', '低精度计算'],
      goal: '吃透 BF16、FP8 (E4M3/E5M2) 与微缩放 MXFP4/NVFP4 的位宽设计、硬件吞吐翻倍规律与缩放粒度（Block Scaling）演进。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'BF16 (Brain Float 16)',
              brief: 'Google Brain 提出的 `1/8/7` 格式：直接截取 FP32 高 16 位，保留完整的 8-bit 指数（与 FP32 同量程 `10^±38`），几乎彻底淘汰繁琐的 FP16 Loss Scaling。',
              refLessonId: '3.1',
            },
            {
              term: 'FP8 (E4M3 / E5M2)',
              brief: 'Hopper 起硬件原生支持的双轨 8-bit 浮点：前向激活与权重用 **E4M3**（4 指数 3 尾数，最大 448，保精度），反向梯度用 **E5M2**（5 指数 2 尾数，最大 57344，防溢出）。',
              refLessonId: '6.2',
            },
            {
              term: 'Block Scaling / MXFP4',
              brief: '微缩放（Microscaling）格式：每 32 个（OCP **MXFP4**，共享 E8M0 指数）或每 16 个（Blackwell **NVFP4**，共享 FP8 E4M3 缩放因子）4-bit 数共用一把高清尺子，把 4-bit 推向无损推理边界。',
              refLessonId: '9.1',
            },
            {
              term: '2:4 Structured Sparsity',
              brief: '结构化稀疏：每连续 4 个权重中至少 2 个为 0，Tensor Core 硬件可跳过零值计算使纸面 TFLOPS 翻倍；评估芯片时务必分清 **Dense（稠密）** 与 **Sparse（稀疏）** 标称值。',
              refLessonId: '1.3',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: 'AI 芯片近十年的算力狂飙，一半靠晶体管制程与封装堆料，另一半全靠**“给小数点极限瘦身”**！从 32 bit 的 FP32，到 16 bit 的 FP16 与训练王者 **BF16**，再到 Hopper 普及的 8 bit **FP8 (E4M3 / E5M2)**，一直卷到 Blackwell 硬件原生支持的 4 bit **NVFP4 / MXFP4**——比特数每腰斩一次，不仅 **HBM 显存容量翻倍、搬运带宽减半**（直接拯救 Memory-Bound 推理），片上 Tensor Core 的稠密矩阵算力也几乎同步**翻倍**（直接拉高 Compute-Bound 屋顶）！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: 'BF16 终结 FP16 Loss Scaling 噩梦：',
              body: 'FP16（`1/5/10`）最大仅 `65504`，训练时必须配一套极其脆弱的 **Dynamic Loss Scaling**（先放大 Loss 防小梯度下溢，反向后再缩回，遇到 `Inf`/`NaN` 就丢弃这一步并减半缩放因子）。**BF16（`1/8/7`）** 与 FP32 共享完全相同的 8-bit 指数（Range ≈ `10^±38`），FP32 转 BF16 硬件上只需简单截断低 16 位并做就近偶数舍入（RNE），训练稳定性与 FP32 几乎一致，成为当今大模型训练与推理的绝对基线。',
            },
            {
              lead: 'FP8 双雄分工（E4M3 vs E5M2）与细粒度块缩放：',
              body: '8 比特一共只有 256 种编码，捉襟见肘，因此 NVIDIA/ARM/Intel 联合标准将其一分为二：**E4M3**（放弃 `Inf`，仅留一个 `NaN`，把最大可表示数挤到 `448`）用于对精度更敏感的前向激活（Activation）与权重（Weight）；**E5M2**（对齐 FP16 的 5-bit 指数，最大 `57344`）专门用于跨度极大的反向梯度（Gradient）。但 Per-Tensor 全局共享一个 Scale 仍容易被离群值打崩——**DeepSeek-V3** 率先在 FP8 训练中落地 **Tile-wise（激活 `1×128`）+ Block-wise（权重 `128×128`）** 细粒度缩放，用极低额外带宽实现了近乎无损的 FP8 原生训练！',
            },
            {
              lead: '微缩放格式（OCP MXFP4 vs Blackwell NVFP4）：',
              body: '4 比特仅 16 种状态（E2M1 仅有 `±{0, 0.5, 1, 1.5, 2, 3, 4, 6}`），裸用瞬间崩溃。微缩放（Microscaling）把缩放因子直接做进硬件 Tensor Core 指令里：**OCP MXFP4** 每 **32** 个 FP4 元素共享 1 个 8-bit 纯指数缩放因子（`E8M0`，平均每元素仅 4.25 bits）；**NVIDIA NVFP4** 更进一步，将块大小缩到 **16** 个元素并改用高精度 **FP8 (E4M3)** 缩放因子（平均 4.5 bits/元素）外加 Tensor 级二次 FP32 缩放，把 4-bit 量化误差大幅压低，同时让 B200 单卡 Dense FP4 算力飙到惊人的 ~4500 TFLOPS（Sparse 9000 TFLOPS）。',
            },
            {
              lead: '警惕厂商 Spec Sheet 的“算力魔术”：',
              body: '同一张 H100 SXM，FP32 Vector 算力仅 `67 TFLOPS`，TF32 `495 TFLOPS`，BF16/FP16 Dense `989 TFLOPS`，FP8 Dense `1979 TFLOPS`，而加上 2:4 稀疏的 FP8 Sparse 标称值高达 `3958 TFLOPS`——相差近 **60 倍**！由于绝大多数主流大模型尚未广泛采用 2:4 结构化稀疏，性能工程师算账一律只看 **Dense（稠密）算力**。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '大模型训练与推理精度格式选型决策卡',
          problem: '拿到 H100/H200/B200 或 A100/国产 NPU 集群，训练与推理分别该选 BF16、FP8 还是 MXFP4/NVFP4？',
          why: '低精度收益受限于两道硬墙：一是**芯片原生 Tensor Core 支持**（A100 无原生 FP8 计算单元），二是**缩放粒度与离群值敏感度**（过粗的 Scaling 会让模型智商断崖掉点）。',
          fix: '**训练**：A100/昇腾 910B 稳选 **BF16 混合精度（FP32 Master Weights）**；H100/B200 大规模预训练采用 **Block-Scaled FP8 (E4M3 前向 + E5M2 梯度)**。\n**推理**：A100 选 BF16 或 W4A16；H100/H200 优先 **FP8 (W8A8 + FP8 KV Cache)** 兼顾 Prefill 与 Decode；B200/B300 上线 **NVFP4** 压榨极限单卡吞吐。',
          tradeoffs: 'FP8/FP4 需要校准数据（Calibration）或动态在线缩放（Dynamic Per-Token/Block Scaling），会增加少量量化核（Quantize Kernel）开销；对数学推理、代码生成等高精度敏感任务，4-bit 仍需严格跑基准评测（Eval）验收。',
          whenToUse: '硬件原生具备 FP8/FP4 Tensor Core，且模型尺寸或并发流量受限于显存容量、HBM 带宽或计算吞吐时。',
          whenNotToUse: '老架构芯片（如 A100/V100）上强行跑 FP8 反而触发软件模拟或反量化开销；极小模型（<1B）在低精度下精度损失往往比大模型更剧烈。',
        },
        {
          type: 'code',
          title: '微缩放 Block Scaling（MXFP4 / FP8-128）物理体积与反量化算账',
          filename: 'microscaling_math.py',
          language: 'python',
          defaultExpanded: true,
          code: `import numpy as np

# 1. 算账：70B 模型在不同低精度下的真实权重显存（含 Block Scaling 元数据！）
params_B = 70.0
formats = [
    ("BF16",           16.0,   0.0,    "2.00 B/param (基线)"),
    ("FP8 (Block 128)", 8.0,   32/128, "8.25 bits (1 FP32 scale / 128 elems)"),
    ("OCP MXFP4",       4.0,   8/32,   "4.25 bits (1 E8M0 scale / 32 elems)"),
    ("NVFP4 (B200)",    4.0,   8/16,   "4.50 bits (1 FP8-E4M3 scale / 16 elems)"),
]
for name, elem_bits, scale_bits, note in formats:
    total_gb = params_B * (elem_bits + scale_bits) / 8.0
    print(f"{name:<16} | 权重总显存 = {total_gb:6.2f} GB | {note}")

# 2. 演示 NVFP4 (Block=16, FP4 E2M1) 如何靠局部缩放因子保护小数值
e2m1_grid = np.array([-6,-4,-3,-2,-1.5,-1,-0.5,0,0.5,1,1.5,2,3,4,6], dtype=np.float32)
block = np.random.normal(0, 0.08, size=16).astype(np.float32)  # 典型权重局部块
scale = np.max(np.abs(block)) / 6.0                            # 对齐到 E2M1 最大刻度 6.0
q = e2m1_grid[np.abs(block[:, None] / scale - e2m1_grid).argmin(axis=1)]
deq = q * scale
rel_err = np.linalg.norm(block - deq) / np.linalg.norm(block)
print(f"\\nNVFP4 16-elem Block 局部量化相对 L2 误差 = {rel_err*100:.2f}% (裸全局量化则会全归零!)")`,
        },
        {
          type: 'table',
          title: '核心对比表 · AI 数值精度家族全景规格（含 H100 / B200 稠密峰值）',
          headers: ['精度格式', '位宽（S/E/M）', '最大正数 / 缩放机制', 'H100 SXM 稠密峰值', 'B200 稠密峰值', '主流工程定位'],
          rows: [
            ['FP32', '1 / 8 / 23', '`3.40e38` / 无缩放', '67 TFLOPS', '~80 TFLOPS', 'Master Weights、累加器、科学计算'],
            ['TF32', '1 / 8 / 10', '`3.40e38`（19-bit Tensor）', '495 TFLOPS', '~1125 TFLOPS', 'PyTorch 透明加速 FP32 矩阵乘'],
            ['FP16', '1 / 5 / 10', '`65504` / 需 Loss Scaling', '989 TFLOPS', '~2250 TFLOPS', '经典推理格式、老架构训练'],
            ['BF16', '1 / 8 / 7', '`3.40e38` / 免 Loss Scaling', '989 TFLOPS', '~2250 TFLOPS', '当前大模型训练与推理绝对主力'],
            ['FP8 (E4M3 / E5M2)', '1/4/3 或 1/5/2', '`448` / `57344` + Tile/Block Scale', '1979 TFLOPS', '~4500 TFLOPS', 'H100/H200 高吞吐推理与前沿训练'],
            ['MXFP4 / NVFP4', '1 / 2 / 1 + Scale', '每 32/16 元素共享 E8M0/FP8 缩放', '不支持原生计算', '~9000 TFLOPS (FP4)', 'Blackwell 超大规模极致推理'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角',
          content:
            '看到厂商宣传“单卡 10,000 TFLOPS”时，性能工程师的第一反应必须是连环三问：**“这是 BF16、FP8 (E4M3/E5M2) 还是 MXFP4/NVFP4 精度下的？是 Dense（稠密）还是 2:4 Sparse（稀疏）？累加器是 FP32 还是低精度？”** 同样一块芯片，FP4 稀疏算力可以是 FP32 算力的上百倍；不绑定数值格式、Block Scaling 粒度与稀疏比谈算力，在系统建模中毫无意义。\n核心工程表达：硬件峰值算力评估必须显式绑定数值格式（BF16 / FP8 / MXFP4）及 Dense/Sparse 口径，低比特演进通过压缩字节宽度同步实现算力翻倍与 HBM 带宽减半。',
        },
        {
          type: 'quiz',
          question:
            '思考题：既然 FP16 的小数精度（10 位尾数）比 BF16（7 位尾数）更高，为什么现在大模型训练几乎一边倒地选 BF16？',
          answer:
            '大模型训练中不同网络层和不同训练阶段的梯度数值跨度极大（常横跨 `10^-8` 到 `10^5`）。FP16 只有 5 位指数，最大正数仅 `65504`，极易上溢成 `NaN` 或下溢归零，必须维护脆弱的 Dynamic Loss Scaling；而深度神经网络对 7 位尾数的轻微量化噪声具有天然鲁棒性，BF16 凭借与 FP32 一致的 8 位指数（`10^±38`）彻底解放了训练稳定性。',
        },
      ],
    },
    {
      id: '3.3',
      title: '3.3 量化直觉与算法（SmoothQuant / AWQ / GPTQ）',
      isCore: false,
      tier: 'established',
      readTime: '12 分钟',
      tags: ['量化', 'AWQ', 'GPTQ', 'SmoothQuant'],
      goal: '吃透 Activation Outliers（激活离群值）为何毁掉朴素量化，以及 AWQ、GPTQ、SmoothQuant 与原生 FP8 的数学机理和 Roofline 收益边界。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Activation Outliers (激活离群值)',
              brief: '当大模型参数超过 ~6.7B 时，激活张量中会涌现极少数（~0.1%）数值高达正常通道 20×~100× 的系统性超大通道，直接撑爆统一量化缩放区间。',
              refLessonId: '3.2',
            },
            {
              term: 'W4A16 (Weight-Only Quant)',
              brief: '仅权重量化：权重以 4-bit 存放在 HBM 中，计算前在寄存器/SRAM 中反量化（Dequantize）回 FP16 与激活相乘；专为 Memory-Bound 低并发 Decode 提速。',
              refLessonId: '3.4',
            },
            {
              term: 'W8A8 (SmoothQuant / FP8)',
              brief: '权重与激活双量化：同时把 W 和 A 压成 8-bit（INT8 或 FP8），直接喂给 8-bit Tensor Core 矩阵算，同时收获 **2× 显存带宽缩减 + 2× 计算算力翻倍**。',
              refLessonId: '3.2',
            },
            {
              term: 'PTQ vs QAT',
              brief: '训练后量化（Post-Training Quantization，几百条校准样本几分钟压完）vs 量化感知训练（Quantization-Aware Training，训练中插入伪量化节点，精度极高但算力昂贵）。',
              refLessonId: '6.1',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '量化（Quantization）本质上是用一把固定刻度的整数或低比特尺子，把连续的 BF16/FP16 权重或激活映射到更窄的格子里（例如对称量化 `q = round(x / s)`，其中 `s = max(|x|) / (2^(b-1) - 1)`）。它最大的拦路虎叫 **Activation Outliers（激活离群值）灾难**：想象你在给 1000 个身高 1.6m~1.8m 的普通人量身高，尺子只有 256 个刻度（INT8），本来精度绰绰有余；结果队伍里混进 2 个 100 米高的巨人，为了不爆表，尺子被迫拉长到 100 米，导致 99.8% 的普通人全被压扁进 `0` 和 `1` 两个刻度里——信息彻底坍塌！几乎所有现代大模型量化算法（**AWQ / GPTQ / SmoothQuant / SpinQuant**），本质上都是在和这 0.1% 的离群值斗智斗勇。',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: 'W4A16 双雄：GPTQ（二阶海森误差补偿）vs AWQ（激活感知显著通道保护）：',
              body: '二者都把权重压到 4-bit 存入 HBM（Group Size 通常为 128），运行时由 **Marlin** 等高性能 Kernel 在寄存器中边读边反量化（Dequantize-on-the-Fly）成 FP16 计算。**GPTQ** 基于近似二阶导数（Inverse Hessian `H^-1`），逐列量化权重时把当前列的舍入误差动态补偿到尚未量化的剩余列上；**AWQ（Activation-aware Weight Quantization）** 则洞察到——决定权重重要性的不是权重自己有多大，而是与它相乘的**激活值幅度**！只要把对应 Activation Outliers 的 1% 显著权重通道在量化前先乘上缩放系数 `s_j` 放大（同时把前一层输出除以 `s_j` 保持数学等价），就能在零混合精度开销下把 4-bit 精度损失降到极致，且不容易过拟合校准集。',
            },
            {
              lead: 'W8A8 SmoothQuant（把量化难度从激活“平滑搬家”到权重）：',
              body: '激活值存在通道级离群值，极难做 Per-Tensor/Per-Token INT8 量化；而权重分布却相对均匀好量化。**SmoothQuant** 引入对角迁移矩阵 `diag(s)` 做完全等价的线性变换：`Y = X·W = (X · diag(s)^-1) · (diag(s) · W)`，其中 `s_j = max(|X_j|)^α / max(|W_j|)^(1-α)`（通常取 `α = 0.5`）。它把激活里突出的“巨人通道”削平，把难度分摊给对应的权重通道，成功解锁 INT8 Tensor Core 的双倍算力！',
            },
            {
              lead: '原生 FP8 量化（W8A8 FP8）为何在 Hopper/Blackwell 上降维打击 INT8？',
              body: 'INT8 的 256 个刻度是**线性均匀分布**的，遇到离群值毫无招架之力；而 **FP8 (E4M3)** 自带 4-bit 指数，刻度呈**对数非均匀分布**——小数值附近极其密集，大数值区间自动放宽！配合 Per-Token/Tile 动态缩放，FP8 无需复杂的 SmoothQuant 离群值迁移就能做到几乎 **<0.2% 精度损失**，同时原生吃满 H100/B200 的 2× FP8 Tensor Core 与 2× 带宽红利（连带支持 **FP8 KV Cache** 把长上下文并发再翻倍）。',
            },
            {
              lead: '反量化开销与 Batch Size 临界点（为何 W4A16 大并发反而变慢？）：',
              body: '在缺乏原生 INT4 Tensor Core 的 GPU（如 A100/H100）上，W4A16 的反量化（位掩码解包 + 乘 Scale + 转 FP16）消耗大量 CUDA Core 指令。在 Batch 很小（Memory-Bound）时，权重搬运省下 75% 的时间远超反量化开销，提速高达 **2.5×~3.5×**；但当并发 Batch 超过 ~32–64（进入 Compute-Bound）时，FP16 Tensor Core 本身已经打满，额外的解包指令反而成了纯拖累，此时 W8A8 FP8 会全面反超 W4A16！',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '生产环境大模型量化路线选型决策卡',
          problem: '在线推理部署 70B/MoE 大模型，面对 AWQ (W4A16)、SmoothQuant (W8A8 INT8) 与原生 FP8 (W8A8)，该如何拍板？',
          why: '量化收益严格取决于“芯片架构是否支持原生低精度计算”以及“业务处于低并发 Decode（Memory-Bound）还是高并发/长输入 Prefill（Compute-Bound）”。',
          fix: '1) **H100 / H200 / B200 云端高并发服务**：首选 **原生 FP8 (W8A8 + FP8 KV)**（B200 可进一步评估 **NVFP4**），同时加速 Prefill 与 Decode 且几乎无损。\n2) **A100 / L40S / 消费级卡 / 端侧低并发（Batch ≤ 16）**：首选 **AWQ W4A16 + Marlin Kernel**，显存砍 75% 且单流吐字极快。\n3) **无原生 FP8 的大并发卡（如 A100 / 昇腾 910B 高并发）**：优先 **W8A8 SmoothQuant (INT8)** 同时吃到 2× 算力与 2× 带宽。',
          tradeoffs: 'W4A16 虽最省显存，但高并发大 Batch 时因反量化与缺乏原生 4-bit Tensor Core 会落后于 W8A8；W8A8 INT8 虽支持老卡加速计算，但对校准集和 SmoothQuant `α` 超参敏感，偶发代码/数学能力退化。',
          whenToUse: '显存装不下全精度权重（可少用一半 GPU 降本），或 Decode 延迟受 HBM 带宽卡死、吞吐受 Tensor Core 封顶时。',
          whenNotToUse: '对数值极度敏感的微调/对齐阶段，或小并发场景在老卡上盲目用低效未融合的 W4 反量化内核。',
        },
        {
          type: 'code',
          title: 'Python 直观复现：离群值如何摧毁 INT8 量化，以及 SmoothQuant 等价救场',
          filename: 'smoothquant_demo.py',
          language: 'python',
          defaultExpanded: true,
          code: `import numpy as np
np.random.seed(42)

# 构造 [Token=32, Hidden=64] 激活 X 与 [64, 64] 权重 W；第 0 通道混入 60x 激活离群值！
X = np.random.normal(0, 1.0, size=(32, 64))
X[:, 0] *= 60.0                                # Activation Outlier!
W = np.random.normal(0, 0.5, size=(64, 64))
Y_fp = X @ W

def quant_dequant_int8(arr):
    scale = np.max(np.abs(arr)) / 127.0
    return np.round(arr / scale).clip(-127, 127) * scale

# 1. 朴素 W8A8 INT8 量化：离群值撑爆 X 的 scale，正常通道严重失真
Y_naive = quant_dequant_int8(X) @ quant_dequant_int8(W)

# 2. SmoothQuant (alpha=0.5): 把第 0 通道的巨幅数值平滑迁移一半给权重 W
alpha = 0.5
s = (np.max(np.abs(X), axis=0) ** alpha) / (np.max(np.abs(W), axis=1) ** (1 - alpha))
X_smooth, W_smooth = X / s[None, :], W * s[:, None]   # 严格数学等价: X_smooth @ W_smooth == X @ W
Y_sq = quant_dequant_int8(X_smooth) @ quant_dequant_int8(W_smooth)

err_naive = np.linalg.norm(Y_fp - Y_naive) / np.linalg.norm(Y_fp)
err_sq    = np.linalg.norm(Y_fp - Y_sq)    / np.linalg.norm(Y_fp)
print(f"朴素 INT8 相对输出误差   = {err_naive*100:.2f}% (离群值毁掉精度!)")
print(f"SmoothQuant 相对输出误差 = {err_sq*100:.2f}% (等价平滑迁移，误差暴降!)")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 主流量化方案算法机理与硬件收益对比',
          headers: ['量化方案', '精度配置', '核心算法思想', '显存/带宽收益', '算力收益与最佳场景'],
          rows: [
            ['AWQ (Marlin)', 'W4A16', '按激活幅度识别并缩放保护 1% 显著权重通道', '权重压至 **25%**（4× 省带宽）', 'FP16 算力不变；**小 Batch / 端侧 Decode 霸主**'],
            ['GPTQ', 'W4A16', '基于二阶海森矩阵 `H^-1` 逐列补偿量化误差', '权重压至 **25%**（4× 省带宽）', '压缩快，但偶发校准集过拟合；适合作权重量化基线'],
            ['SmoothQuant', 'W8A8 (INT8)', '对角矩阵 `diag(s)` 把激活离群值难度移给权重', '权重/激活压至 **50%**', '解锁 **2× INT8 Tensor Core**；适合 A100/NPU 大并发'],
            ['原生 FP8', 'W8A8 (FP8)', '对数浮点刻度天然扛离群值 + Per-Token/Block 缩放', '权重/KV 压至 **50%**', '解锁 **2× FP8 Tensor Core**；**H100/H200 生产首选**'],
            ['NVFP4 / MXFP4', 'W4A4 (FP4)', '每 16/32 元素硬件级微缩放 Block Scaling', '权重压至 **~28%**', '解锁 **4× FP4 Tensor Core**；Blackwell 超大规模推理'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角',
          content:
            '量化绝不是“比特越低就一定越快”。在仅靠 **W4A16** 压榨权重的场景中，老卡缺乏原生 INT4 Tensor Core，现场反量化（Dequantize）成 FP16 会消耗可观的寄存器与指令周期：低并发 Decode（Memory-Bound）时它靠把 HBM 搬运量砍掉 75% 大幅提速，但大 Batch Prefill（Compute-Bound）时反而可能因为解压开销比 BF16 更慢！新一代芯片上原生 **FP8 (E4M3/E5M2) / NVFP4** 则能兼顾 **Activation Outliers** 稳定性与硬件直算。\n核心工程表达：量化收益严格取决于硬件原生指令支持与瓶颈归属——W4A16 拯救 Memory-Bound 的低并发 Decode，而原生 FP8 / NVFP4 兼顾高吞吐 Prefill 与离群值稳定性。',
        },
        {
          type: 'quiz',
          question:
            '思考题：为什么 AWQ 这类 W4A16 量化方法，在单用户聊天（Batch=1）时提速非常明显（2.5×~3×），但在同时处理几百个并发请求时提速幅度急剧缩小甚至变慢？',
          answer:
            'Batch=1 的 Decode 极度 **Memory-Bound**，推理延迟几乎 100% 由从 HBM 读取权重的时间决定，W4 把权重读取量缩水 75%，速度立竿见影；而当并发拉高到几百 Batch 时，算术强度跨过硬件 Ridge Point 转为 **Compute-Bound**，瓶颈变成 FP16 Tensor Core 算力——W4A16 依然只能用 FP16 算，且每次计算前还多出额外的 4-bit→FP16 反量化指令开销，吞吐优势荡然无存。',
        },
      ],
    },
    {
      id: '3.4',
      title: '3.4 算术强度与 Roofline 屋顶线模型',
      isCore: true,
      tier: 'fundamental',
      readTime: '12 分钟',
      tags: ['核心主线', 'Roofline', '算术强度', 'Ridge Point'],
      goal: '用公式 `P = min(π, β × AI)` 与硬件脊点（Ridge Point）推导临界 Batch Size，一秒判定任意算子撞算力墙还是内存墙。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Arithmetic Intensity (AI)',
              brief: '算术强度（Operational Intensity）：`AI = FLOPs ÷ Bytes`。衡量每从内存搬运 1 字节数据能支撑多少次浮点运算，纯粹由算法与张量形状决定。',
              refLessonId: '2.2',
            },
            {
              term: 'Ridge Point (硬件拐点 / 脊点)',
              brief: '芯片带宽斜坡与算力平顶的交点：`Ridge = π / β`（峰值算力 ÷ HBM 带宽）。H100 BF16 下约 **295 FLOPs/Byte**，FP8 下飙升至 **591 FLOPs/Byte**。',
              refLessonId: '1.3',
            },
            {
              term: 'Memory-Bound vs Compute-Bound',
              brief: '当算子 `AI < Ridge` 时卡在斜坡（Memory-Bound，算力空转等数据）；当 `AI ≥ Ridge` 时触顶平顶（Compute-Bound，计算单元打满）。',
              refLessonId: '5.1',
            },
            {
              term: 'Critical Batch Size (临界批大小)',
              brief: '让矩阵乘（GEMM）算术强度恰好跨过硬件 Ridge Point 所需的最小有效 Token Batch 数 `B_crit`；低于它则显卡算力必然吃不饱。',
              refLessonId: '5.2',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: 'UC Berkeley 提出的 **Roofline（屋顶线）模型**是 AI 芯片性能工程的“第一性原理心电图”。芯片所能达到的实际有效算力 `P` 永远被两条物理死线封顶：**`P_attainable = min(π, β × AI)`**——左边是一条斜率为 HBM 显存带宽 `β`（TB/s）的**带宽斜坡（Memory-Bound Region）**，右边是一条高度为芯片峰值算力 `π`（TFLOPS）的**算力平顶（Compute-Bound Region）**。横轴是算子自身的**算术强度（Arithmetic Intensity, FLOPs/Byte）**——也就是厨师每从大冷库（HBM）搬 1 公斤食材，能在灶台上颠几次勺。两线的交汇处叫 **Ridge Point（脊点/拐点）**：没爬过拐点前，换算力再强十倍的芯片也一毫秒不快！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '从 GEMM 形状推导出大模型临界 Batch Size（最值钱的 3 行公式）：',
              body: '考虑大模型线性层矩阵乘 `(B, K) × (K, N) → (B, N)`（`B` 为当前步的总 Token 数，权重尺寸 `K×N` 通常极大，远大于激活）。计算量 `FLOPs = 2·B·K·N`；在单元素占 `b` 字节（BF16 为 `2B`，FP8 为 `1B`）时，搬运量 `Bytes = b·(B·K + K·N + B·N)`。当 `B ≪ K, N` 时权重搬运占主导，分母近似为 `b·K·N`，于是得出震撼的极简结论：**`AI_GEMM ≈ 2B / b`**！也就是说：BF16 下 `AI ≈ B`（Batch=1 时 AI 仅 1 FLOP/Byte！），要想在 H100 上跨过 `295` 拐点吃满 BF16 算力，有效 Token Batch 至少要达到 **`B_crit ≈ 295`**！',
            },
            {
              lead: 'FP8 的隐藏反直觉：为何 FP8 的拐点比 BF16 翻了一倍？',
              body: '切到 FP8 后，芯片的峰值算力 `π` 翻倍（989 → 1979 TFLOPS），但 HBM 物理带宽 `β` 纹丝不动（仍是 3.35 TB/s），导致硬件 Ridge Point 直接翻倍到 **591 FLOPs/Byte**！好消息是 FP8 字节数 `b` 也从 `2B` 砍成 `1B`，算子算术强度 `AI ≈ 2B / 1 = 2B` 也翻了一倍——两边一抵消，FP8 喂饱芯片所需的临界 `B_crit` 与 BF16 持平（仍约 ~295），但在斜坡区每个 Batch 的吞吐直接**翻倍**！',
            },
            {
              lead: 'Hierarchical Roofline（三级存储屋顶线）：',
              body: '真实芯片不止 HBM 一条斜坡！Nsight Compute (`ncu`) 画出的是包含 **HBM（~3.35 TB/s）、L2 Cache（~12 TB/s）与片上 Shared Memory（~30+ TB/s）** 的多斜坡屋顶图。如果一个算子的 HBM 算术强度已经超过 295，但实测算力离平顶还差一大截，那它大概率是撞上了 L2 缓存带宽墙、Shared Memory Bank Conflict 或指令发射停顿（Latency-Bound）。',
            },
            {
              lead: '十年算力剪刀差（Memory Wall 越来越陡）：',
              body: '从 V100（Ridge ≈ 139）→ A100（Ridge ≈ 153）→ H100（BF16 Ridge ≈ 295，FP8 ≈ 591）→ B200（FP4 Ridge 逼近 1125！），算力增速远超 HBM 带宽增速，硬件拐点一路右移。这意味着现代 AI 系统工程的主战场不再是“把算力变大”，而是**想尽一切办法拉高算术强度**（Continuous Batching、Operator Fusion、MLA、Speculative Decoding）去追赶右移的拐点！',
            },
          ],
        },
        {
          type: 'decision_card',
          title: 'Roofline 性能诊断与优化方向拍板决策卡',
          problem: '线上推理或训练某个核心 Kernel 耗时过长，团队争论该“换更高算力精度（FP8）”、“写融合算子”还是“调大 Batch”，怎么一锤定音？',
          why: '把 Compute-Bound 手段用在 Memory-Bound 算子上完全无效（反之亦然），必须先算清 `AI` 与目标芯片 `Ridge Point` 的相对位置。',
          fix: '先计算算子 `AI = FLOPs / Bytes` 并对比芯片 `Ridge = π / β`：\n• 若 `AI ≪ Ridge`（**斜坡区 Memory-Bound**）：一切围绕**降 Bytes / 提复用**——增大 Batch（Continuous Batching）、权重量化（W4A16/FP8）、算子融合（消中间 HBM 读写）、GQA/MLA 压缩 KV。\n• 若 `AI ≥ Ridge`（**平顶区 Compute-Bound**）：围绕**抬 π / 降 FLOPs**——切原生 FP8/NVFP4、Tensor Core 异步流水线（TMA/WGMMA）、稀疏注意力或结构化稀疏。',
          tradeoffs: '增大 Batch 虽然推高算术强度和整体吞吐，但会线性拉长单请求 TPOT 延迟并吃掉更多 KV Cache 显存；必须在 Goodput（SLO 达标吞吐）约束下选择最优工作点。',
          whenToUse: '任何性能调优、硬件选型、新架构评估（如 MoE 专家粒度设计）的第 0 步，只需 2 分钟即可排除 80% 错误方向。',
          whenNotToUse: '当算子极小（微秒级），时间全耗在 CPU Launch Overhead 或多卡 NCCL 通信等待时——此时需先用时间轴工具消除气泡，再做单 Kernel Roofline 分析。',
        },
        {
          type: 'code',
          title: 'Python Roofline 算账器：计算不同 Batch 下的算术强度与理论 MFU 上限',
          filename: 'roofline_calc.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 纸面 Roofline 建模：Llama-3 70B 典型 FFN 投影层 (K=8192, N=28672) 在 H100 SXM 上
K, N = 8192, 28672
H100_HBM_BW = 3.35   # TB/s
CONFIGS = [
    ("BF16", 2, 989.0),    # (名称, 单元素字节数, Dense 峰值 TFLOPS)
    ("FP8",  1, 1979.0),
]

for dtype, elem_b, peak_tf in CONFIGS:
    ridge = peak_tf / H100_HBM_BW
    print(f"=== H100 {dtype} | Peak={peak_tf:.0f} TF | BW={H100_HBM_BW} TB/s | Ridge={ridge:.1f} FLOPs/B ===")
    for B in [1, 8, 32, 128, 256, 512, 2048]:
        flops = 2.0 * B * K * N
        # 严格搬运量：读激活 (B*K) + 读权重 (K*N) + 写输出 (B*N)
        bytes_moved = elem_b * (B * K + K * N + B * N)
        ai = flops / bytes_moved
        attainable_tf = min(peak_tf, H100_HBM_BW * ai)
        mfu_ceiling = (attainable_tf / peak_tf) * 100
        regime = "Compute-Bound" if ai >= ridge else "Memory-Bound "
        print(f"  Batch={B:>4} | AI={ai:6.1f} F/B | 上限={attainable_tf:7.1f} TF | 理论MFU={mfu_ceiling:5.1f}% | {regime}")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 主流 GPU 硬件拐点（Ridge Point）与分区优化手册',
          headers: ['芯片型号', 'HBM / 显存带宽 (β)', 'BF16 稠密峰值 / 拐点', 'FP8 稠密峰值 / 拐点', '硬件性格与调优特征'],
          rows: [
            ['NVIDIA A100 SXM', '2.04 TB/s (HBM2e)', '312 TF / **153 F/B**', '无原生 FP8', '相对均衡，Batch ≈ 160 即可打满 BF16'],
            ['NVIDIA H100 SXM', '3.35 TB/s (HBM3)', '989 TF / **295 F/B**', '1979 TF / **591 F/B**', '拐点暴涨 2×，极度依赖大 Batch 与算子融合'],
            ['NVIDIA H200 SXM', '4.80 TB/s (HBM3e)', '989 TF / **206 F/B**', '1979 TF / **412 F/B**', '大带宽显著拉低拐点，长上下文 Decode 利器'],
            ['NVIDIA B200 SXM', '8.00 TB/s (HBM3e)', '2250 TF / **281 F/B**', '4500 TF / **563 F/B**', 'FP4 拐点高达 ~1125 F/B，需极致流水线喂饱'],
            ['RTX 4090 (消费级)', '1.01 TB/s (GDDR6X)', '165 TF / **163 F/B**', '330 TF / **327 F/B**', '端侧/个人实验室性价比之王，Decode 强依赖 W4A16'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角',
          content:
            '注意一个残酷的物理趋势：近十年 GPU 算力暴涨了几十倍，但 HBM 带宽只涨了几倍，导致芯片的 **Ridge Point（硬件拐点 = `π / β`）** 被一路拉高（从 A100 的 153 涨到 H100 FP8 的 591 乃至 B200 FP4 的上千 FLOPs/Byte）。这意味着绝大多数小 Batch 推理与稀疏 MoE 路由极易掉进 **Memory-Bound 斜坡区**，必须靠升高 **Arithmetic Intensity（算术强度）** 跨过 Ridge Point 才能把昂贵的 Tensor Core 变现！\n核心工程表达：Roofline 分析的核心是将算子的 Arithmetic Intensity 与芯片 Ridge Point 比对，先定性 Compute-Bound vs Memory-Bound，再决定是“省搬运/提 Batch”还是“提峰值/降精度”。',
        },
        {
          type: 'quiz',
          question:
            '思考题：在 H100（BF16 拐点约 295 FLOPs/Byte）上跑一个 BF16 大模型 Decode（Batch Size = 1），每搬 2 字节权重仅做 2 次乘加计算（算术强度 ≈ 1 FLOP/Byte）。此时 H100 的理论最高算力利用率（MFU 上限）大约只有多少？',
          answer:
            '大约只有 **`1 / 295 ≈ 0.34%`**！也就是说，价值数十万元的 H100 在单用户 BF16 推理时，超过 **99.6%** 的顶级 Tensor Core 算力都在干坐着等 HBM 搬运权重。这也是为什么工业界必须用 Continuous Batching、W4/FP8 量化与 Speculative Decoding 拼命拉高算术强度。',
        },
      ],
    },
    {
      id: '3.5',
      title: '3.5 大模型“纸面算账”实战',
      isCore: true,
      tier: 'fundamental',
      readTime: '12 分钟',
      tags: ['核心主线', '纸面算账', '70B 估算', 'MBU'],
      goal: '仅凭模型参数量、KV Cache 维度、显卡 TFLOPS 与 HBM 带宽，5 分钟手算出 70B 模型的显存账、Prefill TTFT 与 Decode 极限吐字速度。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Back-of-the-Envelope',
              brief: '纸面算账（信封背面估算）：不跑一行代码，仅凭第一性原理公式在 60 秒内算出显存占用、理论 TTFT 与极限吐字速度，用来秒杀离谱的性能报告或硬件报价。',
              refLessonId: '3.4',
            },
            {
              term: 'MFU (Model FLOPs Utilization)',
              brief: '模型算力利用率：实际有效计算吞吐 ÷ 芯片标称稠密峰值算力。Prefill 与大规模训练的核心 KPI，优秀系统通常在 **40%~60%**（Hopper FP8 训练可达 35%~50%）。',
              refLessonId: '8.1',
            },
            {
              term: 'MBU (Model Bandwidth Utilization)',
              brief: '模型带宽利用率：实际有效 HBM 权重+KV 读取带宽 ÷ 芯片理论 HBM 带宽。Decode 阶段的核心 KPI，优秀推理引擎单卡/NVLink 内通常能压榨到 **70%~85%**。',
              refLessonId: '8.1',
            },
            {
              term: 'TTFT / TPOT',
              brief: '首字延迟（Time To First Token，由 Prefill 决定，偏 Compute-Bound）与每字生成耗时（Time Per Output Token，由 Decode 决定，偏 Memory-Bound）。',
              refLessonId: '5.1',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '顶级 AI 芯片架构师和 Principal 性能工程师有一个“面试必杀绝活”：不需要租卡跑 benchmark，拿一支笔一张草稿纸，5 分钟就能对任意大模型（如 **Llama-3 70B** 或 **DeepSeek-V3 671B MoE**）算清四本核心物理账——**① 显存容量账（Weights + KV Cache + 激活，塞不塞得下、需几张卡？）**、**② Prefill 算力账（读完 8K Prompt 理论最快几毫秒？）**、**③ Decode 带宽账（Batch=1 和 Batch=64 最快一秒吐几个字？）**、**④ 训练时间账（15T Token 预训练千卡集群要烧多少天？）**。算清理论物理天花板，实测系统的每一分水分都无所遁形！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '第一本账 · 权重显存 + KV Cache 容量账（决定卡数下限）：',
              body: '① **权重显存** = `P × b_w`：Llama-3 70B 在 BF16（2B）下光权重就占 `140 GB`（单张 80GB H100 装不下，至少 2 卡 TP=2；切 FP8 降到 `70 GB`，INT4 降到 `35 GB`）。② **KV Cache 显存** = `2 × L × n_kv × d_head × S × B × b_kv`：Llama-3 70B 有 80 层、GQA 仅 8 个 KV Head、每头维度 128，在 BF16 下**每个 Token 占 `2 × 80 × 8 × 128 × 2 = 327,680 B ≈ 320 KB`**！100 条 8K 上下文并发请求光 KV Cache 就要吃掉 `256 GB`——长上下文场景下 KV Cache 瞬间反超权重成最大显存杀手！',
            },
            {
              lead: '第二本账 · 计算量黄金公式（2P 推理 / 6P 训练 + 长上下文二次项）：',
              body: '每个非嵌入参数在一次矩阵乘中贡献 `1 次乘 + 1 次加 = 2 FLOPs`，因此每处理 1 个 Token 的前向计算量 ≈ `2 × P_active`（MoE 模型只按**激活参数**算！如 DeepSeek-V3 仅按 37B 算而非 671B）。反向传播需算激活梯度（2P）和权重梯度（2P），因此训练总计算量 ≈ `6P`（开启 Activation Checkpointing 重算则 ≈ `8P`）。当序列长度 `S` 极长（如 64K~128K）时，还需加上 Attention 的二次项计算量 `4 · L · d_model · S` / Token。',
            },
            {
              lead: '第三本账 · Prefill 首字延迟（TTFT）理论下界：',
              body: 'Prefill 一次性并行吃进 `S` 个 Prompt Token，算术强度极高，处于 Compute-Bound：`TTFT_min ≈ (2 · P · S) / (N_gpu · π_peak · MFU)`。以 2×H100 BF16（总峰值 1978 TFLOPS，设实际 MFU=55%）跑 Llama-3 70B 处理 `S=2048` 长度输入：总算力需求 `2 × 70B × 2048 ≈ 286.7 TFLOPs`，理论 TTFT ≈ `286.7 / (1978 × 0.55) ≈ 264 ms`。',
            },
            {
              lead: '第四本账 · Decode 吐字速度（TPOT & TPS）带宽天花板：',
              body: 'Decode 每生成一个新 Token 都要把整套模型权重 + 当前批次全部 KV Cache 从 HBM 完整扫一遍：`TPOT_min ≈ (Weights + KV_Bytes(B, S)) / (N_gpu · β_HBM · MBU)`。2×H100 总带宽 `6.7 TB/s`，跑 BF16 70B（权重 `140 GB`，短文本 Batch=1 忽略 KV）理论极限 = `6700 / 140 ≈ 47.8 tokens/s`（TPOT ≈ 20.9 ms）；按工程优秀水平 MBU=80% 算，实测应跑在 **~38 tok/s**，若只跑出 12 tok/s（MBU=25%），一眼定性存在严重框架气泡或通信卡顿！',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '集群部署前的 60 秒纸面可行性审查决策卡',
          problem: '业务方要求“用最少的卡部署 Llama-3 70B，支持 64 并发、8K 上下文，同时满足 TTFT < 500ms 且 TPOT < 40ms”，怎么在买卡前算出准确配置？',
          why: '线上集群选型最常踩的坑是“只算了权重显存，忘算并发 KV Cache”，或者“只看了单并发速度，没算大并发 KV 搬运对 TPOT 的拖累”。',
          fix: '按四步流水线倒推：**① 算总显存**（`(Weights + B × S × KV/tok) ÷ 0.85` 留给激活与框架开销）定最小卡数；**② 算 Decode TPOT**（`(Weights + KV_total) ÷ (总带宽 × 0.75)`）检验是否 `< 40ms`；**③ 算 Prefill TTFT** 检验是否 `< 500ms`；**④ 若显存或带宽卡死**，优先切 FP8 权重 + FP8 KV Cache，再决定是否加卡扩 TP。',
          tradeoffs: '增加 Tensor Parallelism（TP=2 → TP=4 → TP=8）能线性放大总显存与总带宽，但会引入每层 2 次 AllReduce 通信延迟，跨节点（超越 8 卡 NVLink 域）时收益会断崖下跌。',
          whenToUse: '任何大模型上线前的容量规划（Capacity Planning）、云端 GPU 选型比价、以及评审团队性能优化 KPI 时。',
          whenNotToUse: '细粒度到 5% 级别误差的微架构调优（此时需用真实 Profiler 与开环压测验证，而非纯纸面近似）。',
        },
        {
          type: 'code',
          title: 'Executable 纸面算账工具：一键算出 Llama-3 70B 在 H100 上的全套物理极限',
          filename: 'llm_paper_math.py',
          language: 'python',
          defaultExpanded: true,
          code: `# Llama-3 70B 架构参数 (GQA: 80层, 8个KV头, head_dim=128)
P = 70e9
L, n_kv, d_head = 80, 8, 128

def analyze_serving(n_gpu, dtype_b, peak_tf_per_gpu, bw_tbs_per_gpu, batch, seq_len, mfu=0.55, mbu=0.78):
    w_gb = (P * dtype_b) / 1e9
    kv_per_tok_kb = (2 * L * n_kv * d_head * dtype_b) / 1024
    kv_total_gb = (kv_per_tok_kb * 1024 * batch * seq_len) / 1e9
    total_mem_gb = (w_gb + kv_total_gb) / 0.85  # 预留 15% 激活与 CUDA Workspace

    # 1. Prefill TTFT (单条长 seq_len Prompt)
    prefill_flops = 2 * P * seq_len
    ttft_ms = (prefill_flops / (n_gpu * peak_tf_per_gpu * 1e12 * mfu)) * 1e3

    # 2. Decode TPOT (读取整套权重 + 当前 Batch 全部 KV Cache)
    decode_bytes_gb = w_gb + kv_total_gb
    tpot_ms = (decode_bytes_gb / (n_gpu * bw_tbs_per_gpu * 1e3 * mbu)) * 1e3
    sys_tps = batch / (tpot_ms / 1e3)
    fit = "OK" if total_mem_gb <= n_gpu * 80 else "OOM!"
    print(f"[{n_gpu}xH100 | {dtype_b*8}bit | B={batch:>2} S={seq_len}] "
          f"显存={total_mem_gb:5.1f}GB({fit}) | W={w_gb:.0f}G KV={kv_total_gb:4.1f}G | "
          f"TTFT≈{ttft_ms:5.0f}ms | TPOT≈{tpot_ms:4.1f}ms | 总吞吐≈{sys_tps:6.0f} tok/s")

# 对比 2xH100 BF16 vs 2xH100 FP8 vs 4xH100 BF16 (8K 上下文)
analyze_serving(2, 2,  989, 3.35, batch=1,  seq_len=8192)
analyze_serving(2, 2,  989, 3.35, batch=32, seq_len=8192)  # 8K*32 KV=80GB -> 2xH100 爆显存!
analyze_serving(2, 1, 1979, 3.35, batch=32, seq_len=8192)  # 切 FP8 瞬间装下且速度翻倍!
analyze_serving(4, 2,  989, 3.35, batch=32, seq_len=8192)`,
        },
        {
          type: 'table',
          title: '核心对比表 · 大模型“纸面算账”六大黄金公式（Llama-3 70B 实算）',
          headers: ['算账项目', '第一性原理公式（P 为激活参数量）', '70B BF16（2×H100）实算', '70B FP8（2×H100）实算'],
          rows: [
            ['模型权重显存', '`P × b_w`（BF16=2B, FP8=1B, INT4=0.5B）', '**140 GB**（仅剩 20GB 给 KV）', '**70 GB**（剩 90GB 给 KV）'],
            ['单 Token KV Cache', '`2 · L · n_kv · d_head · b_kv`', '**320 KB / token**（8K=2.56 GB）', '**160 KB / token**（8K=1.28 GB）'],
            ['单 Token 推理计算量', '`≈ 2P`（长上下文补 `+4·L·d_model·S`）', '≈ **140 GFLOPs / token**', '≈ **140 GFLOPs / token**'],
            ['单 Token 训练计算量', '`≈ 6P`（开重算 Checkpointing ≈ `8P`）', '≈ **420 GFLOPs / token**', '≈ **420 GFLOPs / token**'],
            ['Prefill TTFT（S=2048）', '`2PS / (N · π · MFU)`（取 MFU=55%）', '≈ **264 ms**', '≈ **132 ms**'],
            ['Batch=1 Decode 极限', '`N · β_HBM / (Weights + KV)`', '理论 **47.8 tok/s**（实测 ~38）', '理论 **95.7 tok/s**（实测 ~75）'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角',
          content:
            '拿到任何一份性能压测报告，先花 30 秒用这六条公式算出 **Compute-Bound vs Memory-Bound** 物理天花板！如果同事兴奋地汇报“我们把 70B BF16 在双卡 H100 上优化到了 Batch=1 每秒 12 个字”，你一算理论带宽天花板是 `47.8 tok/s`（实测 MBU 仅 `25%`），立刻就能判断：里面一定藏着严重的未融合小算子、Python 调度气泡或 PCIe 通信回退！反之若跑到了 `40 tok/s`（MBU=`84%`），就别再浪费人月去死抠单卡 Kernel，赶紧转向 FP8 量化或投机采样。\n核心工程表达：Back-of-the-Envelope Estimation 以显存容量与 Roofline 算力/带宽上界为锚，30 秒内量化 MFU / MBU 差距并锁定真实优化天花板。',
        },
        {
          type: 'quiz',
          question:
            '思考题：如果把 70B 模型量化到 INT4（权重约 35GB），放到一张显存带宽 1 TB/s 的消费级显卡（假设显存够大）上跑 Batch=1 短文本推理，理论最高吐字速度和工程实测（MBU=75%）大概各是多少？',
          answer:
            '理论物理极限 = `1000 GB/s ÷ 35 GB ≈ 28.6 tokens/s`（TPOT ≈ 35 ms）；按工程优秀的 MBU=75% 扣除 KV Cache 读取、激活搬运与反量化软件开销后，实测大约在 **21~23 tokens/s** 左右。如果某宣传声称能跑出 50 tokens/s，在不使用投机采样或稀疏激活的前提下一定违背了带宽物理定律！',
        },
      ],
    },
    {
      id: '3.6',
      title: '3.6 算子计算图拆解与计算访存分析实战（Netron / PyTorch Profiler）',
      isCore: true,
      tier: 'established',
      readTime: '13 分钟',
      tags: ['核心主线', 'Netron', 'PyTorch Profiler', 'Perfetto', '算子拆解'],
      goal: '用 Netron 拆解计算图拓扑、用 PyTorch Profiler + Perfetto + Meta HTA 在真实 GPU 时间轴上量化区分算力热点、访存拖油瓶与发射气泡。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Elementwise / Reduction Ops',
              brief: '逐元素算子（SiLU / RoPE / Residual Add）与归约算子（RMSNorm / Softmax）：FLOPs 占比不到 1%，但算术强度 ≤ `1 F/B`，极易因反复读写 HBM 吃掉 20%~40% 墙钟时间。',
              refLessonId: '4.3',
            },
            {
              term: 'PyTorch Profiler (CUPTI)',
              brief: 'PyTorch 内置性能剖析器，底层挂载 NVIDIA CUPTI 钩子同时录制 CPU Python 调用栈与 GPU Kernel 精确起止时间戳，导出 Chrome/Perfetto JSON 时间轴。',
              refLessonId: '8.2',
            },
            {
              term: 'Perfetto UI',
              brief: 'Google 开源的浏览器端微秒级时间轴可视化神器（`ui.perfetto.dev`），直接拖入 `trace.json` 即可按纳秒缩放核对 CPU Dispatch 与 GPU Stream 执行流。',
              refLessonId: '8.2',
            },
            {
              term: 'Meta HTA (Holistic Trace Analysis)',
              brief: 'Meta 开源的自动化多卡 Trace 分析库，能批量解析数百张卡的 PyTorch Trace，自动统计 **Compute / Communication / Idle Time** 三分占比与 Kernel Launch 开销。',
              refLessonId: '7.2',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '在业务方眼里大模型是一个神秘黑盒，但在性能工程师眼里，任意 Transformer 都是由不足 10 种基础算子拼成的“标准化乐高图纸”：**QKV/O/MLP 矩阵乘（GEMM）** 扛走了 90%+ 的 FLOPs，**Attention（`Q·K^T·V`）** 随上下文平方膨胀，剩下密密麻麻的 **RMSNorm、RoPE、SiLU、Residual Add、Embedding、AllReduce** 计算量加起来不到 1%。性能排查的第一铁律就是用 **Netron** 看清静态拓扑、用 **PyTorch Profiler + Perfetto** 打开微秒级时间轴——揪出那些“干活最少（FLOPs < 1%）、但反复搬运 HBM 或触发 CPU 同步、占掉 30% 时间”的偷懒算子！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '静态拓扑解剖（Netron + ONNX / `torch.fx`）：',
              body: '把导出的 ONNX 模型拖进 `netron.app`（或打印 `torch.export` FX Graph），重点检查三件事：① **隐藏的 `Cast` / `Transpose` / `Contiguous` 节点**（常因张量内存不连续触发静默全量 HBM 拷贝）；② **是否把 Q/K/V 三个小 Linear 合并成单次大 GEMM**（提高算术强度）；③ **量化节点（`QuantizeLinear`/`DequantizeLinear`）是否插在错误位置**导致反量化回退。',
            },
            {
              lead: '动态时间轴显微镜（PyTorch Profiler + Perfetto UI）：',
              body: '用 `torch.profiler.schedule(wait=1, warmup=2, active=3)` 跳过前几步冷启动与显存池分配噪声，导出 `trace.json` 拖入 `ui.perfetto.dev`。读图记住三看：**一看 GPU Stream 是否连续满载**（大片空白缝隙 = CPU Launch Bound 或 Python 拖后腿）；**二看 CPU 侧是否有刺眼的 `cudaStreamSynchronize` / `item()` 阻塞条**（隐式同步杀手）；**三看 `Self CUDA Time %` 排行榜**，把耗时前 5 的非 GEMM 算子立刻拉出来做融合！',
            },
            {
              lead: 'Amdahl 定律的残酷反噬（为何小算子越优化占比越高？）：',
              body: '假设一个 Transformer Layer 里 GEMM 原来耗时 90 ms、RMSNorm+RoPE+SiLU 耗时 10 ms（占 10%）。当你换用 FP8 Tensor Core + FlashAttention 把 GEMM 和 Attention 加速 5 倍压到 18 ms 后，如果那堆吃不到 Tensor Core 红利的 Elementwise 算子原地不动（仍耗时 10 ms），它们的耗时占比瞬间从 10% 暴涨到 **`10 / (18 + 10) = 35.7%`**，反客为主成为拖慢整张卡的头号新瓶颈！',
            },
            {
              lead: '多卡集群批量归因（Meta HTA）：',
              body: '单机 Perfetto 肉眼看 1 张卡很爽，但面对 64 卡训练/推理 Trace 根本看不过来。**Meta HTA** 直接读取多 Rank 的 `trace.json` 目录，自动给出 **Temporal Breakdown（纯计算、纯通信、通信计算重叠、空转 Idle）**、**Queue Length（GPU 任务队列深度，判断是否被 CPU 喂饿）** 与 **Memory Bandwidth Utilization** 统计，让集群级瓶颈一目了然。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '模型算子剖析工具链逐层下钻决策卡',
          problem: '拿到一个跑得慢的模型，面对 Netron、PyTorch Profiler、Meta HTA、Nsight Systems (`nsys`) 与 Nsight Compute (`ncu`)，该按什么顺序下手？',
          why: '一上来就拿 `ncu` 逐周期抓几千个 Kernel 会耗费数小时且只见树木不见森林；而只看 PyTorch 表格又看不到驱动层和硬件 Warp Stall。',
          fix: '遵循**由粗到细四步漏斗**：① **Netron / FX Graph** 1 分钟查静态多余拷贝与形状对齐；② **PyTorch Profiler + Perfetto**（多卡加 **Meta HTA**）5 分钟定位高耗时算子与 Python 同步气泡；③ **`nsys`** 看跨进程 C++/NCCL/Driver 底层调度气泡；④ 锁死头号热点 Kernel 后，最后用 **`ncu`** 看单 Kernel 的 Roofline、L2 命中率与 Warp Stall 根因。',
          tradeoffs: 'PyTorch Profiler 开启 `with_stack=True` 和 `profile_memory=True` 会引入 10%~30% 的 CPU 录制开销，可能轻微扭曲极短 Kernel 的时间轴，此时必须配合 `nsys` 低开销复核。',
          whenToUse: '任何新模型上线验收、量化/编译开关前后做 A/B 对比，以及端到端 MFU/MBU 低于纸面预期 20% 以上时。',
          whenNotToUse: '切忌在未跳过 Warmup 步数（含显存首次分配与 cuBLAS 算法搜索）的情况下直接录制第 0 步 Trace，那样抓到的数据毫无参考价值。',
        },
        {
          type: 'code',
          title: '工程标准模板：PyTorch Profiler 跳过 Warmup 精准导出 Perfetto Trace 与算子榜',
          filename: 'profile_transformer.py',
          language: 'python',
          defaultExpanded: true,
          code: `import torch
from torch.profiler import profile, schedule, ProfilerActivity

model = torch.nn.TransformerEncoderLayer(d_model=4096, nhead=32, batch_first=True).cuda().bfloat16()
x = torch.randn(8, 512, 4096, device="cuda", dtype=torch.bfloat16)

# 关键：wait=1 跳过冷启动，warmup=2 跳过 cuBLAS/CUDA 缓存预热，仅录制 active=2 稳态步！
prof_sched = schedule(wait=1, warmup=2, active=2, repeat=1)

with profile(
    activities=[ProfilerActivity.CPU, ProfilerActivity.CUDA],
    schedule=prof_sched,
    record_shapes=True,      # 记录张量 Shape，方便手算 FLOPs/Bytes
    profile_memory=True,     # 追踪显存峰值与隐式分配
    with_flops=True,         # 自动估算 GEMM/Conv FLOPs
    on_trace_ready=lambda p: p.export_chrome_trace("trace_steady.json"),
) as prof:
    for step in range(5):
        with torch.no_grad():
            _ = model(x)
        torch.cuda.synchronize()
        prof.step()          # 每步推进 profiler 状态机

# 打印按 GPU 耗时排序的 Top-10 算子（直抓 GEMM 之外的偷懒小算子！）
print(prof.key_averages(group_by_input_shape=True).table(sort_by="cuda_time_total", row_limit=10))
# 下一步：把 trace_steady.json 拖入 https://ui.perfetto.dev 检查 GPU Stream 缝隙！`,
        },
        {
          type: 'table',
          title: '核心对比表 · Transformer 典型算子计算访存画像',
          headers: ['Transformer 典型算子', '计算量占比 (FLOPs)', '典型算术强度 (AI)', '瓶颈归属', '核心工程优化武器'],
          rows: [
            ['Linear / GEMM (QKV/O/MLP)', '极高（> 90%）', 'Prefill `> 300`；Decode `B=1` 仅 ≈ 1', 'Prefill 算力；Decode 访存', 'Tensor Core、QKV 合并、FP8/NVFP4、增大 Batch'],
            ['Attention (`Q·K^T·V`)', '随 `S²` 增长', '未融合写回 `S×S` 矩阵极吃 HBM', '长上下文 Memory-Bound', 'FlashAttention 分块 SRAM 融合 / MLA / 稀疏注意力'],
            ['RMSNorm / LayerNorm', '极低（< 1%）', '死硬低 AI（`≤ 1 F/B`，需扫两遍）', '重度 Memory-Bound', '与 Residual Add 融合为单个 Triton / CUDA Kernel'],
            ['RoPE / SiLU / SwiGLU / Add', '极低（< 1%）', '极低（纯搬运工，Launch > Compute）', 'Memory + Launch Bound', 'Operator Fusion（算子融合）+ CUDA Graph'],
            ['Transpose / Contiguous / Cast', '0%（纯搬砖）', '0 FLOPs/Byte（纯带宽浪费）', '纯 Memory-Bound', 'Netron 排查消除多余拷贝、融合进上游 Epilogue'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '3 行极速出专业算子耗时报告（附 Perfetto / Netron 入口）',
          copyText: `with torch.profiler.profile(activities=[ProfilerActivity.CPU, ProfilerActivity.CUDA]) as prof:\n    out = model(x)\nprof.export_chrome_trace('trace.json')`,
          content:
            '快速验证时可直接用 3 行极简版导出 `trace.json`，拖进 `https://ui.perfetto.dev` 查看时间轴耗时（一眼分辨算子属于 Compute-Bound vs Memory-Bound 以及是否存在同步气泡）；静态 ONNX 模型结构直接拖进 `https://netron.app` 排查节点形状与隐式搬运：\n`with torch.profiler.profile(activities=[ProfilerActivity.CPU, ProfilerActivity.CUDA]) as prof:`\n`    out = model(x)`\n`prof.export_chrome_trace(\'trace.json\')`\n核心工程表达：借助 PyTorch Profiler Trace、Meta HTA 与 Netron 算子拓扑排查，在真实时间轴上定量区分 Tensor Core 算力热点、Elementwise 访存拖油瓶与 Host 发射气泡。',
        },
        {
          type: 'quiz',
          question:
            '思考题：既然矩阵乘法（GEMM）占了 90% 以上计算量，为什么芯片架构师和 AI Infra 工程师还要花大力气用 Triton/CUDA 优化占比不到 1% 的 Softmax、RoPE 和 RMSNorm？',
          answer:
            '根据**阿姆达尔定律（Amdahl\'s Law）**，当占 90% FLOPs 的 GEMM 被 Tensor Core、FP8/FP4 和大 Batch 加速了 5×~10× 后，无法利用 Tensor Core 且受限于 HBM 往返读写与 Kernel Launch 开销的 Softmax / RMSNorm / RoPE 耗时纹丝不动，其在端到端墙钟时间中的占比会从 5% 暴涨到 **30%~40%**，反客为主成为拖慢全卡的新瓶颈。',
        },
      ],
    },
  ],
};
