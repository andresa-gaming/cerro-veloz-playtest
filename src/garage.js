/**
 * Cerro Veloz: Ruta Nocturna — Garaje "Maestranza Pacífico", Progresión y Persistencia
 * Implementa los 3 vehículos, 3 mejoras mecánicas (0–3), pinturas, neón y guardado seguro en localStorage.
 */

import { CAR_LORE } from './lore.js';
import { normalizePaintId } from './cars3d.js';

const STORAGE_KEY = 'cerro_veloz_mvp_save_v1';

export const CAR_ORDER = ['toro', 'condor', 'centella'];

export const CAR_SPECS = {
  toro: {
    id: 'toro',
    cost: 0,
    maxSpeedKmh: 235,
    maxSpeed: 9400,
    accel: 2350,
    braking: -5600,
    coastDecel: -1100,
    offRoadDecel: -3400,
    offRoadMaxRatio: 0.55,
    steerSpeed: 2.15,
    grip: 1.05,
    driftChargeRate: 18,
    nitroSpeedBonus: 0.28,
  },
  condor: {
    id: 'condor',
    cost: 900,
    maxSpeedKmh: 245,
    maxSpeed: 9800,
    accel: 2450,
    braking: -5800,
    coastDecel: -1150,
    offRoadDecel: -3500,
    offRoadMaxRatio: 0.53,
    steerSpeed: 2.3,
    grip: 1.1,
    driftChargeRate: 22,
    nitroSpeedBonus: 0.30,
  },
  centella: {
    id: 'centella',
    cost: 1800,
    maxSpeedKmh: 260,
    maxSpeed: 10400,
    accel: 2650,
    braking: -5400,
    coastDecel: -1050,
    offRoadDecel: -3800,
    offRoadMaxRatio: 0.50,
    steerSpeed: 1.95,
    grip: 0.94,
    driftChargeRate: 17,
    nitroSpeedBonus: 0.33,
  },
};

export const UPGRADE_DEFS = {
  engine: {
    id: 'engine',
    name: 'Motor',
    desc: 'Más velocidad punta y aceleración',
    costs: [300, 650, 1100],
    maxSpeedBonus: [0, 0.04, 0.08, 0.13],
    accelBonus: [0, 0.06, 0.12, 0.18],
  },
  turbo: {
    id: 'turbo',
    name: 'Turbo / Nitro',
    desc: 'Nitro más veloz, mayor duración y recarga en drift',
    costs: [300, 650, 1100],
    nitroSpeedAdd: [0, 0.03, 0.06, 0.09],
    nitroBurnReduction: [0, 0.07, 0.14, 0.21],
    driftChargeBonus: [0, 0.08, 0.16, 0.25],
  },
  tires: {
    id: 'tires',
    name: 'Neumáticos',
    desc: 'Más agarre, mayor velocidad en drift y menos penalización off-road',
    costs: [300, 650, 1100],
    gripBonus: [0, 0.06, 0.12, 0.18],
    driftSpeedBonus: [0, 0.04, 0.08, 0.12],
    offRoadReduction: [0, 0.15, 0.30, 0.45],
  },
};

export const RACE_REWARDS = {
  baseByPosition: [500, 380, 280, 200, 150, 120],
  fastLapThresholdSec: 50,
  fastLapBonus: 100,
  driftBonusCap: 150,
  pursuitPerfectBonus: 350,
  pursuitEmpPenalty: 100,
};

function clampInt(v, min, max) {
  const n = Math.floor(Number(v) || 0);
  return n < min ? min : n > max ? max : n;
}

function createDefaultCarCustomization(carId) {
  const lore = CAR_LORE[carId] || CAR_LORE.toro;
  return {
    upgrades: { engine: 0, turbo: 0, tires: 0 },
    paint: lore.defaultPaint,
    neon: lore.defaultNeon,
  };
}

function createInitialState() {
  return {
    credits: 300, // Permite probar una mejora Nivel 1 de inmediato o ahorrar para Cóndor
    selectedCar: 'toro',
    selectedMode: 'race', // 'race' | 'pursuit'
    unlockedCars: ['toro'],
    cars: {
      toro: createDefaultCarCustomization('toro'),
      condor: createDefaultCarCustomization('condor'),
      centella: createDefaultCarCustomization('centella'),
    },
    records: {
      race: { bestLap: null, bestTotal: null, wins: 0 },
      pursuit: { bestLap: null, bestTotal: null, wins: 0 },
    },
    settings: {
      muted: false,
      masterVolume: 0.85,
      autoAccel: null, // null = automático según dispositivo (true en táctil, false en PC)
    },
  };
}

