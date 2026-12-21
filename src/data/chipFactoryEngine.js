// Pure physics engine, catalogs, presets, and missions for Lab 13 (Chip Factory Sandbox)

export const AMBIENT_TEMP_C = 28;
export const THROTTLE_START_C = 85;
export const SHUTDOWN_C = 105;
export const RESTART_SAFE_C = 80;
export const GRID_SIDE = 4;
export const DIE_CELL_COUNT = GRID_SIDE * GRID_SIDE; // 16 per Die
export const TOTAL_CELLS = DIE_CELL_COUNT * 2; // 32 total (Die A + Die B)

export const PROCESS_NODES = {
  '7nm': {
    id: '7nm',
    label: '7NM',
    name: '7nm 成熟制程',
    desc: '漏电与动态功耗偏高，高频下散热压力大',
    powerScale: 1.24,
    leakageBaseW: 36,
    densityBonus: 0.85,
    vNominal: 1.05,
    maxSafeFreqGHz: 2.4,
    minV: 0.88,
    maxV: 1.15,
    badgeColor: '#f59e0b',
  },
  '5nm': {
    id: '5nm',
    label: '5NM',
    name: '5nm 主流旗舰',
    desc: '性能与能耗平衡，最适合体会功耗墙与散热墙',
    powerScale: 1.0,
    leakageBaseW: 26,
    densityBonus: 1.0,
    vNominal: 0.96,
    maxSafeFreqGHz: 2.7,
    minV: 0.78,
    maxV: 1.08,
    badgeColor: '#38bdf8',
  },
  '3nm': {
    id: '3nm',
    label: '3NM',
    name: '3nm 先进制程',
    desc: '更低工作电压 + 更高晶体管密度，能效比跃升',
    powerScale: 0.74,
    leakageBaseW: 17,
    densityBonus: 1.32,
    vNominal: 0.86,
    maxSafeFreqGHz: 3.0,
    minV: 0.70,
    maxV: 0.98,
    badgeColor: '#10b981',
  },
};

export const PROCESS_NODE_LIST = [PROCESS_NODES['7nm'], PROCESS_NODES['5nm'], PROCESS_NODES['3nm']];

export const COOLING_TIERS = [
  {
    id: 'weak_air',
    name: '弱风冷（积灰）',
    shortName: '弱风冷',
    rth: 0.215,
    deltaW: '+0 W',
    fanRpmScale: 0.9,
    type: 'air',
    desc: '基础散热片 + 小风扇，满载迅速冲上 95°C+',
  },
  {
    id: 'dual_tower',
    name: '双塔风冷',
    shortName: '双塔风冷',
    rth: 0.132,
    deltaW: '+130 W',
    fanRpmScale: 1.25,
    type: 'air',
    desc: '多热管 + 双风扇对流，稳压中低负载',
  },
  {
    id: 'vapor_chamber',
    name: '均热板液冷',
    shortName: '均热板液冷',
    rth: 0.096,
    deltaW: '+290 W',
    fanRpmScale: 1.55,
    type: 'liquid',
    desc: '均热板均摊热点，热阻大幅下降',
  },
  {
    id: 'cold_plate',
    name: '冷板式液冷',
    shortName: '冷板液冷',
    rth: 0.072,
    deltaW: '+490 W',
    fanRpmScale: 1.9,
    type: 'liquid',
    desc: '微水道冷板直贴芯片盖板，智算中心主力',
  },
  {
    id: 'immersion',
    name: '浸没式液冷',
    shortName: '浸没液冷',
    rth: 0.052,
    deltaW: '+790 W',
    fanRpmScale: 2.3,
    type: 'immersion',
    desc: '整板浸入氟化冷却液，零热点终极压温',
  },
];

export const COOLING_MAP = Object.fromEntries(COOLING_TIERS.map((c) => [c.id, c]));

export const PSU_TIERS = [
  { watts: 300, label: '300W 入门', desc: '只适合低压轻载，稍加频率就撞墙' },
  { watts: 470, label: '470W 标准', desc: '主流风冷卡水位，高负载易被压频' },
  { watts: 600, label: '600W 增强', desc: '留出超频余量，减少功耗墙截断' },
  { watts: 750, label: '750W 旗舰', desc: '双 Die 满血运行主力供电档位' },
  { watts: 1000, label: '1000W 母线', desc: '机柜级供电冗余，几乎不撞功率墙' },
];

export const DISPATCHER_TIERS = [
  { tier: 1, name: '单路轮询', eff: 0.84, queueBonus: 0, desc: '基础调度，双 Die 负载偶有倾斜' },
  { tier: 2, name: '双路智能分流', eff: 0.94, queueBonus: 28, desc: '动态感知热点，队列容量 +28 tok' },
  { tier: 3, name: '全双工负载均衡', eff: 1.0, queueBonus: 64, desc: '零调度气泡，队列容量 +64 tok' },
];

