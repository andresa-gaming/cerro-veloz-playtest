/**
 * Cerro Veloz: Ruta Nocturna — Motor Gráfico, VFX y Showroom 2D (HTML5 Canvas)
 * Elaborado por: Diseñadora — Andresa Gemini Gaming
 * ES Module puro, cero dependencias externas, optimizado para 60 FPS en PC y móvil.
 */

// -----------------------------------------------------------------------------
// 1. PALETA NOCTURNA PORTEÑA Y CONSTANTES VISUALES
// -----------------------------------------------------------------------------

const PAINTS = [
  { id: 'azul_pacifico', name: 'Azul Pacífico', hex: '#1D6BFF' },
  { id: 'rojo_ascensor', name: 'Rojo Ascensor', hex: '#E63946' },
  { id: 'amarillo_trole', name: 'Amarillo Trole', hex: '#FFB703' },
  { id: 'magenta_puerto', name: 'Magenta Puerto', hex: '#FF2A85' },
  { id: 'blanco_niebla', name: 'Blanco Niebla', hex: '#EDF2F4' },
  { id: 'negro_asfalto', name: 'Negro Asfalto', hex: '#222633' },
];

const NEONS = [
  { id: 'off', name: 'Apagado', hex: null },
  { id: 'cian', name: 'Cian Eléctrico', hex: '#00F5FF' },
  { id: 'fucsia', name: 'Fucsia Neón', hex: '#FF2A85' },
  { id: 'ambar', name: 'Ámbar Farol', hex: '#FFB703' },
  { id: 'lima', name: 'Lima Puerto', hex: '#39FF14' },
  { id: 'violeta', name: 'Violeta Mirador', hex: '#9D4EDD' },
  { id: 'blanco', name: 'Blanco Xenón', hex: '#FFFFFF' },
];

const PAINT_MAP = Object.fromEntries(PAINTS.map((p) => [p.id, p.hex]));
const NEON_MAP = Object.fromEntries(NEONS.map((n) => [n.id, n.hex]));

export const PALETTE = {
  PAINTS,
  NEONS,
  PAINT_MAP,
  NEON_MAP,

  SKY: {
    zenith: '#060818',
    upper: '#101536',
    mid: '#231747',
    horizon: '#6B245B',
    glow: '#B83B6D',
    bayDark: '#071126',
    bayMid: '#0D1E3F',
    moonCore: '#FFF3D6',
    moonGlow: 'rgba(255, 198, 130, 0.28)',
  },

  ROAD: {
    asphaltDark: '#171B2A',
    asphaltLight: '#1E2438',
    wetSheen: 'rgba(130, 200, 255, 0.085)',
    laneLine: 'rgba(235, 245, 255, 0.72)',
    edgeLine: 'rgba(0, 245, 255, 0.45)',
    tunnelWallDark: '#0A0E1B',
    tunnelWallLight: '#11182E',
    tunnelCeiling: '#060812',
  },

  CARS: {
    toro: { body: '#E63946', accent: '#1F242D', neon: '#FFB703' },
    condor: { body: '#1D6BFF', accent: '#F1F5F9', neon: '#00F5FF' },
    centella: { body: '#222633', accent: '#94A3B8', neon: '#FF2A85' },
    interceptor: { body: '#F8FAFC', accent: '#111827', neon: '#00C2FF', beaconA: '#00C2FF', beaconB: '#FF1E56' },
  },

  UI: {
    panelBg: 'rgba(8, 12, 26, 0.76)',
    textMain: '#F8FAFC',
    textMuted: '#94A3B8',
    cyan: '#00F5FF',
    magenta: '#FF2A85',
    amber: '#FFB703',
    lime: '#39FF14',
    danger: '#FF1E56',
  },

  // Paleta atmosférica y de calzada por sector (1..5)
  SECTORS: {
    1: {
      name: 'Costanera Errázuriz',
      skyTop: '#06091B',
      skyMid: '#131C42',
      skyHorizon: '#3B2358',
      horizonTint: 'rgba(255, 183, 3, 0.16)',
      groundDark: '#0C1426',
      groundLight: '#121E36',
      rumbleA: '#FFB703',
      rumbleB: '#1B243B',
      fogColor: '16, 22, 48',
      neonAccent: '#00F5FF',
    },
    2: {
      name: 'Subida Cerro Alegre',
      skyTop: '#08071C',
      skyMid: '#1C1442',
      skyHorizon: '#632259',
      horizonTint: 'rgba(255, 42, 133, 0.18)',
      groundDark: '#161226',
      groundLight: '#201936',
      rumbleA: '#FF2A85',
      rumbleB: '#E2E8F0',
      fogColor: '34, 18, 54',
      neonAccent: '#FF2A85',
    },
    3: {
      name: 'Túnel Ruta 68',
      skyTop: '#040712',
      skyMid: '#0A132B',
      skyHorizon: '#162A4C',
      horizonTint: 'rgba(0, 245, 255, 0.16)',
      groundDark: '#090D18',
      groundLight: '#0F1526',
      rumbleA: '#00F5FF',
      rumbleB: '#FF2A85',
      fogColor: '10, 18, 38',
      neonAccent: '#00F5FF',
    },
    4: {
      name: 'Mirador Playa Ancha',
      skyTop: '#09071A',
      skyMid: '#241545',
      skyHorizon: '#7C265E',
      horizonTint: 'rgba(255, 110, 80, 0.18)',
      groundDark: '#141126',
      groundLight: '#1E1736',
      rumbleA: '#FFB703',
      rumbleB: '#D9264B',
      fogColor: '42, 20, 56',
      neonAccent: '#FFB703',
    },
    5: {
      name: 'Recta del Muelle / Meta',
      skyTop: '#050919',
      skyMid: '#101B44',
      skyHorizon: '#2E2261',
      horizonTint: 'rgba(0, 245, 255, 0.20)',
      groundDark: '#0E1526',
      groundLight: '#162138',
      rumbleA: '#00F5FF',
      rumbleB: '#F8FAFC',
      fogColor: '18, 26, 56',
      neonAccent: '#00F5FF',
    },
  },

  resolvePaint(idOrHex) {
    if (!idOrHex) return '#E63946';
    if (typeof idOrHex === 'string' && idOrHex.startsWith('#')) return idOrHex;
    return PAINT_MAP[idOrHex] || '#E63946';
  },

  resolveNeon(idOrHex) {
    if (!idOrHex || idOrHex === 'off' || idOrHex === 'none') return null;
    if (typeof idOrHex === 'string' && idOrHex.startsWith('#')) return idOrHex;
    return NEON_MAP[idOrHex] ?? null;
  },
};

// -----------------------------------------------------------------------------
// UTILIDADES DETERMINISTAS Y DE COLOR (CERO ALLOCATIONS INNECESARIAS)
// -----------------------------------------------------------------------------

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function wrap01(v) {
  const r = v % 1;
  return r < 0 ? r + 1 : r;
}

function getSectorPalette(sectorId) {
  const idx = clamp(Math.round(sectorId || 1), 1, 5);
  return PALETTE.SECTORS[idx] || PALETTE.SECTORS[1];
}

