export const HANDSON_M4_M5 = {
  '4.1': [
    {
      type: 'heading',
      text: '本课必背手写语法：PyTorch 算子分发追踪与 GPU 汇编反编译命令',
    },
    {
      type: 'table',
      headers: ['必须会手写的工具 / API 语法', '工程作用', '避坑要点'],
      rows: [
        ['torch._C._dispatch_dump("aten::mm")', '打印 PyTorch Dispatcher 针对某个算子注册的全部后端实现（CPU/CUDA/Autograd）', '排查自定义 C++ 算子或 NPU 算子有没有成功注册进分发器'],
        ['cuobjdump --dump-sass my_kernel.o | head -n 60', '把编译好的 GPU 二进制反汇编成真实硬件 SASS 机器码（看 HMMA / LDG.E.128）', 'PTX 只是虚拟中间指令，只有 SASS 才是芯片真正执行的指令'],
        ['ldd $(python -c "import torch; print(torch.__file__)")', 'Linux 查动态库链接路径，确认 PyTorch 链接的到底是哪个版本的 libcudart / libnccl', '解决“明明装了 CUDA 12.4 却报 libcudart.so.11 找不到”的利器'],
      ],
    },
  ],

  '4.2': [
    {
      type: 'heading',
      text: '本课必背手写语法：OpenAI Triton 核心原语 8 条速查表（对比 CUDA C++）',
    },
    {
      type: 'table',
      headers: ['必须会手写的 Triton 语法', '对应 CUDA C++ 概念', '避坑要点'],
      rows: [
        ['@triton.jit\ndef k(x_ptr, out_ptr, N, BLOCK: tl.constexpr):', '对应 __global__；BLOCK 必须标 tl.constexpr 才能在编译期展开', 'Triton 按“整个 Block 的向量块”写代码，不需要手写内层 threadIdx.x 循环'],
        ['pid = tl.program_id(axis=0)', '对应 CUDA blockIdx.x（当前程序块编号）', '二维矩阵分块同时用 pid_m = tl.program_id(0); pid_n = tl.program_id(1)'],
        ['offs = pid * BLOCK + tl.arange(0, BLOCK)', '一次性生成长度为 BLOCK 的连续下标向量', 'BLOCK 必须是 2 的幂（如 128、256、1024），否则 Triton 编译器直接报错'],
        ['mask = offs < N\nx = tl.load(x_ptr + offs, mask=mask, other=0.0)', '带越界掩码的向量化合并读取（自动生成 128-bit LDG）', 'Softmax/Max 归约场景 other 必须填 -float("inf")，千万别填 0.0！'],
        ['tl.store(out_ptr + offs, y, mask=mask)', '带掩码写回 HBM 全局显存', '同一张量多次读/写融合进一个 kernel 后，只保留头尾各一次 load/store'],
        ['grid = lambda meta: (triton.cdiv(N, meta["BLOCK"]),)\nk[grid](x, out, N, BLOCK=1024)', '对应 <<<blocks, threads>>> 核函数启动与向上取整分块', '配合 @triton.autotune(configs=[...], key=["N"]) 自动搜索最优 BLOCK 与 num_warps'],
      ],
    },
    {
      type: 'code',
      title: '双语逐行对照模板：同一个 Vector Add 在 CUDA C++ vs OpenAI Triton 里的标准手写写法',
      filename: 'cuda_vs_triton_add.cu',
      language: 'cuda',
      defaultExpanded: false,
      guide: {
        envTag: '双语对照背诵模板（CUDA C++ + Triton 伪注释对照）',
        envTone: 'accent',
        purpose: '把“单线程视角（SIMT CUDA）”与“分块向量视角（SPMD Triton）”放在同一屏逐行对照，彻底打通两套 GPU 编程语法。',
        requirements: '直接对照阅读默写，或把上半段 CUDA 保存为 `.cu` 用 `nvcc -c` 编译。',
        steps: [
          '逐行核对 CUDA 的 `idx = blockIdx.x * blockDim.x + threadIdx.x` 与 Triton 的 `offs = tl.program_id(0) * BLOCK + tl.arange(0, BLOCK)`。',
          '记住越界保护的对应关系：CUDA 用标量 `if (idx < n)`，Triton 用向量掩码 `mask = offs < n`。',
        ],
        verifyTip: '掌握这 15 行对应关系后，任何逐元素/行规约算子你都能在 CUDA 与 Triton 之间自由互译。',
      },
      code: `// ===== 1) CUDA C++ 写法（单线程标量视角）=====
#include <cuda_runtime.h>

__global__ void vec_add_cuda(const float* __restrict__ a,
                             const float* __restrict__ b,
                             float* __restrict__ c, int n) {
    int idx = blockIdx.x * blockDim.x + threadIdx.x;  // 每个线程算 1 个标量下标
    if (idx < n) {
        c[idx] = a[idx] + b[idx];
    }
}
// 启动: vec_add_cuda<<<(n + 255) / 256, 256>>>(d_a, d_b, d_c, n);

// ===== 2) 等价 OpenAI Triton 写法（分块向量视角，Python）=====
// @triton.jit
// def vec_add_triton(a_ptr, b_ptr, c_ptr, n, BLOCK: tl.constexpr):
//     pid  = tl.program_id(0)
//     offs = pid * BLOCK + tl.arange(0, BLOCK)       # 一次算 BLOCK 个连续下标
//     mask = offs < n
//     a = tl.load(a_ptr + offs, mask=mask, other=0.0)
//     b = tl.load(b_ptr + offs, mask=mask, other=0.0)
//     tl.store(c_ptr + offs, a + b, mask=mask)
// 启动: vec_add_triton[(triton.cdiv(n, 1024),)](a, b, c, n, BLOCK=1024)`,
    },
  ],

  '4.3': [
    {
      type: 'heading',
      text: '本课必背手写语法：PyTorch 触发内置融合算子（SDPA / Fused Adam / AddRMSNorm）',
    },
    {
      type: 'table',
      headers: ['必须会手写的融合算子 API', '省掉的 HBM 读写次数', '避坑要点'],
      rows: [
        ['F.scaled_dot_product_attention(q, k, v, is_causal=True)', '自动路由至 FlashAttention-2 / Memory-Efficient Attention，消掉 O(S²) 显存读写', '输入必须是 [B, H, S, D] 且 BF16/FP16；传入自定义 float mask 会强制退回非 Flash 路径'],
        ['torch.optim.AdamW(params, lr=1e-4, fused=True)', '把参数梯度更新的 4 个小 Kernel 融成 1 个 CUDA Multi-Tensor Kernel', '仅支持全部参数在 CUDA 上且同 dtype，能把优化器步耗时压低 2–4×'],
        ['torch.nn.functional.rms_norm(x, (dim,), weight, eps=1e-6)', 'PyTorch 2.4+ 原生 C++/CUDA 融合 RMSNorm，替代手写 5 行碎算子', '若还要与前一步 Residual Add 融合，需用 torch.compile 或手写 Triton/FlashInfer Kernel'],
      ],
    },
  ],

  '4.4': [
    {
      type: 'heading',
      text: '本课必背手写语法：torch.compile 生产级开关与图断裂（Graph Break）排查命令',
    },
    {
      type: 'table',
      headers: ['必须会手写的 torch.compile / 环境变量语法', '工程作用', '避坑要点'],
      rows: [
        ['model = torch.compile(model, mode="max-autotune", fullgraph=True)', '开启最高级 Inductor Triton 自动调优 + CUDA Graph，并强制不允许图断裂', '遇到 print()、.item()、Python dict 动态键时 fullgraph=True 会直接指出断裂行号'],
        ['TORCH_LOGS="graph_breaks,output_code" python app.py', '打印所有图断裂原因，并把 Inductor 自动生成的真实 Triton 源码吐到终端供你学习', '看 Inductor 生成的 Triton 代码是学习高质量 Triton 写法最快的捷径'],
        ['torch._dynamo.mark_dynamic(x, dim=1, min=1, max=4096)', '告诉编译器第 1 维（seq_len）是动态变化的，只编译 1 份泛化 Kernel 避免每次变长重编译', 'LLM 推理变长输入必配，否则每来一个新长度都卡顿几秒重编译'],
      ],
    },
    {
      type: 'code',
      title: '可运行手写模板：torch._dynamo.explain() 一键揪出图断裂（Graph Break）',
      filename: 'compile_graph_break_check.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: '本地 Python + PyTorch 2.x（CPU / GPU 均可运行）',
        envTone: 'ok',
        purpose: '演示如何在写模型代码时用 `torch._dynamo.explain()` 精准找出导致算子融合失败的 `.item()` 图断裂，并验证改写后的零断裂整图。',
        requirements: 'Python + PyTorch 2.1+。',
        steps: [
          '保存为 `compile_graph_break_check.py` 并运行 `python compile_graph_break_check.py`。',
          '观察 `bad_fn` 如何因为 `if x.sum().item() > 0` 被劈成 2 张碎图，而 `good_fn` 用 `torch.where` 保持 0 次断裂。',
        ],
        verifyTip: '终端会打印 `bad_fn graph_break_count=1`、`good_fn graph_break_count=0`，让你学会用张量算子替代数据依赖的 Python if。',
      },
      code: `import torch

def bad_fn(x: torch.Tensor) -> torch.Tensor:
    y = x * 2.0
    if y.sum().item() > 0:  # 反例：数据依赖的 Python 分支 + .item() 强行劈断计算图！
        return y + 1.0
    return y - 1.0

def good_fn(x: torch.Tensor) -> torch.Tensor:
    y = x * 2.0
    cond = (y.sum() > 0)    # 正例：全程留在张量图里，零图断裂
    return torch.where(cond, y + 1.0, y - 1.0)

x = torch.randn(4, 16)
exp_bad = torch._dynamo.explain(bad_fn)(x)
exp_good = torch._dynamo.explain(good_fn)(x)
print(f"bad_fn  图数量={exp_bad.graph_count},  图断裂次数={exp_bad.graph_break_count}")
print(f"good_fn 图数量={exp_good.graph_count}, 图断裂次数={exp_good.graph_break_count}")`,
    },
  ],

  '4.5': [
    {
      type: 'heading',
      text: '本课必背手写语法：CUDA 生态核心库调用与 C++ PyBind11 扩展入口',
    },
    {
      type: 'table',
      headers: ['必须会手写的 PyTorch C++ 扩展 / CUDA 库语法', '工程作用', '避坑要点'],
      rows: [
        ['from torch.utils.cpp_extension import load\nmod = load("my_op", sources=["op.cpp", "op.cu"], extra_cuda_cflags=["-O3"])', 'JIT 实时编译并把你手写的 CUDA C++ 核函数挂载成 Python 可直接调用的模块', '比写完整 setup.py 快得多，适合快速验证自定义 CUDA Kernel'],
        ['PYBIND11_MODULE(TORCH_EXTENSION_NAME, m) { m.def("fused_op", &fused_op, "desc"); }', '在 C++ 文件末尾暴露函数给 Python 调用的 1 行标准胶水宏', '更现代的 PyTorch 2.x 推荐 TORCH_LIBRARY(my_ns, m) 以同时兼容 torch.compile'],
        ['TORCH_CHECK(x.is_cuda() && x.is_contiguous(), "x must be contiguous CUDA tensor");', 'C++ 算子入口必写的安全防线：防止调用方传 CPU 张量或非连续切片导致显存踩踏', '所有 C++ 算子取裸指针 x.data_ptr<float>() 前必须先过 TORCH_CHECK！'],
      ],
    },
  ],

  '4.6': [
    {
      type: 'heading',
      text: '本课必背手写语法：昇腾 NPU PyTorch 迁移与 CANN 算子排障命令',
    },
    {
      type: 'table',
      headers: ['必须会手写的昇腾 CANN / torch_npu 语法', '工程作用', '避坑要点'],
      rows: [
        ['import torch, torch_npu\nfrom torch_npu.contrib import transfer_to_npu', '一行把现有 CUDA PyTorch 脚本自动映射到昇腾 NPU（自动拦截 .cuda() 与 nccl→hccl）', '迁移排障时若性能异常，先查有没有冷门算子静默回退到 Host CPU'],
        ['export ASCEND_RT_VISIBLE_DEVICES=0,1\nexport HCCL_CONNECT_TIMEOUT=600', '指定可见昇腾 NPU 卡号（等价 CUDA_VISIBLE_DEVICES）并调大集合通信建链超时', '物理卡号与逻辑卡号不一致时先用 npu-smi info -m 核对'],
        ['torch_npu.npu_rms_norm(x, weight, epsilon=1e-6)\ntorch_npu.npu_fusion_attention(...)', '直接调用昇腾官方融合算子库（AtenNPU），绕开小算子反复搬运 HBM', '昇腾上用官方融合 API 往往比 Eager 组合快 3–10 倍'],
      ],
    },
  ],

  '4.7': [
    {
      type: 'heading',
      text: '本课必背手写语法：Python 火焰图（py-spy）、Linux perf 与 C++ 内存体检命令',
    },
    {
      type: 'table',
      headers: ['必须会手写的诊断命令', '抓哪类底层问题', '避坑要点'],
      rows: [
        ['py-spy record -o flame.svg --pid <PID> --duration 30', '零侵入抓取线上 vLLM / Python 进程的 CPU 火焰图，一眼抓出 Tokenizer/JSON/调度锁瓶颈', '加 --native 参数还能把底层 C++/Cython 栈一起抓出来；容器内需 SYS_PTRACE 权限'],
        ['perf top -p <PID>\nperf record -F 99 -g -p <PID> -- sleep 20 && perf report', 'Linux 内核级 CPU 热点剖析：揪出 memcpy、pthread_mutex_lock 自旋与内核态系统调用耗时', '编译 C++ 时加 -fno-omit-frame-pointer 火焰图调用栈才完整不断层'],
        ['g++ -O1 -g -fsanitize=address,undefined -pthread main.cpp -o test && ./test', 'AddressSanitizer (ASan) + UBSan：秒抓 C++ 数组越界、Use-After-Free 与内存泄漏', '写完自定义 C++/CUDA Host 内存池代码，上线前必跑一遍 ASan 过安检'],
      ],
    },
  ],

  '4.8': [
    {
      type: 'heading',
      text: '三、四大算子后端必背手写原语全对照（Triton / CUDA C++ / TileLang / 昇腾 Ascend C）',
    },
    {
      type: 'paragraph',
      text: '同样是写一个打满 HBM 带宽的融合算子，四套生态的「硬件抽象层」和「必背手写原语」差异一目了然。把下面这张对照表背下来，跨芯片迁移算子时能直接逐行翻译：',
    },
    {
      type: 'table',
      headers: ['编程动作', 'OpenAI Triton (Python) / TileLang', 'NVIDIA CUDA C++ / 昇腾 Ascend C'],
      rows: [
        [
          '核函数入口与核定位',
          'Triton: @triton.jit + tl.program_id(0)\nTileLang: @T.prim_func + T.Kernel(grid) as bx',
          'CUDA: __global__ + blockIdx.x * blockDim.x + threadIdx.x\nAscend C: extern "C" __global__ __aicore__ + GetBlockIdx()',
        ],
        [
          '声明片上高速缓存 (SRAM / UB)',
          'Triton: 编译器自动管理寄存器/SMEM\nTileLang: A_s = T.alloc_shared((BM, BK), "float16")',
          'CUDA: __shared__ float smem[32][33];\nAscend C: TQue<QuePosition::VECIN, 2> inQueueX; (双缓冲 Unified Buffer)',
        ],
        [
          '全局显存 ↔ 片上搬运',
          'Triton: tl.load(ptr + offs, mask=m, other=0.0) / tl.store(...)\nTileLang: T.copy(A[bx*BM, k*BK], A_s)',
          'CUDA: float4 合并读 或 cp.async 异步搬运\nAscend C: DataCopy(xLocal, xGm[offset], tileLen) + EnQue / DeQue',
        ],
        [
          '核内同步与流水线',
          'Triton: 编译器自动插入同步\nTileLang: for k in T.Pipelined(K, num_stages=3):',
          'CUDA: __syncthreads() / __shfl_down_sync()\nAscend C: 严格三段流水 CopyIn() → Compute() → CopyOut() + TQue 乒乓同步',
        ],
        [
          '向量融合计算 / 矩阵乘',
          'Triton: x * tl.sigmoid(x) / tl.dot(a, b)\nTileLang: T.gemm(A_s, B_s, C_local)',
          'CUDA: expf / rsqrtf / wmma / wgmma\nAscend C: Vector 核 Mul/Add/Exp/ReduceSum；Cube 核 Matmul<...>',
        ],
      ],
    },
    {
      type: 'code',
      title: '必背手写骨架：昇腾 Ascend C 经典三段式流水线核函数（CopyIn → Compute → CopyOut）',
      filename: 'ascend_c_fused_silu_mul.cpp',
      language: 'cpp',
      defaultExpanded: false,
      guide: {
        envTag: '华为昇腾 CANN Ascend C 核函数语法骨架（对比 Triton 理解调度差异）',
        envTone: 'd3',
        purpose: '直观展示昇腾 Da Vinci 架构为什么与 GPU 的“隐式缓存+上万线程”截然不同：Ascend C 必须显式操控 GlobalTensor、Unified Buffer 队列（TQue 双缓冲）与 CopyIn / Compute / CopyOut 三段流水线。',
        requirements: '对照上方 Triton SwiGLU 代码阅读背诵核心类与 API；实际编译需在华为昇腾 CANN 8.0+ 环境下使用 `bisheng` / `msopgen` 工具链。',
        steps: [
          '重点记住 4 个高频类名：`GlobalTensor<half>`、`LocalTensor<half>`、`TPipe`、`TQue<QuePosition::VECIN, 2>`（2 代表 Double Buffer 乒乓缓冲）。',
          '逐行追踪一个 Tile 的生命周期：`AllocTensor` → `DataCopy` → `EnQue`（入队）→ `DeQue`（出队）→ 向量指令计算 → `FreeTensor`。',
          '对比 Triton 版 SwiGLU：体会为什么 Triton 写 15 行就能跑，而 Ascend C 虽然显式控制更繁琐，但能精准压榨 DMA 与 Vector 核的并行流水。',
        ],
        verifyTip: '面试问到“GPU Triton 与昇腾 Ascend C 编程范式有何区别”时，直接讲出 GlobalTensor/LocalTensor、TQue 双缓冲和三段流水线即可降维打击。',
      },
      code: `// 昇腾 Ascend C 融合核函数骨架：演示 y = silu(gate) * up 的核心 API 与三段式流水线
#include "kernel_operator.h"
using namespace AscendC;

constexpr int32_t BUFFER_NUM = 2;  // Double Buffer 乒乓双缓冲：搬运与计算重叠

class KernelFusedSwiGLU {
public:
    __aicore__ inline void Init(GM_ADDR gate, GM_ADDR up, GM_ADDR out,
                                uint32_t totalLen, uint32_t tileLen) {
        // 1. 按当前 AI Core 编号（GetBlockIdx）切分全局显存（Global Memory）视图
        uint32_t blockLen = totalLen / GetBlockNum();
        uint32_t offset = blockLen * GetBlockIdx();
        gateGm.SetGlobalBuffer((__gm__ half*)gate + offset, blockLen);
        upGm.SetGlobalBuffer((__gm__ half*)up + offset, blockLen);
        outGm.SetGlobalBuffer((__gm__ half*)out + offset, blockLen);
        this->tileLen = tileLen;
        this->tileNum = blockLen / tileLen;

        // 2. 在片上 Unified Buffer (UB) 为输入/输出队列申请双缓冲槽位
        pipe.InitBuffer(inQueueGate, BUFFER_NUM, tileLen * sizeof(half));
        pipe.InitBuffer(inQueueUp,   BUFFER_NUM, tileLen * sizeof(half));
        pipe.InitBuffer(outQueueY,   BUFFER_NUM, tileLen * sizeof(half));
    }

    __aicore__ inline void Process() {
        for (uint32_t i = 0; i < tileNum; ++i) {
            CopyIn(i);    // 阶段1：MTE2 搬运单元把 HBM Tile 搬进片上 UB
            Compute();    // 阶段2：Vector 核在 UB 内原地完成 SiLU + Mul 融合计算
            CopyOut(i);   // 阶段3：MTE3 搬运单元把结果写回 HBM
        }
    }

private:
    __aicore__ inline void CopyIn(uint32_t progress) {
        LocalTensor<half> gLoc = inQueueGate.AllocTensor<half>();
        LocalTensor<half> uLoc = inQueueUp.AllocTensor<half>();
        DataCopy(gLoc, gateGm[progress * tileLen], tileLen);
        DataCopy(uLoc, upGm[progress * tileLen], tileLen);
        inQueueGate.EnQue(gLoc);
        inQueueUp.EnQue(uLoc);
    }

    __aicore__ inline void Compute() {
        LocalTensor<half> gLoc = inQueueGate.DeQue<half>();
        LocalTensor<half> uLoc = inQueueUp.DeQue<half>();
        LocalTensor<half> yLoc = outQueueY.AllocTensor<half>();
        Silu(yLoc, gLoc, tileLen);         // Vector 向量指令：y = silu(gate)
        Mul(yLoc, yLoc, uLoc, tileLen);    // Vector 向量指令：y = y * up（全程不落回 HBM！）
        outQueueY.EnQue(yLoc);
        inQueueGate.FreeTensor(gLoc);
        inQueueUp.FreeTensor(uLoc);
    }

    __aicore__ inline void CopyOut(uint32_t progress) {
        LocalTensor<half> yLoc = outQueueY.DeQue<half>();
        DataCopy(outGm[progress * tileLen], yLoc, tileLen);
        outQueueY.FreeTensor(yLoc);
    }

    TPipe pipe;
    TQue<QuePosition::VECIN, BUFFER_NUM> inQueueGate, inQueueUp;
    TQue<QuePosition::VECOUT, BUFFER_NUM> outQueueY;
    GlobalTensor<half> gateGm, upGm, outGm;
    uint32_t tileLen = 0, tileNum = 0;
};

extern "C" __global__ __aicore__ void fused_swiglu_ascend(
    GM_ADDR gate, GM_ADDR up, GM_ADDR out, uint32_t totalLen, uint32_t tileLen) {
    KernelFusedSwiGLU op;
    op.Init(gate, up, out, totalLen, tileLen);
    op.Process();
}`,
    },
  ],

  '5.1': [
    {
      type: 'heading',
      text: '本课必背手写语法：手写带 KV Cache 增量缓存的 Self-Attention（面试必考）',
    },
    {
      type: 'table',
      headers: ['必须会手写的 KV Cache 写法', '工程作用', '避坑要点'],
      rows: [
        ['k_cache[:, :, pos:pos+seq_len, :] = k_new', '原地写入预分配的定长 KV 缓存池（O(1) 零内存重分配）', '新手常写 torch.cat([k_past, k_new], dim=2)，长序列 Decode 会触发 O(S²) 显存反复拷贝'],
        ['attn = F.scaled_dot_product_attention(q, k_view, v_view, is_causal=(seq_len > 1))', 'Prefill (seq_len > 1) 开启因果掩码，Decode (seq_len == 1) 无需掩码直接看全量历史 KV', 'Decode 时传 is_causal=True 且 Q 长度为 1、K 长度为 S，部分版本会只看第 0 个 Token 算错！务必设 is_causal=False'],
        ['output = model.generate(**inputs, use_cache=True, max_new_tokens=128)', 'HuggingFace 开启 KV Cache 的显式开关', '做显存对比实验时切换 use_cache=False 可亲眼看到 O(S²) 重复计算变慢几十倍'],
      ],
    },
    {
      type: 'code',
      title: '面试必背手写代码：45 行 PyTorch 实现预分配静态 KV Cache 的 Prefill + Decode Attention',
      filename: 'kv_cache_attention_handwrite.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: '本地 Python + PyTorch（CPU / GPU 均可直接运行）',
        envTone: 'ok',
        purpose: '大厂推理岗位最高频手写题：用预分配静态 Buffer 实现 Prefill + 逐步 Decode 的 KV Cache Self-Attention，并与全量重算做逐元素数值比对（验证 0 误差）。',
        requirements: 'Python + PyTorch。',
        steps: [
          '保存为 `kv_cache_attention_handwrite.py` 并运行。',
          '核对最后一行打印的 `Decode vs 全量重算 max_diff`，确认 KV Cache 与重算数学 100% 等价。',
        ],
        verifyTip: '你会看到 `max_diff < 1e-6`，并且彻底理解 `k_cache[:, :, pos:pos+S]` 原地写入与 `is_causal=(S > 1)` 的工程细节。',
      },
      code: `import torch
import torch.nn as nn
import torch.nn.functional as F

class CachedSelfAttention(nn.Module):
    def __init__(self, hidden: int = 256, n_heads: int = 4, max_seq: int = 512):
        super().__init__()
        self.n_heads = n_heads
        self.head_dim = hidden // n_heads
        self.qkv = nn.Linear(hidden, hidden * 3, bias=False)
        self.out = nn.Linear(hidden, hidden, bias=False)
        self.register_buffer("k_cache", torch.zeros(1, n_heads, max_seq, self.head_dim))
        self.register_buffer("v_cache", torch.zeros(1, n_heads, max_seq, self.head_dim))

    def forward(self, x: torch.Tensor, start_pos: int = 0, use_cache: bool = True):
        B, S, H = x.shape
        q, k, v = self.qkv(x).chunk(3, dim=-1)
        q = q.view(B, S, self.n_heads, self.head_dim).transpose(1, 2)
        k = k.view(B, S, self.n_heads, self.head_dim).transpose(1, 2)
        v = v.view(B, S, self.n_heads, self.head_dim).transpose(1, 2)

        if use_cache:
            end_pos = start_pos + S
            self.k_cache[:B, :, start_pos:end_pos, :] = k  # 原地写入，绝不 torch.cat 重分配
            self.v_cache[:B, :, start_pos:end_pos, :] = v
            k_all = self.k_cache[:B, :, :end_pos, :]
            v_all = self.v_cache[:B, :, :end_pos, :]
        else:
            k_all, v_all = k, v

        # 关键细节：Prefill(S>1) 需要因果掩码；单步 Decode(S==1) Q 就在末尾，绝不能开 is_causal=True
        y = F.scaled_dot_product_attention(q, k_all, v_all, is_causal=(S > 1))
        return self.out(y.transpose(1, 2).contiguous().view(B, S, H))

torch.manual_seed(0)
attn = CachedSelfAttention().eval()
full_x = torch.randn(1, 12, 256)

with torch.inference_mode():
    ref = attn(full_x, start_pos=0, use_cache=False)        # 对照：整段一次性算
    _ = attn(full_x[:, :10, :], start_pos=0, use_cache=True)  # Prefill 前 10 token
    y10 = attn(full_x[:, 10:11, :], start_pos=10, use_cache=True)  # Decode 第 11 token
    y11 = attn(full_x[:, 11:12, :], start_pos=11, use_cache=True)  # Decode 第 12 token

diff = (ref[:, 11:12, :] - y11).abs().max().item()
print(f"Prefill+Decode KV Cache vs 全量重算 max_diff = {diff:.2e} (数值完全等价!)")`,
    },
  ],

  '5.2': [
    {
      type: 'heading',
      text: '本课必背手写语法：手写 PagedAttention 逻辑块到物理块（Block Table）查表机制',
    },
    {
      type: 'table',
      headers: ['必须会手写的 PagedAttention 索引公式', '工程含义', '避坑要点'],
      rows: [
        ['logical_blk = token_pos // block_size\nblk_offset  = token_pos % block_size', '把连续逻辑 Token 位置拆成“页号 + 页内偏移”（通常 block_size = 16）', '完全类比操作系统虚拟内存分页：每个请求无需连续大块显存，碎片率 < 4%'],
        ['phys_blk = block_table[req_id, logical_blk]\nkv_pool[phys_blk, blk_offset] = new_kv', '通过块表把逻辑页翻译为全局显存池里的物理块号并写入', '共享系统提示词（Prefix Caching）只需让多条请求的 block_table[req, 0..k] 指向同一批物理块并 ref_cnt++'],
        ['free_blocks.pop()  /  free_blocks.append(phys_blk)', '用 O(1) 空闲块栈实现极速显存分配与释放，零 cudaMalloc 系统调用', '请求结束或被抢占（Preemption）时记得递减引用计数，归零后立刻回收到 free_blocks'],
      ],
    },
    {
      type: 'code',
      title: '可运行手写模板：35 行手写最小 PagedAttention 显存池与 Block Table 读写',
      filename: 'mini_paged_kv_table.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: '本地 Python + PyTorch（CPU / GPU 均可直接运行）',
        envTone: 'ok',
        purpose: '亲手写出 vLLM PagedAttention 最底层的物理块显存池 `kv_pool`、空闲栈 `free_blocks` 与 `block_table` 查表读写逻辑，彻底摆脱黑盒感。',
        requirements: 'Python + PyTorch。',
        steps: [
          '保存为 `mini_paged_kv_table.py` 并运行 `python mini_paged_kv_table.py`。',
          '观察 2 条长度不同的请求如何按需动态切块、互不干扰地写入同一块全局 `kv_pool`，再按逻辑顺序无损读回。',
        ],
        verifyTip: '你会看到逻辑上连续的 20 个 Token 被零碎片分散存放在物理块里，按 `block_table` 拼回后的误差为 `0.00e+00`。',
      },
      code: `import torch

class MiniPagedKVCache:
    def __init__(self, num_blocks: int = 32, block_size: int = 16, head_dim: int = 64):
        self.block_size = block_size
        # 启动时一次性预分配全局物理 KV 块池（后续推理零 cudaMalloc！）
        self.pool = torch.zeros(num_blocks, block_size, head_dim)
        self.free_blocks = list(range(num_blocks - 1, -1, -1))
        self.block_tables: dict[int, list[int]] = {}

    def append_token(self, req_id: int, pos: int, vec: torch.Tensor):
        tbl = self.block_tables.setdefault(req_id, [])
        logical_blk, offset = divmod(pos, self.block_size)
        if logical_blk >= len(tbl):
            assert self.free_blocks, "KV Cache OOM: 需要触发抢占/Swap!"
            tbl.append(self.free_blocks.pop())
        phys_blk = tbl[logical_blk]
        self.pool[phys_blk, offset] = vec

    def gather_seq(self, req_id: int, length: int) -> torch.Tensor:
        tbl = self.block_tables[req_id]
        out = [self.pool[tbl[p // self.block_size], p % self.block_size] for p in range(length)]
        return torch.stack(out, dim=0)

cache = MiniPagedKVCache(num_blocks=16, block_size=8, head_dim=32)
gt = torch.randn(20, 32)
for pos in range(20):
    cache.append_token(req_id=101, pos=pos, vec=gt[pos])

recovered = cache.gather_seq(req_id=101, length=20)
print("请求101 物理块映射表:", cache.block_tables[101], "| 剩余空闲块:", len(cache.free_blocks))
print(f"分页拼回最大误差 = {(gt - recovered).abs().max().item():.2e}")`,
    },
  ],

  '5.3': [
    {
      type: 'heading',
      text: '本课必背手写语法：GQA 广播免拷贝与 MLA 低秩投影写法',
    },
    {
      type: 'table',
      headers: ['必须会手写的 GQA / MLA 代码写法', '工程作用', '避坑要点'],
      rows: [
        ['F.scaled_dot_product_attention(q, k, v, enable_gqa=True)  # PyTorch 2.5+', '原生支持 GQA（n_q_heads > n_kv_heads），彻底省掉 repeat_interleave 显存拷贝！', 'PyTorch 2.4 及以前手写 repeat_interleave 会把 KV 显存临时膨胀 4–8 倍并拖慢 Decode'],
        ['c_kv = self.kv_a_proj(x)  # [B, S, 512] 只缓存极窄的压缩潜向量', 'DeepSeek MLA 显存直降 93% 的核心：KV Cache 只存低秩向量 c_kv + RoPE k_pe', 'Decode 阶段把升维矩阵 W_UK 吸收进 W_Q（Weight Absorption），直接用 Q 乘 c_kv 不展开大 KV'],
        ['kv_heads_group = n_q_heads // n_kv_heads\nq_grouped = q.view(B, n_kv_heads, kv_heads_group, S, D)', '手写兼容老版本 PyTorch 的 GQA 零拷贝视图写法', '用广播 [B, n_kv, group, S, D] @ [B, n_kv, 1, D, T] 替代 repeat_interleave'],
      ],
    },
  ],

  '5.4': [
    {
      type: 'heading',
      text: '本课必背手写语法：投机采样（Speculative Decoding）验证与 vLLM 启动参数',
    },
    {
      type: 'table',
      headers: ['必须会手写的投机采样写法 / 命令', '工程作用', '避坑要点'],
      rows: [
        ['vllm serve Qwen/Qwen2.5-72B-Instruct --speculative-config \'{"model":"Qwen/Qwen2.5-1.5B-Instruct","num_speculative_tokens":5}\'', 'vLLM 生产开启草稿模型投机采样，单并发代码/问答提速 1.8×–2.5×', '并发 Batch 很大（Compute-Bound）时投机采样会抢占算力导致负优化，需设动态关闭阈值'],
        ['accept = torch.rand_like(p_draft) < torch.minimum(torch.ones_like(p_draft), p_target / (p_draft + 1e-8))', '投机采样拒绝采样核心公式：保证输出分布与大模型 100% 数学无损一致', '第 k 个草稿被拒绝后，必须从归一化残差分布 norm(max(0, p_target - p_draft)) 重采样 1 个修正 Token'],
      ],
    },
  ],

  '5.5': [
    {
      type: 'heading',
      text: '本课必背手写语法：Prefill / Decode 分离与 Chunked Prefill 调参',
    },
    {
      type: 'table',
      headers: ['必须会手写的引擎参数 / 语法', '工程作用', '避坑要点'],
      rows: [
        ['vllm serve ... --enable-chunked-prefill --max-num-batched-tokens 2048', '单池下把长 Prompt 切成 2048 Token 小片与 Decode 混批，消除长首字阻塞尾延迟', 'max-num-batched-tokens 设太小（如 256）会拖慢 TTFT，设太大（如 16384）会拉高 TPOT 抖动'],
        ['--kv-transfer-config \'{"kv_connector":"NixlConnector","kv_role":"kv_producer"}\'', 'vLLM / Dynamo P/D 分离实例间通过 RDMA/NIXL 直传 KV Cache 的标准配置入口', 'Prefill 节点与 Decode 节点之间的网卡带宽必须 >= 100Gbps，否则 KV 传输会反超 Prefill 耗时'],
      ],
    },
  ],

  '5.6': [
    {
      type: 'heading',
      text: '本课必背手写语法：手写 MoE Top-K Router 路由与权重加权合并',
    },
    {
      type: 'table',
      headers: ['必须会手写的 MoE PyTorch 原语', '工程作用', '避坑要点'],
      rows: [
        ['logits = self.gate(x)  # [N_tokens, N_experts]\nw, idx = torch.topk(F.softmax(logits.float(), dim=-1), k=2, dim=-1)', '为每个 Token 选出概率最高的 Top-K 专家编号与归一化权重', 'Top-K 之后务必重新归一化：w = w / w.sum(dim=-1, keepdim=True)'],
        ['mask = (expert_idx == e).any(dim=-1)\ntoken_ids = torch.where(mask)[0]', '按专家分组收集路由到第 e 个专家的 Token 子集', '生产级融合写法会把所有专家打包进 Grouped GEMM（cutlass / Triton fused_moe），绝不用 Python for 循环跑 256 个专家'],
        ['vllm serve DeepSeek-V3 --enable-expert-parallel --tensor-parallel-size 8', '多卡推理同时开启专家并行（EP）+ 张量并行，避免所有卡重复存 256 个专家权重', 'EP 依赖高速 NVLink/IB 的 All-to-All 通信，必须确保跨机 RDMA 健康'],
      ],
    },
    {
      type: 'code',
      title: '面试必背手写代码：30 行手写标准 Sparse MoE Top-2 Router + 专家分发层',
      filename: 'mini_moe_router_handwrite.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: '本地 Python + PyTorch（CPU / GPU 均可直接运行）',
        envTone: 'ok',
        purpose: '亲手写出 Mixtral / DeepSeek 风格的 Sparse MoE Router（Gate → Softmax → Top-K → 重归一化 → 路由统计与加权汇总），看清专家负载不均现象。',
        requirements: 'Python + PyTorch。',
        steps: [
          '保存为 `mini_moe_router_handwrite.py` 并运行。',
          '观察每个专家实际分到的 Token 数量分布，理解为什么训练要加 Load Balance Aux Loss、推理怕专家饥饿。',
        ],
        verifyTip: '你会看到 64 个 Token × Top-2 = 128 次专家调用在 8 个专家上的真实分布，以及无误差的输出 shape。',
      },
      code: `import torch
import torch.nn as nn
import torch.nn.functional as F

class MiniSparseMoE(nn.Module):
    def __init__(self, hidden: int = 128, n_experts: int = 8, top_k: int = 2):
        super().__init__()
        self.n_experts = n_experts
        self.top_k = top_k
        self.gate = nn.Linear(hidden, n_experts, bias=False)
        self.experts = nn.ModuleList([
            nn.Sequential(nn.Linear(hidden, hidden * 2, bias=False), nn.SiLU(), nn.Linear(hidden * 2, hidden, bias=False))
            for _ in range(n_experts)
        ])

    def forward(self, x: torch.Tensor):
        B, S, H = x.shape
        flat = x.view(-1, H)  # [N, H]
        probs = F.softmax(self.gate(flat).float(), dim=-1)
        top_w, top_idx = torch.topk(probs, k=self.top_k, dim=-1)
        top_w = (top_w / top_w.sum(dim=-1, keepdim=True)).to(x.dtype)  # 关键：重归一化

        out = torch.zeros_like(flat)
        loads = []
        for e in range(self.n_experts):
            tok_pos, slot = torch.where(top_idx == e)
            loads.append(int(tok_pos.numel()))
            if tok_pos.numel() == 0:
                continue
            expert_out = self.experts[e](flat[tok_pos])
            out.index_add_(0, tok_pos, expert_out * top_w[tok_pos, slot].unsqueeze(-1))
        return out.view(B, S, H), loads

torch.manual_seed(7)
moe = MiniSparseMoE(hidden=128, n_experts=8, top_k=2).eval()
with torch.inference_mode():
    y, loads = moe(torch.randn(2, 32, 128))
print(f"MoE 输出 shape={tuple(y.shape)} | 8个专家负载(Token数)={loads} | 总调用={sum(loads)}")`,
    },
  ],

  '5.7': [
    {
      type: 'heading',
      text: '本课必背手写语法：主流推理引擎科学压测标准命令（vLLM / SGLang）',
    },
    {
      type: 'table',
      headers: ['必须会手写的压测命令', '工程作用', '避坑要点'],
      rows: [
        ['vllm bench serve --model Qwen/Qwen2.5-7B-Instruct --dataset-name random --random-input-len 1024 --random-output-len 256 --request-rate 8 --num-prompts 200', 'vLLM 官方开环泊松压测（按固定 QPS 到达率测真实 TTFT/TPOT P99）', '切忌用 --request-rate inf（瞬间全砸进去）得出的吞吐去承诺线上延迟 SLA'],
        ['python3 -m sglang.launch_server --model-path Qwen/Qwen2.5-7B-Instruct --port 30000 --mem-fraction-static 0.88', '启动 SGLang 引擎（默认内置 RadixAttention 前缀树缓存）', '横评 vLLM vs SGLang 必须锁死同模型权重、同精度、同随机输入输出分布与同 max_model_len'],
      ],
    },
  ],

  '5.8': [
    {
      type: 'heading',
      text: '本课必背手写语法：Prefix Cache 命中率监控与 Agent 长上下文调优开关',
    },
    {
      type: 'table',
      headers: ['必须会手写的引擎指标 / 开关', '工程作用', '避坑要点'],
      rows: [
        ['vllm serve ... --enable-prefix-caching --block-size 16', '开启自动前缀缓存，让多轮 Agent 工具调用复用前面 95% 的系统提示与历史 KV', '系统提示词里绝对不要把精确到秒的时间戳放最开头！会直接破坏整段 Prefix Hash 命中率'],
        ['curl -s http://127.0.0.1:8000/metrics | grep -E "prefix_cache|kv_cache_usage|num_requests_waiting"', '实时拉取 Prometheus 指标，盯紧 KV 显存水位与前缀命中率', 'kv_cache_usage_perc 长期 > 0.90 且 waiting > 0 说明已到显存墙，必须扩容或开 FP8 KV'],
      ],
    },
  ],

  '5.9': [
    {
      type: 'heading',
      text: '本课必背手写语法：生产级 vLLM 引擎启动参数全注解模板',
    },
    {
      type: 'table',
      headers: ['必须会手写的 vLLM 参数', '底层调度含义', '调优经验值'],
      rows: [
        ['--gpu-memory-utilization 0.90', '预分配 90% 显存给权重 + PagedAttention KV 池', '单卡独立部署设 0.90–0.92；若同卡还有其他进程（Embedding/视觉编码）降到 0.75'],
        ['--max-model-len 8192', '硬限制单请求最大上下文，避免按模型默认 128K 预留导致启动 OOM 或并发骤降', '永远按业务 P99.9 长度设为上限，绝不盲目拉满 128K'],
        ['--max-num-seqs 128 --max-num-batched-tokens 4096', '分别限制并发最大序列数与单步调度 Token 预算（Chunked Prefill 核心旋钮）', '延迟敏感型调小 batched-tokens (2048)；离线吞吐型调大 (8192–16384)'],
        ['--tensor-parallel-size 4 --distributed-executor-backend mp', '单机多卡张量并行，用 mp（多进程）替代 Ray 降低小集群启动与调度开销', '跨机多节点才需要切回 --distributed-executor-backend ray'],
      ],
    },
    {
      type: 'code',
      title: '生产级抄作业模板：一条注释拉满的 vLLM 线上服务启动脚本',
      filename: 'launch_vllm_prod.sh',
      language: 'bash',
      defaultExpanded: false,
      guide: {
        envTag: 'Linux GPU 服务器 + vLLM 0.6+（生产启动模板）',
        envTone: 'accent',
        purpose: '把 5.9 课里所有调度器与显存预算参数落成一条可直接复用的生产级 `vllm serve` 启动脚本。',
        requirements: '已安装 `vllm` 的 Linux GPU 节点（如 1×L40S / 4×H100 / 1×4090）。',
        steps: [
          '根据你的 GPU 数量修改 `TP_SIZE` 与 `MODEL_PATH`，保存为 `launch_vllm_prod.sh`。',
          '运行 `bash launch_vllm_prod.sh` 后，另开终端用 `curl http://127.0.0.1:8000/health` 验证就绪。',
        ],
        verifyTip: '启动日志中会精确打印 `Available KV cache memory` 与 `Maximum concurrency`，与 5.9 的 6 步纸面算账互相印证。',
      },
      code: `#!/usr/bin/env bash
set -euo pipefail

export CUDA_VISIBLE_DEVICES=0
export VLLM_USE_V1=1  # 开启 vLLM v1 多进程调度与零开销循环

MODEL_PATH="\${MODEL_PATH:-Qwen/Qwen2.5-7B-Instruct}"
TP_SIZE="\${TP_SIZE:-1}"

vllm serve "\$MODEL_PATH" \\
  --host 0.0.0.0 \\
  --port 8000 \\
  --dtype bfloat16 \\
  --tensor-parallel-size "\$TP_SIZE" \\
  --gpu-memory-utilization 0.90 \\
  --max-model-len 8192 \\
  --max-num-seqs 128 \\
  --max-num-batched-tokens 4096 \\
  --enable-chunked-prefill \\
  --enable-prefix-caching \\
  --disable-log-requests`,
    },
  ],

  '5.10': [
    {
      type: 'heading',
      text: '本课必背手写语法：用 Python 手写 OpenAI 兼容 SSE 流式客户端并精准测 TTFT / TPOT',
    },
    {
      type: 'table',
      headers: ['必须会手写的流式客户端语法', '工程作用', '避坑要点'],
      rows: [
        ['payload = {"model": m, "messages": [...], "stream": True, "max_tokens": 128}', '开启 SSE (Server-Sent Events) 流式输出，拿到首个有效内容块的时间即真实客户端 TTFT', '非流式 stream=False 根本测不出 TTFT，只能测总端到端延迟'],
        ['if line.startswith("data: ") and line != "data: [DONE]": chunk = json.loads(line[6:])', '解析标准 OpenAI SSE 帧，剥离 data: 前缀反序列化 JSON', '第一个 chunk 常只带 role="assistant" 而 content 为空，记 TTFT 时务必判断 delta.get("content") 非空！'],
        ['tpot = (t_end - t_first) / max(out_tokens - 1, 1)', '精确计算除首字之外的逐 Token 生成间隔（TPOT）', '分母是 out_tokens - 1（N 个 Token 之间只有 N-1 个间隔）'],
      ],
    },
    {
      type: 'code',
      title: '可运行手写模板：零第三方依赖（标准库）流式请求 vLLM / Ollama 并测量 TTFT 与 TPOT',
      filename: 'sse_stream_ttft_client.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: '本地纯 Python 标准库（连任意 OpenAI 兼容推理服务即可跑）',
        envTone: 'ok',
        purpose: '无需装额外 SDK，40 行纯标准库手写 SSE 流式解析器，精准打点首字延迟（TTFT）、每字间隔（TPOT）与输出吞吐。',
        requirements: 'Python 3.10+；需有一个本地或远端 OpenAI 兼容接口（如 `vllm serve` 或 `ollama serve` 的 `/v1/chat/completions`）。',
        steps: [
          '确保本地 `vllm` 或 `ollama` 正在 8000/11434 端口运行，修改脚本内 `URL` 与 `MODEL`。',
          '运行 `python sse_stream_ttft_client.py`，观察实时流式吐字与末尾精确的 TTFT/TPOT 统计。',
        ],
        verifyTip: '终端会实时逐字打印回复并在结束时输出 `TTFT=xxx ms | TPOT=xx.x ms/tok | Speed=xx.x tok/s`。',
      },
      code: `import json, time, urllib.request

URL = "http://127.0.0.1:8000/v1/chat/completions"
MODEL = "Qwen/Qwen2.5-7B-Instruct"

def stream_benchmark(prompt: str, max_tokens: int = 128):
    body = json.dumps({
        "model": MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "max_tokens": max_tokens,
        "stream": True,
    }).encode("utf-8")
    req = urllib.request.Request(URL, data=body, headers={"Content-Type": "application/json"})

    t_start = time.perf_counter()
    t_first = None
    chunks = 0

    with urllib.request.urlopen(req, timeout=60) as resp:
        for raw in resp:
            line = raw.decode("utf-8", errors="ignore").strip()
            if not line.startswith("data: "):
                continue
            data_str = line[6:]
            if data_str == "[DONE]":
                break
            delta = json.loads(data_str)["choices"][0].get("delta", {})
            text = delta.get("content") or ""
            if text:
                if t_first is None:
                    t_first = time.perf_counter()
                chunks += 1
                print(text, end="", flush=True)

    t_end = time.perf_counter()
    if t_first is not None:
        ttft_ms = (t_first - t_start) * 1000
        tpot_ms = ((t_end - t_first) * 1000) / max(chunks - 1, 1)
        print(f"\\n--- TTFT={ttft_ms:.1f} ms | TPOT={tpot_ms:.2f} ms/chunk | chunks={chunks} ---")

if __name__ == "__main__":
    print("提示：请先启动本地 vLLM / Ollama OpenAI 兼容服务后再取消下行注释运行。")
    # stream_benchmark("用两句话解释为什么 LLM Decode 是 Memory-Bound。")`,
    },
  ],

  '5.11': [
    {
      type: 'heading',
      text: '本课必背手写语法：K8s GPU 探针、网关背压限流与模型冷启动加速命令',
    },
    {
      type: 'table',
      headers: ['必须会手写的 K8s / Serving 语法', '工程作用', '避坑要点'],
      rows: [
        ['readinessProbe:\n  httpGet: { path: /health, port: 8000 }\n  initialDelaySeconds: 60', '只有等百 GB 权重加载进显存且 /health 返回 200 后，网关才把流量切进新副本', '绝不能不设 readinessProbe 或把超时设太短，否则 Pod 会陷入无限重启死循环（CrashLoopBackOff）'],
        ['kubectl top pods -A && kubectl describe pod <pod> | tail -n 30', '排查 K8s 节点 GPU 调度失败、OOMKilled (Exit 137) 与拉镜像超时第一句命令', '看 Last State: Terminated / Reason: OOMKilled 可 1 秒坐实容器内存上限配小了'],
        ['HF_HUB_ENABLE_HF_TRANSFER=1 huggingface-cli download ...', '开启 Rust 多线程极速下载权重，把 100GB 模型拉取从 30 分钟压到 2 分钟', '生产集群通常用本地 NVMe 镜像盘或 Run:ai Tensorizer / Safetensors mmap 消除冷启动'],
      ],
    },
  ],
};
