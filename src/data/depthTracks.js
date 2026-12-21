// SiliconNote v7 三阶纵深架构元数据底座（与单课知识半衰期 `tier` 正交）
// depth = 纵向认知纵深：'intro' (入门总览 · 物理直觉与算账层) | 'advanced' (进阶实战 · 系统实现与生产调优层) | 'principal' (顶尖深水区 · 微架构极限与软硬协同研究层)

export const DEPTH_ORDER = ['intro', 'advanced', 'principal'];

export const DEPTH_TRACKS = {
  intro: {
    id: 'intro',
    label: '入门总览',
    shortLabel: '入门 1-3月',
    layerName: '物理直觉与算账层',
    duration: '1-3个月',
    recommendedHours: '40–60 小时',
    subtitle: '打破黑盒：建立从硅片物理、HBM 带宽、Roofline 算账到 KV Cache 推理的全景直觉',
    targetAudience: '集成电路/电子信息/计算机本科生、转行 AI 系统的初学者',
    accentColorKey: 'emerald',
    startLessonId: '0.1',
    coreLabIds: ['lab1', 'lab2', 'lab3', 'lab4'],
    milestones: [
      '能用一句话和手算账说清“为什么大模型 Decode 阶段 99% 的算力都在等 HBM 搬运”',
      '会算任意显卡的 Roofline 拐点（峰值算力 ÷ 显存带宽）及 7B/70B 模型的 Batch=1 理论极限速度',
      '能在 10 秒内向面试官讲明白 GPU Warp、TPU 脉动阵列、BF16 与 PagedAttention 的底层取舍',
      '独立完成云端 24GB 显卡部署 vLLM、故意复现并修复一次 CUDA OOM，并跑通手写 Roofline 算账脚本',
    ],
    capstoneGoal: '独立交付《个人 AI 芯片算账笔记》+ 云端单卡 vLLM 部署与 OOM 排障日记（实战 L0–L2）',
    readingList: [
      {
        title: 'Roofline: An Insightful Visual Performance Model (Williams et al., 2009)',
        tag: '底层物理',
        note: '整本 AI 系统性能工程的圣经起点：一切加速都在爬带宽斜坡或抬算力屋顶。',
      },
      {
        title: 'Andrej Karpathy: Let’s build GPT from scratch',
        tag: '动手直觉',
        note: '300 行代码亲眼看透自回归逐字生成与 Attention 的二次方访存代价。',
      },
      {
        title: 'NVIDIA Hopper / Blackwell 架构白皮书（前两章速览）',
        tag: '芯片规格',
        note: '学会只盯 5 个真指标：显存容量、带宽、稠密算力、互联、TDP。',
      },
    ],
  },
  advanced: {
    id: 'advanced',
    label: '进阶实战',
    shortLabel: '进阶 6-12月',
    layerName: '系统实现与生产调优层',
    duration: '6个月-1年',
    recommendedHours: '150–240 小时',
    subtitle: '深入生产：打通 vLLM 内核、Chunked Prefill、量化选型、5D 并行、Nsight 抓气泡与 6 步容量 TCO',
    targetAudience: '冲击大厂 AI Infra / 推理引擎 / 芯片性能岗的实习生、应届生与 1–3 年研发工程师',
    accentColorKey: 'sky',
    startLessonId: '1.8',
    coreLabIds: ['lab5', 'lab6', 'lab7', 'lab10', 'lab11'],
    milestones: [
      '掌握 vLLM v1 多进程调度、零填充扁平批处理、Chunked Prefill Token Budget 与 6 步线上集群容量算账',
      '能按场景拍板 W8A8 / W4A16 / FP8 / NVFP4 量化方案、投机采样盈亏点与同卡分块 vs 物理 PD 分离',
      '熟练使用 nsys/ncu/py-spy/dcgmi 定位假 99% GPU-Util、隐式同步气泡、Host OOM (Exit 137) 与 CFS 限流',
      '能用开环泊松压测绘出 Goodput 帕累托曲线，并完成 Nano-vLLM 源码改造或自写 Triton 融合算子',
    ],
    capstoneGoal: '独立交付《大厂级端到端推理评测与排障作品集》+ Nano-vLLM 改造 / Triton 融合算子实测报告（实战 L3–L4）',
    readingList: [
      {
        title: 'Efficient Memory Management for LLM Serving with PagedAttention (vLLM, SOSP 2023)',
        tag: '工业标配',
        note: '虚拟内存分页思想如何将显存碎片从 70% 压到 4% 以下。',
      },
      {
        title: 'Taming Throughput-Latency Tradeoff in LLM Inference with Sarathi-Serve (OSDI 2024)',
        tag: '调度核心',
        note: 'Chunked Prefill 与 stall-free batching 的完整数学与工程推导。',
      },
      {
        title: 'DistServe: Disaggregating Prefill and Decoding for Goodput-Optimized Serving (OSDI 2024)',
        tag: '分离架构',
        note: '从单一吞吐指标跃迁至双 SLO 约束下的 Goodput 优化范式。',
      },
    ],
  },
  principal: {
    id: 'principal',
    label: '顶尖深水区',
    shortLabel: '顶尖 ∞',
    layerName: '微架构极限与软硬协同研究层',
    duration: '无上限',
    recommendedHours: '持续精进（无上限）',
    subtitle: '直抵前沿：驾驭 TMA/WGMMA/TMEM 现代 Kernel、万卡前缀控制面、Agent/RL 倒挂系统与软硬协同架构',
    targetAudience: 'Staff / Principal AI Systems 工程师、芯片架构建模师、高性能算子专家与前沿研究者',
    accentColorKey: 'violet',
    startLessonId: '1.7',
    coreLabIds: ['lab8', 'lab9', 'lab12'],
    milestones: [
      '吃透 Hopper/Blackwell 异步数据流内核范式（TMA + mbarrier + Warp 特化 + TMEM）与 FA-3/4、FlashMLA、FlashInfer 底层机制',
      '能设计万卡级推理控制面（前缀感知路由、4 级 KV 池、Dynamo/llm-d 架构）并抵御节点宕机引发的重算风暴',
      '能针对 Coding Agent 100:1 输入输出倒挂与异步 RLHF Rollout 权重零落盘同步给出端到端系统方案',
      '具备首席架构师视角：能用 Golden Model PPA、端侧统一内存（GGUF/MLX）与单 Token 经济账主导自建 vs 采购与芯片选型',
    ],
    capstoneGoal: '产出可落地的《系统架构设计文档（RFC）》：百万并发 Coding Agent 推理平台或 Hopper/Blackwell 定制算子压测基准（实战 L5）',
    readingList: [
      {
        title: 'FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-precision (2024)',
        tag: '内核圣经',
        note: '理解 Hopper TMA/WGMMA 异步流水与 MUFU Softmax 重叠的教科书级范例。',
      },
      {
        title: 'Mooncake: A KVCache-centric Disaggregated Architecture for LLM Serving (FAST 2025)',
        tag: '集群控制面',
        note: '以分布式 KV 池为核心的下一代推理控制面与过载保护思想。',
      },
      {
        title: 'DeepSeek-V2 / V3 Technical Reports & Native Sparse Attention (2024–2025)',
        tag: '软硬协同',
        note: 'MLA 压缩、FP8 细粒度量化、DualPipe 与硬件感知块级稀疏的巅峰协奏。',
      },
      {
        title: 'FlashInfer: Efficient and Customizable Attention Engine for LLM Inference Serving (MLSys 2025)',
        tag: '统一算子',
        note: '用 BSR 块稀疏抽象一统 Paged/Radix/Chunked 注意力并完美适配 CUDA Graph。',
      },
    ],
  },
};

export const DEPTH_TRACK_LIST = DEPTH_ORDER.map((id) => DEPTH_TRACKS[id]);

// v7 新增：五维正交纵深对比矩阵（清晰区分“认知纵深”而非“题目难易”）
export const DEPTH_DIMENSIONS = [
  {
    id: 'abstraction',
    label: '抽象层级',
    enLabel: 'Abstraction Layer',
    intro: '硅片宏观物理模型与黑盒边界：算力（TFLOPS）、带宽（TB/s）、显存容量（GB）三要素。',
    advanced: '推理/训练引擎内部执行流：调度循环、分页显存、5D 并行切分、算子融合与通信重叠。',
    principal: '微架构指令流水与全局协同：TMA/WGMMA/TMEM 硬件原语、万卡 KV 控制面、芯片 PPA 与软硬边界重构。',
  },
  {
    id: 'question',
    label: '核心追问',
    enLabel: 'Core Question',
    intro: '“这个组件为什么存在？瓶颈卡在算力还是搬运？纸面理论极限是多少？”',
    advanced: '“线上选型参数怎么拍板？为什么实测 MBU/MFU 掉到 40%？OOM 和尾延迟毛刺怎么定位？”',
    principal: '“物理带宽和功耗墙还能怎样绕开？当负载变成 100:1 Agent/RL 时，哪一层抽象该被重写？”',
  },
  {
    id: 'readingLens',
    label: '阅读重心',
    enLabel: 'Reading Lens',
    intro: '先抓生活类比、前置黑话、Roofline 算账公式与核心对比表，折叠复杂源码和工程权衡。',
    advanced: '盯紧工程权衡卡（Decision Card）、生产配置与排障命令、瓶颈警报和随堂参数沙盒。',
    principal: '带着微架构物理极限、真实生产反例、论文/源码入口与无标准答案的开放设计题反向深挖。',
  },
  {
    id: 'handsOn',
    label: '实验与工具深度',
    enLabel: 'Hands-on Depth',
    intro: '13 合 1 交互沙盒调参 + 纸面算账脚本 + 单卡拉起 vLLM 并亲手复现/修复一次 OOM。',
    advanced: 'nsys/ncu/py-spy 抓时间轴气泡 + 开环泊松压测画 Goodput 曲线 + 改写推理引擎或 Triton 融合算子。',
    principal: 'CUTLASS/CuTe 异步双缓冲调优、DCGM/nccl-tests/RDMA 集群听诊、Golden Model PPA 建模与架构 RFC。',
  },
  {
    id: 'deliverable',
    label: '工程产出',
    enLabel: 'Deliverable',
    intro: '《个人 AI 芯片算账笔记》+ 单卡可复现部署与排障日记（实战 L0–L2）。',
    advanced: '大厂级端到端压测帕累托报告 + 故障 Postmortem + 引擎/算子优化实测 PR（实战 L3–L4）。',
    principal: '首席级系统设计文档（RFC）、前沿定制 Kernel 微基准或万卡集群 TCO 选型白皮书（实战 L5）。',
  },
];

