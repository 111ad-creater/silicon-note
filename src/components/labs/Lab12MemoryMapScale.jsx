import React, { useState, useEffect, useMemo } from 'react';
import {
  Network,
  Cpu,
  Sliders,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Eye,
  TrendingUp,
  Scale,
  Zap,
} from 'lucide-react';
import Lab12BoardSvg from './boards/Lab12BoardSvg';

const MEMORY_MAP_CHIPS = [
  { id: 'groq-lpu', name: 'Groq LPU', cls: 'sram', vramGB: 0.23, bwTBs: 80, denseTf: 188, sparseTf: 188, tdpW: 285, note: '纯片上 SRAM · 单人延迟无敌但容量极小' },
  { id: 'cerebras-wse3', name: 'Cerebras WSE-3', cls: 'sram', vramGB: 44, bwTBs: 21000, denseTf: 62500, sparseTf: 125000, tdpW: 23000, note: '晶圆级芯片 · 44GB SRAM 与 21PB/s 惊人带宽' },
  { id: 'a100', name: 'NVIDIA A100', cls: 'hbm', vramGB: 80, bwTBs: 2.0, denseTf: 312, sparseTf: 624, tdpW: 400, note: 'HBM2e 一代经典主力卡' },
  { id: 'h100', name: 'NVIDIA H100', cls: 'hbm', vramGB: 80, bwTBs: 3.35, denseTf: 989, sparseTf: 1979, tdpW: 700, note: '数据中心黄金基准 · 宣传 1979TF 实为 2:4 稀疏' },
  { id: 'h200', name: 'NVIDIA H200', cls: 'hbm', vramGB: 141, bwTBs: 4.8, denseTf: 989, sparseTf: 1979, tdpW: 700, note: 'HBM3e 扩容提速 · 70B FP8 单卡神器' },
  { id: 'b200', name: 'NVIDIA B200', cls: 'hbm', vramGB: 192, bwTBs: 8.0, denseTf: 2250, sparseTf: 4500, tdpW: 1000, note: 'Blackwell 双芯粒 + 8 TB/s HBM3e + 原生 FP4' },
  { id: 'b300', name: 'NVIDIA B300', cls: 'hbm', vramGB: 288, bwTBs: 8.0, denseTf: 2500, sparseTf: 5000, tdpW: 1200, note: '288GB 超大显存面向长上下文与超大 MoE' },
  { id: 'rubin', name: 'NVIDIA Rubin', cls: 'hbm', vramGB: 288, bwTBs: 22.0, denseTf: 5000, sparseTf: 10000, tdpW: 1400, note: '下一代 HBM4 · 全盘扫描压至 13.1ms' },
  { id: 'mi300x', name: 'AMD MI300X', cls: 'hbm', vramGB: 192, bwTBs: 5.3, denseTf: 1307, sparseTf: 2614, tdpW: 750, note: '192GB HBM3 大显存省卡数代表' },
  { id: 'mi355x', name: 'AMD MI355X', cls: 'hbm', vramGB: 288, bwTBs: 8.0, denseTf: 2500, sparseTf: 5000, tdpW: 1000, note: 'CDNA4 288GB HBM3e + 原生 FP4' },
  { id: 'tpu-v6e', name: 'Google TPU v6e', cls: 'hbm', vramGB: 32, bwTBs: 1.6, denseTf: 918, sparseTf: 918, tdpW: 250, note: '脉动阵列能效比怪兽 · 高脊点适合大 Batch' },
  { id: 'ascend-910b', name: '昇腾 910B', cls: 'hbm', vramGB: 64, bwTBs: 1.6, denseTf: 320, sparseTf: 320, tdpW: 400, note: '国产主力 HBM2e NPU · 达芬奇架构' },
  { id: 'ascend-910c', name: '昇腾 910C', cls: 'hbm', vramGB: 128, bwTBs: 3.2, denseTf: 800, sparseTf: 800, tdpW: 650, note: '国产新一代高算力双芯 NPU' },
  { id: 'rtx-5090', name: 'RTX 5090', cls: 'edge', vramGB: 32, bwTBs: 1.79, denseTf: 209, sparseTf: 419, tdpW: 575, note: 'GDDR7 消费级算力平权王者' },
  { id: 'm3-ultra', name: 'Apple M3 Ultra', cls: 'edge', vramGB: 512, bwTBs: 0.819, denseTf: 54, sparseTf: 54, tdpW: 140, note: '512GB 统一内存可单机塞 671B，但全盘扫描 625ms' },
];

const CLS_META = {
  sram: { label: 'SRAM 极速派', color: '#F59E0B' },
  hbm: { label: 'HBM 数据中心', color: '#38BDF8' },
  edge: { label: 'GDDR / 统一内存', color: '#10B981' },
};

const LABEL_OFFSETS = {
  'groq-lpu': { dx: 10, dy: 4, anchor: 'start' },
  'cerebras-wse3': { dx: 10, dy: 5, anchor: 'start' },
  a100: { dx: -10, dy: 12, anchor: 'end' },
  h100: { dx: -10, dy: -6, anchor: 'end' },
  h200: { dx: 10, dy: -6, anchor: 'start' },
  b200: { dx: -10, dy: -8, anchor: 'end' },
  b300: { dx: 10, dy: -7, anchor: 'start' },
  rubin: { dx: 10, dy: 4, anchor: 'start' },
  mi300x: { dx: 10, dy: 10, anchor: 'start' },
  mi355x: { dx: 10, dy: 11, anchor: 'start' },
  'tpu-v6e': { dx: -10, dy: 12, anchor: 'end' },
  'ascend-910b': { dx: 10, dy: 11, anchor: 'start' },
  'ascend-910c': { dx: 10, dy: 9, anchor: 'start' },
  'rtx-5090': { dx: -10, dy: -7, anchor: 'end' },
  'm3-ultra': { dx: -10, dy: -8, anchor: 'end' },
};

