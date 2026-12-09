export const WALKTHROUGHS_PART2 = {
  '4.1#1': {
    steps: [
      { part: '① 查 PyTorch Dispatcher 分发表', explain: '用 python -c 调用底层 _dispatch_dump("aten::mm")，把同一个矩阵乘注册在 CPU、CUDA、Autograd 的路由表打印出来。' },
      { part: '② 反汇编 GPU 真实机器码 SASS', explain: '用 cuobjdump --dump-sass 拆开编译好的二进制，直接看到 GPU 硬件真执行的 HMMA（Tensor Core 乘加）和 LDG（显存读取）指令。' },
    ],
    terms: [
      { token: 'SASS vs PTX', meaning: 'PTX 是虚拟中间汇编，SASS 才是具体显卡架构最终执行的真机器指令' },
    ],
    watch: '上机在 Linux CUDA 环境看一遍输出，建立“Python 一行 a @ b 到底是怎么落成硬件 HMMA 指令”的全链路直觉。',
  },

  '4.2#1': {
    steps: [
      { part: '① 按行切分任务 pid = tl.program_id(0)', explain: '每个 Triton Program 承包一整行向量（1 个 Token 的隐藏维），用 tl.arange(0, BLOCK) 生成整行下标。' },
      { part: '② 一次读进片上算完 RMSNorm', explain: '用 tl.load 带 mask 把整行一次性搬进片上寄存器，在片上完成平方→求均值→rsqrt→乘权重，全程不落回 HBM。' },
      { part: '③ 一次写回 HBM', explain: '用 tl.store 把最终归一化结果一次写回全局显存，把原来 5 个 PyTorch 小算子的 10 次 HBM 读写压到仅 1 读 1 写。' },
    ],
    terms: [
      { token: 'BLOCK: tl.constexpr', meaning: '编译期常量分块大小（必须是 2 的幂），让编译器展开寄存器布局' },
      { token: 'mask = cols < N', meaning: '防越界向量掩码，超出列宽的位置自动用 other=0.0 填充不踩内存' },
    ],
    watch: '上机在 WSL2/Colab 对比该 30 行 Triton Kernel 与原生 PyTorch 组合算子的耗时与带宽达成率。',
  },

  '4.2#2': {
    steps: [
      { part: '① 上半段 CUDA C++（单线程视角）', explain: '每个线程算自己那 1 个标量下标 idx = blockIdx.x * blockDim.x + threadIdx.x，靠标量 if (idx < n) 防越界。' },
      { part: '② 下半段 Triton（整块向量视角）', explain: '一个 Program 直接处理 BLOCK 个元素 offs = pid * BLOCK + tl.arange(0, BLOCK)，靠向量掩码 mask = offs < n 防越界。' },
    ],
    terms: [
      { token: 'SIMT vs SPMD Block', meaning: 'CUDA 写单线程逻辑，Triton 写整块向量逻辑（由编译器自动分配线程与 SMEM）' },
    ],
    watch: '不用急着上机，先在 iPad 上把这两段逐行对应背下来，能互相口译就算彻底打通 GPU 编程心智模型。',
  },

  '4.3#1': {
    steps: [
      { part: '① 计算未融合 3 步 HBM 搬运量', explain: 'Residual Add + RMSNorm + Cast 拆成 3 个独立 Kernel 时，每步都要把中间结果写回 HBM 再被下一个 Kernel 读出，产生 6~8 倍显存读写。' },
      { part: '② 对比融合后 1 读 1 写收益', explain: '把中间结果全锁在寄存器/SRAM 里不落盘，定量算出融合带来的 2.5×~4× 延迟收益（纯带宽账单）。' },
    ],
    terms: [
      { token: 'Operator Fusion（算子融合）', meaning: '把相邻访存密集小算子合进 1 个 Kernel，省掉中间写回 HBM 的路费' },
    ],
    watch: '上机把序列长度和隐藏维调大，观察搬运字节数与理论加速比（几乎恒定只取决于省掉的访存次数）。',
  },

  '4.4#1': {
    steps: [
      { part: '① 用 torch.compile 捕获计算图', explain: '把多个连续小算子送进 Inductor 编译器自动融合生成 Triton 代码，并演示如何排查图断裂。' },
      { part: '② 对比 Eager vs Compile/CUDA Graph', explain: '用标准 Warmup + CUDA Event 测出编译前后端到端延迟，验证编译器把多核融成单核的实测威力。' },
    ],
    terms: [
      { token: 'TorchDynamo / Inductor', meaning: 'PyTorch 2.x 的抓图前端（Dynamo）与生成 Triton/C++ 核函数的后端（Inductor）' },
    ],
    watch: '上机带环境变量 TORCH_LOGS="output_code" 跑一遍，直接偷看编译器自动替你生成的专业级 Triton 代码。',
  },

  '4.4#2': {
    steps: [
      { part: '① 反例 bad_fn 触发图断裂', explain: '在函数里写 if y.sum().item() > 0: 强迫 CPU 等 GPU 算完并做 Python 分支，导致 Dynamo 被迫把计算图一劈两半。' },
      { part: '② 正例 good_fn 用 torch.where 保整图', explain: '改用张量级条件选择 torch.where(cond, a, b)，用 torch._dynamo.explain() 验证断裂次数从 1 降为 0。' },
    ],
    terms: [
      { token: 'torch._dynamo.explain()', meaning: 'PyTorch 官方图断裂体检器，精准告诉你整张图被劈成了几段、断在哪一行' },
    ],
    watch: '上机亲眼确认 bad_fn 图断裂=1、good_fn 图断裂=0，以后写模型绝不再乱写 .item() 进 if 条件。',
  },

  '4.5#1': {
    steps: [
      { part: '① 构造非方阵 / 奇数维 GEMM 扫频表', explain: '故意避开厂商 PPT 最爱秀的 4096×4096 标准方阵，覆盖 Decode 瘦高矩阵（M=1, 8, 16）与非对齐尺寸。' },
      { part: '② 计算各尺寸真实 MFU', explain: '自动打印不同形状下有效 TFLOPS 与峰值占比，教你做芯片 POC 评测时一眼戳穿“只调优了 Benchmark 方阵”的假象。' },
    ],
    terms: [
      { token: '瘦高矩阵（Tall-Skinny GEMM）', meaning: 'Decode 阶段 Batch 很小时形如 [8, 4096] × [4096, 4096] 的极端矩阵形状' },
    ],
    watch: '上机在 RTX 4060 跑一遍扫频，对比 M=16 与 M=4096 的 MFU 落差，直觉感瞬间拉满。',
  },

  '4.6#1': {
    steps: [
      { part: '① 用 torch_npu.profiler 抓昇腾热点', explain: '在昇腾 NPU 上采集 ACL/AI Core 执行轨，揪出因算子不支持而静默回退到慢速 Host CPU 的节点。' },
      { part: '② 替换为昇腾原生融合算子', explain: '把零散 PyTorch 写法替换为 torch_npu.npu_rms_norm / npu_fusion_attention，消除 Host-Device 往返搬运与等待气泡。' },
    ],
    terms: [
      { token: '算子回退（CPU Fallback）', meaning: '异构 NPU 不支持某冷门算子时悄悄把张量拷回 CPU 算完再拷回，直接拖慢十倍' },
    ],
    watch: '上机（有昇腾卡或魔搭 NPU 环境时）重点对比替换原生融合算子前后的 Task Wait 气泡缩减幅度。',
  },

  '4.7#1': {
    steps: [
      { part: '① NUMA 拓扑核验与 numactl 绑核', explain: '先查 nvidia-smi topo -m 找到每张 GPU 亲和的 CPU 节点，再用 numactl 锁死本地内存避免跨路通信。' },
      { part: '② py-spy 零侵入抓 Python CPU 火焰图', explain: '不停服直接附着正在跑的推理进程采样 30 秒，生成 SVG 火焰图揪出 Tokenizer/JSON/调度锁热点。' },
    ],
    terms: [
      { token: 'py-spy record -o flame.svg', meaning: '生产环境抓 Python CPU 瓶颈最安全的采样火焰图工具，几乎零开销' },
    ],
    watch: '上机在 Linux 终端把 py-spy 跑在任意 Python 脚本上，用浏览器点开 flame.svg 学会看“最宽的平顶山”。',
  },

  '4.8#1': {
    steps: [
      { part: '① 手写 Triton Fused SwiGLU 核函数', explain: '1 个 Kernel 同时读 gate 和 up，在寄存器里原地算 gate * sigmoid(gate) * up 并一次写回，省掉中间激活落盘（总访存 3 个张量而非 6 个）。' },
      { part: '② 手写 Triton Fused LayerNorm 核函数', explain: '1 个 Program 承包 1 行：片上求均值、方差、归一化、乘 weight 加 bias 一气呵成。' },
      { part: '③ 数值对齐 + 有效带宽实测（含 Windows 自动回退）', explain: '用 allclose 验证与 PyTorch 参考误差 <1e-2，再用总读写字节 ÷ 耗时算出有效 GB/s；无 Triton 时自动展示 PyTorch Eager 基准。' },
    ],
    terms: [
      { token: 'tl.sigmoid(g) * g * u', meaning: 'SwiGLU 激活的片上融合计算，零中间 HBM 写回' },
      { token: '有效带宽 (GB/s)', meaning: '衡量 Memory-Bound 算子写得好不好的终极指标：越接近 2.2 实测带宽天花板越强' },
    ],
    watch: '上机先在 Windows 跑看 PyTorch 基线带宽，再去 WSL2/Colab 激活两段 Triton 核，亲眼看 SwiGLU 带宽冲上显卡极限。',
  },

  '4.8#2': {
    steps: [
      { part: '① Init() 切分 AI Core 视图 + 申双缓冲队列', explain: '用 GetBlockIdx() 拿到当前 AI Core 负责的全局显存段（GlobalTensor），并在片上 Unified Buffer 为输入/输出注册 BUFFER_NUM=2 乒乓队列（TQue）。' },
      { part: '② Process() 三段式显式流水线循环', explain: '对每个 Tile 依次调 CopyIn(MTE2 搬数进 UB) → Compute(Vector 核原地算 Silu+Mul) → CopyOut(MTE3 写回 HBM)，靠双缓冲让搬运与计算重叠。' },
      { part: '③ extern "C" __global__ __aicore__ 入口', explain: '昇腾核函数的标准 C++ 导出入口，实例化类并执行 Init + Process。' },
    ],
    terms: [
      { token: 'TQue<QuePosition::VECIN, 2>', meaning: '昇腾片上 Unified Buffer 乒乓双缓冲队列（2 块交替，一块算时另一块搬）' },
      { token: 'GlobalTensor vs LocalTensor', meaning: '前者指向片外 HBM，后者指向 AI Core 片上高速 UB，搬运必须显式 DataCopy' },
    ],
    watch: '在 iPad 上对照 4.8#1 的 Triton SwiGLU 读一遍，彻底记住 GPU（隐式缓存+上万线程）与昇腾（显式 UB 队列+三段流水）的核心差异。',
  },

  '5.1#1': {
    steps: [
      { part: '① 分别计算 Prefill 与 Decode 的算术强度', explain: '代入 Llama-3-70B BF16 参数：Prefill 一次算几千 Token 算术强度高达几百（算力主导），Decode 一次只算 1 个新 Token 算术强度逼近 1（纯显存带宽主导）。' },
      { part: '② 估算单步 TTFT 与 TPOT 下界', explain: '清晰打印两个阶段分别受谁制约，解释为什么大模型首字延迟看算力、吐字速度看显存带宽。' },
    ],
    terms: [
      { token: 'Prefill vs Decode 双相性', meaning: 'LLM 推理天生割裂为两个物理特性完全相反的阶段' },
    ],
    watch: '上机把输入长度 S 从 512 改到 32768，看 Prefill 耗时如何随 S 变长而飙升。',
  },

  '5.1#2': {
    steps: [
      { part: '① register_buffer 预分配静态 KV 缓存', explain: '在 __init__ 一次性开好 [1, n_heads, max_seq, head_dim] 零张量，避免 Decode 每步用 torch.cat 触发 O(S²) 重分配拷贝。' },
      { part: '② 原地切片写入 + is_causal=(S > 1) 细节', explain: '新算出的 k/v 直接原地填入 k_cache[:, :, start_pos:end_pos]；Prefill 开因果掩码，单步 Decode 必须关掉因果掩码才能看到全量历史 KV。' },
      { part: '③ 与全量重算逐元素比对验真', explain: '先 Prefill 前 10 Token 再逐步 Decode 第 11、12 Token，与整段一次性前向比对误差 <1e-6。' },
    ],
    terms: [
      { token: 'is_causal=(S > 1)', meaning: '面试高频暗坑：Decode 步 Q 长为 1、K 长为 S，若误开 is_causal=True 会算错！' },
      { token: 'k_cache[:, :, pos:end] = k', meaning: '原地切片更新缓存，O(1) 零内存重分配' },
    ],
    watch: '上机运行确认 max_diff ≈ 1e-7，并试着把 is_causal 强改 True 亲眼看误差立刻爆炸。',
  },

  '5.2#1': {
    steps: [
      { part: '① 模拟传统连续预留的显存黑洞', explain: '按每条请求最大长度 4096 预先划死连续显存，统计实际平均只用 600 Token 时超过 80% 的内部碎片浪费。' },
      { part: '② 对比 16-Token 分页块表利用率', explain: '把 KV 切成 16 Token 小页按需分配，每条请求最多只浪费最后半页（平均 8 Token），把显存有效并发直接拉升 3~4 倍。' },
    ],
    terms: [
      { token: '内部碎片（Internal Fragmentation）', meaning: '预留了最大上下文空间但实际没说完白白闲置的显存' },
    ],
    watch: '上机把实际输出长度调短，看传统连续分配的浪费率如何飙升到 90% 以上。',
  },

  '5.2#2': {
    steps: [
      { part: '① 启动时一次性建好物理块池 pool', explain: '把物理显存划成 num_blocks 个定长槽位，并用 free_blocks 列表维护 O(1) 空闲块栈，推理期零 cudaMalloc。' },
      { part: '② append_token 按 divmod 自动分页写入', explain: '用 pos // block_size 算逻辑页号、pos % block_size 算页内偏移；遇到新页就从 free_blocks.pop() 领 1 块记进 block_tables。' },
      { part: '③ gather_seq 按块表拼回连续序列验真', explain: '把分散在物理块里的 20 个 Token 按块表读回，与原始真值比对误差精确为 0.00e+00。' },
    ],
    terms: [
      { token: 'divmod(pos, block_size)', meaning: '一条 Python 内置函数同时算出“逻辑页号”和“页内偏移”' },
      { token: 'block_tables[req_id]', meaning: '类似操作系统页表，把逻辑连续 Token 映射到物理分散显存块' },
    ],
    watch: '上机观察请求 101 领到的物理块号列表，再试着多插一条请求 102 看两者如何交错共用同一显存池。',
  },

  '5.3#1': {
    steps: [
      { part: '① 计算 MHA / GQA-8 / DeepSeek MLA 每 Token 体积', explain: '逐一代入头数与压缩潜维（MLA 仅存 512+64 维），直观打印三者每百万 Token 的 GB 占用差距。' },
      { part: '② 换算单卡 80GB HBM 能撑起的最大并发', explain: '同样一张 H100，从 MHA 换到 GQA 再换到 MLA，可支持的并发用户数实现数量级跃升。' },
    ],
    terms: [
      { token: 'MLA（多头潜在注意力）', meaning: 'DeepSeek 把 K/V 压缩成极窄低秩潜向量再缓存，KV 显存直降 ~93%' },
    ],
    watch: '上机把上下文长度拉到 128K，对比 MHA 瞬间爆显存而 MLA 依然游刃有余。',
  },

  '5.4#1': {
    steps: [
      { part: '① 建模投机采样期望接受长度', explain: '根据草稿模型接受率 α 和步长 K，用几何级数公式算出每次大模型验证平均能白嫖几个有效 Token。' },
      { part: '② 扣除草稿模型自身开销求净加速比', explain: '展示当接受率高（代码/问答 α≈0.8）且草稿很轻时加速 2×+，而大 Batch 时为何可能变负优化。' },
    ],
    terms: [
      { token: '接受率 α（Acceptance Rate）', meaning: '小模型猜的 Token 被大模型验真通过的概率，决定投机采样赚不赚钱' },
    ],
    watch: '上机把 α 从 0.85 降到 0.4，亲眼看到投机采样何时跌破 1.0× 变成反减速。',
  },

  '5.5#1': {
    steps: [
      { part: '① 计算 32K 上下文 KV 完整传输字节数', explain: '算出 Prefill 节点把一整段 32K KV Cache 打包发给 Decode 节点要搬多少 MB/GB 数据。' },
      { part: '② 对比普通千兆网 vs 400G RDMA + FP8 压缩耗时', explain: '算出不同网卡带宽与 KV 量化下的网络传输毫秒数，定量验证 P/D 分离对高速 RDMA 网卡的硬门槛。' },
    ],
    terms: [
      { token: 'P/D Disaggregation（PD 分离）', meaning: '把吃算力的 Prefill 和吃带宽的 Decode 拆到不同机器独立扩缩容' },
    ],
    watch: '上机对比 25Gbps 以太网 vs 400Gbps IB 在 32K 长度下传输延迟差了多少倍。',
  },

  '5.6#1': {
    steps: [
      { part: '① 建模 256 专家 Top-8 路由的平均落点', explain: '用 全局 Batch × Top-K ÷ 专家总数，算出单次前向每个专家平均能分到多少个 Token。' },
      { part: '② 暴露小 Batch 下的“专家饥饿”现象', explain: '当全局 Batch 太小时每个专家只分到 1~2 个 Token，被迫反复读取整份专家权重却只做极少计算，陷入极端 Memory-Bound。' },
    ],
    terms: [
      { token: 'Expert Starvation（专家饥饿）', meaning: 'MoE 推理并发不够高时，每个专家分不到足够 Token 喂饱 Tensor Core' },
    ],
    watch: '上机算出要让每个专家平均拿到 >=32 个 Token，全局并发至少得堆到多少。',
  },

  '5.6#2': {
    steps: [
      { part: '① Gate 门控打分 + Top-K 重归一化', explain: '线性层 self.gate 给每个 Token 对 8 个专家打分，FP32 Softmax 后用 torch.topk 选出前 2 名并把权重重新归一化到和为 1。' },
      { part: '② 按专家收集 Token 并用 index_add_ 汇总', explain: '用 torch.where(top_idx == e) 找出路由到第 e 个专家的 Token，算完专家 MLP 后按路由权重加权累加回输出张量。' },
      { part: '③ 打印 8 个专家的真实负载分布', explain: '直观看到随机输入下不同专家分到的 Token 数天然不均，理解负载均衡 Loss 与 Grouped GEMM 的工程意义。' },
    ],
    terms: [
      { token: 'out.index_add_(0, pos, val)', meaning: '按索引把多个专家算出的加权结果原地累加回对应 Token 行' },
    ],
    watch: '上机观察 8 个专家各自接到的 Token 数量波动，试着把 top_k 从 2 改成 1 看总调用量减半。',
  },

  '5.7#1': {
    steps: [
      { part: '① 每行 1 个 Triton Program 读入整行', explain: '用 tl.program_id(0) 定位行号，整行一次性 load 进 SRAM，无效越界列填 -inf 防止污染最大值与指数。' },
      { part: '② 片上安全 Softmax（减最大值防溢出）', explain: '在片上连贯完成 x - max(x) → exp → sum → 除法，全程不写回中间结果，最后 1 次 tl.store 写回 HBM。' },
    ],
    terms: [
      { token: 'other=-float("inf")', meaning: 'Softmax 掩码必写负无穷，因为 exp(-inf) == 0 绝不污染分母求和' },
    ],
    watch: '上机在 WSL2/Colab 跑通，体会为什么这 25 行是 OpenAI Triton 官方最经典的入门代表作。',
  },

  '5.8#1': {
    steps: [
      { part: '① 建模 Agent 多轮调用 95% 前缀命中场景', explain: '对比每次冷算 Prefill vs 直接从磁盘/远端内存池拉取 95% 复用 KV Cache 的耗时与 I/O 带宽需求。' },
      { part: '② 定位 2026 前沿新瓶颈：KV I/O 墙', explain: '算清当历史上下文越来越长时，存储与网络拉取 KV 的时间如何反超 GPU 本身计算时间。' },
    ],
    terms: [
      { token: 'KV I/O Wall', meaning: '长上下文 Agent 场景下，搬运历史 KV Cache 的速度取代算力成为新主瓶颈' },
    ],
    watch: '上机把前缀命中率从 50% 调到 95%，看带宽需求重心如何从算力转移到存储 I/O。',
  },

  '5.9#1': {
    steps: [
      { part: '① 6 步线上容量精算流水线', explain: '依次扣掉模型权重、框架与 CUDA Graph 保留显存 → 算出净剩 KV 显存 → 除以单并发平均 KV 体积 → 得到单卡安全最大并发。' },
      { part: '② 核验目标 QPS 所需总卡数', explain: '结合平均生成耗时用利特尔法则（L = λW）算出支撑线上峰值流量到底要买几张卡。' },
    ],
    terms: [
      { token: 'Little’s Law（并发 = QPS × 耗时）', meaning: '推理容量规划第一定律，把业务 QPS 换算成显存必须同时扛住的并发数' },
    ],
    watch: '上机把 max_model_len 或目标 QPS 改成你简历项目里的数字，直接产出可写进报告的容量账单。',
  },

  '5.9#2': {
    steps: [
      { part: '① 环境变量开启 vLLM v1 引擎', explain: 'export VLLM_USE_V1=1 启用新一代多进程异步调度架构，减少 Python 主循环开销。' },
      { part: '② 显存与并发关键护栏参数', explain: '--gpu-memory-utilization 0.90、--max-model-len 8192、--max-num-batched-tokens 4096 协同控死显存水位和首字/吐字延迟平衡。' },
      { part: '③ 生产必开双加速开关', explain: '--enable-chunked-prefill 治长首字阻塞，--enable-prefix-caching 复用系统提示词 KV。' },
    ],
    terms: [
      { token: '--max-num-batched-tokens', meaning: '单步调度允许打包的总 Token 预算，决定 Chunked Prefill 切片大小' },
    ],
    watch: '上机在云端 Linux GPU 跑起来后，紧盯启动日志打印的 Available KV cache memory 与 Maximum concurrency。',
  },

  '5.10#1': {
    steps: [
      { part: '① 拆解单条请求的完整端到端账本', explain: '把 HTTP 排队 + Tokenizer + Prefill + 多步 Decode + 反分词网络发送逐段量化。' },
      { part: '② 扫描 Batch 1 → 128 寻找吞吐-延迟膝点', explain: '直观打印系统总吞吐一路涨而单用户 TPOT 同步变慢的权衡曲线，找到同时满足 SLA 的最大 Goodput 拐点。' },
    ],
    terms: [
      { token: 'Knee Point（吞吐-延迟膝点）', meaning: '再加并发吞吐几乎不涨但延迟指数暴涨的临界负载点' },
    ],
    watch: '上机盯紧哪个 Batch 刚刚触发 TPOT SLA 红线，那就是线上网关限流的阈值。',
  },

  '5.10#2': {
    steps: [
      { part: '① 零依赖拼装 OpenAI 流式 HTTP 请求', explain: '只用 Python 标准库 urllib.request 发送带 "stream": true 的 POST 请求，不依赖任何第三方 SDK。' },
      { part: '② 逐行解析 SSE 帧并精准打点 TTFT', explain: '剥离每行开头的 "data: " 并反序列化 JSON，只在第一次收到非空 delta.content 时记下 t_first（避开空 role 帧陷阱）。' },
      { part: '③ 计算真实客户端 TTFT 与 TPOT', explain: '流结束时用 (t_end - t_first) / (chunks - 1) 算出用户真实体感吐字间隔。' },
    ],
    terms: [
      { token: 'SSE (data: {...})', meaning: '大模型流式 API 通用的服务端推送协议格式，末尾以 data: [DONE] 收尾' },
    ],
    watch: '上机连接本地 Ollama 或云端 vLLM 跑通，体会客户端实测 TTFT 与引擎内部计时的差异。',
  },

  '5.11#1': {
    steps: [
      { part: '① 估算百 GB 模型冷启动耗时', explain: '把权重从对象存储/磁盘拉进内存再拷进 GPU 显存的逐段耗时算清，解释为什么 K8s 扩容慢。' },
      { part: '② 实现有界负载前缀感知打分器', explain: '同时看“哪个副本缓存了相同前缀”和“哪个副本当前排队太长（超 1.5× 均值就拒接）”，避免热点请求把单副本打爆。' },
    ],
    terms: [
      { token: 'Bounded-Load Prefix Routing', meaning: '既想蹭前缀缓存命中又怕单机过载雪崩的工业网关路由算法' },
    ],
    watch: '上机调大热点请求的突发流量，看打分器如何自动把溢出请求导流给次优空闲副本。',
  },

  '6.1#1': {
    steps: [
      { part: '① 逐项拆分训练 16P 静态显存账单', explain: '以 7B 和 70B 为例，精确列出 BF16 权重(2P) + BF16 梯度(2P) + FP32 主权重与 AdamW 一二阶矩(12P) 的庞大体积。' },
      { part: '② 叠加激活显存与 6P 前反向算力', explain: '加上反向传播前必须留存的中间激活，算出单步训练总显存与 6 × 参数量 × Token 数的总 FLOPs。' },
    ],
    terms: [
      { token: '16P 静态训练显存', meaning: '混合精度 AdamW 训练时每 1 个参数平均要吃掉 16 字节显存（推理仅需 2 字节！）' },
    ],
    watch: '上机对比 7B 推理只需 14GB 而全参训练直接爆到 112GB+ 的震撼差距。',
  },

  '6.1#2': {
    steps: [
      { part: '① 搭建小型 MLP 并在 4 个节点打点显存', explain: '在加载模型、前向结束、backward 结束、首次 optimizer.step() 结束四个瞬间调用 memory_allocated()。' },
      { part: '② 演示标准训练步四件套', explain: '严格按 zero_grad(set_to_none=True) → forward → backward → clip_grad_norm_ → step 顺序执行。' },
      { part: '③ 亲眼抓拍 AdamW 首次 step 显存暴涨', explain: 'AdamW 懒加载分配动量与方差缓冲区，第 1 次 step 后显存会瞬间再翻倍，并打印 max_memory_allocated 真实峰值。' },
    ],
    terms: [
      { token: 'set_to_none=True', meaning: '清空梯度时直接释放张量引用而非写零，既省显存又省一次显存写带宽' },
      { token: 'clip_grad_norm_', meaning: '把全局梯度 L2 范数锁在 1.0 以内，防止偶发脏数据把模型训崩' },
    ],
    watch: '上机在 RTX 4060 紧盯第 3 行到第 4 行的显存数字跳变，眼见为实理解 AdamW 延迟分配。',
  },

  '6.2#1': {
    steps: [
      { part: '① 复现 BF16“大数吃小数（Swamping）”', explain: '用 1.0 的 BF16 权重反复加上 1e-4 的微小梯度更新，因为 1e-4 小于 BF16 在 1.0 处的半个 ULP，权重纹丝不动彻底训废！' },
      { part: '② 对比 FP32 Master Weight 救场', explain: '在 FP32 主权重上精确累加微小更新，再转回 BF16 做前向计算，权重平稳收敛。' },
    ],
    terms: [
      { token: 'Swamping（大数吃小数）', meaning: '低精度下大权重加小梯度被直接舍入吞掉，导致训练完全停滞' },
    ],
    watch: '上机亲眼看到循环加了 1000 次后纯 BF16 权重居然一点没变，彻底记住为什么必须留 FP32 主权重。',
  },

  '6.2#2': {
    steps: [
      { part: '① 自动判定 BF16 vs FP16 + GradScaler', explain: '支持 BF16 时自动关闭 GradScaler（省开销），仅在旧卡 FP16 时开启防梯度下溢。' },
      { part: '② 演示标准 5 步 AMP 训练顺序', explain: 'autocast 前向 → scaler.scale(loss).backward() → scaler.unscale_(opt) → 梯度裁剪 → scaler.step + update。' },
    ],
    terms: [
      { token: 'scaler.unscale_(opt)', meaning: '裁剪梯度前必须先把被放大的梯度还原，否则会把正常梯度剪扁！' },
    ],
    watch: '上机确认 RTX 4060 自动走 BF16 + scaler=False 且 Loss 连续 3 步稳定下降。',
  },

  '6.3#1': {
    steps: [
      { part: '① 量化激活重计算的时间换空间账本', explain: '反向时重算前向约多花 33% 计算时间，但把激活显存从 O(L) 压缩到 O(√L)，让大 Batch 成为可能。' },
      { part: '② 对比 CPU Offload 走 PCIe 的带宽税', explain: '把优化器状态甩到主机内存走 PCIe 32GB/s 搬运，算清搬运耗时何时成为拖慢训练的新瓶颈。' },
    ],
    terms: [
      { token: 'Activation Checkpointing', meaning: '前向不存中间激活、反向现算，以 ~33% 算力换取大幅显存释放' },
    ],
    watch: '上机对比不同序列长度下重计算与 CPU Offload 各自的净时间代价。',
  },

  '6.3#2': {
    steps: [
      { part: '① 构建 12 层深网络对照实验', explain: '同一组随机种子与输入，分别在普通模式与 checkpoint(blk, x, use_reentrant=False) 下跑完前向与反向。' },
      { part: '② 双重验证：显存峰值骤降 + 梯度 0 误差', explain: '对比两次 max_memory_allocated 显存峰值，并用 (g_std - g_ckpt).abs().max() 证明重计算对数学梯度零损伤。' },
    ],
    terms: [
      { token: 'use_reentrant=False', meaning: 'PyTorch 2.x 重计算必传参数，修复旧版与 DDP/FSDP 混用丢梯度的坑' },
    ],
    watch: '上机在 RTX 4060 亲眼看开启重计算后峰值显存直降，且梯度误差保持在 1e-7 量级。',
  },

  '6.4#1': {
    steps: [
      { part: '① 精确核验 ZeRO-1 / 2 / 3 显存切分公式', explain: '以 70B 分别跑在 8 卡与 64 卡为例，对比只切优化器(ZeRO-1)、切梯度(ZeRO-2)、连权重全切(ZeRO-3) 的单卡静态显存。' },
      { part: '② 对比各自通信量代价（2Ψ vs 3Ψ）', explain: '说明 ZeRO-3 虽把显存除以 N，但前向和反向各多一次 AllGather 导致总通信量比 ZeRO-2 多出 50%。' },
    ],
    terms: [
      { token: 'ZeRO-3 / FSDP FULL_SHARD', meaning: '把参数、梯度、优化器状态全切给 N 张卡，用时临时 AllGather 拼回用完即扔' },
    ],
    watch: '上机对比 8 卡与 64 卡下单卡显存如何线性缩小，体会为什么大模型训练绕不开 FSDP。',
  },

  '6.4#2': {
    steps: [
      { part: '① 初始化 NCCL 通信组并绑定 LOCAL_RANK', explain: 'torchrun 启动多进程后，每个进程按 LOCAL_RANK 锁死专属 GPU 避免全部挤在 0 号卡。' },
      { part: '② 配置按 Transformer 层自动切分与混合精度', explain: '用 transformer_auto_wrap_policy 让 FSDP 按单个 ToyBlock 粒度切分，并配 BF16 参数 + FP32 梯度归约。' },
      { part: '③ 牢记黄金顺序：先包 FSDP 再建 AdamW', explain: '把 model 包进 FSDP 之后再传 model.parameters() 给优化器，最后打印 rank0 分片参数量验证确已切成 1/N。' },
    ],
    terms: [
      { token: 'transformer_auto_wrap_policy', meaning: '告诉 FSDP 逐层包裹切分，才能做到算完一层就立刻释放一层显存' },
    ],
    watch: '先在 iPad 熟记“set_device → wrap_policy → FSDP → 再建 Optimizer”四步铁律，有双卡云机时用 torchrun 一键实跑。',
  },
};
