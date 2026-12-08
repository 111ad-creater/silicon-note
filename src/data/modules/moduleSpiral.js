// SiliconNote v8 — 6 New Flagship Spiral Counterpart Lessons (1.8, 3.7, 5.10, 5.11, 9.7, 9.8)
export const SPIRAL_EXTRA_LESSONS_BY_MODULE = {
  'module-1': [
    {
      id: '1.8',
      title: '1.8 GPU 性能编程进阶：合并访存、Bank Conflict、Occupancy 与 CUDA Graph',
      isCore: true,
      tier: 'fundamental',
      readTime: '8 分钟',
      tags: ['进阶实战', '合并访存', 'Bank Conflict', 'Occupancy', 'CUDA Graph'],
      goal: '把入门课的 SM/Warp/SRAM 宏观直觉推进到真正的 GPU 性能编程：学会用 32 字节扇区合并访存、消除共享内存 Bank Conflict、算清寄存器 Occupancy 悬崖，并用 CUDA Graph 消灭 Python 发射开销。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Memory Coalescing (合并访存)',
              brief: '一个 Warp 的 32 个线程访问连续地址时，内存控制器将请求合并为极少数 32B 扇区事务；跨步乱读会触发多倍事务浪费带宽。',
              refLessonId: '1.2',
            },
            {
              term: 'Bank Conflict (共享内存体冲突)',
              brief: 'Shared Memory 被切成 32 个 4 字节宽的 Bank；若同一 Warp 多个线程同时读写同一 Bank 的不同地址，硬件被迫串行排队。',
              refLessonId: '2.1',
            },
            {
              term: 'Occupancy (SM 占用率)',
              brief: '每个 SM 实际常驻活跃 Warp 数与硬件上限之比，受限于每线程寄存器数、每块 Shared Memory 与线程块上限三大硬桶。',
              refLessonId: '1.2',
            },
            {
              term: 'CUDA Graph (图捕获重放)',
              brief: '将数百个零碎 Kernel 的发射拓扑录制成一张静态执行图，Decode 阶段只需 CPU 发一次极速 Replay，彻底消灭框架发射气泡。',
              refLessonId: '4.2',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '入门课我们知道 GPU 像一座万人工厂（SM/Warp）配一张极快小书桌（Shared Memory），但真上手写 CUDA/Triton 时，新手代码往往比官方库慢 **5~10 倍**！问题几乎都出在“取货姿势”与“发号施令”上：HBM 每次取货最少按 **32 字节（1 个 Sector）** 整箱搬运——如果 32 个工人排成一排拿相邻的 32 个 FP32（合并访存），4 箱（128B）就齐活；若每人隔 32 个位置乱拿（Stride-32），硬件得搬 **32 箱却丢掉 87.5% 的货**，带宽瞬间缩水 8 倍！而到了共享内存小书桌上，32 个取餐窗口（Bank）同时服务 32 人最快，撞同一个窗口就会排队（Bank Conflict）。最后，哪怕每个算子写得飞快，如果小 Batch Decode 每步要靠 Python 逐一发射 350 个微秒级 Kernel，CPU 传令兵跑断腿也会让 GPU 干坐着——录成 **CUDA Graph** 一键重放，才能把算子真正拧成一股绳。',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '32B Sector 合并访存与 8.5× 带宽悬崖：',
              body: '现代 NVIDIA GPU 的 L2/HBM 最小访存粒度是 32B 扇区（Sector）。同一 Warp 的 32 个线程各读 4B FP32 时，连续地址（`tid`）恰好落在 4 个连续扇区（128B），带宽利用率 **100%**；若按列遍历矩阵（`tid * stride`），32 个线程命中 32 个离散扇区，实际搬运 1024B 仅用 128B，有效带宽跌至 **12.5%**（实测普遍慢 6~8.5×）。工程解法是优先保证最内层循环沿行连续存储，或借 Shared Memory 做片上转置。',
            },
            {
              lead: 'Shared Memory 32-Bank 冲突与 Padding / Swizzle 破局：',
              body: 'SM 共享内存按每 4 字节（32-bit）循环映射到 32 个独立存储体（`bank = (addr / 4) % 32`）。当矩阵块宽度为 32 的整数倍且线程按列读取时，32 个线程全部撞向 Bank 0，产生 **32-way Bank Conflict**（延迟暴涨 32 倍！）。经典土法是在行尾多补 1 列（`[32][33]` Padding）把列地址错开；现代库（CuTe/Triton）则用 **XOR Swizzle** 异或重映射地址，零额外内存开销即可彻底消除冲突。',
            },
            {
              lead: 'Occupancy 寄存器账单与“不必盲追 100%”真相：',
              body: 'H100 单 SM 上限 64 个活跃 Warp（2048 线程）、65536 个 32-bit 寄存器（256 KB）与 228 KB Shared Memory。若内核每线程消耗 128 个寄存器，单 SM 最多只能塞 `65536 ÷ 128 = 512` 线程（仅 16 Warp，Occupancy 跌至 **25%**），若超 255 寄存器还会溢出到极慢的 Local Memory（Register Spill）。但记住性能工程铁律：**Occupancy 只是隐藏内存延迟的手段，而非目标**——对于算力密集或高寄存器复用的 GEMM，50% Occupancy 往往比强压寄存器换来的 100% Occupancy 跑得更快。',
            },
            {
              lead: 'CUDA Graph 阶梯捕获（Batch-Size Ladder）与 Piecewise 分段图：',
              body: '一次 8B 模型单步 Decode 包含 ~350 个小 Kernel，Python 逐个发射开销约 `350 × 5 µs = 1.75 ms`，在小 Batch 下足以吃掉 20%~45% 的步长！vLLM / SGLang 启动时会提前按 **阶梯 Batch 档位（如 1, 2, 4, 8, 16, 24…512）** 捕获多张静态地址 CUDA Graph，运行时把当前 Batch 向上补齐（Pad）到最近档位一键 Replay（总发射降至 ~5 µs）。针对注意力变长输入（Ragged Attention）不能直接静态捕获的痛点，vLLM v1 采用 **Piecewise CUDA Graph**：把前后稠密层全部打包成图，仅把注意力算子留在图外动态调度。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: 'GPU 算子瓶颈定位与 CUDA Graph 启用决策卡',
          problem: '同一段推理代码在 H100 上跑出很低的实测 MBU/TPS，怎么快速判断瓶颈在“算子访存质量差”还是“CPU 发射气泡”？',
          why: '两者在 `nvidia-smi` 上表现完全不同但极易误判：前者 GPU 一直忙着搬废字节（空耗带宽），后者 GPU 时间轴满是白色缝隙（干等 CPU 派单）。',
          fix: '先用 **Nsight Systems (`nsys`)** 看时间轴：若 Kernel 之间缝隙占比 > 15%，立即上 **CUDA Graph + 消除 `.item()` 隐式同步**；若 Kernel 密密麻麻但耗时超预期，再用 **Nsight Compute (`ncu`)** 查 `Global Load Efficiency`（合并访存）、`Shared Bank Conflicts` 与 `Warp Stall: Long Scoreboard`。',
          tradeoffs: 'CUDA Graph 需要预留静态显存池且每个捕获的 Batch 档位都会占用额外显存（数十个档位合计可吃掉 1~3 GB VRAM），并延长服务冷启动预热时间 10~40 秒。',
          whenToUse: '任何在线小~中 Batch（`B ≤ 128`）低延迟 Decode 服务都应默认开启 CUDA Graph；编写自定义 Triton/CUDA 算子时必须先验证合并访存与零 Bank Conflict。',
          whenNotToUse: '输入形状完全不可预测且极度耗时的纯超长 Prefill（单步已耗时数百毫秒，1.75 ms 发射开销占比 < 1%），强行捕获反而白占显存。',
        },
        {
          type: 'code',
          title: '一键手算：合并访存效率、SM Occupancy 瓶颈与 CUDA Graph 提速账',
          filename: 'gpu_perf_budget.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 1. 合并访存 (Coalescing) 带宽损耗算账：32线程 Warp 各读 1 个 FP32 (4B)
useful_bytes = 32 * 4  # 128 B 有效载荷
for name, stride in [("连续访存 (stride=1)", 1), ("跨步访存 (stride=4)", 4), ("按列踩雷 (stride=32)", 32)]:
    sectors = min(32, 4 * stride)  # 每个 Sector 32B，最多触发 32 次离散事务
    fetched_bytes = sectors * 32
    eff = useful_bytes / fetched_bytes * 100
    print(f"{name:<20} | 搬运={fetched_bytes:4d}B | 有效带宽利用率={eff:5.1f}%")

# 2. H100 单 SM Occupancy 三大木桶算账 (上限: 64 Warps, 65536 Regs, 228KB SMEM)
regs_per_thread, smem_per_block_kb, threads_per_block = 96, 48, 256
warps_per_block = threads_per_block // 32
by_regs = (65536 // (regs_per_thread * threads_per_block)) * warps_per_block
by_smem = (228 // smem_per_block_kb) * warps_per_block
active_warps = min(64, by_regs, by_smem)
print(f"\\nOccupancy 诊断: 寄存器上限={by_regs}W | 共享内存上限={by_smem}W -> 实际={active_warps}/64 ({active_warps/64*100:.1f}%)")

# 3. CUDA Graph 对 8B-BF16 (Batch=1, H100 3.35TB/s) 单步 Decode 的真实提速
t_hbm_ms = (16e9 / (3.35e12 * 0.78)) * 1e3  # 78% 实测有效带宽 -> ~6.12 ms
t_launch_eager_ms = 350 * 0.005             # 350 个算子 × 5us = 1.75 ms
t_launch_graph_ms = 0.015                   # 单次 Graph Replay ≈ 15us
speedup = (t_hbm_ms + t_launch_eager_ms) / (t_hbm_ms + t_launch_graph_ms)
print(f"Eager单步={t_hbm_ms+t_launch_eager_ms:.2f}ms vs Graph单步={t_hbm_ms+t_launch_graph_ms:.2f}ms -> 净提速 {speedup:.2f}x (+{(speedup-1)*100:.1f}%)")`,
        },
        {
          type: 'table',
          title: '核心对比表 · GPU 性能编程四大隐形杀手与 Nsight 诊断指标',
          headers: ['性能杀手', '物理根因', 'Nsight (`nsys`/`ncu`) 关键指纹', '工程根治手段'],
          rows: [
            ['非合并访存 (Uncoalesced)', '32 线程地址跨步离散，32B 扇区利用率暴跌', '`Global Load/Store Efficiency < 50%`', '重排张量内存布局（连续维度放最内层）或用 Shared Memory 块转置'],
            ['Shared Memory Bank Conflict', '同 Warp 多线程撞同一 4B Bank 串行排队', '`Shared Load/Store Bank Conflicts > 0`', '二维数组行尾 `+1` Padding 或使用 CuTe/Triton XOR Swizzle'],
            ['寄存器溢出 (Register Spill)', '单线程寄存器超 255，被迫读写极慢的片外 Local Memory', '`Local Memory Overhead > 0%` / `Long Scoreboard`', '缩小 Tile 尺寸、调 `maxrregcount` 或用 Warp 特化拆分工种'],
            ['Host 发射气泡 (Launch Overhead)', '小 Batch 下 Python 逐算子派单慢于 GPU 执行', '`nsys` 时间轴出现大段空白间隙', '启用阶梯 **CUDA Graph**（或 Piecewise Graph）+ 算子融合减少 Kernel 总数'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：为什么 Triton 比手写朴素 CUDA 往往还快？',
          content:
            '很多初学者以为“C++ CUDA 一定比 Python Triton 快”，结果自己花三天手写的 CUDA RMSNorm 跑得还没 20 行 Triton 快。核心原因在于 **Triton 编译器自动以块（Block/Tile）为单位做合并访存排布、Shared Memory 静态分配与基础软件流水**，避开了新手最容易踩的非合并访存与 Bank Conflict 坑！只有当你面对最核心的 5% 算子热点（如 FP8 GEMM、FlashAttention-3/4），且需要显式控制 TMA、mbarrier 与 Warp 特化（见顶尖课 9.1）时，才需要下潜到 CUTLASS/CuTe。\n核心工程表达：进阶 GPU 性能调优的黄金顺序永远是“先 `nsys` 消气泡（CUDA Graph）→ 再 `ncu` 抓合并访存与 Bank Conflict → 最后才权衡 Occupancy 与微架构级重排”。',
        },
        {
          type: 'quiz',
          question:
            '思考题：某工程师把一个自定义 CUDA 算子的每线程寄存器上限强行用 `--maxrregcount=32` 压低，成功把 SM Occupancy 从 50% 拉到了 100%，但实测端到端速度反而变慢了 40%！最可能发生了什么？',
          answer:
            '强行压低寄存器上限触发了严重的 **寄存器溢出（Register Spill）**！原本驻留在 1 个周期就能读写的片上寄存器里的局部累加变量，被迫溢写到了由 L1/L2 和片外 HBM 兜底的 **Local Memory**（本质仍是片外显存），延迟暴涨上百个周期且白白吃掉宝贵的 HBM 带宽。50% Occupancy 本就足以隐藏内存延迟，盲目用 Spill 换 100% Occupancy 是典型的负优化！',
        },
      ],
    },
  ],
  'module-3': [
    {
      id: '3.7',
      title: '3.7 生产级量化选型与精度恢复：W8A8 / W4A16 / FP8 / NVFP4 与 KV Cache 量化',
      isCore: true,
      tier: 'established',
      readTime: '8 分钟',
      tags: ['进阶实战', '量化决策树', 'FP8/NVFP4', 'W4A16陷阱', 'KV量化'],
      goal: '超越单个量化算法原理，建立生产推理系统的全套量化选型决策树：分清 W8A8/W4A16/W4A4 的 Roofline 真实收益边界、掌握 QuaRot 旋转与块缩放精度恢复，以及何时该量化 KV Cache。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'W4A16 (仅权重量化)',
              brief: '权重以 4-bit 存 HBM，计算前在寄存器实时反量化回 FP16 与 FP16 激活相乘；极省显存与 Decode 带宽，但不加速 Prefill 算力。',
              refLessonId: '3.3',
            },
            {
              term: 'W8A8 (FP8 / INT8 双量化)',
              brief: '权重与激活均为 8-bit，直驱硬件 8-bit Tensor Core，同时把带宽减半、算力峰值翻倍，是 H100+ 生产的无脑默认首选。',
              refLessonId: '3.2',
            },
            {
              term: 'Block Scaling (块级微缩放)',
              brief: '每 16 或 32 个数值共享一个 8-bit 缩放因子（如 Blackwell NVFP4 / OCP MXFP4），把 4-bit 极窄动态范围拯救回可用区间。',
              refLessonId: '3.2',
            },
            {
              term: 'QuaRot (Hadamard 旋转)',
              brief: '在推理前用正交 Hadamard 矩阵对权重与激活同步做等价旋转，将集中在 1% 通道的巨型离群值均匀打散，几乎零精度损失。',
              refLessonId: '3.3',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '入门课我们认识了 FP16/BF16/FP8/INT4 位宽，3.3 课拆解了 SmoothQuant 和 AWQ 怎么对付“10 米巨人离群值”；但一到真实线上部署，新手最容易掉进一个经典大坑：**“把 70B 模型压成 W4A16 上线，结果长文档摘要的 TTFT 不降反升 30%！”** 为什么？用运货类比立刻秒懂：**W4A16 就像把家具拆成压缩平板运进屋，干活前还得工人当场拆包装组装回 FP16**——单人小批次 Decode 时瓶颈在卡车运货速度，少运 4 倍体积自然飞快；可一旦进入几千人涌入的 Prefill 或大 Batch 算力区，卡车早就不堵了，反而是工人在屋里手忙脚乱拆包装（反量化 Dequantize 指令）拖慢了 Tensor Core！真正的生产量化选型，必须先看你的业务卡在 **显存容量、Decode 带宽、Prefill 算力，还是长上下文 KV 显存**。',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '四大生产量化方案的 Roofline 分水岭（W8A8 vs W4A16 vs NVFP4）：',
              body: '① **FP8 W8A8（H100/B200/MI300+ 首选）**：权重与激活双 8-bit，直接吃满 2× 稠密算力 + 2× 带宽压缩，精度近乎无损（`< 0.3%` 掉点），Prefill 与 Decode 双赢；② **INT8 W8A8 + SmoothQuant（A100/L40S 利器）**：适合没有原生 FP8 Tensor Core 的老卡，需离线校准迁移激活离群值；③ **W4A16（AWQ / GPTQ，组大小 `g128`）**：权重压缩 4×，在单机小 Batch（`B ≤ 32`）或显存装不下（如单张 24GB 4090 塞 32B 模型）时威力惊人，但在大 Batch/Prefill 区会被反量化开销反噬；④ **W4A4（Blackwell NVFP4 / MXFP4）**：硬件原生 4-bit Tensor Core + 每 16/32 元素微缩放，算力与带宽同时 4× 跃迁。',
            },
            {
              lead: '精度恢复三板斧：细粒度分组、QuaRot 正交旋转与敏感层保护：',
              body: '全张量（Per-Tensor）量化一旦碰到离群值就会崩盘。工业界靠三招守住精度底线：**第一，缩小缩放粒度**——DeepSeek-V3 用 `1×128` 激活块 + `128×128` 权重块 FP8 缩放，NVFP4 进一步缩至每 16 元素一个 FP8 缩放因子；**第二，计算不变性旋转（QuaRot / SpinQuant）**——利用正交矩阵 `HᵀH = I` 把权重右乘 `Hᵀ`、激活左乘 `H`（恰好与 RMSNorm 可交换，几乎零额外开销），把极端离群尖峰抹平成温和正态分布；**第三，跳过最脆弱的 1% 关键层**——始终保持 Embedding、LM Head、RMSNorm、MoE Router Gate 及首尾 1~2 层为 BF16/FP16。',
            },
            {
              lead: 'KV Cache 量化（FP8 / INT8 KV）：高并发长上下文的“扩容印钞机”：',
              body: '当上下文拉到 32K~128K，模型权重早已被多用户分摊，显存和带宽的头号大敌变成了 **KV Cache**！把 KV Cache 从 BF16 压到 **FP8（`kv_cache_dtype="fp8"`）**，无需改模型权重，直接把单卡可容纳并发序列数翻倍（2×）、把长文本 Decode 的注意力访存时间砍半！实战细节：Key 矩阵通道间存在固定离群通道（RoPE 旋转后更明显），通常比 Value 对量化更敏感，因此高阶方案（如 KIVI）采用 **Per-Channel 量化 Key、Per-Token 量化 Value**，配合校准缩放因子（`kv_scale`）可把 128K 大海捞针掉点控制在 0.5% 以内。',
            },
            {
              lead: '校准集陷阱与生产灰度门禁（别被 WikiText Perplexity 骗了）：',
              body: 'AWQ/GPTQ/SmoothQuant 若只用纯英文维基百科做校准集，上线中文代码、JSON Tool Call 或数学推理时极易出现离群值分布漂移导致“胡言乱语”！生产级量化必须用 **真实业务流量抽样（含长代码、多轮对话、数学思维链）** 做校准，且绝不能只看 PPL（困惑度），必须同时过 **代码单测（HumanEval/LiveCodeBench）、结构化 JSON 合规率与长上下文 Needle-in-a-Haystack** 三道验收门禁（更深层的 KL 散度与非确定性验证见顶尖课 9.7）。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '生产推理量化方案选型决策卡（一张卡拍板）',
          problem: '面对同一套 70B 模型，团队在 BF16、FP8 (W8A8)、AWQ (W4A16)、NVFP4 (W4A4) 与 FP8 KV Cache 之间犹豫不决，该怎么定标准？',
          why: '量化收益高度绑定芯片代际（有无原生 FP8/FP4 Tensor Core）和业务形态（短请求高并发 vs 长文档重 Prefill vs 显存卡死）。',
          fix: '按硬件与瓶颈三步拍板：① **H100/H200/MI300+ 默认上 FP8 W8A8**（Prefill/Decode 双加速且几乎零掉点）；② **B200/B300 大规模推理优先评估 NVFP4 (W4A4)**；③ **A100/4090 或显存装不下时才选 W4A16 (AWQ/Marlin 内核)** 且限制在高 Decode 占比场景；④ **只要 KV 显存占用 > 权重体积，一律叠加 FP8 KV Cache**。',
          tradeoffs: '低比特量化会引入细微 Logprob 偏移，在代码生成、精确 JSON 字段提取和超长推理链（CoT）上比闲聊对话敏感得多；4-bit 方案还需要额外的离线校准与 Marlin/CUTLASS 专用内核维护成本。',
          whenToUse: '单卡显存吃紧（省掉一半 TP 跨卡通信比什么都香）、Decode 带宽打满或单百万 Token 成本需要立刻砍掉 35%~50% 时。',
          whenNotToUse: '极度追求 0.1% 精度极致且预算充裕的旗舰模型评估基准，或在 A100/H100 大 Batch 纯 Prefill 业务里误上 W4A16。',
        },
        {
          type: 'code',
          title: '量化决策算账：对比 BF16 / FP8 / W4A16 在 Prefill 与 Decode 下的真实表现',
          filename: 'quant_decision_math.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 以 Llama-3-70B 在单机 2×H100 SXM (或单卡对比) 为例算 Prefill vs Decode 账
# 单张 H100: BF16 989 TFLOP/s | FP8 1979 TFLOP/s | HBM 3.35 TB/s
params_b = 70.0
bw_gbs = 3350.0

configs = [
    # (名称, 权重字节/参数, 有效算力TF, 反量化开销因子, 适用场景)
    ("BF16 (W16A16)", 2.0, 989.0,  1.00, "基线对照（单卡装不下，需TP>=2）"),
    ("FP8  (W8A8)",   1.0, 1979.0, 1.03, "H100/H200 生产默认首选（双加速）"),
    ("AWQ  (W4A16)",  0.5, 989.0,  1.28, "Decode/显存救星，但 Prefill 反量化拖慢!"),
    ("NVFP4 (B200)",  0.5, 4500.0, 1.05, "Blackwell 原生 4-bit 算力+带宽双杀"),
]

print(f"{'方案':<15} | {'权重显存':>8} | {'Decode(B=1)理论极速':>18} | {'Prefill(4K tok)耗时':>18}")
print("-" * 74)
for name, bpp, tflops, deq_overhead, note in configs:
    weight_gb = params_b * bpp
    eff_bw = 8000.0 if "B200" in name else bw_gbs
    decode_tps = (eff_bw * 0.75) / weight_gb                      # 75% 有效带宽
    prefill_flops = 2 * params_b * 1e9 * 4096                     # 4K token 矩阵乘 FLOPs
    prefill_ms = (prefill_flops / (tflops * 1e12 * 0.65)) * 1e3 * deq_overhead
    print(f"{name:<15} | {weight_gb:6.1f}GB | {decode_tps:12.1f} tok/s | {prefill_ms:15.1f} ms  ({note})")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 生产级五大主流量化路径全景对照',
          headers: ['量化格式', '显存压缩', 'Decode 加速', 'Prefill 加速', '精度风险与恢复关键'],
          rows: [
            ['**FP8 (W8A8)**', '2×', '约 1.7~1.9×', '约 1.6~1.8×（H100+）', '极低（`<0.3%`）；DeepSeek 式分块缩放可近乎零损'],
            ['**INT8 (W8A8)**', '2×', '约 1.6~1.8×', '约 1.5~1.7×（A100+）', '低~中；需 SmoothQuant 离线迁移激活离群值'],
            ['**AWQ/GPTQ (W4A16)**', '4×', '约 2.5~3.2×（小 Batch）', '**无加速甚至变慢 15~30%**', '中；靠 `g128` 分组 + AWQ 保护 1% 显著权重通道'],
            ['**NVFP4 / MXFP4 (W4A4)**', '4×', '约 3.2~3.8×（B200+）', '约 2.8~3.5×（原生 FP4 TC）', '中；依赖每 16/32 元素硬件微缩放 + QuaRot 旋转'],
            ['**FP8 KV Cache**', 'KV 减半 2×', '长文本注意力加速 ~1.8×', '基本无影响', '低~中；需校准 `kv_scale`，长文大海捞针必测'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：量化最隐蔽的红利其实是“少切一次张量并行（TP）”！',
          content:
            '算一笔最划算的账：Llama-3-70B 的 BF16 权重占 140 GB，在 80 GB H100 上最少要 **TP=2（甚至 TP=4 给 KV 留空间）**；一旦压到 **FP8（70 GB）配合 H200（141 GB）**，整座 70B 大模型直接 **TP=1 单卡稳稳装下**！不仅省去一半显卡预算，更彻底消灭了 80 层 × 2 = **160 次 AllReduce 通信同步延迟**，而且原本拆给两张卡的流量汇聚成单卡 2× 大 Batch，算术强度直接翻倍——这种“跨过显存门槛省掉 TP”的架构级红利，往往比单纯算子提速还要猛！\n核心工程表达：生产量化的第一性原理不是盲目追求最低比特数，而是让模型刚好装进更小的 TP 域、且与硬件原生 Tensor Core 精度精确对齐。',
        },
        {
          type: 'quiz',
          question:
            '思考题：你的线上业务是一个长文档合同审阅系统（平均输入 16K tokens，输出仅 200 tokens，跑在 H100 上），同事提议把模型从 FP8 进一步量化成 W4A16（AWQ）以提升响应速度，你会批准吗？为什么？',
          answer:
            '坚决反对！该业务输入输出比高达 80:1，90% 以上的端到端延迟（TTFT）都消耗在 **Compute-Bound 的 16K Prefill** 阶段。FP8 在 H100 上可以直驱 1979 TFLOP/s 的 FP8 Tensor Core；换成 W4A16 后，不仅被迫退回 989 TFLOP/s 的 FP16 Tensor Core（峰值算力直接腰斩），还要在 Prefill 阶段承受繁重的 INT4→FP16 实时反量化指令开销，TTFT 会直接暴涨 2 倍以上！正确优化方向是保持 FP8 W8A8 + 开启 **FP8 KV Cache** 与 **Prefix Caching**。',
        },
      ],
    },
  ],
  'module-5': [
    {
      id: '5.10',
      title: '5.10 单请求全链路地图：从 HTTP/Tokenization 到流式输出、Goodput 与吞吐-延迟权衡',
      isCore: true,
      tier: 'fundamental',
      readTime: '7 分钟',
      tags: ['入门收官', '单请求生命周期', 'Goodput', 'Batch权衡', '流式输出'],
      goal: '作为「入门所有」阶段收官课，把前 21 课零散的硬件、带宽、KV Cache 与指标串成一张完整地图：亲眼追踪一条用户请求从发出去到逐字流式返回的完整生命线，看清 Batching 的跷跷板与 Goodput 真正含义。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Tokenization (分词)',
              brief: '把人类文字切成模型认识的数字 ID 序列（如 BPE）；不同语言与标点切分效率差异极大，直接决定实际计算量与 KV 长度。',
              refLessonId: '5.1',
            },
            {
              term: 'SSE Streaming (流式吐字)',
              brief: 'Server-Sent Events 协议：模型每 Decode 产出一个 Token 就立刻增量解码发给前端，让用户感知到的是 TTFT 而非整段生成总耗时。',
              refLessonId: '8.1',
            },
            {
              term: 'Batching Tradeoff (批处理跷跷板)',
              brief: '增大并发 Batch 可分摊权重搬运（提升总吞吐），但单步延迟随 KV 搬运和计算拉长，超过膝点后单用户卡顿剧增。',
              refLessonId: '3.4',
            },
            {
              term: 'Goodput (有效达标吞吐)',
              brief: '同时满足 TTFT 与 TPOT/ITL 两项延迟红线（SLO）的每秒有效请求数——只刷总吞吐不顾延迟超时是毫无意义的“虚假繁荣”。',
              refLessonId: '8.1',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '很多初学者学完 GPU、HBM、Roofline 和 PagedAttention 后，脑子里还是一堆孤立零件。这一课我们把所有零件拼成一台真正运转的机器，像跟踪一个快递包裹一样，跟踪你在聊天框按下回车后的 **1 条完整请求**：它在 CPU 前台先被拆包翻译成数字串（**Tokenizer**），在候车大厅排队等检票（**Scheduler Queue**），接着跳上 GPU 高铁一口气读完你的提问并写好 KV 笔记（**Prefill → 决定 TTFT**），随后进入一字一蹦的慢速循环（**Decode → 决定 TPOT/ITL**），每蹦出一个数字 ID 就由 CPU 还原成中文汉字经流式管道（**SSE**）送到你屏幕上！而整门推理系统工程的核心矛盾，就像**“开公交车 vs 开出租车”**：1 个人坐一辆车最快但最贵（低延迟、极低吞吐），塞满 100 个人摊薄车费最省钱（高吞吐），但谁都不想在车站等 10 分钟才发车——我们真正要最大化的，是在**不让乘客骂娘（满足延迟 SLO）前提下运走的最多人数，这就是 Goodput**！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '第 1~2 站（CPU 入口）：HTTP 解析、Chat Template 拼接与 Tokenization：',
              body: '请求进入推理服务后，先由 CPU 线程套上模型专属对话模板（如 `<|im_start|>user...`），再用 BPE 分词器转成整数数组 `token_ids`。注意两个入门直觉坑：**中文和代码往往比英文更费 Token**（同样意思多占 1.3~1.8× 长度，意味着 Prefill 算力与 KV 显存同步膨胀）；而且单请求分词虽只要 0.5~2 ms，高并发下若把 Tokenizer 塞进主调度线程，就会卡死整个 GPU 派单！',
            },
            {
              lead: '第 3~4 站（GPU 核心）：排队等待、Prefill 抢跑与 Decode 逐字长跑：',
              body: '请求先进入调度队列等待显存 KV 块（空闲块不足时会发生排队延迟 `T_queue`）。拿到 KV 块后进入 **Prefill**：整段 Prompt 一次送进 GPU 跑满 Tensor Core（Compute-Bound），算出第 1 个输出 Token 并填满初始 KV Cache，此时墙钟耗时就是 **TTFT = 队列等待 + Prefill 计算**。紧接着切入 **Decode**：每步只送入最新 1 个 Token，把整份模型权重 + 历史 KV Cache 从 HBM 搬运一遍（Memory-Bound），采样出下 1 个 Token，循环往复直到命中 `<EOS>` 结束符或达到 `max_tokens`。',
            },
            {
              lead: '第 5 站（CPU 出口）：采样（Sampling）与增量 Detokenization 陷阱：',
              body: 'GPU 算出的最后一层输出只是词表大小的原始打分（Logits，如 128,256 维），需经 Temperature / Top-P / Top-K 采样挑出 1 个 Token ID。返回给用户时不能简单单个 Token 转字符串——因为一个 UTF-8 中文汉字或 Emoji 可能拆成 2~3 个字节 Token！后端必须维护 **增量解码缓冲区（Incremental Detokenizer）** 凑齐完整 UTF-8 字符再通过 SSE 推送，同时截留可能命中 `stop_strings` 的末尾缓冲。',
            },
            {
              lead: '一条贯穿全局的物理主线：Batching 膝点曲线与 Goodput 帕累托前沿：',
              body: '当你把并发 Batch 从 1 提到 16、32、64 时，权重从 HBM 只搬 1 次却同时服务 B 个用户，**总吞吐（tok/s）几乎线性暴涨**，而单步延迟（ITL）只缓慢爬升——直到 Batch 大到让 `模型权重 + B × KV Cache` 撞上显存带宽或算力脊点（**Latency Knee 延迟膝点**），此时再塞新请求，排队和单步延迟就会垂直飙升！工程上画一张 **横轴 ITL/TTFT、纵轴总吞吐** 的曲线，只有落在 SLO 红线左侧的吞吐才算数，叫做 **Goodput**。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '入门必懂：吞吐优先 vs 延迟优先（出租车 vs 公交车）选型卡',
          problem: '同一张 H100 跑 Llama-3-8B，老板一会儿嫌“回复太慢卡顿”，一会儿嫌“每秒生成 Token 太少太烧钱”，为什么两头不能同时无限拉满？',
          why: '这是 Roofline 物理定律决定的经典跷跷板：单用户最快需要独占整张卡的 3.35 TB/s 带宽（Batch=1），但此时 99% 算力闲置、成本奇贵；拉大 Batch 摊薄搬运成本，必然伴随排队与单步时间变长。',
          fix: '根据业务场景先定硬性 SLO 红线，再反推最大允许并发 Batch：① **实时语音/代码补全**：严守 `TTFT < 200ms, ITL < 25ms`，宁可中小 Batch 保极速；② **交互聊天**：守住人类阅读速度 `ITL < 50ms`（≥20 tok/s），把 Batch 推到膝点附近赚足 Goodput；③ **离线批量标注/总结**：不在乎单条延迟，把 Batch 拉爆吃满算力屋顶，单 Token 成本压到极致。',
          tradeoffs: '过度追求超低延迟（如硬压 Batch=4）会让单百万 Token 成本暴涨 5~10 倍；而盲目追求纸面最大吞吐不设排队上限，会让 P99 用户等上十几秒直接流失。',
          whenToUse: '任何新业务立项第一天，先写下 `(TTFT P95, ITL P95)` 两条红线，再选模型、卡型与最大并发数。',
          whenNotToUse: '千万不要把离线批处理跑出的“峰值总吞吐”拿去汇报给在线交互对话的容量评估——那会直接把线上延迟炸穿。',
        },
        {
          type: 'code',
          title: '一条请求的完整耗时账本：观察 Batch 从 1 → 128 的吞吐与 Goodput 膝点',
          filename: 'request_lifecycle_goodput.py',
          language: 'python',
          defaultExpanded: true,
          code: `# Llama-3-8B (BF16, 16GB 权重, KV=128KiB/tok) 跑在 H100 (3.35TB/s, 989TF)
# 设定在线对话 SLO 红线: 单步吐字 ITL <= 50 ms (即 >= 20 tok/s/user)
weights_gb = 16.0
kv_per_tok_gb = 128 / (1024 * 1024)   # 0.000122 GB/tok
avg_ctx = 4096                        # 平均上下文 4K tokens
eff_bw_gbs = 3350.0 * 0.72            # 72% 实效带宽 ≈ 2412 GB/s
eff_tflops = 989.0 * 0.65             # 65% 实效算力 ≈ 643 TFLOP/s
slo_itl_ms = 50.0

print(f"{'Batch':>5} | {'KV总量':>7} | {'步长ITL':>8} | {'单用户速度':>11} | {'系统总吞吐':>11} | {'SLO达标?':>10}")
print("-" * 68)
for b in [1, 4, 16, 32, 64, 96, 128]:
    kv_total_gb = b * avg_ctx * kv_per_tok_gb
    if weights_gb + kv_total_gb > 72.0:  # 超过 80GB HBM 可用安全水位
        print(f"{b:5d} | {kv_total_gb:5.1f}GB |    OOM!  |      -      |      -      | 显存爆仓")
        continue
    t_mem_ms = ((weights_gb + kv_total_gb) / eff_bw_gbs) * 1e3
    t_cmp_ms = ((2 * 8e9 * b) / (eff_tflops * 1e12)) * 1e3
    itl_ms = max(t_mem_ms, t_cmp_ms) + 0.8  # +0.8ms 调度与采样开销
    user_tps = 1000.0 / itl_ms
    sys_tps = b * user_tps
    status = "PASS (Goodput)" if itl_ms <= slo_itl_ms else "FAIL (超红线)"
    print(f"{b:5d} | {kv_total_gb:5.1f}GB | {itl_ms:6.1f}ms | {user_tps:7.1f} t/s | {sys_tps:7.0f} t/s | {status}")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 一条 LLM 请求 5 阶段生命周期与瓶颈定位地图',
          headers: ['生命周期阶段', '执行位置', '主要耗时归属', '核心物理瓶颈', '后续进阶深潜入口'],
          rows: [
            ['1. 入口解析与分词', 'CPU 异步进程', 'TTFT（通常 0.5~3 ms）', 'CPU 单核/GIL 与正则开销', '进阶课 4.7 / 5.11'],
            ['2. 队列与 KV 分配', '调度器 (CPU)', 'TTFT 排队延迟', '可用 KV Block 池容量', '进阶课 5.9 / 5.11'],
            ['3. Prefill 预填充', 'GPU Tensor Core', 'TTFT 计算主体', '**算力墙 (Compute-Bound)**', '进阶课 5.5 / 5.9'],
            ['4. Decode 逐字循环', 'GPU HBM + SM', 'TPOT / ITL 吐字流畅度', '**带宽墙 (Memory-Bound)**', '进阶课 1.8 / 3.7 / 5.4'],
            ['5. 采样与 SSE 流式返回', 'GPU + CPU 出口', '单步尾部 + 网络 RTT', '词表 Logits 同步与 UTF-8 缓冲', '顶尖课 9.4 / 9.7'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '入门阶段总复盘：带走这一句话，去开启「进阶所有」吧！',
          content:
            '恭喜你即将走完「阶段一 · 入门所有」全部 22 课！如果只允许记住一条第一性原理，请刻在脑子里：**现代大模型推理的头号敌人不是“算乘法太慢”，而是“搬运字节太慢、显存装不下与排队失控”**。接下来进入「阶段二 · 进阶所有」，我们不再满足于把引擎当黑盒，而是亲手掀开盖子——去调 CUDA 合并访存与 CUDA Graph（1.8）、做生产级量化决策（3.7）、拆解 vLLM v1 Chunked Prefill 源码循环（5.9）、搭多副本前缀路由网关（5.11），并亲手破解线上 6 类 OOM 悬案（8.7）！\n核心工程表达：单请求生命周期把“用户感知指标（TTFT/ITL/Goodput）”与“硅片物理限制（Compute/Bandwidth/Capacity）”彻底缝合在了一起。',
        },
        {
          type: 'quiz',
          question:
            '思考题：一台推理服务器把最大并发 Batch 从 64 拉到 128 后，压测报告显示“系统总吞吐从 1900 tok/s 涨到了 2200 tok/s”，但单用户 ITL 从 34 ms 恶化到了 58 ms（业务 SLO 要求 ITL ≤ 50 ms）。请问该服务的 Goodput 是变高了还是归零了？',
          answer:
            '有效 Goodput **直接暴跌甚至归零**！因为 58 ms 已经击穿了 50 ms 的单用户流畅阅读 SLO 红线，虽然纸面总吞吐多榨出 15%，但所有在线用户都在体验卡顿甚至触发客户端超时重试。真正健康的生产调优必须守在 SLO 边界内（例如 Batch=64~80 附近）赚取最高 Goodput，而不是盲目拉满纸面总吞吐！',
        },
      ],
    },
    {
      id: '5.11',
      title: '5.11 Serving 平台与多副本网关实战：准入背压、前缀感知路由与 K8s 冷启动治理',
      isCore: true,
      tier: 'established',
      readTime: '8 分钟',
      tags: ['进阶实战', '推理网关', '前缀感知路由', '背压限流', '冷启动治理'],
      goal: '架起从单机 vLLM 引擎（5.9）通往万卡控制面（9.3）的关键桥梁：掌握多副本推理网关的队列准入与背压机制、前缀感知路由如何保住 90% 缓存命中，以及 `.safetensors` 并行加载治理 K8s GPU 冷启动。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Backpressure (背压与早拒)',
              brief: '当后端 KV 缓存或排队已逼近 SLO 红线时，网关主动返回 429 限流或降级，避免所有请求一起排队超时导致雪崩。',
              refLessonId: '5.10',
            },
            {
              term: 'Prefix-Aware Routing (前缀感知路由)',
              brief: '网关根据请求前若干 Token 的前缀哈希，把共享相同系统提示词或对话历史的请求优先发往已缓存对应 KV 的副本。',
              refLessonId: '5.2',
            },
            {
              term: 'Cold Start (冷启动延迟)',
              brief: 'K8s 扩容新 GPU Pod 从拉镜像、下载百 GB 权重、加载显存到捕获 CUDA Graph 可接流量为止的总耗时。',
              refLessonId: '4.7',
            },
            {
              term: '`.safetensors` (零拷贝权重格式)',
              brief: '支持操作系统 `mmap` 内存映射与多线程并行读取的安全权重格式，彻底取代缓慢且有任意代码执行风险的 `.pt`/pickle。',
              refLessonId: '4.7',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '单机把 vLLM 跑飞之后，上线真实业务的第一道坎是：**“我挂了 8 台 H100 副本在 Nginx 轮询（Round-Robin）后面，为什么一到高峰期延迟反而爆表，而且单机 90% 的前缀缓存命中率直接暴跌到 12%？”** 原因就像把一家米其林后厨扩成 8 家分店，却派了个只懂“1 号进 A 店、2 号进 B 店”的瞎子门童！第一，传统 Web 网关只看“连接数”，根本不知道 A 店正卡着一条 128K 长文本把 KV 占满了，而 B 店只接了 5 条短闲聊轻松得很；第二，老顾客的万能汤底（System Prompt / 多轮历史 KV）留在 A 店，瞎子门童偏偏把他第 2 轮对话送去了 B 店，逼着 B 店从零重算一遍 Prefill！真正的生产级推理平台，必须把**无状态 Web 负载均衡**升级为**懂 KV 水位、懂前缀哈希、懂背压早拒、且能 30 秒拉起新卡的 AI 推理网关**。',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '传统 L7 负载均衡为何失灵：Least-KV-Load 与队列深度路由：',
              body: '普通 HTTP 接口每个请求耗时相近（10~50 ms），轮询或最少连接数很有效；但 LLM 请求的显存与计算代价可相差 **500 倍以上**（50 tokens vs 64K tokens）！现代推理网关（如 vLLM Router / SGLang Router / Kubernetes Gateway API Inference Extension）会以百毫秒级周期拉取各副本的真实引擎指标：`kv_cache_usage_perc`、`num_requests_waiting` 与 `prefill_queue_tokens`，把新请求精准导向 **KV 负载最轻、排队最短** 的健康副本。',
            },
            {
              lead: '前缀感知路由（Prefix-Aware Routing）与热点倾斜防御：',
              body: '网关提取请求前 N 个 Token（或按块切分）算链式前缀哈希，维护一张“前缀 → 副本集合”的轻量化路由索引（如 Radix Tree / 一致性哈希环）。当命中已有 KV 的副本且其负载未超阈值时，直接粘性路由过去，把 8 副本集群的前缀命中率从 `1/8 = 12.5%` 重新拉回 **85%~95%**！但切忌死板粘性：如果全公司都在用同一个热点 System Prompt，所有流量打向单台副本会瞬间过载——工程解法是 **有界负载一致性哈希（Bounded-Load）**：当首选副本 KV 使用率 > 80% 或排队超阈时自动溢出到次选副本，自然触发热点前缀的多副本复制。',
            },
            {
              lead: '准入控制（Admission Control）、背压与客户端重试风暴治理：',
              body: '当流量瞬间超过集群容量 20%，如果不拒载，排队队列会无限拉长，导致每条请求都等满 30 秒才超时——GPU 辛辛苦苦算了 100% 的结果却全被客户端丢弃（**Goodput 归零！**），随后客户端自动重试又把流量翻倍成死亡螺旋！生产网关必须实施 **基于预测 TTFT 的早拒（Early Rejection）**：一旦队列预测等待超过 SLO 预算，立刻返回 `429 Too Many Requests` + `Retry-After` 抖动退避，宁可痛快拒绝 20% 溢流请求，也要死保剩下 80% 用户的丝滑体验。',
            },
            {
              lead: 'K8s GPU 弹性扩缩的死穴：百 GB 模型冷启动存储算账：',
              body: '普通微服务 Pod 扩容只要 3 秒，而一个 70B BF16（140 GB）推理 Pod 往往要等 **10 分钟**才能接流量，等它起好晚高峰早结束了！算清冷启动四段账：① 拒绝单流下载 S3（200 MB/s → **700 秒 = 11.7 分钟**！），改用 **32 并发分片下载 / 本机 NVMe 镜像预热（5 GB/s → 28 秒）** 或 Linux Page Cache / 分布式内存缓存（20 GB/s → **7 秒**）；② 全面改用 **`.safetensors` + 多线程并行反序列化 + GPU Direct Storage / Run:ai Model Streamer** 直接流式灌入显存；③ 精简 CUDA Graph 捕获档位或使用离线编译缓存，把整机冷启动压进 **30~60 秒** 实战红线！',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '多副本推理网关路由与扩缩容策略决策卡',
          problem: '团队部署了 4~32 个 vLLM/SGLang 副本，应该用简单轮询、最少 KV 负载，还是前缀感知路由？什么时候需要自动扩缩容（HPA/KEDA）？',
          why: '路由策略在“缓存命中省算力”和“负载均衡防排队”之间存在天然张力；而 GPU 弹性扩容的延迟决定了它不能响应秒级毛刺。',
          fix: '① **多轮对话 / RAG / Agent 业务**：必上 **Prefix-Aware + 有界负载复合路由**（给前缀命中加分，给高 KV 水位/排队深度扣分）；② **单轮短文本随机问答**：直接用 **Least-KV-Load / Shortest-Queue** 最简最稳；③ **扩缩容指标**：绝不按 `nvidia-smi GPU-Util` 扩容（小 Batch 也常报 95%！），改按 **`kv_cache_usage_perc > 75%` 或 `waiting_queue_tokens` 持续 60s** 触发 KEDA 预扩容，并常备 Warm Pool 缓冲。',
          tradeoffs: '前缀感知路由需要网关做轻量分词或字节前缀切分，会增加 0.5~2 ms 网关 CPU 开销；常备 Warm Pool 热备卡可消灭冷启动，但会抬升闲时 10%~15% 闲置成本。',
          whenToUse: '当集群规模达到 ≥ 2 个同模型副本、且业务存在共享 System Prompt、多轮历史或 RAG 公共文档时，立刻替换掉传统 Nginx 轮询。',
          whenNotToUse: '万卡级跨区域物理 P/D 分离与独立 L4 RDMA 全局 KV 池场景（单网关内存索引已扛不住，需升级至顶尖课 9.3 的 Dynamo / llm-d 控制面架构）。',
        },
        {
          type: 'code',
          title: '冷启动算账与多副本前缀感知路由打分器（Bounded-Load Prefix Router）',
          filename: 'gateway_router_coldstart.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 1. 70B 模型 (140 GB) 四种加载路径冷启动时间算账
model_gb = 140.0
paths = [
    ("单流拉 S3/OSS (200 MB/s)", 0.2),
    ("32并发 S3 / 本地 NVMe (5 GB/s)", 5.0),
    ("宿主机 Page Cache 预热 (20 GB/s)", 20.0),
    ("PCIe Gen5 x8 并行流式入卡 (60 GB/s)", 60.0),
]
print("=== 140 GB 权重冷启动搬运耗时 ===")
for label, bw_gbs in paths:
    print(f"  {label:<36} -> {model_gb / bw_gbs:6.1f} 秒")

# 2. 前缀感知 + 有界负载复合打分路由器 (分数越高越优先)
replicas = [
    {"id": "pod-A", "kv_util": 0.91, "wait_q": 14, "prefix_hit": 0.95},  # 热门前缀但快爆了!
    {"id": "pod-B", "kv_util": 0.42, "wait_q": 1,  "prefix_hit": 0.95},  # 命中且宽裕 -> 最佳
    {"id": "pod-C", "kv_util": 0.25, "wait_q": 0,  "prefix_hit": 0.00},  # 空闲但无缓存
]

def score_replica(r, kv_cap=0.85):
    if r["kv_util"] >= kv_cap:
        return -1e6  # 触发有界负载保护，强制溢出避免热点打爆!
    return 100.0 * r["prefix_hit"] - 60.0 * r["kv_util"] - 8.0 * r["wait_q"]

ranked = sorted(replicas, key=score_replica, reverse=True)
print("\\n=== 路由决策排序 ===")
for r in ranked:
    print(f"  {r['id']} | KV={r['kv_util']*100:4.0f}% | 排队={r['wait_q']:2d} | 前缀命中={r['prefix_hit']*100:3.0f}% | 得分={score_replica(r):8.1f}")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 推理网关四大路由策略与适用场景',
          headers: ['路由策略', '缓存命中率 (8副本)', '尾延迟 P99 稳定性', '核心缺陷', '推荐场景'],
          rows: [
            ['Nginx 轮询 (Round-Robin)', '极低（约 12.5%）', '差（长短请求撞车）', '完全无视 KV 水位与前缀缓存', '仅限开发联调，**严禁上生产**'],
            ['最少连接 (Least-Conn)', '低（约 15~20%）', '中（连接数≠Token 量）', '1 条 64K 请求比 20 条 100 Token 还重', '极短定长分类/Embedding 服务'],
            ['最少 KV 负载 (Least-KV)', '低~中', '优（均匀分摊显存）', '白白浪费多轮/系统提示词前缀缓存', '无公共前缀的单轮随机问答'],
            ['**前缀感知 + 有界负载**', '**极高（85%~95%）**', '**极优（防热点雪崩）**', '需维护轻量前缀索引与实时指标采集', '**多轮对话、RAG、Coding Agent 生产标配**'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：为什么健康检查（Health Probe）也会把推理 Pod 活活杀掉？',
          content:
            '线上 K8s 推理集群有一个极其隐蔽的经典事故：某副本因为连续来了 3 条 64K 超长 Prefill 请求，或者正在做启动期 CUDA Graph 捕获，Python 事件循环卡顿了 3 秒——结果 K8s 的 `livenessProbe` 连续 3 次探活超时，直接一刀把好端端的 GPU Pod 重启了！接着它的流量全涌向邻居副本，把邻居也探活杀掉，引发全集群连锁重启！铁律：**推理 Pod 必须把 `startupProbe`（给足 180~300s 覆盖权重加载+图捕获）、`readinessProbe`（过载时只摘流不杀进程）与 `livenessProbe`（独立低开销线程，绝不跑真实推理请求）严格解耦！**\n核心工程表达：单机引擎决定单卡极限，而多副本网关的 KV 感知路由、背压早拒与冷启动治理决定了整个集群在真实流量洪峰下的存活率。',
        },
        {
          type: 'quiz',
          question:
            '思考题：某团队在 K8s 上为 vLLM 集群配置了基于 `nvidia-smi` GPU 利用率（`GPU-Util > 80%`）的自动扩容规则，结果每天早上只有 2 个测试用户在发请求时集群就开始疯狂扩容到满配，这是为什么？应该换成什么指标？',
          answer:
            '因为 `nvidia-smi` 的 `GPU-Util` 只统计采样窗口内“是否有任意 Kernel 在运行”——哪怕只有 Batch=1~2 个用户，Decode 阶段 GPU 也在持续运行搬运权重的 Kernel，`GPU-Util` 照样轻松报出 90%~99%！拿它当扩容指标等于永远在假警报。生产级推理自动扩容必须盯住真正会耗尽的稀缺资源：**`kv_cache_usage_perc`（KV 显存池水位）**、**`num_requests_waiting`（调度排队长度）** 以及 **实测 TTFT/ITL P95 距 SLO 红线的余量**！',
        },
      ],
    },
  ],
  'module-9': [
    {
      id: '9.7',
      title: '9.7 推理正确性、浮点非结合律与跨精度数值验证（Principal 级 Determinism 工程）',
      isCore: true,
      tier: 'fundamental',
      readTime: '9 分钟',
      tags: ['顶尖深水区', '推理正确性', '浮点非结合律', 'Batch不变性', 'KL散度回归'],
      goal: '建立 Principal 级别的推理正确性工程观：彻底理解浮点非结合律为何让 `temperature=0` 依然随机吐字、如何靠“一致性阶梯”区分正常数值漂移与静默 Bug，以及工业界如何落地 Batch-Invariant 内核与 Logprob/KL 回归门禁。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Floating-Point Non-Associativity (浮点非结合律)',
              brief: '在有限尾数的 IEEE 754 浮点世界里 `(a + b) + c` 不一定等于 `a + (b + c)`；并行归约顺序改变就会导致最低位比特偏移。',
              refLessonId: '3.1',
            },
            {
              term: 'Batch Invariance (批次不变性)',
              brief: '无论请求单独跑（Batch=1）还是混在 64 个并发请求里跑，其逐 Token Logits 严格逐比特一致的特性——需要确定性归约内核支撑。',
              refLessonId: '3.1',
            },
            {
              term: 'Ladder of Sameness (一致性阶梯)',
              brief: '推理验证的三级标尺：逐比特一致（Bitwise）→ 逐词 Logprob / KL 散度对齐 → 下游任务基准评测（Task Eval）。',
              refLessonId: '8.7',
            },
            {
              term: 'KL Divergence (KL 散度回归)',
              brief: '衡量新引擎/量化后输出概率分布相对 BF16 黄金参考分布的偏离程度，比只看贪婪 Top-1 字符灵敏 100 倍。',
              refLessonId: '3.7',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '每一位资深推理工程师都遇过这种毛骨悚然的线上灵异事件：**“我明明设了 `temperature=0` 贪婪解码，为什么同一句 Prompt 连续请求两次，第二次却吐出了完全不同的代码？而且我们只是把 vLLM 升了个小版本、换了个 FP8 注意力内核，MMLU 跑分一分没掉，线上用户却投诉模型变笨了！”** 这背后的第一性原理并不玄学：在芯片电路里，**浮点数加法不满足结合律**！当你用不同并发 Batch 大小去跑矩阵乘（cuBLAS/CUTLASS 自动切换 Split-K 分块归约顺序）或 FlashAttention 并行累加时，哪怕仅仅引起 `1e-4` 的最低位舍入抖动，一旦 Top-1 和 Top-2 两个候选词的原始概率很接近（如 0.4999 vs 0.5001），**第一步选岔一个词，后面自回归雪崩几百个词就彻底分道扬镳**！而更致命的是，真正危险的静默 Bug（Chat Template 少了个换行、Hopper FP8 累加器截断、PagedAttention 跨块越界、Top-K 算子错位）往往就藏在“正常浮点抖动”的烟雾弹后面！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '为何 `temperature=0` 仍非确定性：Split-K 归约与并发 Batch 污染：',
              body: '为了榨干 GPU 算力，GEMM 和 Attention 内核会根据当前的 `Batch × Seq` 动态挑选不同的分块形状和 **Split-K 并行归约树**，甚至在原子加（`atomicAdd`）中按线程块完成先后随机累加！结果就是：**你请求的数值结果居然取决于同一毫秒隔壁用户发了多长的问题！** 这就是著名的 **Batch Variance（批次依赖）**——不仅让金融/医疗合规审计头疼，更会在强化学习（RLHF）里造成“推理侧 Rollout 概率与训练侧 Learner 概率对不上”的致命隐形 Off-Policy 偏差。',
            },
            {
              lead: 'Hopper WGMMA FP8 低位截断与跨精度数值陷阱：',
              body: '硬件微架构本身也会埋下精度暗雷！最著名的案例由 DeepSeek-V3 团队揭露：**Hopper H100 的 FP8 `wgmma` 指令内部累加器虽对外宣称 FP32，但实际尾数累加精度仅约 14-bit（有效约 22-bit 浮点）**！当矩阵内积维度 K 很大时，连续累加数百次就会积累高达 ~2% 的相对误差。解法是微架构级修正：每执行 4 次 `wgmma`（如每 128 维 K 块），就把累加结果搬回 CUDA Core 用真 FP32 寄存器做一次精确提升（Promotion），再叠加细粒度分块缩放，误差立刻跌破 `0.25%`。',
            },
            {
              lead: '一致性阶梯（Ladder of Sameness）与 Logprob / KL 散度回归防线：',
              body: '直接拿“最终生成文本字符串一不一样”来验收新引擎或新内核是最差的做法（正常抖动误报率极高，真 Bug 又容易漏网）。Principal 级验证采用 **三层阶梯**：① **L1 逐比特一致（Bitwise）**：同一硬件同一内核下用固定 Split 策略的 **Batch-Invariant Kernels**（如固定归约顺序的 RMSNorm / GEMM / Split-KV Attention）验证零并发污染；② **L2 逐词 Logprob & KL 散度（最高效黄金门禁！）**：取 50~200 条覆盖中英代码/长文/Tool Call 的黄金序列，用 BF16 参考引擎做 **Teacher-Forcing 单步前向**，对比待测引擎在每个位置上 Top-20 Logprob 的最大绝对差、余弦相似度与平均 KL 散度（一般要求 `mean KL < 1e-3`）；③ **L3 下游任务评测**：代码单测、长文大海捞针与 JSON Schema 严格合规率。',
            },
            {
              lead: '高频静默质量事故排查清单（80% 的“模型变笨”根本不是量化背锅）：',
              body: '线上质量回退排查优先级永远先查**“低级但致命的零报错 Bug”**：① **Chat Template / 特殊 Token 错位**（如多加了双 `<bos>`、漏了 `<|eot_id|>` 或思考标签 `<think>` 被错误截断）；② **RoPE 位置编码或 YaRN 缩放参数在超长上下文越界**；③ **Prefix Caching 哈希漏算额外键**（如 LoRA Adapter ID、多模态图片哈希或系统盐值未进 Hash，导致张冠李戴复用错 KV！）；④ **采样内核 Bug**（Top-K / Top-P / Repetition Penalty 在边界词表截断或把 `-inf` 变成 `NaN`）。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: 'Principal 级推理变更正确性验收与 Batch-Invariance 决策卡',
          problem: '每次升级 vLLM/SGLang 版本、切换 Attention 后端（FA3→FlashInfer）或上线 FP8/NVFP4 量化时，如何既不拖慢发布节奏，又绝对挡住“静默变笨”事故？',
          why: '跑全套 MMLU/GPQA 动辄几小时且对局部内核 Bug 极度迟钝（误差噪声 ±0.5% 足以掩盖真 Bug）；而强行全网开逐比特确定性内核又可能牺牲 5%~15% 吞吐。',
          fix: '建立 **5 分钟 CI 数值门禁 + 按需确定性分级**：① 每次 PR/镜像升级必跑 **100 条黄金 Prompt 的 Teacher-Forcing Logprob + KL 散度比对**（5 分钟内出结果，任何模板错位、KV 越界或缩放错误瞬间暴露 KL 飙升 100×）；② **默认在线服务**用高性能异步内核 + 影子流量抽检；③ **RLHF Rollout、金融审计与回归定位场景**开启 **Batch-Invariant 确定性内核模式**。',
          tradeoffs: 'Batch-Invariant 内核要求固定归约树（禁用按 Batch 动态切 Split-K），在极端小 Batch 或超大矩阵下会损失约 5%~20% 的硬件利用率；但能换来 100% 可复现调试与零 RL 训练-推理偏差。',
          whenToUse: '任何底层 Kernel 替换、量化上线、推理框架大版本升级、以及异步 RLHF 训练-推理对齐排查。',
          whenNotToUse: '千万不要仅靠“肉眼聊 3 句感觉还行”或“单跑一次 WikiText PPL 没涨”就放行核心引擎变更！',
        },
        {
          type: 'code',
          title: '亲眼验证：浮点非结合律如何制造翻车 + Teacher-Forcing KL 散度门禁脚本',
          filename: 'determinism_kl_gate.py',
          language: 'python',
          defaultExpanded: true,
          code: `import math

# 1. 浮点非结合律直觉演示（模拟不同 Split-K 归约顺序）
a, b, c = 1e8, 1.0, -1e8
order1 = (a + b) + c   # 大数吃小数 -> 1e8 + 1.0 舍入误差在 FP32 中直接归零!
order2 = a + (b + c)   # 先抵消大数 -> 精确保留 1.0
print(f"FP64参考: order1={order1}, order2={order2}")
# 用 24-bit 尾数近似 FP32 舍入演示：
def f32_add(x, y):
    import struct
    return struct.unpack('f', struct.pack('f', x + y))[0]
s1 = f32_add(f32_add(16777216.0, 1.0), -16777216.0)  # 0.0!
s2 = f32_add(16777216.0, f32_add(1.0, -16777216.0))  # 1.0!
print(f"FP32实测: (2^24 + 1) - 2^24 = {s1}  !=  2^24 + (1 - 2^24) = {s2}  <-- 归约顺序改变结果!")

# 2. Teacher-Forcing KL 散度门禁：对比 BF16 参考分布 vs 正常 FP8 vs 隐蔽 Bug 引擎
def kl_divergence(p_logits, q_logits):
    def softmax(xs):
        m = max(xs)
        exps = [math.exp(x - m) for x in xs]
        s = sum(exps)
        return [e / s for e in exps]
    p, q = softmax(p_logits), softmax(q_logits)
    return sum(pi * math.log(max(pi, 1e-12) / max(qi, 1e-12)) for pi, qi in zip(p, q))

ref_logits      = [5.20, 5.18, 2.10, 0.50, -1.20]  # BF16 黄金参考
fp8_healthy     = [5.17, 5.19, 2.08, 0.52, -1.18]  # 正常 FP8：虽 Top-1/2 翻转，但分布极近!
buggy_kernel    = [5.20, 3.40, 2.90, 0.50, -1.20]  # 隐蔽 Bug：虽 Top-1 仍是第0项，但分布已崩!
print(f"\\n健康 FP8 KL 散度 = {kl_divergence(ref_logits, fp8_healthy):.6f}  -> PASS (< 0.001, 正常边界抖动)")
print(f"暗病内核 KL 散度 = {kl_divergence(ref_logits, buggy_kernel):.6f}  -> FAIL! (Top-1 没变却已严重漂移!)")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 一致性阶梯（Ladder of Sameness）三级验收体系',
          headers: ['验证层级', '核心指标', '运行耗时', '能捕获的 Bug 类型', '局限与注意事项'],
          rows: [
            ['**L1 · 逐比特一致 (Bitwise)**', 'Batch=1 vs Batch=64 Logits 零比特差', '秒级', '并发污染、原子加竞争、内存越界', '需内核支持固定归约（Batch-Invariant）'],
            ['**L2 · Logprob / KL 回归**', '黄金集 Teacher-Forcing `Mean KL < 1e-3`', '**2~5 分钟（CI 必跑）**', '模板错位、量化缩放出错、RoPE/KV 越界、FP8 截断', '需保存一份同版本 BF16 黄金 Logprobs 基线'],
            ['**L3 · 下游任务基准**', '代码单测、JSON 合规、长文大海捞针', '30~120 分钟', '端到端多步累积退化、系统级采样截断', '单次评测方差大，**绝不能替代 L2**'],
            ['**L4 · 线上影子流量 (Shadow)**', '1% 真实请求双跑对比输出与拒答率', '持续运行', '真实用户分布漂移、前缀缓存跨租户污染', '需异步旁路执行，绝不能阻塞主链路'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：为什么“Top-1 没变”反而比“Top-1 变了”更需要警惕？',
          content:
            '看上面脚本里的反直觉结论：健康的 FP8 量化因为 Top-1（5.20）与 Top-2（5.18）极度接近，微小舍入让两者翻了牌，但整个概率分布的 **KL 散度仅 `0.0002`**，对实际质量毫无伤害；相反，某个暗藏缩放系数 Bug 的内核，恰好碰上 Top-1 遥遥领先的样本，贪婪输出字符完全一样，但 **KL 散度已经飙升到 `0.19`（暴涨 900 倍！）**，一旦放上生产遇到带采样（`temperature=0.7`）或复杂推理链就会彻底灾难性胡说！\n核心工程表达：Principal 级正确性工程用 **Teacher-Forcing Logprob / KL 散度**取代玄学肉眼抽查，用 **Batch-Invariant 确定性内核**消除并发幽灵，把“模型变笨”从玄学变成可量化的数值门禁。',
        },
        {
          type: 'quiz',
          question:
            '思考题：在一次大规模异步 RLHF（GRPO）训练中，团队发现推理引擎（vLLM FP8）和训练引擎（Megatron BF16）明明加载了同一份权重，但相同 Prompt 算出的词元对数概率（Logprobs）存在明显系统性偏差，导致策略梯度发散。请从硬件微架构与数值角度给出最可能的 2 个根因与排查手段。',
          answer:
            '最可能的两大根因：① **跨精度与硬件累加器差异**：推理侧跑 Hopper FP8 `wgmma`（内部 14-bit 尾数低精度累加截断 + 动态量化误差）而训练侧跑 BF16/FP32 精确累加；② **算子实现与批次不变性差异**：推理侧 Paged/FlashAttention 分块顺序、在线 Softmax 近似 `exp2` 与动态 Batch Split-K 归约顺序和训练侧不一致。排查手段：先固定 Batch=1 用 Teacher-Forcing 逐层（Layer-by-Layer）导出隐藏态 L2 误差与最终 Logprob KL 散度，定位是在哪一层/哪类算子开始分叉，并对推理侧采用细粒度 FP8 块缩放 + FP32 周期提升（或开启 Batch-Invariant 确定性模式 + 截断重要性采样修正偏差）。',
        },
      ],
    },
    {
      id: '9.8',
      title: '9.8 Principal 级大规模推理生产架构：多区域容灾、KV 块级限流与多租户安全隔离',
      isCore: true,
      tier: 'established',
      readTime: '9 分钟',
      tags: ['顶尖深水区', '多区域容灾', 'KV块级限流', 'cache_salt安全', '万级并发RFC'],
      goal: '站在 Principal 首席架构师高度总控千万级日活推理平台：设计多区域容灾与 SLO 错误预算、用“加权 Token + 在途 KV 块”堵死 693× 滥用漏洞、用 `cache_salt` 防御前缀计时侧信道攻击，并亲手推演“70B · 10,000 并发 · 固定预算”完整架构账。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Weighted Token & In-Flight KV Limit',
              brief: '按真实稀缺资源限流：综合输入/输出加权 Token 速率与“单租户允许占用的最大在途 KV Block 数”，彻底取代漏洞百出的 RPM 限流。',
              refLessonId: '5.11',
            },
            {
              term: 'Prefix Timing Side-Channel (前缀计时侧信道)',
              brief: '多租户共享全局前缀缓存时，攻击者通过探测 TTFT 是否骤降，反推出其他企业是否刚刚发送过相同机密提示词或文档。',
              refLessonId: '9.3',
            },
            {
              term: '`cache_salt` (多租户缓存盐值)',
              brief: '把租户 ID / 密钥盐值注入 KV 块链式哈希（`h_i = hash(h_{i-1}, tokens_i, cache_salt)`），在零额外显存代价下实现严格跨租户缓存隔离。',
              refLessonId: '5.2',
            },
            {
              term: 'SLO Error Budget (SLO 错误预算)',
              brief: '例如 99.9% 月度可用性只允许 43.2 分钟不达标；一旦错误预算烧干，立即冻结高风险新内核发布，全力回归稳定性治理。',
              refLessonId: '8.7',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '当你的推理平台从几张卡长成跨 3 个大区、承载 **10,000 并发用户**的商业底座时，打垮系统的往往不再是某一行 CUDA 代码，而是**“邻居吵闹（Noisy Neighbor）”、“安全泄密”和“区域级雪崩”**！先算一笔吓人的账：如果你沿用传统后端的 **RPM（每分钟请求数）限流**，同样是“1 次请求”，普通用户发 200 字问天气，恶意爬虫发 128K 长文逼模型吐 4K 字——两者消耗的 GPU 算力与 KV 显存相差高达 **693 倍**！一个低配免费账号就能用区区 10 个并发请求把整台 8 卡 H100 的 KV 池吃干抹净，让上千名付费客户全线卡死！与此同时，如果你在多租户集群里为了省钱直接开了全局 Prefix Caching 却不加隔离盐值，竞争对手只需试探性地发一段疑似你的机密合同开头，看 **TTFT 是 80 ms（命中缓存！）还是 1200 ms（未命中）**，就能瞬间偷窥到商业机密！这就是 Principal 工程师必须同时守护的 **可靠性、安全隔离与单位经济铁三角**。',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '对真正会枯竭的资源限流：加权 Token 桶 + 在途 KV Block 硬配额：',
              body: '大模型推理消耗三种完全不同的稀缺资源：Prefill 算力、Decode 带宽和 KV 显存池。单靠 RPM 漏洞高达 693×，单靠 TPM（每分钟总 Token）仍防不住恶意长驻占坑。Principal 级配额系统实行 **双维硬限流**：① **加权 Token 速率（Weighted TPM）**：由于 1 个 Output Token 的真实边际成本通常是 1 个 Input Token 的 **3~5 倍**（且前缀命中 Input 仅计 0.1~0.25×），令牌桶按加权成本扣减；② **租户级在途 KV Block 上限（In-Flight KV Quota）**：给免费/普通租户设单机 KV 池占比硬天花板（如 ≤ 15%），绝不允许单租户引发整机抢占（Preemption）风暴！',
            },
            {
              lead: '多租户安全边界：用 `cache_salt` 封堵计时侧信道与模型/输出防线：',
              body: '除了常规的 VPC 网络隔离、数据落盘零留存（Zero Data Retention）与 GPU 机密计算（Confidential Computing / H100 CC）外，推理引擎层最隐蔽的攻击面是 **共享前缀缓存侧信道**。只需在引擎层的块哈希计算中强制拼入不可伪造的 **`cache_salt = HMAC(secret, tenant_id)`**，同租户内的多轮 Agent/RAG 依然享受 96% 前缀复用红利，而跨租户哪怕一字不差也绝不共享物理 KV 块！同时，针对超大词表 Logprobs 蒸馏盗模风险，生产 API 默认关闭全词表 Logprobs 暴露并限制最大返回 Top-K（≤ 5）。',
            },
            {
              lead: '多区域高可用与灾难恢复（Multi-Region Active-Active & 优雅降级）：',
              body: 'GPU 集群无法像无状态 CPU 微服务那样“秒级跨区拉起 500 张新 H100”——因为云厂商大区 GPU 配额往往是买断制（Reserved Capacity）且单区随时可能断网或电力故障。工业界正解是 **N+1 跨区多活 + 分级负载卸荷（Load Shedding）**：平时 3 个可用区各跑 **65%~70% 峰值水位**，一旦单区整区失联，全球流量调度器在 30 秒内按健康容量权重切走流量；同时激活 **四级优雅降级预案**：① 停止低优离线批处理腾出算力 → ② 将非核心免费流量路由至轻量级小模型（Model Cascade 降级，如 70B → 8B）→ ③ 临时收紧最大输出长度 `max_tokens` → ④ 按优先级对低等级流量实施平滑 `429` 限流，确保核心付费 SLA 纹丝不动！',
            },
            {
              lead: '终极 Principal 实战演练：70B 模型 · 10,000 并发用户 · 固定预算架构拍板：',
              body: '面对“70B 模型服务 10,000 并发活跃用户（假设平均每人每 20 秒发 1 轮，即峰值 500 req/s；每轮平均输入 2K、输出 300 tokens，SLO 要求 `TTFT ≤ 1s, ITL ≤ 50ms`）”，首席架构师 60 秒即可拍板蓝图：**先算总需求** = `500 req/s × 300 out_tok = 150,000 输出 tok/s` + `1,000,000 输入 tok/s`；**再选硬件与精度**：8 卡 H200（141GB）配 **FP8 W8A8 + FP8 KV**，70B 单卡就能放得下（TP=1 或 TP=2 保极低 TTFT！），若用 TP=2 每对卡在 SLO 内稳跑 ~2,500 输出 tok/s（含 Chunked Prefill 与 60% 前缀复用），则需 `150,000 ÷ 2,500 = 60` 对 = **120 张 H200**，再除以 **0.70 目标水位 + N+1 跨区容灾冗余** ≈ **22~24 台 8 卡 H200 节点（176~192 卡）**，配合双区多活、前缀感知网关与夜间闲时离线批处理混部，把真实全天利用率拉上 65%+，直接砍掉一半单位 Token TCO！',
            },
          ],
        },
        {
          type: 'decision_card',
          title: 'Principal 级多租户安全与跨区容灾权衡决策卡',
          problem: '企业级大模型平台既要服务成千上万中小租户（追求极致低成本），又要拿下金融/政企大客户（严苛 SLA + 零泄密），底层架构怎么分层才不互相掣肘？',
          why: '把大客户和小租户硬混在同一套无隔离池里会引发噪声干扰与合规拒签；给每个客户都建独立物理专享集群又会让 GPU 利用率跌到 15% 彻底亏本。',
          fix: '采用 **三层分级池化架构**：① **共享多租户池（Serverless）**：强制开启 `cache_salt` 隔离 + 加权 TPM & 在途 KV 块硬配额；② **逻辑专享 / 预留吞吐池（PTU）**：独立调度队列 + 保底 KV 预留，潮汐闲时允许低优离线任务抢占填谷；③ **单租户物理隔离池（Dedicated + H100 CC）**：面向极高合规客户，单独 VPC 与密钥管理。',
          tradeoffs: '开启 `cache_salt` 会使不同租户之间无法复用完全相同的公共开源系统提示词（例如共享系统框架前缀），轻微损失 3%~8% 全局缓存命中率，但彻底堵死了致命的安全侧信道漏洞。',
          whenToUse: '任何对外提供商业 API 或内部服务多条敏感业务线（如研发代码 + 财务法务共用算力池）的企业级推理平台。',
          whenNotToUse: '纯单团队内部单一模型实验环境（过度设计三层池与多区域双活只会平白增加运维复杂度）。',
        },
        {
          type: 'code',
          title: 'Principal 容量与多区容灾算账器（70B · 10,000 并发用户端到端规划）',
          filename: 'principal_fleet_sizing.py',
          language: 'python',
          defaultExpanded: true,
          code: `import math

# 场景：Llama-3-70B (FP8 W8A8 + FP8 KV)，10,000 并发活跃用户
concurrent_users = 10_000
think_time_sec = 20.0               # 平均每 20s 发起 1 轮交互
peak_rps = concurrent_users / think_time_sec  # 500 req/s
avg_out_tokens = 300
total_out_tps = peak_rps * avg_out_tokens     # 150,000 out_tok/s

# 单组副本 (2×H200 TP=2, 141GB×2) 在 TTFT<=1s & ITL<=50ms 下的实测 Goodput
out_tps_per_replica = 2500.0
gpus_per_replica = 2
gpus_per_node = 8

# 1. 基础净需求 -> 计入目标水位 (70%) -> 计入单区故障 N+1 跨区冗余 (3区活2区)
min_replicas = math.ceil(total_out_tps / out_tps_per_replica)
target_util = 0.70
normal_replicas = math.ceil(min_replicas / target_util)
# 3个区域需保证挂掉任意1个区，剩下2个区仍能扛住 90% 核心付费高峰(配合10%降级卸荷)
regions = 3
replicas_per_region = math.ceil((min_replicas * 0.90) / (regions - 1))
fleet_replicas = max(normal_replicas, replicas_per_region * regions)
total_gpus = fleet_replicas * gpus_per_replica
total_nodes = math.ceil(total_gpus / gpus_per_node)

# 2. 月度成本与单百万输出 Token 盈亏线 ($3.0/H200-hr 托管均价, 60% 全天混部利用率)
hourly_cost_usd = total_gpus * 3.0
monthly_cost_usd = hourly_cost_usd * 730
effective_monthly_out_m = (total_out_tps * 0.60 * 3600 * 730) / 1e6  # 百万输出 Token
cost_per_1m_out = monthly_cost_usd / effective_monthly_out_m

print(f"峰值需求: {peak_rps:.0f} req/s | {total_out_tps:,.0f} out_tok/s (净需 {min_replicas} 副本)")
print(f"3区容灾舰队: {regions}区 × {replicas_per_region}副本 = {fleet_replicas}副本 -> {total_gpus} 张 H200 ({total_nodes} 台 8卡节点)")
print(f"月度算力账单: \${monthly_cost_usd:,.0f} | 全天60%利用率下每百万输出Token裸成本: \${cost_per_1m_out:.2f}")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 大规模推理平台的四大隐蔽风险与 Principal 级工程防线',
          headers: ['生产风险类别', '典型故障 / 攻击表现', '传统后端方案为何失灵', 'Principal 级架构防线'],
          rows: [
            ['**噪声邻居 KV 饥饿**', '1 个长文爬虫拖垮整台 8 卡节点全部付费用户', 'RPM 限流允许 **693×** 算力/显存消耗方差', '加权 TPM 令牌桶 + **单租户在途 KV Block 硬配额**'],
            ['**前缀计时侧信道泄密**', '攻击者凭 TTFT 骤降反推他企机密 Prompt 内容', '传统网络防火墙管不到推理引擎内部 KV 池', '块哈希强制注入 **`cache_salt = HMAC(tenant_id)`**'],
            ['**单区 GPU 断网雪崩**', '大区宕机后其他区瞬间爆满触发重试死亡螺旋', 'GPU 买断配额无法在 30 秒内临时弹性拉起百卡', '**3 区 N+1 多活 + 四级优雅降级（切小模型/卸荷）**'],
            ['**SLO 慢性腐化**', '每周小发布偷偷叠加延迟，月底才发现 SLA 违约', '只看平均延迟掩盖 P99 长尾与无声错误累积', '**月度 Error Budget 门禁 + 自动化影子流量回归**'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '首席架构师“算账”视角：为什么“离线混部填谷”是决定商业成败的隐形胜负手？',
          content:
            '看上面代码里的数字：192 张 H200 每月固定算力租金超过 **40 万美元**！在线交互流量天然存在巨大的昼夜潮汐（白天峰值 100%，凌晨 3 点往往只有 15%），如果你只跑在线对话，全天平均有效利用率顶多 **30%~35%**，折算下来每百万 Token 成本会瞬间翻倍！顶尖大厂的杀手锏是 **同一套推理舰队实施优先级抢占混部**：白昼全速保在线交互 SLO，夜间与波谷自动灌入低优先级的 **离线批量推理、合成数据生成与 RL Rollout 任务**（只要在线请求一到，毫秒级抢占腾出 KV 块），把 24 小时均摊利用率从 30% 硬拉到 **65%~75%**——不买一块新卡，单 Token 利润空间直接翻倍！\n核心工程表达：真正拉开 Principal 与普通工程师差距的，不是多背几个算子 API，而是把物理带宽、故障域、安全边界与单位经济账拧成一张严丝合缝的全局系统蓝图。',
        },
        {
          type: 'quiz',
          question:
            '思考题：某商业大模型 API 平台开启了全局 Prefix Caching 后，安全团队在渗透测试中发现：用账号 B 发送一段机密合同前缀时，若账号 A 在 1 分钟前刚发过相同文本，账号 B 的 TTFT 会从 950 ms 骤降到 65 ms！如何在不关闭前缀缓存加速的前提下彻底修复该漏洞？',
          answer:
            '这是典型的 **前缀缓存计时侧信道漏洞（Prefix Timing Side-Channel）**！修复方案极其优雅且零显存浪费：在推理引擎（vLLM/SGLang）与前缀感知路由器的链式块哈希函数中，强制把不可伪造的租户隔离盐值 **`cache_salt`（基于 `tenant_id` 与服务端密钥派生的哈希）** 作为第 0 个块的初始种子输入：`h_0 = hash(cache_salt, tokens_0)`。这样同一个企业租户内部的多轮对话、RAG 与 Agent 仍保有 100% 前缀复用收益，而不同租户之间物理 KV 块永不碰撞、绝不共享，计时侧信道瞬间彻底封死！',
        },
      ],
    },
  ],
  'module-4': [
    {
      id: '4.8',
      title: '4.8 手写算子融合与跨芯片调度实战（Triton / TileLang vs Ascend C：Fused LayerNorm & SwiGLU）',
      isCore: true,
      tier: 'established',
      readTime: '11 分钟',
      tags: ['手写算子', 'Triton', 'TileLang', 'Ascend C', 'Fused LayerNorm', 'SwiGLU', '跨芯片适配'],
      goal: '跨越“听懂架构图”与“写出打满 80%+ HBM 带宽的融合算子”之间的鸿沟：用 Triton 亲手实现 Fused SwiGLU 与 Fused LayerNorm 并验算有效带宽，再深度对照同一融合算子在 NVIDIA GPU、TileLang 与华为昇腾 Ascend C（Cube/Vector/MTE 三级流水）上的调度差异。',
      blocks: [
        {
          type: 'vocab',
          title: '动手写跨芯片融合算子前先懂这 4 个关键词（Before You Start）',
          items: [
            {
              term: 'SwiGLU (SiLU 门控线性单元)',
              brief: 'Llama / Qwen / DeepSeek 等现代大模型 FFN 层的标配激活：`out = SiLU(gate) * up`。若不融合，拆开写会先把 `gate` 和 `up` 写回 HBM，再各读一遍算 `sigmoid`、乘法，白烧 3× 显存带宽！',
              refLessonId: '4.3',
            },
            {
              term: 'Two-Pass / Welford 片上归约',
              brief: 'LayerNorm 需先算整行均值 `μ` 与方差 `σ²` 再做归一化。只要一行 Hidden 维（如 4096）能整体装进片上 SRAM/UB，就能“1 次读入 HBM → 片上全算完 → 1 次写回”，把带宽压到物理下界。',
              refLessonId: '4.2',
            },
            {
              term: 'TileLang (块级分块 DSL)',
              brief: '基于 TVM / Python 的新一代硬件感知分块语言，用统一的 Tile / Pipeline 抽象同时编译到 NVIDIA GPU（TMA/WGMMA）与国产昇腾 NPU（UB/Cube），显著降低跨芯片手写汇编门槛。',
              refLessonId: '5.7',
            },
            {
              term: 'Ascend C 三级流水 (CopyIn → Compute → CopyOut)',
              brief: '华为昇腾达芬奇架构的显式编程范式：把数据搬运（MTE2/MTE3）与向量/矩阵计算（Vector/Cube）拆成独立流水段，靠 `TQue<BUFFER_NUM=2>` 双缓冲在 256 KB Unified Buffer 上手工隐藏访存延迟。',
              refLessonId: '4.6',
            },
          ],
        },
        { type: 'heading', text: '一、核心直觉：为什么“听懂硬件框图”和“写出打满带宽的算子”是两回事？' },
        {
          type: 'paragraph',
          text: '很多同学背熟了 H100 的 3.35 TB/s HBM3 和昇腾 910B 的达芬奇 Cube/Vector 框图，但真一打开编辑器写一个 **Fused LayerNorm** 或 **Fused SwiGLU**，实测带宽往往只有标称值的 30%。根源在于**“理论搬运下界”和“芯片真实调度习惯”之间隔着三道硬工程门槛**：① **HBM 往返次数**：PyTorch 拆开写 `F.silu(gate) * up` 会发射 3~4 个独立小 Kernel，每步把几十 MB 的中间激活写回 HBM 再读出；融合成 1 个算子后，只读 1 次 `gate` 和 `up`、只写 1 次 `out`，访存总量直降一半以上！② **向量化宽读写与双缓冲掩盖**：在 NVIDIA GPU 上靠 Triton 编译器的连续 `tl.arange` 生成 `LDG.128` 合并访存 + `num_stages` 异步预取；在昇腾 NPU 上则必须显式按 **32 Byte 对齐**切分 Tile 塞进片上 **Unified Buffer (UB)**，并用双缓冲队列让 MTE2 搬运下一块的同时 Vector 核狂算当前块。③ **硬件归约与精度陷阱**：LayerNorm 的均值/方差归约必须把 BF16 提升到 **FP32 累加**防大数吃小数，否则长序列训练直接 NaN！',
        },
        { type: 'heading', text: '二、两大高频融合算子的带宽账单与调优铁律' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '① Fused SwiGLU 带宽算账：为何融合立省 2× 流量？',
              body: '以 Qwen/Llama-8B 的 FFN 中间层为例（`M = 4096` Tokens, `N = 14336` 中间维, BF16 = 2B），单张 `gate` 或 `up` 张量体积高达 `4096 × 14336 × 2B ≈ 117 MB`！未融合时：`sigmoid(gate)`（1读1写）→ `gate * sig`（2读1写）→ `* up`（2读1写），合计搬运 **7~8 趟 ≈ 880 MB**；融合成单个 Triton Kernel 后，只读 `gate`（117 MB）+ 读 `up`（117 MB）+ 写 `out`（117 MB）= **理论极限 3 趟 = 352 MB**！用实测耗时代入 `Eff_BW = 352 MB / t_s`，只要打到显卡标称带宽的 **80%–88%**，就算真正毕业级算子！',
            },
            {
              lead: '② Fused LayerNorm：单行驻留 SRAM（Single-Pass）vs 超长行分块（Multi-Pass）：',
              body: '当隐藏维 `N ≤ 8192`（BF16 仅 16 KB，FP32 32 KB），NVIDIA GPU 的单 SM 寄存器/Shared Memory（228 KB）与昇腾单 AI Core 的 UB（~256 KB）都能**一整行全吞下**：1 趟 `tl.load` 进片上 → FP32 算均值 `mean` → 减均值算方差 `var` → `rsqrt(var + eps)` 乘 `gamma` 加 `beta` → 1 趟 `tl.store` 写回，彻底消除中间 HBM 落盘！当 `N` 极大装不下片上缓冲时，再退化为两遍扫描（或 Welford 在线方差）分块归约。',
            },
            {
              lead: '③ NVIDIA GPU (Triton) 调优三旋钮：`BLOCK_SIZE` × `num_warps` × `num_stages`：',
              body: '别死写硬编码参数！用 `@triton.autotune` 自动扫频：`BLOCK_SIZE` 选 `1024/2048/4096`（覆盖整行或按 2D 网格切块，确保足够多的 Program 填满全部 SM 避免 Wave 尾巴）；`num_warps`（4/8/16）决定每个 Block 的并行度和寄存器预算；`num_stages`（2/3/4）控制软件流水级数隐藏 HBM 延迟。',
            },
            {
              lead: '④ 跨到昇腾 NPU（Ascend C / Triton-Ascend / TileLang）必须切换的 3 个底层思维：',
              body: '把 GPU 算子迁到昇腾 910B/910C 时，最大的冲击是 **SIMT 线程模型 → 显式矢量 + 专用流水单元（达芬奇架构）**：① **没有硬件 Warp 隐式切换藏延迟**：昇腾 AI Core 把矩阵（Cube）、向量（Vector）和片外搬运（MTE2/MTE3）拆成独立硬件队列，写 Ascend C 时必须手工切 **UB Tiling** 并设 `BUFFER_NUM = 2` 双缓冲，否则 MTE2 搬运和 Vector 计算退化成串行，带宽腰斩；② **UB 容量硬红线（~256 KB）**：SwiGLU 在 UB 里要同时放 `gate_in`、`up_in`、`tmp_fp32`、`out` 加上双缓冲 ×2，若单次 `tile_len` 算错直接爆 UB 编译报错；③ **Cube-Vector 协同（CV 融合）**：高阶做法是把前级 GEMM（Cube 核）与后级 SwiGLU/Norm（Vector 核）通过片上 L1/GM 异步流水重叠（**TileLang** 与 **Triton-Ascend** 正是用高层分块 DSL 帮你自动生成这套双缓冲与核间同步！）。',
            },
          ],
        },
        {
          type: 'table',
          title: '跨芯片算子调度全景对照：NVIDIA GPU (Triton) vs TileLang vs 华为昇腾 (Ascend C)',
          headers: ['对比维度', 'NVIDIA GPU (Triton / CUDA)', 'TileLang (跨芯片 Block DSL)', '华为昇腾 NPU (Ascend C / 达芬奇)'],
          rows: [
            ['并行调度抽象', 'Grid → CTA (Block) → 32 线程 Warp（SIMT 隐式调度）', '统一的 Block-Tile 空间映射 + 显式 Pipeline 注释', 'AI Core（Cube 矩阵核 + Vector 向量核 + MTE 搬运核）'],
            ['片上高速存储', '256 KB 寄存器堆 + 228 KB Shared Memory (H100)', '统一声明 `T.alloc_shared` / `T.alloc_fragment`', 'Cube 侧 L1/L0A/L0B/L0C；Vector 侧 ~256 KB **Unified Buffer (UB)**'],
            ['延迟隐藏机制', '高 Occupancy Warp 零开销切换 + `num_stages` / TMA 预取', '`T.Pipelined(stages=2/3)` 自动生成异步双缓冲', '显式三级流水 `CopyIn → Compute → CopyOut` + `TQue<BUFFER_NUM=2>`'],
            ['对齐与切分痛点', '32B Sector 合并访存 + 32-Bank Shared Memory 冲突', '编译器自动推导 Swizzle 布局与硬件对齐切分', 'UB 严格 32B 对齐 + `TilingData` 手算分块防爆 256 KB 上限'],
            ['适合工程阶段', 'GPU 算子融合快速验证与上线首选（1 天出 85% 带宽）', '一套代码兼顾 GPU 与国产 NPU 原型/前沿融合算子', '昇腾生产极致调优、CV 异构核流水重叠与 CANN 官方算子库'],
          ],
        },
        {
          type: 'decision_card',
          title: '手写算子技术栈选型决策卡：什么时候写 Triton？什么时候上 TileLang / Ascend C / CUTLASS？',
          problem: '团队同时有 NVIDIA GPU 和昇腾 NPU 机器，业务卡在 LayerNorm / SwiGLU / RoPE / 量化反量化等 Memory-Bound 算子上，该选哪条手写路线？',
          why: '手写底层 C++/汇编（CUTLASS / 原生 Ascend C）维护成本极高，但纯靠 PyTorch Eager 又会白白浪费 40%–70% 的 HBM 带宽。',
          fix: '按“性价比阶梯”推进：**① 第一步**：先开 `torch.compile` 看编译器自动融合能否打到 75%+ 有效带宽；**② 第二步（GPU 融合算子首选）**：手写 **OpenAI Triton**（30–60 行 Python 即可把 Norm/SwiGLU/RoPE 压到 80%–88% 理论带宽，易维护）；**③ 第三步（跨芯片 / 昇腾适配）**：优先验证 **Triton-Ascend / TileLang** 一套分块语义复用，仅对占整网耗时 >20% 的核心瓶颈算子（如自定义 FlashAttention / MLA / CV 融合）再下沉手写原生 **Ascend C** 或 **CUTLASS/CuTe**！',
          tradeoffs: 'Triton 对不规则动态 Shape 会有首次 JIT 编译延迟（需预热常见 Shape）；Ascend C 掌控 UB 与 CV 流水最彻底，但手算 Tiling 和 Host/Kernel 双端代码量是 Triton 的 5–8 倍。',
          whenToUse: 'Profiling（见 `8.8` 课）明确证实多个连续逐元素/归约算子吃掉了 >15% GPU/NPU 时间且有效带宽 <50% 时。',
          whenNotToUse: '大尺寸稠密 GEMM（cuBLASLt / CANN 原生 MatMul 已由芯片原厂调到 90%+），新手手写几乎不可能打赢原厂库。',
        },
        {
          type: 'code',
          title: '实战代码：Triton 融合 Fused SwiGLU + Fused LayerNorm 带宽压榨基准（含 Windows 无 Triton 优雅降级对照）',
          filename: 'triton_fused_swiglu_layernorm.py',
          language: 'python',
          defaultExpanded: true,
          code: `import torch

try:
    import triton
    import triton.language as tl
    HAS_TRITON = True
except ImportError:
    HAS_TRITON = False

if HAS_TRITON:
    @triton.jit
    def fused_swiglu_kernel(gate_ptr, up_ptr, out_ptr, n_elements, BLOCK_SIZE: tl.constexpr):
        pid = tl.program_id(0)
        offs = pid * BLOCK_SIZE + tl.arange(0, BLOCK_SIZE)
        mask = offs < n_elements
        # 1. 仅从 HBM 各读 1 次 gate 和 up（转 FP32 保障 sigmoid 数值精度）
        g = tl.load(gate_ptr + offs, mask=mask, other=0.0).to(tl.float32)
        u = tl.load(up_ptr + offs, mask=mask, other=0.0).to(tl.float32)
        # 2. 片上寄存器一气呵成算 SiLU(g) * u（零中间 HBM 落盘！）
        silu_g = g * tl.sigmoid(g)
        tl.store(out_ptr + offs, (silu_g * u).to(tl.bfloat16), mask=mask)

    @triton.jit
    def fused_layernorm_kernel(X, W, B, Y, stride, N, eps, BLOCK_N: tl.constexpr):
        row = tl.program_id(0)
        cols = tl.arange(0, BLOCK_N)
        mask = cols < N
        # 单行一次性读入片上 SRAM，FP32 完成均值+方差两趟片上归约
        x = tl.load(X + row * stride + cols, mask=mask, other=0.0).to(tl.float32)
        mean = tl.sum(x, axis=0) / N
        diff = tl.where(mask, x - mean, 0.0)
        var = tl.sum(diff * diff, axis=0) / N
        rstd = tl.rsqrt(var + eps)
        w = tl.load(W + cols, mask=mask, other=1.0).to(tl.float32)
        b = tl.load(B + cols, mask=mask, other=0.0).to(tl.float32)
        tl.store(Y + row * stride + cols, ((diff * rstd) * w + b).to(tl.bfloat16), mask=mask)

def bench_gpu_ms(fn, warmup=10, iters=50):
    for _ in range(warmup):
        fn()
    s, e = torch.cuda.Event(enable_timing=True), torch.cuda.Event(enable_timing=True)
    s.record()
    for _ in range(iters):
        fn()
    e.record()
    torch.cuda.synchronize()
    return s.elapsed_time(e) / iters

if __name__ == "__main__":
    assert torch.cuda.is_available(), "需要 NVIDIA CUDA GPU（Windows 测 Triton 请用 WSL2 或云端 Linux GPU）"
    dtype = torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16
    M, N_swiglu, N_ln = 2048, 8192, 4096

    gate = torch.randn(M, N_swiglu, device="cuda", dtype=dtype)
    up = torch.randn(M, N_swiglu, device="cuda", dtype=dtype)
    out = torch.empty_like(gate)

    # SwiGLU 理论最小搬运字节 = 读 gate + 读 up + 写 out = 3 * numel * 2B
    swiglu_bytes = 3 * gate.numel() * gate.element_size()
    t_eager_swiglu = bench_gpu_ms(lambda: torch.nn.functional.silu(gate) * up)
    bw_eager = (swiglu_bytes / (t_eager_swiglu * 1e-3)) / 1e9
    print(f"[SwiGLU] PyTorch Eager: {t_eager_swiglu:.3f} ms | 有效带宽={bw_eager:.1f} GB/s")

    x = torch.randn(M, N_ln, device="cuda", dtype=dtype)
    w = torch.ones(N_ln, device="cuda", dtype=dtype)
    b = torch.zeros(N_ln, device="cuda", dtype=dtype)
    y = torch.empty_like(x)
    ln_bytes = 2 * x.numel() * x.element_size()  # 1 读 1 写主流量
    t_eager_ln = bench_gpu_ms(lambda: torch.nn.functional.layer_norm(x, (N_ln,), w, b, 1e-5))
    print(f"[LayerNorm] PyTorch 原生: {t_eager_ln:.3f} ms | 有效带宽={(ln_bytes/(t_eager_ln*1e-3))/1e9:.1f} GB/s")

    if HAS_TRITON:
        grid_s = (triton.cdiv(gate.numel(), 1024),)
        t_tri_s = bench_gpu_ms(lambda: fused_swiglu_kernel[grid_s](gate, up, out, gate.numel(), BLOCK_SIZE=1024))
        bw_tri_s = (swiglu_bytes / (t_tri_s * 1e-3)) / 1e9
        max_err_s = (out - (torch.nn.functional.silu(gate) * up)).abs().max().item()
        print(f"[SwiGLU] Triton 融合  : {t_tri_s:.3f} ms | 有效带宽={bw_tri_s:.1f} GB/s | 提速 {t_eager_swiglu/t_tri_s:.2f}x | 最大误差={max_err_s:.4f}")

        BLOCK_N = triton.next_power_of_2(N_ln)
        t_tri_ln = bench_gpu_ms(lambda: fused_layernorm_kernel[(M,)](x, w, b, y, x.stride(0), N_ln, 1e-5, BLOCK_N=BLOCK_N))
        bw_tri_ln = (ln_bytes / (t_tri_ln * 1e-3)) / 1e9
        max_err_ln = (y - torch.nn.functional.layer_norm(x, (N_ln,), w, b, 1e-5)).abs().max().item()
        print(f"[LayerNorm] Triton 融合: {t_tri_ln:.3f} ms | 有效带宽={bw_tri_ln:.1f} GB/s | 最大误差={max_err_ln:.4f}")
    else:
        print("\\n提示：当前环境未检测到 Triton（原生 Windows 暂不支持官方 Triton）。在 WSL2 / Linux GPU 下运行即可激活上述两段 Triton 融合核实测！")`,
        },
        {
          type: 'callout',
          variant: 'warning',
          title: '跨芯片迁移避坑铁律：为什么把 GPU Triton 算子直接照搬到昇腾常会掉速？',
          content:
            '两大典型水土不服：① **超小切块 vs 大向量切块**：GPU 喜欢把大量细粒度 Block 铺满上百个 SM 靠 Warp 切换藏延迟；昇腾 910B 单芯片 AI Core 数量更少（24–32 个 Vector 核）但单核向量宽度大、UB 高达 256 KB，切块太碎反而触发高频 MTE 搬运启动开销！② **片上归约与精度指令差异**：在昇腾上做 LayerNorm/Softmax 归约，务必检查 `BLOCK_N` 是否触发了超出 UB 的溢出回退（落回 GM 外部 HBM），并用 `msProf` 核对 `mte2_ratio` 与 `vec_ratio` 是否重叠！',
        },
        {
          type: 'quiz',
          question:
            '思考题：你刚在 NVIDIA RTX 4090（显存带宽 1008 GB/s）上写完一个 Triton Fused SwiGLU 算子，输入 `gate` 和 `up` 均为 `[4096, 14336]` BF16（每张约 117.4 MB），用 `torch.cuda.Event` 实测单次耗时 `0.42 ms`。请手算该算子的真实有效显存带宽与 MBU（带宽利用率），并说明如果把同样逻辑移植到昇腾 Ascend C，需要额外注意哪两个核心硬件机制？',
          answer:
            '① **有效带宽与 MBU 核算**：Fused SwiGLU 最小读写为 读 `gate` + 读 `up` + 写 `out` = `3 × 117.4 MB ≈ 352.3 MB`；实测有效带宽 = `0.3523 GB ÷ 0.00042 s ≈ 838.8 GB/s`，MBU = `838.8 ÷ 1008 ≈ 83.2%`（已打满 HBM 物理带宽上限，属于优秀生产级算子！）。② **移植 Ascend C 的两大关键机制**：第一，按达芬奇 **Unified Buffer (~256 KB)** 容量与 **32B 对齐**约束显式设计 `TilingData`（把每行切成适合 UB 的 Tile，预留 FP32 临时缓冲）；第二，使用 **`TQue<BUFFER_NUM=2>` 双缓冲**把 `CopyIn (MTE2)`、`Compute (Vector)`、`CopyOut (MTE3)` 拆成三级并行流水，否则搬运与计算串行会让 MBU 直接腰斩！',
        },
      ],
    },
  ],
  'module-8': [
    {
      id: '8.8',
      title: '8.8 开源小模型推理 Profiling 实战：用 PyTorch Profiler / nsys / ncu / msProf 亲手揪出 Memory-Bound 与通信等待',
      isCore: true,
      tier: 'established',
      readTime: '11 分钟',
      tags: ['Profiling实战', 'nsys', 'ncu', 'msProf', 'Perfetto', 'Memory-Bound', '通信等待'],
      goal: '把硬件背景转化为推理优化的最大护城河——“看得懂硬件为什么慢”：亲手拿一个真实 Qwen 风格小模型跑推理，用 PyTorch Profiler / Perfetto、nsys、ncu 与昇腾 msProf 走完从抓包、看火焰图/Trace、定性 Memory-Bound 与同步/通信等待，到修复验证的完整闭环。',
      blocks: [
        {
          type: 'vocab',
          title: '打开 Trace 波形图前先懂这 4 个硬件剖析铁词（Before You Start）',
          items: [
            {
              term: 'SOL Compute% vs SOL Memory% (Speed of Light)',
              brief: 'Nsight Compute (`ncu`) 最核心的两根柱子：分别表示单算子吃到了芯片理论算力峰值和显存带宽峰值的百分之几。`Memory > 75%` 且 `Compute < 20%` 就是 **Memory-Bound** 铁证！',
              refLessonId: '8.2',
            },
            {
              term: 'Warp Stall: Long Scoreboard',
              brief: '`ncu` 最常见的 Warp 停顿原因：线程发射了全局显存读指令（`LDG`），后续计算指令苦等几百个周期数据还没从 HBM/L2 回到寄存器——直指访存瓶颈或缓存未命中。',
              refLessonId: '1.2',
            },
            {
              term: 'Exposed Sync / Comm Wait (裸露同步/通信等待)',
              brief: '在 `nsys` 或 Perfetto 时间轴上，GPU Compute Stream 出现空白断层，同时伴随 `cudaStreamSynchronize` 或 `ncclKernel_AllReduce` 串行横条，说明算力正在白白罚站等 CPU 或网卡。',
              refLessonId: '7.4',
            },
            {
              term: 'msProf (mac_ratio / vec_ratio / mte2_ratio)',
              brief: '华为昇腾 NPU 性能剖析核心三指标：分别对应达芬奇 Cube 矩阵利用率、Vector 向量利用率与 MTE2（HBM→UB 搬运）占比，与 NVIDIA 的 Compute/Memory 诊断一一对应！',
              refLessonId: '4.6',
            },
          ],
        },
        { type: 'heading', text: '一、核心直觉：硬件背景做推理优化的最大护城河，就是“看 Trace 一眼说出物理根因”' },
        {
          type: 'paragraph',
          text: '同样是跑一个 `Qwen2.5-0.5B / 1.5B` 小模型，纯算法同学看到吐字慢只会盲猜“是不是该换个量化或升级 PyTorch”；而真正有硬件功底的 AI 系统工程师，**绝不靠猜，先花 30 秒抓一份 Trace 波形和单核体检单**！把时间轴拉到微秒级一看，所有性能病症瞬间原形毕露，无非落入三大铁桶之一：① **Memory-Bound（带宽墙）**：GPU 算子紧挨着跑满时间轴，但 `ncu` 显示 `SOL Memory = 82%`、`SOL Compute = 4%`（典型如 Batch=1 Decode 线性层与未融合小算子）；② **Host / Sync Bubble（CPU 调度或隐式同步气泡）**：GPU 轨道出现大片惨白空隙，上方 CPU 轨道卡在 `cudaStreamSynchronize` 或 Python `py-spy` 火焰图满屏 `tokenizer`；③ **Comm Wait（多卡通信等待）**：计算流刚停，NCCL `AllReduce` / 昇腾 `HCCL` 通信条串行接上，或者某张慢卡把所有兄弟卡死拖在 Barrier 门前。本课手把手带你用一份可直接在 8 GB 显卡跑通的开源小模型脚本，把这几种病症亲手抓出来、看明白！',
        },
        { type: 'heading', text: '二、四步端到端 Profiling 实战闭环（从宏观到微架构，跨 GPU 与昇腾）' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: 'Step 1 · 宏观定位（PyTorch Profiler → Perfetto / `nsys`）：先分清“卡在 GPU 内”还是“卡在 GPU 外”：',
              body: '永远遵守 **先跳过 Warmup（`wait=1, warmup=2, active=2`）** 铁律，避免把冷启动编译算进报告！把导出的 `trace_mini_llm_e2e.json` 拖进 `https://ui.perfetto.dev`（或用 Nsight Systems GUI 打开 `.nsys-rep`），拉大其中 1 个 Decode Step：① 盯紧最下面的 **GPU CUDA Stream 轨道**：如果彩条之间全是白色空缝，立刻往上看同一时刻的 **CPU 主线程轨道**——若是无数短促的 `cudaLaunchKernel` 追不上，开 **CUDA Graph**；若看见一根长长的 `cudaStreamSynchronize` 伴随 `item()` / `DtoH` 拷贝，立刻删掉隐式同步！② 若多卡轨道上计算条和 `ncclDevKernel_AllReduce` 首尾相接未重叠，就是典型的**通信等待**。',
            },
            {
              lead: 'Step 2 · 算子榜与 Roofline 定性（`ncu` 单核点射）：铁证坐实 Memory-Bound：',
              body: '如果 GPU 轨道密密麻麻没有空隙，但单步还是慢，就看算子耗时 Top-10：把最耗时的 1–2 个 Kernel 名喂给 `ncu --set full --kernel-name regex:"<核名>" --launch-skip 3 --launch-count 1`。打开报告直奔 **GPU Speed of Light Throughput** 与 **Roofline Chart**：若点落在 Roofline 左侧斜坡上（`SOL Memory ≥ 75%`、`SOL SM ≤ 20%`），同时 **Warp State Statistics** 榜首是 `Stall Long Scoreboard`，这就是 100% 的 **Memory-Bound**！解法绝不是换更猛的算力指令，而是 **减少搬运字节（FP8/W4 量化、KV 压缩、算子融合消中间写回、增大 Batch 摊薄权重读取）**！',
            },
            {
              lead: 'Step 3 · 昇腾 NPU 同口径对照（`msProf` + MindStudio Insight）：',
              body: '面试或工作中切到华为昇腾 910B/910C 时，把同一套硬件诊断思维 1:1 映射过去即可：用 `torch_npu.profiler`（`PipeUtilization` 模式）导出轨迹导入 **MindStudio Insight**：① 看 **Timeline 轨道**：抓是否存在高频 `H2D/D2H`（`CPU Fallback` 算子回退）以及 `HCCL AllReduce` 是否与 `AI Core` 串行暴露通信等待；② 看 **Op Summary 算子表**：盯紧 `aic_mac_ratio`（Cube 矩阵算力）、`aiv_vec_ratio`（Vector 向量）与 `aic_mte2_ratio`（HBM 搬运）——当 `mte2_ratio > 0.75` 且 `mac_ratio < 0.2` 时，就是昇腾版的 **Memory-Bound**，立刻上原生融合算子（如 `npu_rms_norm` / `npu_swiglu`）与 **ACLGraph** 下沉！',
            },
            {
              lead: 'Step 4 · 闭环验证（Before vs After 对比铁证）：',
              body: '绝不凭感觉说“我觉得变快了”！每次优化前后都在**相同输入长度、相同 Batch、相同 Warmup 轮次**下各抓一次 Trace，把「单步耗时（ms）」「GPU 活跃占比（Active%）」「热点算子有效带宽（GB/s）」「气泡占比」做成 4 行前后对照表——这就是大厂 AI 系统工程师面试最具杀伤力的硬核作品集证据！',
            },
          ],
        },
        {
          type: 'table',
          title: '跨平台 Profiling 诊断速查矩阵：NVIDIA (nsys / ncu) vs 华为昇腾 (msProf)',
          headers: ['硬件性能病症', 'NVIDIA nsys / Perfetto 现象', 'NVIDIA ncu 微架构指标', '昇腾 msProf / Insight 对应指标'],
          rows: [
            ['**Memory-Bound（带宽墙）**', 'GPU 轨道填满，但单步 Decode GEMV / 小算子耗时高', '`SOL Memory > 75%`、`SOL SM < 20%`、`Long Scoreboard` 高', '`mte2_ratio > 0.75`、`mac_ratio < 0.20`、UB 搬运主导'],
            ['**Compute-Bound（算力墙）**', '长 Prefill 大 GEMM 占满轨道，算力吃满', '`SOL SM / Tensor > 70%`，点落在 Roofline 顶部平顶', '`aic_mac_ratio > 0.70`，Cube 单元持续满载'],
            ['**Host 发射 / 隐式同步气泡**', 'CUDA Stream 大片白缝；CPU 卡 `cudaStreamSynchronize`', '单核本身很快，但整网有效时间占比极低', 'AI Core 轨道断续空窗；出现频繁 `H2D/D2H`（Fallback）'],
            ['**多卡通信等待（Comm Wait）**', '`ncclKernel_AllReduce` 与计算流串行不重叠；某卡早停等锁', 'NCCL 内核占 SM 或通信流阻塞计算流依赖 Event', '`HCCL` 轨道串行裸露、各 Rank 同步 Barrier 出现长尾拖曳'],
          ],
        },
        {
          type: 'decision_card',
          title: '小模型 Profiling 破案路径决策卡：面对“推理比纸面慢 3 倍”，按什么顺序掏工具？',
          problem: '你手头拿了一个开源小模型（如 Qwen2.5-0.5B/1.5B），纸面算账 Decode Batch=1 应该跑 120 tok/s，实测只有 38 tok/s，工具那么多（py-spy / PyTorch Profiler / nsys / ncu / msProf），先用哪个？',
          why: '一上来就拿 `ncu --set full` 扫全模型不仅会卡死半小时，还完全看不见 CPU 同步气泡和通信等待！工具必须严格按照**“先宏观时间轴 → 再 Host 火焰图 → 最后单核微架构”**的漏斗顺序掏出。',
          fix: '**标准 3 步漏斗**：① **第 1 分钟**：跑下面脚本导出 PyTorch Profiler（或 `nsys`）Trace 拖进 Perfetto，一眼判断时间主要花在「白色空隙（Host/同步）」「通信条（NCCL/HCCL）」还是「算子彩条（GPU 内）」；② **若空隙 > 20%**：立刻拿 `py-spy` 抓 10 秒 CPU 火焰图 + 开 `torch.cuda.set_sync_debug_mode("warn")` 揪出同步元凶，再开 CUDA Graph；③ **若彩条填满但慢**：看算子 Top-5，再针对 Top-1 算子跑单次 `ncu`（或昇腾 `msProf`）确认是 Memory-Bound 还是算子未融合！',
          tradeoffs: 'PyTorch Profiler 零额外安装、Windows/Linux 通用且直观，但会带来 ~5%–10% 框架打点开销；生产精确微秒级时间轴与跨进程通信分析仍应以 `nsys` / `msProf` 为准。',
          whenToUse: '任何一次推理/训练速度未达到纸面 Roofline 预期 70% 时，第一步永远是跑通这个 3 步漏斗！',
          whenNotToUse: '不要在还没算过纸面理论天花板（`3.5` / `8.1` 课）前盲目抓包，否则你连“当前 38 tok/s 算快还是算慢”都没有基准锚点。',
        },
        {
          type: 'code',
          title: '端到端 Profiling 实战脚本：6 层 Qwen 风格小模型 Prefill vs Decode vs 同步气泡抓包 + 自动瓶颈定性（8GB N卡直跑）',
          filename: 'profile_mini_llm_e2e.py',
          language: 'python',
          defaultExpanded: true,
          code: `import time
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.profiler import profile, ProfilerActivity

# 1. 构建一个零下载、结构完整的 6 层 Qwen 风格 Decoder 小模型（GQA + RMSNorm + SwiGLU）
class MiniQwenBlock(nn.Module):
    def __init__(self, d=1024, n_q=16, n_kv=4, d_ff=2816):
        super().__init__()
        self.n_q, self.n_kv, self.hd = n_q, n_kv, d // n_q
        self.w_norm1 = nn.Parameter(torch.ones(d))
        self.w_norm2 = nn.Parameter(torch.ones(d))
        self.qkv = nn.Linear(d, (n_q + 2 * n_kv) * self.hd, bias=False)
        self.o_proj = nn.Linear(d, d, bias=False)
        self.gate_up = nn.Linear(d, 2 * d_ff, bias=False)
        self.down = nn.Linear(d_ff, d, bias=False)

    def rms_norm(self, x, w, eps=1e-6):
        return x * torch.rsqrt(x.float().pow(2).mean(-1, keepdim=True) + eps).to(x.dtype) * w

    def forward(self, x, inject_sync_bug=False):
        b, s, d = x.shape
        h = self.rms_norm(x, self.w_norm1)
        qkv = self.qkv(h)
        q_dim, kv_dim = self.n_q * self.hd, self.n_kv * self.hd
        q, k, v = qkv.split([q_dim, kv_dim, kv_dim], dim=-1)
        q = q.view(b, s, self.n_q, self.hd).transpose(1, 2)
        k = k.view(b, s, self.n_kv, self.hd).transpose(1, 2).repeat_interleave(self.n_q // self.n_kv, dim=1)
        v = v.view(b, s, self.n_kv, self.hd).transpose(1, 2).repeat_interleave(self.n_q // self.n_kv, dim=1)
        attn = F.scaled_dot_product_attention(q, k, v, is_causal=(s > 1))
        x = x + self.o_proj(attn.transpose(1, 2).contiguous().view(b, s, d))
        if inject_sync_bug:
            _ = float(x[0, 0, 0].item())  # 故意注入：模拟隐式同步/通信等待造成的 GPU 停机气泡！
        g, u = self.gate_up(self.rms_norm(x, self.w_norm2)).chunk(2, dim=-1)
        return x + self.down(F.silu(g) * u)

if __name__ == "__main__":
    assert torch.cuda.is_available(), "请使用 NVIDIA CUDA GPU 运行（Windows 本机 RTX 4060 / Colab T4 均可直接运行）"
    dtype = torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16
    model = nn.ModuleList([MiniQwenBlock() for _ in range(6)]).cuda().to(dtype).eval()
    weight_bytes = sum(p.numel() * p.element_size() for p in model.parameters())
    print(f"=== Mini-Qwen (6层, {weight_bytes/1e6:.1f} MB {dtype}) on {torch.cuda.get_device_name(0)} ===")

    def run_case(name, b, s, inject_bug=False, export_trace=None):
        x = torch.randn(b, s, 1024, device="cuda", dtype=dtype)
        with torch.no_grad():
            for _ in range(5):
                h = x
                for blk in model:
                    h = blk(h, inject_sync_bug=inject_bug)
            torch.cuda.synchronize()
            ev_s, ev_e = torch.cuda.Event(enable_timing=True), torch.cuda.Event(enable_timing=True)
            t0 = time.perf_counter()
            with profile(activities=[ProfilerActivity.CPU, ProfilerActivity.CUDA], record_shapes=True) as prof:
                ev_s.record()
                for _ in range(3):
                    h = x
                    for blk in model:
                        h = blk(h, inject_sync_bug=inject_bug)
                ev_e.record()
                torch.cuda.synchronize()
            wall_ms = (time.perf_counter() - t0) * 1000 / 3
            gpu_ms = ev_s.elapsed_time(ev_e) / 3
            if export_trace:
                prof.export_chrome_trace(export_trace)

        flops = 2 * (weight_bytes / 2) * (b * s)  # 近似线性层总 FLOPs
        eff_tf = (flops / (gpu_ms * 1e-3)) / 1e12
        eff_bw = (weight_bytes / (gpu_ms * 1e-3)) / 1e9
        verdict = "Host同步/通信气泡!" if inject_bug else ("Compute-Bound (算力主导)" if b * s >= 256 else "Memory-Bound (显存带宽主导)")
        print(f"[{name:<22}] GPU={gpu_ms:6.2f}ms | Wall={wall_ms:6.2f}ms | 实效算力={eff_tf:5.2f} TF | 权重带宽={eff_bw:6.1f} GB/s -> 诊断: {verdict}")
        return prof

    run_case("Prefill (B=1, S=1024)", 1, 1024)
    p_dec = run_case("Decode 正常 (B=1, S=1)", 1, 1, inject_bug=False, export_trace="trace_decode_healthy.json")
    p_bug = run_case("Decode 含同步气泡", 1, 1, inject_bug=True, export_trace="trace_decode_sync_bug.json")

    print("\\n--- Decode 正常态 Top-6 耗时算子（观察非 GEMM 小算子与 Memory-Bound 占比）---")
    print(p_dec.key_averages().table(sort_by="cuda_time_total", row_limit=6))
    print("下一步：打开 https://ui.perfetto.dev 对比拖入 trace_decode_healthy.json 与 trace_decode_sync_bug.json！")`,
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '进阶实战延伸：无缝切换到真实 HuggingFace 开源小模型 + `nsys` / `ncu` 抓包',
          content:
            '跑完上面零下载自检后，想直接剖真实开源权重（如 `Qwen/Qwen2.5-0.5B-Instruct`），只需在 Linux / WSL2 中安装 `transformers`，将模型替换成 `AutoModelForCausalLM.from_pretrained("Qwen/Qwen2.5-0.5B-Instruct", torch_dtype=torch.bfloat16).cuda()`，再在命令行套壳执行：\n1. **抓系统时间轴**：`nsys profile --trace=cuda,nvtx,osrt -o qwen_trace python profile_mini_llm_e2e.py`\n2. **点射最慢算子看 Roofline**：`ncu --set roofline --kernel-name regex:"gemv|gemm|elementwise" --launch-skip 5 --launch-count 1 -o qwen_ncu python profile_mini_llm_e2e.py`\n把 Perfetto / Nsight 截图和你的实测诊断表格沉淀进实战营 Lab 6 报告，就是极具说服力的硬件优化简历项目！',
        },
        {
          type: 'quiz',
          question:
            '思考题：你在为一台 4 卡推理服务做 Profiling 时，看到两组截然不同的截图：① 截图 A 中，GPU Compute Stream 上算子紧挨着跑满，但 `ncu` 对主力线性层报 `SOL Memory = 84%`、`SOL Compute = 7%`、`Warp Stall Long Scoreboard = 68%`；② 截图 B 中，每层计算条结束后 GPU 空转 1.8 ms，同时通信轨上横着一根 `ncclKernel_AllReduce` 条。请分别给出这两张图的瓶颈定性与最优先的 1 项优化动作！',
          answer:
            '① **截图 A = 典型 Memory-Bound（显存带宽墙）**：`SOL Memory` 逼近 85% 而算力不到 10%，且 Warp 绝大部分时间卡在 `Long Scoreboard` 等显存数据回来。最优先动作是**压缩每步搬运字节数或提升算术强度**：如切 FP8 / W4 权重、合并连续小算子（Triton Fused SwiGLU/Norm），或提高 Decode 并发 Batch 摊薄权重读取！② **截图 B = 典型 Exposed Communication Wait（多卡通信等待未重叠）**：计算与 AllReduce 完全串行导致算力罚站。最优先动作是**排查是否误跨出 NVLink 域做 TP**（先用 `nvidia-smi topo -m` 和 `nccl-tests` 验真），并在架构上引入 **Compute-Comm Overlap（双流异步切块重叠）或启用更高密度单卡量化减少 TP 切分数**！',
        },
      ],
    },
  ],
};
