// SiliconNote Field Guide Data (Inspired by FDE Field Guide lifecycle taxonomy)

export const ROLE_WORKFLOW_STEPS = [
  {
    code: '01',
    title: '看穿硬件物理瓶颈',
    tags: ['Roofline', 'Profiling'],
    desc: '不靠猜调参：用算账直觉与 nsys / ncu / msProf 火焰图，一眼锁定究竟卡在 Tensor Core 算力、HBM 带宽、CPU 调度还是多卡通信。',
  },
  {
    code: '02',
    title: '亲手把算子与调度做快',
    tags: ['Triton / CUDA', 'vLLM / SGLang'],
    desc: '写得出打满带宽的融合算子（Fused RMSNorm / SwiGLU），改得动引擎调度（PagedAttention / Chunked Prefill / 量化选型）。',
  },
  {
    code: '03',
    title: '交付可验收的线上性能',
    tags: ['Goodput SLA', 'TCO Cost'],
    desc: '用开环压测拿 P99 TTFT/TPOT、用余弦与 SNR 守住精度底线，把优化翻译成可复现仓库与百万 Token 成本收益。',
  },
];

export const ROLE_COMPARISONS = [
  {
    role: 'ALGORITHM / MODEL',
    title: '算法 / 模型研究员',
    focus: '定义模型架构、预训练配方与效果上限',
    bullets: [
      '关注 Loss 收敛、推理能力、评测集打分',
      '提出 GQA / MLA / MoE / 稀疏注意力等结构创新',
      '通常不深究底层硬件搬运气泡与集群长尾延迟',
    ],
    highlight: false,
  },
  {
    role: 'AI INFRA / INFERENCE',
    title: 'AI 推理性能 / Infra 工程师',
    focus: '把模型榨干硬件极限，交付为低延迟高吞吐生产服务',
    bullets: [
      '横跨 Python/C++/Linux、算子融合（Triton/CUDA/Ascend C）与推理引擎',
      '用 nsys / ncu / msProf 揪出显存墙、同步气泡与 OOM',
      '交付物是实测带宽、Goodput 拐点、稳定集群与开源 PR',
    ],
    highlight: true,
  },
  {
    role: 'SILICON ARCHITECT',
    title: 'AI 芯片架构师',
    focus: '把真实模型瓶颈翻译成下一代硅片 PPA 决策',
    bullets: [
      '在光罩面积、片上 SRAM、HBM 位宽与互联功耗间做帕累托权衡',
      '用 Golden Model / Timeloop 推演 2 年后的工作负载收益',
      '最稀缺的就是懂软件栈与真实推理火焰图的软硬协同背景',
    ],
    highlight: false,
  },
];

