/**
 * Cerro Veloz: Ruta Nocturna — Bucle Principal, Motor WebGL 3D PBR y Controlador de UI
 * Integra Three.js PBR (renderer3d.js, cars3d.js, chile_env3d.js), audio.js, lore.js,
 * track.js, physics.js, ai.js, input.js y garage.js.
 * ES Module puro, 60 FPS objetivo en PC y Android Chrome, cero CDNs externos.
 */

import { PAINT_CATALOG, NEON_CATALOG, preloadCarModels } from './cars3d.js';
import { createRaceRenderer3D, createGarage3D } from './renderer3d.js';
import { createAudioEngine } from './audio.js';
import { LORE, CAR_LORE, pickRadioMessage } from './lore.js';
import { buildValparaisoTrack, getSectorInfo, getUpcomingCurveAlert, wrapZ, wrapSegIndex } from './track.js';
import {
  PHYSICS_CONSTANTS,
  createPlayerState,
  applyPerfectLaunch,
  stepPlayerPhysics,
} from './physics.js';
import {
  createRivals,
  updateRivals,
  computeStandings,
  createInterceptor,
  updateInterceptor,
} from './ai.js';
import { createInputManager } from './input.js';
import {
  CAR_ORDER,
  CAR_SPECS,
  UPGRADE_DEFS,
  createGarageStore,
  computeCarStats,
  getNormalizedStatBars,
} from './garage.js';

// -----------------------------------------------------------------------------
// CONSTANTES DE RENDER Y CARRERA
// -----------------------------------------------------------------------------