const MAP_W = 680;
const MAP_H = 380;
const MAP_PAD = { left: 58, right: 26, top: 24, bottom: 44 };
const X_MIN = 0.15;
const X_MAX = 800;
const Y_MIN = 0.4;
const Y_MAX = 35000;
const X_MIN_LOG = Math.log10(X_MIN);
const X_MAX_LOG = Math.log10(X_MAX);
const Y_MIN_LOG = Math.log10(Y_MIN);
const Y_MAX_LOG = Math.log10(Y_MAX);

function mapX(val) {
  const c = Math.max(X_MIN, Math.min(X_MAX, val));
  return MAP_PAD.left + ((Math.log10(c) - X_MIN_LOG) / (X_MAX_LOG - X_MIN_LOG)) * (MAP_W - MAP_PAD.left - MAP_PAD.right);
}

function mapY(val) {
  const c = Math.max(Y_MIN, Math.min(Y_MAX, val));
  return MAP_H - MAP_PAD.bottom - ((Math.log10(c) - Y_MIN_LOG) / (Y_MAX_LOG - Y_MIN_LOG)) * (MAP_H - MAP_PAD.top - MAP_PAD.bottom);
}

const PRECISIONS = [
  { id: 'BF16', label: 'BF16 (2B)', bytes: 2 },
  { id: 'FP8', label: 'FP8 (1B)', bytes: 1 },
  { id: 'INT4', label: 'INT4 (0.5B)', bytes: 0.5 },
];

const MODEL_FIT_OPTS = [
  { val: 0, label: '关闭' },
  { val: 8, label: '8B' },
  { val: 32, label: '32B' },
  { val: 70, label: '70B' },
  { val: 671, label: '671B' },
];

// Mode B constants
const TP_MODELS = {
  '8B': { id: '8B', label: '8B Dense (32L, H=4096)', L: 32, H: 4096, activeB: 8, kvPerTokBytes: 2 * 32 * 8 * 128 * 2 },
  '70B': { id: '70B', label: '70B Dense (80L, H=8192)', L: 80, H: 8192, activeB: 70, kvPerTokBytes: 2 * 80 * 8 * 128 * 2 },
  '671B': { id: '671B', label: '671B MoE (61L, H=7168, 激活37B)', L: 61, H: 7168, activeB: 37, kvPerTokBytes: 61 * 576 * 2 },
};

const TP_SIZES = [1, 2, 4, 8, 16, 32, 72];
const BATCH_SIZES = [1, 4, 16, 64];
const INTERCONNECTS = [
  { id: 'hgx_nvlink', label: '标准 8 卡 HGX', desc: '机内 NVLink 450 GB/s · 跨机跌 18× 到 IB 50 GB/s' },
  { id: 'nvl72', label: 'GB200 NVL72 超节点', desc: '72 卡全机柜 NVLink 900 GB/s 无断崖' },
  { id: 'ib_only', label: '无 NVLink 仅 InfiniBand', desc: '全链路 50 GB/s RDMA' },
  { id: 'eth_100g', label: '普通 100G 以太网', desc: '仅 12.5 GB/s（重度通信杀手）' },
];

function computeTpMetrics(tp, model, batchSize, interconnect) {
  const activeWeightsGB = model.activeB * 2;
  const kvBytesGB = (batchSize * 4096 * model.kvPerTokBytes) / 1e9;
  const tHbmMs = ((activeWeightsGB + kvBytesGB) / tp / (3350 * 0.72)) * 1000;
  const tCompMs = ((2 * model.activeB * 1e9 * batchSize) / tp / (989e12 * 0.65)) * 1000;
  const tLocalMs = Math.max(tHbmMs, tCompMs);

  let linkBwGBs = 450;
  let alphaMs = 0.008;
  if (interconnect === 'hgx_nvlink') {
    if (tp <= 8) {
      linkBwGBs = 450;
      alphaMs = 0.008;
    } else {
      linkBwGBs = 50;
      alphaMs = 0.035;
    }
  } else if (interconnect === 'nvl72') {
    linkBwGBs = 900;
    alphaMs = 0.01;
  } else if (interconnect === 'ib_only') {
    linkBwGBs = 50;
    alphaMs = 0.03;
  } else {
    linkBwGBs = 12.5;
    alphaMs = 0.075;
  }

  let tCommMs = 0;
  if (tp > 1) {
    const msgBytesGB = (batchSize * model.H * 2) / 1e9;
    const ringFactor = 2 * ((tp - 1) / tp);
    tCommMs = 2 * model.L * (alphaMs + ((ringFactor * msgBytesGB) / linkBwGBs) * 1000);
  }

  const totalStepMs = tLocalMs + tCommMs;
  const commSharePct = (tCommMs / totalStepMs) * 100;
  const perUserTps = 1000 / totalStepMs;
  const costEfficiencyIndex = perUserTps / tp;

  return {
    tp,
    tLocalMs,
    tCommMs,
    totalStepMs,
    commSharePct,
    perUserTps,
    costEfficiencyIndex,
    linkBwGBs,
    alphaMs,
  };
}

