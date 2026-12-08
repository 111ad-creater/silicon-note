export const module8 = {
  id: 'module-8',
  number: '08',
  title: '模块八：性能剖析、排障实战与算力经济学',
  perspectiveTag: '工程师实战视角',
  shortDesc: '落地你的核心职业目标：看懂性能体检报告、熟练用剖析工具揪出气泡与故障、算清每百万 Token 的真实商业账单。',
  accent: 'emerald',
  lessons: [
    {
      id: '8.1',
      title: '8.1 性能“体检指标”全解（TTFT / TPOT / MFU / MBU）',
      isCore: true,
      tier: 'fundamental',
      readTime: '8 分钟',
      tags: ['核心主线', 'TTFT', 'TPOT', 'Goodput', 'MFU/MBU'],
      goal: '分清用户体验指标（TTFT/TPOT/ITL）、商业盈利指标（Goodput 帕累托前沿）与硬件物理榨干率（MFU vs HFU vs MBU）的精确算式与诊断边界。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'TTFT / TPOT / ITL',
              brief: '首字延迟（Prefill + 排队）、平均每字耗时（整段生成均值）与逐字间隔（Inter-Token Latency，暴露单步卡顿毛刺）。',
              refLessonId: '5.1',
            },
            {
              term: 'Goodput & Pareto Frontier',
              brief: '仅统计同时满足 TTFT 与 TPOT 服务等级目标（SLO）的有效吞吐；不同并发下的“交互流畅度 vs 单位吞吐”最优边界即帕累托前沿。',
              refLessonId: '5.9',
            },
            {
              term: 'MFU vs HFU',
              brief: '模型算力利用率（Model FLOPs Utilization，只算前反向有效计算 6ND）vs 硬件算力利用率（Hardware FLOPs Utilization，含重计算开销）。',
              refLessonId: '3.4',
            },
            {
              term: 'MBU (Memory Bandwidth Util)',
              brief: '显存带宽利用率：Decode 阶段算力本就吃不满，衡量推理内核写得好不好的唯一真标尺是 MBU（能压到 70%~85% 即顶级）。',
              refLessonId: '2.2',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '给大模型做性能剖析，绝不能拍脑袋说“感觉有点卡”，而要像三甲医院解读体检报告一样，把复杂系统拆进 **三层硬核指标体系**：面向用户的交互体感（**TTFT / TPOT / ITL**）、面向商业账单的达标产能（**Throughput vs Goodput**），以及面向芯片物理天花板的压榨效率（**MFU** 看计算大脑、**MBU** 看显存走廊）。用错指标就会闹大笑话——比如盯着 Decode 阶段的 MFU 只有 3% 拼命优化矩阵算子，其实此时 HBM 带宽 **MBU 早已逼近 82% 物理极限**！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '用户体验延迟三剑客（TTFT / TPOT / ITL）：',
              body: '**TTFT（Time To First Token）** 包含请求排队 + Prompt Prefill 耗时，对话类业务通常要求短文本 < 300ms、长文本 < 2s；**TPOT（Time Per Output Token）** 是整句输出平均每字间隔，通常红线 < 35~50ms（即 20~30 tok/s，稳超人眼阅读速率）。更精细的生产监控还会盯 **ITL（Inter-Token Latency）的 P99**：即便平均 TPOT 仅 25ms，若中途插队进来一条巨型 Prefill 让某一步停顿 800ms，用户照样感到明显“卡壳”。',
            },
            {
              lead: '吞吐 vs 有效吞吐（Throughput vs Goodput）与帕累托前沿：',
              body: '盲目调大并发 Batch 能把系统裸吞吐（Tokens/s）刷得极其好看，代价是单用户 TPOT 从 25ms 恶化到 180ms、客户直接弃用！**Goodput（SLO-Compliant Throughput）** 才是衡量推理系统赚钱能力的黄金标尺——只计入在 `TTFT ≤ SLO_1` 且 `TPOT ≤ SLO_2` 双红线内达标的请求产出。将“每用户吐字速度（Interactivity）”作横轴、“每卡总吞吐（Throughput/GPU）”作纵轴，连成的最优包络线就是 **Pareto Frontier（帕累托前沿）**：优秀的架构优化（FP8、MLA、PD 分离）能把整条曲线向右上方整体推移。',
            },
            {
              lead: '计算压榨率：MFU（Model FLOPs Utilization）vs HFU：',
              body: '按 PaLM 经典估算，稠密 Transformer 每训练 1 个 Token 需 `6N` 次有效浮点运算（前向 `2N` + 反向 `4N`，长序列加注意力项 `12·L·H·S`）。`MFU = 实际有效模型算力 ÷ 芯片 Dense 理论峰值算力`（**严禁用 2:4 稀疏峰值当分母！**）。开启激活重计算（Activation Checkpointing）后，GPU 实际多干了约 `2N` 的前向复算，把这部分算进去叫 **HFU**——MFU 衡量算法推进效率（H100 集群 40%~60% 已属世界顶尖），HFU 衡量硬件电路是否真跑满。',
            },
            {
              lead: '访存压榨率：MBU（Memory Bandwidth Utilization）：',
              body: '自回归 Decode 阶段每生成一个 Token，必须把整份模型权重 + 当前批次全部活跃 KV Cache 从 HBM 完整扫进片上 SRAM 一次，公式为 `MBU = (权重字节 + 活跃 KV 字节) ÷ (单步耗时 × 芯片峰值 HBM 带宽)`。在 Batch 较小时 Decode 处于 Roofline 左侧严重 Memory-Bound 区，MFU 天生不到 5%，**此时盯紧 MBU（达到 70%~85% 即逼近物理极限）**才能准确判断 Kernel 与引擎是否还有优化余地。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '业务场景性能指标优先级与调优方向决策卡',
          problem: '团队同时维护在线对话 API、代码补全 Agent 和夜间离线批量数据标注三类业务，照搬同一套 vLLM 参数导致不是在线 P99 超标，就是离线吞吐浪费了一半显卡。',
          why: '不同业务位于“延迟 vs 吞吐”帕累托前沿的不同锚点：交互型业务受 SLO 硬红线锁死（优先保 Goodput 与 ITL P99），而离线批处理无交互延迟约束（优先拉满 MFU 与总吞吐）。',
          fix: '**在线交互/代码补全**：严控 TTFT/TPOT SLO，优先上机内 TP + FP8/W4A16 + Chunked Prefill + Prefix Cache 推高 Goodput；**离线批处理（Batch Inference）**：撤掉不必要的大 TP 改开多副本 DP，拉满 `max_num_batched_tokens` 把算术强度推过脊点冲极限总吞吐；**训练任务**：盯死 MFU × ETTR 乘积。',
          tradeoffs: '面向极速交互做大 TP（如 TP=8）能把单用户吐字推到 120+ tok/s，但因通信税与碎片，每卡最高总吞吐通常比单卡 DP 低 20%~35%。',
          whenToUse: '立项定 SLA/SLO 红线、向管理层汇报压测成果或制定不同业务集群的混部/隔离策略时。',
          whenNotToUse: '只拿裸吞吐（忽略延迟）去验收在线聊天服务，或拿 Batch=1 单人延迟去验收离线批量打标集群。',
        },
        {
          type: 'code',
          title: '纸面算账：70B 模型训练 MFU 与 FP8 Decode 推理 MBU 精确计算脚本',
          filename: 'metrics_mfu_mbu_calc.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 1. 训练 MFU 核算：8x H100 (单卡 BF16 Dense=989 TFLOPS) 训 70B 模型，实测全机 2,600 tok/s
n_params, n_gpus, peak_bf16_tf = 70e9, 8, 989.0
achieved_tps = 2600.0
model_flops_per_sec = 6 * n_params * achieved_tps              # 6ND 公式 (忽略短序列 Attn 项)
mfu = model_flops_per_sec / (n_gpus * peak_bf16_tf * 1e12) * 100

# 2. Decode MBU 核算：单机 4x H100 (TP=4, 聚合 HBM3=13.4 TB/s) 跑 70B FP8 (权重 70GB)
# 并发 Batch=32, 平均上下文 4096 (GQA 8 KV-heads -> 约 0.32 MB/token -> 32*4096*0.32MB ≈ 41.9 GB KV)
weight_gb, kv_gb = 70.0, 41.9
agg_hbm_gbs = 4 * 3350.0                                       # 13,400 GB/s
measured_tpot_ms = 11.2                                        # 实测每步 11.2 ms (~89 tok/s/user)
mbu = (weight_gb + kv_gb) / (measured_tpot_ms / 1000.0) / agg_hbm_gbs * 100
goodput_tps = 32 * (1000.0 / measured_tpot_ms)                 # 满足 TPOT<30ms SLO 的有效吞吐

print(f"70B 训练实测 MFU = {mfu:.1f}% (目标优秀线: 45%~55%)")
print(f"70B FP8 Decode MBU = {mbu:.1f}% | 达标 Goodput = {goodput_tps:.0f} tok/s (单用户 {1000/measured_tpot_ms:.1f} tok/s)")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 大模型性能体检核心指标与物理判定线',
          headers: ['体检指标', '核心计算口径', '所属视角', '生产级优秀参考线'],
          rows: [
            ['TTFT', '排队耗时 + Prefill 耗时', '用户体验（首字响应）', '短 Prompt < 300ms，长文 < 2s'],
            ['TPOT / ITL', 'Decode 每输出 1 Token 间隔', '用户体验（流式顺滑度）', '均值 < 30~50ms，ITL P99 无长毛刺'],
            ['Goodput', '满足双 SLO 红线下的最大 Tokens/s', '商业盈利核心（帕累托前沿）', '越高越好（直接定 $/1M Tokens）'],
            ['MFU / HFU', '有效 `6ND` FLOPs ÷ Dense 峰值算力', '计算压榨率（训练 / Prefill）', '40% ~ 60%+（通信与非矩阵算子限顶）'],
            ['MBU', '(权重 + 活跃 KV 字节) ÷ (TPOT × HBM)', '带宽压榨率（Decode 推理）', '70% ~ 85%+（逼近 HBM 物理极限）'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：用帕累托前沿与物理标尺说话',
          content:
            '记住延迟（TTFT / TPOT / ITL）与吞吐（Throughput）是一对天生的“跷跷板”：盲目拉大 Batch 虽能让裸吞吐虚高，却会让延迟跌穿客户红线导致 **Goodput 归零**。资深性能工程师最硬核的交付物，不是单个跑分数字，而是横跨不同并发度的 **“Interactivity vs Goodput 帕累托前沿曲线”**，并同步标注每一点的 **MFU 与 MBU**——一眼就能向业务与芯片团队证明：当前瓶颈究竟在软件调度，还是已经撞上了硬件物理屋顶！\n核心工程表达：推理与训练性能评估以 SLO 约束下的 Goodput Pareto Frontier 锚定商业产出，并以 Dense MFU（Compute-Bound）与 MBU（Memory-Bound）定量标定硬件剩余优化空间。',
        },
        {
          type: 'quiz',
          question:
            '思考题：老板问你：“我们上线了一个 70B 推理服务，单用户测速每秒能吐 60 个字，但压测开到 100 并发时，每人只剩每秒 5 个字了，怎么用指标解释并给出优化路径？”',
          answer:
            '用指标一句话讲透：并发从 1 升到 100 后，虽然系统裸总吞吐从 60 涨到了 500 tok/s，但单用户 TPOT 从 16.7ms 恶化到了 **200ms**，远远跌穿人眼流畅阅读的 SLO 红线（如 50ms），导致商业有效的 **Goodput 直接归零**！优化三步走：① 用 FP8/AWQ 量化或换 GQA/MLA 模型把单步权重+KV 搬运量砍半，直接把 MBU 对应的单字延迟腰斩；② 查是否因长 Prefill 阻塞导致 ITL 抖动，开启 Chunked Prefill 或物理 PD 分离；③ 扫出 TPOT ≤ 50ms 的最大健康并发甜点区并做 KV-Block 限流保护。',
        },
      ],
    },
    {
      id: '8.2',
      title: '8.2 剖析工具链实战（nvidia-smi 到 Nsight Systems）',
      isCore: false,
      tier: 'established',
      readTime: '9 分钟',
      tags: ['nvidia-smi', 'Nsight Systems', 'Nsight Compute', 'Profiler'],
      goal: '掌握自顶向下（Top-Down）性能剖析漏斗：识破 nvidia-smi 假满载，熟练用 nsys + NVTX 抓系统气泡、用 ncu 读懂 SOL% 与 Warp Stall Reasons，并用 py-spy 揪出 Python 宿主机瓶颈。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Top-Down Profiling Funnel',
              brief: '自顶向下排障漏斗：先宏观遥测（nvidia-smi/DCGM）→ 再系统级时间轴（nsys）→ 最后只对 Top 1~3 热点核下显微镜（ncu）。',
              refLessonId: '8.1',
            },
            {
              term: 'SOL% (Speed of Light)',
              brief: 'Nsight Compute 报告核心指标：算子达到硬件理论 Compute/Memory 峰值速率的百分比，一眼判定 Compute-Bound 还是 Memory-Bound。',
              refLessonId: '3.4',
            },
            {
              term: 'Warp Stall Reasons',
              brief: 'SM 里 Warp 为什么卡住发不出下一条指令的原因分布（如 Long Scoreboard 等显存、Barrier 等同步、LG Throttle 访存队列满）。',
              refLessonId: '4.2',
            },
            {
              term: 'NVTX Range Markers',
              brief: '在 PyTorch/C++ 代码里打的自定义语义书签（如 `nvtx.range_push("prefill_layer_0")`），让 `nsys` 百万条 Kernel 瞬间可读。',
              refLessonId: '4.1',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '给 AI 系统排障，千万别一上来就盲人摸象翻源码或硬啃 PTX 汇编，必须遵守**“三层医疗器械漏斗”**：第一层 **`nvidia-smi` / DCGM** 像体温计与血压计，1 秒确认显存、功耗和温度是否正常；第二层 **NVIDIA Nsight Systems（`nsys`）+ PyTorch Profiler** 像微秒级多导联心电图，把 CPU Python、CUDA Runtime、GPU Kernel 与 NCCL 网卡同步画在同一根时间轴上，一眼揪出大片空白 **Bubble（气泡）**；第三层 **NVIDIA Nsight Compute（`ncu`）** 才是电子显微镜，专门解剖单个最慢 Kernel 的 **SOL% Roofline、Occupancy 与 Warp Stall Reasons**。',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '破除 `nvidia-smi` 的头号骗局（假 100% GPU-Util）：',
              body: '终端里赫然写着 `GPU-Util: 100%`，新手以为算力吃满了——**大错特错！**`GPU-Util` 仅仅衡量过去采样窗口内“GPU 上至少有 1 个 Kernel 处于活跃状态的**时间占比**”。哪怕你只启动了 1 个单线程块、99% Tensor Core 都在躺平发呆等 HBM，它依然铁面无私地显示 100%！宏观判真满载必须看 **Power（是否顶近 TDP，如 H100 > 550W/700W）** 或上 DCGM 看真实 SM/Tensor 活跃率。',
            },
            {
              lead: 'Nsight Systems（`nsys`）：系统级时间轴与 NVTX 抓气泡心法：',
              body: '导出 `.nsys-rep` 打开 GUI 后，垂直对齐看 4 条轨道：**NVTX 语义层 → CPU Thread & CUDA API 层 → GPU Kernel 执行层 → NCCL 通信层**。看图三秒定性：① GPU 轨道大片空白、正上方 CPU 狂飙 `cudaLaunchKernel` 且单个 Kernel 仅几微秒 → **Kernel Launch Overhead Bound**（开 CUDA Graph / 算子融合！）；② CPU 轨道出现长条 `cudaStreamSynchronize` → **隐式同步锁**（删 `.item()` / `.cpu()`！）；③ GPU 算完停住、下方 NCCL 条孤零零在跑 → **Compute-Comm 未重叠**。',
            },
            {
              lead: 'Nsight Compute（`ncu`）：单 Kernel 显微镜（SOL% / Roofline / Warp Stalls）：',
              body: '锁定耗时占比最高的核心算子后，用 `ncu` 精准捕获该 Kernel 的单次调用（绝不能对整个训练步全抓，否则硬件回放会慢 50×~200×！）。打开报告先看 **GPU Speed Of Light (SOL%)**：若 Compute SOL=85%、Memory SOL=30% 则是健康 Compute-Bound；若 Memory SOL=82%、Compute SOL=12% 则是典型 Memory-Bound；若两者都低于 30%，说明严重 **Latency-Bound（小 Grid/低 Occupancy/同步卡死）**！接着翻 **Warp State Statistics** 看头号 **Warp Stall Reason**：`Long Scoreboard` 指向 HBM/L2 延迟没藏住、`Short Scoreboard` 指向共享内存/MUFU 依赖、`Barrier` 指向 `__syncthreads` 负载不均。',
            },
            {
              lead: 'PyTorch Profiler 与 `py-spy`（补齐 Python 宿主盲区）：',
              body: '`torch.profiler` 能直接导出带算子栈与显存峰值的 Chrome Trace；但当推理框架（如 vLLM/SGLang 调度器）卡死在纯 Python 分词、请求队列或 GIL 锁上时，CUDA 轨上只有一片死寂空白，此时祭出零侵入采样器 **`py-spy`** 生成 Python 火焰图，5 秒就能指认吃满 100% 单核 CPU 的元凶函数。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: 'GPU 性能剖析工具链自顶向下（Top-Down）选型决策卡',
          problem: '模型端到端吞吐只有理论预期的一半，团队不知道该跑 `torch.profiler`、`nsys`、`ncu` 还是 `py-spy`，甚至有人直接跑 `ncu` 把服务卡死了两小时。',
          why: '各层工具的观测粒度与运行时开销相差 4 个数量级：用显微镜（`ncu`）扫全身既慢如蜗牛又看不见 CPU/NCCL 全局气泡；用体温计（`nvidia-smi`）又根本看不出微秒级 Launch 缝隙。',
          fix: '严守 **4 步漏斗**：① 10 秒看 `nvidia-smi dmon`（查功耗/显存/温度是否异常）；② 1 分钟抓 **3~5 个迭代** 的 `nsys`（配合 `cudaProfilerApi` 避开预热期，定位气泡/同步/通信）；③ 若 GPU 空白且 CPU 满载，补跑 10 秒 `py-spy`；④ 确认 GPU 轨已严丝合缝铺满但某核心 Kernel 占 > 15% 耗时，再对该单个 Kernel 精准点射 `ncu --launch-count 1`。',
          tradeoffs: '`nsys` 开销仅 2%~5% 但不提供 SM 内部缓存命中率；`ncu` 能吐出每周期指令级指标但会反复重放 Kernel（开销 50×+），绝对禁止直接在生产线上对在线服务开启 `ncu`。',
          whenToUse: '任何大模型训练 MFU 偏低、推理 TTFT/TPOT 远逊于纸面 Roofline 预测或新算子回归调优时。',
          whenNotToUse: '未先做 Warmup 就抓全流程 Trace——前两轮全是 JIT 编译和显存分配噪音，生成几个 GB 的无用巨型文件。',
        },
        {
          type: 'code',
          title: '大厂实战命令集：nsys 精准窗口抓取 + ncu 单核点射 + py-spy 抓 Python 瓶颈',
          filename: 'nsys_ncu_recipes.sh',
          language: 'bash',
          defaultExpanded: true,
          code: `# 1. Nsight Systems (nsys): 只在 Warmup 后抓 2~3 个 step，大幅压小 .nsys-rep 体积！
#    代码里在目标迭代前后调用 torch.cuda.cudart().cudaProfilerStart() / Stop()
nsys profile \\
  --trace=cuda,nvtx,osrt,cudnn,cublas \\
  --capture-range=cudaProfilerApi \\
  --capture-range-end=stop \\
  --cuda-memory-usage=true \\
  -o llm_step_trace python train_or_infer.py

# 2. Nsight Compute (ncu): 精准点射单个热点 Kernel，跳过前 5 次预热只抓 1 次！
ncu --set full \\
  --kernel-name regex:"flash_fwd|cutlass_gemm" \\
  --launch-skip 5 --launch-count 1 \\
  -o hot_kernel_report python kernel_bench.py

# 3. py-spy: 无侵入抓取正在运行的 vLLM / 调度进程 Python 火焰图（定位 CPU/GIL 瓶颈）
py-spy record -o cpu_flame.svg --pid <VLLM_ENGINE_PID> --duration 15 --subprocesses`,
        },
        {
          type: 'table',
          title: '核心对比表 · GPU 性能剖析工具链四层对比',
          headers: ['剖析工具', '观测粒度', '运行时开销', '核心信号 / 指标', '最擅长定界的瓶颈类型'],
          rows: [
            ['`nvidia-smi` / DCGM', '秒级宏观遥测', '< 0.5%', 'VRAM、Power/TDP、SMACT、TENSO', '假满载初筛、OOM 趋势、过热降频'],
            ['`py-spy` / `perf`', '毫秒级 CPU 栈', '1% ~ 3%', 'Python/C++ 热点函数火焰图', 'Tokenizer、vLLM 调度器 GIL 瓶颈'],
            ['Nsight Systems (`nsys`)', '微秒级软硬全景', '2% ~ 5%', 'CPU/CUDA/GPU/NCCL 多轨时间轴', '**Launch 气泡、隐式同步、未重叠通信**'],
            ['Nsight Compute (`ncu`)', '单 Kernel 周期级', '50× ~ 200×', 'SOL%、Roofline、Warp Stalls、L2 命中', '单算子访存合并、Bank Conflict、低 Occupancy'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：90% 的收益藏在 nsys 时间轴里',
          content:
            '牢记“先宏观、后微观”的自顶向下排障铁律：**90% 的真实大模型线上性能退化**（DataLoader 饿死 GPU、漏开算子融合或 CUDA Graph、日志里隐式 `.item()` 同步、通信没和计算重叠），在 **Nsight Systems (`nsys`)** 时间轴里看 5 分钟就能人赃并获！只有当你把 GPU 轨上的空白气泡全填平、确认瓶颈死死落在某一个占总时长 > 15% 的重型算子内部时，才祭出 **Nsight Compute (`ncu`)** 显微镜分析 SOL% 与 Warp Stall Reasons——绝不要本末倒置一头扎进汇编里白忙一周！\n核心工程表达：性能剖析严格遵循 Top-Down Funnel——先以 `nsys` + NVTX/`py-spy` 消灭系统级 Launch 气泡、隐式同步与通信串行，再以 `ncu` SOL% 与 Warp Stall 定量攻克热点 Kernel 微架构瓶颈。',
        },
        {
          type: 'quiz',
          question:
            '思考题：你在云端 H100（满载 TDP 700W）上跑大模型推理压测，看到 `nvidia-smi` 显示 `GPU-Util: 99%`，但实时功耗（Power）只有 `210W`。请解释这一现象并说出你的下一步排查动作。',
          answer:
            '这是典型的“假满载”：`GPU-Util: 99%` 仅说明采样期间一直有 Kernel 在跑没完全空转，但 210W 远低于 700W TDP 证明核心 **Tensor Core 根本没吃饱**——GPU 要么处于极低 Batch 的严重 **Memory-Bound** 状态（全在等 HBM 搬权重），要么在密集执行海量极低算术强度的细碎小算子。下一步立刻用 `nsys profile` 抓 2 秒时间轴（同时配 `dcgmi dmon` 看 `TENSO` 与 `DRAMA` 占比），确认是应该增大并发批大小（拉高算术强度），还是做算子融合/开 CUDA Graph 消灭碎算子。',
        },
      ],
    },
    {
      id: '8.3',
      title: '8.3 典型性能故障排障手册（OOM / 气泡 / 死锁）',
      isCore: false,
      tier: 'established',
      readTime: '9 分钟',
      tags: ['OOM', 'CUDA Graph', 'NCCL Hang', '排障手册'],
      goal: '建立 CUDA OOM 与显存碎片、CPU 饿死气泡、隐式同步与 CUDA Graph、以及多卡 NCCL 通信死锁（Hang）的标准化二分排障树与一线命令库。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'CUDA Caching Allocator',
              brief: 'PyTorch 接管显存的池化分配器：向驱动预留大块 `reserved` 再细切 `allocated`；变长序列易引发碎片化，可用 `expandable_segments` 缓解。',
              refLessonId: '5.2',
            },
            {
              term: 'Implicit Host-Device Sync',
              brief: '隐式主机设备同步：看似无害的 `.item()`、`.cpu()`、`torch.nonzero()` 会强迫 GPU 清空整个异步流水线，制造巨型空白气泡。',
              refLessonId: '4.1',
            },
            {
              term: 'CUDA Graph Capture',
              brief: '把 Decode 阶段几百个微秒级小 Kernel 提前录制成一张静态硬件 DAG，推理时 CPU 只需发射 1 次，彻底消灭 Launch Overhead。',
              refLessonId: '5.7',
            },
            {
              term: 'NCCL Flight Recorder',
              brief: 'PyTorch/NCCL 内置黑匣子：死锁超时瞬间自动转储每张卡最后执行的集合通信序号与堆栈，10 秒揪出掉队的那张卡。',
              refLessonId: '7.5',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '大模型系统上线和压测时报错千奇百怪，但剥开杂乱表象，**80% 的真实事故都逃不出四大惯犯**：**① CUDA OOM 与显存碎片**、**② CPU 预处理饿死 GPU 的时间轴气泡**、**③ 隐式同步锁与微秒级 Launch Overhead**，以及 **④ 多卡 NCCL 静默死锁（Hang）**。本节是你的“一线侦探破案手册”——记住每种罪犯的第一眼指纹、验证命令和止血开关，遇到 P0 故障就能做到心不慌、手不抖、十分钟定界。',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '惯犯 1：CUDA OOM 与 Caching Allocator 显存碎片 ——',
              body: '报 OOM 先看报错信息里两个关键数字：`allocated`（实际用掉）与 `reserved`（PyTorch 分配器圈住但含空洞）。若两者都很高，是真实超容（查模型权重、KV 池 `max_model_len`、训练 Batch Size，或代码里误把带计算图的 `loss` 塞进 Python list 导致图泄漏——必须写成 `loss.detach()`）；若 `reserved` 远大于 `allocated` 却仍报 OOM，则是变长序列撕碎显存引发的 **碎片化 OOM**！立刻设环境变量 **`PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True`** 启用虚拟地址动态拼接，并用 `torch.cuda.memory._record_memory_history()` 导出时间线火焰图揪出峰值元凶。',
            },
            {
              lead: '惯犯 2：CPU 饿死 GPU（DataLoader / Tokenizer 气泡）——',
              body: '典型指纹是 `nvidia-smi` 功耗剧烈锯齿波动、`nsys` GPU 轨出现周期性宽空白。训练侧排查：拉高 `DataLoader(num_workers=8, pin_memory=True, persistent_workers=True, prefetch_factor=4)`，避免在主进程里实时解压图片/长文本；推理侧排查：把耗时的 JSON 解析、BPE 分词与流式 Detokenizer 全部剥离到独立异步进程（如 vLLM v1 多进程架构），绝不阻塞 GPU 调度循环。',
            },
            {
              lead: '惯犯 3：隐式同步锁（`.item()`）与 Kernel Launch Overhead ——',
              body: 'GPU 本靠 CPU 提前几百个算子塞满指令队列实现全速飞奔；但一句 `if loss.item() > 10:` 或 `torch.nonzero(mask)` 会触发强制 **`cudaDeviceSynchronize`**，让 GPU 流水线彻底排空停摆！排查绝招是开启 **`torch.cuda.set_sync_debug_mode("warn")`** 让框架自动报警每一处隐式同步。另一面，小 Batch Decode 阶段每个融合算子在 H100 上只跑 **3~8 µs**，而 CPU 逐个下发 `cudaLaunchKernel` 却要 **5~10 µs**——CPU 发单速度赶不上 GPU 干活！解法是 **CUDA Graph**：启动时按常见 Batch 档位（1, 2, 4, 8, 16…）提前录制静态计算图，运行时 CPU 1 条指令瞬间触发几百个 Kernel。',
            },
            {
              lead: '惯犯 4：多卡 NCCL 通信死锁 / 超时挂起（Hang）——',
              body: '最折磨人的指纹：**所有卡 `GPU-Util` 死锁在 100%（其实是在自旋死等对端信号），但训练/推理日志十几分钟纹丝不动**，直到触发 10~30 分钟 Watchdog 超时炸毁。头号元凶是 **Rank 分支不对称**（例如 Rank 0 进了早停或验证分支，少调了一次 AllReduce，剩下 7 张卡傻等到天荒地老），其次是输入张量 Shape/Dtype 不一致，或跨机防火墙/IB 网卡名（`NCCL_SOCKET_IFNAME` / `NCCL_IB_HCA`）配错。开启 **PyTorch Flight Recorder**（`TORCH_NCCL_DUMP_ON_TIMEOUT=1`）+ `NCCL_DEBUG=INFO`，超时瞬间直接打印每张卡的通信序列号，30 秒抓出哪张卡漏发了集合通信！',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '线上 OOM / 气泡 / NCCL Hang 二分定界排障决策卡',
          problem: '多机多卡任务压测到一半突然 OOM、吞吐骤降一半或彻底卡死无输出，日志堆满几万行难以入手。',
          why: '同时叠加了量化、CUDA Graph、Chunked Prefill、FSDP 与多机 RDMA 时，多变量耦合会让症状互相伪装（例如 Host 隐式同步伪装成网络慢，显存碎片伪装成显存不够）。',
          fix: '严守 **控制变量二分法**：① **OOM**：看 `allocated vs reserved` 区分真超容还是碎片，补开 `expandable_segments:True` 与显存快照；② **慢/气泡**：先开 `set_sync_debug_mode("warn")` 扫隐式同步，再抓 2 秒 `nsys` 看气泡上方是 CPU 还是 NCCL；③ **卡死 Hang**：先降到单机 2 卡复现区分“代码逻辑分支不对称”还是“跨机网络问题”，并打开 Flight Recorder 转储最后一条通信。',
          tradeoffs: '开启 `NCCL_DEBUG=INFO` 与 `CUDA_LAUNCH_BLOCKING=1` 会产生海量日志或让 GPU 退化为全串行执行，只应用于定位复现环境，严禁长期留在高吞吐生产配置里！',
          whenToUse: '遇到任何训练/推理启动失败、显存异常攀升、吞吐远低于基线或多卡无响应挂起时。',
          whenNotToUse: '未先查看基础报错栈和 `dmesg`（排查是否其实是宿主机 Exit 137 杀进程，见 8.7 课）就盲目修改分布式通信参数。',
        },
        {
          type: 'code',
          title: '一线排障军火库：显存碎片治理、隐式同步报警与 NCCL 黑匣子环境变量',
          filename: 'ai_debug_playbook.sh',
          language: 'bash',
          defaultExpanded: true,
          code: `# 1. 治理 PyTorch 变长序列显存碎片（往往立省 10%~20% 峰值显存！）
export PYTORCH_CUDA_ALLOC_CONF="expandable_segments:True"

# 2. 多卡 NCCL 死锁/超时黑匣子 (Flight Recorder) + 通信链路诊断
export TORCH_NCCL_ENABLE_MONITORING=1
export TORCH_NCCL_HEARTBEAT_TIMEOUT_SEC=180
export TORCH_NCCL_TRACE_BUFFER_SIZE=2000
export TORCH_NCCL_DUMP_ON_TIMEOUT=1
export TORCH_NCCL_DEBUG_INFO_TEMP_FILE="/tmp/nccl_trace_rank_"
export NCCL_DEBUG=WARN                     # 深入排查网络初始化时临时切为 INFO

# 3. 代码中揪出暗藏的隐式 CPU-GPU 同步（如 .item() / nonzero），排查完务必注释！
# python: torch.cuda.set_sync_debug_mode("warn")

# 4. 仅在定位异步 CUDA Illegal Memory Access 精确行号时启用（会强制串行变慢！）
# export CUDA_LAUNCH_BLOCKING=1`,
        },
        {
          type: 'table',
          title: '核心对比表 · 四大典型故障指纹与秒级修复矩阵',
          headers: ['典型故障现象', '头号嫌疑犯', '第一步验证手段', '立竿见影的修复动作'],
          rows: [
            ['CUDA OOM（`reserved >> allocated`）', 'Caching Allocator 显存碎片 / 计算图泄漏', '查 OOM 报错行 + 显存时间线快照', '设 `expandable_segments:True`、`loss.detach()`'],
            ['GPU 轨大片空白、功耗跳水', 'DataLoader 阻塞 / 隐式 `.item()` 同步', '`nsys` 时间轴 + `set_sync_debug_mode`', '删隐式同步、加 `num_workers`、`pin_memory=True`'],
            ['小 Batch 算子密如细针且缝隙多', 'CPU Kernel Launch Overhead 瓶颈', '`nsys` 见 CPU `cudaLaunchKernel` 爆满', '开启 **CUDA Graph** + 融合 Norm/RoPE 算子'],
            ['多卡 GPU-Util=100% 却彻底卡死', 'NCCL Rank 分支不对称 / RDMA 网卡配错', 'Flight Recorder 转储 + `NCCL_DEBUG=INFO`', '对齐条件分支与张量 Shape、核对 `NCCL_IB_HCA`'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：二分控制变量法是排障最高效的武器',
          content:
            '遇到任何奇葩报错或性能雪崩，除了第一时间排查隐式 `cudaDeviceSynchronize` 与显存碎片，最值钱的工程习惯是**“控制变量二分定界”**：先剥离一切高级特性，用最小模型/单卡跑出干净基线并与 Roofline 纸面值对齐；再按顺序每次**只打开一个开关**（BF16 → FP8 → CUDA Graph → Chunked Prefill → 单机 TP=8 → 多机 RDMA），每步记录 TTFT/TPOT/MFU 变化——哪一步崩了，真凶就在哪一行，绝不在十个变量里大海捞针！\n核心工程表达：复杂分布式故障治理以控制变量二分定界为纲，结合 `expandable_segments`、CUDA Graph、隐式同步检测与 NCCL Flight Recorder 实现分钟级根因闭环。',
        },
        {
          type: 'quiz',
          question:
            '思考题：为什么 vLLM / SGLang 推理引擎刚启动时，往往会停顿十几秒显示 `Capturing CUDA Graphs`？这个启动成本换来了什么关键性能收益？',
          answer:
            '在自回归 Decode 阶段（尤其小到中等 Batch），许多归一化、激活和访存算子在旗舰 GPU 上只需运行 **3~8 微秒**，甚至短于 CPU 通过驱动发射指令的 **5~10 微秒 Launch Overhead**，导致 GPU 算完干等 CPU 发单。启动期预先按不同 Batch 档位录制 **CUDA Graph** 后，推理时 CPU 只需下发 1 条图回放指令，GPU 硬件指挥官便无缝连续跑完几百个算子，能将小 Batch Decode 延迟直接压低 20%~45%！',
        },
      ],
    },
    {
      id: '8.4',
      title: '8.4 硅后评测与基准测试（MLPerf 与对照实验）',
      isCore: false,
      tier: 'established',
      readTime: '8 分钟',
      tags: ['MLPerf', 'Warmup', 'P99 延迟', '对照实验'],
      goal: '识破芯片与引擎跑分注水套路，精通 MLPerf Closed/Open 赛制与四大场景、CUDA Event 异步精准计时、锁频控温与 P95/P99 长尾评测规范。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'MLPerf Closed vs Open',
              brief: 'AI 芯片奥林匹克两大组别：Closed 严格锁死同模型、同数据集与精度底线（如 99%/99.9% 参考精度）；Open 允许改架构/稀疏。',
              refLessonId: '8.1',
            },
            {
              term: 'CUDA Event Timing',
              brief: 'GPU 是异步执行的，必须在 GPU 流内部打下 `start/end` 硬件事件并同步后求差值，才能测出真实算子耗时。',
              refLessonId: '4.1',
            },
            {
              term: 'Tail Latency (P95/P99)',
              brief: '长尾分位延迟：多轮 Agent 串行调用下，哪怕平均延迟极低，只要 P99 存在几秒卡顿，整体交互几乎必撞雷。',
              refLessonId: '8.7',
            },
            {
              term: 'Power / Clock Locking',
              brief: '压测前锁定 GPU 核心频率（`nvidia-smi -lgc`）并排空 L2 Cache，彻底消除动态加速（Boost）与热节流带来的跑分漂移。',
              refLessonId: '8.6',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '为什么两家芯片或推理框架公司测同一个 70B 大模型，各自发布会 PPT 上都能画出“领先友商 3 倍”的柱状图？因为**基准测试（Benchmarking）是整个 AI 行业猫腻最多的修罗场**：换个极短固定输入、暗开前缀缓存重复刷同一条 Prompt、拿 2:4 稀疏算力对比稠密、或者把量化精度掉到胡言乱语只报吞吐……真正专业的硅后性能评测工程师，必须手握 **MLPerf 统一裁判尺**，并能设计出**可复现、反注水、让对手挑不出任何毛病**的对照实验。',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '读懂 MLPerf（AI 芯片界的奥林匹克规则）：',
              body: '由全球芯片与云厂商共建的 **MLCommons MLPerf** 分 Training 与 Inference 两大权威榜单。其核心护城河在于 **Closed Division（闭源规范组）**：所有参赛者必须跑完全相同的参考权重与数据集，且必须通过严苛的 **精度门禁（99% 或 99.9% FP32 参考质量）**，彻底杜绝“为了刷速度把模型量化成智障”。推理侧划分四大场景：**Offline**（不限单条延迟拼极限总吞吐）、**Server**（按泊松流到达、严卡 TTFT/TPOT P99 延迟红线拼 Goodput）、**SingleStream** 与 **MultiStream**（面向端侧与边缘流）。',
            },
            {
              lead: '微基准与端到端压测的 4 条铁血军规：',
              body: '① **充分预热（Warmup）**：前 3~10 轮混杂着 CUDA Context 初始化、Triton/TorchInductor JIT 编译、cuBLAS 算法寻优与显存池扩张，必须丢弃；② **异步精准计时**：GPU 发射与执行解耦，用 Python `time.time()` 测出的只是 CPU 发单时间，微基准必须用 **`torch.cuda.Event(enable_timing=True)` + 清空 L2 Cache**（避免小张量全命中 L2 测出虚假超高带宽）；③ **控温锁频消抖**：热机后 Boost 频率会随温度滑落，严谨对比需锁死稳定频率或记录功耗/温度稳态；④ **全分布汇报（Mean / P50 / P95 / P99 / Std）**，绝不拿单一均值蒙混过关。',
            },
            {
              lead: '一眼识破发布会 PPT 常见的 4 种跑分注水套路：',
              body: '① **重复 Prompt 暗吃 Prefix Cache**：压测脚本循环发同一句问题，实际 99% Prefill 被缓存跳过，TTFT 虚高十倍；② **关闭 EOS 强行拉满输出长度**：在 Decode 上凑出虚假超高 Batch，掩盖真实长短句混合的碎片与抢占；③ **闭环固定并发伪造低延迟**（详见 8.7 课 Coordinated Omission）；④ **只报单芯片不报系统级功耗与集群扩展效率**。',
            },
            {
              lead: '大厂级硅后性能分析报告的黄金 5 段式结构：',
              body: '**① 完整可复现环境指纹**（芯片步进/驱动/CUDA/NCCL/框架 Commit/精确启动命令）→ **② 纸面 Roofline 理论天花板算账** → **③ 实测多维曲线**（TTFT/TPOT P99 vs QPS 与 Goodput 帕累托前沿）→ **④ Nsight 瓶颈归因截图**（实测与理论落差到底丢在了哪）→ **⑤ 按 ROI 排序的下一步落地优化项**。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '竞品对标与硅后基准测试方案（Offline vs Server / 防注水）决策卡',
          problem: '拿到一款新发布的国产 NPU 或新一代 GPU 样卡，需要在一周内给出客观公正的“大模型推理性价比对标报告”，避免被厂商提供的专属 Demo 脚本带偏。',
          why: '厂商默认脚本常锁定最利于自家硬件的固定 Batch、特调长度或关闭精度校验，一旦切回真实线上长短不一的泊松流量，性能可能当场腰斩。',
          fix: '强制搭建 **双轨验收基准**：① 算子级微基准（GEMM / FlashAttention / AllReduce），用 CUDA/NPU Event + L2 Flush 核对真实 Dense TFLOPS、HBM 带宽与 BusBW；② 系统级服务对标，复用 **真实脱敏业务输入/输出长度分布**，禁用重复 Prompt 缓存作弊，分别跑 **Offline 极限吞吐** 与 **Server 开环泊松 Goodput（P99 SLO）**，并附 50 条样本的 Logprob/精度核对。',
          tradeoffs: '严谨的锁频、L2 清理与多 QPS 开环扫点会把单次测试时间从 10 分钟拉长到 2~3 小时，但换来的是能直接指导千万级硬件采购拍板的铁证数据。',
          whenToUse: '新芯片硅后 Bring-up 验收、硬件采购 POC 选型、升级推理引擎（vLLM/SGLang/TensorRT-LLM）或发布对外技术博客前。',
          whenNotToUse: '仅做快速功能冒烟测试（Smoke Test）——功能验证先跑通几条样本即可，不必耗时锁频扫全曲线。',
        },
        {
          type: 'code',
          title: '教科书级 GPU 微基准脚本：Warmup + L2 Cache 清空 + CUDA Event + P99 统计',
          filename: 'cuda_event_benchmark.py',
          language: 'python',
          defaultExpanded: true,
          code: `import torch, numpy as np

def bench_kernel_ms(fn, warmup=10, iters=50, flush_l2=True):
    # 准备一块大于 H100 50MB L2 Cache 的缓冲，每次迭代前刷空 L2 防止虚假热缓存红利！
    l2_buf = torch.empty(int(64e6 // 4), dtype=torch.int32, device="cuda") if flush_l2 else None

    for _ in range(warmup):
        fn()
    torch.cuda.synchronize()

    times_ms = []
    for _ in range(iters):
        if flush_l2:
            l2_buf.zero_()                 # 强制冲刷 L2 Cache，测出真实冷读 HBM 性能
        start = torch.cuda.Event(enable_timing=True)
        end = torch.cuda.Event(enable_timing=True)
        start.record()
        fn()
        end.record()
        torch.cuda.synchronize()           # 等待事件完成，避免测成 CPU 发射耗时
        times_ms.append(start.elapsed_time(end))

    arr = np.array(times_ms)
    return {"mean": arr.mean(), "p50": np.median(arr), "p95": np.percentile(arr, 95), "p99": np.percentile(arr, 99)}

# 示例：测量 4096x4096 BF16 GEMM 真实 Dense TFLOPS
a = torch.randn(4096, 4096, dtype=torch.bfloat16, device="cuda")
b = torch.randn(4096, 4096, dtype=torch.bfloat16, device="cuda")
stats = bench_kernel_ms(lambda: torch.matmul(a, b))
tflops = (2 * 4096**3) / (stats["p50"] * 1e-3) / 1e12
print(f"P50={stats['p50']:.3f}ms | P99={stats['p99']:.3f}ms | 实测 Dense 算力={tflops:.1f} TFLOPS")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 跑分注水踩坑 vs 工业级严谨评测规范',
          headers: ['常见注水 / 新手踩坑', '导致的失真后果', 'MLPerf / 大厂专业规范'],
          rows: [
            ['不做 Warmup 直接测第 1 轮', '混入 JIT 编译与上下文初始化，慢 10×', '先空跑 5~10 轮预热，稳定后再采 ≥ 30 轮'],
            ['用 `time.time()` 测异步 GPU', '测出的仅是 CPU 下发耗时，算力虚高爆表', '采用 `torch.cuda.Event` + `synchronize()`'],
            ['小算子不刷 L2 / 重复同 Prompt', '全命中片上 L2 或 Prefix Cache，数据失真', '微基准刷空 L2；端到端用随机唯一前缀防缓存作弊'],
            ['只汇报 Mean 均值不看分布', '彻底掩盖 Prefill 阻塞与 GC 导致的卡顿毛刺', '必报 Mean、P50、P95、P99 及测试环境全指纹'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：把跑分变成不可辩驳的工程铁证',
          content:
            '无论是在公司做新芯片硅后 POC，还是自己租云端 GPU 打造求职作品集，只要死守 **Warmup + CUDA Event/L2 Flush + 真实分布防缓存作弊 + P99 长尾** 四条军规，并把实测曲线叠在你的第一性原理 Roofline 理论天花板旁边——这份自带环境指纹、误差棒与瓶颈归因的评测报告，瞬间就能把你和只会跑几行 Demo 脚本的普通调用者拉开代差！\n核心工程表达：可信硅后基准测试遵循 MLPerf 精度与场景约束，以 Warmup、CUDA Event 异步打点、L2/缓存卫生与 P95/P99 分位数构建可复现的软硬对照基准。',
        },
        {
          type: 'quiz',
          question:
            '思考题：为什么在现代 Coding Agent 或多轮对话服务评测中，工程师往往比平均值（Mean）更紧张 P99 延迟（最慢 1% 请求的耗时）？请算一笔概率账。',
          answer:
            '现代复杂 Agent 完成一次编码或深度检索任务，往往需要连续发起 **20 次** 大模型调用（每次又包含上百步流式吐字）。假设单次调用的 P99 存在 5 秒毛刺（1% 概率撞上），那么用户在 20 次串行调用里至少撞上一次卡顿的概率高达 `1 - 0.99²⁰ ≈ 18.2%`——几乎每 5 个任务就有 1 个卡壳！而且 P99 正是暴露长 Prefill 阻塞、KV Cache 抢占换出（Preemption）或主机垃圾回收停顿最灵敏的探针。',
        },
      ],
    },
    {
      id: '8.5',
      title: '8.5 算力经济学与“算力平权”（TCO 与百万 Token 成本）',
      isCore: false,
      tier: 'established',
      readTime: '9 分钟',
      tags: ['TCO', '百万 Token 成本', '算力平权', '商业闭环'],
      goal: '打通技术与商业的终极闭环：拆解 AI 集群 CapEx 与 PUE 电费 OpEx，精算含昼夜波谷折扣的 $/1M Input & Output Tokens 单位经济账，看懂算力平权三大乘数杠杆。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'CapEx vs OpEx',
              brief: '资本性支出（GPU 服务器、IB 交换机、光模块与液冷基建，按 3~4 年折旧）vs 运营支出（机柜电费、制冷与运维人力）。',
              refLessonId: '7.6',
            },
            {
              term: 'PUE (Power Usage Effectiveness)',
              brief: '数据中心总耗电 ÷ IT 设备耗电：传统风冷机房约 1.4~1.5，先进直液冷（DLC）机房可压至 1.10~1.15，直接省出巨额电费。',
              refLessonId: '2.5',
            },
            {
              term: 'Token Unit Economics',
              brief: '每百万 Token 硬件成本（$/1M Tokens）= 机器每小时全口径 TCO ÷ 每小时达标产出 Goodput（百万 Token），分 Input 与 Output 分别核算。',
              refLessonId: '8.1',
            },
            {
              term: 'Diurnal Utilization (昼夜利用率)',
              brief: '线上流量存在明显早晚波峰波谷，若不做离线混部或弹性缩容，全天平均有效利用率往往仅 40%~60%，真实单价直接翻倍。',
              refLessonId: '8.7',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '所有的硅片微架构创新、低精度量化与推理引擎压榨，最终都要接受商业世界最冰冷的一道终极拷问：**“每生成 100 万个高质量 Token，真实全口径成本到底是多少美元（$/1M Tokens）？”** 算清这笔包含显卡折旧、液冷 **PUE** 电费、网络摊销与昼夜利用率的 **TCO（Total Cost of Ownership）** 账单，你不仅能听懂 CTO 和投资人的语言，更能看穿过去三年大模型 API 降价百倍背后的工程奇迹——**算力平权（Compute Democratization）**。',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: 'AI 智算中心全口径 TCO 拆解（买卡绝不是全部！）：',
              body: '一台满配 8×H100/B200 服务器，**CapEx** 除了 GPU 节点本体（$25万~$45万），还必须分摊昂贵的 400G/800G 网卡、Fat-Tree 交换机、每根上千美元的光模块、高性能存储与 3~4 年直线折旧；**OpEx** 则是吞金巨兽——一台 10.2 kW 的 8 卡风冷节点按 PUE=1.35 折算真实用电 13.8 kW，按工业电价 $0.10/kWh 算，3 年电费加机柜托管与运维就能占到整机 3 年 TCO 的 **25%~35%**（高密度 NVL72 液冷机柜功率高达 120 kW，直接倒逼全行业转向低 PUE 液冷）。',
            },
            {
              lead: '每百万 Token 成本公式与“昼夜波谷折扣”现实：',
              body: '核心公式：`$/1M Tokens = 每小时全口径 TCO ÷ (单机峰值 Goodput × 实际全天平均利用率 × 3600 ÷ 10^6)`。新手算账常漏掉**昼夜波峰波谷（Diurnal Cycle）**：白班高峰 100% 跑满、凌晨 3 点只有 15% 流量，全天平均利用率可能只有 **50%**——这意味着你实际每百万 Token 硬件成本比“满载纸面值”整整**贵了一倍**！因此头部大厂把夜间波谷算力拿去跑异步 Batch API、数据合成或 RL Rollout，是比优化算子更直接的降本杀招。',
            },
            {
              lead: '为什么 Output Token 比 Input Token 贵 3× ~ 5×？（物理定价逻辑）：',
              body: '打开任意大模型 API 价目表，Output 单价通常是 Input 的 3~5 倍，这完全由底层物理决定：Input（Prefill）处于高算术强度的 **Compute-Bound** 区，几千个 Token 一次前向并行吃满 Tensor Core，单 Token 硬件耗时极短；而 Output（Decode）处于 **Memory-Bandwidth-Bound** 区，不仅逐字串行搬运整份权重，还得在生成期间长期霸占昂贵的 HBM KV Cache 槽位。再加上 **Prefix Cache** 命中后 Input 几乎免算，输入与输出的真实硬件成本差距进一步拉大。',
            },
            {
              lead: '驱动“算力平权”的三大乘数杠杆（3 年暴跌 100× 的秘密）：',
              body: '同等智商的大模型推理价格三年跌去两个数量级，靠的绝不是摩尔定律单点进步，而是三股力量相乘：**① 算法与架构杠杆**（MoE 稀疏激活 + GQA/MLA 压缩 KV + 蒸馏，直接砍 5×~10× 计算与访存）；**② 芯片与精度杠杆**（BF16 → FP8 → NVFP4 + 高能效多元算力打破溢价，Perf/Watt 提 2×~4×）；**③ 推理系统杠杆**（PagedAttention + Continuous Batching + PD 分离 + 投机采样，把同卡 Goodput 榨高 3×~8×）。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '企业算力部署“调商用 API vs 云端租卡 vs 自建集群”经济决策卡',
          problem: '业务日消耗 Token 量快速增长，老板犹豫该继续调大厂 API、去公有云按小时租 GPU 自行部署开源模型，还是砸钱采购物理集群自建机房。',
          why: '三种模式的核心差异在于“固定资产利用率风险”与“工程团队固定成本”：并发极低时自租 GPU 全天闲置，单 Token 成本反而比 API 贵 5 倍；并发巨大且稳定时，API 溢价会吞掉毛利。',
          fix: '按日均消耗与利用率分段拍板：① **探索期 / 流量波动大（平均利用率 < 25%）**：直接调商用 API（含 Batch 半价与 Prompt Cache 折扣），零固定闲置成本；② **成长期（能喂饱 ≥ 2~4 台 8 卡节点且利用率 > 50%）**：云端包年包月租卡 + vLLM/SGLang 部署开源权重（如 DeepSeek/Qwen FP8），综合成本往往比闭源 API 低 60%+；③ **超大规模稳态业务（≥ 256 卡、3 年可见度）**：自建/托管低 PUE 液冷集群摊薄 CapEx。',
          tradeoffs: '自部署虽能把单位硬件成本打穿地板，但必须把 AI Infra 运维人力、峰值冗余 Buffer（应对突发流量防雪崩）与模型迭代切换成本一并计入真实 TCO。',
          whenToUse: '制定年度算力预算、评估量化/PD 分离项目商业 ROI，或回答“买新卡 B200 还是买二手 H100 更划算”时。',
          whenNotToUse: '只拿单卡峰值硬件租价除以理论最高吞吐做 PPT，忽略 50% 昼夜利用率和 30% 网络/机房分摊。',
        },
        {
          type: 'code',
          title: '算力经济学精算器：8×H100 节点 3 年全口径 TCO 与 $/1M Output Tokens 灵敏度分析',
          filename: 'tco_token_economics.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 1. 8x H100 节点 3 年全口径 TCO (CapEx + OpEx)
server_and_net_capex = 320_000.0        # 服务器 + 分摊 IB 交换机/光模块/存储 ($)
years, hours_per_year = 3, 8760
it_power_kw, pue, elec_per_kwh = 10.2, 1.35, 0.10
colo_ops_per_yr = 18_000.0              # 机柜托管 + 运维人力分摊 ($/年)

elec_3yr = it_power_kw * pue * hours_per_year * years * elec_per_kwh
total_tco_3yr = server_and_net_capex + elec_3yr + colo_ops_per_yr * years
hourly_all_in = total_tco_3yr / (hours_per_year * years)       # ~$15.6 / 小时 (整机 8 卡)

# 2. 对比系统调优前 (1,000 tok/s) vs 调优后 (4,000 tok/s) 在 55% 真实昼夜利用率下的单价
avg_util = 0.55
for label, peak_goodput in [("优化前基线 (BF16 朴素)", 1000), ("优化后 (FP8+PD分离+前缀缓存)", 4000)]:
    eff_m_tok_per_hr = (peak_goodput * avg_util * 3600) / 1e6
    cost_per_1m = hourly_all_in / eff_m_tok_per_hr
    print(f"{label:28s} | 全口径时租=\${hourly_all_in:.2f} | 有效产出={eff_m_tok_per_hr:5.2f}M/hr -> \${cost_per_1m:.2f} / 1M Output")
print(f"3年电费占比={elec_3yr/total_tco_3yr*100:.1f}% | 调优后直降 75% 单位算力成本！")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 算力降本三大乘数杠杆与 TCO 成本结构',
          headers: ['降本杠杆 / 成本项', '核心技术与基建抓手', 'TCO 占比或降本乘数', '工程师直接发力点'],
          rows: [
            ['算法与架构杠杆', 'MoE 稀疏激活 + GQA/MLA + 蒸馏', '砍掉 **5× ~ 10×** 算力与 KV 体积', '模型选型与架构协同评审'],
            ['芯片与精度杠杆', 'BF16 → FP8 → NVFP4 + 液冷低 PUE', 'Perf/Watt 提升 **2× ~ 4×**', '无损低精度量化校准与新卡选型'],
            ['推理系统杠杆', 'PagedAttention + PD 分离 + 投机采样', '同卡 Goodput 拉升 **3× ~ 8×**', '压榨 MBU/MFU、清碎片、保 P99'],
            ['集群真实利用率杠杆', '昼夜波谷离线混部 + 弹性缩容', '实效单价直接再降 **30% ~ 50%**', '潮汐调度、Prefix 亲和路由与按需扩缩'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：把每一分 MBU 提升兑现为真金白银',
          content:
            '算清 AI Infra 商业账的终极公式就是 **TCO / PUE / $/1M Tokens**：把 3 年硬件与网络 CapEx 折旧、机房 PUE 电费 OpEx 全部摊进每卡每小时租金，再除以 SLO 约束与昼夜利用率下的有效 Goodput。在千卡规模下，当你把集群 Decode MBU 从 40% 压榨到 75%、把显存碎片清零让并发翻倍，你不是在写枯燥的底层代码——你是在帮公司每年省下数百万美元算力账单，直接把每百万 Token 成本打下来一半！\n核心工程表达：算力经济学的最终标尺是以全口径 TCO（CapEx 折旧 + PUE OpEx）与昼夜实际 Goodput 核算 $/1M Tokens，将底层架构、精度与系统优化直接转化为商业毛利。',
        },
        {
          type: 'quiz',
          question:
            '思考题：假设一台 8 卡 GPU 服务器的综合成本（含折旧、机柜、网络分摊与电费）折合每小时 20 美元。在满足延迟红线与 100% 满载压测下，经你调优后整机有效输出吞吐从 1,000 tok/s 提升至 4,000 tok/s；若计入线上 50% 的全天昼夜平均利用率，真实每百万 Output Token 硬件成本分别从多少降到了多少？',
          answer:
            '满载理论账：优化前每小时产出 `1,000 × 3,600 = 3.6M Tokens`，单价 `$20 ÷ 3.6 ≈ $5.56 / 1M`；优化后产出 `14.4M Tokens`，单价降至 `$1.39 / 1M`（直降 75%！）。计入 **50% 昼夜平均利用率** 的真实线上账：有效产出折半，成本分别对应从 **`$11.11 / 1M` 降至 `$2.78 / 1M`**——这正是为什么大厂既要拼死压榨系统 Goodput，又要拼死用离线混部填满凌晨波谷！',
        },
      ],
    },
    {
      id: '8.6',
      title: '8.6 多卡真听诊器（DCGM / nccl-tests / RDMA）、硅后 DVFS 与招聘避坑雷达',
      isCore: true,
      tier: 'established',
      readTime: '10 分钟',
      tags: ['核心主线', 'DCGM', 'nccl-tests', 'DVFS 热节流', '硅后验证', 'JD 避坑'],
      goal: '掌握 Principal 级硬件听诊器：用 DCGM 硬件计数器戳穿假 100% Util、用 nccl-tests/ib_write_bw 定界多卡裸带宽、用 DVFS 功耗物理破案热节流，并练就 10 秒识破招聘 JD 陷阱的雷达。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'DCGM Profiling Counters',
              brief: 'NVIDIA 数据中心 GPU 硬件级遥测计数器：`SMACT`（SM 真活跃）、`TENSO`（Tensor Pipe 占比）、`DRAMA`（HBM 真带宽占比）。',
              refLessonId: '8.2',
            },
            {
              term: 'nccl-tests & ib_write_bw',
              brief: '多卡裸通信体检双雄：前者测集合通信 `BusBW`，后者测单口 GPUDirect RDMA 裸带宽，30 秒隔离“硬件网慢 vs 代码写慢”。',
              refLessonId: '7.2',
            },
            {
              term: 'DVFS & Thermal Throttling',
              brief: '动态调压调频（`P_dyn = α·C·V²·f`）；结温逼近 83~85℃ 红线时芯片自动降压降频保命，瞬间制造万卡慢节点。',
              refLessonId: '1.6',
            },
            {
              term: 'Pre-Silicon DV vs Post-Silicon',
              brief: '硅前数字验证（写 SV/UVM 跑 RTL 仿真）vs 硅后 Bring-up / 架构建模 / AI Infra（真芯片上调系统与性能，0 Verilog）。',
              refLessonId: '4.6',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '新手盯着 `nvidia-smi` 的 `GPU-Util: 100%` 就欢呼显卡吃满了，殊不知那是业内最大的视觉骗局！真正的 Principal 级系统与硅后工程师手握**三件硬核听诊器**：用 **`dcgmi dmon`** 直读硬件 Tensor Pipe 与 HBM 真实占比看穿假满载，用 **`nccl-tests` + `ib_write_bw`** 30 秒定界多卡 RDMA 裸链路，用 **DVFS 功耗方程与 `Clocks Throttle Reasons`** 一秒破案热节流降频；同时在求职战场上也能凭 10 秒直觉识破“硅前 SV/UVM”“服务器画主板”“传统家电节能”等 JD 文字游戏！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: 'DCGM 硬件真听诊器（戳穿假 100% GPU-Util 骗局）：',
              body: '`nvidia-smi` 的 `GPU-Util` 只是时间采样占比，哪怕只激活了 1 个 SM 在等显存也报 100%。生产集群标配 **NVIDIA DCGM（Data Center GPU Manager）** 的硬件性能计数器（需打开 Profiling 模块）：**`SMACT (1002)`** 看全卡 132 个 SM 真正干活的比例，**`TENSO (1004)`** 看 Tensor Core 矩阵管线真实活跃率，**`DRAMA (1005)`** 看 HBM 内存接口真忙闲度，**`NVLTX/RX (1009/1010)`** 看 NVLink 实时吞吐——四个数字一摆，是计算满载、带宽吃满还是空转摸鱼，当场原形毕露！',
            },
            {
              lead: '多卡互连裸测速（GPUDirect RDMA + `nccl-tests` / `ib_write_bw`）：',
              body: '**GPUDirect RDMA** 实现网卡绕过 OS 与 CPU 内存直读写远端 GPU HBM（Zero-Copy & Kernel-Bypass）。但机房里光模块老化、网卡固件版本错配、PCIe ACS 未关（强制流量绕道 CPU Root Complex！）都会让跨机带宽直接腰斩。排查多机训练慢的铁血第一动作：**别翻 PyTorch 代码，先花 30 秒跑 `all_reduce_perf` / `alltoall_perf` 与 `ib_write_bw --use_cuda=0`**！若裸机 `BusBW` 连标称的 75% 都不到，直接提单给网络/机房团队；若裸带宽满血达标，立刻把矛头 100% 锁死在业务框架上。',
            },
            {
              lead: '硅后 Bring-up、DVFS 物理功耗方程与热节流（Thermal Throttling）：',
              body: '芯片总功耗 `P = P_dyn + P_static = α·C·V²·f + I_leak(T)·V`：动态功耗与电压**平方**成正比（降压 10% + 降频 10% 可狂省约 **27%** 动态功耗，这就是 **DVFS** 能效甜点原理），而静态漏电随硅片温度呈**指数暴涨**！一旦散热异常导致结温逼近 83~85℃ 红线，芯片硬件保护机制会立刻触发 **`SW Thermal Slowdown`** 或 **`HW Power Brake`** 强行砍频率。执行 `nvidia-smi -q -d PERFORMANCE` 检查 `Clocks Throttle Reasons`，只要看到 `Active`，一秒破案慢节点真凶！',
            },
            {
              lead: 'IC/EE 背景转型 AI 芯片系统的招聘 JD 避坑雷达：',
              body: '很多本科/硕士同学明明想冲 **AI 芯片架构建模、NPU 高性能计算、硅后 Bring-up 性能分析或 AI Infra**，却因不熟行业黑话投进了毫不相干的坑岗！牢记四大红旗词：看到 **`SV + UVM + VCS/Verdi`** 是硅前数字验证（天天写 RTL 波形）；看到 **`原理图 + 高速 PCB Layout`** 是服务器主板硬件岗；看到 **`空调/冷库节能 + BRD`** 是挂 AI 名头的传统业务岗。学会用关键词精准锁定发挥“芯片物理直觉 + 系统排障”的黄金赛道。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '多机集群性能异常“三步硬定界（DCGM → nccl-tests → DVFS）”决策卡',
          problem: '同一份大模型训练/推理代码搬到新交付的 32 卡集群上，吞吐突然比老集群慢了 40%，业务组和运维组互相甩锅。',
          why: '新集群交付阶段最常潜伏三类底层硬伤：PCIe ACS 未关/网卡亲和错配导致 RDMA 降速、个别卡液冷/硅脂不良触发热节流降频、或算子回退导致假 100% Util。',
          fix: '按顺序 3 分钟一锤定音：① 跑 `dcgmi dmon` 查 `TENSO` / `DRAMA` 确认真瓶颈维度；② 跑 `nvidia-smi -q -d PERFORMANCE` 全群扫一遍有没有卡亮起 `Thermal / Power Slowdown Active`；③ 跑 `nccl-tests (all_reduce_perf)` 与 `ib_write_bw --use_cuda` 核对机内/跨机裸 BusBW 与 `nvidia-smi topo -m` 拓扑亲和性。',
          tradeoffs: '`nccl-tests` 需独占待测 GPU 链路，通常在集群上线验收（Burn-in）或维护窗口执行；线上运行期间则靠低开销的 `dcgmi` Exporter 持续写入 Prometheus/Grafana 监控大盘。',
          whenToUse: '新采购/租用 GPU 集群入网验收（Burn-in）、排查跨机扩展效率异常或定位隐蔽热降频慢节点时。',
          whenNotToUse: '单机小模型代码逻辑报错（Syntax/Shape Error）——硬件体检解决的是“跑得慢/硬件劣化”，不是修业务逻辑 Bug。',
        },
        {
          type: 'code',
          title: 'Principal 硬件听诊器四连击：DCGM 真计数 + nccl-tests + RDMA + DVFS 降频排查',
          filename: 'dcgm_nccl_dvfs_stethoscope.sh',
          language: 'bash',
          defaultExpanded: true,
          code: `# 1. DCGM 硬件真听诊器：实时输出 Power(155)、Temp(150)、SMACT(1002)、TENSO(1004)、DRAMA(1005)
dcgmi dmon -e 155,150,1001,1002,1004,1005,1009,1010 -d 1000

# 2. 一秒排查热节流 / 功耗撞墙降频 + 核对 GPU-NIC 拓扑亲和性 (PIX 最优)
nvidia-smi -q -d PERFORMANCE | grep -A 12 "Clocks Throttle Reasons"
nvidia-smi topo -m

# 3. 多卡集合通信裸带宽体检 (8 卡机内 NVLink，看末尾 avg busbw 是否逼近 ~380 GB/s)
mpirun -np 8 ./build/all_reduce_perf -b 8M -e 1G -f 2 -g 1

# 4. 跨机 GPUDirect RDMA 单口裸带宽验证（Server 端与 Client 端分别运行）
# Server: ib_write_bw -d mlx5_0 --use_cuda=0 -F --report_gbits
# Client: ib_write_bw -d mlx5_0 --use_cuda=0 -F --report_gbits <SERVER_IP>`,
        },
        {
          type: 'table',
          title: '核心对比表 · 高级排障命令与选岗扫雷清单',
          headers: ['高级排障 / 选岗维度', '核心命令 / 红旗避坑词', '一眼破案结论'],
          rows: [
            ['假满载与热节流破案', '`dcgmi dmon -e 155,150,1002,1004,1005` | `nvidia-smi -q -d PERFORMANCE`', 'Util=99% 但 `TENSO`/`DRAMA` 双低 = 假满载；`SW Thermal Slowdown: Active` = 热节流降频'],
            ['多卡裸带宽与拓扑定界', '`nccl-tests (all_reduce_perf)` | `ib_write_bw --use_cuda` | `topo -m`', '先测裸 BusBW 30 秒定界“网慢还是代码慢”；查 `topo -m` 确认 GPU 与 NIC 为 `PIX` 亲和'],
            ['梦中情岗精准搜索词', 'GPU架构建模 / NPU高性能计算 / AI Infra / AI芯片性能分析 / 硅后验证', '0 Verilog/模拟电路，吃满 IC 背景 + 排障直觉，直击算力平权核心赛道'],
            ['招聘文字陷阱黑名单', 'SV+UVM+VCS/Verdi；硬件架构师(PCB Layout)；物流BRD；空调冰箱节能', '遇到这 4 类红旗词直接划走，绝不踩硅前验证或非芯片系统岗的坑'],
          ],
        },
        {
          type: 'jd_radar',
          title: 'JD 关键词避坑雷达（6 题互动判别小测验）',
          subtitle: '遇到下面 6 条真实招聘 JD 关键词描述，判断该「冲 ✅」还是「逃 ❌」（点击即时判分）',
          items: [
            {
              id: 'jd-1',
              role: 'GPU 架构师 / 架构建模工程师',
              snippet: '熟悉 C++/SystemC/Python，负责 AI 负载建模（Workload Characterization）、性能瓶颈定位与软硬件接口抽象设计，无需编写 RTL。',
              verdict: 'go',
              reason: '冲 ✅！纯正 GPU 架构建模与系统性能方向，完美发挥 IC 背景 + AI 系统直觉，不碰 Verilog。',
            },
            {
              id: 'jd-2',
              role: 'AI 芯片数字验证工程师（Pre-Silicon DV）',
              snippet: '精通 SystemVerilog 与 UVM 验证方法学，熟练使用 VCS、Verdi 进行 RTL 波形调试与覆盖率收敛。',
              verdict: 'run',
              reason: '逃 ❌！这是典型的“硅前数字验证（Pre-Silicon DV）”岗位，天天写 SV/UVM 看 RTL 波形，偏离 AI 系统与性能分析主线。',
            },
            {
              id: 'jd-3',
              role: 'NPU 高性能计算 / 推理系统优化工程师',
              snippet: '负责将 vLLM / SGLang / ONNX 大模型适配至自研 NPU，使用 Profiler 排查算子回退、驱动下发瓶颈并做竞品对标。',
              verdict: 'go',
              reason: '冲 ✅！国产 NPU 软件栈与大模型推理优化的核心岗位，4.6/5.7 课技能直接对口。',
            },
            {
              id: 'jd-4',
              role: '资深硬件系统架构师（Server Hardware）',
              snippet: '负责 AI 服务器整机供电方案、原理图设计与高速 PCB Layout 评审，熟悉电源芯片选型与信号完整性。',
              verdict: 'run',
              reason: '逃 ❌！名字叫“硬件架构师”，实际是服务器主板/PCB 画板子岗位，不是芯片架构或算力系统。',
            },
            {
              id: 'jd-5',
              role: 'AI Infra / 集群性能分析工程师',
              snippet: '精通 Nsight Systems / DCGM / nccl-tests 集群性能剖析，优化大规模 MoE 推理吞吐、Goodput 与 P99 长尾延迟。',
              verdict: 'go',
              reason: '冲 ✅！AI Infra 黄金赛道，直接用 Roofline、Nsight、nccl-tests 与算力经济学撬动业务降本。',
            },
            {
              id: 'jd-6',
              role: 'AI 能耗算法工程师（某传统家电大厂）',
              snippet: '基于强化学习优化商用空调压缩机与冷库冰箱的群控节能调度，熟悉 BRD 需求文档撰写与家电嵌入式固件联调。',
              verdict: 'run',
              reason: '逃 ❌！挂着“AI 能耗优化”名头，实际是空调冰箱控温或传统业务 BRD，与 AI 芯片/算力系统毫无关系。',
            },
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '面试必杀问答储备',
          copyText: `nvidia-smi dmon -s pucm\nnvidia-smi -q -d PERFORMANCE | grep -A 10 "Clocks Throttle Reasons"`,
          content:
            '问：「`nvidia-smi` 显示 GPU 利用率 99%，是不是显卡已经跑满了？」\n答：「不是！那只是时间窗口内至少有 1 个 Kernel 活跃的时间占比。判断真满载必须看四合一：实时功耗是否接近 TDP、用 `dcgmi dmon` 看 `SMACT / TENSO / DRAMA` 真实硬件占比、用 `Clocks Throttle Reasons` 排除 DVFS 热节流，以及用 Nsight Systems (`nsys`) 看时间轴有没有发射气泡。」\n核心工程表达：真实硬件压榨诊断严禁轻信单一 `GPU-Util` 指标，须联合 TDP 功耗、DCGM Profiling Counters、`Clocks Throttle Reasons` 与 `nccl-tests`/`nsys` 交叉印证。',
        },
        {
          type: 'quiz',
          question:
            '思考题：为什么排查多机多卡训练变慢时，资深 AI Infra 工程师的第一反应不是去翻几万行 PyTorch 业务代码，而是先花 30 秒跑一遍 `nccl-tests` 和 `ib_write_bw --use_cuda`？',
          answer:
            '这是经典的“硬件/软件二分定界排障思维”：花 30 秒跑官方标准裸测速 `nccl-tests` 和 `ib_write_bw --use_cuda`，如果裸机 AllReduce `BusBW` 或单口 GPUDirect RDMA 带宽都只有理论值的 20%~40%，说明是机房交换机 ECN 失调、PCIe ACS 未关、光模块劣化或驱动/拓扑错配等底层硬伤，翻三天业务代码也白搭；反之若裸带宽满血达标，就立刻排除基础设施嫌疑，把精力 100% 集中在并行切分、Overlap 与业务算子上！',
        },
      ],
    },
    {
      id: '8.7',
      title: '8.7 生产级压测防骗、6 类 OOM 破案与推理正确性（开环压测 / Exit 137 / 隐蔽 Bug）',
      isCore: true,
      tier: 'established',
      readTime: '8 分钟',
      tags: ['核心主线', '开环压测', 'Coordinated Omission', 'Exit Code 137', 'Batch Invariance', 'KV限流'],
      goal: '补齐上线前最后三块拼图：识破闭环压测“协调遗漏”骗局、秒分 6 种真假 OOM（含无报错 Exit 137 杀进程），并排查模型静默变傻与批大小漂移 Bug。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Coordinated Omission',
              brief: '协调遗漏：闭环压测等上一个请求返回才发下一个，服务器变慢时压测端也跟着放慢脚步，彻底掩盖真实排队雪崩。',
              refLessonId: '5.7',
            },
            {
              term: 'Exit Code 137',
              brief: 'Linux 进程收到 SIGKILL (128+9) 被强杀的退出码——在容器里 99% 是主机 RAM 爆了（Host OOM），且绝不会打印 Python 报错栈！',
              refLessonId: '4.7',
            },
            {
              term: 'Batch Invariance',
              brief: '批不变性：同一条 Prompt 单独跑和拼在 Batch=32 里跑，因浮点加法不满足结合律，算出的 Logits 尾数可能略有差异。',
              refLessonId: '3.1',
            },
            {
              term: 'KV-Block Rate Limit',
              brief: '按在途 KV 块数与加权 Token 限流，而不是按“每分钟请求数（RPM）”限流——因为 1 个 64K 请求顶几百个短请求。',
              refLessonId: '5.2',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '很多推理服务在测试环境跑分“丝滑无比”，一上线就 P99 炸穿、容器莫名重启（连一行 Python 报错都没留下），或者用户吐槽“你们升级引擎后模型突然变笨了”。这三大惨案背后分别藏着生产系统的三个隐形杀手：**骗人的闭环压测**、**6 种长得完全不一样的 OOM**，以及**悄悄改坏输出分布的静默正确性 Bug**。真正值钱的 AI Infra 工程师，不只追求跑得快，更要保证**测得真、死得明、算得对**！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '开环 vs 闭环压测与“协调遗漏（Coordinated Omission）”骗局：',
              body: '新手写压测脚本最爱开 16 个线程 `while True: send_request()`（闭环模式）。听起来很合理，但一旦 GPU 卡顿 2 秒，这 16 个线程全都在原地干等响应，没人继续发新请求——**排队队列永远不会堆积**，你测出来的延迟曲线永远一片祥和！真实线上用户根本不管你服务器卡没卡，照样按 **泊松到达率（Open-Loop，如 20 req/s）** 往里涌。只有用开环压测才能准确撞出系统的**真实延迟拐点（Latency Knee）**和 **SLO 达标 Goodput**。',
            },
            {
              lead: '6 类 OOM 破案图谱（别再把所有崩溃都怪给显存不够！）：',
              body: '线上 OOM 一共分 6 种：① **启动期 OOM**（权重 + 静态 KV 池 > 显存）；② **极端长请求尖刺 OOM**（某次输入超长导致临时激活值突破预热估算）；③ **负载下显存泄露/未计入缓冲 OOM**；④ **运行数小时后的碎片化/泄露 OOM**；⑤ **最阴险的 Host OOM（Exit Code 137）**：容器 cgroup CPU 内存被权重加载或 CPU Offload 吃光，Linux 内核直接发 `SIGKILL` 瞬间抹杀进程，**没有任何 Python Traceback**；⑥ **非显存 CUDA 报错伪装成 OOM**。顺手再避一个容器巨坑：`os.cpu_count()` 在 Docker 里读到的是宿主机 64 核而非容器 2 核配额，OpenMP 狂开 64 线程直接触发 **CFS CPU Throttling** 卡死！',
            },
            {
              lead: '线上防雪崩铁律：按“在途 KV 块”限流，别按 RPM 限流！',
              body: '传统 Web 网关爱按 `Requests Per Minute (RPM)` 限流，但大模型里 1 条 64K 长输入消耗的显存和算力，可以是 1 条 100 字闲聊的 **600 倍以上**！一旦几十个长请求同时钻过 RPM 网关，显存瞬间打满触发大面积 KV 抢占重算（Preemption Storm）。生产网关必须按 **加权 Token（输入/输出分别计权）+ 实时在途 KV Block 占用率** 做准入控制（Admission Control）。',
            },
            {
              lead: '推理正确性与“同构阶梯（Ladder of Sameness）”：为什么升级引擎后模型变傻了？',
              body: '就算把 `temperature=0`，同一条 Prompt 单独跑和拼在 Batch=32 里跑，偶尔也会吐出不一样的词——因为计算机浮点加法不满足结合律 `(a+b)+c ≠ a+(b+c)`，不同 Batch 下 cuBLAS 切块累加顺序不同，叫 **非批不变性（Non-Batch-Invariance）**，在 Top-1/Top-2 概率极接近时就会翻转选词，这是正常物理漂移。真正致命的是**静默正确性 Bug**：比如升级引擎后 **Chat Template 少了个换行符**、**Tokenizer 吞掉前缀空格**、**量化缩放因子写错**或 **Top-K 算子越界**——服务照样 200 OK 极速吐字，但质量暴跌！上线前必须跑 **Logprob / KL 散度回归测试**（对比基准 BF16 与新量化/新引擎的逐词概率分布差异）。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '线上推理上线前“测得真 + 算得对”验收决策卡',
          problem: '离线跑分吞吐翻倍、显存稳如老狗，但一发到生产环境就频繁出现 137 重启、高峰期 P99 飙到 10 秒，或客户投诉回答质量莫名退化。',
          why: '闭环压测掩盖了排队雪崩；容器 cgroup 内存/CPU 配额被忽略；且缺少 Logprob 级自动化精度门禁，导致模板或量化 Bug 静默逃逸。',
          fix: '强制执行三道上线门禁：① 用开环泊松流（如 `vllm bench serve --request-rate`）扫出 SLO 拐点；② 检查 `dmesg` / cgroup 配额并显式锁死 `OMP_NUM_THREADS`；③ 跑 50 条黄金样本的 Logits KL 散度回归。',
          tradeoffs: '开环扫点 + KL 回归会多花 20~30 分钟 CI 验收时间，但能把 90% 的线上 P0 事故拦在发版之前。',
          whenToUse: '任何新模型上架、量化切换（BF16→FP8/INT4/FP4）、升级 vLLM/SGLang 版本或替换自定义 Triton/FlashInfer 算子前。',
          whenNotToUse: '无例外——哪怕是快速原型，也至少要核对 Chat Template 与 5 条样本的 Logprob 一致性。',
        },
        {
          type: 'code',
          title: '生产级开环压测 + 容器 cgroup / Exit 137 极速排障命令集',
          filename: 'prod_bench_and_cgroup_check.sh',
          language: 'bash',
          defaultExpanded: true,
          code: `# 1. 正确的开环泊松压测（固定到达率 --request-rate，绝不搞闭环自欺欺人！）
vllm bench serve \\
  --backend vllm --model Qwen/Qwen2.5-7B-Instruct \\
  --request-rate 8.0 --num-prompts 300 \\
  --random-input-len 2048 --random-output-len 256

# 2. 容器无 Python 报错突然重启 (Exit Code 137)？立刻查 Host OOM Killer！
kubectl describe pod <pod-name> | grep -E "Reason|Exit Code|OOMKilled"
dmesg -T | grep -i -E "killed process|out of memory" | tail -n 10

# 3. 排查容器 CFS CPU 限流（os.cpu_count() 误读宿主机核数导致线程爆炸）
cat /sys/fs/cgroup/cpu.stat | grep nr_throttled
export OMP_NUM_THREADS=4   # 显式对齐容器真实 CPU 配额！`,
        },
        {
          type: 'table',
          title: '核心对比表 · 6 类 OOM 与推理正确性静默 Bug 速查表',
          headers: ['故障类型', '典型症状（第一眼线索）', '真凶根因', '秒级定位与修复'],
          rows: [
            ['① 启动期 GPU OOM', '加载完模型刚建 KV 池立刻报 CUDA OOM', '权重 + `--gpu-memory-utilization` 超物理显存', '下调 `--max-model-len` 或换 FP8/AWQ 量化'],
            ['② 极端请求尖刺 OOM', '平时正常，偶发某条超长请求瞬间崩盘', '未开启 Chunked Prefill，单步激活值炸表', '开 `--enable-chunked-prefill` 限制单步 Token 预算'],
            ['⑤ 容器 Host OOM (137)', '进程瞬间蒸发，**零 Python 报错栈**，退出码 137', '主机 RAM 超 cgroup 上限被内核 SIGKILL 强杀', '查 `dmesg` / `OOMKilled`，用 safetensors mmap 降加载峰值'],
            ['CFS CPU 限流卡顿', 'GPU 功耗很低，但接口吞吐像挤牙膏', '容器内 OpenMP 按宿主机 64 核开线程被 CFS 砍停', '查 `cpu.stat` `nr_throttled`，设 `OMP_NUM_THREADS`'],
            ['静默质量退化 Bug', '速度极快不报错，但回答胡言乱语/格式全乱', 'Chat Template / Tokenizer / 量化缩放因子写错', '对比基准引擎逐 Token Logprob & KL 散度回归'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：真实单 Token 成本的“6 层效率漏斗”',
          content:
            '算一笔扎心的账：你租了一张标价 $3/小时的 H100，为什么最终每百万 Token 的真实成本比纸面理论贵了 5~8 倍？因为真实产出要连续过 6 层折扣：**① 分配率（Allocation，卡有没有排上业务）× ② 可用率（Availability，剔除宕机重启）× ③ 占用率（Occupancy，昼夜波峰波谷平均负载）× ④ 硬件实效（Useful Work，真实 MBU/MFU 仅 65%）× ⑤ 合格产出（Goodput，剔除超 SLO 废单）× ⑥ 缓存杠杆（Prefix Cache 命中率）**！把前缀命中率从 20% 提至 85%、把波谷弹性缩容做好，往往比手写一个月汇编算子省下的钱多十倍！\n核心工程表达：生产级推理交付须以开环泊松 Goodput、KV-Block 准入控制、cgroup/Exit 137 治理与 Logprob/KL 正确性回归构成完整闭环。',
        },
        {
          type: 'quiz',
          question:
            '思考题：你的 vLLM 服务跑在 Kubernetes 80GB H100 容器里，压测到一半进程突然退出，终端里**一行 CUDA 或 Python 报错堆栈都没有**，Pod 状态显示 `Exit Code 137`。请问最可能是什么原因？第一步该查什么？',
          answer:
            '99% 是 **容器 Host OOM（主机 CPU 内存爆了）**，而不是 GPU 显存爆了！Exit Code `137 = 128 + 9` 代表进程被 Linux 内核 cgroup 直接发送 `SIGKILL` 强制秒杀，进程根本来不及打印 Python Traceback。常见诱因是加载大模型权重时主机内存翻倍、开启了过大的 CPU KV Offload 缓冲，或并发分词缓存失控。第一步立刻执行 `kubectl describe pod` 确认 `OOMKilled`，并配合 `dmesg -T | grep -i oom` 核对容器内存 Limit 与实际主机内存峰值。',
        },
      ],
    },
  ],
};