/**
 * Calcula los parámetros físicos efectivos de un auto combinando su stock + niveles de mejora.
 */
export function computeCarStats(carId, upgrades = {}) {
  const base = CAR_SPECS[carId] || CAR_SPECS.toro;
  const engLvl = clampInt(upgrades.engine, 0, 3);
  const trbLvl = clampInt(upgrades.turbo, 0, 3);
  const tirLvl = clampInt(upgrades.tires, 0, 3);

  const maxSpeedMult = 1 + UPGRADE_DEFS.engine.maxSpeedBonus[engLvl];
  const accelMult = 1 + UPGRADE_DEFS.engine.accelBonus[engLvl];
  const nitroSpeedAdd = UPGRADE_DEFS.turbo.nitroSpeedAdd[trbLvl];
  const nitroBurnMult = 1 - UPGRADE_DEFS.turbo.nitroBurnReduction[trbLvl];
  const driftChargeMult = 1 + UPGRADE_DEFS.turbo.driftChargeBonus[trbLvl];
  const gripMult = 1 + UPGRADE_DEFS.tires.gripBonus[tirLvl];
  const driftSpeedRatio = Math.min(0.97, 0.91 + UPGRADE_DEFS.tires.driftSpeedBonus[tirLvl] * 0.5);
  const offRoadMult = 1 - UPGRADE_DEFS.tires.offRoadReduction[tirLvl];

  const effectiveMaxSpeed = base.maxSpeed * maxSpeedMult;
  const effectiveAccel = base.accel * accelMult;
  const effectiveGrip = base.grip * gripMult;

  return {
    carId: base.id,
    maxSpeed: effectiveMaxSpeed,
    maxSpeedKmh: effectiveMaxSpeed / 40,
    accel: effectiveAccel,
    braking: base.braking,
    coastDecel: base.coastDecel,
    offRoadDecel: base.offRoadDecel * offRoadMult,
    offRoadMaxRatio: Math.min(0.78, base.offRoadMaxRatio + (1 - offRoadMult) * 0.25),
    steerSpeed: base.steerSpeed * (1 + UPGRADE_DEFS.tires.gripBonus[tirLvl] * 0.35),
    grip: effectiveGrip,
    driftSpeedRatio,
    driftChargeRate: base.driftChargeRate,
    driftChargeMult,
    nitroSpeedBonus: base.nitroSpeedBonus + nitroSpeedAdd,
    nitroBurnRate: 28 * nitroBurnMult,
    upgradeFactor: (maxSpeedMult - 1) + (accelMult - 1) * 0.35, // usado por IA para escalar solo +35%
  };
}

/**
 * Devuelve barras normalizadas 0..100 para el Garaje (Velocidad, Aceleración, Drift/Agarre, Nitro).
 */
export function getNormalizedStatBars(carId, upgrades = {}) {
  const st = computeCarStats(carId, upgrades);
  const clamp100 = (v) => Math.max(8, Math.min(100, Math.round(v)));
  const speedBar = clamp100(((st.maxSpeedKmh - 190) / (300 - 190)) * 100);
  const accelBar = clamp100(((st.accel - 1900) / (3200 - 1900)) * 100);
  const gripBar = clamp100((((st.grip * 0.65 + st.steerSpeed * 0.28) - 1.0) / (1.56 - 1.0)) * 100);
  const nitroScore = st.nitroSpeedBonus * 140 + (st.driftChargeRate * st.driftChargeMult) * 1.45 + (28 / st.nitroBurnRate) * 20;
  const nitroBar = clamp100(((nitroScore - 62) / (122 - 62)) * 100);

  return {
    speed: speedBar,
    accel: accelBar,
    handling: gripBar,
    nitro: nitroBar,
  };
}

/**
 * Calcula el desglose de créditos de una carrera según la tabla del GDD.
 */