export const CELL_TYPES = {
  empty: {
    id: 'empty',
    label: '空晶圆槽',
    short: '空槽',
    desc: '可点击放置算力核心、SRAM 缓存或导热冷板',
    color: '#334155',
  },
  compute: {
    id: 'compute',
    label: 'Tensor 算力格',
    short: '算力',
    desc: '+算力吞吐，同时产生主要动态热量与功耗',
    color: '#38bdf8',
  },
  sram: {
    id: 'sram',
    label: 'SRAM / KV 缓存',
    short: '缓存',
    desc: '扩充片上缓存与 KV 队列，让核心不饿肚子',
    color: '#10b981',
  },
  thermal: {
    id: 'thermal',
    label: '导热冷板格',
    short: '导热',
    desc: '降低热阻，把局部 hotspots 快速导走',
    color: '#a78bfa',
  },
};

export const CELL_CYCLE_ORDER = ['empty', 'compute', 'sram', 'thermal'];

function buildGrid(dieA, dieB) {
  return [...dieA, ...dieB];
}

// Helper: standard balanced 4x4 die layout presets
const GRID_OVERCLOCK = buildGrid(
  [
    'compute', 'compute', 'compute', 'compute',
    'compute', 'compute', 'sram', 'compute',
    'compute', 'sram', 'thermal', 'compute',
    'compute', 'empty', 'empty', 'empty',
  ],
  [
    'compute', 'compute', 'compute', 'empty',
    'compute', 'compute', 'sram', 'empty',
    'compute', 'sram', 'thermal', 'empty',
    'empty', 'empty', 'empty', 'empty',
  ]
); // 16 compute, 4 sram, 2 thermal

const GRID_POWER_WALL = buildGrid(
  [
    'compute', 'compute', 'compute', 'compute',
    'compute', 'compute', 'sram', 'compute',
    'compute', 'sram', 'compute', 'compute',
    'compute', 'thermal', 'sram', 'empty',
  ],
  [
    'compute', 'compute', 'compute', 'compute',
    'compute', 'compute', 'sram', 'compute',
    'compute', 'thermal', 'thermal', 'empty',
    'empty', 'empty', 'empty', 'empty',
  ]
); // 19 compute, 4 sram, 3 thermal

const GRID_THERMAL_CRISIS = buildGrid(
  [
    'compute', 'compute', 'compute', 'compute',
    'compute', 'compute', 'compute', 'compute',
    'compute', 'compute', 'sram', 'empty',
    'empty', 'empty', 'empty', 'empty',
  ],
  [
    'compute', 'compute', 'compute', 'compute',
    'compute', 'compute', 'compute', 'compute',
    'compute', 'compute', 'sram', 'empty',
    'empty', 'empty', 'empty', 'empty',
  ]
); // 20 compute, 2 sram, 0 thermal

const GRID_FLOOD = buildGrid(
  [
    'compute', 'compute', 'compute', 'thermal',
    'compute', 'compute', 'sram', 'thermal',
    'compute', 'empty', 'empty', 'empty',
    'empty', 'empty', 'empty', 'empty',
  ],
  [
    'compute', 'compute', 'compute', 'thermal',
    'compute', 'compute', 'sram', 'thermal',
    'empty', 'empty', 'empty', 'empty',
    'empty', 'empty', 'empty', 'empty',
  ]
); // 11 compute, 2 sram, 4 thermal

const GRID_FLAGSHIP = buildGrid(
  [
    'compute', 'compute', 'compute', 'compute',
    'compute', 'compute', 'compute', 'sram',
    'compute', 'compute', 'sram', 'thermal',
    'compute', 'sram', 'thermal', 'thermal',
  ],
  [
    'compute', 'compute', 'compute', 'compute',
    'compute', 'compute', 'compute', 'sram',
    'compute', 'compute', 'sram', 'thermal',
    'compute', 'sram', 'thermal', 'thermal',
  ]
); // 20 compute, 6 sram, 6 thermal