// v7/v8/v9：7 大纵向技术支柱（全量 64 课无遗漏、零重叠映射到同一技术主轴的 入门 → 进阶 → 顶尖 三层）
export const DEPTH_PILLARS = [
  {
    id: 'chip-arch',
    code: 'P1',
    title: '芯片微架构与异构算力',
    shortTitle: '芯片架构',
    enTitle: 'Silicon & Accelerator Co-Design',
    tagline: '从 GPU/TPU/NPU 的物理计算直觉，一路深入异构软件适配与 TCO 选型，直抵架构建模与端云软硬协同决策',
    layers: {
      intro: {
        summary: '建立 CPU / GPU / TPU / 端侧 NPU 的硬件全景直觉：看懂 SIMT Warp、Tensor Core、脉动阵列与功耗墙的底层分工。',
        mentalModel: '“特种兵 CPU vs 万人工厂 GPU vs 流水线传送带 TPU”的物理分工模型，以及从标称参数表里只抓 5 个真指标的过滤直觉。',
        lessonIds: ['1.1', '1.2', '1.3', '1.4', '1.5', '1.6'],
        coreLabId: 'lab2',
      },
      advanced: {
        summary: '打通国产/异构 NPU 生产适配（vLLM/ONNX/算子回退消除）与算力经济学：用真实吞吐和百万 Token 成本给芯片选型拍板。',
        mentalModel: '把“纸面峰值 TFLOPS”翻译成“算子覆盖率 × 有效利用率 × 机柜功耗折旧后的单百万 Token 真实成本”。',
        lessonIds: ['4.6', '8.5'],
        coreLabId: 'lab10',
      },
      principal: {
        summary: '站在芯片首席架构师视角做前置建模与软硬协同：用 Golden Model/Timeloop 推演 PPA，平衡端侧统一内存、多模态编码与云端自研投入。',
        mentalModel: '在流片前 24 个月用周期级/解析级 Golden Model 在硅片面积（mm²）、功耗（W）与真实工作负载有效吞吐之间找帕累托前沿。',
        lessonIds: ['1.7', '9.5'],
        coreLabId: 'lab9',
      },
    },
    principalDeepDive: {
      title: '芯片架构深水区：当标称峰值与真实有效算力拉开 3 倍鸿沟',
      hardwareLimit: '先进制程（3nm/2nm）下 SRAM 密度微缩已严重放缓（仅 ~5–10% 代际增益），而光罩极限（Reticle Limit ≈ 858 mm²）与单卡 1000–1400W 散热上限把芯片面积与供电钉死。每多塞 1mm² 的 Tensor Core，就必须从片上 SRAM、互联 PHY 或控制逻辑里“抢地盘”。',
      counterExample: {
        title: '“2:4 结构化稀疏翻倍算力”与“端侧 NPU 纸面 100 TOPS”的生产反例',
        scenario: '某团队按芯片手册标称的 Sparse FP8 峰值算力（2× 稠密值）规划推理集群，结果上线 Llama-70B 实测吞吐连稠密算力的 65% 都摸不到；另一支端侧团队买了标称 60 TOPS 的 NPU，跑 7B 模型却只有 6 tok/s。',
        mechanism: '2:4 稀疏要求权重严格满足每 4 个元素至少 2 个为零，微调掉点明显且 Decode 阶段受 HBM 带宽而非算力限制；端侧 7B-INT4 每生成 1 个 Token 至少搬运 3.5GB 权重，若 LPDDR5X 有效带宽只有 45 GB/s，物理天花板就是 45 ÷ 3.5 ≈ 12.8 tok/s，算力再高也只能空转。',
      },
      entryPoints: [
        {
          label: 'Timeloop / Accelergy (MIT 硬件架构建模工具)',
          kind: 'repo',
          url: 'https://github.com/NVlabs/timeloop',
          focus: '理解数据流映射（Weight/Output/Row Stationary）与片上能耗/面积建模。',
        },
        {
          label: 'SemiAnalysis: Blackwell & Custom ASIC 深度拆解',
          kind: 'blog',
          url: 'https://www.semianalysis.com/',
          focus: '从封装良率、机柜功率、NVLink 域与单 Token TCO 视角看芯片真实竞争力。',
        },
        {
          label: 'Apple MLX & llama.cpp 端侧统一内存架构',
          kind: 'repo',
          url: 'https://github.com/ml-explore/mlx',
          focus: '观察 Zero-Copy 统一内存如何绕过 PCIe 拷贝墙，重塑端侧 LLM/VLM 推理形态。',
        },
      ],
      openQuestions: [
        {
          question: '如果让你为 2027 年的“纯 Decode 专用推理芯片”分配 800 mm² 硅片面积，你会削减多少 Tensor Core 来换取更大片上 SRAM 或更多 HBM4 控制器？为什么？',
          architectHint: '先算 Decode 典型 Batch=64–256 下的算术强度（FP8/FP4 权重），判断它处于 Roofline 斜坡还是拐点附近，再对比片上 SRAM 存激活/KV 与 HBM4 堆叠引脚面积的性价比。',
        },
        {
          question: '面对自研推理 ASIC 动辄 24 个月的流片周期与飞速演进的模型结构（如 MHA→GQA→MLA→NSA），硬件指令集应该固化到什么粒度才能不“流片即过时”？',
          architectHint: '思考“固定粗粒度 GEMM/DMA 原语 + 可编程向量/控制核”的折中边界，以及硬件级动态稀疏索引、细粒度块缩放（MXFP4/FP8）对控制逻辑面积的真实开销。',
        },
      ],
    },
  },
  {
    id: 'memory-numerics',
    code: 'P2',
    title: '存储层级、数值精度与算账底座',
    shortTitle: '存储与精度',
    enTitle: 'Memory Hierarchy, Numerics & Roofline',
    tagline: '从 SRAM/HBM/CoWoS 与 FP16/BF16/Roofline 纸面算账起步，深入离群值量化与算子访存解剖，直抵 3D IC 与存算一体前沿',
    layers: {
      intro: {
        summary: '掌握存储金字塔（Register/SRAM/HBM）、CoWoS 封装、IEEE 754 与低精度家族，能用 Roofline 模型独立算清任意模型的算力与带宽账。',
        mentalModel: '“大脑 Tensor Core / 书桌 SRAM / 大书柜 HBM / 跨城货车”的带宽层级直觉 + 脊点公式（峰值算力 ÷ 显存带宽）一把尺子量万物。',
        lessonIds: ['2.1', '2.2', '2.3', '3.1', '3.2', '3.4', '3.5'],
        coreLabId: 'lab4',
      },
      advanced: {
        summary: '攻克生产量化（SmoothQuant/AWQ/GPTQ 削平激活离群值）与算子级计算图拆解（Netron/PyTorch Profiler 定位真实访存热点）。',
        mentalModel: '区分“保权重压缩（W4A16 救 Decode 带宽）”与“双低精度矩阵乘（W8A8/FP8 救 Prefill 算力）”，用逐算子 FLOPs/Bytes 账单取代拍脑袋优化。',
        lessonIds: ['3.3', '3.7', '3.6'],
        coreLabId: 'lab3',
      },
      principal: {
        summary: '直面内存墙的物理终局：评估存算一体（PIM/CIM）、CXL 内存池、硅光 CPO 与 3D 混合键合堆叠的软硬联合仿真与系统落地边界。',
        mentalModel: '把“每搬运 1 bit 数据的皮焦（pJ/bit）能耗”作为第一性原理指标，评估新存储介质在散热密度、错误率与编程模型上的真实代偿。',
        lessonIds: ['2.4', '2.5'],
        coreLabId: 'lab12',
      },
    },
    principalDeepDive: {
      title: '存储与精度深水区：当搬运 1 个 FP16 的能耗是计算的 100 倍',
      hardwareLimit: '在 4nm 工艺下，一次 FP16 MAC 仅消耗 ~0.1–0.3 pJ，而从 HBM 经硅中介层搬运 16 bit 数据需要 ~40–80 pJ，相差两个数量级；同时 HBM3e/HBM4 的 I/O 引脚密度（1024-bit → 2048-bit）受限于微凸块/混合键合良率与垂直热阻，单纯堆高栈数会直接撞上散热红线。',
      counterExample: {
        title: '“W4A16 量化上线后 Prefill 反而变慢 30%”的生产反例',
        scenario: '团队为了省显存把 70B 模型压成 W4A16（INT4 权重 + FP16 激活），结果在长文档摘要（高 Prefill 占比）场景下，TTFT 不降反升，吞吐掉了一大截。',
        mechanism: 'W4A16 仅在 Decode（Memory-bound）靠减少 4× 权重搬运提速；到了 Prefill（Compute-bound），GPU 既无法直接用 INT4 Tensor Core 做异构乘加，又得额外花费大量 ALU/指令周期把 INT4 实时反量化（Dequantize）成 FP16，反量化指令把 Tensor Core 喂饥饿了。',
      },
      entryPoints: [
        {
          label: 'Transformer Inference Arithmetic (Kipply)',
          kind: 'blog',
          url: 'https://kipp.ly/transformer-inference-arithmetic/',
          focus: '最纯粹的第一性原理算账模板：从单层 FLOPs、KV 字节数直接推导延迟下界。',
        },
        {
          label: 'Microscaling Data Formats (OCP MXFP4 / MXFP8 规范)',
          kind: 'paper',
          url: 'https://www.opencompute.org/documents/ocp-microscaling-formats-mx-v1-0-spec-final-pdf',
          focus: '看懂 32 元素共享指数（Block Scaling）如何把 FP4 动态范围拉回可用区间并被 Blackwell 原生硬件化。',
        },
        {
          label: 'Making Deep Learning Go Brrrr (Horace He)',
          kind: 'blog',
          url: 'https://horace.io/brrr_intro.html',
          focus: '建立 Compute / Memory / Overhead 三角瓶颈模型，理解为何搬运而不是计算主导现代推理。',
        },
      ],
      openQuestions: [
        {
          question: '对于 FP8 / MXFP4 细粒度分块量化（如 1×128 激活、128×128 权重），为什么累加器仍需频繁回升至 FP32？如何在硬件 Tensor Core 管线里藏住这层缩放开销？',
          architectHint: '追踪 DeepSeek-V3 发现的 Hopper WGMMA 累加器低位精度截断现象（约 14-bit 尾数），以及在 CUDA Core 上每 4 个 MMA 周期做一次 FP32 提升的指令调度平衡。',
        },
        {
          question: 'HBM4 把位宽翻倍到 2048-bit 并允许把逻辑 Base Die 交给代工厂定制，你认为推理引擎最值得下沉到 Base Die 里的 2 个近存计算原语是什么？',
          architectHint: '优先挑算术强度极低、高度访存受限且数据复用率低的算子：例如低精度权重实时反量化、KV Cache 压缩/Top-K 稀疏过滤、以及 MoE 路由聚集。',
        },
      ],
    },
  },
  {
    id: 'compiler-kernel',
    code: 'P3',
    title: '软件栈、编译器与现代 GPU 内核',
    shortTitle: '编译与内核',
    enTitle: 'Software Stack, Compilers & GPU Kernels',
    tagline: '从 PyTorch 到 CUDA/Triton 编程直觉出发，经由算子融合、MLIR/torch.compile 与 Linux 底座，跃升至 TMA/WGMMA/TMEM 与 FA-3/4/FlashInfer 内核深水区',
    layers: {
      intro: {
        summary: '看穿从一行 `model(x)` 到硬件 SASS 指令的全链路，建立 GPU Thread/Block/Shared Memory 编程直觉与 CUDA 生态护城河认知。',
        mentalModel: '把 GPU Kernel 想成“领任务工单（Grid）→ 分班组占书桌（Block/SRAM）→ 32 人齐步走（Warp）”的并行车间，明白 CPU 发射开销为何致命。',
        lessonIds: ['0.1', '0.2', '0.3', '4.1', '4.2', '4.5'],
        coreLabId: 'lab2',
      },
      advanced: {
        summary: '掌握算子融合（消掉中间写回 HBM）、AI 编译器（torch.compile/XLA/MLIR）与 Linux/Python 运行时排障（py-spy、GIL、Pinned Memory、CFS）。',
        mentalModel: '用“少碰一次 HBM 就省一半时间”驱动算子融合与图捕获（CUDA Graph），同时用 OS/Python 火焰图把 Host 侧调度气泡剥个精光。',
        lessonIds: ['1.8', '4.3', '4.4', '4.7', '4.8'],
        coreLabId: 'lab8',
      },
      principal: {
        summary: '驾驭 Hopper/Blackwell 异步数据流内核范式（TMA、mbarrier、WGMMA、Warp 特化、TMEM），吃透 FA-3/4、FlashMLA 与 FlashInfer 的极致排班。',
        mentalModel: '彻底告别 SIMT 同步搬运思维：把 SM 里的 Warp 拆成“只管 TMA 搬运的 Producer”和“只管 WGMMA/Softmax 计算的 Consumer”，靠硬件 mbarrier 做环形流水。',
        lessonIds: ['9.1', '9.2'],
        coreLabId: 'lab8',
      },
    },
    principalDeepDive: {
      title: '内核深水区：从 SIMT 同步手搬到 Warp 特化异步数据流',
      hardwareLimit: 'Hopper/Blackwell 的 Tensor Core 吞吐增长速度远超 SFU/MUFU（执行 `exp2` 等超越函数的特殊功能单元）和寄存器堆容量。一个 SM 只有 256KB 寄存器堆（65536 × 32-bit），若每个线程吃超过 128 个寄存器，Occupancy 断崖下跌，寄存器溢出（Register Spill）到本地显存直接腰斩性能。',
      counterExample: {
        title: '“手写 Triton 融合算子在短序列下比原生 PyTorch 慢 2 倍”的反例',
        scenario: '工程师把 RMSNorm + RoPE + Residual Add 融合成一个 Triton Kernel，离线 benchmark 跑 4K 长度快了 40%，但上线在线短上下文对话（Batch=4, Seq=128）却发现端到端延迟反而更差。',
        mechanism: 'Triton 首次遇到新 Shape 触发 JIT 编译毛刺，且静态固定了较大的 `BLOCK_SIZE` 导致小张量下 SM 占用率极低（Wave Quantization 尾效应）；同时未接入 CUDA Graph，每次 Python 动态参数校验与 Kernel Launch 开销把省下来的微秒级 HBM 读写全吃光了。',
      },
      entryPoints: [
        {
          label: 'FlashAttention-3 / CuteDSL 源码 (Dao-AILab)',
          kind: 'repo',
          url: 'https://github.com/Dao-AILab/flash-attention',
          focus: '逐行对照 Producer/Consumer Warp Specialization、TMA 异步预取与 Ping-Pong Softmax/GEMM 重叠。',
        },
        {
          label: 'FlashInfer: 可定制注意力统一内核引擎',
          kind: 'repo',
          url: 'https://github.com/flashinfer-ai/flashinfer',
          focus: '学习如何用 BSR 块稀疏统一抽象 Paged/Radix/Chunked KV，并通过计划-执行解耦无缝兼容 CUDA Graph。',
        },
        {
          label: 'NVIDIA CUTLASS / CuTe Layout Algebra',
          kind: 'repo',
          url: 'https://github.com/NVIDIA/cutlass',
          focus: '掌握张量内存布局代数（Layout/Swizzle）以彻底消除 Shared Memory Bank Conflict。',
        },
      ],
      openQuestions: [
        {
          question: '为什么在 FlashAttention-3 的 Hopper 内核里，Softmax 的 `exp2` 计算竟成了制约 Tensor Core 跑满的关键瓶颈，而 Blackwell 的 TMEM（Tensor Memory）又如何改变了寄存器堆压力？',
          architectHint: '对比 Hopper 上 WGMMA 累加器必须驻留在普通寄存器堆（RMEM）与 Blackwell 新增专用片上 TMEM 后，Consumer Warp 腾出寄存器给 Softmax/反量化的空间变化。',
        },
        {
          question: '在 MLA（Multi-Head Latent Attention）推理中，Prefill 阶段倾向展开投影以利用大矩阵乘，而 Decode 阶段倾向矩阵吸收（Matrix Absorption）以压缩 KV 访存。内核层面该如何设计统一接口减少两套路径的维护成本？',
          architectHint: '观察 FlashMLA 如何利用 Hopper 异步流水把低秩 Latent KV 直接留在 Shared Memory 复用给多个 Query Head，提升 Decode 算术强度。',
        },
      ],
    },
  },
  {
    id: 'inference-engine',
    code: 'P4',
    title: '大模型推理引擎与生产调度',
    shortTitle: '推理引擎',
    enTitle: 'LLM Inference Engine & Serving Systems',
    tagline: '从 Prefill/Decode 两副面孔与 KV Cache 分页直觉起步，精通 GQA/MLA、投机采样、PD 分离、MoE 与 vLLM 内核，直抵 2026 前沿卡点与十年论文脉络',
    layers: {
      intro: {
        summary: '彻底看懂 Transformer 自回归推理的 Prefill（算力墙）与 Decode（带宽墙）分裂，以及 KV Cache 爆炸如何被 PagedAttention 便利贴化解。',
        mentalModel: '“整本书一目十行（Prefill）vs 挤牙膏逐字吐（Decode）”的双态心智，以及用操作系统虚拟内存分页把显存碎片从 70% 压到 4% 的直觉。',
        lessonIds: ['5.1', '5.2', '5.10'],
        coreLabId: 'lab1',
      },
      advanced: {
        summary: '深入现代推理引擎核心：注意力瘦身（GQA/MLA/FA）、投机采样/MTP、PD 分离、MoE 专家路由挑战，以及 vLLM v1 调度、Chunked Prefill 与 6 步容量算账。',
        mentalModel: '用 Token Budget 统一调度 Prefill 分块与 Decode 步进，在 TTFT 和 TPOT 双 SLO 约束下追求集群 Goodput 帕累托最优。',
        lessonIds: ['5.3', '5.4', '5.5', '5.6', '5.9', '5.11'],
        coreLabId: 'lab11',
      },
      principal: {
        summary: '统览 2026 最新系统卡点（Agentic KV I/O 墙、Attention-FFN 分离 AFD、NSA 原生稀疏）并串联 2009–2026 十年推理奠基论文谱系。',
        mentalModel: '把推理系统从“单机算子加速”升维为“KV 生命周期与计算-访存异构解耦架构”，看清每一代顶会论文在物理约束下的演化必然性。',
        lessonIds: ['5.8', '9.6'],
        coreLabId: 'lab5',
      },
    },
    principalDeepDive: {
      title: '推理引擎深水区：当调度不再围绕 Request，而是围绕 KV 生命周期与异构阶段',
      hardwareLimit: '在 MoE + 超长上下文（128K–1M）推理中，Attention（高度依赖 KV 带宽、与上下文长度线性正比）和 MoE FFN（高度依赖大 Batch 权重复用与 AllToAll 通信）在算术强度和硬件需求上彻底撕裂——把它们强绑在同一组同构卡上必然导致一方吃饱、另一方饿死。',
      counterExample: {
        title: '“盲目开启物理 PD 分离后，集群整体 Goodput 反而下降 18%”的反例',
        scenario: '某中等并发对话业务（平均输入 600 tokens、输出 400 tokens，双卡 NVLink 跑 70B）看到顶会论文就强上物理 PD 分离，结果跨机 KV 传输延迟和固定 P/D 节点配比失衡把 TTFT 和成本一起拉垮。',
        mechanism: '当输入较短且节点间只有普通以太网（非高带宽 RDMA）时，传输 KV Cache 的网络耗时接近甚至超过本地 Prefill 耗时；同时昼夜流量长短比波动会让静态切分的 P 池或 D 池产生严重潮汐闲置，此时单池 Chunked Prefill 往往更优。',
      },
      entryPoints: [
        {
          label: 'Inference Engineering — From First Principles to Production',
          kind: 'blog',
          url: 'https://infra.pidoku.co.in/inference-engineering/',
          focus: '从物理第一性原理一路贯穿到生产级调度、量化、并行与容量规划的系统化手册。',
        },
        {
          label: 'vLLM v1 Architecture & RFCs',
          kind: 'repo',
          url: 'https://docs.vllm.ai/',
          focus: '研读 v1 多进程解耦架构、零开销前缀缓存与持久批处理状态机的工程取舍。',
        },
        {
          label: 'DeepSeek-V3 / Native Sparse Attention (NSA)',
          kind: 'paper',
          url: 'https://github.com/deepseek-ai/DeepSeek-V3',
          focus: '理解算法如何主动向硬件对齐：MLA 压 KV、MTP 提并行度、块级稀疏顺应 Tensor Core 分块。',
        },
      ],
      openQuestions: [
        {
          question: '当并发升高到 Batch=128 以上，为什么草稿模型投机采样（Speculative Decoding）的加速比会迅速塌缩甚至变负？而 DeepSeek MTP 式的原生多头预测在什么区间能守住正收益？',
          architectHint: '回到 Roofline 算账：Batch=1 时额外验证 K 个 Token 几乎免费（仍在带宽斜坡上）；当 Batch × (K+1) 越过芯片脊点进入 Compute-bound 区，任何被拒绝的草稿 Token 都在白烧真算力。',
        },
        {
          question: 'Attention-FFN 分离（AFD / Step-3 等）把单层内的 Attention 和 MoE FFN 拆到不同硬件池，你如何计算层间微批次（Micro-batch）流水线所需的网络带宽与延迟阈值？',
          architectHint: '每层只传隐藏态（`B × d_model × 2B`）而不传庞大 KV Cache，但每层要走一次往返通信；算清单层计算时间 vs 网络 RTT + 带宽耗时，找出临界 Batch Size。',
        },
      ],
    },
  },
  {
    id: 'training-rl',
    code: 'P5',
    title: '大模型训练系统与异步 RL 演进',
    shortTitle: '训练与 RL',
    enTitle: 'Training Memory, ZeRO & Async RL Rollout',
    tagline: '从 16P 训练显存账单出发，掌握混合精度、重计算与 ZeRO/FSDP，直抵后训练时代 100:1 倒挂的 Agent 与异步 RLHF Rollout 系统',
    layers: {
      intro: {
        summary: '一眼算清训练比推理多出数倍显存的根源：参数、梯度、AdamW 优化器状态（16P 静态账单）与随序列长度暴涨的中间激活值。',
        mentalModel: '把一次训练迭代拆成“正向记笔记（激活）→ 反向算错题（梯度）→ 更新大账本（FP32 优化器状态）”的三重显存占用账。',
        lessonIds: ['6.1'],
        coreLabId: 'lab6',
      },
      advanced: {
        summary: '精通三大显存拯救术：BF16/FP32 主权重混合精度训练、Activation Checkpointing（以算换存）与 Offload，以及 ZeRO-1/2/3 与 FSDP 状态切分。',
        mentalModel: '在“显存装不下”和“多出来的通信/重算开销”之间做定量兑换：用 33% 额外算力换掉 70% 激活显存，用每层 AllGather/ReduceScatter 换掉多卡冗余。',
        lessonIds: ['6.2', '6.3', '6.4'],
        coreLabId: 'lab6',
      },
      principal: {
        summary: '攻克 2025–2026 最前沿的后训练系统难题：Coding Agent 100:1 输入输出倒挂与异步 RL Rollout（GRPO/PPO）中的推理-训练权重零落盘热同步与长尾掉队治理。',
        mentalModel: '打破“训练归训练、推理归推理”的旧围墙：现代强化学习 70%–85% 算力耗在在线推理 Rollout 上，瓶颈是长尾思维链气泡与权重同步停顿。',
        lessonIds: ['9.4'],
        coreLabId: 'lab6',
      },
    },
    principalDeepDive: {
      title: '训练与 RL 深水区：当 RLHF 后训练里 80% 的时间都在等最长那条 Rollout 吐完字',
      hardwareLimit: '同步 On-Policy RL（如 PPO/GRPO）要求整个 Rollout Batch 全部生成完毕并完成环境/代码沙盒验证，训练侧才能更新权重。但推理链长度呈极端长尾分布（中位数 2K tokens，P99 可达 32K+ tokens），导致绝大多数 GPU 在末尾阶段长时间空转，集群有效 MFU 跌破 15%。',
      counterExample: {
        title: '“每步 RL 更新通过共享文件系统落盘 Checkpoint 再让 vLLM 重载权重”的反例',
        scenario: '早期 RLHF 框架把 Megatron 训练完的 70B 权重写到 Lustre/NFS，再通知 vLLM 重新加载并初始化 CUDA Graph，结果单次权重切换耗时 90 秒，比一步梯度更新本身还长 5 倍。',
        mechanism: '磁盘 I/O 与进程重建开销完全淹没了有效计算。工业界正解是通过 NCCL/NVLink 广播或 IPC 共享显存实现亚秒级零落盘权重热更新（Zero-Disk Weight Refit），并配合异步 Off-Policy 流水线让 Rollout 与 Learner 并行推进。',
      },
      entryPoints: [
        {
          label: 'veRL (Volcano Engine Reinforcement Learning for LLMs)',
          kind: 'repo',
          url: 'https://github.com/volcengine/verl',
          focus: '拆解 HybridFlow 控制流如何编排 FSDP/Megatron 训练侧与 vLLM/SGLang 推理侧的卡内共置与权重重分片。',
        },
        {
          label: 'Lordog / dive-into-llms（训练与对齐实战笔记）',
          kind: 'repo',
          url: 'https://github.com/Lordog/dive-into-llms',
          focus: '结合中文一线复现视角理解预训练、SFT 到 RLHF/GRPO 全栈显存与工程细节。',
        },
        {
          label: 'DeepSeek-R1 & GRPO 技术报告',
          kind: 'paper',
          url: 'https://github.com/deepseek-ai/DeepSeek-R1',
          focus: '理解去掉 Critic 模型如何省掉一半训练显存，以及多样本组内采样对推理侧 Prefix Sharing 的极致利用。',
        },
      ],
      openQuestions: [
        {
          question: '在千卡规模异步 RL 系统中，训练侧（Megatron TP+PP+DP）和推理侧（vLLM/SGLang TP+EP）采用截然不同的并行切分，如何设计亚秒级权重热同步（Weight Resharding）而不炸穿显存？',
          architectHint: '考虑按层（Layer-by-Layer）流式 AllGather + 组播广播，或利用共置（Colocated）模式下的 CUDA IPC 显存复用与 Sleep Mode 暂态腾挪 KV Cache。',
        },
        {
          question: '当异步 RL 允许 Rollout 使用落后 k 个版本的旧策略权重来消除长尾气泡时，系统吞吐提升与算法 Off-Policy 偏差（KL 散度发散）之间的最佳工程拐点怎么监控与动态限流？',
          architectHint: '追踪 Importance Sampling Ratio 截断比例与 Staleness（版本号差值）分布，在控制面引入“超龄轨迹抢占重算 / 动态调节 Learner-Actor 算力配比”。',
        },
      ],
    },
  },
  {
    id: 'interconnect-cluster',
    code: 'P6',
    title: '多卡互连、5D 并行与万卡控制面',
    shortTitle: '互连与集群',
    enTitle: 'Interconnect, 5D Parallelism & Cluster Control Plane',
    tagline: '从 PCIe/NVLink/IB 物理高速路起步，吃透集合通信、5D 并行、计算通信重叠与“加卡变慢”真相，直抵慢节点容错与万卡 KV 控制面',
    layers: {
      intro: {
        summary: '建立机内与机间通信的带宽量级直觉：一眼看出 PCIe、NVLink、InfiniBand 与 RoCE 之间动辄 10–30 倍的速度鸿沟。',
        mentalModel: '“芯片内 SRAM 是书桌、机内 NVLink 是同城地铁、跨机网卡是跨省高速”的三级带宽拓扑，记住跨出机柜带宽立即暴跌一个数量级。',
        lessonIds: ['7.1'],
        coreLabId: 'lab12',
      },
      advanced: {
        summary: '掌握集合通信原语（AllReduce/AllToAll）、5D 并行策略选型（DP/TP/PP/CP/EP）、计算通信重叠（Overlap）与“加卡反而变慢”的物理临界点。',
        mentalModel: '把并行策略翻译成精确通信账单：TP 每层 2 次强同步 AllReduce（锁死机内 NVLink），EP 带来全网 AllToAll 负载不均，Overlap 成败看微批次切分。',
        lessonIds: ['7.2', '7.3', '7.4', '7.6'],
        coreLabId: 'lab12',
      },
      principal: {
        summary: '直面万卡集群的真实运维与控制面挑战：治理木桶效应慢节点与分钟级硬件故障，并设计前缀感知路由、4 级分布式 KV 池与 Dynamo/llm-d 架构。',
        mentalModel: '在万卡尺度，单卡故障不再是异常而是每小时必发的常态；推理集群的核心资产不再是无状态算力节点，而是全局可路由、可迁移的分布式 KV 状态池。',
        lessonIds: ['7.5', '9.3', '9.8'],
        coreLabId: 'lab7',
      },
    },
    principalDeepDive: {
      title: '互连与集群深水区：当万卡集群变成“以分布式 KV 状态为中心”的操作系统',
      hardwareLimit: '单机 8 卡 NVLink 域（900–1800 GB/s）与跨机 IB/RoCE 网卡（50–100 GB/s）之间存在 10–18× 的物理带宽悬崖；而在万卡规模下，按单机 MTBF 推算平均每 1–3 小时就会出现一次 GPU Xid 报错、光模块闪断或节点降频，传统静态轮询负载均衡会瞬间引发雪崩。',
      counterExample: {
        title: '“给 70B 推理加到跨机 TP=16 后，TPOT 反而比单机 TP=8 慢了 2.4 倍”的反例',
        scenario: '团队觉得单机 8 卡跑 70B 显存紧、单步延迟还不够低，于是把张量并行直接跨两台机拉到 TP=16，期待延迟再砍一半，结果压测 TPOT 直接恶化两倍多。',
        mechanism: 'Llama-70B 共 80 层，每层 2 次 AllReduce（共 160 次强同步）。一旦 TP 跨出 NVLink 域走跨机网卡，160 次微秒级小消息跨机同步的 RTT 与协议栈抖动彻底盖过了权重切分省下来的 HBM 搬运时间——这正是“TP 绝不轻易跨机”铁律的物理由来。',
      },
      entryPoints: [
        {
          label: 'How to Scale Your Model (JAX / TPU Scaling Book)',
          kind: 'blog',
          url: 'https://jax-ml.github.io/scaling-book/',
          focus: '全网最硬核的 Roofline + 集合通信（AllReduce/AllGather/ReduceScatter/AllToAll）手算圣经。',
        },
        {
          label: 'Mooncake: A KVCache-centric Disaggregated Architecture (FAST 2025)',
          kind: 'paper',
          url: 'https://github.com/kvcache-ai/Mooncake',
          focus: '学习以跨机 DRAM/SSD/RDMA 分布式 KV 池为核心的调度与过载拒载（Early Rejection）机制。',
        },
        {
          label: 'NVIDIA Dynamo & llm-d (Kubernetes 原生推理控制面)',
          kind: 'repo',
          url: 'https://github.com/ai-dynamo/dynamo',
          focus: '剖析前缀感知路由器（KV-Aware Router）、动态 P/D 弹性扩缩容与 NIXL 零拷贝传输架构。',
        },
      ],
      openQuestions: [
        {
          question: '在千节点规模开启前缀感知路由（Prefix-Aware Routing）时，热门系统提示词（如全员共用同一个 Coding Agent System Prompt）会把流量打爆到少数几个持有该 KV 的节点。如何设计兼顾“高前缀命中率”与“负载均衡”的路由算法？',
          architectHint: '思考一致性哈希 + 有界负载（Bounded Load）+ 热点前缀自动复制（Hot Prefix Replication）与基于实时 KV 队列长度的复合打分函数。',
        },
        {
          question: '当一台承载着 200GB 热点 KV Cache 的推理节点突然掉电，若路由器瞬间把所有长上下文请求重放给邻近节点，会触发灾难性的“重算风暴（Recompute Storm）”。控制面该如何优雅降级与泄洪？',
          architectHint: '设计分层兜底：远端 L2/L3 KV 池（DRAM/SSD over RDMA）异步回源 + Prefill 令牌桶限流 + 基于 TTFT SLO 预测的准入控制（Admission Control）。',
        },
      ],
    },
  },
  {
    id: 'profiling-reliability',
    code: 'P7',
    title: '性能剖析、生产排障与基准评测',
    shortTitle: '剖析与排障',
    enTitle: 'Profiling, Production Debugging & Benchmarking',
    tagline: '从 TTFT/TPOT/MFU/MBU 体检指标入门，精通 Nsight 抓气泡、开环压测防骗与 6 类 OOM 破案，直抵 DCGM/RDMA/DVFS 多卡底层真听诊',
    layers: {
      intro: {
        summary: '读懂 AI 推理的核心体检单：分清 TTFT、TPOT/ITL、系统吞吐、MFU（算力利用率）与 MBU（带宽利用率），不再被单一数字忽悠。',
        mentalModel: '把线上用户体验（TTFT/ITL）和硬件真实吃饱度（MFU/MBU）一一对应，识破 `nvidia-smi` 显示 99% 却在空转的“虚假繁荣”。',
        lessonIds: ['0.4', '8.1'],
        coreLabId: 'lab1',
      },
      advanced: {
        summary: '掌握全套生产排障与科学评测武器库：Nsight Systems 时间轴抓气泡、死锁/OOM 破案（含 Exit 137 Host OOM）、MLPerf 与开环泊松压测、推理正确性核验。',
        mentalModel: '一切优化先抓 Trace 再动手；一切压测必须用开环泊松到达 + Goodput 帕累托曲线 + 确定性正确性探针，杜绝闭环压测掩盖排队雪崩。',
        lessonIds: ['5.7', '8.2', '8.3', '8.4', '8.7', '8.8'],
        coreLabId: 'lab7',
      },
      principal: {
        summary: '深入数据中心基础设施底层听诊：用 DCGM 硬件计数器、nccl-tests、RDMA/RoCE 拥塞指标与硅后 DVFS 热节流分析定位跨层疑难杂症。',
        mentalModel: '把软件栈 Trace 和底层硬件遥测（PCIe/NVLink 重传、Tensor Core Active、SM 时钟降频、散热功耗墙）对齐在同一时间轴上交叉印证。',
        lessonIds: ['8.6', '9.7'],
        coreLabId: 'lab9',
      },
    },
    principalDeepDive: {
      title: '剖析与排障深水区：当 GPU-Util 显示 100%，真实 Tensor Core 利用率却只有 19%',
      hardwareLimit: '`nvidia-smi` 的 `GPU-Util` 仅仅统计“采样窗口内是否有任意一个 Kernel 正在 GPU 上执行”，即便一个只有 1 个线程块的慢速小算子在空转等锁，也会报出 99%–100%。真实物理瓶颈必须看 DCGM 的 `SM_ACTIVE`、`SM_OCCUPANCY`、`TENSOR_ACTIVE`、`DRAM_ACTIVE` 与实时时钟频率（DVFS Throttling Reason）。',
      counterExample: {
        title: '“相同代码和压测流量，下午 3 点 P99 延迟突然规律性翻倍”的反例',
        scenario: '推理集群未做任何发布，但每天下午机房温度略升或同宿主机邻居容器起定时任务时，服务 P99 TPOT 就会周期性飙升 2×，而日志里零报错、显存充裕。',
        mechanism: '用 `dcgmi dmon` 和 Linux `perf` 交叉排查发现两重隐蔽杀手：其一是单卡碰上 Power/Thermal Cap 触发 DVFS 降频（时钟从 1980 MHz 跌至 1350 MHz）；其二是 Kubernetes CPU `limits` 触发 CFS Quota 限流（`nr_throttled` 暴涨），把 Python 调度循环每隔 100ms 硬冻结几十毫秒，直接制造出规律性毛刺。',
      },
      entryPoints: [
        {
          label: 'NVIDIA Nsight Systems & Nsight Compute 官方剖析指南',
          kind: 'blog',
          url: 'https://developer.nvidia.com/blog/',
          focus: '掌握 NVTX 打点、CUDA Graph 捕获期剖析、Roofline Chart 与 Warp Stall Reason（Long Scoreboard / Barrier）读图法。',
        },
        {
          label: 'NVIDIA DCGM & nccl-tests 集群基准听诊工具',
          kind: 'repo',
          url: 'https://github.com/NVIDIA/nccl-tests',
          focus: '用 `all_reduce_perf` 的 `busbw`（总线带宽）验明机内 NVLink 与跨机 IB/RoCE 链路是否跑满硬件标称值。',
        },
        {
          label: 'vLLM Benchmark Suite（开环泊松压测脚本）',
          kind: 'repo',
          url: 'https://github.com/vllm-project/vllm',
          focus: '对照真实开环到达率（`--request-rate`）与真实对话分布（ShareGPT/BurstGPT）避免闭环压测失真。',
        },
      ],
      openQuestions: [
        {
          question: '为什么在生产环境升级完量化格式或新版本注意力内核后，即便 MMLU 评测分几乎没变，线上长对话或代码补全仍可能出现隐蔽的“复读机 / 偶尔胡言乱语”？你会设计哪 3 层自动化正确性回归防线？',
          architectHint: '关注数值非确定性（Batch Invariance 破坏）、FP8 离群值溢出、PagedAttention 边界块越界读写与 Prefix Cache 哈希冲突；防线应覆盖 Logprobs KL 散度比对、变 Batch 一致性测试与金丝雀影子流量。',
        },
        {
          question: '如果要为一个 2000 卡在线推理集群搭建“5 分钟内定位根因”的可观测性平台，在采集开销必须低于 1% 的前提下，你会选择持续采集哪些硬件/引擎/OS 指标，以及在什么阈值自动触发按需 nsys 抓包？',
          architectHint: '常态低开销跑 DCGM 硬件计数器 + 引擎内逐阶段直方图（Queue/Prefill/Decode/KV-Swap）+ 容器 CFS/NUMA 指标；当 `TPOT P99` 突增且 `TENSOR_ACTIVE` 骤降时自动触发短窗口 Trace。',
        },
      ],
    },
  },
];

