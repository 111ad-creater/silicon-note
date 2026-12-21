import React, { useState, useMemo, useEffect } from 'react';
import {
  Cpu,
  Sliders,
  Flame,
  HardDrive,
  AlertOctagon,
  CheckCircle2,
  Sparkles,
  Thermometer,
  Zap,
  ShieldAlert,
  ArrowRight,
  Power,
} from 'lucide-react';
import Lab9ModeABoardSvg from './boards/Lab9ModeABoardSvg';

const STORAGE_MODES = [
  {
    id: '25d_hbm',
    label: '2.5D HBM3e',
    bwTBs: 3.35,
    moveEnergyPct: 58,
    thermalRisk: '中（散热片直触逻辑芯片）',
    summary: '生态最成熟、通用性强，但数据从 HBM 搬进核心仍吃掉过半能耗。',
  },
  {
    id: '3d_ic',
    label: '3D IC 垂直堆叠',
    bwTBs: 6.8,
    moveEnergyPct: 26,
    thermalRisk: '高（夹心层局部热点易蓄热）',
    summary: 'TSV 硅通孔缩短互连距离、能效飞跃，但必须警惕多层垂直堆叠的夹心层热点！',
  },
  {
    id: 'cim',
    label: '存算一体 CIM',
    bwTBs: 12.0,
    moveEnergyPct: 8,
    thermalRisk: '中（需联合建模噪声与精度）',
    summary: '在存储阵列内原地完成乘加，几乎消灭权重搬运能耗，需用 Co-Simulation 盯紧算法精度。',
  },
];

const COOLING_LEVELS = [
  { id: 'weak', label: '积灰弱风冷', rth: 0.165 },
  { id: 'air', label: '标准风冷', rth: 0.115 },
  { id: 'liquid', label: '冷板液冷', rth: 0.068 },
];

const POWER_CAPS = [300, 470, 600, 750];

