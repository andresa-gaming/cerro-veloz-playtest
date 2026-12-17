/**
 * Cerro Veloz: Ruta Nocturna — Física Arcade, Drift, Nitro, Rebufo y Colisiones Anti-Atasco
 * Implementa con exactitud los parámetros de la Sección 2 del GDD.
 */

import { wrapZ, wrapSegIndex } from './track.js';

export const PHYSICS_CONSTANTS = {
  KMH_SCALE: 40,
  BASE_FOV: 100,
  NITRO_FOV: 114,
  CAMERA_HEIGHT: 1000,
  MIN_COLLISION_SPEED: 3600, // 90 km/h mínimo tras choque
  NITRO_START: 35,
  NITRO_MIN_ACTIVATE: 20,
  NITRO_ACCEL_MULT: 1.6,
  NITRO_CENTRIFUGAL_MULT: 1.12,
  SLIPSTREAM_MIN_DZ: 1800,
  SLIPSTREAM_MAX_DZ: 6400,
  SLIPSTREAM_MAX_DX: 0.24,
  SLIPSTREAM_HOLD_TIME: 0.35,
  SLIPSTREAM_CARRY_TIME: 0.6,
  DRIFT_EXIT_MIN_TIME: 1.2,
  DRIFT_EXIT_BOOST_TIME: 0.55,
  PERFECT_LAUNCH_TIME: 1.0,
};

function clamp(v, min, max) {
  if (!Number.isFinite(v)) return min;
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * clamp(t, 0, 1);
}

/**
 * Distancia longitudinal con signo (targetZ - baseZ) respetando cierre circular del circuito.
 */
export function wrappedDeltaZ(targetZ, baseZ, trackLength) {
  let dz = targetZ - baseZ;
  const half = trackLength * 0.5;
  if (dz > half) dz -= trackLength;
  else if (dz < -half) dz += trackLength;
  return dz;
}

/**
 * Crea el estado inicial del jugador al comienzo de una carrera.
 */
export function createPlayerState(carStats, segmentLength = 200) {
  return {
    carId: carStats.carId,
    paint: carStats.paint,
    neon: carStats.neon,
    stats: carStats,

    // Posición y movimiento
    x: 0,
    z: 2 * segmentLength, // Segmento 2 (parrilla 6.°)
    speed: 0,
    kmh: 0,
    speedRatio: 0,
    latVel: 0,
    wheelSpin: 0,

    // Progreso de carrera
    lap: 1,
    totalProgress: 2 * segmentLength,
    sectorId: 1,
    lapStartTime: 0,
    bestLapSec: Infinity,
    lapTimes: [],
    position: 6,

    // Drift
    isDrifting: false,
    driftDir: 0,
    driftAngle: 0, // Grados [-32..+32]
    driftHoldTime: 0,
    driftClean: true,
    driftReleaseTimer: 0,
    driftSessionPoints: 0,
    totalDriftPoints: 0,
    driftComboNotified: false,
    driftExitBoostTimer: 0,

    // Nitro
    nitro: PHYSICS_CONSTANTS.NITRO_START,
    nitroActive: false,
    nitroReadyAnnounced: true, // Inicia en 35 >= 20
    perfectLaunchTimer: 0,

    // Rebufo (Slipstream)
    slipstreamBuild: 0,
    slipstreamCarry: 0,
    slipstreamActive: false,

    // Estado de superficie, colisiones, EMP y cámara
    offroad: false,
    braking: false,
    steerVisual: 0,
    fov: PHYSICS_CONSTANTS.BASE_FOV,
    cameraTilt: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    collisionFlash: 0,
    wallCooldown: 0,
    carCooldown: 0,
    empTimer: 0,
    empFlash: 0,

    // Transmisión simulada (6 marchas)
    gear: 1,
    rpmRatio: 0.15,
  };
}

/**
 * Aplica el bono de Salida Perfecta cuando el jugador acelera justo antes del ¡YA!
 */