// 快速索引表
export const PILLAR_MAP = DEPTH_PILLARS.reduce((acc, pillar) => {
  acc[pillar.id] = pillar;
  return acc;
}, {});

// 全量 64 节课程精确深度与螺旋进阶映射（Intro: 23 课 | Advanced: 27 课 | Principal: 14 课）
export const LESSON_DEPTH_MAP = {
  // ===== Module 0: 课前准备与工程底座 (4 intro) =====
  '0.1': { depth: 'intro', estMinutes: 10, prereqs: [], trackOrder: 0 },
  '0.2': { depth: 'intro', estMinutes: 9, prereqs: ['0.1'], trackOrder: 0.2 },
  '0.3': { depth: 'intro', estMinutes: 11, prereqs: ['0.1'], trackOrder: 0.3 },
  '0.4': { depth: 'intro', estMinutes: 9, prereqs: ['0.1'], trackOrder: 0.4 },

  // ===== Module 1: AI 芯片硬件架构全景 (6 intro + 1 advanced + 1 principal) =====
  '1.1': { depth: 'intro', estMinutes: 6, prereqs: [], trackOrder: 1 },
  '1.2': { depth: 'intro', estMinutes: 6, prereqs: ['1.1'], trackOrder: 2 },
  '1.3': { depth: 'intro', estMinutes: 6, prereqs: ['1.2'], trackOrder: 3 },
  '1.4': { depth: 'intro', estMinutes: 6, prereqs: ['1.1'], trackOrder: 4 },
  '1.5': { depth: 'intro', estMinutes: 6, prereqs: ['1.2', '1.4'], trackOrder: 5 },
  '1.6': { depth: 'intro', estMinutes: 5, prereqs: ['1.1'], trackOrder: 6 },
  '1.7': {
    depth: 'principal',
    estMinutes: 7,
    prereqs: ['1.2', '1.3', '3.4'],
    trackOrder: 1,
    spiralFrom: ['1.1', '1.2', '3.5'],
    spiralNote: '入门课用纸面算账看懂芯片宏观指标；本课跃迁至流片前 24 个月的周期级 Golden Model / Timeloop 硅片面积与功耗（PPA）架构建模。',
  },
  '1.8': {
    depth: 'advanced',
    estMinutes: 8,
    prereqs: ['1.2', '2.1', '4.2'],
    trackOrder: 1,
    spiralFrom: ['1.2', '2.1', '4.2'],
    spiralNote: '入门课建立了 SM/Warp/SRAM 与 CUDA 基础直觉；本课下潜到 32B 合并访存、Shared Memory Bank Conflict、寄存器 Occupancy 账与 CUDA Graph 零开销重放。',
  },

  // ===== Module 2: 存储系统与先进封装 (3 intro + 2 principal) =====
  '2.1': { depth: 'intro', estMinutes: 6, prereqs: ['1.2'], trackOrder: 7 },
  '2.2': { depth: 'intro', estMinutes: 6, prereqs: ['2.1'], trackOrder: 8 },
  '2.3': { depth: 'intro', estMinutes: 6, prereqs: ['2.2'], trackOrder: 9 },
  '2.4': {
    depth: 'principal',
    estMinutes: 6,
    prereqs: ['2.2', '2.3'],
    trackOrder: 2,
    spiralFrom: ['2.1', '2.2', '2.3'],
    spiralNote: '入门课认识了现有 SRAM/HBM/CoWoS 存储层级；本课直面 pJ/bit 物理能耗墙，评估存算一体（PIM/CIM）、CXL 内存池与共封装光学（CPO）的终局边界。',
  },
  '2.5': {
    depth: 'principal',
    estMinutes: 6,
    prereqs: ['1.7', '2.2', '2.4'],
    trackOrder: 3,
    spiralFrom: ['2.2', '2.3'],
    spiralNote: '从 CoWoS 平面互联进一步下钻至 3D 混合键合堆叠热阻限制与近存计算软硬联合仿真评测。',
  },

  // ===== Module 3: 数值表示与性能算账底座 (4 intro + 3 advanced) =====
  '3.1': { depth: 'intro', estMinutes: 5, prereqs: [], trackOrder: 10 },
  '3.2': { depth: 'intro', estMinutes: 6, prereqs: ['3.1'], trackOrder: 11 },
  '3.3': {
    depth: 'advanced',
    estMinutes: 6,
    prereqs: ['3.2'],
    trackOrder: 2,
    spiralFrom: ['3.1', '3.2'],
    spiralNote: '入门课拆解了 FP16/BF16/FP8/INT4 位宽直觉；本课深入真实模型激活离群值痛点，解剖 SmoothQuant、AWQ 与 GPTQ 的数学拯救机制。',
  },
  '3.4': { depth: 'intro', estMinutes: 6, prereqs: ['2.2', '3.2'], trackOrder: 12 },
  '3.5': { depth: 'intro', estMinutes: 6, prereqs: ['3.4'], trackOrder: 13 },
  '3.6': {
    depth: 'advanced',
    estMinutes: 7,
    prereqs: ['3.4', '4.1'],
    trackOrder: 4,
    spiralFrom: ['3.4', '3.5'],
    spiralNote: '入门课用单公式估出整网理论速度；本课深入逐算子计算图（Netron / PyTorch Profiler），把总耗时精确拆解到每一个 GEMM、Attention 与 Norm 的访存热点。',
  },
  '3.7': {
    depth: 'advanced',
    estMinutes: 8,
    prereqs: ['3.2', '3.3'],
    trackOrder: 3,
    spiralFrom: ['3.1', '3.2'],
    spiralNote: '相对入门数值概念与单一算法，本课构建生产级量化决策树：揭示 W4A16 拖慢 Prefill 的反量化陷阱、NVFP4 块缩放与 QuaRot 旋转、以及 FP8 KV Cache 扩容策略。',
  },

  // ===== Module 4: 软件栈、驱动与 AI 编译器 (3 intro + 4 advanced) =====
  '4.1': { depth: 'intro', estMinutes: 6, prereqs: ['1.2'], trackOrder: 14 },
  '4.2': { depth: 'intro', estMinutes: 6, prereqs: ['1.2', '4.1'], trackOrder: 15 },
  '4.3': {
    depth: 'advanced',
    estMinutes: 6,
    prereqs: ['2.1', '4.2'],
    trackOrder: 5,
    spiralFrom: ['2.1', '4.1'],
    spiralNote: '把片内 SRAM 与软件栈直觉落地到算子融合（Operator Fusion）与计算图优化，量化消除中间张量往返 HBM 的真实带宽收益。',
  },
  '4.4': { depth: 'advanced', estMinutes: 6, prereqs: ['4.3'], trackOrder: 6 },
  '4.5': { depth: 'intro', estMinutes: 6, prereqs: ['4.1', '4.2'], trackOrder: 16 },
  '4.6': {
    depth: 'advanced',
    estMinutes: 7,
    prereqs: ['1.5', '4.3', '4.4'],
    trackOrder: 7,
    spiralFrom: ['1.5', '4.5'],
    spiralNote: '入门课鸟瞰了异构芯片与 CUDA 生态护城河；本课进入国产/异构 NPU 生产适配实战：消除算子回退、图下沉与 vLLM/ONNX 后端对接。',
  },
  '4.7': { depth: 'advanced', estMinutes: 7, prereqs: ['0.4', '4.1', '7.1'], trackOrder: 22 },
  '4.8': {
    depth: 'advanced',
    estMinutes: 11,
    prereqs: ['0.2', '0.3', '4.2', '4.3'],
    trackOrder: 7.5,
    spiralFrom: ['0.2', '4.2'],
    spiralNote: '入门课建立了张量 Stride 与 Triton 基础直觉；本课动手写出打满 80%+ 带宽的 Fused SwiGLU / LayerNorm，并深度对照 NVIDIA GPU、TileLang 与昇腾 Ascend C（Cube/Vector/MTE）的跨芯片调度差异。',
  },

  // ===== Module 5: 大模型推理系统深潜 (3 intro + 7 advanced + 1 principal) =====
  '5.1': { depth: 'intro', estMinutes: 6, prereqs: ['3.4', '3.5'], trackOrder: 17 },
  '5.2': { depth: 'intro', estMinutes: 8, prereqs: ['5.1'], trackOrder: 18 },
  '5.3': {
    depth: 'advanced',
    estMinutes: 6,
    prereqs: ['2.1', '5.2'],
    trackOrder: 8,
    spiralFrom: ['5.1', '5.2'],
    spiralNote: '入门课建立 KV Cache 爆炸与分页直觉；本课从算法与片上存储协同瘦身，量化对比 GQA、DeepSeek MLA 与 FlashAttention 在线分块机制。',
  },
  '5.4': { depth: 'advanced', estMinutes: 6, prereqs: ['5.1', '3.4'], trackOrder: 9 },
  '5.5': { depth: 'advanced', estMinutes: 6, prereqs: ['5.1', '5.2', '7.1'], trackOrder: 10 },
  '5.6': { depth: 'advanced', estMinutes: 6, prereqs: ['5.1', '7.2'], trackOrder: 11 },
  '5.7': { depth: 'advanced', estMinutes: 7, prereqs: ['4.2', '5.2', '8.1'], trackOrder: 14 },
  '5.8': {
    depth: 'principal',
    estMinutes: 8,
    prereqs: ['5.5', '5.6', '5.9'],
    trackOrder: 9,
    spiralFrom: ['5.5', '5.6', '5.9'],
    spiralNote: '超越传统单池与 P/D 分离，直击 2026 前沿系统卡点：Agentic KV I/O 墙、Attention-FFN 分离（AFD）与硬件对齐原生稀疏注意力（NSA）。',
  },
  '5.9': {
    depth: 'advanced',
    estMinutes: 8,
    prereqs: ['5.1', '5.2', '5.10'],
    trackOrder: 12,
    spiralFrom: ['5.1', '5.2', '5.10'],
    spiralNote: '入门课把推理引擎当黑盒理解 Prefill/Decode 与分页直觉；本课彻底拆开 vLLM v1 多进程调度循环、Chunked Prefill Token Budget 与 6 步线上容量算账。',
  },
  '5.10': { depth: 'intro', estMinutes: 7, prereqs: ['5.1', '5.2', '8.1'], trackOrder: 22 },
  '5.11': {
    depth: 'advanced',
    estMinutes: 8,
    prereqs: ['5.9', '5.10', '4.7'],
    trackOrder: 13,
    spiralFrom: ['5.2', '5.10'],
    spiralNote: '从单机请求生命周期与 vLLM 单节点，跃迁至多副本生产平台：落地前缀感知 + 有界负载网关、背压早拒与百 GB `.safetensors` K8s 冷启动治理。',
  },

  // ===== Module 6: 大模型训练系统原理 (1 intro + 3 advanced) =====
  '6.1': { depth: 'intro', estMinutes: 6, prereqs: ['3.2', '5.1'], trackOrder: 19 },
  '6.2': {
    depth: 'advanced',
    estMinutes: 6,
    prereqs: ['3.2', '6.1'],
    trackOrder: 15,
    spiralFrom: ['3.2', '6.1'],
    spiralNote: '从入门 16P 显存账单深入训练稳定性工程：掌握 BF16/FP32 主权重混合精度、Loss Scaling 与梯度下溢治理。',
  },
  '6.3': { depth: 'advanced', estMinutes: 6, prereqs: ['6.1'], trackOrder: 16 },
  '6.4': { depth: 'advanced', estMinutes: 6, prereqs: ['6.1', '7.2'], trackOrder: 17 },

  // ===== Module 7: 多卡互连与万卡集群 (1 intro + 4 advanced + 1 principal) =====
  '7.1': { depth: 'intro', estMinutes: 6, prereqs: ['2.2'], trackOrder: 20 },
  '7.2': {
    depth: 'advanced',
    estMinutes: 6,
    prereqs: ['7.1'],
    trackOrder: 18,
    spiralFrom: ['7.1'],
    spiralNote: '入门课建立了 PCIe/NVLink/IB 带宽量级直觉；本课把物理链路翻译成 AllReduce/AllGather/AllToAll 集合通信通信量账单。',
  },
  '7.3': { depth: 'advanced', estMinutes: 6, prereqs: ['7.2', '6.4'], trackOrder: 19 },
  '7.4': { depth: 'advanced', estMinutes: 6, prereqs: ['7.2', '7.3'], trackOrder: 20 },
  '7.5': {
    depth: 'principal',
    estMinutes: 6,
    prereqs: ['7.3', '7.4'],
    trackOrder: 6,
    spiralFrom: ['7.3', '7.4'],
    spiralNote: '从 8 卡并行切分升维至万卡故障常态：剖析木桶效应慢节点、小时级 Xid/光模块故障与亚分钟级弹性容错恢复。',
  },
  '7.6': {
    depth: 'advanced',
    estMinutes: 7,
    prereqs: ['2.2', '7.1', '7.3'],
    trackOrder: 21,
    spiralFrom: ['1.5', '2.2', '7.1'],
    spiralNote: '把单卡参数表升级为全局双对数“显存地图”与 NVL72 机柜跃迁，用硬核算账揭穿“2:4 稀疏算力陷阱”与跨机 TP 18× 扩展悬崖。',
  },

  // ===== Module 8: 性能剖析、排障实战与算力经济学 (1 intro + 5 advanced + 1 principal) =====
  '8.1': { depth: 'intro', estMinutes: 6, prereqs: ['3.4', '5.1'], trackOrder: 21 },
  '8.2': {
    depth: 'advanced',
    estMinutes: 6,
    prereqs: ['8.1', '4.1'],
    trackOrder: 23,
    spiralFrom: ['8.1'],
    spiralNote: '入门课读懂了 TTFT/TPOT/MFU/MBU 体检指标；本课拿起 Nsight Systems 真家伙，从时间轴气泡揪出隐式同步与 Host 瓶颈。',
  },
  '8.3': { depth: 'advanced', estMinutes: 6, prereqs: ['8.2', '5.2'], trackOrder: 24 },
  '8.4': { depth: 'advanced', estMinutes: 6, prereqs: ['8.1'], trackOrder: 25 },
  '8.5': {
    depth: 'advanced',
    estMinutes: 6,
    prereqs: ['3.5', '8.1'],
    trackOrder: 27,
    spiralFrom: ['3.5', '5.10'],
    spiralNote: '把单机 Goodput 与吞吐账升级为真实商业 TCO 账本：核算折旧、机柜电费与利用率漏斗下的单百万 Token 真实成本。',
  },
  '8.6': {
    depth: 'principal',
    estMinutes: 8,
    prereqs: ['7.1', '8.2', '8.3'],
    trackOrder: 10,
    spiralFrom: ['8.1', '8.2', '8.3'],
    spiralNote: '超越软件层 Nsight 抓包，下沉至数据中心硬件底层真听诊：用 DCGM 硬件计数器、nccl-tests 总线带宽与硅后 DVFS 热节流定位跨层幽灵故障。',
  },
  '8.7': {
    depth: 'advanced',
    estMinutes: 8,
    prereqs: ['5.9', '8.3', '8.4'],
    trackOrder: 26,
    spiralFrom: ['8.1', '5.10'],
    spiralNote: '从基础指标与常规 OOM 进阶到生产级压测防骗（开环泊松 vs 闭环失真）、6 类 OOM 破案（含无堆栈 Host Exit 137）与常见推理正确性排雷。',
  },
  '8.8': {
    depth: 'advanced',
    estMinutes: 11,
    prereqs: ['0.2', '0.4', '8.1', '8.2'],
    trackOrder: 24.5,
    spiralFrom: ['0.4', '8.1'],
    spiralNote: '把入门性能指标与 Linux 底座转化为实战抓包护城河：拿真实小模型跑推理，用 Perfetto / nsys / ncu / 昇腾 msProf 亲手揪出 Memory-Bound 与同步/通信等待。',
  },

  // ===== Module 9: 顶尖深水区（Kernel 微架构 · 控制面 · 软硬协同 · 确定性 · 多区架构）(8 principal) =====
  '9.1': {
    depth: 'principal',
    estMinutes: 9,
    prereqs: ['1.3', '1.8', '2.1', '4.3'],
    trackOrder: 4,
    spiralFrom: ['1.2', '1.8'],
    spiralNote: '入门课建立 SM/Warp 直觉，进阶课 1.8 吃透合并访存与 CUDA Graph；本课彻底跃迁至 Hopper/Blackwell 异步数据流微架构（TMA + mbarrier + WGMMA + TMEM + Warp 特化）。',
  },
  '9.2': {
    depth: 'principal',
    estMinutes: 9,
    prereqs: ['5.3', '5.9', '9.1'],
    trackOrder: 5,
    spiralFrom: ['5.2', '5.3'],
    spiralNote: '从 FlashAttention-1 在线分块直觉跃升至 FA-3/4 MUFU Softmax 异步重叠、FlashMLA 矩阵吸收榨干带宽，以及 FlashInfer BSR 统一注意力排班。',
  },
  '9.3': {
    depth: 'principal',
    estMinutes: 9,
    prereqs: ['5.5', '5.9', '5.11', '7.6'],
    trackOrder: 7,
    spiralFrom: ['5.2', '5.11'],
    spiralNote: '进阶课 5.11 解决了多副本前缀网关；本课升维至万卡级控制面架构：4 级分布式 KV 池、Mooncake/Dynamo+NIXL 跨机拉取盈亏账与节点宕机重算风暴防护。',
  },
  '9.4': {
    depth: 'principal',
    estMinutes: 9,
    prereqs: ['5.8', '6.4', '9.3'],
    trackOrder: 8,
    spiralFrom: ['6.1', '6.4', '5.9'],
    spiralNote: '打破“训练归训练、推理归推理”旧边界：攻克 Coding Agent 100:1 倒挂下的 KV 分级卸载，与异步 RL Rollout（GRPO）秒级零落盘权重热同步。',
  },
  '9.5': {
    depth: 'principal',
    estMinutes: 8,
    prereqs: ['1.6', '3.7', '7.6', '8.5'],
    trackOrder: 13,
    spiralFrom: ['1.6', '8.5'],
    spiralNote: '融合端侧统一内存（GGUF/MLX）、多模态 DiT/VLM 算力瓶颈与首席架构师单位经济账，给出“自建 vs 采购 API”与端云协同终局拍板框架。',
  },
  '9.6': {
    depth: 'principal',
    estMinutes: 10,
    prereqs: ['3.4', '5.2', '5.9', '9.2'],
    trackOrder: 14,
    spiralFrom: ['3.4', '5.2', '5.9'],
    spiralNote: '站在 2009–2026 十七年顶会演进史视角，用“少搬字节 vs 提高计算强度”一条物理主线贯穿 16 篇奠基论文，并给出破除 Paper-to-Prod 泡沫的评审门禁。',
  },
  '9.7': {
    depth: 'principal',
    estMinutes: 9,
    prereqs: ['3.1', '3.7', '8.7'],
    trackOrder: 11,
    spiralFrom: ['3.1', '3.7', '8.7'],
    spiralNote: '入门课懂 IEEE 754，进阶课 3.7/8.7 做量化与基础排雷；本课深入 Principal 级正确性工程：剖析浮点非结合律、Batch Invariance 内核、Hopper FP8 累加截断与 KL 散度 CI 门禁。',
  },
  '9.8': {
    depth: 'principal',
    estMinutes: 9,
    prereqs: ['5.11', '8.5', '9.3'],
    trackOrder: 12,
    spiralFrom: ['5.10', '5.11', '8.5'],
    spiralNote: '从单副本网关与基础 TCO 跃迁至首席架构师全局统治：多区域 N+1 容灾、加权 Token + 在途 KV 块防 693× 滥用、`cache_salt` 防计时侧信道与 70B 万级并发 RFC 算账。',
  },
};

