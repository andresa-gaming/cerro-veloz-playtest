/**
 * Cerro Veloz: Ruta Nocturna — Motor WebGL 3D PBR (Carrera + Garaje 3D Interactivo)
 * Three.js r170 local, ACESFilmicToneMapping, PMREMGenerator procedural nocturno,
 * cámara chase estilo Need for Speed con spring lateral en drift, FOV 62°->78° y VFX 3D pooled.
 */

import * as THREE from '../vendor/three.module.min.js';
import { createCar3D, resolveNeonHex } from './cars3d.js';
import { createChileEnvironment3D } from './chile_env3d.js';

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * clamp(t, 0, 1);
}

function makeCanvas(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// -----------------------------------------------------------------------------
// 1. ENVIRONMENT MAP NOCTURNO PROCEDURAL (PMREMGenerator — 0 HDRI EXTERNOS)
// -----------------------------------------------------------------------------

function buildProceduralNightEnvMap(renderer, mode = 'race') {
  const c = makeCanvas(512, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');

  // Mitad superior: cielo nocturno o techo de estacionamiento subterráneo
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 128);
  if (mode === 'garage') {
    skyGrad.addColorStop(0, '#1C2436');
    skyGrad.addColorStop(0.65, '#2A364E');
    skyGrad.addColorStop(1, '#3E4B64');
  } else {
    skyGrad.addColorStop(0, '#0D152E');
    skyGrad.addColorStop(0.55, '#1E315C');
    skyGrad.addColorStop(1, '#3D436D');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 512, 128);

  // Mitad inferior: asfalto/hormigón húmedo reflectante
  const floorGrad = ctx.createLinearGradient(0, 128, 0, 256);
  floorGrad.addColorStop(0, '#263044');
  floorGrad.addColorStop(0.28, '#131926');
  floorGrad.addColorStop(1, '#090D16');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, 128, 512, 128);

  // Franjas luminosas de alto contraste para reflejos nítidos en carrocerías .glb PBR
  if (mode === 'garage') {
    // 4 tubos fluorescentes LED 5500K brillantes en el techo del estacionamiento
    for (let i = 0; i < 4; i++) {
      const lx = 26 + i * 124;
      ctx.fillStyle = 'rgba(215, 240, 255, 0.48)';
      ctx.fillRect(lx - 12, 18, 108, 30);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(lx, 24, 84, 16);
    }
    // Franja lateral luminosa estilo estudio automotriz NFS Underground
    ctx.fillStyle = 'rgba(220, 240, 255, 0.55)';
    ctx.fillRect(0, 96, 512, 10);
    ctx.fillStyle = 'rgba(255, 175, 65, 0.48)';
    ctx.fillRect(0, 118, 512, 12);
  } else {
    // 8 franjas de faroles de sodio/LED urbanos deslizándose sobre la carrocería
    for (let i = 0; i < 8; i++) {
      const lx = i * 64 + 8;
      const isWarm = i % 2 === 0;
      ctx.fillStyle = isWarm ? 'rgba(255, 185, 85, 0.42)' : 'rgba(95, 205, 255, 0.36)';
      ctx.fillRect(lx - 10, 32 + (i % 3) * 18, 58, 24);
      ctx.fillStyle = isWarm ? '#FFE1A8' : '#E0F4FF';
      ctx.fillRect(lx, 38 + (i % 3) * 18, 38, 12);
    }
    // Línea de horizonte cálida porteña + reflejo cian nocturno
    ctx.fillStyle = '#F59E42';
    ctx.fillRect(0, 120, 512, 7);
    ctx.fillStyle = 'rgba(90, 210, 255, 0.62)';
    ctx.fillRect(0, 112, 512, 6);
  }

  const eqTex = new THREE.CanvasTexture(c);
  eqTex.mapping = THREE.EquirectangularReflectionMapping;
  eqTex.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(eqTex);
  eqTex.dispose();
  pmrem.dispose();
  return envRT;
}

// -----------------------------------------------------------------------------
// 2. SISTEMA DE PARTÍCULAS 3D POOLED (HUMO DRIFT, CHISPAS Y SPEED LINES)
// -----------------------------------------------------------------------------