function hexToRgb(hex) {
  if (!hex || typeof hex !== 'string') return { r: 230, g: 57, b: 70 };
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
    : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 230, g: 57, b: 70 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function shadeHex(hex, factor) {
  const { r, g, b } = hexToRgb(hex);
  const sr = clamp(Math.round(r * factor), 0, 255);
  const sg = clamp(Math.round(g * factor), 0, 255);
  const sb = clamp(Math.round(b * factor), 0, 255);
  return `rgb(${sr}, ${sg}, ${sb})`;
}

function hexRgba(hex, alpha) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Generador determinista (LCG) para poblar estrellas, cerros y casitas de Valparaíso una sola vez
function createSeededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const _rand = createSeededRandom(20261216);

// Estrellas precalculadas (76 estrellas en [0..1] × [0..0.46])
const STARS = Array.from({ length: 76 }, () => ({
  u: _rand(),
  v: 0.03 + _rand() * 0.42,
  r: 0.65 + _rand() * 1.45,
  phase: _rand() * Math.PI * 2,
  speed: 1.2 + _rand() * 2.5,
  tint: _rand() > 0.78 ? '#A5F3FC' : _rand() > 0.65 ? '#FDE68A' : '#FFFFFF',
}));

// Nubes de neblina costera
const MIST_CLOUDS = Array.from({ length: 8 }, (_, i) => ({
  u: (i / 8) + _rand() * 0.08,
  v: 0.16 + _rand() * 0.18,
  w: 0.12 + _rand() * 0.14,
  h: 0.018 + _rand() * 0.022,
}));

// Perfil multi-capa de los cerros de Valparaíso (32 muestras periódicas)
const HILL_SAMPLES = 32;
const BACK_HILL_PROFILE = Array.from({ length: HILL_SAMPLES }, (_, i) => {
  const t = (i / HILL_SAMPLES) * Math.PI * 2;
  return 0.14 + 0.055 * Math.sin(t * 2 + 0.5) + 0.035 * Math.cos(t * 5 - 0.8) + 0.018 * Math.sin(t * 9);
});

const FRONT_HILL_PROFILE = Array.from({ length: HILL_SAMPLES }, (_, i) => {
  const t = (i / HILL_SAMPLES) * Math.PI * 2;
  return 0.095 + 0.048 * Math.sin(t * 3 - 0.4) + 0.026 * Math.cos(t * 6 + 1.1) + 0.012 * Math.sin(t * 11);
});

function samplePeriodic(arr, u) {
  const f = wrap01(u) * arr.length;
  const i0 = Math.floor(f) % arr.length;
  const i1 = (i0 + 1) % arr.length;
  const frac = f - Math.floor(f);
  return arr[i0] * (1 - frac) + arr[i1] * frac;
}

// Casitas iluminadas en los cerros (anfiteatro porteño icónico)
const HOUSE_WINDOW_COLORS = [
  '#FFD166', '#FFB703', '#FFF3C4', '#FF6B6B', '#4ECDC4', '#FF4D94', '#38BDF8', '#FDE047',
];

const HILL_LIGHTS = Array.from({ length: 195 }, () => {
  const u = _rand();
  const ridge = samplePeriodic(FRONT_HILL_PROFILE, u);
  const depth = 0.08 + _rand() * 0.84;
  return {
    u,
    hFrac: ridge * depth,
    w: 2 + Math.floor(_rand() * 4),
    h: 2 + Math.floor(_rand() * 3),
    color: HOUSE_WINDOW_COLORS[Math.floor(_rand() * HOUSE_WINDOW_COLORS.length)],
    twinkle: _rand() * Math.PI * 2,
    isHouseBlock: _rand() > 0.62,
    wallColor: ['#9B2226', '#1D4ED8', '#CA8A04', '#0F766E', '#9D174D', '#B45309'][Math.floor(_rand() * 6)],
  };
});

// Ascensores / Funiculares iluminados sobre los cerros
const FUNICULARS = [
  { u: 0.22, slope: 0.055, dir: 1 },
  { u: 0.68, slope: 0.062, dir: -1 },
];

// Grúas portuarias en el borde costero
const SKYLINE_CRANES = [
  { u: 0.08, h: 0.075, dir: 1 },
  { u: 0.125, h: 0.068, dir: 1 },
  { u: 0.51, h: 0.072, dir: -1 },
  { u: 0.87, h: 0.08, dir: -1 },
];

// Barcos iluminados en la bahía del Pacífico
const BAY_SHIPS = [
  { u: 0.34, vOffset: 0.025, len: 24 },
  { u: 0.77, vOffset: 0.04, len: 30 },
];

// -----------------------------------------------------------------------------
// 2. CIELO Y FONDO PARALLAX DE VALPARAÍSO
// -----------------------------------------------------------------------------

/**
 * Dibuja cielo nocturno/crepuscular, luna, estrellas, bahía del Pacífico,
 * cerros multi-capa con casitas iluminadas, ascensores y grúas portuarias.
 */
export function drawSkyAndBackdrop(
  ctx,
  width,
  height,
  skyOffset = 0,
  hillOffset = 0,
  sectorId = 1,
  speedRatio = 0,
  nitroActive = false,
  time = 0
) {
  const sec = getSectorPalette(sectorId);
  const horizonY = Math.floor(height * 0.51);
  const bayBottomY = Math.ceil(height * 0.64);
  const skyShift = wrap01(skyOffset);
  const hillShift = wrap01(hillOffset);
  const backShift = wrap01(hillOffset * 0.55);

  ctx.save();

  // 1) Degradado del cielo crepuscular/nocturno
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, sec.skyTop);
  skyGrad.addColorStop(0.52, sec.skyMid);
  skyGrad.addColorStop(0.86, sec.skyHorizon);
  skyGrad.addColorStop(1, nitroActive ? '#8A246F' : '#6A2358');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, horizonY + 2);

  // Tinte sutil de sector / impulso nitro sobre el horizonte
  const glowGrad = ctx.createLinearGradient(0, horizonY * 0.45, 0, horizonY);
  glowGrad.addColorStop(0, 'rgba(0,0,0,0)');
  glowGrad.addColorStop(1, nitroActive ? 'rgba(0, 245, 255, 0.24)' : sec.horizonTint);
  ctx.fillStyle = glowGrad;
  ctx.fillRect(0, horizonY * 0.45, width, horizonY * 0.55 + 2);

  // 2) Campo de estrellas con parallax y parpadeo suave
  for (let i = 0; i < STARS.length; i++) {
    const st = STARS[i];
    const sx = wrap01(st.u - skyShift * 0.35) * width;
    const sy = st.v * horizonY;
    const alpha = 0.38 + 0.52 * (0.5 + 0.5 * Math.sin(time * st.speed + st.phase));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = st.tint;
    ctx.fillRect(sx, sy, st.r, st.r);
  }
  ctx.globalAlpha = 1;

  // 3) Luna estilizada OutRun + halo de neblina costera
  const moonX = wrap01(0.76 - skyShift * 0.25) * width;
  const moonY = horizonY * 0.31;
  const moonR = Math.max(16, Math.min(width, height) * 0.056);

  const moonHalo = ctx.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 3.4);
  moonHalo.addColorStop(0, 'rgba(255, 210, 145, 0.32)');
  moonHalo.addColorStop(0.45, 'rgba(255, 70, 145, 0.13)');
  moonHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = moonHalo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR * 3.4, 0, Math.PI * 2);
  ctx.fill();

  const moonDiscGrad = ctx.createLinearGradient(moonX, moonY - moonR, moonX, moonY + moonR);
  moonDiscGrad.addColorStop(0, '#FFF8E7');
  moonDiscGrad.addColorStop(0.55, '#FFD08A');
  moonDiscGrad.addColorStop(1, '#FF5D8F');
  ctx.fillStyle = moonDiscGrad;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  ctx.fill();

  // Franjas crepusculares sutiles en la mitad inferior de la luna
  ctx.fillStyle = sec.skyMid;
  for (let b = 0; b < 3; b++) {
    const bandY = moonY + moonR * (0.28 + b * 0.23);
    const bandH = Math.max(1.2, moonR * (0.055 + b * 0.02));
    ctx.fillRect(moonX - moonR - 1, bandY, moonR * 2 + 2, bandH);
  }

  // 4) Neblina costera suave
  ctx.fillStyle = 'rgba(180, 150, 220, 0.07)';
  for (let i = 0; i < MIST_CLOUDS.length; i++) {
    const c = MIST_CLOUDS[i];
    const cx = wrap01(c.u - skyShift * 0.5 + time * 0.004) * width;
    const cy = c.v * horizonY;
    const cw = c.w * width;
    const ch = c.h * height;
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw * 0.5, ch, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5) Capa trasera de cerros / Cordillera oscura
  ctx.fillStyle = '#12122E';
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const px = (i / steps) * width;
    const u = wrap01(i / steps + backShift);
    const h = samplePeriodic(BACK_HILL_PROFILE, u) * height;
    ctx.lineTo(px, horizonY - h);
  }
  ctx.lineTo(width, horizonY);
  ctx.closePath();
  ctx.fill();

  // 6) Capa frontal: Anfiteatro de cerros de Valparaíso
  const hillGrad = ctx.createLinearGradient(0, horizonY - height * 0.18, 0, horizonY);
  hillGrad.addColorStop(0, '#1B1738');
  hillGrad.addColorStop(1, '#0C1026');
  ctx.fillStyle = hillGrad;
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 2);
  for (let i = 0; i <= steps; i++) {
    const px = (i / steps) * width;
    const u = wrap01(i / steps + hillShift);
    const h = samplePeriodic(FRONT_HILL_PROFILE, u) * height;
    ctx.lineTo(px, horizonY - h);
  }
  ctx.lineTo(width, horizonY + 2);
  ctx.closePath();
  ctx.fill();

  // 7) Casitas coloridas y miles de lucecitas en los cerros porteños
  for (let i = 0; i < HILL_LIGHTS.length; i++) {
    const hl = HILL_LIGHTS[i];
    const sx = wrap01(hl.u - hillShift) * width;
    const sy = horizonY - hl.hFrac * height;
    if (hl.isHouseBlock) {
      ctx.fillStyle = hl.wallColor;
      ctx.globalAlpha = 0.45;
      ctx.fillRect(sx - 2, sy - 2, hl.w + 4, hl.h + 4);
    }
    const pulse = 0.65 + 0.35 * Math.sin(time * 2.1 + hl.twinkle);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = hl.color;
    ctx.fillRect(sx, sy, hl.w, hl.h);
  }
  ctx.globalAlpha = 1;

  // 8) Ascensores / Funiculares iluminados subiendo los cerros
  for (let i = 0; i < FUNICULARS.length; i++) {
    const fn = FUNICULARS[i];
    const baseX = wrap01(fn.u - hillShift) * width;
    const ridgeH = samplePeriodic(FRONT_HILL_PROFILE, fn.u) * height;
    const topX = baseX + fn.dir * width * 0.045;
    const topY = horizonY - ridgeH * 0.92;
    const botY = horizonY - 3;

    // Riel iluminado
    ctx.strokeStyle = 'rgba(255, 195, 70, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(baseX, botY);
    ctx.lineTo(topX, topY);
    ctx.stroke();

    // Estación superior cálida
    ctx.fillStyle = '#FFB703';
    ctx.fillRect(topX - 4, topY - 4, 8, 5);

    // Carro del ascensor moviéndose suavemente
    const carT = 0.2 + 0.6 * (0.5 + 0.5 * Math.sin(time * 0.35 + i * 2));
    const carX = baseX + (topX - baseX) * carT;
    const carY = botY + (topY - botY) * carT;
    ctx.fillStyle = '#FFF3C4';
    ctx.fillRect(carX - 2.5, carY - 2.5, 5, 4);
  }

  // 9) Grúas del puerto en la línea costera
  const blink = Math.sin(time * 4.5) > 0.1;
  for (let i = 0; i < SKYLINE_CRANES.length; i++) {
    const cr = SKYLINE_CRANES[i];
    const cx = wrap01(cr.u - hillShift) * width;
    const ch = cr.h * height;
    const armLen = ch * 0.85 * cr.dir;
    ctx.strokeStyle = 'rgba(255, 168, 52, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 3, horizonY);
    ctx.lineTo(cx, horizonY - ch);
    ctx.lineTo(cx + 3, horizonY);
    ctx.moveTo(cx - armLen * 0.35, horizonY - ch * 0.78);
    ctx.lineTo(cx + armLen, horizonY - ch * 0.92);
    ctx.stroke();

    if (blink) {
      ctx.fillStyle = '#FF2A55';
      ctx.beginPath();
      ctx.arc(cx, horizonY - ch, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 10) Bahía del Pacífico con reflejos nocturnos y barcos
  const bayGrad = ctx.createLinearGradient(0, horizonY, 0, bayBottomY);
  bayGrad.addColorStop(0, '#0D1B3B');
  bayGrad.addColorStop(0.5, '#081229');
  bayGrad.addColorStop(1, sec.groundDark);
  ctx.fillStyle = bayGrad;
  ctx.fillRect(0, horizonY, width, bayBottomY - horizonY);

  // Relleno inferior seguro para evitar vacíos si la pista baja por debajo de bayBottomY
  ctx.fillStyle = sec.groundDark;
  ctx.fillRect(0, bayBottomY - 1, width, height - bayBottomY + 2);

  // Reflejos luminosos horizontales de la luna y ciudad sobre el mar
  const shimmerSpeed = 1.8 + speedRatio * 2.5;
  for (let i = 0; i < 12; i++) {
    const ry = horizonY + 3 + i * ((bayBottomY - horizonY) * 0.055);
    const rw = (moonR * 1.9) * (1 - i * 0.055) + Math.sin(time * shimmerSpeed + i * 1.3) * 8;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 200, 120, 0.22)' : 'rgba(255, 70, 150, 0.14)';
    ctx.fillRect(moonX - rw * 0.5, ry, rw, 1.5);
  }

  // Barcos iluminados en la bahía
  for (let i = 0; i < BAY_SHIPS.length; i++) {
    const sh = BAY_SHIPS[i];
    const bx = wrap01(sh.u - hillShift * 0.8) * width;
    const by = horizonY + sh.vOffset * height;
    ctx.fillStyle = '#070B18';
    ctx.fillRect(bx - sh.len * 0.5, by - 3, sh.len, 4);
    ctx.fillStyle = '#FFE08A';
    ctx.fillRect(bx - sh.len * 0.3, by - 6, 3, 2);
    ctx.fillRect(bx + sh.len * 0.15, by - 5, 3, 2);
    ctx.fillStyle = 'rgba(255, 210, 120, 0.26)';
    ctx.fillRect(bx - sh.len * 0.35, by + 2, sh.len * 0.7, 1.5);
  }

  // Halo lineal luminoso sobre el borde costero (costanera)
  ctx.fillStyle = nitroActive ? 'rgba(0, 245, 255, 0.38)' : 'rgba(255, 183, 3, 0.28)';
  ctx.fillRect(0, horizonY - 1, width, 2);

  ctx.restore();
}

// -----------------------------------------------------------------------------
// 3. RENDERIZADO DE SEGMENTOS DE CARRETERA PSEUDO-3D (INCLUYE TÚNEL Y META)
// -----------------------------------------------------------------------------

