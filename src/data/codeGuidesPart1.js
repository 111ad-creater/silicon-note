/**
 * Curriculum Code Block Usage Guides — Part 1 (Modules 0–4, 28 code blocks).
 * Each entry provides:
 * - envTag: concise environment badge
 * - envTone: 'ok' | 'accent' | 'warn' | 'd3' | 'neutral'
 * - purpose: what this script/command does and what insight it proves
 * - requirements: exact OS / Python / package / GPU / CLI prerequisites
 * - steps: concrete step-by-step instructions to run and experiment
 * - verifyTip: expected output or key phenomenon to verify
 */

export const CURRICULUM_CODE_GUIDES_PART1 = {
  '0.1#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '自动体检当前电脑的操作系统、CPU/内存、NVIDIA GPU（含显存与 BF16 原生支持）、关键 Python 库（numpy/torch/triton/vllm/torch_npu）及 CLI 工具，一键给出全站 4 类课程代码的就绪结论。',
    requirements:
      '仅需任意系统（Windows / macOS / Linux / WSL2）已安装 Python 3.8+，无需显卡、无需预先安装任何第三方库。',
    steps: [
      '点击右上角「复制代码」，在你的实验目录（例如 `D:\\silicon-lab`）新建文件 `check_silicon_env.py` 并粘贴保存。',
      '在终端进入该目录，直接运行 `uv run python check_silicon_env.py`（若未装 uv 则运行 `python check_silicon_env.py`）。',
      '对照终端打印的 `[OK]` / `[待装]` / `[转云]` / `[需Linux+N卡]` 结论，按需安装对应依赖或切换云端环境。',
    ],
    verifyTip:
      '预期 1 秒内输出 4 类代码的体检结果；若本机已有 NVIDIA RTX 40 系显卡且装好 CUDA 版 PyTorch，类别①与②均会显示 `[OK]`。',
  },

  '0.2#1': {
    envTag: 'Python + NumPy / PyTorch（有卡无卡均可跑）',
    envTone: 'accent',
    purpose:
      '直观验证两大 PyTorch 底层真相：① 对比 `transpose` 零拷贝视图（`data_ptr` 不变）与 `.contiguous()` 触发整块物理拷贝的指针差异；② 在 NVIDIA GPU 上实测“不加 synchronize 裸计时”与 `torch.cuda.Event` 真耗时相差数十倍的异步计时骗局。',
    requirements:
      '装有 `torch`（或仅装 `numpy`）的任意 Windows / macOS / Linux 电脑均可跑第 1 段；有 CUDA 显卡（如本机 Windows RTX 4060 或免费 Colab T4）时自动激活第 2 段异步计时对比。',
    steps: [
      '点击「复制代码」，在实验目录（如 `D:\\silicon-lab`）保存为 `tensor_memory_and_async_lab.py`。',
      '在终端执行 `uv run python tensor_memory_and_async_lab.py`（或 `python tensor_memory_and_async_lab.py`）。',
      '核对输出：`x` 与 `xt` 的 `ptr` 数值完全相同（零拷贝），而 `xc` 的 `ptr` 改变；若在 N 卡上运行，对比“错误裸计时”与“CUDA Event 真耗时”的巨大倍率差。',
    ],
    verifyTip: '在 RTX 4060 上裸计时常低至 `0.02–0.1 ms`，而硬件 Event 实测 `4096×4096` 矩阵乘需数毫秒，差值常超 20× 以上。',
  },

  '0.3#1': {
    envTag: 'C++17 源码（g++ / clang++ / WSL2）',
    envTone: 'warn',
    purpose:
      '用不到 80 行现代 C++17 跑通推理引擎后端三大核心骨架：启动预分配的 O(1) 定长块内存池（`FixedBlockPool`）、离开作用域自动归还防泄漏的 RAII 守卫（`ScopedBlock`），以及 Host 生产者 + GPU 后台线程异步消费的 Stream 命令队列。',
    requirements:
      '需要任意支持 C++17 的编译器（Linux / WSL2 下 `g++`，macOS 下 `clang++`，或 Windows MinGW / MSVC）；无需 GPU 即可在 CPU 上跑通整套并发与内存池机制。',
    steps: [
      '点击「复制代码」，保存为 `mini_mempool_and_stream.cpp`。',
      '在 Linux / WSL2 终端先确认 `g++ --version`（若未装则执行 `sudo apt update && sudo apt install -y g++`）。',
      '编译并运行：`g++ -O2 -std=c++17 -pthread mini_mempool_and_stream.cpp -o mini_engine && ./mini_engine`（Windows MSVC 开发者命令行用 `cl /EHsc /std:c++17 mini_mempool_and_stream.cpp`）。',
      '尝试在 `main()` 中多借超过 4 个块（`num_blocks=4`），亲手观察内存池返回 `-1` 的 OOM 保护与 RAII 自动归还机制。',
    ],
    verifyTip: '终端依次打印后台 `[GPU Stream]` 异步消费两个 KV 块的地址，以及退出作用域后 `[Host] 所有 KV 块已通过 RAII 零泄漏归还！`。',
  },

  '0.4#1': {
    envTag: 'Linux / WSL2 系统体检脚本',
    envTone: 'warn',
    purpose:
      '一键完成新拿到一台 Linux / WSL2 GPU 服务器后的 10 秒全景体检：核查内核与 CPU 核数、内存与磁盘余量、Docker cgroup v2 CPU 限流统计、NUMA 拓扑、近期 Linux OOM Killer（Exit 137）案底及显卡驱动与端口监听。',
    requirements: '需在 Linux 服务器或 Windows WSL2（Ubuntu）终端运行；原生 Windows PowerShell 不可直接跑 bash 脚本。',
    steps: [
      '点击「复制代码」，在 Linux / WSL2 终端中保存为 `linux_ai_infra_survival.sh`。',
      '赋予执行权限并运行：`chmod +x linux_ai_infra_survival.sh && ./linux_ai_infra_survival.sh`（或直接 `bash linux_ai_infra_survival.sh`）。',
      '重点核对输出中的 4 项关键指标：`free -h` 可用内存、`df -h` 磁盘余量、`nr_throttled` 限流次数以及 `nvidia-smi` 显存容量与驱动版本。',
    ],
    verifyTip: '脚本自带容错（未装 `numactl` 或无 `dmesg` 权限时自动跳过不报错），适合每次新租云卡后第一时间运行建档。',
  },

  '1.1#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '从 4nm/5nm 工艺第一性原理定量对比 FP16 算术、CPU 控制调度与片外 HBM 搬运的能耗倍率（最高 112 倍差距），并演示当 Kernel 执行时间短于 CPU 发射耗时时 GPU 利用率如何被 CPU-Bound 卡死。',
    requirements: 'Python 3.8+ 标准库即可，Windows / macOS / Linux 任意无卡笔记本均可在 1 秒内运行。',
    steps: [
      '点击「复制代码」，在实验目录保存为 `silicon_ppa_first_principles.py`。',
      '在终端执行 `uv run python silicon_ppa_first_principles.py`（或 `python silicon_ppa_first_principles.py`）。',
      '尝试把代码中的 `gpu_kernel_exec_us` 从 `3.5` 改成 `0.8` 或 `20.0` 重新运行，观察小算子与大算子下的 GPU 有效活跃度上限变化。',
    ],
    verifyTip: '默认参数会打印“片外 HBM3 读 16-bit 为 FP16 MAC 的 112.5x 能耗”，以及 CPU-Bound 导致 GPU 活跃度上限仅 43.8%。',
  },

  '1.2#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '基于 NVIDIA H100 单 SM 物理上限（64 Warps / 65,536 寄存器 / 228 KB 共享内存），自动计算不同 Block 线程数、每线程寄存器数和 SMEM 占用下的理论 Occupancy，并指出真正的短板木桶（Regs / SharedMem / WarpLimit）。',
    requirements: 'Python 3.8+ 标准库，无需 GPU 或任何第三方依赖。',
    steps: [
      '点击「复制代码」，保存为 `sm_occupancy_calc.py`。',
      '在终端运行 `uv run python sm_occupancy_calc.py`（或 `python sm_occupancy_calc.py`）。',
      '在文件末尾新增一行调用，例如 `calc_occupancy(256, 64, 96)`，反复修改寄存器数与 SMEM 大小，观察瓶颈如何在三类资源间切换。',
    ],
    verifyTip: '默认 3 组用例分别输出 100.0%（Elementwise）、25.0%（Regs 瓶颈）与 6.2%（SharedMem 瓶颈）。',
  },

  '1.3#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '从 H100 SXM5 的 132 个 SM、每 SM 4 个第 4 代 Tensor Core 及每周期 MAC 数出发，手算反推出官方规格表中的 FP32 / TF32 / BF16 / FP8 Dense 与 2:4 Sparse 峰值 TFLOPS，戳破营销口径中的稀疏翻倍幻觉。',
    requirements: 'Python 3.8+ 标准库，任意电脑直接运行。',
    steps: [
      '点击「复制代码」，保存为 `h100_tensor_core_math.py`。',
      '在终端执行 `uv run python h100_tensor_core_math.py`。',
      '可将 `sm_count` 与 `boost_clock_ghz` 改为你手头显卡的参数（如 RTX 4060 Laptop 24 SM / 2.37 GHz），反算自己显卡的理论算力。',
    ],
    verifyTip: '在 1.83 GHz 下，BF16 Dense 算得约 989.4 TFLOPS、FP8 Dense 约 1978.9 TFLOPS，与 NVIDIA 官方白皮书高度一致。',
  },

  '1.4#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '量化对比 Google TPU v4/v5p（128×128 脉动阵列）与 TPU v6e Trillium（256×256 脉动阵列）在不同 Batch 大小下的斜波填充/排空时间利用率，直观看清大阵列对小 Batch 的“挑食”效应。',
    requirements: 'Python 3.8+ 标准库，零外部依赖，任意设备可直接运行。',
    steps: [
      '点击「复制代码」，保存为 `systolic_array_utilization.py`。',
      '在终端执行 `uv run python systolic_array_utilization.py`。',
      '对比输出表中 `M=16`、`M=128` 与 `M=2048` 两段数据，理解为何 TPU 在大 Batch Prefill/训练吃香，而 Batch=1 Decode 利用率暴跌。',
    ],
    verifyTip: '在 Batch=16 时，128×128 利用率仅 11.1%，而 256×256 更是低至 5.9%（94.1% 周期空转）。',
  },

  '1.5#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '横向核算部署 Llama-3 70B（FP8 ≈ 70 GB）在 H100、AMD MI300X、昇腾 910B 与 Groq LPU 上各需最少几张卡、聚合带宽多大，以及 Batch=1 时的带宽封顶吐字速度。',
    requirements: 'Python 3.8+ 标准库（仅用 `math`），任意电脑即跑。',
    steps: [
      '点击「复制代码」，保存为 `multi_vendor_decode_math.py`。',
      '在终端执行 `uv run python multi_vendor_decode_math.py`。',
      '可把 `model_gb = 70.0` 改成 `140.0`（70B BF16）或 `4.2`（7B INT4），重新运行对比各芯片平台的卡数门槛变化。',
    ],
    verifyTip: 'MI300X 凭借 192 GB 大显存可单卡装下 70B FP8，而 Groq LPU 因单芯片仅 230 MB SRAM 需要 359 颗机柜级级联。',
  },

  '1.6#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '核算在旗舰手机、普通轻薄本、车载 Orin AGX 与 Apple M4 Max 上运行 Qwen-7B INT4（~4.2 GB）的理论吐字上限（tok/s）与每 Token 能耗（J/tok），揭示端侧真正的瓶颈是热节流而非电池总容量。',
    requirements: 'Python 3.8+ 标准库，无需 GPU。',
    steps: [
      '点击「复制代码」，保存为 `edge_npu_bandwidth_math.py`。',
      '在终端执行 `uv run python edge_npu_bandwidth_math.py`。',
      '在 `devices` 列表中加入你自己的电脑参数（例如 `("RTX 4060 Laptop", 256.0, 85.0)`），立刻算出本机理论极限速度。',
    ],
    verifyTip: '旗舰手机虽仅 ~12.1 tok/s，但能耗低至 ~0.45 J/tok；M4 Max 凭 546 GB/s 统一内存带宽可达 ~97.5 tok/s。',
  },

  '1.7#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '运行一个微缩版架构设计空间探索（DSE）模拟器，扫描 5 组 GEMM Tile 尺寸 `(BM, BN, BK)`，定量输出双缓冲 SRAM 占用、HBM 总搬运流量、耗时、瓶颈归属（Compute vs HBM-Mem）及总能耗（mJ）。',
    requirements: 'Python 3.8+ 标准库，无需安装 SystemC 或 Timeloop 即可体验 DSE 权衡。',
    steps: [
      '点击「复制代码」，保存为 `mini_golden_dse.py`。',
      '在终端执行 `uv run python mini_golden_dse.py`。',
      '尝试修改 `SM_SRAM_KB = 228`（模拟增大或缩小片上 SRAM）或增加新的 `(bm, bn, bk)` 候选，观察最优能耗-时延帕累托点如何漂移。',
    ],
    verifyTip: 'Tile 过小（32×32×32）导致 HBM 流量暴涨卡内存墙，过大（256×256×64）虽然理论更省流量但超过单 SM 228 KB 物理上限被否决。',
  },

  '1.8#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '一站式手算 GPU 性能三大关键账本：Warp 合并访存不同 stride 的带宽利用率损耗、H100 单 SM Occupancy 的寄存器/共享内存木桶诊断，以及 8B 模型开启 CUDA Graph 对单步 Decode 的净提速。',
    requirements: 'Python 3.8+ 标准库，无需 NVIDIA GPU 即可运行。',
    steps: [
      '点击「复制代码」，保存为 `gpu_perf_budget.py`。',
      '在终端执行 `uv run python gpu_perf_budget.py`。',
      '把第 2 段的 `regs_per_thread = 96` 改为 `64` 或 `128`，或把第 3 段的算子数 `350` 改为 `800`，观察不同模型层数下 CUDA Graph 收益变化。',
    ],
    verifyTip: 'stride=32 按列访存会使有效带宽利用率暴跌至 12.5%；CUDA Graph 将 8B 单步 Decode 从 7.87 ms 压至 6.13 ms（约 1.28x 提速）。',
  },

  '2.1#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '模拟 32 线程 Warp 按列读取 32×32 FP32 共享内存矩阵，直观对比朴素行主序（32-way Bank Conflict 全撞死在 Bank 0）、Padding 补空列与 XOR Swizzle（零空间开销、完美 1-way 零冲突）的 Bank 命中分布。',
    requirements: 'Python 3.8+ 标准库（仅用 `collections.Counter`），任意电脑运行。',
    steps: [
      '点击「复制代码」，保存为 `sram_bank_conflict_sim.py`。',
      '在终端执行 `uv run python sram_bank_conflict_sim.py`。',
      '把公式里的列号 `0` 改为 `5` 或 `17` 重新验证，确认 XOR Swizzle `(r * 32 + (col ^ r)) % 32` 对任意列都保持 1-way 零冲突。',
    ],
    verifyTip: '输出 3 行对比：朴素布局 32-way 冲突（全命中 Bank 0），Padding 与 XOR Swizzle 均为 1-way 零冲突。',
  },

  '2.2#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '用单栈位宽 × 引脚速率 × 栈数第一性原理反推 A100/H100/H200/B200 及下一代 HBM4 的总带宽，并计算 4-Hi 到 16-Hi 3D 堆叠下良率复利相乘导致的报废率悬崖。',
    requirements: 'Python 3.8+ 标准库，无需显卡或额外依赖。',
    steps: [
      '点击「复制代码」，保存为 `hbm_bw_yield_math.py`。',
      '在终端执行 `uv run python hbm_bw_yield_math.py`。',
      '尝试把复利公式里的 `0.985`（单层 DRAM Die 良率）降为 `0.97`，感受 16-Hi 良率如何瞬间跌穿 50%。',
    ],
    verifyTip: '在单层 98.5% × 键合 99.0% 假设下，4-Hi 综合良率 90.4%，而 16-Hi 直接掉到 66.8%（报废率 33.2%）。',
  },

  '2.3#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '使用半导体业界经典 Murphy 良率模型与 300mm 晶圆切 Die 公式，定量比较 800 mm² 单体巨无霸芯片与 4×215 mm² Chiplet 方案（含 7.5% D2D PHY 面积税）的良率与单系统前道裸片成本。',
    requirements: 'Python 3.8+ 标准库（仅用 `math`），任意设备直接跑。',
    steps: [
      '点击「复制代码」，保存为 `chiplet_yield_economics.py`。',
      '在终端执行 `uv run python chiplet_yield_economics.py`。',
      '尝试把缺陷密度 `d0_per_cm2=0.09` 调高到 `0.25`（模拟新制程爬坡期），观察 Chiplet 的成本优势如何进一步拉大。',
    ],
    verifyTip: '默认参数下，4 颗 Chiplet 单 Die 良率显著高于 800 mm² 单体大 Die，即使多付 7.5% 面积税，等效前道裸片总成本仍明显更低。',
  },

  '2.4#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '基于“1 pJ/bit × 1 Tbps = 1 W”物理换算关系，核算在 100 TB/s（800 Tbps）集群互连流量下，从片上 SRAM、硅桥 UCIe、HBM3e 到 CPO 共封装光学与传统可插拔光模块的纯搬运功耗（kW）。',
    requirements: 'Python 3.8+ 标准库，零依赖运行。',
    steps: [
      '点击「复制代码」，保存为 `interconnect_energy_wall.py`。',
      '在终端执行 `uv run python interconnect_energy_wall.py`。',
      '修改 `traffic_tbps` 为你关心的集群截面带宽，直观换算换用 CPO 后可为机柜腾出多少千瓦 GPU 供电配额。',
    ],
    verifyTip: '800 Tbps 流量走传统 800G 可插拔光模块需 25.6 kW，而 CPO（4.5 pJ/bit）仅需 3.6 kW，净省 22 kW。',
  },

  '2.5#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '用一维串联热阻模型评估 3D Logic-under-DRAM 堆叠中底层逻辑热量穿过 DRAM 层时是否触发 85°C 刷新率翻倍警报，并演示存算一体硬件 1% 模拟噪声注入对内积结果的相对误差冲击。',
    requirements: 'Python 3.8+ 标准库（仅用 `random`），无需仿真软件。',
    steps: [
      '点击「复制代码」，保存为 `co_sim_thermal_ber.py`。',
      '在终端执行 `uv run python co_sim_thermal_ber.py`。',
      '调整 `thermal_check` 的 `p_logic_w` 寻找刚好卡在 `T_DRAM = 85.0°C` 的功率红线，并把噪声 `sigma=0.08` 改成 `0.02` 观察误差收敛。',
    ],
    verifyTip: 'Logic=145 W、DRAM=20 W 时 `T_DRAM` 飙至 91.2°C，触发 2x 刷新率导致有效带宽直掉 12%。',
  },

  '3.1#1': {
    envTag: 'Python + NumPy',
    envTone: 'accent',
    purpose:
      '比特级拆解 IEEE 754 FP32 的符号/指数/尾数位，并用 NumPy 真实复现 FP16 在 2048 处 ULP 暴涨导致的“2048 + 0.5 仍等于 2048”吞噬现象、65504 溢出成 `inf`，以及各精度乘法器硅面积比例。',
    requirements: '需安装 Python 3.8+ 与 `numpy`（无需 GPU，CPU 毫秒级运行）。',
    steps: [
      '若尚未安装 NumPy，先在项目环境运行 `uv pip install numpy`（或 `pip install numpy`）。',
      '点击「复制代码」，保存为 `ieee754_lab.py`。',
      '执行 `uv run python ieee754_lab.py`，观察终端打印的比特串、`inf` 溢出警告及相对 FP32 乘法器面积占比。',
    ],
    verifyTip: '预期看到 `FP16 2048 + 0.5 = 2048.0`、`65504 + 32 = inf`，以及 FP8-E4M3 乘法器面积仅为 FP32 的约 2.8%。',
  },

  '3.2#1': {
    envTag: 'Python + NumPy',
    envTone: 'accent',
    purpose:
      '精确核算 70B 模型在 BF16、FP8-Block128、OCP MXFP4 与 NVIDIA NVFP4 下包含缩放因子元数据（Scale Overhead）的真实显存体积，并用随机局部权重块验证 NVFP4（Block=16）局部缩放的低量化误差。',
    requirements: '需安装 Python 3.8+ 与 `numpy`（纯 CPU 运行，无需 GPU）。',
    steps: [
      '确保环境已装 `numpy`（`uv pip install numpy`）。',
      '点击「复制代码」，保存为 `microscaling_math.py`。',
      '运行 `uv run python microscaling_math.py`，对比 4 种格式的 70B 权重显存占用与 NVFP4 局部量化 L2 相对误差。',
    ],
    verifyTip: '70B NVFP4 含元数据仅约 39.38 GB（单张 80 GB 卡轻松装下），且 16-elem Block 局部量化相对误差通常仅约 7%–12%。',
  },

  '3.3#1': {
    envTag: 'Python + NumPy',
    envTone: 'accent',
    purpose:
      '用 25 行 NumPy 构造含 60× 激活离群值（Outlier）的矩阵乘，直观复现朴素 W8A8 INT8 量化如何被单个异常通道毁掉精度，以及 SmoothQuant 通过数学等价缩放因子迁移难度后误差暴降的效果。',
    requirements: '需安装 Python 3.8+ 与 `numpy`（纯 CPU 运行，无需显卡）。',
    steps: [
      '确保环境已装 `numpy`（`uv pip install numpy`）。',
      '点击「复制代码」，保存为 `smoothquant_demo.py`。',
      '运行 `uv run python smoothquant_demo.py`；随后可修改 `alpha = 0.5` 为 `0.0`、`0.25`、`0.75`、`1.0`，观察平滑系数对误差曲线的影响。',
    ],
    verifyTip: '固定随机种子 42 下，朴素 INT8 相对误差往往远高于 SmoothQuant，SmoothQuant 迁完难度后输出误差大幅下降。',
  },

  '3.4#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '为 Llama-3 70B FFN 投影层（K=8192, N=28672）在 H100 BF16/FP8 下计算 Batch=1 到 2048 的算术强度（AI）、Roofline 脊点（Ridge Point）、理论算力上限与最高可达 MFU，判定何时从 Memory-Bound 跨入 Compute-Bound。',
    requirements: 'Python 3.8+ 标准库，零依赖，任意电脑 1 秒跑完。',
    steps: [
      '点击「复制代码」，保存为 `roofline_calc.py`。',
      '运行 `uv run python roofline_calc.py`。',
      '尝试修改 `H100_HBM_BW` 与 `CONFIGS` 为其他 GPU（如 RTX 4090：1.008 TB/s, BF16 330 TF），对比不同硬件的 Roofline 拐点差异。',
    ],
    verifyTip: 'H100 BF16 脊点约 295 FLOPs/B，FP8 脊点飙升至 591 FLOPs/B；Batch=1 时两者的理论 MFU 天花板都不到 1%。',
  },

  '3.5#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '可执行版大模型推理“纸面算账”计算器：输入 GPU 卡数、精度、Batch 与上下文长度，一键算出 Llama-3 70B 的权重显存、KV Cache 占用、是否 OOM、Prefill TTFT、Decode TPOT 与系统总吞吐。',
    requirements: 'Python 3.8+ 标准库，无需 GPU。',
    steps: [
      '点击「复制代码」，保存为 `llm_paper_math.py`。',
      '运行 `uv run python llm_paper_math.py`。',
      '在脚本底部按相同格式新增一行 `analyze_serving(...)` 填入你的目标卡型与并发数，部署前先算出显存红线与吞吐天花板。',
    ],
    verifyTip: '第 2 组（2×H100 BF16, B=32, S=8192）会精准预警 `OOM!`，而第 3 组切到 FP8 后瞬间装下且速度近乎翻倍。',
  },

  '3.6#1': {
    envTag: 'PyTorch + NVIDIA GPU',
    envTone: 'accent',
    purpose:
      '工程级 PyTorch Profiler 标准模板：用 `schedule(wait=1, warmup=2, active=2)` 剔除冷启动噪声，打印按 GPU 耗时排序的 Top-10 算子榜并导出 `trace_steady.json` 供 Perfetto 可视化排查时间轴空隙。',
    requirements:
      '需要 NVIDIA GPU（支持 BF16，如 RTX 30/40/50 系或 A100/H100；T4 等旧卡请把 `.bfloat16()` 与 `dtype=torch.bfloat16` 改为 `float16`）以及已安装 CUDA 版 `torch`。Windows 8GB RTX 4060 可直接运行！',
    steps: [
      '确认 CUDA PyTorch 就绪（参考 0.1 节，如 `uv run python -c "import torch; print(torch.cuda.is_available())"` 输出 `True`）。',
      '点击「复制代码」，保存为 `profile_transformer.py` 并运行 `uv run python profile_transformer.py`。',
      '终端会打印 Top-10 CUDA 算子耗时表，同时在当前目录生成 `trace_steady.json`。',
      '浏览器打开 `https://ui.perfetto.dev`，把 `trace_steady.json` 拖进页面即可放大查看 CPU 发射流与 GPU CUDA Stream 间的气泡。',
    ],
    verifyTip: '首次运行需 2–5 秒加载 CUDA 上下文；成功时当前目录会出现几 MB 大小的 `trace_steady.json` 且无报错。',
  },

  '3.7#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '对比 BF16、FP8 (W8A8)、AWQ (W4A16) 与 Blackwell NVFP4 在 70B 模型上的权重显存、Batch=1 Decode 理论吐字速度与 4K Prefill 耗时，揭示 W4A16 为何在 Decode 省显存提速却在长 Prefill 因反量化变慢。',
    requirements: 'Python 3.8+ 标准库，无需显卡与任何依赖。',
    steps: [
      '点击「复制代码」，保存为 `quant_decision_math.py`。',
      '在终端执行 `uv run python quant_decision_math.py`。',
      '可修改 `params_b = 70.0` 为 `8.0` 或 `32.0`，快速辅助自己项目在 FP8 与 AWQ 之间做量化选型。',
    ],
    verifyTip: '输出表格中 AWQ 权重仅 35 GB、Decode 很快，但 4K Prefill 耗时因 1.28× 反量化税反而慢于 BF16 与 FP8。',
  },

  '4.1#1': {
    envTag: 'Linux / WSL2 + NVIDIA GPU',
    envTone: 'warn',
    purpose:
      '两步掀开 AI 软件栈底盖：第 1 段用 PyTorch Profiler 打印一次 `x @ w` 在底层真实调度的 cuBLASLt SASS 内核名；第 2 段演示用 `nvcc` 与 `cuobjdump` 导出并反汇编 CUDA 源码的虚拟汇编 PTX 与真实机器码 SASS。',
    requirements:
      '第 1 段仅需装好 CUDA 版 PyTorch 的任意 NVIDIA GPU（Windows PowerShell 改用双引号或存成 `.py` 即可跑）；第 2 段需安装 NVIDIA CUDA Toolkit（含 `nvcc` 和 `cuobjdump`），并准备任意 `.cu` 源文件。',
    steps: [
      '先跑第 1 段：在 Linux/WSL2 终端直接粘贴第 8–16 行执行（Windows PowerShell 建议把里面的 7 行 Python 保存为 `inspect_aten.py` 后运行 `uv run python inspect_aten.py`）。',
      '跑第 2 段前，先新建最小测试文件 `kernel.cu`（含一个简单 `__global__ void add(...)`），确认终端运行 `nvcc --version` 有输出。',
      '按本机显卡架构调整 `-arch=` 参数（RTX 4060/4090 用 `sm_89`，A100 用 `sm_80`，H100 用 `sm_90a`），依次执行 `nvcc` 与 `cuobjdump --dump-sass` 命令。',
    ],
    verifyTip: '第 1 段输出表格中能看到 `nvjet_...` 或 `sm89/sm90_xmma_gemm_bf16` 等真实底层矩阵乘内核名；第 2 段能看到 `HMMA`/`LDG`/`STG` 汇编指令。',
  },

  '4.2#1': {
    envTag: 'Linux / WSL2 + NVIDIA GPU',
    envTone: 'warn',
    purpose:
      '用 30 行 OpenAI Triton 手写生产级融合算子 `Fused RMSNorm`：每个 Program 承包一行 Token，一次性把数据读入片上 SRAM 完成平方均值归约与缩放后再写回，将 HBM 往返从多趟压到理论极限。',
    requirements:
      '需要 Linux 或 Windows WSL2 + NVIDIA GPU + CUDA 版 `torch` + `triton`（官方 Triton 暂不支持原生 Windows）。本段为算子与封装函数定义，运行需在末尾追加 4 行调用测试代码。',
    steps: [
      '在 Linux / WSL2 的 CUDA 环境中确认已安装 Triton（`pip install triton` 或使用 PyTorch 自带版本）。',
      '点击「复制代码」，保存为 `triton_rmsnorm.py`。',
      '在文件末尾追加 4 行驱动代码再保存：\n`if __name__ == "__main__": x = torch.randn(1024, 4096, device="cuda", dtype=torch.bfloat16); w = torch.ones(4096, device="cuda", dtype=torch.bfloat16); y = triton_rmsnorm(x, w); print("OK:", y.shape, y.mean().item())`',
      '在终端执行 `python triton_rmsnorm.py`，首次会触发 JIT 编译耗时约 1–2 秒，随后输出张量形状与均值校验。',
    ],
    verifyTip: '正常运行时会打印 `OK: torch.Size([1024, 4096])`，且与 PyTorch 原生 RMSNorm 对比最大误差在 BF16 精度内（< 1e-2）。',
  },

  '4.3#1': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '用带宽第一性原理定量算清 `Residual Add + RMSNorm + FP8 Cast` 拆成 3 个独立 Kernel 与融合成 1 个 Triton Kernel 之间的 HBM 读写总量与耗时差，直观解释算子融合为何能直接提速近 2 倍。',
    requirements: 'Python 3.8+ 标准库，零依赖，任意电脑直接运行。',
    steps: [
      '点击「复制代码」，保存为 `fusion_bandwidth_math.py`。',
      '在终端执行 `uv run python fusion_bandwidth_math.py`。',
      '把 `B, S = 32, 2048` 改成 `B, S = 1, 1`（模拟单步小 Decode），重新观察 `launch_us` CPU 发射开销占比如何反客为主。',
    ],
    verifyTip: '默认场景下未融合需搬运 3.49 GB（~1244 us），融合后直降为 1.88 GB（~666 us），提速约 1.87x。',
  },

  '4.4#1': {
    envTag: 'Linux / WSL2 + NVIDIA GPU',
    envTone: 'warn',
    purpose:
      '生产级双技能模板：一方面用 `TORCH_LOGS="graph_breaks,recompiles"` 排查 `torch.compile` 的图断裂，另一方面完整示范标准 3 步手写 CUDA Graph（独立流 Warmup → Capture 录制 → 原地 `copy_` + `replay()` 零开销回放）。',
    requirements:
      '完整运行（含 `torch.compile` Inductor 后端）需 Linux / WSL2 + NVIDIA GPU + PyTorch 2.x。若在原生 Windows（如 RTX 4060）仅跑 CUDA Graph 部分，可把第 10 行改为 `compiled_layer = layer` 后直接执行！',
    steps: [
      '点击「复制代码」，保存为 `compile_and_cudagraph.py`。',
      '在 Linux / WSL2 下执行 `TORCH_LOGS="graph_breaks,recompiles" python compile_and_cudagraph.py`；若在原生 Windows，先将 `compiled_layer = torch.compile(...)` 临时改为 `compiled_layer = layer` 再跑 `uv run python compile_and_cudagraph.py`。',
      '可在末尾加一行 `torch.cuda.synchronize(); print("Replay OK:", static_y.shape)` 验证捕获与回放均无图断裂与内存分配报错。',
    ],
    verifyTip: '在 Linux/WSL2 下若无 `graph_breaks` 日志输出，说明整个 3 层 MLP 已被完整融合成单张静态计算图。',
  },

  '4.5#1': {
    envTag: 'PyTorch + NVIDIA GPU',
    envTone: 'accent',
    purpose:
      '异构算力 POC 验真扫频脚本：模拟真实 LLM 推理中高度不规则的 Batch 维度 `M = [1, 7, 16, 64, 256, 1024, 4096]`，实测每个形状的延迟、算力 TFLOPS 与估算带宽 GB/s，戳穿“只调优 4096 方阵”的伪兼容芯片。',
    requirements:
      '需要 NVIDIA GPU + CUDA 版 `torch`（需约 1.2 GB 显存，Windows 本机 8 GB RTX 4060 可直接运行；旧卡不支持 BF16 时把 `torch.bfloat16` 改为 `torch.float16`）。测昇腾 NPU 时可加 `import torch_npu` 并改 `device="npu"`。',
    steps: [
      '点击「复制代码」，保存为 `cuda_compat_audit.py`。',
      '在终端执行 `uv run python cuda_compat_audit.py`（约需 5–10 秒完成全部 7 档 M 扫频）。',
      '重点对比 `M=7`（非对齐奇数 Batch）与 `M=16`、`M=4096` 的实测带宽与 TFLOPS，看是否出现悬崖式暴跌。',
    ],
    verifyTip: '在健康的 CUDA 显卡上，`M<=64` 时 `Est BW` 应逼近显卡标称显存带宽的 60%–85%，`M=4096` 时 `Achieved TF` 逼近实效算力峰值。',
  },

  '4.6#1': {
    envTag: '昇腾 NPU / CANN 环境',
    envTone: 'd3',
    purpose:
      '华为昇腾（Ascend 910B + CANN）实战调优模板：演示如何把易回退的朴素 RMSNorm 替换为原生融合算子 `torch_npu.npu_rms_norm`，并用 `torch_npu.profiler` 采集 Cube/Vector/MTE 流水线指标导出至 MindStudio Insight 排障。',
    requirements:
      '需在华为昇腾 NPU 服务器或云实例（如华为云 ModelArts / 昇腾社区 Notebook，已预装 CANN 与 `torch_npu`）上运行；普通 NVIDIA 显卡或无卡电脑建议精读代码结构。',
    steps: [
      '登录昇腾 NPU 环境，先执行 `python3 -c "import torch, torch_npu; print(torch.npu.is_available())"` 确认驱动与 CANN 正常。',
      '点击「复制代码」，保存为 `ascend_npu_tuning.py`，执行 `python3 ascend_npu_tuning.py`。',
      '运行完成后在当前目录生成 `./ascend_prof_out`，下载该目录并用本地 MindStudio Insight 打开，检查 Cube/Vector 并行度与是否存在高频 H2D/D2H 回退。',
    ],
    verifyTip: '无昇腾硬件时不必强跑，重点记住三板斧：原生融合算子替换 + `PipeUtilization` 流水抓包 + 推理开启 ACLGraph。',
  },

  '4.7#1': {
    envTag: 'Linux / WSL2 + NVIDIA GPU',
    envTone: 'warn',
    purpose:
      'AI 系统工程师 4 合 1 日常排障命令包：查 GPU-CPU/NIC 物理拓扑与 NUMA 亲和绑定、用 `py-spy` 零侵入抓取高 CPU 进程火焰图、查内核 `dmesg` 抓 Exit 137 OOM Killer，以及 3 行实测 Pageable vs Pinned Memory 的 PCIe DMA 带宽差。',
    requirements:
      '需 Linux 或 WSL2 环境（第 1–3 段为运维 CLI 命令，依赖 `nvidia-smi`、`numactl`、`py-spy`；第 4 段需 CUDA 版 `torch` 与至少 2 GB 空闲主机内存，Windows 本机可单独运行第 4 段 Python）。',
    steps: [
      '不要整段直接执行！按实际排障场景逐条复制运行。',
      '查拓扑：先跑 `nvidia-smi topo -m`，看 `NUMA Affinity` 列，再把第 2 条命令中的 `--cpunodebind=0` 改成对应节点号与真实模型名。',
      '抓火焰图：先用 `pip install py-spy` 安装，再用 `ps aux | grep python` 查到目标进程号替换 `<PID>`，运行后在浏览器打开 `host_flame.svg`。',
      '测 Pinned 内存带宽：直接复制第 14–21 行运行（在 Windows PowerShell 存为 `test_dma.py` 用 `uv run python test_dma.py` 即可实测 RTX 4060 PCIe 带宽）。',
    ],
    verifyTip: '第 4 段中 `pin_memory=True` 的 H2D 带宽通常比 `False` 快 1.5x–2.5x，直观证明锁页内存免除了一次 CPU 临时拷贝。',
  },

  '4.8#1': {
    envTag: 'Linux / WSL2 + Triton（Windows N卡可降级跑基线）',
    envTone: 'warn',
    purpose:
      '同场实战并基准对比两大高频融合算子（Fused SwiGLU 与 Fused LayerNorm）：在 Linux/WSL2 下运行手写 Triton 融合内核并与 PyTorch Eager 对比耗时、提速比、最大数值误差及实测有效显存带宽（GB/s）；在原生 Windows N 卡下自动降级跑出 PyTorch 基线带宽。',
    requirements:
      '完整跑通 Triton 融合内核需 Linux / WSL2 + NVIDIA GPU + CUDA 版 `torch` + `triton`；在原生 Windows RTX 4060 上也可直接运行验证 PyTorch 基线有效带宽（程序会自动检测 Triton 并优雅提示）。',
    steps: [
      '点击「复制代码」，保存为 `triton_fused_swiglu_layernorm.py`。',
      '在 Linux / WSL2（已装 CUDA `torch` + `triton`）执行 `python triton_fused_swiglu_layernorm.py`；在 Windows 本机执行 `uv run python triton_fused_swiglu_layernorm.py` 先测 Eager 基线带宽。',
      '将打印出的 Triton 有效带宽（GB/s）除以你显卡的标称显存带宽（如 RTX 4060 为 256 GB/s、4090 为 1008 GB/s），算出你的手写算子 MBU 是否打满 80%+！',
    ],
    verifyTip: '在 Linux/WSL2 显卡上，Triton Fused SwiGLU 相比 `F.silu(gate) * up` 通常能提速 1.8x–2.8x 且最大数值误差 < 1e-2（BF16）。',
  },
};
