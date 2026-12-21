import React, { useState, useEffect, useMemo } from 'react';
import {
  Gauge,
  Calculator,
  Sliders,
  Sparkles,
  Zap,
  Clock,
  Coins,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Server,
  Activity,
} from 'lucide-react';
import Lab11BoardSvg from './boards/Lab11BoardSvg';

const SCHED_POLICIES = [
  {
    id: 'static',
    label: '静态批处理',
    sub: 'Static Batching',
    badge: '远古队列气泡',
    desc: '整批对齐最长请求才释放，空等 Padding 浪费大量显存与算力。',
  },
  {
    id: 'continuous',
    label: '连续批处理（无分块）',
    sub: 'Continuous Batching',
    badge: '长请求一刀卡死',
    desc: '虽能随到随插，但遇到 8K 突发长 Prompt 时独占 GPU 算完再吐字。',
  },
  {
    id: 'chunked',
    label: '分块预填充',
    sub: 'Chunked Prefill · 推荐',
    badge: 'vLLM v1 默认调度',
    desc: '把长 Prompt 切块与 Decode 混拼（Flat Batch），按 Token Budget 削平毛刺。',
  },
  {
    id: 'disagg',
    label: '物理 P/D 分离',
    sub: 'xPyD Disaggregation',
    badge: 'KV 跨机边界税',
    desc: 'Prefill 与 Decode 拆到不同节点物理隔离，但需用高速网卡搬运 KV Cache。',
  },
];

const PROMPT_LENGTHS = [2048, 4096, 8192, 16384];
const TOKEN_BUDGETS = [512, 1024, 2048, 4096];
const PD_LINKS = [
  { bw: 12.5, label: '普通 100G 以太网', spec: '12.5 GB/s' },
  { bw: 50, label: 'InfiniBand RDMA', spec: '50 GB/s' },
  { bw: 450, label: '机内 NVLink', spec: '450 GB/s' },
];

const CAP_MODELS = [
  { id: 'llama3-8b', name: 'Llama-3-8B', paramsB: 8.03, activeParamsB: 8.03, L: 32, nKv: 8, dHead: 128, isMla: false },
  { id: 'qwen25-32b', name: 'Qwen2.5-32B', paramsB: 32.5, activeParamsB: 32.5, L: 64, nKv: 8, dHead: 128, isMla: false },
  { id: 'llama3-70b', name: 'Llama-3-70B', paramsB: 70.6, activeParamsB: 70.6, L: 80, nKv: 8, dHead: 128, isMla: false },
  { id: 'deepseek-v3', name: 'DeepSeek-V3 (671B MoE)', paramsB: 671, activeParamsB: 37, L: 61, nKv: 128, dHead: 56, isMla: true },
];

const CAP_GPUS = [
  { id: 'rtx4090', name: 'RTX 4090 (24GB)', vramGB: 24, bwGBs: 1008, peakTf: 165, hourlyUsd: 0.35 },
  { id: 'h100', name: 'H100 SXM (80GB)', vramGB: 80, bwGBs: 3350, peakTf: 989, hourlyUsd: 2.80 },
  { id: 'h200', name: 'H200 SXM (141GB)', vramGB: 141, bwGBs: 4800, peakTf: 989, hourlyUsd: 3.50 },
  { id: 'b200', name: 'B200 (192GB)', vramGB: 192, bwGBs: 8000, peakTf: 2250, hourlyUsd: 6.00 },
  { id: 'ascend910b', name: '昇腾 910B (64GB)', vramGB: 64, bwGBs: 1600, peakTf: 320, hourlyUsd: 1.20 },
];

const CAP_PRECISIONS = [
  { id: 'BF16', label: 'BF16 (2B)', bytes: 2 },
  { id: 'FP8', label: 'FP8 (1B)', bytes: 1 },
  { id: 'INT4', label: 'INT4 (0.5B)', bytes: 0.5 },
];

