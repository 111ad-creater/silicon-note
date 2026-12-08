export const module1 = {
  id: 'module-1',
  number: '01',
  title: '模块一：AI 芯片硬件架构全景',
  perspectiveTag: '芯片设计视角',
  shortDesc: '打破“只有英伟达”的盲区，从第一性原理与硅片面积预算看懂 GPU、TPU、NPU、LPU 的底层计算哲学与微架构演进。',
  accent: 'sky',
  lessons: [
    {
      id: '1.1',
      title: '1.1 计算范式演进（CPU vs GPU vs ASIC）',
      isCore: true,
      tier: 'fundamental',
      readTime: '10 分钟',
      tags: ['核心主线', 'CPU/GPU/ASIC', 'TPU', 'PPA', '架构哲学'],
      goal: '从 Silicon Area & TDP Budget（硅片面积与功耗预算）的第一性原理出发，算清为什么“1 位全能教授”在矩阵洪流面前敌不过“1 万名口算专员”。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'PPA (Power, Performance, Area)',
              brief: '芯片设计的“不可能三角”：功耗、性能与硅片面积。任何微架构取舍本质上都是在固定 TDP 与 Die 面积内重分配晶体管。',
              refLessonId: '1.7',
            },
            {
              term: 'OoO Superscalar (乱序超标量)',
              brief: '现代 CPU 压低单线程延迟的核心武器：靠庞大的 Branch Predictor（分支预测器）与 ROB（重排序缓冲区）提前猜并乱序执行指令。',
              refLessonId: '1.2',
            },
            {
              term: 'TDP & Thermal Throttling',
              brief: '热设计功耗与热节流：芯片散热包络的硬上限，一旦结温逼近红线就会强制降频保命，导致实测 TFLOPS 断崖掉档。',
              refLessonId: '1.6',
            },
            {
              term: 'Instruction Overhead (取指译码开销)',
              brief: '每执行一次算术运算所需付出的 Fetch/Decode/Schedule 额外能耗，正是通用 CPU 在 AI 密集矩阵算子上能效惨败的元凶。',
              refLessonId: '1.4',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '芯片设计从来不是“既要又要”，而是一场残酷的 **Silicon Area Budget（硅片面积预算）** 争夺战。如果把计算比作解数学题：**CPU** 是 4 位全能数学博士，逻辑极强、能解复杂微积分并指挥全局，但超过 70% 的晶体管面积都花在 **Control Logic（分支预测、乱序执行）** 与巨型多级 **Cache** 上，真正做乘加的 ALU 占比微乎其微；**GPU** 是 4000 名专攻口算的小学生，大幅砍掉复杂控制逻辑，把芯片铺满密密麻麻的计算核心与宽显存通道，追求单位时间吞吐最大化；而 **AI ASIC（如 Google TPU / Groq LPU）** 则是只干一道工序的定制印钞机，将 **Dataflow（数据通路）** 焊死在硬件电路里，把每一毫瓦电力都压榨到矩阵乘加（MAC）上。',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: 'CPU 为低延迟（Latency-Oriented）而生：',
              body: '操作系统、数据库与复杂业务逻辑充满不可预测的 `if-else` 分支和指针追踪（Pointer Chasing）。CPU 不惜代价堆砌大容量 L1/L2/L3 Cache、复杂分支预测器与深乱序执行窗口，核心 KPI 是让**单个复杂线程**以最短延迟跑完。',
            },
            {
              lead: 'GPU 为高吞吐（Throughput-Oriented）而生：',
              body: '深度神经网络 90% 以上的算力消耗在规则、高度并行的稠密矩阵乘（GEMM）上。GPU 放弃单线程极致速度，改用 **SIMT（单指令多线程）** 与高并发线程切换隐藏访存延迟，将绝大部分 Die 面积投入 ALU、Tensor Core 与高速 HBM 控制器。',
            },
            {
              lead: 'ASIC 为极致能效（Domain-Specific PPA）而生：',
              body: '在 4nm/3nm 工艺下，做一次 FP16 乘加（MAC）仅消耗 **~0.3–0.5 pJ**，而 CPU 取指+译码+读寄存器的控制开销动辄 **20–50 pJ**（高出 50× 以上！）。ASIC 去掉通用细粒度指令调度，改用巨型脉动阵列或静态确定性数据流，用一次指令触发数万次 MAC，实现能效比跃迁。',
            },
            {
              lead: '异构协同真相：大模型集群永远离不开 CPU：',
              body: '在真实推理与训练节点（如 8×H100 服务器）中，Host CPU 负责网络收包、分词（Tokenization）、Dynamic Batching 排班、KV Cache 页表管理以及下发 **CUDA Kernel Launch**。一旦 Host CPU 算力不足或 Python GIL 阻塞，GPU 就会陷入饥饿空转（**CPU-Bound / Host Overhead**）。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: 'AI 算力范式选型决策卡：GPU vs 云端 ASIC (TPU) vs 自研 ASIC',
          problem: '企业构建千卡级 AI 推理或训练基础设施时，该直接采购通用 GPU、租用云厂 ASIC（TPU/Trainium），还是立项自研芯片？',
          why: '通用性与能效存在根本剪刀差：自研 3nm AI ASIC 的流片与研发 NRE 成本动辄 **$100M–$300M**、周期 18–24 个月，而前沿大模型架构（Transformer → MoE → MLA → Mamba）每 6–12 个月就剧烈演进一次。',
          fix: '绝大多数算法迭代期与多租户通用场景首选 **GPU**（吃透 CUDA/Triton 敏捷生态）；当单一模型架构高度稳定且年算力支出超过数亿美元（Hyperscaler 级）时，引入 **TPU / 自研推理 ASIC** 压低单 Token 电力与 TCO。',
          tradeoffs: '选 GPU 需承担高溢价硬件 CapEx 与较高机柜功耗；选定制 ASIC 虽可将特定负载能效提升 1.5×–3×，但一旦遇到稀疏路由、非标准精度或新型注意力算子，极易因编译器滞后或硬件缺失导致性能断崖退化。',
          whenToUse: '工作负载高度收敛（如日均万亿 Token 的固定架构在线推理/推荐排序），且团队具备 50+ 人规模的编译器与全栈软件能力时，考虑 ASIC/TPU 路线。',
          whenNotToUse: '模型结构仍在快速试错、需要紧跟开源社区（vLLM/SGLang/FlashMLA）日级迭代的新算子特性时，切忌押注封闭小众 ASIC。',
        },
        {
          type: 'code',
          title: '第一性原理算账：4nm/5nm 工艺下“算术 vs 控制 vs 搬运”能耗差距与 CPU-Bound 检验',
          filename: 'silicon_ppa_first_principles.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 1. 先进工艺 (4nm/5nm) 典型单次操作能耗数量级 (pJ, 皮焦耳 = 1e-12 J)
energy_pj = {
    "FP16 MAC (矩阵乘加)": 0.4,
    "CPU 取指+译码+乱序调度": 35.0,     # ~87x 于纯计算！
    "片上 SRAM (32KB) 读 16-bit": 2.5,
    "片外 HBM3 读 16-bit": 45.0,        # ~112x 于纯计算！
}
print("=== 相对一次 FP16 MAC 的能耗倍率 ===")
for k, v in energy_pj.items():
    print(f"  {k:<26}: {v:5.1f} pJ  ({v / energy_pj['FP16 MAC (矩阵乘加)']:5.1f}x)")

# 2. 集群排障算账：为什么小模型容易变成 CPU-Bound？
kernel_launch_us = 8.0      # Host CPU 下发单个 CUDA Kernel 平均开销 (~5-10 us)
gpu_kernel_exec_us = 3.5    # 某轻量级融合算子在 H100 上实际执行仅 3.5 us
gpu_utilization_cap = gpu_kernel_exec_us / kernel_launch_us
print(f"\\n当 Kernel 执行 ({gpu_kernel_exec_us}us) < CPU Launch ({kernel_launch_us}us) 时:")
print(f"  理论 GPU 有效活跃度上限仅 {gpu_utilization_cap:.1%} -> 必须用 CUDA Graph 打包消除 CPU 瓶颈！")`,
        },
        {
          type: 'table',
          title: '核心对比表 · CPU vs GPU vs AI ASIC 体系结构全景',
          headers: ['对比维度', 'CPU（Xeon / EPYC）', 'GPU（NVIDIA H100 / B200）', 'AI ASIC（TPU v5p/v6e / Groq LPU）'],
          rows: [
            ['核心设计目标', '极致低延迟（Low Latency）、复杂分支控制', '极致高吞吐（High Throughput）、海量并行', '极致能效比（PPA）、特定算子硬件固化'],
            ['硅片面积分配', '~70% 控制逻辑 + 大容量 Cache，极少 ALU', '高密度 SM + Tensor Core + 宽 HBM 控制器', '巨型脉动阵列 / 片上 SRAM，极简控制单元'],
            ['编程灵活性', '极高（任意通用软件与操作系统）', '高（CUDA / Triton / PTX 生态极其成熟）', '中低（强依赖 XLA/专用编译器，动态算子受限）'],
            ['典型算力密度与能效', '低（数 TFLOPS，受制于控制开销）', '高（1,000–4,500 Dense FP8/BF16 TFLOPS）', '极高（单位瓦特矩阵吞吐常领先 1.5×–2×+）'],
            ['集群真实角色', '控制面调度、预处理、数据加载、IO 协调', '大模型训练与推理绝对主力算力引擎', '云厂超大规模固定负载与极低延迟专用推理'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：识别真假 GPU 瓶颈与 TDP 功耗红线',
          content:
            '线上排障时最常踩的坑是看到 `nvidia-smi` 利用率只有 35% 就误判 GPU 算力过剩——实际打开 Timeline 剖析往往发现是 Host CPU 分词、Python 框架调度或细碎 Kernel Launch 太慢，导致几千个计算单元干坐着等发卷子（**CPU-Bound**）。另一个隐形杀手是 **TDP 与 Thermal Throttling**：数据中心风冷/液冷一旦散热异常，芯片在毫秒级内偷偷拉低时钟频率，硬件不报错但端到端 TPOT 莫名暴涨 30%。\n核心工程表达：芯片架构选型本质是在固定 Silicon Area & TDP Budget 下对 Control Logic（控制开销）与 Compute Density（计算密度）的系统级权衡。',
        },
        {
          type: 'quiz',
          question:
            '思考题：既然 TPU 等定制 ASIC 在稠密矩阵乘法上的每瓦特能效（TFLOPS/W）高于 GPU，为什么全球大模型实验室与云厂商依然疯狂抢购 NVIDIA GPU，而不是全面替换成 ASIC？',
          answer:
            '核心瓶颈在**算法半衰期 vs 硬件研发周期**的错配，以及 **CUDA 全栈软件护城河**。AI 算法几乎每半年就在演进（从 Dense Transformer 到细粒度 MoE、DeepSeek MLA、原生稀疏注意力 NSA、线性注意力 Mamba），GPU 凭借通用可编程的 SM/SIMT 架构和极其成熟的 CUDA/Triton/CUTLASS 生态，几天内就能写出接近硬件极限的新算子；而高度固化的 ASIC 从定义到量产需 2 年且 NRE 超亿美元，一旦遇到硬件未预留的不规则访存或新低精度格式，编译器难以映射，实际端到端 MFU 反而可能输给通用 GPU。',
        },
      ],
    },
    {
      id: '1.2',
      title: '1.2 解剖现代 GPU（SM / SIMT / Warp）',
      isCore: true,
      tier: 'fundamental',
      readTime: '11 分钟',
      tags: ['核心主线', 'SM', 'SIMT', 'Warp', 'Occupancy', 'Register Spill'],
      goal: '深入 GPU 最小算力车间 SM 的内部微架构，掌握 Warp 零开销延迟隐藏、Occupancy 物理天花板与 Warp Divergence 的定量代价。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'SM (Streaming Multiprocessor)',
              brief: '流式多处理器，GPU 的基本独立算力车间（H100 共有 132 个 SM），内部封装 CUDA Core、Tensor Core、Warp Scheduler 与片上 SRAM。',
              refLessonId: '4.2',
            },
            {
              term: 'SIMT & Warp (32 Threads)',
              brief: '单指令多线程执行模型：硬件以 32 个线程为一束（Warp）统一取指与发射指令，各线程持有独立寄存器状态与数据。',
              refLessonId: '4.2',
            },
            {
              term: 'Occupancy (占用率)',
              brief: '单个 SM 当前驻留的活跃 Warp 数 ÷ 硬件最大可驻留 Warp 数（如 H100 为 64）。它是实现延迟隐藏的弹药库，但并非越高越快。',
              refLessonId: '8.2',
            },
            {
              term: 'Register File Spill (寄存器溢出)',
              brief: '单线程所需寄存器超出硬件配额时，编译器被迫把临时变量溢出到片外 Local Memory（经 L1/L2 落到 HBM），引发性能断崖。',
              refLessonId: '2.1',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '如果把现代 GPU（如 H100）拆开看，它像一座纪律森严的超级工厂：全厂分布着 132 座独立车间（**SM**）；每座车间内部再细分成 4 个小组（**Sub-core**），每组配 1 名专属教官（**Warp Scheduler**）；工人们严格按 **32 人**编成一个军训方阵（**Warp**），教官喊一声口令，32 人必须同拍执行相同指令、处理各自手里的不同数据——这就是 **SIMT（Single Instruction, Multiple Threads）**。GPU 不靠昂贵的 CPU 乱序预测来掩盖慢吞吞的显存延迟，而是靠在一个车间里同时塞满几十个备用方阵，1 号方阵等显存时，教官 **1 个时钟周期内零开销秒切**去指挥 2 号方阵干活！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: 'H100 单 SM 四分区微架构解剖：',
              body: '每个 H100 SM 拥有 **4 个独立 Sub-core**，共享一块 256 KB 的 Shared Memory/L1 Cache 与 L0 指令缓存。每个 Sub-core 内置 1 个 Warp Scheduler、1 个 Dispatch Unit、16K × 32-bit Register File（全 SM 共 64K 寄存器 = **256 KB**）、32 个 FP32 CUDA Cores、16 个 INT32 核心以及 1 个第 4 代 Tensor Core。',
            },
            {
              lead: 'Latency Hiding（延迟隐藏）与 Little’s Law：',
              body: '从 HBM 读一次数据耗时约 **400–600 cycles**。为了不让计算单元闲置，SM 利用海量 **Register File** 为所有驻留 Warp 静态保留专属上下文（工人口袋）——切换 Warp 无需像 CPU OS 那样压栈保存现场，只需把调度指针指向下一个就绪 Warp，**切换开销为 0 周期**。只要车间里的就绪 Warp 数量满足 Little’s Law 并发度，漫长的显存延迟就被完全隐藏。',
            },
            {
              lead: 'Occupancy 的三大资源天花板与 Register Spill：',
              body: 'SM 能塞进多少活跃 Warp 受限于三块短板中的最小值：① **每线程寄存器数**（65,536 ÷ 活跃线程数，且单线程硬上限 255 个寄存器）；② **每 Block 共享内存用量**（228 KB 上限）；③ **硬件槽位上限**（H100 每 SM 最多 64 个 Warp = 2,048 线程，最多 32 个 Block）。一旦算子局部变量过多触发 **Register Spill**，原本 1 周期的寄存器访问瞬间退化为几十到几百周期的 Local Memory 访存！',
            },
            {
              lead: 'Warp Divergence（分支发散）与独立线程调度：',
              body: '同一 Warp 内 32 线程若遇到 `if (tid % 2 == 0)` 走不同路径，硬件只能通过 **Execution Mask（执行掩码）** 先激活前 16 人跑 `if` 分支（后 16 人空转），再翻转掩码让后 16 人跑 `else` 分支，吞吐直接腰斩。自 Volta 架构起引入 **Independent Thread Scheduling**（每线程维护独立 PC 与 Call Stack），避免了细粒度锁死锁，但分支发散的串行吞吐惩罚依然存在。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: 'GPU Kernel 调优决策卡：死磕 100% Occupancy 还是允许低 Occupancy 换寄存器？',
          problem: 'Nsight Compute 显示某核心算子（如 FlashAttention 或手写 GEMM）的 Theoretical Occupancy 只有 25%–50%，是否应该强行加 `--maxrregcount` 压低寄存器把占用率拉到 100%？',
          why: 'Occupancy 只是实现 Latency Hiding 的手段而非终极目的。强行限制寄存器配额往往会导致编译器把关键累加器溢出到 Local Memory（Register Spill），反而让总延迟与访存流量雪崩。',
          fix: '先看 `ncu` 的 **Warp Stall Reasons**：若主要停顿是 `Long Scoreboard`（等 HBM）且单线程 ILP（指令级并行）低，适当提高 Occupancy 有收益；若是 GEMM/Attention 等 Compute-Bound 算子，保留高寄存器（如每线程 128–232 个）做大 Tile 复用与异步双缓冲，**25%–50% Occupancy 照样能打满 90%+ Tensor Core 算力**！',
          tradeoffs: '低 Occupancy 配合高寄存器大 Tile 极度依赖多级异步预取（`cp.async` / TMA）掩盖延迟；如果预取流水线没写好，备用 Warp 过少会立即暴露严重的流水线气泡。',
          whenToUse: '对于内存密集型（Memory-Bound）逐元素算子（Elementwise / LayerNorm / Softmax），尽量将 Occupancy 保持在 50%–75% 以上以吃满 HBM 并发度。',
          whenNotToUse: '对于大矩阵乘 GEMM 或 Hopper Warp 特化算子，切忌盲目追求 100% Occupancy 而牺牲 Tile 尺寸或诱发 Register Spill。',
        },
        {
          type: 'code',
          title: 'H100 SM 资源天花板与 Occupancy 算账脚本',
          filename: 'sm_occupancy_calc.py',
          language: 'python',
          defaultExpanded: true,
          code: `# NVIDIA H100 单 SM 硬件资源硬上限
MAX_WARPS_PER_SM = 64
MAX_REGS_PER_SM = 65536       # 64K x 32-bit = 256 KB
MAX_SMEM_BYTES_PER_SM = 228 * 1024  # 228 KB usable Shared Memory

def calc_occupancy(threads_per_block, regs_per_thread, smem_kb_per_block):
    warps_per_block = (threads_per_block + 31) // 32
    # 1. 寄存器约束（简化，忽略硬件分配粒度对齐）
    blocks_by_regs = MAX_REGS_PER_SM // (threads_per_block * regs_per_thread)
    # 2. 共享内存约束
    blocks_by_smem = MAX_SMEM_BYTES_PER_SM // max(1, int(smem_kb_per_block * 1024))
    # 3. 槽位约束
    blocks_by_warps = MAX_WARPS_PER_SM // warps_per_block

    active_blocks = min(blocks_by_regs, blocks_by_smem, blocks_by_warps, 32)
    active_warps = active_blocks * warps_per_block
    occ = active_warps / MAX_WARPS_PER_SM
    limiter = ["Regs", "SharedMem", "WarpLimit"][
        [blocks_by_regs, blocks_by_smem, blocks_by_warps].index(min(blocks_by_regs, blocks_by_smem, blocks_by_warps))
    ]
    print(f"Block={threads_per_block:3d}t, Regs={regs_per_thread:3d}, SMEM={smem_kb_per_block:3d}KB "
          f"-> ActiveWarps={active_warps:2d}/64 ({occ:5.1%}) | 瓶颈={limiter}")

calc_occupancy(256, 32, 16)    # 典型 Elementwise 算子：轻松拉满 100%
calc_occupancy(256, 128, 64)   # 典型 GEMM 算子：寄存器卡在 25% Occupancy
calc_occupancy(128, 255, 160)  # 超大 Tile Kernel：每 SM 仅驻留 1 个 Block (6.2%)`,
        },
        {
          type: 'table',
          title: '核心对比表 · 现代 GPU (H100) 硬件与执行层级解剖',
          headers: ['硬件 / 执行层级', '生活类比', 'H100 典型规格', '核心工程作用'],
          rows: [
            ['SM（流多处理器）', '独立生产车间', '全卡 132 个 SM', 'GPU 基本并行调度单位，承接一个或多个 Thread Block (CTA)'],
            ['Sub-core / Warp Scheduler', '车间分组教官', '4 组 / SM', '每周期从就绪队列挑出 1 条 Warp 指令发射，实现 0 开销切换'],
            ['Warp（32 Threads）', '32 人军训方阵', '最多 64 Warps / SM', 'SIMT 最小调度与执行单元，分支发散与合并访存均以 32 线程为单位'],
            ['Register File（寄存器堆）', '工人口袋', '256 KB / SM（64K×32b）', '1 周期访问，静态切分给所有活跃线程，支撑 0 周期上下文切换'],
            ['CUDA Core / Tensor Core', '单工位 / 大印章', '128 FP32 + 4 TC / SM', 'CUDA Core 负责标量与特殊函数，Tensor Core 专攻块级矩阵乘加'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：读懂 Nsight Compute 里的 Warp Stall',
          content:
            '在 `ncu` 性能剖析报告中，判断一个 Kernel 为什么跑不满，最直接的抓手是 **Warp State Statistics（停顿原因分布）**：如果排第一的是 `Stall Long Scoreboard`，说明 Warp 正在死等全局显存/L2 返回，此时应检查合并访存（Coalescing）或提高延迟隐藏度；如果排第一的是 `Stall Barrier`，说明 `__syncthreads()` 同步过频或线程间负载不均；如果 `Local Memory Overhead` 飙升，立刻排查是否发生了 **Register Spill**！\n核心工程表达：GPU 依赖 SIMT 执行模型与充足的 Resident Warps / ILP 实现 Latency Hiding（延迟隐藏），同时严防 Register Spill 与 Warp Divergence 破坏流水线吞吐。',
        },
        {
          type: 'quiz',
          question:
            '思考题：GPU 高性能编程强调避免 `if-else` 分支发散（Warp Divergence），但为什么现代 Hopper 顶级算子里却大量出现 `if (warp_id == 0) { TMA_load(); } else { WGMMA(); }` 这样的条件分支，反而跑得更快？',
          answer:
            '关键在于分支条件是不是 **Warp-Uniform（束内一致）**！Warp Divergence 只发生在**同一个 32 线程 Warp 内部**有人走 `if`、有人走 `else` 时。当判断条件是 `warp_id == 0` 时，0 号 Warp 里的全部 32 名线程一致走 `if` 路径，其他 Warp 里的全部 32 名线程一致走 `else` 路径——没有任何一个 Warp 内部发生分裂，因此**分支发散代价为 0**！这正是 Hopper 架构大名鼎鼎的 **Warp Specialization（线程束特化）** 基石。',
        },
      ],
    },
    {
      id: '1.3',
      title: '1.3 矩阵引擎核心（Tensor Core 与稀疏计算）',
      isCore: true,
      tier: 'fundamental',
      readTime: '11 分钟',
      tags: ['核心主线', 'Tensor Core', 'MMA', '2:4 稀疏', 'TMA'],
      goal: '看懂 Tensor Core 如何用粗粒度矩阵乘加（MMA）实现 16× 算力跃迁，拆解 2:4 结构化稀疏电路真相与维度对齐陷阱。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'MMA (Matrix Multiply-Accumulate)',
              brief: '矩阵乘加指令 `D = A × B + C`，单条指令驱动 Tensor Core 一次性吞吐整块小矩阵（如 16×8×16 或 64×256×16），极大摊薄指令开销。',
              refLessonId: '9.1',
            },
            {
              term: 'Mixed-Precision Accumulation',
              brief: '低精度输入（FP16/BF16/FP8/FP4）做乘法以省面积与带宽，内部宽位宽（FP32）做累加防止下溢与精度雪崩。',
              refLessonId: '3.2',
            },
            {
              term: '2:4 Structured Sparsity',
              brief: '结构化稀疏：要求权重每连续 4 个元素中至少有 2 个为 0，硬件凭极简 2-bit 元数据索引直接跳过零值，令峰值算力翻倍（2×）。',
              refLessonId: '3.3',
            },
            {
              term: 'Wave Quantization (波次量化)',
              brief: '矩阵切分后的 Tile 总数无法整除 GPU 的 SM 数量（如 132）时，最后一波只有少数 SM 干活、其余全部空转的尾效应浪费。',
              refLessonId: '9.1',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '如果把普通 **CUDA Core** 比作拿着钢笔一个格子一个格子填表（1 个时钟周期算 1 次标量乘加 `a*b+c`），那 **Tensor Core** 就是一块工业级活字印刷大印章——1 条 **MMA 指令**拍下去，单周期直接把一整块小矩阵的乘加（`D = A × B + C`）一次性盖章算完！同样在 H100 一颗芯片上，FP32 CUDA Core 的峰值算力只有 **67 TFLOPS**，而 BF16 Dense Tensor Core 直接飙升到 **989 TFLOPS**，FP8 Dense 更是高达 **1,979 TFLOPS**——相差整整 **30 倍**！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '指令与寄存器带宽的极致摊销：',
              body: '标量 FMA 每做 2 次 FLOPs 就要读 3 个寄存器、译码 1 条指令；而 Tensor Core 将 `M×K` 与 `K×N` 矩阵块送入内部硬连线点积树（Dot-Product Tree）或微型脉动阵列，单个数据读入一次后在硬件内复用到多行多列，把最昂贵的 **Instruction Fetch & Register Read 功耗** 摊薄了一个数量级以上。',
            },
            {
              lead: '四代 Tensor Core 演进：从同步小块到异步大块：',
              body: 'Volta (V100) 开创了 4×4 同步 `hmma`；Ampere (A100) 引入 TF32、BF16 与 2:4 稀疏；Hopper (H100) 将粒度扩大到 128 线程协同的异步 **`wgmma`**，直接从 Shared Memory 喂数并原生支持 FP8；Blackwell (B200) 更进化为单线程发射的 **`tcgen05.mma`** + 专用 256 KB **TMEM** + 硬件微缩放 **NVFP4/MXFP4**，将吞吐再翻数倍。',
            },
            {
              lead: '2:4 结构化稀疏的硬件电路真相：',
              body: '大模型权重剪枝后往往包含大量零值。NVIDIA 规定每 4 个相邻权重中至少 2 个为 0，并将非零值紧凑压缩存储，仅附加 **2-bit Metadata** 标记原始位置。计算时硬件通过极简的 **4-to-2 多路选择器（MUX）** 自动从激活值中挑出对应的 2 个数字送入 MAC，几乎零额外晶体管开销便让算力翻倍（2×）、权重显存占用减少约 **37.5%**（50% 压缩扣除约 12.5% 元数据）。',
            },
            {
              lead: '维度对齐（Alignment）与 Padding 陷阱：',
              body: 'Tensor Core 硬件指令对矩阵 `(M, N, K)` 维度极其挑食：FP16/BF16 强烈要求 **8 或 16 字节对齐（8 的倍数）**，FP8 要求 **16 或 32 的倍数**，开启 TMA 更需 16-byte 内存基址对齐。若模型词表（Vocab Size）或隐藏层被设成 `50257`、`1023` 这类素数/奇数，底层 cuBLAS 无法触发最高效的 Tensor Core Kernel，实测速度可能暴跌 2×–5×！',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '模型架构与算子落地决策卡：要不要启用 2:4 Structured Sparsity 与低精度 Tensor Core？',
          problem: '规格表上开启 2:4 稀疏能让 H100 FP8 峰值飙到 3,958 TFLOPS，线上大模型推理是否应该默认全部做 2:4 稀疏剪枝？',
          why: '2:4 稀疏加速的是**算力（Compute）**而非全部访存：LLM Decode 阶段是极度 Memory-Bound，2:4 稀疏仅省下 ~37.5% 权重搬运量（远不如直接做 W4A16/FP4 量化省 75% 且精度更容易保住！），同时 2:4 剪枝往往需要额外微调恢复精度。',
          fix: '优先推进 **BF16 → FP8 (W8A8) → NVFP4** 稠密低精度量化（同时砍半显存流量与翻倍算力，收益最稳）；仅在**极度 Compute-Bound 的大 Batch Prefill、视觉/扩散模型（DiT）或特定剪枝微调模型**上叠加 2:4 Structured Sparsity。',
          tradeoffs: '2:4 稀疏会带来 1–3 个点的精度损失风险（若不重新微调），且稀疏权重压缩布局（Metadata Layout）增加了推理引擎适配与维护复杂度。',
          whenToUse: '高并发大 Batch 视觉生成（如视频 DiT）、超长 Prefill 算力受限场景，且具备微调数据与校准流水线。',
          whenNotToUse: '小 Batch LLM Decode 场景（瓶颈在 HBM 带宽而非 Tensor Core 算力），或缺乏校准数据无法承受剪枝掉点的任务。',
        },
        {
          type: 'code',
          title: '纸面算账：从单 SM 硬件规格反推 H100 官方峰值 TFLOPS（戳破稀疏营销幻觉）',
          filename: 'h100_tensor_core_math.py',
          language: 'python',
          defaultExpanded: true,
          code: `# NVIDIA H100 SXM5 真实硬件参数反推官方规格表
sm_count = 132
tc_per_sm = 4
boost_clock_ghz = 1.83       # 满载持续 Boost 频率约 1.83~1.98 GHz (按官方峰值标称频率反算)
peak_clock_ghz = 1.98        # H100 SXM5 标称最高频率

# 每个第 4 代 Tensor Core 每时钟周期完成的乘加 FLOPs (1 MAC = 2 FLOPs)
flops_per_cycle_per_tc = {
    "FP32 (CUDA Core, 非TC)": 128 * 2 / tc_per_sm,  # 仅作对比：全SM 128个FP32核 = 256 FLOPs/cycle
    "TF32 Dense":   512,     # 256 MACs/cycle/TC
    "BF16 Dense":  1024,     # 512 MACs/cycle/TC -> 每 SM 4096 FLOPs/cycle
    "FP8 Dense":   2048,     # 1024 MACs/cycle/TC -> 每 SM 8192 FLOPs/cycle
    "FP8 2:4 Sparse": 4096,  # 硬件跳过 50% 零值 -> 纸面翻倍！
}

for name, fpc in flops_per_cycle_per_tc.items():
    # 注意：H100 SXM 官方标称 BF16 Dense = 989.4 TFLOPS (对应实际 Tensor Core 峰值频率 ~1.83 GHz)
    tflops_sustained = sm_count * tc_per_sm * fpc * boost_clock_ghz / 1e3
    print(f"{name:<24} -> {tflops_sustained:7.1f} TFLOPS (@ {boost_clock_ghz} GHz)")
print("\\n铁律：计算大模型 MFU (Model FLOPs Utilization) 必须一律以 Dense Peak 为分母，绝不能用 2:4 Sparse 充数！")`,
        },
        {
          type: 'table',
          title: '核心对比表 · NVIDIA 四代 Tensor Core 微架构演进',
          headers: ['架构代际', '代表芯片', '核心矩阵指令', '原生支持精度', 'Dense 峰值 (BF16 / FP8 / FP4)', '关键架构突破'],
          rows: [
            ['Volta (1st)', 'V100', 'Warp 级 `hmma`', 'FP16', '125 / - / - TF', '首次引入专用矩阵乘加单元，开启混合精度训练'],
            ['Ampere (3rd)', 'A100', 'Warp 级 `mma.sync`', 'TF32 / BF16 / INT8', '312 / - / - TF', '引入 BF16 与 2:4 结构化稀疏硬件支持'],
            ['Hopper (4th)', 'H100', 'Warpgroup 异步 `wgmma`', 'BF16 / FP8', '989 / 1,979 / - TF', '搭配 TMA 异步搬运与原生 FP8，算力密度暴涨 3×+'],
            ['Blackwell (5th)', 'B200', '单线程异步 `tcgen05`', 'BF16 / FP8 / NVFP4', '2,250 / 4,500 / 9,000 TF', '新增 256 KB 专用 TMEM 与硬件微缩放 FP4'],
          ],
        },
        {
          type: 'callout',
          variant: 'warning',
          title: '瓶颈警报：警惕“2:4 稀疏峰值”数字游戏与维度非对齐血案',
          content:
            '硬件厂商的发布会 PPT 和 Datasheet 首页经常把 **2:4 Sparse 峰值** 印得最大（例如把 H100 标成 3,958 TFLOPS、B200 标成 18 PFLOPS），而在角落小字写一句 `with sparsity`。真实大模型几乎都是稠密权重，算 Roofline 拐点和 MFU 时**必须先除以 2 还原成 Dense Peak**！此外，在定义神经网络 `vocab_size` 或 `hidden_dim` 时（例如 GPT-2 经典的 50257 → 补齐到 **50304**，即 64 的倍数），多补几个虚拟 Token 就能避免 Tensor Core 退化，白捡 10%–25% 的训练提速。',
        },
        {
          type: 'quiz',
          question:
            '思考题：为什么硬件芯片只支持“2:4 结构化稀疏”，而不直接支持“全局随机砍掉 50% 零值”的非结构化稀疏（Unstructured Sparsity）？',
          answer:
            '非结构化稀疏的零值分布完全随机，硬件必须用庞大的 CSR/COO 坐标索引表记录每个非零元素的位置，且并行读取激活值时会引发极度不规则的随机访存（破坏 Coalescing 并触发严重 Bank Conflict），同时不同计算通道分配到的非零数量不均造成严重的 **Load Imbalance（负载失衡）**——调度与索引开销彻底吞噬了省下的计算量。而 2:4 稀疏把选择空间严格锁死在每 4 个元素选 2 个，硬件仅需极小的 2-bit 元数据与静态 **4-to-2 MUX（多路选择器）** 就能实现确定性无阻塞流式计算。',
        },
      ],
    },
    {
      id: '1.4',
      title: '1.4 解剖 Google TPU（脉动阵列 Systolic Array）',
      isCore: true,
      tier: 'fundamental',
      readTime: '11 分钟',
      tags: ['核心主线', 'TPU', 'Systolic Array', 'Weight Stationary', 'XLA'],
      goal: '吃透 Systolic Array 的空间数据流（Dataflow）哲学，定量算清 Weight Stationary 如何省掉 99% 片上访存能耗，以及 Fill/Drain 利用率公式。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Systolic Array (脉动阵列)',
              brief: '将上万个 MAC 单元按 2D 网格直连的硬件架构，数据像心脏泵血般按时钟节拍在相邻节点直接接力，消除中间寄存器读写。',
              refLessonId: '1.1',
            },
            {
              term: 'Weight Stationary (权重驻留)',
              brief: 'TPU 采用的经典数据流：把模型权重提前钉死在 MAC 阵列里不动，让不同批次的输入激活值横向冲刷、部分和纵向累加流出。',
              refLessonId: '1.7',
            },
            {
              term: 'VMEM (Vector Memory)',
              brief: 'TPU 内部软件显式管理的巨型片上 SRAM Scratchpad（数十 MB），没有硬件自动 Cache 一致性电路，省下大量面积与功耗。',
              refLessonId: '2.1',
            },
            {
              term: 'XLA (Accelerated Linear Algebra)',
              brief: 'Google 为 TPU 打造的静态领域特定编译器，负责算子融合、DMA 双缓冲预取与跨卡 Sharding，把硬件省掉的调度全接过来。',
              refLessonId: '4.4',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '如果说 GPU 算矩阵是“几千名工人反复跑回共享工具箱拿原料、算完一笔再放回去”（每次都要消耗 Register File 和 Shared Memory 读写能耗），那 **Google TPU 的 Systolic Array（脉动阵列）** 则像人类心脏泵血：直接把 **128×128（16,384 个，TPU v6e Trillium 更是翻倍至 256×256 = 65,536 个）** 乘加单元手拉手焊成一张巨型 2D 网格。权重提前钉在格子里不动，输入激活值从左边一拍一拍向右流动，每路过一个格子就乘加一次并直接传给右边邻居，部分和一路向下累加汇出——**一条数据从 SRAM 读出来 1 次，就在阵列里被无损复用 128 到 256 次，全程零中间缓存写回！**',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '空间数据流（Spatial Dataflow）三流派对比：',
              body: '在硬件加速器设计中，哪种张量最贵就让谁“站着不动”：① **Weight Stationary (WS，TPU 采用)** 固定权重、流动激活与部分和，适合大 Batch 摊销权重加载；② **Output Stationary (OS)** 把累加器固定在每个 PE 内、同时流动输入与权重，省去高精度 FP32 部分和搬运；③ **Row Stationary (RS)** 在卷积场景最大化行内局部复用。',
            },
            {
              lead: 'TPU TensorCore 内部解剖：MXU + VPU + VMEM + ICI：',
              body: '一颗 TPU 核心结构极其极简：**MXU（Matrix Multiply Unit）** 是巨型脉动阵列专攻 BF16/FP8 矩阵乘；**VPU（Vector Processing Unit）** 负责 Softmax、LayerNorm、RoPE 等逐元素向量运算；**VMEM** 是完全由编译器通过显式 DMA 控制的片上 SRAM；外围自带高速光/电 **ICI（Inter-Chip Interconnect）**，把数千颗芯片直接拼成无外部交换机的 **3D Torus** 超级计算机。',
            },
            {
              lead: 'Pipeline Fill/Drain（填充/排空开销）与小 Batch 死穴：',
              body: '为了让左边界输入与上边界部分和在每个格子精准相遇，数据必须按**阶梯斜波（Skewed Wavefront）**送入阵列。对于边长为 `N` 的方阵和批次大小为 `M` 的激活输入，完整跑完需要 `M + 2N - 1` 个周期（即使权重加载通过 Double Buffering 隐藏，排空延迟仍在）。当 `M << N`（例如 Batch=1 的推理 Decode）时，阵列绝大部分格子都在空转，有效利用率断崖暴跌！',
            },
            {
              lead: '极简硬件背后是极重编译器（HW-SW Co-Design）：',
              body: 'TPU 砍掉了 Warp Scheduler、硬件 Cache Tag 比较器和复杂分支单元，把宝贵的硅片面积全换成了 MXU 和 VMEM。代价是一切数据搬运时机、矩阵 Padding 到 128/256 倍数、以及多卡通信重叠都必须由 **XLA 编译器** 在编译期静态算清（Static Scheduling）。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '架构路线决策卡：大规模训练与推理选 Google TPU 还是 NVIDIA GPU？',
          problem: '同样需要 1,000 PFLOPS 级算力跑 LLM 预训练或在线服务，TPU 的极简脉动阵列在什么条件下真正赢过 GPU？',
          why: 'TPU 的优势高度依赖“规则大矩阵 + 大 Batch + XLA 静态图高度契合”；一旦遇到小 Batch、动态变长控制流或频繁变动的前沿定制 Kernel，GPU 的 SIMT 灵活度优势就会全面压倒 TPU。',
          fix: '对于 **超大 Batch 稠密预训练（如 Gemini/Gemma/LLaMA 类）与高并发稳态推理（能攒够 Batch ≥ 128 喂饱 MXU）**，TPU Pod 凭借极高每瓦能效和原生 3D Torus 互联性价比极强；对于 **动态 Agent、多模态异构管线、频繁魔改底层 CUDA/Triton 算子** 的团队，坚定选 GPU。',
          tradeoffs: 'TPU 绑定 GCP 云生态与 JAX/XLA 技术栈（PyTorch/XLA 虽可用但调优心智与生态成熟度弱于原生 PyTorch+CUDA），且对动态 Shape 极度敏感（容易触发昂贵的 XLA Recompilation）。',
          whenToUse: 'JAX/Flax 技术栈、模型结构规整、Batch 足够大且追求集群级极低单 Token 成本与高可靠性（免除昂贵 InfiniBand 交换机采购）。',
          whenNotToUse: '强依赖开源 CUDA 定制算子生态（FlashMLA/DeepGEMM/自定义量化 Kernel），或需要私有化本地部署机房。',
        },
        {
          type: 'code',
          title: '第一性原理算账：TPU 脉动阵列尺寸 (128x128 vs 256x256) 对小 Batch 利用率的碾压效应',
          filename: 'systolic_array_utilization.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 假设权重通过双缓冲 (Double Buffering) 完美隐藏加载耗时
# 对边长 N 的脉动阵列，流入 M 行激活向量，理想计算周期为 M，但因斜波填充/排空需额外 ~N 拍：
# 近似稳态阵列时间利用率 ≈ M / (M + N)  (若未做空间分块复用，小 M 还会浪费列空间)
def analyze_mxu(mxu_size, batch_sizes):
    print(f"=== TPU MXU {mxu_size}x{mxu_size} ({mxu_size**2:,} MACs) 理论时间利用率 ===")
    for m in batch_sizes:
        util = m / (m + mxu_size)
        print(f"  Batch/Tokens M={m:4d} -> 有效计算占比 ≈ {util:6.1%}  (空转损耗 {1-util:5.1%})")

analyze_mxu(128, [1, 16, 64, 128, 512, 2048])   # TPU v4 / v5p
print()
analyze_mxu(256, [1, 16, 64, 128, 512, 2048])   # TPU v6e (Trillium): 阵列翻倍，吃吞吐更猛，小 Batch 更挑食！`,
        },
        {
          type: 'table',
          title: '核心对比表 · NVIDIA GPU vs Google TPU 微架构深度对照',
          headers: ['架构维度', 'NVIDIA GPU（H100 / B200）', 'Google TPU（v5p / v6e Trillium）'],
          rows: [
            ['矩阵引擎粒度', '分散在 132+ SM 内的中小型 Tensor Core', '集中式巨型脉动阵列 MXU（128×128 / 256×256）'],
            ['片上数据复用机制', '经 Register File / Shared Memory / TMEM 反复调度', 'MAC 网格相邻物理直连，数据按拍接力零中间写回'],
            ['片上存储控制', '硬件自动 L1/L2 Cache + 可编程 Shared Memory', '全软件显式管理 Scratchpad（VMEM）+ 显式 DMA'],
            ['小 Batch / 动态 Shape', '表现优异，Warp 调度极其灵活', 'Fill/Drain 利用率暴跌，且动态 Shape 易触发重编译'],
            ['集群互联哲学', 'NVLink Scale-Up + InfiniBand/RoCE 胖树交换机', '芯片原生 ICI 互联直连成 2D/3D Torus（+ OCS 光开关）'],
            ['核心软件栈', 'CUDA / CUTLASS / Triton / PyTorch 原生生态', 'XLA 编译器 / JAX / Pallas（Kernel 级编程）'],
          ],
        },
        {
          type: 'callout',
          variant: 'formula',
          title: '脉动阵列的 PPA 黄金公式：以 O(N) 带宽撬动 O(N²) 算力',
          content:
            '一个 `N × N` 的脉动阵列共有 **N² 个 MAC 单元**，但只有左边界和上边界共 **2N 条数据输入边**！这意味着：阵列边长翻倍（如 TPU v5e 的 128×128 升级到 TPU v6e 的 256×256），计算算力暴涨 **4×**，而片上 SRAM 喂数端口带宽只需增加 **2×**，单个输入数据的片上复用次数直接翻倍！这就是脉动阵列能在固定功耗下称霸大规模稠密训练的底层几何红利——前提是你的矩阵维数和 Batch Size 能把这块 256×256 的巨型画布彻底填满。',
        },
        {
          type: 'quiz',
          question:
            '思考题：TPU v6e (Trillium) 将脉动阵列从 128×128 扩大到 256×256 后，单核峰值算力暴涨，但这对底层编译器（XLA）和模型设计提出了什么更严苛的挑战？',
          answer:
            '阵列边长翻倍至 256 后，第一，**矩阵维度对齐与 Padding 门槛翻倍**：任何不是 256 倍数的特征维度（如 `head_dim=128` 或小隐藏层）都会产生高达 50% 的物理阵列浪费，除非编译器能巧妙将多个 Head 或维度打包拼接；第二，**Fill/Drain 填充排空延迟翻倍**：需要至少 `M ≥ 512–1024` 级的大有效 Batch 才能把利用率推过 70%–80%，因此必须强依赖 Continuous Batching、Chunked Prefill 凑大矩阵，否则在低并发推理场景下实际利用率反而可能不如小阵列！',
        },
      ],
    },
    {
      id: '1.5',
      title: '1.5 多元算力生态全景（昇腾 / AMD / Groq LPU / Cerebras）',
      isCore: false,
      tier: 'established',
      readTime: '11 分钟',
      tags: ['昇腾', 'AMD MI300X', 'Groq LPU', 'Cerebras', '多元算力'],
      goal: '跳出单一厂商视角，横向解构 AMD CDNA、华为昇腾达芬奇 Cube、Groq 纯片上 SRAM 与 Cerebras 晶圆级引擎四大架构流派的硬核取舍。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'DaVinci Cube (达芬奇 3D 矩阵核)',
              brief: '华为昇腾 AI Core 的核心计算引擎，显式拆分为 Cube（16×16×16 矩阵）、Vector（向量）与 Scalar（标量控制）三路并行。',
              refLessonId: '4.6',
            },
            {
              term: 'CDNA & Chiplet (AMD 计算架构)',
              brief: 'AMD 面向数据中心专设的算力架构（如 MI300X），通过 8 颗计算芯粒 + 4 颗 IO 芯粒堆出业界领先的 192GB 单卡 HBM 容量。',
              refLessonId: '2.3',
            },
            {
              term: 'Deterministic SRAM Architecture',
              brief: 'Groq LPU 开创的激进路线：彻底抛弃外部 HBM 与硬件动态调度，全靠几百 MB 片上 SRAM + 静态编译器纳秒级排班换取极限低延迟。',
              refLessonId: '2.1',
            },
            {
              term: 'Wafer-Scale Engine (晶圆级芯片)',
              brief: 'Cerebras 将整张 300mm 硅晶圆做成单颗超级芯片（44 GB 片上 SRAM、21 PB/s 带宽），以硬件冗余绕过缺陷打破光罩极限。',
              refLessonId: '2.3',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '全球 AI 算力江湖绝非 NVIDIA 铁板一块，而是演化出了四条截然不同的破局路线：**AMD Instinct** 是正面硬刚的“超大显存同路线挑战者”；**华为昇腾（Ascend）** 是以 3D 魔方 Cube 与超节点全对等互联突围的“自主生态主力军”；**Groq LPU** 是干脆扔掉慢吞吞的 HBM、把整块芯片变成一块 **80 TB/s 超高速书桌**的“极速吐字狂人”；而 **Cerebras WSE** 更是把一整张 12 英寸硅晶圆直接做成了单颗巨无霸芯片！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: 'AMD Instinct（CDNA 3/4：MI300X / MI325X）——用显存容量与带宽打差异化：',
              body: '采用先进的 3D/2.5D Chiplet 拼装（8 颗 5nm XCD 计算芯粒叠在 4 颗 6nm IOD 上），配齐 **192GB–256GB HBM3/3e** 与 **5.3–6.0 TB/s** 带宽。在推理 70B/405B 模型时，单卡可装下双倍甚至三倍于 H100 (80GB) 的权重与 KV Cache，显著减少跨卡 Tensor Parallelism 通信开销；软件侧通过 **ROCm + HIP + Triton** 加速抹平与 CUDA 的差距。',
            },
            {
              lead: '华为昇腾（Ascend 910B / 910C + 超节点）——达芬奇 Cube 与系统级换道超车：',
              body: '核心 AI Core 将 **Cube（16×16×16 矩阵乘）**、**Vector（激活/归一化）** 与 **Scalar（标量控制）** 明确物理分离，搭配显式分层片上缓冲区（L0A/L0B/L0C/Unified Buffer），由 **CANN / Ascend C / HCCL** 驱动。面对单卡先进制程受限，昇腾通过 **CloudMatrix 384 超节点** 用高带宽全对等总线把 384 颗 NPU 联成一台逻辑巨机，用集群级 Scale-Up 密度补齐单芯片代差。',
            },
            {
              lead: 'Groq LPU（TSP 张量流处理器）——把 HBM 墙直接物理拆除：',
              body: 'Groq 认为大模型 Decode 的死穴全在 HBM 带宽墙与硬件动态调度的不确定性。于是 LPU 根本不接 HBM，全片铺满 **230 MB 高速片上 SRAM**，片上带宽高达惊人的 **80 TB/s**（约为 H100 的 **24 倍**），由编译器精确规划每一纳秒的数据流向，单用户吐字轻松飙破 **300–800 tokens/s**！致命代价是单卡装不下大模型，跑 70B FP8 模型需级联 **数百颗 LPU**，机柜占地与集群 CapEx 极高。',
            },
            {
              lead: 'Cerebras WSE-3（Wafer-Scale Engine）——整张晶圆即芯片：',
              body: '面积高达 **46,225 mm²**（57 倍于 H100）、集成 4 万亿晶体管与 **44 GB 片上 SRAM**，片上互联带宽达 **21 PB/s**。通过晶圆内预设冗余核心（Redundant Cores）与软件路由绕过制造坏点，既突破了单颗芯片 858 mm² 光罩极限，又将片上容量拉升到足以单机装下数十 B 级模型实现超低延迟推理。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '多元算力采购与迁移决策卡：什么场景值得跳出 NVIDIA 生态？',
          problem: '非英伟达芯片（AMD / 昇腾 / Groq）往往在单项指标（容量、价格、自主可控或极速延迟）上有亮眼优势，工程团队如何避免“买得便宜、调得崩溃”？',
          why: '算力硬件的真实产出 = `纸面算力 × 软件栈 MFU`。如果缺乏成熟的高阶融合算子（FlashAttention / FP8 GEMM / MoE All-to-All），纸面 100% 性能可能只能跑出 30%。',
          fix: '按真实业务约束精准卡位：① **大显存性价比推理**（如单卡塞下 70B-FP8 或大 KV Cache）评估 **AMD MI300X/325X**（优先跑 vLLM/SGLang 官方支持模型）；② **信创/自主可控与国内大规模集群**选 **华为昇腾 910B/C**（深度绑定 MindIE/vLLM-Ascend 与 CANN）；③ **实时语音交互/超高频 Agent 极速响应**可用 API 或专用机柜接入 **Groq / Cerebras**。',
          tradeoffs: '切换生态隐性成本极高：需投入专职团队适配 Triton/Ascend C/HIP 算子、排查集合通信库（RCCL/HCCL）尾延迟，并承受前沿新模型（如 DeepSeek 新版）晚 2–6 周适配的时间差。',
          whenToUse: '业务已锁定成熟主流模型族（Qwen / Llama / DeepSeek 主流版本），且预算、合规或极端低延迟指标带来明确 ROI。',
          whenNotToUse: '小团队人手不足、模型每天都在魔改定制 CUDA Kernel，此时省下的硬件采购费远远不够填工程人月大坑。',
        },
        {
          type: 'code',
          title: '容量 vs 带宽硬核算账：部署 Llama-3 70B (FP8 ≈ 70 GB) 需要几张卡？极限吐字多快？',
          filename: 'multi_vendor_decode_math.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 目标模型：70B FP8 权重 ≈ 70 GB（忽略小 Batch KV Cache，按 80% 有效内存带宽估算 Batch=1 理论极限）
model_gb = 70.0
bw_eff = 0.80

chips = [
    ("NVIDIA H100 (80GB HBM3)",   80.0,  3.35),   # (名称, 单卡容量GB, 单卡带宽TB/s)
    ("AMD MI300X (192GB HBM3)",  192.0,  5.30),
    ("Ascend 910B (64GB HBM2e)",  64.0,  1.60),
    ("Groq LPU (230MB SRAM)",      0.23, 80.00),
]

import math
print(f"{'芯片平台':<26} | {'最少卡数':>6} | {'聚合带宽(TB/s)':>12} | {'B=1 理论极限(tok/s)':>18}")
print("-" * 74)
for name, cap_gb, bw_tbs in chips:
    # 为 KV Cache 与系统预留 ~15% 容量余量
    min_cards = math.ceil(model_gb / (cap_gb * 0.85))
    # 简化：假设 TP 切分后有效带宽线性叠加（实际受跨卡 AllReduce 延迟折损，LPU 片间极快但卡数极多）
    agg_bw_gbs = min_cards * bw_tbs * 1000.0 * bw_eff
    # 注意：Groq 实际多卡流水线并行受单卡切分权重与片间同步约束，上限常在数百 tok/s
    raw_tps = agg_bw_gbs / model_gb
    note = " (需机柜级级联!)" if min_cards > 100 else ""
    print(f"{name:<26} | {min_cards:6d} | {min_cards*bw_tbs:12.1f} | {raw_tps:14.0f}{note}")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 全球五大 AI 算力芯片架构生态全景',
          headers: ['芯片平台', '矩阵微架构', '存储体系与单卡容量', '单卡带宽', '软件栈 / 通信库', '核心杀手锏与短板'],
          rows: [
            ['NVIDIA H100 / B200', 'SM + Tensor Core', '80GB HBM3 / 192GB HBM3e', '3.35 / 8.0 TB/s', 'CUDA / NCCL', '全栈生态绝对王者；采购贵且排期长'],
            ['AMD MI300X / MI325X', 'CDNA + Matrix Core', '192GB / 256GB HBM3/3e', '5.3 / 6.0 TB/s', 'ROCm / RCCL', '单卡容量与带宽性价比高；长尾算子略逊'],
            ['华为昇腾 910B / 910C', 'DaVinci 3D Cube+Vec', '64GB / 128GB HBM', '1.6–3.2 TB/s', 'CANN / HCCL', '自主可控+超节点 Scale-Up；调优门槛偏高'],
            ['Groq LPU', 'TSP 静态张量流引擎', '230 MB 纯片上 SRAM', '80 TB/s', 'Groq Compiler', 'Decode 吐字速度断层领先；容量极小成本高'],
            ['Cerebras WSE-3', '90 万稀疏核心晶圆阵列', '44 GB 纯片上 SRAM', '21 PB/s（片上）', 'Cerebras SDK', '单晶圆超低延迟推理；整机专用运维门槛高'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师评测新芯片的“三板斧”',
          content:
            '面对任何新架构 AI 芯片，绝不要被发布会 PPT 上的稀疏 TFLOPS 牵着鼻子走，直接拷问三个硬核数字：① **STREAM 实测有效带宽**（看片外 HBM 或片上 SRAM 能不能跑出标称的 80%+）；② **真实模型端到端 MFU 与 TTFT/TPOT**（看主流开源框架 vLLM/SGLang 跑 Qwen/DeepSeek 时的算子融合与 FP8 支持度）；③ **多卡 AllReduce / All-to-All 实测带宽**（很多芯片单卡不差，一上 8 卡/64 卡 MoE 集群通信直接崩盘）。\n核心工程表达：算力芯片的终极护城河是“微架构实测有效带宽 × 编译器融合效率 × 集合通信库扩展性”的三维乘积。',
        },
        {
          type: 'quiz',
          question:
            '思考题：Groq LPU 凭借纯片上 SRAM 跑出了远超 H100 的推理吐字速度，为什么各大模型厂不用 Groq LPU 来预训练千亿参数大模型？',
          answer:
            '算一笔显存容量经济账就一目了然：混合精度 AdamW 预训练一个 100B 模型，仅权重、梯度和优化器状态就需约 `16 Bytes/参数 × 100B = 1.6 TB`，加上大 Batch 中间激活值（Activations）总计动辄数 TB 到数十 TB！单颗 Groq LPU 仅有 230 MB 片上 SRAM，光装下静态训练状态就需要 **7,000–10,000 颗芯片** 级联，机房占地、互连复杂度与硬件采购 TCO 彻底失控；况且预训练是极度 Compute-Bound（算术强度极高），HBM 带宽早已不是瓶颈，完全不需要花天价去买纯 SRAM 带宽。',
        },
      ],
    },
    {
      id: '1.6',
      title: '1.6 端侧与边缘 AI 芯片（NPU 与功耗墙）',
      isCore: false,
      tier: 'established',
      readTime: '10 分钟',
      tags: ['NPU', '统一内存', '功耗墙', 'LPDDR5X', 'DVFS'],
      goal: '从手机 SoC 与智驾域控的 TDP 功耗墙出发，量化理解 UMA 统一内存带宽天花板、NPU 低比特微架构与 Thermal Throttling 降频规律。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'UMA (Unified Memory Architecture)',
              brief: '统一内存架构：CPU、GPU 与 NPU 共享同一块物理 LPDDR 内存池，实现 Zero-Copy 零拷贝，省去 PCIe 搬运与双份内存浪费。',
              refLessonId: '9.5',
            },
            {
              term: 'DVFS & Thermal Throttling',
              brief: '动态电压频率调节与热节流：端侧无风扇被动散热，芯片持续高负载触碰结温上限时被迫大幅降频降压保命。',
              refLessonId: '8.4',
            },
            {
              term: 'LPDDR5X Bandwidth Wall',
              brief: '低功耗内存带宽墙：手机 64-bit LPDDR5X 带宽仅 ~60–77 GB/s（不到 H100 的 1/45），直接封死了端侧大模型 Decode 速度。',
              refLessonId: '3.4',
            },
            {
              term: 'VTCM / TCM (紧耦合片上内存)',
              brief: '端侧 NPU（如高通 Hexagon）内置的几 MB 级高速 SRAM，专门缓存激活与算子融合中间结果，减少昂贵的 LPDDR 读写。',
              refLessonId: '2.1',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '如果说数据中心 GPU 是装在液冷机房里轰鸣的重型柴油发电机（单卡烧掉 **700W–1200W**），那手机 SoC（Apple A18 / 骁龙 8 Elite）与车载智驾芯片（NVIDIA Orin/Thor）则是装在手表壳里的精密机械机芯——必须在 **3W–10W（手机）** 或 **30W–250W（智驾）** 的严苛**功耗墙（Power Wall）**下静音运行。在端侧世界里，峰值 TOPS 只是短跑爆发力，真正决定用户体验的是 **持续不降频能效（Sustained J/token）** 与 **LPDDR 带宽上限**！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '被动散热红线与 DVFS 热节流：',
              body: '智能手机整机持续散热能力极限只有 **4W–6W**（否则外壳超过 45°C 烫手且电池续航崩盘）。芯片刚启动大模型 Prefill 时可以短暂冲刺到 10W+，但 30 秒内就会触及结温红线，PMIC 通过 **DVFS** 强制把频率砍掉 40%–60%，实测吐字速度从 18 tok/s 骤降到 8 tok/s。',
            },
            {
              lead: 'UMA 统一内存的双刃剑（手机 64-bit vs Mac 512-bit）：',
              body: 'UMA 让 CPU、GPU、NPU 直接共享指针访问同一块 LPDDR5X，彻底消灭了传统 PC 内存→显存的 PCIe 拷贝延迟。但受限于手机主板空间与功耗，LPDDR5X 位宽通常仅 **64-bit**（~68–77 GB/s）；而 Apple M4 Max 靠巨型封装把位宽暴力拓宽到 **512-bit**，直接拉出 **546 GB/s** 带宽与 128 GB 共享大池，成为端侧大模型断层神器。',
            },
            {
              lead: '端侧 NPU 微架构特征（以 Apple ANE / Qualcomm HTP 为例）：',
              body: '端侧 NPU 彻底摒弃 FP64 和复杂动态控制，围绕 **INT8 / INT4 / FP16** 固定功能张量引擎与 **几 MB 级片上 TCM/SRAM** 构建。通过静态图算子融合把整层 Attention/MLP 尽量留在片上算透，避免高频碰触每比特耗电更高的 LPDDR，使每瓦特算力远超同 SoC 内的移动 GPU。',
            },
            {
              lead: '低比特量化（W4A16 / W4A8）是端侧大模型的唯一入场券：',
              body: '在 68 GB/s 的窄水管里，一个 7B-FP16 模型权重高达 14 GB（手机内存直接爆掉，且理论极限不足 5 tok/s）。必须通过 **INT4 权重量化（GGUF Q4_K_M / AWQ / GPTQ）** 把体积压到 ~4.2 GB，才能同时挤进手机 12GB/16GB 内存红线并把 Decode 速度拉到人类可流畅阅读的 12–15 tok/s。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '端侧/边缘 AI 执行引擎选型决策卡：该跑在 NPU、移动 GPU 还是云端？',
          problem: '想在手机、轻薄本或智能座舱上落地 3B–7B 大模型，应该调用厂商专有 NPU（QNN / CoreML ANE）、移动 GPU（Metal / Vulkan / OpenCL）还是直接走端云协同？',
          why: 'NPU 能效最高（省电 2×–4×）但对动态 KV Cache 长度、新奇算子与低比特反量化支持严苛；移动 GPU 通用性最好但功耗偏高易触发热节流。',
          fix: '采用**异构分工策略**：固定步长 Prefill（计算密集、吃电最狠）与视觉编码器（ViT）优先下发 **NPU** 保续航；动态变长 Decode 与非标准量化算子优先用 **GPU (MLX/llama.cpp Metal/Vulkan)** 或经厂商深度编译的 **NPU 静态分桶图（Bucketed Static Graph）**；复杂长推理（>8K 上下文 / 强逻辑）果断路由至**云端**。',
          tradeoffs: '为 NPU 适配静态分桶图（如预设 128/512/2048 序列长度）会显著增加打包体积与跨芯片厂商（高通/联发科/苹果）的碎片化维护成本。',
          whenToUse: '高隐私要求（个人邮件/相册摘要）、断网离线可用（车载语音/座舱）或零云端 API 边际成本的高频短文本任务。',
          whenNotToUse: '需要超长上下文（32K+）或复杂深度推理（Coding/Research Agent），强塞端侧只会导致手机发烫卡死且智商远不及云端模型。',
        },
        {
          type: 'code',
          title: '端侧大模型硬核算账：不同端侧硬件跑 7B-INT4 (~4.2 GB) 的带宽封顶速度与电量消耗',
          filename: 'edge_npu_bandwidth_math.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 端侧跑 Qwen-7B (INT4 量化，权重约 4.2 GB，按 75% 有效内存带宽计算 Batch=1 吐字极限)
weight_gb = 4.2
bw_eff = 0.75

devices = [
    ("旗舰手机 SoC (64-bit LPDDR5X)",   68.0,   5.5),   # (名称, 理论带宽 GB/s, 持续功耗 W)
    ("普通轻薄本 (128-bit LPDDR5X)",  120.0,  22.0),
    ("车载 Orin AGX (256-bit LPDDR5)", 204.0,  50.0),
    ("Apple M4 Max (512-bit UMA)",    546.0,  42.0),
]

print(f"{'端侧/边缘设备':<30} | {'极限吐字(tok/s)':>13} | {'每 Token 能耗(J/tok)':>18}")
print("-" * 70)
for name, bw_gbs, power_w in devices:
    tps = (bw_gbs * bw_eff) / weight_gb
    j_per_tok = power_w / tps
    print(f"{name:<30} | {tps:10.1f} t/s | {j_per_tok:14.2f} J/tok")
print("\\n洞察：手机虽只有 12 tok/s，但仅耗 0.45 J/tok（4500mAh≈60kJ 电池可连续生成超 10 万 Token，真正卡脖子的是热节流而非电池容量！）")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 云端 GPU vs 桌面 UMA vs 车载智驾 vs 手机 NPU',
          headers: ['对比维度', '云端 GPU（H100）', '桌面 UMA（M4 Max）', '车载智驾（Orin/Thor）', '手机旗舰 NPU（骁龙/A18）'],
          rows: [
            ['持续功耗墙（TDP）', '700W（风冷/液冷）', '40W–70W（主动风冷）', '30W–250W（车规液冷）', '4W–6W（无风扇被动散热）'],
            ['存储类型与位宽', 'HBM3（5120-bit）', 'LPDDR5X（512-bit）', 'LPDDR5X（256-bit+）', 'LPDDR5X（64-bit）'],
            ['理论内存带宽', '3,350 GB/s', '546 GB/s', '204–400+ GB/s', '60–77 GB/s'],
            ['主流推理精度', 'BF16 / FP8 / FP4', 'FP16 / INT4 (MLX/GGUF)', 'INT8 / FP8 / FP16', 'INT4 / W4A8 / INT8'],
            ['核心系统约束', '高并发总吞吐与单 Token 成本', '大容量本地运行 70B 级模型', '极低端到端确定性延迟与车规安全', '不烫手、省电、低内存占用'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：戳破“80 TOPS 手机 NPU”的参数迷雾',
          content:
            '手机发布会最爱宣传 NPU 算力突破 60–80 TOPS，但跑端侧 7B 大模型时，生成阶段（Decode）几乎 100% 卡死在 **LPDDR5X 内存带宽墙** 上——就算把 NPU 算力免费翻 10 倍到 800 TOPS，只要位宽还是 64-bit（~68 GB/s），7B-INT4 的吐字速度依然被物理铁律死死钉在 **~12 tok/s**！高 TOPS 真正发挥威力的是 **Prefill（首字延迟 TTFT）** 与高分辨率相机图像/视频流处理。\n核心工程表达：端侧 LLM 性能由 `Effective LPDDR Bandwidth / Quantized Weight Size` 封顶，并受制于被动散热包络下的 DVFS Thermal Throttling。',
        },
        {
          type: 'quiz',
          question:
            '思考题：同样是 14 英寸笔记本电脑，为什么搭载 Apple M4 Max (128GB) 跑本地 70B-INT4 模型能流畅吐字，而同价位配备顶配 CPU + 16GB 独立显卡的轻薄本却寸步难行？',
          answer:
            '核心赢在 **UMA 超宽位宽（512-bit）带来的 546 GB/s 带宽** 与 **上百 GB 统一大池** 的双重降维打击！70B-INT4 权重约需 ~40 GB：普通轻薄本独显仅有 16 GB 显存，装不下被迫把大部分模型层卸载（Offload）到系统 DDR5 内存上跑，瞬间撞上两条死墙——系统内存带宽仅 ~70–90 GB/s 且还要反复跨 PCIe 总线搬运，吐字掉到 1–2 tok/s；而 M4 Max 直接把 40 GB 全装在统一内存池里零拷贝直跑，`546 × 0.75 ÷ 40 ≈ 10.2 tok/s`，实现流畅阅读体验。',
        },
      ],
    },
    {
      id: '1.7',
      title: '1.7 GPU 架构建模与黄金参考模型（Golden Model / SystemC / Timeloop）',
      isCore: true,
      tier: 'fundamental',
      readTime: '13 分钟',
      tags: ['核心主线', 'GPU 架构建模', 'Golden Model', 'SystemC', 'Timeloop', 'DSE'],
      goal: '站在 Principal 芯片架构师视角，掌握流片前四级建模保真度光谱、Timeloop 空间映射 DSE、HW-SW 编程契约定义与硅片相关性校准闭环。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Golden Model (黄金参考模型)',
              brief: '用 C++/Python 实现的 Bit-exact 功能级“软件真值模型”，严格定义指令语义与舍入行为，是 RTL 验证与编译器/驱动并行开发的唯一标准。',
              refLessonId: '2.5',
            },
            {
              term: 'DSE (Design Space Exploration)',
              brief: '设计空间探索：在固定 Die 面积与功耗预算内，用自动化仿真扫过成千上万组阵列尺寸、SRAM 容量与数据流组合，寻找帕累托最优架构。',
              refLessonId: '2.5',
            },
            {
              term: 'TLM 2.0 (Transaction-Level Modeling)',
              brief: 'SystemC 事务级建模：把总线读写抽象成带延迟和背压（Backpressure）的数据包而非逐根信号线翻转，比 RTL 快 1,000× 以上，是架构定型主力。',
              refLessonId: '4.4',
            },
            {
              term: 'EDP (Energy-Delay Product)',
              brief: '能耗延迟积（`Energy × Latency`）：芯片架构评估的核心综合指标，防止为了极端降延迟而烧穿功耗墙，或为了省电把延迟拖垮。',
              refLessonId: '3.4',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '造一颗 3nm 旗舰 AI GPU 从立项到流片（Tape-out）耗资 **$100M–$300M**、周期长达 **18–24 个月**，绝无可能“先画完 RTL 流出来再看跑 DeepSeek 快不快”！芯片架构团队在写第一行 SystemVerilog 之前，必须搭建一座**多保真度建模金字塔**——从毫秒级解析器（Analytical/Timeloop）到分钟级事务模型（SystemC TLM），再到周期精确微架构仿真器（Cycle-Accurate）——把未来 2 年的旗舰大模型 Workload 灌进去提前抓出片上 NoC 拥塞、L2 抖动与 SRAM 瓶颈，同时冻结 **Golden Model 软硬件契约**，让软件栈与硬件电路**左移并行（Shift-Left）**开发。',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '四级建模精度与仿真速度光谱（跨越 7 个数量级）：',
              body: '① **L0 解析模型（Analytical / MIT Timeloop + Accelergy）**：毫秒级，结合工艺能耗模型（CACTI/Aladdin）秒扫上万种 Tiling 与 Dataflow 映射方案，锁定 PPA 粗粒度最优区；② **L1 功能黄金模型（Functional Golden Model / ISS）**：秒级，严格保证 FP8/BF16 舍入、异常与内存一致性 Bit-exact，充当 UVM 验证 Scoreboard 的唯一标准答案；③ **L2 事务级性能模型（SystemC TLM 2.0）**：10–100 KIPS，精准建模 AXI/NoC 仲裁、信用反压（Credit Backpressure）与 HBM 控制器排队，是工业界拍板微架构规格的绝对核心；④ **L3 周期精确与 RTL 仿真（GPGPU-Sim / Accel-Sim / Verilator）**：1–100 Hz，精确到单周期 MSHR 满载、Warp 调度冲突与 Bank 冲突，仅用于截取关键热点切片（SimPoint）做局部精校。',
            },
            {
              lead: '空间映射（Mapping Space）与 Timeloop 建模精髓：',
              body: '同样的硬件规格（例如 128×128 MAC 阵列 + 32 MB 片上 SRAM），改变循环分块尺寸（Tiling）、循环嵌套顺序（Loop Order）与并行切分轴（Spatial Unrolling），同一层 GEMM 的外部 HBM 访问量和总能耗可以相差 **5×–10×**！Timeloop 将芯片拆解为 `Architecture YAML + Workload YAML + Mapping Constraints`，自动搜索最小 **EDP** 映射，确保架构评估比的是“硬件真实上限”而非“蹩脚映射代码”。',
            },
            {
              lead: '定义 HW/SW 编程抽象契约（架构师最高话语权）：',
              body: '顶级 GPU 架构师不止决定“放多少 MB L2”，更决定**硬件该向软件暴露什么原语**：是靠硬件隐式 Cache 还是暴露显式 Scratchpad？要不要加异步硬件 DMA（Hopper **TMA** + `mbarrier`）？要不要把累加器剥离通用寄存器放进专用 **TMEM**？一旦把底层机制暴露得过于晦涩，编译器与 PyTorch/vLLM 生态将根本吃不满这颗芯片的理论算力。',
            },
            {
              lead: '硅片相关性校准（Silicon Correlation）防止“模拟器自嗨”：',
              body: '未经校准的性能模拟器就是昂贵的随机数生成器。成熟大厂在立项下一代架构前，必先用微基准测试集（Pointer Chasing 测真实 L1/L2/HBM 延迟、Stride Access 测 Bank 冲突、Roofline Microbench 测有效峰值）在**上一代量产硅片**上反向校准 TLM 模型，必须把预测误差收敛在 **±5%–10%** 以内，后续针对下一代新特性的推演才具备商业拍板效力。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: 'Principal 级架构 DSE 决策卡：面对下一代 MoE + MLA 芯片，如何组合四级建模工具？',
          problem: '公司规划下一代 800 mm² AI 加速卡，架构评审会吵翻了：A 派主张加 40 MB L2 Cache 保 MLA/MoE 带宽，B 派主张砍 L2 换多塞 24 个 SM，如何在 2 周内拿出无懈可击的定量决策依据？',
          why: '直接上 Cycle-Accurate 跑完整 DeepSeek-V3 一层需要跑几周，而纯纸面 Roofline 又完全看不到 L2 Cache 命中率非线性拐点与片上 NoC 热点拥塞。',
          fix: '采用**漏斗式分层建模（Funnel Methodology）**：第 1–3 天用 **Analytical + Timeloop** 扫出候选面积分配的帕累托边界（剔除明显不合理的 90% 方案）；第 4–10 天用校准过的 **SystemC TLM** 灌入真实 Prefill + Decode + MoE All-to-All 关键层 Trace，定量输出两种方案的 L2 命中率、HBM 队列拥塞与端到端 TCO；最后仅对胜出方案的局部热路径跑 **Cycle-Accurate** 验证仲裁细节。',
          tradeoffs: '漏斗分层极大压缩了探索周期，但极度考验**Workload 切片代表性（Trace Sampling）**——若漏掉了长上下文 KV Cache 访存或通信同步尾延迟切片，DSE 结论可能严重偏离线上真实收益。',
          whenToUse: '任何流片前芯片微架构定义（Pre-Silicon Architecture Exploration）、新算子指令扩展评审（ISA Extension）或竞品芯片逆向瓶颈拆解。',
          whenNotToUse: '已有现成量产芯片只需做软件算子调优——此时直接用 `nsys`/`ncu` 在真卡上实测远比搭模拟器准确高效。',
        },
        {
          type: 'code',
          title: '可运行微缩版 DSE 模拟器：定量探索 SRAM Tile 大小对 HBM 流量、算力隐藏与能耗 (EDP) 的影响',
          filename: 'mini_golden_dse.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 极简事务级/解析 DSE 模拟器：探索单 SM 上 GEMM (M=4096, N=4096, K=4096, FP8) 的最优 Tile 尺寸
M, N, K = 4096, 4096, 4096
SM_TFLOPS = 15.0        # 单 SM FP8 峰值 (~1979/132)
SM_HBM_GBS = 25.4       # 单 SM 分摊 HBM3 带宽 (~3350/132)
SM_SRAM_KB = 228        # 单 SM 可用 Shared Memory 上限
E_MAC_PJ, E_SRAM_PJ_B, E_HBM_PJ_B = 0.3, 1.5, 22.0  # 1 Byte 访存能耗与 1 MAC 能耗

print(f"{'Tile(BMxBNxBK)':<16} | {'双缓冲SRAM':>9} | {'HBM流量(MB)':>11} | {'耗时(ms)':>8} | {'瓶颈':<8} | {'能耗(mJ)':>8}")
print("-" * 76)
for bm, bn, bk in [(32, 32, 32), (64, 64, 64), (128, 128, 64), (128, 256, 64), (256, 256, 64)]:
    sram_kb = 2 * (bm * bk + bk * bn) / 1024.0  # Double Buffering (2 stages), FP8=1B
    if sram_kb > SM_SRAM_KB:
        print(f"{f'{bm}x{bn}x{bk}':<16} | {sram_kb:7.1f}KB | --- 超出单 SM {SM_SRAM_KB}KB 物理上限! ---")
        continue
    # 每个输出 Tile (BMxBN) 遍历 K 需要从 HBM 读入 (BM*K + K*BN) Bytes；总输出块数 = (M/BM)*(N/BN)
    n_tiles = (M // bm) * (N // bn)
    hbm_bytes = n_tiles * (bm * K + K * bn) + M * N  # 含写回 C
    total_flops = 2 * M * N * K
    # 双缓冲假设搬运与计算重叠：每块耗时取 max(compute, memory)
    t_comp_ms = (total_flops / (SM_TFLOPS * 1e12)) * 1e3 / 132.0
    t_mem_ms  = (hbm_bytes / (SM_HBM_GBS * 1e9)) * 1e3 / 132.0
    t_eff_ms  = max(t_comp_ms, t_mem_ms)
    bound = "Compute" if t_comp_ms >= t_mem_ms else "HBM-Mem"
    energy_mj = ((total_flops / 2) * E_MAC_PJ + hbm_bytes * E_HBM_PJ_B) * 1e-9
    print(f"{f'{bm}x{bn}x{bk}':<16} | {sram_kb:7.1f}KB | {hbm_bytes/1e6:11.1f} | {t_eff_ms:8.3f} | {bound:<8} | {energy_mj:8.2f}")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 芯片架构建模四级保真度光谱与工业工具链',
          headers: ['建模层级', '典型工具 / 语言', '仿真速度', '与硅片误差', '核心用途与可捕捉瓶颈'],
          rows: [
            ['L0 解析与映射搜索', 'Timeloop / Accelergy (YAML+Py)', '毫秒–秒级', '±15%–25%', '自动搜索 Dataflow/Tiling 空间，筛选宏观 PPA 与能耗帕累托边界'],
            ['L1 功能黄金模型', 'C++ / Python ISS (Golden Model)', '秒级（MIPS）', 'Bit-Exact (0)', '定义 ISA/算子数值真值，驱动软件栈左移开发与 RTL 验证比对'],
            ['L2 事务级性能模型', 'C++ SystemC (TLM 2.0)', '分钟级（10-100KIPS）', '±5%–10%（校准后）', '工业界架构定型绝对主力：探索 L2/NoC/HBM 带宽争用与异步气泡'],
            ['L3 周期精确模型', 'GPGPU-Sim / Accel-Sim / gem5', '小时–天级（Hz-KHz）', '±3%–8%', '追踪单周期 Warp 仲裁、MSHR 满载、Bank Conflict 与局部热路径'],
            ['L4 RTL 逻辑仿真', 'SystemVerilog + Verilator / FPGA', '极慢（几 Hz）', '周期 100% 精确', '流片前最终功能签核（Sign-off）与精确综合面积/时序验证'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: 'AI 结对实战与 Principal 架构师算账视角',
          copyText:
            '请用 150 行 Python 帮我写一个极简的“片上 SRAM + Tensor Core 矩阵乘阵列”事务级耗时与能耗模拟器（Golden Model DSE）：输入矩阵维度 (M, K, N)、片上 SRAM 容量(MB)、HBM 带宽(TB/s)、峰值算力(TFLOPS) 及 pJ/byte 能耗参数，自动搜索合法的 Double-Buffered Tiling 分块并输出 Compute/Memory 耗时、瓶颈归属、EDP 能耗延迟积和最优硬件配置建议。',
          content:
            '想切入高薪的「GPU 架构建模 / AI 芯片体系结构」岗位，切忌一上来死啃百万行 gem5 源码！用上面的 Prompt 先亲手写出一个可运行的 Python DSE 模型，再过渡到 **MIT Timeloop + SystemC TLM**。面试官真正看重的不是你会背几个工具名，而是你能不能用数据回答：**“在 800 mm² 芯片面积上限里，多划 25 mm² 给 L2 Cache，还是多塞 16 个 SM，哪一个让 128K 长上下文 DeepSeek 推理的单 Token TCO 降得更狠？”**\n核心工程表达：Golden Model 与多保真度 TLM/Timeloop 仿真可在 RTL 流片前完成 Dataflow、片上存储容量与互连拥塞的定量 DSE，并通过硅片微基准校准保证 ±10% 内预测精度。',
        },
        {
          type: 'quiz',
          question:
            '思考题：为什么顶级芯片大厂的 GPU 架构建模师 JD 里，不仅要求精通微架构与 C++/SystemC 仿真，还特别强调“定义 GPU 编程模型抽象，主导软硬件协同接口（HW/SW Interface）设计”？',
          answer:
            '因为现代 AI 芯片早已进入 **HW/SW Co-Design 时代**，纯靠堆晶体管换算力已触及物理极限。如果硬件架构师设计的微架构（如多级异步搬运、Tile 内存布局、非对称核心调度或专用累加存储）没有提炼出清晰、正交且编译器友好的编程模型抽象（如 Hopper 的 TMA Descriptor + `mbarrier` + Warp Specialization，或 Blackwell 的 TMEM + `tcgen05`），那么哪怕流片出了世界第一的纸面算力，上层编译器（Triton/XLA/TVM）与框架（PyTorch/vLLM）也根本用不起来，造成 50%+ 的硅片面积沦为“暗硅（Dark Silicon）”。架构建模师正处于硬件电路与软件生态的唯一咽喉位置。',
        },
      ],
    },
  ],
};
