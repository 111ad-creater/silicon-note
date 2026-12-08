// Catalog of all 12 Interactive Labs and lesson-to-lab mapping configurations

export const LAB_TABS = [
  {
    id: 'lab1',
    number: 'Lab 1',
    title: 'KV Cache 与显存带宽',
    shortTitle: 'KV 显存带宽',
    moduleTag: '模块 5 · 8',
    desc: '上下文、并发与 MHA/GQA/MLA 及 2026 Agentic KV I/O 墙对 80GB HBM 容量与带宽的冲击',
    linkedLessons: ['5.1', '5.3', '5.7', '5.8', '5.10', '8.1'],
  },
  {
    id: 'lab2',
    number: 'Lab 2',
    title: 'GPU Warp & TPU 脉动阵列',
    shortTitle: 'GPU/TPU 沙盒',
    moduleTag: '模块 1',
    desc: 'SIMT 分支发散罚站动画、2:4 稀疏加速与 TPU 脉动阵列泵血气泡',
    linkedLessons: ['1.2', '1.3', '1.4'],
  },
  {
    id: 'lab3',
    number: 'Lab 3',
    title: '低精度显微镜 & 离群值',
    shortTitle: '低精度/量化',
    moduleTag: '模块 3',
    desc: 'FP32/FP16/BF16/FP8 比特拆解、面积平方级缩放与 SmoothQuant 削平巨人',
    linkedLessons: ['3.1', '3.2', '3.3', '3.7', '9.7'],
  },
  {
    id: 'lab4',
    number: 'Lab 4',
    title: 'Roofline 屋顶线诊断仪',
    shortTitle: 'Roofline 图',
    moduleTag: '模块 2 · 3 · 5',
    desc: '双对数坐标心电图：看 Batch、精度、算子拆解与 Prefill/Decode 如何决定瓶颈归属',
    linkedLessons: ['2.1', '2.2', '3.4', '3.5', '3.6', '5.1'],
  },
  {
    id: 'lab5',
    number: 'Lab 5',
    title: 'vLLM 便利贴分页模拟器',
    shortTitle: 'vLLM 分页',
    moduleTag: '模块 5',
    desc: '左右分屏对比连续分配外部碎片 OOM 与 PagedAttention 离散便利贴',
    linkedLessons: ['5.2'],
  },
  {
    id: 'lab6',
    number: 'Lab 6',
    title: '训练显存与 ZeRO/重计算',
    shortTitle: '训练显存/ZeRO',
    moduleTag: '模块 6',
    desc: '解剖 16P 静态账单，亲手用 ZeRO-1/2/3 与重计算把显存压进 80GB H100',
    linkedLessons: ['6.1', '6.3', '6.4'],
  },
  {
    id: 'lab7',
    number: 'Lab 7',
    title: 'Nsight 时间轴抓气泡排障',
    shortTitle: 'Nsight 抓气泡',
    moduleTag: '模块 7 · 8',
    desc: '四大真实大厂性能故障病例：一键修复同步锁、CUDA Graph、Overlap 与跨机 TP',
    linkedLessons: ['1.8', '7.3', '7.4', '8.2', '8.3'],
  },
  {
    id: 'lab8',
    number: 'Lab 8',
    title: '自研 NPU 软件栈适配与竞品对标沙盒',
    shortTitle: 'NPU 软件栈对标',
    moduleTag: '模块 4 · 5',
    desc: '消除算子回退、图下沉、SRAM 双缓冲与 W4A16 量化，一步步追平并反超竞品 GPU',
    linkedLessons: ['4.6', '5.7'],
  },
  {
    id: 'lab9',
    number: 'Lab 9',
    title: 'GPU 架构建模 PPA 与 OS/DVFS 双模台',
    shortTitle: '架构建模/DVFS',
    moduleTag: '模块 1·2·4·8',
    desc: 'Mode A 探索 Golden Model PPA 与 3D 存储；Mode B 排障 Pinned/NUMA 搬运与 DVFS 热节流',
    linkedLessons: ['1.7', '2.5', '4.7', '8.6'],
  },
  {
    id: 'lab10',
    number: 'Lab 10',
    title: '10 芯片天梯 & 算力平权成本计算器',
    shortTitle: '芯片天梯/成本',
    moduleTag: '模块 3·5·8',
    desc: '全球 10 款主流 AI 芯片算力/带宽/价格排行，支持任意模型 config.json X 光解剖',
    linkedLessons: ['3.5', '5.8', '8.5'],
  },
  {
    id: 'lab11',
    number: 'Lab 11',
    title: '生产调度（Chunked Prefill/PD）与 6 步容量成本',
    shortTitle: '调度/6步算账',
    moduleTag: '模块 5 · 8',
    desc: '对比静态/连续/Chunked Prefill/P-D 分离 ITL 毛刺、投机采样加速与 6 步集群容量/单 Token 成本',
    linkedLessons: ['5.4', '5.5', '5.9', '5.11', '8.7', '9.8'],
  },
  {
    id: 'lab12',
    number: 'Lab 12',
    title: '全球芯片显存地图 & “加卡反而变慢”扩展仪',
    shortTitle: '显存地图/TP悬崖',
    moduleTag: '模块 2 · 7',
    desc: '双对数容量-带宽显存地图、全盘扫描等高线、2:4 稀疏陷阱与 NVLink vs 跨机 18× 悬崖诊断',
    linkedLessons: ['2.2', '7.3', '7.6'],
  },
];

