/**
 * Cerro Veloz: Ruta Nocturna — Rivales IA (5 Capitanes) + Interceptor Autónomo Aegis-04
 * Rubber-banding justo, evitación suave entre IA, ranking exacto y máquina de estados Vía Cero.
 */

import { RIVALS_LORE, INTERCEPTOR_LORE } from './lore.js';
import { PHYSICS_CONSTANTS, wrappedDeltaZ } from './physics.js';
import { wrapZ, wrapSegIndex } from './track.js';

const TORO_STOCK_SPEED = 9400; // 235 km/h referencia del GDD
const LANES = [-0.6, 0.0, 0.6];

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

/**
 * Crea los 5 Capitanes de Ruta escalonados cada 18 segmentos por delante del jugador.
 */
export function createRivals(playerCarStats, track) {
  const segLen = track.segmentLength;
  const playerUpgradeFactor = playerCarStats ? playerCarStats.upgradeFactor || 0 : 0;

  // RIVALS_LORE viene ordenado de pos 1 (Faro Negro) a pos 5 (Chispa)
  return RIVALS_LORE.map((lore, idx) => {
    // gridPos 5 -> seg 20, 4 -> seg 38, 3 -> seg 56, 2 -> seg 74, 1 -> seg 92
    const slotsAhead = 5 - idx;
    const startSeg = 2 + slotsAhead * 18;
    const startZ = startSeg * segLen;
    // Solo los 2 primeros rivales escalan +35% del incremento del garaje del jugador
    const upgradeAdjust = idx < 2 ? 1 + playerUpgradeFactor * 0.35 : 1.0;
    const baseSpeed = TORO_STOCK_SPEED * lore.speedFactor * upgradeAdjust;

    return {
      id: lore.id,
      nickname: lore.nickname,
      fullName: lore.fullName,
      carModel: lore.carModel,
      baseColor: lore.baseColor,
      neonColor: lore.neonColor,
      cornerSkill: lore.cornerSkill,
      usesSprintNitro: lore.usesSprintNitro,
      radioLines: lore.radioLines,

      baseSpeed,
      speed: 0,
      x: lore.preferredLane,
      targetLane: lore.preferredLane,
      laneDecisionTimer: 0.5 + idx * 0.35,
      steer: 0,
      z: startZ,
      lap: 1,
      totalProgress: startZ,
      wheelSpin: 0,
      nitro: false,
      braking: false,
      pushTimer: 0,
      finished: false,
      finishTime: null,
      overtakenRadioSent: false,
    };
  });
}

/**
 * Actualiza los 5 rivales IA con rubber-banding justo y evitación de carril sin teletransportes.
 */