export function calculateRaceRewards({ position, bestLapSec, driftPoints, mode, empHits = 0 }) {
  const posIdx = clampInt(position - 1, 0, 5);
  const baseCredits = RACE_REWARDS.baseByPosition[posIdx] || 120;
  const fastLapBonus =
    Number.isFinite(bestLapSec) && bestLapSec > 0 && bestLapSec < RACE_REWARDS.fastLapThresholdSec
      ? RACE_REWARDS.fastLapBonus
      : 0;
  const driftBonus = Math.min(
    RACE_REWARDS.driftBonusCap,
    Math.floor(Math.max(0, driftPoints || 0) / 100)
  );
  const pursuitBonus =
    mode === 'pursuit'
      ? Math.max(0, RACE_REWARDS.pursuitPerfectBonus - clampInt(empHits, 0, 10) * RACE_REWARDS.pursuitEmpPenalty)
      : 0;

  return {
    baseCredits,
    fastLapBonus,
    driftBonus,
    pursuitBonus,
    total: baseCredits + fastLapBonus + driftBonus + pursuitBonus,
  };
}

function sanitizeLoadedState(raw) {
  const def = createInitialState();
  if (!raw || typeof raw !== 'object') return def;

  def.credits = Math.max(0, Math.floor(Number(raw.credits) || 0));
  if (CAR_ORDER.includes(raw.selectedCar)) {
    def.selectedCar = raw.selectedCar;
  }
  if (raw.selectedMode === 'race' || raw.selectedMode === 'pursuit') {
    def.selectedMode = raw.selectedMode;
  }
  if (Array.isArray(raw.unlockedCars)) {
    const valid = raw.unlockedCars.filter((id) => CAR_ORDER.includes(id));
    if (!valid.includes('toro')) valid.unshift('toro');
    def.unlockedCars = Array.from(new Set(valid));
  }
  if (!def.unlockedCars.includes(def.selectedCar)) {
    def.selectedCar = 'toro';
  }

  for (const carId of CAR_ORDER) {
    const srcCar = raw.cars && raw.cars[carId];
    if (srcCar && typeof srcCar === 'object') {
      if (srcCar.upgrades && typeof srcCar.upgrades === 'object') {
        def.cars[carId].upgrades.engine = clampInt(srcCar.upgrades.engine, 0, 3);
        def.cars[carId].upgrades.turbo = clampInt(srcCar.upgrades.turbo, 0, 3);
        def.cars[carId].upgrades.tires = clampInt(srcCar.upgrades.tires, 0, 3);
      }
      if (typeof srcCar.paint === 'string' && srcCar.paint.length > 0) {
        def.cars[carId].paint = normalizePaintId(srcCar.paint);
      }
      if (typeof srcCar.neon === 'string' && srcCar.neon.length > 0) {
        def.cars[carId].neon = srcCar.neon;
      }
    }
  }

  for (const mode of ['race', 'pursuit']) {
    const rec = raw.records && raw.records[mode];
    if (rec && typeof rec === 'object') {
      def.records[mode].bestLap =
        typeof rec.bestLap === 'number' && rec.bestLap > 10 && Number.isFinite(rec.bestLap)
          ? rec.bestLap
          : null;
      def.records[mode].bestTotal =
        typeof rec.bestTotal === 'number' && rec.bestTotal > 30 && Number.isFinite(rec.bestTotal)
          ? rec.bestTotal
          : null;
      def.records[mode].wins = Math.max(0, Math.floor(Number(rec.wins) || 0));
    }
  }

  if (raw.settings && typeof raw.settings === 'object') {
    def.settings.muted = Boolean(raw.settings.muted);
    if (typeof raw.settings.masterVolume === 'number' && Number.isFinite(raw.settings.masterVolume)) {
      def.settings.masterVolume = Math.max(0, Math.min(1, raw.settings.masterVolume));
    }
    if (typeof raw.settings.autoAccel === 'boolean' || raw.settings.autoAccel === null) {
      def.settings.autoAccel = raw.settings.autoAccel;
    }
  }

  return def;
}

