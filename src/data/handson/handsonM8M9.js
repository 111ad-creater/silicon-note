export const HANDSON_M8_M9 = {
  '8.1': [
    {
      type: 'heading',
      text: '本课必背手写语法：TTFT / TPOT / ITL / P99 与 MFU/MBU 指标计算代码',
    },
    {
      type: 'table',
      headers: ['必须会手写的性能指标公式 / API', '工程含义', '避坑要点'],
      rows: [
        ['p99 = sorted(vals)[min(len(vals)-1, int(0.99 * len(vals)))]  # 或 np.percentile(vals, 99)', '计算尾延迟 P50 / P95 / P99，绝不能只报均值（Mean）掩盖长尾卡顿', '汇报压测结果必须同时给 P50 + P99 以及对应并发 QPS 与输入输出长度分布'],
        ['mfu = achieved_tflops / hw_peak_tflops\nmbu = achieved_bw_gbs / hw_peak_bw_gbs', '判断硬件利用率：Prefill/训练盯 MFU（算力墙），Decode 盯 MBU（带宽墙）', 'Decode 阶段 MFU 只有 1%–5% 是完全正常的，此时用 MBU（如是否打到 70% HBM 带宽）衡量才专业'],
        ['goodput_rps = sum(1 for r in reqs if r.ttft <= sla_ttft and r.tpot <= sla_tpot) / duration_s', '有效吞吐（Goodput）：只统计同时满足 TTFT 与 TPOT SLA 达标的请求', '总吞吐虽高但 40% 请求超时违约，在生产环境属于不可用'],
      ],
    },
    {
      type: 'code',
      title: '可运行手写模板：TTFT / TPOT / P99 / Goodput 一体化压测统计器',
      filename: 'sla_metrics_aggregator.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: '本地纯 Python 标准库（直接运行）',
        envTone: 'ok',
        purpose: '手写一个零依赖的压测指标聚合器，把原始请求日志变成专业的 P50/P95/P99 TTFT、TPOT、总吞吐与 SLA Goodput 报告。',
        requirements: 'Python 3.10+（仅用标准库）。',
        steps: [
          '保存为 `sla_metrics_aggregator.py` 并运行。',
          '观察均值（mean）如何掩盖 P99 尾延迟，以及 Goodput 如何真实反映达标吞吐。',
        ],
        verifyTip: '脚本会清晰输出模拟 200 条请求的 P50/P99 TTFT、TPOT 与 Goodput 达标率。',
      },
      code: `import random, statistics
from dataclasses import dataclass

@dataclass(slots=True)
class ReqMetric:
    ttft_ms: float
    tpot_ms: float
    out_tokens: int

def pct(vals: list[float], p: float) -> float:
    s = sorted(vals)
    idx = min(len(s) - 1, max(0, int(len(s) * p / 100.0)))
    return s[idx]

random.seed(42)
# 模拟 200 条请求（含 5% 长尾卡顿）
metrics = [
    ReqMetric(
        ttft_ms=random.gauss(180, 25) + (450 if i % 20 == 0 else 0),
        tpot_ms=random.gauss(22, 3) + (35 if i % 25 == 0 else 0),
        out_tokens=128,
    )
    for i in range(200)
]
window_sec = 20.0
ttfts = [m.ttft_ms for m in metrics]
tpots = [m.tpot_ms for m in metrics]
good = [m for m in metrics if m.ttft_ms <= 500.0 and m.tpot_ms <= 40.0]

print(f"TTFT (ms) : mean={statistics.mean(ttfts):.1f} | P50={pct(ttfts,50):.1f} | P95={pct(ttfts,95):.1f} | P99={pct(ttfts,99):.1f}")
print(f"TPOT (ms) : mean={statistics.mean(tpots):.1f} | P50={pct(tpots,50):.1f} | P95={pct(tpots,95):.1f} | P99={pct(tpots,99):.1f}")
print(f"总吞吐    : {sum(m.out_tokens for m in metrics)/window_sec:.1f} tok/s | 达标 Goodput = {len(good)/window_sec:.2f} req/s ({len(good)/len(metrics)*100:.1f}%)")`,
    },
  ],

  '8.2': [
    {
      type: 'heading',
      text: '本课必背手写语法：nsys / ncu / NVTX 精准打点三件套',
    },
    {
      type: 'table',
      headers: ['必须会手写的 Profiling 语法 / 命令', '工程作用', '避坑要点'],
      rows: [
        ['torch.cuda.nvtx.range_push("decode_step") ... torch.cuda.nvtx.range_pop()', '在代码中插入自定义彩色时间区间标签，打开 Nsight Systems 时 1 秒对齐代码行与 GPU Kernel', '配合 nsys --capture-range=nvtx --nvtx-capture="decode_step" 实现只录热点区间、跳过几十秒模型加载'],
        ['nsys profile -t cuda,nvtx,osrt -o report --force-overwrite=true python infer.py', '抓取系统级 CPU/GPU/CUDA API/OS 线程全链路时间线，专抓 Host 气泡、同步等待与通信空闲', 'nsys 看宏观时间线与空隙，开销极低（<5%）；不要指望用 nsys 看单个 Kernel 内部指令效率'],
        ['ncu --set full --kernel-name regex:swiglu -c 1 -o kernel_rpt python infer.py', 'Nsight Compute 单核显微剖析：直接画出该 Kernel 的硬件 Roofline、SM 占用率与 L2/HBM 带宽达成率', 'ncu 会把核函数重放几十遍，必须用 -k/--kernel-name 与 -c 1 精准点射单个核，否则跑一整天！'],
      ],
    },
  ],

  '8.3': [
    {
      type: 'heading',
      text: '本课必背手写语法：显存快照、隐式同步报警与 OOM 破案一行流',
    },
    {
      type: 'table',
      headers: ['必须会手写的排障语法 / 环境变量', '专治哪类故障', '避坑要点'],
      rows: [
        ['torch.cuda.set_sync_debug_mode("warn")  # 或 "error"', 'PyTorch 自动报警器：一旦代码里触发 .item()/print(gpu_tensor)/nonzero 等隐式同步立刻打堆栈！', '查 Decode GPU 莫名其妙满屏气泡时，加上这 1 行能 10 秒揪出藏在第三方库里的隐式同步'],
        ['torch.cuda.memory._record_memory_history()\ntorch.cuda.memory._dump_snapshot("mem.pickle")', '录制每一块显存的分配/释放调用栈，拖进 pytorch.org/memory_viz 直观看到显存泄漏阶梯', '比靠猜哪行泄漏快 100 倍，专治“跑几百步后慢慢 OOM”的顽疾'],
        ['export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True', '启用虚拟显存可扩展段，大幅降低变长序列反复分配释放导致的显存碎片 OOM', '遇到“Tried to allocate 200 MiB, 8 GiB reserved but unallocated”碎片报错时第一反应开此项'],
      ],
    },
  ],

  '8.4': [
    {
      type: 'heading',
      text: '本课必背手写语法：科学微基准（清空 L2 Cache + 锁频 + 统计学置信区间）',
    },
    {
      type: 'table',
      headers: ['必须会手写的基准测试语法 / 命令', '工程作用', '避坑要点'],
      rows: [
        ['l2_flush = torch.empty(int(64e6 // 4), dtype=torch.int32, device="cuda")\nl2_flush.zero_()', '每次测速迭代前冲刷清空 GPU L2 Cache（64MB 覆盖 H100 50MB L2），测出冷数据真实 HBM 耗时', '不冲 L2 直接循环测小张量，测出来的是 L2 缓存带宽（虚高 2–4 倍）'],
        ['sudo nvidia-smi -pm 1 && sudo nvidia-smi -lgc 1500,1500', '开启持久化模式并锁死 GPU 核心频率，消除动态睿频/温升导致的对照实验方差', '做 A/B 算子优化对照实验时，没锁频测出的 ±5% 差异可能全是温度波动'],
        ['triton.testing.do_bench(fn, warmup=25, rep=100, quantiles=[0.2, 0.5, 0.8])', 'OpenAI Triton 官方自带微基准器：自动 Warmup、自动清 L2、自动返回中位数与分位区间', '只要装了 triton，强烈优先调用 do_bench 替代手写简易计时循环'],
      ],
    },
  ],

  '8.5': [
    {
      type: 'heading',
      text: '本课必背手写语法：算力经济学 TCO 与百万 Token 成本精算公式',
    },
    {
      type: 'table',
      headers: ['必须会手写的成本精算公式', '商业决策用途', '避坑要点'],
      rows: [
        ['gpu_hour_cost = (capex / (years * 8760) + power_kw * elec_price * pue) / avg_util', '算清自建机房单卡真实小时全口径成本（含折旧、电费、PUE 1.3 与机房平均利用率）', '别只按满载 100% 算！线上潮汐流量通常平均利用率只有 35%–55%，成本直接翻倍'],
        ['cost_per_1m_tok = (gpu_hour_cost / 3600) / goodput_tok_s * 1e6', '把系统吞吐翻译成老板和财务听得懂的「每百万输出 Token 美元/人民币成本」', '对比自研芯片/NPU vs H100 时，必须把算子适配人力与量化掉点后的有效吞吐算进分母'],
      ],
    },
  ],

  '8.6': [
    {
      type: 'heading',
      text: '本课必背手写语法：DCGM 硬件计数、nccl-tests 与 RDMA 带宽体检命令',
    },
    {
      type: 'table',
      headers: ['必须会手写的集群验收命令', '验证维度', '避坑要点'],
      rows: [
        ['dcgmi dmon -e 1002,1003,1004,1005 -d 1000', '每秒输出 GPU 真实 SM Active(1002)、SM Occupancy(1003)、Tensor Core Active(1004) 与 DRAM Active(1005)', 'nvidia-smi 的 GPU-Util 只是“过去1秒有没有内核在跑”，看真算力/真带宽利用率必须看 DCGM 1004/1005！'],
        ['./build/all_reduce_perf -b 8M -e 1G -f 2 -g 8', 'nccl-tests 实测 8 卡 AllReduce 算法带宽（algbw）与硬件总线带宽（busbw）', 'H100 NVLink 机内 busbw 应达 ~350–400 GB/s；若低于 200 GB/s 说明拓扑或驱动配置异常'],
        ['ib_write_bw -d mlx5_0 --report_gbits', '双机端到端实测 InfiniBand / RoCE RDMA 单口真实线速（400Gb 应跑出 ~380 Gbps）', '把网络层问题与上层 NCCL/PyTorch 问题解耦排查的第一道防线'],
      ],
    },
  ],

  '8.7': [
    {
      type: 'heading',
      text: '本课必背手写语法：6 类 OOM 极速归因与容器内存上限核验命令',
    },
    {
      type: 'table',
      headers: ['必须会手写的容器 / OOM 诊断命令', '抓哪类隐藏陷阱', '避坑要点'],
      rows: [
        ['cat /sys/fs/cgroup/memory.max && cat /sys/fs/cgroup/memory.current', '在 Docker/K8s 容器内查真正生效的宿主机内存硬上限与当前水位（cgroup v2）', 'free -h 在很多容器里看到的是宿主机总内存，导致你误以为还有 500GB 结果瞬间 Exit 137 被杀'],
        ['cat /sys/fs/cgroup/memory.events | grep oom', '精确确认当前容器是否触发过 cgroup 内存超限被 OOM Killer 干掉', '与 GPU CUDA OOM（Python 抛 OutOfMemoryError）截然不同：Host OOM 进程直接消失返回 137'],
        ['python -X faulthandler infer.py', '强制在 C/C++ 段错误（Segfault / Exit 139）瞬间打印崩溃时的 Python 调用栈', '排查自定义 CUDA/C++ 扩展或 NCCL 底层崩溃时的救命开关'],
      ],
    },
  ],

  '8.8': [
    {
      type: 'heading',
      text: '三、三大芯片/系统 Profiling 工具链必背手写参数对照表（nsys / ncu / msProf / PyTorch Profiler）',
    },
    {
      type: 'table',
      headers: ['工具与必背启动命令', '第一眼必须盯紧的 3 个核心指标', '适用阶段与避坑'],
      rows: [
        [
          'PyTorch Profiler:\nwith torch.profiler.profile(activities=[CPU, CUDA], schedule=schedule(1,2,3)) as p:\n  ...; p.export_chrome_trace("t.json")',
          '1. Self CUDA % Top-10（小算子是否挤爆时间）\n2. Perfetto GPU 轨空白气泡长度\n3. CPU 轨 cudaStreamSynchronize 阻塞块',
          '本地单机/Windows/Linux 零门槛第一步；记得在循环末尾调 p.step()',
        ],
        [
          'NVIDIA Nsight Systems (nsys):\nnsys profile -t cuda,nvtx,osrt --cuda-memory-usage=true -o rpt python run.py',
          '1. CUDA HW 轨 Kernel 密度与气泡\n2. NCCL AllReduce 通信轨是否与计算轨重叠\n3. Host 侧 Python/C++ 线程发射是否卡顿',
          '系统级全局侦察首选；大程序务必配 --capture-range=nvtx 避免导出几个 GB 的超大报告',
        ],
        [
          'NVIDIA Nsight Compute (ncu):\nncu --set full --kernel-name regex:fused_swiglu -c 1 -o k_rpt python run.py',
          '1. Speed Of Light: Memory Throughput % vs Compute %\n2. Roofline 点位落在斜坡还是屋顶\n3. Warp Stall Reasons（卡在 Long Scoreboard 访存还是 Barrier 同步）',
          '只针对已经锁定为瓶颈的单个自定义 Kernel 做显微手术，绝不跑整网几千个核',
        ],
        [
          '华为昇腾 msProf / torch_npu.profiler:\nmsprof --output=./prof --application="python infer.py"\n或 torch_npu.profiler.profile(profiler_level=Level1, aic_metrics=PipeUtilization)',
          '1. AI Core Cube 利用率 vs Vector 利用率\n2. MTE2(搬入)/MTE3(搬出) 搬运流水是否盖住计算\n3. Task Wait / Host 下发瓶颈（ACL 调度气泡）',
          '昇腾 NPU 上优先打开 PipeUtilization 看 Cube/Vector/MTE 三条硬件流水线失衡点',
        ],
      ],
    },
    {
      type: 'code',
      title: '四合一实战剧本：从 PyTorch Profiler → nsys → ncu → 昇腾 msProf 的完整 CLI 命令手册',
      filename: 'profile_toolchain_playbook.sh',
      language: 'bash',
      defaultExpanded: false,
      guide: {
        envTag: 'Linux GPU / 昇腾 NPU 实战命令手册（按硬件环境分段执行）',
        envTone: 'accent',
        purpose: '把 8.8 课端到端 Profiling 的 4 套真实工业命令汇总成可直接粘贴修改的命令行剧本，覆盖 NVIDIA 与昇腾双生态。',
        requirements: 'NVIDIA 节点需安装 Nsight Systems (`nsys`) 与 Nsight Compute (`ncu`)；昇腾节点需安装 CANN (`msprof`)。',
        steps: [
          '第 1 步先用 PyTorch Profiler（`profile_mini_llm_e2e.py`）在本机产出 `trace_*.json` 并用 Perfetto 打开。',
          '第 2 步在 Linux GPU 上用 `nsys profile` 抓全链路时间线并导出 CSV/SQLite 统计。',
          '第 3 步锁定最慢的单核后用 `ncu --set full -k regex:... -c 1` 拆解硬件 Roofline 与 Warp Stall。',
        ],
        verifyTip: '每一段命令都给出了最小可控采集范围（跳过冷启动、单核点射），避免新手一上来把磁盘录满或卡死进程。',
      },
      code: `#!/usr/bin/env bash
# 四合一 Profiling 命令手册（按需复制到对应硬件终端执行）

# ===== 1. NVIDIA Nsight Systems: 抓全链路时间线 + 导出 Top Kernel 统计 =====
nsys profile \\
  -t cuda,nvtx,osrt,cudnn,cublas \\
  --sample=none \\
  --force-overwrite=true \\
  -o mini_llm_nsys \\
  python profile_mini_llm_e2e.py

# 终端直接看 nsys 汇总的 GPU 核函数耗时 Top 榜（无需打开 GUI）
nsys stats --report cuda_gpu_kern_sum mini_llm_nsys.nsys-rep | head -n 25

# ===== 2. NVIDIA Nsight Compute: 对准单个目标核函数做 Roofline 显微解剖 =====
# -k 正则精准匹配核名，-s 跳过前 5 次 warmup，-c 1 只采 1 次发射
ncu \\
  --set full \\
  --kernel-name regex:swiglu \\
  -s 5 -c 1 \\
  --force-overwrite \\
  -o swiglu_ncu \\
  python triton_fused_swiglu_layernorm.py

# ===== 3. 华为昇腾 msProf: 采集 Da Vinci Cube/Vector/MTE 流水线利用率 =====
msprof \\
  --output=./ascend_prof \\
  --aic-metrics=PipeUtilization \\
  --task-time=on \\
  --application="python infer_npu.py"

# ===== 4. 查看 Perfetto 可视化时间线 =====
# 浏览器打开 https://ui.perfetto.dev 拖入 trace_decode_healthy.json 或 ascend_prof/*/timeline/*.json`,
    },
  ],

  '9.1': [
    {
      type: 'heading',
      text: '本课必背手写语法：Hopper/Blackwell TMA、WGMMA 与 CuTe 核心原语速读表',
    },
    {
      type: 'table',
      headers: ['必须能读懂/手写的现代 Kernel 原语', '硬件微架构作用', '阅读 CUTLASS / FlashAttention-3 源码提示'],
      rows: [
        ['cp.async.bulk.tensor.2d.shared::cluster.global.mbarrier::complete_tx::bytes', 'Hopper TMA 硬件张量搬运引擎：1 个线程发 1 条指令即可异步搬整块 2D Tile 进 SMEM，彻底解放寄存器', 'CuTe 中封装为 cute::copy(tma_load.with(mbar), gmem_tile, smem_tile)'],
        ['wgmma.mma_async.sync.aligned.m64n64k16.f32.bf16.bf16', 'Warp Group (128 线程) 异步矩阵乘指令，直接从 Shared Memory 读矩阵 B 喂 Tensor Core', '写完 wgmma 必须配 wgmma.commit_group + wgmma.wait_group<N> 保证流水线结果就绪'],
        ['if (warp_group_idx == 0) { /* Producer: 只发 TMA 搬数 */ } else { /* Consumer: 只算 WGMMA */ }', 'Warp Specialization 架构核心代码范式：生产者降寄存器配额（setmaxnreg.dec），消费者升寄存器配额（setmaxnreg.inc）', '这是 FlashAttention-3 / DeepGEMM 把 H100 利用率推上 75%–85% 的杀手锏'],
      ],
    },
  ],

  '9.2': [
    {
      type: 'heading',
      text: '本课必背手写语法：FlashAttention / FlashInfer 生产级注意力调用接口',
    },
    {
      type: 'table',
      headers: ['必须会手写的注意力内核 API', '工程作用', '避坑要点'],
      rows: [
        ['from flash_attn import flash_attn_varlen_func\nout = flash_attn_varlen_func(q, k, v, cu_seqlens_q, cu_seqlens_k, max_q, max_k, causal=True)', 'Ragged/变长零 Padding 批量注意力（Continuous Batching 标配），把多条不同长度序列首尾拼成 1 维连续张量', '绝不用传统的 [B, max_len, H, D] 补零 Padding，长短句混批会浪费 70%+ 算力'],
        ['wrapper = flashinfer.BatchDecodeWithPagedKVCacheWrapper(workspace_buf, "NHD")\nwrapper.plan(indptr, indices, last_page_len, n_qo_heads, n_kv_heads, head_dim, page_size)\nout = wrapper.run(q, paged_kv_cache)', 'FlashInfer 统一排班两段式接口：先 CPU plan() 规划 Split-KV 负载切分，再 GPU run() 零气泡执行', '支持 CUDA Graph 录制（初始化时传 use_cuda_graph=True 并提供固定缓冲）'],
      ],
    },
    {
      type: 'code',
      title: '标准手写模板：变长序列打包（cu_seqlens）构造法（FlashAttention / vLLM 通用输入格式）',
      filename: 'varlen_cu_seqlens_handwrite.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: '本地 Python + PyTorch（CPU / GPU 均可直接运行）',
        envTone: 'ok',
        purpose: '读懂并手写 FlashAttention / vLLM / SGLang 最核心的 Ragged Tensor 变长无填充打包格式（`cu_seqlens` 前缀和数组），告别浪费算力的 Zero Padding。',
        requirements: 'Python + PyTorch。',
        steps: [
          '保存为 `varlen_cu_seqlens_handwrite.py` 并运行。',
          '观察 3 条长度悬殊的序列（5、120、9）如何免 Padding 拼成连续 134 Token，并由 `cu_seqlens` O(1) 定位起止边界。',
        ],
        verifyTip: '你会直观算出 Zero Padding 方案浪费了 `360 vs 134`（超 62% 算力浪费），彻底理解为什么现代引擎全用 `cu_seqlens`。',
      },
      code: `import torch

seq_lens = [5, 120, 9]
hidden = 64

# 1. 传统 Padding 方式：[B, max_len, H] -> 3 * 120 = 360 个槽位，62.8% 是浪费的 0！
padded_tokens = len(seq_lens) * max(seq_lens)

# 2. FlashAttention / vLLM 变长连续打包（Ragged Tensor）：零 Padding！
packed_seqs = [torch.randn(L, hidden) for L in seq_lens]
packed_x = torch.cat(packed_seqs, dim=0)  # shape = [134, 64]

# 必背公式：构造 int32 前缀和边界数组 cu_seqlens = [0, 5, 125, 134]
lens_t = torch.tensor(seq_lens, dtype=torch.int32)
cu_seqlens = torch.zeros(len(seq_lens) + 1, dtype=torch.int32)
cu_seqlens[1:] = torch.cumsum(lens_t, dim=0)

print(f"传统 Padding 槽位={padded_tokens} vs 变长打包={packed_x.shape[0]} (省 {(1 - packed_x.shape[0]/padded_tokens)*100:.1f}% 无效计算)")
print("cu_seqlens =", cu_seqlens.tolist(), "| max_seqlen =", int(lens_t.max()))
for i in range(len(seq_lens)):
    s, e = cu_seqlens[i].item(), cu_seqlens[i + 1].item()
    print(f"  请求 {i}: packed_x[{s}:{e}] -> shape={tuple(packed_x[s:e].shape)}")`,
    },
  ],

  '9.3': [
    {
      type: 'heading',
      text: '本课必背手写语法：分布式 KV 缓存（LMCache / Mooncake）与前缀感知路由配置',
    },
    {
      type: 'table',
      headers: ['必须会手写的分布式 KV / 路由语法', '工程作用', '避坑要点'],
      rows: [
        ['export LMCACHE_CHUNK_SIZE=256\nexport LMCACHE_LOCAL_CPU=True\nexport LMCACHE_MAX_LOCAL_CPU_SIZE=64.0', '给 vLLM 挂载 64GB 主机内存作为 L2 级分布式 KV 缓存，跨请求复用长文档前缀', 'Chunk Size 必须与底层 PagedAttention block_size 对齐（整数倍），避免切块边界错位'],
        ['hash_key = hashlib.blake2b(token_bytes[:prefix_len], digest_size=8).hexdigest()', '网关层用极速非加密哈希计算前 K 个 Token 指纹，实现前缀亲和路由（Prefix-Aware Routing）', '必须叠加有界负载（Bounded-Load）：当目标副本队列长度 > 1.5× 均值时自动溢出到次优副本防热点雪崩'],
      ],
    },
  ],

  '9.4': [
    {
      type: 'heading',
      text: '本课必背手写语法：异步 RL Rollout 引擎（vLLM AsyncLLMEngine）与权重热更新',
    },
    {
      type: 'table',
      headers: ['必须会手写的 Agent / RL Rollout 语法', '工程作用', '避坑要点'],
      rows: [
        ['engine = AsyncLLMEngine.from_engine_args(args)\nasync for out in engine.generate(prompt, sampling_params, request_id): ...', '异步流式驱动引擎同时跑数千条 GRPO/PPO Rollout 采样轨迹，与工具调用协程无缝协作', '长尾极慢轨迹会拖死同步 Barrier，必须设 max_tokens 上限或采用异步 Off-Policy Rollout 池'],
        ['engine.sleep(level=1)  # 卸载权重到 CPU 内存\nengine.wake_up()       # 训练步完秒级恢复显存', 'vLLM Sleep Mode：同一批 GPU 在 RLHF 训练（FSDP）与推理（Rollout）间免重启秒切显存', '比杀进程重新加载百 GB 权重快 10–30 倍；唤醒后通过 NCCL 广播把新权重增量刷进推理引擎'],
      ],
    },
  ],

  '9.5': [
    {
      type: 'heading',
      text: '本课必背手写语法：端侧统一内存实跑命令（llama.cpp / Apple MLX）',
    },
    {
      type: 'table',
      headers: ['必须会手写的端侧命令 / API', '工程作用', '避坑要点'],
      rows: [
        ['llama-bench -m model-q4_k_m.gguf -p 512,2048 -n 128 -ngl 99', '端侧标准基准器：同时测出 pp512/pp2048（Prefill）与 tg128（Decode）真实 tok/s', '对比不同量化档位（Q4_K_M / Q6_K / Q8_0）在内存带宽与精度之间的最优甜点'],
        ['python -m mlx_lm.generate --model mlx-community/Qwen2.5-7B-Instruct-4bit --prompt "解释统一内存"', 'Apple Silicon 统一内存（Unified Memory）零拷贝 Metal 加速推理命令', 'Mac 上 CPU 与 GPU 共享同一块高带宽 LPDDR5X，不需要 H2D PCIe 拷贝'],
      ],
    },
    {
      type: 'code',
      title: '端侧实战命令模板：一键对比 GGUF Q4 vs Q8 端侧带宽速度与显存占用',
      filename: 'edge_llama_bench.sh',
      language: 'bash',
      defaultExpanded: false,
      guide: {
        envTag: '本地笔记本 / Mac / 边缘开发板（安装 llama.cpp 后运行）',
        envTone: 'ok',
        purpose: '提供端侧推理工程师日常最常用的 `llama-bench` 与 `llama-server` 两条核心命令模板，科学测出端侧 Prefill/Decode 速度与内存开销。',
        requirements: '已安装 `llama.cpp`（macOS `brew install llama.cpp`，Windows/Linux 下载预编译 Release）。',
        steps: [
          '准备任意本地 `.gguf` 模型文件并替换脚本中的 `MODEL_GGUF` 路径。',
          '先跑 `llama-bench` 记录 `pp512`（算力）与 `tg128`（带宽），再启动 `llama-server` 提供本地 OpenAI API。',
        ],
        verifyTip: '你会直观看到 `tg128 (tok/s) × 模型体积(GB)` 几乎精确等于你电脑的内存实测带宽（GB/s）。',
      },
      code: `#!/usr/bin/env bash
set -euo pipefail

MODEL_GGUF="\${1:-./qwen2.5-7b-instruct-q4_k_m.gguf}"

echo "=== 1. 端侧标准压测：pp512(Prefill) 与 tg128(Decode) ==="
llama-bench -m "\$MODEL_GGUF" -p 512 -n 128 -ngl 99 -fa 1

echo "=== 2. 启动端侧 OpenAI 兼容服务（开启 FlashAttention + KV 量化）==="
# 取消下行注释即可在 8080 端口常驻提供本地推理 API：
# llama-server -m "\$MODEL_GGUF" -ngl 99 -c 8192 -fa --cache-type-k q8_0 --cache-type-v q8_0 --port 8080`,
    },
  ],

  '9.6': [
    {
      type: 'heading',
      text: '本课必背手写语法：读完顶会论文后 5 分钟落地复现的核查脚手架',
    },
    {
      type: 'table',
      headers: ['复现论文必查的 4 项代码/命令核验', '防止被论文精挑实验误导', '避坑要点'],
      rows: [
        ['git log -n 5 && pip freeze | grep -E "torch|triton|flash|vllm"', '复现实验前先锁死并记录精确软件栈版本，避免环境差异造成 20% 性能假象', '很多论文对比的 Baseline 是 2 年前未开 FlashAttention/CUDA Graph 的老版本'],
        ['torch.cuda.max_memory_allocated() + torch.cuda.Event 端到端实测', '同时量取显存峰值、端到端 TTFT/TPOT 与精度指标（GSM8K/MMLU），缺一不可', '只看单算子加速比不看端到端占比（Amdahl 定律），极易在占比仅 3% 的算子上白忙活'],
      ],
    },
  ],

  '9.7': [
    {
      type: 'heading',
      text: '本课必背手写语法：PyTorch 严格确定性开关与跨精度数值逐层对比脚本',
    },
    {
      type: 'table',
      headers: ['必须会手写的确定性与精度验证语法', '工程作用', '避坑要点'],
      rows: [
        ['export CUBLAS_WORKSPACE_CONFIG=:4096:8\ntorch.use_deterministic_algorithms(True)', '强制 cuBLAS 与 PyTorch 算子关闭非确定性原子归约，确保同输入同 Batch 比特级可复现', '开启后部分 GEMM 会慢 5%–15%，主要用于 CI 回归门禁与定位隐蔽精度 Bug'],
        ['cos = F.cosine_similarity(a.float().flatten(), b.float().flatten(), dim=0)\nsnr_db = 10 * torch.log10(a.float().pow(2).sum() / (a.float() - b.float()).pow(2).sum().clamp(min=1e-12))', 'Principal 级跨精度（FP32 vs BF16/FP8/NPU）数值验真双标尺：余弦相似度 + 信噪比 SNR(dB)', '不要只看 max_abs_diff！单个离群值可能让 max_diff 很大但 SNR > 35dB 完全无损；一般要求 cos >= 0.999、SNR >= 25–30 dB'],
      ],
    },
    {
      type: 'code',
      title: '可运行手写模板：跨精度 / 跨芯片数值验真工具（余弦相似度 + SNR + Top-1 Token 一致率）',
      filename: 'numerical_parity_gate.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: '本地 Python + PyTorch（CPU / GPU 均可直接运行）',
        envTone: 'ok',
        purpose: '手写一套可直接放进模型量化或异构芯片迁移 CI 门禁的数值验真函数，一次性检查余弦相似度、SNR(dB)、最大绝对误差与最终 Logits Top-1 预测是否翻转。',
        requirements: 'Python + PyTorch。',
        steps: [
          '保存为 `numerical_parity_gate.py` 并运行。',
          '对比健康 BF16 偏差与「权重少乘一次 Scale」异常偏差在 SNR 与 Top-1 一致率上的显著差别。',
        ],
        verifyTip: '健康 BF16 通常达到 `cos > 0.9999, SNR > 45 dB, Top-1 match = 100%`，而隐蔽量化 Bug 会立刻在 SNR 跌破 20 dB 时现原形。',
      },
      code: `import torch
import torch.nn.functional as F

def check_parity(name: str, ref: torch.Tensor, test: torch.Tensor):
    r, t = ref.float(), test.float()
    diff = r - t
    cos = F.cosine_similarity(r.flatten(), t.flatten(), dim=0).item()
    snr = 10.0 * torch.log10(r.pow(2).sum() / diff.pow(2).sum().clamp(min=1e-12)).item()
    max_err = diff.abs().max().item()
    top1_match = (r.argmax(dim=-1) == t.argmax(dim=-1)).float().mean().item() * 100.0
    status = "PASS" if (cos >= 0.999 and snr >= 25.0 and top1_match >= 98.0) else "FAIL"
    print(f"[{status}] {name:16s} | cos={cos:.6f} | SNR={snr:5.1f} dB | max_err={max_err:.4f} | Top1一致={top1_match:5.1f}%")

torch.manual_seed(0)
ref_logits = torch.randn(64, 1000) * 3.0
bf16_logits = ref_logits.to(torch.bfloat16)
buggy_logits = ref_logits + torch.randn_like(ref_logits) * 0.8  # 模拟隐蔽量化/算子 Bug

check_parity("健康 BF16", ref_logits, bf16_logits)
check_parity("异常量化 Bug", ref_logits, buggy_logits)`,
    },
  ],

  '9.8': [
    {
      type: 'heading',
      text: '本课必背手写语法：线上多租户限流、熔断退避与 Prometheus 告警规则',
    },
    {
      type: 'table',
      headers: ['必须会手写的线上治理语法 / PromQL', '生产架构作用', '避坑要点'],
      rows: [
        ['histogram_quantile(0.99, sum(rate(vllm:time_to_first_token_seconds_bucket[5m])) by (le))', 'Prometheus PromQL 实时计算全集群最近 5 分钟 P99 TTFT，触发自动扩缩容或告警', '永远对 _bucket 做 rate() 再 sum by (le) 算全局分位数，不能直接对单副本 P99 求平均！'],
        ['vllm:num_requests_waiting > 32  # 或 kv_cache_usage_perc > 0.92', '推理网关触发背压早拒（返回 HTTP 429 + Retry-After）的黄金触发线', '宁可快速 429 拒绝 5% 溢出流量，也绝不让队列积压拖垮剩下 95% 用户的 P99 延迟'],
        ['asyncio.Semaphore(max_inflight) + tenacity 指数退避重试', '客户端防雪崩保护：限制单租户并发配额并在 429/503 时加随机抖动（Jitter）退避重试', '重试不加随机 Jitter 会制造“惊群效应”，把刚恢复的推理集群再次打挂'],
      ],
    },
  ],
};