export const SKILL_LAYERS = [
  {
    code: '01',
    title: '工程编程底座',
    badge: '必修底座',
    badgeTone: 'accent',
    entryLessonId: '0.2',
    lessonIds: ['0.1', '0.2', '0.3', '0.4'],
    items: [
      'Python / PyTorch 内存布局（Stride / Contiguous / 异步 Event）',
      '推理向 C++17（RAII、内存池、Stream 队列、多线程锁）',
      'Linux 底层（虚拟内存、Exit 137、cgroup、NUMA 绑核）',
      'Bash 扫参压测脚本与 grep / awk / sed / jq 三剑客',
    ],
  },
  {
    code: '02',
    title: '芯片与存储物理',
    badge: '必修底座',
    badgeTone: 'accent',
    entryLessonId: '1.1',
    lessonIds: ['1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8', '2.1', '2.2', '2.3', '2.4', '2.5'],
    items: [
      'GPU SM / SIMT / Warp 分化、Tensor Core 与 TPU 脉动阵列',
      '片上 Register / SRAM Bank Conflict (+1 Padding) 与合并访存',
      'HBM2e–HBM4 带宽推导、CoWoS Chiplet 与互连能耗墙',
      'CUDA Graph 消除小算子 CPU 发射开销与 Golden Model',
    ],
  },
  {
    code: '03',
    title: '数值精度与算账',
    badge: '算账核心',
    badgeTone: 'ok',
    entryLessonId: '3.1',
    lessonIds: ['3.1', '3.2', '3.3', '3.4', '3.5', '3.6', '3.7'],
    items: [
      'IEEE 754 比特解剖、FP16 溢出、BF16 与 FP8/MXFP4 微缩放',
      'AWQ / GPTQ / SmoothQuant 离群值迁移与精度恢复门禁',
      'Roofline 脊点算账（Compute-Bound vs Memory-Bound）',
      '7B/70B 显存、KV Cache 体积与理论吞吐纸面秒算',
    ],
  },
  {
    code: '04',
    title: '算子与跨芯片编译',
    badge: '核心差异化',
    badgeTone: 'd3',
    entryLessonId: '4.2',
    lessonIds: ['4.1', '4.2', '4.3', '4.4', '4.5', '4.6', '4.7', '4.8'],
    items: [
      'CUDA C++ 核函数（__global__ / __shared__ / Warp Shuffle）',
      'OpenAI Triton / TileLang 手写 Fused RMSNorm & SwiGLU',
      'torch.compile 图断裂排查与 Inductor 生成代码精读',
      '昇腾 NPU Da Vinci 架构、CANN 与 Ascend C 三段式流水线',
    ],
  },
  {
    code: '05',
    title: '推理引擎与分布式',
    badge: '系统核心',
    badgeTone: 'warn',
    entryLessonId: '5.1',
    lessonIds: [
      '5.1', '5.2', '5.3', '5.4', '5.5', '5.6', '5.7', '5.8', '5.9', '5.10', '5.11',
      '6.1', '6.2', '6.3', '6.4', '7.1', '7.2', '7.3', '7.4', '7.5', '7.6',
    ],
    items: [
      'KV Cache、PagedAttention 块表、GQA / DeepSeek MLA 与投机采样',
      'Continuous Batching、Chunked Prefill、Prefix Caching 与 P/D 分离',
      '混合精度训练（16P）、激活重计算与 ZeRO / FSDP',
      '5D 并行、NCCL AllReduce/AllToAll 与双 Stream 通信计算重叠',
    ],
  },
  {
    code: '06',
    title: 'Profiling 与生产交付',
    badge: '面试护城河',
    badgeTone: 'ok',
    entryLessonId: '8.8',
    lessonIds: [
      '8.1', '8.2', '8.3', '8.4', '8.5', '8.6', '8.7', '8.8',
      '9.1', '9.2', '9.3', '9.4', '9.5', '9.6', '9.7', '9.8',
    ],
    items: [
      'PyTorch Profiler / Perfetto、nsys、ncu 与昇腾 msProf 实战',
      '开环压测防骗、TTFT / TPOT / MFU / MBU / Goodput 体系',
      '6 类 OOM 破案（CUDA 碎片 vs Exit 137）、DCGM 真计数验卡',
      '跨精度数值门禁（SNR/KL）、百万 Token TCO 与多区容灾',
    ],
  },
];

export const REFERENCE_ARCH_STAGES = [
  {
    code: '01',
    title: '网关与流式接入',
    sub: 'SSE / Prefix Router / Backpressure 429',
    lessonId: '5.10',
  },
  {
    code: '02',
    title: '推理引擎调度',
    sub: 'vLLM / SGLang · Chunked Prefill',
    lessonId: '5.9',
  },
  {
    code: '03',
    title: '注意力与 KV 池',
    sub: 'PagedAttention / FlashMLA / FlashInfer',
    lessonId: '5.2',
  },
  {
    code: '04',
    title: '融合算子与编译',
    sub: 'Triton / CUDA / torch.compile / Ascend C',
    lessonId: '4.8',
  },
  {
    code: '05',
    title: '异构硅片与互联',
    sub: 'SM · Tensor Core · HBM · NVLink / RDMA',
    lessonId: '1.2',
  },
];

export const REFERENCE_ARCH_LAYERS = [
  {
    name: 'MEMORY & KV LAYER',
    items: 'HBM 权重 · Paged KV Pool · Prefix Cache · CPU Pin-Memory Offload',
    lessonId: '2.2',
    tone: 'sky',
  },
  {
    name: 'CONTROL & COMM LAYER',
    items: 'CUDA Graph · Stream Overlap · NCCL AllReduce / AllToAll · 5D 并行',
    lessonId: '7.2',
    tone: 'amber',
  },
  {
    name: 'QUALITY & PROFILING LAYER',
    items: 'nsys / ncu / msProf · DCGM 1004/1005 · 余弦/SNR 数值门禁 · Goodput',
    lessonId: '8.8',
    tone: 'emerald',
  },
];

