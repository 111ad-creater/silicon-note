export const module4 = {
  id: 'module-4',
  number: '04',
  title: '模块四：软件栈、驱动与 AI 编译器',
  perspectiveTag: '软硬桥梁视角',
  shortDesc: '打通软件到硬件的“翻译官”黑盒：看懂 PyTorch 代码如何穿过编译器、算子库与驱动，最终变成芯片里的电信号。',
  accent: 'emerald',
  lessons: [
    {
      id: '4.1',
      title: '4.1 AI 软件栈全貌（PyTorch 到硬件指令）',
      isCore: false,
      tier: 'fundamental',
      readTime: '11 分钟',
      tags: ['PyTorch', 'PTX', 'SASS', 'cuBLAS'],
      goal: '追踪一行 `y = x @ W` 如何穿过 Python/ATen Dispatcher、图编译器、cuBLASLt、CUDA Driver 与 PTX 虚拟指令，最终落为 GPU 原生 SASS 机器码。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'ATen Dispatcher',
              brief: 'PyTorch 底层 C++ 核心张量库与动态分发器：按张量所在设备（CPU/CUDA/NPU）、数据类型（BF16/FP8）与 Autograd 状态，将 Python 操作路由至对应后端算子。',
              refLessonId: '4.4',
            },
            {
              term: 'cuBLAS / cuBLASLt',
              brief: 'NVIDIA 汇编级手调线性代数库；`cuBLASLt` 支持混合精度 FP8/INT8 与 Epilogue 融合（如 `GEMM + Bias + GeLU`），内置数千种分块启发式算法。',
              refLessonId: '4.5',
            },
            {
              term: 'PTX (Parallel Thread Execution)',
              brief: 'NVIDIA 跨代兼容的虚拟中间汇编指令集（Virtual ISA），类似 GPU 世界的 LLVM IR；在程序首次加载时由驱动内置编译器（`ptxas`）JIT 降级为真实机器码。',
              refLessonId: '1.2',
            },
            {
              term: 'SASS (Streaming Assembler)',
              brief: '绑定具体芯片微架构（如 `sm_90a` Hopper / `sm_100a` Blackwell）的真实二进制机器指令，直接控制寄存器读写、流水线 Stall 计分板与 Tensor Core 发射。',
              refLessonId: '9.1',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '你在 PyTorch 里写下一行极其优雅的 `y = x @ W`，就像总设计师在图纸上签下一句“在这里建一座摩天大楼”。这行 Python 代码根本无法直接驱使晶体管翻转，它必须穿过一条长达 5 层的**全链路降级（Lowering）流水线**：**Python 前端 → C++ ATen Dispatcher（算子分发）→ 图编译优化层（TorchInductor / XLA / MLIR）→ 厂商手调算子与通信库（cuBLASLt / cuDNN / NCCL）→ CUDA Runtime/Driver 与虚拟指令 PTX → 架构绑定原生机器码 SASS**。你感觉模型跑得慢，80% 的时间根本不是硬件不够快，而是这 5 层翻译官中间出了阻塞或用了低效施工方案！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '第 1 层 · Python 前端与 C++ ATen Dispatcher：',
              body: 'Python 调用 `torch.matmul(x, W)` 后，通过 `pybind11` / CPython C-API 瞬间切入 C++ 层的 **ATen Dispatcher**。Dispatcher 读取输入张量的 Dispatch Key（如 `CUDA` + `AutogradCUDA`），记录反向传播所需的计算图节点后，再把矩阵维度 `(M, N, K)`、步长（Stride）与精度路由给底层矩阵乘接口。每次 Python Eager 派发大约耗费 **5~15 μs** CPU 时间——对大 GEMM 无关痛痒，但对小 Batch Decode 的几百个碎算子就是致命气泡！',
            },
            {
              lead: '第 2 层 · 编译器与中间表示层（TorchInductor / XLA / MLIR）：',
              body: '跳过逐行解释的 Eager Mode，把整段前向/反向逻辑抓取成静态计算图（FX Graph / HLO），跨算子执行 **Operator Fusion（算子融合）**、**Dead Code Elimination（死代码消除）** 与 **Memory Planning（显存原地复用）**，再生成融合后的 Triton / CUDA 源码。',
            },
            {
              lead: '第 3 层 · 厂商预制金牌施工队（cuBLASLt / cuDNN / FlashAttention / NCCL）：',
              body: '对于占 90% FLOPs 的核心 GEMM 和 Attention，通用编译器仍难打赢厂商专家。`cuBLASLt` 会按 `(M, N, K)` 形状、数据排布（Row/Col Major）与 SM 架构，从启发式数据库里挑出最优的 Tile 大小与流水线级数（甚至支持 `matmul` 运行前自动跑微型 Benchmark 搜索最快 Kernel）。',
            },
            {
              lead: '第 4–5 层 · CUDA Runtime/Driver、Fatbinary 与 PTX → SASS 编译链路：',
              body: 'CUDA Runtime（`libcudart`）把 Kernel 启动请求打包进 GPU Command Buffer（Pushbuffer），经由用户态驱动 `libcuda.so` 和内核驱动 `nvidia.ko` 经 PCIe Doorbell 寄存器唤醒硬件调度器（GigaThread Engine）。编译产物（**Fatbinary**）里通常同时塞入当前架构的 **SASS** 二进制和一份 **PTX** 虚拟汇编：若在匹配代际卡上直接零延迟运行 SASS；若换到未来全新代际 GPU，驱动会用内置 JIT 编译器把 PTX 实时翻译成新架构 SASS（这就是为什么老程序首次跑在新显卡上启动特别慢，且会缓存到 `~/.nv/ComputeCache`）。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '全栈性能瓶颈分层归因决策卡',
          problem: '同一段 PyTorch 模型代码，在某款新芯片或新版本环境上比预期慢了 40%，如何快速锁定是框架层、编译层、算子库还是驱动/指令层出了问题？',
          why: '跨层排障最怕盲人摸象——把 Python 派发慢当成算子库慢去重写 CUDA，或者把驱动 JIT 编译卡顿误判为显卡硬件故障。',
          fix: '按自顶向下 3 步切分定位：① **看 GPU 利用率与 Timeline 缝隙**：缝隙极大且 CPU 单核满载 → 查第 1 层（Python/ATen Dispatch，开 `torch.compile` 或 CUDA Graph）；② **看单个 GEMM/Attention 的 SOL% / MFU**：GPU 排满但算力只有理论 40% → 查第 3 层（cuBLASLt/FlashAttention 版本、张量对齐或错误回退到了老算子）；③ **看首次冷启动与底层指令**：查第 4–5 层（驱动版本、`ptxas` 寄存器溢写、或是否错编译成了旧架构 `sm_80` 丢失 Hopper `wgmma` 指令）。',
          tradeoffs: '直接下潜修改底层 SASS 或手写 PTX 虽可榨干最后 5% 性能，但完全丧失跨代可移植性；绝大多数业务应优先在编译层与算子库层解决 90% 的差距。',
          whenToUse: '升级 CUDA/PyTorch 版本后出现性能回退、或迁移新代际 GPU（如 A100 → H100/B200）未获得预期加速比时。',
          whenNotToUse: '还未通过纸面算账（3.5 课）确认当前性能是否已逼近物理 Roofline 上限时。',
        },
        {
          type: 'code',
          title: '亲眼看到软件栈底层：查看 PyTorch 算子分发与反汇编 GPU PTX / SASS 指令',
          filename: 'inspect_stack.sh',
          language: 'bash',
          defaultExpanded: true,
          code: `# 1. 在 Python 中追踪一行 x @ W 的 ATen 分发路径与真实落地的 CUDA Kernel 名
python3 -c '
import torch
x = torch.randn(1024, 4096, device="cuda", dtype=torch.bfloat16)
w = torch.randn(4096, 4096, device="cuda", dtype=torch.bfloat16)
with torch.profiler.profile(activities=[torch.profiler.ProfilerActivity.CUDA]) as prof:
    y = x @ w
    torch.cuda.synchronize()
print(prof.key_averages().table(sort_by="cuda_time_total", row_limit=5))
'
# 输出中将看到：nvjet_... / sm90_xmma_gemm_bf16... (cuBLASLt 为当前形状挑出的最优 SASS 内核！)

# 2. 编译单个 CUDA 源文件并分别查看虚拟汇编 PTX 与真实机器码 SASS
nvcc -arch=sm_90a -O3 -ptx kernel.cu -o kernel.ptx         # 导出可读 PTX（看 wgmma / ld.global）
nvcc -arch=sm_90a -O3 -cubin kernel.cu -o kernel.cubin
cuobjdump --dump-sass kernel.cubin | head -n 40            # 反汇编真实 SASS（看 HMMA/GMMA/LDG/STG）
# 关键检查：nvcc 编译时加上 --ptxas-options=-v 可直接打印每个线程用了多少寄存器、有无 Local Memory Spill！`,
        },
        {
          type: 'table',
          title: '核心对比表 · AI 软件栈五层解剖与观测武器',
          headers: ['软件栈层级', '核心组件', '典型性能开销 / 关注点', '工程排查武器'],
          rows: [
            ['1. 应用与框架前端', 'PyTorch / JAX / vLLM / SGLang', 'Python GIL 与逐算子派发延迟（~5–15 μs）', '`py-spy`、PyTorch Profiler'],
            ['2. 图编译与 IR 优化', '`torch.compile` / XLA / MLIR', 'Graph Break、动态形状重编译、算子融合率', '`TORCH_LOGS=graph_breaks`'],
            ['3. 底层算子与通信库', 'cuBLASLt / FlashAttention / NCCL', 'Tile 启发式选型、张量 16B 对齐、多卡 BusBW', '`ncu`、NCCL Tests'],
            ['4. Runtime 与驱动层', 'CUDA Runtime / `libcuda` / `nvidia.ko`', 'Kernel Launch 队列深度、隐式同步、CUDA Graph', 'Nsight Systems (`nsys`)'],
            ['5. 虚拟与原生指令层', 'PTX (Virtual ISA) → SASS (Machine Code)', '架构目标对齐（`sm_80` vs `sm_90a`）、寄存器溢写', '`cuobjdump`、`ptxas -v`'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角',
          content:
            '很多时候行业里吐槽“某款芯片纸面 TFLOPS 已经追上主流旗舰，但实际跑大模型慢一半”，80% 的差距不在硅片晶体管，而出在中间的**“编译器 + 底层算子/通信库（cuBLASLt / cuDNN / NCCL）+ PTX / SASS 指令降级链路”**上——硬件肌肉极壮，但翻译官没把分块、双缓冲与指令发射编排好，导致核心单元大量空转！\n核心工程表达：AI 软件栈打通是从框架计算图经由图编译与 cuBLAS / cuDNN / NCCL 算子通信库，最终通过 PTX / SASS 虚拟与原生机器指令驱动硬件的全链路降级（Lowering）。',
        },
        {
          type: 'quiz',
          question: '思考题：为什么英伟达不直接让编译器只生成真实机器码 SASS，而是要在 Fatbinary 里保留一层虚拟指令 PTX？',
          answer:
            '为了保证跨代际的**向前兼容（Forward Compatibility）**。每一代新 GPU 架构（Ampere → Hopper → Blackwell）的真实机器码 SASS 编码和指令集都会大改。只要程序打包了 PTX，哪怕 5 年后发布全新架构 GPU，新版驱动就能在首次加载时通过内置 JIT 编译器把旧 PTX 实时翻译成新显卡的原生 SASS，确保十年前编译的二进制无需源码重编也能无缝运行。',
        },
      ],
    },
    {
      id: '4.2',
      title: '4.2 GPU 编程模型直觉（CUDA / Triton）',
      isCore: false,
      tier: 'established',
      readTime: '12 分钟',
      tags: ['CUDA', 'Triton', 'Grid/Block', '合并访存'],
      goal: '吃透 SIMT 线程层级（Grid/Block/Warp/Thread）、合并访存与 Bank Conflict 物理规律，掌握 OpenAI Triton 块级（Tile-Level）编程的降维打击。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'SIMT & Warp (32 Threads)',
              brief: '单指令多线程（Single Instruction, Multiple Threads）：硬件以 32 个相邻线程编为一个 **Warp** 同步取指执行；若 Warp 内出现 `if/else` 分支分化（Warp Divergence），硬件被迫串行屏蔽执行两路。',
              refLessonId: '1.2',
            },
            {
              term: 'Memory Coalescing (合并访存)',
              brief: '同一 Warp 的 32 个线程访问连续对齐的显存地址时，硬件能把 32 次请求合并为极少数 32B/128B 缓存行事务（Transaction），是跑满 HBM 带宽的绝对前提。',
              refLessonId: '2.1',
            },
            {
              term: 'Bank Conflict (存储体冲突)',
              brief: '片上 Shared Memory 按 4 Bytes 轮流切分为 32 个独立 Bank；若同一 Warp 内多个线程同时访问同一 Bank 的不同地址，访问被迫串行化排队，片上带宽瞬间暴跌。',
              refLessonId: '2.1',
            },
            {
              term: 'Tile-Level DSL (Triton / TileLang)',
              brief: '面向“数据块（Tile/Block）”而非单个线程的高级 GPU 编程语言：程序员只写块加载、块计算与块写回，编译器自动搞定合并访存、Shared Memory 排布与向量化。',
              refLessonId: '9.1',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '如果把整张 GPU 想象成一片需要翻耕的巨型农田，**CUDA 编程模型**就是给数十万并发工人划分任务的三级行政编制：整片农田叫 **Grid（网格）**，被切成成千上万块独立正方形地块叫 **Thread Block / CTA（线程块）**，每块田里干活的工人叫 **Thread（线程）**。手写高性能 CUDA C++ 极其烧脑，因为你必须像微操大师一样管好每一个工人怎么迈步、怎么凑齐 32 人方阵（Warp）同步读连续地址、怎么错开共享书桌（Shared Memory）避免打架。而 OpenAI 推出的 **Triton** 直接实现降维打击：把编程粒度从“单线程标量”抬升到“整块张量（Tile/Block）”，让你用几十行类 Python 代码，把内存合并、Swizzle 避冲突和循环流水线全甩给 LLVM/Triton 编译器自动搞定！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '软件编制到物理硬件的精确绑定：',
              body: '① 一个 **Grid** 对应整个 GPU 上的一次 Kernel 启动；② 每个 **Thread Block (CTA)** 会被硬件调度器完整派发到**某一个 SM** 上运行，直到结束绝不迁移——因此同一 Block 内的线程才能共享该 SM 的高速 **Shared Memory（书桌）** 并通过 `__syncthreads()` 快速沟通；③ Block 内每 32 个连续编号的线程组成一个 **Warp**，是硬件真实执行调度与掩蔽的最小原子单位。',
            },
            {
              lead: 'CUDA 性能的三大生死红线（Coalescing / Bank Conflict / Occupancy）：',
              body: '① **合并访存（Memory Coalescing）**：GPU 读 HBM 按 32B Sector / 128B Cache Line 整块搬，若 Warp 内 32 线程读连续 `float32`（`32×4=128B`），只需 1 次缓存行请求；若跨步跳跃读取（Strided Access），带宽利用率瞬间跌到 `1/32`！② **Shared Memory Bank Conflict**：32 个 Bank 错位交叉，做矩阵转置时若步长是 32 的倍数，32 个线程全撞进 Bank 0，速度慢 32 倍（经典解法：Padding +1 或 Swizzle 异或重排）。③ **Occupancy（驻留率）**：单个 SM 的寄存器（64K×32b）和 Shared Memory 总量固定，若单个线程吃太多寄存器，SM 能同时驻留的 Warp 数太少，就盖不住 HBM 几百周期的访存延迟！',
            },
            {
              lead: 'OpenAI Triton 的块级抽象哲学（Single-Program, Multiple-Data on Blocks）：',
              body: '在 Triton 中，你写的一个 `@triton.jit` 函数实例（Program）不再对应 1 个 Thread，而是直接对应**整个 Thread Block**！通过 `pid = tl.program_id(0)` 拿到自己的块号，算出一整段连续偏移向量 `offsets = pid * BLOCK_SIZE + tl.arange(0, BLOCK_SIZE)`，用 `tl.load(ptr + offsets, mask=offsets < N)` 整块吞进片上，算完 `tl.store` 写回。Triton 编译器在底层自动把这段块级 IR 拆成最优 Warp 级向量化 `LDG.E.128` 合并指令与无冲突 Shared Memory 排布！',
            },
            {
              lead: '从 Triton 到 TileLang / CuTe 的现代算子光谱：',
              body: 'Triton 写 Elementwise / RMSNorm / RoPE / Softmax / Fused Cross-Entropy 极其顺手（1 天就能拿到手写 CUDA **90%~98%** 的性能），但在 Hopper/Blackwell 极限 FP8 GEMM 与深度 Warp 特化上（9.1 课），因其隐藏了细粒度异步管道控制，往往仍落后手调 CUTLASS/CuTe 10%~20%——此时 **TileLang / Gluon / CUTLASS** 接棒填补最后的微架构压榨空间。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '自定义 GPU 算子开发路径选型决策卡',
          problem: '模型里出现了一个非标准融合算子（如自定义 Fused RMSNorm+Quantize 或 MoE 路由核），应该用 `torch.compile`、OpenAI Triton 还是手写 CUDA C++？',
          why: '手写并调优一个生产级 CUDA C++ Kernel（含多架构适配、边界保护与双缓冲）动辄需要数周，而错误选型会导致研发人月严重透支或性能不达标。',
          fix: '按三阶梯递进：**① 先试 `torch.compile`**（零代码成本，覆盖 70% 常规 Elementwise 融合）；**② 编不出最优核或涉及复杂归约/分块**（如 Online Softmax、Fused RMSNorm、PagedAttention 变体）→ 首选 **OpenAI Triton**（50 行 Python 拿 90%+ 物理带宽）；**③ 仅针对占总耗时 >20% 的最核心矩阵乘/底层通信核**，才投入 **CUDA C++ / CUTLASS / CuTe** 压榨最后 10%~15%。',
          tradeoffs: 'Triton 虽开发极快且具备跨 AMD ROCm / 昇腾 Ascend 迁移潜力，但首次运行存在 JIT 编译耗时，且对极复杂不规则稀疏控制流（如精细 Warp-level 异步协作）表达受限。',
          whenToUse: '当 Profiler 确认某组非 GEMM 小算子吃掉 >10% GPU 时间，或需要在单 Kernel 内同时完成访存融合与动态量化时。',
          whenNotToUse: 'PyTorch 原生 `F.scaled_dot_product_attention` 或 `cuBLASLt` 已经高度优化的标准核心算子——切忌重复造更慢的轮子。',
        },
        {
          type: 'code',
          title: '实战代码：30 行 OpenAI Triton 写完一个自带合并访存的融合 Fused RMSNorm 内核',
          filename: 'triton_rmsnorm.py',
          language: 'python',
          defaultExpanded: true,
          code: `import torch, triton
import triton.language as tl

@triton.jit
def fused_rmsnorm_kernel(X_ptr, W_ptr, Y_ptr, stride_row, N, eps, BLOCK_SIZE: tl.constexpr):
    # 每个 Program (相当于一个 CUDA Block) 完整承包 1 行 Token 的归一化！
    row_idx = tl.program_id(0)
    cols = tl.arange(0, BLOCK_SIZE)                # 连续列偏移 -> 编译器自动生成合并访存 LDG.128!
    mask = cols < N

    # 1. 仅从 HBM 读 1 次 X 和 W 到片上寄存器/SRAM（对比未融合版省掉多趟 HBM 往返）
    x = tl.load(X_ptr + row_idx * stride_row + cols, mask=mask, other=0.0).to(tl.float32)
    w = tl.load(W_ptr + cols, mask=mask, other=0.0).to(tl.float32)

    # 2. 片上高速完成平方均值归约 + rsqrt + 缩放（全程零 HBM 中间落盘！）
    mean_sq = tl.sum(x * x, axis=0) / N
    rstd = tl.rsqrt(mean_sq + eps)
    y = (x * rstd) * w

    # 3. 仅写回 HBM 1 次最终结果
    tl.store(Y_ptr + row_idx * stride_row + cols, y.to(tl.bfloat16), mask=mask)

def triton_rmsnorm(x: torch.Tensor, weight: torch.Tensor, eps=1e-6):
    M, N = x.shape
    y = torch.empty_like(x)
    BLOCK_SIZE = triton.next_power_of_2(N)         # 如 N=4096 -> 单块全吞下，零分趟读写
    fused_rmsnorm_kernel[(M,)](x, weight, y, x.stride(0), N, eps, BLOCK_SIZE=BLOCK_SIZE)
    return y`,
        },
        {
          type: 'table',
          title: '核心对比表 · CUDA C++ vs OpenAI Triton vs TileLang/CuTe',
          headers: ['对比维度', 'CUDA C++ (原生)', 'OpenAI Triton', 'TileLang / CuTe DSL'],
          rows: [
            ['编程抽象粒度', '单 Thread 标量级（手管索引与同步）', '整 Block / Tile 块级（屏蔽线程细节）', '显式 Tile + 流水线/SharedMem 精细控制'],
            ['合并访存与 Bank 冲突', '全靠程序员手工算偏移与 Swizzle', '编译器自动分析并向量化避冲突', '提供代数布局（CuTe Layout）半自动保证'],
            ['开发速度与门槛', '极慢（C++ 模板复杂、易出并发 Bug）', '极快（类 Python，数十行即上线）', '中等（需懂硬件流水线但比裸 CUDA 清爽）'],
            ['硬件性能上限', '100%（终极手写极限，如 FA3/cuBLAS）', '85% ~ 98%（访存融合核近乎满带宽）', '95% ~ 100%（可直控 TMA/WGMMA/TMEM）'],
            ['跨芯片移植潜力', '强绑定 NVIDIA GPU', '支持 NVIDIA / AMD / 国产 NPU 后端', 'TileLang 原生瞄准多后端 GPU/NPU'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角',
          content:
            '对于 AI 芯片性能分析与系统研发工程师来说，不必一上来就去背几千行手写 CUDA 汇编，但必须把 **Grid / Block / Warp / Thread** 的硬件映射、**Memory Coalescing（合并访存）** 与 **Bank Conflict** 刻进肌肉记忆；实战中用 **Tile-level DSL (Triton / TileLang)** 半小时就能写出逼近 90%+ HBM 带宽的定制融合算子，快速验证 Roofline 优化猜想！\n核心工程表达：CUDA 以 Grid / Block / Warp / Thread 管理细粒度 SIMT 并行映射，而 Tile-level DSL (Triton / TileLang) 将抽象抬升至片上 Block/Tile 粒度并自动编排合并访存与向量化。',
        },
        {
          type: 'quiz',
          question:
            '思考题：在 GPU 编程中，为什么强调“合并访存（Memory Coalescing）”——即同一个 Warp 里的 32 个线程最好去读显存里连续相邻的地址？',
          answer:
            'GPU 从 HBM / L2 读取数据不是按 1 字节零散取货，而是按固定粒度的缓存扇区/缓存行（32B Sector / 128B Cache Line）整块搬运。如果 Warp 内 32 个线程读取连续地址（如 `32 × 4B = 128B`），**1 次**缓存行事务就能喂饱全部 32 个线程，有效带宽利用率 100%；如果线程东跳西跳跨步读取，硬件被迫发起多达 **32 次**独立搬运且丢弃大部分伴随数据，有效 HBM 带宽瞬间暴跌几倍到几十倍。',
        },
      ],
    },
    {
      id: '4.3',
      title: '4.3 算子融合（Operator Fusion）与图优化',
      isCore: false,
      tier: 'fundamental',
      readTime: '11 分钟',
      tags: ['算子融合', 'Memory-Bound', 'torch.compile', 'Kernel Launch'],
      goal: '吃透垂直融合、水平融合与 GEMM Epilogue 融合如何砍掉 60%~80% 的 HBM 往返读写与发射气泡，并警惕 Register Spilling 过融陷阱。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Vertical Fusion (垂直融合)',
              brief: '把串行上下游算子（如 `Residual Add → RMSNorm → FP8 Quantize`）合并进单个 Kernel，中间张量全程留在片上寄存器/SRAM，彻底省去中间写回与重读 HBM。',
              refLessonId: '2.1',
            },
            {
              term: 'Horizontal Fusion (水平融合)',
              brief: '把输入相同、彼此独立的平行算子合并成单个大算子（如把 `Q/K/V` 三个投影矩阵拼成一次大 `QKV GEMM`，或将 SwiGLU 的 `Gate` 和 `Up` 合并），提升并行度与算术强度。',
              refLessonId: '3.4',
            },
            {
              term: 'Epilogue Fusion (尾声融合)',
              brief: '把紧跟在矩阵乘（GEMM）后面的 `+ Bias`、`SiLU/GeLU` 或量化缩放直接塞进 GEMM 累加器写回 HBM 前的寄存器收尾阶段，几乎实现**零额外带宽开销**。',
              refLessonId: '4.1',
            },
            {
              term: 'Register Spilling (寄存器溢写)',
              brief: '算子融合过度导致单线程活跃变量超过硬件上限（每线程最多 255 个 32-bit 寄存器），编译器被迫把变量临时吐回慢速本地显存（Local Memory / HBM），性能断崖崩盘。',
              refLessonId: '4.2',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '想象你要做一道“洗菜 → 切菜 → 焯水 → 炒菜”的硬菜。如果不做**算子融合（Operator Fusion）**，厨师每干完一小步就必须端着盆跑回楼下百米外的冷库（**HBM 显存**）把半成品存进去，再跑下楼汇报老板（**CPU Kernel Launch**），等老板再发下一个指令才又去冷库搬回来切菜——真正动刀的时间不到 5%，95% 全耗在来回跑腿上！**算子融合**就是让厨师一次性把食材搬到灶台（**片上寄存器 / Shared Memory SRAM**），一气呵成洗完立刻切、切完直接下锅，只把最终炒好的成菜送回冷库一次！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '融合的第一重红利：把 Memory-Bound 访存量砍掉 60%~80%：',
              body: '以 Transformer 每层必跑的 `Residual Add + RMSNorm + FP8 Quantize` 为例：未融合时要发射 3 个独立 Kernel，中间张量每次都要写回 HBM 再被下一个 Kernel 读出来——总共产生 **6 趟完整张量 HBM 读写**（读 A、读 B、写 C → 读 C、写 D → 读 D、写 E）；融合为 1 个 Kernel 后，只需读初始输入、全程在高速寄存器完成计算并只写最终结果，直接压缩到 **2~3 趟 HBM 读写**，实测延迟直接腰斩甚至提速 **3×**！',
            },
            {
              lead: '融合的第二重红利：消灭 CPU Kernel Launch Overhead（发射气泡）：',
              body: 'CPU 通过驱动向 GPU 发射一个 Kernel 的固有调度延迟约为 **3~10 μs**。在小 Batch（如 Batch=1~4）推理时，一个 `SiLU` 或 `Add` 在 GPU 上真正计算的时间可能只有 **1.5 μs**，发射比干活还慢 5 倍！把 5 个小算子融成 1 个 Kernel，CPU 派发次数直接削减 80%，大幅填平 GPU 时间轴上的空转缝隙。',
            },
            {
              lead: '工业界三大融合黄金模式（Vertical / Horizontal / Epilogue）：',
              body: '① **垂直融合**：所有连续 Elementwise 与行归约（`Add + RMSNorm`、`RoPE + KV Cache Copy`、`SwiGLU`）；② **水平融合**：把共享同一输入的独立投影拼宽（`W_q / W_k / W_v` 拼成 `W_qkv`，`W_gate / W_up` 拼成 `W_gate_up`），用 1 次大 GEMM 取代 3 次小 GEMM，不仅减少 2 次激活读取，还显著拉高 SM 占用率与 Tensor Core 效率；③ **GEMM Epilogue 融合**：利用 `cuBLASLt` / `CUTLASS` 在矩阵乘结果还在寄存器里热乎的时候顺手做完 `+ Bias + GeLU + FP8 Scale`，完全省掉独立激活算子的全部显存流量！',
            },
            {
              lead: '融合不是越猛越好：Register Spilling 与依赖边界：',
              body: '不能无脑把整个网络融成一个巨无霸 Kernel：一是因为片上寄存器和 Shared Memory 容量有限，一旦融合过多分支导致 **Register Spilling（寄存器溢写到 Local Memory/HBM）** 或把 SM Occupancy 压到过低，性能反而比不融合慢好几倍；二是因为两个大型矩阵乘（GEMM → GEMM）之间存在全行/全列数据依赖，必须靠极其精巧的分块在线重算（如 **FlashAttention**）才能突破片上 SRAM 容量限制完成融合。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '算子融合边界与 Register Spilling 排雷决策卡',
          problem: '想通过手工 Triton/CUDA 融合或激进编译选项把多个算子揉在一起，怎么判断该融合到什么粒度，防止越融越慢？',
          why: '融合收益来自削减 HBM 流量与发射次数，但代价是拉高单线程寄存器与 Shared Memory 占用——一旦触发 Register Spill 或跨 Block 全局同步，带宽优势会瞬间归零。',
          fix: '牢记“三融一不融”原则：**必融**：`Add+Norm`、`SwiGLU`、`RoPE+KV写入`、`GEMM+Bias+Act/Quant` Epilogue、`QKV` 水平拼宽；**谨慎/不盲融**：跨越全局 AllReduce 通信边界的算子、或需要超过 SM 一半 Shared Memory 的大状态算子。编译后务必检查 `ptxas -v` 的 `spill stores / spill loads` 必须为 `0`！',
          tradeoffs: '水平拼宽（如 QKV 合并）在结合 Tensor Parallelism 切分时需注意按 Head 维交错排布权重，否则切卡后会出现维度错乱；手工融合核也会增加代码测试与维护成本。',
          whenToUse: 'Nsight Systems 时间轴出现大量 `< 15 μs` 的微秒级碎针 Kernel，或 PyTorch Profiler 显示 Elementwise/Norm 耗时占比超过 15% 时。',
          whenNotToUse: '融合后 `ncu` 显示 `Local Memory Spill > 0` 或 `Achieved Occupancy` 暴跌导致延迟无法隐藏，且端到端耗时反升时。',
        },
        {
          type: 'code',
          title: '纸面带宽算账：Residual Add + RMSNorm + Cast 未融合 vs 融合省下多少微秒？',
          filename: 'fusion_bandwidth_math.py',
          language: 'python',
          defaultExpanded: true,
          code: `# 场景：Batch=32, Seq=2048, Hidden=4096 (总元素数 268M), BF16 (2 Bytes/elem) 在 H100 (3.35 TB/s) 上
B, S, D = 32, 2048, 4096
tensor_gb = (B * S * D * 2) / 1e9   # 单个张量体积 ≈ 0.537 GB!
h100_eff_bw_gbs = 3350 * 0.85       # H100 实际可达流式带宽 ≈ 2847 GB/s
launch_us = 6.0                     # 每次独立 Kernel 启动开销 ≈ 6 us

# 1. 未融合：3 个独立 Kernel
#   Kernel 1 (Residual Add): 读 x + 读 res + 写 out1      = 3 * tensor_gb
#   Kernel 2 (RMSNorm):      读 out1 + 写 out2 (忽略小W)  = 2 * tensor_gb
#   Kernel 3 (Cast to FP8):  读 out2 (2B) + 写 fp8 (1B)  = 1.5 * tensor_gb
unfused_gb = (3 + 2 + 1.5) * tensor_gb
unfused_us = (unfused_gb / h100_eff_bw_gbs) * 1e6 + 3 * launch_us

# 2. 垂直融合为 1 个 Triton Kernel：
#   只读 x(2B) + 读 res(2B) + 写残差 out1(2B) + 写量化 fp8(1B) = 3.5 * tensor_gb
fused_gb = 3.5 * tensor_gb
fused_us = (fused_gb / h100_eff_bw_gbs) * 1e6 + 1 * launch_us

print(f"单张量体积 = {tensor_gb*1000:.1f} MB")
print(f"未融合: HBM 流量 = {unfused_gb:.2f} GB | 耗时 ≈ {unfused_us:.0f} us (3 Launches)")
print(f"融合后: HBM 流量 = {fused_gb:.2f} GB | 耗时 ≈ {fused_us:.0f} us (1 Launch) -> 提速 {unfused_us/fused_us:.2f}x!")`,
        },
        {
          type: 'table',
          title: '核心对比表 · 四种算子融合模式与物理收益对照',
          headers: ['融合模式', '典型大模型案例', 'HBM 流量与发射收益', '主要工程约束 / 风险'],
          rows: [
            ['未融合（Eager 逐个跑）', '独立 `Add` → `RMSNorm` → `Cast`', '6.5 趟张量流量 + 3 次 Launch', '严重受限 HBM 带宽，时间轴布满碎针'],
            ['垂直融合（Vertical）', 'Fused `Add + RMSNorm + Quant`', '流量锐减 **45%~67%** + 1 次 Launch', '警惕寄存器压力过大导致 **Register Spill**'],
            ['水平融合（Horizontal）', '`Q/K/V` 合并、`Gate/Up` 合并', '少读 1~2 遍输入激活 + 拉高 SM 利用率', '多卡 TP 切分时需确保权重切片对齐'],
            ['尾声融合（Epilogue）', '`cuBLASLt GEMM + Bias + GeLU`', '几乎 **100% 消灭**下游激活算子读写', '仅支持特定受限的逐元素尾声算子组合'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角',
          content:
            '打开 Nsight Systems (`nsys`) 时间轴排障时，如果你看到屏幕上密密麻麻排满了成千上万根极细的“小针”（几微秒的小 Kernel），且每根针之间还有明显的空白缝隙，这就是教科书级的**“缺乏 Operator Fusion（算子融合）+ Kernel Launch Overhead（内核发射开销）瓶颈”**。开启 `torch.compile`、换用 vLLM/FlashInfer 原生融合算子或手写 30 行 Triton 融合核，往往能瞬间榨出 **20%~40%** 的端到端提速！\n核心工程表达：Operator Fusion 将多次 HBM 中间张量读写收敛至单次寄存器/SRAM 生命周期内，同步削减 Kernel Launch Overhead 与带宽压力。',
        },
        {
          type: 'quiz',
          question:
            '思考题：为什么说算子融合对“激活函数、归一化、位置编码”这类算子的加速效果极其惊人，但对两个相邻的巨型矩阵乘法（GEMM → GEMM）却极难直接融合？',
          answer:
            '激活函数、残差加和行归一化都是逐元素或单行局部操作，输入元素算完即可就地留在寄存器里喂给下一步，完全不需要等整张矩阵算完，融合收益立竿见影；而两个巨型 GEMM 之间存在**全局归约数据依赖**（第二个 GEMM 的每一项输出都需要第一个 GEMM 完整的一行），受限于 SM 片上几百 KB 的 SRAM 容量装不下巨大的中间矩阵，必须依靠极其复杂的分块与在线重算算法（如 FlashAttention 的 Online Softmax 分块）才能实现融合。',
        },
      ],
    },
    {
      id: '4.4',
      title: '4.4 AI 编译器工作原理（torch.compile / XLA / MLIR）',
      isCore: false,
      tier: 'established',
      readTime: '12 分钟',
      tags: ['torch.compile', 'XLA', 'MLIR', 'Dynamic Shape'],
      goal: '拆解 TorchDynamo/AOTAutograd/TorchInductor、Google XLA 与 MLIR 多级方言的降级链路，掌握 CUDA Graph 图下沉与 Shape Bucketing 实战避坑。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'TorchDynamo / TorchInductor',
              brief: 'PyTorch 2.x `torch.compile` 的前后端双核：Dynamo 拦截 CPython 字节码安全捕获 FX 计算图；Inductor 把图自动融合并编译成高性能 Triton/C++ 内核。',
              refLessonId: '4.2',
            },
            {
              term: 'Graph Break (图断裂)',
              brief: 'TorchDynamo 遇到无法静态追踪的 Python 操作（如 `tensor.item()`、`print` 或数据依赖 `if` 分支）时被迫把整张计算图劈成多段，直接破坏跨段算子融合。',
              refLessonId: '4.3',
            },
            {
              term: 'MLIR Dialects (多级方言)',
              brief: 'Multi-Level Intermediate Representation：通过高层算子方言（`tosa`/`linalg`）→ 循环方言（`scf`）→ 硬件方言（`gpu`/`nvvm`/`llvm`）逐层降级，根治 M 框架 × N 芯片组合爆炸。',
              refLessonId: '4.6',
            },
            {
              term: 'CUDA Graph & Shape Bucketing',
              brief: 'CUDA Graph 把整步前向的数百个 GPU Kernel 录制为一张静态执行图，推理时 CPU 只需 **1 次发射（Replay）** 把派发开销降近零；配合分桶（如对齐到 1/2/4/8/16/32 Batch）化解动态形状。',
              refLessonId: '5.9',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '原生 PyTorch 的**动态图（Eager Mode）**就像一位随行口译员：Python 念一句代码，它翻译一句发给 GPU，写代码调试极其丝滑，但因为永远“只看眼前这一行”，根本没法跨行统筹做算子融合和内存复用。现代 **AI 编译器（`torch.compile`、Google XLA、MLIR/TVM）** 则升级成了“全文精翻 + 工业流水线总调度”：先把一整段模型代码捕获成全局静态计算图（Graph），经过多层中间表示（IR）不断做图融合、显存复用规划与分块（Tiling），最终一次性吐出直驱底层硬件的极致机器码！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: 'PyTorch 2.x `torch.compile` 四级流水线深度解剖：',
              body: '① **TorchDynamo**：基于 Python PEP 523 Frame Evaluation API，在字节码层无侵入拦截模型执行，提取无副作用的 **FX Graph** 并生成快速守卫（Guards，检测张量形状/类型变化）；遇到不支持的动态控制流则触发 **Graph Break** 优雅回退到 Python。② **AOTAutograd**：提前把前向图和反向求导图合并成联合计算图（Joint Graph），解锁前后向联合优化与激活值最小切分（Min-Cut Partitioning）。③ **PrimTorch**：把 PyTorch 2000+ 复杂算子归约到 ~250 个基础原语算子，大幅减轻后端负担。④ **TorchInductor**：在 Loop-Level IR 上执行算子融合，直接为 GPU 生成 **OpenAI Triton** 代码，为 CPU 生成 C++/OpenMP 代码。',
            },
            {
              lead: 'Google XLA（TPU 的绝对灵魂）：',
              body: '与 GPU 拥有复杂动态硬件调度器不同，Google TPU 是高度极简的脉动阵列（Systolic Array），硬件本身几乎不做动态调度。因此 **XLA（Accelerated Linear Algebra）** 必须在编译期通过 **HLO（High-Level Optimizer）IR** 执行极其激进的全图融合、静态片上 SRAM（VMEM）内存地址分配与多芯片 SPMD（GSPMD）通信排程——代价是 XLA 极度厌恶未预见的 **Dynamic Shape**，一旦输入尺寸变化就必须重新静态编译。',
            },
            {
              lead: 'MLIR（终结 M×N 编译器组合爆炸的通用底座）：',
              body: '世界上既有 PyTorch / JAX / ONNX / TensorFlow 等 M 个框架，又有 NVIDIA / AMD / TPU / 昇腾 / 各类自研 NPU 等 N 种芯片。如果每对都从零手写编译器，需要 `M × N` 套工程！**MLIR** 引入可插拔的**多级方言（Dialects）**架构：所有前端统一降级到中立张量/线性代数方言（`stablehlo` / `linalg`），共享通用图优化 Pass，再逐级 Lowering 到循环分块方言（`scf` / `affine`）与各家芯片专属后端（`nvvm` / `rocdl` / NPU Dialect），把复杂度从 `M×N` 降到 `M+N`。',
            },
            {
              lead: '推理加速大杀器：CUDA Graph（图下沉）与 Shape Bucketing：',
              body: '即便算子已经融合，一个 80 层大模型单步 Decode 依然要发射 300~500 个 GPU Kernel，CPU 派发开销（~2~5 ms）极易成为小 Batch 推理瓶颈！**CUDA Graph** 在 Warmup 阶段把整步前向的所有 Kernel 拓扑与参数地址一次性录制成静态有向无环图，线上推理时只需把新 Token 拷进固定静态缓冲区，CPU 发 **1 条 `graph.replay()` 指令**就能让 GPU 零间隙狂飙跑完全程！为了应对变长 Batch，vLLM/SGLang 预先为离散分桶（如 `Batch = [1, 2, 4, 8, 16, 24, 32, ...]`）各录制一张 Graph，线上向上补齐（Padding）命中最近分桶即可。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '图编译与图下沉（`torch.compile` vs CUDA Graph vs XLA）线上部署决策卡',
          problem: '大模型推理服务准备上线，既想用 `torch.compile` 融合算子，又想开 CUDA Graph 消除发射延迟，但线上请求长度千变万化，怎么组合最稳？',
          why: '动态形状（Dynamic Shape）会引发灾难性的 **Recompilation Storm（重编译风暴）**，导致线上偶发数秒级毛刺；而裸用 CUDA Graph 又无法改变张量地址与控制流分支。',
          fix: '**标准生产组合拳**：① **Decode 阶段**必开 **CUDA Graph + Shape Bucketing**（预录 `[1, 2, 4, 8, 16, 32, 64, 128]` 等分桶，服务启动阶段强制 Warmup 录完），把 CPU Launch 开销压到近零；② 叠加 **`torch.compile(dynamic=True)`（或 `mode="reduce-overhead"`）** 自动融合非标准 Elementwise 核，并用 `TORCH_LOGS="graph_breaks,recompiles"` 压测确保稳态下 **0 次重编译**；③ TPU / 静态异构 NPU 集群则走 **XLA / CANN Graph** 配合固定分桶长度。',
          tradeoffs: '预录多张 CUDA Graph 会额外占用数百 MB~数 GB 显存保存静态中间激活缓冲，同时拉长服务冷启动 Warmup 时间（几十秒到数分钟）。',
          whenToUse: '任何在线低延迟 LLM Decode 服务（vLLM / SGLang 默认组合）以及固定 Shape 的大规模预训练集群。',
          whenNotToUse: '开发调试初期需要逐行打断点打印中间张量时（先用 Eager Mode 跑通正确性再开编译与图下沉）。',
        },
        {
          type: 'code',
          title: '生产级实战：排查 `torch.compile` 图断裂 + 手写最小 CUDA Graph Capture & Replay',
          filename: 'compile_and_cudagraph.py',
          language: 'python',
          defaultExpanded: true,
          code: `import torch

# === 1. 开启编译日志排查 Graph Breaks 与动态重编译（上线前必查！） ===
# 终端运行: TORCH_LOGS="graph_breaks,recompiles" python compile_and_cudagraph.py
layer = torch.nn.Sequential(
    torch.nn.Linear(4096, 4096, bias=False),
    torch.nn.SiLU(),
    torch.nn.Linear(4096, 4096, bias=False),
).cuda().bfloat16()
compiled_layer = torch.compile(layer, mode="max-autotune-no-cudagraphs")

# === 2. 手动 CUDA Graph Capture & Replay（Decode 阶段零 Launch 开销核心原理） ===
static_x = torch.randn(16, 4096, device="cuda", dtype=torch.bfloat16)

# (a) 必须先在独立 Stream 上 Warmup（完成显存池分配、cuBLAS 初始化与 JIT 编译！）
s = torch.cuda.Stream()
s.wait_stream(torch.cuda.current_stream())
with torch.cuda.stream(s):
    for _ in range(3):
        static_y = compiled_layer(static_x)
torch.cuda.current_stream().wait_stream(s)

# (b) 捕获静态计算图（期间禁止发生 CPU-GPU 同步或动态内存分配！）
g = torch.cuda.CUDAGraph()
with torch.cuda.graph(g):
    static_y = compiled_layer(static_x)

# (c) 线上推理：仅需原地拷贝新数据到 static_x，1 条 replay() 指令无气泡跑完所有 Kernel！
new_input = torch.randn_like(static_x)
static_x.copy_(new_input)
g.replay()                   # 整个前向链路 CPU 侧仅 1 次发射！`,
        },
        {
          type: 'table',
          title: '核心对比表 · 主流执行模式与 AI 编译器能力矩阵',
          headers: ['编译 / 执行机制', '核心定位与 IR', '动态形状容忍度', '核心收益', '最大工程痛点'],
          rows: [
            ['PyTorch Eager 动态图', '逐行解释执行（无全局图）', '完美支持任意动态逻辑', '开发调试极其直观', 'CPU 派发慢、无法跨行算子融合'],
            ['`torch.compile`', 'Dynamo + AOT + Inductor (Triton)', '支持 `dynamic=True` 符号形状', '自动跨算子融合 + 零代码改写', 'Graph Break 破融合、冷启动 JIT 耗时'],
            ['CUDA Graph / ACLGraph', '驱动级静态 Kernel 拓扑录播', '弱（需 **Shape Bucketing** 补齐）', '发射开销近零，Decode 提速显著', '禁止图内同步、多桶占用额外显存'],
            ['Google XLA', '全局静态图编译器（HLO IR）', '极弱（需严格 Padding 分桶）', '全图激进融合与片上 SRAM 规划', '编译时间长、新形状触发完整重编'],
            ['MLIR / TVM', '多级方言通用编译基础设施', '可定制符号维度 Lowering', '打通 M 框架 × N 异构芯片底座', '自动调优搜索空间大、工程维护重'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角',
          content:
            '无论是基于 TorchInductor 的 **JIT Compilation（即时编译）**，还是静态图底座 **XLA / MLIR**，大模型推理服务上线前只要开启了图编译或 **CUDA Graph（图下沉）**，就必须把**“全分桶启动预热（Warmup）”**和 **Shape Bucketing（分桶对齐 1/2/4/8/16/32...）** 写进上线 Checklist！否则流量进来每遇到一个没见过的长度就临时触发 JIT Compilation，线上 P99 首字延迟会瞬间炸出几秒钟的尖峰毛刺！\n核心工程表达：基于 XLA / MLIR / TorchInductor 的图优化与 JIT Compilation 消除动态访存碎片，配合 CUDA Graph（图下沉）与 Shape Bucketing 把发射开销压至近零。',
        },
        {
          type: 'quiz',
          question:
            '思考题：为什么说“动态形状（Dynamic Shape，比如用户每次提问字数和并发 Batch 都不一样）”是 AI 编译器和 CUDA Graph 最头疼的敌人？',
          answer:
            '编译器要做极致的片上 SRAM 分块（Tiling）、循环展开、显存地址静态复用以及最优 Kernel 选型，高度依赖在编译期就确知矩阵的精确长宽；而 CUDA Graph 录制时会把每个 Kernel 的显存指针与 Grid 维度完全焊死。一旦每次请求的序列长度或 Batch Size 都在变，编译好的最优内核与静态图就会失效，要么被迫频繁触发耗时数秒的重编译（Recompilation Storm），要么退化成保守低效的通用代码——因此工业界必须用 **Symbolic Shapes（符号维度）+ Shape Bucketing（离散分桶补齐）** 来破局。',
        },
      ],
    },
    {
      id: '4.5',
      title: '4.5 为什么英伟达 CUDA 生态这么难打破？',
      isCore: false,
      tier: 'established',
      readTime: '11 分钟',
      tags: ['CUDA 生态', 'NCCL', 'Nsight', '软件护城河'],
      goal: '超越“语法翻译兼容”的表面误区，量化拆解 cuBLASLt/NCCL 性能密度、Nsight 可观测性与开源社区先发复利构成的真实护城河及破局路径。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'cuBLASLt / CUTLASS Heuristics',
              brief: '针对成千上万种不规则矩阵尺寸 `(M, N, K)` 与精度组合预先调优好的分块与流水线启发式矩阵库，保证任意奇葩模型形状都不掉速。',
              refLessonId: '4.1',
            },
            {
              term: 'NCCL (Collective Comm)',
              brief: 'NVIDIA 集合通信库：自动探测服务器内 PCIe/NVLink/NVSwitch 与跨机 IB/RoCE 物理拓扑，把万卡 AllReduce/All-to-All 压榨到接近物理线速且极度抗抖动。',
              refLessonId: '7.2',
            },
            {
              term: 'Hardware PMU & Nsight',
              brief: '硬件性能监控计数器（Performance Monitoring Units）与 Nsight Systems/Compute 工具链：能把单周期 Warp Stall 原因、L2 命中率与 TMA 停顿透明扒清。',
              refLessonId: '8.2',
            },
            {
              term: 'Day-0 Support (首发适配)',
              brief: 'DeepSeek / Llama / Qwen 等新架构论文发布当天，FlashAttention、vLLM、SGLang 与 DeepGEMM 即可在 NVIDIA 显卡上满血运行的社区飞轮效应。',
              refLessonId: '4.6',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '外行常以为 CUDA 只是一门类似 C++ 的编程语言，天真地觉得“只要做一个语法翻译器（如把 `cudaMalloc` 替换成 `xxxMalloc`），把 CUDA 代码转译到别的芯片上，护城河不就破了吗？”大错特错！**能编译通过（“跑起来”）和能压榨出 80% 物理极限（“跑满它”）之间，隔着近 20 年投入数万人年砌成的重工业基础设施墙**：覆盖全形状的汇编级算子库、经受十万卡集群拷打不死锁的通信库、精细到单时钟周期的芯片级听诊器，以及全世界最顶尖开源极客每天免费贡献的 Day-0 创新内核！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '护城河一 · 变态级覆盖度的底层算子与通信库（cuBLASLt / cuDNN / NCCL）：',
              body: '把一个 `4096×4096` 标准方阵在自研芯片上跑到 80% MFU 并不难，难的是真实大模型里有数不清的奇葩形状——比如 `M=13` 的小 Batch Decode、`N=151936` 的超大词表投影、MoE 里每个专家分配 token 数极度不均的 **Grouped GEMM**，以及不断涌现的 FP8/NVFP4 细粒度缩放！NVIDIA 用十几年在 `cuBLASLt` / `CUTLASS` 里塞进了海量形状启发式与手写 SASS 核；而在多机多卡层面，**NCCL** 在千卡/万卡集群上的拓扑自适应、NVLS（NVLink SHARP 在网计算）与抗长尾抖动稳定性，更是追赶者最难翻越的生死线。',
            },
            {
              lead: '护城河二 · 芯片级“透明玻璃盒”可观测生态（Nsight Systems / Compute / DCGM）：',
              body: '硬件芯片内部埋设了极其丰富的 **PMU（性能计数器）**，配合 **Nsight Systems (`nsys`)** 看全局流水线气泡、**Nsight Compute (`ncu`)** 精确告诉你某行 SASS 指令为什么卡住了（例如 `Long Scoreboard` 等 HBM、`Short Scoreboard` 等 SharedMem、`Barrier` 等同步），以及 **DCGM** 做万卡静默故障巡检。相比之下，很多新兴芯片出了性能异常像黑盒一样缺乏细粒度硬件计数器，性能工程师调优全靠“盲猜 + 二分试错”，研发效率差了一个数量级！',
            },
            {
              lead: '护城河三 · 开源社区“默认第一公民”的复利飞轮：',
              body: '无论是斯坦福的 **FlashAttention-3/4**、UC Berkeley 的 **vLLM / SGLang**，还是深度求索的 **FlashMLA / DeepGEMM / DeepEP**，全球最顶尖的系统学者写完革命性新算子，第一行代码永远直奔 Hopper/Blackwell 的 PTX 与 TMA/WGMMA 写！追赶者往往刚投入上百名工程师把 Llama-3 调优到 90% 效率，开源界又转向了 MLA、NSA 稀疏注意力或 FP4 MoE，陷入“永远在追上一代模型”的被动疲态。',
            },
            {
              lead: '真正的破局点在哪？（硬件无关抽象 + 垂直栈重构）：',
              body: '硬抄一套一模一样的 CUDA 指令集永远只能做二流跟班，真正的破局正在三条战线同时发生：**① 框架与编译器上移**（PyTorch 2 `torch.compile` + **Triton / TileLang / MLIR** 屏蔽 80% 访存算子差异）；**② 推理引擎插件化**（vLLM / SGLang 开放标准化 Hardware Plugin 后端接口，让 AMD ROCm、华为昇腾 CANN、Google TPU 直接接入统一调度层）；**③ 针对主力国产开源模型（DeepSeek / Qwen）做软硬协同首发共振**，从“被动兼容”转向“原生联合定义”。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '异构算力采购与“100% CUDA 兼容”尽职调查决策卡',
          problem: '面对芯片厂商宣称“完全兼容 CUDA 生态、算力比肩 H100 且价格便宜一半”，作为 AI 系统负责人该用哪 4 项实测指标做 POC 验收？',
          why: '“代码一行不改能跑通”往往只是语法层转译（甚至暗中回退到了慢速通用核或 CPU），不经过生产级负载压测极易在上线后遭遇 MFU 腰斩、多卡通信雪崩或排障无门。',
          fix: 'POC 验收必跑四张考卷：**① 不规则形状 GEMM 扫频**（测 `M ∈ [1, 7, 16, 64, 512, 4096]` 在 BF16/FP8/INT8 下的真实 MFU 曲线，戳穿“只调优了 4096 方阵”的跑分作弊）；**② 8 卡/多机集合通信压测**（跑 AllReduce 与 MoE All-to-All 的 BusBW% 及 P99 抖动）；**③ 真实 vLLM/SGLang 开环压测**（对齐 TTFT/TPOT SLO 测 Goodput 帕累托曲线与 Tokens/s/元）；**④ 排障工具链实操**（现场抓一次 Profiler Timeline，检验能否精确定位单个算子耗时与回退）。',
          tradeoffs: '若业务模型形态高度稳定（如长期只跑 Qwen-72B / DeepSeek 固定版本），投入专门团队做异构芯片深度调优可换取显著的 TCO 成本优势与供应链安全；若业务每周紧跟最前沿新模型与新算子，CUDA 生态的时间窗口红利依然极难替代。',
          whenToUse: '企业进行 GPU/NPU 算力选型、国产替代 POC 评测，或评估自研芯片软件栈成熟度时。',
          whenNotToUse: '切忌仅凭厂商 PPT 的峰值 TFLOPS 或单个 `ResNet-50` / 静态方阵 Demo 做采购决策。',
        },
        {
          type: 'code',
          title: 'POC 验真脚本：戳穿“只调优了方阵”的异构算力 MFU 扫频测试模板',
          filename: 'cuda_compat_audit.py',
          language: 'python',
          defaultExpanded: true,
          code: `import torch, time

# 验真核心：真实 LLM 推理的 M 维度极不规则 (1, 7, 16, 64, 512...)，而非只有 4096 方阵！
device = "cuda"   # 迁移到昇腾 NPU 可切换为 "npu" (import torch_npu)
K, N = 8192, 28672
W = torch.randn(K, N, device=device, dtype=torch.bfloat16)

print(f"{'Batch(M)':>8} | {'Latency(ms)':>11} | {'Achieved TF':>11} | {'Est BW(GB/s)':>12} | 诊断")
for M in [1, 7, 16, 64, 256, 1024, 4096]:
    X = torch.randn(M, K, device=device, dtype=torch.bfloat16)
    for _ in range(10): _ = X @ W                  # Warmup
    torch.cuda.synchronize()
    t0 = time.perf_counter()
    iters = 50
    for _ in range(iters): _ = X @ W
    torch.cuda.synchronize()
    dt = (time.perf_counter() - t0) / iters

    flops = 2.0 * M * K * N
    bytes_io = 2.0 * (M * K + K * N + M * N)
    tf = (flops / dt) / 1e12
    bw = (bytes_io / dt) / 1e9
    tag = "查小Batch带宽MBU!" if M <= 64 else "查大Batch算力MFU!"
    print(f"{M:>8} | {dt*1e3:11.3f} | {tf:11.1f} | {bw:12.1f} | {tag}")`,
        },
        {
          type: 'table',
          title: '核心对比表 · CUDA 生态护城河全景拆解与破局杠杆',
          headers: ['生态护城河维度', '英伟达 CUDA 现状', '追赶者面临的真实难点', '当前行业破局杠杆'],
          rows: [
            ['核心算子库', 'cuBLASLt / CUTLASS 全形状压榨至物理极限', '非对齐形状、Grouped GEMM、新精度性能骤降', 'Triton / TileLang 自动调优 + 聚焦主力开源模型'],
            ['多卡集合通信', 'NCCL + NVSwitch 经万卡级集群千锤百炼', '大规模 All-to-All / AllReduce 易抖动、掉带宽', '自研通信库（HCCL/RCCL）+ RDMA 拥塞调优'],
            ['排障剖析工具', 'Nsight Systems/Compute 透明到单周期停顿', '硬件 PMU 匮乏，定位硬件气泡与回退全靠猜', '强化 msProf / ROCprof + PyTorch Profiler 统一'],
            ['开源社区适配', '新架构论文发布 Day-0 即可满血高速运行', '庞大适配团队疲于奔命追赶上代模型架构', 'vLLM / SGLang 标准化硬件插件 + 社区共建'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角',
          content:
            '打破单一算力生态垄断绝不是靠喊口号，真正的破局公式是：**“上层抽象统一（PyTorch 2 + Tile-level DSL Triton/TileLang + vLLM/SGLang 标准化硬件插件）+ 强悍的自研通信库与剖析工具链 + 深度软硬协同”**。这也正是当前国内大厂与芯片公司极度重金求购**“懂硅片微架构 + 懂 AI 推理系统与 Profiler 排障”**跨界性能工程师的根本原因！\n核心工程表达：算力软件栈护城河在于 cuBLAS / cuDNN / NCCL 库性能密度、Nsight 可观测生态与 Day-0 社区飞轮，破局依赖 Triton / MLIR 与推理引擎插件化抽象层。',
        },
        {
          type: 'quiz',
          question:
            '思考题：如果一家 AI 芯片公司宣称“100% 兼容 CUDA，代码一行不改就能跑”，作为资深系统工程师你最应该追问哪三个硬核问题？',
          answer:
            '最该追问：① **“跑通之后，在真实不规则 Batch 与长上下文下，大模型的实际 MFU（算力利用率）和 MBU（带宽利用率）能达到理论值的多少？”**；② **“8 卡乃至多机跑 vLLM / MoE All-to-All 时的集合通信有效带宽（BusBW）和长尾 P99 稳定性如何？”**；③ **“出现性能瓶颈或精度偏差时，有没有对标 `nsys`/`ncu` 的微秒级时间轴和算子级硬件计数器工具？”**——能“跑通”和能“低成本稳定跑满”之间，隔着整个软件栈的真功夫。',
        },
      ],
    },
    {
      id: '4.6',
      title: '4.6 NPU 软件栈、算子调度与 vLLM/Ollama/ONNX 异构适配实战',
      isCore: true,
      tier: 'emerging',
      readTime: '15 分钟',
      tags: ['核心主线', 'NPU 高性能计算', 'vLLM 适配', 'Operator Fallback', 'msProf', 'Ascend CANN'],
      goal: '打通开源大模型到自研 NPU（以华为昇腾 Ascend 达芬奇架构 + CANN 为标杆）的全栈移植链路，揪出算子回退、下发碎针与片上搬运未重叠三大真凶。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Da Vinci AI Core (Cube/Vector/Scalar)',
              brief: '华为昇腾达芬奇架构核心计算车间：将矩阵乘（**Cube Unit**）、逐元素/归约（**Vector Unit**）与地址控制（**Scalar Unit**）物理分离，配合 UB 片上缓存与 MTE 搬运引擎实现 CV 并行。',
              refLessonId: '1.5',
            },
            {
              term: 'CANN & Ascend C',
              brief: 'CANN（Compute Architecture for Neural Networks）是昇腾对标 CUDA 的全栈异构计算架构；**Ascend C** 则是直面达芬奇三级流水线的原生融合算子开发语言（亦可配合 **Triton-Ascend**）。',
              refLessonId: '4.1',
            },
            {
              term: 'Operator Fallback (算子回退)',
              brief: '推理框架遇到 NPU 后端尚未原生实现的冷门算子时，静默把张量经 PCIe 拷回 CPU 算完再拷回 NPU——造成大片 AI Core 空转与灾难性延迟毛刺的头号元凶。',
              refLessonId: '4.3',
            },
            {
              term: 'ACLGraph / Graph Capture',
              brief: '昇腾 CANN 对标 NVIDIA CUDA Graph 的图下沉机制：将 Decode 阶段几十上百个碎小算子打包为静态执行图一次性下发，彻底消灭 Host 侧调度碎针气泡。',
              refLessonId: '4.4',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '国产自研 NPU 硬件纸面算力常常很猛，但一跑 DeepSeek 或 Qwen 却比英伟达慢好几倍，甚至直接报错。因为开源大模型默认只认 CUDA！NPU 高性能计算工程师就是“翻译官兼性能侦探”——把 **vLLM / Ollama（底层 llama.cpp）/ ONNX** 模型丝滑搬到自研 NPU 上，打通驱动（Driver）、片上存储搬运（DMA / MTE）与算子调度，再拿英伟达当竞品对标把每一毫秒抠回来。',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '大模型在自研 NPU 上的完整通路：',
              body: '上层推理引擎（vLLM / Ollama / llama.cpp / ONNX Runtime） → 计算图捕获与算子切分（Graph Capture / GE） → 硬件后端插件（Hardware Plugin，如 `vllm-ascend`） → NPU 驱动程序（DMA 搬运与指令队列下发） → 片上存储（SRAM / Unified Buffer）与矩阵计算阵列执行。',
            },
            {
              lead: '自研 NPU 跑慢的三大头号真凶：',
              body: '① **算子回退（Operator Fallback）**：某个冷门新算子 NPU 没实现，悄悄退回 CPU 算完再拷回 NPU，来回过 PCIe 慢如蜗牛；② **驱动下发碎针（Kernel Launch Overhead）**：小算子太多没开图下沉（Graph Capture / ACLGraph），NPU 算完就在空等 CPU 发下一条指令；③ **片上搬运未重叠**：算力单元干等着 DMA 搬下一块权重，没做好双缓冲（Double Buffering）。',
            },
            {
              lead: '多元芯片剖析与竞品对标：',
              body: '除了英伟达的 `nsys`/`ncu`，国产昇腾的 **msProf / MindStudio Insight** 和 AMD 的 **ROCprof** 底层逻辑完全一致——都在时间轴上抓算子回退、搬运气泡与 MBU 差距，再用对齐条件跑出的帕累托曲线与能效比（Tokens/s/W）指导自家芯片迭代。',
            },
          ],
        },
        {
          type: 'table',
          title: '核心对比表 · 自研 NPU 软件栈排障矩阵',
          headers: ['NPU 软件栈层级', '核心职责（大白话）', '常见性能翻车点', '优化与排查武器'],
          rows: [
            ['推理框架适配层 (vLLM / Ollama / ONNX)', '管理 KV Cache、GGUF/ONNX 导出、连续批处理', '未适配 NPU 专属 PagedAttention 或 ONNX 算子版本不对齐', 'Netron 查图、对接框架插件、替换定制融合算子'],
            ['图优化与算子调度层', '融合零散小算子，规划片上 SRAM 复用', '个别新算子不支持，触发静默 CPU 回退', 'msProf/ROCprof 查设备分布、用 Triton/TileLang 补齐算子'],
            ['驱动与 Runtime 层', '内存分配、DMA 搬运、向硬件队列发射指令', '同步锁卡顿，小算子发射间隙大', '开启图下沉（Graph Capture）、优化异步队列'],
            ['竞品对标与能耗调优', '横向对比 GPU 找差距，端侧严控功耗墙', '只看峰值算力不看端到端，或过热降频', '对齐条件跑帕累托曲线、监测 Tokens/J 能效比'],
          ],
        },
        {
          type: 'heading',
          text: '工业界实战标杆：华为昇腾（Ascend）NPU 与 NVIDIA GPU 全栈映射',
        },
        {
          type: 'paragraph',
          text: '理解了 NPU 的通用调度原理后，我们拿国内落地最广、生态最完整的**华为昇腾（Ascend，如 Ascend 910B）NPU** 作为解剖样本，把它和熟悉的 NVIDIA GPU 逐层对齐——以后面试被问到“国产算力和英伟达到底差在哪、怎么调优”，你脑子里就有一张清晰的对照图。',
        },
        {
          type: 'heading',
          text: '1. 核心直觉：达芬奇架构（Da Vinci Architecture）的“三车间流水线”',
        },
        {
          type: 'paragraph',
          text: '如果说英伟达 GPU 的核心车间是 SM（流多处理器），那华为昇腾 NPU 的核心车间就叫 **AI Core**。基于达芬奇架构，每个 AI Core 内部把活儿分得极其彻底，直接拆成了三个独立干活的物理单元：',
        },
        {
          type: 'list',
          ordered: false,
          items: [
            {
              lead: 'Cube Unit（矩阵计算单元）：',
              body: '专干大模型里最重的活——矩阵乘加（GEMM），直接对标 GPU 的 Tensor Core。它单周期能吞吐庞大的 16×16 矩阵块（如 FP16/BF16 分形矩阵乘），是整颗芯片的算力主力。',
            },
            {
              lead: 'Vector Unit（向量计算单元）：',
              body: '专干逐元素和归约类的“精细杂活”——比如 RMSNorm、Softmax、SiLU 激活函数、RoPE 位置编码，功能上对标 GPU 的 CUDA Core。',
            },
            {
              lead: 'Scalar Unit（标量计算单元）：',
              body: '车间的“包工头”，不亲自搬砖，专门负责指令发射、循环控制和计算内存地址。',
            },
          ],
        },
        {
          type: 'paragraph',
          text: '在存储与搬运上，AI Core 同样配了一张紧贴计算核心的高速“小书桌”——**Unified Buffer（UB，统一缓冲区，对标 GPU 的 Shared Memory / SRAM）** 以及面向 Cube 的 **L1 / L0A / L0B / L0C Buffer**，并配了专属的 **MTE（Memory Transfer Engine：MTE1/MTE2/MTE3）** 搬运引擎。昇腾硬件调优的灵魂只有两个词：',
        },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: 'CV 融合（Cube-Vector 流水线并行）：',
              body: '因为 Cube 和 Vector 是物理独立的，最理想的状态不是“Cube 算完一整层写回 HBM，Vector 再读出来算”，而是切块流水——Cube 在算第 N 块矩阵乘法的同时，Vector 正在给第 N-1 块做 Softmax，两台机器同时轰鸣。',
            },
            {
              lead: '三级流水线双缓冲（Double Buffering）：',
              body: '利用 MTE 异步搬运能力，把 UB 划成 A/B 两半——计算单元在 A 桌上猛算当前数据时，MTE 偷偷把下一批数据从慢吞吞的 HBM 提前搬进 B 桌，彻底把访存延迟“藏”在计算时间背后。',
            },
          ],
        },
        {
          type: 'table',
          title: '2. 华为昇腾 vs 英伟达 GPU 全栈生态对照表',
          headers: ['软硬件层级', '华为昇腾（Ascend NPU）', '英伟达（NVIDIA GPU）', '核心职责与工程直觉'],
          rows: [
            ['核心计算单元', 'AI Core（Cube + Vector + Scalar）', 'SM（Tensor Core + CUDA Core）', '算力引擎本体，决定理论峰值 TFLOPS'],
            ['片上高速缓存', 'Unified Buffer (UB) + L0/L1 Buffer', 'Shared Memory (SRAM) + Register', '离计算最近的“小书桌”，算子融合的主战场'],
            ['底层异构架构', 'CANN（Compute Architecture for Neural Networks）', 'CUDA', '承上启下的驱动与运行时底座，生态护城河核心'],
            ['原生算子开发', 'Ascend C / Triton-Ascend', 'CUDA C++ / OpenAI Triton', '手写融合算子、压榨硬件最后 20% 性能的武器'],
            ['多卡集合通信', 'HCCL（Huawei Collective Communication Library）', 'NCCL', '负责多卡间 AllReduce / AllGather 高速同步'],
            ['大模型推理引擎', 'MindIE / vLLM-Ascend 插件', 'TensorRT-LLM / vLLM / SGLang', '管理 KV Cache、Continuous Batching 与 PD 分离'],
            ['性能剖析听诊器', 'msProf + MindStudio Insight', 'Nsight Systems (nsys) / Nsight Compute (ncu)', '抓时间轴气泡、查算子回退与带宽瓶颈的排障神器'],
          ],
        },
        {
          type: 'decision_card',
          title: '国产 NPU / 昇腾大模型部署与调优路线决策卡',
          problem: '要把一个开源新模型（如 Qwen/DeepSeek 变体）部署到华为昇腾（Ascend 910B）等国产 NPU 集群，该优先选 MindIE、vLLM-Ascend，还是自写 Ascend C / Triton-Ascend 算子？',
          why: '盲目手写底层 Ascend C 算子研发周期极长，而直接裸跑 PyTorch Eager 又会踩中 Operator Fallback、碎针下发与 CV 串行排队三重性能黑洞。',
          fix: '遵循**三层渐进策略**：① **框架选型**：优先使用 **vLLM-Ascend**（社区开源跟进最快、接口与 CUDA 版 vLLM 统一）或华为官方 **MindIE**（对主流旗舰模型深度调优、含 ATB 加速库）；② **图与融合开关**：第一时间用 `msProf` 抓出 CPU 回退算子并替换为 `torch_npu` 原生融合算子（`npu_rms_norm`、`npu_rotary_mul`、`npu_fused_infer_attention_score`），同时开启 **ACLGraph / 图模式**消灭发射气泡；③ **算子补齐**：仅当核心新算子在 CANN 算子库缺失且耗时占比 >10% 时，优先用 **Triton-Ascend** 快速原型，核心热点再下潜 **Ascend C** 打通 CV 融合与 UB 双缓冲。',
          tradeoffs: 'MindIE/ATB 对已适配模型的极限性能往往高于通用社区版，但魔改新模型架构的灵活度不如 `vLLM-Ascend`；开启图模式/ACLGraph 后需像 CUDA Graph 一样做好输入分桶与 Warmup。',
          whenToUse: '任何开源 LLM/VLM 向华为昇腾或其他异构 NPU 平台迁移、以及开展国产卡 vs GPU 对标调优时。',
          whenNotToUse: '未先用 `msProf` 确认不存在静默 CPU Operator Fallback 和高频 Host-Device 同步前，切忌贸然手写底层 Ascend C 内核。',
        },
        {
          type: 'code',
          title: '昇腾 CANN 实战排障：用 `torch_npu.profiler` 抓回退 + 替换原生融合算子与 ACLGraph',
          filename: 'ascend_npu_tuning.py',
          language: 'python',
          defaultExpanded: true,
          code: `import torch
import torch_npu   # 华为昇腾 PyTorch 适配插件（底层对接 CANN Runtime & ACL）

# 1. 替换易碎/易回退的朴素 PyTorch RMSNorm -> 昇腾 CANN 原生融合算子
def fast_npu_rmsnorm(x: torch.Tensor, weight: torch.Tensor, eps: float = 1e-6):
    # 直接调用 CANN 优化好的 Vector 融合核，避免多趟 HBM 读写与 CPU Fallback！
    out, _ = torch_npu.npu_rms_norm(x, weight, epsilon=eps)
    return out

# 2. 用 torch_npu.profiler 录制 msProf 时间轴（导入 MindStudio Insight 查 AI Core 空转与 CV 流水！）
experimental_cfg = torch_npu.profiler._ExperimentalConfig(
    aic_metrics=torch_npu.profiler.AiCMetrics.PipeUtilization,  # 采集 Cube/Vector/MTE 流水线利用率！
    profiler_level=torch_npu.profiler.ProfilerLevel.Level1,
)
with torch_npu.profiler.profile(
    activities=[torch_npu.profiler.ProfilerActivity.CPU, torch_npu.profiler.ProfilerActivity.NPU],
    schedule=torch_npu.profiler.schedule(wait=1, warmup=2, active=2),
    on_trace_ready=torch_npu.profiler.tensorboard_trace_handler("./ascend_prof_out"),
    experimental_config=experimental_cfg,
) as prof:
    x = torch.randn(16, 4096, device="npu", dtype=torch.bfloat16)
    w = torch.ones(4096, device="npu", dtype=torch.bfloat16)
    for _ in range(5):
        y = fast_npu_rmsnorm(x, w)
        torch.npu.synchronize()
        prof.step()
# 下一步：打开 MindStudio Insight 加载 ./ascend_prof_out，检查：
# (1) 是否存在高频 H2D/D2H（Operator Fallback）；(2) Cube 与 Vector 流水是否重叠；(3) 推理开启 ACLGraph！`,
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '性能工程师“算账”视角：国产 NPU 全新模型迁移调优 3 步法',
          content:
            '把一个在 CUDA 上跑得飞快的开源模型迁到昇腾 NPU 上，千万别一上来就瞎改超参，按这 3 步排障最稳：\n1. **先抓“静默 CPU 回退”**：跑通精度后立刻用 `msProf` 抓一段 Timeline。如果发现 AI Core 大片空白、伴随高频 H2D / D2H 拷贝，八成是某个冷门算子 CANN 没原生支持，被框架偷偷踢回 CPU 算了——第一时间替换成昇腾原生融合算子（如 `torch_npu.npu_rms_norm`）。\n2. **再消“下发小气泡”**：确认全在 NPU 上跑后，如果 Decode 阶段算子之间全是细碎空隙，立刻开启图模式 / ACLGraph（对标 CUDA Graph），把几十个小算子打包成一整张静态图一次下发，绕开 CPU 调度瓶颈。\n3. **最后榨“CV 流水线”**：打开 `MindStudio Insight` 对照 Cube 和 Vector 两条轨道。如果它俩像接力棒一样“你亮我灭”轮流干活，说明缺少算子融合，此时用官方融合算子库或 `Ascend C` / `Triton-Ascend` 把前后的矩阵乘与归一化揉进同一个 Kernel。\n▶ **开源拓展实战**：想要上手真实的昇腾模型迁移与调优脚本，可收藏「上海交大 × 华为昇腾《大模型开发全流程》公益教程」（源自 GitHub `Lordog/dive-into-llms` 昇腾专区），涵盖初/中/高级实验手册与算子调优案例。',
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: 'AI 结对排障 Prompt 模板',
          copyText:
            '我正在把 vLLM / ONNX 模型适配到一款异构 NPU 芯片，下面这段 Profiler 日志显示 Attention 后的 RMSNorm 耗时异常且触发了 CPU 同步。请帮我定位 3 个最可能的 Operator Fallback 或驱动下发原因，并给出用 Python 最小复现脚本验证的步骤。',
          content:
            '指挥 AI 排障 Prompt：「我正在把 vLLM / ONNX 模型适配到一款异构 NPU 芯片，下面这段 Profiler 日志显示 Attention 后的 RMSNorm 耗时异常且触发了 CPU 同步。请帮我定位 3 个最可能的 Operator Fallback 或驱动下发原因，并给出用 Python 最小复现脚本验证的步骤。」\n核心工程表达：异构 NPU 适配的核心调优闭环是消减 Operator Fallback（算子回退）、开启 Graph Capture / ACLGraph（图下沉）消除 Kernel Launch Overhead，并用 Double Buffering 重叠 MTE/DMA 搬运与 CV 计算流水。',
        },
        {
          type: 'quiz',
          question:
            '思考题：为什么说把 vLLM / Ollama 丝滑适配到国产 NPU 等多元芯片上，是实现“算力平权”最关键的工程拼图之一？',
          answer:
            '只有打破对单一昂贵顶级 GPU 的软件生态垄断，让开源大模型在性价比更高、供应更充足的多元芯片上无缝高速运行，算力供给才会真正充裕，API 价格和硬件门槛才能彻底打下来。',
        },
        {
          type: 'quiz',
          question:
            '进阶深度思考题：既然昇腾 AI Core 把 Cube（矩阵）和 Vector（向量）拆成了物理独立的两个计算单元，理论上可以同时干活，为什么很多新手把 GPU 上写好的 PyTorch 模型直接迁移到昇腾后，反而跑不出理想的加速比？',
          answer:
            '核心卡在两个软硬错配上：（1）**算子粒度过碎，触发不了 CV 并行**：直接迁移的 PyTorch 代码往往是逐个小算子串行下发（先算完整个 GEMM 写回 HBM，再发下一个 RMSNorm 从 HBM 读出来算），物理上独立的 Cube 和 Vector 被迫轮流排队，既浪费了一半并行度，又多交了 HBM 往返带宽费；（2）**分块（Tiling）与内存排布不匹配**：Cube 单元对矩阵维度对齐（如 16×16 整数倍）和片上 UB 的双缓冲搬运节奏极其敏感，未针对达芬奇架构重新做分块和融合调优的代码，容易产生大量无效补零（Padding）和 MTE 搬运阻塞。',
        },
      ],
    },
    {
      id: '4.7',
      title: '4.7 Linux 底层直觉、Python 火焰图（py-spy）与 C++ 内存底座',
      isCore: true,
      tier: 'fundamental',
      readTime: '13 分钟',
      tags: ['核心主线', 'Linux', 'py-spy', 'NUMA', 'C++ 内存布局'],
      goal: '打通软硬件交界处的 Linux 分页/DMA/IOMMU/NUMA 阀门、`py-spy` 零侵入火焰图抓 Host 瓶颈，以及 C++ 缓存行局部性与构建底座。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这几个词（Before You Start）',
          items: [
            {
              term: 'Pinned Memory & PCIe DMA',
              brief: '锁页内存（Page-Locked Memory）：锁定主机物理页不被 Linux 换出磁盘，使 GPU DMA 引擎能绕过 CPU 中转区（Staging Buffer）直接以 PCIe 满速异步搬运数据。',
              refLessonId: '7.1',
            },
            {
              term: 'NUMA Affinity (亲和性绑核)',
              brief: '多路服务器每个 CPU 插槽挂载各自的本地内存条和部分 GPU；若进程跑在跨插槽（Remote NUMA）CPU 上，所有访存与 PCIe 通信都得绕道 QPI/UPI 总线，延迟暴增。',
              refLessonId: '7.1',
            },
            {
              term: 'Page Fault & OOM Killer (Exit 137)',
              brief: '虚拟内存缺页中断（首次触碰内存页才真正分配物理页）与 Linux 内核内存保护机制：当容器/主机 RAM 耗尽，内核直接发送 `SIGKILL (137)` 强杀进程，日志藏在 `dmesg`。',
              refLessonId: '8.3',
            },
            {
              term: '64B Cache Line (缓存行局部性)',
              brief: 'CPU 读写内存以 64 Bytes 为最小整块单位；C++ 二维数组按行连续遍历（Row-Major）每次命中整条缓存行，比跨列跳跃遍历快 **5×~10×**。',
              refLessonId: '2.1',
            },
          ],
        },
        { type: 'heading', text: '核心直觉' },
        {
          type: 'paragraph',
          text: '做 AI Infra 与芯片系统工程，不需要去死背 408 应试考题，但必须彻底打通**软硬件交界处的三道底层物理阀门**：① **Linux OS 怎么经 PCIe DMA / IOMMU 与 NUMA 拓扑喂饱昂贵的 GPU**（防止显卡饿着、CPU 绕远路、或静默触发 Exit 137 OOM Killer）；② **遇到“GPU 空转而 CPU 单核飙满 100%”时怎么用 `py-spy` 火焰图 10 秒揪出慢在哪一行 Python 代码**；③ **C++ 指针引用零拷贝、Row-Major 64B Cache Line 空间局部性与 `CMake + GDB`**——这是你看懂 vLLM / llama.cpp / CUTLASS 源码与定位段错误（Segfault）的保命底座！',
        },
        { type: 'heading', text: '底层机制拆解' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '阀门一 · Linux 虚拟内存分页、Page Fault 与 Pinned Memory DMA：',
              body: '① **虚拟分页（Paging）** 是 vLLM PagedAttention 的亲爹：OS 按 4KB 页（或 2MB HugePages 减少 TLB Miss）映射非连续物理内存；训练加载超大权重或频繁 `malloc` 若触发海量 **Page Fault** 会严重拖慢首步启动。② **Pinned Memory（锁页内存）**：普通 `malloc` 的主机内存是 Pageable（可换出）的，GPU DMA 不能直接安全寻址，驱动被迫先让 CPU 把数据拷贝到临时锁页中转区（Staging Buffer），再发起 PCIe DMA——带宽直接腰斩（PCIe Gen4 x16 从 ~26 GB/s 跌到 ~12 GB/s）且阻塞异步流！在 PyTorch DataLoader 或 KV Offload 中开启 `pin_memory=True`（底层 `cudaHostAlloc`）可省去二次拷贝，支持 `non_blocking=True` 真正与 GPU 计算重叠（注意：锁页过多会挤爆主机 RAM 引发 OOM Killer `Exit 137`）。③ 虚拟化环境中 **IOMMU** 翻译页表若配置不当也会拖累 PCIe/RDMA 吞吐。',
            },
            {
              lead: '阀门二 · NUMA 亲和性绑核（别让你的 GPU 隔山打牛）：',
              body: '一台 8 卡 GPU 服务器通常有 2 颗物理 CPU（NUMA Node 0 和 Node 1），GPU 0–3 挂在 CPU 0 的 PCIe Root Complex 下，GPU 4–7 挂在 CPU 1 下。如果跑 GPU 0 的进程被 Linux 调度到了 CPU 1 上，每次喂数据、发指令和 KV Cache 卸载都要先跨过 CPU 间慢速互联总线（UPI/Infinity Fabric），实测 H2D 带宽暴跌 **30%~50%**、延迟抖动飙升！用 `nvidia-smi topo -m` 查清每个 GPU 对应的 `NUMA Affinity`，再用 `numactl --cpunodebind=0 --membind=0` 把进程和内存死死绑在最近节点！',
            },
            {
              lead: '阀门三 · `py-spy` 零侵入火焰图抓 Host-Bound 真凶：',
              body: '大模型推理高并发时，经常出现“GPU 利用率只有 40%，`htop` 显示 Python 进程吃满 100% 单核 CPU”的诡异现象——这就是典型的 **Host-Bound（CPU 调度瓶颈）**！`py-spy` 是用 Rust 写的外部采样剖析器，无需改一行代码、无需重启线上服务、几乎零性能开销，直接穿透 Python GIL 实时读取进程内存栈：`py-spy top --pid <PID>` 一秒看实时热点，`py-spy record --native -o flame.svg --pid <PID>` 生成带 C++/Python 混合栈的交互式火焰图，瞬间揪出慢速 Tokenizer、高频 JSON 序列化或低效调度循环！',
            },
            {
              lead: '阀门四 · C++ 内存布局、64B Cache Line 与 `CMake + GDB` 保命底座：',
              body: '① **指针与常量引用（`const Tensor&`）**：传引用零拷贝只传 8 字节门牌号，误用值传递会把几 GB 张量傻傻深拷贝一遍；② **Row-Major 行优先与 64B Cache Line**：C/C++/PyTorch 默认行优先存储，内层循环沿最内维连续递增才能吃满 CPU 硬件预取器与 64B 缓存行（连续读比跨行跳跃读快 **5×~10×**）；多线程写相邻地址还会触发 **False Sharing（伪共享）** 震荡缓存一致性；③ **`CMake` + `GDB`**：编译开源推理引擎（llama.cpp/vLLM C++ 扩展）与用 `gdb -ex bt` 秒定段错误（Segmentation Fault）调用栈的必备基本功。',
            },
          ],
        },
        {
          type: 'decision_card',
          title: 'GPU 低利用率（Host-Bound / 数据搬运慢）底层排障决策卡',
          problem: '线上推理或训练中 `nvidia-smi` 显示 GPU 利用率起伏不定（40%~60%），但单个 GPU Kernel 用 `ncu` 测下来明明跑得很快，该怎么顺藤摸瓜抓出 Host 侧元凶？',
          why: '显卡算得太快，往往被主机侧的 Python 单核 GIL、跨 NUMA 绕路搬运、Pageable 内存二次拷贝或容器 CFS CPU 限流（Throttling）给活活“饿死”了。',
          fix: '按 4 条黄金命令 3 分钟闭环排查：① **`py-spy top --pid <PID>`** 查 Python 调度/Tokenizer/后处理是否占满单核；② **`nvidia-smi topo -m` + `numactl`** 确认进程与内存绑定到 GPU 所在本地 NUMA 节点；③ **查 `nsys` 中 H2D 拷贝轨道**：若 `cudaMemcpyAsync` 变成同步阻塞或带宽 < 15 GB/s，立即启用 **Pinned Memory**；④ **查容器 `cat /sys/fs/cgroup/cpu.stat` 与 `dmesg -T`**：排除 Kubernetes CPU Quota 限流与隐蔽的 OOM Killer 杀子进程。',
          tradeoffs: 'Pinned Memory 虽然让 PCIe DMA 跑满速，但会永久锁定物理 RAM 不能被 OS 回收，配额过大易引发主机 OOM（Exit 137）；`numactl` 强绑核在多进程共享单机时需做好核区间隔离防止抢核。',
          whenToUse: '任何 GPU Stream 时间轴出现明显空白缝隙、DataLoader 喂料跟不上训练速度、或推理 QPS 随并发增加不再线性扩展时。',
          whenNotToUse: '当 `nsys` 显示 GPU 计算轨道 98%+ 密不透风无缝隙时——此时系统是纯 Device-Bound，优化 CPU/Linux 对端到端零收益。',
        },
        {
          type: 'code',
          title: 'AI 系统工程师日常救命命令包：NUMA 拓扑绑定 + `py-spy` 火焰图 + Pinned DMA 测速',
          filename: 'linux_systems_toolkit.sh',
          language: 'bash',
          defaultExpanded: true,
          code: `# 1. 查看服务器 GPU 与 CPU/NIC 物理拓扑（重点看最右侧 NUMA Affinity 列！）
nvidia-smi topo -m
# 若 GPU 0-3 属于 NUMA 0，启动服务时强绑定本地 CPU 与内存，杜绝跨插槽绕路：
numactl --cpunodebind=0 --membind=0 python3 -m vllm.entrypoints.openai.api_server --model ...

# 2. GPU 闲着而 CPU 飙满 100%？零侵入抓取 15 秒 Python+C++ 混合火焰图！
py-spy top --pid <PID>
py-spy record --native --rate 200 --duration 15 -o host_flame.svg --pid <PID>

# 3. 进程神秘消失（Exit Code 137）？立刻查内核日志抓 Linux OOM Killer！
dmesg -T | grep -iE "oom|killed process" | tail -n 10

# 4. 3 行验证 Pageable vs Pinned Memory 在 PCIe 上的真实 H2D DMA 带宽差距
python3 -c '
import torch, time
for pinned in [False, True]:
    x = torch.empty((1024, 1024, 256), dtype=torch.float32, pin_memory=pinned)  # 1 GB Host Tensor
    torch.cuda.synchronize(); t0 = time.perf_counter()
    y = x.to("cuda", non_blocking=pinned); torch.cuda.synchronize()
    print(f"pin_memory={str(pinned):<5} -> H2D 带宽 = {1.0 / (time.perf_counter()-t0):5.1f} GB/s")
'`,
        },
        {
          type: 'table',
          title: '核心对比表 · AI 系统工程师底层命令、物理机制与量化收益',
          headers: ['工程底座模块', '必须建立的核心物理直觉', '量化性能影响', '大厂实战 / 高频救命命令'],
          rows: [
            ['Linux 终端防断网', '99% 算力在远程 Linux，后台挂起与磁盘/内存巡检', '防止数小时实验断线白跑', '`tmux new -s exp` | `df -h` | `free -h` | `dmesg -T`'],
            ['Python 火焰图排障', 'GPU 闲着而 CPU 飙满时，无侵入穿透 GIL 抓行级热点', '10 秒定位 Host-Bound 真凶', '`py-spy top --pid <PID>` | `py-spy record --native -o f.svg`'],
            ['PCIe DMA 与 NUMA', 'Pinned Memory 省二次拷贝；NUMA 绑核消除跨插槽绕路', 'H2D 提速 **2×**；延迟降 **30%~50%**', '`nvidia-smi topo -m` | `numactl --cpunodebind=0 --membind=0`'],
            ['C++ 内存与构建', '零拷贝传引用、Row-Major 连续访存吃满 64B Cache Line', '连续读比跨行跳跃快 **5×~10×**', '内层沿行连续递增；`cmake -B build && cmake --build build`'],
          ],
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: 'AI 结对写自动化压测脚本 Prompt',
          copyText:
            '请帮我写一段 Bash + Python 脚本：依次在并发数 [1, 4, 16, 32] 下调用 vllm bench serve，将 TTFT/TPOT/P99 存入 results.csv，并附带 Matplotlib 绘图代码画出吞吐-延迟帕累托曲线，遇到 OOM 自动记录并跳过继续跑下一组。',
          content:
            '指挥 AI 写自动化压测脚本 Prompt：「请帮我写一段 Bash + Python 脚本：依次在并发数 [1, 4, 16, 32] 下调用 vllm bench serve，将 TTFT/TPOT/P99 存入 results.csv，并附带 Matplotlib 绘图代码画出吞吐-延迟帕累托曲线，遇到 OOM 自动记录并跳过继续跑下一组。」\n核心工程表达：系统级性能调优以 Linux Virtual Paging、PCIe DMA Pinned Memory（锁页内存）、NUMA 亲和性与 C++ 64B Cache Line 局部性为物理底座，并用 `py-spy` 火焰图定位主机侧调度热点。',
        },
        {
          type: 'quiz',
          question:
            '思考题：既然 AI 写 Python 和 C++ 这么快，为什么大厂 AI Infra 和芯片性能岗面试依然死磕「指针引用、Cache Line 内存布局、PCIe DMA 锁页与 Linux 分页/NUMA」？',
          answer:
            'AI 能 3 秒写出语法无误的代码，但它看不到你线上服务器的真实 NUMA/PCIe 物理拓扑、不知道某次隐式深拷贝或 Pageable 内存搬运正把 H2D 带宽砍半、也不知道为什么缓存命中率只有 10% 或容器触发了 Exit 137 OOM Killer。只有吃透软硬件交界处的底层物理机制，你才能指挥 AI 精准开药并一眼揪出隐形系统级性能 Bug。',
        },
      ],
    },
  ],
};
