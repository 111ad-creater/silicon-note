/**
 * Curriculum Code Block Usage Guides — Part 2 (Modules 5–9, 35 code blocks).
 */

export const CURRICULUM_CODE_GUIDES_PART2 = {
  '5.1#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '对 Llama-3-70B BF16（2×H100 TP=2）同时核算 Prefill（4096 Token）与 Decode（Batch=1/16/64/256）的算术强度、Roofline 瓶颈归属、单步延迟（TTFT/TPOT）与总吞吐，一眼看懂双相推理本质差异。',
    requirements: 'Python 3.8+ 标准库，无需显卡，任意电脑 1 秒跑完。',
    steps: [
      '点击「复制代码」，保存为 `prefill_vs_decode_roofline.py`。',
      '在终端执行 `uv run python prefill_vs_decode_roofline.py`（或 `python prefill_vs_decode_roofline.py`）。',
      '观察 `Batch` 从 `1` 增至 `256` 时 `TPOT` 几乎不变、总吞吐线性暴涨的“免费批处理红利区”，再试试加一个 `512` 看它如何越过 287 脊点撞上算力墙。',
    ],
    verifyTip: 'Prefill 的 AI=4096 远超脊点 287 属 Compute-Bound，而 Decode 在 B<=256 时均被锁在 Memory-BW-Bound（TPOT 稳定 ~29 ms）。',
  },

  '5.2#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '模拟 64 条变长请求（120–1800 Token，最大上限 4096）在 Llama-3-8B BF16 下的 KV Cache 分配账单，定量对比传统连续预留与 vLLM PagedAttention（block_size=16）的显存体积与碎片浪费率。',
    requirements: 'Python 3.8+ 标准库（仅用 `random`），任意电脑即跑。',
    steps: [
      '点击「复制代码」，保存为 `paged_attention_fragmentation.py`。',
      '在终端执行 `uv run python paged_attention_fragmentation.py`。',
      '尝试把 `block_size` 从 `16` 改成 `64` 或 `256`，观察更大块尺寸如何略微拉高尾块碎片率。',
    ],
    verifyTip: '默认随机种子 42 下，传统连续预留浪费超 75% 显存（约 32 GB），而 PagedAttention 把碎片浪费压到不足 1%。',
  },

  '5.3#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '在同一套 61 层、128 头、128K 上下文模型基准下，对比标准 MHA、主流 GQA-8 与 DeepSeek-V3 MLA（576 维潜向量）的单 Token KV 体积与 128K 单请求总显存占用及压缩倍率。',
    requirements: 'Python 3.8+ 标准库，零依赖运行。',
    steps: [
      '点击「复制代码」，保存为 `attention_kv_compression.py`。',
      '在终端执行 `uv run python attention_kv_compression.py`。',
      '可把 `bytes_bf16 = 2` 改成 `1`（FP8 KV Cache），测算“MLA + FP8 KV”叠加后的极限单请求显存。',
    ],
    verifyTip: '128K 上下文下，MHA 单条请求 KV 高达 488 GB，GQA-8 降至 30.5 GB（16x），MLA 压缩至仅 8.58 GB（56.9x）。',
  },

  '5.4#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '基于 Leviathan 等人（2023）闭式期望公式，输入草稿接受率 α、步长 K 与验证开销，对比代码生成/常规问答/创意写作在低并发与高并发场景下投机采样的真实加速比，验证为何高 Batch 反而负优化。',
    requirements: 'Python 3.8+ 标准库，无需显卡。',
    steps: [
      '点击「复制代码」，保存为 `speculative_speedup_math.py`。',
      '在终端执行 `uv run python speculative_speedup_math.py`。',
      '尝试修改 `K=5` 为 `K=3` 或 `K=8`、修改草稿成本比 `c=0.05` 为 `0.15`，寻找不同场景的甜点草稿步长。',
    ],
    verifyTip: '代码/JSON 场景（α=0.85）在低并发可达 ~3.2x 加速，但在高并发（verify_overhead=2.8）下常规问答与创意写作会直接跌破 1.0x（负优化）。',
  },

  '5.5#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '核算 32K 上下文在三种 KV 形态（Llama-70B BF16 / FP8 与 DeepSeek-V3 MLA）下，经由 25GbE TCP、400Gb IB RDMA 与 NVLink4 跨机迁移的毫秒耗时，量化判断何时才适合上 PD 分离架构。',
    requirements: 'Python 3.8+ 标准库，任意设备 1 秒跑完。',
    steps: [
      '点击「复制代码」，保存为 `pd_kv_transfer_math.py`。',
      '在终端执行 `uv run python pd_kv_transfer_math.py`。',
      '把 `seq_len = 32768` 改为 `131072`（128K 长上下文），重新评估网络带宽是否会反客为主成为 TTFT 新瓶颈。',
    ],
    verifyTip: '没有 RDMA + KV 瘦身时，25GbE 传 10 GB BF16 KV 需 4000 ms（灾难级负优化）；400G IB 传 2.14 GB MLA KV 仅需 ~48 ms。',
  },

  '5.6#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '针对 DeepSeek-V3 级 256 专家（Top-8 路由）MoE 模型，计算全局并发 Batch 从 1 到 4096 时每个专家分摊的平均 Token 数与 2.2× 倾斜热点负载，直观看到 MoE 为何极度渴望大 Batch 才能喂饱 Tensor Core。',
    requirements: 'Python 3.8+ 标准库，零依赖运行。',
    steps: [
      '点击「复制代码」，保存为 `moe_expert_batch_math.py`。',
      '在终端执行 `uv run python moe_expert_batch_math.py`。',
      '将 `imbalance_factor = 2.2` 调低为 `1.15`（模拟开启 EPLB 负载均衡），观察最热专家拖尾效应的缓解幅度。',
    ],
    verifyTip: '全局并发 64 时平均每专家仅 2 个 Token（极度饥饿）；要到全局并发 ≥ 2048 才能让大多数专家跨过 64 Token 吃满 Tensor Core。',
  },

  '5.7#1': {
    envTag: 'Linux / WSL2 + NVIDIA GPU',
    envTone: 'warn',
    purpose:
      '25 行 OpenAI Triton 融合 `Fused Softmax` 内核定义：单 Program 一次读取整行进片上 SRAM，原地完成减最大值、求指数与归一化后再一次写回，将 HBM 访存从 PyTorch 拆开写的约 8 趟降到极限 2 趟。',
    requirements:
      '需要 Linux 或 WSL2 + NVIDIA GPU + CUDA 版 `torch` + `triton`（官方 Triton 不支持原生 Windows）。本段仅为核函数定义，运行需在末尾追加启动与对比代码（实战营 Lab 5 已内置完整带计时版）。',
    steps: [
      '在 Linux / WSL2 的 CUDA+Triton 环境下，点击「复制代码」保存为 `triton_fused_softmax.py`。',
      '在文件末尾追加 6 行调用与精度核对代码：\n`import torch; x = torch.randn(4096, 2048, device="cuda"); out = torch.empty_like(x); BLOCK = triton.next_power_of_2(x.shape[1]); fused_softmax_kernel[(x.shape[0],)](out, x, x.stride(0), x.shape[1], BLOCK_SIZE=BLOCK); print("最大误差:", (out - torch.softmax(x, dim=-1)).abs().max().item())`',
      '在终端运行 `python triton_fused_softmax.py`（也可直接去「实战营 → Lab 5」复制含精准计时的完整版）。',
    ],
    verifyTip: '验证输出最大误差应小于 `1e-6`（FP32），证明融合实现与 `torch.softmax` 数值完全等价。',
  },

  '5.8#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '量化演示 2026 Coding Agent 场景（64K 上下文、95% 前缀命中外部 KV 池）下系统瓶颈如何从算力转移到存储 I/O：对比从 NVMe SSD、Host DRAM 与 400G RDMA 拉取 9.5 GB 命中 KV 时的 GPU 干等占比。',
    requirements: 'Python 3.8+ 标准库，任意设备 1 秒出结果。',
    steps: [
      '点击「复制代码」，保存为 `frontier_2026_bottleneck_radar.py`。',
      '在终端执行 `uv run python frontier_2026_bottleneck_radar.py`。',
      '试着把 `hit_ratio = 0.95` 降为 `0.50`，观察随着增量 Prefill 变长，计算耗时如何逐渐盖住 I/O 拉取耗时。',
    ],
    verifyTip: '从 10 GB/s NVMe 拉取 9.5 GB KV 需 950 ms，而增量计算仅 102 ms，导致昂贵的 H100 GPU 高达 89.3% 时间在干等磁盘！',
  },

  '5.9#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '可执行版 6 步 LLM 推理容量规划脚本：针对 Llama-3-8B BF16 @ 单卡 H100，依次算出 KV 显存预算、单 Token KV 体积、8K 上下文并发上限，并校核 Batch=32 下的单步 ITL 延迟与总吞吐。',
    requirements: 'Python 3.8+ 标准库，无需 GPU。',
    steps: [
      '点击「复制代码」，保存为 `capacity_6step_math.py`。',
      '在终端执行 `uv run python capacity_6step_math.py`。',
      '把顶部的 `vram_gb`, `weights_gb`, `bw_gbs` 改成你目标部署机器的真实参数（如 24 GB 4090 / 8 GB 4060 跑 Q4 模型），即可直接当上线前容量算账模板使用。',
    ],
    verifyTip: '默认配置输出：KV 预算 51.9 GB、8K 上下文最大并发 51、Batch=32 时 ITL 约 21.8 ms（满足 ≤50 ms SLO）、总吞吐 ~1468 tok/s。',
  },

  '5.10#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '扫描 Llama-3-8B BF16 在 H100 上 Batch 从 1 增至 128 的全链路账本，输出每档并发的 KV 总量、单步 ITL、单用户速度、系统总吞吐及是否跌破 50 ms SLO 红线，精准找到 Goodput 膝点。',
    requirements: 'Python 3.8+ 标准库，任意电脑直接跑。',
    steps: [
      '点击「复制代码」，保存为 `request_lifecycle_goodput.py`。',
      '在终端执行 `uv run python request_lifecycle_goodput.py`。',
      '把 `slo_itl_ms = 50.0` 收紧到 `25.0`（高频语音/编程助手红线），重新运行看最大合规并发如何收缩。',
    ],
    verifyTip: 'Batch=96 在 4K 上下文下接近 72 GB 安全水位，Batch=128 直接触发显存爆仓 `OOM!`，帮你在上线前锁定安全并发甜点区。',
  },

  '5.11#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '包含多副本 Serving 平台两大实用算账器：① 对比 70B 模型 140 GB 权重 4 种加载路径的冷启动秒数；② 运行有界负载 + 前缀感知复合打分路由器（Bounded-Load Prefix Router），展示如何绕开快打爆的热点副本。',
    requirements: 'Python 3.8+ 标准库，无需 K8s 或集群环境即可验证路由打分逻辑。',
    steps: [
      '点击「复制代码」，保存为 `gateway_router_coldstart.py`。',
      '在终端执行 `uv run python gateway_router_coldstart.py`。',
      '尝试修改 `pod-A` 的 `kv_util` 从 `0.91` 降至 `0.80`（低于阈值 `kv_cap=0.85`），对比路由器如何重新排序三个副本。',
    ],
    verifyTip: '单流拉 S3 冷启动长达 700 秒，而 PCIe5 流式入卡仅 2.3 秒；路由打分中 `pod-A` 因超过 85% 红线被罚至 `-1000000` 强制溢出，`pod-B` 胜出。',
  },

  '6.1#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '精确拆解混合精度 AdamW 训练的 `16P` 静态显存（权重/梯度/FP32 主权重/一二阶动量）与动态激活显存，并基于 `6PD` 算力公式估算 64×H100 训练 1T Token 的理论天数（对比 Llama-8B 与 70B）。',
    requirements: 'Python 3.8+ 标准库，零依赖运行。',
    steps: [
      '点击「复制代码」，保存为 `training_memory_and_flops.py`。',
      '在终端执行 `uv run python training_memory_and_flops.py`。',
      '尝试将 `micro_bs` 从 `2` 调大到 `8` 或把 `seq_len` 拉到 `16384`，观察动态激活显存如何反超静态显存成为 OOM 主凶。',
    ],
    verifyTip: '70B 仅静态状态就需要 1120 GB（必须跨至少 16 张 80 GB 卡切分），64×H100 训 1T Token 理论需约 16 天。',
  },

  '6.2#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '用纯 Python 位运算模拟 BF16（7-bit 尾数）的 Round-to-Nearest-Even 舍入，直观复现连续 1000 步累加 `-1e-4` 梯度时“纯 BF16 权重纹丝不动（Swamping 学废）”vs“FP32 Master Weights 精准收敛到 0.9000”的戏剧性对比。',
    requirements: 'Python 3.8+ 标准库（仅用 `struct`），无需 GPU 或 PyTorch。',
    steps: [
      '点击「复制代码」，保存为 `bf16_swamping_demo.py`。',
      '在终端执行 `uv run python bf16_swamping_demo.py`。',
      '试着把 `step_update` 从 `-1e-4` 逐步调大到 `-4e-3`，亲自找出 BF16 在 1.0 附近刚好不被吞噬的 ULP/2 临界更新步长。',
    ],
    verifyTip: '输出对比极为直观：理论目标 0.900000，纯 BF16 原地更新死锁在 1.000000，FP32 Master Weights 精准收敛至 0.900000。',
  },

  '6.3#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '定量对比单卡 H100 上 8B 模型一步训练在无重计算、选择性重计算（+5%）、全量重计算（+33%）与 CPU Offload 走 PCIe Gen5 的时间开销，揭示为何 Offload 必须配合大梯度累积摊薄搬运成本。',
    requirements: 'Python 3.8+ 标准库，无需显卡。',
    steps: [
      '点击「复制代码」，保存为 `recompute_vs_offload_math.py`。',
      '在终端执行 `uv run python recompute_vs_offload_math.py`。',
      '把 `pcie_bw_gbs = 45.0` 改成常见 PCIe Gen4 的 `22.0` GB/s，感受老一代主板做 CPU Offload 的巨大传输瓶颈。',
    ],
    verifyTip: '基准单步计算约 196.6 ms，而 CPU Offload 仅 PCIe 搬运就高达 711.1 ms（比整步计算还慢 3.6 倍！）。',
  },

  '6.4#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '验证传统 DDP 与 ZeRO-1 / ZeRO-2 / ZeRO-3 (FSDP) 在 8 卡与 64 卡训练 70B 模型时的单卡静态显存公式（16P vs 4+12/N vs 2+14/N vs 16/N）与每步通信量，并自动判定 80 GB H100 是否会 OOM。',
    requirements: 'Python 3.8+ 标准库，零依赖直接运行。',
    steps: [
      '点击「复制代码」，保存为 `zero_fsdp_memory_comm_math.py`。',
      '在终端执行 `uv run python zero_fsdp_memory_comm_math.py`。',
      '在底部新增 `report_zero(16)` 或 `report_zero(32)`，快速定位 70B 模型开启 ZeRO-3 后单卡静态显存掉进安全水位（<60 GB）的最小卡数。',
    ],
    verifyTip: '8 卡机上连 ZeRO-3 单卡静态显存也要 140 GB（OOM），升到 64 卡后 ZeRO-3 仅占 17.5 GB/卡，留下充裕空间给激活值。',
  },

  '7.1#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '以 70B 模型 TP=8（80 层、每层 2 次 AllReduce）为例，精确对比机内 NVLink 4/5、主板 PCIe Gen5 与跨机 400G IB NDR 的单次与整网通信总延迟，量化展示“绝不跨出 NVLink 域做 TP”的物理铁律。',
    requirements: 'Python 3.8+ 标准库，无需集群即可算出延迟悬崖。',
    steps: [
      '点击「复制代码」，保存为 `interconnect_bw_cliff.py`。',
      '在终端执行 `uv run python interconnect_bw_cliff.py`。',
      '把 `tokens = 2048` 改成 `1`（Decode Batch=1），观察小张量下启动延迟 `alpha_us` 如何主导跨机 TP 的通信损耗。',
    ],
    verifyTip: 'Prefill 2048 Tokens 时，NVLink 4.0 总通信仅 ~25 ms，跨出节点走 400G IB 则暴涨至 ~209 ms（恶化近 9 倍）。',
  },

  '7.2#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '实现 NCCL 经典 α–β 集合通信解析模型，对比 Ring 与 Double-Binary-Tree 算法在 8 卡 vs 1024 卡、1 MB 小包 vs 256 MB 大张量下的总耗时与 BusBW，直观看到 NCCL 为什么会根据卡数与包长自动切换算法。',
    requirements: 'Python 3.8+ 标准库（仅用 `math`），任意电脑运行。',
    steps: [
      '点击「复制代码」，保存为 `nccl_alpha_beta_cost.py`。',
      '在终端执行 `uv run python nccl_alpha_beta_cost.py`。',
      '把循环中的 `s_mb` 扩展为 `(0.1, 1.0, 16.0, 64.0, 256.0)`，找出 1024 卡下 Ring 反超 Tree 的精确消息体积拐点。',
    ],
    verifyTip: '在 N=1024 传 1 MB 小张量时 Ring 耗时 6.19 ms，Tree 仅 0.11 ms（快 55 倍）；但传 256 MB 大张量时 Ring 凭借更优带宽系数反超。',
  },

  '7.3#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '对 1024 卡 5D 并行配置（TP=8, CP=2, PP=4, DP=16）执行 World Size 乘积一致性断言，并对比不同 Micro-batch 数 `m` 下经典 1F1B 与 Interleaved 1F1B（v=4 虚拟段）的流水线气泡浪费率。',
    requirements: 'Python 3.8+ 标准库，无需多卡环境。',
    steps: [
      '点击「复制代码」，保存为 `pipeline_bubble_and_5d.py`。',
      '在终端执行 `uv run python pipeline_bubble_and_5d.py`。',
      '试着修改 `pp = 8`、`dp = 8` 模拟更深的流水线切分，观察需要把 `m` 拉到多大才能把气泡压到 5% 以内。',
    ],
    verifyTip: 'm=4 时传统 1F1B 气泡高达 42.9%（近半算力干等），拉到 m=32 并配合 v=4 Interleaved 后气泡压低至 2.3%。',
  },

  '7.4#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '定量模拟计算与通信重叠（Overlap）中的隐藏陷阱——NCCL SM 抢占税（Contention Tax）：对比无重叠串行、粗放重叠（NCCL 抢 32 个 SM）与 SM 隔离调优（限 12 SM + IBGDA）的真实端到端耗时。',
    requirements: 'Python 3.8+ 标准库，零依赖运行。',
    steps: [
      '点击「复制代码」，保存为 `overlap_efficiency_calc.py`。',
      '在终端执行 `uv run python overlap_efficiency_calc.py`。',
      '尝试修改 `nccl_sms_bad` 为 `16`、`48`、`64`，观察通信即使表面被计算完全遮住，SM 争抢依然会悄悄偷走多少毫秒算力。',
    ],
    verifyTip: '虽然通信 4 ms 完全藏在 10 ms 计算下，但粗放抢占 32 SM 仍使耗时涨到 10.97 ms（多丢 0.97 ms），SM 隔离可夺回约一半损耗。',
  },

  '7.5#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      'Principal 级万卡集群可靠性精算器：基于 16,384 卡（2,048 节点）规模算出集群平均故障间隔 MTBF（仅 3.5 小时！），并用 Young-Daly 公式对比传统同步写盘+人工恢复 vs 异步快照+热备自愈的最终有效训练时间比（ETTR）。',
    requirements: 'Python 3.8+ 标准库（仅用 `math`），任意电脑运行。',
    steps: [
      '点击「复制代码」，保存为 `cluster_mtbf_ettr_calc.py`。',
      '在终端执行 `uv run python cluster_mtbf_ettr_calc.py`。',
      '把 `nodes = 2048` 翻倍到 `12500`（十万卡集群），亲自感受为何没有秒级异步 Checkpoint 和自动热备，超大规模集群几乎无法推进训练。',
    ],
    verifyTip: '16K 集群每 3.52 小时就坏一次：传统运维 ETTR 仅 ~73%（近三成算力蒸发），现代异步自愈方案可把 ETTR 拉升到 ~97% 以上。',
  },

  '8.1#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '标准性能体检计算器：一站式核算 8×H100 训练 70B 模型的真实 MFU（Model FLOPs Utilization），以及 4×H100 跑 70B FP8 Decode 的显存带宽利用率 MBU 与满足 SLO 的有效 Goodput。',
    requirements: 'Python 3.8+ 标准库，零依赖运行。',
    steps: [
      '点击「复制代码」，保存为 `metrics_mfu_mbu_calc.py`。',
      '在终端执行 `uv run python metrics_mfu_mbu_calc.py`。',
      '把脚本中的 `achieved_tps` 和 `measured_tpot_ms` 替换成你自己压测或训练日志里的真实数字，即可立刻算出你项目的 MFU 与 MBU。',
    ],
    verifyTip: '默认示例算出训练 MFU 约 13.8%（明显偏低，说明有严重瓶颈需排查），Decode MBU 约 74.5%（属于优秀水准）。',
  },

  '8.2#1': {
    envTag: 'Linux / WSL2 + NVIDIA GPU',
    envTone: 'warn',
    purpose:
      '大厂一线性能剖析三板斧命令集：① `nsys` 配合 `cudaProfilerApi` 只抓取 Warmup 后的 2–3 步稳态时间轴；② `ncu` 跳过预热精准点射单个热点 Kernel 做微架构剖析；③ `py-spy` 零侵入抓取运行中 vLLM 进程的 Python/C++ 火焰图。',
    requirements:
      '需 Linux 或 WSL2 + NVIDIA GPU 环境；`nsys`/`ncu` 来自 NVIDIA CUDA Toolkit（或单独安装 Nsight CLI，容器中跑 `ncu` 需宿主机放行 GPU Performance Counters 权限）；`py-spy` 用 `pip install py-spy` 安装。',
    steps: [
      '不要整段一键运行！按你要查的瓶颈选其中 1 条命令执行，并将 `train_or_infer.py` / `kernel_bench.py` / `<VLLM_ENGINE_PID>` 替换为真实脚本或进程号。',
      '用第 1 条 `nsys` 前，在你的 Python 代码目标循环前后插入 `torch.cuda.cudart().cudaProfilerStart()` 与 `cudaProfilerStop()`，运行完把生成的 `llm_step_trace.nsys-rep` 下载到本地用 Nsight Systems GUI 打开。',
      '用第 2 条 `ncu` 时可先用 `--kernel-name regex:"gemm|flash"` 缩小范围，否则全抓所有算子会非常慢；生成的 `hot_kernel_report.ncu-rep` 用 Nsight Compute GUI 打开看 Roofline 与 Stall 原因。',
      '用第 3 条 `py-spy` 时先执行 `pgrep -f vllm` 找到引擎 PID 替换 `<VLLM_ENGINE_PID>`，15 秒后直接用浏览器打开 `cpu_flame.svg`。',
    ],
    verifyTip: '如果 `nsys --version` 正常返回版本号，说明抓包 CLI 已装好；遇到 `ncu` 报权限不足 `ERR_NVGPUCTRPERM`，说明云容器未开放硬件计数器权限。',
  },

  '8.3#1': {
    envTag: 'Linux / WSL2 + NVIDIA GPU',
    envTone: 'warn',
    purpose:
      '生产故障排障环境变量军火库：一键启用 PyTorch 可扩展显存段治理变长碎片、开启 NCCL Flight Recorder 死锁黑匣子自动转储、检测代码隐式 CPU-GPU 同步以及定位异步 CUDA 越界报错精确行号。',
    requirements: '需 Linux / WSL2 + PyTorch 2.2+ + NVIDIA GPU（第 2 段 NCCL 黑匣子适用于多卡分布式训练/推理环境）。',
    steps: [
      '按故障类型复制对应 `export` 命令，在启动训练/推理进程的**同一个终端**中先执行，再启动你的 Python / vLLM 程序。',
      '遇到“明明剩余显存够却 OOM”：先执行第 1 行 `export PYTORCH_CUDA_ALLOC_CONF="expandable_segments:True"` 再重启任务（立省 10%–20% 碎片显存，几乎零开销，可长期开启）。',
      '遇到多卡卡死挂起：执行第 2 段的 6 行 `export`，任务超时后立刻去 `/tmp/nccl_trace_rank_*` 查看哪张卡停在哪个集合通信算子上。',
      '排查隐式同步或 `Illegal Memory Access` 时再临时启用第 3/4 项；**定位完毕务必关闭**，否则会严重拖慢线上吞吐！',
    ],
    verifyTip: '排查完异步报错后，记得在终端执行 `unset CUDA_LAUNCH_BLOCKING` 恢复异步发射，避免性能暴跌。',
  },

  '8.4#1': {
    envTag: 'PyTorch + NVIDIA GPU',
    envTone: 'accent',
    purpose:
      '教科书级 GPU 微基准测试模板：完整包含 Warmup 预热、64 MB 缓冲区强制冲刷 L2 Cache（防止热缓存虚高）、`torch.cuda.Event` 硬件精准打点与 P50/P95/P99 分位统计，实测 4096×4096 BF16 GEMM 真实 Dense 算力。',
    requirements:
      '需要 NVIDIA GPU + CUDA 版 `torch` + `numpy`（仅占 ~300 MB 显存，Windows 本机 RTX 4060 可直接运行！不支持 BF16 的 T4/V100 请把 `torch.bfloat16` 改为 `torch.float16`）。',
    steps: [
      '确保环境已装 CUDA 版 `torch` 与 `numpy`（0.1 节已验过即可）。',
      '点击「复制代码」，保存为 `cuda_event_benchmark.py`。',
      '在终端执行 `uv run python cuda_event_benchmark.py`，等待 2–3 秒查看本机实测 P50/P99 耗时与真实 Dense TFLOPS。',
      '你还可以把 `bench_kernel_ms(...)` 函数直接复用到自己的算子实验中，把 `flush_l2=True` 改成 `False` 对比 L2 缓存对小算子测速的干扰有多大。',
    ],
    verifyTip: '在笔记本 RTX 4060 上约可跑出数十 TFLOPS、单次 4096 方阵乘仅约 3–6 ms；H100 上则逼近 700–850 TFLOPS。',
  },

  '8.5#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '算力经济学精算脚本：把 8×H100 整机采购 CapEx、3 年 PUE 电费与机柜运维 OpEx 折算为全口径时租（$/hr），再对比系统调优前后（1000 vs 4000 tok/s）在 55% 昼夜平均利用率下的每百万输出 Token 成本。',
    requirements: 'Python 3.8+ 标准库，无需显卡或外部依赖。',
    steps: [
      '点击「复制代码」，保存为 `tco_token_economics.py`。',
      '在终端执行 `uv run python tco_token_economics.py`。',
      '试着把 `avg_util = 0.55` 降成 `0.25`（未做潮汐削峰填谷），或修改 `server_and_net_capex` 为租云单价，直观感受吞吐优化与利用率对单 Token 成本的双重杠杆。',
    ],
    verifyTip: '8×H100 节点 3 年全口径时租约 $15.6/hr，系统吞吐优化 4 倍后，每百万输出 Token 成本直接大降 75%。',
  },

  '8.6#1': {
    envTag: '多卡集群 / 硬件运维工具',
    envTone: 'd3',
    purpose:
      'Principal 级硬件听诊器四连击：① `dcgmi` 采集真实 SMACT/TENSO/DRAMA 硬件计数器戳穿伪 100% 占用；② 查热节流/功耗降频与 PCIe 拓扑；③ `nccl-tests` 体检 8 卡 NVLink 裸带宽；④ `ib_write_bw` 双端实测跨机 GPUDirect RDMA 带宽。',
    requirements:
      '仅第 2 段 `nvidia-smi` 可在单卡 Linux / WSL2 / Windows 上运行；第 1 段需安装 NVIDIA DCGM（数据中心卡如 A100/H100/L40S）；第 3 段需 8 卡机并编译 `NVIDIA/nccl-tests`；第 4 段需两台配 InfiniBand/RoCE 网卡的 Linux 节点与 `perftest`。',
    steps: [
      '不要整段执行！单卡机可先在终端运行第 2 段两行命令（Windows PowerShell 把 `grep -A 12` 换成 `Select-String "Throttle" -Context 0,12`）查显卡是否降频。',
      '在数据中心多卡 Linux 节点上，执行第 1 行 `dcgmi dmon ...`（按 `Ctrl+C` 退出），重点盯 `TENSO`（Tensor Core 活跃度）和 `DRAMA`（HBM 带宽活跃度）。',
      '多卡集群上线验收前，进入编译好的 `nccl-tests` 目录执行第 3 行，核对 `avg busbw` 是否接近标称值（H100 NVLink 约 ~380 GB/s）。',
      '跨机验 RDMA 时，在节点 A 去掉注释执行 `Server` 命令，再在节点 B 把 `<SERVER_IP>` 替换为节点 A 内网 IP 执行 `Client` 命令。',
    ],
    verifyTip: '第 2 段若 `SW Thermal Slowdown` 或 `HW Power Brake` 显示 `Active`，说明机房散热或供电触发降频，调软件无济于事。',
  },

  '8.7#1': {
    envTag: 'Linux / WSL2 + NVIDIA GPU',
    envTone: 'warn',
    purpose:
      '生产级服务压测与容器排障三连命令：① 用 `vllm bench serve --request-rate` 做正确的开环泊松到达率压测；② 针对无 Python 报错直接重启（Exit 137）查 K8s Pod 与内核 OOM Killer；③ 查 Linux cgroup CFS CPU 限流并锁死 `OMP_NUM_THREADS`。',
    requirements:
      '第 1 段需在已启动 `vllm serve` 的 Linux / WSL2 + NVIDIA GPU 环境中运行；第 2 段需 Kubernetes 集群（`kubectl`）或宿主机 root 权限（`dmesg`）；第 3 段可在任意 Linux 容器（cgroup v2）中运行。',
    steps: [
      '跑第 1 段开环压测前，先在另一个终端用 `vllm serve Qwen/Qwen2.5-7B-Instruct` 启动本地 8000 端口服务，再粘贴执行并观察 TTFT / TPOT P99 是否在固定 8 req/s 下发生队列雪崩。',
      '线上容器无故退出码 137 时，把 `<pod-name>` 替换为故障 Pod 名称运行第 2 段，确认是否被宿主机内存 OOMKilled。',
      '若容器内 Python 推理抖动大，执行第 3 段 `cat /sys/fs/cgroup/cpu.stat`：若 `nr_throttled` 持续飙升，在启动脚本前加上 `export OMP_NUM_THREADS=<容器核数>`。',
    ],
    verifyTip: '与闭环压测（只看 `--max-concurrency`）不同，开环 `--request-rate` 能真实暴露高负载下的排队延迟爆炸。',
  },

  '8.8#1': {
    envTag: 'PyTorch + NVIDIA GPU（本机 8GB N卡直跑）',
    envTone: 'accent',
    purpose:
      '零下载跑通一个结构完整的 6 层 Qwen 风格小模型（GQA + RMSNorm + SwiGLU）端到端 Profiling 实验：同场对比 Prefill（Compute-Bound）、正常 Decode（Memory-Bound）与故意注入 `.item()` 同步气泡三种工况，自动打印瓶颈定性、Top-6 耗时算子并导出两份 Perfetto Trace。',
    requirements:
      '仅需 NVIDIA GPU（≥2 GB 显存即可，Windows 本机 RTX 4060 或 Colab T4 均可直接运行，脚本会自动兼容 BF16/FP16）+ 已安装 CUDA 版 `torch`，无需下载大模型权重。',
    steps: [
      '点击「复制代码」，在实验目录（如 `D:\\silicon-lab`）保存为 `profile_mini_llm_e2e.py`。',
      '在终端执行 `uv run python profile_mini_llm_e2e.py`（约 3–5 秒完成全部 3 组对照并打印 Top-6 算子表）。',
      '当前目录会生成 `trace_decode_healthy.json` 与 `trace_decode_sync_bug.json`；浏览器打开 `https://ui.perfetto.dev`，分别拖入两份 JSON，对比底部 GPU CUDA Stream 轨道上的白色同步空隙！',
      '进阶：在 Linux / WSL2 上可用 `nsys profile --trace=cuda,nvtx,osrt -o mini_llm python profile_mini_llm_e2e.py` 导出 `.nsys-rep` 深入剖析。',
    ],
    verifyTip: '对比三行输出：Prefill 实效算力远高于 Decode，Decode 权重带宽逼近显卡带宽但算力极低（Memory-Bound），而注入 `.item()` 后 Wall/GPU 耗时明显飙升。',
  },

  '9.1#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '对 Hopper H100 单 SM 的 FP8 GEMM 分块（128×256×64）精算 WGMMA 计算耗时（~280 ns）与裸 HBM TMA 搬运耗时（~968 ns），定量证明为何单靠 HBM 喂不饱 FP8 算力，必须引入 Cluster TMA Multicast 多播与多级环形缓冲才能完全隐藏访存。',
    requirements: 'Python 3.8+ 标准库，零依赖，任意电脑直接运行。',
    steps: [
      '点击「复制代码」，保存为 `hopper_pipeline_math.py`。',
      '在终端执行 `uv run python hopper_pipeline_math.py`。',
      '试着把 `effective_bw_mult = 4.0` 调小为 `2.0` 或把 `bytes_per_elem` 改成 `2`（BF16），观察计算与搬运谁先盖住谁。',
    ],
    verifyTip: '输出显示裸 HBM 搬运需 968 ns 远大于 WGMMA 280 ns；开启 4× 多播/L2 复用后压低到 242 ns < 280 ns，搬运被 100% 隐藏！',
  },

  '9.2#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '手算对比 Llama-3-70B GQA-8 与 DeepSeek-V3 MLA（权重吸收后）在 Batch=1 Decode 阶段的注意力算术强度，解释为何普通 GQA 仅 8 FLOPs/B 死卡带宽，而 MLA 吸收后一举拉高到 241.8 FLOPs/B 逼近 H100 算力脊点。',
    requirements: 'Python 3.8+ 标准库，零依赖运行。',
    steps: [
      '点击「复制代码」，保存为 `flashmla_arithmetic_intensity.py`。',
      '在终端执行 `uv run python flashmla_arithmetic_intensity.py`。',
      '试着把 `bytes_bf16 = 2` 改成 `1`（FP8 MLA），看看算术强度如何进一步翻倍跨过 480 FLOPs/B。',
    ],
    verifyTip: '两条输出对比极强：GQA-8 仅 8.0 FLOPs/Byte（Tensor Core 97% 闲置），MLA 吸收后高达 241.8 FLOPs/Byte（单请求即可吃满算力）。',
  },

  '9.3#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '为分布式 KV Cache 缓存池（Dynamo / llm-d / Mooncake）做核心架构生死线测算：对比 32K 共享前缀在 4×H100 本地重算 Prefill（~2.52 秒）vs 通过 10GbE / 200GbE RoCE / 400G IB RDMA 跨机拉取 KV 的耗时胜负。',
    requirements: 'Python 3.8+ 标准库，任意设备 1 秒出结论。',
    steps: [
      '点击「复制代码」，保存为 `kv_transfer_vs_recompute.py`。',
      '在终端执行 `uv run python kv_transfer_vs_recompute.py`。',
      '把 `prefix_len = 32768` 分别改成 `4096`（短前缀）与 `131072`（超长前缀），观察网络传输与本地重算的胜负临界长度。',
    ],
    verifyTip: '普通 10GbE 拉 10 GB KV 需要 9091 ms（比本地重算慢 3.6 倍，直接判负）；400G IB 拉 FP8 KV 仅需 111 ms，大胜 22 倍！',
  },

  '9.4#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '针对 Coding Agent 典型“算 2 秒、等外部单测/编译工具暂停 20 秒”的潮汐特征，定量对比 KV 死占 HBM vs 暂停期间异步卸载到 1 TB Host DRAM 的单卡并发 Agent 上限差距与 PCIe 回迁延迟。',
    requirements: 'Python 3.8+ 标准库，无需显卡。',
    steps: [
      '点击「复制代码」，保存为 `agent_kv_offload_math.py`。',
      '在终端执行 `uv run python agent_kv_offload_math.py`。',
      '修改 `tool_pause_sec` 为 `5.0` 或 `60.0`（对应快工具调用 vs 慢 CI 构建），计算不同 Agent 业务形态下卸载 DRAM 的并发放大倍数。',
    ],
    verifyTip: '死占 HBM 最多装 15 个会话且 GPU 仅 9.1% 时间在干活；异步卸载 DRAM 后单卡并发暴涨至 131 个，PCIe5 回迁仅 128 ms。',
  },

  '9.5#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '横向对比 Apple M3 Ultra（512 GB 统一内存）、双卡 RTX 5090 与单卡 H200 SXM 跑 70B Q4（~38 GB）的 Batch=1 吐字上限、能否单机装下 671B-Q4 以及各自最合理的工程落点。',
    requirements: 'Python 3.8+ 标准库，任意电脑 1 秒跑完。',
    steps: [
      '点击「复制代码」，保存为 `edge_vs_cloud_math.py`。',
      '在终端执行 `uv run python edge_vs_cloud_math.py`。',
      '可在 `platforms` 中新增自己的设备（如 `("RTX 4060 Laptop 8GB", 256.0, 8, 1200)` 并将 `weight_gb` 改为 `4.5` 测 7B Q4），直观对比端云定位。',
    ],
    verifyTip: 'M3 Ultra 虽单人仅 ~15.5 tok/s，但 512 GB 统一内存可单机装下 671B-Q4；云端 H200 则是 90+ tok/s 且面向高并发生产。',
  },

  '9.6#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      'Principal 工程师评审推理优化论文的 5 项硬核一票否决打分器（强基线 / 高并发收益 / 前缀缓存与 CUDA Graph 兼容 / 黄金集 KL 精度 / 总成本降幅 ≥15%），防止团队把“只测 B=1 的纸面 SOTA”搬进生产背维护债。',
    requirements: 'Python 3.8+ 标准库，零依赖运行。',
    steps: [
      '点击「复制代码」，保存为 `paper_eval_checklist.py`。',
      '在终端执行 `uv run python paper_eval_checklist.py`。',
      '以后读到新推理论文或厂商宣发，在底部加一行 `evaluate_inference_paper(...)` 填入 5 项真实核查结果，立刻得到立项建议。',
    ],
    verifyTip: '默认演示 2 篇论文：只测 B=1 的激进驱逐论文得 0/5 被归档，FlashInfer+FP8 KV+前缀路由组合得 5/5 批准进主干。',
  },

  '9.7#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      'Principal 级推理正确性双演示：① 用 FP32 精确复现 `(2^24 + 1) - 2^24 = 0.0` 而 `2^24 + (1 - 2^24) = 1.0` 的浮点非结合律（解释为何 Split-K 改变归约顺序会改变输出）；② 计算 Teacher-Forcing KL 散度门禁，揪出 Top-1 没变却分布已崩的暗病内核。',
    requirements: 'Python 3.8+ 标准库（`math`, `struct`），无需 GPU 即可体验数值门禁原理。',
    steps: [
      '点击「复制代码」，保存为 `determinism_kl_gate.py`。',
      '在终端执行 `uv run python determinism_kl_gate.py`。',
      '尝试微调 `buggy_kernel` 的第 2 项 logit 从 `3.40` 改为 `4.80`，观察 KL 散度如何敏感地捕捉到肉眼和 Top-1 准确率都漏掉的数值漂移。',
    ],
    verifyTip: '健康 FP8 即使 Top-1/Top-2 翻转，KL 散度仍仅约 `0.0001`（PASS）；暗病内核 Top-1 看似不变，KL 却暴涨超 1000 倍直接触发 FAIL！',
  },

  '9.8#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '端到端 Principal 舰队容量与多区容灾精算器：从 10,000 并发活跃用户出发，自动推演峰值 RPS、输出 Token 吞吐、70% 水位与 3 区活 2 区（N+1 跨区容灾）所需 H200 副本数、8 卡节点数、月度账单与每百万输出 Token 裸成本。',
    requirements: 'Python 3.8+ 标准库（仅用 `math`），任意电脑运行。',
    steps: [
      '点击「复制代码」，保存为 `principal_fleet_sizing.py`。',
      '在终端执行 `uv run python principal_fleet_sizing.py`。',
      '修改 `concurrent_users`、`avg_out_tokens`、`out_tps_per_replica` 或 `regions` 来模拟你自己的业务峰值，一键生成架构评审用的机器采购与预算清单。',
    ],
    verifyTip: '10,000 并发用户（500 req/s, 150K tok/s）在 3 区活 2 区容灾下需 87 副本（174 张 H200 / 22 台 8 卡机），月账单约 $38.1 万。',
  },
};