export const MODULE_DELIVERABLES = {
  'module-0': '本机环境体检报告 + C++17 内存池可编译程序 + Bash 扫参脚本',
  'module-1': '手头 GPU 真实 TFLOPS 实测 + CUDA Graph 2× 加速对比记录',
  'module-2': '实测显卡 HBM 有效带宽基线（GB/s）+ 无 Bank Conflict 转置核',
  'module-3': '7B/70B Roofline 显存账本 + SmoothQuant 误差骤降复现',
  'module-4': 'Triton Fused SwiGLU / LayerNorm 融合算子 + 昇腾调度对比笔记',
  'module-5': '手写静态 KV Cache / PagedAttention / MoE Router + vLLM 线上配置',
  'module-6': '16P 显存实测拆解 + BF16 混合精度 / 重计算 / FSDP 模板',
  'module-7': 'torchrun 四大集合通信验证 + 双 Stream Overlap + 扩容拐点分析',
  'module-8': '开源小模型 Perfetto/nsys/ncu 完整瓶颈剖析报告（可写进简历）',
  'module-9': '跨精度 SNR 数值门禁脚本 + 顶会论文落地评估卡与容灾规划',
};

export const DELIVERY_TEMPLATES = [
  {
    id: 'report-profiling',
    code: 'REPORT 01 · PROFILING',
    title: '单卡/多卡大模型推理全链路瓶颈剖析报告',
    answers: '回答：为什么模型慢？瓶颈究竟在算力、显存带宽、CPU 调度还是同步气泡？',
    preview: [
      '1. 实验环境（GPU型号 / 实测HBM带宽 / 引擎版本 / 精度）',
      '2. 工况矩阵（Input/Output 长度 × Concurrency 并发组合）',
      '3. Prefill vs Decode 实测 MFU / MBU 与 Roofline 落点',
      '4. nsys / ncu / Perfetto 关键截图与 Top-5 热点归因',
      '5. 优化举措（Prefix Cache / FP8 / CUDA Graph）前后收益表',
    ],
    markdown: `# 大模型推理全链路硬件瓶颈剖析报告

## 1. 测试环境与硬件基线
- **硬件平台**：[例如：1×NVIDIA L20 48GB / RTX 4060 8GB / 昇腾 910B]
- **实测物理基线**：显存 Copy 有效带宽 = [xxx GB/s]（标称达成率 xx%）；BF16 GEMM 实测 = [xxx TFLOPS]
- **软件栈**：PyTorch [2.x] · vLLM [0.x] · CUDA [12.x] · 模型 [Qwen2.5-7B-Instruct]

## 2. 压测工况与核心指标（开环泊松到达）
| 场景 | Input / Output | 并发 / QPS | TTFT P50 / P99 (ms) | TPOT P50 / P99 (ms) | 吞吐 (tok/s) | 实效 MBU (%) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 基线 BF16 | 1024 / 256 | QPS=4 | | | | |
| + Prefix Caching | 1024 / 256 | QPS=4 | | | | |
| + FP8 / AWQ 量化 | 1024 / 256 | QPS=4 | | | | |

## 3. Profiling 根因定位（nsys / ncu / Perfetto）
- **宏观时间线（nsys）**：在 [Decode Batch=x] 下发现 GPU 轨存在 [xx%] 空白气泡，根因定位为 [CPU Python 调度开销 / 隐式 .item() 同步 / 未开启 CUDA Graph]。
- **单核显微（ncu）**：热点算子 [kernel_name] 位于 Roofline 内存斜坡，DRAM Throughput = [xx%]，主要 Warp Stall 原因为 [Long Scoreboard 访存等待]。

## 4. 优化验证与复现命令
- 优化后 P99 TTFT 下降 [xx%]，系统 Goodput 提升 [x.xx] 倍。
- 复现仓库与 Trace 文件链接：[github.com/yourid/llm-profiling-report]`,
  },
  {
    id: 'report-kernel',
    code: 'REPORT 02 · KERNEL',
    title: 'Triton / CUDA / Ascend C 融合算子优化验收报告',
    answers: '回答：手写融合算子凭什么比 PyTorch 快？数值误差是否严格受控？',
    preview: [
      '1. 算子瓶颈分析（原 Eager 读写次数 vs 融合后理论 HBM 流量）',
      '2. 核函数实现要点（Tile / Block Size / 向量化 / 双缓冲流水）',
      '3. 自动化数值门禁（FP16/BF16 max_abs_err、余弦相似度、SNR dB）',
      '4. 跨形状 Benchmark（对比 Eager / torch.compile / 手写融合核）',
      '5. ncu / msProf 硬件计数器复核（有效带宽达成率）',
    ],
    markdown: `# 融合算子（Fused SwiGLU / AddRMSNorm）优化与验收报告

## 1. 第一性原理带宽账单
- **未融合（PyTorch Eager）**：中间结果多次写回 HBM，单 Token 总访存 = [6 × H × 2B]。
- **融合核函数（Triton / CUDA / Ascend C）**：片上寄存器/SRAM 原地完成激活与规约，总访存压缩至 [3 × H × 2B]，理论带宽加速上限 = [2.0×]。

## 2. 数值正确性验收（CI 自动化门禁）
| 算子 | 精度 | 测试 Shape | max_abs_err | 余弦相似度 | SNR (dB) | 结论 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Fused RMSNorm | BF16 | (4096, 4096) | < 1e-3 | > 0.9999 | > 45 dB | PASS |
| Fused SwiGLU | BF16 | (4096, 11008) | < 1e-3 | > 0.9999 | > 45 dB | PASS |

## 3. 性能基准对照（清 L2 Cache + CUDA Event 中位数）
| Shape (M × N) | PyTorch Eager (ms) | torch.compile (ms) | 本实现 (ms) | 相对 Eager 加速 | 实测有效带宽 (GB/s) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1024 × 4096 | | | | | |
| 4096 × 4096 | | | | | |

## 4. 调优复盘与跨芯片差异
- 最优 autotune 配置：\`BLOCK_SIZE=[2048], num_warps=[8]\`；实测达成显卡物理带宽天花板的 [xx%]。
- 跨芯片对比：[NVIDIA GPU 自动缓存 vs 昇腾 Ascend C 显式 UB 双缓冲流水差异总结]。`,
  },
  {
    id: 'report-benchmark',
    code: 'REPORT 03 · BENCHMARK',
    title: '推理引擎选型与跨芯片性价比评测报告',
    answers: '回答：vLLM / SGLang / 不同芯片与量化档位，业务上线到底该选哪一套？',
    preview: [
      '1. 业务流量画像（平均/P99 输入输出长度、前缀复用率、SLA 红线）',
      '2. 候选方案对比（vLLM vs SGLang / BF16 vs FP8 vs AWQ）',
      '3. 吞吐-延迟 Pareto 拐点与 Goodput 达标吞吐对比',
      '4. 硬件遥测曲线（显存峰值、功耗 W、稳态温度防降频）',
      '5. 全口径 TCO 测算（每百万输出 Token 真实成本与最终拍板建议）',
    ],
    markdown: `# 推理引擎与异构芯片选型评测报告

## 1. 业务流量画像与 SLA 红线
- **数据集**：ShareGPT / 业务真实抽样（平均输入 [1024] tok，输出 [256] tok，系统提示前缀复用率 [60%]）
- **验收 SLA**：P99 TTFT <= [500 ms]，P99 TPOT <= [40 ms/tok]，精度损失（GSM8K/MMLU）<= [0.5%]

## 2. 引擎与量化方案横向对比
| 方案 | 引擎 / 量化 | 最大达标 QPS (Goodput) | P99 TTFT | P99 TPOT | 显存占用 | 稳态功耗 (W) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| A | vLLM · BF16 | | | | | |
| B | vLLM · FP8 + FP8 KV | | | | | |
| C | SGLang · RadixAttention | | | | | |

## 3. 算力经济学（TCO 与每百万 Token 成本）
- 假设机房平均利用率 [45%]、PUE=[1.3]，测算方案 [B/C] 的每百万输出 Token 成本为 [￥x.xx]，较基线降低 [xx%]。
- **最终上线建议**：[明确给出首选方案、扩容阈值与兜底降级策略]。`,
  },
  {
    id: 'report-postmortem',
    code: 'REPORT 04 · POSTMORTEM',
    title: '线上 OOM / 延迟毛刺 / NCCL 死锁复盘（Postmortem）',
    answers: '回答：故障是怎么触发的？如何 10 分钟定位？以后怎么彻底杜绝复发？',
    preview: [
      '1. 故障现象与影响面（告警时间、受影响 QPS / 错误码 137 / 503）',
      '2. 排障时间线与铁证（dmesg / cgroup / memory_viz / NCCL Trace）',
      '3. 第一性原理根因（如碎片 OOM / 长尾同步 / PCIe 跨路降速）',
      '4. 止血修复与永久防回归护栏（参数固化 / 监控告警规则）',
    ],
    markdown: `# 推理/训练生产故障复盘（Postmortem）

## 1. 故障概述
- **发生时间**：[YYYY-MM-DD HH:MM] · **影响时长**：[xx 分钟]
- **故障现象**：[例如：服务进程突发退出返回 Exit 137 / Decode P99 延迟飙升 5 倍 / 多卡训练卡死]

## 2. 铁证采集与定位过程
- **系统层**：\`dmesg -T | grep -i oom\` 与 \`cat /sys/fs/cgroup/memory.events\` 确认 [宿主机 OOM vs GPU CUDA OOM]。
- **框架/通信层**：通过 [\`expandable_segments\` / \`set_sync_debug_mode\` / \`TORCH_NCCL_DUMP_ON_TIMEOUT\`] 锁定具体触发代码行。

## 3. 根因分析与永久护栏
- **根因**：[一句话直击底层机制]
- **立即修复**：[调整参数 / 修复代码 PR #xxxx]
- **长效防复发**：新增 Prometheus 告警（如 \`kv_cache_usage_perc > 0.90\` 触发 429 早拒），并补充 CI 边界回归测试。`,
  },
];