export default function Lab11ServingCapacity({ preset, presetNonce }) {
  const [mode, setMode] = useState('scheduler'); // 'scheduler' | 'capacity'

  // Mode A: Serving Scheduler Timeline + Speculative Decoding
  const [schedPolicy, setSchedPolicy] = useState('chunked');
  const [promptLen, setPromptLen] = useState(8192);
  const [activeDecodes, setActiveDecodes] = useState(16);
  const [tokenBudget, setTokenBudget] = useState(2048);
  const [pdLinkBwGBs, setPdLinkBwGBs] = useState(50);
  const [specDecode, setSpecDecode] = useState(false);
  const [specAlpha, setSpecAlpha] = useState(0.8);
  const [specGamma, setSpecGamma] = useState(4);

  // Mode B: 6-Step Capacity & $/1M-Token Cost Calculator
  const [modelId, setModelId] = useState('llama3-8b');
  const [gpuId, setGpuId] = useState('h100');
  const [precision, setPrecision] = useState('BF16');
  const [avgCtxK, setAvgCtxK] = useState(8);
  const [prefixHitPct, setPrefixHitPct] = useState(50);
  const [targetQps, setTargetQps] = useState(20);
  const [sloTpotMs, setSloTpotMs] = useState(50);
  const [realEffPct, setRealEffPct] = useState(68);

  useEffect(() => {
    if (!preset) return;
    if (preset.mode === 'scheduler' || preset.mode === 'capacity') {
      setMode(preset.mode);
    }
    if (['static', 'continuous', 'chunked', 'disagg'].includes(preset.schedPolicy)) {
      setSchedPolicy(preset.schedPolicy);
    }
    if (typeof preset.tokenBudget === 'number' && !Number.isNaN(preset.tokenBudget)) {
      const nearest = TOKEN_BUDGETS.reduce((prev, curr) =>
        Math.abs(curr - preset.tokenBudget) < Math.abs(prev - preset.tokenBudget) ? curr : prev
      );
      setTokenBudget(nearest);
    }
    if (typeof preset.promptLen === 'number' && PROMPT_LENGTHS.includes(preset.promptLen)) {
      setPromptLen(preset.promptLen);
    }
    if (typeof preset.activeDecodes === 'number' && !Number.isNaN(preset.activeDecodes)) {
      setActiveDecodes(Math.min(64, Math.max(4, Math.round(preset.activeDecodes))));
    }
    if (typeof preset.specDecode === 'boolean') {
      setSpecDecode(preset.specDecode);
    }
    if (typeof preset.specAlpha === 'number' && !Number.isNaN(preset.specAlpha)) {
      setSpecAlpha(Math.min(0.95, Math.max(0.3, preset.specAlpha)));
    }
    if (typeof preset.specGamma === 'number' && !Number.isNaN(preset.specGamma)) {
      setSpecGamma(Math.min(8, Math.max(1, Math.round(preset.specGamma))));
    }
    if (typeof preset.pdLinkBwGBs === 'number' && !Number.isNaN(preset.pdLinkBwGBs)) {
      const nearest = PD_LINKS.reduce((prev, curr) =>
        Math.abs(curr.bw - preset.pdLinkBwGBs) < Math.abs(prev.bw - preset.pdLinkBwGBs) ? curr : prev
      );
      setPdLinkBwGBs(nearest.bw);
    }
    if (typeof preset.modelId === 'string' && CAP_MODELS.some((m) => m.id === preset.modelId)) {
      setModelId(preset.modelId);
    }
    if (typeof preset.gpuId === 'string' && CAP_GPUS.some((g) => g.id === preset.gpuId)) {
      setGpuId(preset.gpuId);
    }
    if (typeof preset.precision === 'string') {
      const upper = preset.precision.trim().toUpperCase();
      if (CAP_PRECISIONS.some((p) => p.id === upper)) {
        setPrecision(upper);
      }
    }
    if (typeof preset.avgCtxK === 'number' && !Number.isNaN(preset.avgCtxK)) {
      setAvgCtxK(Math.min(128, Math.max(1, Math.round(preset.avgCtxK))));
    }
    if (typeof preset.prefixHitPct === 'number' && !Number.isNaN(preset.prefixHitPct)) {
      setPrefixHitPct(Math.min(95, Math.max(0, Math.round(preset.prefixHitPct))));
    }
    if (typeof preset.targetQps === 'number' && !Number.isNaN(preset.targetQps)) {
      setTargetQps(Math.min(200, Math.max(1, Math.round(preset.targetQps))));
    }
  }, [preset, presetNonce]);

  // Mode A Simulation
  const schedSim = useMemo(() => {
    const baseDecodeMs = 18 + activeDecodes * 0.45;
    const fullPrefillMs = ((2 * 8e9 * promptLen) / 650e12) * 1000;

    let maxItlMs = baseDecodeMs;
    let ttftMs = fullPrefillMs;
    let goodputRatio = 0.9;
    let numChunks = 1;
    let chunkStepMs = baseDecodeMs;
    let kvSizeGB = (promptLen * 131072) / 1e9;
    let kvTransferMs = 0;

    if (schedPolicy === 'static') {
      maxItlMs = fullPrefillMs + baseDecodeMs * 3.2;
      ttftMs = fullPrefillMs + baseDecodeMs * 6;
      goodputRatio = 0.28;
      numChunks = 1;
    } else if (schedPolicy === 'continuous') {
      maxItlMs = fullPrefillMs + baseDecodeMs;
      ttftMs = fullPrefillMs + baseDecodeMs * 0.5;
      goodputRatio = maxItlMs <= 50 ? 0.82 : 0.45;
      numChunks = 1;
    } else if (schedPolicy === 'chunked') {
      const effectiveChunkTokens = Math.max(64, tokenBudget - activeDecodes);
      numChunks = Math.ceil(promptLen / effectiveChunkTokens);
      const chunkComputeMs =
        ((2 * 8e9 * Math.min(promptLen, effectiveChunkTokens)) / 900e12) * 1000;
      const weightReReadPenaltyMs = (16.06 / (3350 * 0.68)) * 1000;
      chunkStepMs = Math.max(baseDecodeMs, chunkComputeMs + weightReReadPenaltyMs * 0.7);
      maxItlMs = chunkStepMs;
      ttftMs = numChunks * chunkStepMs;
      goodputRatio = maxItlMs <= 50 ? 0.94 : 0.62;
    } else {
      // disagg
      kvTransferMs = (kvSizeGB / pdLinkBwGBs) * 1000 + 2.5;
      maxItlMs = baseDecodeMs;
      ttftMs = fullPrefillMs + kvTransferMs;
      goodputRatio = pdLinkBwGBs >= 50 ? 0.98 : 0.70;
      numChunks = 1;
    }

    // Speculative Decoding calculations
    const expectedTokens =
      specAlpha >= 0.999
        ? specGamma + 1
        : (1 - Math.pow(specAlpha, specGamma + 1)) / (1 - specAlpha);
    const roundCost = specGamma * 0.08 + (1.0 + 0.03 * specGamma);
    const specSpeedup = expectedTokens / roundCost;
    const effectiveItlMs = specDecode ? maxItlMs / specSpeedup : maxItlMs;

    const sloBreached = maxItlMs > 50;

    let diagnosis = '';
    let diagnosisTone = 'emerald';
    if (schedPolicy === 'static') {
      diagnosis = `静态批处理有 ${(100 - goodputRatio * 100).toFixed(0)}% 算力在陪最慢请求“罚站”和补 Padding，ITL 高达 ${maxItlMs.toFixed(0)}ms，生产环境绝对禁止。`;
      diagnosisTone = 'rose';
    } else if (schedPolicy === 'continuous') {
      diagnosis = `突发 ${promptLen.toLocaleString()} tokens 长 Prompt 独占 GPU ${fullPrefillMs.toFixed(0)}ms，正在吐字的 ${activeDecodes} 个用户集体卡死 ${maxItlMs.toFixed(0)}ms（远超 50ms SLO 红线）！`;
      diagnosisTone = 'rose';
    } else if (schedPolicy === 'chunked') {
      if (sloBreached) {
        diagnosis = `Token Budget=${tokenBudget} 步子迈得太大！单块计算压垮 50ms 红线（ITL=${maxItlMs.toFixed(1)}ms），建议下调 Budget 至 2048 或 1024。`;
        diagnosisTone = 'amber';
      } else if (tokenBudget <= 512) {
        diagnosis = `Decode 极度丝滑（${maxItlMs.toFixed(1)}ms），但 Budget=512 把长 Prompt 切成了 ${numChunks} 片反复重读权重，首字 TTFT 拉长至 ${ttftMs.toFixed(0)}ms。`;
        diagnosisTone = 'amber';
      } else {
        diagnosis = `黄金平衡态！${promptLen.toLocaleString()} tokens 被切成 ${numChunks} 块混拼，每步 ≤50ms 红线（ITL=${maxItlMs.toFixed(1)}ms），单机即可斩获 ${(goodputRatio * 100).toFixed(0)}% Goodput。`;
        diagnosisTone = 'emerald';
      }
    } else {
      if (pdLinkBwGBs < 50) {
        diagnosis = `Decode 稳定在 ${maxItlMs.toFixed(1)}ms，但 100G 以太网搬运 ${kvSizeGB.toFixed(2)}GB KV Cache 产生 ${kvTransferMs.toFixed(1)}ms 边界税，TTFT 与机间开销飙升！`;
        diagnosisTone = 'amber';
      } else {
        diagnosis = `P/D 物理完全隔离！Decode 恒定 ${maxItlMs.toFixed(1)}ms 零毛刺，高速链路传 KV 仅耗 ${kvTransferMs.toFixed(1)}ms，达到 ${(goodputRatio * 100).toFixed(0)}% 极限 Goodput。`;
        diagnosisTone = 'emerald';
      }
    }

    // Build SVG Timeline Blocks (350ms window)
    const WINDOW_MS = 350;
    const TRACK_X0 = 126;
    const TRACK_W = 608;
    const msToX = (ms) => TRACK_X0 + (Math.min(WINDOW_MS, Math.max(0, ms)) / WINDOW_MS) * TRACK_W;
    const msToW = (ms) => Math.max(2, (Math.min(WINDOW_MS, Math.max(0, ms)) / WINDOW_MS) * TRACK_W);

    const prefillBlocks = [];
    const decodeTicks = [];
    let stallBar = null;

    if (schedPolicy === 'static') {
      // Initial batch waiting + padding + big prefill
      prefillBlocks.push({
        x: msToX(0),
        w: msToW(Math.min(WINDOW_MS, fullPrefillMs)),
        color: '#38BDF8',
        label: `Prefill (${fullPrefillMs.toFixed(0)}ms)`,
      });
      const padStart = Math.min(WINDOW_MS, fullPrefillMs);
      const padDur = Math.min(WINDOW_MS - padStart, baseDecodeMs * 3.2);
      if (padDur > 4) {
        prefillBlocks.push({
          x: msToX(padStart),
          w: msToW(padDur),
          color: '#475569',
          label: 'Padding/Tail 气泡空等',
        });
      }
      stallBar = {
        x: msToX(0),
        w: msToW(Math.min(WINDOW_MS, maxItlMs)),
        ms: maxItlMs,
      };
      for (let t = Math.min(WINDOW_MS - 12, maxItlMs); t < WINDOW_MS; t += baseDecodeMs) {
        decodeTicks.push({ x: msToX(t), w: msToW(10), color: '#10B981' });
      }
    } else if (schedPolicy === 'continuous') {
      // 2 normal decode ticks, then sudden 8K prefill stall, then normal ticks
      decodeTicks.push({ x: msToX(8), w: msToW(12), color: '#10B981' });
      decodeTicks.push({ x: msToX(8 + baseDecodeMs), w: msToW(12), color: '#10B981' });
      const stallStart = 8 + baseDecodeMs + 14;
      prefillBlocks.push({
        x: msToX(stallStart),
        w: msToW(Math.min(WINDOW_MS - stallStart, fullPrefillMs)),
        color: '#38BDF8',
        label: `突发 ${promptLen} tok 整块独占 (${fullPrefillMs.toFixed(0)}ms)`,
      });
      stallBar = {
        x: msToX(stallStart),
        w: msToW(Math.min(WINDOW_MS - stallStart, maxItlMs)),
        ms: maxItlMs,
      };
      const resumeT = stallStart + fullPrefillMs + 6;
      for (let t = resumeT; t < WINDOW_MS - 8; t += baseDecodeMs) {
        decodeTicks.push({ x: msToX(t), w: msToW(12), color: '#10B981' });
      }
    } else if (schedPolicy === 'chunked') {
      // Interleaved chunks & decode steps across window
      let t = 8;
      // 1 pre-arrival decode tick
      decodeTicks.push({ x: msToX(t), w: msToW(11), color: '#10B981' });
      t += baseDecodeMs;
      let placedChunks = 0;
      while (t < WINDOW_MS - 10 && placedChunks < numChunks) {
        const prefillPortion = Math.max(8, chunkStepMs * 0.56);
        const decPortion = Math.max(6, chunkStepMs * 0.34);
        prefillBlocks.push({
          x: msToX(t),
          w: msToW(Math.min(WINDOW_MS - t, prefillPortion)),
          color: maxItlMs > 50 ? '#F59E0B' : '#38BDF8',
          label: placedChunks === 0 && prefillPortion > 26 ? `C1 (${chunkStepMs.toFixed(0)}ms)` : '',
        });
        const decT = t + prefillPortion + 2;
        if (decT < WINDOW_MS - 4) {
          decodeTicks.push({
            x: msToX(decT),
            w: msToW(Math.min(WINDOW_MS - decT, decPortion)),
            color: maxItlMs > 50 ? '#F43F5E' : '#10B981',
          });
        }
        t += chunkStepMs;
        placedChunks += 1;
      }
      if (maxItlMs > 50) {
        stallBar = {
          x: msToX(8 + baseDecodeMs),
          w: msToW(chunkStepMs),
          ms: maxItlMs,
        };
      }
      while (t < WINDOW_MS - 10) {
        decodeTicks.push({ x: msToX(t), w: msToW(11), color: '#10B981' });
        t += baseDecodeMs;
      }
    } else {
      // disagg: P-node runs Prefill + amber KV Transfer, D-node ticks smoothly every baseDecodeMs
      prefillBlocks.push({
        x: msToX(8),
        w: msToW(Math.min(WINDOW_MS - 8, fullPrefillMs)),
        color: '#38BDF8',
        label: `P 节点 (${fullPrefillMs.toFixed(0)}ms)`,
      });
      const txStart = 8 + fullPrefillMs + 2;
      if (txStart < WINDOW_MS - 6) {
        prefillBlocks.push({
          x: msToX(txStart),
          w: msToW(Math.min(WINDOW_MS - txStart, kvTransferMs)),
          color: '#F59E0B',
          label: `KV 传输 ${kvTransferMs.toFixed(0)}ms`,
        });
      }
      for (let t = 8; t < WINDOW_MS - 10; t += baseDecodeMs) {
        decodeTicks.push({ x: msToX(t), w: msToW(11), color: '#10B981' });
      }
    }

    return {
      baseDecodeMs,
      fullPrefillMs,
      maxItlMs,
      ttftMs,
      goodputRatio,
      numChunks,
      chunkStepMs,
      kvSizeGB,
      kvTransferMs,
      expectedTokens,
      roundCost,
      specSpeedup,
      effectiveItlMs,
      sloBreached,
      diagnosis,
      diagnosisTone,
      prefillBlocks,
      decodeTicks,
      stallBar,
      WINDOW_MS,
      TRACK_X0,
      TRACK_W,
    };
  }, [
    schedPolicy,
    promptLen,
    activeDecodes,
    tokenBudget,
    pdLinkBwGBs,
    specDecode,
    specAlpha,
    specGamma,
  ]);

  // Mode B: 6-Step Capacity & $/1M-Token Calculation
  const capSim = useMemo(() => {
    const model = CAP_MODELS.find((m) => m.id === modelId) || CAP_MODELS[0];
    const gpu = CAP_GPUS.find((g) => g.id === gpuId) || CAP_GPUS[1];
    const prec = CAP_PRECISIONS.find((p) => p.id === precision) || CAP_PRECISIONS[0];

    // Step 1: Min TP cards (power of 2) & KV budget
    const weightsGB = model.paramsB * prec.bytes;
    const rawCards = Math.max(1, Math.ceil((weightsGB * 1.25) / (gpu.vramGB * 0.9)));
    let minTpCards = 1;
    while (minTpCards < rawCards) minTpCards *= 2;
    const instanceVramGB = minTpCards * gpu.vramGB;
    const overheadGB = Math.min(8, instanceVramGB * 0.05);
    const kvBudgetGB = Math.max(0, instanceVramGB * 0.9 - weightsGB - overheadGB);

    // Step 2: Single token KV bytes
    const kvBytesPerParam = prec.id === 'BF16' ? 2 : 1;
    const kvPerTokBytes = model.isMla
      ? model.L * 576 * kvBytesPerParam
      : 2 * model.L * model.nKv * model.dHead * kvBytesPerParam;
    const kvPerTokKiB = kvPerTokBytes / 1024;

    // Step 3: Memory-bounded max concurrency
    const avgCtxTokens = avgCtxK * 1024;
    const maxSeqsMem =
      kvBudgetGB > 0 ? Math.floor((kvBudgetGB * 1024 ** 3) / (kvPerTokBytes * avgCtxTokens)) : 0;

    // Step 4: SLO-bounded optimal batch & step latency
    const activeWeightsGB = model.activeParamsB * prec.bytes;
    const effBwGBs =
      gpu.bwGBs * minTpCards * (realEffPct / 100) * (minTpCards > 1 ? 0.92 : 1.0);
    const effPeakTflops = gpu.peakTf * minTpCards * (realEffPct / 100);

    const evalStep = (batch) => {
      const bytesReadGB = activeWeightsGB + (batch * avgCtxTokens * kvPerTokBytes) / 1e9;
      const tMemMs = (bytesReadGB / effBwGBs) * 1000;
      const stepFlops = 2 * model.activeParamsB * 1e9 * batch;
      const tCompMs = (stepFlops / (effPeakTflops * 1e12)) * 1000;
      const tStepMs = Math.max(tMemMs, tCompMs);
      return { tMemMs, tCompMs, tStepMs, isComputeBound: tCompMs > tMemMs };
    };

    let optBatch = 1;
    let optEval = evalStep(1);
    if (maxSeqsMem >= 1) {
      for (let b = 1; b <= maxSeqsMem; b += 1) {
        const res = evalStep(b);
        if (res.tStepMs <= sloTpotMs) {
          optBatch = b;
          optEval = res;
        } else {
          break;
        }
      }
    }
    const sloAchievable = maxSeqsMem >= 1 && optEval.tStepMs <= sloTpotMs;
    const limitingFactor =
      maxSeqsMem === 0
        ? '显存不足以容纳 1 条长上下文 KV'
        : optBatch < maxSeqsMem
        ? `撞上 ${sloTpotMs}ms TPOT 红线（受限于带宽/算力）`
        : '吃满 KV 显存池（Capacity-Bound）';

    // Step 5: Single instance Goodput (with Prefix Cache savings)
    const prefillTokensNet = avgCtxTokens * (1 - prefixHitPct / 100);
    const prefillShareFactor = 1 / (1 + (prefillTokensNet / 256) * 0.08);
    const instanceOutTps =
      maxSeqsMem === 0 ? 0 : (optBatch / (optEval.tStepMs / 1000)) * prefillShareFactor;
    const instanceQps = instanceOutTps / 256;

    // Step 6: Cluster sizing (70% peak utilization + 10% warm spare) & $/1M Output Tokens
    const activeInstances = Math.max(1, Math.ceil(targetQps / Math.max(0.01, instanceQps) / 0.7));
    const spareInstances = Math.max(1, Math.ceil(activeInstances * 0.1));
    const totalCards = (activeInstances + spareInstances) * minTpCards;
    const clusterHourlyUsd = totalCards * gpu.hourlyUsd;
    const actualDeliveredTps = targetQps * 256;
    const costPer1MOutputUsd = clusterHourlyUsd / ((actualDeliveredTps * 3600) / 1e6);

    return {
      model,
      gpu,
      prec,
      weightsGB,
      minTpCards,
      instanceVramGB,
      overheadGB,
      kvBudgetGB,
      kvPerTokBytes,
      kvPerTokKiB,
      avgCtxTokens,
      maxSeqsMem,
      effBwGBs,
      effPeakTflops,
      optBatch,
      optTStepMs: optEval.tStepMs,
      optTMemMs: optEval.tMemMs,
      optTCompMs: optEval.tCompMs,
      isComputeBound: optEval.isComputeBound,
      sloAchievable,
      limitingFactor,
      prefillShareFactor,
      instanceOutTps,
      instanceQps,
      activeInstances,
      spareInstances,
      totalCards,
      clusterHourlyUsd,
      actualDeliveredTps,
      costPer1MOutputUsd,
    };
  }, [modelId, gpuId, precision, avgCtxK, prefixHitPct, targetQps, sloTpotMs, realEffPct]);

  return (
    <div className="space-y-6">
      {/* Mode Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap p-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/80">
          <button
            type="button"
            onClick={() => setMode('scheduler')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              mode === 'scheduler'
                ? 'bg-white dark:bg-surface text-sky-600 dark:text-sky-400 shadow-sm border border-slate-200/80 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Gauge className="w-4 h-4" />
            <span>模式 A：生产调度时间轴（Chunked Prefill / P-D 分离 + 投机采样）</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('capacity')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              mode === 'capacity'
                ? 'bg-white dark:bg-surface text-emerald-600 dark:text-emerald-400 shadow-sm border border-slate-200/80 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>模式 B：6 步容量规划与 $/1M Token 成本算账台</span>
          </button>
        </div>

        <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
          {mode === 'scheduler'
            ? '基准环境：1× H100 (80GB) · 8B BF16 · 50ms ITL SLO 红线'
            : '6 层漏斗：拒绝拍脑袋，从卡数/KV 预算一路算到真实 $/1M Token'}
        </div>
      </div>

      {/* Live PCB Hardware Stage (Syncs with both Mode A and Mode B) */}
      <Lab11BoardSvg
        mode={mode}
        schedPolicy={schedPolicy}
        promptLen={promptLen}
        activeDecodes={activeDecodes}
        tokenBudget={tokenBudget}
        pdLinkBwGBs={pdLinkBwGBs}
        specDecode={specDecode}
        specAlpha={specAlpha}
        specGamma={specGamma}
        schedSim={schedSim}
        capSim={capSim}
        prefixHitPct={prefixHitPct}
        targetQps={targetQps}
        sloTpotMs={sloTpotMs}
      />

      {/* ================= MODE A: SCHEDULER TIMELINE ================= */}
      {mode === 'scheduler' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left Controls */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-5 sm:p-6 space-y-5 shadow-sm">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <Sliders className="w-4 h-4 text-sky-400" />
              <h2 className="font-bold text-base text-slate-900 dark:text-white">
                调度策略 & 突发负载控制台
              </h2>
            </div>

            {/* 4-in-1 Policy Cards */}
            <div className="space-y-2">
              <label className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                1. 选择推理引擎调度策略
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SCHED_POLICIES.map((p) => {
                  const active = schedPolicy === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSchedPolicy(p.id)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        active
                          ? 'border-sky-400 bg-sky-500/12 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {p.label}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-sky-600 dark:text-sky-400 mt-0.5">
                        {p.badge}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                        {p.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Burst Prompt Length */}
            <div className="space-y-2">
              <label className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                2. 突发长 Prompt 长度（刚进来的长文档请求）
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {PROMPT_LENGTHS.map((len) => (
                  <button
                    key={len}
                    type="button"
                    onClick={() => setPromptLen(len)}
                    className={`py-2 rounded-lg text-xs font-mono font-bold border transition-colors ${
                      promptLen === len
                        ? 'bg-sky-500 text-slate-950 border-sky-400'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {len >= 1024 ? `${len / 1024}K` : len}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Decode Concurrency Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                  3. 在线并发 Decode 用户数
                </label>
                <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-md border border-emerald-500/20">
                  {activeDecodes} 人正在吐字
                </span>
              </div>
              <input
                type="range"
                min={4}
                max={64}
                step={2}
                value={activeDecodes}
                onChange={(e) => setActiveDecodes(Number(e.target.value))}
                className="w-full silicon-slider bg-slate-200 dark:bg-slate-800"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-400">
                <span>4</span>
                <span>16</span>
                <span>32</span>
                <span>48</span>
                <span>64</span>
              </div>
            </div>

            {/* Policy-specific controls */}
            {schedPolicy === 'chunked' && (
              <div className="rounded-xl border border-sky-500/30 bg-sky-500/[0.06] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono font-bold text-sky-700 dark:text-sky-300">
                    Token Budget (--max-num-batched-tokens)
                  </label>
                  <span className="font-mono text-xs font-bold text-sky-600 dark:text-sky-400">
                    {schedSim.numChunks} 块
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {TOKEN_BUDGETS.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setTokenBudget(b)}
                      className={`py-1.5 rounded-lg text-xs font-mono font-bold border transition-colors ${
                        tokenBudget === b
                          ? 'bg-sky-500 text-slate-950 border-sky-400'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  越小越保住老用户流畅度，但切得太碎（如 512）会反复重读权重拉慢首字 TTFT。
                </p>
              </div>
            )}

            {schedPolicy === 'disagg' && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.06] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono font-bold text-amber-700 dark:text-amber-300">
                    跨节点 KV Cache 传输链路
                  </label>
                  <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
                    {schedSim.kvSizeGB.toFixed(2)} GB · {schedSim.kvTransferMs.toFixed(1)} ms
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {PD_LINKS.map((link) => (
                    <button
                      key={link.bw}
                      type="button"
                      onClick={() => setPdLinkBwGBs(link.bw)}
                      className={`px-3 py-2 rounded-lg text-xs font-mono flex items-center justify-between border transition-colors ${
                        pdLinkBwGBs === link.bw
                          ? 'bg-amber-500 text-slate-950 font-bold border-amber-400'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span>{link.label}</span>
                      <span>{link.spec}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Speculative Decoding Toggle Panel */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-violet-400" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    叠加投机采样（Speculative Decoding）
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSpecDecode((v) => !v)}
                  className={`px-3 py-1 rounded-full text-xs font-mono font-bold transition-colors ${
                    specDecode
                      ? 'bg-violet-500 text-white'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {specDecode ? '已开启 ON' : '未开启 OFF'}
                </button>
              </div>

              {specDecode && (
                <div className="space-y-3 pt-1">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-300">大模型接收率 α</span>
                      <span className="font-mono font-bold text-violet-600 dark:text-violet-300">
                        α = {specAlpha.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.3}
                      max={0.95}
                      step={0.05}
                      value={specAlpha}
                      onChange={(e) => setSpecAlpha(Number(e.target.value))}
                      className="w-full silicon-slider bg-slate-200 dark:bg-slate-800"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-300">小模型草稿步长 γ</span>
                      <span className="font-mono font-bold text-violet-600 dark:text-violet-300">
                        γ = {specGamma} 步
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={8}
                      step={1}
                      value={specGamma}
                      onChange={(e) => setSpecGamma(Number(e.target.value))}
                      className="w-full silicon-slider bg-slate-200 dark:bg-slate-800"
                    />
                  </div>

                  <div
                    className={`rounded-lg border px-3 py-2 text-xs font-mono ${
                      schedSim.specSpeedup < 1.0
                        ? 'border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-300'
                        : schedSim.specSpeedup >= 1.5
                        ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                        : 'border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    <div>
                      期望每轮产出 {schedSim.expectedTokens.toFixed(2)} tok · 净加速{' '}
                      {schedSim.specSpeedup.toFixed(2)}×
                    </div>
                    {schedSim.specSpeedup < 1.0 && (
                      <div className="mt-1 font-sans text-[11px]">
                        ⚠️ 接受率过低 + 草稿过长反致变慢！白跑小模型还多付验证开销。
                      </div>
                    )}
                    <div className="mt-1 text-[11px] opacity-90">
                      等效单字体感 ITL：{schedSim.effectiveItlMs.toFixed(1)} ms
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right SVG Timeline & KPIs */}
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-5 sm:p-6 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-sky-400" />
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    GPU 计算时间轴解剖（350ms 实时切片）
                  </h3>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-mono font-bold border ${
                    schedSim.sloBreached
                      ? 'border-rose-500/40 bg-rose-500/10 text-rose-500'
                      : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
                  }`}
                >
                  {schedSim.sloBreached ? '🚨 ITL 违约 (>50ms)' : '✅ ITL 达标 (≤50ms)'}
                </span>
              </div>

              {/* Inline SVG Timeline */}
              <div className="rounded-xl bg-term border border-slate-800 p-3 overflow-x-auto">
                <svg
                  viewBox="0 0 760 210"
                  className="w-full h-auto min-w-[540px] select-none"
                >
                  {/* Time grid ticks */}
                  {[0, 50, 100, 150, 200, 250, 300, 350].map((ms) => {
                    const x = schedSim.TRACK_X0 + (ms / schedSim.WINDOW_MS) * schedSim.TRACK_W;
                    return (
                      <g key={ms}>
                        <line
                          x1={x}
                          y1={16}
                          x2={x}
                          y2={132}
                          stroke="#1E293B"
                          strokeWidth="1"
                          strokeDasharray={ms === 50 ? '3 3' : undefined}
                        />
                        <text
                          x={x}
                          y={146}
                          textAnchor="middle"
                          fill="#64748B"
                          fontSize="9.5"
                          fontFamily="monospace"
                        >
                          {ms}ms
                        </text>
                      </g>
                    );
                  })}

                  {/* Track 1 Label & Lane */}
                  <text x={12} y={42} fill="#38BDF8" fontSize="11" fontWeight="bold">
                    Track 1: 新长请求
                  </text>
                  <text x={12} y={56} fill="#64748B" fontSize="9.5" fontFamily="monospace">
                    Prefill / KV 搬运
                  </text>
                  <rect
                    x={schedSim.TRACK_X0}
                    y={24}
                    width={schedSim.TRACK_W}
                    height={38}
                    rx={6}
                    fill="#0B1120"
                    stroke="#1E293B"
                  />
                  {schedSim.prefillBlocks.map((b, idx) => (
                    <g key={`p-${idx}`}>
                      <rect
                        x={b.x}
                        y={29}
                        width={b.w}
                        height={28}
                        rx={4}
                        fill={b.color}
                        opacity={0.9}
                      />
                      {b.label && b.w > 64 && (
                        <text
                          x={b.x + 6}
                          y={47}
                          fill="#050811"
                          fontSize="10"
                          fontWeight="bold"
                          fontFamily="monospace"
                        >
                          {b.label}
                        </text>
                      )}
                    </g>
                  ))}

                  {/* Track 2 Label & Lane */}
                  <text x={12} y={96} fill="#10B981" fontSize="11" fontWeight="bold">
                    Track 2: 在线 Decode
                  </text>
                  <text x={12} y={110} fill="#64748B" fontSize="9.5" fontFamily="monospace">
                    {activeDecodes} 用户吐字拍点
                  </text>
                  <rect
                    x={schedSim.TRACK_X0}
                    y={78}
                    width={schedSim.TRACK_W}
                    height={38}
                    rx={6}
                    fill="#0B1120"
                    stroke="#1E293B"
                  />
                  {schedSim.stallBar && (
                    <g>
                      <rect
                        x={schedSim.stallBar.x}
                        y={82}
                        width={schedSim.stallBar.w}
                        height={30}
                        rx={4}
                        fill="#F43F5E"
                        opacity={0.28}
                        stroke="#F43F5E"
                        strokeWidth="1.5"
                      />
                      <text
                        x={schedSim.stallBar.x + Math.min(schedSim.stallBar.w / 2, 120)}
                        y={101}
                        textAnchor="middle"
                        fill="#FDA4AF"
                        fontSize="10"
                        fontWeight="bold"
                        fontFamily="monospace"
                      >
                        {`🚨 ITL 毛刺 ${schedSim.maxItlMs.toFixed(0)}ms (>50ms 违约!)`}
                      </text>
                    </g>
                  )}
                  {schedSim.decodeTicks.map((d, idx) => (
                    <rect
                      key={`d-${idx}`}
                      x={d.x}
                      y={84}
                      width={d.w}
                      height={26}
                      rx={3}
                      fill={d.color}
                    />
                  ))}

                  {/* Track 3: 50ms SLO Redline Meter */}
                  <text x={12} y={178} fill="#E2E8F0" fontSize="11" fontWeight="bold">
                    Track 3: 50ms 红线对比
                  </text>
                  <text x={12} y={192} fill="#64748B" fontSize="9.5" fontFamily="monospace">
                    Max ITL = {schedSim.maxItlMs.toFixed(1)}ms
                  </text>
                  <rect
                    x={schedSim.TRACK_X0}
                    y={166}
                    width={schedSim.TRACK_W}
                    height={24}
                    rx={6}
                    fill="#0B1120"
                    stroke="#1E293B"
                  />
                  <rect
                    x={schedSim.TRACK_X0 + 2}
                    y={169}
                    width={Math.min(
                      schedSim.TRACK_W - 4,
                      Math.max(8, (schedSim.maxItlMs / schedSim.WINDOW_MS) * schedSim.TRACK_W)
                    )}
                    height={18}
                    rx={4}
                    fill={schedSim.sloBreached ? '#F43F5E' : '#10B981'}
                    opacity={0.88}
                  />
                  {/* 50ms SLO Marker */}
                  <line
                    x1={schedSim.TRACK_X0 + (50 / schedSim.WINDOW_MS) * schedSim.TRACK_W}
                    y1={160}
                    x2={schedSim.TRACK_X0 + (50 / schedSim.WINDOW_MS) * schedSim.TRACK_W}
                    y2={196}
                    stroke="#F59E0B"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                  <text
                    x={schedSim.TRACK_X0 + (50 / schedSim.WINDOW_MS) * schedSim.TRACK_W + 6}
                    y={182}
                    fill="#FBBF24"
                    fontSize="10"
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    50ms SLO 红线
                  </text>
                </svg>
              </div>

              {/* 4 KPI Cards */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div
                  className={`rounded-xl border p-3.5 ${
                    schedSim.sloBreached
                      ? 'border-rose-500/40 bg-rose-500/10'
                      : 'border-emerald-500/40 bg-emerald-500/10'
                  }`}
                >
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    最大单字间隔 ITL P99
                  </div>
                  <div
                    className={`text-xl font-mono font-extrabold mt-1 ${
                      schedSim.sloBreached
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {schedSim.maxItlMs.toFixed(1)} ms
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                    {specDecode
                      ? `投机后体感 ${schedSim.effectiveItlMs.toFixed(1)}ms`
                      : `基准 Decode ${schedSim.baseDecodeMs.toFixed(1)}ms`}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3.5">
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    长请求首字 TTFT
                  </div>
                  <div className="text-xl font-mono font-extrabold text-sky-600 dark:text-sky-400 mt-1">
                    {schedSim.ttftMs.toFixed(0)} ms
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                    {schedPolicy === 'chunked'
                      ? `切为 ${schedSim.numChunks} 个 Chunk`
                      : schedPolicy === 'disagg'
                      ? `含 ${schedSim.kvTransferMs.toFixed(1)}ms KV 税`
                      : `纯 Prefill ${schedSim.fullPrefillMs.toFixed(0)}ms`}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3.5">
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    SLO 有效产出 Goodput
                  </div>
                  <div className="text-xl font-mono font-extrabold text-slate-900 dark:text-white mt-1">
                    {(schedSim.goodputRatio * 100).toFixed(0)}%
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                    达标请求的真实算力占比
                  </div>
                </div>

                <div
                  className={`rounded-xl border p-3.5 ${
                    schedSim.diagnosisTone === 'rose'
                      ? 'border-rose-500/40 bg-rose-500/10'
                      : schedSim.diagnosisTone === 'amber'
                      ? 'border-amber-500/40 bg-amber-500/10'
                      : 'border-emerald-500/40 bg-emerald-500/10'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200">
                    {schedSim.diagnosisTone === 'emerald' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    ) : schedSim.diagnosisTone === 'amber' ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                    ) : (
                      <AlertOctagon className="w-3.5 h-3.5 text-rose-500" />
                    )}
                    <span>实时工程诊断</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-200 mt-1">
                    {schedSim.diagnosis}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODE B: 6-STEP CAPACITY & COST ================= */}
      {mode === 'capacity' && (
        <div className="space-y-6">
          {/* Controls Panel */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-5 sm:p-6 space-y-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-emerald-400" />
                <h2 className="font-bold text-base text-slate-900 dark:text-white">
                  集群参数 & 业务流量输入台
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                假设单请求平均输出 256 tokens · 含 70% 峰谷余量与 10% 热备冗余
              </span>
            </div>

            {/* Model, GPU, Precision Pills */}
            <div className="grid lg:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                  目标模型架构
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {CAP_MODELS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setModelId(m.id)}
                      className={`px-2.5 py-2 rounded-lg text-xs font-mono font-bold border text-left transition-colors ${
                        modelId === m.id
                          ? 'bg-sky-500 text-slate-950 border-sky-400'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                  加速卡型号（含单卡小时云租金）
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {CAP_GPUS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGpuId(g.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold border transition-colors ${
                        gpuId === g.id
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {g.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                  权重 & KV 量化精度
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {CAP_PRECISIONS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPrecision(p.id)}
                      className={`py-2 rounded-lg text-xs font-mono font-bold border transition-colors ${
                        precision === p.id
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 5 Sliders */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-1">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300">平均上下文</span>
                  <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
                    {avgCtxK}K tok
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={128}
                  step={1}
                  value={avgCtxK}
                  onChange={(e) => setAvgCtxK(Number(e.target.value))}
                  className="w-full silicon-slider bg-slate-200 dark:bg-slate-800"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300">前缀缓存命中率</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {prefixHitPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={95}
                  step={5}
                  value={prefixHitPct}
                  onChange={(e) => setPrefixHitPct(Number(e.target.value))}
                  className="w-full silicon-slider bg-slate-200 dark:bg-slate-800"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300">目标峰值流量</span>
                  <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                    {targetQps} req/s
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={200}
                  step={1}
                  value={targetQps}
                  onChange={(e) => setTargetQps(Number(e.target.value))}
                  className="w-full silicon-slider bg-slate-200 dark:bg-slate-800"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300">TPOT SLO 红线</span>
                  <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                    {sloTpotMs} ms
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  step={5}
                  value={sloTpotMs}
                  onChange={(e) => setSloTpotMs(Number(e.target.value))}
                  className="w-full silicon-slider bg-slate-200 dark:bg-slate-800"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300">硬件实效 MBU</span>
                  <span className="font-mono font-bold text-violet-600 dark:text-violet-400">
                    {realEffPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={85}
                  step={1}
                  value={realEffPct}
                  onChange={(e) => setRealEffPct(Number(e.target.value))}
                  className="w-full silicon-slider bg-slate-200 dark:bg-slate-800"
                />
              </div>
            </div>
          </div>

          {/* 6 Numbered Step Cards */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* STEP 1 */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-5 space-y-2 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-600 dark:text-sky-400 text-[11px] font-mono font-bold">
                  STEP 1 · 最小实例卡数与 KV 预算
                </span>
              </div>
              <div className="text-2xl font-mono font-extrabold text-slate-900 dark:text-white">
                {capSim.minTpCards} 卡/实例 · 留 {capSim.kvBudgetGB.toFixed(2)} GB KV
              </div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/80 rounded-lg px-2.5 py-1.5">
                {capSim.instanceVramGB}G × 0.9 - {capSim.weightsGB.toFixed(1)}G 权重 -{' '}
                {capSim.overheadGB.toFixed(1)}G 运行态 = {capSim.kvBudgetGB.toFixed(2)} GB
              </div>
            </div>

            {/* STEP 2 */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-5 space-y-2 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-600 dark:text-sky-400 text-[11px] font-mono font-bold">
                  STEP 2 · 单 Token KV 体积
                </span>
              </div>
              <div className="text-2xl font-mono font-extrabold text-slate-900 dark:text-white">
                {capSim.kvPerTokKiB.toFixed(1)} KiB / tok
              </div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/80 rounded-lg px-2.5 py-1.5">
                {capSim.model.isMla
                  ? `MLA 压缩: ${capSim.model.L}L × 576 × ${precision === 'BF16' ? 2 : 1}B = ${capSim.kvPerTokBytes.toLocaleString()} B`
                  : `GQA: 2 × ${capSim.model.L}L × ${capSim.model.nKv}kv × ${capSim.model.dHead}d × ${precision === 'BF16' ? 2 : 1}B`}
              </div>
            </div>

            {/* STEP 3 */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-5 space-y-2 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-mono font-bold">
                  STEP 3 · 显存上限并发
                </span>
              </div>
              <div className="text-2xl font-mono font-extrabold text-slate-900 dark:text-white">
                {capSim.maxSeqsMem} 条并发请求
              </div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/80 rounded-lg px-2.5 py-1.5">
                floor({capSim.kvBudgetGB.toFixed(1)} GiB / ({capSim.kvPerTokKiB.toFixed(1)} KiB ×{' '}
                {capSim.avgCtxTokens}))
              </div>
            </div>

            {/* STEP 4 */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-5 space-y-2 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[11px] font-mono font-bold">
                  STEP 4 · SLO 约束最大并发 & 步长
                </span>
              </div>
              <div className="text-2xl font-mono font-extrabold text-slate-900 dark:text-white">
                Batch = {capSim.optBatch} · {capSim.optTStepMs.toFixed(1)} ms/tok
              </div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/80 rounded-lg px-2.5 py-1.5">
                {capSim.limitingFactor} · 实效 {capSim.effBwGBs.toFixed(0)} GB/s
              </div>
            </div>

            {/* STEP 5 */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-5 space-y-2 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-mono font-bold">
                  STEP 5 · 单实例 Goodput
                </span>
              </div>
              <div className="text-2xl font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                {capSim.instanceOutTps.toFixed(0)} tok/s ({capSim.instanceQps.toFixed(2)} req/s)
              </div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/80 rounded-lg px-2.5 py-1.5">
                Prefix 命中 {prefixHitPct}% → Prefill 折损后留存 {(capSim.prefillShareFactor * 100).toFixed(1)}%
              </div>
            </div>

            {/* STEP 6 */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-5 space-y-2 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[11px] font-mono font-bold">
                  STEP 6 · 集群总卡数 & 真实单价
                </span>
              </div>
              <div className="text-2xl font-mono font-extrabold text-rose-600 dark:text-rose-400">
                {capSim.totalCards} 卡 · ${capSim.costPer1MOutputUsd.toFixed(2)} / 1M
              </div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/80 rounded-lg px-2.5 py-1.5">
                {capSim.activeInstances} 在线实例 + {capSim.spareInstances} 热备 × {capSim.minTpCards} 卡
              </div>
            </div>
          </div>

          {/* Bottom 6-Layer Efficiency Ladder Summary Bar */}
          <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-sky-500/[0.06] via-emerald-500/[0.06] to-amber-500/[0.06] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                <Coins className="w-4 h-4" />
                <span>6 层效率漏斗总结（6-Layer Efficiency Ladder）</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                承接 <span className="font-mono font-bold">{targetQps} req/s</span>（约{' '}
                <span className="font-mono font-bold">{capSim.actualDeliveredTps.toLocaleString()} out tok/s</span>）业务峰值：共需{' '}
                <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
                  {capSim.totalCards} 张 {capSim.gpu.name}
                </span>
                （含 {capSim.activeInstances} 活跃 + {capSim.spareInstances} 热备实例，70% 峰谷水位）。
                {!capSim.sloAchievable && (
                  <span className="ml-2 text-rose-500 font-bold">
                    ⚠️ 当前配置单卡/实例无法满足 {sloTpotMs}ms SLO，请换更大显存卡或提高 TPOT 红线！
                  </span>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 shrink-0">
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-well px-4 py-2.5">
                <div className="text-[10px] font-mono text-slate-500">集群小时租金</div>
                <div className="text-lg font-mono font-extrabold text-slate-900 dark:text-white">
                  ${capSim.clusterHourlyUsd.toFixed(2)} / hr
                </div>
              </div>
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5">
                <div className="text-[10px] font-mono text-emerald-700 dark:text-emerald-300">
                  真实每百万输出 Token 成本
                </div>
                <div className="text-lg font-mono font-extrabold text-emerald-700 dark:text-emerald-300">
                  ${capSim.costPer1MOutputUsd.toFixed(2)} / 1M Output Tokens
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