// 自动派生全量 64 课 → 所属支柱 ID 的反向映射表（单一数据源，避免漂移）
export const LESSON_PILLAR_MAP = DEPTH_PILLARS.reduce((acc, pillar) => {
  DEPTH_ORDER.forEach((depthKey) => {
    const ids = pillar.layers?.[depthKey]?.lessonIds || [];
    ids.forEach((lessonId) => {
      acc[lessonId] = pillar.id;
    });
  });
  return acc;
}, {});

// 全量 13 个交互实验室的 3 阶映射（Intro: 5 | Advanced: 5 | Principal: 3）
export const LAB_DEPTH_MAP = {
  lab1: 'intro',
  lab2: 'intro',
  lab3: 'intro',
  lab4: 'intro',
  lab5: 'advanced',
  lab6: 'advanced',
  lab7: 'advanced',
  lab8: 'principal',
  lab9: 'principal',
  lab10: 'advanced',
  lab11: 'advanced',
  lab12: 'principal',
  lab13: 'intro',
};

export function getLessonDepth(lessonId) {
  return LESSON_DEPTH_MAP[lessonId]?.depth || 'intro';
}

export function getLessonDepthMeta(lessonId) {
  return (
    LESSON_DEPTH_MAP[lessonId] || {
      depth: 'intro',
      estMinutes: 6,
      prereqs: [],
      trackOrder: 999,
    }
  );
}