const TOTAL_LAPS = 3;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '--:--.--';
  const mins = Math.floor(sec / 60);
  const rem = sec - mins * 60;
  const whole = Math.floor(rem);
  const centis = Math.floor((rem - whole) * 100);
  return `${String(mins).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

function formatCredits(n) {
  return `${Math.round(n || 0).toLocaleString('es-CL')} CR`;
}

// -----------------------------------------------------------------------------
// REFERENCIAS DOM
// -----------------------------------------------------------------------------

const el = {
  app: document.getElementById('app'),
  canvasStage: document.getElementById('canvas-stage'),
  canvas: document.getElementById('game-canvas'),
  garageCanvas: document.getElementById('garage-canvas'),

  // Pantallas
  screenMenu: document.getElementById('screen-menu'),
  screenGarage: document.getElementById('screen-garage'),
  hudRace: document.getElementById('hud-race'),
  screenPause: document.getElementById('screen-pause'),
  screenResults: document.getElementById('screen-results'),

  // Menú
  menuCredits: document.getElementById('menu-credits'),
  menuBestLap: document.getElementById('menu-best-lap'),
  menuCarPill: document.getElementById('menu-car-pill'),
  modeRaceBtn: document.getElementById('mode-race-btn'),
  modePursuitBtn: document.getElementById('mode-pursuit-btn'),
  btnMenuPlay: document.getElementById('btn-menu-play'),
  btnMenuGarage: document.getElementById('btn-menu-garage'),
  btnMenuMute: document.getElementById('btn-menu-mute'),
  menuVolume: document.getElementById('menu-volume'),
  toggleMenuAutoAccel: document.getElementById('toggle-menu-autoaccel'),
  menuModelsBadge: document.getElementById('menu-models-badge'),
  menuModelsBadgeText: document.getElementById('menu-models-badge-text'),

  // Garaje
  btnGarageBack: document.getElementById('btn-garage-back'),
  garageCredits: document.getElementById('garage-credits'),
  garageCarTabs: document.getElementById('garage-car-tabs'),
  garageModelsBadge: document.getElementById('garage-models-badge'),
  garageModelsBadgeText: document.getElementById('garage-models-badge-text'),
  garageLockBanner: document.getElementById('garage-lock-banner'),
  garageLockText: document.getElementById('garage-lock-text'),
  btnGarageBuyCar: document.getElementById('btn-garage-buy-car'),
  garageCarName: document.getElementById('garage-car-name'),
  garageCarRole: document.getElementById('garage-car-role'),
  garageCarMotto: document.getElementById('garage-car-motto'),
  garageCarDesc: document.getElementById('garage-car-desc'),
  garageUpgrades: document.getElementById('garage-upgrades'),
  garagePaints: document.getElementById('garage-paints'),
  garageNeons: document.getElementById('garage-neons'),
  btnGarageQaUnlock: document.getElementById('btn-garage-qa-unlock'),
  btnGarageReset: document.getElementById('btn-garage-reset'),
  btnGaragePlay: document.getElementById('btn-garage-play'),

  statSpeedFill: document.getElementById('stat-speed-fill'),
  statSpeedPreview: document.getElementById('stat-speed-preview'),
  statSpeedVal: document.getElementById('stat-speed-val'),
  statAccelFill: document.getElementById('stat-accel-fill'),
  statAccelPreview: document.getElementById('stat-accel-preview'),
  statAccelVal: document.getElementById('stat-accel-val'),
  statHandlingFill: document.getElementById('stat-handling-fill'),
  statHandlingPreview: document.getElementById('stat-handling-preview'),
  statHandlingVal: document.getElementById('stat-handling-val'),
  statNitroFill: document.getElementById('stat-nitro-fill'),
  statNitroPreview: document.getElementById('stat-nitro-preview'),
  statNitroVal: document.getElementById('stat-nitro-val'),

  // HUD Carrera
  hudPos: document.getElementById('hud-pos'),
  hudLap: document.getElementById('hud-lap'),
  hudSector: document.getElementById('hud-sector'),
  hudProgressFill: document.getElementById('hud-progress-fill'),
  hudProgressDots: document.getElementById('hud-progress-dots'),
  hudCurveAlert: document.getElementById('hud-curve-alert'),
  hudCurveArrow: document.getElementById('hud-curve-arrow'),
  hudCurveLabel: document.getElementById('hud-curve-label'),
  hudPursuitBar: document.getElementById('hud-pursuit-bar'),
  hudPursuitState: document.getElementById('hud-pursuit-state'),
  hudContainmentPct: document.getElementById('hud-containment-pct'),
  hudContainmentFill: document.getElementById('hud-containment-fill'),
  hudRadio: document.getElementById('hud-radio'),
  hudRadioSpeaker: document.getElementById('hud-radio-speaker'),
  hudRadioText: document.getElementById('hud-radio-text'),
  hudTime: document.getElementById('hud-time'),
  hudBestLap: document.getElementById('hud-best-lap'),
  btnHudMute: document.getElementById('btn-hud-mute'),
  btnHudPause: document.getElementById('btn-hud-pause'),
  hudCountdown: document.getElementById('hud-countdown'),
  hudCallout: document.getElementById('hud-callout'),
  hudDriftPill: document.getElementById('hud-drift-pill'),
  hudSlipstreamPill: document.getElementById('hud-slipstream-pill'),
  hudKmh: document.getElementById('hud-kmh'),
  hudGear: document.getElementById('hud-gear'),
  hudRpmFill: document.getElementById('hud-rpm-fill'),
  hudNitroLabel: document.getElementById('hud-nitro-label'),
  hudNitroFill: document.getElementById('hud-nitro-fill'),

  // Táctil
  touchControls: document.getElementById('touch-controls'),
  touchSteerZone: document.getElementById('touch-steer-zone'),
  btnTouchLeft: document.getElementById('btn-touch-left'),
  btnTouchRight: document.getElementById('btn-touch-right'),
  btnTouchDrift: document.getElementById('btn-touch-drift'),
  btnTouchNitro: document.getElementById('btn-touch-nitro'),
  btnTouchBrake: document.getElementById('btn-touch-brake'),
  btnTouchGas: document.getElementById('btn-touch-gas'),

  // Pausa
  btnPauseMute: document.getElementById('btn-pause-mute'),
  pauseVolume: document.getElementById('pause-volume'),
  togglePauseAutoAccel: document.getElementById('toggle-pause-autoaccel'),
  btnPauseResume: document.getElementById('btn-pause-resume'),
  btnPauseRestart: document.getElementById('btn-pause-restart'),
  btnPauseGarage: document.getElementById('btn-pause-garage'),
  btnPauseMenu: document.getElementById('btn-pause-menu'),

  // Resultados
  resPosBadge: document.getElementById('res-pos-badge'),
  resModeLabel: document.getElementById('res-mode-label'),
  resHeadline: document.getElementById('res-headline'),
  resTotalTime: document.getElementById('res-total-time'),
  resBestLap: document.getElementById('res-best-lap'),
  resNewRecord: document.getElementById('res-new-record'),
  resDriftPts: document.getElementById('res-drift-pts'),
  resPursuitTile: document.getElementById('res-pursuit-tile'),
  resPursuitStatus: document.getElementById('res-pursuit-status'),
  resCrBase: document.getElementById('res-cr-base'),
  resCrLap: document.getElementById('res-cr-lap'),
  resCrDrift: document.getElementById('res-cr-drift'),
  resPursuitRewardRow: document.getElementById('res-pursuit-reward-row'),
  resCrPursuit: document.getElementById('res-cr-pursuit'),
  resCrTotal: document.getElementById('res-cr-total'),
  resCrBalance: document.getElementById('res-cr-balance'),
  resRadioQuote: document.getElementById('res-radio-quote'),
  btnResRetry: document.getElementById('btn-res-retry'),
  btnResGarage: document.getElementById('btn-res-garage'),
  resGarageBadge: document.getElementById('res-garage-badge'),
  btnResMenu: document.getElementById('btn-res-menu'),
};

// -----------------------------------------------------------------------------
// ESTADO GLOBAL DE LA APLICACIÓN
// -----------------------------------------------------------------------------

const track = buildValparaisoTrack();
const store = createGarageStore();
const audio = createAudioEngine();
const race3d = createRaceRenderer3D(el.canvas, track);
const garage3d = createGarage3D(el.garageCanvas);

let currentScreen = 'menu'; // 'menu' | 'garage' | 'race' | 'paused' | 'results'
let garagePreviewCarId = store.getState().selectedCar;
let garageHoverUpgrade = null;

// Estado de carrera activa
let raceMode = 'race';
let racePhase = 'idle'; // 'idle' | 'countdown' | 'running' | 'finished'
let countdownTimer = 0;
let lastCountdownInt = 4;
let perfectLaunchWindowHit = false;
let raceTime = 0;
let goHideTimer = 0;
let player = null;
let rivals = [];
let interceptor = null;

// Horizonte panorámico y entorno
let skyYaw = 0;
let demoCameraZ = 0;
let globalTime = 0;

// Rendimiento adaptativo 60 FPS (GDD GF-01)
let lowFpsDuration = 0;
let goodFpsDuration = 0;
let qualityReduced = false;
let resetConfirmTimer = 0;

// Radio y callouts sin spam
let radioTimer = 0;
let radioCooldown = 0;
let calloutTimer = 0;
let posFlashTimer = 0;
let prevPlayerPos = 6;
let sectorBannerTimer = 0;

// Pool de puntos en barra de progreso del circuito
let progressDots = {
  player: null,
  rivals: [],
  aegis: null,
};

// Inicializar configuraciones guardadas de audio
{
  const st = store.getState();
  audio.setMuted(st.settings.muted);
  audio.setMasterVolume(st.settings.masterVolume);
}

const input = createInputManager({
  touchOverlay: el.touchControls,
  steerZone: el.touchSteerZone,
  btnLeft: el.btnTouchLeft,
  btnRight: el.btnTouchRight,
  btnDrift: el.btnTouchDrift,
  btnNitro: el.btnTouchNitro,
  btnBrake: el.btnTouchBrake,
  btnGas: el.btnTouchGas,
  initialAutoAccel: store.getState().settings.autoAccel,
  onFirstGesture: () => {
    audio.unlock();
    if (currentScreen === 'menu' || currentScreen === 'garage') {
      audio.startMusic('menu', 0.45);
    }
  },
  onPause: () => {
    if (currentScreen === 'race') pauseRace();
    else if (currentScreen === 'paused') resumeRace();
  },
  onMute: () => toggleMute(),
  onRetry: () => {
    if (currentScreen === 'paused' || currentScreen === 'results') {
      startRace();
    }
  },
});

// -----------------------------------------------------------------------------
// DIMENSIONAMIENTO RESPONSIVE DEL CANVAS
// -----------------------------------------------------------------------------

function resizeCanvas() {
  const rect = el.canvasStage.getBoundingClientRect();
  race3d.resize(rect.width, rect.height);

  if (currentScreen === 'garage' && el.garageCanvas) {
    const gRect = el.garageCanvas.getBoundingClientRect();
    if (gRect.width > 0 && gRect.height > 0) {
      garage3d.resize(gRect.width, gRect.height);
    }
  }
}

window.addEventListener('resize', resizeCanvas);
window.addEventListener('orientationchange', () => setTimeout(resizeCanvas, 120));

// -----------------------------------------------------------------------------
// CONTROLES DE AUDIO Y OPCIONES COMPARTIDAS
// -----------------------------------------------------------------------------

function syncAudioAndOptionsUi() {
  const muted = audio.isMuted();
  const volPct = Math.round((store.getState().settings.masterVolume ?? 0.85) * 100);
  const autoOn = input.getAutoAccel();

  const muteLabel = muted ? '🔇 SONIDO OFF' : '🔊 SONIDO ON';
  const muteIcon = muted ? '🔇' : '🔊';

  el.btnMenuMute.textContent = muteLabel;
  el.btnPauseMute.textContent = muteLabel;
  el.btnHudMute.textContent = muteIcon;

  el.menuVolume.value = String(volPct);
  el.pauseVolume.value = String(volPct);

  const autoLabel = autoOn ? 'AUTO-GAS: ON' : 'AUTO-GAS: OFF';
  el.toggleMenuAutoAccel.textContent = autoLabel;
  el.togglePauseAutoAccel.textContent = autoLabel;
}

function toggleMute() {
  audio.unlock();
  const next = !audio.isMuted();
  audio.setMuted(next);
  store.setSetting('muted', next);
  syncAudioAndOptionsUi();
}

function setVolumeFromSlider(val) {
  audio.unlock();
  const v = clamp(Number(val) / 100, 0, 1);
  audio.setMasterVolume(v);
  store.setSetting('masterVolume', v);
  if (v > 0 && audio.isMuted()) {
    audio.setMuted(false);
    store.setSetting('muted', false);
  }
  syncAudioAndOptionsUi();
}

function toggleAutoAccel() {
  audio.unlock();
  audio.playSfx('ui_click');
  const next = !input.getAutoAccel();
  input.setAutoAccel(next);
  store.setSetting('autoAccel', next);
  syncAudioAndOptionsUi();
}

// -----------------------------------------------------------------------------
// CAMBIO DE PANTALLAS
// -----------------------------------------------------------------------------

function showScreen(name) {
  currentScreen = name;
  el.screenMenu.classList.toggle('screen-active', name === 'menu');
  el.screenGarage.classList.toggle('screen-active', name === 'garage');
  el.hudRace.classList.toggle('screen-active', name === 'race' || name === 'paused');
  el.screenPause.classList.toggle('screen-active', name === 'paused');
  el.screenResults.classList.toggle('screen-active', name === 'results');
  el.app.classList.toggle('in-race', name === 'race' || name === 'paused');

  if (name !== 'garage' && resetConfirmTimer > 0) {
    resetConfirmTimer = 0;
    el.btnGarageReset.textContent = 'REINICIAR PROGRESO';
    el.btnGarageReset.classList.remove('btn-amber');
  }

  if (name === 'menu') {
    audio.updateEngine({ active: false });
    audio.startMusic('menu', 0.45);
    renderMenuUi();
  } else if (name === 'garage') {
    audio.updateEngine({ active: false });
    audio.startMusic('menu', 0.4);
    garagePreviewCarId = store.getState().selectedCar;
    garageHoverUpgrade = null;
    renderGarageUi();
  } else if (name === 'paused') {
    audio.updateEngine({ active: false });
    syncAudioAndOptionsUi();
  } else if (name === 'results') {
    audio.updateEngine({ active: false });
  }

  resizeCanvas();
}

// -----------------------------------------------------------------------------
// MENÚ PRINCIPAL
// -----------------------------------------------------------------------------

function renderMenuUi() {
  const st = store.getState();
  el.menuCredits.textContent = formatCredits(st.credits);
  const rec = st.records[st.selectedMode];
  el.menuBestLap.textContent = rec && rec.bestLap ? formatTime(rec.bestLap) : '--:--.--';

  const carInfo = CAR_LORE[st.selectedCar] || CAR_LORE.toro;
  el.menuCarPill.textContent = (carInfo.shortName || carInfo.name).toUpperCase();

  const isRace = st.selectedMode === 'race';
  el.modeRaceBtn.classList.toggle('selected', isRace);
  el.modeRaceBtn.setAttribute('aria-checked', String(isRace));
  el.modePursuitBtn.classList.toggle('selected', !isRace);
  el.modePursuitBtn.setAttribute('aria-checked', String(!isRace));

  syncAudioAndOptionsUi();
}

// -----------------------------------------------------------------------------
// GARAJE (MAESTRANZA PACÍFICO)
// -----------------------------------------------------------------------------

function renderGarageStats() {
  const carId = garagePreviewCarId;
  const cfg = store.getCarConfig(carId);
  const baseBars = getNormalizedStatBars(carId, cfg.upgrades);
  const effectiveStats = computeCarStats(carId, cfg.upgrades);

  let previewBars = baseBars;
  if (garageHoverUpgrade && store.isUnlocked(carId)) {
    const curLvl = cfg.upgrades[garageHoverUpgrade] || 0;
    if (curLvl < 3) {
      previewBars = getNormalizedStatBars(carId, {
        ...cfg.upgrades,
        [garageHoverUpgrade]: curLvl + 1,
      });
    }
  }

  el.statSpeedFill.style.width = `${baseBars.speed}%`;
  el.statSpeedPreview.style.width = `${previewBars.speed}%`;
  el.statSpeedVal.textContent = `${Math.round(effectiveStats.maxSpeedKmh)}`;

  el.statAccelFill.style.width = `${baseBars.accel}%`;
  el.statAccelPreview.style.width = `${previewBars.accel}%`;
  el.statAccelVal.textContent = `${baseBars.accel}`;

  el.statHandlingFill.style.width = `${baseBars.handling}%`;
  el.statHandlingPreview.style.width = `${previewBars.handling}%`;
  el.statHandlingVal.textContent = `${baseBars.handling}`;

  el.statNitroFill.style.width = `${baseBars.nitro}%`;
  el.statNitroPreview.style.width = `${previewBars.nitro}%`;
  el.statNitroVal.textContent = `${baseBars.nitro}`;
}

function renderGarageUi() {
  const st = store.getState();
  const carId = garagePreviewCarId;
  const unlocked = store.isUnlocked(carId);
  const lore = CAR_LORE[carId];
  const spec = CAR_SPECS[carId];
  const cfg = store.getCarConfig(carId);

  el.garageCredits.textContent = formatCredits(st.credits);
  el.garageCarName.textContent = lore.name;
  el.garageCarRole.textContent = lore.role;
  el.garageCarMotto.textContent = `"${lore.motto}"`;
  el.garageCarDesc.textContent = lore.description;

  // Tabs de 3 autos
  el.garageCarTabs.innerHTML = '';
  for (const id of CAR_ORDER) {
    const isUnl = store.isUnlocked(id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `car-tab${id === carId ? ' active' : ''}${isUnl ? '' : ' locked'}`;
    btn.innerHTML = `<strong>${CAR_LORE[id].shortName || CAR_LORE[id].name}</strong><span>${isUnl ? (st.selectedCar === id ? 'EQUIPADO' : 'LISTO') : `🔒 ${formatCredits(CAR_SPECS[id].cost)}`}</span>`;
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playSfx('ui_click');
      garagePreviewCarId = id;
      garageHoverUpgrade = null;
      if (isUnl) store.selectCar(id);
      renderGarageUi();
    });
    el.garageCarTabs.appendChild(btn);
  }

  // Banner de desbloqueo si el auto está bloqueado
  if (!unlocked) {
    el.garageLockBanner.classList.remove('hidden');
    el.garageLockText.textContent = `DESBLOQUEAR ${lore.name.toUpperCase()} · ${formatCredits(spec.cost)}`;
    el.btnGarageBuyCar.textContent = `COMPRAR (${formatCredits(spec.cost)})`;
    el.btnGarageBuyCar.disabled = st.credits < spec.cost;
  } else {
    el.garageLockBanner.classList.add('hidden');
  }

  // Mejoras mecánicas (Motor, Turbo, Neumáticos)
  el.garageUpgrades.innerHTML = '';
  for (const cat of ['engine', 'turbo', 'tires']) {
    const def = UPGRADE_DEFS[cat];
    const lvl = cfg.upgrades[cat] || 0;
    const cost = store.getUpgradeCost(carId, cat);

    const row = document.createElement('div');
    row.className = 'upgrade-item';

    const pipsHtml = [1, 2, 3]
      .map((n) => `<span class="pip${lvl >= n ? ' filled' : ''}"></span>`)
      .join('');

    const meta = document.createElement('div');
    meta.className = 'upgrade-meta';
    meta.innerHTML = `<strong>${def.name} · NV ${lvl}/3</strong><small>${def.desc}</small><div class="upgrade-pips">${pipsHtml}</div>`;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = cost === null ? 'btn btn-subtle btn-sm' : 'btn btn-amber btn-sm';
    if (!unlocked) {
      btn.textContent = 'BLOQUEADO';
      btn.disabled = true;
    } else if (cost === null) {
      btn.textContent = 'MÁXIMO';
      btn.disabled = true;
    } else {
      btn.textContent = `MEJORAR · ${cost} CR`;
      btn.disabled = st.credits < cost;
    }

    btn.addEventListener('mouseenter', () => {
      garageHoverUpgrade = cat;
      renderGarageStats();
    });
    btn.addEventListener('mouseleave', () => {
      garageHoverUpgrade = null;
      renderGarageStats();
    });
    btn.addEventListener('click', () => {
      audio.unlock();
      const res = store.buyUpgrade(carId, cat);
      if (res.ok) {
        audio.playSfx('ui_upgrade');
        garageHoverUpgrade = null;
        renderGarageUi();
      }
    });

    row.appendChild(meta);
    row.appendChild(btn);
    el.garageUpgrades.appendChild(row);
  }

  // Swatches de Pintura PBR Realista (7 opciones, compatibles con alias v1)
  el.garagePaints.innerHTML = '';
  for (const p of PAINT_CATALOG) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `swatch-btn${cfg.paint === p.id ? ' selected' : ''}`;
    btn.style.backgroundColor = p.hex;
    btn.title = p.name;
    btn.setAttribute('aria-label', p.name);
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playSfx('ui_click');
      store.setPaint(carId, p.id);
      renderGarageUi();
    });
    el.garagePaints.appendChild(btn);
  }

  // Swatches de Neón Underglow (7 opciones)
  el.garageNeons.innerHTML = '';
  for (const n of NEON_CATALOG) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `swatch-btn${n.hex ? '' : ' swatch-off'}${cfg.neon === n.id ? ' selected' : ''}`;
    if (n.hex) {
      btn.style.backgroundColor = n.hex;
      btn.style.boxShadow = cfg.neon === n.id ? `0 0 0 3px #FFFFFF, 0 0 14px ${n.hex}` : `0 0 8px ${n.hex}`;
    }
    btn.title = n.name;
    btn.setAttribute('aria-label', n.name);
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playSfx('ui_click');
      store.setNeon(carId, n.id);
      renderGarageUi();
    });
    el.garageNeons.appendChild(btn);
  }

  // Sincronizar modelo 3D en vivo en el Garaje subterráneo
  garage3d.setCar(carId, cfg.paint, cfg.neon);

  el.btnGaragePlay.disabled = !unlocked;
  el.btnGaragePlay.textContent = unlocked ? LORE.ui.garagePlayCta : 'DESBLOQUEA ESTE AUTO PRIMERO';

  renderGarageStats();
}