function fillQuad(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

/**
 * Dibuja un segmento trapezoidal de pista nocturna con bandas alternadas,
 * reflejo húmedo central, pianos luminosos, líneas de 3 carriles, meta a cuadros,
 * túnel Ruta 68 con arcos LED y neblina atmosférica.
 */
export function drawRoadSegment(
  ctx,
  x1,
  y1,
  w1,
  x2,
  y2,
  w2,
  segIndex = 0,
  sectorId = 1,
  fogFactor = 0,
  isStartLine = false,
  isTunnel = false
) {
  const sec = getSectorPalette(sectorId);
  const canvasW = ctx.canvas ? ctx.canvas.width : 1280;
  const band = Math.floor(segIndex / 3) % 2 === 0;
  const yTop = Math.min(y1, y2) - 0.5;
  const yBot = Math.max(y1, y2) + 0.5;
  const bandH = yBot - yTop;
  if (bandH <= 0.1) return;

  // 1) Suelo / berma lateral de ancho completo
  ctx.fillStyle = isTunnel
    ? (band ? '#070A14' : '#0B1020')
    : (band ? sec.groundLight : sec.groundDark);
  ctx.fillRect(0, yTop, canvasW, bandH);

  // 2) Pianos / bordes luminosos (1.0x → 1.15x ancho de pista)
  const r1 = w1 * 1.15;
  const r2 = w2 * 1.15;
  const rumbleColor = band ? sec.rumbleA : sec.rumbleB;
  fillQuad(ctx, x1 - r1, y1 + 0.5, x1 - w1, y1 + 0.5, x2 - w2, y2 - 0.5, x2 - r2, y2 - 0.5, rumbleColor);
  fillQuad(ctx, x1 + w1, y1 + 0.5, x1 + r1, y1 + 0.5, x2 + r2, y2 - 0.5, x2 + w2, y2 - 0.5, rumbleColor);

  // 3) Calzada de asfalto nocturno
  const asphaltColor = isTunnel
    ? (band ? '#161C2E' : '#121726')
    : (band ? PALETTE.ROAD.asphaltLight : PALETTE.ROAD.asphaltDark);
  fillQuad(ctx, x1 - w1, y1 + 0.5, x1 + w1, y1 + 0.5, x2 + w2, y2 - 0.5, x2 - w2, y2 - 0.5, asphaltColor);

  // 4) Reflejo húmedo central sobre el asfalto
  const sheenW1 = w1 * 0.36;
  const sheenW2 = w2 * 0.36;
  const sheenColor = isTunnel
    ? (band ? 'rgba(0, 245, 255, 0.11)' : 'rgba(255, 42, 133, 0.08)')
    : PALETTE.ROAD.wetSheen;
  fillQuad(ctx, x1 - sheenW1, y1 + 0.5, x1 + sheenW1, y1 + 0.5, x2 + sheenW2, y2 - 0.5, x2 - sheenW2, y2 - 0.5, sheenColor);

  // 5) Líneas laterales de borde de asfalto
  const edgeW1 = Math.max(1, w1 * 0.025);
  const edgeW2 = Math.max(0.7, w2 * 0.025);
  const edgeCol = isTunnel ? 'rgba(0, 245, 255, 0.72)' : PALETTE.ROAD.edgeLine;
  fillQuad(ctx, x1 - w1 * 0.96, y1, x1 - w1 * 0.96 + edgeW1, y1, x2 - w2 * 0.96 + edgeW2, y2, x2 - w2 * 0.96, y2, edgeCol);
  fillQuad(ctx, x1 + w1 * 0.96 - edgeW1, y1, x1 + w1 * 0.96, y1, x2 + w2 * 0.96, y2, x2 + w2 * 0.96 - edgeW2, y2, edgeCol);

  // 6) Divisiones discontinuas de 3 carriles (±1/3 del ancho)
  if (band && !isStartLine) {
    const laneW1 = Math.max(1, w1 * 0.022);
    const laneW2 = Math.max(0.6, w2 * 0.022);
    const l1 = w1 / 3;
    const l2 = w2 / 3;
    fillQuad(ctx, x1 - l1 - laneW1 * 0.5, y1, x1 - l1 + laneW1 * 0.5, y1, x2 - l2 + laneW2 * 0.5, y2, x2 - l2 - laneW2 * 0.5, y2, PALETTE.ROAD.laneLine);
    fillQuad(ctx, x1 + l1 - laneW1 * 0.5, y1, x1 + l1 + laneW1 * 0.5, y1, x2 + l2 + laneW2 * 0.5, y2, x2 + l2 - laneW2 * 0.5, y2, PALETTE.ROAD.laneLine);
  }

  // 7) Línea de Meta a cuadros neón
  if (isStartLine) {
    const cols = 8;
    const midY = (y1 + y2) * 0.5;
    const midX = (x1 + x2) * 0.5;
    const midW = (w1 + w2) * 0.5;
    for (let c = 0; c < cols; c++) {
      const t0 = -1 + (c * 2) / cols;
      const t1 = -1 + ((c + 1) * 2) / cols;
      const colTop = (c % 2 === 0) ? '#F8FAFC' : '#0B0F1A';
      const colBot = (c % 2 === 0) ? '#0B0F1A' : '#F8FAFC';
      fillQuad(ctx, x1 + w1 * t0, y1, x1 + w1 * t1, y1, midX + midW * t1, midY, midX + midW * t0, midY, colBot);
      fillQuad(ctx, midX + midW * t0, midY, midX + midW * t1, midY, x2 + w2 * t1, y2, x2 + w2 * t0, y2, colTop);
    }
    // Borde neón cian de meta
    ctx.strokeStyle = '#00F5FF';
    ctx.lineWidth = Math.max(1.5, w1 * 0.014);
    ctx.beginPath();
    ctx.moveTo(x1 - w1, y1);
    ctx.lineTo(x1 + w1, y1);
    ctx.stroke();
  }

  // 8) Bóveda y arcos LED del Túnel Ruta 68 (Sector 3)
  if (isTunnel) {
    const wallX1 = w1 * 1.18;
    const wallX2 = w2 * 1.18;
    const roofH1 = w1 * 1.12;
    const roofH2 = w2 * 1.12;
    const wallCol = band ? PALETTE.ROAD.tunnelWallLight : PALETTE.ROAD.tunnelWallDark;

    // Paredes laterales del túnel
    fillQuad(ctx, 0, y1, x1 - wallX1, y1, x2 - wallX2, y2, 0, y2, wallCol);
    fillQuad(ctx, x1 + wallX1, y1, canvasW, y1, canvasW, y2, x2 + wallX2, y2, wallCol);

    // Techo oscuro abovedado sobre el tramo
    fillQuad(
      ctx,
      0, y2 - roofH2,
      canvasW, y2 - roofH2,
      canvasW, y1 - roofH1,
      0, y1 - roofH1,
      PALETTE.ROAD.tunnelCeiling
    );
    // Franja superior de cierre si el techo aún no llega arriba
    if (y2 - roofH2 > 0) {
      ctx.fillStyle = PALETTE.ROAD.tunnelCeiling;
      ctx.fillRect(0, 0, canvasW, Math.max(0, y2 - roofH2 + 1));
    }

    // Arcos LED neón cada 15 segmentos (cian y fucsia alternados)
    const archMod = ((segIndex % 15) + 15) % 15;
    if (archMod === 0 || archMod === 1) {
      const archIdx = Math.floor(segIndex / 15);
      const ledColor = archIdx % 2 === 0 ? '#00F5FF' : '#FF2A85';
      const strokeW = Math.max(1.5, w1 * 0.036);

      ctx.save();
      ctx.strokeStyle = hexRgba(ledColor, 0.32);
      ctx.lineWidth = strokeW * 2.8;
      ctx.beginPath();
      ctx.moveTo(x1 - wallX1, y1);
      ctx.lineTo(x1 - wallX1, y1 - roofH1 * 0.72);
      ctx.quadraticCurveTo(x1, y1 - roofH1 * 1.15, x1 + wallX1, y1 - roofH1 * 0.72);
      ctx.lineTo(x1 + wallX1, y1);
      ctx.stroke();

      ctx.strokeStyle = ledColor;
      ctx.lineWidth = strokeW;
      ctx.stroke();

      // Reflejo transversal del arco LED sobre el asfalto húmedo
      fillQuad(
        ctx,
        x1 - w1 * 0.9, y1,
        x1 + w1 * 0.9, y1,
        x2 + w2 * 0.9, y2,
        x2 - w2 * 0.9, y2,
        hexRgba(ledColor, 0.16)
      );
      ctx.restore();
    }
  }

  // 9) Neblina atmosférica según fogFactor (0..1)
  const fog = clamp(fogFactor || 0, 0, 1);
  if (fog > 0.02) {
    const fogAlpha = fog * fog * 0.88;
    ctx.fillStyle = `rgba(${sec.fogColor}, ${fogAlpha.toFixed(3)})`;
    ctx.fillRect(0, yTop, canvasW, bandH);
  }
}

// -----------------------------------------------------------------------------
// 4. PROPS LATERALES DE VALPARAÍSO (ESTILIZADOS Y ESCALABLES)
// -----------------------------------------------------------------------------

const HOUSE_FACADE_PALETTES = [
  ['#E63946', '#FFB703', '#2A9D8F'],
  ['#1D4ED8', '#E76F51', '#E9C46A'],
  ['#9D4EDD', '#2EC4B6', '#FF6B6B'],
  ['#F4A261', '#264653', '#E63946'],
  ['#0EA5E9', '#F59E0B', '#EC4899'],
];

/**
 * Dibuja un prop lateral estilizado anclado en su base (x, y).
 * `scale` es el tamaño de referencia en píxeles (ej. 12..260).
 * `side`: -1 (izquierda de la pista), +1 (derecha), 0 (centrado sobre pista).
 */
export function drawRoadsideProp(ctx, propType, x, y, scale, side = 1, sectorId = 1, time = 0) {
  if (!scale || scale < 2) return;
  const s = scale;
  const dir = side < 0 ? -1 : 1; // -1 izquierda, +1 derecha (brazo hacia pista apunta a -dir)
  const sec = getSectorPalette(sectorId);

  ctx.save();
  ctx.translate(x, y);

  switch (propType) {
    case 'lamp': {
      // Farol porteño con poste estilizado, brazo hacia la calzada y halo luminoso
      const poleH = s * 1.55;
      const poleW = Math.max(1.5, s * 0.055);
      const armLen = s * 0.42 * (-dir);
      const lampColor = sectorId === 3 || sectorId === 5 ? '#00F5FF' : '#FFB703';

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = poleW;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -poleH * 0.86);
      ctx.quadraticCurveTo(0, -poleH, armLen, -poleH);
      ctx.stroke();

      // Base del poste
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-poleW * 1.4, -s * 0.14, poleW * 2.8, s * 0.14);

      // Luminaria + halo suave (sin shadowBlur)
      const lx = armLen;
      const ly = -poleH;
      const haloR = s * 0.44;
      const grad = ctx.createRadialGradient(lx, ly, s * 0.03, lx, ly, haloR);
      grad.addColorStop(0, hexRgba(lampColor, 0.78));
      grad.addColorStop(0.4, hexRgba(lampColor, 0.24));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, ly, haloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.ellipse(lx, ly, Math.max(2, s * 0.09), Math.max(1.4, s * 0.045), 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'neon_arch': {
      // Arco neón monumental (si side === 0 cruza completo; si side !== 0 se proyecta hacia la calzada)
      const archH = s * 1.65;
      const span = side === 0 ? s * 2.4 : s * 1.85;
      const leftX = side === 0 ? -span * 0.5 : (dir < 0 ? 0 : -span);
      const rightX = leftX + span;
      const pulse = 0.8 + 0.2 * Math.sin(time * 5.2);
      const colA = sec.neonAccent || '#00F5FF';
      const colB = '#FF2A85';

      // Pilares oscuros metálicos
      const pillarW = Math.max(3, s * 0.12);
      ctx.fillStyle = '#141B2D';
      ctx.fillRect(leftX - pillarW * 0.5, -archH, pillarW, archH);
      ctx.fillRect(rightX - pillarW * 0.5, -archH, pillarW, archH);

      // Viga superior
      const beamH = Math.max(4, s * 0.2);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(leftX - pillarW * 0.5, -archH - beamH * 0.3, span + pillarW, beamH);

      // Tubos neón dobles + resplandor
      ctx.strokeStyle = hexRgba(colA, 0.35 * pulse);
      ctx.lineWidth = Math.max(4, s * 0.14);
      ctx.beginPath();
      ctx.moveTo(leftX, 0);
      ctx.lineTo(leftX, -archH);
      ctx.lineTo(rightX, -archH);
      ctx.lineTo(rightX, 0);
      ctx.stroke();

      ctx.strokeStyle = colA;
      ctx.lineWidth = Math.max(1.6, s * 0.045);
      ctx.stroke();

      // Barra interior fucsia en viga superior
      ctx.fillStyle = hexRgba(colB, 0.9 * pulse);
      ctx.fillRect(leftX + span * 0.14, -archH - beamH * 0.08, span * 0.72, Math.max(2, beamH * 0.34));

      // Texto luminoso si está suficientemente cerca
      if (s > 36) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 ${Math.max(8, Math.round(s * 0.14))}px 'Arial Narrow', system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sectorId === 5 ? 'META VALPO' : 'CERRO VELOZ', (leftX + rightX) * 0.5, -archH + beamH * 0.12);
      }
      break;
    }

    case 'house': {
      // Casa colorida escalonada de cerro porteño con techo a dos aguas y ventanas cálidas
      const pal = HOUSE_FACADE_PALETTES[(Math.abs(sectorId) + (side < 0 ? 1 : 0)) % HOUSE_FACADE_PALETTES.length];
      const w = s * 1.15;
      const h = s * 1.35;
      const mainCol = pal[0];
      const sideCol = shadeHex(pal[0], 0.65);
      const roofCol = '#1E293B';

      // Cuerpo principal de calamina
      ctx.fillStyle = mainCol;
      ctx.fillRect(-w * 0.5, -h, w, h);

      // Segundo volumen adosado típico de los cerros
      const w2 = w * 0.56;
      const h2 = h * 0.74;
      const offX = dir * w * 0.42;
      ctx.fillStyle = pal[1];
      ctx.fillRect(offX - w2 * 0.5, -h2, w2, h2);

      // Sombra lateral para volumen 3D
      ctx.fillStyle = sideCol;
      ctx.fillRect(dir < 0 ? w * 0.32 : -w * 0.5, -h, w * 0.18, h);

      // Techo inclinado porteño
      ctx.fillStyle = roofCol;
      ctx.beginPath();
      ctx.moveTo(-w * 0.56, -h);
      ctx.lineTo(0, -h * 1.2);
      ctx.lineTo(w * 0.56, -h);
      ctx.closePath();
      ctx.fill();

      // Líneas sutiles de calamina corrugada
      if (s > 28) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
        for (let r = 1; r <= 4; r++) {
          ctx.fillRect(-w * 0.48, -h + (h * r) / 5, w * 0.96, 1.2);
        }
      }

      // Ventanas cálidas iluminadas
      const winW = w * 0.17;
      const winH = h * 0.16;
      const winCols = 3;
      const winRows = 2;
      for (let ry = 0; ry < winRows; ry++) {
        for (let cx = 0; cx < winCols; cx++) {
          const wx = -w * 0.38 + cx * (w * 0.28);
          const wy = -h * 0.82 + ry * (h * 0.3);
          const lit = (cx + ry) % 3 !== 2;
          ctx.fillStyle = lit ? '#FFE08A' : '#1E293B';
          ctx.fillRect(wx, wy, winW, winH);
          if (lit && s > 24) {
            ctx.fillStyle = 'rgba(255, 224, 138, 0.22)';
            ctx.fillRect(wx - 2, wy - 2, winW + 4, winH + 4);
          }
        }
      }

      // Balcón/baranda oscura
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-w * 0.46, -h * 0.45, w * 0.92, Math.max(1.5, s * 0.04));
      break;
    }

    case 'mural': {
      // Mural urbano porteño vibrante con iluminación inferior neón
      const w = s * 1.3;
      const h = s * 0.95;
      ctx.fillStyle = '#18182C';
      ctx.fillRect(-w * 0.5, -h, w, h);

      // Composición artística geométrica (ola del Pacífico + sol porteño + trazos neón)
      ctx.fillStyle = '#FF2A85';
      ctx.beginPath();
      ctx.moveTo(-w * 0.46, -h * 0.1);
      ctx.lineTo(-w * 0.1, -h * 0.86);
      ctx.lineTo(w * 0.28, -h * 0.1);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FFB703';
      ctx.beginPath();
      ctx.arc(w * 0.18, -h * 0.62, s * 0.19, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#00F5FF';
      ctx.beginPath();
      ctx.moveTo(-w * 0.46, -h * 0.1);
      ctx.quadraticCurveTo(-w * 0.1, -h * 0.48, w * 0.46, -h * 0.24);
      ctx.lineTo(w * 0.46, -h * 0.08);
      ctx.closePath();
      ctx.fill();

      // Marco oscuro y luz cálida de foco inferior
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = Math.max(1.2, s * 0.03);
      ctx.strokeRect(-w * 0.48, -h * 0.96, w * 0.96, h * 0.92);

      ctx.fillStyle = 'rgba(255, 183, 3, 0.35)';
      ctx.fillRect(-w * 0.45, -s * 0.08, w * 0.9, s * 0.08);
      break;
    }

    case 'sign_68': {
      // Letrero caminero chileno iluminado "RUTA 68 / VALPARAÍSO"
      const postH = s * 1.35;
      const postW = Math.max(2, s * 0.07);
      const boardW = s * 1.1;
      const boardH = s * 0.58;

      ctx.fillStyle = '#475569';
      ctx.fillRect(-boardW * 0.32, -postH * 0.72, postW, postH * 0.72);
      ctx.fillRect(boardW * 0.32 - postW, -postH * 0.72, postW, postH * 0.72);

      // Tablero verde carretera chilena con ribete reflectante blanco
      const by = -postH;
      ctx.fillStyle = '#065F46';
      ctx.fillRect(-boardW * 0.5, by, boardW, boardH);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = Math.max(1.2, s * 0.035);
      ctx.strokeRect(-boardW * 0.46, by + boardH * 0.08, boardW * 0.92, boardH * 0.84);

      // Escudo Ruta 68 + texto si es legible
      if (s > 24) {
        ctx.fillStyle = '#F8FAFC';
        ctx.font = `800 ${Math.max(7, Math.round(s * 0.18))}px 'Arial Narrow', system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('RUTA 68', 0, by + boardH * 0.38);

        ctx.fillStyle = '#A7F3D0';
        ctx.font = `700 ${Math.max(6, Math.round(s * 0.11))}px system-ui, sans-serif`;
        ctx.fillText('VALPARAÍSO', 0, by + boardH * 0.72);
      }

      // Foco LED superior iluminando el cartel
      ctx.fillStyle = 'rgba(0, 245, 255, 0.5)';
      ctx.fillRect(-boardW * 0.25, by - Math.max(2, s * 0.04), boardW * 0.5, Math.max(1.5, s * 0.035));
      break;
    }

    case 'palm': {
      // Palmera costera estilizada con borde iluminado nocturno
      const trunkH = s * 1.5;
      const curveX = -dir * s * 0.18;

      ctx.strokeStyle = '#2A1F33';
      ctx.lineWidth = Math.max(2.5, s * 0.11);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(curveX * 0.4, -trunkH * 0.55, curveX, -trunkH);
      ctx.stroke();

      // Copa de hojas (6 frondas arqueadas)
      const topX = curveX;
      const topY = -trunkH;
      const fronds = [-2.4, -1.7, -0.9, 0.3, 1.1, 1.9];
      for (let i = 0; i < fronds.length; i++) {
        const ang = fronds[i];
        const fx = topX + Math.cos(ang) * s * 0.62;
        const fy = topY + Math.sin(ang) * s * 0.34 + s * 0.14;
        const ctrlX = topX + Math.cos(ang) * s * 0.34;
        const ctrlY = topY - s * 0.16;

        ctx.strokeStyle = i % 2 === 0 ? '#0F3D3E' : '#164E63';
        ctx.lineWidth = Math.max(2, s * 0.085);
        ctx.beginPath();
        ctx.moveTo(topX, topY);
        ctx.quadraticCurveTo(ctrlX, ctrlY, fx, fy);
        ctx.stroke();

        // Rim light cian/lunar en borde superior de hoja
        if (s > 24) {
          ctx.strokeStyle = 'rgba(0, 245, 255, 0.26)';
          ctx.lineWidth = Math.max(1, s * 0.02);
          ctx.stroke();
        }
      }
      break;
    }

    case 'crane': {
      // Grúa portuaria gigante de Valparaíso (ámbar industrial + baliza roja parpadeante)
      const h = s * 2.1;
      const w = s * 0.65;
      const boomLen = s * 1.35 * (-dir);

      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = Math.max(2, s * 0.075);
      ctx.beginPath();
      // Patas en A
      ctx.moveTo(-w * 0.5, 0);
      ctx.lineTo(-w * 0.2, -h * 0.85);
      ctx.moveTo(w * 0.5, 0);
      ctx.lineTo(w * 0.2, -h * 0.85);
      // Travesaños
      ctx.moveTo(-w * 0.4, -h * 0.25);
      ctx.lineTo(w * 0.4, -h * 0.25);
      ctx.moveTo(-w * 0.3, -h * 0.55);
      ctx.lineTo(w * 0.3, -h * 0.55);
      // Pluma superior inclinada hacia la pista/puerto
      ctx.moveTo(-boomLen * 0.35, -h * 0.82);
      ctx.lineTo(boomLen, -h * 0.96);
      // Cable tensor superior
      ctx.moveTo(0, -h);
      ctx.lineTo(boomLen * 0.85, -h * 0.94);
      ctx.moveTo(0, -h);
      ctx.lineTo(-boomLen * 0.3, -h * 0.82);
      ctx.stroke();

      // Cabina iluminada
      ctx.fillStyle = '#FDE68A';
      ctx.fillRect(-w * 0.16, -h * 0.78, w * 0.32, s * 0.16);

      // Baliza aérea parpadeante
      if (Math.sin(time * 5.0) > -0.1) {
        ctx.fillStyle = 'rgba(255, 30, 86, 0.35)';
        ctx.beginPath();
        ctx.arc(0, -h, s * 0.16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FF1E56';
        ctx.beginPath();
        ctx.arc(0, -h, Math.max(2, s * 0.055), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'chevron_left':
    case 'chevron_right': {
      // Baliza luminosa de curva peligrosa (flecha LED animada <<< o >>>)
      const isLeft = propType === 'chevron_left';
      const postH = s * 0.9;
      const bw = s * 0.72;
      const bh = s * 0.56;
      const by = -postH;

      // Poste
      ctx.fillStyle = '#334155';
      ctx.fillRect(-Math.max(1.5, s * 0.05), -postH * 0.5, Math.max(3, s * 0.1), postH * 0.5);

      // Placa oscura de alto contraste
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-bw * 0.5, by, bw, bh);
      const pulse = 0.65 + 0.35 * Math.sin(time * 9.0);
      const chevronCol = sectorId === 2 || sectorId === 4 ? '#FF2A85' : '#FFB703';

      ctx.strokeStyle = chevronCol;
      ctx.lineWidth = Math.max(1.4, s * 0.035);
      ctx.strokeRect(-bw * 0.5, by, bw, bh);

      // Doble flecha chevron luminosa
      ctx.strokeStyle = hexRgba(chevronCol, pulse);
      ctx.lineWidth = Math.max(2.2, s * 0.09);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const arrowDir = isLeft ? -1 : 1;
      for (let k = -1; k <= 1; k += 2) {
        const cx = k * bw * 0.16;
        const cy = by + bh * 0.5;
        ctx.beginPath();
        ctx.moveTo(cx - arrowDir * bw * 0.12, cy - bh * 0.28);
        ctx.lineTo(cx + arrowDir * bw * 0.12, cy);
        ctx.lineTo(cx - arrowDir * bw * 0.12, cy + bh * 0.28);
        ctx.stroke();
      }
      break;
    }

    case 'container': {
      // Contenedor portuario estilizado (bonus Sector 1 / 5)
      const w = s * 1.25;
      const h = s * 0.65;
      const col = side < 0 ? '#1D4ED8' : '#B91C1C';
      ctx.fillStyle = col;
      ctx.fillRect(-w * 0.5, -h, w, h);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      for (let i = -3; i <= 3; i++) {
        ctx.fillRect(i * (w * 0.12), -h, w * 0.04, h);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = Math.max(1, s * 0.025);
      ctx.strokeRect(-w * 0.5, -h, w, h);
      break;
    }

    default: {
      // Fallback limpio: bolardo neón reflectante
      const bh = s * 0.55;
      const bw = Math.max(3, s * 0.14);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-bw * 0.5, -bh, bw, bh);
      ctx.fillStyle = sec.neonAccent || '#00F5FF';
      ctx.fillRect(-bw * 0.5, -bh * 0.85, bw, bh * 0.22);
      break;
    }
  }

  ctx.restore();
}

// -----------------------------------------------------------------------------
// 5. RENDERIZADO DE VEHÍCULOS ESTILIZADOS (VISTA TRASERA-3/4)
// -----------------------------------------------------------------------------

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

/**
 * Dibuja cualquiera de los 3 autos jugables ('toro', 'condor', 'centella')
 * o el interceptor autónomo ('interceptor' / isInterceptor: true) en vista trasera-3/4.
 * `x, y`: punto base-centro en contacto con el asfalto.
 * `scale`: ancho de referencia del auto en píxeles (ej. 180–220 jugador, 20–140 rivales).
 */
export function drawCar(ctx, x, y, scale, opts = {}) {
  if (!scale || scale < 4) return;

  const {
    carId = 'toro',
    bodyColor,
    neonColor,
    steer = 0,
    driftAngle = 0,
    braking = false,
    nitro = false,
    wheelSpin = 0,
    isPlayer = false,
    isInterceptor = false,
    empPulse = 0,
    label = '',
  } = opts;

  const model = isInterceptor || carId === 'interceptor' ? 'interceptor' : carId;
  const defaults = PALETTE.CARS[model] || PALETTE.CARS.toro;
  const paint = model === 'interceptor' ? defaults.body : PALETTE.resolvePaint(bodyColor || defaults.body);
  const neon = model === 'interceptor'
    ? (Math.floor((wheelSpin || 0) * 1.4) % 2 === 0 ? '#00C2FF' : '#FF1E56')
    : PALETTE.resolveNeon(neonColor !== undefined ? neonColor : defaults.neon);

  // Normaliza driftAngle tanto si viene en [-1..1] como si viene en grados [-35..35]
  const normDrift = Math.abs(driftAngle) > 1.5
    ? clamp(driftAngle / 30, -1.2, 1.2)
    : clamp(driftAngle, -1.2, 1.2);
  const normSteer = clamp(steer, -1, 1);
  const yaw = clamp(normSteer * 0.45 + normDrift * 0.85, -1.2, 1.2);

  const w = scale;
  const h = model === 'toro' ? w * 0.56 : model === 'condor' ? w * 0.51 : w * 0.47;
  const bounce = isPlayer ? Math.sin(wheelSpin * 2.2) * Math.min(1.6, w * 0.007) : 0;

  ctx.save();
  ctx.translate(x, y);

  // 1) Pulso EMP expansivo del Interceptor Vía Cero (cuando empPulse > 0)
  if (model === 'interceptor' && empPulse > 0.01) {
    const p = clamp(empPulse, 0, 1);
    const ringR = w * (0.65 + p * 1.35);
    ctx.save();
    ctx.strokeStyle = `rgba(0, 220, 255, ${(1 - p) * 0.85})`;
    ctx.lineWidth = Math.max(2, w * 0.035 * (1 - p * 0.5));
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.2, ringR, ringR * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 30, 86, ${(1 - p) * 0.65})`;
    ctx.lineWidth = Math.max(1.5, w * 0.018);
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.2, ringR * 0.82, ringR * 0.27, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 2) Sombra de contacto en el asfalto
  ctx.fillStyle = 'rgba(2, 4, 12, 0.68)';
  ctx.beginPath();
  ctx.ellipse(yaw * w * 0.04, -h * 0.04, w * 0.54, h * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3) Neón Underglow (doble capa suave para brillo sin shadowBlur)
  if (neon) {
    const glowShift = yaw * w * 0.05;
    const gOuter = ctx.createRadialGradient(glowShift, -h * 0.05, w * 0.08, glowShift, -h * 0.05, w * 0.62);
    gOuter.addColorStop(0, hexRgba(neon, 0.58));
    gOuter.addColorStop(0.55, hexRgba(neon, 0.22));
    gOuter.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.save();
    ctx.scale(1, 0.34);
    ctx.fillStyle = gOuter;
    ctx.beginPath();
    ctx.arc(glowShift, -h * 0.12, w * 0.64, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 4) Inclinación dinámica de suspensión / derrape
  ctx.translate(0, bounce);
  ctx.rotate(yaw * 0.095);

  const sideShift = -yaw * w * 0.11; // revela perspectiva 3/4 lateral al doblar o derrapar

  // 5) Ruedas traseras anchas con bandas de rodadura animadas
  const tireW = w * (model === 'centella' ? 0.21 : 0.19);
  const tireH = h * 0.32;
  const tireY = -tireH * 0.96;
  const leftTireX = -w * 0.455 + sideShift * 0.25;
  const rightTireX = w * 0.455 - tireW + sideShift * 0.25;

  const drawTire = (tx) => {
    drawRoundedRect(ctx, tx, tireY, tireW, tireH, tireW * 0.22);
    ctx.fillStyle = '#0D1017';
    ctx.fill();
    // Bandas de rodadura móviles
    if (w > 28) {
      ctx.fillStyle = '#222836';
      const phase = ((wheelSpin % 1) + 1) % 1;
      for (let t = 0; t < 3; t++) {
        const ty = tireY + ((t / 3 + phase * 0.33) % 1) * (tireH * 0.82) + tireH * 0.06;
        ctx.fillRect(tx + tireW * 0.14, ty, tireW * 0.72, Math.max(1.2, tireH * 0.1));
      }
    }
  };
  drawTire(leftTireX);
  drawTire(rightTireX);

  // 6) Panel lateral visible en 3/4 cuando gira o derrapa
  if (Math.abs(yaw) > 0.12) {
    const flankSide = yaw > 0 ? -1 : 1; // si derrapa a la derecha, se expone el flanco izquierdo
    const edgeX = flankSide * w * 0.44;
    const extX = edgeX + flankSide * Math.abs(yaw) * w * 0.13;
    ctx.fillStyle = shadeHex(paint, 0.55);
    ctx.beginPath();
    ctx.moveTo(edgeX, -h * 0.16);
    ctx.lineTo(extX, -h * 0.22);
    ctx.lineTo(extX * 0.94, -h * 0.56);
    ctx.lineTo(edgeX * 0.95, -h * 0.62);
    ctx.closePath();
    ctx.fill();
  }

  // Colores derivados del chasis (sombreado estilizado con alto contraste nocturno)
  const darkPaint = shadeHex(paint, 0.58);
  const midPaint = paint;
  const lightPaint = shadeHex(paint, 1.24);
  const trimDark = '#151926';

  // 7) CARROCERÍA ESPECÍFICA POR MODELO
  if (model === 'toro') {
    // --- TORO VALPO GT: Hatchback turbo ochentero ancho y robusto ---
    // Cuerpo inferior y pasos de rueda cuadrados
    ctx.fillStyle = midPaint;
    ctx.beginPath();
    ctx.moveTo(-w * 0.49, -h * 0.18);
    ctx.lineTo(-w * 0.46, -h * 0.58);
    ctx.lineTo(-w * 0.35 + sideShift * 0.5, -h * 0.94);
    ctx.lineTo(w * 0.35 + sideShift * 0.5, -h * 0.94);
    ctx.lineTo(w * 0.46, -h * 0.58);
    ctx.lineTo(w * 0.49, -h * 0.18);
    ctx.closePath();
    ctx.fill();

    // Brillo de techo y hombros (rim light nocturno)
    ctx.fillStyle = lightPaint;
    ctx.beginPath();
    ctx.moveTo(-w * 0.34 + sideShift * 0.5, -h * 0.94);
    ctx.lineTo(w * 0.34 + sideShift * 0.5, -h * 0.94);
    ctx.lineTo(w * 0.38 + sideShift * 0.35, -h * 0.84);
    ctx.lineTo(-w * 0.38 + sideShift * 0.35, -h * 0.84);
    ctx.closePath();
    ctx.fill();

    // Luneta trasera amplia con persianas/reflejo
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(-w * 0.31 + sideShift * 0.45, -h * 0.86);
    ctx.lineTo(w * 0.31 + sideShift * 0.45, -h * 0.86);
    ctx.lineTo(w * 0.37 + sideShift * 0.22, -h * 0.58);
    ctx.lineTo(-w * 0.37 + sideShift * 0.22, -h * 0.58);
    ctx.closePath();
    ctx.fill();

    // Reflejo diagonal en vidrio
    ctx.fillStyle = 'rgba(148, 210, 255, 0.22)';
    ctx.beginPath();
    ctx.moveTo(-w * 0.22 + sideShift * 0.4, -h * 0.84);
    ctx.lineTo(-w * 0.05 + sideShift * 0.4, -h * 0.84);
    ctx.lineTo(-w * 0.14 + sideShift * 0.25, -h * 0.6);
    ctx.lineTo(-w * 0.3 + sideShift * 0.25, -h * 0.6);
    ctx.closePath();
    ctx.fill();

    // Alerón cuadrado retro rally
    ctx.fillStyle = '#1F242D';
    ctx.fillRect(-w * 0.43 + sideShift * 0.22, -h * 0.63, w * 0.86, h * 0.085);
    ctx.fillStyle = lightPaint;
    ctx.fillRect(-w * 0.43 + sideShift * 0.22, -h * 0.64, w * 0.86, h * 0.025);

    // Franja trasera negra de ópticas
    ctx.fillStyle = '#121520';
    ctx.fillRect(-w * 0.44, -h * 0.51, w * 0.88, h * 0.16);

    // 4 focos traseros cuadrados icónicos
    const tailCol = braking ? '#FF2A3C' : '#D91E36';
    const tailGlow = braking ? 0.85 : 0.38;
    const spots = [-0.36, -0.23, 0.15, 0.28];
    for (let i = 0; i < spots.length; i++) {
      const lx = w * spots[i];
      ctx.fillStyle = hexRgba('#FF2A3C', tailGlow);
      ctx.fillRect(lx - w * 0.02, -h * 0.51, w * 0.12, h * 0.16);
      ctx.fillStyle = tailCol;
      ctx.fillRect(lx, -h * 0.48, w * 0.085, h * 0.1);
      ctx.fillStyle = braking ? '#FFF5F5' : '#FF8FA3';
      ctx.fillRect(lx + w * 0.02, -h * 0.455, w * 0.045, h * 0.045);
    }

    // Parachoques grafito + patente + doble escape
    ctx.fillStyle = '#1F242D';
    drawRoundedRect(ctx, -w * 0.49, -h * 0.31, w * 0.98, h * 0.15, h * 0.04);
    ctx.fill();
    ctx.fillStyle = darkPaint;
    ctx.fillRect(-w * 0.46, -h * 0.35, w * 0.92, h * 0.05);

    // Patente porteña
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-w * 0.085, -h * 0.47, w * 0.17, h * 0.09);

    // Escapes gemelos
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.arc(-w * 0.28, -h * 0.21, Math.max(2, w * 0.036), 0, Math.PI * 2);
    ctx.arc(w * 0.28, -h * 0.21, Math.max(2, w * 0.036), 0, Math.PI * 2);
    ctx.fill();
  } else if (model === 'condor') {
    // --- CÓNDOR DRIFT RS: Coupé JDM aerodinámico con alerón GT alto ---
    // Cuerpo inferior ensanchado (widebody drift)
    ctx.fillStyle = midPaint;
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -h * 0.17);
    ctx.lineTo(-w * 0.47, -h * 0.55);
    ctx.lineTo(-w * 0.31 + sideShift * 0.55, -h * 0.89);
    ctx.lineTo(w * 0.31 + sideShift * 0.55, -h * 0.89);
    ctx.lineTo(w * 0.47, -h * 0.55);
    ctx.lineTo(w * 0.5, -h * 0.17);
    ctx.closePath();
    ctx.fill();

    // Franja racing lateral/central sutil
    ctx.fillStyle = 'rgba(241, 245, 249, 0.24)';
    ctx.beginPath();
    ctx.moveTo(-w * 0.08 + sideShift * 0.45, -h * 0.89);
    ctx.lineTo(w * 0.08 + sideShift * 0.45, -h * 0.89);
    ctx.lineTo(w * 0.11, -h * 0.3);
    ctx.lineTo(-w * 0.11, -h * 0.3);
    ctx.closePath();
    ctx.fill();

    // Luneta fastback inclinada
    ctx.fillStyle = '#0B1324';
    ctx.beginPath();
    ctx.moveTo(-w * 0.28 + sideShift * 0.5, -h * 0.83);
    ctx.lineTo(w * 0.28 + sideShift * 0.5, -h * 0.83);
    ctx.lineTo(w * 0.36 + sideShift * 0.2, -h * 0.55);
    ctx.lineTo(-w * 0.36 + sideShift * 0.2, -h * 0.55);
    ctx.closePath();
    ctx.fill();

    // Reflejo azulado en vidrio
    ctx.fillStyle = 'rgba(0, 245, 255, 0.18)';
    ctx.beginPath();
    ctx.moveTo(w * 0.02 + sideShift * 0.45, -h * 0.81);
    ctx.lineTo(w * 0.2 + sideShift * 0.45, -h * 0.81);
    ctx.lineTo(w * 0.27 + sideShift * 0.25, -h * 0.58);
    ctx.lineTo(w * 0.09 + sideShift * 0.25, -h * 0.58);
    ctx.closePath();
    ctx.fill();

    // Alerón GT alto con soportes dobles y endplates
    const wingY = -h * 0.78;
    const wingShift = sideShift * 0.35;
    ctx.fillStyle = '#0F172A';
    // Pilones
    ctx.fillRect(-w * 0.24 + wingShift, wingY, w * 0.045, h * 0.23);
    ctx.fillRect(w * 0.195 + wingShift, wingY, w * 0.045, h * 0.23);
    // Ala superior
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-w * 0.47 + wingShift, wingY - h * 0.05, w * 0.94, h * 0.075);
    ctx.fillStyle = lightPaint;
    ctx.fillRect(-w * 0.47 + wingShift, wingY - h * 0.05, w * 0.94, h * 0.022);
    // Endplates laterales
    ctx.fillStyle = midPaint;
    ctx.fillRect(-w * 0.49 + wingShift, wingY - h * 0.09, w * 0.04, h * 0.17);
    ctx.fillRect(w * 0.45 + wingShift, wingY - h * 0.09, w * 0.04, h * 0.17);

    // Ópticas traseras JDM afiladas en cuña
    const tailCol = braking ? '#FF1E42' : '#E11D48';
    const drawJdmLight = (sDir) => {
      ctx.fillStyle = '#0F1420';
      ctx.beginPath();
      ctx.moveTo(sDir * w * 0.45, -h * 0.49);
      ctx.lineTo(sDir * w * 0.13, -h * 0.46);
      ctx.lineTo(sDir * w * 0.15, -h * 0.36);
      ctx.lineTo(sDir * w * 0.44, -h * 0.37);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = tailCol;
      ctx.beginPath();
      ctx.moveTo(sDir * w * 0.43, -h * 0.47);
      ctx.lineTo(sDir * w * 0.16, -h * 0.445);
      ctx.lineTo(sDir * w * 0.18, -h * 0.385);
      ctx.lineTo(sDir * w * 0.42, -h * 0.39);
      ctx.closePath();
      ctx.fill();

      if (braking) {
        ctx.fillStyle = '#FFF1F2';
        ctx.fillRect(sDir > 0 ? w * 0.22 : -w * 0.38, -h * 0.44, w * 0.16, h * 0.032);
      }
    };
    drawJdmLight(-1);
    drawJdmLight(1);

    // Difusor trasero agresivo con aletas + escape titanio
    ctx.fillStyle = trimDark;
    drawRoundedRect(ctx, -w * 0.47, -h * 0.29, w * 0.94, h * 0.14, h * 0.03);
    ctx.fill();
    ctx.fillStyle = '#334155';
    for (let f = -2; f <= 2; f++) {
      ctx.fillRect(f * w * 0.08 - w * 0.01, -h * 0.26, w * 0.02, h * 0.11);
    }
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(-w * 0.3, -h * 0.2, Math.max(2.2, w * 0.042), 0, Math.PI * 2);
    ctx.arc(w * 0.3, -h * 0.2, Math.max(2.2, w * 0.042), 0, Math.PI * 2);
    ctx.fill();
  } else if (model === 'centella') {
    // --- CENTELLA 68 TURBO: Super-coupé bajo futurista con barra LED continua ---
    // Hombros anchos y techo ultra-bajo
    ctx.fillStyle = midPaint;
    ctx.beginPath();
    ctx.moveTo(-w * 0.51, -h * 0.16);
    ctx.lineTo(-w * 0.48, -h * 0.52);
    ctx.lineTo(-w * 0.28 + sideShift * 0.55, -h * 0.85);
    ctx.lineTo(w * 0.28 + sideShift * 0.55, -h * 0.85);
    ctx.lineTo(w * 0.48, -h * 0.52);
    ctx.lineTo(w * 0.51, -h * 0.16);
    ctx.closePath();
    ctx.fill();

    // Resalte metálico en hombros esculpidos (hace destacar incluso el Negro Asfalto)
    ctx.strokeStyle = lightPaint;
    ctx.lineWidth = Math.max(1.4, w * 0.014);
    ctx.beginPath();
    ctx.moveTo(-w * 0.47, -h * 0.52);
    ctx.lineTo(-w * 0.28 + sideShift * 0.55, -h * 0.85);
    ctx.lineTo(w * 0.28 + sideShift * 0.55, -h * 0.85);
    ctx.lineTo(w * 0.47, -h * 0.52);
    ctx.stroke();

    // Cubierta trasera de motor con rejillas (louvers)
    ctx.fillStyle = '#090D18';
    ctx.beginPath();
    ctx.moveTo(-w * 0.24 + sideShift * 0.48, -h * 0.81);
    ctx.lineTo(w * 0.24 + sideShift * 0.48, -h * 0.81);
    ctx.lineTo(w * 0.34 + sideShift * 0.18, -h * 0.53);
    ctx.lineTo(-w * 0.34 + sideShift * 0.18, -h * 0.53);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(148, 163, 184, 0.32)';
    for (let l = 0; l < 4; l++) {
      const ly = -h * (0.76 - l * 0.055);
      const lw = w * (0.36 + l * 0.04);
      ctx.fillRect(-lw * 0.5 + sideShift * (0.4 - l * 0.06), ly, lw, Math.max(1, h * 0.02));
    }

    // Alerón activo dividido aerodinámico
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-w * 0.46 + sideShift * 0.2, -h * 0.59, w * 0.92, h * 0.055);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-w * 0.46 + sideShift * 0.2, -h * 0.6, w * 0.92, h * 0.018);

    // Barra LED continua futurista de lado a lado
    const barY = -h * 0.47;
    const barH = h * 0.085;
    ctx.fillStyle = '#0A0D16';
    ctx.fillRect(-w * 0.46, barY - h * 0.02, w * 0.92, barH + h * 0.04);

    ctx.fillStyle = hexRgba('#FF1E56', braking ? 0.92 : 0.45);
    ctx.fillRect(-w * 0.47, barY - h * 0.03, w * 0.94, barH + h * 0.06);

    ctx.fillStyle = braking ? '#FF3B6B' : '#FF1E56';
    ctx.fillRect(-w * 0.44, barY, w * 0.88, barH);
    ctx.fillStyle = braking ? '#FFFFFF' : '#FFB3C6';
    ctx.fillRect(-w * 0.41, barY + barH * 0.28, w * 0.82, barH * 0.38);

    // Doble difusor profundo + 4 escapes centrales/gemelos
    ctx.fillStyle = '#0D111C';
    ctx.fillRect(-w * 0.48, -h * 0.3, w * 0.96, h * 0.16);
    ctx.fillStyle = '#475569';
    for (let f = -3; f <= 3; f++) {
      ctx.fillRect(f * w * 0.11 - w * 0.01, -h * 0.27, w * 0.02, h * 0.12);
    }
    ctx.fillStyle = '#E2E8F0';
    const exPos = [-0.24, -0.17, 0.17, 0.24];
    for (let i = 0; i < exPos.length; i++) {
      ctx.beginPath();
      ctx.arc(w * exPos[i], -h * 0.21, Math.max(1.8, w * 0.028), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // --- INTERCEPTOR VÍA CERO (AEGIS-04): Blanco perla / carbono + baliza estroboscópica ---
    // Cuerpo blindado blanco perla superior + carbono inferior
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-w * 0.49, -h * 0.34);
    ctx.lineTo(-w * 0.46, -h * 0.58);
    ctx.lineTo(-w * 0.3 + sideShift * 0.5, -h * 0.9);
    ctx.lineTo(w * 0.3 + sideShift * 0.5, -h * 0.9);
    ctx.lineTo(w * 0.46, -h * 0.58);
    ctx.lineTo(w * 0.49, -h * 0.34);
    ctx.closePath();
    ctx.fill();

    // Sección baja carbono mate
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -h * 0.16);
    ctx.lineTo(-w * 0.49, -h * 0.42);
    ctx.lineTo(w * 0.49, -h * 0.42);
    ctx.lineTo(w * 0.5, -h * 0.16);
    ctx.closePath();
    ctx.fill();

    // Visor trasero blindado oscuro
    ctx.fillStyle = '#0A1020';
    ctx.beginPath();
    ctx.moveTo(-w * 0.27 + sideShift * 0.45, -h * 0.84);
    ctx.lineTo(w * 0.27 + sideShift * 0.45, -h * 0.84);
    ctx.lineTo(w * 0.35 + sideShift * 0.2, -h * 0.56);
    ctx.lineTo(-w * 0.35 + sideShift * 0.2, -h * 0.56);
    ctx.closePath();
    ctx.fill();

    // Escáner cian trasero + ópticas rojas
    ctx.fillStyle = '#00C2FF';
    ctx.fillRect(-w * 0.14, -h * 0.46, w * 0.28, h * 0.05);
    ctx.fillStyle = braking ? '#FF3B5C' : '#FF1E56';
    ctx.fillRect(-w * 0.44, -h * 0.49, w * 0.2, h * 0.09);
    ctx.fillRect(w * 0.24, -h * 0.49, w * 0.2, h * 0.09);

    // Baliza estroboscópica cian / roja en el techo
    const strobe = Math.floor((wheelSpin * 2.5 + performance.now() * 0.012)) % 2 === 0;
    const barY = -h * 0.96;
    const barX = sideShift * 0.5;
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(barX - w * 0.22, barY, w * 0.44, h * 0.08);

    const leftCol = strobe ? '#00C2FF' : '#FF1E56';
    const rightCol = strobe ? '#FF1E56' : '#00C2FF';
    ctx.fillStyle = leftCol;
    ctx.fillRect(barX - w * 0.21, barY + h * 0.01, w * 0.19, h * 0.06);
    ctx.fillStyle = rightCol;
    ctx.fillRect(barX + w * 0.02, barY + h * 0.01, w * 0.19, h * 0.06);

    // Destellos estroboscópicos
    const flareR = w * 0.28;
    const gL = ctx.createRadialGradient(barX - w * 0.12, barY + h * 0.03, 1, barX - w * 0.12, barY + h * 0.03, flareR);
    gL.addColorStop(0, hexRgba(leftCol, 0.72));
    gL.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gL;
    ctx.beginPath();
    ctx.arc(barX - w * 0.12, barY + h * 0.03, flareR, 0, Math.PI * 2);
    ctx.fill();

    const gR = ctx.createRadialGradient(barX + w * 0.12, barY + h * 0.03, 1, barX + w * 0.12, barY + h * 0.03, flareR);
    gR.addColorStop(0, hexRgba(rightCol, 0.72));
    gR.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gR;
    ctx.beginPath();
    ctx.arc(barX + w * 0.12, barY + h * 0.03, flareR, 0, Math.PI * 2);
    ctx.fill();
  }

  // 8) Resplandor de luces de freno en el aire/asfalto
  if (braking && w > 24) {
    const bGrad = ctx.createRadialGradient(0, -h * 0.42, w * 0.05, 0, -h * 0.42, w * 0.56);
    bGrad.addColorStop(0, 'rgba(255, 30, 60, 0.42)');
    bGrad.addColorStop(1, 'rgba(255, 30, 60, 0)');
    ctx.fillStyle = bGrad;
    ctx.fillRect(-w * 0.6, -h * 0.75, w * 1.2, h * 0.7);
  }

  // 9) Llamas gemelas animadas de Nitro
  if (nitro) {
    const flicker = 0.78 + 0.44 * Math.sin(wheelSpin * 9.5 + (performance.now() * 0.045));
    const flameLen = h * (0.48 + 0.32 * flicker);
    const flameW = w * 0.085;
    const exOff = model === 'centella' ? w * 0.21 : w * 0.29;

    const drawFlame = (fx) => {
      const fy = -h * 0.2;
      // Halo fucsia exterior
      ctx.fillStyle = 'rgba(255, 42, 133, 0.55)';
      ctx.beginPath();
      ctx.moveTo(fx - flameW * 1.15, fy);
      ctx.lineTo(fx, fy + flameLen * 1.15);
      ctx.lineTo(fx + flameW * 1.15, fy);
      ctx.closePath();
      ctx.fill();

      // Llama cian eléctrica
      ctx.fillStyle = '#00F5FF';
      ctx.beginPath();
      ctx.moveTo(fx - flameW * 0.75, fy);
      ctx.lineTo(fx, fy + flameLen * 0.85);
      ctx.lineTo(fx + flameW * 0.75, fy);
      ctx.closePath();
      ctx.fill();

      // Núcleo blanco incandescente
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(fx - flameW * 0.36, fy);
      ctx.lineTo(fx, fy + flameLen * 0.45);
      ctx.lineTo(fx + flameW * 0.36, fy);
      ctx.closePath();
      ctx.fill();
    };
    drawFlame(-exOff);
    drawFlame(exOff);
  }

  ctx.restore();

  // 10) Etiqueta sutil de rival / interceptor sobre el techo (sin rotación)
  if (label && w >= 26) {
    ctx.save();
    const fontSize = clamp(Math.round(w * 0.125), 9, 14);
    ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
    const text = String(label).toUpperCase();
    const tw = ctx.measureText(text).width;
    const padX = 7;
    const tagW = tw + padX * 2;
    const tagH = fontSize + 6;
    const tagY = y - h * 1.16 - tagH;

    drawRoundedRect(ctx, x - tagW * 0.5, tagY, tagW, tagH, 4);
    ctx.fillStyle = 'rgba(8, 12, 26, 0.78)';
    ctx.fill();
    ctx.strokeStyle = model === 'interceptor' ? '#00C2FF' : (neon || 'rgba(255,255,255,0.4)');
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, tagY + tagH * 0.5 + 0.5);
    ctx.restore();
  }
}