export const FACTORY_PRESETS = [
  {
    id: 'overclock_trap',
    name: '频率陷阱（默认开局）',
    shortName: '频率陷阱',
    badge: '热节流',
    desc: '盲目把频率拉到 2.7GHz，却只配了弱风冷：立刻过热降频，算力反而不如低温稳跑！',
    initialTempC: 94.2,
    initialQueueRatio: 0.42,
    config: {
      node: '5nm',
      targetFreqGHz: 2.7,
      undervoltMv: 0,
      coolingId: 'weak_air',
      psuLimitW: 600,
      fp8Enabled: false,
      sparsityEnabled: false,
      reqRate: 15,
      tokPerReq: 15,
      dispatcherTier: 1,
      cells: GRID_OVERCLOCK,
    },
  },
  {
    id: 'power_wall',
    name: '供电撞墙',
    shortName: '供电撞墙',
    badge: '功耗墙',
    desc: '散热明明撑得住，但 470W 电源不够喂饱 19 个算力格，可用频率被死死压低。',
    initialTempC: 76.5,
    initialQueueRatio: 0.36,
    config: {
      node: '5nm',
      targetFreqGHz: 2.7,
      undervoltMv: 0,
      coolingId: 'cold_plate',
      psuLimitW: 470,
      fp8Enabled: false,
      sparsityEnabled: false,
      reqRate: 18,
      tokPerReq: 18,
      dispatcherTier: 2,
      cells: GRID_POWER_WALL,
    },
  },
  {
    id: 'thermal_crisis',
    name: '散热崩溃停机',
    shortName: '过热停机',
    badge: '停机保护',
    desc: '7nm 老工艺 + 弱风冷 + 零导热片 + 3.0GHz：结温直冲 105°C 触发停机保护！',
    initialTempC: 106.5,
    initialQueueRatio: 0.88,
    config: {
      node: '7nm',
      targetFreqGHz: 3.0,
      undervoltMv: 40,
      coolingId: 'weak_air',
      psuLimitW: 1000,
      fp8Enabled: false,
      sparsityEnabled: false,
      reqRate: 20,
      tokPerReq: 18,
      dispatcherTier: 1,
      cells: GRID_THERMAL_CRISIS,
    },
  },
  {
    id: 'ingress_flood',
    name: '入口洪峰堵车',
    shortName: '入口洪峰',
    badge: '队列爆仓',
    desc: '供电与散热都很凉快，但 34 REQ/s × 28 tok 洪峰瞬间塞爆 KV 队列导致丢包背压！',
    initialTempC: 58.0,
    initialQueueRatio: 0.96,
    config: {
      node: '5nm',
      targetFreqGHz: 2.1,
      undervoltMv: 0,
      coolingId: 'vapor_chamber',
      psuLimitW: 600,
      fp8Enabled: false,
      sparsityEnabled: false,
      reqRate: 34,
      tokPerReq: 28,
      dispatcherTier: 1,
      cells: GRID_FLOOD,
    },
  },
  {
    id: 'flagship_3nm',
    name: '3nm 满血旗舰',
    shortName: '3nm 满血',
    badge: '黄金稳态',
    desc: '3nm + 冷板液冷 + 750W 旗舰电源 + FP8/稀疏 + 全双工调度，零降频突破 1400+ TOK/S！',
    initialTempC: 50.5,
    initialQueueRatio: 0.28,
    config: {
      node: '3nm',
      targetFreqGHz: 2.7,
      undervoltMv: -40,
      coolingId: 'cold_plate',
      psuLimitW: 750,
      fp8Enabled: true,
      sparsityEnabled: true,
      reqRate: 54,
      tokPerReq: 26,
      dispatcherTier: 3,
      cells: GRID_FLAGSHIP,
    },
  },
];

export const FACTORY_PRESET_MAP = Object.fromEntries(FACTORY_PRESETS.map((p) => [p.id, p]));

export const DEFAULT_PRESET_ID = 'overclock_trap';

export function cloneConfig(config) {
  return {
    ...config,
    cells: [...config.cells],
  };
}