export function getLabDepth(labId) {
  return LAB_DEPTH_MAP[labId] || 'intro';
}

export function getPillarById(pillarId) {
  return PILLAR_MAP[pillarId] || null;
}

export function getLessonPillar(lessonId) {
  const pillarId = LESSON_PILLAR_MAP[lessonId];
  return pillarId ? PILLAR_MAP[pillarId] || null : null;
}

export function getPillarLessonsByDepth(pillarId, depth) {
  const pillar = PILLAR_MAP[pillarId];
  if (!pillar) return [];
  return pillar.layers?.[depth]?.lessonIds || [];
}

/**
 * 为任意课程计算同一技术支柱上的纵向钻取目标：
 * - introTarget: 本支柱入门代表课（用于 ↑ 回看入门直觉）
 * - advancedTarget: 本支柱进阶代表课
 * - principalTarget: 本支柱顶尖代表课（用于 ↓ 下钻顶尖深水区）
 * - siblings: 同支柱同阶的其他课程 ID 列表
 */
export function getVerticalJumpTargets(lessonId) {
  const pillar = getLessonPillar(lessonId);
  if (!pillar) {
    return {
      pillar: null,
      currentDepth: getLessonDepth(lessonId),
      introIds: [],
      advancedIds: [],
      principalIds: [],
      siblings: [],
      coreLabId: null,
    };
  }
  const currentDepth = getLessonDepth(lessonId);
  const introIds = pillar.layers.intro?.lessonIds || [];
  const advancedIds = pillar.layers.advanced?.lessonIds || [];
  const principalIds = pillar.layers.principal?.lessonIds || [];
  const currentLayerIds = pillar.layers[currentDepth]?.lessonIds || [];
  const siblings = currentLayerIds.filter((id) => id !== lessonId);
  const coreLabId = pillar.layers[currentDepth]?.coreLabId || null;

  return {
    pillar,
    currentDepth,
    introIds,
    advancedIds,
    principalIds,
    siblings,
    coreLabId,
  };
}