// -----------------------------------------------------------------------------
// RADIO Y CALLOUTS DEL HUD
// -----------------------------------------------------------------------------

function triggerRadio(eventKey, force = false) {
  if (!force && radioCooldown > 0) return;
  const msg = pickRadioMessage(eventKey);
  if (!msg) return;

  el.hudRadioSpeaker.textContent = msg.speaker;
  el.hudRadioSpeaker.style.color = msg.accent || '#FFB703';
  el.hudRadio.style.borderLeftColor = msg.accent || '#FFB703';
  el.hudRadioText.textContent = msg.text;
  el.hudRadio.classList.remove('hidden');

  radioTimer = 3.2;
  radioCooldown = force ? 2.6 : 5.2;
}

function showCallout(text, style = 'cyan', duration = 1.45) {
  el.hudCallout.textContent = text;
  el.hudCallout.className = 'callout-banner';
  if (style === 'amber') el.hudCallout.classList.add('callout-amber');
  if (style === 'danger') el.hudCallout.classList.add('callout-danger');
  el.hudCallout.classList.remove('hidden');
  calloutTimer = duration;
}

function initProgressDots() {
  el.hudProgressDots.innerHTML = '';
  progressDots.rivals = [];
  for (let i = 0; i < rivals.length; i++) {
    const d = document.createElement('span');
    d.className = 'prog-dot';
    d.style.backgroundColor = rivals[i].neonColor || '#94A3B8';
    el.hudProgressDots.appendChild(d);
    progressDots.rivals.push(d);
  }
  const aegisDot = document.createElement('span');
  aegisDot.className = 'prog-dot dot-aegis hidden';
  el.hudProgressDots.appendChild(aegisDot);
  progressDots.aegis = aegisDot;

  const pDot = document.createElement('span');
  pDot.className = 'prog-dot dot-player';
  el.hudProgressDots.appendChild(pDot);
  progressDots.player = pDot;
}

