/**
 * Cerro Veloz: Ruta Nocturna — Generador del Circuito "Valparaíso Nocturno"
 * 2.100 segmentos exactos distribuidos en los 5 sectores del GDD.
 * Elevación cerrada y continua y(0) === 0 y y(2100) === 0 (cero saltos al cruzar Meta).
 */

export const TRACK_CONSTANTS = {
  SEGMENT_LENGTH: 200,
  ROAD_WIDTH: 2000,
  LANES: 3,
  RUMBLE_LENGTH: 3,
  TOTAL_SEGMENTS: 2100,
  OPEN_WALL_CLAMP: 1.55,
  TUNNEL_WALL_CLAMP: 1.18,
};

export const SECTORS = [
  { id: 1, name: 'Costanera Errázuriz', short: 'S1 · COSTANERA', start: 0, end: 379 },
  { id: 2, name: 'Subida Cerro Alegre', short: 'S2 · CERRO ALEGRE', start: 380, end: 859 },
  { id: 3, name: 'Túnel Ruta 68', short: 'S3 · TÚNEL RUTA 68', start: 860, end: 1239 },
  { id: 4, name: 'Mirador Playa Ancha', short: 'S4 · PLAYA ANCHA', start: 1240, end: 1759 },
  { id: 5, name: 'Recta del Muelle / Meta', short: 'S5 · RECTA META', start: 1760, end: 2099 },
];

// Factores de escala de props relativos al semi-ancho proyectado w1 de la pista
const PROP_SCALES = {
  lamp: 0.44,
  neon_arch: 0.98,
  house: 0.62,
  mural: 0.54,
  sign_68: 0.45,
  palm: 0.58,
  crane: 0.82,
  container: 0.56,
  chevron_left: 0.36,
  chevron_right: 0.36,
};

export function wrapZ(z, trackLength) {
  if (!Number.isFinite(z) || !Number.isFinite(trackLength) || trackLength <= 0) return 0;
  return ((z % trackLength) + trackLength) % trackLength;
}

export function wrapSegIndex(z, segLen, totalSegs) {
  if (!Number.isFinite(z) || !segLen || !totalSegs) return 0;
  const raw = Math.floor(z / segLen);
  return ((raw % totalSegs) + totalSegs) % totalSegs;
}

function easeInOut(a, b, t) {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return a + (b - a) * (0.5 - 0.5 * Math.cos(c * Math.PI));
}

function getSectorIdForIndex(idx) {
  for (let i = 0; i < SECTORS.length; i++) {
    if (idx >= SECTORS[i].start && idx <= SECTORS[i].end) {
      return SECTORS[i].id;
    }
  }
  return 1;
}

export function getSectorInfo(sectorId) {
  return SECTORS.find((s) => s.id === sectorId) || SECTORS[0];
}

/**
 * Construye el circuito cerrado Valparaíso Nocturno (2.100 segmentos exactos).
 */
