export const module7 = {
  id: 'module-7',
  number: '07',
  title: '模块七：多卡互连与万卡集群',
  perspectiveTag: '分布式系统视角',
  shortDesc: '从单芯片迈向 AI 智算中心：看懂卡间高速公路、集合通信原语、5D 并行分工逻辑与万卡集群的容错难题。',
  accent: 'sky',
  lessons: [
    {
      id: '7.1',
      title: '7.1 芯片间的高速公路（PCIe / NVLink / IB / RoCE）',
      isCore: false,
      tier: 'fundamental',
      readTime: '8 分钟',
      tags: ['NVLink', 'InfiniBand', 'RoCE', 'PCIe'],
      goal: '对比板内、机内与跨机柜互连带宽的十倍级差，建立 Scale-Up 与 Scale-Out 拓扑分层直觉，知道什么切分必须锁死在 NVLink 域内。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Scale-Up vs Scale-Out',
              brief: '纵向超高速域（如机内/机柜内 NVLink + NVSwitch，内存语义直访）vs 横向集群网络（如跨机 InfiniBand / RoCEv2，数据包交换）。',
              refLessonId: '2.2',
            },
            {
              term: 'NVSwitch & NVLink Domain',
              brief: '专用高速交换芯片把多张 GPU 焊进同一无阻塞全互连域（HGX 8 卡或 GB200 NVL72），对外宛如一张巨型统一显存大卡。',
              refLessonId: '7.6',
            },
            {
              term: 'GPUDirect RDMA',
              brief: 'Zero-Copy + Kernel-Bypass 技术：网卡绕过 CPU 内存和 OS 内核，直接通过 PCIe/NVLink 从 A 卡显存搬运至远端 B 卡显存。',
              refLessonId: '4.7',
            },
            {
              term: 'Rail-Optimized Fat-Tree',
              brief: '轨道优化胖树拓扑：把每台机器的第 i 张 GPU 全部接到第 i 号 Leaf 交换机，使跨机同号卡集合通信一跳直达，大幅压低核心层拥塞。',
              refLessonId: '7.3',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '单张 GPU 再强也有显存与算力上限，跑千亿到万亿大模型必须把几百上万张卡连成一台巨型超级计算机。此时系统瓶颈立刻从“芯片内部的 HBM 走廊（3~8 TB/s）”外溢到**“芯片之间的多级高速公路（Interconnect Hierarchy）”**：主板通用插槽 **PCIe Gen5 x16** 只是厂区双车道，**NVLink 4.0/5.0 + NVSwitch** 构成 16 车道高架 **Scale-Up Domain**，而跨机柜的 **InfiniBand (HDR/NDR/XDR)** 与 **RoCEv2** 以太网则是城际高速 **Scale-Out Fabric**。跨出 NVLink 进入跨机网卡的那一瞬间，单卡可用带宽会骤降 **10× ~ 18×**——理解这道物理断崖，是做好一切分布式并行的前提。',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: 'PCIe Gen5 x16（通用主机总线与 NUMA 绕路陷阱）：',
              body: 'PCIe Gen5 x16 理论单向仅 **64 GB/s**（双向 128 GB/s，实测有效载荷约 52~56 GB/s），比 HBM3 慢 50 倍以上。若两张卡插在不同 CPU Socket 下，卡间通信还得翻越 UPI/xGMI 跨 CPU 总线，延迟飙升且极易触发 **PCIe Switch 争抢**——因此 PCIe 仅适合 CPU-GPU 数据加载（H2D/D2H）、权重冷启动与轻度 P2P 传输。',
            },
            {
              lead: 'Scale-Up 超高速域（NVLink 4.0/5.0 + NVSwitch）：',
              body: 'Hopper H100 单卡 NVLink 4.0 双向带宽达 **900 GB/s**（单向 450 GB/s），机内 8 卡经 4 颗 NVSwitch 构成全对全无阻塞（Non-Blocking）背板，并支持 **SHARP 网卡/交换机在网归约（In-Network Reduction）**；Blackwell **GB200 NVL72** 更用高速铜缆把 **72 张 GPU** 塞进同一个 NVLink 5.0 域（单卡双向 **1.8 TB/s**，整柜聚合 130 TB/s），把 18 倍跨机断崖从 8 卡推远到 72 卡。',
            },
            {
              lead: 'Scale-Out 跨机网络（InfiniBand NDR/XDR vs RoCEv2 以太网）：',
              body: '走出机箱后，每张 GPU 独享 1 张 **400 Gbps（50 GB/s 单向）** 或 **800 Gbps（100 GB/s 单向）** 高速网卡，靠 **GPUDirect RDMA** 直接在两台机器的 GPU HBM 之间零拷贝传数。**InfiniBand** 原生基于信用流控（Credit-Based Flow Control）与自适应路由，天然无丢包、延迟低至 ~2 µs 但贵且封闭；**RoCEv2** 跑在开放以太网上成本低、生态广，但必须精细调优 **PFC（优先级流控）+ ECN/DCQCN（显式拥塞通知）**，否则一旦爆发 Incast 拥塞就会触发 PFC 暂停帧雪崩（Pause Storm）导致全网假死。',
            },
            {
              lead: '集群物理拓扑（Non-Blocking Fat-Tree 与 Rail-Optimized）：',
              body: '万卡集群不可能靠一台交换机连完，通常采用 2~3 层 **Clos / Fat-Tree** 架构。工程上标配 **Rail-Optimized（轨道优化）**布线：把每台 8 卡服务器的 GPU-0 全连入 Rail-0 交换机、GPU-1 全连入 Rail-1……这样跨机 Data Parallelism 只需同号卡走同一条 Leaf 轨道（1 跳直达），极大降低 Spine 核心层流量冲突；现代 RoCEv2 集群（如 Ultra Ethernet / Spectrum-X）则进一步引入 **Packet Spraying（逐包喷射）+ 乱序重组**来彻底消灭哈希极化（ECMP Collision）。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '跨机 Scale-Out 网络选型（InfiniBand NDR vs RoCEv2 以太网）决策卡',
          problem: '新建千卡/万卡 AI 集群时，InfiniBand 交换机与光模块报价极高且交期长，但团队担心换用开放以太网 RoCEv2 会导致 NCCL 带宽腰斩或频繁抖动。',
          why: 'AI 集合通信具有典型“大象流（Elephant Flow）+ 同步突发（Incast）”特征：传统以太网 ECMP 哈希极易撞车，若 PFC/ECN 水位调校不当会引发队头阻塞（Head-of-Line Blocking）。',
          fix: '无专职资深网络团队、追求开箱即用极致稳定（尤其大规模同步预训练）优先选 **InfiniBand NDR/XDR**；具备强网络调优能力或采用 **Spectrum-X / 盒式白盒交换机 + ECN/DCQCN/喷射路由** 的超大规模云厂商，选 **RoCEv2** 可显著压低 CapEx 并打通通用数据中心运维。',
          tradeoffs: 'RoCEv2 硬件采购成本可低 20%~35% 且摆脱单厂商锁定，但前期压测与 `nccl-tests` 拥塞水位调优周期长；IB 几乎零调优即可跑满 90%+ BusBW，但全套链路封闭溢价高。',
          whenToUse: '规划 64 卡以上跨机训练集群、大规模 MoE EP 推理集群或 PD 分离 KV 高速传输底座时。',
          whenNotToUse: '单机 8 卡以内推理或小规模微调——机内流量全走 NVLink，普通 25G/100G 以太网就足以喂饱模型权重与业务 API 流量。',
        },
        {
          type: 'code',
          title: '纸面算账：70B 模型 TP=8 每层 AllReduce 在 NVLink vs 400G IB vs PCIe 上的延迟悬崖',
          filename: 'interconnect_bw_cliff.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 70B 模型 (hidden_size=8192, BF16=2B), Prefill token=2048, TP=8
# Ring-AllReduce 单卡需收发数据量 = 2 * (N-1)/N * Tensor_Bytes
tokens, hidden, dtype_b, tp = 2048, 8192, 2, 8
tensor_mb = (tokens * hidden * dtype_b) / (1024 ** 2)          # 32.0 MB / 次
ring_vol_mb = tensor_mb * 2 * (tp - 1) / tp                    # 56.0 MB / 卡

# 单卡单向有效传输带宽 (GB/s) 与固定启动延迟 alpha (us)
links = {
    "NVLink 4.0 (H100 机内)": (380.0, 12.0),    # 450GB/s 标称 * ~85% 实效
    "NVLink 5.0 (GB200 柜内)": (760.0, 10.0),   # 900GB/s 标称 * ~85% 实效
    "PCIe Gen5 x16 (主板)":   (48.0,  25.0),    # 64GB/s 标称，无 NVSwitch 易争抢
    "400G IB NDR (跨机 1 NIC)": (44.0, 35.0),   # 50GB/s 标称 * ~88% 实效
}
layers, allreduce_per_layer = 80, 2             # 每层 Attention + MLP 各 1 次
for name, (bw_gbs, alpha_us) in links.items():
    one_ms = (ring_vol_mb / 1024.0) / bw_gbs * 1000.0 + alpha_us / 1000.0
    total_ms = one_ms * layers * allreduce_per_layer
    print(f"{name:26s} | 单次AllReduce={one_ms:5.2f} ms | 80层总通信={total_ms:6.1f} ms")
# 结论：跨出 NVLink 走 400G IB，仅通信就从 ~25ms 暴涨至 ~209ms（近 9x 恶化）！`,
        },
        {
          type: 'table',
          title: '核心对比表 · 互连层级带宽、延迟与适用并行全规格',
          headers: ['互连层级', '代表技术', '单卡双向标称带宽', '典型点对点延迟', '物理特性与最佳并行匹配'],
          rows: [
            ['芯片内显存', 'HBM3 / HBM3e', '3,350 ~ 8,000 GB/s', '~100 ns', '单卡算力与 Decode 吐字天花板'],
            ['机内/柜内 Scale-Up', 'NVLink 4 / 5 + NVSwitch', '900 ~ 1,800 GB/s', '1 ~ 2 µs', '全互连零阻塞，**死锁 TP / SP / 柜内 EP**'],
            ['主板通用总线', 'PCIe Gen5 x16', '128 GB/s（单向 64）', '2 ~ 5 µs', 'Host-Device 搬运与权重加载，忌跑大 TP'],
            ['跨机 Scale-Out (IB)', 'InfiniBand NDR / XDR', '100 ~ 200 GB/s（400/800G）', '2 ~ 5 µs', '信用无损流控，适合 **DP / PP / 跨机 EP**'],
            ['跨机 Scale-Out (以太)', 'RoCEv2 400G / 800G', '100 ~ 200 GB/s（单卡 NIC）', '3 ~ 10 µs', '需严调 PFC/ECN/喷射路由，性价比之选'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：带宽分层匹配铁律',
          content:
            '记住分布式 AI 系统的黄金铁律：**“把通信最频繁、同步最紧密的切分（TP / SP / 密集 MoE EP）死死锁在 Scale-Up 高速域（NVLink / NVSwitch）内部；跨机慢速 Scale-Out 网络（InfiniBand / RoCEv2 + GPUDirect RDMA）只留给通信稀疏的 PP 与可异步掩盖的 DP！”** 同时务必用 `nvidia-smi topo -m` 核对每张 GPU 与对应 RDMA 网卡是否挂在同一个 PCIe Switch（PIX 亲和性），避免跨 NUMA 节点白白折损一半跨机带宽。\n核心工程表达：集群拓扑设计严格遵循 Bandwidth-Hierarchy Matching——机内以 NVLink/NVSwitch 承接高频 TP/SP，跨机以 Rail-Optimized Fat-Tree + GPUDirect RDMA（IB/RoCEv2）承接 DP/PP/EP 流量。',
        },
        {
          type: 'quiz',
          question:
            '思考题：为什么英伟达 Blackwell GB200 NVL72 机柜哪怕把液冷功耗推到 120 kW、背后塞满 5,000 根铜缆，也要硬把 72 张 GPU 全部用 NVLink 5.0 连在同一个 Scale-Up 域里？',
          answer:
            '为了彻底打破传统“单机 8 卡 NVLink 上限”带来的 18 倍跨机带宽断崖！对于 DeepSeek 或万亿参数级 MoE 大模型，需要把 64~256 个专家铺开做大范围专家并行（EP）和张量并行（TP）。NVL72 让 72 张 GPU 共享单卡 1.8 TB/s 双向 NVLink 与统一地址空间，使每层高频 All-to-All 与 AllReduce 通信完全留在无阻塞铜缆高速域内，带宽飙升近 10 倍，在线推理的交互延迟（TPOT）与并发吞吐实现跨代跃升。',
        },
      ],
    },
    {
      id: '7.2',
      title: '7.2 集合通信直觉（AllReduce / AllToAll 等）',
      isCore: false,
      tier: 'fundamental',
      readTime: '8 分钟',
      tags: ['AllReduce', 'AllGather', 'ReduceScatter', 'All-to-All'],
      goal: '吃透四大集合通信原语的数学代价（α–β 模型）、Ring 与 Double-Binary-Tree 拓扑切换、AlgoBW/BusBW 换算与 MoE All-to-All 拥塞根因。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'α–β Communication Model',
              brief: '集合通信经典耗时模型 `T = k₁·α + k₂·(S / β)`：`α` 是每跳固定启动延迟，`β` 是链路有效带宽，`S` 是张量字节数。',
              refLessonId: '7.1',
            },
            {
              term: 'AlgoBW vs BusBW',
              brief: '算法带宽（张量大小 ÷ 耗时）与总线带宽（折算硬件真实收发流量的归一化指标，`nccl-tests` 用 BusBW 直接对标物理带宽）。',
              refLessonId: '8.6',
            },
            {
              term: 'Ring vs Double-Binary-Tree',
              brief: 'NCCL 两大经典拓扑：环形（大消息吃满带宽但延迟随 N 线性涨）vs 双二叉树（延迟仅 O(log N)，专救大集群中小消息）。',
              refLessonId: '7.3',
            },
            {
              term: 'Incast Congestion',
              brief: '多对一网络拥塞：All-to-All 路由倾斜时，几十张卡同时把数据包灌向同一张热门专家卡的网卡端口，瞬间打爆交换机缓冲。',
              refLessonId: '5.6',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '几百上千张 GPU 协同干活，绝不能像无头苍蝇一样乱发私信，而是靠 **NCCL（NVIDIA Collective Communications Library）** 编排 4 套高度规整的“标准化开会队形”——**集合通信原语（Collective Communication Primitives）**：把大家手里的局部结果相加并人手发一份总和（**AllReduce**）；把总和切块每人只领回自己那 1/N（**ReduceScatter**）；把各人的碎片拼回完整大模型权重（**AllGather**）；以及每个专家把分错诊的 Token 重新交叉派送给对应卡（**All-to-All**）。看懂它们的 **α–β 耗时公式**，你就能一眼算出通信是卡在延迟还是卡在带宽。',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: 'AllReduce：Ring 带宽最优 vs Double-Binary-Tree 延迟最优：',
              body: '在 **Ring-AllReduce** 里，N 张卡手拉手围成一圈，把大小 S 的张量切成 N 块，跑 N-1 步 ReduceScatter 再跑 N-1 步 AllGather：每张卡总通信量仅 `2(N-1)/N · S ≈ 2S`（**与卡数 N 无关**，吃满带宽！），但需要走 `2(N-1)` 跳，当 N=1024 且消息很小时（如 1 MB），启动延迟 `2046α` 直接爆炸！因此 NCCL 在大集群或中小消息下自动切换为 **Double-Binary-Tree（双二叉树）**，把跳数压到 `O(log N)` 同时靠两棵互补树继续吃满全双工带宽；在支持 NVSwitch 的 H100/B200 上更直接启用 **NVLS（NVLink SHARP）** 硬件在网多播归约，把通信量再砍近一半。',
            },
            {
              lead: 'ReduceScatter + AllGather（把 AllReduce 拆成两半的显存魔法）：',
              body: '数学上 `AllReduce ≡ ReduceScatter + AllGather`！**ZeRO-2/3、PyTorch FSDP 与 Megatron Sequence Parallelism（SP）** 正是靠把这两半拆开，在前后两步之间插入计算与存储释放：反向算完梯度立刻做 **ReduceScatter**（每张卡只存属于自己的 1/N 梯度与优化器状态，显存狂省 N 倍），下一轮前向需要完整权重前再异步发 **AllGather** 临时拼全并即用即弃，每半通信量仅 `(N-1)/N · S`。',
            },
            {
              lead: 'All-to-All（MoE 专家并行的动态快递与 Incast 噩梦）：',
              body: 'MoE 模型每层前向必须做两次 **All-to-All**：第一次 **Dispatch** 把本卡上路由给不同专家的 Token 分别发往对应 GPU，算完专家 FFN 后第二次 **Combine** 把结果按原路送回。与静态均匀的 AllReduce 不同，All-to-All 流量随输入文本动态倾斜——一旦热门专家吸引 30% Token 涌向单卡，立刻诱发严重的 **Many-to-One Incast 拥塞**与木桶等待。工业界前沿方案（如 **DeepSeek DeepEP**）利用“机内 NVLink 汇聚 + 跨机 RDMA IBGDA 低延迟直发”的分层转发大幅压低跨机跳数。',
            },
            {
              lead: '工程师必会换算：`AlgoBW` vs `BusBW`（读懂 `nccl-tests` 体检单）：',
              body: '跑 `nccl-tests` 时屏幕会吐出两列带宽：`algbw = S / t` 只是张量体积除以耗时；真正能和芯片标称带宽（如 H100 单向 NVLink 450 GB/s）直接对比的是 **总线带宽 `busbw`**：AllReduce 乘系数 `2(N-1)/N`，而 AllGather / ReduceScatter / All-to-All 乘系数 `(N-1)/N`。看到 8 卡 H100 `all_reduce_perf` 的 `busbw` 达到 ~380 GB/s，就知道硬件链路已跑满 85% 物理极限。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '集合通信原语与 NCCL 算法（Ring / Tree / NVLS）调优决策卡',
          problem: '千卡集群做小 Batch 推理或大集群 DP 同步时，发现 `all_reduce_perf` 在小消息（< 4 MB）下延迟飙高，或 MoE 模型跨机 All-to-All 抖动剧烈。',
          why: '小消息受制于固定跳数延迟 `α`（Ring 算法的 `2(N-1)α` 在大 N 下崩盘）；而 All-to-All 流量动态偏斜，极易在普通以太网 ECMP 路径上触发多对一 Incast 丢包重传。',
          fix: '小消息/大卡数让 NCCL 走 **Tree / NVLS**（排查是否有人误锁 `NCCL_ALGO=Ring`）；显存吃紧时用 **ReduceScatter + AllGather**（FSDP/SP）替代整块 AllReduce 并做异步预取；MoE 跨机 **All-to-All** 优先启用分层路由（如 DeepEP）与负载辅助损失限制单专家过载。',
          tradeoffs: 'Tree 算法在超大消息（> 64 MB）下的流水线吞吐略逊于 Ring；NVLS 需硬件 NVSwitch 支持；限制 MoE 专家容量因子（Capacity Factor）可稳住网络延迟但会丢弃部分溢出 Token 影响模型精度。',
          whenToUse: '设计自定义分布式训练框架、调优 `NCCL_*` 环境变量或排查 `nccl-tests` BusBW 未达标时。',
          whenNotToUse: '单机单卡或仅需简单点对点激活传递（PP）——PP 直接走轻量 `Send/Recv`，无需重量级全局同步原语。',
        },
        {
          type: 'code',
          title: 'NCCL α–β 通信模型定量对比：Ring vs Tree 延迟拐点与 BusBW 换算',
          filename: 'nccl_alpha_beta_cost.py',
          language: 'python',
          defaultExpanded: true,
          code: `import math

def ring_allreduce_ms(size_mb, n_gpus, bw_gbs=44.0, hop_alpha_us=3.0):
    # Ring: 跳数 2*(N-1)，每卡带宽流量 2*(N-1)/N * S
    lat_ms = 2 * (n_gpus - 1) * hop_alpha_us / 1000.0
    bw_ms = (2 * (n_gpus - 1) / n_gpus * (size_mb / 1024.0)) / bw_gbs * 1000.0
    return lat_ms + bw_ms

def tree_allreduce_ms(size_mb, n_gpus, bw_gbs=44.0, hop_alpha_us=3.0):
    # Double-Binary-Tree: 跳数 ~2*log2(N)，带宽因子 ~2*S (略高常数)
    lat_ms = 2 * math.log2(n_gpus) * hop_alpha_us / 1000.0
    bw_ms = (2.0 * (size_mb / 1024.0)) / (bw_gbs * 0.92) * 1000.0
    return lat_ms + bw_ms

for n in (8, 1024):
    for s_mb in (1.0, 256.0):
        t_ring = ring_allreduce_ms(s_mb, n)
        t_tree = tree_allreduce_ms(s_mb, n)
        algobw = (s_mb / 1024.0) / (min(t_ring, t_tree) / 1000.0)
        busbw = algobw * 2 * (n - 1) / n
        winner = "Tree" if t_tree < t_ring else "Ring"
        print(f"N={n:4d} S={s_mb:5.1f}MB | Ring={t_ring:6.2f}ms Tree={t_tree:6.2f}ms -> 胜出:{winner} | BusBW={busbw:5.1f} GB/s")
# 结论：N=1024 传 1MB 时 Ring 延迟暴涨到 6.2ms，Tree 仅 0.11ms（快 55x）！大张量 256MB 时 Ring 反超。`,
        },
        {
          type: 'table',
          title: '核心对比表 · 四大集合通信原语的流量公式与网络特征',
          headers: ['通信原语', '单卡数据收发量', 'BusBW 换算系数', '典型使用场景', '网络瓶颈与拥塞特征'],
          rows: [
            ['AllReduce', '`2(N-1)/N · S`', '`AlgoBW × 2(N-1)/N`', 'DDP 梯度同步、TP 每层汇总', '流量最大且强同步，小消息吃 `α`、大消息吃 `β`'],
            ['ReduceScatter', '`(N-1)/N · S`', '`AlgoBW × (N-1)/N`', 'ZeRO-2/3 梯度切分、SP 反向', '与 AllGather 成对替代 AllReduce，省显存'],
            ['AllGather', '`(N-1)/N · S`', '`AlgoBW × (N-1)/N`', 'FSDP 权重收集、SP 前向', '规则全播，极易做下一层异步预取（Prefetch）'],
            ['All-to-All', '`(N-1)/N · S`（均匀下）', '`AlgoBW × (N-1)/N`', 'MoE 专家并行（EP）路由', '点对点动态偏斜，极易触发 **Incast 拥塞**'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：Ring 的渐近优雅与现实延迟墙',
          content:
            '在 Ring-AllReduce 等 Collective Communication（AllReduce / AllGather / ReduceScatter / All-to-All）原语中，有一个极其优美的数学结论：随着卡数 N 增大，单卡带宽项流量收敛于 `2S`，**与总卡数 N 无关**！但千万别被“带宽项无关 N”骗了——在万卡规模下，每跳固定延迟 `2(N-1)α` 会把 Ring 彻底拖死，必须结合 **Double-Binary-Tree、Hierarchical Ring（机内 NVLink 规约 + 跨机树规约）与 NVLS 硬件多播**，才能把真实 BusBW 稳在理论带宽的 80% 以上。\n核心工程表达：集合通信调优以 α–β 模型定量区分延迟受限（Tree/NVLS）与带宽受限（Ring/Hierarchical）区间，并通过 `nccl-tests` BusBW 校验链路实效。',
        },
        {
          type: 'quiz',
          question:
            '思考题：为什么说 MoE 模型的 All-to-All 通信比普通稠密模型的 AllReduce 难优化得多？工程上怎么缓解？',
          answer:
            'AllReduce 的通信矩阵完全静态、均匀、可预测，NCCL 可以用成熟的 Ring / Double-Binary-Tree / NVLS 硬件多播把链路压榨到 85%+ BusBW；而 MoE 的 All-to-All 流向取决于每个 Token 动态路由到哪个专家，一旦热门专家吸引大量 Token 涌向单卡，会立刻爆发多对一 **Incast 拥塞**并拖慢全局同步步调。工程缓解手段包括：训练期加负载均衡辅助损失、推理期部署冗余热门专家副本（EPLB）、以及采用 DeepEP 分层路由（先机内 NVLink 聚合再跨机 RDMA 发送）压低跨机碎片包。',
        },
      ],
    },
    {
      id: '7.3',
      title: '7.3 5D 并行策略全景图（DP / TP / PP / CP / EP）',
      isCore: false,
      tier: 'established',
      readTime: '9 分钟',
      tags: ['5D 并行', 'DP/TP/PP', 'CP/EP', 'Megatron'],
      goal: '掌握数据、张量、流水线、上下文与专家五维并行（含 Sequence Parallelism 与 1F1B/Interleaved 气泡公式）的切分对象、显存收益与拓扑映射法则。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Megatron-LM TP + SP',
              brief: '列并行 + 行并行劈开单层 GEMM（每层仅 2 次 AllReduce）；叠加序列并行（SP）把 LayerNorm/Dropout 激活也按 TP 切分。',
              refLessonId: '7.2',
            },
            {
              term: '1F1B & Interleaved PP',
              brief: '流水线稳态“一前向一反向”调度，大幅压低在途激活显存；交错式虚拟分段（v 段）可把 Pipeline Bubble 再砍 1/v。',
              refLessonId: '6.1',
            },
            {
              term: 'Ring / Ulysses CP',
              brief: '上下文并行两大流派：Ring Attention 环形接力传 KV 块（适合超长序列），Ulysses 用 All-to-All 切 Attention Head（延迟更低）。',
              refLessonId: '5.3',
            },
            {
              term: 'Expert Parallelism (EP)',
              brief: '把 MoE 的几十上百个专家分散到不同卡上，用每层 2 次 All-to-All 交换 Token，常与 TP/DP 正交混编。',
              refLessonId: '5.6',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '面对一个数千亿参数、上下文长达 128K 的 MoE 超级大模型，单卡 80GB HBM 连权重零头都装不下，必须把计算图与显存沿着 5 个正交维度像立体魔方一样切开分给 `World Size = DP × TP × PP × CP × EP` 张卡：按作业本份数切（**DP**）、把一道巨大矩阵乘横竖劈开齐算（**TP+SP**）、按楼层接力分段传激活（**PP**）、把十万字长文撕成几段一起读（**CP**）、把数百个专科专家分派到不同诊室（**EP**）。**5D Parallelism 的终极艺术，就是把最重的通信映射进最宽的物理总线，同时把空转气泡压到最低。**',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: 'DP（Data Parallelism）与 ZeRO / FSDP 分片演进：',
              body: '最基础的纯 DP（DDP）每卡存一份完整权重+优化器，各自吃不同 Micro-batch，每步反向末尾做 1 次 AllReduce 同步梯度。现代超大规模训练标配 **ZeRO-1/2/3 或 HSDP（Hybrid Sharded Data Parallel）**——把优化器状态、梯度甚至参数沿 DP 维度切分（优先在机内做 FSDP 分片、跨机做传统 DP 同步），以少量可重叠的通信换取数倍显存解放。',
            },
            {
              lead: 'TP（Tensor Parallelism）+ SP（Sequence Parallelism）：',
              body: 'Megatron-LM 用“先列切（Column-Parallel）+ 后行切（Row-Parallel）”精巧配对，让一个完整的 MLP 或 Multi-Head Attention 块在中间无需同步，仅在输出处做 **1 次 AllReduce**（每层共 2 次）。进一步开启 **SP（序列并行）** 后，连原本各卡重复存放的 LayerNorm / Dropout 激活也被沿序列维切分 1/TP，同时将 AllReduce 拆成 ReduceScatter + AllGather——总通信字节零增加，激活显存却再省近一半！代价是每层强同步，**必须死锁在机内 NVLink（TP ≤ 8）或 NVL72 域内**。',
            },
            {
              lead: 'PP（Pipeline Parallelism）与 1F1B / Interleaved / Zero-Bubble 调度：',
              body: '按层数把模型切成 p 段（例如 80 层分 4 台机，每台 20 层），机间只需极轻量的点对点 `Send/Recv` 激活张量，天生契合跨机网络！核心痛点是开头预热和结尾排空的 **Pipeline Bubble（流水线气泡）**：朴素 GPipe 气泡率高达 `(p-1)/(m+p-1)` 且要缓存全部 `m` 个微批次激活；**1F1B（One-Forward-One-Backward）** 在稳态交替执行前向与反向，把峰值激活数锁死在 `p` 个；**Interleaved 1F1B** 让每张卡交替负责 `v` 段不连续层，气泡直接缩减为 `1/v`（代价是跨机 P2P 次数增至 `v×`）；最前沿的 **Zero-Bubble / DualPipe** 更把反向拆成对输入求导（B）与对权重求导（W），把 W 塞进气泡缝隙逼近零空转！',
            },
            {
              lead: 'CP（Context Parallelism）与 EP（Expert Parallelism）：',
              body: '训练 128K~1M 超长上下文时，单条样本的 Attention 激活就会撑爆单卡，**CP** 将序列切成多块：主流分 **Ring Attention**（环形 P2P 轮转 KV 块并掩盖在 FlashAttention 算力下）与 **DeepSpeed Ulysses**（用 All-to-All 把序列维转置为 Head 维，通信量小但 CP 不能超过 KV Head 数）。面对 MoE 模型，**EP** 将海量专家权重分散到不同卡，每层经 2 次 All-to-All 动态派发 Token；通常把 EP 放在 NVLink/高速 RDMA 域内，并与 DP 共享非专家层（Attention）的副本。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '5D 并行配比（千卡训练 vs 在线低延迟推理）架构决策卡',
          problem: '拿到一个 70B 稠密模型或 671B MoE 模型，在 64~1024 张 H100 上做训练或在线推理，到底该怎么定 `TP / PP / DP / CP / EP` 组合？',
          why: '各维度在显存、通信带宽需求与延迟特性上截然不同：错把 TP 跨机直接带宽腰斩，错把 PP 用在低并发推理上会让单请求串行变慢，Micro-batch 太少会让 PP 气泡吞掉一半算力。',
          fix: '**训练配比口诀**：先设 `TP = 4 或 8`（锁死机内 NVLink，叠加 SP）；模型仍装不下再加 `PP`（确保 `m ≥ 4 × p` 并开 Interleaved 1F1B）；长序列（≥ 32K）开 `CP`；MoE 优先扩 `EP` 替代大 TP；最后全部剩余卡铺给 `DP + ZeRO-1/2`。**在线推理口诀**：单卡装得下绝不切 TP，必须切时锁机内 `TP ≤ 8` 压低 TTFT/TPOT，超大规模 MoE 走 **大 EP（如 EP=32/72）+ DP Attention + PD 分离**。',
          tradeoffs: '增大 `m`（Micro-batch 数）可压平 PP 气泡，但会拉大 Global Batch Size，可能超过大模型收敛的临界批大小（Critical Batch Size）导致掉点；Interleaved PP 省了气泡但多出 `v×` P2P 通信。',
          whenToUse: '启动大规模预训练/后训练集群配置，或设计 70B~1T 模型多卡/跨机推理部署拓扑时。',
          whenNotToUse: '单卡 24GB/80GB 就能轻松放下的 7B~14B 模型——直接单卡多副本 DP 最稳最省钱。',
        },
        {
          type: 'code',
          title: '5D 并行算账：1F1B vs Interleaved 流水线气泡率与 1024 卡拓扑校验',
          filename: 'pipeline_bubble_and_5d.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 1024 张 H100 (128 台 8 卡机) 训练 128K 上下文大模型：TP=8, CP=2, PP=4, DP=16
tp, cp, pp, dp = 8, 2, 4, 16
assert tp * cp * pp * dp == 1024, "5D 乘积必须等于 World Size！"

# 对比不同 Micro-batch 数量 m 与虚拟交错段数 v 下的 Pipeline Bubble 占比
# 1F1B 理论气泡率 = (p - 1) / (m + p - 1)
# Interleaved 1F1B 理论气泡率 ≈ (p - 1) / (v * m + p - 1)
print(f"拓扑校验通过: World={tp*cp*pp*dp} (TP={tp} 锁机内, CP={cp}, PP={pp}, DP={dp})")
for m in (4, 16, 32):
    b_1f1b = (pp - 1) / (m + pp - 1) * 100
    b_interleaved = (pp - 1) / (4 * m + pp - 1) * 100  # v=4 虚拟段
    print(f"Micro-batches m={m:2d} | 1F1B 气泡={b_1f1b:5.1f}% | Interleaved(v=4) 气泡={b_interleaved:4.1f}%")
# 结论：当 m=4 时 1F1B 气泡高达 42.9%（近半数 GPU 干等）；拉到 m=32 + Interleaved 后压至 2.3%！`,
        },
        {
          type: 'table',
          title: '核心对比表 · 5D 分布式并行策略全景对比',
          headers: ['并行维度', '切分对象', '通信原语与频次', '显存削减目标', '最优物理映射域'],
          rows: [
            ['DP + ZeRO', '输入 Batch（及优化器/梯度）', 'AllReduce 或 RS+AG（每步 1 次）', '优化器/梯度/权重（ZeRO）', '最外层跨机 Scale-Out（易扩展）'],
            ['TP + SP', '单层权重矩阵 + 激活序列', 'AllReduce / RS+AG（每层 2 次）', '权重 + 激活值均按 1/TP 减', '**严格锁死机内 NVLink / NVL72**'],
            ['PP', '模型 Transformer 层数', '点对点 Send/Recv（微批次边界）', '权重按 1/PP 减（需防气泡）', '跨机柜低带宽网络'],
            ['CP', '超长 Token 序列（32K~1M）', 'Ring P2P KV / Ulysses All-to-All', '长序列 Attention 激活值', '机内 NVLink 或高带宽同轨 RDMA'],
            ['EP', 'MoE 稀疏专家权重', 'All-to-All（每 MoE 层 2 次）', '海量专家权重按 1/EP 减', 'NVL72 或无阻塞 NDR/XDR RDMA'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：拓扑映射与气泡精算',
          content:
            '在大厂做万卡训练或大规模推理架构选型时，最核心的能力就是按物理带宽由内向外排布 **5D Parallelism（TP/SP 最内 → EP/CP 次之 → PP 跨机 → DP 最外）**，并用 `m ≥ 4p` 的 Micro-batch 配比 + Interleaved / DualPipe 压平 **Pipeline Bubble（流水线气泡）**。配得好 MFU 稳上 50%+，配错了光跨机通信和流水线气泡就能白烧掉一半算力预算。\n核心工程表达：5D Parallelism 的核心优化目标是在显存与收敛批大小约束下，实现通信强度与物理互连带宽的逐层对齐，最小化跨机流量与 Pipeline Bubble 空转率。',
        },
        {
          type: 'quiz',
          question:
            '思考题：为什么在单机 8 卡部署 70B 模型做在线低延迟推理时，大家通常首选“TP=8（张量并行）”而不是“PP=8（流水线并行）”？什么情况下推理才会考虑 PP？',
          answer:
            'TP=8 让 8 张卡同时协作计算每一个 Token，把 8 张卡的 HBM 带宽（8 × 3.35 TB/s = 26.8 TB/s）与 Tensor Core 算力直接聚合给单个请求，从而将 TTFT 与 TPOT 延迟压到最低；而 PP=8 是 8 卡串行接力，单请求在任一时刻只有 1 张卡在算，延迟不仅没降还多交了 7 次卡间传递税。只有当模型超大必须跨多台机器（TP 无法跨出机内 NVLink 域）且系统有足够高并发把流水线填满以换取总吞吐时，推理才会叠加跨机 PP。',
        },
      ],
    },
    {
      id: '7.4',
      title: '7.4 通信与计算重叠（Overlap）',
      isCore: false,
      tier: 'established',
      readTime: '8 分钟',
      tags: ['Overlap', 'CUDA Stream', 'DualPipe', 'NCCL'],
      goal: '理解计算流与 NCCL 通信流如何借 CUDA Stream/Event 硬件双线并行，掌握反向分桶、TP 细粒度重叠、DualPipe 与 SM 抢占隔离陷阱。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'CUDA Stream & Event',
              brief: 'GPU 上的异步任务队列与轻量级依赖信号灯；不同 Stream 间用 `cudaStreamWaitEvent` 精确握手，绝不阻塞主机 CPU。',
              refLessonId: '4.2',
            },
            {
              term: 'SM Contention (SM 抢占)',
              brief: 'NCCL 通信 Kernel 默认会占用 16~32 个 SM 做数据搬运与规约，若与主 GEMM 重叠过度会直接拉低矩阵算力天花板。',
              refLessonId: '9.1',
            },
            {
              term: 'TP Comm-GEMM Overlap',
              brief: '把行并行矩阵乘拆成若干微块（Micro-tiles），一边算第 k 块 GEMM、一边异步发第 k-1 块的 AllGather / ReduceScatter。',
              refLessonId: '7.3',
            },
            {
              term: 'DualPipe Bidirectional Overlap',
              brief: 'DeepSeek-V3 提出的双向流水与双微批次重叠技术，把跨机 MoE All-to-All 完美藏进另一微批次的 Attention/MLP 影子里。',
              refLessonId: '7.2',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '想象你开了家奶茶店，有 1 位专职摇奶茶的大厨（**Tensor Core 计算引擎**）和 1 位专职送外卖的骑手（**DMA / NVLink / RDMA 通信引擎**）。最笨的串行做法是大厨摇完 100 杯后彻底停手干坐着，等骑手跑完一趟再摇下一批（总耗时 = `T_comp + T_comm`）。聪明的做法叫 **Compute-Communication Overlap（计算与通信重叠）**：大厨刚摇完第 1 杯，骑手立刻在独立赛道（**CUDA Stream**）上同步出发，大厨无缝接着摇第 2 杯——只要 `T_comm ≤ T_comp`，总耗时立刻坍缩成 `max(T_comp, T_comm)`，通信延迟在宏观上彻底“消失”！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '硬件双引擎与多流异步调度（CUDA Streams + Events）：',
              body: '现代 GPU 内部把计算管线与异步拷贝引擎（Copy Engine / NVLink / RDMA NIC）物理分离。框架把 GEMM 塞进 `compute_stream`，把 NCCL 塞进 `comm_stream`，两条流之间通过极轻量的硬件信号 **`cudaStreamWaitEvent`** 建立数据先后依赖——既保证不读到未算完的脏数据，又不让 CPU 停机空等。特别警惕：千万别把任务提交到遗留默认流（Default Stream 0），它自带隐式全设备同步属性，会悄悄毁掉所有重叠！',
            },
            {
              lead: '经典重叠 1：反向梯度分桶（Bucketing）与 FSDP 异步预取：',
              body: '反向传播按第 80 层 → 第 1 层逆序求梯度，无需等全部 80 层算完再发一次巨型 AllReduce！DDP/FSDP 会把梯度拼成 25~100 MB 的 **Bucket（桶）**，第 80~78 层刚算完就立刻扔给后台 `comm_stream` 做 ReduceScatter，同时 Tensor Core 火力全开继续往前算第 77 层；前向传播同理，算第 L 层时后台已经通过 AllGather 把第 L+1 层分片权重预取到位。',
            },
            {
              lead: '经典重叠 2：细粒度 TP Chunked Overlap（打破每层硬串行）：',
              body: '传统张量并行（TP）里“算完 Attention → 停下来做 AllReduce → 再算 MLP”存在严密数据依赖，单看时间轴通信全裸露在外面。现代 Megatron-Core 与 Transformer Engine 采用 **Chunked GEMM-Comm Overlap + User-Buffer Registration**：把矩阵切分成 4~8 个微块，借助 CUDA IPC / NVSHMEM 直接在远端缓冲区流水接力，算完第 1 块立刻触发异步 AllGather/ReduceScatter，与第 2 块 GEMM 并行吞吐，可将 TP 裸露通信砍掉 50%~80%。',
            },
            {
              lead: '经典重叠 3：DeepSeek DualPipe 与 SM 抢占（Contention）隔离：',
              body: '在超大规模 MoE 训练/推理中，跨机 All-to-All 往往吃掉 30%+ 时间。**DualPipe** 同时从流水线两端双向推进，并将一个 Batch 劈成两个独立微批次（Two-Batch Overlap）：当微批次 A 在走漫长的跨机 All-to-All 快递时，GPU 正在全力算微批次 B 的 Attention 与共享专家！更隐蔽的杀招在于 **SM 资源隔离**：普通 NCCL Kernel 会强占 16~32 个 SM 搬数据，反而把主 GEMM 拖慢 15%~20%；DeepEP/DualPipe 精确锁定通信仅用极少数 SM（如 20/132 SM）甚至走纯硬件 **IBGDA（InfiniBand GPUDirect Async）** 免 CPU 介入直发，彻底消除争抢。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: 'Compute-Comm Overlap 失效诊断与 SM 抢占调优决策卡',
          problem: '明明开启了分布式异步通信开关，但在 Nsight Systems (`nsys`) 时间轴上仍看到计算条和 NCCL 通信条串行接力，或开启重叠后 GEMM 单核耗时反而莫名变慢了 15%。',
          why: '串行接力往往源于隐式同步锁（`.item()` / 默认流）、Bucket 过大导致发车太晚或 TP 存在未拆块的强数据依赖；而重叠后 GEMM 变慢则是典型的 **NCCL SM Contention**——通信 Kernel 抢走了主计算 SM 与 L2 缓存带宽。',
          fix: '① 用 `nsys` 核对两条 Stream 间是否存在 `cudaDeviceSynchronize` 或错误事件依赖；② 调优 `bucket_cap_mb`（通常 25~64 MB）平衡启动延迟与早发车；③ 开启 Megatron `tp_comm_overlap` 或微批次劈分（DualPipe/TBO）；④ 通过 `NCCL_MAX_CTAS` / `CUDA_DEVICE_MAX_CONNECTIONS=1`（视场景）精确限制 NCCL 占用 SM 数量。',
          tradeoffs: '把 `NCCL_MAX_CTAS` 压得太小虽保住了计算 SM，但可能导致高带宽 NVLink 链路喂不饱而拉长通信条，使通信超过计算时间重新露头；需在 `nsys` 上扫参找最优 SM 配比甜点。',
          whenToUse: '当 `nsys` 显示裸露的 NCCL 通信时间占单步迭代耗时 > 10% 时。',
          whenNotToUse: '小规模训练通信本就不到 2%，此时过度引入复杂的微块 TP 重叠反而增加 Launch 开销与代码脆弱性。',
        },
        {
          type: 'code',
          title: '纸面算账：Overlap 收益与 NCCL 抢占 SM（Contention Tax）定量模拟',
          filename: 'overlap_efficiency_calc.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 假设某层纯计算 T_comp = 10.0 ms (132 SM 满跑), 裸通信 T_comm = 4.0 ms
t_comp_base, t_comm_base, total_sms = 10.0, 4.0, 132

# 1. 串行基线 (No Overlap)
t_serial = t_comp_base + t_comm_base                           # 14.0 ms

# 2. 粗放重叠：NCCL 默认抢走 32 个 SM，导致重叠期间计算算力降为 100/132
nccl_sms_bad = 32
slowdown_factor = total_sms / (total_sms - nccl_sms_bad)       # 1.32x 降速
# 在 4ms 通信期内，计算只推进了 4.0 / 1.32 = 3.03ms 的等价工作量，剩余 6.97ms 独占跑完
t_overlap_contended = t_comm_base + (t_comp_base - t_comm_base / slowdown_factor)

# 3. 精细 SM 隔离（如控至 12 SM + DMA/IBGDA，且通信略拉长至 4.5ms 仍 < 计算）
nccl_sms_tuned, t_comm_tuned = 12, 4.5
slowdown_tuned = total_sms / (total_sms - nccl_sms_tuned)      # 仅 1.10x
t_overlap_tuned = t_comm_tuned + (t_comp_base - t_comm_tuned / slowdown_tuned)

print(f"串行总耗时={t_serial:.2f}ms | 粗放重叠(抢32SM)={t_overlap_contended:.2f}ms | 隔离调优(12SM)={t_overlap_tuned:.2f}ms")
print(f"结论：通信虽被完全盖住，但粗放抢占 SM 仍白丢了 {t_overlap_contended - t_comp_base:.2f}ms 算力税；SM 隔离可夺回近半！")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 主流计算通信重叠模式与工程代价',
          headers: ['重叠模式', '总耗时模型', '隐藏比例', 'SM 抢占风险', '典型代表框架'],
          rows: [
            ['串行基线（No Overlap）', '`T_comp + T_comm`', '0%', '无', '未调优的朴素分布式脚本'],
            ['DP / FSDP 反向分桶', '`max(T_bwd, T_rs)`', '80% ~ 95%', '低~中', 'PyTorch DDP / FSDP2'],
            ['TP 微块流水重叠', '`max(T_gemm, T_tp)`', '50% ~ 80%', '中（需调 CTA 数）', 'Megatron-Core + TE UserBuffer'],
            ['双微批次 / DualPipe', '`max(T_attn+mlp, T_a2a)`', '85% ~ 98%', '精细硬隔离（IBGDA）', 'DeepSeek-V3 DualPipe / DeepEP'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：警惕“视觉重叠、实际降速”的 SM 陷阱',
          content:
            '实现高效的 **Compute-Comm Overlap（计算通信重叠）** 时，资深工程师绝不只看 `nsys` 里上下两条色块有没有叠在一起，还要对比“重叠期间的 GEMM 耗时 vs 单独跑时的 GEMM 耗时”！因为 NCCL 的集合通信 Kernel 默认会占用多达 16~32 个 SM 搬运与求和，若抢走过多 SM 与 L2 带宽，即使通信条表面完全藏进了计算影子里，主计算条本身也会被硬生生拉长。现代极限系统（如 DeepSeek DualPipe / DeepEP）通过精确削减通信 SM 配额 + 硬件 DMA/IBGDA 卸荷，才真正实现“通信归零且算力不掉速”。\n核心工程表达：Compute-Comm Overlap 以独立 CUDA Stream/Event 与微批次流水掩盖同步延迟，深水区调优核心在于精确隔离 NCCL SM Contention 以保护主计算 Roofline。',
        },
        {
          type: 'quiz',
          question:
            '思考题：如果在 Nsight Systems (`nsys`) 时间轴上看到“计算流”和“NCCL 通信流”明明分在了两条独立轨道上，却依然像接力赛一样一前一后排着队完全没有重叠，最可能的原因有哪些？',
          answer:
            '最常见的四大元凶是：① 代码中意外插入了全局设备同步（如 `torch.cuda.synchronize()`、打印 `loss.item()` 或把张量 `.cpu()` 回传主机）；② 通信流与计算流之间存在未解耦的直接数据依赖（例如没拆 Micro-batch 或 TP 没做微块切分）；③ 其中一方错误提交到了具备隐式全局屏障属性的默认流（Default Stream 0）；④ GPU 硬件工作队列数被过严限制（如某些版本下 `CUDA_DEVICE_MAX_CONNECTIONS` 配置不当导致虚假队列串行化）。',
        },
      ],
    },
    {
      id: '7.5',
      title: '7.5 万卡集群的真实噩梦（慢节点与容错）',
      isCore: false,
      tier: 'established',
      readTime: '9 分钟',
      tags: ['万卡集群', 'Straggler', 'SDC', '异步 Checkpoint'],
      goal: '站在 Principal 集群可靠性视角，用概率论算懂万卡级 MTBF 断崖、Xid 硬故障与热降频慢节点木桶效应、幽灵级 SDC 巡检，以及异步 Checkpoint 与秒级弹性自愈。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'MTBF & MTTI',
              brief: '平均无故障间隔（Mean Time Between Failures）与平均中断间隔；节点数扩大 N 倍，整集群 MTBF 直接除以 N。',
              refLessonId: '7.1',
            },
            {
              term: 'ETTR (有效训练时间比)',
              brief: 'Effective Training Time Ratio = 真正推进模型收敛的时间 ÷ 集群挂钟总时长（扣除宕机、重启、重算与写盘浪费）。',
              refLessonId: '8.1',
            },
            {
              term: 'Xid Errors & ECC DBE',
              brief: 'NVIDIA GPU 驱动上报的硬件/内存致命异常码（如 Xid 48/63/95 对应 HBM 不可纠正双比特错误 DBE，Xid 74 对应 NVLink 掉线）。',
              refLessonId: '8.6',
            },
            {
              term: 'Silent Data Corruption (SDC)',
              brief: '静默数据损坏：芯片既不宕机也不报 ECC/Xid，却悄悄算错某位浮点数值，是万卡长周期训练最阴险的幽灵杀手。',
              refLessonId: '3.1',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '在个人工作站上跑 1 张 GPU，也许一年都不会坏一次；可当你把 **16,384 张 700W~1200W 满载 GPU**、数万只高速光模块、上千台交换机与液冷管路捆进同一个强同步训练任务里，数学会给你残酷的一击：按照 Meta Llama 3 16K H100 集群的真实公开数据，54 天内爆发了 **419 次意外中断**——平均每 **3 小时** 就有某个零件出事！在万卡规模下，硬件故障不再是小概率黑天鹅，而是每顿饭功夫都在发生的物理常态；哪怕 1 颗芯片微热降频或 1 根光纤闪断，剩下 **16,383 张顶级卡全部原地罚站**，每分钟都在燃烧数千美元。',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: 'MTBF 指数级雪崩与硬故障图谱（Xid / HBM ECC / 光模块）：',
              body: '假设单台 8 卡服务器非常可靠，MTBF 高达 **300 天**；但 2,048 台服务器（16,384 卡）同步串联运行时，整群无故障间隔直接被除成 `300天 ÷ 2048 ≈ 3.5 小时`！其中 **GPU HBM3 不可纠正 ECC 双比特错（DBE，对应 `Xid 48/63/95`）与 NVLink 掉线（`Xid 74`）** 往往占去一半以上中断，紧随其后的是 **400G/800G 光模块老化闪断（Optical Flapping）**、网卡过热与主机内存坏道。',
            },
            {
              lead: '慢节点（Straggler）木桶效应与精准定位：',
              body: '比“直接死机报错”更折磨人的是**活着但变慢的灰故障节点（Straggler）**！因为分布式训练每步都要过全局 AllReduce 同步栅栏，只要 10,000 张卡里有 1 张因硅脂干裂触发 85℃ **Thermal Throttling**（频率从 1.98 GHz 掉到 1.2 GHz），或某根网线发生大量 CRC 重传与 ECN 拥塞，全群每步耗时瞬间被拖慢 30%~200% 且**零报错**！工业界通过 **NCCL Flight Recorder** 抓各卡抵达同步屏障的时间戳偏移，叠加 DCGM 实时频率/功耗/重传计数器，分钟级自动揪出并隔离（Cordon）慢节点。',
            },
            {
              lead: '幽灵杀手：静默数据损坏（Silent Data Corruption, SDC）：',
              body: '随着 3nm/4nm 先进制程晶体管电压逼近物理下限，宇宙射线单粒子翻转（SEU）或硅片边缘老化会导致 Tensor Core 某次 FP8/BF16 乘加静默算错一位——**既不触发 ECC 纠错也不抛出 Xid**！一颗带病 GPU 持续往全局梯度里注入毒药，可能导致耗资千万的训练跑了 3 周突然 **Loss Spike 发散或梯度全 NaN**。大厂防线包括：入网与空闲期运行轻量 **确定性 GEMM 校验和自检（Canary Check）**、监控梯度范数突变并自动二分排查可疑节点回滚检查点。',
            },
            {
              lead: '异步内存 Checkpoint、热备池与秒级弹性自愈：',
              body: '千亿模型连同 FP32 Adam 优化器状态动辄 **数 TB**，若让万张 GPU 停机直写并行文件系统（PFS），一次存盘就要干等 10~15 分钟，按 Young-Daly 最优间隔算下来有效算力损失惨重。现代集群采用 **两阶段异步存盘（Async In-Memory Checkpointing）**：GPU 先经 PCIe Gen5 用 **3~5 秒** 把权重快照拷进本机锁页 CPU 内存（甚至如 ByteCheckpoint/Gemini 跨机 RAM 互备），GPU 立刻恢复训练，后台异步刷盘；配合 **热备节点池（Hot Spares）+ 自动踢卡替换 + 弹性重启**，将 **MTTR（平均恢复时间）** 压至 2~5 分钟，硬把万卡 **ETTR（有效训练时间占比）** 拉上 **92%~95%+**！',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '万卡集群高可用容错与存盘策略（同步 vs 异步 / 热备隔离）决策卡',
          problem: '集群规模从 256 卡扩到 4,096+ 卡后，单卡 MFU 明明调到了 50%，但按月核算总推进步数极少（ETTR 跌破 70%），大量时间耗在掉卡重启、存盘卡顿和莫名其妙的慢步上。',
          why: '超大规模下故障间隔已缩至小时级：同步写盘的停顿成本、人工排查坏卡的漫长 MTTR 与未自动隔离的 Straggler 会连环吞噬大半壁纸面算力。',
          fix: '强制搭建四层免疫防线：① **异步两阶段 Checkpoint**（GPU→Pinned RAM 3秒放行 + 后台落盘），按 Young-Daly 公式定存盘周期；② **3%~5% 热备节点池** + 监听 Xid/ECC/光模块丢包自动 Cordon 与弹性拉起；③ **Flight Recorder + DCGM 慢节点实时巡检**；④ 定期跑确定性矩阵乘校验拦截 **SDC**。',
          tradeoffs: '预留 3%~5% 热备节点与每机配足 1~2 TB 主机内存承接异步快照会略增前期 CapEx，但把 ETTR 从 70% 救回 93% 相当于白白多赚出近 33% 的有效万卡算力，ROI 高达 10 倍以上！',
          whenToUse: '运行超过 512~1024 张 GPU、持续数天至数月的预训练、长周期强化学习或大规模多机同步作业。',
          whenNotToUse: '单机 8 卡跑几小时的 LoRA 微调——标准同步 Checkpoint + 简单手动重启即可，无需过度建设复杂弹性调度面。',
        },
        {
          type: 'code',
          title: 'Principal 算账：16K GPU 集群 MTBF、Young-Daly 最优存盘周期与 ETTR 对比',
          filename: 'cluster_mtbf_ettr_calc.py',
          language: 'python',
          defaultExpanded: true,
          code: `import math

# 场景：16,384 张 GPU (2,048 台 8 卡节点)，单节点 MTBF = 300 天 (7200 小时)
nodes, node_mtbf_hr = 2048, 300 * 24
cluster_mtbf_min = (node_mtbf_hr / nodes) * 60.0    # ~210.9 分钟 (3.52 小时坏 1 次!)

def calc_ettr(ckpt_stall_min, mttr_min):
    # Young-Daly 最优存盘间隔 T_opt = sqrt(2 * C_stall * MTBF)
    t_opt = math.sqrt(2 * max(ckpt_stall_min, 0.1) * cluster_mtbf_min)
    # 每次故障平均损失：半个存盘间隔回滚重算 + MTTR 恢复 + 周期内写盘停顿占比
    loss_recompute = 0.5 * t_opt
    ckpt_overhead = ckpt_stall_min / t_opt
    useful_ratio = (1 - ckpt_overhead) * (cluster_mtbf_min / (cluster_mtbf_min + mttr_min + loss_recompute))
    return t_opt, useful_ratio * 100

t_sync, ettr_sync = calc_ettr(ckpt_stall_min=10.0, mttr_min=30.0)   # 传统：10m同步写盘 + 30m人工恢复
t_async, ettr_async = calc_ettr(ckpt_stall_min=0.1, mttr_min=3.0)   # 现代：6s异步快照 + 3m自动热备自愈

print(f"16K集群平均无故障间隔 MTBF = {cluster_mtbf_min:.1f} 分钟 ({cluster_mtbf_min/60:.2f} 小时)")
print(f"传统运维 (同步写盘+人工) : 最优存盘={t_sync:4.1f}m -> ETTR = {ettr_sync:5.1f}% (近三成算力蒸发!)")
print(f"现代自愈 (异步快照+热备) : 最优存盘={t_async:4.1f}m -> ETTR = {ettr_async:5.1f}% (多赚 {ettr_async-ettr_sync:.1f}% 有效算力!)")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 万卡集群四大典型故障与工程免疫矩阵',
          headers: ['故障类型', '核心症状与日志指纹', '对集群杀伤力', '自动探测手段', '工业界标准自愈动作'],
          rows: [
            ['GPU/HBM 硬故障', '`Xid 48/63/74/95`、ECC DBE 报错、进程崩盘', '全群同步任务直接中断', 'DCGM Health + 内核 dmesg 监听', '自动隔离坏机 + 拉起热备 + 异步 Checkpoint 续训'],
            ['网络/光模块灰故障', 'CRC 误码暴涨、端口降速/闪断、NCCL 超时', '通信带宽骤降或随机卡死', 'RDMA 计数器 + 交换机光功率遥测', '动态摘除劣化链路 / 降级路由 + 替换节点'],
            ['慢节点（Straggler）', '零报错，但单步耗时涨 30%+、全员等 1 卡', '暗中吞噬全群 MFU 却最难察觉', 'NCCL Flight Recorder + 频率/温度偏离', '自动踢出降频卡送修（硅脂/液冷排查）'],
            ['静默算错（SDC）', '不死机，训练中突发 Loss Spike / NaN', '污染权重，可能毁掉数天训练成果', '空闲期 GEMM 校验和自检 + 梯度异常监测', '自动回滚至前序健康 Checkpoint + 隔离毒卡'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：ETTR 才是万卡集群的终极 KPI',
          content:
            '在单机 8 卡上大家比的是 MFU；到了万卡智算中心，真正决定大模型能不能按期训完的终极指标是 **有效产出 = MFU × ETTR（Effective Training Time Ratio）**！任何一颗热降频的 **Straggler（慢节点）** 或幽灵级 **Silent Data Corruption (SDC)**，抑或一次耗时 30 分钟的人工排障重启，都能轻易抹平算子团队辛辛苦苦抠出来的 10% MFU 红利。把 MTTR 从 30 分钟打到 3 分钟、把同步写盘换成 5 秒异步快照，是万卡 Infra 含金量最高、ROI 最大的硬核工程。\n核心工程表达：超大规模集群稳定性的命门在于量化管理 MTBF/MTTR，通过 Flight Recorder 踢除 Straggler、周期性自检拦截 SDC、并依托异步 Checkpoint 与热备弹性自愈将 ETTR 推升至 92%+。',
        },
        {
          type: 'quiz',
          question:
            '思考题：为什么大厂在万卡训练存 Checkpoint（存盘）时，一定要采用“两阶段异步存盘（先经 PCIe 拷进本机 CPU 内存，再后台慢慢落盘）”，而不是直接让 GPU 同步写进共享并行存储（PFS）？',
          answer:
            '一个千亿至万亿模型的完整训练 Checkpoint（含权重 + FP32 主权重 + Adam 一二阶动量）动辄数 TB。即使并行文件系统聚合带宽达数百 GB/s，上万张卡并发直写仍可能耗时 5~15 分钟，期间整座万卡集群全部停机罚站，算力浪费高达数万美元/次；而每张 GPU 通过机内 PCIe Gen5（~50 GB/s）把本卡几十 GB 分片拷入本机锁页主机内存只需 **2~5 秒**，拷完 GPU 立刻继续推进下一步训练，后台 CPU 线程再从容落盘，将存盘停顿开销压低了两个数量级！',
        },
      ],
    },
    {
      id: '7.6',
      title: '7.6 选卡与扩展的物理真相：显存地图、参数表陷阱与“加卡反而变慢”',
      isCore: true,
      tier: 'fundamental',
      readTime: '7 分钟',
      tags: ['核心主线', '显存地图', '参数表2:4陷阱', 'NVL72 悬崖', '加卡反而变慢'],
      goal: '练就硬件选型火眼金睛：用 5 个真指标戳穿厂商 2:4 稀疏算力水分，用“全盘扫描时间”显存地图俯瞰芯片江湖，算懂为什么加太多卡反而跑得更慢。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Read-All Time',
              brief: '全盘扫描时间 = 显存容量 ÷ 显存带宽（例如 H100：80GB ÷ 3.35TB/s ≈ 24ms），决定单卡装满权重时的理论吐字下限。',
              refLessonId: '2.2',
            },
            {
              term: 'Dense vs 2:4 Sparse',
              brief: '稠密算力 vs 2:4 结构化稀疏算力。厂商宣传页常把稀疏翻倍数字印成大字，但绝大多数开源大模型根本没做 2:4 剪枝！',
              refLessonId: '1.3',
            },
            {
              term: 'NVL72 机柜域',
              brief: '通过铜缆背板把 72 张 GPU 塞进同一个无阻塞 NVLink 高速域，把 18 倍跨机断崖从第 8 卡推远到第 72 卡。',
              refLessonId: '7.1',
            },
            {
              term: 'α–β 通信模型',
              brief: '通信耗时 = 固定启动延迟 α + 传输字节 ÷ 带宽 β。小 Batch 下 α 延迟往往比带宽更要命。',
              refLessonId: '7.2',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '买 GPU 就像给物流公司挑货车：宣传单上印着几十个参数，其实真正决定大模型跑多快的只有 **5 个硬数字**——**货箱容量（VRAM GB，决定模型装不装得下）**、**卸货速度（带宽 TB/s，决定 Decode 吐字天花板）**、**真实引擎马力（Dense 稠密 TFLOPS，决定 Prefill 与大 Batch）**、**车队对讲机速度（NVLink/IB，决定多卡协同）**，以及 **油耗（TDP 功耗）**。更反直觉的是：并不是买的车越多就越快——如果一条只有 10 个包裹的线路强行派 16 辆车平分，每辆车装不满，光是对讲机喊话同步（AllReduce）的时间就比开车还长，这就是工业界著名的**“加卡反而变慢（When More GPUs Make Things Worse）”**！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '识破 GPU 参数表的头号套路——2:4 稀疏与 FP4 标称水分：',
              body: '打开很多旗舰卡官网参数表，你常看到“H100 FP16 算力 1,979 TFLOPS”或“B200 FP4 20 PFLOPS”——**千万别拿这个数字算账！**那都是开启了 2:4 结构化稀疏（强制每 4 个权重里挖空 2 个零）且拉满 Boost 频率后的营销峰值。真实大模型权重几乎都是稠密矩阵，**真正能用的算力必须直接腰斩看 Dense 数值**（H100 FP16 Dense = **989 TFLOPS**，B200 BF16 Dense = **2,250 TFLOPS**）。',
            },
            {
              lead: '一张“显存地图（The Memory Map）”看穿全球 AI 芯片三大流派：',
              body: '以横轴为 **显存容量（GB，对数）**、纵轴为 **带宽（TB/s，对数）**，画几条斜线 **全盘扫描时间 = 容量 ÷ 带宽**，所有芯片瞬间原形毕露：① **纯片上 SRAM 极速派**（Groq LPU 0.23GB@80TB/s、Cerebras WSE-3 44GB@21PB/s）：全盘扫完只要 **0.003ms**，单人延迟无敌，但单芯片容量极小，装个 70B 要拼上百颗；② **HBM 数据中心主力派**（H100/H200/B200/MI355X/Rubin/TPU/昇腾）：全盘扫描稳在 **13~40ms** 黄金区，容量与带宽最均衡；③ **GDDR/统一内存平民派**（RTX 5090 32GB@1.79TB/s、Apple M3 Ultra 512GB@0.82TB/s）：M3 Ultra 能单机塞进 671B 模型，但全盘读一遍要 **625ms**，适合个人离线玩而不适合高并发在线服务。',
            },
            {
              lead: '七级物理尺度与 NVL72 的“8 卡 → 72 卡悬崖迁移”：',
              body: 'AI 算力从 **L1 硅片 Die (~0.5kW)** → **L2 封装 Package (1~2kW)** → **L3 8卡节点 HGX (~14kW)** → **L4 整机柜 NVL72 (120~200kW)** → **L5~L7 集群/园区 (MW~GW)** 逐级放大。传统 8 卡服务器一旦扩到第 9 张卡，就必须离开 900 GB/s 的机内 NVLink 跌落到 50 GB/s 的跨机网卡（**带宽骤降 18 倍！**）。NVL72 用 9 层交换托盘和 5,000 根高速铜缆把 72 张卡焊进同一个 NVLink 域，本质上就是把那道致命的 18 倍悬崖从 8 卡推远到了 72 卡，彻底解放超大规模 MoE 专家并行。',
            },
            {
              lead: '为什么“加更多 GPU 反而变慢”？（5 大经典反直觉翻车现场）：',
              body: '① **TP 跨出机内 NVLink**：每层 2 次 AllReduce 瞬间被慢 18 倍的跨机网卡淹没，延迟不降反升；② **小模型强开大 TP**：比如 8B 模型强切 TP=8，单卡只分到 2GB 权重（搬运仅 0.6ms），但 64 次 AllReduce 的 α 启动延迟就吃掉 1~2ms，通信反客为主；③ **开太多 DP 副本把流量摊太薄**：原本 1 张卡攒 32 并发吃满算力，硬拆 4 份每张卡只剩 8 并发，退回低效带宽区；④ **低并发用 PP（流水线并行）**：单请求穿 4 张卡零提速，还白交跨卡激活值传输费；⑤ **低 Batch 开大 EP（专家并行）**：每个专家只分到 1~2 个 Token 算力全空，却要付昂贵的全局 All-to-All 快递费。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '多卡并行扩展（TP / PP / DP / EP）避坑决策卡',
          problem: '团队花双倍预算把推理节点从 4 卡扩到 8 卡甚至 16 卡，结果单用户延迟（TPOT）没变快，甚至整机每百万 Token 成本反而飙升了 60%。',
          why: '张量并行（TP）每层强制插入 2 次同步 AllReduce；一旦单卡权重已经很小，或跨出单机 NVLink 域，固定延迟 α 与跨机带宽断崖会瞬间吞噬计算切分红利。',
          fix: '死守铁律：**能单卡放得下且满足 SLO 就绝不切 TP**（优先开多副本 DP 提总吞吐）；必须切 TP 时死锁单机 NVLink 域（≤8 卡，或 NVL72 内）；跨机扩展优先选 PP 或 PD 分离。',
          tradeoffs: '不切 TP 时单用户极限吐字速度受限于单卡带宽（如 H100 跑 70B INT4 约 60~75 tok/s），若业务强要求单用户 150 tok/s 以上才值得花通信税上 TP=4/8。',
          whenToUse: '模型装不进单卡，或单卡 KV 空间不足导致高并发 OOM，或业务硬性要求压低单用户极速 TTFT/TPOT 时。',
          whenNotToUse: '8B~14B 小模型强开 TP=8，或没有 NVLink 只有 PCIe/以太网却盲目开大 TP。',
        },
        {
          type: 'table',
          title: '核心对比表 · 选卡 5 大真指标与“加卡反而变慢”排查矩阵',
          headers: ['翻车现象 / 选卡陷阱', '常见误区', '底层物理真相', '工程师正确姿势'],
          rows: [
            ['盲信参数表算力峰值', '拿官网 1979 TF (2:4 Sparse) 算 Prefill', '开源 LLM 权重基本稠密，真实算力直接腰斩', '一律查 **Dense** BF16/FP8 TFLOPS，再乘 0.65 实效'],
            ['只看容量不看带宽', '512GB 统一内存比 80GB H100 强 6 倍？', '全盘扫描时间 625ms vs 24ms，吐字慢 26 倍', '在显存地图上同时盯住容量（装得下）与带宽（跑得快）'],
            ['TP 跨出 8 卡节点', '70B 切 TP=16 跨两台 HGX 追求极速', '跨机带宽骤降 18×，160 次 AllReduce 卡死', 'TP 锁死单机 NVLink（≤8 卡），跨机改用 PP 或 DP'],
            ['过度拆分 DP 副本', '低峰期留 8 副本，每卡只跑 Batch=2', '单卡算术强度暴跌，成本翻倍却吃不满屋顶', '按需缩容攒够 Batch，让每张在役卡尽量靠近脊点'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：10 秒判断某张卡能不能打你的模型',
          content:
            '拿到一张新卡规格书，立刻做两道心算：① **装不装得下**：`权重体积 × 1.3 ≤ 单卡显存`（留 30% 给 KV 与激活）；② **单字极限多快**：`单卡有效带宽(0.75×标称) ÷ 权重体积`。比如 RTX 5090（32GB / 1.79 TB/s）跑 32B INT4（权重 16GB），能稳装下且单用户极限高达 `1340 ÷ 16 ≈ 84 tok/s`，难怪被称为“平民算力平权神卡”；而若换到带宽仅 273 GB/s 的端侧统一内存盒，哪怕显存 128GB，同样 32B INT4 也只有 `~13 tok/s`！\n核心工程表达：选卡决策须联合显存地图（Capacity × Bandwidth / Read-All Time）、Dense 真实算力与域内互连拓扑（NVLink vs NIC 18× 断崖），严防通信 α–β 开销压倒计算切分收益。',
        },
        {
          type: 'quiz',
          question:
            '思考题：某团队把一个 14B INT4 模型（权重约 7.5 GB）部署在 4 张 H100（NVLink 互连）上。方案 A 是跑 4 个独立单卡副本（DP=4）；方案 B 是把 4 张卡拼成一个 TP=4 实例。在高并发（100 QPS）业务下，哪种方案的每百万 Token 成本更低？为什么？',
          answer:
            '方案 A（DP=4）的单位成本明显更低、总吞吐更高！因为 7.5 GB 权重轻松装进单张 80GB H100，还剩 60+ GB 给海量 KV Cache。方案 B（TP=4）不仅白白多交每层 2 次 NVLink AllReduce 同步开销（且 4 张卡必须锁步等待最慢的请求），在相同 100 QPS 流量下还把总吞吐的通信税放大了；只有在业务强要求单用户极致超低延迟（如 TPOT < 5ms）时，才值得牺牲成本换 TP=4。',
        },
      ],
    },
  ],
};