export function createGarageStore() {
  let state = load();

  function load() {
    try {
      if (typeof localStorage === 'undefined') return createInitialState();
      const text = localStorage.getItem(STORAGE_KEY);
      if (!text) return createInitialState();
      return sanitizeLoadedState(JSON.parse(text));
    } catch {
      return createInitialState();
    }
  }

  function save() {
    try {
      if (typeof localStorage === 'undefined') return false;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }

  function getState() {
    return state;
  }

  function isUnlocked(carId) {
    return state.unlockedCars.includes(carId);
  }

  function getCarConfig(carId = state.selectedCar) {
    return state.cars[carId] || state.cars.toro;
  }

  function getActiveCarStats() {
    const cfg = getCarConfig(state.selectedCar);
    return {
      ...computeCarStats(state.selectedCar, cfg.upgrades),
      paint: cfg.paint,
      neon: cfg.neon,
      upgrades: { ...cfg.upgrades },
    };
  }

  function selectMode(mode) {
    if (mode !== 'race' && mode !== 'pursuit') return false;
    state.selectedMode = mode;
    save();
    return true;
  }

  function selectCar(carId) {
    if (!CAR_ORDER.includes(carId) || !isUnlocked(carId)) return false;
    state.selectedCar = carId;
    save();
    return true;
  }

  function buyCar(carId) {
    if (!CAR_ORDER.includes(carId)) return { ok: false, reason: 'invalid' };
    if (isUnlocked(carId)) {
      state.selectedCar = carId;
      save();
      return { ok: true, alreadyUnlocked: true };
    }
    const cost = CAR_SPECS[carId].cost;
    if (state.credits < cost) return { ok: false, reason: 'credits', cost };
    state.credits -= cost;
    state.unlockedCars.push(carId);
    state.selectedCar = carId;
    save();
    return { ok: true, cost };
  }

  function getUpgradeCost(carId, category) {
    const def = UPGRADE_DEFS[category];
    const cfg = state.cars[carId];
    if (!def || !cfg) return null;
    const lvl = cfg.upgrades[category] || 0;
    if (lvl >= 3) return null;
    return def.costs[lvl];
  }

  function buyUpgrade(carId, category) {
    if (!isUnlocked(carId)) return { ok: false, reason: 'locked' };
    const cost = getUpgradeCost(carId, category);
    if (cost === null) return { ok: false, reason: 'maxed' };
    if (state.credits < cost) return { ok: false, reason: 'credits', cost };
    state.credits -= cost;
    state.cars[carId].upgrades[category] += 1;
    save();
    return { ok: true, level: state.cars[carId].upgrades[category], cost };
  }

  function setPaint(carId, paintId) {
    if (!state.cars[carId]) return false;
    state.cars[carId].paint = normalizePaintId(paintId);
    save();
    return true;
  }

  function setNeon(carId, neonId) {
    if (!state.cars[carId]) return false;
    state.cars[carId].neon = neonId;
    save();
    return true;
  }

  function canAffordAnyUpgradeOrCar() {
    for (const carId of CAR_ORDER) {
      if (!isUnlocked(carId) && state.credits >= CAR_SPECS[carId].cost) return true;
    }
    const sel = state.selectedCar;
    for (const cat of ['engine', 'turbo', 'tires']) {
      const c = getUpgradeCost(sel, cat);
      if (c !== null && state.credits >= c) return true;
    }
    return false;
  }

  function recordRaceResult({ mode, position, totalTimeSec, bestLapSec, driftPoints, empHits }) {
    const safeMode = mode === 'pursuit' ? 'pursuit' : 'race';
    const rewards = calculateRaceRewards({ position, bestLapSec, driftPoints, mode: safeMode, empHits });
    state.credits += rewards.total;

    const rec = state.records[safeMode];
    let isNewLapRecord = false;
    let isNewTotalRecord = false;

    if (Number.isFinite(bestLapSec) && bestLapSec > 5 && (rec.bestLap === null || bestLapSec < rec.bestLap)) {
      rec.bestLap = bestLapSec;
      isNewLapRecord = true;
    }
    if (Number.isFinite(totalTimeSec) && totalTimeSec > 15 && (rec.bestTotal === null || totalTimeSec < rec.bestTotal)) {
      rec.bestTotal = totalTimeSec;
      isNewTotalRecord = true;
    }
    if (position === 1) {
      rec.wins += 1;
    }

    save();
    return { rewards, isNewLapRecord, isNewTotalRecord };
  }

  function setSetting(key, value) {
    if (!(key in state.settings)) return false;
    state.settings[key] = value;
    save();
    return true;
  }

  function unlockAllForQa() {
    state.credits = Math.max(state.credits, 10000);
    state.unlockedCars = [...CAR_ORDER];
    save();
    return state;
  }

  function resetProgress() {
    const keepSettings = { ...state.settings };
    state = createInitialState();
    state.settings = keepSettings;
    save();
    return state;
  }

  return {
    getState,
    isUnlocked,
    getCarConfig,
    getActiveCarStats,
    selectMode,
    selectCar,
    buyCar,
    getUpgradeCost,
    buyUpgrade,
    setPaint,
    setNeon,
    canAffordAnyUpgradeOrCar,
    recordRaceResult,
    setSetting,
    unlockAllForQa,
    resetProgress,
  };
}