// -----------------------------------------------------------------------------
// 6. SISTEMA DE VFX (HUMO DE DRIFT, CHISPAS, SPEED LINES, FLASHES Y VIÑETA)
// -----------------------------------------------------------------------------

const MAX_SMOKE = 56;
const MAX_SPARKS = 68;
const SPEED_LINE_COUNT = 24;

// Ángulos fijos para speed lines radiales (cero allocations)
const SPEED_LINE_SEEDS = Array.from({ length: SPEED_LINE_COUNT }, (_, i) => {
  const angle = (i / SPEED_LINE_COUNT) * Math.PI * 2 + 0.13;
  return {
    angle,
    cos: Math.cos(angle),
    sin: Math.sin(angle),
    offset: (i * 0.37) % 1,
    speed: 1.8 + (i % 5) * 0.42,
    len: 0.14 + (i % 4) * 0.055,
  };
});

/**
 * Crea un sistema de efectos visuales de pantalla completa optimizado para 60 FPS.
 * API: { reset(), update(dt, state), draw(ctx, width, height, state) }
 */
export function createVfxSystem() {
  const smoke = [];
  const sparks = [];
  let smokeAccum = 0;
  let sparkAccum = 0;
  let internalTime = 0;
  let nitroSurge = 0;
  let prevNitro = false;
  let localColFlash = 0;

  function reset() {
    smoke.length = 0;
    sparks.length = 0;
    smokeAccum = 0;
    sparkAccum = 0;
    nitroSurge = 0;
    prevNitro = false;
    localColFlash = 0;
  }

  function spawnSmoke(x, y, vx, vy, radius, color, life) {
    if (smoke.length >= MAX_SMOKE) smoke.shift();
    smoke.push({ x, y, vx, vy, r: radius, maxR: radius * 2.6, color, age: 0, life });
  }

  function spawnSpark(x, y, vx, vy, color, life) {
    if (sparks.length >= MAX_SPARKS) sparks.shift();
    sparks.push({ x, y, vx, vy, color, age: 0, life });
  }

  function update(dt, state = {}) {
    const step = clamp(dt || 0, 0, 0.05);
    internalTime += step;

    const {
      speedRatio = 0,
      nitroActive = false,
      drifting = false,
      driftDir = 0,
      driftIntensity = 0,
      offroad = false,
      playerScreenX = 400,
      playerScreenY = 500,
      playerWidth = 180,
      collisionFlash = 0,
      neonColor = '#00F5FF',
      steer = 0,
    } = state;

    // Detección de flanco ascendente de Nitro para destello breve inicial
    if (nitroActive && !prevNitro) {
      nitroSurge = 1.0;
    }
    prevNitro = Boolean(nitroActive);
    if (nitroSurge > 0) nitroSurge = Math.max(0, nitroSurge - step * 3.2);

    if (collisionFlash > 0.05) {
      localColFlash = Math.max(localColFlash, clamp(collisionFlash, 0, 1));
    } else if (localColFlash > 0) {
      localColFlash = Math.max(0, localColFlash - step * 4.5);
    }

    const wheelOffset = playerWidth * 0.34;
    const tireY = playerScreenY - playerWidth * 0.04;
    const dDir = driftDir || (steer >= 0 ? 1 : -1);
    const resolvedNeon = PALETTE.resolveNeon(neonColor) || '#00F5FF';

    // 1) Humo estilizado de drift o polvo off-road
    if ((drifting && speedRatio > 0.22) || (offroad && speedRatio > 0.15)) {
      const rate = drifting ? 38 : 22;
      smokeAccum += step * rate;
      while (smokeAccum >= 1) {
        smokeAccum -= 1;
        for (let side = -1; side <= 1; side += 2) {
          const sx = playerScreenX + side * wheelOffset + (Math.random() - 0.5) * 10;
          const sy = tireY + (Math.random() - 0.5) * 4;
          const vx = (-dDir * (drifting ? 85 : 25)) + (Math.random() - 0.5) * 40;
          const vy = 45 + speedRatio * 75 + Math.random() * 25;
          const col = offroad && !drifting
            ? '#B89B7A'
            : (Math.random() > 0.72 ? resolvedNeon : '#DCE8FF');
          spawnSmoke(sx, sy, vx, vy, playerWidth * (0.065 + Math.random() * 0.035), col, 0.38 + Math.random() * 0.22);
        }
      }
    }

    // 2) Chispas de derrape intenso o choque
    const intenseDrift = drifting && (Math.abs(driftIntensity) > 0.35 || speedRatio > 0.55);
    if (intenseDrift) {
      sparkAccum += step * 48;
      while (sparkAccum >= 1) {
        sparkAccum -= 1;
        const side = dDir > 0 ? -1 : 1;
        const sx = playerScreenX + side * wheelOffset + (Math.random() - 0.5) * 14;
        const vx = -dDir * (140 + Math.random() * 140) + (Math.random() - 0.5) * 60;
        const vy = -35 - Math.random() * 95;
        const col = Math.random() > 0.45 ? '#FFB703' : '#00F5FF';
        spawnSpark(sx, tireY, vx, vy, col, 0.2 + Math.random() * 0.18);
      }
    }

    if (collisionFlash > 0.3) {
      for (let i = 0; i < 6; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 120 + Math.random() * 200;
        spawnSpark(
          playerScreenX + (Math.random() - 0.5) * playerWidth * 0.6,
          playerScreenY - playerWidth * 0.18,
          Math.cos(ang) * spd,
          Math.sin(ang) * spd - 60,
          i % 2 === 0 ? '#FFE066' : '#FF4D6D',
          0.26 + Math.random() * 0.2
        );
      }
    }

    // Actualizar partículas de humo
    for (let i = smoke.length - 1; i >= 0; i--) {
      const p = smoke[i];
      p.age += step;
      if (p.age >= p.life) {
        smoke.splice(i, 1);
      } else {
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.vx *= 0.94;
      }
    }

    // Actualizar chispas
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.age += step;
      if (p.age >= p.life) {
        sparks.splice(i, 1);
      } else {
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.vy += 380 * step; // gravedad
      }
    }
  }

  function draw(ctx, width, height, state = {}) {
    const {
      speedRatio = 0,
      nitroActive = false,
      empPulse = 0,
      slipstream = false,
      playerScreenX = width * 0.5,
      playerScreenY = height * 0.84,
      playerWidth = 180,
      time = internalTime,
    } = state;

    ctx.save();

    // 1) Estelas aerodinámicas de rebufo (Slipstream)
    if (slipstream) {
      ctx.strokeStyle = 'rgba(180, 245, 255, 0.42)';
      ctx.lineWidth = 2;
      for (let s = -1; s <= 1; s += 2) {
        const phase = (time * 4.2 + (s > 0 ? 0.5 : 0)) % 1;
        const startY = height * 0.54 + phase * (playerScreenY - height * 0.66);
        const startX = playerScreenX + s * (playerWidth * 0.18 + phase * playerWidth * 0.34);
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(startX + s * 14, startY + 34);
        ctx.stroke();
      }
    }

    // 2) Humo estilizado de drift (esferas multicapa suaves, estilo Art of Rally / Horizon Chase)
    for (let i = 0; i < smoke.length; i++) {
      const p = smoke[i];
      const t = p.age / p.life;
      const alpha = (1 - t) * (1 - t) * 0.52;
      const radius = p.r + (p.maxR - p.r) * t;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3) Chispas luminosas
    ctx.lineCap = 'round';
    for (let i = 0; i < sparks.length; i++) {
      const p = sparks[i];
      const t = p.age / p.life;
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.2 * (1 - t * 0.5);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 4) Speed lines radiales periféricas cuando speedRatio > 0.78 o nitroActive
    if (speedRatio > 0.78 || nitroActive) {
      const intensity = nitroActive
        ? 1.0
        : clamp((speedRatio - 0.78) / 0.25, 0, 0.85);
      const cx = width * 0.5;
      const cy = height * 0.48;
      const maxR = Math.hypot(width * 0.55, height * 0.55);

      for (let i = 0; i < SPEED_LINE_SEEDS.length; i++) {
        const sl = SPEED_LINE_SEEDS[i];
        const prog = (time * sl.speed * (nitroActive ? 1.6 : 1.0) + sl.offset) % 1;
        const rStart = maxR * (0.56 + prog * 0.36);
        const rEnd = rStart + maxR * sl.len * (nitroActive ? 1.35 : 0.9);

        ctx.strokeStyle = nitroActive && i % 3 === 0
          ? `rgba(255, 42, 133, ${(0.48 * intensity).toFixed(3)})`
          : `rgba(0, 245, 255, ${(0.38 * intensity).toFixed(3)})`;
        ctx.lineWidth = nitroActive ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.moveTo(cx + sl.cos * rStart, cy + sl.sin * rStart);
        ctx.lineTo(cx + sl.cos * rEnd, cy + sl.sin * rEnd);
        ctx.stroke();
      }
    }

    // 5) Destello sutil de Nitro activo / impulso inicial
    if (nitroActive || nitroSurge > 0.02) {
      const edgeAlpha = (nitroActive ? 0.14 : 0) + nitroSurge * 0.22;
      const nGrad = ctx.createRadialGradient(
        width * 0.5, height * 0.5, Math.min(width, height) * 0.32,
        width * 0.5, height * 0.5, Math.max(width, height) * 0.72
      );
      nGrad.addColorStop(0, 'rgba(0,0,0,0)');
      nGrad.addColorStop(1, `rgba(0, 245, 255, ${edgeAlpha.toFixed(3)})`);
      ctx.fillStyle = nGrad;
      ctx.fillRect(0, 0, width, height);
    }

    // 6) Destello electromagnético EMP (Persecución Vía Cero)
    if (empPulse > 0.02) {
      const eAlpha = clamp(empPulse, 0, 1) * 0.34;
      const eGrad = ctx.createRadialGradient(
        width * 0.5, height * 0.5, Math.min(width, height) * 0.25,
        width * 0.5, height * 0.5, Math.max(width, height) * 0.7
      );
      eGrad.addColorStop(0, 'rgba(0, 194, 255, 0)');
      eGrad.addColorStop(0.7, `rgba(0, 194, 255, ${(eAlpha * 0.65).toFixed(3)})`);
      eGrad.addColorStop(1, `rgba(255, 30, 86, ${eAlpha.toFixed(3)})`);
      ctx.fillStyle = eGrad;
      ctx.fillRect(0, 0, width, height);
    }

    // 7) Flash cálido breve por colisión
    if (localColFlash > 0.02) {
      ctx.fillStyle = `rgba(255, 190, 90, ${(localColFlash * 0.16).toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    }

    // 8) Viñeta nocturna cinematográfica sutil
    const vig = ctx.createRadialGradient(
      width * 0.5, height * 0.5, Math.min(width, height) * 0.42,
      width * 0.5, height * 0.5, Math.max(width, height) * 0.78
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(4, 6, 18, 0.48)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    ctx.restore();
  }

  return { reset, update, draw };
}

// -----------------------------------------------------------------------------
// 7. SHOWROOM DE GARAJE NOCTURNO (MAESTRANZA PACÍFICO)
// -----------------------------------------------------------------------------

/**
 * Renderiza el showroom nocturno del garaje en un <canvas> dedicado
 * (piso reflectante con cuadrícula neón, foco cenital y auto respirando suavemente).
 */
export function drawCarPreview(canvas, carId = 'toro', bodyColor, neonColor, time = 0) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  if (w <= 0 || h <= 0) return;

  const defaults = PALETTE.CARS[carId] || PALETTE.CARS.toro;
  const paint = PALETTE.resolvePaint(bodyColor || defaults.body);
  const neon = PALETTE.resolveNeon(neonColor !== undefined ? neonColor : defaults.neon);
  const accent = neon || '#00F5FF';
  const floorY = Math.floor(h * 0.58);

  ctx.save();

  // 1) Fondo de taller nocturno (Maestranza Pacífico)
  const bg = ctx.createLinearGradient(0, 0, 0, floorY);
  bg.addColorStop(0, '#070A18');
  bg.addColorStop(0.65, '#121833');
  bg.addColorStop(1, '#1E1A3B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, floorY);

  // Ventanales industriales del taller con luces lejanas de Valparaíso
  ctx.fillStyle = 'rgba(255, 183, 3, 0.08)';
  ctx.fillRect(w * 0.08, h * 0.14, w * 0.24, h * 0.28);
  ctx.fillRect(w * 0.68, h * 0.14, w * 0.24, h * 0.28);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(w * 0.08, h * 0.14, w * 0.24, h * 0.28);
  ctx.strokeRect(w * 0.68, h * 0.14, w * 0.24, h * 0.28);

  // 2) Reflector cenital + cono de luz volumétrica
  const beam = ctx.createLinearGradient(w * 0.5, 0, w * 0.5, h * 0.88);
  beam.addColorStop(0, hexRgba(accent, 0.26));
  beam.addColorStop(0.6, hexRgba(accent, 0.08));
  beam.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(w * 0.36, 0);
  ctx.lineTo(w * 0.64, 0);
  ctx.lineTo(w * 0.84, h * 0.92);
  ctx.lineTo(w * 0.16, h * 0.92);
  ctx.closePath();
  ctx.fill();

  // Barra LED de techo
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(w * 0.37, 4, w * 0.26, 4);

  // 3) Piso reflectante oscuro con cuadrícula neón en perspectiva
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
  floorGrad.addColorStop(0, '#0D1326');
  floorGrad.addColorStop(0.5, '#090D1C');
  floorGrad.addColorStop(1, '#050712');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, w, h - floorY);

  // Línea de horizonte del piso
  ctx.strokeStyle = hexRgba(accent, 0.55);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(w, floorY);
  ctx.stroke();

  // Líneas horizontales de perspectiva
  ctx.strokeStyle = hexRgba(accent, 0.18);
  ctx.lineWidth = 1;
  for (let i = 1; i <= 6; i++) {
    const t = (i / 6) * (i / 6);
    const gy = floorY + t * (h - floorY);
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  // Líneas radiales de perspectiva
  const vpX = w * 0.5;
  const vpY = floorY - h * 0.12;
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath();
    ctx.moveTo(vpX + i * w * 0.08, floorY);
    ctx.lineTo(vpX + i * w * 0.28, h);
    ctx.stroke();
  }

  // 4) Reflejo sutil del auto y neón sobre el piso pulido
  const carScale = Math.min(w * 0.54, h * 0.92);
  const carX = w * 0.5;
  const carY = h * 0.8;
  const pulse = 0.85 + 0.15 * Math.sin(time * 2.8);

  if (neon) {
    const refGrad = ctx.createRadialGradient(carX, carY + 6, carScale * 0.06, carX, carY + 6, carScale * 0.65);
    refGrad.addColorStop(0, hexRgba(neon, 0.42 * pulse));
    refGrad.addColorStop(0.6, hexRgba(neon, 0.14 * pulse));
    refGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = refGrad;
    ctx.beginPath();
    ctx.ellipse(carX, carY + 8, carScale * 0.68, carScale * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5) Auto en vivo con suave giro 3/4 de exhibición
  const showcaseSteer = Math.sin(time * 0.85) * 0.32;
  drawCar(ctx, carX, carY, carScale, {
    carId,
    bodyColor: paint,
    neonColor: neon,
    steer: showcaseSteer,
    driftAngle: showcaseSteer * 0.35,
    braking: Math.sin(time * 1.4) > 0.72,
    nitro: false,
    wheelSpin: time * 0.8,
    isPlayer: false,
  });

  // 6) Partículas flotantes de polvo de taller iluminadas
  ctx.fillStyle = hexRgba(accent, 0.35);
  for (let i = 0; i < 12; i++) {
    const px = ((i * 97 + time * 12 * ((i % 3) + 1)) % w);
    const py = h * 0.12 + ((i * 53 + Math.sin(time + i) * 14) % (h * 0.65));
    ctx.fillRect(px, py, 2, 2);
  }

  ctx.restore();
}