export function buildValparaisoTrack() {
  const total = TRACK_CONSTANTS.TOTAL_SEGMENTS;
  const segLen = TRACK_CONSTANTS.SEGMENT_LENGTH;
  const segments = new Array(total);

  // 1) Inicializar segmentos base con metadatos de sector y túnel
  for (let i = 0; i < total; i++) {
    const sectorId = getSectorIdForIndex(i);
    const isTunnel = sectorId === 3;
    segments[i] = {
      index: i,
      sectorId,
      isTunnel,
      isStartLine: i >= 0 && i <= 2,
      wallClamp: isTunnel ? TRACK_CONSTANTS.TUNNEL_WALL_CLAMP : TRACK_CONSTANTS.OPEN_WALL_CLAMP,
      curve: 0,
      slope: 0,
      p1: { z: i * segLen, y: 0, screenX: 0, screenY: 0, screenW: 0, scale: 0 },
      p2: { z: (i + 1) * segLen, y: 0, screenX: 0, screenY: 0, screenW: 0, scale: 0 },
      clip: 0,
      props: [],
    };
  }

  // 2) Perfil exacto de curvas según tabla maestra del GDD (suma exacta = 2.100 seg)
  // Cada bloque suaviza la entrada y salida para que el giro se sienta fluido.
  const curveBlocks = [
    // S1: Costanera Errázuriz (380 seg)
    { len: 160, curve: 0 },
    { len: 90, curve: 1.6 },
    { len: 80, curve: -1.4 },
    { len: 50, curve: 0 },
    // S2: Subida Cerro Alegre (480 seg)
    { len: 110, curve: 3.8 },
    { len: 115, curve: -4.2 },
    { len: 45, curve: 0 },
    { len: 120, curve: 4.6 },
    { len: 90, curve: -3.4 },
    // S3: Túnel Ruta 68 (380 seg)
    { len: 80, curve: 0 },
    { len: 190, curve: 3.2 },
    { len: 60, curve: -1.5 },
    { len: 50, curve: 0 },
    // S4: Mirador Playa Ancha (520 seg)
    { len: 150, curve: -5.2 },
    { len: 50, curve: 0 },
    { len: 160, curve: 4.8 },
    { len: 95, curve: -2.6 },
    { len: 65, curve: 2.2 },
    // S5: Recta del Muelle / Meta (340 seg)
    { len: 70, curve: -1.8 },
    { len: 60, curve: 1.2 },
    { len: 210, curve: 0 },
  ];

  let cursor = 0;
  const sharpCurveEntries = [];

  for (let b = 0; b < curveBlocks.length; b++) {
    const { len, curve } = curveBlocks[b];
    const startIdx = cursor;
    const ramp = Math.min(18, Math.floor(len * 0.22));
    for (let k = 0; k < len && cursor < total; k++, cursor++) {
      let factor = 1;
      if (ramp > 0 && k < ramp) {
        factor = easeInOut(0, 1, k / ramp);
      } else if (ramp > 0 && k >= len - ramp) {
        factor = easeInOut(1, 0, (k - (len - ramp)) / ramp);
      }
      segments[cursor].curve = curve * factor;
    }
    if (Math.abs(curve) >= 3.0) {
      sharpCurveEntries.push({ startIdx, curve });
    }
  }

  // 3) Perfil de elevación suave por sector con cierre exacto y(0) === 0 y y(2100) === 0
  const yNodes = new Float64Array(total + 1);
  for (let i = 0; i <= total; i++) {
    let y = 0;
    if (i < 380) {
      // S1 Costanera: plano costero (0 -> 0)
      y = 0;
    } else if (i < 860) {
      // S2 Subida Cerro Alegre: subida escalonada en 3 rampas suaves (0 -> +4200)
      const local = i - 380; // 0..480
      if (local < 150) {
        y = easeInOut(0, 1450, local / 150);
      } else if (local < 185) {
        y = 1450;
      } else if (local < 330) {
        y = easeInOut(1450, 2900, (local - 185) / 145);
      } else if (local < 360) {
        y = 2900;
      } else {
        y = easeInOut(2900, 4200, (local - 360) / 120);
      }
    } else if (i < 1240) {
      // S3 Túnel Ruta 68: ligero descenso (+4200 -> +3600)
      y = easeInOut(4200, 3600, (i - 860) / 380);
    } else if (i < 1760) {
      // S4 Mirador Playa Ancha: bajada panorámica veloz (+3600 -> +400)
      y = easeInOut(3600, 400, (i - 1240) / 520);
    } else {
      // S5 Recta del Muelle / Meta: nivelación suave a costa (+400 -> 0)
      const local = i - 1760; // 0..340
      if (local < 210) {
        y = easeInOut(400, 0, local / 210);
      } else {
        y = 0;
      }
    }
    yNodes[i] = y;
  }
  // Garantizar cierre matemático exacto
  yNodes[0] = 0;
  yNodes[total] = 0;

  for (let i = 0; i < total; i++) {
    segments[i].p1.y = yNodes[i];
    segments[i].p2.y = yNodes[i + 1];
    segments[i].slope = yNodes[i + 1] - yNodes[i];
  }

  // 4) Colocación rica, equilibrada y libre de colisión (|offset| >= 1.75 fuera del túnel;
  //    balizas chevron permitidas sobre la pared interior ±1.14 dentro del Túnel Ruta 68)
  function addProp(idx, type, offset, sideOverride = null) {
    const wrapped = ((idx % total) + total) % total;
    const seg = segments[wrapped];
    if (!seg) return;
    const isChevron = type === 'chevron_left' || type === 'chevron_right';
    if (seg.isTunnel && type !== 'neon_arch' && !isChevron) return;
    const finalOffset = seg.isTunnel && isChevron ? Math.sign(offset || 1) * 1.14 : offset;
    const side = sideOverride !== null ? sideOverride : (finalOffset === 0 ? 0 : finalOffset < 0 ? -1 : 1);
    seg.props.push({
      type,
      offset: finalOffset,
      side,
      scaleFactor: PROP_SCALES[type] || 0.45,
    });
  }

  // Pórtico de Meta neón y decoración de salida
  addProp(2, 'neon_arch', 0, 0);
  addProp(2092, 'neon_arch', 0, 0);

  // S1: Costanera Errázuriz (0..379) — Faroles dobles, palmeras, grúas portuarias y contenedores
  for (let i = 14; i < 375; i += 24) {
    addProp(i, 'lamp', -1.85);
    addProp(i, 'lamp', 1.85);
  }
  for (let i = 26; i < 370; i += 36) {
    addProp(i, 'palm', 2.45);
    if (i % 72 === 26) {
      addProp(i + 8, 'crane', -3.05);
    } else {
      addProp(i + 8, 'container', -2.55);
    }
  }
  addProp(190, 'neon_arch', 0, 0);

  // S2: Subida Cerro Alegre (380..859) — Casas coloridas porteñas, murales y faroles
  for (let i = 388; i < 848; i += 18) {
    addProp(i, 'house', -2.45);
    addProp(i + 9, 'house', 2.45);
  }
  for (let i = 394; i < 846; i += 34) {
    addProp(i, 'lamp', i % 68 === 0 ? -1.85 : 1.85);
  }
  for (let i = 415; i < 840; i += 62) {
    addProp(i, 'mural', i % 124 === 43 ? -2.05 : 2.05);
  }

  // Transición a S3: Carteles Ruta 68 y arco de entrada del túnel
  addProp(846, 'sign_68', -2.05);
  addProp(846, 'sign_68', 2.05);
  addProp(857, 'neon_arch', 0, 0);

  // Salida de S3 hacia S4
  addProp(1243, 'neon_arch', 0, 0);
  addProp(1248, 'sign_68', 2.05);

  // S4: Mirador Playa Ancha (1240..1759) — Casas en el cerro izquierdo, faroles y murales
  for (let i = 1258; i < 1752; i += 24) {
    addProp(i, 'lamp', -1.85);
    addProp(i + 12, 'lamp', 1.85);
  }
  for (let i = 1265; i < 1745; i += 34) {
    addProp(i, 'house', -2.65);
    if (i % 68 === 5) {
      addProp(i + 14, 'mural', -2.15);
    }
  }
  for (let i = 1310; i < 1730; i += 95) {
    addProp(i, 'palm', 2.55);
  }

  // S5: Recta del Muelle / Meta (1760..2099) — Grúas, contenedores, focos y arcos sprint
  for (let i = 1768; i < 2088; i += 22) {
    addProp(i, 'lamp', -1.85);
    addProp(i, 'lamp', 1.85);
  }
  for (let i = 1780; i < 2070; i += 44) {
    addProp(i, 'container', -2.45);
    addProp(i + 20, 'container', 2.45);
  }
  for (let i = 1805; i < 2060; i += 78) {
    addProp(i, 'crane', 3.1);
    addProp(i + 38, 'crane', -3.1);
  }
  addProp(1880, 'sign_68', -2.05);
  addProp(1940, 'neon_arch', 0, 0);
  addProp(2020, 'neon_arch', 0, 0);

  // 5) Señalética diegética obligatoria: 3 balizas chevron neón antes de toda curva |curve| >= 3.0
  // Posicionadas en el borde exterior (curva derecha -> exterior es izquierda -1.82; curva izquierda -> +1.82)
  const chevronOffsets = [-25, -15, -5];
  for (let i = 0; i < sharpCurveEntries.length; i++) {
    const { startIdx, curve } = sharpCurveEntries[i];
    const propType = curve > 0 ? 'chevron_right' : 'chevron_left';
    const outerOffset = curve > 0 ? -1.82 : 1.82;
    for (let k = 0; k < chevronOffsets.length; k++) {
      addProp(startIdx + chevronOffsets[k], propType, outerOffset);
    }
  }

  return {
    segments,
    totalSegments: total,
    segmentLength: segLen,
    trackLength: total * segLen,
    sectors: SECTORS,
  };
}

/**
 * Calcula la alerta predictiva de curva para el HUD (~1.5 s de anticipación).
 */
export function getUpcomingCurveAlert(track, currentSegIdx, speed) {
  const segs = track.segments;
  const total = track.totalSegments;
  // ~1.5 s adelante en segmentos (entre 22 y 75 seg)
  const lookahead = Math.max(24, Math.min(76, Math.round((speed / track.segmentLength) * 1.45)));

  let maxAbs = 0;
  let peakCurve = 0;

  const baseIdx = ((Math.floor(currentSegIdx) % total) + total) % total;
  for (let step = 4; step <= lookahead; step += 2) {
    const idx = (baseIdx + step) % total;
    const c = segs[idx].curve;
    const absC = Math.abs(c);
    if (absC > maxAbs) {
      maxAbs = absC;
      peakCurve = c;
    }
  }

  if (maxAbs < 2.8) return null;
  return {
    dir: peakCurve > 0 ? 1 : -1,
    severity: maxAbs >= 4.0 ? 'sharp' : 'medium',
    curve: peakCurve,
  };
}
