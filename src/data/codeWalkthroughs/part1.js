export const WALKTHROUGHS_PART1 = {
  '0.1#1': {
    steps: [
      { part: '① 系统与 Python 探针', explain: '用 platform / sys 读取当前操作系统、CPU 架构与 Python 版本，确认是否满足 3.10+ 要求。' },
      { part: '② PyTorch 与 CUDA 体检', explain: '尝试 import torch 并调用 cuda.is_available()，若有独显则打印型号、显存 GB 数和 BF16 支持状态。' },
      { part: '③ Triton / 编译器体检', explain: '检查 triton 库与 shutil.which("g++"/"nvcc")，自动把 4 类课程代码标记为“就绪 / 需 WSL2 / 需云 GPU”。' },
    ],
    terms: [
      { token: 'torch.cuda.is_available()', meaning: '判断当前虚拟环境装的 PyTorch 能不能调动 NVIDIA 显卡' },
      { token: 'shutil.which("nvcc")', meaning: '检查系统 PATH 里有没有安装 CUDA 编译器' },
    ],
    watch: '上机看终端末尾 4 行体检结论，确认你的 RTX 4060 已显示“第 1/2 类全就绪”，做到心中有数再开练。',
  },

  '0.2#1': {
    steps: [
      { part: '① 建张量并做零拷贝转置', explain: '创建 1024×2048 连续张量 x，再用 x.t() 转置得到 xt；此时只改了 stride 步长表，底层显存首地址 data_ptr() 完全不变。' },
      { part: '② 触发真实搬家 contiguous()', explain: '对非连续的 xt 调用 .contiguous()，PyTorch 被迫新申请一块显存并按新顺序拷贝，指针地址立刻改变。' },
      { part: '③ 戳穿异步计时骗局', explain: '先后用裸 time.perf_counter()（不等待 GPU 算完）与 torch.cuda.Event + synchronize() 测同一串矩阵乘，对比 20+ 倍误差。' },
    ],
    terms: [
      { token: 'data_ptr()', meaning: '张量底层字节数组在内存/显存中的真实物理首地址' },
      { token: 'stride=(1, 2048)', meaning: '跨行/跨列时在物理一维数组里分别要跳多少个元素' },
      { token: 'torch.cuda.Event', meaning: '插在 GPU 执行队列里的硬件秒表，测算子真耗时唯一标准' },
    ],
    watch: '上机核对两点：① x 与 xt 的 ptr 完全相同而 xc 变了；② 裸计时约 0.3ms 而真耗时约 7ms+。',
  },

  '0.2#2': {
    steps: [
      { part: '① 配置结构体与 nn.Module', explain: '用 @dataclass(slots=True) 定义超参，手写 RMSNorm（先升 FP32 求均方根再降回原精度）和 SwiGLUMLP（gate_up 合并投影 + chunk 零拷贝切两半）。' },
      { part: '② 上下文计时器与 Warmup', explain: '用 @contextmanager 封装 precise_timer 自动区分 GPU/CPU 计时；进推理前用 torch.inference_mode() 关掉梯度图并先跑 1 次 Warmup。' },
      { part: '③ yield 流式与 asyncio 并发', explain: '用 yield 模拟逐 Token 吐字，再用 asyncio.gather 同时并发跑 4 条模拟客户端请求不互相阻塞。' },
    ],
    terms: [
      { token: '@dataclass(slots=True)', meaning: '极简工程结构体写法，省内存且比普通类属性读写更快' },
      { token: 'chunk(2, dim=-1)', meaning: '沿最后一维零拷贝切出 gate 和 up 两张视图张量' },
      { token: 'asyncio.gather', meaning: '把多个异步协程并发塞进事件循环同时等待完成' },
    ],
    watch: '上机加 --batch 32 --seq 256 跑一次，观察 SwiGLUMLP 真实耗时随 Batch 增长的线性趋势。',
  },

  '0.3#1': {
    steps: [
      { part: '① 预分配定长内存池 FixedBlockPool', explain: '构造时一次性向系统申请整块大字节数组，并把每个槽位地址压进 free_list_ 栈；推理时 allocate()/deallocate() 只是 O(1) 弹栈压栈，零 malloc 系统调用。' },
      { part: '② RAII 智能句柄 BlockHandle', explain: '用独占指针思想封装内存块：禁止拷贝、只允许 std::move 转移所有权，离开作用域析构函数自动把块还回池子，彻底杜绝泄漏。' },
      { part: '③ 异步 Stream 调度队列', explain: '后台独立 std::thread 通过 mutex + condition_variable 休眠等任务；主线程 submit() 塞进 Lambda 立即返回，模拟 CPU 异步向 GPU Stream 发射命令。' },
    ],
    terms: [
      { token: 'std::unique_lock + cv_.wait', meaning: '队列为空时让工作线程 0% CPU 休眠，有新请求立刻唤醒' },
      { token: 'std::move', meaning: '把大对象底层指针所有权零拷贝移交给接收方' },
      { token: 'RAII 析构归还', meaning: '靠 C++ 局部对象离开花括号自动调 ~析构函数释放资源' },
    ],
    watch: '上机用 g++ -O2 -std=c++17 -pthread 编译运行，观察最后 free_blocks 是否完整恢复为初始块数（零泄漏）。',
  },

  '0.3#2': {
    steps: [
      { part: '① CUDA_CHECK 宏与 Warp 规约', explain: '先定义防错宏包住每个 CUDA API；warp_reduce_sum 用 __shfl_down_sync 让 32 线程在寄存器里 5 步折半求和（完全不经共享内存）。' },
      { part: '② Block 级两级规约核函数', explain: '每个线程算自己那 1 个 a[idx]*b[idx]，先 Warp 内求和写入 __shared__ warp_sums[32]，__syncthreads() 等齐后由 0 号 Warp 把整块汇总并用 atomicAdd 写回全局结果。' },
      { part: '③ Host 异步流发射闭环', explain: 'CPU 准备好 std::vector 后 cudaMalloc 显存、cudaMemcpyAsync 拷贝、三重尖括号 <<<blocks, 256, 0, stream>>> 启动核函数，最后同步回传校验。' },
    ],
    terms: [
      { token: '__shfl_down_sync', meaning: 'Warp 内 32 线程直接互相读寄存器，比走 Shared Memory 更快' },
      { token: '__syncthreads()', meaning: '同一 Block 所有线程必须全部走到这一行才准继续往下算' },
      { token: '<<<blocks, 256, 0, stream>>>', meaning: '启动核函数：网格块数、每块线程数、动态共享内存、所属异步流' },
    ],
    watch: '上机在 WSL2/Colab 用 nvcc 编译运行，确认输出精确等于 2000000.00，理解两级规约如何汇总百万元素。',
  },

  '0.4#1': {
    steps: [
      { part: '① 系统与 CPU/NUMA 盘点', explain: '依次跑 uname、lscpu、numactl --hardware，摸清内核版本、CPU 核数和内存条归属哪个 NUMA 节点。' },
      { part: '② 内存 / cgroup / 磁盘水位', explain: '查 free -h、/sys/fs/cgroup/memory.max（容器真实防 Exit 137 上限）和 df -h（防权重把盘撑爆）。' },
      { part: '③ GPU 与内核 OOM 案底', explain: '查 nvidia-smi 显存与温度，再用 dmesg | grep -i oom 排查最近是否发生过系统杀进程。' },
    ],
    terms: [
      { token: '/sys/fs/cgroup/memory.max', meaning: 'Docker/K8s 容器里真正生效的内存硬上限，超了就 Exit 137' },
      { token: 'numactl --hardware', meaning: '查看 CPU 插槽与内存距离矩阵，防跨路访存带宽腰斩' },
    ],
    watch: '上机在 WSL2 或云服务器跑一遍，把输出和自己电脑的硬件规格逐项对上号。',
  },

  '0.4#2': {
    steps: [
      { part: '① 安全头与带时间戳日志', explain: 'set -euo pipefail 保证任何一步报错立刻中止；用 ${BATCHES:-1 4 16 64} 支持外部传参覆盖默认值并建 logs/ 目录。' },
      { part: '② for 循环批量扫参 + tee', explain: '遍历每个 Batch Size，把 stdout/stderr 同时打到屏幕并追加保存进日志文件（实战只需替换循环内 1 行 python 命令）。' },
      { part: '③ grep 查错 + awk 一行统计', explain: '先用 grep -iE 扫描有没有 OOM/Traceback 报错，再用 awk 按 batch 分组直接算出平均与最大 TPOT 延迟。' },
    ],
    terms: [
      { token: 'set -euo pipefail', meaning: 'Bash 生产脚本保命三件套：遇错停、禁空变量、管道错也算错' },
      { token: '2>&1 | tee -a', meaning: '合并报错与正常输出，边看屏幕边追加落盘' },
      { token: 'awk split / END', meaning: '逐行切字段累加，读完整个日志在 END 块一次性打印汇总表' },
    ],
    watch: '上机试着传 BATCHES="1 8 32" ./bench_sweep_and_awk_report.sh，亲眼验证环境变量覆盖与 awk 分组排序。',
  },

  '1.1#1': {
    steps: [
      { part: '① 录入 4nm/5nm 物理能耗账单', explain: '列出单次 FP16 乘加（~0.2pJ）、片上 SRAM 读取（~5pJ）与片外 HBM 读取（~50pJ）的实测数量级差距。' },
      { part: '② 计算搬运与计算能耗比', explain: '算出把数据从 HBM 搬来算一次的能耗是计算本身的百倍，定量印证“计算几乎免费，数据搬运最烧电”。' },
    ],
    terms: [
      { token: 'pJ (皮焦 = 1e-12 J)', meaning: '芯片微架构衡量单次算术或单次访存能耗的标准单位' },
    ],
    watch: '上机把权重复用次数（Reuse Factor）从 1 改到 64，看数据复用如何把单次计算的均摊搬运能耗压低 64 倍。',
  },

  '1.2#1': {
    steps: [
      { part: '① 设定 H100 单 SM 硬件上限', explain: '把单 SM 的 65536 个 32-bit 寄存器、228KB 共享内存、最多 64 个活跃 Warp 写成常量。' },
      { part: '② 按寄存器/共享内存双木桶求短板', explain: '输入每个线程要用的寄存器数和每块共享内存，分别算出能塞进几个 Block，取最小值除以硬件上限就是 Occupancy。' },
    ],
    terms: [
      { token: 'Occupancy（占用率）', meaning: '单 SM 实际驻留的活跃 Warp 数 ÷ 硬件上限 64，过低藏不住访存延迟' },
    ],
    watch: '上机把单线程寄存器数从 32 改成 128，看 Occupancy 如何被寄存器池卡死直接腰斩到 25%。',
  },

  '1.2#2': {
    steps: [
      { part: '① 反例 bad_branch_kernel', explain: '用 (idx & 1) == 0 让相邻奇偶线程进不同分支，导致同一 Warp 的 32 条 Lane 被迫先算偶数（奇数空等）再算奇数，吞吐直接打对折。' },
      { part: '② 正例 good_branchless_kernel', explain: '改用 fmaxf(v, 0.0f) 直接映射成单条 GPU 硬件 max.f32 指令，零分支跳转，32 线程齐步满速执行。' },
    ],
    terms: [
      { token: 'idx & 1', meaning: '位运算判断奇偶（比 % 2 更快），在 Warp 内按奇偶分叉是最典型的分化反例' },
      { token: 'fmaxf(v, 0.0f)', meaning: '单精度无分支取最大值指令（ReLU 的最优 GPU 写法）' },
    ],
    watch: '上机在 WSL2/Colab 跑 nvcc --ptx -O3 warp_divergence_demo.cu，对比两段核函数生成的 PTX 跳转指令数量。',
  },

  '1.3#1': {
    steps: [
      { part: '① 拆解 H100 单 SM 乘加吞吐', explain: '从 132 个 SM × 每 SM 4 个 Tensor Core × 每周期 FP16 乘加数 × 1.83GHz 主频一路相乘，亲手还原官方标称 989 TFLOPS。' },
      { part: '② 戳破 2:4 稀疏翻倍宣传', explain: '把官方宣传的 1979 TFLOPS 除以 2 还原稠密真算力，提醒看芯片手册必须先剥离 Sparse 水分。' },
    ],
    terms: [
      { token: 'FMA (乘加 = 2 FLOPs)', meaning: 'a*b+c 一条指令完成 1 次乘 + 1 次加，算作 2 次浮点运算' },
    ],
    watch: '上机把 SM 数和主频换成你手头 RTX 4060 的参数，自己推算一次手头显卡的理论峰值。',
  },

  '1.3#2': {
    steps: [
      { part: '① 封装标准 GEMM 测速函数', explain: '先做 5 次 Warmup，再用 CUDA Event 跑 30 次矩阵乘，用 2*N³ / 耗时 算出实测有效 TFLOPS。' },
      { part: '② 4 组对照实验横评', explain: '依次测 FP32（关 TF32）、FP32（开 TF32）、BF16（4096 整除对齐）与 BF16（4097 破坏对齐），用实测数字展示 Tensor Core 与 16 倍数对齐威力。' },
    ],
    terms: [
      { token: 'allow_tf32 = True', meaning: '让 FP32 矩阵乘走 19-bit TF32 Tensor Core，精度几乎无感但快 3~5 倍' },
    ],
    watch: '上机看 RTX 4060 实测：对比 4096 vs 4097 的 TFLOPS 掉速，以及 BF16 相比裸 FP32 的倍数级飞跃。',
  },

  '1.4#1': {
    steps: [
      { part: '① 模拟脉动阵列填满与排空周期', explain: '对 128×128 与 256×256 脉动阵列，计算不同 Batch Size 下“水流填满传送带”的周期浪费比例。' },
      { part: '② 量化小 Batch 利用率塌方', explain: '直观打印当 Batch 远小于阵列边长时有效算力为何跌破 10%，解释 TPU 为何偏爱大 Batch 静态图。' },
    ],
    terms: [
      { token: 'MXU 128×128', meaning: 'Google TPU 里的二维乘加脉动阵列核心尺寸' },
    ],
    watch: '上机把 Batch 从 1 调到 256，观察 256×256 阵列何时才反超 128×128。',
  },

  '1.5#1': {
    steps: [
      { part: '① 录入各家芯片显存与带宽规格', explain: '把 H100、MI300X、昇腾 910B、Groq LPU 等芯片的单卡显存容量和带宽列成字典。' },
      { part: '② 按容量与目标延迟双约束算卡数', explain: '分别算出“装下 70B-FP8 权重最少要几张卡”以及“跑出 50 tok/s 带宽至少要几张卡”，对比容量墙与带宽墙差异。' },
    ],
    terms: [
      { token: 'math.ceil(weight / vram)', meaning: '向上取整求最少卡数（0.1 张卡也得买一整张）' },
    ],
    watch: '上机把模型体积改成 140GB（70B BF16），看为什么 SRAM 极快但容量仅 230MB 的 Groq 需要堆几百张卡。',
  },

  '1.6#1': {
    steps: [
      { part: '① 录入端侧芯片内存带宽与功耗', explain: '对比手机 LPDDR5X、笔记本统一内存 M3/M4 与独立显卡的真实内存带宽（GB/s）和热设计功耗（W）。' },
      { part: '② 算出 7B-INT4 理论极速与续航', explain: '用 带宽 ÷ 4.2GB 直接算出物理封顶吐字速度，并结合电池容量换算连续跑满载能撑几小时。' },
    ],
    terms: [
      { token: 'BW / Weight_GB', meaning: 'Decode 单并发的物理第一性原理极速上限（tok/s）' },
    ],
    watch: '上机把你手机或 Mac 的内存带宽代进去，验证和本地实跑 llama.cpp 速度是不是惊人一致。',
  },

  '1.7#1': {
    steps: [
      { part: '① 扫描不同片上 SRAM Tile 尺寸', explain: '循环遍历 Tile 边长（32 到 512），计算每个分块需要占多少片上 SRAM 以及能减少多少次 HBM 重复读取。' },
      { part: '② 寻找面积/能耗帕累托甜点', explain: '同时评估算力利用率与 HBM 搬运能耗，打印出既不撑爆 SRAM 又能把 HBM 带宽省下来的最优 Tile 尺寸。' },
    ],
    terms: [
      { token: 'DSE（设计空间探索）', meaning: '芯片架构师流片前扫参寻找性能/功耗/面积最优点的核心方法' },
    ],
    watch: '上机观察 Tile 大到一定程度后 HBM 流量降幅趋缓，体会为什么芯片不能无脑堆 SRAM。',
  },

  '1.8#1': {
    steps: [
      { part: '① 量化非合并访存浪费', explain: '对比 32 线程读连续地址（1 次 128B 事务）vs 跨步读（触发多次事务）导致的有效带宽暴跌。' },
      { part: '② 估算 CUDA Graph 省下的发射开销', explain: '把每层小算子 15μs 的 CPU Launch 延迟乘以 80 层，对比录成 1 张图后单步 Decode 的净提速比。' },
    ],
    terms: [
      { token: 'Coalesced Access（合并访存）', meaning: '同一 Warp 32 线程访问连续内存，硬件合并成极少次显存事务' },
    ],
    watch: '上机把层数改大、Batch 改小，观察 Launch 开销如何从配角变成吞掉 60% 延迟的主凶。',
  },

  '1.8#2': {
    steps: [
      { part: '① 非默认 Stream 强制 Warmup', explain: '先建独立 torch.cuda.Stream 跑 5 次前向，把 cuBLAS 句柄和显存池初始化完（这是录制 CUDA Graph 的铁律）。' },
      { part: '② 录制静态计算图', explain: '在 with torch.cuda.graph(g): 里把 20 层小 Linear 的全部 GPU 指令录进一张静态图 g。' },
      { part: '③ 原地 copy_() + replay() 对比测速', explain: '每次只把新数据原地拷进 static_x 再调 g.replay()，与普通 Eager 逐层发射做耗时和数值误差（0 误差）双对比。' },
    ],
    terms: [
      { token: 'static_x.copy_(new_x)', meaning: '原地覆写旧显存地址内容（绝对不能写 static_x = new_x 换指针！）' },
      { token: 'g.replay()', meaning: 'CPU 发 1 条总指令直接触发整张图在 GPU 连贯跑完' },
    ],
    watch: '上机看 RTX 4060 实测：Eager 约 0.38ms → CUDA Graph 约 0.15ms（2.4×+ 加速）且 max_diff=0.0。',
  },

  '2.1#1': {
    steps: [
      { part: '① 模拟 32×32 矩阵落进 32 个 SRAM Bank', explain: '用 (row * stride + col) % 32 算出每个元素所在的物理 Bank 编号。' },
      { part: '② 对比 stride=32 vs stride=33（+1 Padding）', explain: '统计按列读取时 32 个线程撞在同一个 Bank 上的最大冲突路数：stride=32 为 32-way 冲突，加 1 列变成 1-way 零冲突！' },
    ],
    terms: [
      { token: 'Bank Conflict', meaning: '多个线程同时读写同一个片上 SRAM 存储体，被迫排队串行执行' },
    ],
    watch: '上机确认 stride=32 输出冲突路数 32，stride=33 瞬间归 1，彻底吃透 +1 Padding 的数学魔力。',
  },

  '2.1#2': {
    steps: [
      { part: '① 声明带 +1 垫片的共享内存', explain: '__shared__ float tile[32][33] 多留 1 列空槽，让同一列上下元素错开 1 个 Bank。' },
      { part: '② 合并读 HBM → __syncthreads → 合并写 HBM', explain: '先让 threadIdx.x 沿输入矩阵行连续读进 tile，同步后交换 blockIdx.x/y 再沿输出矩阵行连续写出，做到读写双合并且零冲突。' },
    ],
    terms: [
      { token: 'tile[TILE][TILE + 1]', meaning: 'CUDA 面试最经典写法：花 3% 共享内存换 32 倍片上吞吐' },
    ],
    watch: '上机在 WSL2/Colab 用 nvcc -c 编译检查，重点合上屏幕默写 out_x/out_y 的坐标交换公式。',
  },

  '2.2#1': {
    steps: [
      { part: '① 按物理公式推算 HBM 带宽', explain: '用 单引脚速率(Gbps) × 1024-bit 位宽 ÷ 8 × 堆栈颗数，一步步算出 HBM2e → HBM3 → HBM3E → HBM4 的 TB/s 带宽。' },
      { part: '② 计算 12-Hi / 16-Hi 堆叠复利良率', explain: '用单层良率的 N 次方（y^12 vs y^16）展示为什么多堆几层 HBM 成本是指数级暴涨的。' },
    ],
    terms: [
      { token: '1024-bit 位宽', meaning: '单颗 HBM 靠硅中介层铺出上千根超宽并行导线，这就是带宽暴打 GDDR 的秘密' },
    ],
    watch: '上机把单层良率从 0.98 改成 0.95，亲眼感受 16 层堆叠后整颗良率的断崖式下跌。',
  },

  '2.2#2': {
    steps: [
      { part: '① 分配 256MB 大张量打穿 L2 Cache', explain: '故意建远大于 GPU L2 缓存的张量，防止测试数据全呆在缓存里测出虚高假带宽。' },
      { part: '② Warmup + 40 次 copy_ 测真实 GB/s', explain: '每次 y.copy_(x) 发生 1 读 + 1 写（共搬 512MB），用总字节数 ÷ CUDA Event 耗时得出显卡真实 HBM/GDDR 带宽天花板。' },
    ],
    terms: [
      { token: '2 * x.numel() * x.element_size()', meaning: 'copy_ 操作精确产生的总读写字节数（读原张量 + 写目标张量）' },
    ],
    watch: '上机记下你显卡的实测有效带宽（RTX 4060 Laptop 约 185–210 GB/s），这是你后续优化所有算子的 100% 标尺。',
  },

  '2.3#1': {
    steps: [
      { part: '① 用泊松/Murphy 良率模型算大芯片', explain: '代入晶圆缺陷密度 D0 和 800mm² 巨型单体面积，算出昂贵的报废率。' },
      { part: '② 对比 4 颗 215mm² Chiplet 拼接成本', explain: '加上 7.5% CoWoS 中介层封装损耗后，定量验证为什么 Blackwell/MI300 都必须拆成多颗小芯粒。' },
    ],
    terms: [
      { token: 'Reticle Limit (~858 mm²)', meaning: '光刻机单次曝光的物理面积极限，逼出 Chiplet 先进封装' },
    ],
    watch: '上机把缺陷密度 D0 调高一倍（模拟新工艺爬坡期），观察单体巨无霸成本为何崩盘。',
  },

  '2.4#1': {
    steps: [
      { part: '① 对比铜缆 / 可插拔光模块 / CPO 硅光能效', explain: '分别录入不同互连介质传输 1 bit 的能耗（pJ/bit）。' },
      { part: '② 换算 100 TB/s 万卡集群互连总功耗', explain: '把微小的 pJ/bit 乘以 100 TB/s 流量，换算出几十千瓦的震撼机柜电费，理解为什么 CPO 共封装光学势在必行。' },
    ],
    terms: [
      { token: 'CPO（共封装光学）', meaning: '把光引擎直接贴在芯片旁边，省掉长距离电走线的巨大发热' },
    ],
    watch: '上机对比铜互连 vs CPO 在 100 TB/s 下相差多少千瓦功耗。',
  },

  '2.5#1': {
    steps: [
      { part: '① 模拟 3D 堆叠温升引发的 DRAM 刷新加倍', explain: '温度超过 85℃ 后，DRAM 刷新周期被迫减半，既挤占有效带宽又进一步产热形成正反馈。' },
      { part: '② 估算高密度下的误码率 BER 冲击', explain: '结合软错误率与带宽折损，展示芯片架构师如何用 Python 快速做热-电-可靠性联合仿真。' },
    ],
    terms: [
      { token: 'tREFI（刷新间隔）', meaning: 'DRAM 电容漏电前必须补电的时间间隔，高温下会大幅缩短' },
    ],
    watch: '上机把环境温度调高 10℃，观察热正反馈如何吃掉可用显存带宽。',
  },

  '3.1#1': {
    steps: [
      { part: '① 用 struct 拆解 IEEE 754 32 位比特', explain: '把十进制浮点数打包成原始二进制，切片打印 1 位符号 + 8 位指数 + 23 位尾数。' },
      { part: '② 演示 ULP 精度间隔与 FP16 溢出', explain: '用 nextafter 展示大数处的精度变粗，并把超过 65504 的数塞进 FP16 亲眼看到它炸成 inf。' },
    ],
    terms: [
      { token: 'ULP（最小末位单位）', meaning: '相邻两个可表示浮点数之间的最小间距，数值越大间距越粗' },
    ],
    watch: '上机把输入改成 0.1 + 0.2 和 65520，直观看到二进制浮点的表示边界。',
  },

  '3.2#1': {
    steps: [
      { part: '① 计算微缩放 Block Scaling 实际存储位宽', explain: '以每 32 个 FP4（MXFP4）或 128 个 FP8 共享 1 个 8-bit 缩放因子，算出摊到每个参数的真实平均比特数（约 4.25 bit）。' },
      { part: '② 模拟分组量化与反量化误差', explain: '对比整张量共用 1 个 Scale vs 分块微缩放，证明细粒度 Scale 如何在 4-bit 下保住大模型精度。' },
    ],
    terms: [
      { token: 'MXFP4 / Block Scaling', meaning: '每 32 个极低精度数配 1 个共享指数缩放因子，大幅压缩离群值伤害' },
    ],
    watch: '上机把块大小从 32 改成 256，观察额外显存省了不到 0.2 bit 但误差明显变大。',
  },

  '3.2#2': {
    steps: [
      { part: '① 同一向量三精度同台对比', explain: '把包含 70000 的 FP32 向量分别转 FP16（70000 变 inf）与 BF16（稳稳保住），一秒看懂为什么训练必选 BF16。' },
      { part: '② 手写 FP8 E4M3 缩放量化 + 余弦验真', explain: '取 amax / 448.0 当 scale，映射到 [-448, 448] 转 torch.float8_e4m3fn，再反量化回来算余弦相似度。' },
    ],
    terms: [
      { token: 'torch.float8_e4m3fn', meaning: 'PyTorch 原生 8-bit 浮点类型（4位指数+3位尾数，上限 448）' },
    ],
    watch: '上机确认 FP8 压缩 4 倍后余弦相似度仍超过 0.998。',
  },

  '3.3#1': {
    steps: [
      { part: '① 制造带超大离群值的激活矩阵', explain: '故意把某一列通道放大几十倍，模拟 LLM 真实存在的 Activation Outliers 现象。' },
      { part: '② 对比直接 INT8 量化 vs SmoothQuant 迁移', explain: '直接量化时离群值撑大 Scale 把正常通道全压成 0；SmoothQuant 把难度除以 s 迁给权重乘以 s，输出数学等价但量化误差暴降。' },
    ],
    terms: [
      { token: 'Activation Outliers（离群值）', meaning: 'LLM 激活里少数固定通道数值比别人大百倍，是 INT8 量化翻车元凶' },
    ],
    watch: '上机把 alpha 在 0.3~0.7 间微调，体会如何在激活和权重之间分配量化难度。',
  },

  '3.3#2': {
    steps: [
      { part: '① 封装 3 行 Per-Channel 对称量化函数', explain: '沿指定维度求 amax / 127.0（带 clamp(min=1e-8) 防除零），round + clamp(-128, 127) 转 int8 再反量化。' },
      { part: '② 注入 80× 离群值跑 MSE 误差对比', explain: '对比裸 W8A8 矩阵乘与 SmoothQuant 等价变换后的 MSE，亲眼看到误差骤降 10 倍以上。' },
    ],
    terms: [
      { token: 'clamp(min=1e-8)', meaning: '量化代码保命习惯：防止全零通道算出 scale=0 导致除法炸出 NaN' },
    ],
    watch: '上机验证 SmoothQuant 变换后 MSE 降低倍数，并试着合上屏幕默写 3 行 quant_dequant_int8。',
  },

  '3.4#1': {
    steps: [
      { part: '① 设定芯片峰值算力与 HBM 带宽', explain: '算出硬件脊点 Ridge Point = Peak_FLOPS / Peak_BW（H100 约 295 FLOPs/Byte）。' },
      { part: '② 遍历 Batch 算术强度并画屋顶线', explain: '对每个 Batch 算出 Linear 层的 FLOPs/Byte，和脊点一比自动判定是 Memory-Bound 还是 Compute-Bound 以及理论 MFU 上限。' },
    ],
    terms: [
      { token: 'Arithmetic Intensity（算术强度）', meaning: '每从显存搬 1 字节能做几次浮点运算；决定卡在算力还是带宽的唯一指标' },
    ],
    watch: '上机观察 Batch 要涨到多大，算术强度才能越过脊点真正用满 Tensor Core。',
  },

  '3.5#1': {
    steps: [
      { part: '① 录入 Llama-3 70B 完整架构参数', explain: '把层数 80、隐藏维 8192、KV 头数 8、词表等真实 config 写成参数字典。' },
      { part: '② 一键出全套物理账单', explain: '自动算出静态权重 GB、每 Token KV Cache 字节数、单步 Prefill FLOPs、TTFT 下界与单并发 Decode 理论极速。' },
    ],
    terms: [
      { token: 'n_kv_heads = 8', meaning: 'GQA 8:1 共享键值头，让 KV Cache 显存直接缩小为 MHA 的 1/8' },
    ],
    watch: '上机把参数换成 Qwen2.5-7B 或你自己关心的模型，核对结果是否与 Lab 1 模拟器完全一致。',
  },

  '3.6#1': {
    steps: [
      { part: '① 配置 schedule(wait=1, warmup=2, active=3)', explain: '让 Profiler 跳过前 3 步冷启动，只精准录 3 步稳态，避免把显存和磁盘撑爆。' },
      { part: '② 同时录 CPU 与 CUDA 并导出 Trace', explain: '循环里每步调 prof.step() 推进状态机，结束后打印 Self CUDA Top 榜并导出可拖进 Perfetto 的 Chrome Trace JSON。' },
    ],
    terms: [
      { token: 'prof.step()', meaning: '每跑完 1 步必须调用它，否则 schedule 永远停在 wait 阶段录不到数据' },
      { token: 'self_cuda_time_total', meaning: '剔除子算子嵌套后的净 GPU 耗时，抓热点必须按这列排序' },
    ],
    watch: '上机跑完后把生成的 trace.json 拖进 https://ui.perfetto.dev，练一次用 WASD 缩放看 GPU 轨。',
  },

  '3.7#1': {
    steps: [
      { part: '① 建立 BF16 / FP8 / W4A16 物理模型', explain: '分别设定三种精度的权重体积、有效算力系数（注意 W4A16 仍走 FP16 计算）与反量化开销。' },
      { part: '② 横向扫描 Batch 找选型拐点', explain: '小 Batch 带宽墙时 W4A16 体积最小最快；大 Batch 算力墙时 FP8 凭借原生 2× Tensor Core 算力反超 W4A16。' },
    ],
    terms: [
      { token: 'W4A16 vs FP8 (W8A8)', meaning: 'W4A16 省带宽适合小并发，FP8 算力翻倍适合中高并发线上服务' },
    ],
    watch: '上机盯紧 Batch 增大过程中 W4A16 被 FP8 反超的临界并发数（拐点）。',
  },
};
