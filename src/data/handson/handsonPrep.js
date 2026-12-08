export const HANDSON_PREP = {
  '0.1': [
    {
      type: 'heading',
      text: '五、必背手写环境与包管理命令（不查文档也要张口就来）',
    },
    {
      type: 'table',
      headers: ['必须会手写的命令 / 语法', '工程用途', '高频踩坑与避坑'],
      rows: [
        [
          'python -m venv .venv && .\\.venv\\Scripts\\Activate.ps1',
          'Windows PowerShell 创建并激活隔离虚拟环境（Linux/macOS 用 source .venv/bin/activate）',
          '切忌往系统全局 Python 乱装包；若 PowerShell 报错策略限制，先执行 Set-ExecutionPolicy -Scope CurrentUser RemoteSigned',
        ],
        [
          'pip install torch --index-url https://download.pytorch.org/whl/cu124',
          '指定 CUDA 12.4 官方源安装 GPU 版 PyTorch',
          '直接 pip install torch 默认可能装成 CPU 版，装完必须跑 torch.cuda.is_available() 验真',
        ],
        [
          'export HF_ENDPOINT=https://hf-mirror.com',
          'Linux/WSL2 切换 HuggingFace 国内镜像源（PowerShell 用 $env:HF_ENDPOINT="..."）',
          '下载开源模型权重与 tokenizer 卡超时时第一条必加环境变量',
        ],
        [
          'pip list | grep -iE "torch|triton|vllm"',
          '一行核对当前虚拟环境里的核心深度学习库版本（PowerShell 用 Select-String）',
          '排查“导入错版本/多环境串味”时同时检查 which python / Get-Command python',
        ],
        [
          'nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv',
          '精确导出显卡型号、驱动版本与显存容量，判断是否支持 BF16/FP8 与最高 CUDA 版本',
          'nvidia-smi 右上角显示的是驱动支持的“最高 CUDA 版本”，不是你 venv 里实际安装的 torch CUDA 版本',
        ],
      ],
    },
  ],

  '0.2': [
    {
      type: 'heading',
      text: '三、Python 工程必背手写语法大全（读懂 vLLM / SGLang 源码的 14 个核心写法）',
    },
    {
      type: 'paragraph',
      text: 'AI 基础设施团队面试与日常写评测/推理脚手架，不考冷门语法，但以下 14 个 Python 写法几乎每天都会手写。做到合上文档能独立敲出标准模板，你就跨过了工程 Python 门槛：',
    },
    {
      type: 'table',
      headers: ['必须会手写的 Python 语法', 'AI 系统真实应用场景', '高频踩坑与避坑'],
      rows: [
        [
          'def alloc(n: int, tag: str | None = None) -> list[int]:',
          'Type Hints 类型注解：vLLM / SGLang 源码全覆盖，让 IDE 自动补全并拦截类型错传',
          'Python 3.10+ 支持 list[int] | None；低版本需 from typing import Optional, List',
        ],
        [
          '@dataclass(slots=True)\nclass Req: req_id: str; tokens: list[int] = field(default_factory=list)',
          '定义请求元数据、KV Block 描述符、压测配置结构体，slots=True 省内存且提速',
          '绝对不要写 tokens: list = [] 作为默认参数！可变默认值会被所有实例共享，必须用 field(default_factory=list)',
        ],
        [
          'def stream_tokens(n: int):\n  for i in range(n): yield f"tok_{i}"',
          'yield 生成器：LLM 流式推理（SSE）每 Decode 一步立刻吐出 1 个 Token，不等整句生成完',
          '生成器只能遍历一次；需要把值交给外层异步流时用 async def + yield（异步生成器）',
        ],
        [
          '@contextmanager\ndef cuda_timer(name: str):\n  ...; yield; ...',
          'with 上下文管理器：自动管理 CUDA 计时、torch.inference_mode()、文件/锁释放',
          '如果 yield 之间抛异常，必须把清理逻辑放进 try ... finally，否则资源会泄漏',
        ],
        [
          'async def call_one(i): await asyncio.sleep(0.01)\nawait asyncio.gather(*(call_one(i) for i in range(64)))',
          'asyncio 协程并发：写 OpenAI 兼容并发压测客户端、API Server 异步收发请求',
          '协程里千万别调用阻塞型 time.sleep() 或同步 requests.get()，会把整个事件循环卡死，必须用 asyncio.sleep / httpx.AsyncClient',
        ],
        [
          'lens = [len(s) for s in seqs if len(s) > 0]\nid2len = {r.req_id: len(r.tokens) for r in reqs}',
          '列表 / 字典推导式：调度器每秒数千次筛选活跃请求、构建映射表，比手写 append 快且清晰',
          '超过两层嵌套就别强行写一行推导式，拆成普通循环更易读且好打断点',
        ],
        [
          'for idx, (k, v) in enumerate(zip(keys, vals)):',
          'enumerate + zip 同步遍历索引与多组序列（如批量 Token ID 与对应位置编码 position_ids）',
          'Python 3.10+ 建议加 zip(a, b, strict=True)，防止两数组长度不一致时被静默截断',
        ],
        [
          'def wrap(fn):\n  @functools.wraps(fn)\n  def inner(*args, **kwargs): return fn(*args, **kwargs)',
          '装饰器与 *args/**kwargs 透传：PyTorch Hook、性能打点、@triton.jit 底层都靠这套机制',
          '漏写 @functools.wraps(fn) 会丢失原函数名 __name__，导致 Profiler 火焰图里全显示成 inner',
        ],
        [
          'items.sort(key=lambda r: (r.priority, r.arrival_ts))',
          'Lambda 匿名函数与多关键字排序：Continuous Batching 按优先级与到达时间排调度队列',
          'tuple 比较天然支持多级排序；大吞吐热路径里可用 operator.attrgetter 进一步提速',
        ],
        [
          'from pathlib import Path\np = Path("logs") / "bench.jsonl"; p.parent.mkdir(parents=True, exist_ok=True)',
          'pathlib 跨平台路径拼装（Windows 反斜杠与 Linux 正斜杠自动兼容）',
          '告别手拼 "logs/" + name，写评测脚本时读写 JSONL 一定要显式指定 encoding="utf-8"',
        ],
        [
          'parser = argparse.ArgumentParser()\nparser.add_argument("--batch", type=int, default=8)\nargs = parser.parse_args()',
          '命令行参数解析：把 batch、seq_len、dtype 参数化，方便 Linux Shell for 循环批量扫参压测',
          '布尔开关用 action="store_true"，不要用 type=bool（bool("False") 在 Python 里为 True！）',
        ],
        [
          'try:\n  out = model(x)\nexcept torch.cuda.OutOfMemoryError:\n  torch.cuda.empty_cache(); raise',
          '精准异常捕获：拦截 OOM 或超时并做降级/释放，绝不用裸 except: 吞掉键盘中断与语法错',
          '捕获 OOM 后必须先删掉占用显存的局部张量引用，再调 empty_cache() 才真正还给驱动',
        ],
      ],
    },
    {
      type: 'heading',
      text: '四、NumPy & PyTorch 必背手写 API 语法表（张量操作 + 模型封装 + GPU 测速）',
    },
    {
      type: 'table',
      headers: ['必须会手写的 PyTorch / NumPy 写法', '工程用途与底层含义', '高频踩坑与避坑'],
      rows: [
        [
          'x = torch.empty((B, S, H), dtype=torch.bfloat16, device="cuda")',
          '直接按目标 dtype 与设备在显存分配张量（比 CPU 创建再 .cuda() 省一次 PCIe 拷贝）',
          'empty 里的旧显存是脏数据，若不立即全量覆盖写入（如当累加目标），必须改用 torch.zeros',
        ],
        [
          'q = x.view(B, S, n_heads, head_dim).transpose(1, 2)',
          '多头注意力经典变形：[B, S, H] → [B, n_heads, S, head_dim]，全程零拷贝只改 stride',
          'transpose 后张量非连续，紧接着再调 .view() 会报错，必须先 .contiguous() 或改用 .reshape()',
        ],
        [
          'mask = scores + attn_bias[:, None, :, :]   # 或使用 ... 省略多维',
          'NumPy/PyTorch 广播（Broadcasting）：None/unsqueeze 插入长度为 1 的维，自动对齐批量加偏置',
          '写广播前务必心算 shape 对齐规则（从最后一维向左比对：相等或其中之一为 1），防 silent broadcast 算错维度',
        ],
        [
          'class RMSNorm(nn.Module):\n  def __init__(self, d): super().__init__(); self.w = nn.Parameter(torch.ones(d))\n  def forward(self, x): ...',
          '手写自定义算子/网络层的标准 nn.Module 骨架，权重用 nn.Parameter，非训练常量（如 RoPE cos/sin）用 self.register_buffer',
          '忘记 super().__init__() 会直接 AttributeError；常量不注册 buffer 在 model.to("cuda") 时会留在 CPU 报错',
        ],
        [
          'with torch.inference_mode(), torch.amp.autocast("cuda", dtype=torch.bfloat16):',
          '推理黄金双件套：彻底关闭 Autograd 计算图与版本计数 + 自动把 Linear/Matmul 切到 BF16 Tensor Core',
          'inference_mode() 比 no_grad() 更快且更省显存；但产出的张量不可直接用于后续需要梯度的微调',
        ],
        [
          'out = torch.matmul(q, k.transpose(-2, -1)) / math.sqrt(d)   # 等价 q @ k.mT',
          '批量矩阵乘与注意力分数计算；高维复杂缩并可用 torch.einsum("bshd,bthd->bhst", q, k)',
          'einsum 可读性极佳，但生产热路径优先调用 F.scaled_dot_product_attention 才能触发 FlashAttention 内核',
        ],
        [
          'k_all = torch.cat([k_past, k_new], dim=2)\nstacked = torch.stack(tensors, dim=0)',
          'cat 沿已有维度拼接（如 KV Cache 追加新 Token）；stack 新增一个维度堆叠',
          'Decode 循环里每步 torch.cat 会反复重新分配整块大显存（O(S²) 拷贝），生产引擎必须预分配定长缓存并原地切片写入 k_buf[:, :, pos:pos+1] = k_new',
        ],
        [
          'vals, idx = torch.topk(logits, k=2, dim=-1)\nprobs = torch.softmax(vals, dim=-1)',
          'MoE Top-K 专家路由与大模型采样核心原语',
          'Softmax 前对 logits 做 float32 转换（logits.float()）可避免 FP16 下 exp 溢出成 NaN',
        ],
        [
          'start, end = torch.cuda.Event(enable_timing=True), torch.cuda.Event(enable_timing=True)\nstart.record(); fn(); end.record(); torch.cuda.synchronize(); ms = start.elapsed_time(end)',
          'GPU Kernel 唯一可信的硬件微秒级测速标准写法（必须先做 Warmup！）',
          '千万不要用 time.perf_counter() 直接包 CUDA 调用而不 synchronize，测出来的只是 CPU 发射队列耗时',
        ],
        [
          'cpu_t = torch.empty(shape, pin_memory=True)\ngpu_t = cpu_t.to("cuda", non_blocking=True)',
          '锁页内存（Pinned Memory）+ 异步 DMA 搬运，允许 CPU 计算与 H2D 传输并行重叠',
          '普通分页内存即使传 non_blocking=True 也会被驱动退化成同步拷贝；且锁页内存切忌过度申请导致宿主机 OOM',
        ],
      ],
    },
    {
      type: 'code',
      title: '可运行手写范本：把 14 个 Python + PyTorch 工程必背语法融进 70 行真实推理骨架',
      filename: 'python_pytorch_must_write.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: '本地 Python + PyTorch（CPU / GPU 均可直接运行）',
        envTone: 'ok',
        purpose: '把 dataclass、yield 流式生成、with 计时上下文、asyncio 并发、nn.Module 手写 RMSNorm+SwiGLU、inference_mode+autocast 与 CUDA Event 测速全部串联成一个可直接背诵与复用的最小工程模板。',
        requirements: 'Python 3.10+ 且已安装 PyTorch（有 NVIDIA GPU 时自动启用 CUDA Event 精确计时与 BF16 Tensor Core，无 GPU 自动退回 CPU 验证全部语法）。',
        steps: [
          '复制代码保存为 `python_pytorch_must_write.py`（激活 `D:\\silicon-lab\\.venv` 后）。',
          '运行 `python python_pytorch_must_write.py --batch 8 --seq 128`。',
          '对照终端输出，逐段把 `RMSNorm`、`with timer`、`yield` 与 `asyncio.gather` 合上屏幕默写一遍。',
        ],
        verifyTip: '你会同时看到异步并发请求汇总、流式逐 Token 输出以及 RMSNorm+SwiGLU 前向的真实 GPU/CPU 耗时与输出张量 shape。',
      },
      code: `import argparse, asyncio, math, time
from contextlib import contextmanager
from dataclasses import dataclass, field
import torch
import torch.nn as nn
import torch.nn.functional as F

@dataclass(slots=True)
class InferConfig:
    batch: int = 8
    seq_len: int = 128
    hidden: int = 1024
    inter: int = 2816
    tags: list[str] = field(default_factory=lambda: ["rms", "swiglu"])

class RMSNorm(nn.Module):
    def __init__(self, dim: int, eps: float = 1e-6):
        super().__init__()
        self.eps = eps
        self.weight = nn.Parameter(torch.ones(dim))

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        # 归约求均方根在 FP32 下做，防止 BF16/FP16 下溢
        rms = torch.rsqrt(x.float().pow(2).mean(dim=-1, keepdim=True) + self.eps)
        return (x.float() * rms).to(x.dtype) * self.weight

class SwiGLUMLP(nn.Module):
    def __init__(self, hidden: int, inter: int):
        super().__init__()
        self.norm = RMSNorm(hidden)
        self.gate_up = nn.Linear(hidden, inter * 2, bias=False)
        self.down = nn.Linear(inter, hidden, bias=False)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        h = self.norm(x)
        gate, up = self.gate_up(h).chunk(2, dim=-1)  # 零拷贝视图切分
        return x + self.down(F.silu(gate) * up)

@contextmanager
def precise_timer(label: str, use_cuda: bool):
    if use_cuda:
        s, e = torch.cuda.Event(enable_timing=True), torch.cuda.Event(enable_timing=True)
        s.record()
        yield
        e.record()
        torch.cuda.synchronize()
        print(f"[{label}] GPU 真耗时 = {s.elapsed_time(e):.3f} ms")
    else:
        t0 = time.perf_counter()
        yield
        print(f"[{label}] CPU 真耗时 = {(time.perf_counter() - t0)*1000:.3f} ms")

def stream_fake_decode(num_tokens: int):
    for step in range(num_tokens):
        yield f"tok_{step}"

async def mock_client(req_id: int) -> tuple[int, str]:
    await asyncio.sleep(0.01)  # 模拟非阻塞网络等待
    return req_id, " ".join(stream_fake_decode(3))

async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--batch", type=int, default=8)
    parser.add_argument("--seq", type=int, default=128)
    args = parser.parse_args()

    cfg = InferConfig(batch=args.batch, seq_len=args.seq)
    use_cuda = torch.cuda.is_available()
    dev = "cuda" if use_cuda else "cpu"
    dtype = torch.bfloat16 if use_cuda else torch.float32

    model = SwiGLUMLP(cfg.hidden, cfg.inter).to(device=dev, dtype=dtype).eval()
    x = torch.randn(cfg.batch, cfg.seq_len, cfg.hidden, device=dev, dtype=dtype)

    with torch.inference_mode():
        _ = model(x)  # Warmup 触发 cuBLAS 初始化
        if use_cuda:
            torch.cuda.synchronize()
        with precise_timer(f"SwiGLUMLP({cfg.batch}x{cfg.seq_len}, {dtype})", use_cuda):
            y = model(x)
    print(f"输出 shape={tuple(y.shape)}, stride={y.stride()}, contiguous={y.is_contiguous()}")

    res = await asyncio.gather(*(mock_client(i) for i in range(4)))
    print("asyncio 并发请求样本:", res[:2])

if __name__ == "__main__":
    asyncio.run(main())`,
    },
  ],

  '0.3': [
    {
      type: 'heading',
      text: '三、推理引擎 C++17 必背手写语法 16 条（合上书也能看懂 TensorRT-LLM / llama.cpp）',
    },
    {
      type: 'paragraph',
      text: '你不需要去背 C++ 的冷门多重继承或元编程黑魔法。在 AI 推理引擎（llama.cpp、TensorRT-LLM、vLLM C++ 扩展、ONNX Runtime）里，95% 的核心代码反复出现的只有下面这 16 条语法，请务必逐条能手写：',
    },
    {
      type: 'table',
      headers: ['必须会手写的 C++17 语法', '在推理引擎里的真实用途', '高频踩坑与避坑'],
      rows: [
        [
          'const float* p;   // 指向的值不能改\nfloat* const q;   // 指针本身不能改指向',
          '区分只读权重指针（const float* weight）与可写输出缓冲区（float* out）',
          '记忆口诀“左定值，右定向”：const 在 * 左边锁内容，在 * 右边锁指针地址',
        ],
        [
          'void infer(const std::vector<int>& ids);',
          'const 引用传参：零拷贝读取调用方大数组，既省内存又防止函数内误改原数据',
          '绝对不要对 std::vector / std::string 按值传参（漏写 & 会触发整块堆内存深拷贝）',
        ],
        [
          'Tensor buf = std::move(src);',
          '右值移动语义：把底层指针所有权 O(1) 移交给调度队列，彻底杜绝大张量深拷贝',
          '被 std::move 移走后的原对象 src 进入“有效但未定义值”状态，别再继续读取它',
        ],
        [
          'auto p = std::make_unique<KvBlock>(size);',
          '独占智能指针 RAII：作用域结束自动 delete，绝不写裸 new/delete 防止异常泄漏',
          'unique_ptr 禁止拷贝，交接所有权必须用 std::move(p)；单对象首选 unique_ptr 而非 shared_ptr',
        ],
        [
          'std::shared_ptr<Weights> w = std::make_shared<Weights>();',
          '引用计数共享所有权：多条并发请求线程共享同一份只读模型权重或 Prefix KV 块',
          '两个对象互相持有 shared_ptr 会导致循环引用永不释放，反向指针必须改用 std::weak_ptr',
        ],
        [
          'std::vector<float> v; v.reserve(4096); v.emplace_back(1.0f); float* raw = v.data();',
          '连续内存动态数组：reserve 预留容量防反复重分配，data() 取裸指针直接喂给 CUDA/BLAS',
          '未 reserve 就疯狂 push_back 会多次翻倍扩容，还会让之前拿到的 raw 指针瞬间变成悬垂野指针',
        ],
        [
          'std::unordered_map<uint64_t, int> cache;\nif (auto it = cache.find(hash); it != cache.end()) return it->second;',
          'O(1) 哈希表：Radix/Prefix KV Cache 按 Token 序列哈希查物理块 ID',
          '查询时别直接用 cache[hash]！键不存在时 operator[] 会悄悄插入一个默认 0 值污染缓存',
        ],
        [
          'std::deque<Request> pending_q;',
          '双端队列：Continuous Batching 新请求尾部入队、抢占请求头部插回（O(1)）',
          '相比 vector，deque 头部 pop_front 无需搬移全部后续元素，但底层非单块连续内存不能取 .data()',
        ],
        [
          'std::string_view sv = prompt;  // C++17 零拷贝字符串切片',
          'Tokenizer 与 HTTP 请求头解析时切片读取子串，零堆分配',
          'string_view 不拥有内存且不保证以 \\0 结尾，严禁指向已销毁的临时 std::string',
        ],
        [
          'alignas(64) uint8_t buf[256];\nauto* slot = reinterpret_cast<uint8_t*>(base) + idx * stride;',
          'Cache Line (64B) / AVX-512 / GPU 显存对齐 + 内存池按字节偏移切槽位',
          '不能直接对 void* 做指针加减法（非标准扩展），必须先转 uint8_t* 或 uintptr_t 再加字节偏移',
        ],
        [
          'template<typename T, int TILE = 32>\nvoid gemm(const T* A, const T* B, T* C);',
          '编译期模板特化：同一份算子代码同时生成 FP16 / BF16 / FP32 版本，TILE 成为编译期常量便于循环展开',
          '模板定义必须写在头文件 .h / .hpp 中，拆到 .cpp 里会导致链接阶段 undefined reference',
        ],
        [
          'for (const auto& [block_id, ref_cnt] : block_table) { ... }',
          'C++17 auto 类型推导 + 结构化绑定遍历哈希表，代码简洁且避免写错冗长迭代器类型',
          '遍历容器务必写 const auto& 而不是裸 auto，否则每次循环都会复制一份 key-value 副本',
        ],
        [
          'auto task = [&pool, id](int stream_id) { pool.run(id, stream_id); };',
          'Lambda 闭包：向异步 Stream 线程或线程池提交任务回调（[=] 值捕获，[&] 引用捕获）',
          '投递给异步线程的 Lambda 严禁用 [&] 捕获当前函数的局部变量！函数退出后线程会踩野栈内存',
        ],
        [
          'std::lock_guard<std::mutex> lk(mu_);',
          'RAII 自动加解锁：进入作用域上锁、离开或抛异常自动解锁，杜绝忘记 unlock 死锁',
          '只保护临界区最短的那几行内存操作，千万不要抱着锁去做耗时的 I/O 或 GPU 同步',
        ],
        [
          'std::unique_lock<std::mutex> lk(mu_);\ncv_.wait(lk, [&]{ return stop_ || !q_.empty(); });',
          '生产者-消费者阻塞唤醒：调度线程空队列时 0% CPU 休眠，有新请求立刻 notify_one() 唤醒',
          'cv_.wait 必须带第二参数谓词（Predicate）防止操作系统虚假唤醒；不能用 lock_guard 替代 unique_lock',
        ],
        [
          'std::atomic<uint64_t> inflight{0};\ninflight.fetch_add(1, std::memory_order_relaxed);',
          '无锁原子计数器：高频统计活跃请求数、已完成 Token 数与优雅停机标志 stop_flag',
          '普通 bool/int 多线程同时读写属于数据竞争（UB），即使单字节读写也必须用 std::atomic',
        ],
      ],
    },
    {
      type: 'heading',
      text: '四、CUDA C++ 核函数与编译工具链必背语法 12 条（从 C++ 一步跨进 GPU Kernel）',
    },
    {
      type: 'table',
      headers: ['必须会手写的 CUDA C++ / 编译语法', '硬件执行含义', '高频踩坑与避坑'],
      rows: [
        [
          '__global__ void add_kernel(const float* a, const float* b, float* c, int n)',
          '定义 GPU 核函数入口：CPU 发起调用，GPU 上万线程并行执行，返回值必须是 void',
          '核函数里不能直接 return 值给 CPU，结果必须写回传入的显存指针（如 c[idx]）',
        ],
        [
          '__device__ __forceinline__ float silu(float x) { return x / (1.0f + expf(-x)); }',
          '定义只能在 GPU 内部被调用的辅助函数，加 __forceinline__ 消除函数调用栈开销',
          'GPU 内核里调用单精度数学函数要写 expf / rsqrtf（带 f 后缀），写 exp 会被迫走慢 32 倍的 FP64 单元！',
        ],
        [
          'int idx = blockIdx.x * blockDim.x + threadIdx.x;\nif (idx >= n) return;',
          '一维全局线程 ID 黄金公式 + 越界卫兵（每个 CUDA 核函数开头必默写这两行）',
          '数组长度 n 不是 blockDim.x 整数倍时，最后一个 Block 多出的线程不加 if (idx >= n) 会越界写崩显存',
        ],
        [
          '__shared__ float smem[32][33];',
          '在 SM 片上高速 SRAM 申请共享内存（同一 Block 内所有线程可见，延迟比 HBM 低 ~100×）',
          '矩阵转置等按列访问场景刻意多开 1 列（[32][33]）可错开 32 个 SRAM Bank，彻底消除 Bank Conflict',
        ],
        [
          '__syncthreads();',
          'Block 级线程栅栏：确保所有线程都把数据搬进 __shared__ 后，才一起进入下一阶段计算',
          '严禁把 __syncthreads() 放进只有部分线程进入的 if 分支里，否则其余线程永不到达直接硬件死锁！',
        ],
        [
          'for (int off = 16; off > 0; off >>= 1) val += __shfl_down_sync(0xffffffff, val, off);',
          'Warp Shuffle 寄存器级规约：32 线程不经 Shared Memory 直接交换寄存器求和（Softmax/LayerNorm 标配）',
          '0xffffffff 代表 Warp 内 32 线程全参与；如果部分线程已提前 return，掩码不匹配会导致未定义行为',
        ],
        [
          'float4 v = reinterpret_cast<const float4*>(ptr)[tid];',
          '128-bit 向量化合并访存：1 条 LDG.E.128 指令一次搬 4 个 float，把 HBM 有效带宽打满',
          '强转 float4 要求起始地址 16 字节对齐（cudaMalloc 自动满足 256B 对齐），但偏移切片时要注意对齐',
        ],
        [
          'int threads = 256; int blocks = (n + threads - 1) / threads;\nadd_kernel<<<blocks, threads, 0, stream>>>(d_a, d_b, d_c, n);',
          'CUDA 核函数启动三重尖括号：<<<网格块数, 每块线程数, 动态共享内存字节, 异步流>>>',
          '核函数发射本身是异步的且不返回错误码，紧跟 cudaGetLastError() 才能抓到配置非法等发射期错误',
        ],
        [
          'cudaMalloc(&d_ptr, bytes); cudaMallocHost(&h_pin, bytes); cudaFree(d_ptr);',
          '分配 GPU 显存 / 分配锁页 Host 内存（可走 DMA 异步传输）/ 释放显存',
          '核函数里严禁解引用 Host 指针，CPU 代码里严禁解引用 Device 指针（都会立刻 Segfault）',
        ],
        [
          'cudaMemcpyAsync(d_a, h_pin, bytes, cudaMemcpyHostToDevice, stream);',
          '在指定 Stream 上异步发起 H2D/D2H 拷贝，让数据传输与另一条 Stream 的核函数计算重叠',
          '必须配对 cudaMallocHost 锁页内存才能真正异步，并且释放 h_pin 前必须先 cudaStreamSynchronize(stream)',
        ],
        [
          '#define CUDA_CHECK(call) do { cudaError_t e = (call); if (e != cudaSuccess) { ... } } while (0)',
          '工业级 CUDA 错误检查宏：包住每一个 cudaMalloc / cudaMemcpy / cudaStreamSynchronize',
          '不加 CUDA_CHECK 时显存分配失败会被静默忽略，直到几十行后报莫名其妙的 illegal memory access',
        ],
        [
          'g++ -O2 -std=c++17 -Wall -pthread main.cpp -o app\nnvcc -O3 -std=c++17 -arch=sm_89 kernel.cu -o k',
          '必背双编译命令：CPU 引擎用 g++ -O2/-O3；CUDA 核函数用 nvcc 并通过 -arch=sm_XX 对准显卡架构（40系=sm_89，H100=sm_90）',
          '不加 -O2/-O3 优化测性能毫无意义（慢 10–30 倍）；排查 C++ 越界/悬垂指针时加 -g -fsanitize=address',
        ],
      ],
    },
    {
      type: 'code',
      title: '可编译手写范本：标准 CUDA C++ 核函数 + Warp 规约 + CUDA_CHECK + Stream 启动骨架',
      filename: 'cuda_kernel_and_cpp_idioms.cu',
      language: 'cuda',
      defaultExpanded: false,
      guide: {
        envTag: 'Linux / WSL2 + NVIDIA CUDA Toolkit（nvcc 编译运行）',
        envTone: 'accent',
        purpose: '把 CUDA C++ 最核心的 8 个手写语法（CUDA_CHECK 宏、__global__、线程 ID 越界卫兵、__device__ 内联、__shfl_down_sync Warp 规约、__shared__ + __syncthreads、cudaStream_t 异步发射）浓缩进 65 行教科书级模板。',
        requirements: '已安装 CUDA Toolkit（含 `nvcc`，可用 `nvcc --version` 确认）及任意 NVIDIA GPU（RTX 4060 用 `-arch=sm_89`，RTX 30 系用 `-arch=sm_86`）。',
        steps: [
          '保存为 `cuda_kernel_and_cpp_idioms.cu`。',
          '在 WSL2 / Linux 终端执行 `nvcc -O3 -std=c++17 -arch=sm_89 cuda_kernel_and_cpp_idioms.cu -o demo && ./demo`。',
          '观察点积结果是否精确等于 `N * 2.0f`，再尝试把 `if (idx < n)` 注释掉理解越界保护的意义。',
        ],
        verifyTip: '程序会输出 `GPU dot = 2000000.00 (expected = 2000000.00)`，完整验证从 Host `std::vector` → Device 显存 → Warp+Block 两级规约 → 回传 CPU 的闭环。',
      },
      code: `#include <cuda_runtime.h>
#include <cstdio>
#include <cstdlib>
#include <vector>

#define CUDA_CHECK(call) do {                                                \\
    cudaError_t err__ = (call);                                              \\
    if (err__ != cudaSuccess) {                                              \\
        std::fprintf(stderr, "CUDA error %s:%d: %s\\n",                      \\
                     __FILE__, __LINE__, cudaGetErrorString(err__));         \\
        std::exit(EXIT_FAILURE);                                             \\
    }                                                                        \\
} while (0)

__device__ __forceinline__ float warp_reduce_sum(float val) {
    for (int offset = 16; offset > 0; offset >>= 1) {
        val += __shfl_down_sync(0xffffffff, val, offset);
    }
    return val;
}

// 计算向量点积 sum(a[i] * b[i])：演示全局索引 + Warp 规约 + Shared Memory 跨 Warp 汇总
__global__ void dot_product_kernel(const float* __restrict__ a,
                                   const float* __restrict__ b,
                                   float* __restrict__ out,
                                   int n) {
    __shared__ float warp_sums[32];  // 最多 1024 线程 = 32 个 Warp
    int idx = blockIdx.x * blockDim.x + threadIdx.x;
    float v = (idx < n) ? (a[idx] * b[idx]) : 0.0f;

    v = warp_reduce_sum(v);
    int lane = threadIdx.x & 31;
    int warp_id = threadIdx.x >> 5;
    if (lane == 0) warp_sums[warp_id] = v;
    __syncthreads();  // 同一 Block 所有线程必须在此汇合

    if (warp_id == 0) {
        int num_warps = (blockDim.x + 31) / 32;
        float block_sum = (lane < num_warps) ? warp_sums[lane] : 0.0f;
        block_sum = warp_reduce_sum(block_sum);
        if (lane == 0) atomicAdd(out, block_sum);
    }
}

int main() {
    constexpr int N = 1'000'000;
    const size_t bytes = static_cast<size_t>(N) * sizeof(float);
    std::vector<float> h_a(N, 1.0f), h_b(N, 2.0f);

    float *d_a = nullptr, *d_b = nullptr, *d_out = nullptr;
    CUDA_CHECK(cudaMalloc(&d_a, bytes));
    CUDA_CHECK(cudaMalloc(&d_b, bytes));
    CUDA_CHECK(cudaMalloc(&d_out, sizeof(float)));
    CUDA_CHECK(cudaMemset(d_out, 0, sizeof(float)));

    cudaStream_t stream = nullptr;
    CUDA_CHECK(cudaStreamCreate(&stream));
    CUDA_CHECK(cudaMemcpyAsync(d_a, h_a.data(), bytes, cudaMemcpyHostToDevice, stream));
    CUDA_CHECK(cudaMemcpyAsync(d_b, h_b.data(), bytes, cudaMemcpyHostToDevice, stream));

    constexpr int THREADS = 256;
    const int blocks = (N + THREADS - 1) / THREADS;
    dot_product_kernel<<<blocks, THREADS, 0, stream>>>(d_a, d_b, d_out, N);
    CUDA_CHECK(cudaGetLastError());

    float h_out = 0.0f;
    CUDA_CHECK(cudaMemcpyAsync(&h_out, d_out, sizeof(float), cudaMemcpyDeviceToHost, stream));
    CUDA_CHECK(cudaStreamSynchronize(stream));
    std::printf("GPU dot = %.2f (expected = %.2f)\\n", h_out, 2.0f * N);

    CUDA_CHECK(cudaStreamDestroy(stream));
    CUDA_CHECK(cudaFree(d_a)); CUDA_CHECK(cudaFree(d_b)); CUDA_CHECK(cudaFree(d_out));
    return 0;
}`,
    },
  ],

  '0.4': [
    {
      type: 'heading',
      text: '三、Bash 脚本与三剑客必背手写语法大全（写压测脚本、洗日志与线上救火的 24 条语法）',
    },
    {
      type: 'paragraph',
      text: '在 GPU 集群和容器里，没人让你用鼠标点 GUI。下面两张表涵盖 AI 系统工程师每天必手写的 12 条 Bash 控制语法与 12 条文本三剑客/运维一行流：',
    },
    {
      type: 'table',
      headers: ['必须会手写的 Bash 脚本语法', '工程用途', '高频踩坑与避坑'],
      rows: [
        [
          '#!/usr/bin/env bash\nset -euo pipefail',
          '生产脚本保命开头：-e 遇错即停、-u 禁未定义变量、-o pipefail 管道任一环节失败即报错',
          '不加 set -e 时，前面编译或下载失败了脚本还会继续跑后面的压测，白烧几小时卡时',
        ],
        [
          'export CUDA_VISIBLE_DEVICES=0,1\nMODEL=${MODEL:-Qwen/Qwen2.5-7B}',
          '设置子进程可见环境变量 + 带默认值的参数展开（未传入 MODEL 时自动取默认值）',
          'Shell 赋值等号两边绝对不能有空格！写 A = 1 会被当成执行叫 A 的命令',
        ],
        [
          'python bench.py 2>&1 | tee -a run.log',
          '同时把标准输出(1)与错误输出(2)打印到屏幕并追加保存进日志文件',
          '只写 > run.log 2>&1 会吞掉屏幕实时进度；2>&1 必须放在重定向目标之后',
        ],
        [
          'for bs in 1 4 16 64; do\n  python bench.py --batch "$bs"\ndone',
          'for 循环批量扫参（Batch / SeqLen / Concurrency），自动化产出 Pareto 曲线数据',
          '变量引用习惯套双引号 "$bs"，防止路径或字符串里含空格时被拆成多个参数',
        ],
        [
          'if [[ -f "$CFG" && -s "$CFG" ]]; then ... else ... fi',
          '判断文件存在且非空（-d 判目录、-z 判字符串为空、-eq/-gt 判整数大小）',
          '[[ ... ]] 内侧两边必须留空格！比较整数用 -gt，字符串用 ==',
        ],
        [
          'TS=$(date +%Y%m%d_%H%M%S)',
          '命令替换：把命令执行结果捕获进变量，用来给日志与 nsys trace 文件打时间戳',
          '优先用 $(...) 而非过时的反引号，支持嵌套且引号转义更清晰',
        ],
        [
          'nohup vllm serve ... > vllm.log 2>&1 &',
          '后台常驻运行推理服务，SSH 断线后进程不被 SIGHUP 杀掉',
          '长跑训练/压测更推荐用 tmux new -s work，随时 tmux attach -t work 接回交互终端',
        ],
        [
          'tmux new -s gpu   # 断离: Ctrl+b 再按 d；重连: tmux a -t gpu',
          '终端多路复用神器：断网重连不掉任务、一屏分左右同时盯 nvidia-smi 与日志',
          '先按组合键 Ctrl+b 松手后再按 d 才是安全挂起，直接 Ctrl+c 会杀掉正在跑的训练',
        ],
      ],
    },
    {
      type: 'table',
      headers: ['三剑客 / 运维必背手写一行流', '排障与数据分析用途', '高频踩坑与避坑'],
      rows: [
        [
          'grep -rnE "OutOfMemory|CUDA error|NCCL" logs/',
          '递归正则搜索整个日志目录里的 OOM/CUDA/NCCL 报错并打印文件名和行号',
          '想同时看报错上下 5 行上下文，加参数 -C 5',
        ],
        [
          'awk \'/TPOT/{sum+=$4; n++} END{printf "avg=%.2f ms\\n", sum/n}\' run.log',
          '不写 Python 直接一行统计几万行压测日志里第 4 列延迟均值',
          'awk 默认按空白分列，CSV 文件加 -F"," 改逗号分隔；$NF 代表最后一列',
        ],
        [
          'sed -n "100,150p" huge.log\nsed -i "s/fp16/bf16/g" config.yaml',
          '不打开几个 GB 大文件直接截取第 100~150 行；原地批量替换配置关键字',
          'macOS 上 sed -i 需要空备份后缀 sed -i "" ...；Linux 直接 sed -i',
        ],
        [
          'jq ".results[] | {bs: .batch, ttft: .ttft_p99}" bench.json',
          '从压测工具导出的 JSON 报告中秒提核心指标并格式化输出',
          '字段名含短横线时加引号如 ."p99-ms"',
        ],
        [
          'ss -tulpn | grep 8000\nps -ef | grep vllm',
          '定位哪个进程占用了 8000 推理端口并拿到 PID（端口冲突排障第一句）',
          '杀残余僵尸 GPU 进程先用 nvidia-smi 查真实 Compute PID，再 kill -9 <PID>',
        ],
        [
          'dmesg -T | grep -iE "killed process|oom|nvrm|xid"',
          '查内核日志：铁证区分宿主机 OOM Killer (Exit 137) 与 NVIDIA 显卡硬件掉卡 (Xid)',
          'GPU 掉卡常见 Xid 79 (GPU fallen off the bus) / Xid 48 (DBE 显存 ECC 双比特错)',
        ],
        [
          'numactl --cpunodebind=0 --membind=0 python train.py',
          '把进程 CPU 核与内存条死锁在离 GPU0 最近的 NUMA Node 0，防跨路 QPI/UPI 带宽腰斩',
          '先用 nvidia-smi topo -m 查看每张卡对应的 CPU Affinity 再绑核',
        ],
        [
          'ssh -N -L 8000:127.0.0.1:8000 user@gpu-node\nrsync -avP --partial model/ user@node:/data/',
          '本地安全映射远端推理/TensorBoard 端口；断点续传几十 GB 模型权重',
          'rsync 目录末尾带斜杠 / 表示同步目录内文件，不带斜杠表示连目录本身一起同步',
        ],
      ],
    },
    {
      type: 'code',
      title: '必背手写脚本模板：Bash 自动化 Batch 扫参压测 + awk 自动算均值与报错拦截',
      filename: 'bench_sweep_and_awk_report.sh',
      language: 'bash',
      defaultExpanded: false,
      guide: {
        envTag: 'Linux / WSL2 / Git Bash（直接保存运行）',
        envTone: 'ok',
        purpose: '把 AI 工程师最常用的 Bash 语法（set -euo pipefail、默认值变量、for 扫参循环、2>&1 | tee、awk 统计均值/最大值、grep 报错检查）整合成一个可直接改造成真实压测流水线的 35 行模板。',
        requirements: '任意 Linux / WSL2 / macOS 终端或 Windows Git Bash（无需 GPU 即可直接运行演示数据流）。',
        steps: [
          '保存为 `bench_sweep_and_awk_report.sh` 并赋予执行权限：`chmod +x bench_sweep_and_awk_report.sh`。',
          '执行 `./bench_sweep_and_awk_report.sh`（或覆盖变量：`BATCHES="1 8 32" ./bench_sweep_and_awk_report.sh`）。',
          '观察 `logs/` 下生成的带时间戳日志文件与终端里 `awk` 自动汇总的均值/最大延迟。',
        ],
        verifyTip: '脚本会按批次生成模拟压测行并落盘，最后由 `awk` 自动打印每个 Batch 的平均 TPOT 与最大 TPOT，完全可无缝把模拟行替换为真实的 `python bench.py`。',
      },
      code: `#!/usr/bin/env bash
set -euo pipefail

BATCHES="\${BATCHES:-1 4 16 64}"
LOG_DIR="logs"
mkdir -p "\$LOG_DIR"
TS=\$(date +%Y%m%d_%H%M%S)
LOG_FILE="\$LOG_DIR/sweep_\${TS}.log"

echo "=== 启动扫参压测 (log=\$LOG_FILE) ===" | tee "\$LOG_FILE"

for bs in \$BATCHES; do
  # 实战时把下面 3 行模拟输出替换为: python bench.py --batch "\$bs" 2>&1 | tee -a "\$LOG_FILE"
  for step in 1 2 3; do
    lat_ms=\$(awk -v b="\$bs" -v s="\$step" 'BEGIN{printf "%.2f", 12.0 + b*0.45 + s*0.3}')
    echo "METRIC batch=\$bs step=\$step tpot_ms=\$lat_ms" | tee -a "\$LOG_FILE"
  done
done

echo ""
echo "=== 1. 检查日志中是否存在 OOM / CUDA 错误 ==="
if grep -iE "OutOfMemory|CUDA error|Traceback" "\$LOG_FILE"; then
  echo "[FAIL] 检测到运行异常！" >&2
  exit 1
else
  echo "[OK] 0 条异常报错"
fi

echo ""
echo "=== 2. 用 awk 一行统计全量与分批 TPOT 均值 / 最大值 ==="
awk '/^METRIC/{
  split(\$2, b, "="); split(\$4, t, "=");
  bs = b[2]; val = t[2] + 0;
  sum[bs] += val; cnt[bs] += 1;
  if (val > max[bs]) max[bs] = val;
}
END {
  for (bs in cnt)
    printf "batch=%-3s | samples=%d | avg_tpot=%.2f ms | max_tpot=%.2f ms\\n", bs, cnt[bs], sum[bs]/cnt[bs], max[bs];
}' "\$LOG_FILE" | sort -t= -k2 -n`,
    },
  ],
};