export function updateRivals(rivals, player, track, dt, raceTime, totalLaps = 3) {
  const step = clamp(dt, 0, 0.05);
  if (step <= 0) return;

  const segLen = track.segmentLength;
  const totalSegs = track.totalSegments;

  for (let i = 0; i < rivals.length; i++) {
    const rv = rivals[i];
    rv.z = wrapZ(rv.z, track.trackLength);
    const segIdx = wrapSegIndex(rv.z, segLen, totalSegs);
    const seg = track.segments[segIdx];

    if (rv.pushTimer > 0) {
      rv.pushTimer = Math.max(0, rv.pushTimer - step);
    }

    // 1) Velocidad objetivo según curva + rubber-banding justo del GDD
    const curvePenalty = 1 - Math.min(0.18, Math.abs(seg.curve) * (0.032 * (1.2 - rv.cornerSkill)));
    let targetSpeed = rv.baseSpeed * curvePenalty;

    const progressDiffSegs = (rv.totalProgress - player.totalProgress) / segLen;
    if (progressDiffSegs < -120) {
      // Muy detrás (fuera de cámara): hasta +9% suave
      const boost = Math.min(0.09, ((-progressDiffSegs - 120) / 140) * 0.09);
      targetSpeed *= 1 + boost;
    } else if (progressDiffSegs > 90) {
      // Muy delante del jugador: hasta -7% suave, nunca bajo 0.85x base
      const slow = Math.min(0.07, ((progressDiffSegs - 90) / 120) * 0.07);
      targetSpeed = Math.max(rv.baseSpeed * 0.85, targetSpeed * (1 - slow));
    }

    // Faro Negro usa nitro corto en la recta del Sector 5
    rv.nitro = rv.usesSprintNitro && seg.sectorId === 5 && segIdx >= 1910 && segIdx <= 2045;
    if (rv.nitro) {
      targetSpeed *= 1.1;
    }
    if (rv.pushTimer > 0) {
      targetSpeed *= 1.08;
    }

    // Aceleración/frenado suave
    const accelRate = targetSpeed > rv.speed ? 2600 : 3200;
    rv.braking = targetSpeed < rv.speed - 450;
    if (rv.speed < targetSpeed) {
      rv.speed = Math.min(targetSpeed, rv.speed + accelRate * step);
    } else {
      rv.speed = Math.max(targetSpeed, rv.speed - accelRate * step);
    }

    // 2) Evitación suave entre IA y frente al jugador
    rv.laneDecisionTimer -= step;
    if (rv.laneDecisionTimer <= 0) {
      rv.laneDecisionTimer = 0.45 + Math.random() * 0.45;
      let blocked = false;
      for (let j = 0; j < rivals.length; j++) {
        if (i === j) continue;
        const other = rivals[j];
        const dz = wrappedDeltaZ(other.z, rv.z, track.trackLength);
        if (dz > 0 && dz < 25 * segLen && Math.abs(other.x - rv.x) < 0.34) {
          blocked = true;
          break;
        }
      }
      if (!blocked) {
        const dzPlayer = wrappedDeltaZ(player.z, rv.z, track.trackLength);
        if (dzPlayer > 0 && dzPlayer < 20 * segLen && Math.abs(player.x - rv.x) < 0.34) {
          blocked = true;
        }
      }

      if (blocked) {
        // Escoger el carril libre más cercano
        const candidates = LANES.filter((ln) => Math.abs(ln - rv.targetLane) > 0.2);
        rv.targetLane = candidates[Math.floor(Math.random() * candidates.length)] ?? 0;
      } else if (Math.abs(seg.curve) >= 3.2) {
        // Ceñirse suavemente al ápice de curvas cerradas
        rv.targetLane = seg.curve > 0 ? 0.45 : -0.45;
      }
    }

    const maxLane = seg.isTunnel ? 0.72 : 0.78;
    const clampedTarget = clamp(rv.targetLane, -maxLane, maxLane);
    const laneDiff = clampedTarget - rv.x;
    const maxStepX = 0.7 * step;
    const moveX = clamp(laneDiff, -maxStepX, maxStepX);
    rv.x = clamp(rv.x + moveX, -maxLane, maxLane);
    rv.steer = clamp(moveX / Math.max(0.001, maxStepX) * 0.6 + seg.curve * 0.08, -1, 1);

    // 3) Avance longitudinal
    rv.z += rv.speed * step;
    rv.wheelSpin += (rv.speed / 1200) * step;
    while (rv.z >= track.trackLength) {
      rv.z -= track.trackLength;
      rv.lap += 1;
      if (!rv.finished && rv.lap > totalLaps) {
        rv.finished = true;
        rv.finishTime = raceTime;
      }
    }
    rv.totalProgress = (rv.lap - 1) * track.trackLength + rv.z;
  }
}

/**
 * Calcula la posición exacta del jugador (1..6) y la tabla ordenada.
 */
export function computeStandings(player, rivals) {
  let rank = 1;
  for (let i = 0; i < rivals.length; i++) {
    if (rivals[i].totalProgress > player.totalProgress) {
      rank += 1;
    }
  }
  return rank;
}

/**
 * Crea el estado del Interceptor Autónomo Aegis-04 (Modo Persecución Vía Cero).
 */
export function createInterceptor() {
  return {
    id: INTERCEPTOR_LORE.id,
    nickname: INTERCEPTOR_LORE.nickname,
    carModel: 'interceptor',
    isInterceptor: true,
    active: false,
    spawned: false,
    state: 'INACTIVE', // INACTIVE | ACECHO | ENCIERRO | PULSO_EMP | COOLDOWN

    x: 0.4,
    z: 0,
    lap: 1,
    totalProgress: 0,
    speed: 0,
    steer: 0,
    wheelSpin: 0,
    pushTimer: 0,

    containment: 0, // 0..100%
    empStateTimer: 0, // 1.4 s durante PULSO_EMP antes de pasar a COOLDOWN
    cooldownTimer: 0,
    evasionCooldown: 0,
    empHits: 0,
    empPulseVisual: 0,
    warnSfxCooldown: 0,
    wasContainmentHigh: false,
  };
}

/**
 * Máquina de estados determinista para Aegis-04:
 * ACECHO -> ENCIERRO -> PULSO_EMP -> COOLDOWN
 */