const LAB_ALIAS_MAP = {
  '1': 'lab1',
  lab1: 'lab1',
  kv: 'lab1',
  '2': 'lab2',
  lab2: 'lab2',
  gpu_tpu: 'lab2',
  '3': 'lab3',
  lab3: 'lab3',
  precision: 'lab3',
  '4': 'lab4',
  lab4: 'lab4',
  roofline: 'lab4',
  '5': 'lab5',
  lab5: 'lab5',
  vllm: 'lab5',
  '6': 'lab6',
  lab6: 'lab6',
  train: 'lab6',
  '7': 'lab7',
  lab7: 'lab7',
  nsight: 'lab7',
  '8': 'lab8',
  lab8: 'lab8',
  npu: 'lab8',
  '9': 'lab9',
  lab9: 'lab9',
  arch: 'lab9',
  dvfs: 'lab9',
  '10': 'lab10',
  lab10: 'lab10',
  ladder: 'lab10',
  chips: 'lab10',
  '11': 'lab11',
  lab11: 'lab11',
  scheduler: 'lab11',
  capacity: 'lab11',
  chunked: 'lab11',
  '12': 'lab12',
  lab12: 'lab12',
  memmap: 'lab12',
  memorymap: 'lab12',
  cliff: 'lab12',
};

export function normalizeLabId(raw) {
  if (!raw) return 'lab1';
  const key = String(raw).trim().toLowerCase();
  return LAB_ALIAS_MAP[key] || 'lab1';
}

export function parseInitialRouteFromUrl() {
  if (typeof window === 'undefined') {
    return { page: 'home', activeLab: 'lab1', preset: null, lessonId: null };
  }
  try {
    const params = new URLSearchParams(window.location.search);
    const pageParam = params.get('page');
    const rawLab = params.get('activeLab') || params.get('lab');
    const lessonId = params.get('lesson');

    const preset = {};
    for (const [k, v] of params.entries()) {
      if (k !== 'page' && k !== 'activeLab' && k !== 'lab' && k !== 'lesson') {
        if (v === 'true') preset[k] = true;
        else if (v === 'false') preset[k] = false;
        else if (v !== '' && !Number.isNaN(Number(v))) preset[k] = Number(v);
        else preset[k] = v;
      }
    }

    const hasPreset = Object.keys(preset).length > 0;
    const activeLab = rawLab ? normalizeLabId(rawLab) : 'lab1';
    const page =
      pageParam || (rawLab ? 'lab' : lessonId ? 'docs' : 'home');

    return {
      page,
      activeLab,
      preset: hasPreset ? preset : null,
      lessonId,
    };
  } catch {
    return { page: 'home', activeLab: 'lab1', preset: null, lessonId: null };
  }
}

export function syncLabUrl(page, activeLab, preset) {
  if (typeof window === 'undefined') return;
  try {
    if (page !== 'lab') {
      if (window.location.search) {
        window.history.replaceState(null, '', window.location.pathname);
      }
      return;
    }
    const params = new URLSearchParams();
    params.set('page', 'lab');
    params.set('activeLab', normalizeLabId(activeLab));
    if (preset && typeof preset === 'object') {
      Object.entries(preset).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') {
          params.set(k, String(v));
        }
      });
    }
    const nextSearch = `?${params.toString()}`;
    if (window.location.search !== nextSearch) {
      window.history.replaceState(null, '', `${window.location.pathname}${nextSearch}`);
    }
  } catch {
    // ignore history errors
  }
}