export function applyPerfectLaunch(player) {
  player.nitro = Math.min(100, player.nitro + 15);
  player.perfectLaunchTimer = PHYSICS_CONSTANTS.PERFECT_LAUNCH_TIME;
  player.speed = Math.max(player.speed, player.stats.maxSpeed * 0.24);
}

/**
 * Simula 1 paso de física del jugador y devuelve eventos relevantes para audio/HUD/radio.
 */
export function stepPlayerPhysics(player, input, track, rivals, interceptor, dt) {
  const step = clamp(dt, 0, 0.05);
  const events = {
    collision: false,
    nitroStarted: false,
    nitroReady: false,
    driftMiniBoost: false,
    driftCombo: false,
    lapCompleted: false,
    sectorChanged: false,
    newSectorId: player.sectorId,
  };

  if (step <= 0) return events;

  const st = player.stats;
  player.z = wrapZ(player.z, track.trackLength);
  const segIdx = wrapSegIndex(player.z, track.segmentLength, track.totalSegments);
  const seg = track.segments[segIdx];
  const wallClamp = seg.wallClamp || 1.55;

  // Decrementar temporizadores
  if (player.wallCooldown > 0) player.wallCooldown = Math.max(0, player.wallCooldown - step);
  if (player.carCooldown > 0) player.carCooldown = Math.max(0, player.carCooldown - step);
  if (player.driftExitBoostTimer > 0) player.driftExitBoostTimer = Math.max(0, player.driftExitBoostTimer - step);
  if (player.perfectLaunchTimer > 0) player.perfectLaunchTimer = Math.max(0, player.perfectLaunchTimer - step);
  if (player.empTimer > 0) player.empTimer = Math.max(0, player.empTimer - step);
  if (player.empFlash > 0) player.empFlash = Math.max(0, player.empFlash - step * 1.4);
  if (player.collisionFlash > 0) player.collisionFlash = Math.max(0, player.collisionFlash - step * 3.8);
  if (player.shakeTimer > 0) player.shakeTimer = Math.max(0, player.shakeTimer - step);

  // 1) Evaluación de Rebufo (Slipstream) detrás de rivales
  let behindRival = false;
  if (rivals && rivals.length > 0 && player.speed > st.maxSpeed * 0.45) {
    for (let i = 0; i < rivals.length; i++) {
      const rv = rivals[i];
      const dz = wrappedDeltaZ(rv.z, player.z, track.trackLength);
      if (
        dz >= PHYSICS_CONSTANTS.SLIPSTREAM_MIN_DZ &&
        dz <= PHYSICS_CONSTANTS.SLIPSTREAM_MAX_DZ &&
        Math.abs(player.x - rv.x) <= PHYSICS_CONSTANTS.SLIPSTREAM_MAX_DX
      ) {
        behindRival = true;
        break;
      }
    }
  }

  if (behindRival) {
    player.slipstreamBuild += step;
    if (player.slipstreamBuild >= PHYSICS_CONSTANTS.SLIPSTREAM_HOLD_TIME) {
      player.slipstreamActive = true;
      player.slipstreamCarry = PHYSICS_CONSTANTS.SLIPSTREAM_CARRY_TIME;
    }
  } else {
    player.slipstreamBuild = Math.max(0, player.slipstreamBuild - step * 2.0);
    if (player.slipstreamCarry > 0) {
      player.slipstreamCarry = Math.max(0, player.slipstreamCarry - step);
      player.slipstreamActive = true;
    } else {
      player.slipstreamActive = false;
    }
  }

  // 2) Activación y consumo de Nitro (bloqueado/cancelado mientras frena o sufre EMP)
  const wasNitro = player.nitroActive;
  const prevNitro = player.nitro;
  const isBrakingInput = clamp(input.brake, 0, 1) > 0.15;

  if (player.empTimer > 0 || isBrakingInput) {
    player.nitroActive = false;
  } else if (input.nitro) {
    if (player.nitroActive && player.nitro > 0) {
      player.nitroActive = true;
    } else if (!player.nitroActive && player.nitro >= PHYSICS_CONSTANTS.NITRO_MIN_ACTIVATE) {
      player.nitroActive = true;
      events.nitroStarted = true;
      player.shakeTimer = Math.max(player.shakeTimer, 0.25);
      player.shakeIntensity = Math.max(player.shakeIntensity, 2.2);
    }
  } else {
    player.nitroActive = false;
  }

  if (player.nitroActive) {
    player.nitro = Math.max(0, player.nitro - st.nitroBurnRate * step);
    if (player.nitro <= 0) {
      player.nitroActive = false;
    }
  } else if (wasNitro && player.nitro < PHYSICS_CONSTANTS.NITRO_MIN_ACTIVATE) {
    player.nitroReadyAnnounced = false;
  }

  // 3) Máquina de estados de Drift
  const steerInput = clamp(input.steer, -1, 1);
  const absSteer = Math.abs(steerInput);
  const baseMax = st.maxSpeed;

  if (!player.isDrifting) {
    if (input.drift && absSteer >= 0.2 && player.speed >= 0.45 * baseMax) {
      player.isDrifting = true;
      player.driftDir = steerInput > 0 ? 1 : -1;
      player.driftHoldTime = 0;
      player.driftClean = true;
      player.driftSessionPoints = 0;
      player.driftComboNotified = false;
      player.driftReleaseTimer = 0;
    }
  } else {
    // Mantener drift mientras botón sigue presionado y velocidad >= 35%
    if (input.drift && player.speed >= 0.35 * baseMax) {
      player.driftHoldTime += step;
      // Permitir cambiar de dirección si el jugador contragira fuerte con poca inercia
      if (absSteer > 0.7 && Math.sign(steerInput) !== player.driftDir && player.driftHoldTime < 0.25) {
        player.driftDir = Math.sign(steerInput);
      }
    } else {
      // Salida de drift (chequeo de Mini-Boost si sostuvo >= 1.2s limpio)
      if (player.driftClean && player.driftHoldTime >= PHYSICS_CONSTANTS.DRIFT_EXIT_MIN_TIME) {
        player.driftExitBoostTimer = PHYSICS_CONSTANTS.DRIFT_EXIT_BOOST_TIME;
        player.nitro = Math.min(100, player.nitro + 5);
        events.driftMiniBoost = true;
      }
      player.isDrifting = false;
      player.driftReleaseTimer = 0.18;
      player.driftHoldTime = 0;
      player.driftSessionPoints = 0;
    }
  }

  if (player.driftReleaseTimer > 0) {
    player.driftReleaseTimer = Math.max(0, player.driftReleaseTimer - step);
  }

  // 4) Cálculo de velocidad máxima efectiva y aceleración
  let effectiveMaxSpeed = baseMax;
  let accelMult = 1.0;

  if (player.nitroActive) {
    effectiveMaxSpeed *= 1 + st.nitroSpeedBonus;
    accelMult *= PHYSICS_CONSTANTS.NITRO_ACCEL_MULT;
  }
  if (player.slipstreamActive) {
    effectiveMaxSpeed *= 1.1;
    accelMult *= 1.18;
    if (!player.nitroActive) {
      player.nitro = Math.min(100, player.nitro + 6 * step);
    }
  }
  if (player.driftExitBoostTimer > 0) {
    effectiveMaxSpeed *= 1.06;
    accelMult *= 1.25;
  }
  if (player.perfectLaunchTimer > 0) {
    effectiveMaxSpeed *= 1.12;
    accelMult *= 1.35;
  }
  if (player.empTimer > 0) {
    effectiveMaxSpeed = Math.max(PHYSICS_CONSTANTS.MIN_COLLISION_SPEED, baseMax * 0.4);
  }

  const speedRatio = clamp(player.speed / Math.max(1, baseMax), 0, 1.5);
  const torqueFactor = Math.max(0.45, 1.18 - 0.55 * Math.min(speedRatio, 1.0));
  const slopeFactor = clamp(-seg.slope * 0.00018, -0.1, 0.08);

  const throttle = clamp(input.throttle, 0, 1);
  const brake = clamp(input.brake, 0, 1);
  player.braking = brake > 0.15 && player.speed > 400;

  if (brake > 0.05) {
    player.speed += st.braking * brake * step;
  } else if (throttle > 0.05 || player.nitroActive) {
    const tVal = player.nitroActive ? Math.max(0.85, throttle) : throttle;
    const deltaSpeed = st.accel * tVal * torqueFactor * accelMult * (1 + slopeFactor) * step;
    player.speed += deltaSpeed;
  } else {
    player.speed += st.coastDecel * step;
  }

  // Límite suave de velocidad durante Drift (0.91x a 0.97x según neumáticos)
  if (player.isDrifting && !player.nitroActive) {
    const driftCap = effectiveMaxSpeed * st.driftSpeedRatio;
    if (player.speed > driftCap) {
      player.speed = Math.max(driftCap, player.speed - 450 * step);
    }
  }

  // Penalización Off-Road suave cuando |x| > 1.0
  player.offroad = Math.abs(player.x) > 1.0;
  if (player.offroad) {
    const offRoadPenaltyScale = player.nitroActive ? 0.7 : 1.0;
    const offMax = baseMax * st.offRoadMaxRatio * (player.nitroActive ? 1.15 : 1.0);
    if (player.speed > offMax) {
      player.speed += st.offRoadDecel * offRoadPenaltyScale * step;
      if (player.speed < offMax) player.speed = offMax;
    }
  }

  // Tope de velocidad efectivo con suavizado si se desactiva Nitro / EMP
  if (player.speed > effectiveMaxSpeed) {
    const bleedRate = player.empTimer > 0 ? 5200 : 1900;
    player.speed = Math.max(effectiveMaxSpeed, player.speed - bleedRate * step);
  }
  player.speed = clamp(player.speed, 0, baseMax * 1.48);

  // 5) Dirección lateral y fuerza centrífuga
  const speedSteerScale = clamp(player.speed / (baseMax * 0.35), 0.15, 1.0);
  const dxStep = (player.speed / Math.max(1, baseMax)) * step;

  if (player.isDrifting) {
    const driftSteer = steerInput * st.steerSpeed * 1.38 + player.driftDir * 0.22 * st.steerSpeed * 0.45;
    player.x += driftSteer * speedSteerScale * step;
  } else {
    player.x += steerInput * st.steerSpeed * speedSteerScale * step;
  }

  // Fuerza centrífuga con exponente 1.7 (en curvas cerradas invita a usar Drift)
  const centrifugalBase = 0.34;
  let centrifugalPull =
    dxStep * Math.pow(Math.max(0, speedRatio), 1.7) * seg.curve * (centrifugalBase / st.grip);

  if (player.isDrifting) {
    centrifugalPull *= 0.56;
  }
  if (player.nitroActive) {
    centrifugalPull *= PHYSICS_CONSTANTS.NITRO_CENTRIFUGAL_MULT;
  }
  player.x -= centrifugalPull;

  // Empuje lateral elástico residual (de choques suaves)
  if (Math.abs(player.latVel) > 0.01) {
    player.x += player.latVel * step;
    player.latVel *= Math.pow(0.08, step);
  } else {
    player.latVel = 0;
  }

  // 6) Recarga de Nitro y puntos durante Drift sobre asfalto (|x| <= 1.05)
  if (player.isDrifting && Math.abs(player.x) <= 1.05 && player.speed >= 0.38 * baseMax) {
    const curveBonus = 1.0 + Math.min(Math.abs(seg.curve) * 0.12, 0.55);
    const nitroGain = st.driftChargeRate * st.driftChargeMult * Math.min(speedRatio, 1.15) * curveBonus;
    player.nitro = Math.min(100, player.nitro + nitroGain * step);

    const ptsGain = (90 + Math.abs(seg.curve) * 28) * Math.min(speedRatio, 1.2) * step;
    player.driftSessionPoints += ptsGain;
    player.totalDriftPoints += ptsGain;

    if (!player.driftComboNotified && player.driftSessionPoints >= 260) {
      player.driftComboNotified = true;
      events.driftCombo = true;
    }
  }

  // Notificación "¡NITRO LISTO!" al cruzar umbral 20%
  if (prevNitro < PHYSICS_CONSTANTS.NITRO_MIN_ACTIVATE && player.nitro >= PHYSICS_CONSTANTS.NITRO_MIN_ACTIVATE) {
    if (!player.nitroReadyAnnounced) {
      player.nitroReadyAnnounced = true;
      events.nitroReady = true;
    }
  } else if (player.nitro < PHYSICS_CONSTANTS.NITRO_MIN_ACTIVATE - 2) {
    player.nitroReadyAnnounced = false;
  }

  // 7) Colisión con barrera/muro exterior (anti-atasco garantizado)
  if (Math.abs(player.x) >= wallClamp) {
    const sign = Math.sign(player.x) || 1;
    player.x = sign * (wallClamp - 0.08);
    player.latVel = -sign * 0.9;
    player.driftClean = false;

    if (player.wallCooldown <= 0) {
      player.wallCooldown = 0.35;
      if (player.speed >= PHYSICS_CONSTANTS.MIN_COLLISION_SPEED) {
        player.speed = Math.max(player.speed * 0.82, PHYSICS_CONSTANTS.MIN_COLLISION_SPEED);
      } else {
        player.speed = Math.max(player.speed * 0.9, Math.min(player.speed, PHYSICS_CONSTANTS.MIN_COLLISION_SPEED));
      }
      player.collisionFlash = 0.85;
      player.shakeTimer = 0.22;
      player.shakeIntensity = 3.2;
      events.collision = true;
    }
  }

  // 8) Colisiones elásticas suaves con Rivales IA (y con Interceptor si está activo)
  const collidables = [];
  if (rivals) {
    for (let i = 0; i < rivals.length; i++) collidables.push(rivals[i]);
  }
  if (interceptor && interceptor.active) {
    collidables.push(interceptor);
  }

  if (player.carCooldown <= 0) {
    for (let i = 0; i < collidables.length; i++) {
      const other = collidables[i];
      const dz = wrappedDeltaZ(other.z, player.z, track.trackLength);
      if (Math.abs(dz) >= 180) continue;

      const dx = player.x - other.x;
      const absDx = Math.abs(dx);

      if (absDx < 0.26 && dz > -40 && player.speed > other.speed) {
        // Choque trasero: empuje lateral hacia el lado más despejado y velocidad mínima 90 km/h
        let pushDir = dx === 0 ? (player.x > 0 ? -1 : 1) : Math.sign(dx);
        if (Math.abs(player.x + pushDir * 0.24) > wallClamp - 0.15) {
          pushDir = -pushDir;
        }
        player.x = clamp(player.x + pushDir * 0.22, -(wallClamp - 0.12), wallClamp - 0.12);
        player.latVel = pushDir * 0.7;
        const nextSpeed = Math.max(other.speed * 0.88, player.speed * 0.72, PHYSICS_CONSTANTS.MIN_COLLISION_SPEED);
        player.speed =
          player.speed >= PHYSICS_CONSTANTS.MIN_COLLISION_SPEED
            ? nextSpeed
            : Math.min(player.speed, Math.max(player.speed * 0.85, other.speed * 0.85));
        other.pushTimer = 0.3;
        player.driftClean = false;
        player.carCooldown = 0.4;
        player.collisionFlash = 0.95;
        player.shakeTimer = 0.25;
        player.shakeIntensity = 3.8;
        events.collision = true;
        break;
      } else if (absDx < 0.36) {
        // Roce lateral elástico mutuo
        const pushDir = dx === 0 ? (player.x > 0 ? -1 : 1) : Math.sign(dx);
        player.x = clamp(player.x + pushDir * 0.14, -(wallClamp - 0.12), wallClamp - 0.12);
        other.x = clamp(other.x - pushDir * 0.14, -1.0, 1.0);
        player.speed = Math.max(
          player.speed * 0.95,
          player.speed >= PHYSICS_CONSTANTS.MIN_COLLISION_SPEED ? PHYSICS_CONSTANTS.MIN_COLLISION_SPEED : player.speed * 0.95
        );
        player.driftClean = false;
        player.carCooldown = 0.3;
        player.collisionFlash = 0.55;
        player.shakeTimer = 0.16;
        player.shakeIntensity = 2.0;
        events.collision = true;
        break;
      }
    }
  }

  // 9) Avance longitudinal y detección de vuelta / sector
  const advance = player.speed * step;
  player.z += advance;
  player.wheelSpin += (player.speed / 1200) * step;

  while (player.z >= track.trackLength) {
    player.z -= track.trackLength;
    player.lap += 1;
    events.lapCompleted = true;
  }
  if (player.z < 0) player.z = wrapZ(player.z, track.trackLength);

  player.totalProgress = (player.lap - 1) * track.trackLength + player.z;

  const nextSegIdx = wrapSegIndex(player.z, track.segmentLength, track.totalSegments);
  const nextSector = track.segments[nextSegIdx].sectorId;
  if (nextSector !== player.sectorId) {
    player.sectorId = nextSector;
    events.sectorChanged = true;
    events.newSectorId = nextSector;
  }

  // 10) Parámetros visuales, cámara FOV, RPM y marchas
  player.kmh = Math.round(player.speed / PHYSICS_CONSTANTS.KMH_SCALE);
  player.speedRatio = clamp(player.speed / Math.max(1, baseMax), 0, 1.45);
  player.steerVisual = lerp(player.steerVisual, steerInput, 12 * step);

  const targetDriftAngle = player.isDrifting
    ? player.driftDir * (24 + Math.min(8, Math.abs(seg.curve) * 1.6))
    : 0;
  player.driftAngle = lerp(player.driftAngle, targetDriftAngle, (player.isDrifting ? 9 : 11) * step);

  const targetFov = player.nitroActive
    ? PHYSICS_CONSTANTS.NITRO_FOV
    : player.driftExitBoostTimer > 0 || player.slipstreamActive
      ? PHYSICS_CONSTANTS.BASE_FOV + 4.5
      : PHYSICS_CONSTANTS.BASE_FOV;
  player.fov = lerp(player.fov, targetFov, 8 * step);

  const targetTilt = player.isDrifting
    ? -player.driftDir * 2.0
    : -steerInput * 0.65 * Math.min(1, player.speedRatio);
  player.cameraTilt = lerp(player.cameraTilt, targetTilt, 7 * step);

  // Transmisión simulada de 6 marchas
  const normSpd = clamp(player.speed / (baseMax * 1.25), 0, 1);
  const gearBands = [0, 0.16, 0.32, 0.5, 0.68, 0.85, 1.05];
  let g = 1;
  for (let i = 1; i <= 6; i++) {
    if (normSpd >= gearBands[i - 1]) g = i;
  }
  const bandLo = gearBands[g - 1];
  const bandHi = gearBands[g];
  const localRpm = clamp((normSpd - bandLo) / Math.max(0.05, bandHi - bandLo), 0, 1);
  player.gear = g;
  player.rpmRatio = clamp(0.18 + localRpm * 0.8 + (player.nitroActive ? 0.08 : 0), 0.14, 1.0);

  // Salvaguarda final anti-NaN
  if (!Number.isFinite(player.x)) player.x = 0;
  if (!Number.isFinite(player.z)) player.z = 0;
  if (!Number.isFinite(player.speed)) player.speed = 0;

  return events;
}