// -----------------------------------------------------------------------------
// INICIO, PAUSA, REANUDAR Y FINALIZACIÓN DE CARRERA (< 0.5 s RETRY)
// -----------------------------------------------------------------------------

function startRace() {
  audio.unlock();
  input.clearAllInputs();
  race3d.resetVfx();

  const st = store.getState();
  raceMode = st.selectedMode;
  const activeStats = store.getActiveCarStats();

  player = createPlayerState(activeStats, track.segmentLength);
  rivals = createRivals(activeStats, track);
  interceptor = raceMode === 'pursuit' ? createInterceptor() : null;
  race3d.syncRaceEntities(player, rivals, interceptor);

  racePhase = 'countdown';
  countdownTimer = 2.4;
  lastCountdownInt = 4;
  perfectLaunchWindowHit = false;
  raceTime = 0;
  goHideTimer = 0;
  prevPlayerPos = 6;
  radioTimer = 0;
  radioCooldown = 0;
  calloutTimer = 0;
  posFlashTimer = 0;
  sectorBannerTimer = 2.5;
  qualityReduced = false;
  race3d.setQuality(1.0);
  lowFpsDuration = 0;
  goodFpsDuration = 0;
  lastFrameTs = 0;

  initProgressDots();

  // Reset visual del HUD
  el.hudRadio.classList.add('hidden');
  el.hudCallout.classList.add('hidden');
  el.hudCurveAlert.classList.add('hidden');
  el.hudPursuitBar.classList.add('hidden');
  el.hudDriftPill.classList.add('hidden');
  el.hudSlipstreamPill.classList.add('hidden');
  el.hudCountdown.classList.remove('hidden', 'go');
  el.hudCountdown.textContent = '3';
  el.hudSector.textContent = getSectorInfo(1).short;
  el.hudLap.textContent = `VUELTA 1/${TOTAL_LAPS}`;
  el.hudPos.textContent = '6';
  el.hudTime.textContent = '00:00.00';

  const rec = st.records[raceMode];
  el.hudBestLap.textContent = rec && rec.bestLap ? `MEJOR ${formatTime(rec.bestLap)}` : 'MEJOR --:--.--';

  showScreen('race');
  audio.startMusic('race', 0.32);
}