// 18 mapping entries covering the mapped curriculum lessons (including 2.1/2.2, 3.1/3.2, 8.2/8.3 pairs)
export const LESSON_LAB_WIDGETS = {
  '1.2': {
    lessonId: '1.2',
    labId: 'lab2',
    labLabel: 'Lab 2 · GPU/TPU 沙盒',
    title: '体验 SIMT 分支发散“一半线程罚站”',
    desc: '一键切换 Warp 内 32 个线程的 if-else 分支比例，观察为什么分支一分叉，有效算力利用率瞬间腰斩至 50%。',
    widgetType: 'gpu_divergence',
    defaultPreset: { mode: 'gpu_warp', divergence: 50 },
  },
  '1.3': {
    lessonId: '1.3',
    labId: 'lab2',
    labLabel: 'Lab 2 · GPU/TPU 沙盒',
    title: '触发 2:4 结构化稀疏跳过 50% 零值',
    desc: '亲手点开 Tensor Core 的 2:4 稀疏硬件引擎，看矩阵块如何丢掉一半零值，让等效算力瞬间翻倍到 2.0x。',
    widgetType: 'gpu_sparsity',
    defaultPreset: { mode: 'gpu_warp', sparsity: true },
  },
  '1.4': {
    lessonId: '1.4',
    labId: 'lab2',
    labLabel: 'Lab 2 · GPU/TPU 沙盒',
    title: '切换 Batch=1 vs Batch=8 看脉动网格填满率',
    desc: '直观对比 TPU 4×4 脉动阵列在单兵（Batch=1）与满载流水线（Batch=8）下的时钟拍数与平均利用率差异。',
    widgetType: 'tpu_batch',
    defaultPreset: { mode: 'tpu_systolic', batch: 1 },
  },
  '2.1': {
    lessonId: '2.1',
    labId: 'lab4',
    labLabel: 'Lab 4 · Roofline 诊断仪',
    title: '对比 GDDR vs HBM3e 对 Roofline 斜坡的抬升',
    desc: '片外带宽越宽，Roofline 屋顶线左侧斜坡抬得越高！切换显存规格，看搬运墙对单字生成速度的决定性影响。',
    widgetType: 'mem_roofline',
    defaultPreset: { chip: 'H100', stage: 'decode' },
  },
  '2.2': {
    lessonId: '2.2',
    labId: 'lab4',
    labLabel: 'Lab 4 · Roofline 诊断仪',
    title: '切换 GDDR vs HBM3e 对比斜坡抬升幅度',
    desc: '直观对比消费级 GDDR6X (1.0 TB/s)、H100 HBM3 (3.35 TB/s) 与 B200 HBM3e (8.0 TB/s) 的带宽斜坡抬升与吐字极限。',
    widgetType: 'mem_roofline',
    defaultPreset: { chip: 'H100', stage: 'decode' },
  },
  '3.1': {
    lessonId: '3.1',
    labId: 'lab3',
    labLabel: 'Lab 3 · 低精度显微镜',
    title: '拆解 FP32 / FP16 / BF16 / FP8 比特条与芯片面积',
    desc: '点击切换不同浮点格式，观察尾数位宽如何按平方规律把乘法器硅片面积从 100% 缩小到 9.3%。',
    widgetType: 'bit_microscope',
    defaultPreset: { format: 'BF16', compare: 'FP16' },
  },
  '3.2': {
    lessonId: '3.2',
    labId: 'lab3',
    labLabel: 'Lab 3 · 低精度显微镜',
    title: '一键对比 FP32 / FP16 / BF16 / FP8 比特条与乘法器面积',
    desc: '亲眼对比 BF16（8位指数保范围）与 FP16（10位尾数保精度），理解低精度算力暴涨的物理电路根源。',
    widgetType: 'bit_microscope',
    defaultPreset: { format: 'BF16', compare: 'FP16' },
  },
  '3.3': {
    lessonId: '3.3',
    labId: 'lab3',
    labLabel: 'Lab 3 · 低精度显微镜',
    title: '点击「开启 SmoothQuant」削平 10 米巨人离群值',
    desc: '看看 1 个 10x 的离群值如何把正常激活值全挤成 0，再一键开启 ÷√K 平滑迁移拯救量化误差。',
    widgetType: 'smoothquant',
    defaultPreset: { tab: 'outlier', smoothquant: true },
  },
  '3.4': {
    lessonId: '3.4',
    labId: 'lab4',
    labLabel: 'Lab 4 · Roofline 诊断仪',
    title: '拖动 Batch 滑块看红点从斜坡爬上屋顶',
    desc: '以 H100（脊点 295 FLOPs/B）为例，拖动 Batch Size 感受任务如何从 Memory-Bound 一步步爬过拐点。',
    widgetType: 'roofline_batch',
    defaultPreset: { chip: 'H100', batch: 1, stage: 'decode' },
  },
  '3.5': {
    lessonId: '3.5',
    labId: 'lab4',
    labLabel: 'Lab 4 · Roofline 诊断仪',
    title: '一键载入 Llama-3 70B (BF16 / INT4) 算极限吐字',
    desc: '用 H100 3.35 TB/s 带宽做纸面算账：直观对比 70B 模型在 BF16 (140GB) 与 INT4 (35GB) 下的 Batch=1 理论极限。',
    widgetType: 'paper_math_70b',
    defaultPreset: { model: '70B', precision: 'INT4', chip: 'H100', stage: 'decode', batch: 1 },
  },
  '5.1': {
    lessonId: '5.1',
    labId: 'lab4',
    labLabel: 'Lab 4 · Roofline 诊断仪',
    title: '一键切换「读题 Prefill」vs「写字 Decode」看红点跳跃',
    desc: '亲眼看同一个模型在 Prefill（稳居算力平顶）与 Decode（跌落带宽斜坡）之间跨越数千倍算术强度的剧烈跳跃。',
    widgetType: 'prefill_decode',
    defaultPreset: { chip: 'H100', stage: 'prefill', batch: 1 },
  },
  '5.2': {
    lessonId: '5.2',
    labId: 'lab5',
    labLabel: 'Lab 5 · vLLM 分页动画',
    title: '体验「+新请求」：传统碎片 OOM vs vLLM 便利贴',
    desc: '模拟高并发请求进出显存池，看左侧连续分配如何因外部碎片拒接请求，而右侧便利贴严丝合缝。',
    widgetType: 'vllm_mini',
    defaultPreset: { mode: 'compare', autoDemo: true },
  },
  '5.3': {
    lessonId: '5.3',
    labId: 'lab1',
    labLabel: 'Lab 1 · KV 显存带宽模拟',
    title: '一键对比 MHA → GQA → MLA 在 64K 长度下的显存骤降',
    desc: '同样 64K 超长上下文，看看 DeepSeek MLA 如何把狂吃数百 GB 的 KV Cache 压缩 14 倍塞进单卡。',
    widgetType: 'kv_attn_64k',
    defaultPreset: { ctx: 64, attn: 'mla' },
  },
  '6.1': {
    lessonId: '6.1',
    labId: 'lab6',
    labLabel: 'Lab 6 · 训练显存沙盒',
    title: '切换 7B / 70B 看优化器如何吃掉 75% 静态显存',
    desc: '直观拆解 AdamW 混合精度训练的 16P 公式：权重 2P、梯度 2P、优化器状态独占 12P！',
    widgetType: 'train_16p',
    defaultPreset: { model: '7B', gpus: 1, zero: 'ddp' },
  },
  '6.3': {
    lessonId: '6.3',
    labId: 'lab6',
    labLabel: 'Lab 6 · 训练显存沙盒',
    title: '一键勾选「选择性重计算」看激活值柱子暴降 60%',
    desc: '用仅 5% 的额外计算时间换取 60% 的激活值显存空间，亲手验证时间换空间的超高性价比。',
    widgetType: 'train_recompute',
    defaultPreset: { model: '7B', ckpt: 'selective', gpus: 1, zero: 'ddp' },
  },
  '6.4': {
    lessonId: '6.4',
    labId: 'lab6',
    labLabel: 'Lab 6 · 训练显存沙盒',
    title: '依次点击 ZeRO-1 → 2 → 3 看单卡显存从 OOM 变绿',
    desc: '以 13B 模型在 8 张 80GB H100 上训练为例，逐级开启切分魔法，观察单卡显存一步步跌破 80GB 红线。',
    widgetType: 'train_zero',
    defaultPreset: { model: '13B', gpus: 8, zero: 'zero2' },
  },
  '7.3': {
    lessonId: '7.3',
    labId: 'lab7',
    labLabel: 'Lab 7 · Nsight 抓气泡',
    title: '切换「跨机 TP」vs「机内 NVLink TP」看通信条暴涨',
    desc: '把需要高频 AllReduce 的张量并行误放到跨机网卡（100 GB/s）上，通信条瞬间膨胀 9 倍拖垮整张卡！',
    widgetType: 'nsight_tp',
    defaultPreset: { scene: 'cross_node_tp' },
  },
  '7.4': {
    lessonId: '7.4',
    labId: 'lab7',
    labLabel: 'Lab 7 · Nsight 抓气泡',
    title: '一键开启「Overlap 重叠」看通信时间彻底消失',
    desc: '把 Track 3 的 40ms NCCL 通信条并行塞进 Track 2 的 100ms 计算条下方，让单步耗时从 140ms 骤降至 100ms。',
    widgetType: 'nsight_overlap',
    defaultPreset: { scene: 'no_overlap' },
  },
  '8.1': {
    lessonId: '8.1',
    labId: 'lab1',
    labLabel: 'Lab 1 · KV 显存带宽模拟',
    title: '拖动并发数观察 TPOT 突破 50ms 流畅阅读红线',
    desc: '体验延迟与吞吐的跷跷板：Batch 拉大时系统总吞吐飙升，但单字生成耗时一旦超过 50ms，用户就会感到明显卡顿。',
    widgetType: 'slo_tpot',
    defaultPreset: { batch: 32, ctx: 8 },
  },
  '8.2': {
    lessonId: '8.2',
    labId: 'lab7',
    labLabel: 'Lab 7 · Nsight 抓气泡',
    title: '一键修复「隐式同步锁 / 未开 CUDA Graph」消除气泡',
    desc: '把排查逻辑搬进 Nsight 时间轴：看看删掉 `.item()` 同步锁或开启 CUDA Graph 后，GPU 气泡如何瞬间闭合。',
    widgetType: 'nsight_debug',
    defaultPreset: { scene: 'cuda_graph' },
  },
  '8.3': {
    lessonId: '8.3',
    labId: 'lab7',
    labLabel: 'Lab 7 · Nsight 抓气泡',
    title: '一键修复「隐式同步锁 / 未开 CUDA Graph」消除气泡',
    desc: '实战抓犯人：开启 CUDA Graph 将 20 根零碎小 Kernel 合并为紧凑长条，CPU 发射耗时直接暴降 85%。',
    widgetType: 'nsight_debug',
    defaultPreset: { scene: 'cuda_graph' },
  },
  '1.7': {
    lessonId: '1.7',
    labId: 'lab9',
    labLabel: 'Lab 9 · GPU 架构建模双模台 (Mode A)',
    title: '运行轻量 Golden Model 观察算子热路径与 PPA 权衡',
    desc: '拖动「Tensor Core 算力」「片上 SRAM 容量」「HBM 带宽」，实时查看 Decode 瓶颈漂移与芯片面积/功耗变化。',
    widgetType: 'gpu_golden_model',
    defaultPreset: { mode: 'arch', subPreset: 'gpu_golden_model' },
  },
  '2.5': {
    lessonId: '2.5',
    labId: 'lab9',
    labLabel: 'Lab 9 · 3D 存储对比预设 (Mode A)',
    title: '对比 2.5D HBM vs 3D 垂直堆叠 vs 存算一体 CIM',
    desc: '一键对比三种存储路线的数据搬运能耗占比、端到端带宽与夹心层局部热点风险。',
    widgetType: 'storage_3d_cim',
    defaultPreset: { mode: 'arch', subPreset: 'storage_3d_cim' },
  },
  '3.6': {
    lessonId: '3.6',
    labId: 'lab4',
    labLabel: 'Lab 4 · Roofline 算子拆解模式',
    title: '查看 GEMM / FlashAttention / RMSNorm / SiLU 独立落点',
    desc: '切换观察四大算子在 H100 Roofline 上的真实落点，一眼看懂为什么算子融合能把红点向右推进。',
    widgetType: 'op_breakdown',
    defaultPreset: { chip: 'H100', stage: 'prefill', opBreakdown: true },
  },
  '4.6': {
    lessonId: '4.6',
    labId: 'lab8',
    labLabel: 'Lab 8 · 自研 NPU 适配与竞品对标',
    title: '四级调优让自研 NPU 从 1/4 速度追平并反超能效比',
    desc: '依次开启消除 CPU 回退、图下沉、SRAM 双缓冲与 W4A16 量化，实时观测流水线绿灯与竞品柱状对比。',
    widgetType: 'npu_vs_gpu',
    defaultPreset: { fixFallback: false, graphCapture: false, doubleBuffer: false, quantW4: false },
  },
  '4.7': {
    lessonId: '4.7',
    labId: 'lab9',
    labLabel: 'Lab 9 · OS 搬运通道排障 (Mode B)',
    title: '开关 Pinned Memory 锁页内存与 NUMA 就近绑核',
    desc: '观察主机到显卡的数据管道从跨插槽红色绕路变成绿色直达、GPU 饥饿气泡瞬间闭合。',
    widgetType: 'os_dma_numa',
    defaultPreset: { mode: 'os_dvfs', subPreset: 'os_dma_numa', pinned: true, numa: true },
  },
  '5.7': {
    lessonId: '5.7',
    labId: 'lab1',
    labLabel: 'Lab 1 · 高并发 Goodput 拐点预设',
    title: '拉高并发观察总吞吐攀升与 50ms SLO 帕累托拐点',
    desc: '逐步拉高并发用户数（1 → 8 → 32 → 64），定位总吞吐飙升但单用户 TPOT 即将撞破 50ms 红线的甜点区。',
    widgetType: 'goodput_sweep',
    defaultPreset: { ctx: 8, batch: 32, bw: 2000, attn: 'gqa' },
  },
  '5.8': {
    lessonId: '5.8',
    labId: 'lab1',
    labLabel: 'Lab 1 · 2026 Agentic KV I/O 墙预设',
    title: '对比 100K 多轮 Agent 历史前缀全塞显存 vs 池化卸载',
    desc: '一键开启「FP8 KV + 异步预取」，看外部 Storage I/O 墙耗时从 70% 骤降、TTFT 大幅回落。',
    widgetType: 'agentic_kv_io',
    defaultPreset: { ctx: 100, batch: 8, bw: 2400, attn: 'gqa', agentic: true },
  },
  '8.6': {
    lessonId: '8.6',
    labId: 'lab9',
    labLabel: 'Lab 9 · 硅后 DVFS 热节流排障 (Mode B)',
    title: '调节供电电压 V 与频率 f 观察 85℃ 热节流降频',
    desc: '实时计算 P = αCV²f 动态功耗与结温，体验结温破 85℃ 触发 Thermal Throttling 降频保命。',
    widgetType: 'dvfs_thermal',
    defaultPreset: { mode: 'os_dvfs', subPreset: 'dvfs_thermal', voltage: 1.05, freq: 1.9 },
  },
  '5.4': {
    lessonId: '5.4',
    labId: 'lab11',
    labLabel: 'Lab 11 · 调度与投机采样',
    title: '调节接收率 α 与草稿步长 γ，验证投机采样盈亏拐点',
    desc: '看看为什么 α=0.80 时 1 次验证能白嫖 2.3× 速度，而 α 掉到 0.40 强开 γ=8 反而比原生 Decode 更慢。',
    widgetType: 'spec_decode_mini',
    defaultPreset: { mode: 'scheduler', schedPolicy: 'chunked', specDecode: true, specAlpha: 0.8, specGamma: 4 },
  },
  '5.5': {
    lessonId: '5.5',
    labId: 'lab11',
    labLabel: 'Lab 11 · Chunked vs PD 分离',
    title: '对比同卡 Chunked Prefill 与物理 P/D 分离的边界税',
    desc: '切换以太网 (12.5 GB/s) 与 IB RDMA (50 GB/s)，观察跨机传 KV 的边界税何时超过收益。',
    widgetType: 'pd_chunked_mini',
    defaultPreset: { mode: 'scheduler', schedPolicy: 'disagg', pdLinkBwGBs: 50 },
  },
  '5.9': {
    lessonId: '5.9',
    labId: 'lab11',
    labLabel: 'Lab 11 · 调度与 6 步容量算账',
    title: '一键开关 Chunked Prefill 削平 220ms 突发长文本卡顿',
    desc: '拖动单步 Token Budget（512 → 4096），亲眼看 8K 长请求不再卡死正在吐字的 16 个 Decode 用户。',
    widgetType: 'capacity_6step_mini',
    defaultPreset: { mode: 'scheduler', schedPolicy: 'chunked', tokenBudget: 2048 },
  },
  '7.6': {
    lessonId: '7.6',
    labId: 'lab12',
    labLabel: 'Lab 12 · 显存地图与 TP 悬崖',
    title: '拉大 TP 从 8 跨到 16，目睹 18× 跨机悬崖让加卡反而变慢',
    desc: '对比传统 8 卡 HGX 节点与 GB200 NVL72 超节点在 TP=16 下的 AllReduce 通信占比剧变。',
    widgetType: 'memory_map_mini',
    defaultPreset: { mode: 'tp_cliff', tpModel: '70B', tpSize: 16, interconnect: 'hgx_nvlink' },
  },
  '8.7': {
    lessonId: '8.7',
    labId: 'lab11',
    labLabel: 'Lab 11 · 6 步容量与成本算账',
    title: '切换前缀缓存命中率（20% → 90%），看每百万 Token 成本断崖',
    desc: '体验生产级 6 层效率漏斗：高命中率叠加合理 68% 实效估算，一键算出集群真实卡数与 $/1M Token。',
    widgetType: 'open_loop_oom_mini',
    defaultPreset: { mode: 'capacity', modelId: 'llama3-8b', gpuId: 'h100', precision: 'BF16', prefixHitPct: 85 },
  },
  '9.1': {
    lessonId: '9.1',
    labId: 'lab4',
    labLabel: 'Lab 4 · Roofline 算子拆解模式',
    title: '观察 GEMM / Attention / Norm 算子落点与 TMA 隐藏边界',
    desc: '对比不同核心算子在 H100 Roofline 上的算术强度，直观感受为何最核心的 5% 热点才需要下潜 TMA + Warp 特化。',
    widgetType: 'op_breakdown',
    defaultPreset: { chip: 'H100', stage: 'prefill', opBreakdown: true },
  },
  '9.2': {
    lessonId: '9.2',
    labId: 'lab1',
    labLabel: 'Lab 1 · KV 显存与 MLA 压缩',
    title: '亲手对比 MHA → GQA → DeepSeek MLA 在 64K 下的带宽与容量剧变',
    desc: '切换 MLA 潜向量模式，印证 FlashMLA 权重吸收为何能同时砍掉 90%+ KV 显存并把 Decode 算术强度拉升至 ~242 FLOPs/B。',
    widgetType: 'kv_attn_64k',
    defaultPreset: { ctx: 64, attn: 'mla' },
  },
  '9.3': {
    lessonId: '9.3',
    labId: 'lab11',
    labLabel: 'Lab 11 · PD 分离与跨机 KV 边界税',
    title: '切换跨机网卡带宽（12.5 vs 50 GB/s）验证 KV 池拉取盈亏拐点',
    desc: '亲自测试分布式 KV 池与 PD 分离在不同 RDMA 带宽下的传输边界税，判断何时拉取完胜本地重算。',
    widgetType: 'pd_chunked_mini',
    defaultPreset: { mode: 'scheduler', schedPolicy: 'disagg', pdLinkBwGBs: 50 },
  },
  '9.4': {
    lessonId: '9.4',
    labId: 'lab1',
    labLabel: 'Lab 1 · 100K Agentic KV I/O 墙',
    title: '开启 FP8 KV + 异步预取，击穿 100:1 倒挂 Agent 的存储 I/O 墙',
    desc: '模拟多轮 Coding Agent 20 秒工具暂停后从外部 DRAM/SSD 池回迁 100K 历史前缀，直观对比优化前后的 TTFT 跌幅。',
    widgetType: 'agentic_kv_io',
    defaultPreset: { ctx: 100, batch: 8, bw: 2400, attn: 'gqa', agentic: true },
  },
  '9.5': {
    lessonId: '9.5',
    labId: 'lab12',
    labLabel: 'Lab 12 · 全球芯片显存地图与选卡',
    title: '在显存地图上同框对比端侧 M3 Ultra、消费卡与云端 NVL72',
    desc: '直观看清统一内存（512GB / 0.82 TB/s）与数据中心 HBM 机柜的物理定位差异及扩展悬崖。',
    widgetType: 'memory_map_mini',
    defaultPreset: { mode: 'tp_cliff', tpModel: '70B', tpSize: 8, interconnect: 'hgx_nvlink' },
  },
  '9.6': {
    lessonId: '9.6',
    labId: 'lab11',
    labLabel: 'Lab 11 · 6 层效率漏斗与成本算账',
    title: '调节前缀缓存命中率与实效占比，体验 16 篇论文叠加出的成本奇迹',
    desc: '把前缀缓存、量化、Chunked Prefill 与 Goodput 收益放进同一张算账面板，亲眼见证单百万 Token 成本断崖式下降。',
    widgetType: 'open_loop_oom_mini',
    defaultPreset: { mode: 'capacity', modelId: 'llama3-8b', gpuId: 'h100', precision: 'BF16', prefixHitPct: 90 },
  },
  '1.8': {
    lessonId: '1.8',
    labId: 'lab7',
    labLabel: 'Lab 7 · Nsight 抓气泡',
    title: '一键开启 CUDA Graph，消灭 350 个零碎算子的 CPU 发射气泡',
    desc: '对比 Eager 逐算子发射与 CUDA Graph 静态图重放的时间轴，直观看清为何小 Batch Decode 能立刻提速 25%~40%。',
    widgetType: 'nsight_debug',
    defaultPreset: { scene: 'cuda_graph' },
  },
  '3.7': {
    lessonId: '3.7',
    labId: 'lab3',
    labLabel: 'Lab 3 · 低精度与量化显微镜',
    title: '一键削平激活离群值，验证 W8A8 / W4A16 精度恢复边界',
    desc: '亲眼对比未处理离群值时的量化崩盘与开启 SmoothQuant 后的误差回落，理解生产量化决策树底层依据。',
    widgetType: 'smoothquant',
    defaultPreset: { tab: 'outlier', smoothquant: true },
  },
  '5.10': {
    lessonId: '5.10',
    labId: 'lab1',
    labLabel: 'Lab 1 · KV 带宽与 Goodput 膝点',
    title: '拖动并发 Batch 滑块，亲手找出 50ms SLO 下的 Goodput 延迟膝点',
    desc: '观察系统总吞吐一路飙升的同时单步 ITL 何时击穿 50 ms 红线，建立“公交车 vs 出租车”的批处理跷跷板直觉。',
    widgetType: 'goodput_sweep',
    defaultPreset: { ctx: 8, batch: 32, bw: 2000, attn: 'gqa' },
  },
  '5.11': {
    lessonId: '5.11',
    labId: 'lab11',
    labLabel: 'Lab 11 · 调度与 6 步容量算账',
    title: '调节 Token Budget 与多副本前缀命中率，测算集群排队与容量水位',
    desc: '直观验证开启 Chunked Prefill 与前缀感知路由后，长短请求混跑的排队毛刺与集群所需副本数如何骤降。',
    widgetType: 'capacity_6step_mini',
    defaultPreset: { mode: 'scheduler', schedPolicy: 'chunked', tokenBudget: 2048 },
  },
  '9.7': {
    lessonId: '9.7',
    labId: 'lab3',
    labLabel: 'Lab 3 · 浮点比特显微镜',
    title: '并排对比 FP8 与 BF16 尾数位宽，看懂浮点舍入与累加器截断根源',
    desc: '直观观察指数位与尾数位切分如何影响动态范围和最低位舍入误差，理解浮点非结合律与 KL 回归门禁的物理必然性。',
    widgetType: 'bit_microscope',
    defaultPreset: { format: 'FP8', compare: 'BF16' },
  },
  '9.8': {
    lessonId: '9.8',
    labId: 'lab11',
    labLabel: 'Lab 11 · 6 步容量与单 Token 经济账',
    title: '切换前缀命中率与全天利用率，推演 70B 万级并发舰队月度成本',
    desc: '在 6 层效率漏斗沙盒里模拟 70B FP8 集群容量与混部填谷效应，看单百万 Token 裸成本如何随利用率断崖式下降。',
    widgetType: 'open_loop_oom_mini',
    defaultPreset: { mode: 'capacity', modelId: 'llama3-70b', gpuId: 'h100', precision: 'FP8', prefixHitPct: 85 },
  },
};