export function getPillarProgress(pillarId, completedLessons = []) {
  const pillar = PILLAR_MAP[pillarId];
  if (!pillar) {
    return {
      total: 0,
      completed: 0,
      pct: 0,
      byDepth: {
        intro: { total: 0, completed: 0 },
        advanced: { total: 0, completed: 0 },
        principal: { total: 0, completed: 0 },
      },
    };
  }
  const doneSet = new Set(completedLessons);
  const byDepth = {};
  let total = 0;
  let completed = 0;

  DEPTH_ORDER.forEach((d) => {
    const ids = pillar.layers?.[d]?.lessonIds || [];
    const done = ids.filter((id) => doneSet.has(id)).length;
    byDepth[d] = { total: ids.length, completed: done };
    total += ids.length;
    completed += done;
  });

  return {
    total,
    completed,
    pct: total > 0 ? Math.round((completed / total) * 100) : 0,
    byDepth,
  };
}

export function getTrackStats(stages = [], completedLessons = []) {
  const completedSet = new Set(completedLessons);
  const stats = {
    intro: { total: 0, completed: 0, pct: 0, totalMinutes: 0 },
    advanced: { total: 0, completed: 0, pct: 0, totalMinutes: 0 },
    principal: { total: 0, completed: 0, pct: 0, totalMinutes: 0 },
  };

  stages.forEach((stage) => {
    (stage.lessons || []).forEach((lesson) => {
      const meta = getLessonDepthMeta(lesson.id);
      const bucket = stats[meta.depth];
      if (!bucket) return;
      bucket.total += 1;
      bucket.totalMinutes += meta.estMinutes || 6;
      if (completedSet.has(lesson.id)) {
        bucket.completed += 1;
      }
    });
  });

  DEPTH_ORDER.forEach((key) => {
    const b = stats[key];
    b.pct = b.total > 0 ? Math.round((b.completed / b.total) * 100) : 0;
  });

  return stats;
}