function createVfx3D(scene, isMobile) {
  const MAX_SMOKE = isMobile ? 36 : 52;
  const MAX_SPARKS = isMobile ? 28 : 44;
  const MAX_STREAKS = isMobile ? 18 : 28;

  // Textura de humo volumétrico suave
  const smokeCanvas = makeCanvas(64, 64);
  let smokeTex = null;
  if (smokeCanvas) {
    const ctx = smokeCanvas.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0, 'rgba(226, 232, 240, 0.72)');
    g.addColorStop(0.55, 'rgba(180, 195, 215, 0.32)');
    g.addColorStop(1, 'rgba(148, 163, 184, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    smokeTex = new THREE.CanvasTexture(smokeCanvas);
  }

  // Textura de chispa metálica brillante
  const sparkCanvas = makeCanvas(32, 32);
  let sparkTex = null;
  if (sparkCanvas) {
    const ctx = sparkCanvas.getContext('2d');
    const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    g.addColorStop(0, 'rgba(255, 255, 240, 1)');
    g.addColorStop(0.4, 'rgba(255, 190, 60, 0.75)');
    g.addColorStop(1, 'rgba(255, 120, 20, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
    sparkTex = new THREE.CanvasTexture(sparkCanvas);
  }

  const smokePool = [];
  for (let i = 0; i < MAX_SMOKE; i++) {
    const mat = new THREE.SpriteMaterial({
      map: smokeTex,
      color: 0xCBD5E1,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.visible = false;
    scene.add(sp);
    smokePool.push({ sp, active: false, age: 0, life: 0.5, vx: 0, vy: 0, vz: 0, baseScale: 0.7 });
  }

  const sparkPool = [];
  for (let i = 0; i < MAX_SPARKS; i++) {
    const mat = new THREE.SpriteMaterial({
      map: sparkTex,
      color: 0xFFB703,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.visible = false;
    scene.add(sp);
    sparkPool.push({ sp, active: false, age: 0, life: 0.25, vx: 0, vy: 0, vz: 0 });
  }

  // Speed lines 3D en los bordes del campo de visión durante alta velocidad / Nitro
  const streakGeo = new THREE.BoxGeometry(0.045, 0.045, 3.8);
  const streakMat = new THREE.MeshBasicMaterial({
    color: 0xBAE6FD,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const streakGroup = new THREE.Group();
  const streaks = [];
  for (let i = 0; i < MAX_STREAKS; i++) {
    const angle = (i / MAX_STREAKS) * Math.PI * 2 + 0.17;
    const radius = 3.8 + (i % 4) * 1.15;
    const m = new THREE.Mesh(streakGeo, streakMat);
    const px = Math.cos(angle) * radius * 1.4;
    const py = Math.max(0.4, 2.2 + Math.sin(angle) * radius * 0.72);
    const pz = -4 - (i * 2.1) % 34;
    m.position.set(px, py, pz);
    streakGroup.add(m);
    streaks.push({ mesh: m, baseZ: pz, speed: 55 + (i % 5) * 18 });
  }
  streakGroup.visible = false;
  scene.add(streakGroup);

  let smokeCursor = 0;
  let sparkCursor = 0;
  let smokeAccum = 0;
  let sparkAccum = 0;

  function reset() {
    for (let i = 0; i < smokePool.length; i++) {
      smokePool[i].active = false;
      smokePool[i].sp.visible = false;
    }
    for (let i = 0; i < sparkPool.length; i++) {
      sparkPool[i].active = false;
      sparkPool[i].sp.visible = false;
    }
    streakGroup.visible = false;
    smokeAccum = 0;
    sparkAccum = 0;
  }

  function spawnSmoke(x, y, z, vx, vy, vz, colorHex, life) {
    const p = smokePool[smokeCursor];
    smokeCursor = (smokeCursor + 1) % smokePool.length;
    p.active = true;
    p.age = 0;
    p.life = life;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.baseScale = 0.65 + Math.random() * 0.35;
    p.sp.position.set(x, y, z);
    p.sp.material.color.setHex(colorHex);
    p.sp.visible = true;
  }

  function spawnSpark(x, y, z, vx, vy, vz, colorHex, life) {
    const p = sparkPool[sparkCursor];
    sparkCursor = (sparkCursor + 1) % sparkPool.length;
    p.active = true;
    p.age = 0;
    p.life = life;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.sp.position.set(x, y, z);
    p.sp.material.color.setHex(colorHex);
    p.sp.scale.set(0.28, 0.28, 1);
    p.sp.visible = true;
  }

  function update(dt, state) {
    const step = clamp(dt, 0, 0.05);
    const {
      playerX = 0,
      speedRatio = 0,
      drifting = false,
      driftDir = 0,
      braking = false,
      offroad = false,
      nitroActive = false,
      collisionFlash = 0,
    } = state;

    const forwardScroll = 18 + speedRatio * 48;

    // 1) Humo de neumáticos realista en drift / polvo off-road
    if ((drifting && speedRatio > 0.25) || (offroad && speedRatio > 0.18)) {
      smokeAccum += step * (drifting ? 38 : 20);
      while (smokeAccum >= 1) {
        smokeAccum -= 1;
        for (const side of [-0.82, 0.82]) {
          const col = offroad && !drifting ? 0x8C785E : braking ? 0xE69AA4 : 0xCBD5E1;
          spawnSmoke(
            playerX + side + (Math.random() - 0.5) * 0.25,
            0.22,
            1.45 + (Math.random() - 0.5) * 0.2,
            -driftDir * 1.4 + (Math.random() - 0.5) * 0.8,
            0.7 + Math.random() * 0.6,
            forwardScroll * 0.42,
            col,
            0.38 + Math.random() * 0.22
          );
        }
      }
    }

    // 2) Chispas metálicas en drift fuerte o colisión
    if (drifting && speedRatio > 0.52) {
      sparkAccum += step * 36;
      while (sparkAccum >= 1) {
        sparkAccum -= 1;
        const side = driftDir >= 0 ? -0.85 : 0.85;
        spawnSpark(
          playerX + side,
          0.16,
          1.4,
          -driftDir * (2.2 + Math.random() * 2.5),
          1.2 + Math.random() * 1.8,
          forwardScroll * 0.6,
          Math.random() > 0.3 ? 0xFFB703 : 0x38BDF8,
          0.18 + Math.random() * 0.14
        );
      }
    }
    if (collisionFlash > 0.45) {
      for (let i = 0; i < 6; i++) {
        spawnSpark(
          playerX + (Math.random() - 0.5) * 1.4,
          0.5 + Math.random() * 0.4,
          (Math.random() - 0.5) * 1.8,
          (Math.random() - 0.5) * 7.5,
          1.8 + Math.random() * 3.5,
          6 + Math.random() * 14,
          i % 2 === 0 ? 0xFFE066 : 0xFF6B35,
          0.22 + Math.random() * 0.18
        );
      }
    }

    // Actualizar humo
    for (let i = 0; i < smokePool.length; i++) {
      const p = smokePool[i];
      if (!p.active) continue;
      p.age += step;
      if (p.age >= p.life) {
        p.active = false;
        p.sp.visible = false;
      } else {
        const t = p.age / p.life;
        p.sp.position.x += p.vx * step;
        p.sp.position.y += p.vy * step;
        p.sp.position.z += p.vz * step;
        const sc = p.baseScale * (1 + t * 2.4);
        p.sp.scale.set(sc, sc, 1);
        p.sp.material.opacity = (1 - t) * (1 - t) * 0.48;
      }
    }

    // Actualizar chispas
    for (let i = 0; i < sparkPool.length; i++) {
      const p = sparkPool[i];
      if (!p.active) continue;
      p.age += step;
      if (p.age >= p.life) {
        p.active = false;
        p.sp.visible = false;
      } else {
        const t = p.age / p.life;
        p.sp.position.x += p.vx * step;
        p.sp.position.y += p.vy * step;
        p.sp.position.z += p.vz * step;
        p.vy -= 9.8 * step;
        p.sp.material.opacity = 1 - t;
      }
    }

    // Speed lines periféricas en Nitro o alta velocidad (>80%)
    const showStreaks = nitroActive || speedRatio > 0.82;
    streakGroup.visible = showStreaks;
    if (showStreaks) {
      streakGroup.position.x = playerX;
      streakMat.opacity = nitroActive ? 0.52 : clamp((speedRatio - 0.82) * 2.2, 0, 0.34);
      streakMat.color.setHex(nitroActive ? 0x38BDF8 : 0xE2E8F0);
      const mult = nitroActive ? 1.85 : 1.0;
      for (let i = 0; i < streaks.length; i++) {
        const st = streaks[i];
        st.mesh.position.z += st.speed * mult * step;
        if (st.mesh.position.z > 7) {
          st.mesh.position.z = -34 - (i % 7);
        }
      }
    }
  }

  return { reset, update };
}

// -----------------------------------------------------------------------------
// 3. RENDERER 3D DE CARRERA (CHASE CAM NFS + VALPARAÍSO / RUTA 68 / SANTIAGO)
// -----------------------------------------------------------------------------

export function createRaceRenderer3D(canvas, track) {
  if (!canvas || typeof window === 'undefined') {
    return {
      isWebGLAvailable: false,
      resize() {},
      setQuality() {},
      syncRaceEntities() {},
      resetVfx() {},
      renderDemo() {},
      renderRace() {},
    };
  }

  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
  } catch {
    return {
      isWebGLAvailable: false,
      resize() {},
      setQuality() {},
      syncRaceEntities() {},
      resetVfx() {},
      renderDemo() {},
      renderRace() {},
    };
  }

  const isMobile = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  let qualityScale = 1.0;

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060A16);
  scene.fog = new THREE.FogExp2(0x0B1020, 0.0038);

  let envRT = buildProceduralNightEnvMap(renderer, 'race');
  if (envRT) scene.environment = envRT.texture;

  // Resiliencia WebGL en Android Chrome al cambiar de app o bloquear pantalla (BUG-3D-04)
  let contextLost = false;
  const onRaceContextLost = (e) => {
    e.preventDefault();
    contextLost = true;
  };
  const onRaceContextRestored = () => {
    contextLost = false;
    if (envRT) envRT.dispose();
    envRT = buildProceduralNightEnvMap(renderer, 'race');
    if (envRT) scene.environment = envRT.texture;
    resize(canvas.clientWidth, canvas.clientHeight);
  };
  canvas.addEventListener('webglcontextlost', onRaceContextLost, false);
  canvas.addEventListener('webglcontextrestored', onRaceContextRestored, false);

  // Iluminación nocturna PBR realzada para carrocerías .glb metálicas (3 luces máximo)
  const hemiLight = new THREE.HemisphereLight(0x5E82C8, 0x262220, 1.02);
  scene.add(hemiLight);

  const moonDir = new THREE.DirectionalLight(0xD8EAFF, 1.48);
  moonDir.position.set(-36, 62, 24);
  scene.add(moonDir);

  const warmFill = new THREE.DirectionalLight(0xFFB866, 0.78);
  warmFill.position.set(42, 24, -22);
  scene.add(warmFill);

  const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.25, 620);
  const env3d = createChileEnvironment3D(scene, track, renderer);
  const vfx3d = createVfx3D(scene, isMobile);

  // Anillo de contención magnético bajo el auto del jugador en Modo Persecución
  const containRingMat = new THREE.MeshBasicMaterial({
    color: 0x00C2FF,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const containRing = new THREE.Mesh(new THREE.RingGeometry(1.75, 2.08, 32), containRingMat);
  containRing.rotation.x = -Math.PI * 0.5;
  containRing.position.y = 0.06;
  containRing.visible = false;
  scene.add(containRing);

  // Pools de autos 3D cacheados (0 fugas de memoria GPU al cambiar auto, BUG-3D-05)
  const playerCarCache = new Map();
  let playerCar = null;
  const rivalCars = new Map();
  let interceptorCar = null;

  // Estado suavizado de cámara chase NFS
  let camX = 0;
  let camY = 2.25;
  let camZ = 6.2;
  let camFov = 62;
  let camRoll = 0;
  let lookX = 0;
  let lookY = 1.05;
  const lookTarget = new THREE.Vector3();

  function applyPixelRatio() {
    const maxDpr = isMobile ? 1.45 : 1.75;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr) * qualityScale);
  }

  function resize(cssW, cssH) {
    const w = Math.max(320, Math.round(cssW || canvas.clientWidth || 1280));
    const h = Math.max(200, Math.round(cssH || canvas.clientHeight || 720));
    applyPixelRatio();
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function setQuality(scale) {
    const next = clamp(scale, 0.72, 1.0);
    if (Math.abs(next - qualityScale) > 0.02) {
      qualityScale = next;
      applyPixelRatio();
    }
  }

  function ensurePlayerCar(carId, paint, neon) {
    let entry = playerCarCache.get(carId);
    if (!entry) {
      entry = createCar3D(carId, { bodyColor: paint, neonColor: neon, isPlayer: true });
      playerCarCache.set(carId, entry);
      scene.add(entry.mesh);
    }
    playerCarCache.forEach((cached, id) => {
      cached.mesh.visible = id === carId;
    });
    entry.setPaint(paint);
    entry.setNeon(neon);
    playerCar = entry;
  }

  function syncRaceEntities(player, rivals, interceptor) {
    if (player) {
      ensurePlayerCar(player.carId, player.paint, player.neon);
    }
    // Crear o reutilizar los 5 rivales
    if (rivals) {
      for (let i = 0; i < rivals.length; i++) {
        const rv = rivals[i];
        let entry = rivalCars.get(rv.id);
        if (!entry) {
          entry = createCar3D(rv.carModel, {
            bodyColor: rv.baseColor,
            neonColor: rv.neonColor,
            isPlayer: false,
          });
          scene.add(entry.mesh);
          rivalCars.set(rv.id, entry);
        }
        entry.mesh.visible = false;
      }
    }
    if (interceptor && !interceptorCar) {
      interceptorCar = createCar3D('interceptor', { isInterceptor: true, isPlayer: false });
      scene.add(interceptorCar.mesh);
    }
    if (interceptorCar) {
      interceptorCar.mesh.visible = Boolean(interceptor && interceptor.active);
    }
  }

  function resetVfx() {
    vfx3d.reset();
    containRing.visible = false;
  }

  function hideAllCars() {
    playerCarCache.forEach((c) => { c.mesh.visible = false; });
    rivalCars.forEach((c) => { c.mesh.visible = false; });
    if (interceptorCar) interceptorCar.mesh.visible = false;
    containRing.visible = false;
  }

  function renderDemo({ cameraZ, cameraX, skyYaw, time, dt }) {
    if (contextLost) return;
    hideAllCars();
    env3d.update({
      playerZ: cameraZ,
      playerX: cameraX,
      skyYaw,
      time,
      countdownStep: -1,
      dt,
    });
    vfx3d.reset();

    camera.fov = 62;
    camera.updateProjectionMatrix();
    camera.position.set(cameraX * 6.0, 2.55, 6.4);
    camera.rotation.set(0, 0, 0);
    lookTarget.set(cameraX * 3.0, 1.15, -24);
    camera.lookAt(lookTarget);
    renderer.toneMappingExposure = 1.24;
    renderer.render(scene, camera);
  }

  function renderRace({ player, rivals, interceptor, skyYaw, time, dt, countdownStep = -1, shake = 0 }) {
    if (!player || contextLost) return;
    const step = clamp(dt, 0, 0.05);

    // 1) Actualizar carretera 3D y entorno de Chile
    const envInfo = env3d.update({
      playerZ: player.z,
      playerX: player.x,
      skyYaw,
      time,
      countdownStep,
      dt: step,
    });

    // 2) Posicionar y animar auto del jugador (con ángulo real de drift!)
    ensurePlayerCar(player.carId, player.paint, player.neon);
    const px = envInfo.playerPose.x;
    const py = envInfo.playerPose.y;
    const driftRad = -((player.driftAngle || 0) * Math.PI) / 180;
    const steerYaw = -(player.steerVisual || 0) * 0.08;

    playerCar.mesh.position.set(px, py, 0);
    playerCar.mesh.rotation.set(envInfo.playerPose.pitch * 0.55, driftRad * 0.72 + steerYaw, 0);
    playerCar.update({
      wheelSpin: player.wheelSpin,
      steer: player.steerVisual,
      braking: player.braking,
      nitro: player.nitroActive || player.driftExitBoostTimer > 0 || player.perfectLaunchTimer > 0,
      driftAngle: player.driftAngle,
      time,
    });

    // Anillo de contención alrededor del auto en Modo Persecución
    if (interceptor && interceptor.active && interceptor.containment > 1) {
      containRing.visible = true;
      containRing.position.set(px, py + 0.06, 0);
      const cRatio = clamp(interceptor.containment / 100, 0, 1);
      const pulse = 0.65 + 0.35 * Math.sin(time * 16);
      containRingMat.color.setHex(cRatio > 0.65 ? 0xFF1E56 : 0x00C2FF);
      containRingMat.opacity = (0.42 + 0.42 * pulse) * clamp(cRatio * 1.4, 0.35, 1.0);
    } else {
      containRing.visible = false;
    }

    // 3) Posicionar y animar los 5 rivales IA sobre la cinta 3D
    if (rivals) {
      for (let i = 0; i < rivals.length; i++) {
        const rv = rivals[i];
        const car3d = rivalCars.get(rv.id);
        if (!car3d) continue;
        const pose = env3d.sampleWorldPose(rv.z, rv.x, player.z);
        if (pose) {
          car3d.mesh.visible = true;
          car3d.mesh.position.set(pose.x, pose.y, pose.z);
          car3d.mesh.rotation.set(pose.pitch * 0.55, pose.yaw - rv.steer * 0.09, 0);
          car3d.update({
            wheelSpin: rv.wheelSpin,
            steer: rv.steer,
            braking: rv.braking,
            nitro: rv.nitro,
            driftAngle: 0,
            time,
          });
        } else {
          car3d.mesh.visible = false;
        }
      }
    }

    // 4) Posicionar y animar Interceptor Vía Cero (Aegis-04)
    if (interceptorCar) {
      if (interceptor && interceptor.active) {
        const pose = env3d.sampleWorldPose(interceptor.z, interceptor.x, player.z);
        if (pose) {
          interceptorCar.mesh.visible = true;
          interceptorCar.mesh.position.set(pose.x, pose.y, pose.z);
          interceptorCar.mesh.rotation.set(pose.pitch * 0.55, pose.yaw - interceptor.steer * 0.1, 0);
          interceptorCar.update({
            wheelSpin: interceptor.wheelSpin,
            steer: interceptor.steer,
            braking: false,
            nitro: false,
            driftAngle: 0,
            empPulse: interceptor.empPulseVisual || 0,
            time,
          });
        } else {
          interceptorCar.mesh.visible = false;
        }
      } else {
        interceptorCar.mesh.visible = false;
      }
    }

    // 5) VFX 3D (humo de drift, chispas y speed lines)
    vfx3d.update(step, {
      playerX: px,
      speedRatio: player.speedRatio,
      drifting: player.isDrifting,
      driftDir: player.driftDir,
      braking: player.braking,
      offroad: player.offroad,
      nitroActive: player.nitroActive || player.driftExitBoostTimer > 0,
      collisionFlash: player.collisionFlash,
    });

    // 6) Cámara Chase estilo Need for Speed (spring lateral en drift + FOV 62° -> 78° en Nitro)
    const isBoost = player.nitroActive || player.driftExitBoostTimer > 0 || player.perfectLaunchTimer > 0;
    const targetFov = player.nitroActive ? 78 : isBoost || player.slipstreamActive ? 68 : 62;
    camFov = lerp(camFov, targetFov, 7.5 * step);

    // Desplazamiento lateral hacia el exterior del drift para admirar el ángulo 3/4 real del deportivo
    const driftCamOffset = player.isDrifting ? -player.driftDir * 1.15 : -player.steerVisual * 0.42;
    const targetCamX = px * 0.92 + driftCamOffset;
    const targetCamY = (player.nitroActive ? 2.02 : 2.18) + (envInfo.inTunnel ? -0.12 : 0);
    const targetCamZ = player.nitroActive ? 6.55 : 5.85;

    camX = lerp(camX, targetCamX, 8.5 * step);
    camY = lerp(camY, targetCamY, 8.0 * step);
    camZ = lerp(camZ, targetCamZ, 7.0 * step);

    const targetLookX = px + (player.isDrifting ? player.driftDir * 1.35 : player.steerVisual * 0.6);
    lookX = lerp(lookX, targetLookX, 9.0 * step);
    lookY = lerp(lookY, 1.05 + envInfo.playerPose.pitch * 3.5, 8.0 * step);

    const sx = shake > 0 ? (Math.random() * 2 - 1) * shake * 0.045 : 0;
    const sy = shake > 0 ? (Math.random() * 2 - 1) * shake * 0.032 : 0;

    camera.fov = camFov;
    camera.updateProjectionMatrix();
    camera.position.set(camX + sx, camY + sy, camZ);
    lookTarget.set(lookX, lookY, -15);
    camera.lookAt(lookTarget);

    // Leve inclinación de horizonte durante drift (en 3D puro, cero ghosting en esquinas!)
    const targetRoll = (player.cameraTilt * Math.PI) / 180;
    camRoll = lerp(camRoll, targetRoll, 7.0 * step);
    camera.rotation.z += camRoll;

    // Pulso de exposición sutil al activar Nitro o recibir EMP
    const empBoost = player.empFlash > 0.05 ? player.empFlash * 0.35 : 0;
    renderer.toneMappingExposure = 1.32 + (player.nitroActive ? 0.14 : 0) + empBoost;

    renderer.render(scene, camera);
  }

  return {
    isWebGLAvailable: true,
    resize,
    setQuality,
    syncRaceEntities,
    resetVfx,
    renderDemo,
    renderRace,
  };
}

// -----------------------------------------------------------------------------
// 4. GARAJE 3D INTERACTIVO (ESTACIONAMIENTO SUBTERRÁNEO HÚMEDO ESTILO NFS)
// -----------------------------------------------------------------------------

function createHazardStripeTexture() {
  const c = makeCanvas(128, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#EAB308';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#111827';
  for (let i = -128; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 16, 0);
    ctx.lineTo(i - 112, 128);
    ctx.lineTo(i - 128, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGarage3D(canvas) {
  if (!canvas || typeof window === 'undefined') {
    return {
      isWebGLAvailable: false,
      resize() {},
      setCar() {},
      render() {},
      destroy() {},
    };
  }

  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
  } catch {
    return {
      isWebGLAvailable: false,
      resize() {},
      setCar() {},
      render() {},
      destroy() {},
    };
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.40;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070910);
  scene.fog = new THREE.FogExp2(0x070910, 0.044);

  let envRT = buildProceduralNightEnvMap(renderer, 'garage');
  if (envRT) scene.environment = envRT.texture;

  // Resiliencia WebGL en Garaje 3D (BUG-3D-04)
  let contextLost = false;
  const onGarageContextLost = (e) => {
    e.preventDefault();
    contextLost = true;
  };
  const onGarageContextRestored = () => {
    contextLost = false;
    if (envRT) envRT.dispose();
    envRT = buildProceduralNightEnvMap(renderer, 'garage');
    if (envRT) scene.environment = envRT.texture;
    resize(canvas.clientWidth, canvas.clientHeight);
  };
  canvas.addEventListener('webglcontextlost', onGarageContextLost, false);
  canvas.addEventListener('webglcontextrestored', onGarageContextRestored, false);

  // Iluminación de taller subterráneo NFS optimizada para modelos .glb PBR
  scene.add(new THREE.HemisphereLight(0xD4E8FF, 0x2A3246, 0.96));
  const keyLight = new THREE.DirectionalLight(0xFFFFFF, 1.85);
  keyLight.position.set(4.5, 7.5, 5.5);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0xFFB357, 1.10);
  rimLight.position.set(-6, 4.5, -5.5);
  scene.add(rimLight);
  const rearFill = new THREE.DirectionalLight(0x88CCFF, 0.68);
  rearFill.position.set(5, 3.2, -6);
  scene.add(rearFill);
  const underFill = new THREE.PointLight(0x00D8FF, 2.6, 11, 2);
  underFill.position.set(0, 0.6, 0);
  scene.add(underFill);

  // Piso hormigón pulido húmedo con textura wet_asphalt_albedo.jpg + cajón amarillo
  const loader = new THREE.TextureLoader();
  const floorTex = loader.load('./assets/textures/wet_asphalt_albedo.jpg');
  floorTex.colorSpace = THREE.SRGBColorSpace;
  floorTex.wrapS = THREE.RepeatWrapping;
  floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(4, 4);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshStandardMaterial({
      map: floorTex,
      color: 0x6B7280,
      roughness: 0.17,
      metalness: 0.22,
      envMapIntensity: 1.45,
    })
  );
  floor.rotation.x = -Math.PI * 0.5;
  scene.add(floor);

  // Líneas amarillas de cajón de estacionamiento
  const bayMat = new THREE.MeshBasicMaterial({ color: 0xD97706, transparent: true, opacity: 0.78 });
  for (const bx of [-1.85, 1.85]) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 5.8), bayMat);
    line.rotation.x = -Math.PI * 0.5;
    line.position.set(bx, 0.012, 0);
    scene.add(line);
  }
  const frontStop = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.11), bayMat);
  frontStop.rotation.x = -Math.PI * 0.5;
  frontStop.position.set(0, 0.012, -2.9);
  scene.add(frontStop);

  // Techo oscuro + 4 tubos fluorescentes LED 5500K
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshStandardMaterial({ color: 0x141822, roughness: 0.9 })
  );
  ceiling.rotation.x = Math.PI * 0.5;
  ceiling.position.y = 4.6;
  scene.add(ceiling);

  const tubeHousingMat = new THREE.MeshStandardMaterial({ color: 0x262C3B, metalness: 0.6, roughness: 0.4 });
  const tubeGlowMat = new THREE.MeshBasicMaterial({ color: 0xF0F9FF });
  for (const lx of [-3.2, -1.1, 1.1, 3.2]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 4.6), tubeHousingMat);
    housing.position.set(lx, 4.5, 0);
    const tube = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 4.4), tubeGlowMat);
    tube.position.set(lx, 4.42, 0);
    scene.add(housing, tube);
  }

  // 4 Columnas de hormigón con franjas diagonales amarillas/negras en su tercio inferior
  const colConcreteMat = new THREE.MeshStandardMaterial({ color: 0x3A4152, roughness: 0.85 });
  const hazardTex = createHazardStripeTexture();
  const colHazardMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.55 });
  const colCoords = [[-5.6, -5.2], [5.6, -5.2], [-5.6, 5.2], [5.6, 5.2]];
  for (const [cx, cz] of colCoords) {
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.75, 3.2, 0.75), colConcreteMat);
    upper.position.set(cx, 3.0, cz);
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.4, 0.78), colHazardMat);
    lower.position.set(cx, 0.7, cz);
    scene.add(upper, lower);
  }

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.2, 60);
  const lookAtPt = new THREE.Vector3(0, 0.68, 0);

  // Caché de los 3 autos en Garaje 3D (0 fugas GPU al cambiar de pestaña, BUG-3D-05)
  const carCache = new Map();
  let showcaseCar = null;

  // Órbita interactiva (auto-rotación suave + arrastre mouse/dedo 360°)
  let orbitAngle = 0.62; // Vista 3/4 trasera-lateral icónica al abrir garaje
  let orbitPitch = 0.26;
  let dragging = false;
  let dragPointerId = null;
  let lastDragX = 0;
  let lastDragY = 0;

  const onDown = (e) => {
    dragging = true;
    dragPointerId = e.pointerId;
    lastDragX = e.clientX;
    lastDragY = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  };
  const onMove = (e) => {
    if (!dragging || e.pointerId !== dragPointerId) return;
    const dx = e.clientX - lastDragX;
    const dy = e.clientY - lastDragY;
    lastDragX = e.clientX;
    lastDragY = e.clientY;
    orbitAngle -= dx * 0.0085;
    orbitPitch = clamp(orbitPitch + dy * 0.0045, 0.14, 0.54);
  };
  const onUp = (e) => {
    if (e.pointerId !== dragPointerId) return;
    dragging = false;
    dragPointerId = null;
    try { canvas.releasePointerCapture(e.pointerId); } catch {}
  };

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('lostpointercapture', onUp);

  function resize(cssW, cssH) {
    const w = Math.max(240, Math.round(cssW || canvas.clientWidth || 640));
    const h = Math.max(160, Math.round(cssH || canvas.clientHeight || 360));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function setCar(carId, paint, neon) {
    let entry = carCache.get(carId);
    if (!entry) {
      entry = createCar3D(carId, { bodyColor: paint, neonColor: neon, isPlayer: true });
      carCache.set(carId, entry);
      scene.add(entry.mesh);
    }
    carCache.forEach((cached, id) => {
      cached.mesh.visible = id === carId;
    });
    entry.setPaint(paint);
    entry.setNeon(neon);
    showcaseCar = entry;

    const neonHex = resolveNeonHex(neon);
    if (neonHex) {
      underFill.color.set(neonHex);
      underFill.intensity = 2.6;
    } else {
      underFill.color.setHex(0x60A5FA);
      underFill.intensity = 0.6;
    }
  }

  function render(time, dt = 0.016) {
    if (contextLost) return;
    if (!dragging) {
      orbitAngle += clamp(dt, 0, 0.05) * 0.28;
    }
    const radius = 5.35;
    const camY = 0.68 + Math.sin(orbitPitch) * radius;
    const horizR = Math.cos(orbitPitch) * radius;
    camera.position.set(Math.sin(orbitAngle) * horizR, camY, Math.cos(orbitAngle) * horizR);
    camera.lookAt(lookAtPt);

    if (showcaseCar) {
      showcaseCar.update({
        wheelSpin: time * 0.25,
        steer: Math.sin(time * 0.6) * 0.22,
        braking: Math.sin(time * 1.1) > 0.78,
        nitro: false,
        driftAngle: 0,
        time,
      });
    }
    renderer.render(scene, camera);
  }

  function destroy() {
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('pointercancel', onUp);
    canvas.removeEventListener('lostpointercapture', onUp);
    canvas.removeEventListener('webglcontextlost', onGarageContextLost);
    canvas.removeEventListener('webglcontextrestored', onGarageContextRestored);
    if (envRT) envRT.dispose();
    renderer.dispose();
  }

  return {
    isWebGLAvailable: true,
    resize,
    setCar,
    render,
    destroy,
  };
}