function pauseRace() {
  if (currentScreen !== 'race' || racePhase === 'finished') return;
  input.clearAllInputs();
  audio.playSfx('ui_click');
  showScreen('paused');
}

function resumeRace() {
  if (currentScreen !== 'paused') return;
  audio.unlock();
  audio.playSfx('ui_click');
  input.clearAllInputs();
  showScreen('race');
}

function finishRace() {
  racePhase = 'finished';
  audio.updateEngine({ active: false });

  const finalPos = computeStandings(player, rivals);
  player.position = finalPos;
  const bestLap = Number.isFinite(player.bestLapSec) ? player.bestLapSec : raceTime / TOTAL_LAPS;
  const empHits = interceptor ? interceptor.empHits : 0;

  const { rewards, isNewLapRecord } = store.recordRaceResult({
    mode: raceMode,
    position: finalPos,
    totalTimeSec: raceTime,
    bestLapSec: bestLap,
    driftPoints: Math.round(player.totalDriftPoints),
    empHits,
  });

  const won = finalPos === 1;
  const podium = finalPos <= 3;
  audio.playSfx(podium ? 'win' : 'lose');
  audio.startMusic('menu', 0.5);

  el.resPosBadge.textContent = `${finalPos}.° / 6`;
  el.resModeLabel.textContent =
    raceMode === 'pursuit'
      ? `PERSECUCIÓN VÍA CERO · ${TOTAL_LAPS} VUELTAS`
      : `CARRERA URBANA · ${TOTAL_LAPS} VUELTAS`;
  el.resHeadline.textContent = won
    ? '¡VICTORIA PORTEÑA!'
    : podium
      ? '¡PODIO EN VALPARAÍSO!'
      : 'CARRERA COMPLETADA';

  el.resTotalTime.textContent = formatTime(raceTime);
  el.resBestLap.textContent = formatTime(bestLap);
  el.resNewRecord.classList.toggle('hidden', !isNewLapRecord);
  el.resDriftPts.textContent = Math.round(player.totalDriftPoints).toLocaleString('es-CL');

  if (raceMode === 'pursuit') {
    el.resPursuitTile.classList.remove('hidden');
    el.resPursuitRewardRow.classList.remove('hidden');
    el.resPursuitStatus.textContent =
      empHits === 0 ? 'EVASIÓN PERFECTA (0 EMP)' : `${empHits} PULSO${empHits > 1 ? 'S' : ''} EMP`;
    el.resCrPursuit.textContent = `+${rewards.pursuitBonus} CR`;
  } else {
    el.resPursuitTile.classList.add('hidden');
    el.resPursuitRewardRow.classList.add('hidden');
  }

  el.resCrBase.textContent = `+${rewards.baseCredits} CR`;
  el.resCrLap.textContent = `+${rewards.fastLapBonus} CR`;
  el.resCrDrift.textContent = `+${rewards.driftBonus} CR`;
  el.resCrTotal.textContent = `+${rewards.total} CR`;
  el.resCrBalance.textContent = formatCredits(store.getState().credits);

  const quote = pickRadioMessage(podium ? 'win' : 'lose');
  el.resRadioQuote.textContent = quote ? `${quote.speaker}: "${quote.text}"` : '';

  el.resGarageBadge.classList.toggle('hidden', !store.canAffordAnyUpgradeOrCar());

  showScreen('results');
}

// -----------------------------------------------------------------------------
// ACTUALIZACIÓN DE SIMULACIÓN POR FRAME
// -----------------------------------------------------------------------------

