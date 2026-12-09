export const WALKTHROUGHS_PART3 = {
  '7.1#1': {
    steps: [
      { part: '① 计算 70B TP=8 每层 AllReduce 通信量', explain: '把激活张量大小代入 2*(N-1)/N 通信公式，算出每跑完 1 层 Attention+FFN 必须在卡间搬运多少 MB 数据。' },
      { part: '② 对比 NVLink vs 400G IB vs PCIe 耗时', explain: '把同一份通信量分别除以三种物理链路带宽，直观证明为什么张量并行（TP）绝不能跨机器走慢链路。' },
    ],
    terms: [
      { token: 'TP 不出机铁律', meaning: '张量并行每层同步两次极度敏感延迟，必须锁在同机 NVLink 内部' },
    ],
    watch: '上机看 PCIe 下的通信耗时比 NVLink 暴涨十几倍，直接解释“加卡为何变慢”。',
  },

  '7.2#1': {
    steps: [
      { part: '① 实现 NCCL α-β 延迟与带宽数学模型', explain: '用 固定延迟 α × 跳数 + 数据量 ÷ 带宽 β，分别建模 Ring AllReduce 与 Tree AllReduce。' },
      { part: '② 找到小包用 Tree、大包用 Ring 的拐点', explain: '小消息时 Ring 2(N-1) 跳延迟爆炸，Tree O(log N) 完胜；大消息时 Ring 带宽利用率逼近 100% 反超。' },
    ],
    terms: [
      { token: 'BusBW（总线带宽）', meaning: 'NCCL 把算法带宽乘以 2(N-1)/N 折算出的硬件真实有效吞吐，用来和网卡线速对标' },
    ],
    watch: '上机扫一遍消息体积从 64KB 到 1GB，盯紧 Tree 被 Ring 反超的临界字节数。',
  },

  '7.2#2': {
    steps: [
      { part: '① 初始化分布式进程组并兼容 GPU/CPU', explain: '按环境变量自动选 nccl（多卡）或 gloo（CPU 模拟），拿到当前 rank 与总卡数 world_size。' },
      { part: '② 一口气演示四大核心集合通信原语', explain: '依次手写 all_reduce（TP 汇总）、all_gather_into_tensor（FSDP 拼权重）、reduce_scatter_tensor（FSDP 切梯度）与 all_to_all_single（MoE 路由）。' },
      { part: '③ rank 0 汇总打印张量变化', explain: '通过具体数字（rank+1、arange+rank*10）让你一眼看懂每个原语输入和输出的精确数学关系。' },
    ],
    terms: [
      { token: 'AllReduce = ReduceScatter + AllGather', meaning: '分布式通信最核心恒等式，拆开做就是 ZeRO/FSDP 的本质' },
    ],
    watch: '在 iPad 上先对照每条注释心算 2 张卡的输出数组，再上机用 torchrun --nproc_per_node=2 核对答案。',
  },

  '7.3#1': {
    steps: [
      { part: '① 对比 1F1B 与 Interleaved 流水线气泡率', explain: '代入流水线级数 PP 与微批次数 M，用 (PP-1)/M 与 (PP-1)/(M*V) 算出虚拟阶段如何把气泡砍掉一半以上。' },
      { part: '② 校验 1024 卡 5D 并行拓扑乘积', explain: '核对 TP × PP × CP × DP == 总卡数，检查多维并行组合是否自洽无冗余。' },
    ],
    terms: [
      { token: 'Pipeline Bubble（流水线气泡）', meaning: '流水线头尾阶段部分卡干等上一级算完导致的硬件空转时间' },
    ],
    watch: '上机把微批次数 M 从 8 调到 64，看流水线气泡占比如何从 40%+ 压低到 10% 以内。',
  },

  '7.4#1': {
    steps: [
      { part: '① 建模通信与计算重叠（Overlap）收益', explain: '串行耗时是 T_comp + T_comm，理想重叠变成 max(T_comp, T_comm)，直接藏掉短的那一头。' },
      { part: '② 扣除 NCCL 抢占 SM 的竞争税（Contention Tax）', explain: '真实 GPU 上 NCCL 通信会占用若干个 SM 导致并行 GEMM 略微变慢，定量模拟净收益。' },
    ],
    terms: [
      { token: 'Contention Tax（SM 抢占税）', meaning: 'NCCL 通信内核会借用部分计算 SM，导致同时跑的矩阵乘掉速 5%~15%' },
    ],
    watch: '上机调节通信占比，体会为什么只有在计算和通信耗时接近时 Overlap 收益最大。',
  },

  '7.4#2': {
    steps: [
      { part: '① 创建双 CUDA Stream 与锁页主机内存', explain: '建 copy_stream（专管搬运）和 compute_stream（专管计算），并给 CPU 张量加 pin_memory=True 激活硬件异步 DMA。' },
      { part: '② 错拍流水线：搬下一块的同时算上一块', explain: '循环里 copy_stream 异步搬第 i 块，同时 compute_stream 立刻算第 i-1 块的矩阵乘，实现拷贝与计算真正并行。' },
      { part: '③ 加 record_stream 保命防显存踩踏', explain: '跨 Stream 共享张量必须调 gpu_x.record_stream(compute_stream)，告诉 PyTorch 缓存池“计算流还没用完别提前回收这块显存”。' },
    ],
    terms: [
      { token: 'pin_memory + non_blocking=True', meaning: '缺一不可的异步 DMA 搭档：普通分页内存传 non_blocking 也会退化为同步阻塞' },
      { token: 'record_stream()', meaning: 'PyTorch 多流编程最高频保命 API，漏写会导致隐蔽随机数据错乱' },
    ],
    watch: '上机在 RTX 4060 跑通，若有 WSL2/Linux 还可以套一层 nsys profile 亲眼在时间线上看到两条轨上下重叠。',
  },

  '7.5#1': {
    steps: [
      { part: '① 用失效率推算 16K 卡集群真实 MTBF', explain: '即便单卡一年只坏一次，乘以 16384 张卡后平均每隔不到半小时就有节点故障，打破“集群一直稳”的幻想。' },
      { part: '② 用 Young-Daly 公式算最优 Checkpoint 周期', explain: '在“存盘太勤浪费算力”和“存盘太疏故障回滚亏大”之间算出精确最优存盘分钟数与有效好算力 Goodput。' },
    ],
    terms: [
      { token: 'MTBF（平均无故障间隔）', meaning: '万卡集群规模越大 MTBF 越短，异步秒级存盘与自动隔离是生死线' },
    ],
    watch: '上机把存盘耗时从 10 分钟（同步写盘）改成 5 秒（异步内存存盘），看集群有效算力提升多少。',
  },

  '7.6#1': {
    steps: [
      { part: '① 实机读取本机 GPU 真实显存地图', explain: '调用 get_device_properties(0) 与 mem_get_info(0)，自动评估你这张卡能装下 8B 的哪种精度（BF16 / FP8 / INT4）。' },
      { part: '② 对比 NVLink vs PCIe 在 TP=1/2/4/8 下的单步耗时', explain: '把权重读取时间（随 TP 减少）与每层 2 次 AllReduce 通信时间（随 TP 增加）相加，暴露“PCIe 加卡反而变慢”的物理拐点。' },
    ],
    terms: [
      { token: 'torch.cuda.mem_get_info(0)', meaning: '向驱动查询当前卡真实剩余空闲字节与总显存字节' },
    ],
    watch: '上机在 RTX 4060 跑一遍，看本机 8GB 显存为何 8B-INT4 可轻松装下而 BF16 必 OOM，再看 PCIe TP 拐点。',
  },

  '8.1#1': {
    steps: [
      { part: '① 计算训练 MFU（硬件算力利用率）', explain: '用 6 * 参数量 * 吞吐 Token/s ÷ 显卡标称峰值 TFLOPS，得出真实算力有效占比。' },
      { part: '② 计算 Decode MBU（硬件显存带宽利用率）', explain: '用每步搬运的权重+KV 总字节 ÷ 单步延迟 ÷ 显卡 HBM 峰值带宽，掌握评估推理引擎优化成色的黄金指标。' },
    ],
    terms: [
      { token: 'MFU vs MBU', meaning: '训练/Prefill 看 MFU（算力墙），Decode 推理必须看 MBU（显存带宽墙）' },
    ],
    watch: '上机记住健康参考线：训练 MFU 40%–55% 算优秀，Decode MBU 65%–80% 算顶级优化。',
  },

  '8.1#2': {
    steps: [
      { part: '① 构造含 5% 长尾毛刺的 200 条请求样本', explain: '用高斯分布加周期性卡顿模拟真实线上流量（均值好看但 P99 刺眼）。' },
      { part: '② 手写分位数函数与 SLA Goodput 统计', explain: '同时算出 TTFT/TPOT 的 Mean、P50、P95、P99，并只把两条 SLA 同时达标的请求计入有效 Goodput。' },
    ],
    terms: [
      { token: 'Goodput（有效达标吞吐）', meaning: '剔除超时违约请求后真正满足延迟 SLA 的有效吞吐，面试必提专业词' },
    ],
    watch: '上机对比 Mean 与 P99 的巨大鸿沟，以后汇报压测报告再也不会只贴一个平均值。',
  },

  '8.2#1': {
    steps: [
      { part: '① nsys 系统级精准窗口抓取', explain: '用 --capture-range=nvtx 只录你标记的推理热点窗口，避开几十秒模型加载产生的无用巨量日志。' },
      { part: '② ncu 单核点射 + py-spy 协同', explain: '先用 nsys 锁定慢核名，再用 ncu -k regex:... -c 1 做单核显微解剖，同时用 py-spy 排除 Python 调度瓶颈。' },
    ],
    terms: [
      { token: 'nsys（宏观）+ ncu（显微）', meaning: '先 nsys 找空白气泡和最慢核，再 ncu 看那个核为什么没打满带宽或算力' },
    ],
    watch: '在 iPad 上先背熟 nsys 与 ncu 的分工边界，等上云端 Linux GPU 做简历项目一直接照抄跑通。',
  },

  '8.3#1': {
    steps: [
      { part: '① 显存碎片 OOM 一键药方', explain: 'PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True 解决“明明还剩好几个 G 却分配失败”的碎片报错。' },
      { part: '② 隐式同步报警与 NCCL 黑匣子', explain: '开启同步告警抓 .item() 气泡，并配齐 TORCH_NCCL_HEARTBEAT_TIMEOUT_SEC 与飞行记录仪防多卡死锁干烧电费。' },
    ],
    terms: [
      { token: 'expandable_segments:True', meaning: 'PyTorch 虚拟显存段扩展技术，专治变长序列推理/训练碎片 OOM' },
    ],
    watch: '当作随身排障急诊包记住 3 个环境变量名，遇到线上故障直接翻出来贴进启动脚本。',
  },

  '8.4#1': {
    steps: [
      { part: '① 强制 Warmup + 清空 L2 Cache', explain: '每次正式测速前先做足够预热，再写满一块 64MB 脏张量把 GPU L2 Cache 冲刷干净，确保测的是冷数据真实 HBM 延迟。' },
      { part: '② 多次重复取中位数与分位区间', explain: '用 CUDA Event 采集多轮耗时，去掉受系统抖动影响的极端值，产出经得起同行质疑的严谨 Benchmark 数据。' },
    ],
    terms: [
      { token: 'L2 Cache Flush', meaning: '防止小测试张量全留在 L2 里测出 2~4 倍虚高假带宽的必备动作' },
    ],
    watch: '上机对比“清 L2”与“不清 L2”跑同一算子的耗时差，立刻理解为什么不规范测速极易自欺欺人。',
  },

  '8.5#1': {
    steps: [
      { part: '① 计入 8×H100 全口径 3 年 TCO', explain: '不只算买卡硬件钱，把机柜电费（乘 PUE 1.3）、网络与运维折旧全摊成真实单卡小时成本。' },
      { part: '② 按平均利用率折算每百万 Token 成本', explain: '结合线上真实利用率（如 45%）和有效吞吐，算出对外定价的底线成本（$/1M Output Tokens）。' },
    ],
    terms: [
      { token: 'TCO（总拥有成本）', meaning: '买卡折旧 + 电费散热 + 机房带宽 + 利用率折损后的真实商业成本' },
    ],
    watch: '上机把机房利用率从 100% 改成 40%，看单百万 Token 成本瞬间翻 2.5 倍。',
  },

  '8.6#1': {
    steps: [
      { part: '① DCGM 硬件真计数器采样', explain: '用 dcgmi dmon -e 1002,1003,1004,1005 看真实 Tensor Core 与 DRAM 活跃度（彻底戳穿 nvidia-smi 虚假 100%）。' },
      { part: '② nccl-tests + ib_write_bw 网络底座体检', explain: '分别测多卡集合通信 BusBW 与双机 RDMA 线速，把硬件/网络故障与模型代码彻底解耦。' },
    ],
    terms: [
      { token: 'DCGM 1004 / 1005', meaning: '分别对应 Tensor Core 真实活跃率与 HBM DRAM 真实活跃率' },
    ],
    watch: '在 iPad 上牢记“nvidia-smi 100% 不代表跑满算力，必须看 DCGM 1004/1005”，面试极高频考点。',
  },

  '8.7#1': {
    steps: [
      { part: '① 开环泊松压测命令（防闭环自欺）', explain: '按固定到达率 --request-rate 发请求，真实复现流量排队与尾延迟，避免并发数写死掩盖排队雪崩。' },
      { part: '② 容器 cgroup 内存与 Exit 137 极速验尸', explain: '读取 /sys/fs/cgroup/memory.max 与 memory.events，1 秒铁证区分宿主机 OOM Killer 与 GPU CUDA OOM。' },
    ],
    terms: [
      { token: '开环压测（Open-Loop）', meaning: '无论服务端多慢都按固定 QPS 继续发新请求，才能测出真实线上排队崩溃点' },
    ],
    watch: '熟记 Exit 137 = Linux OOM Killer 强杀（查 cgroup/dmesg），与 Python CUDA OOM 完全不是一回事。',
  },

  '8.8#1': {
    steps: [
      { part: '① 搭建 6 层 Mini-Qwen 真实 Transformer', explain: '含真实 RMSNorm、GQA 注意力（注意故意留了一个 repeat_interleave 供 Profiler 抓拍）与 SwiGLU MLP，在 RTX 4060 仅占 ~135MB。' },
      { part: '② 同台对比 3 种典型工况', explain: '分别跑 Prefill（高算力 Compute-Bound）、健康 Decode（低算力 Memory-Bound）和注入 .item() 的故障 Decode（Host 同步气泡）。' },
      { part: '③ 自动导出 2 份 Perfetto Trace + Top-6 榜单', explain: '在终端打印自耗 CUDA Top-6 算子表，并生成 trace_decode_healthy.json 与 trace_decode_sync_bug.json 供你肉眼对比气泡。' },
    ],
    terms: [
      { token: 'Wall Time vs GPU Time', meaning: '墙钟耗时远大于 GPU 耗时，铁证说明 GPU 一直在空等 CPU 同步或发射！' },
      { token: 'trace_decode_sync_bug.json', meaning: '拖进 ui.perfetto.dev 放大即可亲眼看到触目惊心的空白同步气泡' },
    ],
    watch: '上机必跑的王牌实验！跑完立刻把两个 json 拖进 Perfetto 对比，这就是你简历项目一的核心方法论雏形。',
  },

  '8.8#2': {
    steps: [
      { part: '① nsys profile + nsys stats 终端直出', explain: '抓取全链路时间线并用 nsys stats 直接在命令行打出最耗时 GPU Kernel 排行榜。' },
      { part: '② ncu 单核 Roofline 显微手术', explain: '用 -k regex:swiglu -s 5 -c 1 精准跳过 5 次预热只采 1 次目标核，看清内存吞吐率与 Warp Stall 原因。' },
      { part: '③ 华为昇腾 msprof 对照命令', explain: '用 --aic-metrics=PipeUtilization 一键采集昇腾 Cube/Vector/MTE 三条流水线利用率。' },
    ],
    terms: [
      { token: '-s 5 -c 1 (ncu)', meaning: '跳过前 5 次发射、只剖 1 次，防止 ncu 重放整网跑上几个小时' },
    ],
    watch: '把这套四合一剧本加入待上机清单，等你在云端 L20/A100/昇腾卡做简历项目一时直接套用。',
  },

  '9.1#1': {
    steps: [
      { part: '① 对比 Hopper TMA 异步搬运与 WGMMA 计算周期', explain: '算出一个分块通过硬件 TMA 搬进 Shared Memory 需要多少周期，与 Warp Group 算完一块矩阵乘所需周期对比。' },
      { part: '② 推导流水线级数 num_stages 隐藏条件', explain: '证明只要计算时间 >= 单块搬运时间且开够多级双/三缓冲，就能把 HBM 访存延迟 100% 藏在计算背后。' },
    ],
    terms: [
      { token: 'TMA + WGMMA', meaning: 'Hopper/Blackwell 架构异步搬数引擎与 128 线程异步矩阵乘指令搭档' },
    ],
    watch: '上机调大 K 维分块，观察计算周期如何盖住搬运周期实现满血流水线。',
  },

  '9.2#1': {
    steps: [
      { part: '① 对比标准 KV 展开 vs MLA 权重吸收算术强度', explain: '把升维矩阵 W_UK 数学吸收进查询矩阵 W_Q 后，Decode 时直接拿所有 128 个 Q 头共享乘同一份压缩潜向量 c_kv。' },
      { part: '② 量化算术强度飙升 128 倍的底层魔法', explain: '同一份 c_kv 从 HBM 只读 1 次却被 128 个头复用计算，瞬间把原本卡死带宽的 Decode 注意力推向算力区。' },
    ],
    terms: [
      { token: 'Weight Absorption（权重吸收）', meaning: '利用矩阵结合律把 KV 解压矩阵合并进 Q 投影，避免在 HBM 中展开大 KV' },
    ],
    watch: '上机确认头数 128 如何直接转化成算术强度的 128× 跃升，读懂 DeepSeek-V2/V3 论文最核心的一页公式。',
  },

  '9.2#2': {
    steps: [
      { part: '① 量化传统 Zero Padding 的巨大浪费', explain: '3 条长度 [5, 120, 9] 的请求硬补零对齐到 120，总槽位 360 里超过 62% 全是无意义 0 计算。' },
      { part: '② 构造 FlashAttention 通用 Ragged Tensor + cu_seqlens', explain: '把 3 条序列首尾直接 cat 成 134 连续 Token，并用 torch.cumsum 生成 int32 前缀和边界数组 [0, 5, 125, 134]。' },
    ],
    terms: [
      { token: 'cu_seqlens (int32)', meaning: '变长无填充序列的累计起止下标数组，vLLM / FlashAttention / SGLang 通用标准' },
    ],
    watch: '上机把其中一条序列改成 2048 看浪费率飙升到 90%+，彻底理解为什么推理引擎绝不用 Padding。',
  },

  '9.3#1': {
    steps: [
      { part: '① 算出跨机 RDMA 拉取 32K 历史 KV 耗时', explain: '把 32K KV 总字节数除以集群 RDMA 有效吞吐加上握手延迟。' },
      { part: '② 对比本地 GPU 重算 32K Prefill 耗时', explain: '定量找出“宁可走网络拉缓存”与“不如本地现算更快”的精确带宽与序列长度分界线。' },
    ],
    terms: [
      { token: 'Mooncake / 分布式 KV 池', meaning: '把全集群闲置主机内存/SSD 聚合成共享 KV 池，以带宽换 Prefill 算力' },
    ],
    watch: '上机把网卡带宽调低到 10Gbps，看何时跨机拉 KV 反而不如本地重算。',
  },

  '9.4#1': {
    steps: [
      { part: '① 算清 Agent 停等外部工具 20 秒的显存税', explain: '如果工具执行期间一直把几十 GB KV 死占在昂贵 HBM 里，单卡有效并发直接腰斩。' },
      { part: '② 对比异步卸载到 DRAM 腾坑位收益', explain: '工具触发时花 ~0.3 秒把 KV 甩到 CPU 内存腾出 HBM 给别人用，工具返回前再拉回，并发吞吐翻倍。' },
    ],
    terms: [
      { token: 'KV Swap / Offload', meaning: 'Agent 长等待暂停期把冷 KV 暂存主机内存，避免白烧昂贵 HBM 坑位' },
    ],
    watch: '上机把工具暂停时长从 2 秒调到 30 秒，看卸载收益如何随等待拉长而急剧放大。',
  },

  '9.5#1': {
    steps: [
      { part: '① 对比端侧统一内存 M3 Ultra vs 云端 H200', explain: '把 70B Q4 (~40GB) 分别代入 Mac 800GB/s 统一内存与云端 H200 4.8TB/s HBM，算清各自单人吐字速度与硬件购置账。' },
      { part: '② 找准端云软硬协同的商业边界', explain: '端侧强在个人隐私、零按量计费与超大低价统一内存；云端强在超高并发摊薄成本。' },
    ],
    terms: [
      { token: 'Unified Memory（统一内存）', meaning: 'CPU 与 GPU 共享同一块大内存池，零 PCIe 拷贝且容量远超消费级独显' },
    ],
    watch: '上机对比单人自用 vs 100 并发服务时，端侧和云端谁的单百万 Token 成本更低。',
  },

  '9.5#2': {
    steps: [
      { part: '① llama-bench 一键测端侧 pp512 与 tg128', explain: '-ngl 99 全层卸载到 GPU/Metal、-fa 1 开 FlashAttention，同时测出 Prefill(pp512) 与 Decode(tg128) 速度。' },
      { part: '② llama-server 启动本地 OpenAI 兼容服务', explain: '加 --cache-type-k q8_0 --cache-type-v q8_0 开启 KV Cache 8-bit 量化，在笔记本有限显存下塞进更长上下文。' },
    ],
    terms: [
      { token: 'pp512 / tg128', meaning: 'llama.cpp 行业通用缩写：Prompt Processing 512(Prefill) 与 Token Generation 128(Decode)' },
    ],
    watch: '上机有任意本地 .gguf 模型时跑一遍，验证 tg128 × 模型GB数 ≈ 你的内存有效带宽。',
  },

  '9.6#1': {
    steps: [
      { part: '① 给任意新论文跑 6 项落地防骗打分', explain: '逐条核查是否公开复现代码、Baseline 是否开 FlashAttention/CUDA Graph、是否报了端到端收益而非单算子纸面倍率。' },
      { part: '② 输出 Paper-to-Prod 就绪评级', explain: '帮你养成首席工程师读顶会论文时的第一性原理批判习惯，不被精挑细选的图表带偏。' },
    ],
    terms: [
      { token: 'Amdahl 定律陷阱', meaning: '只占端到端耗时 4% 的算子就算加速 10 倍，整网提速也不到 4%' },
    ],
    watch: '下次读 arXiv 新推理加速论文时，拿这 6 条清单逐条拷问论文实验章节。',
  },

  '9.7#1': {
    steps: [
      { part: '① 亲眼复现浮点加法非结合律翻车', explain: '同样一批数只因并行规约累加顺序不同 (a+b)+c != a+(b+c)，就能在低精度下造成微小数值漂移，经 80 层放大甚至翻转输出 Token。' },
      { part: '② Teacher-Forcing KL 散度门禁检测', explain: '在固定上下文下对比两套引擎输出分布的 KL 散度，精准区分正常舍入噪声与真正的算子/量化实现 Bug。' },
    ],
    terms: [
      { token: '浮点非结合律', meaning: 'GPU 不同 Batch/并行切分下加法顺序改变会带来 1~2 ULP 微小差异' },
    ],
    watch: '上机跑一遍亲眼看到改变求和顺序带来的非零误差，理解为什么大模型推理默认不是比特级确定性的。',
  },

  '9.7#2': {
    steps: [
      { part: '① 封装四指标数值验真门禁 check_parity', explain: '一次性算出余弦相似度（cos）、信噪比（SNR dB）、最大绝对误差（max_err）以及最致命的 Top-1 预测翻转率。' },
      { part: '② 对比健康 BF16 vs 异常量化 Bug', explain: '健康 BF16 轻松过关（cos>0.9999, SNR>45dB, Top1=100%），而注入噪声的异常 Bug 立刻被门禁判 FAIL 拦下。' },
    ],
    terms: [
      { token: 'SNR (信噪比 dB)', meaning: '比单纯看 max_abs_diff 更稳健的精度标尺，一般 >=25~30 dB 视为高保真' },
    ],
    watch: '上机验证后，把这个函数直接收藏进你未来写 Triton/Ascend C 自定义算子的自动化测试套件。',
  },

  '9.8#1': {
    steps: [
      { part: '① 端到端核算万人并发集群总卡数与多区容灾', explain: '把 10,000 并发请求按峰值流量、单副本承载能力与 N+2 跨可用区冗余折算成完整采购与部署拓扑。' },
      { part: '② 计算限流早拒线与单区故障接管余量', explain: '定量给出当某机房断网时剩余机房是否扛得住、何时触发 429 背压保护 95% 核心用户不崩。' },
    ],
    terms: [
      { token: 'N+2 跨区容灾 + 背压早拒', meaning: '大规模线上推理架构的生存底线：宁可早拒 5% 溢出流量，绝不让全盘雪崩' },
    ],
    watch: '上机把单区故障率或目标并发翻倍，体会 Principal 架构师如何在成本与 99.95% 可用性之间算账。',
  },
};
