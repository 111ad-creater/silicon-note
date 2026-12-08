export const module0 = {
  id: 'module-0',
  number: '00',
  title: '模块零：课前准备与工程底座（环境 / Python / C++ / Linux）',
  perspectiveTag: '工程前置底座',
  shortDesc:
    '专为硬件/电类与 AI 系统初学者补齐四大软件前置硬门槛：代码运行环境速通（0.1）、Python/PyTorch 张量内存布局与异步执行（0.2）、面向推理引擎的工程 C++（0.3）与 Linux 底层排障命令（0.4）。',
  accent: 'emerald',
  lessons: [
    {
      id: '0.1',
      title: '0.1 课程代码怎么跑：Python 算账、PyTorch / Triton 与云端 GPU 环境速通',
      isCore: true,
      tier: 'fundamental',
      readTime: '10 分钟',
      tags: ['课前准备', 'Python环境', 'PyTorch/Triton', 'Google Colab', 'WSL2'],
      goal: '一分钟分清全站 4 类代码各自需要什么环境，掌握本地极简 / 免费 Colab / 云端 Linux GPU 三条零坑路径，并用 10 秒自检脚本测出你手头电脑能跑哪些实验。',
      blocks: [
        {
          type: 'vocab',
          title: '动手前先懂这 4 个环境黑话（Before You Start）',
          items: [
            {
              term: 'venv / uv (Python 虚拟环境)',
              brief:
                '给每个项目单独建一个干净的“工具盒”，防止不同课程装不同版本依赖时互相打架；`venv` 是 Python 自带，`uv` 是 Rust 写的极速新一代包管理工具（装包快 10×+）。',
            },
            {
              term: 'Google Colab',
              brief:
                '浏览器打开就能免费白嫖的云端 Jupyter Notebook，提供免费 NVIDIA T4 GPU（16GB 显存），零配置即可跑通课程里的 PyTorch 与 NumPy 实验。',
            },
            {
              term: 'WSL2 (Windows Linux 子系统)',
              brief:
                '在 Windows 电脑里原生运行完整 Ubuntu Linux 内核的官方方案，支持直通本机 NVIDIA 显卡，是 Windows 用户在本地跑 Triton 与 vLLM 的必经之路。',
              refLessonId: '4.7',
            },
            {
              term: 'CUDA Toolkit vs Driver',
              brief:
                '驱动（Driver，`nvidia-smi` 右上角显示的是它支持的最高 CUDA 版本）只负责让系统认出显卡；Toolkit（含 `nvcc` 编译器）用于编译 CUDA 源码；日常跑 PyTorch 只需装好驱动 + 对应 GPU 版 wheel 即可。',
              refLessonId: '4.1',
            },
          ],
        },
        { type: 'heading', text: '一、先分类再动手：本教程 4 类代码分别怎么用' },
        {
          type: 'paragraph',
          text: '很多同学刚打开教程，看到后面几章有 Triton、vLLM、`nsys` 就被吓住了，以为“没有 H100 显卡根本没法学”。完全不是这样！如果把 SiliconNote 全站 60+ 节课里的代码按“做菜设备要求”分个类，你会发现**超过 70% 的 Python 代码根本不需要任何 GPU，也不需要 `pip install` 任何重型框架**——它们是纯标准库写成的“第一性原理算账脚本”，就像家里有只电水壶就能烧水一样，任意一台轻薄本 0.1 秒就能跑出结果。先对照下表认清每段代码属于哪一类，再决定用哪种环境：',
        },
        {
          type: 'table',
          title: '全站代码运行门槛分类表（覆盖 63 节正文实操与算账代码）',
          headers: ['代码类别与占比', '典型导入 / 命令特征', '最低硬件与系统要求', '代表课程示例', '推荐跑法'],
          rows: [
            [
              '① 纯 Python 算账与模拟（约 70%+）',
              '仅用标准库 `math` / `struct` / `random` / `collections`',
              '**0 GPU、0 第三方库**，任意 Win / Mac / Linux 轻薄本',
              '`1.1` 能耗账、`1.2` Occupancy、`2.1` Swizzle、`3.4` Roofline、`5.1`/`5.2`/`5.9` 推理账、`6.1` 16P、`7.1` 互连、`8.1` MFU/MBU、`9.1`~`9.8`',
              '点代码块右上角**「复制代码」** → 存为 `demo.py` → 终端 `python demo.py` 秒跑，改参数边算边悟',
            ],
            [
              '② NumPy / PyTorch 数值实验（约 12%）',
              '`import numpy`（纯 CPU）或 `import torch` + `.cuda()`',
              'NumPy 仅需 CPU；PyTorch CUDA 需任意 NVIDIA 显卡（或免费 Colab T4）',
              '纯 NumPy：`3.1` IEEE 754、`3.2` NVFP4、`3.3` SmoothQuant；PyTorch GPU：`4.4` CUDA Graph、`4.5` GEMM 扫频、`8.4` CUDA Event',
              'NumPy 本地直接跑；PyTorch GPU 用**免费 Colab T4** 或本地 N 卡（T4 不支持原生 BF16，把 `bfloat16` 改为 `float16` 即可）',
            ],
            [
              '③ Triton 算子 & Linux 系统命令（约 13%）',
              '`import triton`、`vllm serve/bench`、`nsys` / `ncu` / `py-spy` / `numactl`',
              '**Linux 或 WSL2 + NVIDIA GPU**（原生 Windows 不支持官方 Triton/vLLM）',
              '`4.1` 反汇编、`4.2` Triton RMSNorm、`4.7` Linux/py-spy、`5.7` vLLM/Triton、`8.2` Nsight、`8.3` 排障、`8.7` 开环压测',
              '本地 N 卡走 **WSL2 Ubuntu**，无卡用户按小时租一台云端 Linux RTX 4090（约 2 元/小时）用完即关',
            ],
            [
              '④ 异构专用硬件与内核/集群片段（约 5%）',
              '`import torch_npu`、`dcgmi`、`nccl-tests`、`ib_write_bw` 或无 `main` 驱动的内核片段',
              '华为昇腾 910B+CANN，或 8 卡 NVLink / InfiniBand 数据中心集群',
              '`4.6` 昇腾 `torch_npu`、`5.7` Softmax 内核定义、`8.6` 多卡真听诊器',
              '重点是**精读调度与排障范式**；有昇腾云实例（如 ModelArts）可实跑 `4.6`，`5.7` 补 3 行调用即可在 GPU 上跑通',
            ],
          ],
        },
        { type: 'heading', text: '二、3 条零门槛上手路径（本地极简 / 免费 Colab / 云端租卡）' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '路径 A · 本地极简环境（5 分钟配好，直接拿下全站 75%+ 代码）：',
              body: '到官网安装 **Python 3.10~3.12**（Windows 安装时务必勾选 `Add python.exe to PATH`）和 **VS Code**。新建一个学习目录 `silicon-lab`，在终端执行 `python -m venv .venv` 创建虚拟环境（Windows 激活：`.venv\\Scripts\\Activate.ps1`，Mac/Linux 激活：`source .venv/bin/activate`），再装一个轻量库 `pip install numpy`（推荐升级用 `uv pip install numpy`）。以后看到教程里任意①类或 NumPy 代码，点右上角「复制代码」存成 `roofline.py`，运行 `python roofline.py` 即可——**最推荐的学法是亲手改里面的数字**（比如把 H100 的 `3.35 TB/s` 改成你电脑显卡的带宽），亲眼看着瓶颈切换。',
            },
            {
              lead: '路径 B · 零显卡白嫖云端 GPU（Google Colab，跑通 PyTorch / 算子微基准）：',
              body: '如果你手里是轻薄本或 MacBook，想亲手跑 `4.4` CUDA Graph、`4.5` GEMM 扫频和 `8.4` CUDA Event 测速，直接用浏览器打开 **Google Colab**（国内备选：魔搭 ModelScope Notebook / 启智社区 / Kaggle 免费 GPU）。新建 Notebook 后，点击顶部「代码执行程序 → 更改运行时类型 → 选择 **T4 GPU**」。把代码块粘贴进 Cell 按 `Shift + Enter` 即可运行。**避坑提醒**：免费 T4 是图灵（Turing）架构，硬件不原生支持 `bfloat16`，运行含 `dtype=torch.bfloat16` 的示例时，将其改成 `dtype=torch.float16` 即可丝滑跑通！',
            },
            {
              lead: '路径 C · 按小时租 Linux 云 GPU（花 5 块钱跑通 vLLM / Triton / Nsight 大厂实战）：',
              body: '学到进阶与实战模块（`4.2` Triton、`4.7` Linux/py-spy、`5.7` vLLM 开环压测、`8.2` `nsys`/`ncu` 抓气泡）时，去 **AutoDL / 恒源云 / 阿里云 PAI / RunPod** 等算力平台按小时租一张 **Linux RTX 4090（24GB，约 1.5~2.5 元/小时）**，镜像直接选预装好 PyTorch + CUDA 12.x 的官方底座。本地用 **VS Code Remote-SSH** 直连云端写代码和跑终端，长时间压测记得放进 `tmux` 防断网，做完实验截图写进笔记后**立刻关机释放**，几块钱就能攒出一份吊打 90% 竞争者的压测作品集！',
            },
          ],
        },
        {
          type: 'decision_card',
          title: '环境路线选型决策卡：本地笔记本 vs Google Colab 免费卡 vs 云端按小时租卡 vs WSL2',
          problem: '初学 AI 芯片与推理系统，电脑配置五花八门（轻薄本、MacBook、Windows 游戏本），到底该花几天在本地配环境，还是直接上云？',
          why: 'AI 系统底层工具链（Triton、vLLM、FlashAttention、Nsight、NUMA、RDMA）99% 原生构建在 Linux + NVIDIA CUDA 生态之上；在原生 Windows 或无 N 卡笔记本上强行折腾本地编译，动辄踩坑三天直接劝退。',
          fix: '按阶段分层匹配：**① 入门算账阶段（阶段一）**用本机 Python + `numpy` 足够；**② 单段 PyTorch/微基准验证**用免费 **Colab / Kaggle T4**；**③ 本机自带 NVIDIA 独显（≥8GB）的 Windows 同学**装 **WSL2 (Ubuntu)** 跑本地 Triton 与小模型；**④ 跑 7B+ vLLM 压测与 `nsys`/`ncu` 剖析**一律花几块钱按小时租 **Linux 云端 4090/A100**！',
          tradeoffs: 'Colab 免费但无持久化磁盘、偶尔断连且 T4 无原生 BF16；云端租卡最接近大厂真实 Linux 服务器，唯一代价是记得用完关机防忘记扣费；WSL2 省钱但受限于本机显存容量。',
          whenToUse: '想把精力 100% 放在理解物理瓶颈、算账与排障直觉上，而不是和 Windows C++ 编译器报错死磕时，果断按上面的分层路线选环境。',
          whenNotToUse: '切忌在原生 Windows PowerShell 里硬装 vLLM / FlashAttention / Triton，也切忌还没搞懂 Roofline 算账就花大钱按月包昂贵的 H100。',
        },
        { type: 'heading', text: '三、10 秒环境自检脚本：测出这台电脑现在能跑哪几类代码' },
        {
          type: 'paragraph',
          text: '不确定自己电脑装没装好 Python、NumPy、PyTorch GPU 或 Triton？把下面这段**零依赖纯 Python 自检脚本**复制存成 `check_silicon_env.py`，在终端执行 `python check_silicon_env.py`（或在 Colab 单元格直接运行），10 秒钟给你的机器出具一份“4 类课程代码可运行体检单”：',
        },
        {
          type: 'code',
          title: '复制即跑：SiliconNote 10 秒环境自检脚本（自动判定 4 类课程代码就绪状态）',
          filename: 'check_silicon_env.py',
          language: 'python',
          defaultExpanded: true,
          code: `import importlib.util, os, platform, shutil, sys

def has_pkg(name):
    return importlib.util.find_spec(name) is not None

def detect_ram_gb():
    try:
        if hasattr(os, "sysconf") and "SC_PHYS_PAGES" in os.sysconf_names:
            return os.sysconf("SC_PAGE_SIZE") * os.sysconf("SC_PHYS_PAGES") / (1024 ** 3)
        if os.name == "nt":
            import ctypes
            class MEMSTAT(ctypes.Structure):
                _fields_ = [("len", ctypes.c_ulong), ("load", ctypes.c_ulong),
                            ("total_phys", ctypes.c_ulonglong), ("avail_phys", ctypes.c_ulonglong),
                            ("total_pf", ctypes.c_ulonglong), ("avail_pf", ctypes.c_ulonglong),
                            ("total_virt", ctypes.c_ulonglong), ("avail_virt", ctypes.c_ulonglong),
                            ("avail_ext", ctypes.c_ulonglong)]
            st = MEMSTAT(len=ctypes.sizeof(MEMSTAT))
            if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(st)):
                return st.total_phys / (1024 ** 3)
    except Exception:
        pass
    return None

is_linux = platform.system() == "Linux"
is_wsl = is_linux and "microsoft" in platform.release().lower()
ram_gb = detect_ram_gb()
ram_str = f"{ram_gb:.1f} GB" if ram_gb else "未读取"

print("=== SiliconNote 10 秒环境体检单 ===")
print(f"系统环境 : {platform.system()} ({'WSL2' if is_wsl else platform.machine()}) | Python {sys.version.split()[0]}")
print(f"主机资源 : {os.cpu_count() or '?'} 核 CPU | 内存 {ram_str}")

has_np, has_torch = has_pkg("numpy"), has_pkg("torch")
has_triton, has_npu, has_vllm = has_pkg("triton"), has_pkg("torch_npu"), has_pkg("vllm")
cuda_ok, bf16_ok, mps_ok, gpu_desc = False, False, False, "未检测到 CUDA GPU"

if has_torch:
    try:
        import torch
        cuda_ok = torch.cuda.is_available()
        mps_ok = bool(getattr(torch.backends, "mps", None) and torch.backends.mps.is_available())
        if cuda_ok:
            prop = torch.cuda.get_device_properties(0)
            bf16_ok = bool(getattr(torch.cuda, "is_bf16_supported", lambda: False)())
            gpu_desc = f"{prop.name} ({prop.total_memory / 1024**3:.1f} GB, BF16={'支持' if bf16_ok else '不支持->请改float16'})"
        elif mps_ok:
            gpu_desc = "Apple Silicon Metal (MPS)"
    except Exception as exc:
        gpu_desc = f"PyTorch 加载异常 ({type(exc).__name__})"

cli_found = [c for c in ("nvidia-smi", "nvcc", "nsys", "ncu", "py-spy") if shutil.which(c)]
print(f"加速设备 : {gpu_desc}")
print(f"已装关键库: numpy={has_np} | torch={has_torch} | triton={has_triton} | vllm={has_vllm} | torch_npu={has_npu}")
print(f"可用 CLI : {', '.join(cli_found) if cli_found else '无（纯本地算账无需这些工具）'}")

print("\\n--- 4 类课程代码可运行结论 ---")
print("[OK] 类别① 纯 Python 算账脚本 (1.1/3.4/5.1/5.9/6.1/9.x 等) : 立刻可跑！")
print(f"[{'OK' if has_np else '待装'}] 类别②-a NumPy 数值实验 (3.1/3.2/3.3) : "
      + ("已就绪" if has_np else "运行 pip install numpy 即可"))
print(f"[{'OK' if cuda_ok else '转云'}] 类别②-b PyTorch CUDA 实验 (4.4/4.5/8.4) : "
      + ("已就绪" + ("" if bf16_ok else "（注意：把代码里 bfloat16 改为 float16）") if cuda_ok else "建议用免费 Google Colab T4"))
print(f"[{'OK' if (is_linux and cuda_ok and has_triton) else '需Linux+N卡'}] 类别③ Triton/vLLM/Nsight (4.2/5.7/8.2) : "
      + ("Linux GPU 就绪" if (is_linux and cuda_ok and has_triton) else "Windows 请用 WSL2 或租 Linux 云端 4090"))
print(f"[{'OK' if has_npu else '精读'}] 类别④ 昇腾 torch_npu (4.6) : "
      + ("已检测到 torch_npu" if has_npu else "普通机器按原理精读，或在昇腾云实例实跑"))`,
        },
        { type: 'heading', text: '四、新手跑代码最高频的 4 个报错与一键解法' },
        {
          type: 'callout',
          variant: 'warning',
          title: '避坑急救包：90% 新手都会撞上的 4 个经典报错',
          content:
            '1. **`ModuleNotFoundError: No module named \'numpy\' / \'torch\'`**：要么还没装这个库，要么你在 VS Code 里选错了 Python 解释器（装进了 `.venv`，运行却用了系统全局 Python）。解决：终端先激活 `.venv`，确认 `which python`（Win 用 `where python`）指向 `.venv`，再 `pip install numpy`。\n2. **`torch.cuda.is_available()` 返回 `False`**：最常见元凶是直接执行了默认 `pip install torch` 装成纯 CPU 版本，或者还没装 NVIDIA 显卡驱动。解决：先敲 `nvidia-smi` 看能否打出显卡表与右上角最高支持 CUDA 版本，再去 PyTorch 官网复制带 `--index-url https://download.pytorch.org/whl/cu124` 的 GPU 安装命令重装。\n3. **Windows 下装/跑 `triton` 或 `vllm` 疯狂报编译/缺头文件错**：OpenAI Triton 与 vLLM 深度依赖 Linux 内核与工具链，**官方不原生支持 Windows**！别浪费半天搜偏门补丁，直接启用 **WSL2 (Ubuntu)**，或花几块钱按小时租一台预装好环境的 Linux 云 GPU。\n4. **`pip` 装包或下载模型权重龟速 / ReadTimeout**：国内网络直连境外源极易断线。解决：`pip` 临时加 `-i https://pypi.tuna.tsinghua.edu.cn/simple`（清华镜像源），或改用极速工具 `uv`；拉取 HuggingFace 权重前在终端先设 `export HF_ENDPOINT=https://hf-mirror.com`，或直接从魔搭 ModelScope 拉取同名模型。',
        },
        {
          type: 'quiz',
          question:
            '课后自检：小李只有一台没有独立显卡的轻薄笔记本（Windows 11），他今天想先跑通第 3.4 课的 `roofline_calc.py` 和第 5.9 课的 `capacity_6step_math.py`，周末想动手体验第 4.2 课的 Triton Fused RMSNorm 和第 5.7 课的 `vllm bench serve` 开环压测。请你帮他规划最省时省钱的环境组合，并指出一个千万别踩的坑。',
          answer:
            '最优组合：**① 今天跑 `3.4` 和 `5.9`**：这两份都是类别①的**纯 Python 算账脚本**（仅用标准库），零依赖零显卡，直接在轻薄本本地装好 Python 3 复制即跑，一分钱不用花；**② 周末跑 `4.2` Triton 与 `5.7` vLLM 压测**：两者都属于类别③，强依赖 **Linux + NVIDIA GPU**，直接去 AutoDL 等平台按小时租一张预装 CUDA/PyTorch 的 Linux RTX 4090（约 2 元/小时），用 VS Code Remote-SSH 连上去跑完即关机，总花费不到 10 块钱！**千万别踩的坑**：不要在没有 N 卡的原生 Windows 上尝试折腾本地编译安装 Triton 或 vLLM，白白浪费时间还跑不起来。',
        },
      ],
    },
    {
      id: '0.2',
      title: '0.2 Python 与 PyTorch 工程底座：张量内存布局（Stride / Contiguous）、异步 CUDA 与零拷贝避坑',
      isCore: true,
      tier: 'fundamental',
      readTime: '9 分钟',
      tags: ['课前准备', 'Python/PyTorch', 'Stride内存布局', '异步CUDA', 'Pinned Memory'],
      goal: '跳出“会写 for 循环和 model(x)”的玩具层，掌握 AI 系统工程师必懂的 4 个 Python/PyTorch 底层机制：张量物理存储与 Stride 零拷贝视图、GIL 与向量化陷阱、CUDA 异步发射计时骗局、以及锁页内存 DMA。',
      blocks: [
        {
          type: 'vocab',
          title: '读前先懂这 4 个 PyTorch 底层黑话（Before You Start）',
          items: [
            {
              term: 'Storage & Stride (底层一维存储与步长)',
              brief: '无论多维张量是 2D 还是 4D，在内存/HBM 里本质都是一条连续的一维字节数组（Storage）；`stride` 记录“沿某个维度走一步要跳过几个元素”，决定读它是零拷贝还是搬家。',
            },
            {
              term: 'Contiguous (内存连续性)',
              brief: '张量逻辑顺序与物理一维存储顺序完全一致。`.transpose()` / `.permute()` 只改 `stride`（零拷贝），但一旦后续算子强制调用 `.contiguous()`，就会触发整块显存物理搬运！',
              refLessonId: '1.8',
            },
            {
              term: 'Asynchronous Launch (CUDA 异步发射)',
              brief: 'Python 执行 `y = x @ w` 时，CPU 只往 GPU 命令队列塞一条任务单就立刻往下走，不等 GPU 算完。直接用 `time.perf_counter()` 测出来的是 CPU 下单耗时而非 GPU 真实耗时！',
              refLessonId: '8.4',
            },
            {
              term: 'GIL (Python 全局解释器锁)',
              brief: 'CPython 同一时刻只允许一个线程执行 Python 字节码；推理引擎若把高频逐 Token 调度或循环逻辑写在纯 Python 里，CPU 单核打满会把几十万元的 GPU 饿死。',
              refLessonId: '4.7',
            },
          ],
        },
        { type: 'heading', text: '一、核心直觉：为什么“同样的数学公式”，别人写的 PyTorch 快 10 倍？' },
        {
          type: 'paragraph',
          text: '很多集成电路、微电子或物理背景的同学转做 AI 系统时，会觉得“Python 不就是胶水语言吗，随便写两行就行”。大错特错！在大模型推理与算子评测中，**Python 只是发号施令的遥控器，真正干重活的是底层 C++ ATen 引擎与 GPU 显存控制器**。如果你不懂遥控器背后的内存布局和异步机制，随手写一句 `x.transpose(1, 2).contiguous()` 就会在 HBM 里白白复制几百 MB 数据；随手在循环里写一句 `loss.item()` 或 `print(tensor)` 就会把 GPU 硬件流水线一脚踩死；随手用 `time.time()` 测算子速度更会测出“H100 跑出 10000 TFLOPS”的荒唐假数据！这一课专门把读懂后续所有课程代码与写好微基准必须跨过的 4 道 Python/PyTorch 底层门槛一次讲透。',
        },
        { type: 'heading', text: '二、AI 系统工程师必懂的 4 个 Python / PyTorch 底层机制' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '① 一维 Storage + Stride 视图：分清零拷贝（View）与物理搬家（Copy）：',
              body: '把显存想象成一排带门牌号的长柜子。一个形状 `(4, 8)` 的行主序张量，物理上就是 32 个连续元素，`stride = (8, 1)`（换行跳 8 格，换列跳 1 格）。当你调用 `y = x.t()` 转置时，PyTorch **1 字节都没搬**，`y.data_ptr()` 和 `x.data_ptr()` 完全相同，只是把 `stride` 改成 `(1, 8)`！但这会导致 `y.is_contiguous() == False`：某些要求连续内存的底层 Kernel（如 `view()` 或未支持 strided 访存的算子）会迫使你调用 `.contiguous()`，此时硬件才真正触发一次全量 HBM 读+写拷贝。写 Attention 的 `[B, S, H, D] ↔ [B, H, S, D]` 维度重排时，一定要养成盯住 `data_ptr()` 和 `is_contiguous()` 的习惯。',
            },
            {
              lead: '② CUDA 异步执行与精准计时铁律：绝不用裸 `time.perf_counter()` 测 GPU：',
              body: 'PyTorch 调用 GPU 算子默认是**异步入队**的。CPU 花 `5 µs` 把 GEMM 任务扔进 CUDA Stream 就返回执行下一行 Python，而 GPU 可能要花 `3,000 µs` 才算完。如果你不加 `torch.cuda.synchronize()` 就停表，测出来的只是 `5 µs` 的“下单时间”，算出来的 TFLOPS 会高出真实值几百倍！正确姿势永远是：**先 Warmup 预热 5–10 轮 → 用硬件 `torch.cuda.Event(enable_timing=True)` 在 GPU 队列里插旗 → `torch.cuda.synchronize()` 等旗子落地 → 读 `start.elapsed_time(end)`**。',
            },
            {
              lead: '③ 隐式同步杀手（`.item()` / `.cpu()` / 布尔索引）与广播显存爆炸：',
              body: '只要你在 GPU 计算循环里写了 `if x.max() > 0:`、`val = y[0, 0].item()` 或 `mask.nonzero()`，CPU 就必须停下来死等 GPU 把之前排队的全部算子跑完并把结果经 PCIe 传回主机，在 Nsight 时间轴上制造大片惨白气泡！另一个高频坑是 **隐式广播（Broadcasting）**：形如 `(4096, 1) - (1, 4096)` 看似优雅，实则瞬间凭空生出一张 `4096 × 4096` 的中间张量写进 HBM——在长上下文 Attention 掩码中极易直接触发 OOM。',
            },
            {
              lead: '④ Host → Device 搬运加速：Pinned Memory（锁页内存）+ `non_blocking=True`：',
              body: '普通 CPU 张量分配在可换页内存（Pageable Memory）里，GPU 的 DMA 引擎不能直接安全读取，驱动被迫先在 CPU 里多拷贝一份到临时锁页缓冲区，再走 PCIe 发给 GPU，带宽直接腰斩！给 Host 张量加上 `pin_memory=True` 并配合 `.to("cuda", non_blocking=True)`，即可开启零中转 PCIe DMA 异步传输，让 H2D 带宽翻倍且与 GPU 计算重叠。',
            },
          ],
        },
        {
          type: 'table',
          title: '高频 PyTorch 写法对比：新手“暗雷” vs AI 系统工程师“零拷贝/高带宽”写法',
          headers: ['常见工程场景', '新手易踩暗雷写法', '底层发生了什么代价', '工程师正确写法'],
          rows: [
            ['维度变换 / 切片', '`x.transpose(1, 2).contiguous().view(...)`', '`.contiguous()` 触发整张激活张量额外 1 读 1 写 HBM', '优先用支持非连续 stride 的算子，或直接用 `reshape` / 融合在 Kernel 索引里'],
            ['GPU 算子测速', '`t0 = time.time(); y = x @ w; print(time.time()-t0)`', '只测到 CPU 发射耗时（~5 µs），完全没等 GPU 算完', 'Warmup + `torch.cuda.Event` + `torch.cuda.synchronize()`'],
            ['循环内打日志/判停', '每步 Decode 调 `if token_id.item() == eos:`', '每步强迫一次全流同步，CPU-GPU 乒乓卡死吞吐', '异步积累到张量缓冲，每隔 N 步批量同步或留在 GPU 做掩码'],
            ['CPU 喂数据给 GPU', '`x_cpu.to("cuda")`（默认 Pageable 同步）', 'CPU 隐式二次拷贝 + 阻塞主线程等 PCIe 搬完', '`x_cpu.pin_memory().to("cuda", non_blocking=True)`'],
          ],
        },
        {
          type: 'decision_card',
          title: 'Python 胶水边界决策卡：什么逻辑可以留在 Python，什么必须下沉到 C++ / Triton？',
          problem: '读 vLLM、SGLang 或 PyTorch 源码时，为什么外层控制面大胆用 Python，而一旦涉及算子、采样或 KV 块表热路径就切去 C++/CUDA/Triton？',
          why: 'Python 单条字节码执行耗时约百纳秒级且受 GIL 限制，但现代大矩阵乘一次就能让 GPU 忙活毫秒级——只要 CPU 发射与调度耗时远小于 GPU 执行时间，Python 灵活度极高；一旦进入微秒级逐元素循环或高并发微批调度，Python 立刻成为瓶颈。',
          fix: '遵循 **“粗粒度编排用 Python，细粒度逐元素/高频热路径下沉”** 铁律：① 凡是能用张量向量化（单次下发一个大算子）表达的计算，绝不写 Python `for` 循环；② 多个连续小算子（Norm/SiLU/Add）用 **Triton 或 `torch.compile`** 融合；③ 引擎级高频调度、显存池、Tokenizer 与异步流队列交由 **C++ / Rust**（见 `0.3` 课）。',
          tradeoffs: '过早手写 C++/CUDA 会大幅拉长迭代周期并引入内存越界风险；先用 Python + Profiler 抓出真正占时 >15% 的热点再下沉，才是最高效的工程节奏。',
          whenToUse: '编写任何压测脚本、模型评测代码或算子对比实验前，先对照本卡排查是否有 Python 逐元素循环或隐式同步。',
          whenNotToUse: '离线一次性预处理几百条小文本配置时，不必过度优化 Python 可读性。',
        },
        {
          type: 'code',
          title: '亲眼验证：张量 Stride 零拷贝 vs Contiguous 搬家 + 异步 CUDA 计时骗局（有卡无卡均可跑）',
          filename: 'tensor_memory_and_async_lab.py',
          language: 'python',
          defaultExpanded: true,
          code: `import time

try:
    import torch
    HAS_TORCH = True
except ImportError:
    HAS_TORCH = False

if not HAS_TORCH:
    import numpy as np
    a = np.arange(12, dtype=np.float32).reshape(3, 4)
    b = a.T
    print("[CPU NumPy 模式] 原数组 strides =", a.strides, "| 转置后 strides =", b.strides)
    print("是否共享同一块底层内存 (零拷贝):", np.shares_memory(a, b), "| 转置后是否 C-连续:", b.flags["C_CONTIGUOUS"])
    c = np.ascontiguousarray(b)
    print("强制 contiguous 后是否共享内存:", np.shares_memory(a, c), "(False 说明已发生整块物理拷贝!)")
else:
    # 1. 眼见为实：View/Transpose 零拷贝 vs contiguous() 物理搬家
    x = torch.randn(1024, 2048)
    xt = x.transpose(0, 1)
    xc = xt.contiguous()
    print("=== 1. Storage 指针与 Stride 体检 ===")
    print(f"原张量 x  : shape={tuple(x.shape)} stride={x.stride()} contiguous={x.is_contiguous()} ptr={x.data_ptr()}")
    print(f"转置 xt   : shape={tuple(xt.shape)} stride={xt.stride()} contiguous={xt.is_contiguous()} ptr={xt.data_ptr()} (指针相同=零拷贝!)")
    print(f"重排 xc   : shape={tuple(xc.shape)} stride={xc.stride()} contiguous={xc.is_contiguous()} ptr={xc.data_ptr()} (指针变了=触发搬家!)")

    # 2. 演示异步 CUDA 计时骗局 vs torch.cuda.Event 真耗时
    if torch.cuda.is_available():
        dtype = torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16
        a = torch.randn(4096, 4096, device="cuda", dtype=dtype)
        b = torch.randn(4096, 4096, device="cuda", dtype=dtype)
        for _ in range(5):
            _ = a @ b
        torch.cuda.synchronize()

        # 错误示范：不 synchronize 直接停表，只测到 CPU 发射时间！
        t0 = time.perf_counter()
        _ = a @ b
        fake_ms = (time.perf_counter() - t0) * 1000.0
        torch.cuda.synchronize()

        # 正确示范：硬件 CUDA Event 打点
        ev_s, ev_e = torch.cuda.Event(enable_timing=True), torch.cuda.Event(enable_timing=True)
        ev_s.record()
        _ = a @ b
        ev_e.record()
        torch.cuda.synchronize()
        real_ms = ev_s.elapsed_time(ev_e)
        print(f"\\n=== 2. 异步计时骗局 vs 硬件真耗时 ({torch.cuda.get_device_name(0)}) ===")
        print(f"错误裸计时 (未同步) : {fake_ms:6.3f} ms  <-- 假象！这只是 CPU 塞任务单的耗时")
        print(f"CUDA Event 真耗时   : {real_ms:6.3f} ms  (相差 {real_ms / max(fake_ms, 1e-6):.1f}x!)")
    else:
        print("\\n当前无 CUDA GPU，已跳过第 2 段异步计时演示（有 N 卡或 Colab T4 运行可见数十倍差距）。")`,
        },
        {
          type: 'callout',
          variant: 'tip',
          title: '硬件背景同学的速通心智：把 PyTorch Tensor 当成“带形状描述符的指针”',
          content:
            '在硬件思维里，内存里根本没有“三维张量”，只有**基地址 `data_ptr` + 维度步长 `stride` + 元素字节数 `element_size`**！想通这一层之后，后面学 `1.8` 合并访存（为什么最后一维 `stride == 1` 才能触发 32B 合并事务）、学 `4.2`/`4.8` Triton 的 `row * stride_row + cols` 指针算术、以及学 `0.3` 课的 C++ 内存视图，瞬间就全部打通了！',
        },
        {
          type: 'quiz',
          question:
            '思考题：某同学在 RTX 4060 上写了一段脚本测试 `4096×4096` 矩阵乘速度，用 `t0 = time.perf_counter(); y = a @ b; t1 = time.perf_counter()` 测出单次耗时仅 `0.03 ms`，换算出高达 `4500 TFLOPS`（比 H100 还快 4 倍！）。请指出两个导致这个荒谬结果的根本原因，以及正确的测速步骤。',
          answer:
            '根本原因：① **CUDA 异步发射未同步**：`a @ b` 在 CPU 侧只是往 GPU 命令队列写入一条启动指令（耗时约 20–30 µs）就立刻执行 `t1`，此时 GPU 甚至还没开始算完；② **缺乏 Warmup 与单次抖动**：未做预热且只测 1 次容易混入 cuBLAS 初始化或时钟未拉起误差。正确步骤：先预热 5–10 轮并 `torch.cuda.synchronize()`，再用 `torch.cuda.Event(enable_timing=True)` 在循环前后 `record()`，同步后取多轮 `elapsed_time` 的 P50/均值（参考 `8.4` 课标准模板）。',
        },
      ],
    },
    {
      id: '0.3',
      title: '0.3 工程向 C++ 速通（推理引擎视角）：内存池、RAII 智能指针、CUDA Stream 队列与多线程调度',
      isCore: true,
      tier: 'fundamental',
      readTime: '11 分钟',
      tags: ['课前准备', '工程向C++', '内存池', 'RAII', 'CUDA Stream', '多线程调度'],
      goal: '不必啃千页 C++ 语法书！专为硬件/电类背景提炼读懂 vLLM、llama.cpp、PyTorch ATen 与 CUTLASS 后端必须掌握的 5 大 C++ 核心模式：指针视图、RAII 管显存、零分配内存池、异步 Stream 队列与多线程锁/无锁同步。',
      blocks: [
        {
          type: 'vocab',
          title: '读推理引擎 C++ 后端前必懂的 4 个核心概念（Before You Start）',
          items: [
            {
              term: 'RAII (资源获取即初始化)',
              brief: 'C++ 最核心的资源管理哲学：把 `cudaMalloc`/文件句柄/互斥锁装进一个栈对象，构造函数申请、析构函数自动释放——无论中途是否抛异常或 `return`，离开作用域绝不泄漏显存！',
            },
            {
              term: 'Caching Allocator / Slab Memory Pool (内存池)',
              brief: '启动时一次性向驱动批发一大块显存/内存切成定长块或按幂次分桶管理；推理热路径只做 O(1) 链表取还指针，彻底规避毫秒级且会全局同步 GPU 的 `cudaMalloc`/`cudaFree`。',
              refLessonId: '5.2',
            },
            {
              term: 'CUDA Stream & Event (异步流与事件)',
              brief: 'Stream 是 GPU 上的 FIFO 硬件命令队列：同一 Stream 内按序执行，不同 Stream 可并行重叠（如计算流 + NCCL 通信流）；Event 用于跨 Stream 轻量级等依赖而不卡住 Host CPU。',
              refLessonId: '7.4',
            },
            {
              term: 'False Sharing (缓存行伪共享)',
              brief: '现代 CPU 缓存以 64 字节（Cache Line）为单位同步；若两个线程频繁修改紧挨着的两个不同变量，会迫使双核缓存反复失效抖动，多线程加速反变减速，需用 `alignas(64)` 隔开。',
            },
          ],
        },
        { type: 'heading', text: '一、核心直觉：为什么电路/物理系同学看开源推理引擎源码总觉得“隔了一层纱”？' },
        {
          type: 'paragraph',
          text: '校内集成电路与物理专业通常教过基础 C 语言和 Verilog，但几乎不会讲现代工程 C++（C++17/20）在高性能系统软件里的真实套路。当你兴致勃勃打开 `llama.cpp`、`vLLM` 的 C++ 扩展（`csrc/`）、`FlashInfer` 或 `PyTorch ATen` 源码时，满屏的 `std::unique_ptr`、`void*` 偏移量、`BlockPool`、`cudaStreamWaitEvent`、`std::mutex` 与 `std::atomic` 很容易让人望而生畏。其实，**AI 推理引擎的 C++ 后端根本不需要你背完整个 C++ 标准库**——把复杂面向对象继承、冷门模板元编程全扔掉，真正撑起整个引擎性能骨架的只有下面 **5 块硬核积木**。把这 5 块吃透，你就能像读电路框图一样读懂任何推理引擎的 C++ 后端！',
        },
        { type: 'heading', text: '二、推理引擎 C++ 后端 5 大硬核工程积木' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '① 裸指针、字节偏移与零拷贝视图（`uint8_t*` / `std::span`）：',
              body: '在硬件视角里，显存是一整块扁平地址空间。vLLM 的 KV Cache 物理显存池在 C++ 里就是一块一次性申请好的连续大数组 `uint8_t* base_ptr`，第 `k` 个分页块的地址就是极其朴素的指针算术：`base_ptr + k * block_bytes`。现代 C++ 传参时常用 `const Tensor&`（常引用，零拷贝且防误改）或 `std::span<float>`（只带“首地址 + 长度”16 字节胖指针），绝不会傻傻地按值拷贝一个 `std::vector`！',
            },
            {
              lead: '② RAII 与自定义释放器（`unique_ptr` / `lock_guard`）：让显存和锁永不泄漏：',
              body: '手写 `malloc` + `free` 或 `cudaMalloc` + `cudaFree` 最怕函数中间 `if (err) return;` 忘释放导致线上跑三天就 OOM。C++ 的解法是 **RAII**：用 `std::unique_ptr<void, CudaDeleter>` 托管显存块，用 `std::lock_guard<std::mutex>` 托管互斥锁——只要代码走出当前大括号 `{}`，编译器自动调用析构函数释放显存与解锁，像数字电路的复位信号一样绝对可靠。',
            },
            {
              lead: '③ 内存池（Arena / Slab Pool）：为什么推理热路径严禁调用 `cudaMalloc`？',
              body: '一次系统调用 `cudaMalloc` / `cudaFree` 不仅慢（微秒到毫秒级），更致命的是 **`cudaFree` 在驱动层往往会触发隐式全设备同步（Implicit Device Sync）**，把正在狂飙的 GPU 流水线瞬间冻住！所以 PyTorch 的 `CUDACachingAllocator`、vLLM 的 `BlockSpaceManager` 和 TensorRT 的 `Workspace` 全采用**内存池**：启动时一次性向系统“批发”整块显存切成固定 Block（或按 2 的幂次分桶），每次推理请求申请/归还只是从空闲链表（Free List）里 `pop` / `push` 一个整数 ID 或指针，耗时降至 **< 20 纳秒、零系统调用、零同步气泡**！',
            },
            {
              lead: '④ 异步流（`cudaStream_t`）与生产者-消费者队列：Host 与 GPU 如何真正解耦？',
              body: '把 GPU 想象成后厨，Host CPU 是前台服务员。如果前台每点一道菜就死等后厨炒完（`cudaDeviceSynchronize`），翻台率惨不忍睹。在 C++ 引擎里，每个 `cudaStream_t` 是一条独立的传送带：计算走 `compute_stream`，权重/KV 异步搬运走 `copy_stream`，多卡集合通信走 `comm_stream`。当计算流需要等通信流的数据时，绝不让 CPU 傻等，而是由 CPU 下发一条轻量级 **`cudaStreamWaitEvent(compute_stream, comm_done_event)`**——让 GPU 硬件调度器自己在片上等信号，Host CPU 立刻抽身继续准备下一个 Batch！',
            },
            {
              lead: '⑤ 多线程调度、互斥锁与无锁原子量（`thread` / `mutex` / `atomic`）：',
              body: '现代推理服务（如 vLLM v1 / TensorRT-LLM / llama.cpp server）的 C++ 后端把 **HTTP 收包、Tokenizer 分词、请求调度、GPU 发射** 拆到不同 OS 线程，靠有界队列衔接：低频队列入队/出队用 `std::mutex` + `std::condition_variable`（阻塞休眠不空转烧 CPU）；高频计数器与状态标志用 `std::atomic<uint64_t>`（无锁单指令硬件原子操作）；多核共享数组元素间用 `alignas(64)` 隔开，防止 **64 字节缓存行伪共享（False Sharing）** 拖慢多核并行。',
            },
          ],
        },
        {
          type: 'table',
          title: '5 大 C++ 工程模式 → 真实 AI 推理引擎源码对照表',
          headers: ['C++ 核心模式', '关键语法 / 原语', '对应真实引擎模块', '不懂它最容易踩的坑'],
          rows: [
            ['零拷贝视图与指针偏移', '`T*`, `const T&`, `std::span`', 'vLLM KV Block 寻址、ATen `TensorAccessor`', '函数传参漏写 `&` 触发百 MB 静默深拷贝'],
            ['RAII 自动托管', '`std::unique_ptr`, `std::lock_guard`', 'CUDA Tensor Storage、互斥锁作用域守卫', '异常分支提前返回导致显存缓慢泄漏或死锁'],
            ['Slab / Caching 内存池', '预分配大缓冲 + `free_list` 栈', 'PyTorch `CUDACachingAllocator`、vLLM 块表', '循环内调 `cudaMalloc`/`cudaFree` 引发全局同步气泡'],
            ['异步流与事件依赖', '`cudaStream_t`, `cudaStreamWaitEvent`', 'Compute-Comm Overlap、异步 H2D 卸载', '乱用 `cudaDeviceSynchronize()` 把异步并行变串行'],
            ['多线程与缓存行对齐', '`std::thread`, `std::atomic`, `alignas(64)`', 'TensorRT-LLM 调度线程、llama.cpp 线程池', '多核争抢同一把大锁或伪共享导致加核变慢'],
          ],
        },
        {
          type: 'decision_card',
          title: '硬件背景学 C++ 边界决策卡：该学多深？哪些内容直接跳过？',
          problem: '网上的 C++ 教程动辄 1000 页（从多态继承讲到复杂模板元编程），时间有限，AI 系统工程师到底应该聚焦哪些 C++ 知识？',
          why: 'AI 芯片与推理系统属于**数据导向、硬件亲和的系统编程（Data-Oriented Systems）**，追求的是内存布局可控、零额外拷贝、低锁争用与清晰生命周期，而不是花哨的企业级 OOP 业务类继承树。',
          fix: '**死磕这 5 样（投入 2 周足够看懂 85% 源码）**：① 内存模型（栈 vs 堆、指针/引用、`move` 移动语义）；② RAII 与智能指针；③ 定长内存池与内存对齐（`alignas`）；④ `std::thread` / `mutex` / `condition_variable` / `atomic` 并发基础；⑤ CMake 最小编译 + `gdb` 看崩溃栈（`bt`）。**直接跳过**：多重虚继承、复杂 SFINAE/模板体操、Qt GUI 编程。',
          tradeoffs: '未来如果要深度手写 CUTLASS / CuTe 模板库，再回来按需补强 C++ 模板偏特化与 `constexpr` 编译期计算，切忌在一开始被模板语法劝退。',
          whenToUse: '准备阅读 `vLLM/csrc`、`llama.cpp`、`FlashInfer` 源码，或为 PyTorch 写 C++ 自定义扩展（`pybind11` / `TORCH_LIBRARY`）时。',
          whenNotToUse: '仅仅做算法实验或阶段一纸面算账时，无需先啃完 C++ 再学芯片架构——先看懂思想，用到哪块查哪块！',
        },
        {
          type: 'code',
          title: '微缩版推理引擎 C++17 底座：定长块内存池 + RAII 自动归还 + 异步 Stream 队列（单文件可编译运行）',
          filename: 'mini_mempool_and_stream.cpp',
          language: 'cpp',
          defaultExpanded: true,
          code: `#include <condition_variable>
#include <cstdint>
#include <iostream>
#include <mutex>
#include <queue>
#include <thread>
#include <vector>

// 1. 极简定长块内存池（模拟 vLLM KV Block Pool：热路径零 new/malloc！）
class FixedBlockPool {
 public:
  FixedBlockPool(size_t num_blocks, size_t block_bytes)
      : block_bytes_(block_bytes), arena_(num_blocks * block_bytes, 0) {
    for (size_t i = 0; i < num_blocks; ++i) free_ids_.push_back(static_cast<int>(i));
  }

  int alloc() {
    std::lock_guard<std::mutex> lk(mu_);  // RAII 自动加锁/解锁
    if (free_ids_.empty()) return -1;     // OOM 信号
    int id = free_ids_.back();
    free_ids_.pop_back();
    return id;
  }

  void free_block(int id) {
    std::lock_guard<std::mutex> lk(mu_);
    free_ids_.push_back(id);
  }

  uint8_t* ptr(int id) { return arena_.data() + static_cast<size_t>(id) * block_bytes_; }

 private:
  size_t block_bytes_;
  std::vector<uint8_t> arena_;            // 启动时一次性批发的连续大内存
  std::vector<int> free_ids_;             // O(1) 空闲块栈
  std::mutex mu_;
};

// 2. RAII 块句柄：离开作用域自动归还内存池，杜绝显存泄漏！
struct ScopedBlock {
  FixedBlockPool& pool;
  int id;
  ScopedBlock(FixedBlockPool& p) : pool(p), id(p.alloc()) {}
  ~ScopedBlock() { if (id >= 0) pool.free_block(id); }
  ScopedBlock(const ScopedBlock&) = delete;  // 禁止浅拷贝，防止 double-free
};

// 3. 模拟 Host -> GPU 异步命令流（生产者入队即返回，后台 Worker 异步消费）
struct Task { int req_id; int block_id; };

int main() {
  FixedBlockPool kv_pool(/*num_blocks=*/4, /*block_bytes=*/4096);
  std::queue<Task> stream_q;
  std::mutex q_mu;
  std::condition_variable q_cv;
  bool stop = false;

  // 后台线程模拟 GPU Stream 硬件队列异步消费
  std::thread gpu_stream([&]() {
    while (true) {
      Task t{};
      {
        std::unique_lock<std::mutex> lk(q_mu);
        q_cv.wait(lk, [&]() { return stop || !stream_q.empty(); });
        if (stop && stream_q.empty()) break;
        t = stream_q.front();
        stream_q.pop();
      }
      std::cout << "[GPU Stream] 异步执行 req=" << t.req_id
                << " 使用 KV 物理块 #" << t.block_id
                << " 地址=" << static_cast<void*>(kv_pool.ptr(t.block_id)) << "\\n";
    }
  });

  // Host 线程：RAII 借块 -> 异步发射 -> 同步后自动归还
  {
    ScopedBlock b1(kv_pool), b2(kv_pool);
    {
      std::lock_guard<std::mutex> lk(q_mu);
      stream_q.push({101, b1.id});
      stream_q.push({102, b2.id});
    }
    q_cv.notify_one();
    {
      std::lock_guard<std::mutex> lk(q_mu);
      stop = true;
    }
    q_cv.notify_all();
    gpu_stream.join();  // 等价于 cudaStreamSynchronize()
  }                     // b1, b2 在此处自动析构归还回 kv_pool！

  std::cout << "[Host] 流同步完毕，所有 KV 块已通过 RAII 零泄漏归还！\\n";
  return 0;
}`,
        },
        {
          type: 'callout',
          variant: 'engineer',
          title: '阅读开源引擎源码的“三步定位法”',
          content:
            '拿到 `vLLM`、`SGLang` 或 `llama.cpp` 仓库时别从第 1 行顺序硬读：① 先搜 **`Pool` / `Allocator` / `Block`** 找到显存怎么批发与复用；② 再搜 **`Stream` / `Event` / `Enqueue`** 找到异步流水线如何切分计算与通信；③ 最后搜 **`Thread` / `Queue` / `Mutex`** 看清 Host 调度线程与 Worker 线程怎样传数据。记住这三把钥匙，80% 的推理引擎 C++ 后端架构立刻在你眼前透明！',
        },
        {
          type: 'quiz',
          question:
            '思考题：某实习生在推理引擎的每步 Decode 循环内部直接调用 `cudaMalloc` 申请 2 MB 临时缓冲区，算完再调 `cudaFree` 释放。压测发现虽然显存只用了 30%，GPU 时间轴却布满停顿气泡、延迟暴涨 4 倍！请从 C++ 内存池与 CUDA 异步流两方面解释原因并给出改造方案。',
          answer:
            '原因：① `cudaMalloc`/`cudaFree` 是昂贵的驱动级系统调用，且 **`cudaFree` 往往触发隐式全设备同步**，强迫 GPU 清空整个异步流队列才能回收显存，彻底打断 Host-Device 流水重叠；② 频繁变长申请还会制造显存碎片。改造方案：启动阶段按最大需求一次性预分配 **Slab / Arena 内存池（Workspace）**，推理热路径只做 O(1) 的空闲块偏移量借用，配合 **RAII 守卫对象** 或按 `cudaStream_t` 绑定的异步分配器（`cudaMallocAsync` / PyTorch Caching Allocator）实现零同步复用！',
        },
      ],
    },
    {
      id: '0.4',
      title: '0.4 Linux 系统底层速通（AI 工程师必备）：虚拟内存与 Exit 137、cgroup/NUMA 绑核与 12 条生存命令',
      isCore: true,
      tier: 'fundamental',
      readTime: '9 分钟',
      tags: ['课前准备', 'Linux底层', '虚拟内存', 'Exit 137', 'cgroup', 'NUMA'],
      goal: '补齐从 Windows 桌面跨入 Linux GPU 服务器集群的必修底盘：吃透虚拟内存与锁页 DMA、Linux OOM Killer（Exit 137）、容器 cgroup CPU 限流与 NUMA 亲和性，掌握每天必敲的 12 条服务器生存命令。',
      blocks: [
        {
          type: 'vocab',
          title: '登 Linux GPU 服务器前先懂这 4 个系统黑话（Before You Start）',
          items: [
            {
              term: 'Virtual Memory & Page Fault (虚拟内存与缺页中断)',
              brief: '每个进程以为自己独占连续大内存，OS 通过页表按 4 KB 页按需映射到物理 DRAM；首次访问未映射页会触发缺页中断（Page Fault），大权重加载慢往往与此有关。',
            },
            {
              term: 'OOM Killer & Exit Code 137',
              brief: '当主机内存（或容器内存上限）耗尽时，Linux 内核会直接发送不可捕获的 `SIGKILL (9)` 强杀占用最大的进程，退出码为 `128 + 9 = 137`，Python 连 Traceback 都来不及打印！',
              refLessonId: '8.7',
            },
            {
              term: 'cgroup v2 & CFS Quota (容器资源围栏)',
              brief: 'Docker/K8s 用 cgroup 限制容器的真实 CPU 核数与内存；若进程误按宿主机总核数（如 128 核）狂开线程，每 100 ms 就会撞上 CFS 限流墙被硬冻结。',
              refLessonId: '4.7',
            },
            {
              term: 'NUMA (非统一内存访问)',
              brief: '双路服务器有两颗 CPU（NUMA Node 0/1），各管一半内存条和 4 张 GPU；若跑在 Node 0 的 GPU 去读 Node 1 的内存，数据得跨 CPU 互连总线绕远路，带宽腰斩、延迟飙升。',
              refLessonId: '4.7',
            },
          ],
        },
        { type: 'heading', text: '一、核心直觉：为什么 99% 的 AI 基础设施跑在 Linux，而不懂 Linux 会处处碰壁？' },
        {
          type: 'paragraph',
          text: '你本机写作业可能是 Windows，但只要踏入云端租卡（AutoDL）、实验室服务器或大厂千卡集群，**100% 面对的是无图形界面的 Ubuntu / CentOS Linux 终端**。很多同学刚上服务器就频繁踩坑：SSH 断网把跑了一晚上的微调直接杀掉；模型加载到一半进程无声消失（`Killed` / Exit 137），翻遍 Python 日志找不到一句报错；或者明明宿主机有 128 核，容器里开多线程推理反而卡成 PPT。这些故障的根因根本不在模型代码里，而在 **Linux 内核的进程、虚拟内存、cgroup 围栏与 NUMA 拓扑**。掌握本课的 4 个底层原理与 12 条高频生存命令，你就能像老手一样稳健驾驭任何 Linux GPU 节点。',
        },
        { type: 'heading', text: '二、AI 系统工程师必懂的 4 个 Linux 底层原理' },
        {
          type: 'list',
          ordered: true,
          items: [
            {
              lead: '① 虚拟内存、Page Cache 与 Pinned Memory：看懂权重加载和 DMA 的加速秘密：',
              body: '当你第二次用 vLLM 加载 70B 权重（140 GB）时，为什么会比第一次快 5 倍？因为 Linux 内核把刚读过的磁盘文件缓存在空闲内存的 **Page Cache** 里，第二次直接从内存零磁盘 I/O 读走！而当 CPU 把数据经 PCIe 传给 GPU 时，普通内存页随时可能被内核换出或移动，必须通过 `mlock()` 钉死成 **Pinned Memory（锁页内存）**，GPU 的 DMA 引擎才能直接高速搬运。',
            },
            {
              lead: '② 进程神秘消失（Exit Code 137）：认清 GPU OOM vs Linux Host OOM Killer：',
              body: 'GPU 显存爆了，PyTorch 会礼貌地抛出 `torch.cuda.OutOfMemoryError`；但**主机内存（DRAM）或容器内存配额爆了**（例如多进程 DataLoader 复制大词表、同时加载多个 `.safetensors` 分片），Linux 内核的 **OOM Killer** 会直接一枪毙命（`SIGKILL`），终端只留一个冷冰冰的 `Killed`（退出码 `137`）！第一时间敲 `dmesg -T | grep -i oom` 就能在内核黑匣子里看到确凿罪证。',
            },
            {
              lead: '③ Docker / K8s 容器里的 cgroup CPU 限流暗雷：',
              body: '在 128 核宿主机上起一个只配了 4 核限额的容器，Python 调 `os.cpu_count()` 依然会傻傻地返回 `128`！PyTorch OpenMP 和 Tokenizer 默认开出几十上百个线程疯抢 4 核配额，导致每 100 ms 周期刚跑 10 ms 就花光配额，剩下 90 ms 全部线程被内核 CFS 调度器硬冻结，直接给在线推理制造出 90 ms 周期性毛刺！线上务必显式设 `export OMP_NUM_THREADS=4` 对齐容器真实配额。',
            },
            {
              lead: '④ 进程隔离、环境变量与防断线工作流（`tmux` + `CUDA_VISIBLE_DEVICES`）：',
              body: '在共享多卡服务器上，永远用 **`CUDA_VISIBLE_DEVICES=0,1`** 给自己划定可见显卡，绝不误占别人正在训练的卡；任何耗时超过 2 分钟的模型下载、压测或微调，永远先开 **`tmux new -s work`** 再运行，电脑休眠或 Wi-Fi 闪断后重连 `tmux attach -t work`，现场丝毫无损！',
            },
          ],
        },
        {
          type: 'table',
          title: 'AI 系统工程师每天必敲的 12 条 Linux 生存命令速查表',
          headers: ['场景分类', '核心命令', '一眼看懂它查什么', '实战高频用法'],
          rows: [
            ['防断线与远程', '`tmux new -s lab` / `tmux attach`', '持久化终端会话，SSH 断网不杀进程', '`Ctrl+B` 再按 `D` 后台挂起；`tmux ls` 看会话'],
            ['端口与本地预览', '`ssh -L 8000:127.0.0.1:8000 user@ip`', '安全隧道把云端服务映射到本机浏览器', '本地直接访问云端 vLLM / Perfetto / Jupyter'],
            ['显卡与拓扑体检', '`nvidia-smi dmon -s pucm -d 1` / `topo -m`', '每秒看功耗/温度/SM/显存 + 核对 NUMA 亲和', '压测时必开；查多卡是 NVLink 还是 PCIe'],
            ['CPU 与内存水位', '`htop` / `free -h` / `df -h`', '实时核占用、可用 DRAM 与磁盘剩余空间', '下大模型前先 `df -h` 防根分区塞爆'],
            ['进程与端口占用', '`ps aux | grep python` / `ss -tulpn`', '查僵尸进程 PID 与谁占用了 8000 端口', '配合 `kill -9 <PID>` 清理残留服务'],
            ['崩溃与限流取证', '`dmesg -T | grep -i oom` / `cat /sys/fs/cgroup/cpu.stat`', '抓 Exit 137 内核杀手与容器 CFS 限流次数', '线上无报错重启或规律性延迟毛刺必查'],
          ],
        },
        {
          type: 'decision_card',
          title: 'Windows 同学切入 Linux 路线决策卡：WSL2 vs 云端 Linux GPU vs 双系统',
          problem: '本机是 Windows 11（带 RTX 4060 独显），既想平时写文档流畅，又想完整演练 Linux 底层命令、Triton 算子和 vLLM，哪种 Linux 方案最省心？',
          why: '原生 Windows 缺少 `fork`、cgroup、NUMA、`numactl` 及官方 Triton/vLLM 支持；装双系统反复重启切换极度打断学习心流。',
          fix: '**黄金组合 = 本机 WSL2 (Ubuntu 24.04) + 按需云端 Linux 4090**：① 本机开管理员 PowerShell 跑 `wsl --install -d Ubuntu-24.04`，直接在 Windows 里获得真实 Linux 内核 + 自动直通本机 RTX 4060 GPU，在 VS Code 装 Remote-WSL 插件丝滑写代码、跑 Triton、练 Linux 命令；② 需要 >8 GB 显存跑 7B+ vLLM 压测或 `ncu` 硬件计数器时，按小时租云端 Linux 4090 用 VS Code Remote-SSH 直连。',
          tradeoffs: 'WSL2 共享主机内存（建议在 `%USERPROFILE%\\.wslconfig` 限制 `memory=16GB` 防止吃光宿主机内存），且不支持多卡 NVLink/IB 硬件，但覆盖 90% 的日常 Linux 与算子开发绰绰有余！',
          whenToUse: '凡是计划冲击 AI Infra / 推理引擎 / 算子开发岗位的 Windows 同学，建议学完本课立刻启用 WSL2。',
          whenNotToUse: '如果只需要跑阶段一的纯 Python 算账脚本，普通 Windows PowerShell 即可，不必等装完 WSL2 才开始学习。',
        },
        {
          type: 'code',
          title: 'AI 工程师 Linux 服务器一键体检脚本（CPU / 内存 / 磁盘 / cgroup / NUMA / GPU 拓扑）',
          filename: 'linux_ai_infra_survival.sh',
          language: 'bash',
          defaultExpanded: true,
          code: `#!/usr/bin/env bash
# AI 系统工程师拿到一台新 Linux / WSL2 GPU 机器的 10 秒标准体检清单

echo "=== 1. 内核、CPU 逻辑核数与内存/磁盘余量 ==="
uname -a
nproc
free -h
df -h / /tmp 2>/dev/null || df -h

echo "=== 2. 容器 cgroup CPU 限流检查（排查规律性延迟毛刺） ==="
if [ -f /sys/fs/cgroup/cpu.stat ]; then
  grep -E "nr_periods|nr_throttled|throttled_usec" /sys/fs/cgroup/cpu.stat || true
else
  echo "非 cgroup v2 容器环境（宿主机或旧版 cgroup）"
fi

echo "=== 3. NUMA 拓扑与最近 OOM Killer 案底 ==="
command -v numactl >/dev/null && numactl --hardware | head -n 6 || echo "未安装 numactl (sudo apt install -y numactl)"
dmesg -T 2>/dev/null | grep -iE "oom|killed process" | tail -n 5 || echo "无权限读取 dmesg 或暂无 OOM 记录"

echo "=== 4. GPU 驱动状态、拓扑与当前监听端口 ==="
command -v nvidia-smi >/dev/null && nvidia-smi --query-gpu=index,name,memory.total,driver_version --format=csv || echo "未检测到 nvidia-smi"
command -v ss >/dev/null && ss -tulpn 2>/dev/null | head -n 10 || true

# 日常工作流提示（按需手动运行，勿取消注释整批跑）：
# tmux new -s bench                      # 开防断线终端
# export CUDA_VISIBLE_DEVICES=0          # 指定只用 0 号卡
# export OMP_NUM_THREADS=4               # 锁死 OpenMP 线程防容器限流`,
        },
        {
          type: 'callout',
          variant: 'tip',
          title: '硬件人转 AI 系统的隐藏优势：把 Linux 内核当成“软件版芯片微架构”',
          content:
            '你会发现 Linux 底层全是你在硬件课里早已熟稔的概念：**虚拟页表 + TLB** 就是硬件地址翻译；**Page Cache** 就是磁盘前的 DRAM 缓存；**NUMA** 就是双芯片互连的片间带宽差；**cgroup CFS 限流** 就是软件实现的分时复用（Time-Division Multiplexing）时钟门控！把这层对应关系打通，Linux 不再是一堆死记硬背的命令，而是一套完全合乎物理直觉的系统调度器。',
        },
        {
          type: 'quiz',
          question:
            '思考题：你在 Docker 容器（配额 4 vCPU、16 GB RAM、1×RTX 4090 24 GB）里跑大模型数据预处理与推理，遇到两个怪现象：① 加载大模型权重到一半，终端只输出一个 `Killed`（退出码 `137`），没有任何 PyTorch CUDA OOM 报错；② 修复后上线压测，服务每隔 100 ms 就规律性卡顿一次。请分别指出根因与一条定位命令！',
          answer:
            '① **`Killed` (Exit Code 137)**：不是 GPU 显存不够，而是**容器的 16 GB 主机内存被权重加载/多进程缓存撑爆**，触发 Linux 内核 **OOM Killer** 直接发 `SIGKILL (9)` 强杀（`128+9=137`）；用 `dmesg -T | grep -i oom`（或 K8s `kubectl describe pod`）立刻坐实。② **每 100 ms 规律卡顿**：容器内库函数误读宿主机多核数开出过多线程，高频撞上 **cgroup CFS 100 ms CPU 配额墙**被内核冻结；用 `cat /sys/fs/cgroup/cpu.stat | grep nr_throttled` 验真，并设置 `export OMP_NUM_THREADS=4` 对齐容器真实核数即可消除！',
        },
      ],
    },
  ],
};