function updateRaceSimulation(dt) {
  const inState = input.sample(dt);

  // Actualizar clase de HUD táctil para evitar solapamiento del velocímetro
  el.hudRace.classList.toggle('has-touch-ui', el.touchControls.classList.contains('touch-visible'));

  // Decrementar timers de UI
  if (radioTimer > 0) {
    radioTimer -= dt;
    if (radioTimer <= 0) el.hudRadio.classList.add('hidden');
  }
  if (radioCooldown > 0) radioCooldown = Math.max(0, radioCooldown - dt);
  if (calloutTimer > 0) {
    calloutTimer -= dt;
    if (calloutTimer <= 0) el.hudCallout.classList.add('hidden');
  }
  if (posFlashTimer > 0) {
    posFlashTimer -= dt;
    if (posFlashTimer <= 0) el.hudPos.parentElement.classList.remove('pos-flash');
  }
  if (goHideTimer > 0) {
    goHideTimer -= dt;
    if (goHideTimer <= 0) el.hudCountdown.classList.add('hidden');
  }
  if (sectorBannerTimer > 0) sectorBannerTimer = Math.max(0, sectorBannerTimer - dt);

  // Fase Cuenta Regresiva (2.4 s: 3 - 2 - 1 - ¡YA!)
  if (racePhase === 'countdown') {
    countdownTimer -= dt;
    const stepNum = Math.ceil(countdownTimer / 0.8);

    if (stepNum < lastCountdownInt && stepNum >= 1) {
      lastCountdownInt = stepNum;
      el.hudCountdown.textContent = String(stepNum);
      audio.playSfx('countdown');
    }

    // Ventana de Salida Perfecta (últimos 0.35 s acelerando)
    if (countdownTimer <= 0.35 && countdownTimer > 0 && inState.throttle > 0.5) {
      perfectLaunchWindowHit = true;
    }

    // Acelerones de motor en parrilla
    const revRpm = 0.2 + inState.throttle * 0.65;
    player.rpmRatio = player.rpmRatio + (revRpm - player.rpmRatio) * Math.min(1, 10 * dt);
    audio.updateEngine({
      speedRatio: 0.05,
      rpmRatio: player.rpmRatio,
      gear: 1,
      drifting: false,
      nitro: false,
      offroad: false,
      active: true,
    });

    if (countdownTimer <= 0) {
      racePhase = 'running';
      player.lapStartTime = 0;
      el.hudCountdown.textContent = '¡YA!';
      el.hudCountdown.classList.add('go');
      goHideTimer = 0.65;
      audio.playSfx('go');

      if (perfectLaunchWindowHit) {
        applyPerfectLaunch(player);
        showCallout('¡SALIDA PERFECTA! +15 NITRO', 'amber', 1.6);
        audio.playSfx('nitro_start');
      }
      triggerRadio('start', true);
    }

    updateHudValues();
    return;
  }

  if (racePhase !== 'running') return;

  raceTime += dt;

  // 1) Física del jugador
  const pEvents = stepPlayerPhysics(player, inState, track, rivals, interceptor, dt);

  // 2) Rivales IA
  updateRivals(rivals, player, track, dt, raceTime, TOTAL_LAPS);

  // 3) Interceptor Aegis-04 (solo en modo Persecución Vía Cero)
  let aEvents = null;
  if (interceptor) {
    aEvents = updateInterceptor(interceptor, player, track, dt);
    if (aEvents.spawned) {
      triggerRadio('interceptor_alert', true);
      showCallout('ALERTA VÍA CERO: AEGIS-04', 'danger', 2.0);
      audio.playSfx('emp_warn');
    }
    if (aEvents.empWarnTick) {
      audio.playSfx('emp_warn');
    }
    if (aEvents.empTriggered) {
      triggerRadio('emp_hit', true);
      showCallout('¡PULSO EMP! TRACCIÓN RESTRINGIDA', 'danger', 1.8);
      audio.playSfx('collision');
      input.triggerRumble(0.55, 220);
    }
    if (aEvents.evasion) {
      triggerRadio('evasion', true);
      showCallout('¡EVASIÓN! +20 NITRO', 'cyan', 1.7);
      audio.playSfx('overtake');
    }
  }

  // 4) Eventos del jugador (audio, radio, callouts, vueltas)
  if (pEvents.collision) {
    audio.playSfx('collision');
    input.triggerRumble(0.4, 140);
  }
  if (pEvents.nitroStarted) {
    audio.playSfx('nitro_start');
    input.triggerRumble(0.3, 120);
    if (Math.random() < 0.45) triggerRadio('nitro');
  }
  if (pEvents.nitroReady) {
    showCallout('¡NITRO LISTO!', 'cyan', 1.1);
  }
  if (pEvents.driftMiniBoost) {
    showCallout('¡DRIFT BOOST! +5 NITRO', 'amber', 1.1);
    audio.playSfx('overtake');
  }
  if (pEvents.driftCombo) {
    triggerRadio('drift_combo');
  }
  if (pEvents.sectorChanged) {
    const sInfo = getSectorInfo(pEvents.newSectorId);
    el.hudSector.textContent = sInfo.short;
    sectorBannerTimer = 2.5;
  }

  // Ranking y adelantamientos
  const newPos = computeStandings(player, rivals);
  player.position = newPos;
  if (newPos < prevPlayerPos) {
    audio.playSfx('overtake');
    el.hudPos.parentElement.classList.add('pos-flash');
    posFlashTimer = 0.65;
    if (newPos <= 3 || Math.random() < 0.5) triggerRadio('overtake');
  }
  prevPlayerPos = newPos;

  // Vuelta completada / Fin de carrera
  if (pEvents.lapCompleted) {
    const lapDur = raceTime - player.lapStartTime;
    player.lapStartTime = raceTime;
    if (lapDur > 10) {
      player.lapTimes.push(lapDur);
      if (lapDur < player.bestLapSec) {
        player.bestLapSec = lapDur;
      }
    }

    if (player.lap > TOTAL_LAPS) {
      finishRace();
      return;
    }

    audio.playSfx('lap');
    if (player.lap === TOTAL_LAPS) {
      showCallout('¡ÚLTIMA VUELTA!', 'amber', 2.0);
      triggerRadio('final_lap', true);
    } else {
      showCallout(`VUELTA ${player.lap} / ${TOTAL_LAPS}`, 'cyan', 1.4);
    }
  }

  // 5) Rotación natural del horizonte panorámico chileno según curvas
  const segIdx = wrapSegIndex(player.z, track.segmentLength, track.totalSegments);
  const curSeg = track.segments[segIdx];
  skyYaw += curSeg.curve * player.speedRatio * 0.0042 * (dt * 60);

  // 6) Audio dinámico (motor + intensidad musical adaptativa)
  const pursuitBoost = interceptor && interceptor.active && interceptor.containment > 10 ? 0.24 : 0;
  const musicIntensity = clamp(
    0.26 + player.speedRatio * 0.45 + (player.nitroActive ? 0.28 : 0) + pursuitBoost,
    0.22,
    1.0
  );
  audio.setMusicIntensity(musicIntensity);
  audio.updateEngine({
    speedRatio: player.speedRatio,
    rpmRatio: player.rpmRatio,
    gear: player.gear,
    drifting: player.isDrifting,
    nitro: player.nitroActive,
    offroad: player.offroad,
    active: true,
  });

  updateHudValues();
}