// ============================================================================
// SiliconNote v8/v9：严格三阶段螺旋学习主线（入门所有 23 课 → 进阶所有 27 课 → 顶尖所有 14 课）
// 同一技术领域在不同阶段刻意重逢，以“抽象层级 × 工程手段 × 物理边界”形成鲜明纵深跃迁
// ============================================================================

export const SPIRAL_STAGES = [
  {
    id: 'intro',
    stageNumber: 1,
    code: 'STAGE I',
    title: '阶段一 · 入门所有',
    shortTitle: '入门所有',
    duration: '1–3 个月',
    layerName: '物理直觉与全栈地图',
    subtitle: '先走完所有入门课，彻底建立从硅片物理、HBM 带宽、Roofline 算账到单请求全链路的完整地图，绝不提前撞上底层深水区。',
    completionCta: '已完成「入门所有」全部课程 → 进入「阶段二 · 进阶所有」第一课',
    nextStageId: 'advanced',
    chapters: [
      {
        id: 'intro-0',
        code: '0',
        title: '课前准备：环境、Python、工程 C++ 与 Linux 底层',
        subtitle: '代码运行环境速通 + PyTorch 内存/异步避坑 + 推理引擎向 C++ 内存池/Stream + Linux 生存命令',
        lessonIds: ['0.1', '0.2', '0.3', '0.4'],
      },
      {
        id: 'intro-ch1',
        code: '1.1',
        title: '芯片与存储物理直觉',
        subtitle: 'CPU / GPU / TPU / 端侧 NPU 与片上 SRAM / HBM / CoWoS 存储金字塔',
        lessonIds: ['1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '2.1', '2.2', '2.3'],
      },
      {
        id: 'intro-ch2',
        code: '1.2',
        title: '数值精度、Roofline 算账与软件栈',
        subtitle: 'IEEE 754、低精度家族、脊点纸面算账与 PyTorch → CUDA/Triton 全栈初识',
        lessonIds: ['3.1', '3.2', '3.4', '3.5', '4.1', '4.2', '4.5'],
      },
      {
        id: 'intro-ch3',
        code: '1.3',
        title: '大模型推理、训练与互连全景',
        subtitle: 'Prefill vs Decode、KV Cache 分页、训练 16P 显存账单与机内/跨机互联速度鸿沟',
        lessonIds: ['5.1', '5.2', '6.1', '7.1'],
      },
      {
        id: 'intro-ch4',
        code: '1.4',
        title: '服务链路、性能指标与入门收官',
        subtitle: 'TTFT / TPOT / MFU / MBU 体检单与单请求全链路生命周期、Goodput 膝点直觉',
        lessonIds: ['8.1', '5.10'],
      },
    ],
  },
  {
    id: 'advanced',
    stageNumber: 2,
    code: 'STAGE II',
    title: '阶段二 · 进阶所有',
    shortTitle: '进阶所有',
    duration: '6 个月–1 年',
    layerName: '生产引擎、系统实现与工程排障',
    subtitle: '螺旋重返硬件、量化、推理引擎、分布式与排障五大领域——掀开引擎黑盒，落地 CUDA 性能调优、量化决策、vLLM 内核、多副本网关与 6 类 OOM 破案。',
    completionCta: '已完成「进阶所有」全部课程 → 进入「阶段三 · 顶尖所有」第一课',
    nextStageId: 'principal',
    chapters: [
      {
        id: 'advanced-ch1',
        code: '2.1',
        title: 'GPU 性能编程、量化决策与编译器',
        subtitle: '合并访存 / Bank Conflict / CUDA Graph、W8A8 vs W4A16 决策树、算子融合与异构 NPU 适配',
        lessonIds: ['1.8', '3.3', '3.7', '3.6', '4.3', '4.4', '4.8', '4.6'],
      },
      {
        id: 'advanced-ch2',
        code: '2.2',
        title: '生产推理引擎与多副本 Serving 平台',
        subtitle: 'GQA/MLA、投机采样、PD 分离、MoE、vLLM v1 Chunked Prefill、前缀感知网关与冷启动治理',
        lessonIds: ['5.3', '5.4', '5.5', '5.6', '5.9', '5.11', '5.7'],
      },
      {
        id: 'advanced-ch3',
        code: '2.3',
        title: '分布式训练显存与多卡并行扩展悬崖',
        subtitle: '混合精度、重计算、ZeRO/FSDP、集合通信、5D 并行、Overlap 与“加卡反而变慢”真相',
        lessonIds: ['6.2', '6.3', '6.4', '7.2', '7.3', '7.4', '7.6'],
      },
      {
        id: 'advanced-ch4',
        code: '2.4',
        title: '系统剖析、6 类 OOM 破案与算力经济学',
        subtitle: 'Linux/py-spy、Nsight 抓气泡、开环泊松压测、Exit 137 破案与单百万 Token TCO 账本',
        lessonIds: ['4.7', '8.2', '8.8', '8.3', '8.4', '8.7', '8.5'],
      },
    ],
  },
  {
    id: 'principal',
    stageNumber: 3,
    code: 'STAGE III',
    title: '阶段三 · 顶尖所有',
    shortTitle: '顶尖所有',
    duration: '无上限',
    layerName: '内核微架构、万卡控制面与前沿软硬协同',
    subtitle: '第三次螺旋跃升至首席工程师深水区：直抵硅片 PPA 与封装能耗极限、Hopper/Blackwell 异步内核、万卡 KV 控制面、确定性工程与十年顶会演进史。',
    completionCta: '已抵达「顶尖所有」收官课 · 完成 SiliconNote 全量 69 课螺旋旅程',
    nextStageId: null,
    chapters: [
      {
        id: 'principal-ch1',
        code: '3.1',
        title: '芯片 PPA 建模与存储物理终局',
        subtitle: 'Golden Model / Timeloop 硅片建模、存算一体/CXL/CPO 与 3D IC 联合仿真',
        lessonIds: ['1.7', '2.4', '2.5'],
      },
      {
        id: 'principal-ch2',
        code: '3.2',
        title: 'Hopper / Blackwell 现代异步内核',
        subtitle: 'TMA / mbarrier / WGMMA / TMEM / Warp 特化与 FlashAttention-3/4、FlashMLA、FlashInfer',
        lessonIds: ['9.1', '9.2'],
      },
      {
        id: 'principal-ch3',
        code: '3.3',
        title: '万卡控制面、慢节点容错与 Agent/RL 系统',
        subtitle: '万卡故障域、4 级分布式 KV 池/Dynamo、Coding Agent 100:1 倒挂、异步 RL 热同步与 AFD/NSA',
        lessonIds: ['7.5', '9.3', '9.4', '5.8'],
      },
      {
        id: 'principal-ch4',
        code: '3.4',
        title: '首席架构：真听诊、确定性、多区容灾与十年论文',
        subtitle: 'DCGM/RDMA/DVFS、浮点非结合律与 KL 门禁、多区域容灾与 KV 块限流、端云协同与十年奠基论文',
        lessonIds: ['8.6', '9.7', '9.8', '9.5', '9.6'],
      },
    ],
  },
];

export const SPIRAL_STAGE_MAP = SPIRAL_STAGES.reduce((acc, stage) => {
  acc[stage.id] = stage;
  return acc;
}, {});

/** 返回按严格螺旋顺序（入门所有 23 → 进阶所有 27 → 顶尖所有 14）拍平的课程 ID 数组 */
export function getSpiralSequence(depthFilter = 'all') {
  const stages =
    depthFilter && depthFilter !== 'all' && SPIRAL_STAGE_MAP[depthFilter]
      ? [SPIRAL_STAGE_MAP[depthFilter]]
      : SPIRAL_STAGES;
  return stages.flatMap((stage) =>
    stage.chapters.flatMap((ch) => ch.lessonIds)
  );
}

/** 定位某节课在 SPIRAL_STAGES 中的所属阶段、子章节与序号 */
export function getSpiralLocation(lessonId) {
  let globalIdx = 0;
  for (const stage of SPIRAL_STAGES) {
    let stageIdx = 0;
    const stageIds = stage.chapters.flatMap((c) => c.lessonIds);
    for (const chapter of stage.chapters) {
      for (const id of chapter.lessonIds) {
        if (id === lessonId) {
          return {
            stage,
            chapter,
            stageIndex: stageIdx,
            stageTotal: stageIds.length,
            globalIndex: globalIdx,
            isStageFirst: stageIdx === 0,
            isStageLast: stageIdx === stageIds.length - 1,
          };
        }
        stageIdx += 1;
        globalIdx += 1;
      }
    }
  }
  return null;
}

/** 计算螺旋顺序下的上一课/下一课与跨阶段门禁信息 */
export function getSpiralNeighbors(lessonId, depthFilter = 'all') {
  const seq = getSpiralSequence(depthFilter);
  const idx = seq.indexOf(lessonId);
  const loc = getSpiralLocation(lessonId);
  if (idx === -1) {
    return {
      prevId: null,
      nextId: null,
      index: -1,
      total: seq.length,
      location: loc,
      crossesIntoNextStage: false,
      nextStage: null,
    };
  }
  const prevId = idx > 0 ? seq[idx - 1] : null;
  const nextId = idx < seq.length - 1 ? seq[idx + 1] : null;
  const nextLoc = nextId ? getSpiralLocation(nextId) : null;
  const crossesIntoNextStage = Boolean(
    loc && nextLoc && loc.stage.id !== nextLoc.stage.id
  );
  return {
    prevId,
    nextId,
    index: idx,
    total: seq.length,
    location: loc,
    crossesIntoNextStage,
    nextStage: crossesIntoNextStage ? nextLoc.stage : null,
  };
}

/** 计算单个螺旋阶段（及其 4 个子章节）的独立学习进度 */
export function getSpiralStageProgress(stageId, completedLessons = []) {
  const stage = SPIRAL_STAGE_MAP[stageId];
  if (!stage) {
    return { total: 0, done: 0, pct: 0, nextUndoneId: null, chapters: [] };
  }
  const doneSet = new Set(completedLessons);
  let total = 0;
  let done = 0;
  let nextUndoneId = null;

  const chapters = stage.chapters.map((ch) => {
    const chTotal = ch.lessonIds.length;
    const chDone = ch.lessonIds.filter((id) => doneSet.has(id)).length;
    const chNext = ch.lessonIds.find((id) => !doneSet.has(id)) || ch.lessonIds[0] || null;
    if (!nextUndoneId) {
      const firstOpen = ch.lessonIds.find((id) => !doneSet.has(id));
      if (firstOpen) nextUndoneId = firstOpen;
    }
    total += chTotal;
    done += chDone;
    return {
      ...ch,
      total: chTotal,
      done: chDone,
      pct: chTotal ? Math.round((chDone / chTotal) * 100) : 0,
      nextLessonId: chNext,
    };
  });

  return {
    total,
    done,
    pct: total ? Math.round((done / total) * 100) : 0,
    nextUndoneId: nextUndoneId || stage.chapters[0]?.lessonIds[0] || null,
    chapters,
  };
}

/** 读取某节课的“螺旋纵深进阶对比”元数据（用于正文顶部对比提示条） */
export function getLessonSpiralContrast(lessonId) {
  const meta = LESSON_DEPTH_MAP[lessonId];
  if (!meta || !Array.isArray(meta.spiralFrom) || meta.spiralFrom.length === 0) {
    return null;
  }
  return {
    depth: meta.depth,
    spiralFrom: meta.spiralFrom,
    spiralNote: meta.spiralNote || '',
  };
}