export default function Lab9ArchDvfs({ preset, presetNonce, onOpenLab }) {
  const [mode, setMode] = useState('arch'); // 'arch' | 'os_dvfs'

  // Mode A: GPU Golden Model & 3D Storage PPA
  const [archPreset, setArchPreset] = useState('llama70b'); // 'llama70b' | 'storage3d'
  const [storageMode, setStorageMode] = useState('25d_hbm');
  const [tensorTflops, setTensorTflops] = useState(989);
  const [sramMb, setSramMb] = useState(64);
  const [memBwTBs, setMemBwTBs] = useState(3.35);

  // Mode B: OS Transfer & DVFS Thermal Throttling
  const [pinnedMem, setPinnedMem] = useState(false);
  const [numaBind, setNumaBind] = useState(false);
  const [voltageV, setVoltageV] = useState(1.0);
  const [freqGHz, setFreqGHz] = useState(1.8);
  const [coolingId, setCoolingId] = useState('air');
  const [powerCapW, setPowerCapW] = useState(470);

  useEffect(() => {
    if (!preset) return;
    if (preset.mode === 'arch' || preset.mode === 'os_dvfs') {
      setMode(preset.mode);
    }
    if (preset.subPreset === 'storage_3d_cim') {
      setMode('arch');
      setArchPreset('storage3d');
      setStorageMode('3d_ic');
      setMemBwTBs(6.8);
    } else if (preset.subPreset === 'gpu_golden_model') {
      setMode('arch');
      setArchPreset('llama70b');
    } else if (preset.subPreset === 'os_dma_numa') {
      setMode('os_dvfs');
      if (typeof preset.pinned === 'boolean') setPinnedMem(preset.pinned);
      if (typeof preset.numa === 'boolean') setNumaBind(preset.numa);
    } else if (preset.subPreset === 'dvfs_thermal') {
      setMode('os_dvfs');
      if (typeof preset.voltage === 'number') setVoltageV(preset.voltage);
      if (typeof preset.freq === 'number') setFreqGHz(preset.freq);
      if (typeof preset.powerCapW === 'number') setPowerCapW(preset.powerCapW);
      if (preset.coolingId) setCoolingId(preset.coolingId);
    }
  }, [preset, presetNonce]);

  const archSim = useMemo(() => {
    // Estimate PPA for Die Area (mm2) & TDP (W)
    const computeAreaMm2 = 180 + (tensorTflops / 2000) * 320;
    const sramAreaMm2 = (sramMb / 256) * 210;
    const ioAreaMm2 = 60 + (memBwTBs / 8.0) * 110;
    const totalAreaMm2 = computeAreaMm2 + sramAreaMm2 + ioAreaMm2;
    const estTdpW = 140 + (tensorTflops / 2000) * 420 + (memBwTBs / 8.0) * 180 + (sramMb / 256) * 60;

    // Hot Path Breakdown for Llama-70B Decode (Batch=16, 4K ctx)
    const gemmMs = (4200 / tensorTflops) * 1.4;
    const attnMs = (2400 / tensorTflops) * (128 / Math.max(32, sramMb));
    const elemMs = 1.6 * (3.35 / Math.max(1.0, memBwTBs));
    const hbmWaitMs = Math.max(0.8, (22.0 / memBwTBs) * (1 - Math.min(0.45, (sramMb - 16) / 480)));
    const totalMs = gemmMs + attnMs + elemMs + hbmWaitMs;

    const pctGemm = (gemmMs / totalMs) * 100;
    const pctAttn = (attnMs / totalMs) * 100;
    const pctElem = (elemMs / totalMs) * 100;
    const pctWait = (hbmWaitMs / totalMs) * 100;

    let advice = '';
    if (pctWait > 55 && tensorTflops > 800) {
      advice = `严重 Memory-Bound！HBM/DMA 搬运等待占了 ${pctWait.toFixed(0)}% 耗时，算力已严重过剩——再堆 Tensor Core 几乎零收益，应把硅片面积拿去增大片上 SRAM 或升级 HBM 带宽！`;
    } else if (sramMb < 48) {
      advice = '片上 SRAM 偏小导致 Attention 反复进出 HBM，建议将 SRAM 扩至 64MB+ 以吃下分块 Tiling 复用红利。';
    } else if (totalAreaMm2 > 780) {
      advice = `警告：估算总面积 ${totalAreaMm2.toFixed(0)} mm² 逼近单光罩极限（858 mm²），良率将急剧下滑，需考虑 Chiplet 拆芯粒方案！`;
    } else {
      advice = `PPA 架构配比均衡！算力、片上 SRAM 与显存带宽匹配良好，预估 Decode 吞吐可达 ${(1000 / totalMs * 16).toFixed(0)} tok/s（16 并发）。`;
    }

    const activeStorage = STORAGE_MODES.find((s) => s.id === storageMode) || STORAGE_MODES[0];

    return {
      computeAreaMm2,
      sramAreaMm2,
      ioAreaMm2,
      totalAreaMm2,
      estTdpW,
      totalMs,
      pctGemm,
      pctAttn,
      pctElem,
      pctWait,
      advice,
      activeStorage,
    };
  }, [tensorTflops, sramMb, memBwTBs, storageMode]);

  const osDvfsSim = useMemo(() => {
    // OS Transfer
    const h2dBwGBs = 11 + (pinnedMem ? 21 : 0) + (numaBind ? 20 : 0); // 11 -> 32 -> 52 GB/s
    const bubblePct = 42 - (pinnedMem ? 18 : 0) - (numaBind ? 19 : 0); // 42% -> 5%

    // DVFS Power: P = alpha * C * V^2 * f + leakage
    const cooling = COOLING_LEVELS.find((c) => c.id === coolingId) || COOLING_LEVELS[1];
    const ambientC = 32;
    const dynPowerW = 240 * (voltageV / 0.95) ** 2 * (freqGHz / 1.5);
    const staticLeakW = 35 * Math.exp((voltageV - 0.85) * 1.8);
    const rawPowerW = dynPowerW + staticLeakW;

    // Layer 2: PSU Power Capping compresses available frequency when demand exceeds PSU cap
    const isPowerCapped = rawPowerW > powerCapW;
    const availDynW = Math.max(20, powerCapW - staticLeakW);
    const powerScale = isPowerCapped ? Math.min(1, availDynW / Math.max(1, dynPowerW)) : 1;
    const powerCapFreqGHz = isPowerCapped ? Math.max(0.5, freqGHz * powerScale) : freqGHz;
    const cappedPowerW = Math.min(rawPowerW, powerCapW);

    // Thermal capacity benchmarks (W that can be dissipated before 85C / 105C)
    const coolingCap85W = (85 - ambientC) / cooling.rth;
    const coolingCap105W = (105 - ambientC) / cooling.rth;
    const junctionTempC = ambientC + cappedPowerW * cooling.rth;

    // Layer 3: Thermal throttling (>85C) & shutdown (>=105C)
    const isShutdown = junctionTempC >= 105;
    const isThrottling = !isShutdown && junctionTempC > 85;
    const effectiveFreqGHz = isShutdown
      ? 0
      : isThrottling
        ? Math.max(0.6, powerCapFreqGHz * (1 - Math.min(0.45, (junctionTempC - 85) * 0.025)))
        : powerCapFreqGHz;
    const relThroughputPct = isShutdown ? 0 : (effectiveFreqGHz / 1.8) * 100;

    // Plain-Chinese action recommendation: PSU first vs Cooling first?
    let diagnosis = {
      tone: 'ok',
      badge: '运行健康',
      title: '供电与散热双双充裕，频率跑满',
      action: '当前处于甜点区，目标频率完全释放。如果想继续压榨算力，可以同步观察供电余量与 85℃ 散热红线。',
    };
    if (isShutdown) {
      diagnosis = {
        tone: 'shutdown',
        badge: '🛑 过热停机',
        title: '结温突破 105℃ 保护线，芯片强制停机！',
        action: '先别管补电源！立刻加强散热（切冷板液冷）或大幅降低电压 V（V 是二次方产热），把结温压回 85℃ 以下才能重新开机。',
      };
    } else if (isPowerCapped && isThrottling) {
      diagnosis = {
        tone: 'thermal',
        badge: '双墙夹击',
        title: '⚡ 供电墙压频 + 🚨 温度墙降频同时触发！',
        action: '答案：先加强散热（或降压），再补电源！如果现在盲目加电源，多出来的功率只会变成废热，触发更狠的降频甚至停机。',
      };
    } else if (isPowerCapped) {
      diagnosis = {
        tone: 'power',
        badge: '⚡ 供电受限',
        title: '功率不够，正在压低可用频率！',
        action: `答案：优先补电源！温度还很凉爽（${junctionTempC.toFixed(1)}℃），但需求功耗 ${rawPowerW.toFixed(0)}W 撞到了 ${powerCapW}W 上限，补足电源就能立刻释放 ${freqGHz.toFixed(2)} GHz。`,
      };
    } else if (isThrottling) {
      diagnosis = {
        tone: 'thermal',
        badge: '🚨 热节流降频',
        title: '结温突破 85℃ 红线，硬件强行降频保命！',
        action: '答案：优先加强散热（或微降电压 V），别再换大电源！供电其实还有余量，此刻加频率或补电源只会越来越烫。',
      };
    } else if (cappedPowerW > coolingCap85W * 0.88) {
      diagnosis = {
        tone: 'warn',
        badge: '逼近温度墙',
        title: '快贴近 85℃ 热节流红线了',
        action: '若要继续拉高频率，建议先升级散热风道或换冷板液冷，避免踩进热节流悬崖。',
      };
    } else if (rawPowerW > powerCapW * 0.88) {
      diagnosis = {
        tone: 'warn',
        badge: '逼近供电墙',
        title: '快吃满当前电源上限了',
        action: '温度尚有余量，继续提频前建议先提高供电上限（PSU Power Cap），否则会被压低可用频率。',
      };
    }

    return {
      h2dBwGBs,
      bubblePct,
      rawPowerW,
      cappedPowerW,
      coolingCap85W,
      coolingCap105W,
      junctionTempC,
      isPowerCapped,
      isThrottling,
      isShutdown,
      powerCapFreqGHz,
      effectiveFreqGHz,
      relThroughputPct,
      cooling,
      diagnosis,
    };
  }, [pinnedMem, numaBind, voltageV, freqGHz, coolingId, powerCapW]);

  const applyStorageChoice = (s) => {
    setStorageMode(s.id);
    setMemBwTBs(Math.min(8.0, s.bwTBs));
  };

  return (
    <div className="space-y-6">
      {/* Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/80">
          <button
            type="button"
            onClick={() => setMode('arch')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
              mode === 'arch'
                ? 'bg-sky-500 text-slate-950 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Mode A · GPU 架构建模 (Golden Model & 3D 存储)
          </button>
          <button
            type="button"
            onClick={() => setMode('os_dvfs')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
              mode === 'os_dvfs'
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Mode B · OS 搬运与 DVFS 热节流排障台
          </button>
        </div>

        {mode === 'arch' && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setArchPreset('llama70b');
                setTensorTflops(989);
                setSramMb(64);
                setMemBwTBs(3.35);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                archPreset === 'llama70b'
                  ? 'border-sky-400 bg-sky-500/12 text-sky-700 dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              预设：Llama-70B Decode
            </button>
            <button
              type="button"
              onClick={() => {
                setArchPreset('storage3d');
                setStorageMode('3d_ic');
                setMemBwTBs(6.8);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                archPreset === 'storage3d'
                  ? 'border-emerald-400 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              预设：2.5D HBM vs 3D 堆叠 vs 存算一体
            </button>
          </div>
        )}
      </div>

      {/* ==================== MODE A ==================== */}
      {mode === 'arch' && (
        <div className="space-y-6">
          {/* Live Die Floorplan & 2.5D/3D/CIM Packaging Cross-Section PCB Theater */}
          <Lab9ModeABoardSvg
            tensorTflops={tensorTflops}
            sramMb={sramMb}
            memBwTBs={memBwTBs}
            storageMode={storageMode}
            archSim={archSim}
          />

          {archPreset === 'storage3d' && (
            <div className="grid md:grid-cols-3 gap-4">
              {STORAGE_MODES.map((s) => {
                const active = storageMode === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => applyStorageChoice(s)}
                    className={`text-left rounded-2xl border p-4 space-y-2 transition-all ${
                      active
                        ? 'border-emerald-400 bg-emerald-500/10 shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-surface hover:border-sky-400/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-slate-900 dark:text-white">{s.label}</span>
                      <span className="font-mono text-xs font-bold text-sky-500">{s.bwTBs} TB/s</span>
                    </div>
                    <div className="text-xs font-mono text-amber-600 dark:text-amber-400">
                      搬运能耗占比：{s.moveEnergyPct}% · 热密度：{s.thermalRisk}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{s.summary}</p>
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Left Sliders */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-5 sm:p-6 space-y-5 shadow-sm">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <Sliders className="w-4 h-4 text-sky-400" />
                <h2 className="font-bold text-base text-slate-900 dark:text-white">
                  Golden Model 架构参数滑块
                </h2>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs sm:text-sm">
                  <span className="font-medium text-slate-700 dark:text-slate-200">Tensor Core 峰值算力</span>
                  <span className="font-mono font-bold text-sky-500">{tensorTflops} TFLOPS</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={2000}
                  step={50}
                  value={tensorTflops}
                  onChange={(e) => setTensorTflops(Number(e.target.value))}
                  className="w-full silicon-slider bg-slate-200 dark:bg-slate-800"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs sm:text-sm">
                  <span className="font-medium text-slate-700 dark:text-slate-200">片上 SRAM 共享缓存容量</span>
                  <span className="font-mono font-bold text-emerald-500">{sramMb} MB</span>
                </div>
                <input
                  type="range"
                  min={16}
                  max={256}
                  step={8}
                  value={sramMb}
                  onChange={(e) => setSramMb(Number(e.target.value))}
                  className="w-full silicon-slider bg-slate-200 dark:bg-slate-800"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs sm:text-sm">
                  <span className="font-medium text-slate-700 dark:text-slate-200">显存总带宽 (HBM / 3D 存储)</span>
                  <span className="font-mono font-bold text-amber-500">{memBwTBs.toFixed(2)} TB/s</span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={8.0}
                  step={0.15}
                  value={memBwTBs}
                  onChange={(e) => setMemBwTBs(Number(e.target.value))}
                  className="w-full silicon-slider bg-slate-200 dark:bg-slate-800"
                />
              </div>
            </div>

            {/* Right PPA + Hot Path */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-5 sm:p-6 space-y-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Cpu className="w-5 h-5 text-sky-400" />
                    <h3 className="font-bold text-base text-slate-900 dark:text-white">
                      PPA 估算与算子热路径（Hot Path）拆解
                    </h3>
                  </div>
                  <span className="font-mono text-xs text-slate-500">
                    光罩面积红线 858 mm²
                  </span>
                </div>

                {/* PPA Metric Bars */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-2">
                    <div className="flex justify-between text-xs font-mono">
                      <span>预估芯片面积 (Area)</span>
                      <strong className={archSim.totalAreaMm2 > 780 ? 'text-rose-500' : 'text-sky-500'}>
                        {archSim.totalAreaMm2.toFixed(0)} mm²
                      </strong>
                    </div>
                    <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          archSim.totalAreaMm2 > 780 ? 'bg-rose-500' : 'bg-sky-500'
                        }`}
                        style={{ width: `${Math.min(100, (archSim.totalAreaMm2 / 858) * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-2">
                    <div className="flex justify-between text-xs font-mono">
                      <span>预估热设计功耗 (TDP)</span>
                      <strong className={archSim.estTdpW > 650 ? 'text-amber-500' : 'text-emerald-500'}>
                        {archSim.estTdpW.toFixed(0)} W
                      </strong>
                    </div>
                    <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-400 to-amber-500 transition-all duration-300"
                        style={{ width: `${Math.min(100, (archSim.estTdpW / 800) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Hot Path Stacked Bar */}
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-mono text-slate-600 dark:text-slate-300">
                    <span>算子热路径耗时分布（单步 {archSim.totalMs.toFixed(2)} ms）</span>
                    <span>搬运等待 {archSim.pctWait.toFixed(0)}%</span>
                  </div>
                  <div className="h-8 rounded-xl overflow-hidden flex border border-slate-200 dark:border-slate-800 text-[10px] font-mono font-bold text-slate-950">
                    <div
                      className="bg-sky-400 flex items-center justify-center transition-all duration-300"
                      style={{ width: `${archSim.pctGemm}%` }}
                      title={`GEMM ${archSim.pctGemm.toFixed(1)}%`}
                    >
                      {archSim.pctGemm >= 12 ? `GEMM ${archSim.pctGemm.toFixed(0)}%` : ''}
                    </div>
                    <div
                      className="bg-emerald-400 flex items-center justify-center transition-all duration-300"
                      style={{ width: `${archSim.pctAttn}%` }}
                      title={`Attention ${archSim.pctAttn.toFixed(1)}%`}
                    >
                      {archSim.pctAttn >= 12 ? `Attn ${archSim.pctAttn.toFixed(0)}%` : ''}
                    </div>
                    <div
                      className="bg-indigo-400 flex items-center justify-center transition-all duration-300"
                      style={{ width: `${archSim.pctElem}%` }}
                      title={`RMSNorm/SiLU ${archSim.pctElem.toFixed(1)}%`}
                    >
                      {archSim.pctElem >= 10 ? `Norm` : ''}
                    </div>
                    <div
                      className="bg-amber-400 flex items-center justify-center transition-all duration-300"
                      style={{ width: `${archSim.pctWait}%` }}
                      title={`HBM/DMA 等待 ${archSim.pctWait.toFixed(1)}%`}
                    >
                      {archSim.pctWait >= 15 ? `HBM等待 ${archSim.pctWait.toFixed(0)}%` : ''}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-100/80 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-4 flex items-start gap-3">
                  <Sparkles className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    <strong className="text-slate-900 dark:text-white">架构师诊断建议：</strong>
                    {archSim.advice}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODE B ==================== */}
      {mode === 'os_dvfs' && (
        <div className="grid lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: OS Transfer Panel */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface p-5 sm:p-6 space-y-5 shadow-sm flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-sky-400" />
                <h2 className="font-bold text-base text-slate-900 dark:text-white">
                  OS 搬运通道与 NUMA 亲和性排障
                </h2>
              </div>
              <span className="font-mono text-xs font-bold text-sky-500">
                H2D 实测 {osDvfsSim.h2dBwGBs} GB/s
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPinnedMem((v) => !v)}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  pinnedMem
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50'
                }`}
              >
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  {pinnedMem ? '✅ Pinned Memory 锁页内存' : '☐ 开启 Pinned Memory'}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  跳过 OS 临时分页缓冲，PCIe DMA 直接搬运（pin_memory=True）
                </p>
              </button>

              <button
                type="button"
                onClick={() => setNumaBind((v) => !v)}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  numaBind
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50'
                }`}
              >
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  {numaBind ? '✅ numactl 就近绑核' : '☐ 开启 NUMA 就近绑核'}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  消除跨 CPU 插槽 UPI 绕路，数据直达直连 GPU
                </p>
              </button>
            </div>

            {/* Data Pipeline Visualization */}
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3">
              <div className="flex justify-between text-[11px] font-mono text-slate-400">
                <span>CPU Host → PCIe DMA → GPU HBM 数据管道</span>
                <span className={osDvfsSim.bubblePct <= 10 ? 'text-emerald-400' : 'text-rose-400'}>
                  GPU 饥饿气泡：{osDvfsSim.bubblePct}%
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="px-2.5 py-1.5 rounded bg-slate-800 text-slate-200">
                  {numaBind ? 'CPU 0 (直连)' : 'CPU 1 (跨槽绕路!)'}
                </span>
                <div className="flex-1 h-2.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      pinnedMem && numaBind
                        ? 'bg-emerald-400'
                        : pinnedMem || numaBind
                          ? 'bg-amber-400'
                          : 'bg-rose-500'
                    }`}
                    style={{ width: `${(osDvfsSim.h2dBwGBs / 52) * 100}%` }}
                  />
                </div>
                <span className="px-2.5 py-1.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30">
                  GPU 0
                </span>
              </div>
            </div>

            {/* Interactive SVG Principle Anatomy: Data Transfer Path vs Power/Thermal Dual Walls */}
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3 flex-1 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-semibold text-slate-200">
                  图文原理解剖：数据搬运通路 vs 供电散热双墙
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/30 text-[10px] font-mono text-sky-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  实时联动右侧滑块
                </span>
              </div>

              <svg
                viewBox="0 0 460 190"
                className="w-full h-auto block select-none"
                role="img"
                aria-label="数据搬运通路与供电散热双墙实时联动原理图"
              >
                <defs>
                  <marker id="l9d-arr-grn" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                    <path d="M0 1 L9 5 L0 9 z" fill="#10b981" />
                  </marker>
                  <marker id="l9d-arr-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                    <path d="M0 1 L9 5 L0 9 z" fill="#fb7185" />
                  </marker>
                  <marker id="l9d-arr-amb" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                    <path d="M0 1 L9 5 L0 9 z" fill="#f59e0b" />
                  </marker>
                  <marker id="l9d-arr-sky" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                    <path d="M0 1 L9 5 L0 9 z" fill="#38bdf8" />
                  </marker>
                  <marker id="l9d-arr-dim" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                    <path d="M0 1 L9 5 L0 9 z" fill="#475569" />
                  </marker>
                </defs>

                {/* ===== TOP HALF: OS TRANSFER & NUMA PATH ===== */}
                <text x="10" y="13" fill="#94a3b8" fontSize="8.5" fontWeight="bold" fontFamily="monospace">
                  ① 数据搬运通路（{pinnedMem ? '已跳过 OS 中转' : 'OS 二次拷贝'} · {numaBind ? 'NUMA 直通' : 'UPI 跨槽绕路'}）
                </text>

                {/* CPU 0 Box (Direct to GPU 0) */}
                <rect
                  x="10"
                  y="24"
                  width="68"
                  height="28"
                  rx="5"
                  fill={numaBind ? '#064e3b' : '#1e293b'}
                  stroke={numaBind ? '#10b981' : '#475569'}
                  strokeWidth={numaBind ? '1.6' : '1'}
                />
                <text x="44" y="36.5" textAnchor="middle" fill={numaBind ? '#6ee7b7' : '#94a3b8'} fontSize="8.5" fontWeight="bold" fontFamily="monospace">
                  CPU 0
                </text>
                <text x="44" y="47" textAnchor="middle" fill={numaBind ? '#a7f3d0' : '#64748b'} fontSize="7">
                  {numaBind ? '就近绑核 ✓' : '直连插槽'}
                </text>

                {/* CPU 1 Box (Remote Socket) */}
                <rect
                  x="10"
                  y="60"
                  width="68"
                  height="28"
                  rx="5"
                  fill={!numaBind ? '#4c0519' : '#0f172a'}
                  stroke={!numaBind ? '#fb7185' : '#334155'}
                  strokeWidth={!numaBind ? '1.5' : '1'}
                  strokeDasharray={numaBind ? '3 2' : undefined}
                />
                <text x="44" y="72.5" textAnchor="middle" fill={!numaBind ? '#fecdd3' : '#475569'} fontSize="8.5" fontWeight="bold" fontFamily="monospace">
                  CPU 1
                </text>
                <text x="44" y="83" textAnchor="middle" fill={!numaBind ? '#fda4af' : '#475569'} fontSize="7">
                  {!numaBind ? '跨槽远端!' : '已隔离'}
                </text>

                {/* UPI Cross-Socket Detour Path (Red when !numaBind, Green bridge when numaBind) */}
                {!numaBind ? (
                  <g>
                    <path
                      d="M78 74 C98 74 96 42 126 42"
                      fill="none"
                      stroke="#fb7185"
                      strokeWidth="2"
                      strokeDasharray="5 3"
                      markerEnd="url(#l9d-arr-red)"
                    >
                      <animate attributeName="stroke-dashoffset" from="16" to="0" dur="1.1s" repeatCount="indefinite" />
                    </path>
                    <rect x="81" y="73" width="58" height="13.5" rx="6.75" fill="#4c0519" stroke="#fb7185" strokeWidth="0.8" />
                    <text x="110" y="82.2" textAnchor="middle" fill="#fecdd3" fontSize="6.7" fontWeight="bold">
                      UPI 跨槽绕路
                    </text>
                  </g>
                ) : (
                  <g>
                    <line
                      x1="78"
                      y1="38"
                      x2="132"
                      y2="38"
                      stroke="#10b981"
                      strokeWidth="2.4"
                      markerEnd="url(#l9d-arr-grn)"
                    />
                    <rect x="81" y="21" width="52" height="13" rx="6.5" fill="#064e3b" stroke="#10b981" strokeWidth="0.8" />
                    <text x="107" y="29.8" textAnchor="middle" fill="#6ee7b7" fontSize="6.7" fontWeight="bold">
                      绿桥直通 ✓
                    </text>
                  </g>
                )}

                {/* OS Pageable Bounce Buffer */}
                <rect
                  x="138"
                  y="32"
                  width="92"
                  height="38"
                  rx="6"
                  fill={pinnedMem ? '#0f172a' : '#451a03'}
                  stroke={pinnedMem ? '#475569' : '#f59e0b'}
                  strokeWidth={pinnedMem ? '1' : '1.5'}
                  strokeDasharray={pinnedMem ? '4 2.5' : undefined}
                />
                <text
                  x="184"
                  y="48"
                  textAnchor="middle"
                  fill={pinnedMem ? '#64748b' : '#fde68a'}
                  fontSize="8.2"
                  fontWeight="bold"
                >
                  OS 分页中转站
                </text>
                <text
                  x="184"
                  y="60"
                  textAnchor="middle"
                  fill={pinnedMem ? '#475569' : '#fcd34d'}
                  fontSize="6.8"
                >
                  {pinnedMem ? 'Pinned 已绕开' : '临时拷贝拖慢!'}
                </text>

                {/* Bypass arc over OS buffer when Pinned is ON, else normal amber exit */}
                {pinnedMem ? (
                  <g>
                    <path
                      d="M124 38 Q184 8 248 44"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="2.2"
                      strokeDasharray="6 3"
                      markerEnd="url(#l9d-arr-grn)"
                    >
                      <animate attributeName="stroke-dashoffset" from="18" to="0" dur="0.9s" repeatCount="indefinite" />
                    </path>
                    <rect x="150" y="12" width="68" height="13" rx="6.5" fill="#064e3b" stroke="#10b981" strokeWidth="0.9" />
                    <text x="184" y="20.8" textAnchor="middle" fill="#6ee7b7" fontSize="6.6" fontWeight="bold">
                      DMA 锁页直飞!
                    </text>
                  </g>
                ) : (
                  <line
                    x1="230"
                    y1="51"
                    x2="255"
                    y2="51"
                    stroke="#f59e0b"
                    strokeWidth="2"
                    strokeDasharray="4 2.5"
                    markerEnd="url(#l9d-arr-amb)"
                  >
                    <animate attributeName="stroke-dashoffset" from="13" to="0" dur="1.2s" repeatCount="indefinite" />
                  </line>
                )}

                {/* PCIe DMA Box */}
                <rect x="260" y="33" width="76" height="36" rx="6" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.3" />
                <text x="298" y="49" textAnchor="middle" fill="#7dd3fc" fontSize="8.5" fontWeight="bold" fontFamily="monospace">
                  PCIe DMA
                </text>
                <text x="298" y="61" textAnchor="middle" fill="#cbd5e1" fontSize="7" fontFamily="monospace">
                  {osDvfsSim.h2dBwGBs} GB/s
                </text>

                {/* Arrow to GPU HBM */}
                <line
                  x1="336"
                  y1="51"
                  x2="368"
                  y2="51"
                  stroke={pinnedMem && numaBind ? '#10b981' : pinnedMem || numaBind ? '#f59e0b' : '#fb7185'}
                  strokeWidth={pinnedMem && numaBind ? '2.8' : '2'}
                  markerEnd={pinnedMem && numaBind ? 'url(#l9d-arr-grn)' : pinnedMem || numaBind ? 'url(#l9d-arr-amb)' : 'url(#l9d-arr-red)'}
                />

                {/* GPU HBM Box */}
                <rect x="374" y="29" width="76" height="44" rx="6" fill="#082f49" stroke="#38bdf8" strokeWidth="1.6" />
                <text x="412" y="47" textAnchor="middle" fill="#e0f2fe" fontSize="8.8" fontWeight="bold" fontFamily="monospace">
                  GPU HBM
                </text>
                <text
                  x="412"
                  y="60"
                  textAnchor="middle"
                  fill={osDvfsSim.bubblePct <= 10 ? '#6ee7b7' : '#fda4af'}
                  fontSize="7"
                  fontFamily="monospace"
                >
                  气泡 {osDvfsSim.bubblePct}%
                </text>

                {/* ===== MIDDLE DIVIDER ===== */}
                <line x1="10" y1="98" x2="450" y2="98" stroke="#1e293b" strokeWidth="1.2" strokeDasharray="4 3" />

                {/* ===== BOTTOM HALF: PSU VALVE -> CORE FREQ <-> THERMAL GATE ===== */}
                <text x="10" y="113" fill="#94a3b8" fontSize="8.5" fontWeight="bold" fontFamily="monospace">
                  ② 供电与散热双墙联动（
                  {osDvfsSim.isShutdown
                    ? '🛑 过热停机保护'
                    : osDvfsSim.isPowerCapped && osDvfsSim.isThrottling
                      ? '⚡ 供电压频 + 🚨 热节流双杀'
                      : osDvfsSim.isPowerCapped
                        ? '⚡ 供电水阀限流中'
                        : osDvfsSim.isThrottling
                          ? '🚨 85℃ 温度闸门降频'
                          : '✓ 甜点区满血运行'}
                  ）
                </text>

                {/* PSU Power Valve */}
                <rect
                  x="10"
                  y="124"
                  width="110"
                  height="52"
                  rx="7"
                  fill={osDvfsSim.isPowerCapped ? '#451a03' : '#0f172a'}
                  stroke={osDvfsSim.isPowerCapped ? '#f59e0b' : '#10b981'}
                  strokeWidth={osDvfsSim.isPowerCapped ? '1.8' : '1.2'}
                />
                {/* Valve wheel icon */}
                <circle cx="30" cy="144" r="9" fill="none" stroke={osDvfsSim.isPowerCapped ? '#fcd34d' : '#34d399'} strokeWidth="1.6" />
                <line x1="21" y1="144" x2="39" y2="144" stroke={osDvfsSim.isPowerCapped ? '#fcd34d' : '#34d399'} strokeWidth="1.5" />
                <line x1="30" y1="135" x2="30" y2="153" stroke={osDvfsSim.isPowerCapped ? '#fcd34d' : '#34d399'} strokeWidth="1.5" />
                <text x="80" y="139" textAnchor="middle" fill={osDvfsSim.isPowerCapped ? '#fde68a' : '#a7f3d0'} fontSize="8.4" fontWeight="bold">
                  电源水阀 PSU
                </text>
                <text x="80" y="151" textAnchor="middle" fill="#cbd5e1" fontSize="7.4" fontFamily="monospace">
                  {osDvfsSim.rawPowerW.toFixed(0)} / {powerCapW} W
                </text>
                <text
                  x="65"
                  y="167"
                  textAnchor="middle"
                  fill={osDvfsSim.isPowerCapped ? '#fcd34d' : '#6ee7b7'}
                  fontSize="6.9"
                  fontWeight="bold"
                >
                  {osDvfsSim.isPowerCapped ? '⚠ 撞供电墙 · 正在限流' : '✓ 供电充裕 · 阀门全开'}
                </text>

                {/* Arrow PSU -> Core Freq */}
                <line
                  x1="120"
                  y1="150"
                  x2="164"
                  y2="150"
                  stroke={osDvfsSim.isShutdown ? '#475569' : osDvfsSim.isPowerCapped ? '#f59e0b' : '#10b981'}
                  strokeWidth="2.4"
                  strokeDasharray={osDvfsSim.isPowerCapped ? '5 3' : undefined}
                  markerEnd={osDvfsSim.isShutdown ? 'url(#l9d-arr-dim)' : osDvfsSim.isPowerCapped ? 'url(#l9d-arr-amb)' : 'url(#l9d-arr-grn)'}
                />
                <text
                  x="142"
                  y="143"
                  textAnchor="middle"
                  fill={osDvfsSim.isPowerCapped ? '#fcd34d' : '#6ee7b7'}
                  fontSize="6.3"
                  fontFamily="monospace"
                >
                  {osDvfsSim.isPowerCapped ? '压频' : '满供'}
                </text>

                {/* Center: Core Frequency Die */}
                <rect
                  x="170"
                  y="124"
                  width="118"
                  height="52"
                  rx="7"
                  fill={
                    osDvfsSim.isShutdown
                      ? '#4c0519'
                      : osDvfsSim.isThrottling
                        ? '#3f1d2e'
                        : osDvfsSim.isPowerCapped
                          ? '#291b06'
                          : '#064e3b'
                  }
                  stroke={
                    osDvfsSim.isShutdown
                      ? '#e11d48'
                      : osDvfsSim.isThrottling
                        ? '#fb7185'
                        : osDvfsSim.isPowerCapped
                          ? '#f59e0b'
                          : '#10b981'
                  }
                  strokeWidth="1.8"
                />
                <text x="229" y="139" textAnchor="middle" fill="#f8fafc" fontSize="8.4" fontWeight="bold">
                  核心频率 (f_eff)
                </text>
                <text
                  x="229"
                  y="155"
                  textAnchor="middle"
                  fill={
                    osDvfsSim.isShutdown || osDvfsSim.isThrottling
                      ? '#fda4af'
                      : osDvfsSim.isPowerCapped
                        ? '#fcd34d'
                        : '#6ee7b7'
                  }
                  fontSize="11.5"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {osDvfsSim.effectiveFreqGHz.toFixed(2)} GHz
                </text>
                <text x="229" y="168" textAnchor="middle" fill="#cbd5e1" fontSize="6.6" fontFamily="monospace">
                  目标 {freqGHz.toFixed(2)} GHz · {voltageV.toFixed(2)}V
                </text>

                {/* Top Heat Flow Arrow: Core -> Thermal Gate */}
                <line
                  x1="288"
                  y1="140"
                  x2="332"
                  y2="140"
                  stroke={osDvfsSim.isShutdown || osDvfsSim.isThrottling ? '#fb7185' : '#38bdf8'}
                  strokeWidth="2"
                  markerEnd={osDvfsSim.isShutdown || osDvfsSim.isThrottling ? 'url(#l9d-arr-red)' : 'url(#l9d-arr-sky)'}
                />
                <text x="310" y="134" textAnchor="middle" fill="#94a3b8" fontSize="6.2">
                  产热 V²f
                </text>

                {/* Bottom Thermal Feedback Arrow: Thermal Gate -> Core */}
                <line
                  x1="336"
                  y1="161"
                  x2="294"
                  y2="161"
                  stroke={osDvfsSim.isShutdown || osDvfsSim.isThrottling ? '#fb7185' : '#475569'}
                  strokeWidth={osDvfsSim.isShutdown || osDvfsSim.isThrottling ? '2.2' : '1.3'}
                  strokeDasharray="4 2.5"
                  markerEnd={osDvfsSim.isShutdown || osDvfsSim.isThrottling ? 'url(#l9d-arr-red)' : 'url(#l9d-arr-dim)'}
                />
                <text
                  x="313"
                  y="173"
                  textAnchor="middle"
                  fill={osDvfsSim.isShutdown || osDvfsSim.isThrottling ? '#fda4af' : '#64748b'}
                  fontSize="6.1"
                  fontWeight={osDvfsSim.isShutdown || osDvfsSim.isThrottling ? 'bold' : 'normal'}
                >
                  {osDvfsSim.isShutdown ? '断电停机!' : osDvfsSim.isThrottling ? '降频保命!' : '未触发'}
                </text>

                {/* Right: Thermal Gate / Thermometer */}
                <rect
                  x="338"
                  y="124"
                  width="112"
                  height="52"
                  rx="7"
                  fill={osDvfsSim.isShutdown || osDvfsSim.isThrottling ? '#4c0519' : '#0f172a'}
                  stroke={osDvfsSim.isShutdown || osDvfsSim.isThrottling ? '#fb7185' : '#38bdf8'}
                  strokeWidth={osDvfsSim.isShutdown || osDvfsSim.isThrottling ? '1.8' : '1.2'}
                />
                {/* Mini vertical thermometer inside box */}
                <rect x="352" y="131" width="7" height="30" rx="3.5" fill="#1e293b" stroke="#64748b" strokeWidth="0.9" />
                <circle
                  cx="355.5"
                  cy="163"
                  r="5.5"
                  fill={osDvfsSim.isShutdown ? '#e11d48' : osDvfsSim.isThrottling ? '#fb7185' : osDvfsSim.junctionTempC > 75 ? '#f59e0b' : '#10b981'}
                />
                <rect
                  x="353.8"
                  y={160 - Math.min(26, Math.max(4, ((osDvfsSim.junctionTempC - 25) / 90) * 26))}
                  width="3.4"
                  height={Math.min(26, Math.max(4, ((osDvfsSim.junctionTempC - 25) / 90) * 26))}
                  rx="1.7"
                  fill={osDvfsSim.isShutdown ? '#e11d48' : osDvfsSim.isThrottling ? '#fb7185' : osDvfsSim.junctionTempC > 75 ? '#f59e0b' : '#10b981'}
                />
                {/* 85C & 105C tiny tick marks */}
                <line x1="349" y1="143" x2="362" y2="143" stroke="#f59e0b" strokeWidth="1" />
                <line x1="349" y1="136" x2="362" y2="136" stroke="#fb7185" strokeWidth="1" />

                <text x="406" y="138" textAnchor="middle" fill="#e2e8f0" fontSize="8" fontWeight="bold">
                  85/105℃ 闸门
                </text>
                <text
                  x="406"
                  y="153"
                  textAnchor="middle"
                  fill={osDvfsSim.isShutdown || osDvfsSim.isThrottling ? '#fda4af' : '#6ee7b7'}
                  fontSize="10"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {osDvfsSim.junctionTempC.toFixed(1)}℃
                </text>
                <text x="406" y="167" textAnchor="middle" fill="#94a3b8" fontSize="6.6">
                  {osDvfsSim.cooling.label}
                </text>
              </svg>

              {/* Compact Bottom Tip Strip */}
              <div className="pt-2 border-t border-slate-800/80 grid sm:grid-cols-2 gap-2 text-[11px] leading-snug text-slate-400">
                <div className="flex items-start gap-1.5">
                  <span className={`w-2 h-2 rounded-full shrink-0 mt-1 ${pinnedMem && numaBind ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                  <span>
                    <strong className="text-slate-200">搬运口诀：</strong>
                    锁页跳中转 + 就近绑核，H2D 带宽从 11 飙升至 52 GB/s。
                  </span>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className={`w-2 h-2 rounded-full shrink-0 mt-1 ${osDvfsSim.isShutdown || osDvfsSim.isThrottling ? 'bg-rose-400' : osDvfsSim.isPowerCapped ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                  <span>
                    <strong className="text-slate-200">调参口诀：</strong>
                    撞黄灯补电源，撞红灯先加强散热或降电压 V（二次方降温）。
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: DVFS Power Cap & Thermal Throttling Panel */}
          <div
            className={`lg:col-span-6 rounded-2xl border p-5 sm:p-6 space-y-5 shadow-sm transition-all ${
              osDvfsSim.isShutdown
                ? 'border-rose-600 bg-rose-500/10 dark:bg-rose-950/35'
                : osDvfsSim.isThrottling
                  ? 'border-rose-500 bg-rose-500/5 dark:bg-rose-950/20'
                  : osDvfsSim.isPowerCapped
                    ? 'border-amber-500/80 bg-amber-500/5 dark:bg-amber-950/15'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-surface'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                {osDvfsSim.isShutdown ? (
                  <ShieldAlert className="w-4 h-4 text-rose-500 animate-pulse" />
                ) : osDvfsSim.isThrottling ? (
                  <Thermometer className="w-4 h-4 text-rose-500 animate-pulse" />
                ) : osDvfsSim.isPowerCapped ? (
                  <Zap className="w-4 h-4 text-amber-500" />
                ) : (
                  <Thermometer className="w-4 h-4 text-emerald-400" />
                )}
                <h2 className="font-bold text-base text-slate-900 dark:text-white">
                  硅后 DVFS 功耗与热节流台
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                    osDvfsSim.isPowerCapped
                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/40'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  上限 {powerCapW}W
                </span>
                <span
                  className={`font-mono text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                    osDvfsSim.isShutdown || osDvfsSim.isThrottling
                      ? 'bg-rose-500 text-white border-rose-400'
                      : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30'
                  }`}
                >
                  结温 {osDvfsSim.junctionTempC.toFixed(1)}℃
                </span>
              </div>
            </div>

            {/* Dynamic Verdict Banner: Power vs Cooling */}
            <div
              className={`rounded-xl border p-3.5 flex items-start gap-2.5 text-xs ${
                osDvfsSim.isShutdown
                  ? 'border-rose-500/70 bg-rose-500/20 text-rose-800 dark:text-rose-100'
                  : osDvfsSim.isThrottling
                    ? 'border-rose-500/50 bg-rose-500/12 text-rose-700 dark:text-rose-200'
                    : osDvfsSim.isPowerCapped
                      ? 'border-amber-500/50 bg-amber-500/12 text-amber-800 dark:text-amber-200'
                      : osDvfsSim.diagnosis.tone === 'warn'
                        ? 'border-amber-500/35 bg-amber-500/5 text-amber-800 dark:text-amber-200'
                        : 'border-emerald-500/25 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {osDvfsSim.isShutdown ? (
                <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              ) : osDvfsSim.isThrottling ? (
                <AlertOctagon className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              ) : osDvfsSim.isPowerCapped ? (
                <Zap className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 min-w-0">
                <div className="font-mono font-bold flex flex-wrap items-center gap-1.5">
                  <span>{osDvfsSim.diagnosis.badge}</span>
                  <span>·</span>
                  <span>{osDvfsSim.diagnosis.title}</span>
                </div>
                <p className="leading-relaxed opacity-95">
                  {osDvfsSim.diagnosis.action}
                </p>
              </div>
            </div>

            {/* Mini Visual Chip Status Dashboard: 3-Layer Frequency Waterfall + Heat vs Cooling */}
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3.5 text-slate-200">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-400">三层频率瀑布（别只盯目标频率！）</span>
                <span className={osDvfsSim.isShutdown ? 'text-rose-400 font-bold' : 'text-sky-400 font-bold'}>
                  实跑 {osDvfsSim.effectiveFreqGHz.toFixed(2)} / {freqGHz.toFixed(2)} GHz
                </span>
              </div>

              <div className="space-y-2">
                {[
                  {
                    label: '① 目标设定 f_target',
                    value: freqGHz,
                    barClass: 'bg-sky-400',
                    textClass: 'text-sky-300',
                  },
                  {
                    label: '② 供电压频 f_power_cap',
                    value: osDvfsSim.powerCapFreqGHz,
                    barClass: osDvfsSim.isPowerCapped ? 'bg-amber-400' : 'bg-sky-500/80',
                    textClass: osDvfsSim.isPowerCapped ? 'text-amber-300' : 'text-slate-300',
                    tag: osDvfsSim.isPowerCapped ? '撞供电墙' : null,
                  },
                  {
                    label: '③ 实际运行 f_effective',
                    value: osDvfsSim.effectiveFreqGHz,
                    barClass: osDvfsSim.isShutdown
                      ? 'bg-rose-600'
                      : osDvfsSim.isThrottling
                        ? 'bg-rose-400'
                        : 'bg-emerald-400',
                    textClass: osDvfsSim.isShutdown || osDvfsSim.isThrottling ? 'text-rose-300' : 'text-emerald-300',
                    tag: osDvfsSim.isShutdown ? '过热停机' : osDvfsSim.isThrottling ? '热节流' : '跑满',
                  },
                ].map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[10.5px] font-mono">
                      <span className="text-slate-400">{row.label}</span>
                      <span className={`font-bold ${row.textClass}`}>
                        {row.value.toFixed(2)} GHz
                        {row.tag ? ` · ${row.tag}` : ''}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${row.barClass}`}
                        style={{ width: `${Math.min(100, (row.value / 2.2) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Heat vs Cooling Capacity Bar */}
              <div className="pt-2 border-t border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between text-[10.5px] font-mono">
                  <span className="text-slate-400">产热 vs 散热能力（85℃ 红线）</span>
                  <span>
                    <strong className={osDvfsSim.cappedPowerW > osDvfsSim.coolingCap85W ? 'text-rose-400' : 'text-amber-300'}>
                      {osDvfsSim.cappedPowerW.toFixed(0)}W
                    </strong>
                    <span className="text-slate-500"> / </span>
                    <strong className="text-emerald-400">
                      {osDvfsSim.coolingCap85W.toFixed(0)}W
                    </strong>
                  </span>
                </div>
                <div className="relative h-2.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      osDvfsSim.isShutdown
                        ? 'bg-rose-600'
                        : osDvfsSim.isThrottling
                          ? 'bg-rose-400'
                          : 'bg-gradient-to-r from-emerald-400 to-amber-400'
                    }`}
                    style={{ width: `${Math.min(100, (osDvfsSim.cappedPowerW / 900) * 100)}%` }}
                  />
                  {/* Cooling 85C marker */}
                  <div
                    title={`当前散热 85℃ 阈值 ≈ ${osDvfsSim.coolingCap85W.toFixed(0)}W`}
                    className="absolute top-0 bottom-0 w-0.5 bg-emerald-300 shadow-[0_0_6px_rgba(110,231,183,0.9)]"
                    style={{ left: `${Math.min(99, (osDvfsSim.coolingCap85W / 900) * 100)}%` }}
                  />
                  {/* PSU Power Cap marker */}
                  <div
                    title={`供电上限 PSU = ${powerCapW}W`}
                    className="absolute top-0 bottom-0 w-0.5 bg-amber-300 shadow-[0_0_6px_rgba(252,211,77,0.9)]"
                    style={{ left: `${Math.min(99, (powerCapW / 900) * 100)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                  <span>黄线 = PSU {powerCapW}W</span>
                  <span>绿线 = {osDvfsSim.cooling.label} 85℃ ({osDvfsSim.coolingCap85W.toFixed(0)}W)</span>
                </div>
              </div>
            </div>

            {/* Sliders & Quick Presets */}
            <div className="space-y-4">
              {/* PSU Power Cap Control */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1">
                    <Power className="w-3.5 h-3.5 text-amber-500" />
                    供电上限（PSU Power Cap）
                  </span>
                  <span className={`font-mono font-bold ${osDvfsSim.isPowerCapped ? 'text-amber-500' : 'text-slate-700 dark:text-slate-200'}`}>
                    {powerCapW} W
                    {osDvfsSim.isPowerCapped ? `（需求 ${osDvfsSim.rawPowerW.toFixed(0)}W）` : ''}
                  </span>
                </div>
                <input
                  type="range"
                  min={250}
                  max={800}
                  step={10}
                  value={powerCapW}
                  onChange={(e) => setPowerCapW(Number(e.target.value))}
                  className="w-full silicon-slider bg-slate-200 dark:bg-slate-800"
                />
                <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                  {POWER_CAPS.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setPowerCapW(w)}
                      className={`py-1 rounded-lg text-[11px] font-mono font-semibold border transition-colors ${
                        powerCapW === w
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {w}W
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span>供电电压 V（二次方影响功耗！）</span>
                  <span className="font-mono font-bold text-sky-500">{voltageV.toFixed(2)} V</span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.15}
                  step={0.01}
                  value={voltageV}
                  onChange={(e) => setVoltageV(Number(e.target.value))}
                  className="w-full silicon-slider bg-slate-200 dark:bg-slate-800"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span>目标核心频率 f（油门）</span>
                  <span className="font-mono font-bold text-emerald-500">{freqGHz.toFixed(2)} GHz</span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={2.2}
                  step={0.05}
                  value={freqGHz}
                  onChange={(e) => setFreqGHz(Number(e.target.value))}
                  className="w-full silicon-slider bg-slate-200 dark:bg-slate-800"
                />
              </div>

              <div className="space-y-1.5">
                <span className="text-xs block">散热风道 / 液冷条件</span>
                <div className="grid grid-cols-3 gap-2">
                  {COOLING_LEVELS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCoolingId(c.id)}
                      className={`py-2 rounded-lg text-xs font-medium border transition-colors ${
                        coolingId === c.id
                          ? 'bg-sky-500 text-slate-950 border-sky-400 font-bold'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800">
                <div className="text-[11px] text-slate-500">需求 / 实耗</div>
                <div className="text-sm font-mono font-bold text-amber-500 mt-0.5 tabular-nums">
                  {osDvfsSim.rawPowerW.toFixed(0)} / {osDvfsSim.cappedPowerW.toFixed(0)} W
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800">
                <div className="text-[11px] text-slate-500">实际核心频率</div>
                <div className={`text-base font-mono font-bold mt-0.5 tabular-nums ${osDvfsSim.isShutdown || osDvfsSim.isThrottling ? 'text-rose-500' : osDvfsSim.isPowerCapped ? 'text-amber-500' : 'text-sky-500'}`}>
                  {osDvfsSim.effectiveFreqGHz.toFixed(2)} GHz
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800">
                <div className="text-[11px] text-slate-500">相对吞吐</div>
                <div className={`text-base font-mono font-bold mt-0.5 tabular-nums ${osDvfsSim.isShutdown ? 'text-rose-500' : 'text-emerald-500'}`}>
                  {osDvfsSim.relThroughputPct.toFixed(0)}%
                </div>
              </div>
            </div>

            {/* One-Click Jump to Lab 13 Chip Factory */}
            {onOpenLab && (
              <button
                type="button"
                onClick={() => onOpenLab('lab13', { presetId: 'thermal_crisis' })}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition-all active:scale-[0.98]"
              >
                <span>🎮 去 Lab 13 芯片组装厂亲手组装排障</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
