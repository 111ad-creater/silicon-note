// 10 组系统架构深度问答演练舱（Deep-Dive Q&A）

export const DEEP_DIVE_QA = [
  {
    id: 'qa-1-fake-util',
    topic: '假 100% GPU-Util 诊断',
    question: 'nvidia-smi 显示 GPU-Util 99%，为什么系统吞吐却极慢，如何三步定界？',
    mechanism:
      'GPU-Util 仅统计采样窗口内“至少有 1 个 CUDA Kernel 处于活跃”的时间比例，哪怕 99% 的 SM/Tensor Core 在等 HBM 搬运或单 Warp 跑零散小算子，它依然显示 99%。真正判断满载需三合一：看实时功耗是否逼近 TDP、用 dcgmi dmon 看 Tensor Core / DRAM Bandwidth 真实利用率、用 nsys 抓时间轴空白气泡。',
    followUps: [
      {
        q: '追问 1：如果功耗只有 TDP 的 35%，但显存带宽利用率（DRAM Active）已经 85%，瓶颈在哪？',
        a: '死硬的 Memory-Bound（典型于 Batch=1 Decode）。计算核心喂不饱，应通过增大 Batch、W4A16 量化或 GQA/MLA 减少单步搬运字节数。',
      },
      {
        q: '追问 2：如果功耗低、DRAM Active 也只有 15%，但 GPU-Util 还是 95%，又是什么病？',
        a: '大概率是大量极小算子（Kernel Launch Overhead）或细粒度访存未合并导致发射碎片化。应开启 CUDA Graph（图下沉）并用 Triton 做算子融合。',
      },
    ],
  },
  {
    id: 'qa-2-paged-attn',
    topic: 'PagedAttention 访存代价',
    question: 'vLLM PagedAttention 把显存碎片压到 4% 以下，它在硬件访存层面引入了什么代价？',
    mechanism:
      '由于逻辑连续的 KV Cache 被切散存放在物理非连续的显存 Block 中，Attention Kernel 无法再做简单的首地址连续偏移，必须先查 Block Table（页表寻址），再按物理块离散读取（Indirect / Gather Memory Access），并需要手写定制 PagedAttention CUDA/Triton Kernel 保证块内 128B 合并访存。',
    followUps: [
      {
        q: '追问 1：Block Size 设得太小（如 1）或太大（如 256）各有什么坏处？',
        a: '太小会导致 Block Table 体积暴涨、页表间接寻址开销飙升且破坏 GPU 128B 缓存行合并访存；太大则会重新退化出严重的内部尾部碎片（Internal Fragmentation）。工业界通常折中选择 16 或 32 Token。',
      },
      {
        q: '追问 2：多轮 Agent 场景下 PagedAttention 还会怎么继续演进？',
        a: '演进为 RadixAttention（基数树前缀共享）+ FP8 KV 量化 + 分级卸载（Mooncake/LMCache），跨请求复用公共前缀 Block 并卸载冷数据。',
      },
    ],
  },
  {
    id: 'qa-3-pd-boundary',
    topic: 'Prefill-Decode 冲突与 PD 边界税',
    question: '为什么 Prefill 和 Decode 混布会互相卡死？拆成 PD 分离后又引入了什么“边界税”？',
    mechanism:
      'Prefill 是高算术强度的 Compute-Bound，一条长文本会占满整卡算力数百毫秒，直接阻塞同一张卡上所有正在流畅吐字的 Decode 用户导致 TPOT 毛刺飙升。而拆分成独立 P 池与 D 池后，P 节点算好的海量 KV Cache 必须通过 RDMA/NVLink 跨机快递到 D 节点，带来额外网络传输延迟、双份显存缓冲与流量波动时的“算力搁浅（Stranded Capacity）”——即 Boundary Tax。',
    followUps: [
      {
        q: '追问 1：如果集群没有 InfiniBand，只有普通千兆/万兆以太网，适合硬上 PD 分离吗？',
        a: '不适合！网络带宽不够会导致 KV 传输耗时远超 Prefill 本身，边界税彻底吃掉收益；此时应先用同卡 Chunked Prefill 切碎长请求插空调度。',
      },
      {
        q: '追问 2：如何缓解 PD 分离下流量波峰波谷引发的“算力搁浅”？',
        a: '靠软件层动态弹性切换节点角色（如 Dynamo / Mooncake 的弹性池调度），并配合 MLA / FP8 KV 压缩跨机传输体积。',
      },
    ],
  },
  {
    id: 'qa-4-w4a16',
    topic: 'W4A16 量化提速物理原理',
    question: 'W4A16 推理时还要把 INT4 权重反量化回 FP16 再送进 Tensor Core，为什么反而快了近 3 倍？',
    mechanism:
      '在大模型 Batch=1 Decode 阶段，算术强度约 1 FLOP/Byte，远低于 H100 约 295 的硬件拐点，GPU 99% 的时间在等 HBM 搬运权重，算力严重过剩。W4A16 将从 HBM 搬到片上的权重体积直接压缩 4 倍，在寄存器内顺手用过剩算力执行几条位运算指令解压（Dequantize），虽然多做了一点计算，但把最致命的 HBM 搬运时间砍掉了 75%！',
    followUps: [
      {
        q: '追问 1：在什么情况下 W4A16 反而可能比 FP8 甚至 BF16 更慢？',
        a: '在超大 Batch 或长文本 Prefill 阶段（Compute-Bound）！此时 HBM 带宽不再是瓶颈，W4A16 无法使用原生低比特 Tensor Core，额外的寄存器反量化指令开销（Dequantization Overhead）反而会拖慢计算。',
      },
      {
        q: '追问 2：2026 年 Blackwell 的 MXFP4 / NVFP4 如何解决反量化开销？',
        a: '通过硬件原生微缩放（Microscaling）Tensor Core 直接吞吐 FP4 矩阵乘，每 16/32 个数配硬件缩放因子，彻底消灭软件反量化指令膨胀。',
      },
    ],
  },
  {
    id: 'qa-5-flashattn',
    topic: 'FlashAttention IO 感知机制',
    question: 'FlashAttention 计算量不仅没少反而略微变多，为什么在长序列下能快 2~4 倍且显存从 O(N²) 降到 O(N)？',
    mechanism:
      '标准 Attention 会将 N×N 的 S 和 P 矩阵完整写回慢速 HBM 再读出做 Softmax（大量 IO 浪费在 HBM 上）。FlashAttention 采用 IO-Aware Tiling（分块计算），把 Q/K/V 小块载入极高速的片上 SRAM，利用 Online Softmax 增量更新最大值与归一化分母，全程不把 N×N 中间矩阵落盘 HBM。',
    followUps: [
      {
        q: '追问 1：为什么 FlashAttention 反向传播时往往要重算（Recompute）前向注意力矩阵？',
        a: '为了不在前向阶段保存 O(N²) 的巨大激活值撑爆 HBM；重算虽然多了点 FLOPs，但省去了海量慢速 HBM 读写，总体时间反而大幅缩短。',
      },
      {
        q: '追问 2：进入 1M 上下文时代，FlashAttention 依然算得太慢怎么办？',
        a: '结合 Context Parallelism（多卡环形/Ulysses 切分序列）或块级原生稀疏注意力（NSA）/ 混合 Mamba 线性注意力削减计算量。',
      },
    ],
  },
  {
    id: 'qa-6-moe-alltoall',
    topic: 'MoE All-to-All 与通信隐藏',
    question: 'DeepSeek-V3 等超大规模 MoE 推理为何极度吃 NVLink / 机柜级域，以及 DualPipe 如何藏住通信？',
    mechanism:
      'MoE 每一层都需要 Router 把不同 Token 动态路由到分散在不同 GPU 上的专家，触发全局重排通信（All-to-All）。如果跨慢速以太网通信，每次路由都会卡死算力。通过 NVL72 机柜级超节点将 EP 域锁死在高速域内，再用 DualPipe / 双微批次重叠（Micro-Batch Overlap），让 Batch A 在网卡做 All-to-All  dispatch 时，GPU 正同步计算 Batch B 的矩阵乘。',
    followUps: [
      {
        q: '追问 1：如果某个“网红专家”突然被 80% 的 Token 同时选中，会发生什么？',
        a: '触发专家负载不均（Load Imbalance）与木桶效应：所有其他卡上的专家算完后只能干等这张热点卡慢慢算完，导致整集群同步卡顿；需靠动态冗余专家副本与辅助均衡损失缓解。',
      },
      {
        q: '追问 2：为什么 MoE 模型单用户本地部署性价比不如云端高并发？',
        a: '本地单用户仍需装下全量 671B 权重显存，但每步只激活极少算力；云端大并发能让每个专家都凑齐大 Batch，充分摊薄显存成本。',
      },
    ],
  },
  {
    id: 'qa-7-rl-rollout',
    topic: '2026 RL 后训练 Rollout 长尾瓶颈',
    question: '为什么在 GRPO / RLVR 等强化学习后训练中，70% 时间耗在 Rollout 推理生成且 GPU 利用率越往后越跌？',
    mechanism:
      'RL 后训练每步需要模型对同一批 Prompt 采样生成多条长思维链（Long CoT）。不同题目的思维链长度极度不均（300 字 vs 2 万字）。在同步批处理下，早早生成完短回答的槽位只能空转干等那条最长的长尾轨迹（Straggler Tail）跑完，随后再集中做梯度反传和推理引擎权重重载，产生巨大气泡。',
    followUps: [
      {
        q: '追问 1：工业界如何破局 Rollout 长尾木桶效应？',
        a: '采用异步解耦 Rollout 架构（如 verl / 异步队列池）：推理节点持续流式生成轨迹，写满就先送去算 Reward/梯度，不被单条超长序列拖死整组。',
      },
      {
        q: '追问 2：训练引擎更新权重后，怎么以最低延迟把新权重喂给推理引擎？',
        a: '通过共享显存零拷贝或 NCCL 分片极速广播（Colocated / RDMA Weight Sync），避免走磁盘 Checkpoint 落盘再加载。',
      },
    ],
  },
  {
    id: 'qa-8-numa-rdma',
    topic: 'NUMA 亲和性与 GPUDirect RDMA',
    question: '8 卡服务器里为什么 4~7 号卡延迟明显抖动，且多机通信为什么必须依赖 GPUDirect RDMA？',
    mechanism:
      '双路 CPU 服务器中，GPU 0~3 挂载在 CPU 0 的 PCIe 根下，GPU 4~7 挂载在 CPU 1 下。若主进程跑在 CPU 0 内存上却去喂 GPU 4~7，数据必须跨越 CPU 间互连总线（UPI/Infinity Fabric）绕路触发高延迟；用 numactl 就近绑核即可消除。而在多机跨节点通信时，传统 TCP 需要将数据从 GPU 拷到 CPU 内核再给网卡，GPUDirect RDMA 实现 Zero-Copy & Kernel-Bypass，网卡直接跨机读写远端 GPU 显存。',
    followUps: [
      {
        q: '追问 1：用什么命令 10 秒查出某张 GPU 归属哪个 NUMA 节点？',
        a: '执行 `nvidia-smi topo -m`，查看最右侧 `CPU Affinity` 和 `NUMA Affinity` 列即可一目了然。',
      },
      {
        q: '追问 2：多机训练突然变慢，怎么 30 秒分清是 RDMA 网线故障还是代码写慢了？',
        a: '先跑 `nccl-tests`（`all_reduce_perf`）和 `ib_write_bw` 测硬件裸带宽；裸带宽达标再查业务代码。',
      },
    ],
  },
  {
    id: 'qa-9-npu-fallback',
    topic: '自研 NPU 软件栈排障与竞品对标',
    question: '将开源大模型迁移到自研 NPU 后，矩阵算力账面持平但实测只有 GPU 的 1/4，从哪三层入手排查？',
    mechanism:
      '第一查 Operator Fallback（算子回退）：用 msProf/PyTorch Profiler 看是否夹杂 1~2 个不支持的新算子悄悄退回 CPU 计算并触发 PCIe 往返拷贝；第二查 Kernel Launch Overhead：是否未开启图下沉（Graph Capture）导致小算子驱动发射气泡巨大；第三查片上 SRAM 双缓冲（Double Buffering）是否生效，隐藏 DMA 权重搬运耗时。',
    followUps: [
      {
        q: '追问 1：发现 1 个冷门归一化算子触发了 CPU 回退，最快怎么补齐？',
        a: '优先用 TileLang / Triton NPU 后端手写几十行融合算子注册进运行时插件，或通过 ONNX/MLIR 图改写拆解为 NPU 原生支持的基础算子组合。',
      },
      {
        q: '追问 2：如何用一套公平的指标向老板汇报 NPU 与竞品 GPU 的对标结果？',
        a: '对齐同精度、同输入输出长度、同 SLO 红线（TPOT ≤ 50ms），同时汇报 Goodput 吞吐、MBU（带宽利用率）以及能效比（Tokens/J）与 TCO 成本。',
      },
    ],
  },
  {
    id: 'qa-10-dvfs-thermal',
    topic: '硅后 Bring-up 与 DVFS 热节流',
    question: '压测前两分钟速度完美，第 3 分钟起吞吐暴跌 30%，背后的功耗物理机制与排障步骤是什么？',
    mechanism:
      '芯片动态功耗遵循 $P = \\alpha C V^2 f$，同时静态漏电随结温升高呈指数暴涨。连续满载压测时热量在散热器上累积，一旦芯片结温撞破保护红线（如 85℃），硬件会强制激活 DVFS 热节流（Thermal Throttling）同时拉低工作电压 $V$ 和频率 $f$ 保命，导致算力与吞吐断崖下跌。',
    followUps: [
      {
        q: '追问 1：用哪条命令可以一秒抓现行确认是否触发了热节流？',
        a: '运行 `nvidia-smi -q -d PERFORMANCE`，查看 `Clocks Throttle Reasons` 下 `SW Thermal Slowdown` 或 `HW Thermal Slowdown` 是否为 `Active`。',
      },
      {
        q: '追问 2：在数据中心散热上限固定时，为什么降压 10% + 降频 10% 能大幅改善长期持续性能？',
        a: '因为动态功耗与电压成平方关系：$0.9^2 \\times 0.9 = 0.729$，总功耗直接下降约 27%，使芯片温度稳稳停在 85℃ 红线以下不再触发断崖降频。',
      },
    ],
  },
  {
    id: 'qa-11-chunked-vs-pd',
    topic: 'Chunked Prefill vs 物理 PD 分离',
    question: 'Chunked Prefill（分块预填充）已经能大幅削平 Decode 延迟毛刺，为什么超大规模集群还要折腾物理 PD 分离？',
    mechanism:
      'Chunked Prefill 在单卡/同池内用 `--max-num-batched-tokens` 切碎长 Prompt 并让 Decode 搭顺风车，零网络改造成本，适合中小集群。但它仍受限于同卡硬件配比（Prefill 需要高算力小 TP，Decode 需要大显存高带宽大 Batch），且每切一块都要多搬一遍模型权重。物理 PD 分离（xPyD）彻底解耦两池的芯片型号、TP 策略与扩缩容比例，但代价是必须支付跨机快递 KV 的网络“边界税”。',
    followUps: [
      {
        q: '追问 1：为什么不能把 Chunked Prefill 的 `--max-num-batched-tokens` 设得越小越好（比如 128）？',
        a: '设太小会把一个长 Prompt 切得过碎，导致每步都要把几十 GB 权重重新从 HBM 搬一遍，且总 Token 数跌破 Roofline 脊点，把算力密集的 Prefill 硬生生退化成带宽瓶颈，TTFT 暴涨。',
      },
      {
        q: '追问 2：什么硬件条件下，上物理 PD 分离反而得不偿失？',
        a: '当节点间只有普通万兆/25G 以太网、缺乏高速 IB/RoCE RDMA 或 NVLink 时，跨机传 KV 的边界税会超过 Prefill 本身耗时；此时老老实实开同卡 Chunked Prefill 性价比更高。',
      },
    ],
  },
  {
    id: 'qa-12-more-gpus-hurt',
    topic: '参数表陷阱与“加卡反而变慢”',
    question: '为什么看 GPU 参数表必须把宣传算力砍半？又在哪些场景下给推理服务加更多卡反而跑得更慢？',
    mechanism:
      '厂商宣传页常印开启 2:4 结构化稀疏后的峰值算力，而绝大多数开源 LLM 权重是稠密的，实际必须按 Dense TFLOPS 算账（再乘 0.65~0.75 真实效率）。至于“加卡反慢”，核心源于通信 α–β 开销与 Batch 稀释：TP 每层做 2 次同步 AllReduce，一旦跨出单机 8 卡 NVLink 跌落到慢 18 倍的跨机网卡，或模型本来很小（如 8B 切 TP=8）导致通信延迟反超访存耗时，性能就会不升反降。',
    followUps: [
      {
        q: '追问 1：GB200 NVL72 把 72 张卡连进一个机柜域，本质上改变了哪道物理边界？',
        a: '它把“机内超高速 NVLink → 跨机慢速网卡”那道 18 倍带宽断崖从第 8 张卡推远到了第 72 张卡，让超大规模 MoE 的专家并行（EP）与 All-to-All 通信全留在高速域内。',
      },
      {
        q: '追问 2：如果单卡 H100 能轻松装下 14B 模型且满足 SLO，扩到 4 卡该选 DP=4 还是 TP=4？',
        a: '优先选 DP=4（4 个独立单卡副本）！无跨卡通信税、无锁步木桶效应，高并发总吞吐与单位 Token 成本远优于 TP=4；除非业务极端苛求单用户超低毫秒级 TPOT。',
      },
    ],
  },
  {
    id: 'qa-13-openloop-exit137',
    topic: '开环压测防骗与 Exit Code 137',
    question: '为什么闭环压测测出来的 P99 延迟会骗人？容器里进程零报错退出且 Exit Code 137 又该怎么破案？',
    mechanism:
      '闭环压测（固定线程等返回再发下一条）存在统计学上的“协调遗漏（Coordinated Omission）”——服务器变慢时压测端也跟着干等，掩盖了真实泊松客流下的排队雪崩，必须换用固定到达率（`--request-rate`）的开环压测找 Goodput 拐点。而 `Exit Code 137 = 128 + 9 (SIGKILL)` 意味着主机 CPU 内存打穿了容器 cgroup 上限（Host OOM），Linux 内核直接秒杀进程，因此完全不会打印 Python Traceback。',
    followUps: [
      {
        q: '追问 1：为什么大模型网关不能像传统 Web 服务那样只按 RPM（每分钟请求数）限流？',
        a: '大模型不同请求的资源消耗可相差 600 倍以上（100 字闲聊 vs 64K 长文档），只卡 RPM 挡不住长上下文洪峰瞬间打爆 KV Cache；必须按加权 Token 与实时在途 KV Block 数限流。',
      },
      {
        q: '追问 2：容器内 GPU 功耗很低但 Python 调度奇慢，除了代码写烂还可能踩了什么 cgroup 坑？',
        a: '`os.cpu_count()` 在容器里返回宿主机物理核数（如 64 核），导致 OpenMP/PyTorch 狂开 64 线程撞穿容器 4 核配额触发严重的 CFS CPU Throttling，需检查 `cpu.stat` 并显式设 `OMP_NUM_THREADS`。',
      },
    ],
  },
  {
    id: 'qa-14-batch-invariance',
    topic: '推理非确定性与静默质量 Bug',
    question: '把 temperature 设为 0 后，为什么同一条 Prompt 在不同并发 Batch 下偶尔仍会吐出不同结果？如何区分正常浮点漂移与严重引擎 Bug？',
    mechanism:
      'IEEE 754 / BF16 浮点加法不满足结合律 `(a+b)+c ≠ a+(b+c)`。当 Batch Size 变化时，底层矩阵乘（GEMM）的分块归约顺序不同，引发微小 Logits 尾数抖动（非批不变性）；若 Top-1 与 Top-2 概率极接近，贪婪采样就会翻转。工程上不能靠“逐字 100% 相同”验收，而要走“同构阶梯”：用黄金样本集跑新旧引擎的逐 Token Logprob 与 KL 散度回归。',
    followUps: [
      {
        q: '追问 1：线上最常见、最隐蔽的“200 OK 但模型变傻”静默 Bug 是哪两类？',
        a: '一是升级框架或网关后 Chat Template 模板少换行/角色特殊 Token 拼接错位；二是量化校准/缩放因子或自定义融合算子（如 RoPE/RMSNorm）边界索引写错，表面不崩溃但 KL 散度飙升。',
      },
      {
        q: '追问 2：如果某个金融/审计场景硬性要求完全确定性复现，有哪些工程代价？',
        a: '需关闭非确定性归约算子或采用固定分块批不变 Kernel（Batch-Invariant Kernels），通常会牺牲 10%~25% 的矩阵乘吞吐效率。',
      },
    ],
  },
  {
    id: 'qa-15-tma-warp-spec',
    topic: 'Hopper/Blackwell 异步 Kernel 范式',
    question: '为什么到了 Hopper/Blackwell 时代，传统“全员搬砖 + `__syncthreads()`”的旧 CUDA 写法跑不满一半算力？TMA、Warp 特化与 TMEM 是如何协同破局的？',
    mechanism:
      '随着 Tensor Core 算力暴涨，让上百个线程各自算地址搬运并反复全块停机同步会造成严重指令与寄存器浪费。Hopper 引入硬件 **TMA**（单线程按 Tensor Map 异步搬 2D/3D 块）+ 共享内存 **`mbarrier`**（字节计数+相位翻转），再配合 **Warp 特化**（Producer Warp 专职搬运并把寄存器让给 Consumer Warpgroup 跑 `wgmma`），实现搬运与计算 100% 异步重叠；Blackwell 进一步在每 SM 独立划出 **256 KB TMEM** 专放 `tcgen05` 累加器，彻底根治通用寄存器溢出。',
    followUps: [
      {
        q: '追问 1：为什么 FlashAttention-4 在 Blackwell 上甚至要用软件多项式近似去算 Softmax `exp`？',
        a: '因为 `tcgen05` 让矩阵算力再次翻倍，而 SM 里算 `exp2` 的特殊函数单元（MUFU）吞吐几乎没涨，Softmax 反客为主成了新瓶颈；借空闲 FP32 FMA 管线跑多项式近似能有效分流 MUFU 拥堵。',
      },
      {
        q: '追问 2：工程团队日常优化算子，什么时候用 Triton/TileLang，什么时候才下潜 CuTe/CUTLASS？',
        a: '90% 的访存密集融合算子（RMSNorm/RoPE/Softmax）用 Triton 一天拿 90%+ 带宽足够；跨 NPU/需显式管共享内存用 TileLang；只有 `ncu` 证实占端到端耗时 >15% 的极限 GEMM/MLA 热点才值得投入 CuTe/CUTLASS。',
      },
    ],
  },
  {
    id: 'qa-16-prefix-routing-storm',
    topic: '万卡推理控制面与重算风暴',
    question: '千卡级推理集群为什么不能用传统 Round-Robin 负载均衡？一旦热点缓存节点突发宕机引发“重算风暴”，控制面该如何兜底？',
    mechanism:
      'LLM 推理节点在 HBM 里缓存了海量前缀 KV（Coding Agent 前缀命中率可达 96%），属于极度重状态服务。Round-Robin 会把多轮请求打散到不同节点令前缀命中归零；必须改用 **Prefix-Aware Routing** 联合前缀树索引与排队深度打分。而热点节点宕机时，上百个长上下文会话瞬间漂移会引爆 10~20 倍冷启动 Prefill 洪峰（重算风暴），需靠 **热点前缀双副本热备 + L4 独立 RDMA 分布式 KV 池（Dynamo/Mooncake+NIXL）+ 冷重算令牌桶限流** 三道防线兜底。',
    followUps: [
      {
        q: '追问 1：多租户平台共享前缀缓存时，必须堵死什么严重安全漏洞？',
        a: '定时侧信道攻击（Timing Side-Channel）：攻击者探测前缀 TTFT 是否骤降就能猜出其他租户的机密提示词。必须在链式块哈希中混入租户专属 `cache_salt` 强制物理逻辑隔离。',
      },
      {
        q: '追问 2：什么时候从远端 RDMA KV 池拉取反而不如本地直接重算 Prefill？',
        a: '当复用前缀太短或跨机网络太慢（如普通 10GbE），满足 `KV体积 ÷ 有效网络带宽 > 本地重算耗时` 时，拉取反而比本地重算更慢，网关应按长度阈值自动切换。',
      },
    ],
  },
  {
    id: 'qa-17-agent-rl-inversion',
    topic: 'Agent 320:1 倒挂与异步 RL 权重同步',
    question: 'Coding Agent 的 320:1 输入输出比倒挂 + 20 秒工具暂停，以及 RLHF/GRPO 的长尾 Rollout，分别要求推理系统做出哪些底层改造？',
    mechanism:
      'Coding Agent 每轮 91% 的墙钟时间在等待外部编译/测试工具，若死占 GPU HBM 会令并发暴跌；必须采用“酒店退房寄行李”式的 **异步 DRAM/SSD KV 卸载 + 延迟淘汰（Lazy Eviction，避开 50ms 快工具颠簸）**，并用 CPU 异步预计算 **FSM 语法位掩码（xgrammar）** 把 JSON/Tool Call 约束耗时压到 <50µs。而在 RL 后训练中，采用 **异步解耦 Rollout 池** 消除超长 CoT 尾延迟空等，并用 **NCCL/RDMA/CUDA IPC 在 1~3 秒内零落盘热更新权重**。',
    followUps: [
      {
        q: '追问 1：异步 RL Rollout 容忍 1~2 步旧权重（Off-Policy）会带来什么算法隐患？如何修正？',
        a: '会引入策略陈旧度（Staleness）导致梯度分布偏移甚至 Reward 崩溃；必须配合截断重要性采样（Truncated IS）权重修正与 KL 散度惩罚把策略拉回稳定区间。',
      },
      {
        q: '追问 2：如何利用同一套在线集群的夜间闲置算力大幅摊薄 RL Rollout 成本？',
        a: '通过混部潮汐调度将低优先级离线/RL Rollout 请求塞入在线引擎剩余的 Token Budget 与 KV 块，在线流量到达时毫秒级抢占让路，把 24 小时集群有效利用率从 30% 拉升至 75%+。',
      },
    ],
  },
  {
    id: 'qa-18-principal-build-vs-buy',
    topic: '首席架构师：端侧/多模态与自建经济账',
    question: '为什么视频生成模型（DiT）开 W4A16 量化反而可能变慢？面对“买商用 API vs 自建云集群 vs 端侧统一内存”，Principal 工程师如何用经济账拍板？',
    mechanism:
      'DiT 每步去噪都在处理海量时空 Patch，全程死硬的 **Compute-Bound**，开 W4A16 省不了主导算力耗时却徒增反量化指令开销，必须用原生算力翻倍的 **FP8 / NVFP4**。而在“自建 vs 买 API”决策上，核心看 **24 小时占用率 + 月消费规模 + 运维人力摊销**：日均占用率 < 25% 或月账单 < $15k 时，自建的闲置折旧与 24×7 人力远贵于商用 API；只有月消费跨过 $30k+、流量平稳（或有合规/私模刚需）才自建；而端侧大统一内存（如 512GB M3 Ultra）搭配稀疏 MoE（如 671B-Q4 仅激活 37B）则是个人离线与隐私场景的绝佳解。',
    followUps: [
      {
        q: '追问 1：为什么 512GB Mac Studio 跑 671B DeepSeek-Q4（MoE）单人速度反而快过跑 70B 稠密模型？',
        a: '端侧 Batch=1 速度取决于每步实际搬运字节数：70B 稠密 4-bit 每步搬 ~38 GB（~15.5 tok/s），而 671B MoE 每步仅激活 37B 参数（~20 GB），速度反超至 ~29.5 tok/s！',
      },
      {
        q: '追问 2：作为 Principal 工程师接手一个已有千卡推理舰队，哪三刀最能在一个季度内省下 40% 成本？',
        a: '第一刀：全线切 FP8 + Prefix-Aware Routing 压低单 Token 计算与重算成本；第二刀：用开环压测重算 Goodput 拐点并回收过保守的冗余水位；第三刀：夜间/波谷混部离线批处理与 RL 任务拉满 24h 占用率。',
      },
    ],
  },
];