function updateHudValues() {
  if (!player) return;

  el.hudPos.textContent = String(player.position);
  el.hudLap.textContent = `VUELTA ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`;
  el.hudTime.textContent = formatTime(raceTime);

  if (Number.isFinite(player.bestLapSec)) {
    el.hudBestLap.textContent = `MEJOR ${formatTime(player.bestLapSec)}`;
  }

  // Velocímetro, marcha, RPM y Nitro
  el.hudKmh.textContent = String(player.kmh);
  el.hudGear.textContent = String(player.gear);
  el.hudRpmFill.style.width = `${Math.round(player.rpmRatio * 100)}%`;

  const nitroPct = Math.round(player.nitro);
  const nitroReady = player.nitro >= PHYSICS_CONSTANTS.NITRO_MIN_ACTIVATE;
  el.hudNitroFill.style.width = `${nitroPct}%`;
  el.hudNitroFill.classList.toggle('ready', nitroReady && !player.nitroActive);
  el.hudNitroFill.classList.toggle('active', player.nitroActive);
  el.hudNitroLabel.textContent = player.nitroActive
    ? `${nitroPct}% · ¡ACTIVO!`
    : nitroReady
      ? `${nitroPct}% · LISTO`
      : `${nitroPct}%`;

  // Botón táctil Nitro con borde brillante al estar listo
  el.btnTouchNitro.classList.toggle('ready', nitroReady);

  // Barra lineal de progreso de vuelta y marcadores
  const lapFrac = clamp(player.z / track.trackLength, 0, 1);
  el.hudProgressFill.style.width = `${(lapFrac * 100).toFixed(1)}%`;
  if (progressDots.player) {
    progressDots.player.style.left = `${(lapFrac * 100).toFixed(1)}%`;
  }
  for (let i = 0; i < rivals.length; i++) {
    const dot = progressDots.rivals[i];
    if (dot) {
      const rFrac = clamp(rivals[i].z / track.trackLength, 0, 1);
      dot.style.left = `${(rFrac * 100).toFixed(1)}%`;
    }
  }
  if (progressDots.aegis) {
    if (interceptor && interceptor.active) {
      progressDots.aegis.classList.remove('hidden');
      const aFrac = clamp(interceptor.z / track.trackLength, 0, 1);
      progressDots.aegis.style.left = `${(aFrac * 100).toFixed(1)}%`;
    } else {
      progressDots.aegis.classList.add('hidden');
    }
  }

  // Alerta predictiva de curva (~1.5 s antes de curvas >= 3.0)
  const segIdx = wrapSegIndex(player.z, track.segmentLength, track.totalSegments);
  const curveAlert = racePhase === 'running' ? getUpcomingCurveAlert(track, segIdx, player.speed) : null;
  if (curveAlert) {
    el.hudCurveAlert.classList.remove('hidden');
    el.hudCurveAlert.classList.toggle('sharp', curveAlert.severity === 'sharp');
    el.hudCurveArrow.textContent = curveAlert.dir > 0 ? '▶▶' : '◀◀';
    el.hudCurveLabel.textContent = curveAlert.severity === 'sharp' ? 'CURVA DRIFT' : 'CURVA';
  } else {
    el.hudCurveAlert.classList.add('hidden');
  }

  // Barra de Contención Aegis-04 en modo Persecución
  if (interceptor && interceptor.active) {
    el.hudPursuitBar.classList.remove('hidden');
    const pct = Math.round(interceptor.containment);
    el.hudContainmentPct.textContent = interceptor.state === 'PULSO_EMP' ? 'EMP' : `${pct}%`;
    el.hudContainmentFill.style.width = interceptor.state === 'PULSO_EMP' ? '100%' : `${pct}%`;
    const stateLabels = {
      ACECHO: 'AEGIS-04 · ACECHO',
      ENCIERRO: '¡CONTENCIÓN VÍA CERO!',
      PULSO_EMP: '¡PULSO EMP ACTIVO!',
      COOLDOWN: 'AEGIS-04 · REAGRUPANDO',
    };
    el.hudPursuitState.textContent = stateLabels[interceptor.state] || 'AEGIS-04 ACTIVO';
  } else {
    el.hudPursuitBar.classList.add('hidden');
  }

  // Píldoras diegéticas de Drift y Rebufo
  if (player.isDrifting && player.driftSessionPoints >= 10) {
    el.hudDriftPill.classList.remove('hidden');
    el.hudDriftPill.textContent = `DRIFT +${Math.round(player.driftSessionPoints)}`;
  } else {
    el.hudDriftPill.classList.add('hidden');
  }

  el.hudSlipstreamPill.classList.toggle('hidden', !player.slipstreamActive);
}

// -----------------------------------------------------------------------------
// BUCLE PRINCIPAL A 60 FPS (Three.js WebGL 3D PBR — Carrera, Menú y Garaje 3D)
// -----------------------------------------------------------------------------

let lastFrameTs = 0;

function getCountdownLightStep() {
  if (racePhase === 'countdown') {
    return Math.max(1, Math.min(3, Math.ceil(countdownTimer / 0.8)));
  }
  if (goHideTimer > 0) return 0; // Verde ¡YA!
  return -1;
}

function tick(ts) {
  if (!lastFrameTs) lastFrameTs = ts;
  const rawDt = Math.max(0, (ts - lastFrameTs) / 1000);
  lastFrameTs = ts;
  const dt = Math.min(rawDt, 0.05);
  globalTime += dt;

  // Temporizador de confirmación en dos pasos para Reiniciar Progreso (BUG-11)
  if (resetConfirmTimer > 0) {
    resetConfirmTimer -= dt;
    if (resetConfirmTimer <= 0) {
      resetConfirmTimer = 0;
      el.btnGarageReset.textContent = 'REINICIAR PROGRESO';
      el.btnGarageReset.classList.remove('btn-amber');
    }
  }

  // Monitoreo adaptativo de FPS (ignora saltos > 0.5 s por cambio de pestaña, BUG-10)
  if (currentScreen === 'race' && rawDt > 0 && rawDt <= 0.5) {
    const instFps = 1 / rawDt;
    if (instFps < 48) {
      lowFpsDuration += rawDt;
      goodFpsDuration = 0;
      if (lowFpsDuration > 2.0 && !qualityReduced) {
        qualityReduced = true;
        race3d.setQuality(0.75);
      }
    } else {
      lowFpsDuration = Math.max(0, lowFpsDuration - rawDt * 0.5);
      if (qualityReduced && instFps >= 56) {
        goodFpsDuration += rawDt;
        if (goodFpsDuration >= 5.0) {
          qualityReduced = false;
          race3d.setQuality(1.0);
          goodFpsDuration = 0;
        }
      }
    }
  }

  if (currentScreen === 'menu') {
    // Cámara demo nocturna 3D deslizándose suavemente por Valparaíso y Ruta 68
    demoCameraZ = wrapZ(demoCameraZ + 3800 * dt, track.trackLength);
    const demoSeg = track.segments[wrapSegIndex(demoCameraZ, track.segmentLength, track.totalSegments)];
    skyYaw += demoSeg.curve * 0.002 * (dt * 60);
    race3d.renderDemo({
      cameraZ: demoCameraZ,
      cameraX: Math.sin(globalTime * 0.45) * 0.25,
      skyYaw,
      time: globalTime,
      dt,
    });
  } else if (currentScreen === 'garage') {
    garage3d.render(globalTime, dt);
  } else if (currentScreen === 'race') {
    updateRaceSimulation(dt);
    if (player && currentScreen === 'race') {
      const nitroShake = player.nitroActive ? 1.4 : 0;
      const hitShake = player.shakeTimer > 0 ? player.shakeIntensity : 0;
      const offShake = player.offroad && player.speedRatio > 0.2 ? 0.9 : 0;
      const totalShake = Math.max(nitroShake, hitShake, offShake);

      race3d.renderRace({
        player,
        rivals,
        interceptor,
        skyYaw,
        time: globalTime,
        dt,
        countdownStep: getCountdownLightStep(),
        shake: totalShake,
      });
    }
  } else if (currentScreen === 'paused' || currentScreen === 'results') {
    if (player) {
      race3d.renderRace({
        player,
        rivals,
        interceptor,
        skyYaw,
        time: globalTime,
        dt: 0,
        countdownStep: -1,
        shake: 0,
      });
    }
  }

  window.requestAnimationFrame(tick);
}