export const READINESS_ITEMS = [
  { id: 'r01', layer: '工程底座', title: '亲手复现并修正 PyTorch 异步 CUDA 计时陷阱（误差 20×+）', lessonId: '0.2' },
  { id: 'r02', layer: '工程底座', title: '用 g++ -O2 编译跑通 C++17 定长内存池 + 异步 Stream 调度队列', lessonId: '0.3' },
  { id: 'r03', layer: '工程底座', title: '独立写出带 set -euo pipefail、for 扫参与 awk 统计的 Bash 压测脚本', lessonId: '0.4' },
  { id: 'r04', layer: '芯片存储', title: '在真卡上实测出 BF16 对齐 vs 奇数维未对齐的 Tensor Core TFLOPS 落差', lessonId: '1.3' },
  { id: 'r05', layer: '芯片存储', title: '手写并跑通 PyTorch CUDA Graph 录制回放（看到 2×+ 加速与 0 误差）', lessonId: '1.8' },
  { id: 'r06', layer: '芯片存储', title: '合上书默写出带 __shared__ tile[32][33] 消除 Bank Conflict 的 CUDA 转置核', lessonId: '2.1' },
  { id: 'r07', layer: '芯片存储', title: '用 256MB Copy 脚本实测出自己显卡的真实 HBM/GDDR 带宽天花板（GB/s）', lessonId: '2.2' },
  { id: 'r08', layer: '数值算账', title: '手写 Per-Channel INT8 量化 + SmoothQuant 迁移并验证 MSE 下降 10×+', lessonId: '3.3' },
  { id: 'r09', layer: '数值算账', title: '给任意 7B/70B 模型 3 分钟心算出权重 GB、每 Token KV 字节与单并发极速', lessonId: '3.5' },
  { id: 'r10', layer: '算子编译', title: '用 torch._dynamo.explain() 抓出并修复一次 .item() 图断裂', lessonId: '4.4' },
  { id: 'r11', layer: '算子编译', title: '在 Linux/Colab 跑通手写 Triton Fused SwiGLU & LayerNorm 并测出有效带宽', lessonId: '4.8' },
  { id: 'r12', layer: '算子编译', title: '能清晰讲出 GPU Triton 与昇腾 Ascend C（TQue 双缓冲三段流水）的核心差异', lessonId: '4.8' },
  { id: 'r13', layer: '推理系统', title: '面试白板级别手写静态预分配 KV Cache Attention 与 PagedAttention 块表', lessonId: '5.1' },
  { id: 'r14', layer: '推理系统', title: '手写 Sparse MoE Top-2 Router 并解释为什么小 Batch 会导致专家饥饿', lessonId: '5.6' },
  { id: 'r15', layer: '推理系统', title: '完成 1 次 vLLM/SGLang 真实部署，并用流式客户端实测 P50/P99 TTFT 与 TPOT', lessonId: '5.9' },
  { id: 'r16', layer: '训练集群', title: '跑通混合精度（BF16/GradScaler）、激活重计算与双 Stream Overlap 验证', lessonId: '6.2' },
  { id: 'r17', layer: '训练集群', title: '写出 torch.distributed 四大集合通信原语签名并说清 PCIe 加卡变慢拐点', lessonId: '7.2' },
  { id: 'r18', layer: '性能交付', title: '用 Perfetto 对比健康与故障 Trace，亲手揪出 1 次 Memory-Bound 与同步气泡', lessonId: '8.8' },
  { id: 'r19', layer: '性能交付', title: '使用 REPORT 01/02 模板公开发布 1 份含真实截图与数据的 GitHub 剖析/算子仓库', lessonId: '8.8' },
  { id: 'r20', layer: '性能交付', title: '向 vLLM / SGLang / vLLM-Ascend 等推理开源社区提交并合入至少 1 个 PR', lessonId: '5.11' },
];
