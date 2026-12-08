export const exercisesPart2 = {
  '0.1': [
    {
      index: 1,
      tag: '环境分类（单选）',
      kind: 'choice',
      question:
        '你手里只有一台不带独立显卡的轻薄笔记本，想先运行课程里 `3.4` Roofline 算账、`5.2` PagedAttention 碎片模拟和 `5.9` 6 步容量规划三段 Python 代码，最合理的做法是？',
      options: [
        { key: 'A', text: '必须先租一张 80GB H100 服务器才能运行' },
        { key: 'B', text: '必须先在本机安装完整的 CUDA Toolkit 和 vLLM' },
        { key: 'C', text: '直接用本机 Python 3 终端复制即跑，它们仅依赖标准库、0 GPU 即可秒出结果' },
        { key: 'D', text: '只能纯看文字，无显卡无法运行任何课程代码' },
      ],
      correctKey: 'C',
      answer:
        '选 C。SiliconNote 全站超过 70% 的代码都是纯 Python 标准库算账与物理模拟脚本，零 GPU、零第三方依赖，任意电脑 0.1 秒即可跑出结果，非常适合边改参数边建立硬件直觉。',
    },
    {
      index: 2,
      tag: '高频排错（单选）',
      kind: 'choice',
      question:
        '一位使用 Windows 电脑（带 RTX 4060 显卡）的同学确认 `torch.cuda.is_available()` 为 `True`，但在原生 Windows PowerShell 中尝试运行 `4.2` 课的 OpenAI Triton 融合算子或安装 vLLM 时频频报错。最省时的工程解法是？',
      options: [
        { key: 'A', text: '把电脑重装成更老版本的 Windows 10' },
        { key: 'B', text: '切换到 Windows WSL2 (Ubuntu) 环境，或按小时租一台云端 Linux GPU 运行' },
        { key: 'C', text: '把显卡换成容量更大的内存条' },
        { key: 'D', text: '卸载 NVIDIA 显卡驱动改用纯 CPU 跑 Triton' },
      ],
      correctKey: 'B',
      answer:
        '选 B。OpenAI Triton、vLLM、FlashAttention 等 AI 系统核心基础设施原生面向 Linux 生态，官方不原生支持 Windows；Windows N 卡用户开 WSL2 Ubuntu（或直接按小时租 Linux 云 GPU）是最高效的零坑路线。',
    },
    {
      index: 3,
      tag: '概念辨析（判断）',
      kind: 'boolean',
      question:
        '判断正误：在终端输入 `nvidia-smi` 后，右上角显示 `CUDA Version: 12.6`，这说明电脑已经装好了 `nvcc` 编译器，并且直接 `pip install torch` 出来的 PyTorch 一定能调用 GPU。',
      options: [
        { key: 'T', text: '正确' },
        { key: 'F', text: '错误' },
      ],
      correctKey: 'F',
      answer:
        '错误！`nvidia-smi` 右上角显示的只是**当前显卡驱动（Driver）最高兼容的 CUDA 版本**，既不代表已经安装了带 `nvcc` 的 CUDA Toolkit，也不代表你装的 PyTorch 不是纯 CPU 版——必须用 `torch.cuda.is_available()` 实测确认，或按 PyTorch 官网命令安装带 `+cu12x` 索引的 GPU 版本。',
    },
  ],
  '5.1': [
    {
      index: 1,
      tag: '概念快测（单选）',
      kind: 'choice',
      question:
        '大模型推理的两个阶段中，哪一个阶段决定了用户的“首字延迟（TTFT）”，且在 Roofline 模型中通常属于 Compute-Bound（算力受限）？',
      options: [
        { key: 'A', text: 'Prefill（预填充）' },
        { key: 'B', text: 'Decode（解码）' },
        { key: 'C', text: '分词（Tokenization）' },
        { key: 'D', text: '权重加载' },
      ],
      correctKey: 'A',
      answer:
        '选 A（Prefill）。Prefill 并行处理全部输入 Prompt，做大矩阵乘法（GEMM），算术强度极高，主要吃算力。',
    },
    {
      index: 2,
      tag: '视野拓展（场景判断）',
      kind: 'open',
      question:
        '某用户发了一段 10 个字的提问，要求模型生成一篇 3000 字的短篇小说。整个生成过程的总耗时，95% 以上会花在 Prefill 还是 Decode？瓶颈在算力还是带宽？',
      answer: '95% 以上花在 Decode（逐字生成 3000 次循环），瓶颈是 HBM 显存带宽（Memory-Bound）。',
    },
  ],
  '5.2': [
    {
      index: 1,
      tag: '概念快测（单选）',
      kind: 'choice',
      question: 'vLLM 的 PagedAttention（分页注意力）借鉴了操作系统的虚拟内存分页思想，它最核心解决的问题是？',
      options: [
        { key: 'A', text: '提高单次矩阵乘法的数学精度' },
        { key: 'B', text: '消除 KV Cache 物理连续分配导致的 60%~80% 显存碎片浪费' },
        { key: 'C', text: '替代 PyTorch 进行模型训练' },
        { key: 'D', text: '降低 CPU 温度' },
      ],
      correctKey: 'B',
      answer:
        '选 B。通过把大笔记本撕成按需分配、非连续存放的“便利贴（Block）”，把显存浪费率压到 4% 以下。',
    },
    {
      index: 2,
      tag: '视野拓展（调度理解）',
      kind: 'open',
      question:
        '如果 50 个用户同时接入你的 AI 客服，每个请求开头都带有一段完全相同的 2000 字“客服规章制度（System Prompt）”。开启 vLLM 的 Prefix Caching 或 SGLang 的 RadixAttention 后，显存里需要存几份这段规章制度的 KV Cache？',
      answer:
        '只需要存 1 份！50 个用户的 Block Table（小目录）前几页全部指向这同一批物理显存块，既省了 98% 的公共前缀显存，又直接跳过了重复的 Prefill 计算。',
    },
  ],
  '5.3': [
    {
      index: 1,
      tag: '概念快测（单选）',
      kind: 'choice',
      question: 'DeepSeek 提出的 MLA（多头潜在注意力）把 KV Cache 压缩了 90% 以上，它的核心设计哲学是？',
      options: [
        { key: 'A', text: '用更贵的 HBM 换算力' },
        { key: 'B', text: '利用 GPU 算力过剩、带宽不足的特点，存浓缩低秩向量并在片上用算力解压' },
        { key: 'C', text: '直接丢弃历史前文' },
        { key: 'D', text: '改用 CPU 计算 Attention' },
      ],
      correctKey: 'B',
      answer:
        '选 B。MLA 精准踩中了现代 GPU 的硬件痛点，用极其廉价的过剩算力换取了极其宝贵的显存容量与带宽。',
    },
    {
      index: 2,
      tag: '概念快测（判断）',
      kind: 'boolean',
      question: '判断正误：FlashAttention 是一种有损近似算法，它为了提速牺牲了一部分 Attention 的数学计算精度。',
      options: [
        { key: 'T', text: '正确' },
        { key: 'F', text: '错误' },
      ],
      correctKey: 'F',
      answer:
        '错误！FlashAttention 是 100% 数学精确等价的！它只靠分块计算（Tiling）和在线 Softmax 把中间矩阵锁死在片上 SRAM 里，不写回慢速 HBM，从而实现无损大提速。',
    },
  ],
  '5.4': [
    {
      index: 1,
      tag: '概念快测（判断）',
      kind: 'boolean',
      question:
        '判断正误：使用投机采样（Speculative Decoding，小模型打草稿 + 大模型并行批改）加速后，最终生成的文本质量会略微下降，变得像小模型一样笨。',
      options: [
        { key: 'T', text: '正确' },
        { key: 'F', text: '错误' },
      ],
      correctKey: 'F',
      answer:
        '错误！投机采样通过严格的数学拒绝采样机制，保证最终输出 Token 的概率分布与原大模型 100% 完全一致，属于无损加速。',
    },
    {
      index: 2,
      tag: '视野拓展（场景边界）',
      kind: 'open',
      question:
        '假设你的线上推理集群此刻处于极高并发状态（Batch Size = 256，GPU 算力已经 100% 打满）。此时强行开启投机采样，速度会变快还是变慢？',
      answer:
        '反而可能变慢！投机采样本质是“白嫖 Decode 阶段闲置的过剩算力”。高并发下算力已经被吃满，再多算草稿验证只会增加算力排队负担。',
    },
  ],
  '5.5': [
    {
      index: 1,
      tag: '概念快测（单选）',
      kind: 'choice',
      question:
        '工业界采用 PD 分离（Prefill-Decode Disaggregation）架构把“读题部”和“写字部”拆到不同 GPU 集群后，最核心的新增系统瓶颈是什么？',
      options: [
        { key: 'A', text: '硬盘读写速度' },
        { key: 'B', text: 'P 节点向 D 节点高速迁移 KV Cache 的网络带宽' },
        { key: 'C', text: '键盘输入速度' },
        { key: 'D', text: '模型权重下载' },
      ],
      correctKey: 'B',
      answer:
        '选 B。P 节点算完初始 KV Cache 后必须瞬间“快递”给 D 节点，因此极度依赖 NVLink 或 RDMA InfiniBand 高速网络，以及 GQA/MLA 对 KV Cache 的瘦身。',
    },
    {
      index: 2,
      tag: '视野拓展（异构选型）',
      kind: 'open',
      question:
        '在 PD 分离架构下，如果你手头有一批“算力极猛但显存一般”的卡，和一批“显存极大、带宽很高但算力略弱”的卡，应该分别分配给 P 节点还是 D 节点？',
      answer:
        '算力极猛的卡分给 P 节点（Prefill，Compute-Bound）；显存大、带宽高的卡分给 D 节点（Decode，Memory-Bound），实现异构硬件极致省钱。',
    },
  ],
  '5.6': [
    {
      index: 1,
      tag: '概念快测（单选）',
      kind: 'choice',
      question: '像 DeepSeek-V3（总参数 671B，激活参数 37B）这样的 MoE 模型，在推理部署时最突出的硬件资源特征是？',
      options: [
        { key: 'A', text: '显存占得极小，算力吃得极大' },
        { key: 'B', text: '显存占得极大（需装下全部 671B），单 Token 计算量却很小（只算 37B）' },
        { key: 'C', text: '只需要单张消费级显卡就能满血运行' },
        { key: 'D', text: '不需要任何通信' },
      ],
      correctKey: 'B',
      answer:
        '选 B。因为不知道下一个字会路由到哪个专家，所有专家权重必须常驻显存，但每次计算只需激活极少部分。',
    },
    {
      index: 2,
      tag: '视野拓展（瓶颈诊断）',
      kind: 'open',
      question:
        '在多卡部署 MoE 模型时，如果出现“某 1 个热门专家排了 100 个 Token，而其他 7 个专家只分到 2 个 Token”，这叫什么问题？对集群有什么危害？',
      answer:
        '叫专家负载不均（Load Imbalance）。因为同步等待机制，其他 7 张卡算完后必须干坐着等最忙的那张卡算完，导致整机吞吐暴跌。',
    },
  ],
  '6.1': [
    {
      index: 1,
      tag: '纸面算账（训练显存）',
      kind: 'open',
      question:
        '按照标准混合精度 AdamW 训练的“16P 静态显存公式”（BF16 权重 2P + BF16 梯度 2P + FP32 主权重/动量/方差 12P），训练一个 10B（100 亿参数）的大模型，仅静态模型状态（不含激活值）就需要多少 GB 显存？',
      answer: '10B × 16 Bytes = 160 GB 显存！单张 80GB H100 根本装不下，必须配合多卡切分（如 ZeRO/FSDP）。',
    },
    {
      index: 2,
      tag: '纸面算账（训练算力）',
      kind: 'open',
      question:
        '已知训练单个 Token 的计算量约为 6P（前向 2P + 反向 4P）。训练一个 10B 模型，每吃进 1 个 Token 需要做多少 GFLOPs 的计算？',
      answer: '6 × 10B = 60 GFLOPs / Token（是推理单 Token 20 GFLOPs 的 3 倍）。',
    },
  ],
  '6.2': [
    {
      index: 1,
      tag: '概念快测（单选）',
      kind: 'choice',
      question: '在 BF16 混合精度训练中，为什么优化器更新权重时必须维护一份额外的 FP32 主权重（Master Weights）？',
      options: [
        { key: 'A', text: '为了多占点显存' },
        { key: 'B', text: '防止极小的学习率更新量（如 1e-5 × 梯度）被 BF16 较短的 7 位尾数直接四舍五入吞没' },
        { key: 'C', text: 'GPU 硬件不支持 BF16 加法' },
        { key: 'D', text: '为了兼容 CPU' },
      ],
      correctKey: 'B',
      answer: '选 B。大数加极小数在低精度下会直接发生下溢丢失，导致模型权重无法微调、训练停滞。',
    },
    {
      index: 2,
      tag: '视野拓展（故障排查）',
      kind: 'open',
      question: '如果你在训练监控面板上看到 Loss 曲线突然变成 `NaN`（Not a Number），最常见的原因之一是什么？',
      answer:
        '数值溢出（Overflow，常见于 FP16 梯度爆表、学习率过大或脏数据导致除法除零）。改用 BF16、调小学习率或开启梯度裁剪（Gradient Clipping）通常能有效缓解。',
    },
  ],
  '6.3': [
    {
      index: 1,
      tag: '概念快测（单选）',
      kind: 'choice',
      question: '开启重计算（Activation Checkpointing）来拯救训练 OOM 爆显存，它的本质交易是？',
      options: [
        { key: 'A', text: '用显存换算力' },
        { key: 'B', text: '用多算约 33% 的算力换取大幅减少中间激活值显存' },
        { key: 'C', text: '用精度换显存' },
        { key: 'D', text: '用网速换显存' },
      ],
      correctKey: 'B',
      answer: '选 B。反向传播时从检查点重新前向算一遍激活值，用廉价的算力换取极其宝贵的 HBM 显存空间。',
    },
    {
      index: 2,
      tag: '视野拓展（方案选择）',
      kind: 'open',
      question: '为什么说“选择性重计算（Selective Checkpointing）”比“全量重计算”性价比高得多？',
      answer:
        '因为像 Dropout、LayerNorm、Softmax 这些算子计算量微不足道，却占用了极大比例的激活值显存；只重算它们几乎不增加总耗时（仅约 5%），却能省下 50%~70% 的激活显存。',
    },
  ],
  '6.4': [
    {
      index: 1,
      tag: '概念快测（单选）',
      kind: 'choice',
      question:
        '在 DeepSpeed ZeRO 的三个阶段中，哪两个阶段在显著省显存（4x~8x）的同时，几乎不增加任何额外的多卡通信量（堪称“免费午餐”）？',
      options: [
        { key: 'A', text: 'ZeRO-1 和 ZeRO-2' },
        { key: 'B', text: '只有 ZeRO-3' },
        { key: 'C', text: '全都不增加' },
        { key: 'D', text: '全都暴涨 3 倍' },
      ],
      correctKey: 'A',
      answer:
        '选 A（ZeRO-1 切优化器、ZeRO-2 切优化器+梯度）。只有 ZeRO-3（FSDP）因为连权重也切了，每层前向/反向需临时 AllGather 收集权重，才会增加约 50% 通信量。',
    },
    {
      index: 2,
      tag: '纸面算账（显存切分）',
      kind: 'open',
      question:
        '接 6.1 题：训练 10B 模型静态显存共 160 GB（权重 20G + 梯度 20G + 优化器 120G）。如果在 8 张 GPU 上开启 ZeRO-1（仅切分优化器状态），每张卡上的静态显存会从 160 GB 降到多少 GB？',
      answer:
        '每卡权重 20G + 梯度 20G + 优化器 (120G ÷ 8 = 15G) = 55 GB！原本单卡 80GB 爆显存，开个零额外通信代价的 ZeRO-1 就轻松塞进去了。',
    },
  ],
  '7.1': [
    {
      index: 1,
      tag: '概念快测（排序）',
      kind: 'open',
      question: '请按单卡双向带宽从高到低排序：InfiniBand 400G 网卡、PCIe 5.0 x16、HBM3 显存、NVLink 4（H100）。',
      answer: 'HBM3（~3,350 GB/s） > NVLink 4（900 GB/s） > PCIe 5.0 x16（128 GB/s） > InfiniBand 400G（100 GB/s 双向）。',
    },
    {
      index: 2,
      tag: '视野拓展（架构铁律）',
      kind: 'open',
      question: '如果一个工程师把 70B 模型的张量并行（TP=16）横跨了两台 8 卡服务器（跨过了慢速跨机网卡），性能会发生什么变化？为什么？',
      answer:
        '性能会断崖式雪崩！因为 TP 每一层都要做 2 次全量 AllReduce，通信极其频繁，必须死死锁在机内超高速 NVLink 域内；跨机通信只适合留给通信稀疏的 PP 或 DP。',
    },
  ],
  '7.2': [
    {
      index: 1,
      tag: '概念快测（单选）',
      kind: 'choice',
      question: '在多卡集合通信原语中，MoE（混合专家）模型的专家并行（EP）路由最核心依赖哪一个原语？',
      options: [
        { key: 'A', text: 'AllReduce' },
        { key: 'B', text: 'AllGather' },
        { key: 'C', text: 'ReduceScatter' },
        { key: 'D', text: 'All-to-All' },
      ],
      correctKey: 'D',
      answer:
        '选 D（All-to-All）。每张卡上的 Token 都要根据路由结果发往其他卡上对应的专家，算完再发回原卡，属于全对全动态交换。',
    },
    {
      index: 2,
      tag: '概念快测（判断）',
      kind: 'boolean',
      question: '判断正误：一次完整的 AllReduce 操作，在数学效果上等价于先做一次 ReduceScatter，再做一次 AllGather。',
      options: [
        { key: 'T', text: '正确' },
        { key: 'F', text: '错误' },
      ],
      correctKey: 'T',
      answer: '正确！这也是 ZeRO 和 FSDP 能把 AllReduce 拆开、在中间省下海量梯度与权重显存的数学基石。',
    },
  ],
  '7.3': [
    {
      index: 1,
      tag: '概念快测（连线/单选）',
      kind: 'choice',
      question: '以下哪种并行策略最容易在时间轴的开头和结尾产生大量 GPU 空等的“流水线气泡（Pipeline Bubble）”？',
      options: [
        { key: 'A', text: '数据并行（DP）' },
        { key: 'B', text: '张量并行（TP）' },
        { key: 'C', text: '流水线并行（PP）' },
        { key: 'D', text: '专家并行（EP）' },
      ],
      correctKey: 'C',
      answer:
        '选 C（PP）。把模型按层切段接力时，前面的机器算完前向要等后面的机器反向传回来，必须把 Batch 切分成多个 Micro-batch 来填平气泡。',
    },
    {
      index: 2,
      tag: '纸面算账（集群规模）',
      kind: 'open',
      question: '某千亿大模型训练配置了 3D 并行：TP = 8，PP = 4，DP = 16。请问这个训练任务一共动用了多少张 GPU？',
      answer: '总卡数 = TP × PP × DP = 8 × 4 × 16 = 512 张 GPU。',
    },
  ],
  '7.4': [
    {
      index: 1,
      tag: '纸面算账（重叠收益）',
      kind: 'open',
      question:
        '某一步训练中，GPU 计算耗时 100ms，多卡通信耗时 40ms。请问在“完全串行（无 Overlap）”和“理想完全重叠（Ideal Overlap）”下，总耗时分别是多少 ms？',
      answer: '完全串行 = 100 + 40 = 140ms；理想重叠 = max(100, 40) = 100ms，通信耗时被 100% 隐藏，速度直接提升 40%！',
    },
    {
      index: 2,
      tag: '视野拓展（代码避坑）',
      kind: 'open',
      question: '为什么在 PyTorch 训练循环里，千万不要每一步（Every Step）都在循环体里写 `print(loss.item())`？',
      answer:
        '因为 `.item()` 会强迫把 GPU 里的标量拷回 CPU 打印，触发隐式全局同步（`cudaDeviceSynchronize`），直接打断 GPU 的异步流水线和计算通信重叠，造成严重气泡。',
    },
  ],
  '7.5': [
    {
      index: 1,
      tag: '概念快测（单选）',
      kind: 'choice',
      question: '万卡集群训练时，10,000 张卡里只有 1 张卡因为散热故障触发降频变慢了一倍，但没有报错死机。这种现象在分布式系统里叫什么？',
      options: [
        { key: 'A', text: '内存泄漏' },
        { key: 'B', text: '慢节点（Straggler）木桶效应' },
        { key: 'C', text: '分支发散' },
        { key: 'D', text: '算子融合' },
      ],
      correctKey: 'B',
      answer:
        '选 B（Straggler）。因为每步都要做全局同步，1 张慢卡会拖着剩下 9,999 张顶级 GPU 全部陪它一起原地罚站。',
    },
    {
      index: 2,
      tag: '视野拓展（容错直觉）',
      kind: 'open',
      question: '什么是万卡集群里最难排查的“静默数据损坏（SDC）”？',
      answer:
        '芯片既不死机也不报硬件错误，但某个乘法器算错了一位数字，导致训练几天后 Loss 莫名其妙发散崩盘。大厂需要靠定期轻量算子自检和异常回滚机制来防范。',
    },
  ],
  '8.1': [
    {
      index: 1,
      tag: '概念快测（单选）',
      kind: 'choice',
      question:
        '某大模型 API 产品的商业目标是“在保证用户不卡顿（TTFT < 1s 且 TPOT < 40ms）的前提下，每张卡赚最多的钱”。它最应该盯紧的核心指标是？',
      options: [
        { key: 'A', text: '单用户极限速度' },
        { key: 'B', text: 'Goodput（达标有效吞吐）' },
        { key: 'C', text: '模型参数量' },
        { key: 'D', text: '显存总容量' },
      ],
      correctKey: 'B',
      answer: '选 B（Goodput）。无视延迟红线硬拉高总吞吐会把用户卡跑，只有在 SLO 红线内跑出的最高吞吐才是真金白银。',
    },
    {
      index: 2,
      tag: '纸面算账（指标换算）',
      kind: 'open',
      question: '如果压测报告显示某推理服务的 TPOT（单字生成耗时）为 25 ms，请问用户看到的吐字速度是多少 tokens/s？这个速度是否超过了人类正常阅读速度？',
      answer: '1000 ms ÷ 25 ms = 40 tokens/s。人类正常阅读速度约 5~10 字/秒，40 tokens/s 已经极其丝滑流畅。',
    },
  ],
  '8.2': [
    {
      index: 1,
      tag: '概念快测（判断）',
      kind: 'boolean',
      question:
        '判断正误：在终端运行 `nvidia-smi` 看到 `GPU-Util: 100%`，就说明这张 GPU 的 Tensor Core 算力已经跑满了 100%，没有任何优化空间了。',
      options: [
        { key: 'T', text: '正确' },
        { key: 'F', text: '错误' },
      ],
      correctKey: 'F',
      answer:
        '错误！`nvidia-smi` 的 Util 只是“有 Kernel 在运行的时间占比”，哪怕只动用了 1% 的核心在等显存搬运也会显示 100%。必须结合功耗（Power）和 Nsight Systems/Compute 才能看清真相。',
    },
    {
      index: 2,
      tag: '视野拓展（工具选择）',
      kind: 'open',
      question:
        '你想查清整个大模型推理服务里“是不是 CPU 分词拖慢了 GPU，导致 GPU 轨道出现大片空白气泡”，应该优先用 Nsight Systems（nsys）还是 Nsight Compute（ncu）？',
      answer:
        '优先用 Nsight Systems（nsys）！它是系统级时间轴“心电图”，一眼就能看清 CPU、GPU 和通信轨道的宏观气泡；ncu 是用来显微解剖单个慢算子内部的。',
    },
  ],
  '8.3': [
    {
      index: 1,
      tag: '概念快测（单选）',
      kind: 'choice',
      question: 'vLLM 启动时提前录制并启用了 CUDA Graph，它主要用来消除哪种性能瓶颈？',
      options: [
        { key: 'A', text: 'HBM 容量不足' },
        { key: 'B', text: 'Decode 阶段频繁发射微小算子导致的 CPU Kernel Launch 开销' },
        { key: 'C', text: '硬盘读取慢' },
        { key: 'D', text: '多卡网线断了' },
      ],
      correctKey: 'B',
      answer:
        '选 B。CUDA Graph 把几百个微小 Kernel 打包成一张静态执行图，CPU 发 1 次指令就能全部跑完，大幅压低小 Batch Decode 延迟。',
    },
    {
      index: 2,
      tag: '视野拓展（排障演练）',
      kind: 'open',
      question:
        '你在云端租了一张 24GB 显存的卡用 vLLM 部署 Qwen-7B（BF16 权重 14GB），启动时却直接报 `CUDA Out of Memory`。在不换卡的前提下，写出 2 个立竿见影的排查/修复参数。',
      answer:
        '1）调低 `--max-model-len`（默认可能是 32K 甚至 128K，预分配的 KV Cache 太大撑爆了剩余 10GB）；2）调高或合理设置 `--gpu-memory-utilization`（如 0.9），或改用 AWQ/FP8 量化版本把权重压到 4~7GB。',
    },
  ],
  '8.4': [
    {
      index: 1,
      tag: '概念快测（判断）',
      kind: 'boolean',
      question:
        '判断正误：在 Python 里测一个 GPU 矩阵乘法的耗时，只需要在代码前后各写一行 `time.time()` 相减，得到的就是准确的 GPU 实际计算时间。',
      options: [
        { key: 'T', text: '正确' },
        { key: 'F', text: '错误' },
      ],
      correctKey: 'F',
      answer:
        '错误！GPU 是异步执行的，CPU 把任务发射给 GPU 后立刻就会执行下一行 `time.time()`，测出来的只是几微秒的“发指令时间”。必须先调用 `torch.cuda.synchronize()` 或使用 `torch.cuda.Event` 计时。',
    },
    {
      index: 2,
      tag: '视野拓展（实验规范）',
      kind: 'open',
      question: '为什么所有的专业 GPU 性能基准测试（如 MLPerf）在正式计时前，都必须强制先跑几轮“预热（Warmup）”？',
      answer:
        '因为前几次运行包含了 CUDA 上下文初始化、显存池首次向操作系统申请分配、以及算子库/图编译的首次编译开销。不做 Warmup 会把这些一次性冷启动耗时混进成绩，导致数据严重失真。',
    },
  ],
  '8.5': [
    {
      index: 1,
      tag: '纸面算账（电费直觉）',
      kind: 'open',
      question:
        '一台 8 卡 H100 服务器满载整机功耗约 10 kW（千瓦）。按工业电价每度电（1 kWh）0.1 美元计算，这台机器一年 365 天 × 24 小时满载运行，光给它交电费（不含空调散热 PUE）就要花多少钱？',
      answer:
        '10 kW × 24 小时 × 365 天 = 87,600 度电；87,600 × $0.1 = $8,760/年（若算上机房散热 PUE=1.3，一年电费超 1.1 万美元，3 年电费就超 3.3 万美元！）。',
    },
    {
      index: 2,
      tag: '视野拓展（商业闭环）',
      kind: 'open',
      question:
        '回顾全部 40 节课，如果让你用一句话向非技术背景的老板解释：为什么公司花高薪养一支“AI 芯片性能分析与系统优化团队”是稳赚不赔的生意？',
      answer:
        '因为在智算中心硬件采购与电费极其高昂的背景下，性能团队只要通过软硬协同调优把单卡有效吞吐（Goodput）翻一倍，就等于凭空为公司省下了一半的显卡采购费和机房电费，直接转化为产品的毛利和价格护城河。',
    },
  ],
  '5.7': [
    {
      index: 1,
      tag: '概念快测（单选）',
      kind: 'choice',
      question:
        '某同学在 PyTorch 中测 GPU 算子耗时：`t0 = time.time(); out = layer(x); t1 = time.time()`，结果只有 0.01ms（快得离谱）。根本原因是？',
      options: [
        { key: 'A', text: '显卡超常发挥' },
        { key: 'B', text: 'CUDA 发射是异步的，未调用 `torch.cuda.synchronize()` 只测了 CPU 发指令的时间' },
        { key: 'C', text: 'PyTorch 跳过了计算' },
        { key: 'D', text: '显存频率翻倍' },
      ],
      correctKey: 'B',
      answer:
        '选 B。GPU 异步干活，CPU 把指令扔进队列就立刻执行下一行了。必须加同步或用 `torch.cuda.Event`。',
    },
    {
      index: 2,
      tag: '纸面算账（算子融合收益）',
      kind: 'open',
      question:
        '对 100 MB 张量连续做 3 个独立逐元素操作（Add → SiLU → Scale）。未融合时每步读写各 100MB；用 Triton 融合成 1 个 Kernel 后只需最初读 100MB、最终写 100MB。共省掉多少比例的 HBM 访存量？',
      answer:
        '未融合 = 3×200 = 600 MB；融合后 = 200 MB。直接省掉 66.7% 的 HBM 搬运量，理论加速近 3 倍！',
    },
  ],
  '5.8': [
    {
      index: 1,
      tag: '概念快测（单选）',
      kind: 'choice',
      question:
        '在多轮 Agent 场景下，大厂用 Mooncake / LMCache 将海量历史 KV Cache 卸载到主机内存或分布式 SSD 池，前缀缓存命中率高达 90%。此时系统最容易冒出的 2026 新型瓶颈是？',
      options: [
        { key: 'A', text: 'Tensor Core 算力严重不够' },
        { key: 'B', text: '存储 I/O 墙（网卡/总线从外部池拉取历史 KV 太慢，导致 GPU 功耗极低在干等数据）' },
        { key: 'C', text: '屏幕刷新率太低' },
        { key: 'D', text: '键盘延迟' },
      ],
      correctKey: 'B',
      answer:
        '选 B。前缀命中率极高反而让 Prefill 计算量暴跌，但疯狂从外部存储池把几十 GB 历史 KV 搬回显存的 I/O 带宽成了头号瓶颈。',
    },
    {
      index: 2,
      tag: '视野拓展（RL 后训练排障）',
      kind: 'open',
      question:
        '为什么在大模型 RL（如 GRPO / RLVR）后训练中，70% 以上的时间都耗在 Rollout（推理生成轨迹）阶段，且 GPU 利用率越到后面越低？',
      answer:
        '因为同一 Batch 里不同题目的思维链（CoT）生成长度极度不均——短的 300 Token 就结束了，最长的要思考 2 万 Token。在同步批处理下，算完的 GPU 槽位只能干等那条最长的长尾轨迹跑完，形成严重的木桶效应（Straggler Tail）。',
    },
  ],
  '8.6': [
    {
      index: 1,
      tag: '概念快测（单选）',
      kind: 'choice',
      question:
        '根据动态功耗公式 P = α·C·V²·f，若通过 DVFS 将电压 V 降 10%、频率 f 降 10%，动态功耗大约下降多少？',
      options: [
        { key: 'A', text: '约 10%' },
        { key: 'B', text: '约 19%' },
        { key: 'C', text: '约 27%' },
        { key: 'D', text: '约 50%' },
      ],
      correctKey: 'C',
      answer: '选 C（约 27%）。0.9² × 0.9 = 0.729，动态功耗下降约 27.1%！',
    },
    {
      index: 2,
      tag: '避坑实战（JD 扫雷）',
      kind: 'choice',
      question:
        '招聘软件里看到以下 4 个岗位，哪个最符合“不碰 Verilog/UVM、发挥 IC 背景、主攻性能与架构”的目标？',
      options: [
        { key: 'A', text: 'GPU IP 验证工程师（精通 SV/UVM、VCS/Verdi）' },
        { key: 'B', text: '硬件架构师（服务器整机、原理图与 PCB Layout 评审）' },
        { key: 'C', text: 'NPU 高性能计算（vLLM 适配自研 NPU、驱动优化与竞品分析，电子信息硕士优先）' },
        { key: 'D', text: 'AI 能耗优化（空调冰箱强化学习节能控制）' },
      ],
      correctKey: 'C',
      answer:
        '选 C！A 是硅前数字验证；B 是画电路板的服务器整机硬件；D 是家电算法；只有 C 精准踩中目标赛道。',
    },
  ],
  '5.9': [
    {
      index: 1,
      tag: '概念快测（单选）',
      kind: 'choice',
      question:
        '在线高并发推理服务中，开启 Chunked Prefill（分块预填充）并合理配置 `--max-num-batched-tokens` 最核心的工程目的是什么？',
      options: [
        { key: 'A', text: '彻底消除模型权重占用的显存空间' },
        { key: 'B', text: '把超长提示词切块分步执行，让正在吐字的 Decode 请求搭顺风车，削平 ITL 延迟毛刺' },
        { key: 'C', text: '强迫所有长短请求补零（Padding）对齐成统一矩形张量' },
        { key: 'D', text: '让单个超长提示词的 TTFT 变成原来的 1/10' },
      ],
      correctKey: 'B',
      answer:
        '选 B。Chunked Prefill 把长 Prompt 切块并在每步预算内与 Decode Token 扁平拼车，避免长 Prefill 独占 GPU 数百毫秒导致所有正在吐字的用户突然卡顿。',
    },
    {
      index: 2,
      tag: '纸面算账（6步容量）',
      kind: 'choice',
      question:
        'Llama-3-8B（32 层、8 个 KV 头、head_dim=128）在 BF16（2 字节）下，每 1 个 Token 的 KV Cache 占多少字节？平均 8K 上下文时单条请求约占多少显存？',
      options: [
        { key: 'A', text: '32 KiB/tok · 8K 占 0.25 GiB' },
        { key: 'B', text: '128 KiB/tok · 8K 占 1.0 GiB' },
        { key: 'C', text: '512 KiB/tok · 8K 占 4.0 GiB' },
        { key: 'D', text: '1 MiB/tok · 8K 占 8.0 GiB' },
      ],
      correctKey: 'B',
      answer:
        '选 B。按公式 `2 × L × N_kv × d_head × bytes = 2 × 32 × 8 × 128 × 2 = 131,072 Bytes = 128 KiB/tok`；乘以 8192 Token 恰好等于 `1.0 GiB`！',
    },
    {
      index: 3,
      tag: '架构深潜（开放题）',
      kind: 'open',
      question:
        '为什么现代 vLLM v1 引擎把 API Server 前端、EngineCore 调度循环与 GPU Worker 拆成独立进程，并通过 ZMQ 与共享内存通信？',
      answer:
        '为了彻底绕开 Python 的全局解释器锁（GIL）！如果把 HTTP 请求解析、Tokenizer 分词、调度排班和 CUDA 发射全塞在同一个 Python 进程里，高并发下 CPU 锁争抢会制造大量 GPU 发射空白气泡；拆进程后配合 Async Scheduling，CPU 可以在 GPU 计算第 N 步的同时提前排好第 N+1 步的班表。',
    },
  ],
  '7.6': [
    {
      index: 1,
      tag: '概念快测（单选）',
      kind: 'choice',
      question:
        '查看一张旗舰 GPU 的官网规格表做大模型推理性能算账时，以下哪项最容易让人踩中“算力虚高 2 倍”的坑？',
      options: [
        { key: 'A', text: '直接拿 HBM3 容量（GB）估算模型是否装得下' },
        { key: 'B', text: '直接拿宣传页大字标称的 2:4 Sparse（稀疏）算力峰值当真实大模型算力' },
        { key: 'C', text: '用 显存容量 ÷ 显存带宽 计算全盘扫描时间' },
        { key: 'D', text: '查看单机内 NVLink 带宽与跨机 InfiniBand 带宽差异' },
      ],
      correctKey: 'B',
      answer:
        '选 B。绝大多数主流开源 LLM 权重是稠密矩阵，并没有做硬件 2:4 结构化剪枝；算账必须看 **Dense（稠密）** TFLOPS（例如 H100 FP16 Dense 为 989 TFLOPS，而非稀疏标称的 1979 TFLOPS）。',
    },
    {
      index: 2,
      tag: '概念快测（判断）',
      kind: 'boolean',
      question:
        '判断正误：在任何情况下，把一个大模型切分到更多张 GPU 上做张量并行（TP），单用户吐字速度和系统性价比都一定会线性提升。',
      options: [
        { key: 'T', text: '正确' },
        { key: 'F', text: '错误' },
      ],
      correctKey: 'F',
      answer:
        '错误！TP 每层强制插入 2 次 AllReduce 同步。一旦 TP 跨出单机 NVLink 域跌落到慢 18 倍的跨机网卡，或单卡权重太小导致通信固定延迟 α 反超计算/访存时间，就会出现经典的“加卡反而变慢”！',
    },
    {
      index: 3,
      tag: '纸面算账（显存地图）',
      kind: 'open',
      question:
        '在“显存地图（Memory Map）”上，Apple M3 Ultra（512GB 统一内存 / 819 GB/s）与 NVIDIA H100（80GB HBM3 / 3350 GB/s）的全盘扫描时间（Read-All Time = 容量 ÷ 带宽）分别是多少？这决定了它们各自适合什么场景？',
      answer:
        'M3 Ultra 全盘扫描约 `512 / 0.819 ≈ 625 ms`，H100 仅需 `80 / 3.35 ≈ 23.9 ms`（快约 26 倍）。因此 M3 Ultra 凭超大统一内存适合个人单机低并发跑超大开源模型（装得下但慢）；而 H100 凭超高 HBM 带宽适合数据中心高并发低延迟在线服务。',
    },
  ],
  '8.7': [
    {
      index: 1,
      tag: '概念快测（单选）',
      kind: 'choice',
      question:
        '用固定并发线程 `while True` 发请求的“闭环压测”去测大模型推理服务，最致命的统计学骗局是什么？',
      options: [
        { key: 'A', text: '会把显卡烧坏' },
        { key: 'B', text: '协调遗漏（Coordinated Omission）：服务器变慢时压测端也跟着干等不发新请求，彻底掩盖了真实排队雪崩与延迟拐点' },
        { key: 'C', text: '无法测量模型的权重大小' },
        { key: 'D', text: '会自动开启 FP8 量化' },
      ],
      correctKey: 'B',
      answer:
        '选 B。真实用户不会因为你服务器变慢就礼貌暂停提问；必须用按固定到达率（泊松分布）发请求的**开环压测（Open-Loop）**，才能测出真实排队延迟拐点与有效 Goodput。',
    },
    {
      index: 2,
      tag: '排障快测（单选）',
      kind: 'choice',
      question:
        '运行在 Kubernetes 容器里的推理服务压测到一半突然崩溃，终端里没有任何 Python Traceback 或 CUDA 报错，容器退出码为 `Exit Code 137`。最可能的真凶是？',
      options: [
        { key: 'A', text: 'PyTorch 版本太新' },
        { key: 'B', text: 'Host OOM：主机 CPU 内存突破容器 cgroup 上限，被 Linux 内核发 SIGKILL (128+9) 瞬间强杀' },
        { key: 'C', text: '模型使用了 GQA 注意力' },
        { key: 'D', text: '温度太低导致触发降频' },
      ],
      correctKey: 'B',
      answer:
        '选 B。`137 = 128 + 9 (SIGKILL)` 是容器内存溢出被内核强杀的经典铁证，进程来不及输出任何 Python 堆栈，应立即用 `kubectl describe pod` 与 `dmesg` 排查主机内存峰值。',
    },
    {
      index: 3,
      tag: '质量排障（开放题）',
      kind: 'open',
      question:
        '为什么哪怕把 `temperature=0`，同一条 Prompt 单独推理和拼在 Batch=32 里推理偶尔也会吐出不同 Token？工程上如何区分“正常浮点漂移”和“引擎/量化静默 Bug”？',
      answer:
        '由于浮点数加法不满足结合律 `(a+b)+c ≠ a+(b+c)`，不同 Batch Size 下矩阵乘分块累加顺序不同，导致 Logits 存在微小尾数差异（非批不变性），当 Top-1 和 Top-2 概率极接近时就可能翻转选词。区分方法：用 50 条黄金样本对新引擎/量化版与 BF16 基准跑 **Logprob 与 KL 散度回归测试**——正常浮点漂移的 KL 散度极微小（<1e-4），而 Chat Template 错误、Tokenizer 吞空格或量化 Bug 会立刻表现为大面积 Logprob 跳变。',
    },
  ],
  '9.1': [
    {
      index: 1,
      tag: '微架构快测（单选）',
      kind: 'choice',
      question:
        '在 NVIDIA Hopper（H100）现代高性能算子中，TMA（张量内存加速器）配合 `mbarrier` 相比传统 CUDA 线程逐个 `LDG` 拷贝 + `__syncthreads()`，最核心的物理优势是？',
      options: [
        { key: 'A', text: '把 HBM 显存物理容量自动翻倍' },
        { key: 'B', text: '全块仅需 1 个线程发射 2D/3D 整块异步拷贝，硬件自动处理越界与 Swizzle，并用字节计数相位栅栏实现搬运与计算的细粒度异步重叠' },
        { key: 'C', text: '可以彻底绕过共享内存直接在磁盘上做矩阵乘' },
        { key: 'D', text: '把所有浮点计算自动转成 CPU 执行' },
      ],
      correctKey: 'B',
      answer:
        '选 B。TMA 把繁琐的地址计算、边界判断与搬运卸载给专用硬件 DMA 引擎，极大解放了 SM 寄存器与指令发射槽位；配合 `mbarrier` 异步完成通知，让计算大厨（Consumer Warpgroup）无需全块停机等待。',
    },
    {
      index: 2,
      tag: '硬件演进（单选）',
      kind: 'choice',
      question:
        'NVIDIA Blackwell（B200/B300）在每个 SM 内新增了 256 KB 专用的 **TMEM（Tensor Memory）**，它解决的最大痛点是？',
      options: [
        { key: 'A', text: '替代主板上的 NVMe 固态硬盘' },
        { key: 'B', text: '专门存放 `tcgen05.mma` 矩阵乘累加器，把稀缺的通用寄存器文件（RF）彻底解放出来避免 Register Spill 溢出' },
        { key: 'C', text: '专门用来存储 Python 解释器字节码' },
        { key: 'D', text: '用于提高以太网 TCP 握手速度' },
      ],
      correctKey: 'B',
      answer:
        '选 B。Hopper 时代 `wgmma` 累加器仍挤占 SM 仅 256 KB 的通用寄存器文件，导致大 Tile 低精度算子极易寄存器爆仓；Blackwell 独立划出 256 KB TMEM 专供矩阵引擎，彻底缓解寄存器压力。',
    },
    {
      index: 3,
      tag: '架构实战（开放题）',
      kind: 'open',
      question:
        '请用大白话解释什么是 **Warp 特化（Warp Specialization）**，并说明为什么在 Hopper 极限 GEMM 中它必须与动态寄存器重分配（`setmaxnreg`）以及常驻内核（Persistent Kernel）配合使用？',
      answer:
        'Warp 特化是把同一 Block 里的线程束按“工种”拆分：Producer Warp 专职按 TMA 按钮搬运数据，Consumer Warpgroup 专职跑 WGMMA 矩阵计算。因为搬运工只需要很少寄存器（~24–40 个），调用 `setmaxnreg` 把省出的寄存器全部划拨给计算大厨（升至 ~232 个），就能避免 Register Spill 且吃满大 Tile 算力；再叠加 Persistent Kernel（仅启动等于 SM 数的常驻 Block 循环领任务），还能把波尾效应（Wave Tail）与 Epilogue 写回延迟藏进下一块的 TMA 预取里，再白捡 10%~15% 吞吐。',
    },
  ],
  '9.2': [
    {
      index: 1,
      tag: '瓶颈定位（单选）',
      kind: 'choice',
      question:
        '为什么到了 Hopper / Blackwell 时代，FlashAttention-3/4 需要用 Ping-Pong 乒乓交错甚至软件多项式近似 `exp` 来优化 Softmax，而不是只盯着矩阵乘法？',
      options: [
        { key: 'A', text: '因为 Blackwell 砍掉了所有矩阵计算单元' },
        { key: 'B', text: '因为 Tensor Core 矩阵算力暴涨了数倍，而负责 `exp2`/归一化的特殊函数单元（MUFU）吞吐几乎原地踏步，导致 Softmax 反客为主成为新瓶颈' },
        { key: 'C', text: '因为 Softmax 必须在主机 CPU 上计算' },
        { key: 'D', text: '因为 HBM 显存不支持存储指数结果' },
      ],
      correctKey: 'B',
      answer:
        '选 B。算力演进极度不对称：矩阵引擎越快，原本不起眼的 MUFU 超越函数排队时间占比就越高（Blackwell 上可超 50%），必须靠双 Warpgroup 交错掩盖或用空闲 FP32 FMA 管道软件近似分担。',
    },
    {
      index: 2,
      tag: '内核原理（单选）',
      kind: 'choice',
      question:
        'DeepSeek 的 **FlashMLA** 在 Decode 阶段能够将单请求的注意力算术强度从普通 GQA-8 的 ~8 FLOPs/Byte 飙升至 ~242 FLOPs/Byte，最关键的数学与系统抓手是？',
      options: [
        { key: 'A', text: '在 Decode 时把压缩向量先完整解压成巨大矩阵写回 HBM 再算' },
        { key: 'B', text: '通过权重吸收（Weight Absorption）让全部 128 个 Q 头共享并直接乘同一份 576 维压缩潜向量，将单次访存的计算复用率拉高 128 倍' },
        { key: 'C', text: '把序列长度强制截断到 64 个 Token' },
        { key: 'D', text: '关闭所有注意力头只跑 MLP' },
      ],
      correctKey: 'B',
      answer:
        '选 B。权重吸收把解压矩阵提前融进 Query 投影里，无需在 HBM 展开庞大的完整 K/V，全部 128 个查询头共用一份 512 维潜向量 + 64 维 RoPE，直接把 Decode 注意力推向 Compute-Bound 边缘！',
    },
    {
      index: 3,
      tag: '系统设计（开放题）',
      kind: 'open',
      question:
        '长上下文（64K）低并发（Batch=4）时，为什么普通 Attention 内核连 H100 的 HBM 带宽都跑不满？FlashInfer 又是如何通过 `plan()` + `run()` 兼顾变长负载均衡与 CUDA Graph 兼容性的？',
      answer:
        '第一，按 `(Batch × KV_Heads)` 划分并行度时，Batch=4、GQA-8 仅产生 32 个 Block，而 H100 有 132 个 SM，导致 100 个 SM 躺平闲置，必须用 **Split-KV** 沿序列时间轴把 64K 历史切碎铺满全部 SM。第二，FlashInfer 将分页、前缀树与变长批次统一抽象为 BSR 块稀疏格式：每步前由极轻量的 CPU `plan()` 算出均匀分配给各 SM 的切分元数据并写入静态缓冲区，GPU 侧 `run()` 按固定网格读取该元数据执行，因此即使请求长度千变万化也能丝滑录进静态 CUDA Graph！',
    },
  ],
  '9.3': [
    {
      index: 1,
      tag: '控制面快测（单选）',
      kind: 'choice',
      question:
        '在承载 40 轮 Coding Agent 的 16 节点推理集群中，如果前端网关使用传统无状态轮询（Round-Robin）分发请求，会引发什么灾难？',
      options: [
        { key: 'A', text: '会导致模型权重从硬盘自动删除' },
        { key: 'B', text: '同一用户的连续多轮请求被打散到不同 GPU 节点，各节点无法命中前序 KV Cache，导致 95%+ 的前缀缓存命中率归零、每轮全量重算长文 Prefill' },
        { key: 'C', text: '会让 CUDA 版本自动降级' },
        { key: 'D', text: '会让输出词表变成乱码' },
      ],
      correctKey: 'B',
      answer:
        '选 B。大模型推理是极度重状态（Stateful）的服务，必须采用**前缀感知路由（Prefix-Aware Routing）**联合排队深度打分，优先把请求送往存有热前缀 KV 的节点。',
    },
    {
      index: 2,
      tag: '架构安全（单选）',
      kind: 'choice',
      question:
        '在多租户企业级推理平台开启全局前缀缓存时，为什么必须在链式块哈希中混入租户专属的 `cache_salt`？',
      options: [
        { key: 'A', text: '为了让哈希值看起来更长更美观' },
        { key: 'B', text: '防止恶意租户 B 通过探测特定前缀的 TTFT 耗时骤降，利用缓存定时侧信道反推出租户 A 刚刚输入过的机密内容' },
        { key: 'C', text: '用来提高 PCIe Gen5 的物理时钟频率' },
        { key: 'D', text: '用来替代 HTTPS 证书' },
      ],
      correctKey: 'B',
      answer:
        '选 B。如果不按租户加盐隔离，跨租户命中前缀缓存会导致 TTFT 从数百毫秒骤降至几十毫秒，构成严重的定时侧信道（Timing Side-Channel）信息泄露风险。',
    },
    {
      index: 3,
      tag: '容灾算账（开放题）',
      kind: 'open',
      question:
        '解释什么是推理集群中的 **“重算风暴（Recompute Storm）”**，并给出至少 3 条 Principal 级别的架构防护措施；同时写出判断“跨机拉取远端 KV 池 vs 本地直接重算 Prefill”的物理盈亏不等式。',
      answer:
        '当一个承载高前缀命中率（如 95%）的热点节点突发宕机时，其上的数百个长上下文会话会在几秒内集体漂移到健康节点，触发 100% 冷启动 Prefill——瞬时算力需求暴涨 20 倍，引发全集群级联排队超时与重试雪崩，这就是“重算风暴”。三大防线：① 对热点公共前缀做跨节点双副本热备；② 用独立 L4 RDMA 分布式 KV 池（Mooncake/Dynamo+NIXL）把计算与记忆解耦，算力节点挂了记忆不丢；③ 控制面对冷重算洪峰实施 Token 令牌桶退避并保留充足 Prefill 冗余水位。盈亏不等式：`T_kv_transfer (KV体积 ÷ 有效 RDMA 带宽 + 路由开销) < T_local_prefill (本地重算耗时)` 时才走跨机拉取，否则短前缀直接本地重算更快！',
    },
  ],
  '9.4': [
    {
      index: 1,
      tag: 'Agent 特征（单选）',
      kind: 'choice',
      question:
        '面对 Coding Agent 典型的“320:1 输入输出比倒挂 + 每轮 20 秒外部工具执行暂停”，将空闲会话 KV 异步卸载到本机 Host DRAM 池的核心收益是？',
      options: [
        { key: 'A', text: '把 HBM 里的模型权重压缩成 1-bit' },
        { key: 'B', text: '在 20 秒工具空窗期释放昂贵的 HBM 给其他活跃请求，下轮回来经 PCIe Gen5 仅需 ~100–200ms 即可回迁 KV，单卡可支撑活跃会话数暴增数倍' },
        { key: 'C', text: '让外部单元测试的编译速度加快 10 倍' },
        { key: 'D', text: '彻底省去所有 Tokenizer 分词步骤' },
      ],
      correctKey: 'B',
      answer:
        '选 B。20 秒空窗期占去单轮 90% 以上墙钟时间，若死占 HBM 极度浪费；异步卸载到便宜 20 倍的大容量 DRAM，回迁耗时仅百毫秒级，远小于 20 秒暂停，换来近一个数量级的并发会话扩张！',
    },
    {
      index: 2,
      tag: 'RL 系统（单选）',
      kind: 'choice',
      question:
        '在 70B 模型的 GRPO / RLVR 强化学习后训练中，训练池更新完新权重后，现代异步框架（如 verl）如何把 140 GB 权重交给推理 Rollout 池以消除漫长气泡？',
      options: [
        { key: 'A', text: '每步把 140 GB 权重写成 `.pt` 文件上传 S3，再让推理引擎从 S3 下载重启' },
        { key: 'B', text: '通过 NCCL 分片广播 / GPUDirect RDMA / CUDA IPC 共享显存在 1~3 秒内直接内存热更新权重（零落盘 Weight Sync）' },
        { key: 'C', text: '手动用 U 盘拷贝到每台服务器' },
        { key: 'D', text: '训练全程永远不更新推理引擎权重' },
      ],
      correctKey: 'B',
      answer:
        '选 B。走磁盘/对象存储落盘再重读 140 GB 动辄耗费数分钟，彻底拖垮训练吞吐；现代 RL 框架全面采用 NCCL/RDMA 或同卡 CUDA IPC 实现秒级零落盘热更新。',
    },
    {
      index: 3,
      tag: '系统权衡（开放题）',
      kind: 'open',
      question:
        '生产级 Agent 强依赖 JSON Schema / Tool Call 结构化输出，如果在 Python 采样循环里同步做正则过滤会拖慢 TPOT，现代引擎（如 xgrammar）是如何把语法约束开销压到 < 50 微秒的？另外，异步 RL Rollout 架构解决长尾木桶效应的同时引入了什么算法风险？',
      answer:
        '第一，结构化输出加速靠 **预编译 FSM 状态机 + CPU-GPU 异步重叠**：引擎提前将 JSON Schema 编译成极速状态机，当 GPU 正在跑本步几十层 Transformer 前向计算时，独立 CPU 线程并行算好本步对应的 16 KB 词表合法位掩码（Bitmask），GPU 采样前直接做一次极快按位掩码把非法 Token 置为 `-inf`，额外延迟被彻底藏进前向计算影子里（<50µs）。第二，异步 RL Rollout 虽然消灭了长尾 CoT 空等气泡，但推理节点吐出的数据可能来自 1~2 步前的旧权重，引入了 **策略陈旧度（Off-Policy Staleness）**，必须配合截断重要性采样（Truncated Importance Sampling）或 KL 约束防止策略发散崩溃。',
    },
  ],
  '9.5': [
    {
      index: 1,
      tag: '多模态物理（单选）',
      kind: 'choice',
      question:
        '相比纯文本 LLM 的 Decode 阶段，图像/视频生成扩散模型（DiT / Diffusion）的推理瓶颈本质是什么？哪种量化策略对它真正有效？',
      options: [
        { key: 'A', text: '极度 Memory-Bound，开启 W4A16 权重量化立刻快 4 倍' },
        { key: 'B', text: '全程死硬的 Compute-Bound（大矩阵多步去噪），W4A16 反而可能因反量化指令变慢，必须用硬件原生吞吐翻倍的 W8A8 (FP8) 或 Blackwell NVFP4' },
        { key: 'C', text: '瓶颈完全在键盘输入速度' },
        { key: 'D', text: '不需要任何 GPU，纯 CPU 更快' },
      ],
      correctKey: 'B',
      answer:
        '选 B。DiT 每步同时处理数千个时空 Patch，算术强度远超 Roofline 脊点，牢牢顶在算力屋顶上；只有能让 Tensor Core 原生算力翻倍的 FP8/FP4 量化（以及步数蒸馏/TeaCache 跳步）才能带来真实加速！',
    },
    {
      index: 2,
      tag: '端侧原理（单选）',
      kind: 'choice',
      question:
        'llama.cpp 的 GGUF **`Q4_K_M`** 量化格式为何能在平均仅 ~4.8 bits/参数下守住极高的端侧生成质量？',
      options: [
        { key: 'A', text: '它随机删掉了模型里一半的 Transformer 层' },
        { key: 'B', text: '它采用双层超块缩放（Super-Block）+ 混合精度策略，把对误差最敏感的 Attention V 投影与输出头保留在 6-bit，其余普通矩阵压到 4-bit' },
        { key: 'C', text: '它每次推理都会联网偷调云端 API' },
        { key: 'D', text: '它把所有权重强制改成了 FP32' },
      ],
      correctKey: 'B',
      answer:
        '选 B。K-Quants 体现了“把好钢用在刀刃上”的精细比特分配哲学：超块二级缩放压低组内量化误差，同时用 6-bit 保护最敏感层，性价比远胜一刀切的朴素 INT4。',
    },
    {
      index: 3,
      tag: '首席架构师算账（开放题）',
      kind: 'open',
      question:
        '老板问你：“我们业务现在每天白天流量大、半夜几乎没人用，24 小时平均 GPU 利用率只能跑到 20%，月 API 账单 1 万美元，该不该现在租 8 张 H100 自己搭集群？”请从 Principal 工程师的单位经济账角度给出拍板结论与理由。',
      answer:
        '果断拍板：**现阶段绝不自建，继续买商用 API！** 第一，8 张 H100 整机月租就高达 ~1.5 万–2 万美元，在 20% 极低全天占用率下，80% 的租金都在深夜白白烧给空气折旧，单 Token 成本反而比 API 贵 2~3 倍；第二，自建集群还隐含 1~2 名资深 AI Infra 工程师的 24×7 运维、排障与框架升级人力成本；第三，只有当月消耗升至 $30k+、全天利用率能靠混部/离线任务拉升至 50%+，或业务出现强合规数据不出域/私有微调刚需时，自建的固定成本曲线才会下穿商用 API！',
    },
  ],
  '9.6': [
    {
      index: 1,
      tag: '第一性原理（单选）',
      kind: 'choice',
      question:
        '回望 2009–2026 年的 16 篇大模型推理奠基论文（从 Roofline、FlashAttention、PagedAttention 到 MLA、Mooncake），它们在物理本质上全部围绕哪一条统一主线展开？',
      options: [
        { key: 'A', text: '尽可能把代码行数写得越来越长' },
        { key: 'B', text: '围绕“现代芯片算乘法极快、搬字节极慢”的带宽墙，要么减少搬运字节数，要么提高每搬 1 字节所做的有效计算次数（计算强度）' },
        { key: 'C', text: '淘汰所有 GPU，全部退回单核 CPU 串行计算' },
        { key: 'D', text: '只优化模型参数量，完全忽略显存与通信' },
      ],
      correctKey: 'B',
      answer:
        '选 B。无论是量化/MLA/PagedAttention/稀疏（少搬字节），还是连续批处理/Chunked Prefill/投机采样/权重吸收（每搬 1 字节多算几次），本质上全是同一道物理主线的不同化身！',
    },
    {
      index: 2,
      tag: '论文防骗（单选）',
      kind: 'choice',
      question:
        '审阅一篇宣称“推理提速 4 倍”的新论文时，以下哪项发现最能说明它存在严重的 **Paper-to-Prod Gap（生产落地陷阱）**？',
      options: [
        { key: 'A', text: '论文提供了开源代码与完整的复现脚本' },
        { key: 'B', text: '论文只在 Batch=1 下对抗未开 CUDA Graph 与 FP8 的裸 PyTorch 基线，且未验证是否破坏高并发 Continuous Batching 与 Prefix Caching' },
        { key: 'C', text: '论文在 H100 和 B200 上都报告了实测 MBU 与 Goodput' },
        { key: 'D', text: '论文用 50 条黄金样本检验了逐词 Logprob 与 KL 散度' },
      ],
      correctKey: 'B',
      answer:
        '选 B。拿弱基线（裸 PyTorch + Batch=1）刷出来的几倍加速，一接入开启了 FP8、Chunked Prefill、Prefix Caching 和 CUDA Graph 的真实生产引擎，增益往往荡然无存甚至倒退！',
    },
    {
      index: 3,
      tag: '架构评审（开放题）',
      kind: 'open',
      question:
        '请说明为什么许多“动态按注意力分数丢弃历史 KV Token（Token Eviction）”的高引论文在 2026 年生产级 Coding Agent 平台上很难合入默认主干？如果你是评审负责人，新论文必须通过哪几道门禁才允许上线？',
      answer:
        'Token Eviction 难以进 Agent 主干的核心原因：① 丢弃结果依赖当前 Query，彻底破坏块级哈希一致性，导致 96% 的前缀缓存复用归零；② 编程/长程推理任务存在“大海捞针”依赖，提前删掉早期变量定义或报错行会造成极难排查的静默质量退化；③ MLA、FP8 KV 与 L2/L4 分级 KV 池已用无损方式极大缓解了显存压力。上线必过门禁：① 对抗强基线（FP8 + Chunked Prefill + Prefix Caching）的开环 Goodput 实测；② 黄金集 Logprob/KL 散度与长文/代码单测质量零退化；③ 兼容 CUDA Graph 与现有缓存体系；④ 端到端全舰队单 Token 总成本降幅 ≥ 15% 足以覆盖长期代码维护债。',
    },
  ],
  '1.8': [
    {
      index: 1,
      tag: '合并访存（单选）',
      kind: 'choice',
      question:
        '在 NVIDIA GPU 上，一个 Warp 的 32 个线程各读取 1 个 4 字节 FP32（有效数据 128 B）。若采用按列跨步 `stride=32` 的非合并访存导致触发 32 个独立的 32B 扇区事务，有效 HBM 带宽利用率会跌落到多少？',
      options: [
        { key: 'A', text: '100%（硬件会自动重排）' },
        { key: 'B', text: '50%' },
        { key: 'C', text: '12.5%（实际搬运 1024 B 却扔掉 87.5%，性能暴跌约 8 倍）' },
        { key: 'D', text: '0%（程序直接编译报错）' },
      ],
      correctKey: 'C',
      answer:
        '选 C。32 个扇区 × 32 B = 1024 B，有效数据仅 128 B，`128 ÷ 1024 = 12.5%`！这也是新手 CUDA 算子跑不到标称带宽两成的头号元凶。',
    },
    {
      index: 2,
      tag: 'CUDA Graph（单选）',
      kind: 'choice',
      question:
        '为什么在小 Batch Decode 场景下开启 **CUDA Graph** 通常能直接带来 20%~45% 的端到端提速，但在超长 32K Prefill 下却几乎看不到加速？',
      options: [
        { key: 'A', text: 'CUDA Graph 把矩阵乘精度从 FP16 偷偷改成了 INT4' },
        { key: 'B', text: '小 Batch Decode 单步总耗时仅几毫秒，350 个算子的 ~1.75 ms Python 发射开销占比极高，Graph Replay 可将其压缩到 ~15 µs；而 32K Prefill 单步耗时数百毫秒，1.75 ms 发射开销占比不足 1%' },
        { key: 'C', text: 'CUDA Graph 会跳过所有 Attention 层不计算' },
        { key: 'D', text: 'Prefill 阶段完全不需要在 GPU 上运行' },
      ],
      correctKey: 'B',
      answer:
        '选 B。根据阿姆达尔定律，CUDA Graph 消灭的是固定的 CPU/Driver Kernel Launch 延迟（约 1~2 ms/步），只有当单步 GPU 执行时间同样在毫秒级（小 Batch Decode）时收益才极其显著！',
    },
    {
      index: 3,
      tag: '性能诊断（开放题）',
      kind: 'open',
      question:
        '解释什么是 Shared Memory 的 **32-way Bank Conflict** 以及两种消除方法（Padding vs XOR Swizzle）；并说明为什么“用 `--maxrregcount` 硬压寄存器把 SM Occupancy 从 50% 拉到 100%”在实战中常常反而更慢？',
      answer:
        'Shared Memory 按每 4 字节循环划分为 32 个独立 Bank。当同 Warp 的 32 个线程同时访问不同行但落入同一个 Bank 的地址（如 32 列矩阵按列访问）时，硬件被迫串行排队 32 拍，即 32-way Bank Conflict。消除方法：① **Padding**（行宽改为 `32+1=33` 列，天然错开 Bank，代价是略增共享内存占用）；② **XOR Swizzle**（用行号与列号做异或重排地址，零额外内存且完全无冲突，是 CuTe/Triton 主流方案）。盲目硬压寄存器追 100% Occupancy 会导致原本留在高速寄存器里的中间变量溢出到片外 Local Memory（Register Spill），单次读写延迟从 1 周期暴涨至数百周期且挤占 HBM 带宽，得不偿失。',
    },
  ],
  '3.7': [
    {
      index: 1,
      tag: '量化陷阱（单选）',
      kind: 'choice',
      question:
        '在 H100 上部署 70B 模型处理长文档摘要（高 Prefill 占比），为什么把 **FP8 (W8A8)** 换成 **AWQ (W4A16)** 反而会导致 TTFT 大幅恶化？',
      options: [
        { key: 'A', text: 'AWQ 占用了比 FP8 多 2 倍的显存' },
        { key: 'B', text: 'Prefill 是 Compute-Bound：FP8 可直驱 1979 TF 的 FP8 Tensor Core，而 W4A16 既要退回 989 TF 的 FP16 矩阵乘，又要额外消耗大量指令做 INT4→FP16 实时反量化' },
        { key: 'C', text: 'AWQ 只能在 CPU 上运行' },
        { key: 'D', text: 'H100 不支持 16-bit 浮点激活值' },
      ],
      correctKey: 'B',
      answer:
        '选 B。W4A16 的物理红利只在 Memory-Bound 的小 Batch Decode 与节省显存上；一旦进入 Compute-Bound 的 Prefill，失去 8-bit Tensor Core 翻倍算力 + 反量化指令拖累会让 TTFT 反而飙升！',
    },
    {
      index: 2,
      tag: '精度恢复（单选）',
      kind: 'choice',
      question:
        '面对 W4A4（如 NVFP4 / INT4 权重与激活双量化）中极其致命的激活离群值（Outliers），**QuaRot / SpinQuant** 采用的核心数学技巧是？',
      options: [
        { key: 'A', text: '把所有大于 1.0 的激活值直接强制清零' },
        { key: 'B', text: '利用正交 Hadamard 矩阵同步旋转权重与激活（`HᵀH = I`），在保持数学输出严格等价的前提下将尖峰离群值均匀打散到所有通道' },
        { key: 'C', text: '把模型的层数砍掉一半' },
        { key: 'D', text: '只量化偏置项不量化任何矩阵权重' },
      ],
      correctKey: 'B',
      answer:
        '选 B。正交旋转满足 `(xH)(HᵀW) = xW` 且与 RMSNorm 可交换，能把集中在 1% 通道的巨型离群值均匀摊平，大幅降低 4-bit 量化截断误差！',
    },
    {
      index: 3,
      tag: '架构拍板（开放题）',
      kind: 'open',
      question:
        '除了直接减少字节搬运外，为什么在 H200（141 GB）上把 70B 模型从 BF16 量化为 FP8（70 GB）往往能带来“超越 2× 理论带宽比”的架构级收益？另外，在开启 FP8 KV Cache 时，为什么 Key 和 Value 的量化敏感度通常不同？',
      answer:
        '架构级红利在于 **跨越单卡显存门槛，消除了跨卡张量并行（TP=2 → TP=1）**！BF16 权重 140 GB 塞不进单卡必须至少 TP=2，每步要承担 80 层 × 2 = 160 次 AllReduce 通信同步；压成 FP8（70 GB）后单张 H200 即可独吞 70B 模型加 70 GB KV 空间，彻底消灭 160 次同步通信延迟，同时原本拆成两卡的并发汇聚成单卡 2× 大 Batch，算术强度翻倍！关于 KV 量化：Key 矩阵在特定通道（尤其经 RoPE 旋转后）存在显著的固定离群通道，若粗粒度量化会直接破坏注意力点积排序，因此 Key 比 Value 更敏感（高阶方案如 KIVI 对 Key 按通道量化、对 Value 按 Token 量化）。',
    },
  ],
  '5.10': [
    {
      index: 1,
      tag: 'Goodput 直觉（单选）',
      kind: 'choice',
      question:
        '某在线聊天服务设定的延迟红线为 `ITL ≤ 50 ms`。在 Batch=64 时系统总吞吐为 1800 tok/s、ITL=35 ms；拉到 Batch=128 时总吞吐升至 2100 tok/s，但 ITL 飙升至 62 ms。以下判断正确的是？',
      options: [
        { key: 'A', text: 'Batch=128 更好，因为总吞吐多了 300 tok/s' },
        { key: 'B', text: 'Batch=128 下所有请求均击穿 50 ms SLO 红线，实际有效 Goodput 反而归零，生产应稳守在 SLO 边界内（如 Batch=64~80）' },
        { key: 'C', text: 'ITL 和用户体验毫无关系，越大越好' },
        { key: 'D', text: 'Batch 越大单用户吐字速度一定越快' },
      ],
      correctKey: 'B',
      answer:
        '选 B。Goodput 只统计**同时满足 TTFT 与 ITL 红线**的有效产出；牺牲单用户流畅度硬刷出来的超标总吞吐在在线生产中毫无价值。',
    },
    {
      index: 2,
      tag: '全链路细节（单选）',
      kind: 'choice',
      question:
        '在 SSE 流式输出中文或 Emoji 时，为什么后端 `OutputProcessor` 不能每算出 1 个 Token ID 就直接调用普通字符串解码立刻吐给前端？',
      options: [
        { key: 'A', text: '因为 HTTP 协议禁止传输中文字符' },
        { key: 'B', text: '因为一个多字节 UTF-8 字符（如中文/Emoji）常被 BPE 拆成 2~3 个字节 Token，单独解码会产生乱码替换符（U+FFFD），同时还需暂留尾部缓冲以匹配 `stop_strings`' },
        { key: 'C', text: '因为 GPU 只能输出英文大写字母' },
        { key: 'D', text: '因为必须等整篇回答全部生成完才能发第一个字' },
      ],
      correctKey: 'B',
      answer:
        '选 B。增量 Detokenizer 必须缓存不完整的 UTF-8 字节序列直到凑出完整字符，并对可能构成停止词（`stop_strings`）的尾部文本做短时截留。',
    },
    {
      index: 3,
      tag: '全链路算账（开放题）',
      kind: 'open',
      question:
        '按顺序列出一条用户请求从按下回车到前端看到完整回答经历的 5 个关键阶段，分别指出决定 **TTFT** 和 **TPOT/ITL** 的核心物理瓶颈，并用“公交车 vs 出租车”类比解释 Batching 膝点（Latency Knee）。',
      answer:
        '5 个阶段：① CPU 入口解析、模板拼接与 Tokenization；② 调度器排队与 KV Block 分配；③ GPU Prefill 预填充；④ GPU Decode 逐字自回归循环；⑤ 采样与 CPU 增量 Detokenization 流式（SSE）返回。其中 **TTFT = 分词 + 队列等待 + Prefill 计算**（核心瓶颈是 **Compute-Bound 算力墙**与队列排队）；**TPOT/ITL** 由单步 Decode 决定（核心瓶颈是 **Memory-Bound HBM 带宽墙**，每步需搬运全量权重 + 当前 Batch 全部 KV）。Batching 就像公交车拼车：乘客从 1 人增到 32 人，一趟车分摊油费（权重搬运）让总运力暴涨且车速几乎不降；但一旦超过车载上限（撞上带宽或算力膝点），上车排队和单步耗时都会断崖恶化，必须守在膝点左侧赚取最高 Goodput。',
    },
  ],
  '5.11': [
    {
      index: 1,
      tag: '多副本路由（单选）',
      kind: 'choice',
      question:
        '在部署了 8 个相同 vLLM 副本的集群中，如果前方只挂传统 Nginx 轮询（Round-Robin）服务多轮对话与 Agent 请求，最直接的灾难性后果是？',
      options: [
        { key: 'A', text: '模型权重会自动变成乱码' },
        { key: 'B', text: '同一会话的第 N+1 轮有 87.5% 概率被发到没有其历史 KV 的副本，导致前缀缓存命中率暴跌至 ~12.5%，Prefill 算力被白白重算 7 倍以上' },
        { key: 'C', text: 'GPU 显存会自动扩大 8 倍' },
        { key: 'D', text: 'Nginx 会自动把模型量化成 FP8' },
      ],
      correctKey: 'B',
      answer:
        '选 B。无状态轮询彻底打碎了单机前缀缓存的局部性；改用 **前缀感知 + 有界负载（Bounded-Load）复合路由** 才能在 8 副本下重新守住 85%~95% 的前缀命中率！',
    },
    {
      index: 2,
      tag: '冷启动算账（单选）',
      kind: 'choice',
      question:
        '一个 70B BF16 模型（140 GB）在 K8s 弹性扩容时，如果采用单流从对象存储 S3（200 MB/s）下载 `.pt` 文件，仅权重下载就需要约 11.7 分钟。下列哪项组合最能把冷启动压进 1 分钟内？',
      options: [
        { key: 'A', text: '把模型拆成 10 万个 TXT 文本文件逐个下载' },
        { key: 'B', text: '改用 `.safetensors` + 32 并发分片下载 / 宿主机本地 NVMe 或 Page Cache 预热 + 流式并行加载进显存' },
        { key: 'C', text: '给 K8s Pod 增加 100 个无用的环境变量' },
        { key: 'D', text: '把 `livenessProbe` 超时时间改成 1 秒' },
      ],
      correctKey: 'B',
      answer:
        '选 B。本地 NVMe（5 GB/s）只需 28 秒，宿主机 Page Cache（20 GB/s）仅需 7 秒，配合 `.safetensors` 零拷贝并行流式加载可将冷启动压缩一个数量级！',
    },
    {
      index: 3,
      tag: '生产架构（开放题）',
      kind: 'open',
      question:
        '为什么说“高峰过载时不实施早拒（Early Rejection），比主动返回 20% 的 `429` 更惨”？另外，在 K8s 上配置推理 Pod 的健康检查探针时，为什么必须严格区分 `startupProbe`、`readinessProbe` 与 `livenessProbe`？',
      answer:
        '第一，不设背压早拒时，排队长度会无限膨胀直至超过客户端超时阈值（如 30s），GPU 辛辛苦苦做完 100% 计算，结果全被已超时的客户端扔掉，**全集群有效 Goodput 跌至 0%**，同时客户端自动重试把流量放大数倍引发雪崩；早拒 20% 溢流请求反而能稳保剩下 80% 请求的高质量交付。第二，推理 Pod 启动需 30~180s 加载权重与捕获 CUDA Graph（只能交给宽容的 `startupProbe`），高峰满载时应通过 `readinessProbe` 临时摘除新流量让它消化队列，而**绝不能**用易被计算阻塞的 `livenessProbe` 误杀重启正在服务的 GPU Pod，否则会引发邻居连锁雪崩！',
    },
  ],
  '9.7': [
    {
      index: 1,
      tag: '非确定性根源（单选）',
      kind: 'choice',
      question:
        '即使将采样参数设为 `temperature=0`（纯贪婪解码），同一条 Prompt 在高并发推理集群上两次请求仍可能吐出不同文本，最底层的物理/数值根因是？',
      options: [
        { key: 'A', text: 'GPU 芯片内部装了硬件随机数生成器故意捣乱' },
        { key: 'B', text: '浮点数加法不满足结合律 `(a+b)+c != a+(b+c)`；不同并发 Batch 下 GEMM/Attention 动态改变 Split-K 并行归约顺序，导致边界 Top-1/Top-2 翻转并引发自回归分叉' },
        { key: 'C', text: '以太网电缆传输时随机翻转了 ASCII 字符' },
        { key: 'D', text: 'Python 字典在 3.10 版本后不再保证插入顺序' },
      ],
      correctKey: 'B',
      answer:
        '选 B。并发 Batch 变化改变了并行归约树顺序（Batch Variance），微小 `1e-4` 舍入差异在概率极近的候选词处即可触发自回归雪崩分叉！',
    },
    {
      index: 2,
      tag: 'CI 门禁选型（单选）',
      kind: 'choice',
      question:
        '每次升级推理引擎或更换 Attention / 量化内核时，哪种 5 分钟内可跑完的 CI 门禁最能敏锐揪出“Top-1 字符看似没变但概率分布已暗中崩坏”的静默 Bug？',
      options: [
        { key: 'A', text: '人工找测试同学随便聊 3 句“你好”' },
        { key: 'B', text: '只对比贪婪解码最终输出的 MD5 哈希' },
        { key: 'C', text: '对 100 条黄金多场景样本做 Teacher-Forcing 前向，对比与 BF16 参考引擎的逐词 Top-20 Logprobs 及平均 KL 散度（要求 `mean KL < 1e-3`）' },
        { key: 'D', text: '只检查服务器进程启动时有没有报错退出' },
      ],
      correctKey: 'C',
      answer:
        '选 C。Teacher-Forcing Logprob + KL 散度消除了自回归分叉噪声，又能以百倍灵敏度暴露任何模板错位、量化缩放出错或内核越界暗病！',
    },
    {
      index: 3,
      tag: '硬件数值与排障（开放题）',
      kind: 'open',
      question:
        '简述 DeepSeek-V3 团队揭露的 **Hopper H100 FP8 `wgmma` 累加器精度陷阱**及其微架构级修复思路；并列出线上遇到“升级后模型变笨”时最应优先排查的 3 类零报错静默 Bug。',
      answer:
        'Hopper `wgmma` 的 FP8 矩阵乘内部累加器有效尾数仅约 14-bit（远低于完整 FP32 的 23-bit 尾数），大 K 维度连续累加会产生高达 ~2% 的相对误差；修复思路是每做 4 次 `wgmma`（如每 128 维）将结果显式搬回 CUDA Core 用完整 FP32 寄存器做一次提升累加（Promotion）并结合细粒度块缩放。优先排查的 3 类零报错静默 Bug：① **Chat Template / 特殊 Token 错位**（多加 `<bos>`、漏了结束符或思维链标签截断）；② **Prefix Cache 哈希键遗漏**（漏算 LoRA ID、多模态图片哈希或 `cache_salt` 导致张冠李戴复用错 KV）；③ **采样/位置编码边界 Bug**（超长上下文 RoPE/YaRN 越界、Top-K/Top-P 算子截断或产生 `NaN`）。',
    },
  ],
  '9.8': [
    {
      index: 1,
      tag: '资源限流（单选）',
      kind: 'choice',
      question:
        '在多租户商业大模型 API 平台中，传统 **RPM（每分钟请求数）限流**为何无法防御“噪声邻居把整台 8 卡集群打死”的事故？正确限流维度是什么？',
      options: [
        { key: 'A', text: '因为 RPM 统计太耗 CPU' },
        { key: 'B', text: '同样是 1 次请求，200 Token 闲聊与 128K 长文吐 4K 字的真实算力/KV 消耗相差高达 693 倍；必须改用“输入/输出加权 TPM + 单租户在途 KV Block 硬配额”双维限流' },
        { key: 'C', text: '因为大模型推理不需要消耗任何显存' },
        { key: 'D', text: '只要把模型换成更小的 1B 模型就永远不会过载' },
      ],
      correctKey: 'B',
      answer:
        '选 B。限流必须盯住真正会枯竭的物理资源：加权 Token 速率（Output 权重是 Input 的 3~5×）+ 在途 KV Block 硬上限，彻底封死长文占坑攻击！',
    },
    {
      index: 2,
      tag: '安全隔离（单选）',
      kind: 'choice',
      question:
        '商业多租户推理集群开启 Prefix Caching 后，防止租户 B 通过测量 TTFT 变化来窃听租户 A 机密提示词（计时侧信道攻击）的零显存开销标准做法是？',
      options: [
        { key: 'A', text: '彻底永久关闭全网所有 Prefix Caching' },
        { key: 'B', text: '把每个租户独立的不可伪造盐值 `cache_salt` 注入 KV 块链式哈希种子，保证同租户内照常高速复用、跨租户物理 KV 块永不共享' },
        { key: 'C', text: '给所有请求的 TTFT 强行人工 sleep 5 秒钟' },
        { key: 'D', text: '把用户 Prompt 全部明文打印到公共日志里' },
      ],
      correctKey: 'B',
      answer:
        '选 B。`cache_salt` 注入块哈希种子既保住了每个租户内部 95%+ 的多轮/Agent 缓存收益，又从数学上彻底斩断跨租户缓存命中探测！',
    },
    {
      index: 3,
      tag: 'Principal RFC 算账（开放题）',
      kind: 'open',
      question:
        '你是平台首席架构师：你们在 3 个云区域买断了 192 张 H200 跑 70B 模型，白昼峰值并发满载、半夜流量暴跌至 15%。请给出：① 当其中 1 个区域整区断网时的 **4 级优雅降级预案**；② 如何通过混部策略不买新卡就把单百万 Token 成本砍掉近一半？',
      answer:
        '① **单区宕机 4 级优雅降级**：第一级，立即暂停或驱逐所有低优先级离线批处理/合成数据任务，把全部 H200 算力瞬间腾给在线流量；第二级，将免费或低优非核心流量动态路由至 8B/14B 轻量模型（Model Cascade 降级）；第三级，临时收紧超长上下文与 `max_tokens` 上限，释放 KV 池并发数；第四级，按租户 SLA 等级对溢出流量实施平滑 `429` 早拒，死保核心付费大客户 TTFT/ITL 不雪崩。② **单位经济降本杀手锏**：实施 **在线交互 + 离线批处理/RL Rollout 优先级抢占混部**——利用白昼波谷与漫长夜间的 65%+ 闲置算力持续吞吐离线任务，在线请求一到毫秒级抢占归还 KV 块，把 24 小时均摊 GPU 有效利用率从 ~30% 拉升至 **65%~75%**，在固定月租不变的前提下把单百万 Token 成本直接砍半！',
    },
  ],
  '0.2': [
    {
      index: 1,
      tag: '张量内存布局（单选）',
      kind: 'choice',
      question:
        '对一个形状为 `(1024, 2048)` 的连续 PyTorch 张量执行 `xt = x.transpose(0, 1)`，紧接着执行 `xc = xt.contiguous()`。关于底层内存发生了什么，说法正确的是？',
      options: [
        { key: 'A', text: '`transpose` 复制了整块内存，`contiguous` 是零拷贝' },
        { key: 'B', text: '`transpose` 仅修改 `stride`（零拷贝，`data_ptr` 不变），而 `contiguous()` 才真正分配新显存并触发整块 HBM 物理拷贝' },
        { key: 'C', text: '两者都是零拷贝，永不消耗显存带宽' },
        { key: 'D', text: '两者都会把张量搬回 CPU 内存' },
      ],
      correctKey: 'B',
      answer:
        '选 B。View/Transpose/Permute 仅修改元数据 `stride` 与 `shape`，只有调用 `.contiguous()` 或 `.clone()` 时才会发生整张张量的 HBM 读写搬家。',
    },
    {
      index: 2,
      tag: '异步计时陷阱（单选）',
      kind: 'choice',
      question:
        '为什么直接用 Python `t0 = time.perf_counter(); y = a @ b; dt = time.perf_counter() - t0` 测量 GPU 矩阵乘会得到荒谬的超低延迟（例如 0.03 ms）？',
      options: [
        { key: 'A', text: '因为 Python 的 `perf_counter` 在 GPU 上默认慢 100 倍' },
        { key: 'B', text: '因为 CUDA 算子是异步入队发射的，未加 `torch.cuda.synchronize()` 时测到的仅仅是 CPU 下发任务单的耗时，而非 GPU 算完的真实耗时' },
        { key: 'C', text: '因为 PyTorch 跳过了矩阵乘法计算' },
        { key: 'D', text: '因为 `a @ b` 自动在 CPU 上算完了' },
      ],
      correctKey: 'B',
      answer:
        '选 B。准确测 GPU 耗时必须遵循：Warmup 预热 → `torch.cuda.Event(enable_timing=True)` 记录起止点 → `torch.cuda.synchronize()` 等待完成。',
    },
    {
      index: 3,
      tag: '工程排雷（开放题）',
      kind: 'open',
      question:
        '请举出两个在 PyTorch 推理循环中看似无害、实则会严重拖慢 GPU 吞吐的写法（如隐式同步或 Pageable 拷贝），说明各自在底层引发的物理代价及改写方案。',
      answer:
        '① **循环内隐式同步**：例如每生成 1 个 Token 就调 `if next_token.item() == eos_id:` 或 `mask.nonzero()`，这会强迫 CPU 阻塞等待 GPU 清空整个命令流并走 PCIe 回传标量，在 Nsight 时间轴制造大片空转气泡；改法是将结果异步留在 GPU 缓冲区批量同步，或利用 CUDA Graph + 异步采样。② **普通 Pageable 内存同步拷贝**：直接调用 `cpu_tensor.to("cuda")` 时 GPU DMA 无法直读可换页内存，驱动被迫先在 CPU 内存做一次临时锁页拷贝再走 PCIe，带宽折半且阻塞主线程；改法是使用 `pin_memory=True` 搭配 `.to("cuda", non_blocking=True)` 实现零中转异步 DMA 重叠。',
    },
  ],
  '0.3': [
    {
      index: 1,
      tag: '显存内存池（单选）',
      kind: 'choice',
      question:
        '为什么 vLLM、PyTorch ATen 等推理/训练引擎都坚持在启动时预分配内存池（Caching Allocator / Block Pool），而严禁在每次推理热路径里直接调用 `cudaMalloc` / `cudaFree`？',
      options: [
        { key: 'A', text: '因为 C++17 语法禁止在循环里写 `cudaMalloc`' },
        { key: 'B', text: '因为 `cudaMalloc`/`cudaFree` 是重型驱动调用且 `cudaFree` 常触发隐式全设备同步气泡，还会加剧碎片；内存池热路径只需 O(1) 空闲块栈取还，耗时纳秒级且零同步' },
        { key: 'C', text: '因为 `cudaMalloc` 只能申请 CPU 内存' },
        { key: 'D', text: '因为内存池可以让物理显存容量翻倍' },
      ],
      correctKey: 'B',
      answer:
        '选 B。内存池用启动期一次性“批发”换取热路径 O(1) 纳秒级无同步复用，是高性能推理引擎的标配底座。',
    },
    {
      index: 2,
      tag: '异步流协同（单选）',
      kind: 'choice',
      question:
        '在 C++ 推理引擎中，`compute_stream` 上的下一层计算需要等待 `comm_stream` 上的 NCCL 通信完成。最不阻塞 Host CPU 的标准同步原语是？',
      options: [
        { key: 'A', text: '在 Host 线程里调用 `cudaDeviceSynchronize()` 死等全部流结束' },
        { key: 'B', text: '在 Host 线程里 `std::this_thread::sleep_for(10ms)`' },
        { key: 'C', text: '在 `comm_stream` 录制 `cudaEventRecord(ev)`，再在 `compute_stream` 下发 `cudaStreamWaitEvent(compute_stream, ev)`，让 GPU 硬件自行等依赖、CPU 立即返回' },
        { key: 'D', text: '把两条流合并成一个 `std::mutex` 锁住' },
      ],
      correctKey: 'C',
      answer:
        '选 C。`cudaStreamWaitEvent` 是 Device 端硬件轻量级依赖等待，CPU 下发后微秒内立刻返回继续准备下一轮任务，不会打断 Host-Device 异步流水！',
    },
    {
      index: 3,
      tag: '源码阅读（开放题）',
      kind: 'open',
      question:
        '请用大白话解释 C++ 的 **RAII** 与 **False Sharing（64B 缓存行伪共享）** 分别是什么，并说明它们在 AI 推理引擎后端（如显存块管理与多线程调度）中的实际工程价值。',
      answer:
        '① **RAII（资源获取即初始化）**：把显存块、CUDA Event 或互斥锁封装进一个局部栈对象，构造时借出/加锁，析构时自动归还/解锁。哪怕函数在异常分支提前 `return`，编译器也保证自动释放，彻底杜绝推理服务长跑数天后的显存泄漏与死锁。② **False Sharing（伪共享）**：多核 CPU 缓存以 64 字节（Cache Line）为同步单位；如果两个工作线程频繁更新相邻的两个统计计数器（落在同一条 64B 缓存行），两个 CPU 核会不断互相作废对方缓存造成总线乒乓，多线程反而比单线程慢。工程解法是用 `alignas(64)` 把每线程独写字段错开到不同缓存行。',
    },
  ],
  '0.4': [
    {
      index: 1,
      tag: 'Exit 137 破案（单选）',
      kind: 'choice',
      question:
        '在 Linux 容器里加载大模型权重时，程序突然无任何 Python Traceback 直接退出并打印 `Killed`（退出码 `137`）。最可能的原因与第一条取证命令是？',
      options: [
        { key: 'A', text: 'GPU 温度过高，用 `ls -la` 查看' },
        { key: 'B', text: '主机内存或容器内存配额耗尽，被 Linux 内核 OOM Killer 发送 `SIGKILL (9)` 强杀（128+9=137）；第一时间用 `dmesg -T | grep -i oom` 取证' },
        { key: 'C', text: 'Python 语法缩进错误，用 `free -h` 修复' },
        { key: 'D', text: '磁盘读速太快导致溢出，用 `tmux ls` 查看' },
      ],
      correctKey: 'B',
      answer:
        '选 B。GPU 显存不足会抛清晰的 PyTorch `CUDA OutOfMemoryError`；静默 `Killed` / Exit 137 几乎都是 Linux Host/容器内存 OOM Killer 所致。',
    },
    {
      index: 2,
      tag: '容器 CFS 限流（单选）',
      kind: 'choice',
      question:
        '在 128 核宿主机上运行的 4 核 Docker 容器中，推理服务每隔 100 ms 就规律性卡顿。检查 `/sys/fs/cgroup/cpu.stat` 发现 `nr_throttled` 持续飙升。根本原因与直接解法是？',
      options: [
        { key: 'A', text: '容器内程序误按宿主机 128 核狂开 OpenMP/Tokenizer 线程，瞬间花光 100 ms 周期的 4 核配额被内核硬冻结；显式设置 `export OMP_NUM_THREADS=4` 对齐真实配额' },
        { key: 'B', text: 'Linux 内核默认每 100 ms 强制重启一次 Docker 容器' },
        { key: 'C', text: '显卡驱动每 100 ms 自动清空一次 KV Cache' },
        { key: 'D', text: '把 `OMP_NUM_THREADS` 调大到 256 即可彻底解决' },
      ],
      correctKey: 'A',
      answer:
        '选 A。容器内线程数必须对齐 cgroup 真实 CPU 配额，避免线程爆炸触发 CFS 周期限流制造长尾毛刺！',
    },
    {
      index: 3,
      tag: 'Linux 服务器工作流（开放题）',
      kind: 'open',
      question:
        '你刚在云端租了一台 4 卡 Linux GPU 服务器准备跑 3 小时的模型压测实验，请写出从登录到防断线运行、锁定指定显卡、实时盯功耗显存的 4 条核心命令及各自作用。',
      answer:
        '① **`tmux new -s bench`**：开启持久化终端会话，防止本地电脑合盖或 SSH 闪断杀掉压测进程（`Ctrl+B` 再按 `D` 挂起，`tmux attach -t bench` 随时恢复）；② **`export CUDA_VISIBLE_DEVICES=0`（及 `export OMP_NUM_THREADS=4`）**：锁定只用 0 号卡并对齐 CPU 线程数，避免误占其他卡或触发容器限流；③ **`df -h && free -h && nvidia-smi topo -m`**：起跑前确认磁盘/内存余量与 GPU 拓扑；④ **`nvidia-smi dmon -s pucm -d 1`**：另开一个窗口每秒滚动监控功耗、温度、SM 算力与显存活跃度。',
    },
  ],
  '4.8': [
    {
      index: 1,
      tag: '算子融合带宽账（单选）',
      kind: 'choice',
      question:
        '对现代大模型 FFN 中的 `SwiGLU`（`F.silu(gate) * up`）手写 Triton 融合内核，相比 PyTorch 未融合拆开写，核心提速来源是？',
      options: [
        { key: 'A', text: '把 `sigmoid` 乘法从 Tensor Core 换成了 CPU 计算' },
        { key: 'B', text: '消除了中间张量反复写回/重读 HBM 的多趟访存，将 HBM 读写压到理论极限 3 趟（读 `gate` + 读 `up` + 写 `out`），同时减少多次小 Kernel 启动开销' },
        { key: 'C', text: '跳过了一半元素的计算' },
        { key: 'D', text: '自动把权重从 BF16 改成了 INT1' },
      ],
      correctKey: 'B',
      answer:
        '选 B。SwiGLU 属于极低算术强度的逐元素 Memory-Bound 算子，融合把 7–8 趟 HBM 搬运压至物理极限 3 趟，往往带来 2× 左右的真实端到端加速！',
    },
    {
      index: 2,
      tag: '跨芯片调度差异（单选）',
      kind: 'choice',
      question:
        '将同一个 Fused LayerNorm / SwiGLU 算子从 NVIDIA GPU（Triton）迁移到华为昇腾 NPU（Ascend C 达芬奇架构）时，下面哪项是昇腾侧最核心的调度与存储约束？',
      options: [
        { key: 'A', text: '昇腾没有片上缓存，所有计算都直接原地改写 HBM' },
        { key: 'B', text: '需按约 256 KB 的 Unified Buffer (UB) 容量与 32B 对齐显式切分 Tiling，并用 `TQue<BUFFER_NUM=2>` 双缓冲把 `CopyIn(MTE2) → Compute(Vector) → CopyOut(MTE3)` 做成三级流水隐藏访存延迟' },
        { key: 'C', text: '昇腾靠每核 64 个 SIMT Warp 隐式硬件切换隐藏全部访存延迟，不需要双缓冲' },
        { key: 'D', text: '昇腾 Vector 核不支持 FP32 累加归约' },
      ],
      correctKey: 'B',
      answer:
        '选 B。理解“GPU SIMT 隐式切换 vs 昇腾 Cube/Vector/MTE 显式三级流水 + UB 双缓冲”是跨芯片算子工程的核心分水岭！',
    },
    {
      index: 3,
      tag: '手写算子验收（开放题）',
      kind: 'open',
      question:
        '你刚在 H100（HBM3 带宽 3350 GB/s）上用 Triton 写完一个 Fused LayerNorm，处理 `[4096, 4096]` BF16 张量（约 33.55 MB）。实测单次耗时 `0.026 ms`。请算出它的有效显存带宽与 MBU，并说出如果实测耗时是 `0.090 ms`（MBU 仅 ~22%），你会从哪 3 个角度排查和调优？',
      answer:
        '① **带宽核算**：Fused LayerNorm 理想主流量为 1 读 + 1 写 = `2 × 33.55 MB ≈ 67.11 MB`。耗时 `0.026 ms` 时有效带宽 = `0.06711 GB ÷ 0.000026 s ≈ 2581 GB/s`，MBU = `2581 ÷ 3350 ≈ 77.0%`（优秀水平！）。② **若 MBU 跌至 22% 的 3 大排查方向**：第一，查是否因 `BLOCK_N` 过大或未做 `@triton.autotune` 导致单 SM 寄存器/SMEM 爆表、Occupancy 跌穿底线或发生 Register Spill；第二，查输入张量最后一维是否非连续（`stride(-1) != 1`）破坏了 32B 合并访存；第三，查是否存在 Python 动态 Shape 触发的重复 JIT 编译或未接入 CUDA Graph 导致的微秒级 Launch 气泡。',
    },
  ],
  '8.8': [
    {
      index: 1,
      tag: 'ncu 瓶颈铁证（单选）',
      kind: 'choice',
      question:
        '用 Nsight Compute (`ncu`) 剖析开源小模型 Decode 阶段最耗时的线性层算子，看到 `SOL Memory = 86%`、`SOL Compute (SM) = 6%`，且 Warp Stall 榜首是 `Long Scoreboard`。这铁证该算子属于什么瓶颈？',
      options: [
        { key: 'A', text: 'Compute-Bound（算力受限），应改写汇编提升 Tensor Core 频率' },
        { key: 'B', text: 'Memory-Bound（显存带宽受限），优化应聚焦量化减字节、算子融合或增大 Batch 提高算术强度' },
        { key: 'C', text: 'CPU Tokenizer 瓶颈，应换更快的正则表达式库' },
        { key: 'D', text: '磁盘 NVMe 读写太慢' },
      ],
      correctKey: 'B',
      answer:
        '选 B。`SOL Memory` 接近饱和、算力闲置且 Warp 大量停在 `Long Scoreboard` 等显存数据回来，是教科书级的 Memory-Bound 铁证！',
    },
    {
      index: 2,
      tag: '跨平台指标翻译（单选）',
      kind: 'choice',
      question:
        '在华为昇腾 NPU 上用 `msProf` + MindStudio Insight 排查推理慢时，发现某算子 `mte2_ratio` 高达 `0.85` 而 `mac_ratio` 仅 `0.12`，同时 Timeline 上出现频繁的 `H2D/D2H` 拷贝与 AI Core 空窗。这分别对应哪两个问题？',
      options: [
        { key: 'A', text: '前者对应 Cube 算力打满，后者对应网络丢包' },
        { key: 'B', text: '前者对应昇腾版 Memory-Bound（HBM→UB 搬运主导），后者对应算子未支持触发了 `CPU Fallback` 拷贝回退' },
        { key: 'C', text: '说明昇腾 NPU 硬件已经损坏必须换卡' },
        { key: 'D', text: '说明 Batch 设置得太大了' },
      ],
      correctKey: 'B',
      answer:
        '选 B。`mte2_ratio` 对应片外到片上搬运占比，`H2D/D2H` 伴随 AI Core 断层正是 `Operator Fallback` 回退 CPU 的经典特征！',
    },
    {
      index: 3,
      tag: '端到端 Profiling 闭环（开放题）',
      kind: 'open',
      question:
        '假设面试官给你一台装有开源小模型（如 `Qwen2.5-1.5B`）的 GPU 机器，说“这台机器跑推理比纸面预期慢了 3 倍，请你现场排查”。请写出你的 **4 步标准化 Profiling 破案闭环**（包含每步用的工具、看什么指标、以及如何验证修复有效）。',
      answer:
        '① **先算纸面锚点**：用权重体积 ÷ 有效带宽算出 Batch=1 理论极限速度，确认差距确实存在（排除误把理论天花板算高）；② **宏观抓 Trace（PyTorch Profiler / `nsys`）**：严格跳过 Warmup 录制 2–3 个稳态步，拖入 Perfetto/Nsight 看 GPU 轨道有无白色空隙（若有，再配合 `py-spy` 和 `set_sync_debug_mode` 揪出 `.item()` 同步或 Host CPU 瓶颈，并上 CUDA Graph）；若多卡则检查 `NCCL`/`HCCL` 通信条是否串行裸露；③ **微架构点射（`ncu` / `msProf`）**：若 GPU 轨道密实无空隙，则看算子 Top-5 并单核抓 `SOL Memory%` vs `SOL Compute%`（或昇腾 `mte2_ratio` / `mac_ratio`），区分 Memory-Bound 未融合小算子 vs 算力受限，对应实施 Triton/原生融合或量化；④ **同口径 Before/After 复测**：保持相同 Prompt/Batch/Warmup 重抓 Trace，用单步 ms、有效带宽 GB/s 与 GPU Active% 对比表坐实收益！',
    },
  ],
};