// -----------------------------------------------------------------------------
// EVENTOS DE INTERFAZ (MENÚ, GARAJE, HUD, PAUSA Y RESULTADOS)
// -----------------------------------------------------------------------------

function bindUiEvents() {
  // Menú: selección de modo
  const onSelectMode = (mode) => {
    audio.unlock();
    audio.playSfx('ui_click');
    store.selectMode(mode);
    renderMenuUi();
  };
  el.modeRaceBtn.addEventListener('click', () => onSelectMode('race'));
  el.modePursuitBtn.addEventListener('click', () => onSelectMode('pursuit'));

  el.btnMenuPlay.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('ui_click');
    startRace();
  });
  el.btnMenuGarage.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('ui_click');
    showScreen('garage');
  });
  el.btnMenuMute.addEventListener('click', toggleMute);
  el.menuVolume.addEventListener('input', (e) => setVolumeFromSlider(e.target.value));
  el.toggleMenuAutoAccel.addEventListener('click', toggleAutoAccel);

  // Garaje
  el.btnGarageBack.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('ui_click');
    showScreen('menu');
  });
  el.btnGarageBuyCar.addEventListener('click', () => {
    audio.unlock();
    const res = store.buyCar(garagePreviewCarId);
    if (res.ok) {
      audio.playSfx('ui_upgrade');
      renderGarageUi();
    }
  });
  el.btnGaragePlay.addEventListener('click', () => {
    audio.unlock();
    if (!store.isUnlocked(garagePreviewCarId)) return;
    store.selectCar(garagePreviewCarId);
    audio.playSfx('ui_click');
    startRace();
  });
  el.btnGarageQaUnlock.addEventListener('click', () => {
    audio.unlock();
    store.unlockAllForQa();
    audio.playSfx('ui_upgrade');
    renderGarageUi();
  });
  el.btnGarageReset.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('ui_click');
    if (resetConfirmTimer <= 0) {
      resetConfirmTimer = 3.0;
      el.btnGarageReset.textContent = '¿SEGURO? TOCA OTRA VEZ';
      el.btnGarageReset.classList.add('btn-amber');
      return;
    }
    resetConfirmTimer = 0;
    el.btnGarageReset.textContent = 'REINICIAR PROGRESO';
    el.btnGarageReset.classList.remove('btn-amber');
    store.resetProgress();
    garagePreviewCarId = 'toro';
    renderGarageUi();
  });

  // Reiniciar reloj y contadores de FPS al volver de pestaña en segundo plano (BUG-10)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      lastFrameTs = 0;
      lowFpsDuration = 0;
      goodFpsDuration = 0;
    }
  });

  // HUD botones
  el.btnHudMute.addEventListener('click', toggleMute);
  el.btnHudPause.addEventListener('click', pauseRace);

  // Pausa
  el.btnPauseMute.addEventListener('click', toggleMute);
  el.pauseVolume.addEventListener('input', (e) => setVolumeFromSlider(e.target.value));
  el.togglePauseAutoAccel.addEventListener('click', toggleAutoAccel);
  el.btnPauseResume.addEventListener('click', resumeRace);
  el.btnPauseRestart.addEventListener('click', () => {
    audio.playSfx('ui_click');
    startRace();
  });
  el.btnPauseGarage.addEventListener('click', () => {
    audio.playSfx('ui_click');
    showScreen('garage');
  });
  el.btnPauseMenu.addEventListener('click', () => {
    audio.playSfx('ui_click');
    showScreen('menu');
  });

  // Resultados
  el.btnResRetry.addEventListener('click', () => {
    audio.playSfx('ui_click');
    startRace();
  });
  el.btnResGarage.addEventListener('click', () => {
    audio.playSfx('ui_click');
    showScreen('garage');
  });
  el.btnResMenu.addEventListener('click', () => {
    audio.playSfx('ui_click');
    showScreen('menu');
  });

  // Desbloqueo seguro de audio al primer clic/toque en cualquier lugar
  const unlockOnce = () => {
    audio.unlock();
    if (currentScreen === 'menu' || currentScreen === 'garage') {
      audio.startMusic('menu', 0.45);
    }
  };
  window.addEventListener('pointerdown', unlockOnce, { once: true });
}

// -----------------------------------------------------------------------------
// ARRANQUE Y AVISO LIMPIO SI WEBGL NO ESTÁ DISPONIBLE (BUG-3D-07)
// -----------------------------------------------------------------------------

if (!race3d.isWebGLAvailable && el.canvasStage) {
  const notice = document.createElement('div');
  notice.id = 'webgl-fallback-notice';
  notice.setAttribute('role', 'alert');
  notice.style.cssText =
    'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;' +
    'background:radial-gradient(circle at 50% 35%,#141c38 0%,#060818 75%);color:#F8FAFC;font-size:0.95rem;z-index:2;';
  notice.innerHTML =
    '<div style="max-width:440px;background:rgba(8,12,26,0.88);border:1px solid rgba(0,245,255,0.4);border-radius:14px;padding:18px 20px;">' +
    '<strong style="display:block;color:#FFB703;margin-bottom:6px;letter-spacing:0.06em;">WEBGL 3D NO DISPONIBLE EN ESTE NAVEGADOR</strong>' +
    '<span>Activa la aceleración por hardware o abre <em>Cerro Veloz</em> en Chrome, Safari o Firefox actualizado para disfrutar los gráficos 3D PBR.</span>' +
    '</div>';
  el.canvasStage.appendChild(notice);
}

// Precarga no bloqueante de los 4 modelos .glb reales + badge discreto en Menú y Garaje
function updateModelsLoadingBadges(state) {
  const hide = !race3d.isWebGLAvailable || state.done;
  if (el.menuModelsBadge) el.menuModelsBadge.classList.toggle('hidden', hide);
  if (el.garageModelsBadge) el.garageModelsBadge.classList.toggle('hidden', hide);
  if (!hide) {
    const label = state.loaded > 0
      ? `Cargando modelos 3D (${state.loaded}/${state.total})...`
      : 'Cargando modelos 3D...';
    if (el.menuModelsBadgeText) el.menuModelsBadgeText.textContent = label;
    if (el.garageModelsBadgeText) el.garageModelsBadgeText.textContent = label;
  }
}

if (race3d.isWebGLAvailable) {
  preloadCarModels(updateModelsLoadingBadges);
} else {
  updateModelsLoadingBadges({ done: true, loaded: 0, total: 4 });
}

bindUiEvents();
renderMenuUi();
resizeCanvas();
window.requestAnimationFrame(tick);
