export const module5 = {
  id: 'module-5',
  number: '05',
  title: '模块五：大模型推理系统深潜',
  perspectiveTag: '降本增效视角',
  shortDesc: '吃透软硬协同优化的精华：从 Prefill/Decode 冲突、vLLM 便利贴、FlashAttention 到 PD 分离与 MoE，把延迟和成本打到极致。',
  accent: 'sky',
  lessons: [
    {
      id: '5.1',
      title: '5.1 Transformer 推理的两副面孔（Prefill vs Decode）',
      isCore: true,
      tier: 'fundamental',
      readTime: '8 分钟',
      tags: ['核心主线', 'Prefill', 'Decode', 'TTFT/TPOT', 'Goodput'],
      goal: '从 Roofline 第一性原理分清 Prefill（算力密集 GEMM）与 Decode（带宽密集 GEMV）的双相异构物理瓶颈，建立 TTFT / TPOT / ITL / Goodput 指标直觉。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Prefill vs Decode',
              brief: '大模型推理的双相生命周期：Prefill 并行吃进全部 Prompt 并生成初始 KV Cache（决定首字延迟），Decode 逐字自回归生成新 Token（决定吐字速度）。',
              refLessonId: '3.4',
            },
            {
              term: 'TTFT / TPOT / ITL',
              brief: 'Time To First Token（首字延迟）、Time Per Output Token（平均每字生成耗时）与 Inter-Token Latency（相邻两字真实间隔，直接决定屏幕是否卡顿）。',
              refLessonId: '8.1',
            },
            {
              term: 'Arithmetic Intensity (AI)',
              brief: '算术强度（FLOPs/Byte）：每搬运 1 字节权重/数据所完成的浮点运算数。高于芯片 Roofline 拐点为 Compute-Bound，低于拐点为 Memory-Bandwidth-Bound。',
              refLessonId: '3.4',
            },
            {
              term: 'Goodput',
              brief: '有效吞吐：同时满足 TTFT 与 TPOT/ITL 双重体验红线（SLO）的合格系统产出，远比裸测总 tok/s 更反映真实业务价值。',
              refLessonId: '5.7',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '大模型回答你一个问题，物理本质上被劈成了性格截然相反的两个阶段：**Prefill（预填充，像“一次性并行扫完一整张试卷”）**把你输入的 `S` 个 Prompt Token 打包成 `[S, d]` 大矩阵，与权重做高密度 **GEMM（通用矩阵乘）**，Tensor Core 瞬间烧得滚烫，属于典型的 **Compute-Bound（算力受限）**；而 **Decode（解码，像“提笔一字一字写作文”）**受制于 **Autoregressive Decoding（自回归解码）**的数据依赖，每步只输入 `1` 个新 Token（批大小 `B` 时仅 `[B, d]`），矩阵乘退化为 **GEMV（矩阵-向量乘）**——每吐一个字都要把几十 GB 模型权重和全部历史 KV Cache 从 HBM 走廊重搬一遍，99% 的算力都在干等搬运工，属于极端的 **Memory-Bandwidth-Bound（显存带宽受限）**！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: 'Prefill 阶段（Compute-Bound，主导 TTFT 首字延迟）：',
              body: '处理长度为 `S` 的完整输入 Prompt。所有输入 Token 一次性并行送入线性投影（`QKV/O/FFN`），每个 BF16 权重字节被复用 `S` 次，算术强度约为 `S`（FLOPs/Byte）。只要 `S` 超过硬件 Roofline 脊点（如 H100 BF16 约 `989 TFLOPs ÷ 3.35 TB/s ≈ 295`），立刻顶满 Tensor Core 算力天花板；同时本阶段产出的所有历史 `K/V` 张量会被写入 HBM 形成初始 **KV Cache**。',
            },
            {
              lead: 'Decode 阶段（Memory-Bandwidth-Bound，主导 TPOT / ITL 吐字速度）：',
              body: '每步为 `B` 个并发请求各生成 1 个新 Token。线性层每个权重仅被复用 `B` 次（算术强度 `≈ B` FLOPs/Byte），而 Attention 层更惨——每个请求的 KV Cache 彼此独立无法跨请求复用，算术强度恒定接近 `1`！以 70B BF16（`140 GB` 权重）跑在 H100（`3.35 TB/s`）为例，`Batch=1` 时单步仅搬运权重就耗时 `140 ÷ 3350 ≈ 41.8 ms`（真实效率 70% 下约 `60 ms`，上限 `~16 tok/s`），期间 Tensor Core 算力利用率（MFU）不足 **0.5%**！',
            },
            {
              lead: '双相混跑干扰（Prefill-Decode Interference）的根源：',
              body: '如果把一个刚进来的 16K 长文档 Prefill 和 32 个正在流畅吐字的 Decode 请求硬塞进同一张卡的同一步队列里，长 Prefill 会独占全部 SM 算力长达 `300~600 ms`，导致那 32 个正在吐字的用户的 **ITL（字间延迟）** 瞬间出现剧烈毛刺（Stall），直接击穿 `ITL ≤ 50 ms` 的在线 SLO 红线。',
            },
            {
              lead: '从裸吞吐到 Goodput（有效吞吐）的系统优化总纲：',
              body: '任何大模型推理优化都围绕“化解双相冲突、把 Decode 往 Roofline 拐点右侧推”展开：增大 Batch（Continuous Batching + PagedAttention）、缩减单步搬运字节（W4A16/FP8 量化 + GQA/MLA）、用闲置算力换步数（Speculative Decoding），以及时间切分（Chunked Prefill，见 `5.9`）或空间物理拆池（PD Disaggregation，见 `5.5`）。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: 'Prefill vs Decode 双相瓶颈定位与调优决策卡',
          problem: '线上推理服务告警：用户反馈“提问后要干等 3 秒才蹦第一个字”，或者“第一个字很快，但后面打字一卡一顿”，团队不知该加卡、开量化还是改调度。',
          why: 'TTFT 超标与 TPOT/ITL 超标对应完全不同的硬件 Roofline 区域——盲目上错优化（比如给 Compute-Bound 的 Prefill 上 W4A16 反量化）不仅无效，还会把延迟越改越差！',
          fix: '先拆分指标再下药：**TTFT 慢**（卡 Prefill 算力）→ 开 Prefix Caching、启用 FP8 原生算力（W8A8）、增大 Tensor Parallelism (TP) 分摊计算；**TPOT/ITL 慢**（卡 Decode 带宽）→ 上 W4A16/FP8 减重、GQA/MLA 或 FP8 KV 压缩、低并发开投机采样；**ITL 毛刺剧烈**（长短混跑干扰）→ 开 Chunked Prefill 或物理 PD 分离。',
          tradeoffs: '增大 Batch 能线性摊薄 Decode 权重搬运成本、大幅拉升总吞吐，但会同步推高单步耗时与排队等待，必须严守 Goodput 帕累托前沿。',
          whenToUse: '任何新模型上线性能摸底或线上延迟排障的第一步：先画 Roofline 落点，再拆解 TTFT 与 ITL P99。',
          whenNotToUse: '切忌把 Prefill 与 Decode 揉成一个笼统的“端到端平均 tok/s”汇报——那会彻底掩盖双相物理瓶颈。',
        },
        {
          type: 'code',
          title: '双相算术强度与单步延迟纸面算账（Llama-3-70B BF16 @ 2x H100）',
          filename: 'prefill_vs_decode_roofline.py',
          language: 'python',
          defaultExpanded: true,
          code: `# First-Principles Roofline Math: Prefill (GEMM) vs Decode (GEMV) on 2x H100 SXM (TP=2)
params_b = 70.0
weight_gb = params_b * 2                     # 140 GB (BF16)
peak_tflops = 2 * 989.0 * 0.70               # 2x H100 BF16 实效算力 (~1,385 TFLOP/s)
hbm_bw_gbs = 2 * 3350.0 * 0.72               # 2x H100 HBM3 实效带宽 (~4,824 GB/s)
ridge_point = (peak_tflops * 1e12) / (hbm_bw_gbs * 1e9)  # ~287 FLOPs/Byte

# 1. Prefill: 单条 4096-token Prompt (Linear FLOPs ≈ 2 * P * S)
prompt_len = 4096
prefill_flops = 2 * (params_b * 1e9) * prompt_len
prefill_ai = prefill_flops / (weight_gb * 1e9)           # 4096 FLOPs/B >> 287 (Compute-Bound!)
t_prefill_ms = max(prefill_flops / (peak_tflops * 1e12), weight_gb / hbm_bw_gbs) * 1000

# 2. Decode: Batch=1 vs Batch=64 (忽略小 KV，先算权重搬运底线)
for batch in [1, 16, 64, 256]:
    dec_flops = 2 * (params_b * 1e9) * batch
    dec_ai = dec_flops / (weight_gb * 1e9)               # ≈ batch FLOPs/B
    bound = "Compute-Bound" if dec_ai >= ridge_point else "Memory-BW-Bound"
    t_step_ms = max(dec_flops / (peak_tflops * 1e12), weight_gb / hbm_bw_gbs) * 1000
    print(f"Decode B={batch:3d} | AI={dec_ai:5.0f} F/B | {bound:15s} | TPOT={t_step_ms:5.1f} ms | 总吞吐={batch/(t_step_ms/1000):6.0f} tok/s")
print(f"Prefill S={prompt_len} | AI={prefill_ai:5.0f} F/B | Compute-Bound   | TTFT≈{t_prefill_ms:5.1f} ms")`,
        },
        {
          type: 'table',
          title: '核心对比表 · Prefill vs Decode 双相异构物理画像',
          headers: ['对比维度', 'Prefill（预填充 / 读题）', 'Decode（解码 / 逐字写作文）'],
          rows: [
            ['主导算子形态', '并行大矩阵乘（GEMM：`[S, d] × [d, d]`）', '串行向量-矩阵乘（GEMV：`[B, d] × [d, d]`）'],
            ['算术强度（BF16 线性层）', '`AI ≈ S`（千级，远超 H100 约 `295` 脊点）', '`AI ≈ B`（小 Batch 远低于脊点；Attention 恒 `≈ 1`）'],
            ['硬件瓶颈（Roofline）', '**Compute-Bound**（吃满 Tensor Core 算力）', '**Memory-Bandwidth-Bound**（卡 HBM 带宽与容量）'],
            ['核心体验指标（SLO）', '**TTFT**（首字延迟，通常要求 `< 0.5~2s`）', '**TPOT / ITL**（字间延迟，流畅阅读要求 `≤ 50ms`）'],
            ['首选加速抓手', 'Prefix Caching / FP8 W8A8 / Tensor Parallelism', '大 Batch / W4A16 / GQA·MLA / Speculative Decoding'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：为什么 Batch 从 1 提到 64，TPOT 几乎不变而吞吐暴涨 60 倍？',
          content:
            '在 Decode 跌入 Memory-Bandwidth-Bound 区间时（`Batch < 295`），搬运 `140 GB` 权重的时间被 HBM 带宽死死锁在 `~29 ms`，Tensor Core 算完 `Batch=1` 只需 `0.1 ms`，算完 `Batch=64` 也只要 `6.5 ms`——**全都藏在 29 ms 的搬运影子里！** 只要显存能装下 64 份 KV Cache，你就几乎免费把单卡产出拉高了几十倍，这就是大厂推理拼命做大并发 Batch 的底层物理学。\n核心工程表达：大模型推理呈 Prefill（Compute-Bound GEMM，主导 TTFT）与 Decode（Memory-Bandwidth-Bound GEMV，主导 TPOT/ITL）双相异构特征，一切现代 Serving 系统皆在 SLO Goodput 约束下求解双相吞吐平衡。',
        },
        {
          type: 'quiz',
          question:
            '思考题：用户 A 发来一篇 5 万字的长论文，只要求总结成 10 个字；用户 B 只问了一句“你好”，要求写一篇 5000 字的小说。这两个请求分别主要消耗哪种硬件资源？如果把两者混在同一张 GPU 上不做切分，谁会害惨谁？',
          answer:
            '用户 A（长输入、极短输出）绝大部分耗时落在 **Prefill（Compute-Bound）**，疯狂榨取 Tensor Core 算力；用户 B（极短输入、超长输出）绝大部分耗时落在 5000 步 **Decode（Memory-Bandwidth-Bound）**，持续消耗 HBM 带宽与 KV 显存。如果同卡混跑不做切分，用户 A 进场时的巨型 50K Prefill 会瞬间独占全部 SM 数秒，导致用户 B（及同车所有其他 Decode 用户）的 ITL 出现数秒级“假死毛刺”！必须靠 Chunked Prefill 或物理 PD 分离解耦。',
        },
      ],
    },
    {
      id: '5.2',
      title: '5.2 显存管理与调度体系（KV Cache / vLLM / SGLang）',
      isCore: true,
      tier: 'established',
      readTime: '9 分钟',
      tags: ['核心主线', 'KV Cache', 'PagedAttention', 'SGLang', 'vLLM', 'RadixAttention'],
      goal: '吃透 KV Cache 容量账单、PagedAttention 虚拟分页防碎片机制、Continuous Batching 迭代级调度与 SGLang RadixAttention 前缀树复用。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'KV Cache',
              brief: '自回归推理中为避免每步重算历史 Token 而缓存的各层 Key/Value 激活张量，本质是经典的“以 HBM 空间换 Compute 时间”。',
              refLessonId: '5.1',
            },
            {
              term: 'PagedAttention & Block Table',
              brief: '借鉴 OS 虚拟内存分页，将 KV Cache 切分为固定大小的非连续物理块（Block，如 16 Tokens），通过极小的逻辑-物理页表（Block Table）按需映射。',
              refLessonId: '5.9',
            },
            {
              term: 'Continuous Batching',
              brief: '迭代级（Iteration-Level）连续批处理：调度粒度从“整句完成”细化到“单个 Decode Step”，随时插队进新车、写完即刻释放槽位。',
              refLessonId: '5.9',
            },
            {
              term: 'RadixAttention (Prefix Tree)',
              brief: 'SGLang 提出的前缀基数树缓存管理：把跨请求共享的 System Prompt / 多轮历史组织成带 LRU 淘汰的树形结构，实现零重算跨请求 KV 复用。',
              refLessonId: '9.3',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '4 关秒懂现代推理引擎的显存与调度内核：第 1 关，自回归模型是“文字接龙”，每吐新字都要回头看前文；第 2 关，为了不重复算前文的读书笔记（`K/V`），把它们抄在草稿纸（**KV Cache**）上用空间换时间；第 3 关，草稿纸随并发和长度指数级膨胀，而传统框架要求单个请求的草稿纸必须**物理连续整本预留**，导致高达 **60%~80%** 的显存浪费在“没写到的空白页”上；第 4 关，vLLM 的 **PagedAttention** 把大笔记本撕成按需申领的“便利贴（KV Blocks）”，再配合 **Continuous Batching** 随时上下客和 SGLang **RadixAttention** 全班共享公共题干草稿纸，硬生生在同样一张 HBM 显卡上把有效并发榨出 **2~4 倍**！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: 'KV Cache 精确体积公式与三类碎片灾难：',
              body: '每个 Token 的 KV Cache 占用字节数为 `2 (K&V) × L (层数) × N_kv (KV头数) × d_head × bytes`。传统推理框架（如早期 FasterTransformer / HuggingFace）要求单个请求的 KV 物理地址连续，且事先不知道会生成 50 字还是 2048 字，只能按 `max_seq_len` 静态预留——造成三类巨额浪费：**预留碎片（Reserved）**、**内部碎片（Internal Fragmentation，未写满的预留尾部）** 与 **外部碎片（External Fragmentation，释放后的零碎空洞）**，实测 HBM 有效利用率往往不足 **20%~38%**！',
            },
            {
              lead: 'PagedAttention（Non-contiguous Physical Allocation + Copy-on-Write）：',
              body: 'vLLM 将 KV Cache 切分成固定大小（如 `block_size = 16` 个 Token）的物理块。请求每多写满 16 个字才向空闲池申领 1 个新块，物理上可分散在 HBM 任意角落，仅靠一张极小的 **Block Table（逻辑块 → 物理块映射表）** 由定制 Attention Kernel 间接寻址读取。碎片严格被限制在每条序列的最后 1 个未满块上（平均 `block_size / 2` 个 Token），**显存浪费压至 < 4%**！同时天然支持 **Copy-on-Write（写时复制）**：Beam Search 或 Parallel Sampling（如一次生成 8 条候选答案）共享同一份 Prompt 物理块，直到分叉写入时才按需拷贝。',
            },
            {
              lead: 'Continuous Batching（Orca 迭代级调度）与显存抢占（Preemption）：',
              body: '静态批处理像“满员旅游大巴”，同车 32 人只要有 1 人写 2000 字长文，其余 31 位写完 50 字的乘客也得死占显存空等气泡；**Continuous Batching** 改为每跑完 **1 个 Token Step** 就重新排班，写完 `EOS` 立刻释放所有 KV Block 并塞入新请求。当高并发突发导致物理 KV 块耗尽时，调度器触发 **Preemption（抢占）**——将低优先级请求的 KV 临时 **Swap（换出到 CPU DRAM）** 或直接 **Recompute（丢弃并等空闲时重算）**，防止整机 OOM 崩溃。',
            },
            {
              lead: 'SGLang RadixAttention（基数树前缀共享与 LRU 淘汰）：',
              body: '普通推理请求结束就立刻销毁 KV Cache，导致多轮对话、Few-shot 示例、Tree-of-Thought 或 Agent 工具调用反复对同一段几万字的公共前缀做重复 Prefill。**RadixAttention** 把 HBM 里所有的 KV 块组织成一棵 **Radix Tree（压缩前缀树）**：每条边代表一段 Token 序列及其对应的 KV 物理块。新请求到来先做最长前缀匹配（Longest Prefix Match），命中部分 **0 计算直接复用**，只算新增后缀；显存告急时按 **LRU（最近最少使用）** 从叶子节点逐级回收冷缓存，让缓存命中与内存安全两不误。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: 'Prefix Caching / RadixAttention 启用与淘汰策略决策卡',
          problem: '线上多轮对话和 Agent 场景中，每轮请求都携带 4K~32K 的重复历史上下文，开启 Prefix Caching 后有时收益翻倍，有时却几乎零命中还白占显存。',
          why: '前缀复用依赖严格的 **Token 级逐字精确前缀一致**（Prefix Match），任何靠前位置的动态字段（如把当前精确到秒的时间戳 `timestamp` 放在 System Prompt 第 1 行！）都会瞬间击穿整段前缀哈希！',
          fix: '1）**Prompt 工程静态前置**：把不变的 System Prompt、工具 Schema、共享文档放在最前面，把时间戳、用户 ID 等易变信息放到最末尾；2）开启 vLLM `--enable-prefix-caching` 或使用 SGLang RadixAttention；3）多机部署必须配合 **Prefix-Aware Routing**（见 `9.3`），防止同一会话被轮询打散到不同节点。',
          tradeoffs: '前缀树哈希查找与跨块元数据管理会引入极微小 CPU 调度开销；多租户场景下若不隔离租户盐值（`cache_salt`）存在定时侧信道泄露风险。',
          whenToUse: '多轮聊天、Coding Agent、共享长 System Prompt / RAG 文档、并行采样（Best-of-N）与 Tree-of-Thought 推理，几乎必开。',
          whenNotToUse: '每条请求 Prompt 完全独立随机、单轮一次性短文本批处理（零前缀重合率时缓存命中率为 0%）。',
        },
        {
          type: 'code',
          title: 'PagedAttention 块表算账：传统连续预留 vs 16-Token 分页碎片率对比',
          filename: 'paged_attention_fragmentation.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 对比 64 条真实变长请求 (max_len=4096, 实际平均长度 ~650 tok) 在 Llama-3-8B BF16 下的 KV 显存账单
import random
random.seed(42)

kv_per_tok_kb = (2 * 32 * 8 * 128 * 2) / 1024  # 128 KiB/token (Llama-3-8B GQA-8 BF16)
max_len, block_size = 4096, 16
actual_lens = [random.randint(120, 1800) for _ in range(64)]

# 1. 传统连续预留: 每条请求必须按 max_len=4096 整段预留
reserved_tokens_legacy = len(actual_lens) * max_len
useful_tokens = sum(actual_lens)
waste_legacy = 1.0 - useful_tokens / reserved_tokens_legacy

# 2. PagedAttention (block_size=16): 每条请求只浪费最后 1 个未满块 (0 ~ 15 tokens)
allocated_blocks = sum((l + block_size - 1) // block_size for l in actual_lens)
allocated_tokens_paged = allocated_blocks * block_size
waste_paged = 1.0 - useful_tokens / allocated_tokens_paged

print(f"有效 Token 总量 : {useful_tokens:,} tok ({useful_tokens * kv_per_tok_kb / 1024**2:.2f} GB)")
print(f"传统静态预留    : {reserved_tokens_legacy * kv_per_tok_kb / 1024**2:.2f} GB | 碎片浪费率 = {waste_legacy*100:.1f}%")
print(f"PagedAttention  : {allocated_tokens_paged * kv_per_tok_kb / 1024**2:.2f} GB | 碎片浪费率 = {waste_paged*100:.2f}% (仅最后半块!)")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 现代推理显存管理与调度四大基石',
          headers: ['核心推理技术', '物理/OS 类比', '根治的核心痛点', '典型量化收益'],
          rows: [
            ['KV Cache', '随手抄下的读书笔记草稿纸', '消除自回归每步对历史 Token 的 `O(N²)` 重复计算', '长文本 Decode 提速数十倍（空间换时间）'],
            ['PagedAttention (vLLM)', 'OS 虚拟内存分页 + 便利贴页表', '连续预留引发的 60%~80% 内外碎片与无共享拷贝', '显存浪费压至 `< 4%`，有效并发翻 **2~4×**'],
            ['Continuous Batching', '地铁按步随时上下客，不等全车', '长短句混跑导致的 Static Batching 尾部空等气泡', '系统有效吞吐提升 **3~10×**'],
            ['RadixAttention (SGLang)', '带 LRU 回收的共享前缀草稿树', '多轮对话 / Agent / 公共 Prompt 重复 Prefill', '缓存命中时 TTFT 骤降 **5~10×**，大幅省算力'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：Preemption 抢占时选 Recompute 还是 Swap？',
          content:
            '在 vLLM 压测监控里一旦看到 `num_preemptions > 0`，说明 KV Cache 池被打爆了！这时有两种兜底策略：**Swap**（通过 PCIe 把 KV 拷到 CPU DRAM）vs **Recompute**（直接扔掉，等有空块时重跑一次 Prefill）。用第一性原理算账：单块 PCIe Gen4 带宽仅 ~25 GB/s，如果被抢占的是个小模型或短序列，GPU 重算一次 Prefill 只要几毫秒，比走 PCIe 来回搬运还快（选 **Recompute**，也是 vLLM 默认策略）；只有面对超大模型 + 超长上下文（重算极贵）且具备高带宽 PCIe Gen5/NVLink-C2C 时，**Swap** 才更划算！\n核心工程表达：现代推理调度通过 Paged KV Cache（Non-contiguous Physical Allocation + Block Table）将 Fragmentation 压至 4% 以下，并以 Continuous Batching 与 RadixAttention 前缀树榨干单机并发与复用率。',
        },
        {
          type: 'quiz',
          question:
            '思考题：为什么说在多轮对话和 Agent（智能体）场景下开启 Prefix Caching / RadixAttention 威力巨大，但如果业务同学顺手把“当前服务器精确到秒的系统时间 `2026-12-03 18:30:05`”写进了 System Prompt 第一行，缓存命中率会瞬间暴跌到 0%？',
          answer:
            '因为 Prefix Caching / RadixAttention 采用的是**严格从第 1 个 Token 开始的链式前缀哈希（Prefix Matching）**——由于 Causal Attention（因果注意力）中第 `i` 个 Token 的 K/V 依赖于前面所有 `1..i-1` 个 Token，只要第 1 行的每秒时间戳变了 1 个字符，后面几万字看似一模一样的工具文档和历史对话的注意力状态就已经在数学上完全不同，前缀树从根节点直接失配！正确做法是把静态不变的长指令与工具定义置顶，把动态时间戳放到最后一条 User Message 里。',
        },
      ],
    },
    {
      id: '5.3',
      title: '5.3 注意力机制软硬协同瘦身（GQA / MLA / FlashAttention）',
      isCore: true,
      tier: 'established',
      readTime: '8 分钟',
      tags: ['核心主线', 'GQA', 'MLA', 'FlashAttention', 'Online Softmax'],
      goal: '打通注意力优化的两条黄金主轴：模型结构侧用 GQA 拼桌与 DeepSeek MLA 低秩潜向量压缩 KV 体积；算子侧用 FlashAttention IO-Aware Tiling + Online Softmax 消灭 O(N²) HBM 读写。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'MHA / GQA / MQA',
              brief: 'Multi-Head（每头独立 KV）、Grouped-Query（多 Query 头分组共享 KV）与 Multi-Query（所有头共享 1 组 KV），在模型容量与 KV 体积间做权衡。',
              refLessonId: '5.2',
            },
            {
              term: 'DeepSeek MLA',
              brief: 'Multi-Head Latent Attention（多头潜在注意力）：写入 HBM 前先将 K/V 联合压缩进极低维潜向量 `c_KV`，Decode 时通过矩阵吸收避免显式还原，KV 瘦身 90%+。',
              refLessonId: '9.2',
            },
            {
              term: 'IO-Aware Tiling',
              brief: '访存感知分块：按 GPU 片上 SRAM 大小（如 192~228 KB/SM）将 Q/K/V 切块载入书桌，在片上完成所有中间乘加，严禁把 `N×N` 巨矩阵写回 HBM。',
              refLessonId: '2.1',
            },
            {
              term: 'Online Softmax',
              brief: '单遍流式 Softmax 数学技巧：边读下一块 K/V 边动态维护局部最大值 `m` 与分母缩放因子 `l`，用数学精确重缩放（Rescaling）消除二次扫描。',
              refLessonId: '9.2',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '面对“KV 草稿纸太厚、HBM 走廊太窄”的物理死结，算法科学家与系统工程师联手打出了两套教科书级的软硬协同组合拳：**第一套在架构源头给草稿纸极致瘦身**——从 MHA（64 个学霸每人一本独立笔记）进化到 **GQA**（每 8 个学霸拼桌共用一本，砍掉 87.5% 体积），再到 DeepSeek 惊艳业界的 **MLA**（利用 GPU 算力过剩、带宽稀缺的物理失衡，存 HBM 前把笔记压成极薄的 512 维“密码本”，到书桌后再靠矩阵结合律吸收解压，直接砍掉 **93%+** KV 体积！）；**第二套在底层算子端锁死片上书桌**——**FlashAttention** 拒绝把 `N×N` 的庞大中间注意力矩阵写回楼下 HBM 书柜，而是切块锁在极速 **SRAM** 里配合 **Online Softmax** 一气呵成算完，数学结果 **100% 精确等价**，速度却暴涨 2~4 倍！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '从 MHA → GQA → MQA：用“分组拼桌”换 4~8× KV 带宽红利：',
              body: '标准 MHA（如早期 Llama-1/GPT-3）的 Query 头数等于 KV 头数（`N_q = N_kv`），长上下文 KV 瞬间撑爆显存；极端的 MQA（`N_kv = 1`）虽最省显存却容易损伤模型表达力。**GQA（Grouped-Query Attention，Llama-3 / Qwen2.5 标配）** 取黄金折中：例如 Llama-3-70B 设 `N_q = 64, N_kv = 8`（每 8 个 Q 头共享 1 组 KV），KV Cache 显存占用与 Decode 注意力访存量直接 **缩减 8 倍**，质量却与 MHA 几乎无损。',
            },
            {
              lead: 'DeepSeek MLA（低秩潜向量压缩 + Matrix Absorption 矩阵吸收）：',
              body: 'DeepSeek-V2/V3 的 **MLA** 更进一步：不再缓存庞大的多头 `K` 和 `V`，而是先把输入隐状态 `h_t` 投影成一个极小的联合潜向量 `c_KV`（仅 `512` 维）加一小段解耦位置编码 `k_R`（`64` 维），每层每个 Token 总共只需缓存 **`576` 个标量**（相比 128 头 MHA 的 `32,768` 维压缩了 **98%**，比 GQA-8 还薄数倍！）。最精妙的是推理时的 **Matrix Absorption（权重吸收）**：利用矩阵乘法结合律 `(q · W_UK) · c_KV^T`，把原本要把 `c_KV` 解压还原的投影矩阵 `W_UK` 提前吸收到 Query 侧，全程无需在 HBM 里还原完整 K/V，硬生生把 Decode 算术强度抬高数倍！',
            },
            {
              lead: 'FlashAttention：IO-Aware Tiling + Online Softmax 消除 O(N²) HBM 读写：',
              body: '标准 Attention 执行 `S = QK^T` → 写回 HBM → 读回做 `P = softmax(S)` → 写回 HBM → 读回算 `O = PV`，对 `N×N` 中间矩阵产生高达 `Θ(N²)` 的 HBM 读写（当 `N = 32K` 时单头单层 `S` 矩阵就高达 `2 GB`！）。**FlashAttention** 把 `Q、K、V` 切成小块（如 `B_r × d` 与 `B_c × d`）搬进片上 **SRAM**，外层遍历 `Q` 块、内层流式滑过 `K/V` 块，利用 **Online Softmax** 实时更新当前行最大值 `m_new = max(m_old, m_tile)` 并对历史累加输出乘以修正因子 `exp(m_old - m_new)`，**全程零 `N×N` 矩阵落盘 HBM**！HBM 访存复杂度从 `O(N²)` 骤降至 `O(N²d² / M_SRAM)`，显存占用降为 `O(N)`。',
            },
            {
              lead: '反向传播重算与代际演进（FA-1 → FA-2 → FA-3/4）：',
              body: '训练反向传播时 FlashAttention 干脆扔掉庞大的 `S` 和 `P` 矩阵，只存长度为 `N` 的 Softmax 归一化统计量 `L`（LogSumExp），反向需要时在 SRAM 里重算——宁可多花廉价的 Tensor Core FLOPs，绝不多走昂贵的 HBM 走廊！想继续深入 Hopper/Blackwell 时代的异步流水 **FlashAttention-3/4** 与 **FlashMLA** 内核，可衔接深水区 `9.2`。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: 'Attention 架构选型与内核路线决策卡（GQA vs MLA vs FlashAttention）',
          problem: '自研模型预训练或选型开源基座时，如何权衡 GQA 与 MLA？推理部署时，长上下文 Prefill 与 Decode 该如何搭配注意力算子？',
          why: '架构决定 KV Cache 体积上限（物理不可逆），算子决定能否把理论压缩变成真实的 HBM 带宽与 SRAM 吞吐收益。',
          fix: '模型设计上，中小模型（≤ 32B）首选 **GQA-8**（生态通用性最好、所有推理框架无缝加速）；超大规模/长上下文旗舰模型首选 **MLA**（把 KV 压到极限，直接解锁超大 Batch 与低成本 PD 分离）。推理算子上，Prefill 必开 **FlashAttention-2/3**，Decode 针对 Paged/Radix 场景选用 **FlashInfer / FlashMLA**。',
          tradeoffs: 'MLA 在短序列、极小 Batch 下存在额外投影计算量且需专用权重吸收 Kernel（如 FlashMLA）才能吃满性能；若推理框架未实现权重吸收而强行还原 K/V，反而会丢失带宽优势。',
          whenToUse: '长上下文（≥ 32K）、高并发在线 Serving 或需要跨节点 RDMA 迁移 KV Cache 时，MLA + FP8 KV + FlashAttention 是绝对王炸组合。',
          whenNotToUse: '短上下文（< 1K）小模型端侧部署且目标 NPU 不支持复杂低秩吸收算子时，老老实实用标准 GQA 更稳妥。',
        },
        {
          type: 'code',
          title: 'KV 瘦身账本：MHA vs GQA-8 vs DeepSeek MLA 单 Token 显存对比（61 层模型）',
          filename: 'attention_kv_compression.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 对比 61 层、128 头模型在 128K 上下文 (BF16) 下三种注意力架构的单条请求 KV Cache 体积
layers, seq_len, bytes_bf16 = 61, 131072, 2

# 1. 标准 MHA: 128 heads * 128 d_head * 2 (K & V)
mha_per_tok = layers * (2 * 128 * 128) * bytes_bf16
# 2. GQA-8: 8 KV heads * 128 d_head * 2 (K & V)
gqa8_per_tok = layers * (2 * 8 * 128) * bytes_bf16
# 3. DeepSeek-V3 MLA: 每层仅存 c_KV (512) + k_R (64) = 576 维潜向量!
mla_per_tok = layers * (512 + 64) * bytes_bf16

for name, bpt in [("标准 MHA (128 KV头)", mha_per_tok), ("主流 GQA-8 (8 KV头)", gqa8_per_tok), ("DeepSeek MLA (576潜维)", mla_per_tok)]:
    total_gb = (bpt * seq_len) / (1024**3)
    ratio = mha_per_tok / bpt
    print(f"{name:22s} | 单字={bpt/1024:6.1f} KiB | 128K总KV={total_gb:6.2f} GB | 相对MHA压缩 {ratio:5.1f}x")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 注意力机制软硬协同优化三剑客',
          headers: ['优化技术', '物理隐喻', '作用层级', 'HBM 显存与带宽收益'],
          rows: [
            ['GQA（分组查询）', '8 个学霸拼桌共用 1 本笔记', '模型架构层', 'KV Cache 体积与 Decode 带宽直降 **4~8×**'],
            ['DeepSeek MLA', '存 576 维浓缩密码本，片上吸收计算', '模型架构 + 算子层', '相对 MHA 压缩 **~56×**，相对 GQA-8 再省 **~3.5×**'],
            ['FlashAttention (1/2/3)', '切块锁进 SRAM 书桌 + 在线 Softmax', '底层 GPU Kernel 层', '消除 `O(N²)` HBM 读写，提速 **2~4×** 且数学 **100% 精确**'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：为什么 Online Softmax 绝不能用天真的两遍扫描？',
          content:
            '标准 Softmax 要求先遍历完整一行算出全局最大值 `m = max(x_i)`（防 `exp` 数值溢出），再第二遍求分母和 `∑ exp(x_i - m)`——如果不做在线修正，你就必须把整行 `N` 个分数写回 HBM 等扫完再读回来！**Online Softmax** 利用 `exp(x - m_new) = exp(x - m_old) × exp(m_old - m_new)` 的指数拆解律，每读进一小块 `K/V` 就顺手把之前累加好的分子输出 `O` 和分母 `l` 按缩放因子动态修正一次，彻底实现了 **单遍（Single-Pass）SRAM 融合计算**。\n核心工程表达：注意力软硬协同围绕两条主轴展开——架构侧以 GQA / MLA 低秩吸收压缩 KV 体积，算子侧靠 IO-Aware Tiling 与 Online Softmax 将 O(N²) 访存锁进片上 SRAM。',
        },
        {
          type: 'quiz',
          question:
            '思考题：FlashAttention 在训练反向传播时的理论浮点计算量（FLOPs）其实比传统标准 Attention 还要多出约 20%~30%（因为丢弃并重算了中间注意力矩阵），为什么端到端跑起来反而比标准实现快 2~4 倍？',
          answer:
            '用 Roofline 模型一语道破：标准 Attention 是极端的 **Memory-Bandwidth-Bound（带宽受限）**——H100 的 Tensor Core 算力高达 `989 TFLOP/s`，而 HBM 带宽仅 `3.35 TB/s`，两者差了近 300 倍！标准实现把大量时间浪费在把庞大的 `N×N` 中间矩阵反复搬进搬出 HBM。FlashAttention 虽然多花了极便宜的 20%~30% FLOPs 在片上 SRAM 重算，却把最昂贵的 `O(N²)` HBM 访存量砍掉了数量级，总墙钟时间自然大幅暴降。',
        },
      ],
    },
    {
      id: '5.4',
      title: '5.4 突破逐字生成魔咒（投机采样与 MTP）',
      isCore: false,
      tier: 'established',
      readTime: '8 分钟',
      tags: ['投机采样', 'MTP', 'EAGLE', 'Medusa', 'Rejection Sampling'],
      goal: '吃透 Speculative Decoding 如何用闲置 Tensor Core 算力白嫖 Decode 访存复用率，掌握无损拒绝采样数学保证、期望加速比公式与并发天花板边界。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Speculative Decoding',
              brief: '投机采样：“快草稿模型连猜 K 个字 + 慢目标大模型 1 次并行批改”，把串行 GEMV 变成微型并行 GEMM，实现无损 Decode 加速。',
              refLessonId: '5.1',
            },
            {
              term: 'Rejection Sampling',
              brief: '无损拒绝采样：按目标分布 `p(x)` 与草稿分布 `q(x)` 之比 `min(1, p/q)` 概率接收，拒绝时从残差分布 `norm(max(0, p-q))` 采样，严格保证 100% 同分布。',
              refLessonId: '3.1',
            },
            {
              term: 'Acceptance Rate (α)',
              brief: '草稿平均单步接受率：决定单轮期望产出 Token 数 `E[tokens] = (1 - α^{K+1}) / (1 - α)`，代码/摘要场景常达 `0.8+`。',
            },
            {
              term: 'MTP / EAGLE',
              brief: 'Multi-Token Prediction（如 DeepSeek-V3 原生多词元预测模块）与特征级轻量草稿头 EAGLE，免去维护独立小模型的部署痛点。',
              refLessonId: '5.6',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: 'Decode 阶段最让人抓狂的物理浪费是：低并发时 70B 大专家（Target Model）每吐 `1` 个字就要把 `140 GB` 权重从 HBM 搬一遍，99% 的 Tensor Core 都在打瞌睡。**Speculative Decoding（投机采样）** 就像给大专家配了一位手脚麻利的实习生（Draft Model，如 1B 小模型或外挂预测头）：先让实习生一口气盲猜写出 `K = 5` 个字，再让大专家**一次性把这 5 个草稿字打包成矩阵并行批改**！因为在 Memory-Bound 区间里，大专家并行验证 5 个字和自己慢吞吞写 1 个字**搬运的权重字节数完全一样、耗时几乎相同**！只要实习生猜中 3~4 个，单步产出直接翻 **3~4 倍**，而且靠 **Lossless Rejection Sampling（无损拒绝采样）** 在数学上严格保证输出概率分布与原大模型 **100% 精确一致**！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '化串行为并行：白嫖 Memory-Bound 区的富余 Compute Budget：',
              body: '当 `Batch` 远低于芯片 Roofline 拐点（H100 BF16 约 295）时，大模型做 `K + 1` 个 Token 的前向验证（本质是一个微型 Prefill）仍被权重搬运时间主导，验证耗时 `T_verify(K+1) ≈ T_decode(1)`。只要草稿模型极小（`c = T_draft / T_target ≪ 1`），用一次昂贵的权重搬运同时推进多个 Token，就能打破自回归“1 步 1 字”的物理魔咒。',
            },
            {
              lead: '无损拒绝采样（Lossless Rejection Sampling）的数学保证：',
              body: '对于草稿模型以概率 `q(x)` 猜出的第 `i` 个字 `x`：若大模型认为 `p(x) ≥ q(x)`，**直接 100% 接收**；若 `p(x) < q(x)`，则以概率 `p(x) / q(x)` 接收。一旦遇到第一个被拒绝的位置，立刻丢弃其后所有草稿，并从修正后的残差分布 `p\'(x) = norm(max(0, p(x) - q(x)))` 中重采 1 个正确 Token（如果 `K` 个全中，还能顺手白赚大模型算出的第 `K + 1` 个 Bonus Token！）。可以严格证明，最终每个位置的边际分布恒等于 `p(x)`，**零精度损失**！',
            },
            {
              lead: '技术演进：独立 Draft Model → EAGLE 树形验证 → DeepSeek-V3 原生 MTP：',
              body: '早期投机采样需要维护一个词表完全一致的独立小模型（部署与显存管理繁琐）；**Medusa / EAGLE** 改为直接复用主模型最后一层的深层隐藏特征（Hidden States）挂轻量单层解码头，并结合 **Tree Attention（树形并行草稿验证）** 同时猜多条分支，把有效接受长度拉到 `4~6 Tokens/Step`；而 **DeepSeek-V3 / R1** 更在预训练阶段原生引入 **MTP（Multi-Token Prediction）** 模块，既增强了训练表征质量，推理时又能直接零缝隙作为超高命中率草稿头！',
            },
            {
              lead: '并发天花板（Batch Size Crossover）：为什么高并发时开了反而变慢？',
              body: '投机采样的“免费午餐”只存在于算力富余区！当线上 `Batch` 涨到 `64` 且你开了 `K = 5` 时，大模型单步并行验证的 Token 总数暴涨至 `64 × 6 = 384`，瞬间越过 H100 Roofline 拐点（295）撞上 **Compute-Bound 算力天花板**——此时验证耗时不再免费，反而按比例拉长，如果再叠加上猜错被丢弃的浪费计算，端到端吞吐与延迟双双恶化！因此生产引擎（vLLM/SGLang）必须根据实时 Batch 动态调节草稿步长 `K` 或自动降级关闭。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: 'Speculative Decoding / MTP 生产开启与步长决策卡',
          problem: '团队想给 70B 在线服务加上 EAGLE / Draft Model 投机采样提速，压测发现单用户快了 2.5 倍，但 64 并发高峰期 P99 延迟反而比不开更差！',
          why: '投机采样是用“多余的计算算力”换“更少的权重访存次数”；高并发大 Batch 下算力本已饱和，强行塞入 `K` 倍草稿验证会把系统硬推入 Compute-Bound 算力排队灾难。',
          fix: '算清 `B × (K + 1) < Roofline_Ridge` 安全边界：**低并发/重延迟 SLA 场景**（个人代码助手、Coding Agent、VIP 专线、Long CoT 降耗时）果断开启 EAGLE-3 / MTP（`K = 3~5`）；**高并发吞吐压榨池**（`B ≥ 32~64`）减小 `K = 1~2` 或动态关闭（Dynamic Speculation）。',
          tradeoffs: '增加草稿模型/预测头的额外显存与框架调度开销（且需特殊适配 CUDA Graph 与 PagedAttention 块回滚逻辑）。',
          whenToUse: '代码补全、结构化 JSON、文档摘要/RAG（上下文确定性高，`α ≥ 0.75`）且单卡并发度处于中小区间。',
          whenNotToUse: '极高并发离线吞吐批处理，或高 Temperature 创意发散写作（草稿接受率 `α < 0.4` 时几乎白做工）。',
        },
        {
          type: 'code',
          title: '投机采样理论加速比计算器（接受率 α × 草稿步长 K × 成本比 c）',
          filename: 'speculative_speedup_math.py',
          language: 'python',
          defaultExpanded: true,
          code: `# Leviathan et al. (2023) 投机采样期望加速比闭式公式
# E[tokens per step] = (1 - alpha^(K+1)) / (1 - alpha)
# Speedup = E[tokens] / (K * c + verify_overhead), 其中 c = T_draft / T_target

def spec_speedup(alpha, K, c=0.05, verify_overhead=1.05):
    expected_tokens = (1.0 - alpha ** (K + 1)) / (1.0 - alpha)
    step_cost = K * c + verify_overhead
    return expected_tokens, expected_tokens / step_cost

print(f"{'任务场景':16s} | {'接受率α':>6s} | {'K=5期望产出':>11s} | {'低并发(o=1.05)':>14s} | {'高并发(o=2.8)':>13s}")
print("-" * 74)
for scene, alpha in [("代码/格式化JSON", 0.85), ("常规技术问答", 0.70), ("创意发散写作", 0.40)]:
    toks, sp_low = spec_speedup(alpha, K=5, c=0.05, verify_overhead=1.05)
    _,    sp_hi  = spec_speedup(alpha, K=5, c=0.05, verify_overhead=2.80)  # 高Batch撞算力墙!
    print(f"{scene:16s} | {alpha:6.2f} | {toks:8.2f} tok | {sp_low:11.2f}x | {sp_hi:10.2f}x")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 主流投机采样与多词元预测技术路线',
          headers: ['技术路线', '草稿来源', '核心优势与局限', '典型实测加速比（低并发）'],
          rows: [
            ['经典 Draft-Target', '独立同族小模型（如 1B 配 70B）', '无需改主模型；需维护双模型显存与一致词表', '**1.8~2.5×**'],
            ['N-gram / Prompt Lookup', '直接从输入上下文中匹配重复片段', '零额外模型与算力开销；极适合代码编辑与 RAG 摘要', '**1.5~3.0×**（特定任务）'],
            ['EAGLE / Medusa', '复用主模型深层隐藏特征的轻量头 + 树验证', '单模型部署极简、特征对齐度高、命中率显著高于独立小模型', '**2.5~3.8×**'],
            ['原生 MTP（DeepSeek-V3）', '预训练内置多 Token 预测模块', '训练推理一鱼两吃，原生 85%+ 首步接受率，生态标配方向', '**1.8~2.5×**（单/双步极稳）'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：为什么 Reasoning 深度思考模型格外爱投机采样？',
          content:
            '深度推理模型（Long CoT）单条请求动辄生成 `10,000+` 思维链 Token。如果不提速，哪怕 `50 tok/s` 也要让用户死等 **200 秒**，且单条请求长期霸占 HBM 并发槽位！开启 **MTP / EAGLE** 把单路吐字速度翻倍到 `110 tok/s` 后，用户等待时间腰斩，而且单条请求的**显存占坑时长也减半**——间接释放了宝贵的 KV 容量给更多用户，实现延迟与并发容量双赢！\n核心工程表达：Speculative Decoding / MTP 用低并发 Memory-Bound 区的富余 Compute Budget 换取多 Token 访存复用率，其收益边界受 Roofline 并发拐点与 Draft Acceptance Rate（接受率）双重约束。',
        },
        {
          type: 'quiz',
          question:
            '思考题：为什么投机采样在“写代码、改文档、做 RAG 摘要”等任务上加速比极高（常超 2.5×），但在“高 Temperature 天马行空写创意小说”时加速效果会大幅缩水，甚至不如不开？',
          answer:
            '加速比分子由草稿接受率 `α` 决定：`E[tokens] = (1 - α^{K+1}) / (1 - α)`。代码语法、变量名复用和 RAG 摘要的信息熵极低，下一字高度可预测，草稿模型接受率 `α` 可达 `0.85+`（`K=5` 时平均每步过 4 个字）；而高 Temperature 创意写作输出分布平坦、随机熵极大，草稿模型往往第 1 个字就被拒绝采样打回（`α ≈ 0.35`），每步期望产出仅 ~1.5 字，扣除起草与额外验证开销后净收益逼近甚至低于 `1.0×`！',
        },
      ],
    },
    {
      id: '5.5',
      title: '5.5 PD 分离（Prefill-Decode Disaggregation）架构',
      isCore: false,
      tier: 'emerging',
      readTime: '8 分钟',
      tags: ['PD 分离', 'DistServe', 'Mooncake', 'RDMA', 'NIXL'],
      goal: '吃透 Prefill 与 Decode 物理拆池（xPyD）如何消除双相干扰、实现异构硬件与独立并行度最优，并算清跨节点 RDMA 迁移 KV Cache 的延迟盈亏账。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'PD Disaggregation (xPyD)',
              brief: '将 `x` 个专职 Prefill 节点与 `y` 个专职 Decode 节点物理拆池，彻底消除双相干扰，并为两阶段分别匹配最优并行策略与芯片配比。',
              refLessonId: '5.1',
            },
            {
              term: 'KV Transfer Latency',
              brief: 'P 节点算完初始 KV Cache 后通过 NVLink / RDMA 快递给 D 节点的传输耗时，直接计入 TTFT，决定 PD 分离能否跑赢混布。',
              refLessonId: '7.1',
            },
            {
              term: 'Layer-wise Pipelined Transfer',
              brief: '逐层流式传输：P 节点刚算完第 1 层就立刻异步 RDMA 发送第 1 层 KV，同时继续算第 2 层，把传输延迟藏进计算影子里。',
              refLessonId: '7.2',
            },
            {
              term: 'Stranded Capacity',
              brief: '算力搁浅：静态写死 P:D 机器比例时，一旦业务输入输出长度比剧烈波动，就会出现“P 池排队打爆、D 池昂贵显卡闲置吃灰”的资源错配。',
              refLessonId: '9.3',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: 'Prefill（重算力、爆发式独占 SM）和 Decode（重带宽、毫秒级平稳节拍）天生水火不容。把它们硬混在同一张卡上，就像让“满载重卡”和“外卖电驴”挤同一条窄巷——哪怕用 Chunked Prefill 交错放行（见 `5.9`），也依然被迫共用同一套硬件型号与并行切分策略！以 **DistServe、Mooncake、DeepSeek 推理集群与 NVIDIA Dynamo** 为代表的工业界前沿方案干脆物理分家：划出一批高算力机器当 **“读题车间（Prefill Pool）”**，再划出一批大显存高带宽机器当 **“写字车间（Decode Pool）”**，读完题立刻通过 **NVLink / GPUDirect RDMA** 高速气动管道把 KV 草稿纸秒送到写字车间，实现双相零干扰与 Goodput 跃迁！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '解耦三大红利：零干扰 + 独立并行度 + 异构硬件降本：',
              body: '① **Zero Interference**：P 节点全力冲刺压低 TTFT，D 节点绝不被突发长文打断，稳定守住 `ITL P99 ≤ 30ms` 并放胆把 Batch 拉满；② **独立并行度（Independent Parallelism）**：P 节点为了压低单条长 Prompt 的 TTFT 可开较大 **TP（张量并行）**，而 D 节点为了减少 AllReduce 延迟并装下超大 Batch，可采用小 TP + 大 **DP/EP（数据/专家并行）**；③ **异构选型**：P 池配算力天花板芯片（如 B200 / H100），D 池可选大显存高带宽高性价比卡（如 H200 / H20），把每分 TCO 榨到极致。',
            },
            {
              lead: '核心命门：KV Cache 跨节点迁移与逐层流水隐藏（Layer-wise Pipelining）：',
              body: 'P 节点算完初始 KV 后，必须把这份数据从 P 的 HBM 零拷贝送进 D 的 HBM（经由 **NVIDIA NIXL / Mooncake Transfer Engine** 驱动 **GPUDirect RDMA** 或机柜内 NVLink，绕过 CPU 内存）。如果等全 80 层算完再整体发送，TTFT 会平白多出一截传输税；工业界标配 **Layer-wise Pipelining（逐层流式异步传输）**：算完第 `k` 层立刻异步发第 `k` 层 KV，GPU 同时算第 `k+1` 层，最终暴露在外的有效传输延迟几乎只剩最后一层的零头！',
            },
            {
              lead: '为什么 GQA / MLA 与 FP8 KV 是 PD 分离大规模落地的先决条件？',
              body: '算一笔带宽账就秒懂：如果是老式 MHA 70B 模型，一条 32K Prompt 的 BF16 KV 高达 **80 GB**——就算走 400Gbps（50 GB/s）顶级 InfiniBand 也要硬传 `1.6 秒`，根本划不来！正是因为 **GQA-8** 把它压到 `10 GB`、**FP8 KV** 再砍半到 `5 GB`、**DeepSeek MLA** 更是砍到区区 **`~2.2 GB`**（在 400Gbps RDMA 下仅需 **`~44 ms`**），PD 分离才真正迈过经济盈亏线！',
            },
            {
              lead: '动态 xPyD 比例与防算力搁浅（衔接控制面 `9.3`）：',
              body: '线上流量并非一成不变：白天可能是长文档 RAG（输入极长，需 `3P1D`），晚上变成深度思考长思维链（输出极长，需 `1P3D`）。静态写死机器池会引发严重的 **Stranded Capacity（算力搁浅）**；现代控制面（NVIDIA Dynamo / llm-d，详拆见 `9.3`）支持不重启引擎热切换节点角色，按实时队列水位动态调节 `xPyD` 比例。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '同卡 Chunked Prefill vs 物理 PD 分离（xPyD）架构选型决策卡',
          problem: '团队拥有 2 台 8 卡 H100 节点（配备普通 25GbE 以太网）准备上线 70B 推理服务，架构师纠结要不要强上最火的 PD 分离架构。',
          why: 'PD 分离不是免费的——它用“跨机 KV 传输网络税 + 静态拆池弹性损失”换取“双相零干扰 + 异构最优配比”，极其依赖底层网络带宽与集群规模。',
          fix: '严守硬件与规模红线：**单机 / 小规模（≤ 16 卡）或仅配备低速以太网（≤ 100GbE 非 RDMA）** → 死守同卡 **Chunked Prefill**（简单稳健，零网络税）；**多机规模化集群（≥ 32 卡）+ 200~400Gbps RDMA/NVLink + 长上下文（≥ 8K）且双 SLO 严苛** → 果断上 **PD 分离**！',
          tradeoffs: 'PD 分离大幅提升长文高并发下的 SLO Goodput（论文与实测常达 1.5~3×），但显著增加控制面调度、KV 内存预留握手、跨机故障恢复与防算力搁浅的运维复杂度。',
          whenToUse: '长输入（RAG / Agent / 长文档分析）且对 TTFT 与 ITL P99 同时要求严苛、具备高速 IB/RoCE RDMA 或 NVLink 域的中大型集群。',
          whenNotToUse: '短上下文（< 2K）简单对话、低速 TCP 网卡环境、或机器数太少连最小 `1P1D` 冗余都凑不齐的团队。',
        },
        {
          type: 'code',
          title: 'PD 分离传输账：不同 KV 压缩与网卡带宽下的 32K 上下文迁移耗时',
          filename: 'pd_kv_transfer_math.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 算账：32K 上下文在不同架构 KV 体积与网络下，跨机迁移一次 KV 需要多少毫秒？
seq_len = 32768
kv_models = [
    ("Llama-70B GQA-8 (BF16)", 2 * 80 * 8 * 128 * 2),   # 320 KiB/tok -> 10.0 GB
    ("Llama-70B GQA-8 (FP8)",  2 * 80 * 8 * 128 * 1),   # 160 KiB/tok ->  5.0 GB
    ("DeepSeek-V3 MLA (BF16)", 61 * 576 * 2),           #  68.6 KiB/tok -> 2.14 GB
]
links = [("25GbE TCP (2.5 GB/s)", 2.5), ("400Gb IB RDMA (45 GB/s)", 45.0), ("NVLink4 (400 GB/s)", 400.0)]

for m_name, bpt in kv_models:
    kv_gb = (seq_len * bpt) / (1024**3)
    times = " | ".join(f"{l_name}: {kv_gb/bw*1000:5.0f}ms" for l_name, bw in links)
    print(f"{m_name:24s} ({kv_gb:4.2f} GB) -> {times}")
print("结论：没有 RDMA + GQA/MLA/FP8 瘦身，25GbE 传 10GB 要 4000ms，PD 分离直接负优化！")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 大模型推理部署拓扑三代演进',
          headers: ['部署拓扑', 'Prefill / Decode 关系', '并行与硬件配比', '核心收益与工程代价'],
          rows: [
            ['传统混布（Colocated）', '同卡交替抢占执行', '被迫共享同一套 TP 与卡型', '部署最简、无网络税；但长 Prefill 严重打爆 Decode ITL'],
            ['Chunked Prefill（同卡切块）', '同卡切块拼进同一步前向', '仍共享同一卡型与 TP', '单机可落地，ITL 毛刺降 70%+；但重读权重略拖慢长文 TTFT'],
            ['PD 分离（Disaggregated xPyD）', '物理拆入独立 P 池与 D 池', 'P/D 各自独立最优 TP/DP/EP 与异构卡', '双 SLO Goodput 极致；强依赖 RDMA/NVLink 传 KV 与动态弹性比例'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：算清 P:D 节点黄金配比的第一性原理',
          content:
            '线上搭 PD 分离集群，到底配几台 P 几台 D？只需对齐两池的**吞吐瓶颈**即可：设单请求平均输入 `S_in`、平均输出 `S_out`，单台 P 节点每秒处理输入吞吐为 `R_p (in_tok/s)`，单台 D 节点在满足 ITL 红线下每秒产出 `R_d (out_tok/s)`。要让两池都不排长队也不吃灰，节点数之比必须严格满足：**`N_P / N_D = (S_in / R_p) / (S_out / R_d)`**！一旦业务输入输出比翻倍，控制面就必须按此公式热调整 `xPyD` 比例。\n核心工程表达：PD Disaggregation（PD 分离）通过解耦计算密集 P 池与带宽密集 D 池消除尾部延迟干扰，其工程经济性由 MLA/FP8 KV 体积压缩、逐层 RDMA 流水隐藏与弹性 xPyD 调度共同决定。',
        },
        {
          type: 'quiz',
          question:
            '思考题：在一个 4P4D 的 PD 分离集群中，如果线上突然涌入大量“输入 32K 长合同分析、输出仅 100 字结论”的请求，运维系统会观察到什么现象？应该如何动态调整？',
          answer:
            '由于输入输出比剧烈升高（从常态约 4:1 飙至 320:1），P 池会瞬间被海量长 Prefill 塞满排队导致 **TTFT 雪崩**，而 D 池因为每条请求只吐 100 字、很快写完下车，导致昂贵的 D 节点算力与显存大量闲置（**Stranded Capacity 算力搁浅**）。系统应立即触发弹性角色重配，调大 P:D 节点比例（例如动态切换为 `6P2D` 或 `7P1D`），并启用前缀缓存卸载减轻 P 池重复计算压力。',
        },
      ],
    },
    {
      id: '5.6',
      title: '5.6 MoE（混合专家）模型的推理挑战',
      isCore: false,
      tier: 'established',
      readTime: '8 分钟',
      tags: ['MoE', 'DeepSeek-V3', 'All-to-All', '专家并行', 'Load Imbalance'],
      goal: '算清 MoE“低激活计算 vs 全权重驻留”的显存与带宽反差，吃透 Expert Parallelism (EP)、All-to-All 通信墙、Routing 负载不均木桶效应与双微批次重叠。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Sparse MoE (Total vs Active)',
              brief: '稀疏混合专家：总参数量极高（决定知识容量与 HBM 占位，如 671B），但每个 Token 仅经 Router 路由激活极少专家（决定计算量，如 37B）。',
              refLessonId: '5.1',
            },
            {
              term: 'Expert Parallelism (EP)',
              brief: '专家并行：将 256 个专家均摊存放在多张 GPU 上，避免单卡装不下全部权重，代价是每层引入跨卡 Token 路由的 All-to-All 通信。',
              refLessonId: '7.3',
            },
            {
              term: 'Routing Load Imbalance',
              brief: '路由负载不均：高频语义导致少数“热门专家”排起长队，而冷门专家闲置，整层同步屏障被最慢那张卡死死拖住（Straggler 木桶效应）。',
              refLessonId: '7.5',
            },
            {
              term: 'Grouped GEMM & Dual-Batch Overlap',
              brief: 'Grouped GEMM 一次核函数发射并发执行所有本地专家的变长矩阵乘；Dual-Batch Overlap 把 Batch 拆半，让 A 批通信藏进 B 批计算里。',
              refLessonId: '9.1',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '稠密模型（Dense，如 Llama-70B）像一位**全科名医**：不管你问感冒还是骨折，每次看病都要调动全部 700 亿参数；而 **MoE（Mixture-of-Experts，如 DeepSeek-V3 671B / Qwen3-MoE）** 像一座**超级三甲综合医院**：全院养着 256 位专科大专家，每次挂号先由导诊台（**Gating Router**）按语义挑出最对口的 `Top-8` 专家会诊——总参数高达 **671B**（智商顶天），每个 Token 实际只消耗 **37B** 的算力！可这份神奇的“算力平权”在推理系统里抛出了三大硬骨头：**全院专家必须 24 小时常驻昂贵 HBM（显存极吃重）**、**人少时每个专家手里分不到几个字（算术强度崩塌）**，以及**病人满楼乱跑挂号引发的 All-to-All 电梯大堵车**！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '显存驻留 vs 低并发算术强度崩塌（The Batch Size Amplification Tax）：',
              body: '虽然单个 Token 只激活 `37B`（仅占总参数 `5.5%`），但因为无法预知下一个字会点名哪 8 个专家，全量 `671B` 参数（FP8 仍需 `~671 GB`，加上 KV Cache 至少需要 1~2 台 8 卡 H200/H800）必须全部驻留 HBM！更致命的是 Decode 算术强度被**稀疏度稀释**：当总并发 `Batch = 64`、共有 `E = 256` 个专家且每次选 `k = 8` 时，平均每个专家每步只能分到 **`64 × 8 ÷ 256 = 2` 个 Token**！搬一整份专家权重只算 2 个字，算术强度跌到地板！要喂饱单个专家的 Tensor Core（比如每专家拿到 32+ Tokens），全集群总并发 Batch 必须推高到 **`1024+`**！',
            },
            {
              lead: 'Expert Parallelism (EP) 与跨机 All-to-All 通信墙：',
              body: '稠密模型多卡推理靠 **TP（张量并行）**，通信模式是规则的 `AllReduce`；而超大规模 MoE（如 64~320 卡部署）必须走 **大规模 EP（Expert Parallelism）+ DP Attention**——每张卡只存几个专家，前向时先做一次 **Dispatch All-to-All**（把各卡 Token 按路由结果发给对应专家所在的远端 GPU），算完 **Grouped GEMM** 后再做一次 **Combine All-to-All** 传回原卡！如果跨机 RDMA 网络延迟高，All-to-All 耗时动辄占掉端到端延迟的 **40%~50%**（如 DeepSeek 开源 **DeepEP** 专攻低延迟 IBGDA RDMA 直发内核）。',
            },
            {
              lead: '专家负载不均（Routing Load Imbalance）与冗余专家热备（EPLB）：',
              body: '真实语言高度偏态——标点、高频助词和常见代码关键字总会扎堆涌向少数“明星专家”。一旦 256 个专家里最忙的那 1 个分到了平均负载的 `4×` Token，其余 255 个算完的专家只能在 Combine 屏障前原地发呆！工业界解法（如 DeepSeek **EPLB 专家负载均衡**）是实时监控各专家热度，给最火的明星专家在多张卡上部署 **动态冗余副本（Redundant Expert Replicas）** 分流，把最大负载比从 `4×` 压回 `~1.1×`。',
            },
            {
              lead: '双微批次计算通信重叠（Two-Batch / Dual-Batch Overlap）：',
              body: '为了彻底藏起沉重的 All-to-All 通信，生产级 MoE 引擎把当前步的超大 Batch 劈成 `Micro-Batch A` 和 `Micro-Batch B` 两个乒乓半场：当 GPU Tensor Core 正在全力跑 `A` 批的 Attention/MLA 与 Grouped GEMM 计算时，网卡 RDMA 引擎同步在后台执行 `B` 批的 Dispatch/Combine All-to-All 搬运，随后立刻切换角色，硬生生把 40% 的网络通信税藏进计算影子里！',
            },
          ],
        },
        {
          type: 'decision_card',
          title: 'MoE 推理并行策略选型决策卡（机内 TP vs 跨机大规模 EP）',
          problem: '拿到 671B FP8 MoE 模型，团队只有 1 台 8 卡 H200（低并发内网助手）vs 拥有 16 台 8 卡 H800（高并发对外 API 平台），并行切分方案该如何截然不同？',
          why: 'TP 延迟最低但单卡重复搬权重且跨机通信爆炸；EP 消除权重冗余、吞吐极限高，但依赖超高全局 Batch 与极低延迟跨机 All-to-All 通信。',
          fix: '**单机 8 卡低并发（低延迟优先）** → 优先 **TP=8**（利用 900 GB/s NVLink 把每个专家切薄，Batch=1 时 8 张卡合力搬权重，压低单用户 TPOT）；**多机大集群高并发（极致成本/吞吐优先）** → 转向 **DP Attention + Large-Scale EP（如 EP=32/64）+ EPLB 冗余专家 + 双微批次重叠**！',
          tradeoffs: '大规模 EP 在高并发下能把单百万 Token 成本打成白菜价，但系统复杂度飙升（需要定制 DeepEP / NVSHMEM 低延迟通信内核），且低并发波谷期单用户延迟劣于纯 TP。',
          whenToUse: '总并发可轻松凑出每专家 ≥ 16~32 Tokens、且底层具备高速 NVLink（如 NVL72）或无阻塞 400Gbps IB RDMA 网络时，坚定走大规模 EP。',
          whenNotToUse: '单机单人本地运行或极低并发专线（强上跨机 EP 只会平白多吃 All-to-All 延迟，且专家根本吃不饱）。',
        },
        {
          type: 'code',
          title: 'MoE 专家饥饿账本：需要多大全局 Batch 才能喂饱 256 个专家？',
          filename: 'moe_expert_batch_math.py',
          language: 'python',
          defaultExpanded: true,
          code: `# DeepSeek-V3 级 MoE (256 路由专家, 每 Token 选 Top-8) 在不同全局并发下的单专家负载
num_experts = 256
top_k = 8
imbalance_factor = 2.2  # 未开 EPLB 时热门专家常见负载倾斜倍数

print(f"{'全局并发 Batch':>14s} | {'平均每专家 Tokens':>16s} | {'最热专家 Tokens(2.2x)':>20s} | {'Tensor Core 喂饱状态'}")
print("-" * 82)
for global_batch in [1, 16, 64, 256, 1024, 4096]:
    avg_tok = (global_batch * top_k) / num_experts
    hot_tok = avg_tok * imbalance_factor
    status = "极度饥饿 (GEMV 带宽墙)" if avg_tok < 16 else ("半饱过渡" if avg_tok < 64 else "吃满 Tensor Core (高 MFU!)")
    print(f"{global_batch:14d} | {avg_tok:16.2f} | {hot_tok:20.1f} | {status}")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 稠密模型（Dense）vs 稀疏混合专家（MoE）推理工程特征',
          headers: ['对比维度', '稠密模型（如 Llama-70B）', '超大规模 MoE（如 671B 激活 37B）'],
          rows: [
            ['单 Token 激活算力', '与总参数成正比（`~140 GFLOPs/tok`）', '仅与激活参数成正比（`~74 GFLOPs/tok`，近乎腰斩）'],
            ['显存容量门槛', '中等（FP8 约 `70 GB`，单卡 H200 可装）', '极高（全量 FP8 需 `~671 GB`，必须多卡/跨机驻留）'],
            ['喂饱算力所需 Batch', '中等（`B ≈ 64~128` 即接近拐点）', '极大（需乘以 `E / k = 32×`，全局 Batch 需 `1024+`）'],
            ['主导多卡通信原语', '规则的 `AllReduce`（张量并行 TP）', '动态变长 `All-to-All`（专家并行 EP + DeepEP）'],
            ['核心系统攻坚点', '量化 + Continuous Batching', '大 Batch 聚合 + Grouped GEMM + EPLB 均衡 + 双批重叠'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：为什么机柜级超节点（NVL72）天生是为大规模 MoE 造的？',
          content:
            '在传统 8 卡服务器里跑 `EP=64`，64 张卡跨越了 8 台机器，每层两趟 `All-to-All` 都要穿过相对较慢的机间网卡（`50 GB/s`），通信极易爆表；而 **NVL72 超节点** 把 **72 张 Blackwell GPU 装进同一个 1.8 TB/s 全互连 NVLink 内存域**里，64 路专家并行彻底变成**域内零跨机超高速通信**！硬件架构与 MoE 稀疏算法的双向奔赴，正是 2025–2026 年 AI 芯片演进的底层主线。\n核心工程表达：MoE 推理降本的本质是在超高并发下摊薄全量专家显存驻留成本，并通过 Large-Scale EP、EPLB 动态副本均衡与 Dual-Batch Overlap 消除 All-to-All 通信热点与木桶掉队。',
        },
        {
          type: 'quiz',
          question:
            '思考题：为什么说超大规模 MoE 模型在“单用户本地电脑跑”时性价比不一定比小稠密模型高，但在“云端高并发 API 平台”中却能把每百万 Token 价格打成白菜价？',
          answer:
            '本质是“固定显存门槛 vs 边际算力摊薄”的经济学！本地单用户跑 671B MoE，你必须先花重金买下超大内存装进全部 671B 权重，却只服务自己 1 个并发（单专家每次只算 0 或 1 个 Token，算力利用率极低）；而在云端高并发 API 集群中，上千名用户的请求通过 DP+EP 聚合成超大 Batch，每个专家都被喂饱跑出极高 MFU，庞大的显存成本被海量并发彻底摊薄，37B 极低的单 Token 激活计算量直接转化成断层领先的商业低价！',
        },
      ],
    },
    {
      id: '5.7',
      title: '5.7 科学压测军规、推理引擎横评与 Triton / TileLang 算子初体验',
      isCore: true,
      tier: 'established',
      readTime: '9 分钟',
      tags: ['核心主线', '科学压测', 'vLLM / SGLang', 'Triton', 'TileLang', 'CUTLASS'],
      goal: '守住工业界科学压测四大铁律（开环泊松/同步计时/锁长度/Goodput 帕累托），看懂三大引擎选型逻辑，并亲手读懂 25 行 Triton Fused Softmax 如何把 HBM 读写砍掉 75%。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Open-Loop vs Closed-Loop',
              brief: '闭环压测（固定并发数发完再发）会掩盖排队延迟；开环压测（按泊松分布恒定 QPS 发压）才能测出真实的生产排队雪崩与 P99 延迟。',
              refLessonId: '8.1',
            },
            {
              term: 'Goodput Pareto Frontier',
              brief: '横轴为延迟（TTFT / ITL P99）、纵轴为单卡吞吐（tok/s/GPU）的帕累托前沿曲线，是衡量推理引擎优劣的唯一工业金标准。',
              refLessonId: '5.1',
            },
            {
              term: 'Kernel Fusion (算子融合)',
              brief: '把多个逐元素/归约小算子合并进 1 个 GPU Kernel，中间张量全程留在寄存器/SRAM 里不落盘 HBM，成倍拉高有效内存带宽。',
              refLessonId: '4.3',
            },
            {
              term: 'Triton / TileLang / CuTe',
              brief: '现代 GPU 算子开发三级阶梯：Triton（Python 块级快速融合）→ TileLang（跨 GPU/NPU 显式片上调度）→ CUTLASS/CuTe（压榨 TMA/WGMMA 极限）。',
              refLessonId: '9.1',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '外行发到群里的“大模型测速报告”，资深性能工程师扫一眼就能挑出 4 个致命硬伤：把冷启动算进均值、用 Python `time.time()` 测异步 GPU 核函数、不锁输出长度让模型早吐 `EOS` 虚高速度、只报 Mean 平均延迟掩盖 P99 灾难！想要真正拿到 AI Systems 工程师的硬核入场券，必须一手握紧**大厂级科学压测军规（测出真实 Goodput 帕累托曲线）**，另一手用 25 行类 Python 语法的 **OpenAI Triton**（或新一代跨平台块级语言 **TileLang**）亲手写一个 **Fused Softmax / RMSNorm 融合算子**，亲眼看着有效显存带宽从 `600 GB/s` 飙升到 `2,600+ GB/s`！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '大厂科学压测五大铁律（避开 90% 新手假数据）：',
              body: '① **强制 Warmup 预热**（正式采样前空跑 3~5 轮，剔除 CUDA Context 初始化、权重冷缺页与 `torch.compile` / Triton JIT 编译耗时）；② **异步精确同步计时**（微基准必用 `torch.cuda.Event(enable_timing=True)` + `torch.cuda.synchronize()`，绝不裸用 `time.time()` 测发射耗时）；③ **锁死输出长度**（加 `--ignore-eos`，防止不同量化/引擎生成字数不同导致吞吐不可比）；④ **开环泊松压测（Open-Loop Poisson Arrival）** 替代纯固定并发闭环，真实暴露队列积压；⑤ **必报 P50/P95/P99 与 SLO Goodput 帕累托曲线**，拒绝单一平均数！',
            },
            {
              lead: '三大主流推理引擎生产横评（vLLM vs SGLang vs TensorRT-LLM）：',
              body: '**vLLM（v1）** 是生态覆盖最广的通用霸主（模型首发支持最快、Chunked Prefill 与多进程零开销调度极其稳健，内置 `vllm bench serve`）；**SGLang** 凭借原生 **RadixAttention** 前缀树与零开销结构化输出（xgrammar）在多轮 Agent / 共享前缀 / DeepSeek MLA+EP 场景屡屡领跑；**TensorRT-LLM** 依托 NVIDIA 官方深度编译图优化与最新 Blackwell NVFP4 首发算子，在固定大流量标品模型（追求极限单卡 TCO）上常拿硬件理论天花板。',
            },
            {
              lead: 'Triton 算子融合为什么 25 行代码就能提速 3~4 倍？',
              body: '在原生 PyTorch（Eager Mode）里写一行 `softmax(x)`，底层会依次发射 `max` → `sub` → `exp` → `sum` → `div` 至少 **4~5 个独立 CUDA Kernel**，每跑一个都要把整张大矩阵从 HBM 完整读进来再写回去，白白产生 **8~10 趟 HBM 搬运**！用 **OpenAI Triton** 以 Program/Block（数据块）为抽象，把整行数据 **一次性读进片上 SRAM/寄存器**，一口气做完减最大值、求指数、归一化后再写回 HBM，把访存砍到理论底线 **1 读 1 写（2 趟）**，带宽受限算子直接白捡 **3~4× 实测加速**！',
            },
            {
              lead: '算子工程进阶阶梯：Triton → TileLang → CUTLASS / CuTe：',
              body: '日常写 Norm / RoPE / Activation / Softmax 等访存密集融合算子，**Triton** 开发效率无敌；当需要显式控制片上 Shared Memory 缓冲、多级流水线并兼顾国产 NPU/多芯片后端时，新兴的 **TileLang** 正迅速崛起；而要手搓接近硬件物理极限的 FP8/FP4 GEMM 或 FlashMLA，则需下潜至 **CUTLASS / CuTe**（详见深水区 `9.1`）。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '生产推理引擎选型决策卡（vLLM vs SGLang vs TensorRT-LLM）',
          problem: '团队即将上线一款面向企业的 Coding Agent + 长文档问答服务，架构评审时三派分别力挺 vLLM、SGLang 和 TensorRT-LLM，该如何拍板？',
          why: '三大引擎的底层核心算子（FlashInfer/FlashAttention/FP8 GEMM）差距已大幅缩小，真正的分水岭在于**前缀树调度、结构化输出开销、新模型上线速度与运维编译成本**。',
          fix: '**通用多模型 SaaS 平台 / 快速跟进开源新模型** → 首选 **vLLM v1**（社区与生态最稳）；**重度多轮 Agent / 高前缀复用 / 强 JSON Tool Calling / DeepSeek MoE** → 首选 **SGLang**（RadixAttention + 极简轻量前端）；**超大规模固定单一模型（千卡级压榨最后 10% 硬件极限）** → 评估 **TensorRT-LLM**（或接入 NVIDIA Dynamo 统一编排）。',
          tradeoffs: 'TRT-LLM 强依赖版本对齐与引擎构建流程（虽已引入 PyTorch Backend 简化），迭代灵活度仍弱于纯 Python 入口的 vLLM/SGLang。',
          whenToUse: '选型前务必用同一套真实业务 Prompt 分布跑 **Open-Loop 压测**，对照各自在相同 `TTFT / ITL P99` 红线下的 **Goodput**，用数据拍板！',
          whenNotToUse: '切忌只看某个公众号在 `Batch=1` 或短句假数据上的单点跑分就草率全网切换引擎。',
        },
        {
          type: 'code',
          title: '25 行 OpenAI Triton Fused Softmax 核心代码（1 读 1 写锁死片上 SRAM）',
          filename: 'triton_fused_softmax.py',
          language: 'python',
          defaultExpanded: true,
          code: `import triton
import triton.language as tl

@triton.jit
def fused_softmax_kernel(out_ptr, in_ptr, row_stride, n_cols, BLOCK_SIZE: tl.constexpr):
    # 每个 GPU Program 实例负责 1 整行：一次性读进 SRAM -> 片上全融合计算 -> 一次性写回 HBM!
    row_idx = tl.program_id(0)
    col_offsets = tl.arange(0, BLOCK_SIZE)
    mask = col_offsets < n_cols

    # 1. 唯一一次 HBM 读取 (越界位置填 -inf 防止污染最大值)
    row = tl.load(in_ptr + row_idx * row_stride + col_offsets, mask=mask, other=-float('inf'))

    # 2. 全程在寄存器/SRAM 内完成 Safe Softmax (零中间张量写回 HBM!)
    row_minus_max = row - tl.max(row, axis=0)
    numerator = tl.exp(row_minus_max)
    softmax_out = numerator / tl.sum(numerator, axis=0)

    # 3. 唯一一次 HBM 写回 (总访存从 PyTorch Eager 的 ~8 趟直降为理论极限 2 趟!)
    tl.store(out_ptr + row_idx * row_stride + col_offsets, softmax_out, mask=mask)`,
        },
        {
          type: 'table',
          title: '核心对比表 · 新手测速踩坑 vs 大厂科学压测实战标准',
          headers: ['实战维度', '新手常见踩坑做法', '大厂级科学压测标准'],
          rows: [
            ['GPU 异步计时', 'Python `time.time()` 直接包住前向调用', '`torch.cuda.Event(enable_timing=True)` + `synchronize()`'],
            ['冷启动与编译', '把第 1 次推理和 JIT 编译算入均值', '强制空跑 3~5 次 Warmup 预热后再开始正式采样'],
            ['输出长度控制', '放任模型随机早停，比较不同字数吞吐', '开启 `--ignore-eos` 锁定输入/输出分布（或按真实分布采样）'],
            ['发压模式与口径', '闭环固定并发 + 只报单一 Mean 平均延迟', '开环泊松流（`--request-rate`）+ **P50/P95/P99 Goodput 帕累托图**'],
            ['算子融合实操', '上来硬啃上千行手写 CUDA C++ 共享内存', '用 **Triton / TileLang** 30 行实现 85%+ 带宽，进阶读 CUTLASS'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '高频压测命令与简历加分项目配方',
          copyText: `vllm serve Qwen/Qwen2.5-7B-Instruct --max-model-len 8192 --enable-prefix-caching\nvllm bench serve --model Qwen/Qwen2.5-7B-Instruct --num-prompts 200 --request-rate 8 --ignore-eos`,
          content:
            '1. 启动服务：`vllm serve Qwen/Qwen2.5-7B-Instruct --max-model-len 8192 --enable-prefix-caching`\n2. 开环泊松压测：`vllm bench serve --model Qwen/Qwen2.5-7B-Instruct --num-prompts 200 --request-rate 8 --ignore-eos`（配合阿里 `EvalScope` 或 NVIDIA `GenAI-Perf` 扫多档 QPS 绘出帕累托曲线）。\n3. 镇站简历配方：同卡同分布对比 vLLM vs SGLang 在多轮长前缀场景下的 P99 TTFT/ITL 曲线，再附上自写 Triton Fused RMSNorm/Softmax 用 `ncu` 测出实效带宽从 `700 GB/s` 跃升至 `2.5+ TB/s` 的实证截图！\n核心工程表达：工程化推理简历项目的黄金验证闭环是在可控 SLO 下对照 vLLM / SGLang 的 Prefix Caching 命中率、开环泊松 Goodput 帕累托曲线与自定义 Triton 融合算子的实效带宽收益。',
        },
        {
          type: 'quiz',
          question:
            '思考题：有同学用 `for _ in range(100): t0 = time.time(); y = model(x); print(time.time() - t0)` 测出 GPU 单次推理只要 0.08 毫秒，兴奋地发了朋友圈。请指出这段代码犯了哪两个致命错误？',
          answer:
            '第一，**未做异步流同步**！PyTorch 调用 GPU 算子只是 CPU 往 CUDA Stream 队列里异步“塞了一张任务单”就立刻返回，`0.08 ms` 测到的根本不是 GPU 算完的时间，而是 Python 发射 Kernel 的 CPU 开销！必须在起止点插入 `torch.cuda.synchronize()` 或改用 `torch.cuda.Event` 在 GPU 侧打点。第二，**缺少 Warmup 预热**，且循环内调用 `print` 引入了 host I/O 噪声，还应剔除前几次冷启动后统计中位数与 P99。',
        },
      ],
    },
    {
      id: '5.8',
      title: '5.8 2026 最前沿论题与新卡点全景（Agentic KV I/O 墙 / AFD / RL Rollout / MXFP4 / NSA）',
      isCore: true,
      tier: 'emerging',
      readTime: '9 分钟',
      tags: ['核心主线', '2026 前沿', 'Agentic KV', 'AFD', 'RL Rollout', 'MXFP4', 'NSA'],
      goal: '站在 Principal 前沿雷达高度，建立 2025–2026 工业界六大真实新卡点全景地图（Agentic Storage I/O 墙、AFD 边界税、RL Rollout 长尾、Scale-Up MoE、MXFP4 反量化与 NSA 块稀疏），精准衔接模块九深水区。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Agentic Storage I/O Wall',
              brief: '多轮 Agent 前缀命中率超 90% 后，系统瓶颈从“GPU 算力”剧烈漂移至“从外部 DRAM/NVMe/RDMA 池疯狂拉取历史 KV 的 I/O 带宽墙”。',
              refLessonId: '9.4',
            },
            {
              term: 'AFD (Attention-FFN Disaggregation)',
              brief: '比 PD 分离更极致的解耦：在同一解码步内把显存密集的 Attention 与算力密集的 MoE FFN 拆到异构节点池执行，但也引入严苛的微秒级边界税。',
              refLessonId: '9.3',
            },
            {
              term: 'RL Rollout Long-Tail',
              brief: 'RLVR/GRPO 后训练中 70%+ 耗时死在并发生成长思维链，少数极长样本把全集群卡在同步屏障，加上推理/训练权重同步气泡。',
              refLessonId: '9.4',
            },
            {
              term: 'MXFP4 / NVFP4 & NSA',
              brief: '硬件原生微缩放 4-bit 浮点（每 16/32 数共享独立缩放因子）与硬件感知块级原生稀疏注意力（Native Sparse Attention），主攻百万上下文极限提速。',
              refLessonId: '9.2',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '“防单卡 OOM”“PagedAttention”“Prefill vs Decode 冲突”已经是 2024 年的入门常识。跨入 **2025–2026 工业界一线深水区**，随着 **40+ 轮 Coding Agent（输入输出比 300:1 倒挂）**、**Test-Time Compute 万字思维链**、**万亿级稀疏 MoE** 与 **百万上下文**全面落地，系统最痛的物理瓶颈已经发生结构性大迁徙——从“单卡 HBM 容量与算力”漂移到了 **「外部 KV 存储 I/O 墙」「解耦边界税与算力搁浅」「RL Rollout 长尾木桶」「机柜级 All-to-All 通信与液冷墙」「4-bit 反量化开销与稀疏不规则访存」** 五大新战场！本节是你的前沿雷达总图，每一条战线都将直接通向模块九（`9.1`–`9.4`）的源码与微架构深水拆解。',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '① 战场一：KV 池化与「Agentic Storage I/O 墙」（详拆见 `9.3` / `9.4`）：',
              body: 'KV 优化走完 `Paged → GQA → MLA → RadixAttention → FP8 KV` 后，多轮 Agent 场景单会话上下文动辄 100K+ 且携带 20 秒工具调用空窗，必须通过 **Mooncake / LMCache / NVIDIA NIXL** 把冷热 KV 分级卸载到 Host DRAM / NVMe SSD / 远端 RDMA 池。**2026 新卡点**：当前缀命中率超过 90%，GPU 根本没多少算力活可干，反倒把功耗掉到 25% 干等网卡与 PCIe 从外部池把几十 GB 历史 KV 搬回 HBM——**Storage I/O 吞吐反客为主成了头号瓶颈**！',
            },
            {
              lead: '② 战场二：分离式推理深化（PD → AFD）的「边界税与算力搁浅」（详拆见 `9.3`）：',
              body: '在超大 MoE 中，哪怕在纯 Decode 阶段内部，Attention（受限于 KV 访存与容量）和 FFN/Experts（需要超大 Batch 吃满 GEMM 算力）也存在显著异构，催生了 **AFD（Attention-FFN Disaggregation）**——把 Attention 和 FFN 进一步拆池互联。**2026 新卡点**：每层往返跨机传输激活值的 **Boundary Tax（微秒级通信边界税）** 极易反噬收益，且昼夜流量比例剧变会导致静态拆分池出现严重的 **Stranded Capacity（算力搁浅）**，倒逼控制面（Dynamo / llm-d）全面走向动态无重启角色切换。',
            },
            {
              lead: '③ 战场三：Test-Time Compute 与 RL 后训练的「Rollout 长尾与权重同步」（详拆见 `9.4`）：',
              body: '以 DeepSeek-R1 / GRPO 为代表的强化学习范式让**“推理吞吐直接决定训练速度”**——整个 RL 流水线 **70%~80% 的墙钟时间**耗费在并发 Rollout 生成长思维链。**2026 新卡点**：同一批样本长度方差高达 50 倍（300 字 vs 2 万字）导致严重的长尾木桶气泡，加之训练完后向推理池同步百 GB 权重引发停机空窗，正推动 **One-Step Off-Policy 异步解耦 Rollout（verl / AReaL）+ NCCL/RDMA 秒级零落盘热更新** 成为 AI Infra 最值钱的攻坚高地。',
            },
            {
              lead: '④ 战场四：Scale-Up 超节点 MoE 与「MXFP4 / NSA 硬件感知突围」（详拆见 `9.1` / `9.2`）：',
              body: '面对千卡级 MoE 的 All-to-All 通信墙，硬件正走向 **机柜级 Scale-Up 共享内存域（如 NVL72，单卡迈入 1000W+ 液冷极限）**；精度侧由 Blackwell 原生 **MXFP4 / NVFP4（每 16/32 元素配独立微缩放因子）** 接棒，彻底解决纯软件反量化指令开销（Dequantization Overhead）；百万上下文侧则靠 **NSA（Native Sparse Attention 原生块级稀疏）** 与 Linear/Mamba 混合架构打破 `O(N²)` 魔咒——但严禁随机细粒度跳读，必须严格对齐 `64×64` **Block-Sparse（块稀疏）** 并手写 TMA/Triton 定制 Kernel 才能兑现真实加速！',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '2026 前沿技术采纳成熟度与投入 ROI 雷达决策卡',
          problem: '面对满屏的 AFD、LMCache、NVFP4、NSA 与异步 RL 框架，中小团队和大厂 Infra 团队分别该立刻落地哪些，哪些应该继续观望？',
          why: '前沿技术存在极高的硬件代际与规模门槛——盲目在 8 卡旧集群上硬追超大规模方案，只会徒增复杂 Bug 却换来负优化。',
          fix: '按成熟度分级采纳：**立刻全量落地（高 ROI）** → FP8 权重与 FP8 KV、Prefix Caching + 前缀感知路由、Chunked Prefill；**中大型 Agent/RL 团队重点投入** → 分级 DRAM/RDMA KV 卸载（NIXL/LMCache）、异步 RL Rollout 零落盘权重同步；**超大规模/下一代芯片前瞻跟踪** → AFD 细粒度分离、原生 NVFP4 训练与自研 NSA 稀疏架构。',
          tradeoffs: '越前沿的软硬协同方案（如 AFD 与自定义块稀疏）越紧耦合特定一代 GPU/互联拓扑，跨芯片迁移成本极高。',
          whenToUse: '制定年度 AI Infra 技术路线图、面试 Staff/Principal 级别系统设计题，或诊断传统调优已触顶的新形态 Agent/RL 瓶颈。',
          whenNotToUse: '连基础的科学压测、PagedAttention 参数调优、FP8 量化和 Prefix Caching 都没配齐时，绝不要越级折腾 AFD！',
        },
        {
          type: 'code',
          title: '2026 新瓶颈雷达量化：Agent 95% 命中时的 I/O 墙 vs 传统冷计算对比',
          filename: 'frontier_2026_bottleneck_radar.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 量化演示：当 Coding Agent 上下文达 64K 且 95% 命中外置 KV 池，瓶颈如何从算力漂移到 Storage I/O！
ctx_len, hit_ratio = 65536, 0.95
kv_gb_fp8 = (ctx_len * hit_ratio * 2 * 80 * 8 * 128 * 1) / (1024**3)  # Llama-70B FP8 KV ≈ 9.5 GB
diff_tokens = int(ctx_len * (1 - hit_ratio))                          # 仅 3,277 新 Token 需 Prefill

# 1. GPU 计算增量 3.2K Token 耗时 (TP=4 H100 FP8 实效 ~4,500 TF)
t_compute_ms = (2 * 70e9 * diff_tokens / 4500e12) * 1000              # 仅 ~102 ms!

# 2. 从外部存储池拉取 9.5 GB 命中 KV 的耗时对比
for tier, bw_gbs in [("本地 NVMe SSD (10 GB/s)", 10.0), ("Host DRAM PCIe5 (50 GB/s)", 50.0), ("400G RDMA 池 (45 GB/s)", 45.0)]:
    t_io_ms = (kv_gb_fp8 / bw_gbs) * 1000
    gpu_idle_pct = max(0, t_io_ms - t_compute_ms) / max(t_io_ms, t_compute_ms) * 100
    print(f"{tier:26s} | 拉取9.5GB={t_io_ms:5.0f}ms vs 算增量={t_compute_ms:4.0f}ms | GPU干等占比={gpu_idle_pct:4.1f}%")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 2026 五大前沿战线、真实新卡点与深水区导航',
          headers: ['2026 前沿战线', '代表技术 / 开源组件', '一线真实新卡点', '破局方向与进阶精读'],
          rows: [
            ['Agentic KV 池化', 'FP8 KV、Mooncake、LMCache、NIXL', '外部 Storage I/O 墙（GPU 干等拉取历史 KV）', '分层异步预取 + 延迟淘汰 + RDMA 直连（见 `9.3` / `9.4`）'],
            ['PD 深化与 AFD', 'NVIDIA Dynamo、llm-d、AFD', '跨机微秒边界税 & 流量波动引发算力搁浅', '事件驱动前缀路由 + 无重启热切换角色（见 `9.3`）'],
            ['RLHF / GRPO Rollout', 'verl、OpenRLHF、AReaL、Long CoT', '70%+ Rollout 耗时 + 长尾木桶 + 权重同步气泡', 'One-Step 异步解耦 Rollout + NCCL 零落盘热更新（见 `9.4`）'],
            ['超节点 MoE Scale-Up', 'Large-Scale EP、NVL72、DeepEP、DualPipe', 'All-to-All 通信墙 + 专家热点 + 1000W+ 液冷墙', '机柜域内 NVLink 锁域 + EPLB 冗余副本（见 `5.6` / `9.1`）'],
            ['超低比特与百万长文', 'Blackwell MXFP4/NVFP4、NSA、混合线性', '软件反量化指令税 + 细粒度随机稀疏访存暴跌', '硬件原生 FP4 融合 + `64×64` 块稀疏算子（见 `9.1` / `9.2`）'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: 'Principal 面试降维打击话术与深水区跳板',
          content:
            '当面试官问“你如何看大模型推理系统的核心瓶颈与未来演进？”时，先稳稳给出基础底座（Prefill/Decode 双相异构 + PagedAttention + Chunked Prefill），紧接着抛出 2026 一线洞察：“但随着多轮 Agent 输入输出倒挂到 100:1 与 RLVR 成为后训练主流，真实线上瓶颈已经全面漂移到 **外置 KV 池的 Storage I/O 墙**、**RL Rollout 长尾同步与秒级权重热更新**，以及 **Blackwell 时代 MUFU/反量化与块稀疏内核协同**！”说完立刻引导展开你最拿手的一条深水线（直接去模块九 `9.1`–`9.4` 武装弹药）！\n核心工程表达：2026 前沿推理系统的瓶颈重心已由单卡计算/显存迁移至跨层 Storage I/O 吞吐、异步 RL Rollout 长尾调度与硬件原生低比特块稀疏算子协同。',
        },
        {
          type: 'quiz',
          question:
            '思考题：原生稀疏注意力（NSA）在数学上砍掉了 80% 以上的长上下文计算量，为什么如果按“逐 Token 随机挑选重要位置（细粒度随机稀疏）”直接写 CUDA 代码，在 H100/B200 上反而可能比 100% 稠密 FlashAttention 跑得更慢？',
          answer:
            '因为 GPU 的 **SIMT Warp 合并访存（Coalesced Memory Access）** 与 **Tensor Core 矩阵乘指令（WGMMA / tcgen05）** 高度依赖大块连续规整的张量布局！细粒度随机稀疏会导致严重的非连续跳读（Irregular Memory Gather）、Cache Line 极度浪费、Warp 线程分支发散，以及根本凑不齐 Tensor Core 所需的最小矩阵块（如 `64×64`），硬件算力利用率瞬间雪崩。必须从算法训练阶段就约束为硬件友好的 **Block-Sparse（块级稀疏，如以 64 Token 为最小选择粒度的 BSR 块）**，再配合 TMA/Triton 定制内核，才能把理论 FLOPs 缩减兑现为真实墙钟加速！',
        },
      ],
    },
    {
      id: '5.9',
      title: '5.9 vLLM 引擎内核拆解、Chunked Prefill 与 6 步容量算账',
      isCore: true,
      tier: 'established',
      readTime: '8 分钟',
      tags: ['核心主线', 'vLLM v1', 'Chunked Prefill', 'Token Budget', '6步容量算账'],
      goal: '拆穿推理引擎黑盒：看懂 vLLM 多进程避开 Python GIL、零填充扁平批处理、Chunked Prefill 削平延迟毛刺，并用 6 步公式算出线上集群真实卡数。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'ITL / TBT',
              brief: '相邻两个输出字之间的真实间隔（Inter-Token Latency），决定了用户看着屏幕是不是“一卡一顿”。',
              refLessonId: '8.1',
            },
            {
              term: 'Token Budget',
              brief: '调度器每步允许塞进 GPU 的最大 Token 总数（vLLM 的 `--max-num-batched-tokens`）。',
            },
            {
              term: 'Chunked Prefill',
              brief: '把超长提示词切成小块分步算，让正在吐字的 Decode 用户搭顺风车，彻底消灭长文本插队卡顿。',
              refLessonId: '5.1',
            },
            {
              term: 'Goodput',
              brief: '同时满足 TTFT 和 TPOT/ITL 体验红线的有效吞吐（超标再快也不算合格产出）。',
              refLessonId: '5.7',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '很多同学知道 vLLM 有 PagedAttention 和 Continuous Batching，但一问到“发一个 HTTP 请求到底怎么变成显卡上的矩阵乘法？为什么来了一篇 16K 长论文会把正在流畅聊天的 30 个用户全卡死？”就答不上来了。把推理引擎当成一个**高峰期公交枢纽**就能瞬间秒懂：传统调度像让一个 300 人旅游团整团包车挤爆检票口，普通乘客全得原地罚站；而现代 vLLM v1 引擎通过**多进程解耦 + 零填充扁平拼车 + 分块预填充（Chunked Prefill）**，把旅游团拆成几批跟散客拼车，既吃满发车算力，又让每个乘客准点到站！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: 'vLLM v1 多进程解耦与异步调度（绕开 Python GIL）：',
              body: '如果把 HTTP 接包、Tokenizer 分词、调度排班和 GPU 算力塞进同一个 Python 进程，Python 的全局锁（GIL）分分钟让顶级显卡停机等 CPU。现代 vLLM v1 把系统硬拆成三层：**API Server 前端**负责收发 JSON 与流式解词，通过 **ZMQ 零拷贝通道** 传给独立的 **EngineCore 调度死循环**，再经共享内存把调度指令发给 **GPU Worker**；同时开启 **Async Scheduling（异步预排班）**——GPU 正在跑第 N 步计算时，CPU 提前排好第 N+1 步的班表，把调度延迟藏进计算影子里。',
            },
            {
              lead: '扁平化零填充批处理（Flat / Ragged Batching）：',
              body: 'Transformer 里的 Linear、RMSNorm 和 MLP 层其实根本不在乎每个 Token 来自哪个用户，只有 Attention 需要区分句子边界。因此 vLLM 不再把不同长度的句子强行补零（Padding）对齐成矩形张量，而是把本步所有 Prefill 碎片和 Decode 新字**压扁拼成一条 1D 连续长龙**，只靠 `query_start_loc`、`block_table` 和 `slot_mapping` 三张极小的索引表告诉 Attention Kernel 去哪里找各自的历史便利贴，实现 **0% 补零浪费**。',
            },
            {
              lead: '分块预填充（Chunked Prefill）与 Token Budget 魔法：',
              body: '假设单步预算 `--max-num-batched-tokens = 2048`，当前有 32 个正在吐字的 Decode 用户（占 32 个 Token 预算），突然杀进来一篇 16,384 字的长文档。调度器不再一口气全算完（那会霸占显卡 300ms 导致 32 个用户卡成 PPT），而是只切出 `2048 - 32 = 2016` 个字和这 32 个 Decode 字**拼进同一次前向矩阵乘**！算力密集的 Prefill 块顺便把白搬一遍权重的成本分摊掉了，Decode 用户几乎免费搭车，ITL 延迟毛刺瞬间被削平。',
            },
            {
              lead: '大厂上线必备：6 步容量规划与成本算账流水线：',
              body: '老板问“8B 模型 100 QPS 到底要买几张 H100？”，别拍脑袋，直接套 6 步铁律：① **算 KV 预算**：`VRAM × util - 权重 - 框架预留`；② **算单字 KV**：`2 × L × N_kv × d_head × bytes`（Llama-3-8B BF16 恰好 `128 KiB/tok`）；③ **算显存上限并发**：`KV预算 ÷ (单字KV × 平均上下文)`；④ **算真实步长耗时**：`max(搬运字节/带宽, FLOPs/峰值) ÷ 真实效率(0.65~0.75)`，严禁按 100% 理论峰值吹牛；⑤ **校验 SLO 得 Goodput**：确保 `ITL ≤ 50ms` 且 `TTFT` 达标；⑥ **算冗余卡数**：`ceil(峰值需求 ÷ 单机Goodput ÷ 0.7目标负载) + 热备机`。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: 'Chunked Prefill（分块预填充）工程决策卡',
          problem: '高并发在线服务里，只要混入 1 个 16K~32K 长文本请求，正在流畅吐字的几十个 Decode 用户就会突然卡死 200~500ms（P99 ITL 尖刺爆表）。',
          why: 'Prefill 是高算力消耗的 GEMM，整块执行会独占全部 SM 数百毫秒；而 Decode 用户必须每 20~50ms 拿到 1 个新字，两者混跑互相伤害。',
          fix: '启用 `--enable-chunked-prefill` 并设置 `--max-num-batched-tokens`（如 1024~2048），把长 Prompt 切块分步消化，每步优先保证 Decode 槽位搭顺风车。',
          tradeoffs: '长文本自身的 TTFT 会略微拉长（分多步读完 + 每块需重读一次权重），且需要合理设置 Budget——设太小会拖慢 Prefill，设太大又会重新引入 ITL 抖动。',
          whenToUse: '单机/同池混布在线服务、长短文本混合、对打字流畅度（ITL P99）敏感但暂无条件上多机 RDMA PD 分离时，几乎应默认开启。',
          whenNotToUse: '离线批量吞吐任务（只在乎总 tok/s 不在乎单字延迟），或已部署高速 RDMA/NVLink 物理 PD 分离且 P 池专跑纯预填充时。',
        },
        {
          type: 'code',
          title: '6 步容量算账 Python 纸面验证脚本（以 Llama-3-8B BF16 @ H100 为例）',
          filename: 'capacity_6step_math.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 6-Step LLM Inference Capacity Math (Llama-3-8B BF16 on 1x H100 80GB)
vram_gb, util, weights_gb, overhead_gb = 80.0, 0.90, 16.06, 4.0
bw_gbs, peak_tflops, real_eff = 3350.0, 989.0, 0.68  # 工业界真实效率取 65%~75%

# Step 1 & 2: KV 显存预算 & 单 Token KV 体积
kv_budget_gb = vram_gb * util - weights_gb - overhead_gb        # 51.94 GB
kv_per_tok_bytes = 2 * 32 * 8 * 128 * 2                         # 131,072 B = 128 KiB/tok

# Step 3: 平均 8K 上下文下的显存并发上限
avg_ctx = 8192
max_seqs_mem = int((kv_budget_gb * 1024**3) // (kv_per_tok_bytes * avg_ctx))  # 51 并发

# Step 4 & 5: 取 Batch=32 校核单步 ITL 延迟与有效吞吐 (Goodput)
batch = 32
bytes_read_gb = weights_gb + (batch * avg_ctx * kv_per_tok_bytes) / 1e9       # ~49.6 GB
t_step_ms = (bytes_read_gb / (bw_gbs * real_eff)) * 1000                      # ~21.8 ms (<= 50ms SLO!)
total_out_tps = batch / (t_step_ms / 1000)                                    # ~1,468 tok/s
print(f"KV预算={kv_budget_gb:.1f}GB | 最大并发={max_seqs_mem} | ITL={t_step_ms:.1f}ms | 总吞吐={total_out_tps:.0f} tok/s")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 生产级推理调度策略与 6 步算账核心锚点',
          headers: ['调度模式 / 算账环节', '核心机制与生活类比', 'ITL 平滑度（打字体验）', '典型适用场景'],
          rows: [
            ['静态批处理 (Static)', '大巴满员发车，全员等最慢那位写完才放人', '极差（短句空等、吞吐浪费 3~10×）', '仅限离线固定长度跑分'],
            ['连续批处理 (Continuous)', '地铁按步上下客，谁写完谁立刻下车补新人', '中等（遇到突发长 Prompt 仍会被卡顿）', '短对话高并发基础标配'],
            ['分块预填充 (Chunked Prefill)', '长旅游团拆成 2K 小队与散客同车拼走', '优秀（ITL 毛刺骤降 70%+，单机可落地）', '绝大多数单机/混布在线服务'],
            ['物理 PD 分离 (xPyD)', '读题车间与写字车间彻底分楼，RDMA 快递 KV', '极致（两相零干扰，但有网络边界税）', '超长上下文 + 高速 IB/NVLink 集群'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：为什么上下文拉长会引发“超线性并发雪崩”？',
          content:
            '用上面的 6 步公式立刻能看出长上下文有多致命：同一张 80GB H100 跑 Llama-3-8B BF16（KV 预算 ~52GB），当平均上下文是 **1K** 时能塞进 **400+ 并发**；涨到 **32K** 时骤降到 **13 并发**；涨到 **128K** 时只剩 **3 并发**（单条请求的 16GB KV Cache 已经比整个模型权重还肥！）。并发一跌，每搬一遍 16GB 权重只能均摊给 3 个人，单 Token 成本暴涨 10 倍以上！\n核心工程表达：生产容量评估必须以 6 步流水线联立 KV 容量上限与 65%~75% 有效带宽 SLO 约束，并用 Chunked Prefill (`--max-num-batched-tokens`) 守住 ITL P99 体验红线。',
        },
        {
          type: 'quiz',
          question:
            '思考题：开启 Chunked Prefill 后，有同学为了追求极致的打字流畅度，把 `--max-num-batched-tokens` 调到了极小的 `128`。请从硬件 Roofline 与访存角度分析，这会带来什么严重副作用？',
          answer:
            '副作用极大！第一，一个 8K 的长 Prompt 会被切成 64 块，原本只需搬运 1 遍权重就能读完的提示词，现在被迫把几十 GB 权重从 HBM 反复搬运 64 遍，TTFT 首字延迟直接恶化数倍；第二，每步只凑了 128 个 Token，算术强度跌破 H100 约 295 的 Roofline 脊点，把原本算力满载的 Prefill 生生退化成了带宽瓶颈（Memory-Bound）。工业界通常把 Token Budget 折中设在 1024~4096 之间，既吃满计算屋顶又把单步耗时压在 50ms 以内。',
        },
      ],
    },
  ],
};