export default function Lab12MemoryMapScale({ preset, presetNonce }) {
  const [mode, setMode] = useState('memory_map'); // 'memory_map' | 'tp_cliff'

  // Mode A: Memory Map & 2:4 Sparse Trap
  const [clsFilter, setClsFilter] = useState('all'); // 'all' | 'sram' | 'hbm' | 'edge'
  const [modelFitB, setModelFitB] = useState(70); // 0 | 8 | 32 | 70 | 671
  const [precision, setPrecision] = useState('FP8');
  const [showSparseTrap, setShowSparseTrap] = useState(false);
  const [selectedChipId, setSelectedChipId] = useState('h100');

  // Mode B: Multi-GPU TP Scaling & Alpha-Beta Cliff
  const [tpModel, setTpModel] = useState('70B');
  const [tpSize, setTpSize] = useState(16);
  const [batchSize, setBatchSize] = useState(1);
  const [interconnect, setInterconnect] = useState('hgx_nvlink');

  useEffect(() => {
    if (!preset) return;
    if (preset.mode === 'memory_map' || preset.mode === 'tp_cliff') {
      setMode(preset.mode);
    }
    if (typeof preset.modelFitB === 'number' && !Number.isNaN(preset.modelFitB)) {
      if ([0, 8, 32, 70, 671].includes(preset.modelFitB)) {
        setModelFitB(preset.modelFitB);
      }
    }
    if (typeof preset.precision === 'string') {
      const upper = preset.precision.trim().toUpperCase();
      if (PRECISIONS.some((p) => p.id === upper)) {
        setPrecision(upper);
      }
    }
    if (typeof preset.showSparseTrap === 'boolean') {
      setShowSparseTrap(preset.showSparseTrap);
    }
    if (typeof preset.tpSize === 'number' && TP_SIZES.includes(preset.tpSize)) {
      setTpSize(preset.tpSize);
    }
    if (
      typeof preset.interconnect === 'string' &&
      INTERCONNECTS.some((i) => i.id === preset.interconnect)
    ) {
      setInterconnect(preset.interconnect);
    }
    if (typeof preset.tpModel === 'string' && TP_MODELS[preset.tpModel]) {
      setTpModel(preset.tpModel);
    }
    if (typeof preset.batchSize === 'number' && BATCH_SIZES.includes(preset.batchSize)) {
      setBatchSize(preset.batchSize);
    }
  }, [preset, presetNonce]);

  // Mode A derived data
  const mapSim = useMemo(() => {
    const prec = PRECISIONS.find((p) => p.id === precision) || PRECISIONS[1];
    const requiredVramGB = modelFitB > 0 ? modelFitB * prec.bytes * 1.2 : 0;
    const filteredChips =
      clsFilter === 'all'
        ? MEMORY_MAP_CHIPS
        : MEMORY_MAP_CHIPS.filter((c) => c.cls === clsFilter);
    const selectedChip =
      MEMORY_MAP_CHIPS.find((c) => c.id === selectedChipId) || MEMORY_MAP_CHIPS[3];

    const readAllContours = [0.01, 1, 10, 30, 500].map((tMs) => {
      const capMin = Math.max(X_MIN, Y_MIN * tMs);
      const capMax = Math.min(X_MAX, Y_MAX * tMs);
      const x1 = mapX(capMin);
      const y1 = mapY(capMin / tMs);
      const x2 = mapX(capMax);
      const y2 = mapY(capMax / tMs);
      const labelCap = Math.pow(10, (Math.log10(capMin) + Math.log10(capMax)) * 0.55);
      return {
        tMs,
        label: tMs < 1 ? `${tMs}ms` : `${tMs}ms`,
        x1,
        y1,
        x2,
        y2,
        lx: mapX(labelCap),
        ly: mapY(labelCap / tMs) - 5,
      };
    });

    const selectedReadAllMs = (selectedChip.vramGB / (selectedChip.bwTBs * 1000)) * 1000;
    const selectedRidge = selectedChip.denseTf / selectedChip.bwTBs;
    const selectedSparseRatio = selectedChip.sparseTf / selectedChip.denseTf;
    const selectedFits = requiredVramGB === 0 || selectedChip.vramGB >= requiredVramGB;

    return {
      prec,
      requiredVramGB,
      filteredChips,
      selectedChip,
      readAllContours,
      selectedReadAllMs,
      selectedRidge,
      selectedSparseRatio,
      selectedFits,
    };
  }, [clsFilter, modelFitB, precision, selectedChipId]);

  // Mode B derived data
  const tpSim = useMemo(() => {
    const model = TP_MODELS[tpModel] || TP_MODELS['70B'];
    const curve = TP_SIZES.map((tp) => computeTpMetrics(tp, model, batchSize, interconnect));
    const current = curve.find((c) => c.tp === tpSize) || curve[0];
    const baseline = curve[0];

    // Best TP Knee = highest perUserTps (or fastest totalStepMs); if tied within 2%, prefer smaller TP
    let bestKnee = curve[0];
    for (let i = 1; i < curve.length; i += 1) {
      if (curve[i].perUserTps > bestKnee.perUserTps * 1.02) {
        bestKnee = curve[i];
      }
    }

    const maxStepMs = Math.max(...curve.map((c) => c.totalStepMs), 1);
    const maxTps = Math.max(...curve.map((c) => c.perUserTps), 1);

    // Diagnostics
    const flags = [];
    if (interconnect === 'hgx_nvlink' && tpSize > 8) {
      flags.push({
        tone: 'rose',
        title: `🚨 触发 8 卡跨机 18× 通信悬崖！（TP=${tpSize} 跨出单台 8 卡 HGX）`,
        detail: `机内 NVLink (450 GB/s) 瞬间跌成跨机 IB (50 GB/s)，AllReduce 固定延迟 α 也从 8μs 暴涨至 35μs。当前通信占 ${current.commSharePct.toFixed(0)}%，甚至可能比 TP=8 更慢、却多花 ${(tpSize / 8).toFixed(0)}× 算力钱！`,
      });
    }
    if (current.commSharePct > 40) {
      flags.push({
        tone: 'amber',
        title: `⚠️ 通信反客为主（AllReduce 占时 ${current.commSharePct.toFixed(1)}% > 40%）`,
        detail: `每层做 2 次 AllReduce（2×${model.L}=${2 * model.L} 次同步），多卡大多时间都在等网络握手，单卡性价比已暴跌至 ${current.costEfficiencyIndex.toFixed(1)} tok/s/卡。`,
      });
    }
    if (tpModel === '8B' && tpSize >= 4) {
      flags.push({
        tone: 'amber',
        title: `⚠️ 小模型过度切分（8B 在 TP=${tpSize} 下算力饥饿）`,
        detail: `8B BF16 权重仅 16GB，单卡就能轻松装下；硬切到 ${tpSize} 张卡导致每卡仅分摊 ${(16 / tpSize).toFixed(1)}GB，本地计算不足 1ms 却要付全程网络同步税。`,
      });
    }
    if (flags.length === 0) {
      flags.push({
        tone: 'emerald',
        title: `✅ 健康扩展区间（TP=${tpSize} · 通信税仅占 ${current.commSharePct.toFixed(1)}%）`,
        detail: `单用户吐字 ${current.perUserTps.toFixed(1)} tok/s（相对单卡加速 ${(current.perUserTps / baseline.perUserTps).toFixed(2)}×），通信延迟 ${current.tCommMs.toFixed(2)}ms 处于可控范围。`,
      });
    }

    return {
      model,
      curve,
      current,
      baseline,
      bestKnee,
      maxStepMs,
      maxTps,
      flags,
    };
  }, [tpModel, tpSize, batchSize, interconnect]);

  const xTicks = [0.25, 1, 10, 32, 80, 192, 512];
  const yTicks = [1, 3, 10, 100, 1000, 20000];

  // Mode B SVG geometry
  const TP_W = 680;
  const TP_H = 260;
  const TP_PAD = { left: 54, right: 56, top: 28, bottom: 42 };
  const plotW = TP_W - TP_PAD.left - TP_PAD.right;
  const plotH = TP_H - TP_PAD.top - TP_PAD.bottom;

  return (
    <div className="space-y-6">
      {/* Mode Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap p-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/80">
          <button
            type="button"
            onClick={() => setMode('memory_map')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              mode === 'memory_map'
                ? 'bg-white dark:bg-surface text-sky-600 dark:text-sky-400 shadow-sm border border-slate-200/80 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>模式 A：全球芯片双对数显存地图（Memory Map & 2:4 稀疏陷阱）</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('tp_cliff')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              mode === 'tp_cliff'
                ? 'bg-white dark:bg-surface text-emerald-600 dark:text-emerald-400 shadow-sm border border-slate-200/80 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Network className="w-4 h-4" />
            <span>模式 B：多卡扩展与“加卡反而变慢”诊断仪（α–β 通信悬崖）</span>
          </button>
        </div>

        <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
          {mode === 'memory_map'
            ? '选卡铁律：先看容量能不能装下，再看带宽全盘扫描时间 (Cap ÷ BW)'
            : '扩展铁律：跨节点 AllReduce 一旦越过 8 卡 NVLink 悬崖，加卡可能反而变慢'}
        </div>
      </div>

      {/* Live PCB Hardware Stage (Syncs with both Mode A and Mode B) */}
      <Lab12BoardSvg
        mode={mode}
        clsFilter={clsFilter}
        selectedChip={mapSim.selectedChip}
        modelFitB={modelFitB}
        precision={precision}
        requiredVramGB={mapSim.requiredVramGB}
        selectedReadAllMs={mapSim.selectedReadAllMs}
        showSparseTrap={showSparseTrap}
        selectedSparseRatio={mapSim.selectedSparseRatio}
        tpModel={tpModel}
        tpSize={tpSize}
        batchSize={batchSize}
        interconnect={interconnect}
        tpSim={tpSim}
      />

      {/* ================= MODE A: LOG-LOG MEMORY MAP ================= */}
      {mode === 'memory_map' && (
        <div className="space-y-5">
          {/* Top Controls Strip */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-4 sm:p-5 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 mr-1">
                  阵营筛选:
                </span>
                {[
                  { id: 'all', label: '全部 (15款)' },
                  { id: 'sram', label: 'SRAM 极速派', dot: '#F59E0B' },
                  { id: 'hbm', label: 'HBM 数据中心', dot: '#38BDF8' },
                  { id: 'edge', label: 'GDDR / 统一内存', dot: '#10B981' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setClsFilter(f.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      clsFilter === f.id
                        ? 'bg-sky-500 text-slate-950 border-sky-400'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {f.dot && (
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: f.dot }}
                      />
                    )}
                    <span>{f.label}</span>
                  </button>
                ))}
              </div>

              {/* 2:4 Sparse Truth Toggle */}
              <button
                type="button"
                onClick={() => setShowSparseTrap((v) => !v)}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                  showSparseTrap
                    ? 'border-amber-400 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>
                  {showSparseTrap
                    ? '⚠️ 厂商宣传页 2:4 稀疏标称（水分对比）'
                    : '真实稠密 Dense 算力（推荐）'}
                </span>
              </button>
            </div>

            {/* Model Fit Overlay Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  单卡装模门槛线:
                </span>
                <div className="inline-flex flex-wrap gap-1">
                  {MODEL_FIT_OPTS.map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setModelFitB(opt.val)}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold border transition-colors ${
                        modelFitB === opt.val
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {modelFitB > 0 && (
                  <div className="inline-flex gap-1 ml-1">
                    {PRECISIONS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPrecision(p.id)}
                        className={`px-2 py-1 rounded-md text-[11px] font-mono font-bold border transition-colors ${
                          precision === p.id
                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                            : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {p.id}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {modelFitB > 0 && (
                <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                  单卡所需显存（含 20% KV 余量）:{' '}
                  <span className="font-bold">{mapSim.requiredVramGB.toFixed(1)} GB</span>
                  {mapSim.requiredVramGB > X_MAX && (
                    <span className="ml-2 text-rose-500 font-bold">
                      (超出 800GB，需多卡 TP 切分!)
                    </span>
                  )}
                </div>
              )}
            </div>

            {showSparseTrap && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
                <span>
                  ⚠️ <strong>参数表 2:4 稀疏陷阱：</strong>GPU 宣传页最爱把 2:4 Structured Sparsity 算力写进封面大字（直接翻倍 2×），但标准大模型权重几乎不满足 2:4 稀疏分布，真实推理只能吃到 <strong>Dense 稠密算力</strong>！
                </span>
                <span className="font-mono font-bold">
                  {mapSim.selectedChip.name}: {mapSim.selectedChip.denseTf} TF Dense vs{' '}
                  {mapSim.selectedChip.sparseTf} TF Sparse —{' '}
                  {mapSim.selectedSparseRatio > 1.05
                    ? `虚高 ${mapSim.selectedSparseRatio.toFixed(1)}×!`
                    : '无虚标 (1.0×)'}
                </span>
              </div>
            )}
          </div>

          {/* Plot + Inspector Grid */}
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Left Log-Log SVG */}
            <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-4 sm:p-5 space-y-3 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                  双对数显存地图（容量 Capacity vs 带宽 Bandwidth）
                </h3>
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  斜虚线 = 全盘扫描一次显存时间 (Capacity ÷ BW) · 点击节点查看详情
                </span>
              </div>

              <div className="rounded-xl bg-term border border-slate-800 p-2.5 overflow-x-auto">
                <svg
                  viewBox={`0 0 ${MAP_W} ${MAP_H}`}
                  className="w-full h-auto min-w-[520px] select-none"
                >
                  {/* Grid Lines */}
                  {xTicks.map((t) => {
                    const x = mapX(t);
                    return (
                      <g key={`xt-${t}`}>
                        <line
                          x1={x}
                          y1={MAP_PAD.top}
                          x2={x}
                          y2={MAP_H - MAP_PAD.bottom}
                          stroke="#1E293B"
                          strokeWidth="1"
                        />
                        <text
                          x={x}
                          y={MAP_H - MAP_PAD.bottom + 16}
                          textAnchor="middle"
                          fill="#64748B"
                          fontSize="10"
                          fontFamily="monospace"
                        >
                          {t}G
                        </text>
                      </g>
                    );
                  })}
                  {yTicks.map((t) => {
                    const y = mapY(t);
                    return (
                      <g key={`yt-${t}`}>
                        <line
                          x1={MAP_PAD.left}
                          y1={y}
                          x2={MAP_W - MAP_PAD.right}
                          y2={y}
                          stroke="#1E293B"
                          strokeWidth="1"
                        />
                        <text
                          x={MAP_PAD.left - 8}
                          y={y + 3}
                          textAnchor="end"
                          fill="#64748B"
                          fontSize="10"
                          fontFamily="monospace"
                        >
                          {t >= 1000 ? `${t / 1000}K` : t}
                        </text>
                      </g>
                    );
                  })}

                  {/* Diagonal Read-All Time Contours */}
                  {mapSim.readAllContours.map((c) => (
                    <g key={`rc-${c.tMs}`}>
                      <line
                        x1={c.x1}
                        y1={c.y1}
                        x2={c.x2}
                        y2={c.y2}
                        stroke="#334155"
                        strokeWidth="1"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={c.lx}
                        y={c.ly}
                        fill="#64748B"
                        fontSize="9.5"
                        fontFamily="monospace"
                      >
                        {c.label}
                      </text>
                    </g>
                  ))}

                  {/* Model Fit Threshold Vertical Dashed Line */}
                  {modelFitB > 0 && mapSim.requiredVramGB <= X_MAX && (
                    <g>
                      <line
                        x1={mapX(mapSim.requiredVramGB)}
                        y1={MAP_PAD.top}
                        x2={mapX(mapSim.requiredVramGB)}
                        y2={MAP_H - MAP_PAD.bottom}
                        stroke="#10B981"
                        strokeWidth="2"
                        strokeDasharray="6 4"
                      />
                      <text
                        x={Math.min(MAP_W - 140, mapX(mapSim.requiredVramGB) + 6)}
                        y={MAP_PAD.top + 14}
                        fill="#34D399"
                        fontSize="10"
                        fontWeight="bold"
                        fontFamily="monospace"
                      >
                        {`${modelFitB}B ${precision} 门槛 ${mapSim.requiredVramGB.toFixed(0)}G →`}
                      </text>
                    </g>
                  )}

                  {/* Chip Circles */}
                  {mapSim.filteredChips.map((chip) => {
                    const cx = mapX(chip.vramGB);
                    const cy = mapY(chip.bwTBs);
                    const isSelected = chip.id === mapSim.selectedChip.id;
                    const fits =
                      mapSim.requiredVramGB === 0 || chip.vramGB >= mapSim.requiredVramGB;
                    const color = CLS_META[chip.cls]?.color || '#38BDF8';
                    const offset = LABEL_OFFSETS[chip.id] || { dx: 9, dy: 4, anchor: 'start' };

                    return (
                      <g
                        key={chip.id}
                        className="cursor-pointer"
                        onClick={() => setSelectedChipId(chip.id)}
                        onMouseEnter={() => setSelectedChipId(chip.id)}
                        opacity={fits ? 1 : 0.28}
                      >
                        {isSelected && (
                          <circle
                            cx={cx}
                            cy={cy}
                            r={15}
                            fill={color}
                            opacity={0.22}
                            stroke={color}
                            strokeWidth="1.5"
                          />
                        )}
                        <circle
                          cx={cx}
                          cy={cy}
                          r={isSelected ? 10 : 7}
                          fill={color}
                          stroke="#050811"
                          strokeWidth="1.8"
                        />
                        <text
                          x={cx + offset.dx}
                          y={cy + offset.dy}
                          textAnchor={offset.anchor}
                          fill={isSelected ? '#F8FAFC' : '#CBD5E1'}
                          fontSize={isSelected ? '11' : '9.5'}
                          fontWeight={isSelected ? 'bold' : 'normal'}
                          fontFamily="monospace"
                        >
                          {chip.name.replace('NVIDIA ', '').replace('AMD ', '').replace('Google ', '').replace('Apple ', '')}
                        </text>
                      </g>
                    );
                  })}

                  {/* Axis Titles */}
                  <text
                    x={(MAP_PAD.left + MAP_W - MAP_PAD.right) / 2}
                    y={MAP_H - 8}
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="11"
                    fontFamily="monospace"
                  >
                    单芯片内存容量 Capacity (GB · 对数坐标)
                  </text>
                  <text
                    x={15}
                    y={(MAP_PAD.top + MAP_H - MAP_PAD.bottom) / 2}
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="11"
                    fontFamily="monospace"
                    transform={`rotate(-90 15 ${(MAP_PAD.top + MAP_H - MAP_PAD.bottom) / 2})`}
                  >
                    显存带宽 Bandwidth (TB/s · 对数坐标)
                  </text>
                </svg>
              </div>
            </div>

            {/* Right Chip Inspector Card */}
            <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-5 space-y-4 shadow-sm">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <span
                    className="inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold mb-1"
                    style={{
                      backgroundColor: `${CLS_META[mapSim.selectedChip.cls].color}22`,
                      color: CLS_META[mapSim.selectedChip.cls].color,
                    }}
                  >
                    {CLS_META[mapSim.selectedChip.cls].label}
                  </span>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {mapSim.selectedChip.name}
                  </h3>
                </div>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  TDP {mapSim.selectedChip.tdpW}W
                </span>
              </div>

              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {mapSim.selectedChip.note}
              </p>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3">
                  <div className="text-[10px] font-mono text-slate-500">内存容量</div>
                  <div className="text-base font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                    {mapSim.selectedChip.vramGB} GB
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3">
                  <div className="text-[10px] font-mono text-slate-500">显存带宽</div>
                  <div className="text-base font-mono font-bold text-sky-600 dark:text-sky-400 mt-0.5">
                    {mapSim.selectedChip.bwTBs} TB/s
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3">
                  <div className="text-[10px] font-mono text-slate-500">全盘扫描时间 (Cap÷BW)</div>
                  <div className="text-base font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {mapSim.selectedReadAllMs < 1
                      ? `${mapSim.selectedReadAllMs.toFixed(3)} ms`
                      : `${mapSim.selectedReadAllMs.toFixed(1)} ms`}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3">
                  <div className="text-[10px] font-mono text-slate-500">计算脊点 Ridge Point</div>
                  <div className="text-base font-mono font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                    {mapSim.selectedRidge.toFixed(0)} FLOP/B
                  </div>
                </div>
              </div>

              {/* Dense vs Sparse TFLOPS Bar */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    FP16/BF16 算力对照
                  </span>
                  <span className="text-slate-500">
                    虚标倍率 {mapSim.selectedSparseRatio.toFixed(1)}×
                  </span>
                </div>
                <div className="space-y-1.5">
                  <div>
                    <div className="flex justify-between text-[11px] font-mono mb-0.5">
                      <span className="text-sky-600 dark:text-sky-400">真实稠密 Dense</span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {mapSim.selectedChip.denseTf} TFLOPS
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-sky-500"
                        style={{
                          width: `${(mapSim.selectedChip.denseTf / mapSim.selectedChip.sparseTf) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                  {showSparseTrap && (
                    <div>
                      <div className="flex justify-between text-[11px] font-mono mb-0.5">
                        <span className="text-amber-600 dark:text-amber-400">宣传 2:4 Sparse</span>
                        <span className="font-bold text-amber-600 dark:text-amber-400">
                          {mapSim.selectedChip.sparseTf} TFLOPS
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full rounded-full bg-amber-500 w-full" />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Single-Card Model Fit Verdict */}
              {modelFitB > 0 && (
                <div
                  className={`rounded-xl border p-3.5 text-xs ${
                    mapSim.selectedFits
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                      : 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-200'
                  }`}
                >
                  <div className="font-mono font-bold flex items-center gap-1.5">
                    {mapSim.selectedFits ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <AlertOctagon className="w-4 h-4 text-rose-500 shrink-0" />
                    )}
                    <span>
                      {mapSim.selectedFits
                        ? `单卡可装下 ${modelFitB}B ${precision}`
                        : `单卡装不下 ${modelFitB}B ${precision}`}
                    </span>
                  </div>
                  <p className="mt-1 leading-relaxed opacity-90">
                    需 {mapSim.requiredVramGB.toFixed(1)} GB，该卡有 {mapSim.selectedChip.vramGB} GB。
                    {mapSim.selectedFits
                      ? ` 剩余 ${(mapSim.selectedChip.vramGB - mapSim.requiredVramGB).toFixed(1)} GB 可直接用来吃 KV Cache！`
                      : ` 至少需要 ${Math.ceil(mapSim.requiredVramGB / mapSim.selectedChip.vramGB)} 张卡张量并行 (TP) 才够放！`}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= MODE B: MULTI-GPU TP SCALING CLIFF ================= */}
      {mode === 'tp_cliff' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left Controls */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-5 sm:p-6 space-y-5 shadow-sm">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <Sliders className="w-4 h-4 text-emerald-400" />
              <h2 className="font-bold text-base text-slate-900 dark:text-white">
                多卡张量并行（TP）与互连拓扑控制台
              </h2>
            </div>

            {/* Model Pills */}
            <div className="space-y-2">
              <label className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                1. 模型规格（BF16 Decode · 4K Context）
              </label>
              <div className="grid grid-cols-1 gap-1.5">
                {Object.values(TP_MODELS).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setTpModel(m.id)}
                    className={`px-3 py-2 rounded-xl border text-xs font-mono font-bold text-left transition-colors ${
                      tpModel === m.id
                        ? 'bg-sky-500 text-slate-950 border-sky-400'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* TP Size Pills */}
            <div className="space-y-2">
              <label className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                2. 张量并行卡数 (TP Size)
              </label>
              <div className="grid grid-cols-7 gap-1">
                {TP_SIZES.map((tp) => (
                  <button
                    key={tp}
                    type="button"
                    onClick={() => setTpSize(tp)}
                    className={`py-2 rounded-lg text-xs font-mono font-bold border transition-colors ${
                      tpSize === tp
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {tp}
                  </button>
                ))}
              </div>
            </div>

            {/* Batch Size Pills */}
            <div className="space-y-2">
              <label className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                3. 在线并发 Batch Size
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {BATCH_SIZES.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBatchSize(b)}
                    className={`py-2 rounded-lg text-xs font-mono font-bold border transition-colors ${
                      batchSize === b
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    B={b}
                  </button>
                ))}
              </div>
            </div>

            {/* Interconnect Topology Pills */}
            <div className="space-y-2">
              <label className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                4. 互连拓扑 (决定 α 握手延迟与 β 传输带宽)
              </label>
              <div className="grid grid-cols-1 gap-2">
                {INTERCONNECTS.map((ic) => (
                  <button
                    key={ic.id}
                    type="button"
                    onClick={() => setInterconnect(ic.id)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      interconnect === ic.id
                        ? 'border-sky-400 bg-sky-500/12'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {ic.label}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                      {ic.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right SVG Scaling Chart & Diagnostic Box */}
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-5 sm:p-6 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    TP=1→72 步长拆解与吞吐拐点曲线（{tpSim.model.id} · B={batchSize}）
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-mono font-bold border border-emerald-500/40 bg-emerald-500/10 text-emerald-500">
                  最优拐点: TP={tpSim.bestKnee.tp} ({tpSim.bestKnee.perUserTps.toFixed(0)} tok/s)
                </span>
              </div>

              {/* SVG Stacked Bar + Speed Curve */}
              <div className="rounded-xl bg-term border border-slate-800 p-3 overflow-x-auto">
                <svg
                  viewBox={`0 0 ${TP_W} ${TP_H}`}
                  className="w-full h-auto min-w-[500px] select-none"
                >
                  {/* Horizontal Grid */}
                  {[0, 0.25, 0.5, 0.75, 1].map((r) => {
                    const y = TP_PAD.top + (1 - r) * plotH;
                    const msVal = tpSim.maxStepMs * r;
                    const tpsVal = tpSim.maxTps * r;
                    return (
                      <g key={r}>
                        <line
                          x1={TP_PAD.left}
                          y1={y}
                          x2={TP_W - TP_PAD.right}
                          y2={y}
                          stroke="#1E293B"
                          strokeWidth="1"
                        />
                        <text
                          x={TP_PAD.left - 8}
                          y={y + 3}
                          textAnchor="end"
                          fill="#64748B"
                          fontSize="9.5"
                          fontFamily="monospace"
                        >
                          {msVal.toFixed(1)}ms
                        </text>
                        <text
                          x={TP_W - TP_PAD.right + 8}
                          y={y + 3}
                          textAnchor="start"
                          fill="#10B981"
                          fontSize="9.5"
                          fontFamily="monospace"
                        >
                          {tpsVal.toFixed(0)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Bars for each TP */}
                  {tpSim.curve.map((pt, idx) => {
                    const slotW = plotW / tpSim.curve.length;
                    const cx = TP_PAD.left + slotW * (idx + 0.5);
                    const barW = Math.min(38, slotW * 0.52);
                    const localH = (pt.tLocalMs / tpSim.maxStepMs) * plotH;
                    const commH = (pt.tCommMs / tpSim.maxStepMs) * plotH;
                    const baseY = TP_PAD.top + plotH;
                    const isSelected = pt.tp === tpSize;
                    const isKnee = pt.tp === tpSim.bestKnee.tp;

                    return (
                      <g
                        key={pt.tp}
                        className="cursor-pointer"
                        onClick={() => setTpSize(pt.tp)}
                      >
                        {isSelected && (
                          <rect
                            x={cx - barW / 2 - 4}
                            y={TP_PAD.top}
                            width={barW + 8}
                            height={plotH}
                            rx={6}
                            fill="#38BDF8"
                            opacity={0.12}
                            stroke="#38BDF8"
                            strokeWidth="1"
                          />
                        )}
                        {/* Local Compute + HBM bar */}
                        <rect
                          x={cx - barW / 2}
                          y={baseY - localH}
                          width={barW}
                          height={Math.max(1, localH)}
                          fill="#38BDF8"
                          opacity={0.85}
                        />
                        {/* Comm Tax bar stacked on top */}
                        <rect
                          x={cx - barW / 2}
                          y={baseY - localH - commH}
                          width={barW}
                          height={Math.max(0, commH)}
                          fill={pt.commSharePct > 40 ? '#F43F5E' : '#F59E0B'}
                          opacity={0.92}
                        />
                        {/* X Axis TP Label */}
                        <text
                          x={cx}
                          y={TP_H - 22}
                          textAnchor="middle"
                          fill={isSelected ? '#38BDF8' : '#94A3B8'}
                          fontSize="10.5"
                          fontWeight={isSelected ? 'bold' : 'normal'}
                          fontFamily="monospace"
                        >
                          TP={pt.tp}
                        </text>
                        {isKnee && (
                          <text
                            x={cx}
                            y={TP_H - 9}
                            textAnchor="middle"
                            fill="#10B981"
                            fontSize="9"
                            fontWeight="bold"
                            fontFamily="monospace"
                          >
                            ★最优拐点
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* Overlay Curve: perUserTps */}
                  <polyline
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={tpSim.curve
                      .map((pt, idx) => {
                        const slotW = plotW / tpSim.curve.length;
                        const cx = TP_PAD.left + slotW * (idx + 0.5);
                        const cy = TP_PAD.top + plotH - (pt.perUserTps / tpSim.maxTps) * plotH;
                        return `${cx},${cy}`;
                      })
                      .join(' ')}
                  />
                  {tpSim.curve.map((pt, idx) => {
                    const slotW = plotW / tpSim.curve.length;
                    const cx = TP_PAD.left + slotW * (idx + 0.5);
                    const cy = TP_PAD.top + plotH - (pt.perUserTps / tpSim.maxTps) * plotH;
                    const isKnee = pt.tp === tpSim.bestKnee.tp;
                    const isSel = pt.tp === tpSize;
                    return (
                      <g key={`dot-${pt.tp}`}>
                        <circle
                          cx={cx}
                          cy={cy}
                          r={isKnee || isSel ? 5.5 : 3.5}
                          fill={isKnee ? '#10B981' : isSel ? '#38BDF8' : '#34D399'}
                          stroke="#050811"
                          strokeWidth="1.5"
                        />
                        {(isKnee || isSel) && (
                          <text
                            x={cx}
                            y={cy - 9}
                            textAnchor="middle"
                            fill={isKnee ? '#34D399' : '#7DD3FC'}
                            fontSize="9.5"
                            fontWeight="bold"
                            fontFamily="monospace"
                          >
                            {pt.perUserTps.toFixed(0)} tok/s
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* Legend */}
                  <g transform={`translate(${TP_PAD.left}, 14)`}>
                    <rect x={0} y={-8} width={10} height={10} rx={2} fill="#38BDF8" />
                    <text x={14} y={0} fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
                      单卡本地耗时 (tLocal)
                    </text>
                    <rect x={145} y={-8} width={10} height={10} rx={2} fill="#F43F5E" />
                    <text x={159} y={0} fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
                      AllReduce 通信税 (tComm)
                    </text>
                    <line x1={312} y1={-3} x2={328} y2={-3} stroke="#10B981" strokeWidth="2.5" />
                    <text x={333} y={0} fill="#34D399" fontSize="9.5" fontFamily="monospace">
                      单用户吐字 (tok/s · 右轴)
                    </text>
                  </g>
                </svg>
              </div>

              {/* 4 KPI Cards for selected TP */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3.5">
                  <div className="text-[11px] font-mono text-slate-500">本地计算 + 访存</div>
                  <div className="text-lg font-mono font-extrabold text-sky-600 dark:text-sky-400 mt-1">
                    {tpSim.current.tLocalMs.toFixed(2)} ms
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3.5">
                  <div className="text-[11px] font-mono text-slate-500">
                    AllReduce 通信税 ({2 * tpSim.model.L}次)
                  </div>
                  <div
                    className={`text-lg font-mono font-extrabold mt-1 ${
                      tpSim.current.commSharePct > 40
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {tpSim.current.tCommMs.toFixed(2)} ms ({tpSim.current.commSharePct.toFixed(0)}%)
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3.5">
                  <div className="text-[11px] font-mono text-slate-500">单用户吐字速度</div>
                  <div className="text-lg font-mono font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                    {tpSim.current.perUserTps.toFixed(1)} tok/s
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                    总步长 {tpSim.current.totalStepMs.toFixed(2)} ms
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3.5">
                  <div className="text-[11px] font-mono text-slate-500">单卡性价比指数</div>
                  <div className="text-lg font-mono font-extrabold text-slate-900 dark:text-white mt-1">
                    {tpSim.current.costEfficiencyIndex.toFixed(1)} tok/s/卡
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                    带宽 {tpSim.current.linkBwGBs} GB/s · α={(tpSim.current.alphaMs * 1000).toFixed(0)}μs
                  </div>
                </div>
              </div>

              {/* Anti-Pitfall Diagnostic Conclusions */}
              <div className="space-y-2.5">
                {tpSim.flags.map((f, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl border p-4 space-y-1 ${
                      f.tone === 'rose'
                        ? 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-200'
                        : f.tone === 'amber'
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200'
                        : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-mono font-bold">
                      {f.tone === 'rose' ? (
                        <AlertOctagon className="w-4 h-4 text-rose-500 shrink-0" />
                      ) : f.tone === 'amber' ? (
                        <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      )}
                      <span>{f.title}</span>
                    </div>
                    <p className="text-xs leading-relaxed opacity-95">{f.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
