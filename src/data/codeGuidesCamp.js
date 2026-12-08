/**
 * Code Block Usage Guides for Training Camp, Tool Survival Kit, Cheatsheets,
 * OOM Command Generator, and Report Templates (28 blocks total).
 */

export const CAMP_CODE_GUIDES = {
  // === 1. TRAINING_TASKS (9 Labs) ===
  'task:lab-1-vllm-oom': {
    envTag: 'Linux / WSL2 + NVIDIA GPU (≥24GB)',
    envTone: 'warn',
    purpose:
      '完整串联 Lab 1 实战：安装 vLLM、用 `--max-model-len 131072` 故意在 24 GB 卡上触发 KV Cache 预分配 OOM，再用 `8192 + 0.88` 调参修复启动服务，最后用 `nvidia-smi dmon` 与 `curl` 验证真实流式吐字。',
    requirements:
      '需 Linux 或 WSL2 + 24 GB 显存 NVIDIA GPU（如云端 AutoDL RTX 4090 / A10G，约 ¥2/小时）；原生 Windows 不支持官方 vLLM。8 GB 显卡仅可替换小模型（如 `Qwen/Qwen2.5-1.5B-Instruct`）在 WSL2 中演练。',
    steps: [
      '不要整段一键复制！先执行第 1 段（`pip install -U vllm` 与 `export HF_ENDPOINT=https://hf-mirror.com`）装好引擎并配置国内下载镜像。',
      '执行第 2 段故意复现 OOM，观察报错信息中提示的可用 KV 显存与所需块数，再按 `Ctrl+C` 清理。',
      '执行第 3 段修复命令启动服务，等待终端出现 `Uvicorn running on http://0.0.0.0:8000`。',
      '保持当前终端运行，再**新开一个终端窗口**依次运行第 4 段 `nvidia-smi dmon` 监控，以及第 5 段 `curl` 发送测试请求验真。',
    ],
    verifyTip: '第 5 段 `curl` 返回包含完整中文回答的 JSON，且 `nvidia-smi dmon` 中 `sm` 与 `mem` 指标随之跳动即通关。',
  },

  'task:lab-2-roofline-mbu': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '大模型推理 Roofline 拐点与真实显存带宽利用率（MBU）诊断脚本：输入芯片算力/带宽/显存与模型大小、实测速度，一键算出理论极限吐字速度、是否 OOM 以及你当前部署的 MBU 健康评级。',
    requirements: 'Python 3.8+ 标准库，无需显卡、无需第三方依赖，任意笔记本 1 秒即可运行。',
    steps: [
      '点击「复制代码」，在你的实验目录保存为 `roofline_calc.py`。',
      '在终端执行 `uv run python roofline_calc.py`（或 `python roofline_calc.py`）。',
      '在文件末尾 `if __name__ == "__main__":` 下新增一行 `analyze_llm_decode(...)`，填入 Lab 1 实测得到的 `measured_tps` 与你的显卡规格即可生成专属诊断单。',
    ],
    verifyTip: '默认内置 RTX 4090（7B BF16）与 H100（70B FP8）两组案例，MBU ≥ 70% 为顶级调优，低于 50% 需排查 CUDA Graph/算子瓶颈。',
  },

  'task:lab-3-awq-prefix': {
    envTag: 'Linux / WSL2 + NVIDIA GPU (≥16GB)',
    envTone: 'warn',
    purpose:
      '对比实验组 B 的完整启动与压测脚本：开启 AWQ 4-bit 量化与 `--enable-prefix-caching` 自动前缀缓存，再用 vLLM 官方内置 `vllm bench serve` 跑 100 条 16 并发请求，自动统计 TTFT / TPOT 的 Mean/P50/P95/P99。',
    requirements:
      '需 Linux 或 WSL2 + NVIDIA GPU（16–24 GB 显存即可轻松跑 7B-AWQ）+ 已安装 `vllm`。',
    steps: [
      '在终端 A 执行第 1 段 `vllm serve ... --quantization awq --enable-prefix-caching`，等待 8000 端口就绪。',
      '新开终端 B，先将 `--num-prompts 100` 临时改成 `--num-prompts 5` 跑一次 Warmup 预热，避免把冷启动算进成绩。',
      '恢复 `--num-prompts 100` 执行第 2 段正式压测，记录输出的 `TTFT P50/P99`、`TPOT P50/P99` 与 `Output token throughput`，与未开量化/前缀缓存的基线做对照表。',
    ],
    verifyTip: '相同 24 GB 卡下，AWQ 相比 BF16 显存权重占用砍半、Batch=1 速度暴涨，共享前缀场景 TTFT 可下降 50%–85%。',
  },

  'task:lab-4-nsys-bubble': {
    envTag: 'PyTorch + NVIDIA GPU（抓包需 Linux/nsys）',
    envTone: 'accent',
    purpose:
      '最小复现“隐式 CPU-GPU 同步气泡”灾难脚本：通过切换 `BUG_MODE = True/False` 对比在循环内调用 `.item()` 强迫 GPU 停机干等与异步连续发射的总耗时差距，并配合 `nsys` 抓出可视化时间轴对照证据。',
    requirements:
      '纯跑 Python 耗时对比只需 NVIDIA GPU + CUDA 版 `torch`（Windows RTX 4060 即可直接运行！）；若要生成 `.nsys-rep` 时间轴图，则需安装 NVIDIA Nsight Systems CLI（`nsys`）并在 Linux/WSL2 或本机抓包。',
    steps: [
      '点击「复制代码」，保存为 `bubble_demo.py`。',
      '先保持 `BUG_MODE = True`，在终端执行 `uv run python bubble_demo.py`（或带抓包：`nsys profile -o bad_timeline --trace=cuda,nvtx,osrt python bubble_demo.py`），记下总耗时。',
      '把第 4 行改为 `BUG_MODE = False` 保存再跑一次（可改输出名 `-o good_timeline`），对比两次总耗时并用本地 Nsight Systems GUI 打开两份 `.nsys-rep` 看气泡消失过程。',
    ],
    verifyTip: '`BUG_MODE=True` 因每步同步加 1 ms CPU 停顿至少耗时 50+ ms；改为 `False` 后 GPU 连续狂飙，总耗时通常骤降数倍至十余倍！',
  },

  'task:lab-5-triton-softmax': {
    envTag: 'Linux / WSL2 + NVIDIA GPU',
    envTone: 'warn',
    purpose:
      '完整可运行的 OpenAI Triton `Fused Softmax` 算子基准测试：自带 Warmup 与 `torch.cuda.Event` 精准计时，直接对比未融合 PyTorch 拆写版与单次读写 HBM 的 Triton 融合核的毫秒耗时、加速比及实测有效显存带宽（GB/s）。',
    requirements: '需 Linux 或 WSL2 + NVIDIA GPU + CUDA 版 `torch` + `triton`（原生 Windows 不支持官方 Triton）。',
    steps: [
      '在 Linux / WSL2 CUDA 环境中确认已装 `torch` 与 `triton`（`python -c "import triton; print(triton.__version__)"`）。',
      '点击「复制代码」，保存为 `triton_fused_softmax.py`。',
      '在终端执行 `python triton_fused_softmax.py`，观察终端打印的提速倍率与实测有效带宽（对照你显卡标称显存带宽算出 MBU）。',
    ],
    verifyTip: 'Triton 融合版通常比拆开写快 2x–4x，实测有效带宽常能打到该显卡标称显存带宽的 75%–88%。',
  },

  'task:lab-35-nano-vllm': {
    envTag: 'Linux / WSL2 + NVIDIA GPU',
    envTone: 'warn',
    purpose:
      '用于拆解推理引擎内核与标准压测的两条入口命令：① 克隆极简版 `nano-vllm` 源码精读调度器与块表管理；② 用官方 `vllm bench serve --ignore-eos` 屏蔽提前停止干扰，测出严格定长的对照吞吐成绩。',
    requirements: '第 1 条仅需 `git`（任意系统可拉代码阅读）；第 2 条需 Linux / WSL2 + NVIDIA GPU + 已启动 `vllm serve` 服务。',
    steps: [
      '在任意目录执行第 1 条 `git clone https://github.com/GeeeekExplorer/nano-vllm.git`，用 VS Code 打开对照 5.9 节精读 `Scheduler` 与 `BlockManager` 源码。',
      '跑第 2 条压测前，先在另一终端启动 `vllm serve Qwen/Qwen2.5-7B-Instruct`。',
      '在压测终端执行第 2 条命令，重点体会 `--ignore-eos` 如何保证所有请求严格生成相同长度，消除测试方差。',
    ],
    verifyTip: '阅读 `nano-vllm` 时建议重点看 `engine/scheduler.py` 与 `engine/block_manager.py`，几百行即可看懂 vLLM 核心调度逻辑。',
  },

  'task:lab-6-benchmark-portfolio': {
    envTag: 'Markdown 报告模板',
    envTone: 'neutral',
    purpose:
      '大厂级大模型推理性能评测报告标准模板（含环境快照、Roofline 纸面锚点、并发延迟/吞吐对照表、排障日志与优化结论），可直接用于技术博客、GitHub 作品集或团队上线评审。',
    requirements: '无需编程环境，任意 Markdown 编辑器（VS Code / Typora / Obsidian / Notion / GitHub）均可粘贴编辑。',
    steps: [
      '点击右上角「复制模板」，在你的项目仓库新建 `benchmark_report.md` 并粘贴保存。',
      '把 `[模型名]`、`[GPU 型号]` 及第 1 节软件版本替换为你实测环境的真实输出（可用 `nvidia-smi` 与 `python -c "import torch, vllm; ..."` 获取）。',
      '把 Lab 2 算出的理论极限与 Lab 1/3/4 的真实压测分位数据及 Nsight 截图填入第 2–4 节，提交 GitHub 即可成为高含金量作品集。',
    ],
    verifyTip: '面试官最看重第 2 节“纸面理论天花板”与第 3 节“实测值”的偏差归因（MBU 为什么只有 X%）。',
  },

  'task:lab-7-tma-triton-benchmark': {
    envTag: 'Linux / WSL2 + NVIDIA GPU',
    envTone: 'warn',
    purpose:
      '演示用 `@triton.autotune` 自动搜索不同 `BLOCK_N`、`num_warps` 与多级流水线 `num_stages`（2/3/4）的融合 RMSNorm 内核，并附上 Nsight Compute（`ncu --set roofline`）单核微架构体检命令。',
    requirements:
      '需 Linux 或 WSL2 + NVIDIA GPU + CUDA 版 `torch` + `triton`；跑 `ncu` 需安装 CUDA Toolkit 且宿主机放行 GPU 硬件计数器权限。本段为核函数定义，运行需追加调用代码。',
    steps: [
      '点击「复制代码」，在 Linux / WSL2 中保存为 `triton_autotune_rmsnorm.py`。',
      '在文件末尾追加 5 行驱动代码再保存：\n`if __name__ == "__main__": x = torch.randn(4096, 4096, device="cuda", dtype=torch.bfloat16); w = torch.ones(4096, device="cuda", dtype=torch.bfloat16); y = torch.empty_like(x); fused_rmsnorm_kernel[(x.shape[0],)](x, w, y, x.stride(0), x.shape[1], 1e-6); torch.cuda.synchronize(); print("Autotune OK:", y.shape)`',
      '先运行 `python triton_autotune_rmsnorm.py` 验证自动调优跑通；若有 `ncu` 权限，再运行底部注释的 `ncu --set roofline -o rmsnorm_prof python triton_autotune_rmsnorm.py`。',
    ],
    verifyTip: '用 Nsight Compute GUI 打开 `rmsnorm_prof.ncu-rep` 后，可直观看到 `Memory Throughput` 柱状图与 Roofline 落点。',
  },

  'task:lab-8-prefix-routing-sim': {
    envTag: '纯 Python · 零依赖',
    envTone: 'ok',
    purpose:
      '模拟 16 节点集群承载 200 个 Coding Agent 会话连续 40 轮对话，定量对比轮询（Round-Robin）与前缀感知路由（Prefix-Aware）的 KV 命中率与累计重算量，并注入第 20 轮 2 节点突发宕机验证“重算风暴”冲击。',
    requirements: 'Python 3.8+ 标准库（`hashlib`, `random`），无需 GPU 或集群，任意电脑 1 秒跑完。',
    steps: [
      '点击「复制代码」，保存为 `prefix_routing_sim.py`。',
      '在终端执行 `uv run python prefix_routing_sim.py`（或 `python prefix_routing_sim.py`）。',
      '尝试修改 `kill_nodes=2` 为 `4` 或把 `NUM_NODES` 改成 `8`，甚至改写哈希策略为一致性哈希环（Consistent Hashing），亲自验证如何把宕机引发的缓存雪崩压到最低。',
    ],
    verifyTip: 'Round-Robin 命中率极低、重算量高达数百 M Token；Prefix-Aware 命中率飙升至 ~97%，但取模哈希在 2 节点宕机后仍会触发明显重算抬升。',
  },

  // === 2. CHEATSHEET_CARDS (5 Cards) ===
  'cheat:gpu-health': {
    envTag: 'NVIDIA GPU 通用 CLI',
    envTone: 'accent',
    purpose:
      '实时监控 NVIDIA 显卡的功耗（pwr）、温度（temp）、算力占用（sm）与显存控制器活跃度（mem），压测或跑训练时第一时间判断卡是不是真在干活、有没有过热降频。',
    requirements: '任意已装 NVIDIA 驱动的系统（Windows / Linux / WSL2 均可跑第 1 行；第 2 行 `watch` 需 Linux / WSL2）。',
    steps: [
      '在压测或训练跑起来之后，新开一个终端窗口。',
      '直接执行第 1 行 `nvidia-smi dmon -s pucm -d 1`（Windows PowerShell 与 Linux 通用），每秒滚动输出 1 行体检数据。',
      '观察结束后按 `Ctrl+C` 停止；Linux 下也可用第 2 行 `watch -n 0.5 nvidia-smi` 查看完整进程显存占用表。',
    ],
    verifyTip: '如果 `sm` 长期接近 0% 而 `pwr` 只有几十瓦，说明发生了严重 CPU 瓶颈或数据加载/通信卡死。',
  },

  'cheat:vllm-oom': {
    envTag: 'vLLM 启动参数片段',
    envTone: 'warn',
    purpose:
      'vLLM 启动报 `CUDA Out of Memory` 时的三板斧救命参数：压缩最大上下文长度减少 KV 预留、把显存占用水位回调到 0.88 留安全余量，并启用 AWQ/FP8 量化砍半模型权重。',
    requirements: '需附加在 `vllm serve <模型名>` 命令之后运行（Linux / WSL2 + NVIDIA GPU + 已安装 `vllm`）。',
    steps: [
      '不要单独直接执行这 3 行！它们是追加到 `vllm serve` 后面的命令行参数。',
      '拼接完整命令，例如：`vllm serve Qwen/Qwen2.5-7B-Instruct-AWQ --max-model-len 8192 --gpu-memory-utilization 0.88 --quantization awq`。',
      '如果仍报 OOM，优先把 `--max-model-len` 继续降为 `4096`，或加 `--enforce-eager` 省去 CUDA Graph 预留显存。',
    ],
    verifyTip: '注意：`--quantization awq` 必须搭配本身已做 AWQ 量化的模型权重仓库（名字通常带 `-AWQ`）。',
  },

  'cheat:cuda-event-timing': {
    envTag: 'PyTorch + NVIDIA GPU',
    envTone: 'accent',
    purpose:
      'GPU 算子精准微秒级计时的 3 行铁律代码片段：用硬件 `torch.cuda.Event` 在 GPU Stream 上打点并显式同步，避免被 Python 异步发射欺骗而测出假 0.01 ms。',
    requirements: '需在已导入 `torch` 且存在 CUDA GPU 的 Python 脚本中使用（Windows / Linux 通用）。',
    steps: [
      '不要单独运行这 3 行，请将其嵌入到你的 PyTorch 测速脚本中，并把 `fn()` 替换为你要测的算子调用（如 `y = x @ w`）。',
      '在 `s.record()` 之前务必先循环执行 5–10 次 `fn()` 完成 Warmup 预热。',
      '将最后一行改为 `print(f"GPU 耗时: {s.elapsed_time(e):.3f} ms")` 即可打印真实 GPU 执行毫秒数。',
    ],
    verifyTip: '完整可直接运行的教科书级版本可参考 8.4 节 `cuda_event_benchmark.py`。',
  },

  'cheat:nsys-profile': {
    envTag: 'Linux / WSL2 + Nsight CLI',
    envTone: 'warn',
    purpose:
      '用 NVIDIA Nsight Systems（`nsys`）一键录制完整程序的 CPU 线程、CUDA Kernel、NVTX 区间与系统调用时间轴，导出 `out.nsys-rep` 专治“GPU 为什么有气泡、利用率为什么低”。',
    requirements: '需已安装 NVIDIA Nsight Systems CLI（`nsys`）及 NVIDIA GPU（推荐 Linux / WSL2，Windows 安装 Nsight 后也可在 PowerShell 执行）。',
    steps: [
      '先在终端执行 `nsys --version` 确认命令可用。',
      '把命令末尾的 `python run.py` 替换为你要分析的真实 Python 脚本及参数（例如 `python bubble_demo.py`）。',
      '执行完成后会在当前目录生成 `out.nsys-rep`，把它下载或直接用本机 Nsight Systems GUI 打开即可放大查看时间轴。',
    ],
    verifyTip: '若程序很长导致文件过大，建议改用 8.2 节的 `--capture-range=cudaProfilerApi` 只录稳态 2–3 步。',
  },

  'cheat:nccl-hang': {
    envTag: 'Linux 多卡分布式排障',
    envTone: 'd3',
    purpose:
      '多卡训练或张量并行（TP）推理卡死无响应（NCCL Hang/Timeout）时的必开诊断环境变量：强制打印 NCCL 选网/拓扑握手详情与 PyTorch 分布式通信栈追踪，定位哪张卡掉队。',
    requirements: '需 Linux 多卡 PyTorch 分布式环境（`torchrun` / `vllm serve --tensor-parallel-size N` 等）。',
    steps: [
      '在准备启动多卡任务的终端中先执行这两行 `export` 命令。',
      '在同一终端立刻启动你的分布式命令（如 `torchrun --nproc_per_node=8 train.py`），并将日志重定向保存（`2>&1 | tee nccl.log`）。',
      '卡死或报错后搜索日志中的 `NCCL INFO`（核对走的是 IB/NVLink 还是误落盘到慢速网口）与超时前最后一条集合通信调用。',
    ],
    verifyTip: '线上正常跑训推时记得关闭 `NCCL_DEBUG=INFO`，因为高频打印日志会轻微拖慢初始化与通信。',
  },

  // === 3. SOFTWARE_TOOL_CATEGORIES (10 Tool Cards) ===
  'tool:tool-linux': {
    envTag: 'Linux / WSL2 基础命令',
    envTone: 'ok',
    purpose:
      '远程云端 Linux 开发三大保命动作：用 `tmux` 开持久化后台会话防 SSH 断线杀掉训练任务，并用 `df -h && free -h && tail -f` 一秒体检磁盘、内存和实时日志。',
    requirements: 'Linux 服务器或 Windows WSL2 终端（若未装 `tmux`，执行 `sudo apt install -y tmux`）。',
    steps: [
      'SSH 连上云端 GPU 服务器后，先执行 `tmux new -s test` 进入防断线窗口再启动长耗时训练或模型下载。',
      '需要暂时离开电脑时，先按 `Ctrl+B` 松手再按 `D` 退回外层终端（任务继续在后台跑）；下次重连执行 `tmux attach -t test` 无缝恢复。',
      '磁盘爆满或程序挂掉时，执行第 3 行查看磁盘/内存余量，并把 `log.txt` 换成你的实际日志文件名实时滚屏。',
    ],
    verifyTip: '跑大模型下载或数小时微调前永远先开 `tmux`，这是避免“合上笔记本电脑任务全白跑”的第一准则。',
  },

  'tool:tool-netron-onnx': {
    envTag: '跨平台本地工具',
    envTone: 'ok',
    purpose:
      '端侧推理与模型结构可视化入门：用 Netron 网页拖拽查看 `.onnx` 计算图算子与张量形状，并用 `llama-cli`（llama.cpp）直接在本地 CPU/核显/消费级显卡上跑 GGUF 量化模型。',
    requirements: 'Netron 只需浏览器打开 `https://netron.app`；运行 `llama-cli` 需先下载/编译 `llama.cpp` 并准备一个 `.gguf` 权重文件（Windows / macOS / Linux 通用）。',
    steps: [
      '浏览器打开 `https://netron.app`，把导出的任意 `.onnx` 文件拖进窗口即可点击每个节点查看输入输出 Shape 与权重精度。',
      '从 GitHub Releases 下载对应系统的 `llama.cpp` 预编译包，并从 HuggingFace/魔搭下载一个 `*.gguf` 模型（如 `qwen2.5-7b-instruct-q4_k_m.gguf`）。',
      '将命令里的 `model.gguf` 替换为你的本地 GGUF 路径，在终端执行即可看到实时推理与末尾的 `eval time (tokens/s)` 统计。',
    ],
    verifyTip: '在 NVIDIA 显卡上运行 `llama-cli` 时加上 `-ngl 99` 参数，可把全部层卸载到 GPU 显存，速度立翻数倍。',
  },

  'tool:tool-smi-dcgm': {
    envTag: 'NVIDIA GPU 监控 CLI',
    envTone: 'accent',
    purpose:
      '三层递增的显卡硬件监控入口：单卡每秒体检（`nvidia-smi dmon`）、多卡/PCIe/NUMA 物理连线拓扑表（`topo -m`）以及数据中心级真实 SM/TensorCore/DRAM 硬件计数器（`dcgmi`）。',
    requirements: '前两行只要装了 NVIDIA 驱动即可运行（Windows / Linux / WSL2 通用）；第 3 行 `dcgmi` 需在数据中心卡 Linux 节点安装 NVIDIA DCGM。',
    steps: [
      '按需求逐行单独运行，不要一次全粘贴。',
      '日常盯指标跑第 1 行 `nvidia-smi dmon -s pucm`（`Ctrl+C` 退出）；排查多卡通信路径或 NUMA 绑定时跑第 2 行 `nvidia-smi topo -m`。',
      '在 A100/H100 集群上排查“GPU 占用 100% 但算力没吃满”时，运行第 3 行重点看 `1004 (TENSO)` 与 `1005 (DRAMA)` 数值。',
    ],
    verifyTip: '本机单卡笔记本直接运行前两条即可验证驱动状态与基础拓扑。',
  },

  'tool:tool-pyspy': {
    envTag: 'Linux / 跨平台 Python 剖析',
    envTone: 'warn',
    purpose:
      '零侵入、免重启抓取正在运行的 Python 服务（如 vLLM 调度层 / 数据预处理进程）的 CPU 热点排行与 SVG 火焰图，专查“GPU 闲着但 CPU 单核 100%”或 GIL 锁死。',
    requirements: '需安装 `py-spy`（`pip install py-spy`）；Linux 上附加到运行中进程通常需要 `sudo` 权限或设置 `ptrace_scope=0`。',
    steps: [
      '先安装工具：`pip install py-spy`（或 `uv pip install py-spy`）。',
      '通过 `ps aux | grep python`（Windows 用任务管理器看 PID）查出目标 Python 进程的 PID，替换命令中的 `<PID>`。',
      '跑第 1 行实时看终端 Top 热点函数；跑第 2 行约 10–15 秒后按 `Ctrl+C`，用浏览器打开生成的 `flame.svg` 找最宽的“平顶山”。',
    ],
    verifyTip: '如果火焰图里 `tokenizer` 或 `json.dumps` 占了大片宽度，说明 CPU 预处理拖垮了 GPU 吞吐。',
  },

  'tool:tool-profilers': {
    envTag: 'Linux / WSL2 + Nsight CLI',
    envTone: 'warn',
    purpose:
      'NVIDIA 官方双剑合璧性能抓包入口：先用 `nsys` 抓宏观系统时间轴找“空隙和最慢算子”，再用 `ncu` 对单个热点 Kernel 深入剖析 Roofline、L2 命中率与 Warp 停顿原因。',
    requirements: '需安装 NVIDIA CUDA Toolkit（自带 `nsys` 和 `ncu`）+ NVIDIA GPU；跑 `ncu` 需宿主机开放 GPU 硬件性能计数器权限。',
    steps: [
      '把两行命令中的 `run.py` 替换为你的最小复现脚本（建议迭代次数控制在 5–10 步内，避免抓包过慢）。',
      '先跑第 1 行生成宏观报告 `rep.nsys-rep`，用 Nsight Systems GUI 找出占用时间最长的具体 Kernel 名。',
      '再跑第 2 行（强烈建议参考 8.2 节加上 `--kernel-name` 和 `--launch-count 1`），用 Nsight Compute GUI 打开 `k_rep.ncu-rep` 做微架构诊断。',
    ],
    verifyTip: '切记工作流顺序：“先 `nsys` 看森林，再 `ncu` 看树木”，直接对整个模型裸跑 `ncu --set full` 会慢几百倍。',
  },

  'tool:tool-nccl': {
    envTag: 'Linux 多卡 / IB 集群验收',
    envTone: 'd3',
    purpose:
      '多卡集群上线前必跑的两大底层网络裸带宽验收基准：`all_reduce_perf` 测机内/跨机集合通信 BusBW，`ib_write_bw` 测 InfiniBand / RoCE 网卡单口物理带宽。',
    requirements: '第 1 行需多卡 Linux 节点并提前编译 `github.com/NVIDIA/nccl-tests`；第 2 行需配备 Mellanox/NVIDIA IB/RoCE 网卡的 Linux 节点及 `perftest` 工具包。',
    steps: [
      '单机多卡测速：进入编译好的 `nccl-tests` 目录，把 `-g 8` 改为你本机的实际 GPU 卡数后运行第 1 行，核对末尾 `avg busbw`。',
      '跨机测网卡：先用 `ibv_devinfo` 确认真实网卡设备名替换 `mlx5_0`，在服务端跑第 2 行，在客户端补上服务端 IP（`ib_write_bw -d mlx5_0 <SERVER_IP>`）。',
      '若实测带宽远低于理论值 80%，先查光模块降速、PCIe 拓扑或 PFC/ECN 流控，不要急着调模型代码。',
    ],
    verifyTip: '普通单卡个人电脑无需运行这两条，面试时能准确说出 `busbw` 含义和两款工具名即可加分。',
  },

  'tool:tool-serving-kv': {
    envTag: 'Linux / WSL2 + NVIDIA GPU',
    envTone: 'warn',
    purpose:
      '现代 LLM 推理服务部署与压测最小闭环：第 1 行用 `vllm serve` 拉起 OpenAI 兼容 API 服务，第 2 行用官方 `vllm bench serve` 发起 100 条 16 并发请求自动出性能体检单。',
    requirements: '需 Linux 或 WSL2 + NVIDIA GPU（跑 7B BF16 需 ≥24 GB 显存，8 GB 卡请改用 `Qwen/Qwen2.5-1.5B-Instruct` 或 AWQ 版本）+ `pip install vllm`。',
    steps: [
      '先配置国内加速镜像：`export HF_ENDPOINT=https://hf-mirror.com`（若直连慢）。',
      '在终端 A 执行第 1 行启动服务，等待加载权重并监听 8000 端口。',
      '新开终端 B 执行第 2 行（需补上 `--model Qwen/Qwen2.5-7B-Instruct` 参数与服务端一致），跑完直接读取 TTFT / TPOT / 吞吐结果。',
    ],
    verifyTip: '想做严格开环到达率压测时，把 `--max-concurrency 16` 替换为 `--request-rate <QPS>`（见 8.7 节）。',
  },

  'tool:tool-kernels-cpp': {
    envTag: 'Linux C++/CUDA 开发工具链',
    envTone: 'warn',
    purpose:
      '底层 C++ / CUDA 模拟器与高性能算子项目的标准构建与调试三连指令：生成构建目录 → 编译可执行文件 → 挂载 GDB 断点调试。',
    requirements: '需 Linux / WSL2（或已配置 MinGW/MSVC 的 Windows）安装 `cmake`、`g++` 与 `gdb`，且当前目录存在 `CMakeLists.txt` 工程。',
    steps: [
      '进入你的 C++ / SystemC / CUTLASS 项目根目录（确保该目录下有 `CMakeLists.txt`）。',
      '执行 `cmake -B build -DCMAKE_BUILD_TYPE=Debug && cmake --build build -j` 完成带调试符号的并行编译。',
      '将 `./sim` 替换为实际生成的可执行文件路径后启动 `gdb`，用 `run`、`bt`（看崩溃调用栈）定位段错误。',
    ],
    verifyTip: '第 1 行为注释提示：写 GPU 算子优先从 Python 层的 OpenAI Triton（见 4.2 / 5.7 节）入手，再深入 CUTLASS/C++。',
  },

  'tool:tool-arch-sim': {
    envTag: '架构建模指引（非直接命令）',
    envTone: 'neutral',
    purpose:
      '芯片架构师 DSE（设计空间探索）与周期级建模的两大工业级范式提示：用 Timeloop YAML 描述存储层次算映射能耗，用 SystemC 搭建事务级（TLM）性能模拟器。',
    requirements: '此卡片为学习入口注释，不是可直接执行的终端命令；零环境上手体验可直接运行 1.7 节的纯 Python 微缩 DSE 脚本 `mini_golden_dse.py`。',
    steps: [
      '先前往 1.7 节运行纯 Python 版 `mini_golden_dse.py`，10 秒建立 SRAM Tile / HBM 流量 / EDP 权衡直觉。',
      '进阶实践 Timeloop：在 Linux / WSL2 中拉取官方 Docker 镜像（`timeloopaccelergy/timeloop-accelergy-exercises`）跑官方 YAML 映射实验。',
      '进阶实践 SystemC：安装 `libsystemc-dev` 后用 CMake 编译最小 `SC_MODULE` 延迟建模程序。',
    ],
    verifyTip: '芯片架构面试中，能把 Timeloop 的 Mapping Space 与 Roofline 结合讲透非常亮眼。',
  },

  'tool:tool-viz-docs': {
    envTag: '复盘与作品集流程提示',
    envTone: 'neutral',
    purpose:
      '压测数据可视化与技术复盘发布工作流指引：将压测产出的 CSV/JSON 交给 Python（Matplotlib/Plotly）生成高清双轴对比图，并沉淀为公开文档站。',
    requirements: '任意系统安装 Python + `pandas` + `matplotlib`（`uv pip install pandas matplotlib`），搭配 GitHub / Vercel 即可。',
    steps: [
      '整理你在 Lab 1–5 测得的不同并发下 TTFT / TPOT / 吞吐数据，保存为 `bench_results.csv`。',
      '使用 Python Matplotlib 绘制“X 轴=并发数，左 Y 轴=吞吐量，右 Y 轴=TPOT 延迟（加 50 ms 红线）”的高清对比图。',
      '配合 Lab 6 的 Markdown 报告模板写成完整复盘文档，推送至 GitHub 仓库或个人博客站点。',
    ],
    verifyTip: '一张带 50 ms SLO 红线与理论 Roofline 锚点的双轴图，胜过千字纯文字描述。',
  },

  // === 4. OomCommandGenerator (3 Dynamic Commands) ===
  'oom:launch': {
    envTag: 'Linux / WSL2 + vLLM 启动命令',
    envTone: 'warn',
    purpose:
      '根据你在上方选择的「显卡型号 + 模型尺寸 + 量化精度 + 上下文上限」，自动计算防爆显存的安全参数并生成可直接执行的 `vllm serve` 服务启动命令。',
    requirements: '需 Linux 或 WSL2 + 与所选显存档位匹配的 NVIDIA GPU + 已安装 `vllm`（多卡 TP>1 时需对应数量 GPU）。',
    steps: [
      '先在上方 4 个下拉框选定你的目标显卡、模型、精度与上下文上限，确认提示条显示「显存充裕 / 偏紧」而非爆仓。',
      '点击「复制启动」，在 Linux / WSL2 终端粘贴执行（首次拉权重建议先执行 `export HF_ENDPOINT=https://hf-mirror.com`）。',
      '等待日志出现 `Application startup complete` 并监听 8000 端口后，再运行右侧第 2 条压测命令。',
    ],
    verifyTip: '若你选了 AWQ/FP8，请确保命令里的模型仓库名对应量化版本或显卡架构原生支持 FP8（Ada/Hopper 及以上）。',
  },

  'oom:bench': {
    envTag: 'Linux / WSL2 + vLLM 压测命令',
    envTone: 'warn',
    purpose:
      '针对左侧已启动的 vLLM 服务，一键发起标准化并发压测（`vllm bench serve`），自动汇总请求吞吐、总输出 Token/s 以及 TTFT / TPOT 的 P50/P95/P99 分位指标。',
    requirements: '需左侧第 1 条 `vllm serve` 已在 8000 端口成功启动，并在同一台机器（或网络可达节点）的另一个 Linux/WSL2 终端中运行。',
    steps: [
      '保持第 1 条启动服务的终端不关闭，另开一个新终端窗口。',
      '点击「复制压测」粘贴执行；建议第一次先临时把 `--num-prompts` 改为 `5` 跑一轮 Warmup，再跑完整正式轮次。',
      '压测结束后把输出中的 `TTFT`、`TPOT` 与 `Output token throughput` 填入 Lab 2 算账脚本或 Lab 6 评测报告模板。',
    ],
    verifyTip: '如果压测时发现 P99 飙高，可同步在第三个终端跑 `nvidia-smi dmon -s pucm -d 1` 观察是否显存队列打满。',
  },

  'oom:nsys': {
    envTag: 'Linux / WSL2 + Nsight CLI',
    envTone: 'warn',
    purpose:
      '为当前推理脚本或服务挂载 NVIDIA Nsight Systems（`nsys`）硬件时间轴抓包命令，捕捉 GPU CUDA Kernel、NVTX 区间与 CPU 线程调度，一键导出 `.nsys-rep` 查气泡。',
    requirements: '需 Linux / WSL2 + NVIDIA GPU + 已安装 `nsys` CLI（CUDA Toolkit 自带或独立安装 Nsight Systems）。',
    steps: [
      '先运行 `nsys --version` 确认命令行可用。',
      '点击「复制抓包」粘贴到终端，并将末尾目标脚本/启动命令对齐为你的实际测试入口（跑一小段请求后按 `Ctrl+C` 结束录制）。',
      '将当前目录生成的 `.nsys-rep` 文件下载到本机，用 Nsight Systems GUI 打开查看 GPU Stream 连续度与 CPU 发射延迟。',
    ],
    verifyTip: '抓包文件通常几十到几百 MB，抓完一轮压测后及时结束进程即可，不要长时间挂机录制。',
  },

  // === 5. Report Templates (Tab 2 Selector & Modal) ===
  'report:selector': {
    envTag: 'Markdown 模板 · 直接复用',
    envTone: 'neutral',
    purpose:
      '按当前选中的 Lab 编号提供对应结构的标准化实验复盘 Markdown 模板，帮你把环境配置、理论计算、实测表格与排障归因整理成专业工程报告。',
    requirements: '无需代码运行环境，任意 Markdown 编辑器（VS Code / Obsidian / Typora / Notion / GitHub）均可直接粘贴填写。',
    steps: [
      '先在上方点击切换你要提交的 Lab 编号（Lab 1 ~ Lab 8）。',
      '点击右上角「复制模板」，在本地笔记软件或 GitHub 仓库新建 `.md` 文件粘贴保存。',
      '逐项把模板中的占位数值与截图路径替换为你实测记录的真实数据即可归档或展示。',
    ],
    verifyTip: '坚持每做完一个 Lab 就填完对应报告模板，8 个实验跑完就是一份极硬核的 AI Systems 个人作品集。',
  },

  'report:modal': {
    envTag: 'Markdown 模板 · 直接复用',
    envTone: 'neutral',
    purpose:
      '大厂级 LLM 推理性能评测与排障完整 Markdown 模板，涵盖硬件软件环境快照、Roofline 理论上限、多并发分位对比表与排障结论五大模块。',
    requirements: '无需运行环境，复制到任意 Markdown 编辑器或 GitHub README 即可编辑使用。',
    steps: [
      '点击「再次复制模板」或底部「复制全文」将模板复制到剪贴板。',
      '在你的项目目录新建 `llm_benchmark_report.md` 粘贴保存。',
      '将方括号中的占位信息与表格数据替换为你的实测数据（建议附带一张 Nsight 时间轴截图）。',
    ],
    verifyTip: '所有性能数字务必注明 Warmup 轮次、输入输出长度与并发方式（闭环 vs 开环），保证报告可复现。',
  },
};
