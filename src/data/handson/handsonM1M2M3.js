export const HANDSON_M1_M2_M3 = {
  '1.1': [
    {
      type: 'heading',
      text: '本课必背手写语法与硬件探测命令（CPU / GPU 实机核验）',
    },
    {
      type: 'table',
      headers: ['必须会手写的语法 / 命令', '工程作用', '避坑要点'],
      rows: [
        ['lscpu | grep -E "Model name|Core|Socket|NUMA"', 'Linux 查看 CPU 核心数、NUMA 节点与向量指令集（AVX2/AVX-512）', '容器内看的是宿主机 CPU 核数，真实配额要查 /sys/fs/cgroup/cpu.max'],
        ['props = torch.cuda.get_device_properties(0)', 'Python 读取 GPU 型号、SM 数量（multi_processor_count）与总显存（total_memory）', '写自适应算子配置（如按 SM 数量设 Grid）时必读此属性'],
        ['torch.set_num_threads(os.cpu_count() // 2)', '限制 PyTorch CPU 线程池核数，防止多进程推理时 CPU 线程互相打架', 'Linux 多卡 torchrun 每进程默认抢满全机线程，必须显式设 OMP_NUM_THREADS=4'],
        ['torch.cuda.get_device_capability(0)', '返回架构算力版本 (major, minor)，如 (8, 9)=Ada、(9, 0)=Hopper', '决定能否开 BF16（>=8.0）、FP8/TMA（>=8.9/9.0）的硬判据'],
      ],
    },
  ],

  '1.2': [
    {
      type: 'heading',
      text: '本课必背手写语法：CUDA 线程网格索引与 Warp 分化排查',
    },
    {
      type: 'table',
      headers: ['必须会手写的 CUDA / API 语法', '硬件执行含义', '避坑要点'],
      rows: [
        ['int tid = blockIdx.x * blockDim.x + threadIdx.x;', '把二维 (Block, Thread) 映射成全局一维元素下标', '2D 矩阵用 row = blockIdx.y*blockDim.y + threadIdx.y; col = blockIdx.x*blockDim.x + threadIdx.x;'],
        ['int lane_id = threadIdx.x & 31; int warp_id = threadIdx.x >> 5;', '用位运算 O(1) 算出当前线程在 32 线程 Warp 内的编号与 Warp 序号', '避免写 % 32 与 / 32，虽然编译器对常量也会优化但位运算更直觉'],
        ['unsigned mask = __ballot_sync(0xffffffff, cond);', 'Warp 级投票原语：返回 32-bit 掩码，一眼看出哪些线程满足条件', '若 Warp 内一半线程进 if 一半进 else，两分支会串行执行（Warp Divergence）'],
        ['cudaOccupancyMaxActiveBlocksPerMultiprocessor(&numBlocks, kernel, blockSize, smem)', '运行时精确询问驱动：当前核函数在每个 SM 上最多驻留多少个 Block', '比人工拍脑袋猜 blockSize=256 更准，可直接定位寄存器溢出导致的低 Occupancy'],
      ],
    },
    {
      type: 'code',
      title: '手写模板：避免 Warp 分化的条件掩码写法（无分支 Select vs 分支 Divergence）',
      filename: 'warp_divergence_demo.cu',
      language: 'cuda',
      defaultExpanded: false,
      guide: {
        envTag: 'CUDA C++ 核函数语法模板（Linux/WSL2 nvcc 编译）',
        envTone: 'accent',
        purpose: '对比最经典的 Warp Divergence 写法与无分支 ReLU/Clamp 写法，让你能手写高质量 SIMT 核函数。',
        requirements: '阅读背诵或使用 `nvcc -O3 -arch=sm_89 -c warp_divergence_demo.cu` 编译检查。',
        steps: [
          '重点背诵第 6 行的全局线程索引与越界卫兵 `if (idx >= n) return;`。',
          '对比 `bad_branch_kernel`（奇偶线程走向不同路径）与 `good_branchless_kernel`（三目/fmaxf 汇编级 predication）。',
          '使用 `nvcc --ptx -O3 warp_divergence_demo.cu` 可直接查看生成的 `max.f32` 无分支 PTX 指令。',
        ],
        verifyTip: '在 PTX 输出中可以看到 `good_branchless_kernel` 几乎没有 `bra` 跳转指令，32 条 Lane 同步满速推进。',
      },
      code: `#include <cuda_runtime.h>
#include <math.h>

// 反例：同一 Warp 内奇偶线程（idx & 1）走向不同路径，导致 SIMT 串行化
__global__ void bad_branch_kernel(const float* __restrict__ x, float* __restrict__ y, int n) {
    int idx = blockIdx.x * blockDim.x + threadIdx.x;
    if (idx >= n) return;
    if ((idx & 1) == 0) {
        y[idx] = expf(x[idx]) + 1.0f;
    } else {
        y[idx] = logf(fabsf(x[idx]) + 1.0f);
    }
}

// 正例：无分支标量函数 + 32 线程齐步走（编译为单条 max.f32 / selp 指令）
__global__ void good_branchless_kernel(const float* __restrict__ x, float* __restrict__ y, int n) {
    int idx = blockIdx.x * blockDim.x + threadIdx.x;
    if (idx >= n) return;
    float v = x[idx];
    y[idx] = fmaxf(v, 0.0f);  // ReLU 无分支写法，完全无 Warp 分化
}`,
    },
  ],

  '1.3': [
    {
      type: 'heading',
      text: '本课必背手写语法：PyTorch 触发 Tensor Core 与维度对齐开关',
    },
    {
      type: 'table',
      headers: ['必须会手写的 PyTorch / CUDA 语法', '工程作用', '避坑要点'],
      rows: [
        ['torch.backends.cuda.matmul.allow_tf32 = True\ntorch.set_float32_matmul_precision("high")', '允许 FP32 矩阵乘在 Ampere+ 显卡上自动走 TF32 Tensor Core（提速 3–8×）', 'PyTorch 2.x 默认关闭 matmul TF32，写 FP32 训练/评测时忘记开会白白浪费 Tensor Core'],
        ['x = torch.randn(B, 4096, device="cuda", dtype=torch.bfloat16)', '使用 BF16/FP16 显式激活 FP16/BF16 Tensor Core', '若 M/N/K 维度不是 8（FP16/BF16）或 16（INT8/FP8）的倍数，cuBLAS 可能退回慢速 CUDA Core！'],
        ['torch.sparse.to_sparse_semi_structured(weight)', 'PyTorch 原生把权重压缩为 NVIDIA 2:4 结构化稀疏格式并调用 cuSPARSELt Tensor Core', '仅在矩阵大且 Compute-Bound 时有加速，Decode 访存受限阶段收益有限'],
      ],
    },
    {
      type: 'code',
      title: '实测模板：维度对齐（4096 vs 4097）与 BF16 Tensor Core 速度落差实跑',
      filename: 'tensor_core_align_bench.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: '本地 PyTorch + NVIDIA GPU（支持 RTX 4060 直接实跑）',
        envTone: 'ok',
        purpose: '亲手验证为什么模型设计要求 hidden_size / vocab_size 必须是 8 或 16（甚至 64）的倍数，以及如何用标准 CUDA Event 测出真实 TFLOPS。',
        requirements: 'Python + PyTorch CUDA 环境。',
        steps: [
          '保存为 `tensor_core_align_bench.py` 并运行 `python tensor_core_align_bench.py`。',
          '对比 `4096x4096`（16 对齐）与 `4097x4097`（未对齐）以及 FP32 vs BF16 的实测 TFLOPS。',
        ],
        verifyTip: '在 RTX 4060 上，BF16 对齐矩阵的实测 TFLOPS 会远高于 FP32，且维度 +1 破坏对齐后常出现肉眼可见的掉速。',
      },
      code: `import torch

def bench_gemm(n: int, dtype: torch.dtype, iters: int = 30):
    a = torch.randn(n, n, device="cuda", dtype=dtype)
    b = torch.randn(n, n, device="cuda", dtype=dtype)
    for _ in range(5):
        _ = a @ b
    s, e = torch.cuda.Event(enable_timing=True), torch.cuda.Event(enable_timing=True)
    s.record()
    for _ in range(iters):
        _ = a @ b
    e.record()
    torch.cuda.synchronize()
    ms = s.elapsed_time(e) / iters
    tflops = (2.0 * n * n * n) / (ms * 1e-3) / 1e12
    print(f"N={n:4d} | dtype={str(dtype):14s} | {ms:6.3f} ms | {tflops:6.2f} TFLOPS")

if torch.cuda.is_available():
    torch.backends.cuda.matmul.allow_tf32 = False
    bench_gemm(4096, torch.float32)
    torch.backends.cuda.matmul.allow_tf32 = True
    bench_gemm(4096, torch.float32)
    bench_gemm(4096, torch.bfloat16)
    bench_gemm(4097, torch.bfloat16)
else:
    print("未检测到 CUDA GPU，请在 GPU 环境下运行本脚本。")`,
    },
  ],

  '1.4': [
    {
      type: 'heading',
      text: '本课必背手写语法：JAX / XLA 与 TPU 脉动阵列静态 Shape 写法',
    },
    {
      type: 'table',
      headers: ['必须会手写的 JAX / XLA 语法', '工程作用', '避坑要点'],
      rows: [
        ['@jax.jit\ndef matmul_step(x, w): return x @ w', '把函数整图交给 XLA 编译为 TPU HLO/MXU 脉动阵列流水线指令', '每次输入 shape 变化都会触发昂贵的重新编译，TPU 上必须把 Batch/Seq 补齐到固定桶（Bucket Padding）'],
        ['jax.lax.dot_general(a, b, dimension_numbers=..., preferred_element_type=jnp.float32)', '显式指定 MXU 乘加输入精度（BF16）与累加器精度（FP32）', 'MXU 128×128 脉动阵列硬件原生要求维度是 128 的倍数才能吃满利用率'],
        ['jax.devices()  # 查看挂载的 TPU v5e/v5p 芯片拓扑', '验证宿主进程是否正确识别所有 TPU Core', '多机 TPU Pod 需先调 jax.distributed.initialize()'],
      ],
    },
  ],

  '1.5': [
    {
      type: 'heading',
      text: '本课必背手写语法：多厂商异构设备统一探测与切换（CUDA / ROCm / NPU）',
    },
    {
      type: 'table',
      headers: ['必须会手写的跨芯片切换语法', '工程作用', '避坑要点'],
      rows: [
        ['import torch_npu  # 昇腾 NPU\ndevice = "npu:0" if hasattr(torch, "npu") and torch.npu.is_available() else "cuda:0"', '编写一套代码自动兼容 NVIDIA GPU 与华为昇腾 NPU', '昇腾上同步调用 torch.npu.synchronize()，计时用 torch.npu.Event(enable_timing=True)'],
        ['npu-smi info  # 昇腾\nrocm-smi       # AMD Instinct', '对应 nvidia-smi 的国产/AMD 显卡体检命令', 'AMD ROCm 在 PyTorch 里复用 torch.cuda 接口（HIP 翻译层），但环境变量用 HIP_VISIBLE_DEVICES'],
        ['torch.accelerator.current_accelerator()  # PyTorch 2.6+', 'PyTorch 官方新增的设备无关加速卡抽象接口', '新项目推荐用统一抽象替代到处硬编码 "cuda"'],
      ],
    },
  ],

  '1.6': [
    {
      type: 'heading',
      text: '本课必背手写语法：端侧量化模型实跑与带宽核验（llama.cpp / ONNX Runtime）',
    },
    {
      type: 'table',
      headers: ['必须会手写的端侧命令 / API', '工程作用', '避坑要点'],
      rows: [
        ['llama-cli -m qwen2.5-7b-q4_k_m.gguf -ngl 99 -t 8 -p "你好"', '端侧全层卸载到 GPU/Metal (-ngl 99) 并用 8 线程实测生成速度', '端侧 Decode 瓶颈 99% 在内存带宽；看终端最后一行 eval time 的 tokens per second'],
        ['ort.InferenceSession("model.onnx", providers=["CUDAExecutionProvider", "CPUExecutionProvider"])', 'ONNX Runtime 指定硬件执行后端（端侧 NPU 换成 QNNExecutionProvider / CoreMLExecutionProvider）', '不传 providers 参数时容易静默回退到慢速 CPUExecutionProvider'],
        ['powermetrics --samplers gpu_power -i 1000  # Apple Silicon', 'macOS 实时监控端侧 NPU/GPU 真实功耗（W），计算 tok/s/W 能效比', '移动端/笔记本持续跑 3 分钟后必须复测，防热降频（Thermal Throttling）'],
      ],
    },
  ],

  '1.7': [
    {
      type: 'heading',
      text: '本课必背手写语法：硬件架构建模与 Cycle-Level DSE 描述模板',
    },
    {
      type: 'table',
      headers: ['必须会手写的建模语法 / 工具命令', '工程作用', '避坑要点'],
      rows: [
        ['timeloop-mapper arch.yaml mapspace.yaml problem.yaml', '用 MIT Timeloop 搜索最优数据流映射（WS/OS/RS），输出真实能量(pJ)与周期数', '先验证 problem.yaml 里 GEMM 维度与硬件 Buffer 带宽单位（bits/cycle）是否一致'],
        ['SC_MODULE(SystolicTile) { sc_in<bool> clk; SC_CTOR(SystolicTile) { SC_METHOD(step); sensitive << clk.pos(); } };', 'SystemC 周期精确建模最小模块骨架（硬件架构师写 Golden Model 的标准 C++ 语法）', 'Golden Model 必须先与 PyTorch FP32 参考输出逐元素 allclose 对齐再做量化/剪枝仿真'],
        ['np.testing.assert_allclose(rtl_out, golden_out, rtol=1e-3, atol=1e-3)', '自动化比对 RTL/C++ 仿真输出与 Python Golden Model 的数值一致性', '低精度 FP16/BF16 比对不能用默认 1e-7，需结合 ULP 与余弦相似度 >= 0.999'],
      ],
    },
  ],

  '1.8': [
    {
      type: 'heading',
      text: '本课必背手写语法：PyTorch CUDA Graph 录制回放与合并访存写法',
    },
    {
      type: 'table',
      headers: ['必须会手写的 API / 语法', '工程作用', '避坑要点'],
      rows: [
        ['g = torch.cuda.CUDAGraph()\nwith torch.cuda.graph(g): static_out = model(static_in)', '把一整串碎小 Decode Kernel 录成 1 张静态 GPU 执行图，消除 CPU Launch Overhead', '录制前必须先在独立 CUDA Stream 做 >=3 次 Warmup；图内严禁出现 .item()、动态 shape 或新显存分配'],
        ['static_in.copy_(new_input); g.replay()', '每次推理只做原地数据拷贝并重放图，CPU 发射耗时从毫秒级降到几十微秒', '必须用原地 copy_() 写进 static_in，直接赋值 static_in = new_input 会改指针导致图读到旧地址！'],
        ['g = torch.cuda.make_graphed_callables(module, (sample_x,))', 'PyTorch 高层一键封装单个 Module 为 CUDA Graph（兼容训练反向传播）', 'vLLM 在 Decode 阶段会为常见 Batch Size（1,2,4,8,16...）预先录制多张 CUDA Graph 桶'],
      ],
    },
    {
      type: 'code',
      title: '可运行手写模板：PyTorch CUDA Graph 录制与回放（对比消除 CPU Launch 开销）',
      filename: 'cuda_graph_handwrite.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: '本地 PyTorch + NVIDIA GPU（RTX 4060 直接实跑）',
        envTone: 'ok',
        purpose: '手写一套标准无坑的 CUDA Graph 录制 + `copy_()` 原地灌入 + `replay()` 回放模板，亲眼对比碎小算子在 Eager 模式与 CUDA Graph 下的延迟差异。',
        requirements: 'Python + PyTorch CUDA 环境。',
        steps: [
          '保存为 `cuda_graph_handwrite.py` 并运行 `python cuda_graph_handwrite.py`。',
          '观察 20 层小矩阵 Decode 在 Eager vs CUDA Graph 下的耗时与加速比。',
        ],
        verifyTip: 'CUDA Graph 通常能把小 Batch 碎算子延迟压低 1.5×–3×，且输出与 Eager 误差为 0。',
      },
      code: `import torch
import torch.nn as nn

if not torch.cuda.is_available():
    raise SystemExit("本示例需要 NVIDIA CUDA GPU")

layers = nn.Sequential(*[nn.Linear(512, 512, bias=False) for _ in range(20)]).cuda().bfloat16().eval()
static_x = torch.randn(1, 512, device="cuda", dtype=torch.bfloat16)

# 1. 在独立非默认 Stream 上 Warmup（CUDA Graph 强制要求！）
s = torch.cuda.Stream()
s.wait_stream(torch.cuda.current_stream())
with torch.cuda.stream(s), torch.inference_mode():
    for _ in range(5):
        _ = layers(static_x)
torch.cuda.current_stream().wait_stream(s)

# 2. 录制 CUDA Graph
g = torch.cuda.CUDAGraph()
with torch.cuda.graph(g), torch.inference_mode():
    static_y = layers(static_x)

# 3. 对比 Eager vs Graph Replay 真实耗时
def bench(fn, iters=100):
    st, ed = torch.cuda.Event(enable_timing=True), torch.cuda.Event(enable_timing=True)
    st.record()
    for _ in range(iters):
        fn()
    ed.record()
    torch.cuda.synchronize()
    return st.elapsed_time(ed) / iters

new_x = torch.randn_like(static_x)
with torch.inference_mode():
    t_eager = bench(lambda: layers(new_x))
    def run_graph():
        static_x.copy_(new_x)  # 关键：原地拷贝，绝不改变 static_x 指针地址
        g.replay()
    t_graph = bench(run_graph)
    max_diff = (layers(new_x) - static_y).abs().max().item()

print(f"Eager 20层小算子: {t_eager:.3f} ms | CUDA Graph: {t_graph:.3f} ms | 加速 {t_eager/t_graph:.2f}x | max_diff={max_diff:.1e}")`,
    },
  ],

  '2.1': [
    {
      type: 'heading',
      text: '本课必背手写语法：CUDA Shared Memory Padding 消除 32-way Bank Conflict',
    },
    {
      type: 'table',
      headers: ['必须会手写的 CUDA / 存储语法', '硬件作用', '避坑要点'],
      rows: [
        ['__shared__ float tile[32][33];', '把 32×32 分块垫宽 1 列，让按列读 tile[threadIdx.x][col] 落进 32 个不同 SRAM Bank', '不加 +1 时 32 线程同打 Bank 0，片上读取串行化慢 32 倍'],
        ['extern __shared__ float dyn_smem[];', '动态共享内存声明：大小在启动核函数时通过 <<<grid, block, smem_bytes>>> 传入', '超过 48KB 需额外调 cudaFuncSetAttribute(k, cudaFuncAttributeMaxDynamicSharedMemorySize, bytes)'],
        ['__ldg(&ptr[idx])', '显式通过只读纹理/常量缓存路径加载只读权重', '现代架构编译器在指针加 const __restrict__ 后通常会自动生成 LDG 指令'],
      ],
    },
    {
      type: 'code',
      title: '手写经典面试题：带 +1 Padding 消除 Bank Conflict 的 CUDA 矩阵转置核函数',
      filename: 'transpose_no_bank_conflict.cu',
      language: 'cuda',
      defaultExpanded: false,
      guide: {
        envTag: 'CUDA C++ 经典面试必背核函数（nvcc 编译）',
        envTone: 'accent',
        purpose: '大厂算子岗最常考的手写题：用 Shared Memory 做合并读 + 合并写，并用 [32][33] 一行代码干掉 32-way Bank Conflict。',
        requirements: '可阅读默写，或用 `nvcc -O3 -arch=sm_89 -c transpose_no_bank_conflict.cu` 编译验证。',
        steps: [
          '背诵 `TILE = 32` 与 `__shared__ float tile[TILE][TILE + 1]` 这一行核心技巧。',
          '注意两次全局地址计算：`in` 按原坐标合并读，`out` 交换 `blockIdx.x`/`blockIdx.y` 后依然按行合并写。',
        ],
        verifyTip: '用 `ncu --metrics l1tex__data_bank_conflicts_pipe_lsu_mem_shared_op_ld.sum` 实测时，Padding 版本冲突数为 0。',
      },
      code: `#include <cuda_runtime.h>

constexpr int TILE = 32;

__global__ void transpose_coalesced_no_conflict(const float* __restrict__ in,
                                                float* __restrict__ out,
                                                int width, int height) {
    // 关键 +1 Padding：同一列相邻元素跨 33 个 float -> 错开 1 个 Bank，彻底消除 32-way 冲突
    __shared__ float tile[TILE][TILE + 1];

    int x = blockIdx.x * TILE + threadIdx.x;
    int y = blockIdx.y * TILE + threadIdx.y;
    if (x < width && y < height) {
        tile[threadIdx.y][threadIdx.x] = in[y * width + x];  // 合并读 HBM
    }
    __syncthreads();

    // 交换 Block 坐标，让写回 HBM 时 threadIdx.x 依然沿连续地址推进（合并写）
    int out_x = blockIdx.y * TILE + threadIdx.x;
    int out_y = blockIdx.x * TILE + threadIdx.y;
    if (out_x < height && out_y < width) {
        out[out_y * height + out_x] = tile[threadIdx.x][threadIdx.y];  // 无 Bank Conflict 读 SRAM
    }
}`,
    },
  ],

  '2.2': [
    {
      type: 'heading',
      text: '本课必背手写语法：实测单卡 HBM 真实有效显存带宽（Copy Microbenchmark）',
    },
    {
      type: 'table',
      headers: ['必须会手写的带宽探测语法 / 命令', '工程作用', '避坑要点'],
      rows: [
        ['y.copy_(x)  # 搬运 2 * x.nbytes (1读+1写)', 'PyTorch 最简单直接测出显卡真实 HBM 有效带宽（GB/s）的方法', '张量必须远大于 L2 Cache（建议 >= 256MB），否则测出来的是 L2 缓存带宽而不是 HBM 带宽！'],
        ['torch.cuda.mem_get_info()', '返回 (free_bytes, total_bytes)，比 nvidia-smi 更实时看当前卡剩余可用显存', 'PyTorch 缓存分配器持有的空闲显存不会立刻还给 OS，看真实模型占用要查 memory_allocated()'],
        ['nvidia-smi -q -d CLOCK,MEMORY', '查看显存实时频率（Memory Clock）是否降频以及 ECC 是否开启', 'ECC 开启会吃掉约 6–8% 有效带宽，压测对照时要记录 ECC 状态'],
      ],
    },
    {
      type: 'code',
      title: '可运行实测模板：30 秒测出你这台显卡的真实 HBM 带宽天花板（GB/s）',
      filename: 'measure_hbm_bandwidth.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: '本地 PyTorch + NVIDIA GPU（RTX 4060 直接实跑）',
        envTone: 'ok',
        purpose: '不信参数表里的纸面理论值，用 256MB 大张量实测你的显卡 HBM/GDDR 真实可达成带宽天花板，作为后续所有算子调优（4.8）的 100% 基准线。',
        requirements: 'Python + PyTorch CUDA 环境（需 >= 600MB 空闲显存）。',
        steps: [
          '保存为 `measure_hbm_bandwidth.py` 并运行 `python measure_hbm_bandwidth.py`。',
          '记录打印出的 `实测有效带宽 (GB/s)`，对照你显卡标称带宽（RTX 4060 Laptop 标称 256 GB/s），算出带宽达成率。',
        ],
        verifyTip: '一般健康显卡的 `copy_` 实测带宽可达理论峰值的 75%–88%（RTX 4060 Laptop 约 190–225 GB/s）。',
      },
      code: `import torch

if not torch.cuda.is_available():
    raise SystemExit("需要 CUDA GPU 才能实测显存带宽")

# 分配 256 MB 张量（远大于 L2 Cache，迫使全部流量打穿到 HBM/GDDR）
n_elems = 64 * 1024 * 1024  # 64M * 4B = 256 MB
x = torch.randn(n_elems, device="cuda", dtype=torch.float32)
y = torch.empty_like(x)

for _ in range(5):
    y.copy_(x)

iters = 40
s, e = torch.cuda.Event(enable_timing=True), torch.cuda.Event(enable_timing=True)
s.record()
for _ in range(iters):
    y.copy_(x)
e.record()
torch.cuda.synchronize()

ms = s.elapsed_time(e) / iters
bytes_moved = 2 * x.numel() * x.element_size()  # 1 次读 + 1 次写
bw_gbs = bytes_moved / (ms * 1e-3) / 1e9
print(f"GPU: {torch.cuda.get_device_name(0)} | 单次耗时: {ms:.3f} ms | 实测有效显存带宽: {bw_gbs:.1f} GB/s")`,
    },
  ],

  '2.3': [
    {
      type: 'heading',
      text: '本课必背手写语法：多 Chiplet / 多卡互联拓扑探测命令',
    },
    {
      type: 'table',
      headers: ['必须会手写的命令 / API', '工程作用', '避坑要点'],
      rows: [
        ['nvidia-smi topo -m', '打印整机 GPU 之间的互联矩阵（NV18=NVLink、PIX=同PCIe交换机、SYS=跨NUMA最慢）', '做 TP 张量并行切分时，绝不能把同一 TP 组跨 SYS/PHB 慢链路切分'],
        ['nvidia-smi nvlink --status', '查看每条 NVLink 通道是否处于 Active 状态与单链速率', '机房物理接触不良或驱动异常时会出现某条 NVLink 降速，导致整机 AllReduce 变慢'],
        ['torch.cuda.can_device_access_peer(0, 1)', 'Python 实测 GPU 0 与 GPU 1 是否支持 P2P 直接显存访问', '返回 False 说明走了 CPU 内存中转，多卡推理延迟会暴增'],
      ],
    },
  ],

  '2.4': [
    {
      type: 'heading',
      text: '本课必背手写语法：CXL / 异构分级内存（Tiered Memory）观测与绑定',
    },
    {
      type: 'table',
      headers: ['必须会手写的 Linux / PyTorch 语法', '工程作用', '避坑要点'],
      rows: [
        ['numactl --hardware', '查看系统所有 NUMA 节点（含 CXL 扩展内存呈现出的无 CPU 裸内存节点）及节点间距离矩阵', '距离 > 20 的远端内存节点延迟明显升高，KV Cache 冷层可放远端，热权重必须放本地'],
        ['numactl --preferred=0 python app.py', '优先使用本地 DRAM，不足时再溢出到 CXL 扩展内存节点', '强制 --membind=0 在内存超限时直接 OOM，分级缓存场景用 --preferred 或 --interleave'],
        ['torch.empty(shape, pin_memory=True)', '在主机侧分配可直接 DMA 的锁页内存池（LMCache/Mooncake CPU 层底座）', '必须配合非阻塞拷贝 .to("cuda", non_blocking=True) 才能隐藏 PCIe/CXL 延迟'],
      ],
    },
  ],

  '2.5': [
    {
      type: 'heading',
      text: '本课必背手写语法：软硬联合仿真与显存 ECC/温度遥测命令',
    },
    {
      type: 'table',
      headers: ['必须会手写的命令 / Python 语法', '工程作用', '避坑要点'],
      rows: [
        ['nvidia-smi -q -d ECC,TEMPERATURE', '查看 HBM 单比特可纠正错误（SBE）、双比特不可纠正错误（DBE）与结温', 'DBE > 0 必须立刻下线隔离该卡，否则模型推理会出现静默胡言乱语'],
        ['dcgmi diag -r 3', '运行 NVIDIA DCGM 深度硬件压力诊断（显存带宽、PCIe、热稳定性与计算校验）', '新上架 GPU 节点验收必跑命令，专门抓“纸面正常、一跑满载就出错”的暗病卡'],
        ['torch.cuda.mem_get_info() + pynvml.nvmlDeviceGetTemperature(h, 0)', 'Python 脚本内边跑压测边记录显存温度与功耗，做热-降频联合曲线', '温度逼近 83–85°C 会触发硬件降频，所有吞吐数据必须附带稳态温度'],
      ],
    },
  ],

  '3.1': [
    {
      type: 'heading',
      text: '本课必背手写语法：Python 位级解剖浮点数与数值异常检测',
    },
    {
      type: 'table',
      headers: ['必须会手写的 Python / PyTorch 语法', '工程作用', '避坑要点'],
      rows: [
        ['struct.unpack(">I", struct.pack(">f", 1.5))[0]', '把 Python float 精确转成 32-bit 无符号整数，逐位查看 Sign/Exp/Mantissa', '分析 NaN、Inf、Subnormal 下溢的底层利器'],
        ['torch.finfo(torch.bfloat16)  # 查看 max / eps / tiny', '一行查询任意浮点类型的最大可表示值、最小正正规数与机器精度', 'FP16 max 仅 65504，极易溢出成 Inf；BF16 max 高达 3.39e38 与 FP32 同级'],
        ['torch.isfinite(x).all()  # 等价于既无 NaN 也无 Inf', '训练/推理调试必备断言：第一时间抓出是哪一层先炸出 NaN/Inf', '不要写 x == float("nan")（永远为 False！），必须用 torch.isnan(x) 或 torch.isfinite(x)'],
        ['torch.nextafter(torch.tensor(1.0, dtype=torch.bfloat16), torch.tensor(2.0))', '直接算出任意数值处的真实 1 ULP 间隔', '解释为什么 BF16 里 16777216.0 + 1.0 等于自己（大数吃小数）'],
      ],
    },
  ],

  '3.2': [
    {
      type: 'heading',
      text: '本课必背手写语法：PyTorch BF16 / FP8 精度转换与 Autocast 实战',
    },
    {
      type: 'table',
      headers: ['必须会手写的 PyTorch 低精度语法', '工程作用', '避坑要点'],
      rows: [
        ['x_bf16 = x.to(torch.bfloat16)', '显式转换张量精度（不改变原张量，返回新拷贝）', '做 LayerNorm / Softmax / Loss 归约前先 .float() 升回 FP32，算完再转回 BF16'],
        ['with torch.amp.autocast("cuda", dtype=torch.bfloat16):', '自动混合精度上下文：Linear/Conv 自动 BF16，Norm/Softmax 自动保 FP32', 'PyTorch 2.4+ 统一推荐 torch.amp.autocast("cuda", ...)，替代旧版 torch.cuda.amp.autocast'],
        ['x_fp8 = x.clamp(-448, 448).to(torch.float8_e4m3fn)', 'PyTorch 原生 FP8 (E4M3) 量化转换（动态范围 ±448，推理权重/激活标配）', '直接做 FP8 矩阵乘需调用 torch._scaled_mm(a_fp8, b_fp8_t, scale_a, scale_b, out_dtype=torch.bfloat16) 且需 SM89+ 硬件'],
      ],
    },
    {
      type: 'code',
      title: '可运行手写模板：BF16 vs FP16 溢出对比 + FP8 Scale 缩放转换实测',
      filename: 'low_precision_handwrite.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: '本地 Python + PyTorch（CPU / GPU 均可运行）',
        envTone: 'ok',
        purpose: '亲手写出 FP16 溢出复现、BF16 精度截断与 FP8 E4M3 动态缩放（Per-Tensor Scaling）的真实 PyTorch 代码。',
        requirements: 'PyTorch 2.1+（支持 `torch.float8_e4m3fn`）。',
        steps: [
          '保存为 `low_precision_handwrite.py` 并运行 `python low_precision_handwrite.py`。',
          '观察 FP16 在 70000 时如何变成 `inf`，而 BF16 与带 Scale 的 FP8 如何完整保住数值。',
        ],
        verifyTip: '你会直观看到 FP8 E4M3 经过 `scale = amax / 448.0` 缩放后再反量化，相对误差通常小于 2%。',
      },
      code: `import torch

x = torch.tensor([1.0, 128.5, 70000.0, -0.00025], dtype=torch.float32)
print("FP32:", x)
print("FP16:", x.to(torch.float16), "<- 70000 超出 65504 直接溢出为 inf!")
print("BF16:", x.to(torch.bfloat16), "<- 指数位与 FP32 一致，绝不溢出")

# 真实 FP8 E4M3 量化核心公式：先算 scale 映射进 [-448, 448]，再反量化
w = torch.randn(256, 256, dtype=torch.float32) * 3.0
fp8_max = torch.finfo(torch.float8_e4m3fn).max  # 448.0
scale = w.abs().amax() / fp8_max
w_fp8 = (w / scale).clamp(-fp8_max, fp8_max).to(torch.float8_e4m3fn)
w_dequant = w_fp8.to(torch.float32) * scale

cos_sim = torch.nn.functional.cosine_similarity(w.flatten(), w_dequant.flatten(), dim=0)
print(f"FP8 E4M3 scale={scale:.5f} | 压缩率=4.0x | 反量化余弦相似度={cos_sim:.6f}")`,
    },
  ],

  '3.3': [
    {
      type: 'heading',
      text: '本课必背手写语法：对称 / 非对称 Per-Channel 量化核心公式实现',
    },
    {
      type: 'table',
      headers: ['必须会手写的量化代码公式', '工程作用', '避坑要点'],
      rows: [
        ['scale = w.abs().amax(dim=-1, keepdim=True) / 127.0', '计算 Per-Channel 对称 INT8 缩放因子（每输出通道独立一条 scale）', '一定要加 .clamp(min=1e-8) 防止全零通道除以 0 炸出 NaN'],
        ['q = torch.round(w / scale).clamp(-128, 127).to(torch.int8)', '量化核心一行流：缩放 → 四舍五入 → 截断 → 转 INT8 存储', '反量化回浮点只需 q.float() * scale；激活含异常大离群值时必须先做 SmoothQuant 迁移'],
        ['q4_packed = (q_even & 0x0F) | ((q_odd & 0x0F) << 4)', 'INT4 权重的位打包（2 个 4-bit 权重塞进 1 个 uint8 字节）', 'GPU 推理 Kernel 里用位运算解包到寄存器再转 FP16 喂给 Tensor Core'],
      ],
    },
    {
      type: 'code',
      title: '可运行手写模板：手写 Per-Channel INT8 量化 & SmoothQuant 离群值迁移对比',
      filename: 'quant_per_channel_handwrite.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: '本地 Python + PyTorch（CPU / GPU 均可运行）',
        envTone: 'ok',
        purpose: '不靠黑盒库，亲手写出 Per-Channel 对称量化与 SmoothQuant 迁移系数 `s = amax(X)^0.5 / amax(W)^0.5` 的完整可运行代码。',
        requirements: 'Python + PyTorch。',
        steps: [
          '保存为 `quant_per_channel_handwrite.py` 并运行。',
          '对比「直接量化含离群值激活」与「SmoothQuant 迁移后量化」的矩阵乘 MSE 误差差距。',
        ],
        verifyTip: '加入 SmoothQuant 缩放等价变换后，量化矩阵乘误差通常会骤降 10 倍以上。',
      },
      code: `import torch

def quant_dequant_int8(t: torch.Tensor, dim: int = -1):
    scale = t.abs().amax(dim=dim, keepdim=True).clamp(min=1e-8) / 127.0
    q = torch.round(t / scale).clamp(-128, 127).to(torch.int8)
    return q.float() * scale

torch.manual_seed(42)
X = torch.randn(32, 512)
X[:, 7] *= 80.0  # 注入大模型典型的第 7 通道超大激活离群值
W = torch.randn(512, 512) * 0.1
ref = X @ W

# 1. 直接量化 X 和 W
naive_out = quant_dequant_int8(X, dim=-1) @ quant_dequant_int8(W, dim=0)
err_naive = (ref - naive_out).pow(2).mean().item()

# 2. SmoothQuant 数学等价变换：Y = (X / s) @ (s * W)
alpha = 0.5
act_max = X.abs().amax(dim=0).clamp(min=1e-5)
w_max = W.abs().amax(dim=1).clamp(min=1e-5)
s = (act_max.pow(alpha) / w_max.pow(1 - alpha)).clamp(min=1e-5)

X_smooth = X / s.unsqueeze(0)
W_smooth = W * s.unsqueeze(1)
sq_out = quant_dequant_int8(X_smooth, dim=-1) @ quant_dequant_int8(W_smooth, dim=0)
err_sq = (ref - sq_out).pow(2).mean().item()

print(f"直接 W8A8 MSE = {err_naive:.6f} | SmoothQuant 后 MSE = {err_sq:.6f} | 误差降低 {err_naive/err_sq:.1f}x")`,
    },
  ],

  '3.4': [
    {
      type: 'heading',
      text: '本课必背手写语法：用公式直接算出任意 Linear 层的 Roofline 拐点',
    },
    {
      type: 'table',
      headers: ['必须会手写的 Roofline 算账表达式', '物理含义', '避坑要点'],
      rows: [
        ['ridge_point = peak_tflops * 1e12 / (hbm_bw_gbs * 1e9)', '硬件脊点（OPS/Byte）：如 H100 FP16 = 989 / 3.35 ≈ 295 FLOPs/Byte', '算术强度低于脊点就是 Memory-Bound（改算力没用，只能减访存或升 Batch）'],
        ['ai_linear = (2 * B * M * K) / (2 * (B*K + M*K + B*M))', 'FP16 Linear 层精确算术强度，当 B 很小（Decode）时约等于 B FLOPs/Byte', '注意权重读 1 次、激活读写各 1 次；FP8 权重减半后算术强度翻倍'],
        ['t_roofline = max(flops / peak_flops, bytes / peak_bw)', '理想物理下界耗时，用实测时间除以 t_roofline 就是真实硬件达成率', '实际工程里以 2.2 实测带宽与 1.3 实测 GEMM TFLOPS 代入更靠谱'],
      ],
    },
  ],

  '3.5': [
    {
      type: 'heading',
      text: '本课必背手写语法：大模型显存与吞吐 4 条必背心算公式',
    },
    {
      type: 'table',
      headers: ['必须会手写的模型算账公式', '工程用途', '避坑要点'],
      rows: [
        ['kv_bytes_per_tok = 2 * n_layers * n_kv_heads * head_dim * dtype_bytes', '精确算出每增加 1 个上下文 Token 需要消耗多少字节显存', 'GQA 模型必须用 n_kv_heads（如 Llama-3-8B 是 8，不是 32！）'],
        ['weight_gb = params_b * dtype_bytes', '快速估算模型静态权重占显存（70B BF16 ≈ 140GB，FP8 ≈ 70GB，INT4 ≈ 35GB）', '线上实际占用还需叠加 ~10–15% 激活工作区、CUDA Graph 缓冲与框架开销'],
        ['max_decode_tok_s = hbm_bw_gbs / weight_gb', '单并发（B=1）Decode 物理速度天花板（每吐 1 个字必把权重全读一遍）', '例如 RTX 4060 (256 GB/s) 跑 8B-INT4 (~4.5GB) 理论上限约 56 tok/s'],
        ['prefill_flops = 2 * params * seq_len  # 近似', '粗算 Prefill 总计算量与 TTFT 理论下限（prefill_flops / effective_tflops）', '长文本（>32K）必须额外加上 Attention 的 4 * n_layers * seq_len² * hidden 项'],
      ],
    },
  ],

  '3.6': [
    {
      type: 'heading',
      text: '本课必背手写语法：PyTorch Profiler 标准抓点 + ONNX 导出看 Netron 计算图',
    },
    {
      type: 'table',
      headers: ['必须会手写的 PyTorch / Netron API', '工程作用', '避坑要点'],
      rows: [
        ['with torch.profiler.profile(activities=[ProfilerActivity.CPU, ProfilerActivity.CUDA], record_shapes=True, schedule=schedule(wait=1, warmup=2, active=3)) as prof:', '工业标准 Profiler 写法：跳过冷启动，精准录制 3 步稳定态 CPU+GPU 时间线', '不配 schedule 直接录几十步会撑爆内存并拖慢程序 10 倍'],
        ['prof.export_chrome_trace("trace.json")', '导出 Chrome/Perfetto 可视化时间线，拖进 https://ui.perfetto.dev 逐微秒放大看气泡', '循环内调 prof.step() 才能推进 schedule 状态机，漏调会导出空文件！'],
        ['print(prof.key_averages().table(sort_by="self_cuda_time_total", row_limit=15))', '终端直接打印 GPU 耗时 Top-15 算子榜单，一眼抓出非 GEMM 碎算子', '优先按 self_cuda_time_total 排序看“真干活耗时”，而不是被嵌套外层重复累计的 cuda_time_total'],
        ['torch.onnx.export(model, x, "model.onnx", opset_version=17)', '导出标准 ONNX 图，拖进 Netron 网页一眼看穿冗余 Cast/Transpose 节点', '动态序列长度需传 dynamic_axes={"input": {0: "batch", 1: "seq"}}'],
      ],
    },
  ],

  '3.7': [
    {
      type: 'heading',
      text: '本课必背手写语法：生产级量化打包与 vLLM 量化部署命令',
    },
    {
      type: 'table',
      headers: ['必须会手写的量化部署 CLI / 配置', '工程作用', '避坑要点'],
      rows: [
        ['vllm serve Qwen/Qwen2.5-7B-Instruct --quantization fp8 --kv-cache-dtype fp8', '一键开启 H100/4090 原生 FP8 权重与 FP8 KV Cache，显存直降一半', 'RTX 30 系 / A100（SM80/86）无原生 FP8 Tensor Core，强开会走软件反量化反而掉速'],
        ['vllm serve Qwen/Qwen2.5-7B-Instruct-AWQ --quantization awq_marlin', '使用高速 Marlin INT4 反量化融合核跑 W4A16 权重，小 Batch 吞吐翻倍', 'Marlin 核比旧版 awq 核快 2–3 倍；大 Batch Compute-Bound 时 W4A16 可能不如 FP8'],
        ['lm_eval --model vllm --model_args pretrained=./q_model --tasks mmlu,gsm8k --batch_size auto', '量化上线前必跑的精度门禁评测，核对掉点是否在 <0.5% 容忍红线内', '千万别只看 Perplexity（PPL），推理/代码/数学题必须用 GSM8K/HumanEval 实测'],
      ],
    },
  ],
};