export function updateInterceptor(interceptor, player, track, dt) {
  const step = clamp(dt, 0, 0.05);
  const events = {
    spawned: false,
    empTriggered: false,
    evasion: false,
    empWarnTick: false,
  };
  if (step <= 0) return events;

  const segLen = track.segmentLength;
  const spawnThreshold = 380 * segLen; // Sector 2 de la Vuelta 1

  if (interceptor.empPulseVisual > 0) {
    interceptor.empPulseVisual = Math.max(0, interceptor.empPulseVisual - step * 1.2);
  }
  if (interceptor.evasionCooldown > 0) {
    interceptor.evasionCooldown = Math.max(0, interceptor.evasionCooldown - step);
  }
  if (interceptor.warnSfxCooldown > 0) {
    interceptor.warnSfxCooldown = Math.max(0, interceptor.warnSfxCooldown - step);
  }
  if (interceptor.pushTimer > 0) {
    interceptor.pushTimer = Math.max(0, interceptor.pushTimer - step);
  }

  // Activación al entrar a Sector 2 de Vuelta 1
  if (!interceptor.spawned) {
    if (player.totalProgress >= spawnThreshold) {
      interceptor.spawned = true;
      interceptor.active = true;
      interceptor.state = 'ACECHO';
      const spawnZ = (player.z - 1600 + track.trackLength) % track.trackLength;
      interceptor.z = spawnZ;
      interceptor.lap = player.lap;
      interceptor.totalProgress = Math.max(0, player.totalProgress - 1600);
      interceptor.speed = Math.max(player.speed * 1.05, Math.min(4800, player.speed + 2400));
      interceptor.x = player.x > 0 ? -0.45 : 0.45;
      events.spawned = true;
    }
    return events;
  }

  // Distancia con signo: positiva si Aegis está delante del jugador, negativa si está detrás
  interceptor.z = wrapZ(interceptor.z, track.trackLength);
  const dz = wrappedDeltaZ(interceptor.z, player.z, track.trackLength);
  const absDz = Math.abs(dz);
  const absDx = Math.abs(player.x - interceptor.x);
  const playerKmh = player.speed / PHYSICS_CONSTANTS.KMH_SCALE;
  const segIdx = wrapSegIndex(interceptor.z, segLen, track.totalSegments);
  const seg = track.segments[segIdx];
  const maxLane = seg.isTunnel ? 0.72 : 0.85;

  // Evitar que Aegis se quede a media vuelta de distancia si el jugador vuela en Nitro
  if (dz < -14000) {
    interceptor.z = wrapZ(player.z - 2800, track.trackLength);
    interceptor.lap = player.lap;
  } else if (dz > 12000) {
    interceptor.z = wrapZ(player.z + 2400, track.trackLength);
    interceptor.lap = player.lap;
  }

  let targetSpeed = player.speed;
  let targetX = player.x;

  if (interceptor.state === 'PULSO_EMP') {
    // Estado explícito PULSO_EMP (1.4 s) acompañando la restricción antes de entrar en COOLDOWN
    interceptor.empStateTimer -= step;
    interceptor.containment = 0;
    interceptor.empPulseVisual = Math.max(
      interceptor.empPulseVisual,
      clamp(interceptor.empStateTimer / 1.4, 0.15, 1.0)
    );
    targetSpeed = Math.max(0, player.speed * 0.95);
    targetX = clamp(player.x + (player.x > 0 ? -0.42 : 0.42), -maxLane, maxLane);
    if (interceptor.empStateTimer <= 0) {
      interceptor.state = 'COOLDOWN';
      interceptor.cooldownTimer = 6.0;
    }
  } else if (interceptor.state === 'COOLDOWN') {
    interceptor.cooldownTimer -= step;
    targetSpeed = Math.max(0, player.speed * 0.78);
    targetX = player.x > 0 ? -0.55 : 0.55;
    interceptor.containment = Math.max(0, interceptor.containment - 45 * step);
    if (interceptor.cooldownTimer <= 0) {
      interceptor.state = 'ACECHO';
    }
  } else if (interceptor.state === 'ACECHO') {
    // Acelera para alcanzar desde atrás frenando suavemente al acercarse; si quedó delante de un jugador detenido, retrocede tácticamente al rango
    if (dz > 350) {
      targetSpeed = player.speed < 1200 ? -Math.min(1800, (dz - 180) * 2.5) : Math.max(0, player.speed * 0.6);
    } else {
      const catchupCap = player.speed + clamp(absDz * 2.2, 600, 3200);
      targetSpeed = Math.min(catchupCap, Math.max(2400, player.speed * 1.12 + 1200));
    }
    targetX = clamp(player.x + (player.x > 0 ? -0.38 : 0.38), -maxLane, maxLane);
    interceptor.containment = Math.max(0, interceptor.containment - 32 * step);

    if (absDz <= 600) {
      interceptor.state = 'ENCIERRO';
    }
  } else if (interceptor.state === 'ENCIERRO') {
    // Control proporcional de velocidad sin piso artificial de 130 km/h: iguala al jugador incluso a 0–145 km/h
    const desiredLead = 180;
    const minSpeed = player.speed < 1200 && dz > desiredLead + 80 ? -1200 : Math.max(0, player.speed * 0.5);
    targetSpeed = clamp(
      player.speed + (desiredLead - dz) * 3.2,
      minSpeed,
      Math.max(5800, player.speed * 1.18)
    );
    const flankOffset = player.x > 0 ? -0.3 : 0.3;
    targetX = clamp(player.x + flankOffset, -maxLane, maxLane);

    const inField = absDz <= 620 && absDx <= 0.48;
    const isRubbing = absDz <= 240 && absDx <= 0.36;

    if (inField && !player.nitroActive && (playerKmh < 148 || isRubbing)) {
      interceptor.containment = Math.min(100, interceptor.containment + 26 * step);
      if (interceptor.containment >= 35) interceptor.wasContainmentHigh = true;
      if (interceptor.containment >= 55 && interceptor.warnSfxCooldown <= 0) {
        interceptor.warnSfxCooldown = 0.65;
        events.empWarnTick = true;
      }
    } else if (player.nitroActive || playerKmh > 175 || absDz > 650 || absDx > 0.55) {
      interceptor.containment = Math.max(0, interceptor.containment - 38 * step);
    } else {
      interceptor.containment = Math.min(100, interceptor.containment + 11 * step);
      if (interceptor.containment >= 35) interceptor.wasContainmentHigh = true;
    }

    // Evasión exitosa al romper el encierro con Nitro o Drift limpio
    if (
      (player.nitroActive && dz < -550) ||
      (dz < -2400) ||
      (interceptor.wasContainmentHigh && interceptor.containment <= 0 && (player.nitroActive || player.isDrifting))
    ) {
      interceptor.wasContainmentHigh = false;
      interceptor.state = 'COOLDOWN';
      interceptor.cooldownTimer = 6.0;
      if (interceptor.evasionCooldown <= 0) {
        interceptor.evasionCooldown = 10.0;
        player.nitro = Math.min(100, player.nitro + 20);
        events.evasion = true;
      }
    } else if (interceptor.containment >= 100) {
      // Disparo de Pulso EMP no letal -> estado explícito PULSO_EMP (1.4 s) -> luego COOLDOWN (6.0 s)
      interceptor.state = 'PULSO_EMP';
      interceptor.empStateTimer = 1.4;
      interceptor.containment = 0;
      interceptor.wasContainmentHigh = false;
      interceptor.empHits += 1;
      interceptor.empPulseVisual = 1.0;

      player.empTimer = 1.4;
      player.empFlash = 1.0;
      player.nitro = Math.max(0, player.nitro - 25);
      player.nitroActive = false;
      player.shakeTimer = 0.45;
      player.shakeIntensity = 4.5;
      events.empTriggered = true;
    } else if (absDz > 950) {
      interceptor.state = 'ACECHO';
    }
  }

  // Integración suave de velocidad y posición de Aegis-04 (frenado firme para acompañar paradas bruscas)
  const accel = targetSpeed > interceptor.speed ? 5200 : 9500;
  if (interceptor.speed < targetSpeed) {
    interceptor.speed = Math.min(targetSpeed, interceptor.speed + accel * step);
  } else {
    interceptor.speed = Math.max(targetSpeed, interceptor.speed - accel * step);
  }

  const dxMove = clamp(targetX - interceptor.x, -1.25 * step, 1.25 * step);
  interceptor.x = clamp(interceptor.x + dxMove, -maxLane, maxLane);
  interceptor.steer = clamp(dxMove / Math.max(0.001, 1.25 * step) * 0.7, -1, 1);

  interceptor.z += interceptor.speed * step;
  interceptor.wheelSpin += (Math.abs(interceptor.speed) / 1200) * step;
  while (interceptor.z >= track.trackLength) {
    interceptor.z -= track.trackLength;
    interceptor.lap += 1;
  }
  while (interceptor.z < 0) {
    interceptor.z += track.trackLength;
    interceptor.lap = Math.max(1, interceptor.lap - 1);
  }
  interceptor.totalProgress = (interceptor.lap - 1) * track.trackLength + interceptor.z;

  return events;
}