export function createInitialDynamic(presetId = DEFAULT_PRESET_ID) {
  const preset = FACTORY_PRESET_MAP[presetId] || FACTORY_PRESETS[0];
  const cfg = preset.config;
  const sramCells = cfg.cells.filter((c) => c === 'sram').length;
  const disp = DISPATCHER_TIERS.find((d) => d.tier === cfg.dispatcherTier) || DISPATCHER_TIERS[0];
  const queueCap = 64 + sramCells * 24 + disp.queueBonus;
  const isShutdown = preset.initialTempC >= SHUTDOWN_C;

  return {
    tempC: preset.initialTempC,
    queueTokens: Math.round(queueCap * preset.initialQueueRatio),
    totalOutputTokens: 0,
    dropRateTokS: 0,
    cycleCount: 0,
    isShutdown,
    lastThrottlePct: isShutdown ? 100 : preset.initialTempC >= THROTTLE_START_C ? 25 : 0,
    historyTemp: Array.from({ length: 18 }, () => preset.initialTempC),
    historyTokS: Array.from({ length: 18 }, () => 0),
  };
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function countCells(cells = []) {
  let compute = 0;
  let sram = 0;
  let thermal = 0;
  let empty = 0;
  const dieA = { compute: 0, sram: 0, thermal: 0, empty: 0 };
  const dieB = { compute: 0, sram: 0, thermal: 0, empty: 0 };

  for (let i = 0; i < TOTAL_CELLS; i += 1) {
    const type = cells[i] || 'empty';
    const target = i < DIE_CELL_COUNT ? dieA : dieB;
    if (type === 'compute') {
      compute += 1;
      target.compute += 1;
    } else if (type === 'sram') {
      sram += 1;
      target.sram += 1;
    } else if (type === 'thermal') {
      thermal += 1;
      target.thermal += 1;
    } else {
      empty += 1;
      target.empty += 1;
    }
  }

  return { compute, sram, thermal, empty, dieA, dieB };
}

/**
 * Pure physics calculation for current configuration + dynamic runtime state.
 */
export function computeChipFactoryState(config, dynamicState = {}) {
  const node = PROCESS_NODES[config.node] || PROCESS_NODES['5nm'];
  const cooling = COOLING_MAP[config.coolingId] || COOLING_TIERS[0];
  const dispatcher = DISPATCHER_TIERS.find((d) => d.tier === config.dispatcherTier) || DISPATCHER_TIERS[0];
  const cells = countCells(config.cells);

  const targetFreqGHz = clamp(Number(config.targetFreqGHz) || 1.8, 0.8, 3.0);
  const psuLimitW = Number(config.psuLimitW) || 470;
  const undervoltMv = clamp(Number(config.undervoltMv) || 0, -160, 60);
  const voltageV = clamp(node.vNominal + undervoltMv / 1000, node.minV, node.maxV);
  const vRatio = voltageV / 0.96; // normalized against 5nm nominal 0.96V

  const tempC = clamp(Number(dynamicState.tempC ?? 60), AMBIENT_TEMP_C, 122);
  const isShutdown = Boolean(dynamicState.isShutdown) || tempC >= SHUTDOWN_C;

  // Dynamic & Leakage Power Model: P = P_leak(T) + α · C · V² · f
  const fp8PowerFactor = config.fp8Enabled ? 0.88 : 1.0;
  const sparsePowerFactor = config.sparsityEnabled ? 0.92 : 1.0;
  const cActive = cells.compute * 17.5 + cells.sram * 4.0 + dispatcher.tier * 10;
  const pDynSlope =
    (cActive * node.powerScale * vRatio * vRatio * fp8PowerFactor * sparsePowerFactor) / 1.6;

  // Leakage climbs nonlinearly as silicon heats up
  const pLeakW =
    node.leakageBaseW +
    cells.compute * 1.55 * node.powerScale +
    Math.max(0, tempC - 42) * 0.48 * node.powerScale;

  const demandedPowerW = pLeakW + pDynSlope * targetFreqGHz;

  // Power Cap frequency clamping (masked while in thermal shutdown protection)
  const availDynW = Math.max(15, psuLimitW - pLeakW);
  const fMaxByPowerGHz = pDynSlope > 0 ? availDynW / pDynSlope : targetFreqGHz;
  const powerCappedFreqGHz = Math.min(targetFreqGHz, Math.max(0.55, fMaxByPowerGHz));
  const isPowerLimited = !isShutdown && fMaxByPowerGHz < targetFreqGHz - 0.025;
  const powerCapPct = isPowerLimited
    ? Math.round(((targetFreqGHz - powerCappedFreqGHz) / targetFreqGHz) * 100)
    : 0;

  // Thermal throttling (>= 85°C linear ramp, >= 105°C shutdown)
  let throttlePct = 0;
  let effectiveFreqGHz = powerCappedFreqGHz;
  if (isShutdown) {
    throttlePct = 100;
    effectiveFreqGHz = 0;
  } else if (tempC >= THROTTLE_START_C) {
    const tRatio = clamp((tempC - THROTTLE_START_C) / (SHUTDOWN_C - THROTTLE_START_C), 0, 1);
    const reduction = tRatio * 0.68; // max 68% drop right before shutdown
    effectiveFreqGHz = Math.max(0.42, powerCappedFreqGHz * (1 - reduction));
    throttlePct = Math.round(((powerCappedFreqGHz - effectiveFreqGHz) / Math.max(0.01, powerCappedFreqGHz)) * 100);
  }

  // Actual power drawn & thermal resistance
  const actualPowerW = isShutdown
    ? Math.max(12, node.leakageBaseW * 0.35)
    : Math.min(psuLimitW, pLeakW + pDynSlope * effectiveFreqGHz);
  const powerUtilPct = Math.min(100, (actualPowerW / psuLimitW) * 100);
  const powerHeadroomPct = Math.max(0, ((psuLimitW - actualPowerW) / psuLimitW) * 100);

  // Each thermal pad shaves off thermal resistance
  const effectiveRth = Math.max(0.036, cooling.rth - cells.thermal * 0.0042);
  const steadyTempC = clamp(AMBIENT_TEMP_C + actualPowerW * effectiveRth, AMBIENT_TEMP_C, 125);
  const heatRemovedW = Math.max(0, (tempC - AMBIENT_TEMP_C) / effectiveRth);
  const coolingSafeCapacityW = (THROTTLE_START_C - AMBIENT_TEMP_C) / effectiveRth;
  const coolingHeadroomW = coolingSafeCapacityW - actualPowerW;
  const netHeatW = actualPowerW - heatRemovedW; // >0 heating up, <0 cooling down

  // Per-die slight thermal delta based on local compute density vs thermal pads
  const dieALoad = cells.dieA.compute * 1.0 - cells.dieA.thermal * 0.55;
  const dieBLoad = cells.dieB.compute * 1.0 - cells.dieB.thermal * 0.55;
  const loadDiff = dieALoad - dieBLoad;
  const dieATempC = isShutdown ? tempC : clamp(tempC + loadDiff * 0.65, AMBIENT_TEMP_C, 118);
  const dieBTempC = isShutdown ? tempC : clamp(tempC - loadDiff * 0.65, AMBIENT_TEMP_C, 118);

  // Throughput & Queue Model
  const reqRate = Math.max(1, Number(config.reqRate) || 1);
  const tokPerReq = Math.max(1, Number(config.tokPerReq) || 1);
  const ingressTokS = reqRate * tokPerReq;

  const queueCapacity = 64 + cells.sram * 24 + dispatcher.queueBonus;
  const queueTokens = clamp(Number(dynamicState.queueTokens ?? 0), 0, queueCapacity);
  const queuePct = queueCapacity > 0 ? (queueTokens / queueCapacity) * 100 : 0;

  const fp8Boost = config.fp8Enabled ? 1.55 : 1.0;
  const sparseBoost = config.sparsityEnabled ? 1.32 : 1.0;
  const sramHitBonus = Math.min(1.24, 0.80 + cells.sram * 0.07);
  const computeCapTokS = isShutdown
    ? 0
    : cells.compute *
      19.5 *
      node.densityBonus *
      (effectiveFreqGHz / 1.8) *
      fp8Boost *
      sparseBoost *
      dispatcher.eff *
      sramHitBonus;

  const dropRateTokS = Number(dynamicState.dropRateTokS ?? 0);
  const demandTokS = ingressTokS + (queueTokens > 2 ? Math.min(queueTokens * 0.6, computeCapTokS) : 0);
  const outputTokS = isShutdown ? 0 : Math.min(computeCapTokS, demandTokS);
  const computeUtilPct = computeCapTokS > 0 ? Math.min(100, (outputTokS / computeCapTokS) * 100) : 0;

  const isBackpressure = queuePct >= 82 || dropRateTokS > 0.5;
  const isStarved = !isShutdown && computeCapTokS > 0 && computeCapTokS > ingressTokS * 1.42 && queuePct < 18;

  const tokPerJoule = actualPowerW > 1 ? outputTokS / actualPowerW : 0;
  const benchScore = isShutdown
    ? 0
    : Math.max(
        0,
        Math.round(outputTokS * 5.8 + tokPerJoule * 460 - throttlePct * 14 - (isPowerLimited ? 180 : 0) - dropRateTokS * 4)
      );

  // Fan/coolant visual rotation speed (seconds per revolution; smaller = faster)
  const thermalLoadRatio = clamp((tempC - AMBIENT_TEMP_C) / 72, 0.15, 1.35);
  const fanSpinSec = isShutdown ? 0 : clamp(1.9 / (cooling.fanRpmScale * (0.45 + thermalLoadRatio)), 0.28, 2.2);

  // Build plain-Chinese real-time diagnosis + 1-click recommended action
  const diagnosis = buildDiagnosis({
    config,
    node,
    cooling,
    cells,
    tempC,
    isShutdown,
    throttlePct,
    isPowerLimited,
    powerCappedFreqGHz,
    actualPowerW,
    psuLimitW,
    isBackpressure,
    queuePct,
    dropRateTokS,
    isStarved,
    computeUtilPct,
    ingressTokS,
    computeCapTokS,
  });

  return {
    node,
    cooling,
    dispatcher,
    cells,
    targetFreqGHz,
    powerCappedFreqGHz,
    effectiveFreqGHz,
    voltageV,
    undervoltMv,
    pLeakW,
    demandedPowerW,
    actualPowerW,
    psuLimitW,
    powerUtilPct,
    powerHeadroomPct,
    isPowerLimited,
    powerCapPct,
    tempC,
    steadyTempC,
    dieATempC,
    dieBTempC,
    effectiveRth,
    heatRemovedW,
    coolingSafeCapacityW,
    coolingHeadroomW,
    netHeatW,
    throttlePct,
    isShutdown,
    ingressTokS,
    computeCapTokS,
    outputTokS,
    computeUtilPct,
    queueTokens,
    queueCapacity,
    queuePct,
    dropRateTokS,
    isBackpressure,
    isStarved,
    tokPerJoule,
    benchScore,
    fanSpinSec,
    diagnosis,
  };
}

function nextCoolingId(currentId) {
  const idx = COOLING_TIERS.findIndex((c) => c.id === currentId);
  if (idx < 0 || idx >= COOLING_TIERS.length - 1) return COOLING_TIERS[COOLING_TIERS.length - 1].id;
  return COOLING_TIERS[idx + 1].id;
}

function nextPsuW(currentW) {
  const idx = PSU_TIERS.findIndex((p) => p.watts === currentW);
  if (idx < 0 || idx >= PSU_TIERS.length - 1) return PSU_TIERS[PSU_TIERS.length - 1].watts;
  return PSU_TIERS[idx + 1].watts;
}

function buildDiagnosis(ctx) {
  const {
    config,
    cooling,
    tempC,
    isShutdown,
    throttlePct,
    isPowerLimited,
    powerCappedFreqGHz,
    actualPowerW,
    psuLimitW,
    isBackpressure,
    queuePct,
    dropRateTokS,
    isStarved,
    computeUtilPct,
    computeCapTokS,
  } = ctx;

  if (isShutdown) {
    return {
      severity: 'danger',
      tag: '过热停机',
      headline: `结温曾触发 105°C 熔断保护（当前 ${tempC.toFixed(1)}°C）！产出归零`,
      detail: '散热远跟不上产热。先升级到「冷板液冷」并适度降频/降压；结温降至 <80°C 将自动重启（或 <92°C 手动重启）。',
      actionLabel: '一键升级冷板液冷并降温重启',
      patch: {
        coolingId: 'cold_plate',
        targetFreqGHz: Math.min(config.targetFreqGHz, 2.0),
        undervoltMv: Math.min(config.undervoltMv, -60),
        __restartCool: true,
      },
    };
  }

  if (throttlePct > 0 || tempC >= 84) {
    const nextCool = COOLING_MAP[nextCoolingId(config.coolingId)];
    const canUpgradeCool = nextCool.id !== cooling.id;
    return {
      severity: 'danger',
      tag: `热节流 -${throttlePct}%`,
      headline: `别只盯着频率按钮！${tempC.toFixed(0)}°C 高温正迫使芯片降频 -${throttlePct}%`,
      detail: canUpgradeCool
        ? `当前「${cooling.shortName}」快撑不住了。先升级散热到「${nextCool.shortName}」（额外 ${nextCool.deltaW}）或做欠压优化（P∝V²f）省电。`
        : '已经是顶配散热，请适度下调目标频率、开启欠压优化（-80mV）或升级到 3nm 制程！',
      actionLabel: canUpgradeCool ? `升级到 ${nextCool.shortName}` : '一键欠压降温 (-80mV)',
      patch: canUpgradeCool
        ? { coolingId: nextCool.id }
        : { undervoltMv: -80, targetFreqGHz: Math.max(1.8, Number((config.targetFreqGHz - 0.3).toFixed(1))) },
    };
  }

  if (isPowerLimited) {
    const higherPsu = nextPsuW(psuLimitW);
    const canUpgradePsu = higherPsu > psuLimitW;
    return {
      severity: 'warn',
      tag: '供电墙受限',
      headline: `供电不足（${Math.round(actualPowerW)} / ${psuLimitW}W）：可用频率被压低至 ${powerCappedFreqGHz.toFixed(2)} GHz`,
      detail: canUpgradePsu
        ? `散热还有余量，当前卡脖子的是电源！先升级 PSU 到 ${higherPsu}W，或者欠压优化（-80mV）降低功耗墙压力。`
        : '电源已拉满 1000W，建议开启欠压优化（-80mV）或切换到更省电的 3nm 工艺！',
      actionLabel: canUpgradePsu ? `升级电源至 ${higherPsu}W` : '一键欠压省电 (-80mV)',
      patch: canUpgradePsu ? { psuLimitW: higherPsu } : { undervoltMv: -80, node: '3nm' },
    };
  }

  if (isBackpressure) {
    const nextCells = [...config.cells];
    let added = 0;
    for (let i = 0; i < nextCells.length && added < 3; i += 1) {
      if (nextCells[i] === 'empty') {
        nextCells[i] = added < 2 ? 'compute' : 'sram';
        added += 1;
      }
    }
    const recommendFp8 = !config.fp8Enabled;
    return {
      severity: 'warn',
      tag: '队列堵车',
      headline: `入口洪峰导致 KV 队列占用 ${Math.round(queuePct)}%${dropRateTokS > 0.5 ? `（丢包 ${Math.round(dropRateTokS)} tok/s）` : ''}`,
      detail: recommendFp8
        ? '芯片消化速度跟不上请求涌入！开启 FP8 算力加速并补几格算力/SRAM 缓存，或调低入口并发。'
        : '算力已被入口吃满，请补强算力格、升级分流器到全双工或适度调低入口速率。',
      actionLabel: recommendFp8 ? '开启 FP8 并扩充算力格' : '升级分流器并扩充缓存',
      patch: recommendFp8
        ? { fp8Enabled: true, cells: nextCells, dispatcherTier: Math.max(config.dispatcherTier, 2) }
        : { dispatcherTier: 3, cells: nextCells, reqRate: Math.max(10, Math.round(config.reqRate * 0.78)) },
    };
  }

  if (isStarved) {
    const targetReq = Math.min(80, Math.max(config.reqRate + 6, Math.round((computeCapTokS * 0.88) / Math.max(1, config.tokPerReq))));
    return {
      severity: 'info',
      tag: '核心吃不饱',
      headline: `供电散热全绿，但核心利用率仅 ${Math.round(computeUtilPct)}%（喂不饱！）`,
      detail: '你的芯片吞吐上限远高于当前入口速率，提高 REQ/s 才能榨出满血 TOK/S 与高能效比！',
      actionLabel: `将入口速率拉到 ${targetReq} REQ/s`,
      patch: { reqRate: targetReq },
    };
  }

  const allFlagshipOn = config.node === '3nm' && config.fp8Enabled && config.sparsityEnabled;
  return {
    severity: 'ok',
    tag: '黄金平衡',
    headline: '供电 / 散热 / 入口四维平衡！零降频、零撞墙、零堵车',
    detail: allFlagshipOn
      ? '3nm + FP8 + 2:4 稀疏已全开，供电、散热与吞吐处于完美旗舰甜点区！'
      : '当前状态非常健康。你可以试着切到 3nm 工艺、开启 FP8 与 2:4 稀疏加速，或继续冲刺更高 TOK/S！',
    actionLabel:
      config.node !== '3nm'
        ? '体验 3nm 工艺红利'
        : !config.fp8Enabled
          ? '开启 FP8 加速'
          : !config.sparsityEnabled
            ? '开启 2:4 稀疏加速'
            : null,
    patch:
      config.node !== '3nm'
        ? { node: '3nm' }
        : !config.fp8Enabled
          ? { fp8Enabled: true }
          : !config.sparsityEnabled
            ? { sparsityEnabled: true }
            : null,
  };
}

/**
 * Advance thermal soak, KV queue, and token counter by dtSec seconds.
 */
export function stepChipFactoryDynamic(config, prevDynamic, dtSec = 0.18) {
  const sim = computeChipFactoryState(config, prevDynamic);

  // Thermal inertia: smooth approach toward steady-state junction temp
  const isCoolingDown = sim.steadyTempC < sim.tempC;
  const thermalRate = isCoolingDown ? 0.24 : 0.16;
  const nextTempRaw = sim.tempC + (sim.steadyTempC - sim.tempC) * Math.min(1, dtSec * thermalRate * 2.2);
  const nextTempC = clamp(nextTempRaw, AMBIENT_TEMP_C, 118);

  // Shutdown latching & hysteresis auto-recovery
  let nextShutdown = Boolean(prevDynamic.isShutdown);
  if (nextTempC >= SHUTDOWN_C) {
    nextShutdown = true;
  } else if (nextShutdown && nextTempC <= RESTART_SAFE_C) {
    nextShutdown = false;
  }

  // Queue progression
  const incoming = sim.ingressTokS * dtSec;
  const maxDrain = nextShutdown ? 0 : sim.computeCapTokS * dtSec;
  const processed = Math.min(sim.queueTokens + incoming, maxDrain);
  const rawQueue = Math.max(0, sim.queueTokens + incoming - processed);
  const droppedNow = Math.max(0, rawQueue - sim.queueCapacity);
  const nextQueueTokens = Math.min(sim.queueCapacity, rawQueue);
  const instantDropRate = dtSec > 0 ? droppedNow / dtSec : 0;
  const smoothDropRate = prevDynamic.dropRateTokS * 0.65 + instantDropRate * 0.35;

  const nextOutput = (prevDynamic.totalOutputTokens || 0) + processed;
  const cycleCount = (prevDynamic.cycleCount || 0) + 1;

  // Sparkline history (push every 3 ticks)
  const shouldPushHistory = cycleCount % 3 === 0;
  const historyTemp = shouldPushHistory
    ? [...(prevDynamic.historyTemp || []).slice(-17), Number(nextTempC.toFixed(1))]
    : prevDynamic.historyTemp || [nextTempC];
  const historyTokS = shouldPushHistory
    ? [...(prevDynamic.historyTokS || []).slice(-17), Math.round(sim.outputTokS)]
    : prevDynamic.historyTokS || [Math.round(sim.outputTokS)];

  return {
    tempC: nextTempC,
    queueTokens: nextQueueTokens,
    totalOutputTokens: nextOutput,
    dropRateTokS: smoothDropRate,
    cycleCount,
    isShutdown: nextShutdown,
    lastThrottlePct: sim.throttlePct,
    historyTemp,
    historyTokS,
  };
}

export const FACTORY_MISSIONS = [
  {
    id: 'm1_thermal',
    step: 1,
    title: '压住热节流',
    goal: '结温 < 75°C 且热节流 = 0%',
    hint: '升级散热模组（均热板/冷板液冷）或在晶圆加装导热冷板格，也可适度欠压降温。',
    check: (sim) => !sim.isShutdown && sim.tempC < 75 && sim.throttlePct === 0,
    progressText: (sim) => `当前 ${sim.tempC.toFixed(1)}°C / 目标 <75°C · 节流 ${sim.throttlePct}%`,
  },
  {
    id: 'm2_power',
    step: 2,
    title: '击穿供电墙',
    goal: '无供电受限、实际频率 ≥ 2.0 GHz 且功耗余量 ≥ 5%',
    hint: '升级电源 PSU 档位，或使用欠压优化（Undervolt）降低电压 V，基于 P∝V²f 省电！',
    check: (sim) =>
      !sim.isShutdown && !sim.isPowerLimited && sim.effectiveFreqGHz >= 2.0 && sim.powerHeadroomPct >= 5,
    progressText: (sim) =>
      `有效 ${sim.effectiveFreqGHz.toFixed(2)}GHz · 余量 ${sim.powerHeadroomPct.toFixed(0)}%`,
  },
  {
    id: 'm3_throughput',
    step: 3,
    title: '填满晶圆起飞',
    goal: '稳态产出 ≥ 350 TOK/S 且 KV 队列不爆仓',
    hint: '点击空晶圆槽部署 Tensor 算力格与 SRAM 缓存格，并适当提高入口 REQ/s。',
    check: (sim) => !sim.isShutdown && sim.outputTokS >= 350 && !sim.isBackpressure,
    progressText: (sim) => `当前 ${Math.round(sim.outputTokS)} / 350 TOK/S`,
  },
  {
    id: 'm4_node3nm',
    step: 4,
    title: '3nm 工艺红利',
    goal: '切换 3nm，实现 ≥ 700 TOK/S 且能效 ≥ 2.0 TOK/J',
    hint: '在「工艺与预设」分页切到 3NM，并开启 FP8 算力加速与提高入口并发。',
    check: (sim) =>
      !sim.isShutdown && sim.node.id === '3nm' && sim.outputTokS >= 700 && sim.tokPerJoule >= 2.0,
    progressText: (sim) =>
      `${sim.node.label} · ${Math.round(sim.outputTokS)}/700 · ${sim.tokPerJoule.toFixed(2)} TOK/J`,
  },
  {
    id: 'm5_flagship',
    step: 5,
    title: '满血 AI 算力厂',
    goal: '零降频、零撞墙、零丢包：≥ 1000 TOK/S 且结温 < 80°C',
    hint: '融合全部优化：3nm + 液冷 + 充足电源 + FP8/2:4 稀疏 + 全双工调度 + 满载入口！',
    check: (sim) =>
      !sim.isShutdown &&
      sim.throttlePct === 0 &&
      !sim.isPowerLimited &&
      !sim.isBackpressure &&
      sim.dropRateTokS < 0.5 &&
      sim.outputTokS >= 1000 &&
      sim.tempC < 80,
    progressText: (sim) =>
      `${Math.round(sim.outputTokS)}/1000 TOK/S · ${sim.tempC.toFixed(1)}°C`,
  },
];
