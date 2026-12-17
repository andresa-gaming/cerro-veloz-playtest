/**
 * Cerro Veloz: Ruta Nocturna — Entorno 3D Realista de Chile (Three.js PBR)
 * 5 Sectores chilenos reconocibles:
 *  S1: Costanera Errázuriz / Puerto de Valparaíso (grúas pórtico, contenedores, bahía)
 *  S2: Subida Cerro Alegre (edificios porteños con valpo_facades_sheet.jpg + Ascensor porteño)
 *  S3: Túnel Zapata / Lo Prado — Ruta 68 (bóveda 3D hormigón, luces sodio, ventiladores, chevrons)
 *  S4: Bajada Ruta 68 (Pórticos TAG Telepeaje, señalética verde MOP + horizonte Santiago/Andes/Costanera Center)
 *  S5: Recta Costanera / Meta (pórtico metálico + semáforo FIA sincronizado 3-2-1-YA!)
 *
 * Optimizado para 60 FPS en PC y Android Chrome: BufferGeometry preasignada (0 allocations/frame)
 * + InstancedMesh para props repetitivos (≤ 80 draw calls).
 */

import * as THREE from '../vendor/three.module.min.js';
import { wrapSegIndex } from './track.js';

export const ENV_CONSTANTS = {
  SEG_LEN_M: 2.0,
  ROAD_HALF_W: 6.0,       // 12 m de calzada (3 carriles x 4 m)
  SHOULDER_HALF_W: 9.6,   // Berma pavimentada hasta barreras New Jersey (±9.6 m = wallClamp 1.55)
  TUNNEL_HALF_W: 7.5,     // Ancho medio bóveda Túnel Zapata (15 m total, wallClamp 1.18 = ±7.08 m)
  TUNNEL_HEIGHT: 7.2,
  Y_SCALE: 0.01,          // 4200 u en track.js -> +42 m visuales en Cerro Alegre
  CURVE_SCALE: 0.0046,
  BEHIND_SEGS: 10,
  AHEAD_SEGS: 145,
};

const TOTAL_RIBBON_SEGS = ENV_CONSTANTS.BEHIND_SEGS + ENV_CONSTANTS.AHEAD_SEGS; // 155

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function makeCanvas(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// -----------------------------------------------------------------------------
// 1. GENERADORES DE TEXTURAS CHILENAS PROCEDURALES (MOP, TAG, CHARCOS, SEÑALES)
// -----------------------------------------------------------------------------

function createWetRoughnessTexture() {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  // Base asfalto húmedo (roughness ~0.46 -> valor gris ~118)
  ctx.fillStyle = '#787878';
  ctx.fillRect(0, 0, 256, 256);
  // Manchas/charcos reflectantes (roughness ~0.08 -> gris oscuro #161616)
  for (let i = 0; i < 42; i++) {
    const x = (i * 73) % 256;
    const y = (i * 139) % 256;
    const rx = 14 + (i % 5) * 9;
    const ry = 22 + (i % 4) * 14;
    const g = ctx.createRadialGradient(x, y, 2, x, y, Math.max(rx, ry));
    g.addColorStop(0, 'rgba(18, 18, 18, 0.92)');
    g.addColorStop(0.6, 'rgba(42, 42, 42, 0.55)');
    g.addColorStop(1, 'rgba(120, 120, 120, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createRoadMarkingsTexture() {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  // Líneas blancas continuas de borde de pista
  ctx.fillStyle = 'rgba(235, 242, 252, 0.85)';
  ctx.fillRect(6, 0, 6, 256);
  ctx.fillRect(244, 0, 6, 256);

  // Divisiones discontinuas de 3 carriles (±1/3 del ancho -> x=85 y x=171)
  ctx.fillStyle = 'rgba(235, 242, 252, 0.78)';
  ctx.fillRect(83, 18, 5, 118);
  ctx.fillRect(168, 18, 5, 118);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMopSignTexture(topLine, bottomLine, accent = '#006B44') {
  const c = makeCanvas(512, 224);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 224);

  // Marco blanco reflectante oficial MOP Chile
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 488, 200);

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 54px "Bahnschrift", "Arial Narrow", system-ui, sans-serif';
  ctx.fillText(topLine, 256, bottomLine ? 84 : 112);

  if (bottomLine) {
    ctx.fillStyle = '#E2F5EA';
    ctx.font = '800 34px "Bahnschrift", "Arial Narrow", system-ui, sans-serif';
    ctx.fillText(bottomLine, 256, 152);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTagBannerTexture() {
  const c = makeCanvas(512, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  // Cenefa azul/celeste chilena de Telepeaje TAG (#0072CE)
  const g = ctx.createLinearGradient(0, 0, 512, 0);
  g.addColorStop(0, '#0056A3');
  g.addColorStop(0.5, '#0072CE');
  g.addColorStop(1, '#0056A3');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(0, 0, 512, 10);
  ctx.fillRect(0, 118, 512, 10);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 54px "Bahnschrift", "Arial Narrow", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TELEPEAJE · TAG', 256, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFinishBannerTexture() {
  const c = makeCanvas(512, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0B1224';
  ctx.fillRect(0, 0, 512, 128);
  // Borde superior/inferior a cuadros de carrera
  for (let i = 0; i < 32; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#F8FAFC' : '#0F172A';
    ctx.fillRect(i * 16, 0, 16, 14);
    ctx.fillRect(i * 16, 114, 16, 14);
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 44px "Bahnschrift", "Arial Narrow", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CERRO VELOZ · VALPARAÍSO', 256, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createChevronTexture(dir = 1) {
  const c = makeCanvas(128, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 118, 118);

  // Doble flecha amarilla reflectante
  ctx.fillStyle = '#FACC15';
  for (const cx of [44, 88]) {
    ctx.beginPath();
    if (dir > 0) {
      ctx.moveTo(cx - 22, 22);
      ctx.lineTo(cx, 22);
      ctx.lineTo(cx + 22, 64);
      ctx.lineTo(cx, 106);
      ctx.lineTo(cx - 22, 106);
      ctx.lineTo(cx, 64);
    } else {
      ctx.moveTo(cx + 22, 22);
      ctx.lineTo(cx, 22);
      ctx.lineTo(cx - 22, 64);
      ctx.lineTo(cx, 106);
      ctx.lineTo(cx + 22, 106);
      ctx.lineTo(cx, 64);
    }
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlowSpriteTexture(innerColor, outerColor) {
  const c = makeCanvas(128, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.35, outerColor);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// -----------------------------------------------------------------------------
// 2. CONSTRUCCIÓN DE LANDMARKS CHILENOS REUTILIZABLES
// -----------------------------------------------------------------------------

function createTagGantryAssembly(tagTex) {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748B, metalness: 0.72, roughness: 0.36 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1E293B, metalness: 0.5, roughness: 0.5 });

  // Columnas laterales galvanizadas (±10.4 m)
  const postGeo = new THREE.BoxGeometry(0.65, 8.2, 0.75);
  for (const sx of [-10.4, 10.4]) {
    const p = new THREE.Mesh(postGeo, steelMat);
    p.position.set(sx, 4.1, 0);
    group.add(p);
  }
  // Viga cercha superior cruzando los 3 carriles
  const beam = new THREE.Mesh(new THREE.BoxGeometry(21.6, 1.35, 0.9), steelMat);
  beam.position.set(0, 7.6, 0);
  group.add(beam);

  // Cenefa azul/celeste chilena TELEPEAJE · TAG
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(14.5, 1.45),
    new THREE.MeshStandardMaterial({
      map: tagTex,
      emissiveMap: tagTex,
      emissive: 0x60A5FA,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    })
  );
  banner.position.set(0, 7.6, 0.5);
  group.add(banner);

  // 3 Sensores ópticos TAG blancos sobre cada carril + LEDs cian activos
  const sensorLedMat = new THREE.MeshBasicMaterial({ color: 0x38BDF8 });
  for (const lx of [-4.0, 0, 4.0]) {
    const sensor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.65), darkMat);
    sensor.position.set(lx, 6.65, 0.25);
    group.add(sensor);

    const led = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.10, 0.08), sensorLedMat);
    led.position.set(lx, 6.52, 0.60);
    group.add(led);
  }

  group.visible = false;
  return group;
}

function createStartFinishGantry(finishBannerTex) {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.78, roughness: 0.34 });
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x0B0F1A, metalness: 0.4, roughness: 0.5 });

  for (const sx of [-10.5, 10.5]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.75, 8.6, 0.85), steelMat);
    p.position.set(sx, 4.3, 0);
    group.add(p);
  }
  const truss = new THREE.Mesh(new THREE.BoxGeometry(21.8, 1.4, 0.9), steelMat);
  truss.position.set(0, 8.0, 0);
  group.add(truss);

  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(15.5, 1.55),
    new THREE.MeshStandardMaterial({
      map: finishBannerTex,
      emissiveMap: finishBannerTex,
      emissive: 0xFFFFFF,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    })
  );
  banner.position.set(0, 8.0, 0.52);
  group.add(banner);

  // Semáforo FIA de 5 módulos LED circulares sincronizado con 3-2-1-¡YA!
  const fiaBox = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.92, 0.45), housingMat);
  fiaBox.position.set(0, 6.75, 0.35);
  group.add(fiaBox);

  const lightMats = [];
  const bulbGeo = new THREE.CircleGeometry(0.28, 14);
  for (let i = 0; i < 5; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0x221015 });
    const bulb = new THREE.Mesh(bulbGeo, mat);
    bulb.position.set(-1.8 + i * 0.9, 6.75, 0.60);
    group.add(bulb);
    lightMats.push(mat);
  }

  // Línea de meta a cuadros pintada sobre el asfalto húmedo
  const checkerC = makeCanvas(256, 64);
  if (checkerC) {
    const ctx = checkerC.getContext('2d');
    for (let r = 0; r < 2; r++) {
      for (let col = 0; col < 12; col++) {
        ctx.fillStyle = (r + col) % 2 === 0 ? '#F8FAFC' : '#0B0F1A';
        ctx.fillRect(col * (256 / 12), r * 32, Math.ceil(256 / 12), 32);
      }
    }
    const chTex = new THREE.CanvasTexture(checkerC);
    chTex.colorSpace = THREE.SRGBColorSpace;
    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(12.0, 2.8),
      new THREE.MeshBasicMaterial({ map: chTex, transparent: true, opacity: 0.9, depthWrite: false })
    );
    line.rotation.x = -Math.PI * 0.5;
    line.position.set(0, 0.035, 0);
    group.add(line);
  }

  function setCountdownLights(countdownStep) {
    // countdownStep: 3 -> 2 luces rojas, 2 -> 4 rojas, 1 -> 5 rojas, 0 -> todas verde brillante, -1 -> apagadas
    for (let i = 0; i < 5; i++) {
      if (countdownStep === 0) {
        lightMats[i].color.setHex(0x22FF66);
      } else if (countdownStep === 3) {
        lightMats[i].color.setHex(i < 2 ? 0xFF1E38 : 0x221015);
      } else if (countdownStep === 2) {
        lightMats[i].color.setHex(i < 4 ? 0xFF1E38 : 0x221015);
      } else if (countdownStep === 1) {
        lightMats[i].color.setHex(0xFF1E38);
      } else {
        lightMats[i].color.setHex(0x221015);
      }
    }
  }

  group.visible = false;
  return { group, setCountdownLights };
}

function createMopSignAssembly(signTex) {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748B, metalness: 0.7, roughness: 0.4 });
  for (const px of [-1.5, 1.5]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 4.6, 8), poleMat);
    pole.position.set(px, 2.3, 0);
    group.add(pole);
  }
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 2.25, 0.12),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0x86EFAC,
      emissiveIntensity: 0.25,
      roughness: 0.35,
    })
  );
  board.position.set(0, 4.4, 0);
  group.add(board);
  group.visible = false;
  return group;
}

function createFunicularAssembly() {
  const group = new THREE.Group();
  const railMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.4 });
  const warmMat = new THREE.MeshStandardMaterial({ color: 0xF59E0B, emissive: 0xFFB703, emissiveIntensity: 1.6 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7C2D12, roughness: 0.7 });

  // Riel inclinado subiendo el cerro
  const rail = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.28, 22), railMat);
  rail.position.set(0, 8.5, 0);
  rail.rotation.x = -0.58;
  group.add(rail);

  // Estación superior iluminada de calamina/madera
  const station = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.6, 4.5), woodMat);
  station.position.set(0, 16.5, -8.5);
  group.add(station);

  const stWin = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.2, 0.12), warmMat);
  stWin.position.set(0, 16.6, -6.2);
  group.add(stWin);

  // Carro del ascensor porteño animado
  const car = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 3.2), warmMat);
  car.position.set(0, 9.0, 0);
  group.add(car);

  group.visible = false;
  return { group, car };
}

// -----------------------------------------------------------------------------
// 3. FÁBRICA PRINCIPAL DEL ENTORNO 3D DE CHILE
// -----------------------------------------------------------------------------

export function createChileEnvironment3D(scene, track, renderer) {
  const maxAniso = renderer && renderer.capabilities ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
  const loader = new THREE.TextureLoader();

  const loadTex = (url, isColor = true, repeatX = 1, repeatY = 1) => {
    if (typeof document === 'undefined') return null;
    const tex = loader.load(url);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = repeatY === 1 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    if (repeatX !== 1 || repeatY !== 1) tex.repeat.set(repeatX, repeatY);
    return tex;
  };

  // Cargar las 4 texturas fotorrealistas reales de Diseñadora
  const valpoPanoTex = loadTex('./assets/textures/valparaiso_night_pano.jpg', true, 2, 1);
  const santiagoPanoTex = loadTex('./assets/textures/santiago_andes_night_pano.jpg', true, 2, 1);
  const wetAsphaltTex = loadTex('./assets/textures/wet_asphalt_albedo.jpg', true, 1, 1);
  if (wetAsphaltTex) wetAsphaltTex.wrapT = THREE.RepeatWrapping;
  const facadesTex = loadTex('./assets/textures/valpo_facades_sheet.jpg', true, 1, 1);
  if (facadesTex) facadesTex.wrapT = THREE.RepeatWrapping;

  const wetRoughTex = createWetRoughnessTexture();
  const roadLinesTex = createRoadMarkingsTexture();
  const amberGlowTex = createGlowSpriteTexture('rgba(255, 224, 150, 0.95)', 'rgba(255, 165, 50, 0.35)');
  const coolGlowTex = createGlowSpriteTexture('rgba(230, 245, 255, 0.95)', 'rgba(120, 200, 255, 0.30)');
  const chevronRightTex = createChevronTexture(1);
  const chevronLeftTex = createChevronTexture(-1);

  // ---------------------------------------------------------------------------
  // A) SKY DOME + CILINDROS PANORÁMICOS FOTOGRÁFICOS (VALPARAÍSO ↔ SANTIAGO/ANDES)
  // ---------------------------------------------------------------------------
  const skyGroup = new THREE.Group();
  scene.add(skyGroup);

  const zenithDome = new THREE.Mesh(
    new THREE.SphereGeometry(460, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshBasicMaterial({ color: 0x060A16, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  skyGroup.add(zenithDome);

  const valpoCylMat = new THREE.MeshBasicMaterial({
    map: valpoPanoTex,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  const valpoCyl = new THREE.Mesh(new THREE.CylinderGeometry(420, 420, 175, 48, 1, true), valpoCylMat);
  valpoCyl.position.y = 48;
  skyGroup.add(valpoCyl);

  const santiagoCylMat = new THREE.MeshBasicMaterial({
    map: santiagoPanoTex,
    side: THREE.BackSide,
    fog: false,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const santiagoCyl = new THREE.Mesh(new THREE.CylinderGeometry(408, 408, 175, 48, 1, true), santiagoCylMat);
  santiagoCyl.position.y = 48;
  skyGroup.add(santiagoCyl);

  // Suelo oscuro lejano bajo la pista para que nunca haya huecos en bajadas
  const abyssGround = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 900),
    new THREE.MeshBasicMaterial({ color: 0x070B14, fog: true })
  );
  abyssGround.rotation.x = -Math.PI * 0.5;
  abyssGround.position.y = -48;
  skyGroup.add(abyssGround);

  // ---------------------------------------------------------------------------
  // B) CINTA DE CARRETERA 3D DINÁMICA (PREASIGNADA, 0 ALLOCATIONS/FRAME)
  // ---------------------------------------------------------------------------
  const vertRows = TOTAL_RIBBON_SEGS + 1;

  function createDynamicRibbon(vertexCols, material) {
    const numVerts = vertRows * vertexCols;
    const positions = new Float32Array(numVerts * 3);
    const uvs = new Float32Array(numVerts * 2);
    const indices = [];

    for (let r = 0; r < TOTAL_RIBBON_SEGS; r++) {
      for (let c = 0; c < vertexCols - 1; c++) {
        const a = r * vertexCols + c;
        const b = a + 1;
        const d = (r + 1) * vertexCols + c;
        const e = d + 1;
        // Winding hacia arriba/adentro (+Y) cuando r avanza hacia -Z
        indices.push(a, b, e, a, e, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    const mesh = new THREE.Mesh(geo, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { mesh, geo, positions, uvs };
  }

  // 1) Calzada de asfalto húmedo PBR (2 columnas: -6m .. +6m)
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: wetAsphaltTex,
    roughnessMap: wetRoughTex,
    color: 0xB8C2D4,
    metalness: 0.16,
    roughness: 0.85,
    envMapIntensity: 1.45,
  });
  const asphaltRibbon = createDynamicRibbon(2, asphaltMat);

  // 2) Líneas viales chilenas sobre la calzada
  const linesMat = new THREE.MeshBasicMaterial({
    map: roadLinesTex,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const linesRibbon = createDynamicRibbon(2, linesMat);

  // 3) Bermas pavimentadas izquierda y derecha (±6m .. ±9.8m)
  const shoulderMat = new THREE.MeshStandardMaterial({
    color: 0x181D29,
    roughness: 0.88,
    metalness: 0.06,
  });
  const shoulderLeft = createDynamicRibbon(2, shoulderMat);
  const shoulderRight = createDynamicRibbon(2, shoulderMat);

  // 4) Barreras New Jersey de hormigón continuas a ambos lados (4 vértices de sección transversal)
  const barrierMat = new THREE.MeshStandardMaterial({
    color: 0x525B6B,
    roughness: 0.78,
    metalness: 0.08,
  });
  const barrierLeft = createDynamicRibbon(4, barrierMat);
  const barrierRight = createDynamicRibbon(4, barrierMat);

  // 5) Bóveda 3D del Túnel Zapata / Lo Prado (sección en arco de 7 vértices)
  const tunnelMat = new THREE.MeshStandardMaterial({
    color: 0x1A1F2B,
    roughness: 0.86,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const tunnelVault = createDynamicRibbon(7, tunnelMat);

  // Bandas reflectantes continuas dentro del túnel (blanca izquierda, roja/ámbar derecha)
  const tunnelStripLeft = createDynamicRibbon(2, new THREE.MeshBasicMaterial({ color: 0xE2E8F0, side: THREE.DoubleSide }));
  const tunnelStripRight = createDynamicRibbon(2, new THREE.MeshBasicMaterial({ color: 0xFF3B30, side: THREE.DoubleSide }));

  // ---------------------------------------------------------------------------
  // C) INSTANCED MESHES (PROPS REPETITIVOS CHILENOS — ≤ 75 DRAW CALLS TOTALES)
  // ---------------------------------------------------------------------------
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  // 1) Tachas reflectantes (ojos de gato) a ambos bordes
  const MAX_STUDS = 90;
  const studMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.18, 0.09, 0.24),
    new THREE.MeshBasicMaterial({ color: 0xFFFFFF }),
    MAX_STUDS
  );
  studMesh.frustumCulled = false;
  scene.add(studMesh);

  // 2) Faroles de autopista / puerto (postes + luminarias emisivas)
  const MAX_LAMPS = 56;
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.4 });
  const lampPoleMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.16, 9.2, 6), lampPoleMat, MAX_LAMPS);
  const lampHeadMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.8, 0.22, 0.45),
    new THREE.MeshBasicMaterial({ color: 0xFFD08A }),
    MAX_LAMPS
  );
  lampPoleMesh.frustumCulled = false;
  lampHeadMesh.frustumCulled = false;
  scene.add(lampPoleMesh, lampHeadMesh);

  // Pool de Sprites de halo para faroles cercanos (simula luz real sin PointLights costosos)
  const LAMP_HALO_POOL = 20;
  const lampHalos = [];
  for (let i = 0; i < LAMP_HALO_POOL; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: amberGlowTex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    sp.visible = false;
    scene.add(sp);
    lampHalos.push(sp);
  }

  // 3) Edificios / casas porteñas de Cerro Alegre (mapeadas con valpo_facades_sheet.jpg)
  const MAX_HOUSES = 64;
  const houseMat = new THREE.MeshStandardMaterial({
    map: facadesTex,
    emissiveMap: facadesTex,
    emissive: 0xFFD28A,
    emissiveIntensity: 0.42,
    roughness: 0.72,
    metalness: 0.08,
  });
  const houseMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(8.5, 11.5, 9.5), houseMat, MAX_HOUSES);
  houseMesh.frustumCulled = false;
  scene.add(houseMesh);

  // 4) Contenedores marítimos (Puerto de Valparaíso S1 / S5)
  const MAX_CONTAINERS = 54;
  const containerMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(3.2, 2.7, 11.5),
    new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.65, metalness: 0.35 }),
    MAX_CONTAINERS
  );
  containerMesh.frustumCulled = false;
  scene.add(containerMesh);

  // 5) Grúas pórtico portuarias altas (torres + plumas amarillas/óxido)
  const MAX_CRANES = 14;
  const craneMat = new THREE.MeshStandardMaterial({ color: 0xD98A1A, metalness: 0.55, roughness: 0.42 });
  const craneTowerMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 28, 3.2), craneMat, MAX_CRANES);
  const craneBoomMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(24, 1.8, 2.2), craneMat, MAX_CRANES);
  craneTowerMesh.frustumCulled = false;
  craneBoomMesh.frustumCulled = false;
  scene.add(craneTowerMesh, craneBoomMesh);

  // 6) Palmeras costeras (tronco + copa estilizada oscura)
  const MAX_PALMS = 32;
  const palmTrunkMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.22, 0.34, 8.5, 6),
    new THREE.MeshStandardMaterial({ color: 0x3A2E2A, roughness: 0.9 }),
    MAX_PALMS
  );
  const palmCrownMesh = new THREE.InstancedMesh(
    new THREE.ConeGeometry(2.8, 2.2, 7),
    new THREE.MeshStandardMaterial({ color: 0x13382E, roughness: 0.85 }),
    MAX_PALMS
  );
  palmTrunkMesh.frustumCulled = false;
  palmCrownMesh.frustumCulled = false;
  scene.add(palmTrunkMesh, palmCrownMesh);

  // 7) Chevrons reflectantes amarillo/negro de curva (incluyendo S3 Túnel)
  const MAX_CHEVRONS = 24;
  const chevRightMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.4, 1.4, 0.14),
    new THREE.MeshStandardMaterial({
      map: chevronRightTex,
      emissiveMap: chevronRightTex,
      emissive: 0xFACC15,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    }),
    MAX_CHEVRONS
  );
  const chevLeftMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.4, 1.4, 0.14),
    new THREE.MeshStandardMaterial({
      map: chevronLeftTex,
      emissiveMap: chevronLeftTex,
      emissive: 0xFACC15,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    }),
    MAX_CHEVRONS
  );
  chevRightMesh.frustumCulled = false;
  chevLeftMesh.frustumCulled = false;
  scene.add(chevRightMesh, chevLeftMesh);

  // 8) Luminarias de sodio ámbar y ventiladores axiales del Túnel Zapata (S3)
  const MAX_TUNNEL_LIGHTS = 36;
  const tunnelLightMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(2.8, 0.25, 0.9),
    new THREE.MeshBasicMaterial({ color: 0xFFAF45 }),
    MAX_TUNNEL_LIGHTS
  );
  const tunnelFanMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.65, 0.65, 1.8, 10),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.4 }),
    16
  );
  tunnelLightMesh.frustumCulled = false;
  tunnelFanMesh.frustumCulled = false;
  scene.add(tunnelLightMesh, tunnelFanMesh);

  // ---------------------------------------------------------------------------
  // D) LANDMARKS ESPECIALES CHILENOS (TAG, SEÑALES MOP VERDES, ASCENSOR, META)
  // ---------------------------------------------------------------------------
  const tagTex = createTagBannerTexture();
  const finishBannerTex = createFinishBannerTexture();

  const tagSegments = [1320, 1520, 1690]; // 3 Pórticos TAG monumentales en Bajada Ruta 68 (S4)
  const tagGantries = tagSegments.map((segIdx) => {
    const g = createTagGantryAssembly(tagTex);
    scene.add(g);
    return { segIdx, mesh: g };
  });

  const startGantry = createStartFinishGantry(finishBannerTex);
  scene.add(startGantry.group);

  const funicular = createFunicularAssembly();
  scene.add(funicular.group);
  const FUNICULAR_SEG = 560; // Sector 2 Subida Cerro Alegre

  // Letreros verdes reales del MOP Chile ubicados en puntos estratégicos de los 5 sectores
  const mopDefinitions = [
    { segIdx: 120, side: 1, tex: createMopSignTexture('AV. ERRÁZURIZ', 'PUERTO VALPARAÍSO') },
    { segIdx: 395, side: -1, tex: createMopSignTexture('CERRO ALEGRE', 'PRECAUCIÓN CURVAS') },
    { segIdx: 845, side: 1, tex: createMopSignTexture('TÚNEL ZAPATA · RUTA 68', 'ENCIENDA LUCES') },
    { segIdx: 1255, side: 1, tex: createMopSignTexture('SANTIAGO 85 KM', 'AUTOPISTA RUTA 68') },
    { segIdx: 1620, side: -1, tex: createMopSignTexture('COSTANERA NORTE', 'VIÑA DEL MAR ↗') },
    { segIdx: 1875, side: -1, tex: createMopSignTexture('VALPARAÍSO CENTRO', 'RECTA DEL MUELLE') },
  ];
  const mopSigns = mopDefinitions.map((d) => {
    const mesh = createMopSignAssembly(d.tex);
    scene.add(mesh);
    return { segIdx: d.segIdx, side: d.side, mesh };
  });

  // ---------------------------------------------------------------------------
  // E) BUFFERS DE ESPINA 3D REUTILIZABLES (PARA POSICIONAR AUTOS Y PROPS CON EXACTITUD)
  // ---------------------------------------------------------------------------
  const spineX = new Float32Array(vertRows);
  const spineY = new Float32Array(vertRows);
  const spineZ = new Float32Array(vertRows);
  const spineYaw = new Float32Array(vertRows);
  const spinePitch = new Float32Array(vertRows);
  const spineSegIdx = new Int32Array(vertRows);

  const CONTAINER_COLORS = [0x1E3A8A, 0x991B1B, 0x166534, 0xB45309, 0x334155];
  let currentSantiagoBlend = 0;
  let lastFrac = 0;

  /**
   * Mapea cualquier entidad (auto/rival/interceptor) del espacio track (z, x) al espacio 3D de la espina visible.
   */
  function sampleWorldPose(entityZ, entityX, playerZ) {
    const segLen = track.segmentLength;
    const totalLen = track.trackLength;
    let dz = entityZ - playerZ;
    if (dz > totalLen * 0.5) dz -= totalLen;
    else if (dz < -totalLen * 0.5) dz += totalLen;

    const deltaSegs = dz / segLen; // positivo = delante del jugador
    // + lastFrac alinea exactamente z = 0 con el jugador (elimina jitter de 1.9 m, BUG-3D-02)
    const rowFloat = ENV_CONSTANTS.BEHIND_SEGS + lastFrac + deltaSegs;
    if (rowFloat < 0 || rowFloat >= TOTAL_RIBBON_SEGS - 1) return null;

    const r0 = Math.floor(rowFloat);
    const t = rowFloat - r0;
    const cx = spineX[r0] + (spineX[r0 + 1] - spineX[r0]) * t;
    const cy = spineY[r0] + (spineY[r0 + 1] - spineY[r0]) * t;
    const cz = spineZ[r0] + (spineZ[r0 + 1] - spineZ[r0]) * t;
    const yaw = spineYaw[r0] + (spineYaw[r0 + 1] - spineYaw[r0]) * t;
    const pitch = spinePitch[r0] + (spinePitch[r0 + 1] - spinePitch[r0]) * t;

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const latM = entityX * ENV_CONSTANTS.ROAD_HALF_W;

    return {
      x: cx + cosY * latM,
      y: cy,
      z: cz - sinY * latM,
      yaw,
      pitch,
    };
  }

  /**
   * Actualiza la cinta de carretera 3D, cielo panorámico, niebla, túnel y props instanciados.
   */
  function update({ playerZ, playerX, skyYaw, time, countdownStep = -1, dt = 0.016 }) {
    const segs = track.segments;
    const totalSegs = track.totalSegments;
    const segLen = track.segmentLength;
    const segLenM = ENV_CONSTANTS.SEG_LEN_M;
    const yScale = ENV_CONSTANTS.Y_SCALE;
    const curveScale = ENV_CONSTANTS.CURVE_SCALE;

    const pSegIdx = wrapSegIndex(playerZ, segLen, totalSegs);
    const frac = (((playerZ % segLen) + segLen) % segLen) / segLen;
    lastFrac = frac;
    const pSeg = segs[pSegIdx];
    const playerBaseY = (pSeg.p1.y + (pSeg.p2.y - pSeg.p1.y) * frac) * yScale;

    // 1) Calcular espina 3D desde BEHIND_SEGS atrás hasta AHEAD_SEGS adelante (suave C1 sin escalón en pendientes)
    const originRow = ENV_CONSTANTS.BEHIND_SEGS;
    spineX[originRow] = 0;
    spineY[originRow] = pSeg.p1.y * yScale - playerBaseY;
    spineZ[originRow] = frac * segLenM;
    spineSegIdx[originRow] = pSegIdx;

    // Hacia adelante (originRow + 1 .. TOTAL_RIBBON_SEGS)
    let cx = 0;
    let dx = -(pSeg.curve * frac) * curveScale;
    for (let k = 1; k <= ENV_CONSTANTS.AHEAD_SEGS; k++) {
      const r = originRow + k;
      const sIdx = (pSegIdx + k) % totalSegs;
      const seg = segs[sIdx];
      cx += dx;
      dx += seg.curve * curveScale;

      spineX[r] = cx;
      spineY[r] = seg.p1.y * yScale - playerBaseY;
      spineZ[r] = -(k - frac) * segLenM;
      spineSegIdx[r] = sIdx;
    }

    // Hacia atrás (originRow - 1 .. 0)
    let bx = 0;
    let bdx = (pSeg.curve * frac) * curveScale;
    for (let k = 1; k <= ENV_CONSTANTS.BEHIND_SEGS; k++) {
      const r = originRow - k;
      const sIdx = ((pSegIdx - k) % totalSegs + totalSegs) % totalSegs;
      const seg = segs[sIdx];
      bx += bdx;
      bdx += seg.curve * curveScale;

      spineX[r] = bx;
      spineY[r] = seg.p1.y * yScale - playerBaseY;
      spineZ[r] = (k + frac) * segLenM;
      spineSegIdx[r] = sIdx;
    }

    // Tangentes yaw & pitch
    for (let r = 0; r < vertRows; r++) {
      const rNext = Math.min(vertRows - 1, r + 1);
      const rPrev = Math.max(0, r - 1);
      const dz = spineZ[rNext] - spineZ[rPrev];
      const dxT = spineX[rNext] - spineX[rPrev];
      const dyT = spineY[rNext] - spineY[rPrev];
      spineYaw[r] = Math.atan2(-dxT, -dz); // 0 mirando hacia -Z
      spinePitch[r] = Math.atan2(dyT, Math.hypot(dxT, dz));
    }

    // 2) Actualizar Buffers de Carretera, Líneas, Bermas, New Jersey y Túnel Zapata (0 allocations!)
    const roadW = ENV_CONSTANTS.ROAD_HALF_W;
    const shW = ENV_CONSTANTS.SHOULDER_HALF_W;
    const tunW = ENV_CONSTANTS.TUNNEL_HALF_W;
    const tunH = ENV_CONSTANTS.TUNNEL_HEIGHT;

    const aPos = asphaltRibbon.positions;
    const aUv = asphaltRibbon.uvs;
    const lPos = linesRibbon.positions;
    const lUv = linesRibbon.uvs;
    const slPos = shoulderLeft.positions;
    const srPos = shoulderRight.positions;
    const blPos = barrierLeft.positions;
    const brPos = barrierRight.positions;
    const tPos = tunnelVault.positions;
    const tslPos = tunnelStripLeft.positions;
    const tsrPos = tunnelStripRight.positions;

    // Perfil transversal New Jersey (4 puntos: base int, tope int, tope ext, base ext)
    const njDx = [0, 0.14, 0.44, 0.56];
    const njDy = [0, 0.92, 0.92, 0];

    let firstTunnelRow = -1;
    let lastTunnelRow = -1;

    for (let r = 0; r < vertRows; r++) {
      const sIdx = spineSegIdx[r];
      const seg = segs[sIdx];
      const x = spineX[r];
      const y = spineY[r];
      const z = spineZ[r];
      const cosY = Math.cos(spineYaw[r]);
      const sinY = Math.sin(spineYaw[r]);
      const vAsphalt = (sIdx * segLenM) / 9.0;
      const vLines = (sIdx * segLenM) / 7.5;

      // Calzada principal (-roadW .. +roadW)
      const i2 = r * 6;
      const u2 = r * 4;
      aPos[i2 + 0] = x - cosY * roadW;
      aPos[i2 + 1] = y;
      aPos[i2 + 2] = z + sinY * roadW;
      aPos[i2 + 3] = x + cosY * roadW;
      aPos[i2 + 4] = y;
      aPos[i2 + 5] = z - sinY * roadW;
      aUv[u2 + 0] = 0; aUv[u2 + 1] = vAsphalt;
      aUv[u2 + 2] = 1; aUv[u2 + 3] = vAsphalt;

      // Líneas viales (+0.02 m sobre asfalto)
      lPos[i2 + 0] = aPos[i2 + 0]; lPos[i2 + 1] = y + 0.02; lPos[i2 + 2] = aPos[i2 + 2];
      lPos[i2 + 3] = aPos[i2 + 3]; lPos[i2 + 4] = y + 0.02; lPos[i2 + 5] = aPos[i2 + 5];
      lUv[u2 + 0] = 0; lUv[u2 + 1] = vLines;
      lUv[u2 + 2] = 1; lUv[u2 + 3] = vLines;

      // Bermas
      const outerSh = seg.isTunnel ? tunW : shW;
      slPos[i2 + 0] = x - cosY * outerSh; slPos[i2 + 1] = y - 0.02; slPos[i2 + 2] = z + sinY * outerSh;
      slPos[i2 + 3] = aPos[i2 + 0];       slPos[i2 + 4] = y - 0.01; slPos[i2 + 5] = aPos[i2 + 2];

      srPos[i2 + 0] = aPos[i2 + 3];       srPos[i2 + 1] = y - 0.01; srPos[i2 + 2] = aPos[i2 + 5];
      srPos[i2 + 3] = x + cosY * outerSh; srPos[i2 + 4] = y - 0.02; srPos[i2 + 5] = z - sinY * outerSh;

      // Barreras New Jersey (en túnel pegadas a la pared, en abierto en ±9.6 m)
      const bOff = seg.isTunnel ? tunW - 0.4 : shW;
      const i4 = r * 12;
      for (let c = 0; c < 4; c++) {
        // Izquierda (desde exterior hacia interior para winding)
        const offL = -(bOff + njDx[3 - c]);
        blPos[i4 + c * 3 + 0] = x + cosY * offL;
        blPos[i4 + c * 3 + 1] = y + njDy[3 - c];
        blPos[i4 + c * 3 + 2] = z - sinY * offL;

        // Derecha
        const offR = bOff + njDx[c];
        brPos[i4 + c * 3 + 0] = x + cosY * offR;
        brPos[i4 + c * 3 + 1] = y + njDy[c];
        brPos[i4 + c * 3 + 2] = z - sinY * offR;
      }

      // Bóveda del Túnel Zapata (S3): registrar rango contiguo para setDrawRange (0 pared en entrada/salida, BUG-3D-01)
      const i7 = r * 21;
      if (seg.isTunnel) {
        if (firstTunnelRow === -1) firstTunnelRow = r;
        lastTunnelRow = r;
        for (let a = 0; a < 7; a++) {
          const theta = Math.PI - (a / 6) * Math.PI; // PI (izq) -> 0 (der)
          const ox = Math.cos(theta) * tunW;
          const oy = Math.sin(theta) * tunH;
          tPos[i7 + a * 3 + 0] = x + cosY * ox;
          tPos[i7 + a * 3 + 1] = y + oy;
          tPos[i7 + a * 3 + 2] = z - sinY * ox;
        }
        const stripOff = tunW - 0.12;
        tslPos[i2 + 0] = x - cosY * stripOff; tslPos[i2 + 1] = y + 0.92; tslPos[i2 + 2] = z + sinY * stripOff;
        tslPos[i2 + 3] = x - cosY * stripOff; tslPos[i2 + 4] = y + 1.12; tslPos[i2 + 5] = z + sinY * stripOff;

        tsrPos[i2 + 0] = x + cosY * stripOff; tsrPos[i2 + 1] = y + 0.92; tsrPos[i2 + 2] = z - sinY * stripOff;
        tsrPos[i2 + 3] = x + cosY * stripOff; tsrPos[i2 + 4] = y + 1.12; tsrPos[i2 + 5] = z - sinY * stripOff;
      } else {
        for (let a = 0; a < 7; a++) {
          tPos[i7 + a * 3 + 0] = x;
          tPos[i7 + a * 3 + 1] = y - 60;
          tPos[i7 + a * 3 + 2] = z;
        }
        // Corregido: escribir siempre (x, y - 60, z) sin corromper Z con X
        tslPos[i2 + 0] = x; tslPos[i2 + 1] = y - 60; tslPos[i2 + 2] = z;
        tslPos[i2 + 3] = x; tslPos[i2 + 4] = y - 60; tslPos[i2 + 5] = z;
        tsrPos[i2 + 0] = x; tsrPos[i2 + 1] = y - 60; tsrPos[i2 + 2] = z;
        tsrPos[i2 + 3] = x; tsrPos[i2 + 4] = y - 60; tsrPos[i2 + 5] = z;
      }
    }

    // Aplicar setDrawRange estricto sobre el bloque contiguo del túnel (0 triángulos de tapa en entrada/salida)
    const hasTunnelSpan = firstTunnelRow >= 0 && lastTunnelRow > firstTunnelRow;
    if (hasTunnelSpan) {
      const spanRows = lastTunnelRow - firstTunnelRow;
      tunnelVault.mesh.visible = true;
      tunnelVault.geo.setDrawRange(firstTunnelRow * 36, spanRows * 36);
      tunnelStripLeft.mesh.visible = true;
      tunnelStripLeft.geo.setDrawRange(firstTunnelRow * 6, spanRows * 6);
      tunnelStripRight.mesh.visible = true;
      tunnelStripRight.geo.setDrawRange(firstTunnelRow * 6, spanRows * 6);
    } else {
      tunnelVault.mesh.visible = false;
      tunnelVault.geo.setDrawRange(0, 0);
      tunnelStripLeft.mesh.visible = false;
      tunnelStripLeft.geo.setDrawRange(0, 0);
      tunnelStripRight.mesh.visible = false;
      tunnelStripRight.geo.setDrawRange(0, 0);
    }

    asphaltRibbon.geo.attributes.position.needsUpdate = true;
    asphaltRibbon.geo.attributes.uv.needsUpdate = true;
    asphaltRibbon.geo.computeVertexNormals();
    linesRibbon.geo.attributes.position.needsUpdate = true;
    linesRibbon.geo.attributes.uv.needsUpdate = true;
    shoulderLeft.geo.attributes.position.needsUpdate = true;
    shoulderRight.geo.attributes.position.needsUpdate = true;
    shoulderLeft.geo.computeVertexNormals();
    shoulderRight.geo.computeVertexNormals();
    barrierLeft.geo.attributes.position.needsUpdate = true;
    barrierRight.geo.attributes.position.needsUpdate = true;
    barrierLeft.geo.computeVertexNormals();
    barrierRight.geo.computeVertexNormals();
    tunnelVault.geo.attributes.position.needsUpdate = true;
    if (hasTunnelSpan) tunnelVault.geo.computeVertexNormals();
    tunnelStripLeft.geo.attributes.position.needsUpdate = true;
    tunnelStripRight.geo.attributes.position.needsUpdate = true;

    // 3) Actualizar Cielo Panorámico + Cross-Fade Valparaíso ↔ Santiago/Cordillera (Sector 4)
    skyGroup.position.set(playerX * roadW * 0.35, 0, 0);
    valpoCyl.rotation.y = skyYaw;
    santiagoCyl.rotation.y = skyYaw;

    const targetSantiago = pSeg.sectorId === 4 ? 1.0 : 0.0;
    currentSantiagoBlend += (targetSantiago - currentSantiagoBlend) * clamp(dt * 1.4, 0, 1);
    santiagoCylMat.opacity = currentSantiagoBlend;
    santiagoCyl.visible = currentSantiagoBlend > 0.01;

    // Oscurecer niebla suavemente dentro del Túnel Zapata (S3)
    if (scene.fog) {
      const inTunnel = Boolean(pSeg.isTunnel);
      scene.fog.color.lerp(tmpColor.setHex(inTunnel ? 0x07090F : 0x0B1020), clamp(dt * 4, 0, 1));
      scene.fog.density += ((inTunnel ? 0.0062 : 0.0038) - scene.fog.density) * clamp(dt * 4, 0, 1);
    }

    // 4) Poblar InstancedMeshes y Landmarks especiales a lo largo de la espina visible
    let studCount = 0;
    let lampCount = 0;
    let haloIdx = 0;
    let houseCount = 0;
    let containerCount = 0;
    let craneCount = 0;
    let palmCount = 0;
    let chevRCount = 0;
    let chevLCount = 0;
    let tunLightCount = 0;
    let tunFanCount = 0;

    // Ocultar landmarks especiales antes de reubicar los que entren en ventana
    startGantry.group.visible = false;
    funicular.group.visible = false;
    for (let i = 0; i < tagGantries.length; i++) tagGantries[i].mesh.visible = false;
    for (let i = 0; i < mopSigns.length; i++) mopSigns[i].mesh.visible = false;

    const placeAt = (r, lateralM, yOff, yawExtra = 0) => {
      const cosY = Math.cos(spineYaw[r]);
      const sinY = Math.sin(spineYaw[r]);
      dummy.position.set(
        spineX[r] + cosY * lateralM,
        spineY[r] + yOff,
        spineZ[r] - sinY * lateralM
      );
      dummy.rotation.set(0, spineYaw[r] + yawExtra, 0);
      dummy.scale.set(1, 1, 1);
    };

    for (let r = 2; r < TOTAL_RIBBON_SEGS; r++) {
      const sIdx = spineSegIdx[r];
      const seg = segs[sIdx];
      const cosY = Math.cos(spineYaw[r]);
      const sinY = Math.sin(spineYaw[r]);

      // Tachas reflectantes cada 5 segmentos (~10 m)
      if (sIdx % 5 === 0 && studCount + 2 <= MAX_STUDS) {
        const stOff = roadW + 0.25;
        placeAt(r, -stOff, 0.05);
        dummy.updateMatrix();
        studMesh.setMatrixAt(studCount, dummy.matrix);
        studMesh.setColorAt(studCount, tmpColor.setHex(0xFFB703));
        studCount++;

        placeAt(r, stOff, 0.05);
        dummy.updateMatrix();
        studMesh.setMatrixAt(studCount, dummy.matrix);
        studMesh.setColorAt(studCount, tmpColor.setHex(0xE2E8F0));
        studCount++;
      }

      // Luminarias de sodio y ventiladores dentro del Túnel Zapata (S3)
      if (seg.isTunnel) {
        if (sIdx % 12 === 0 && tunLightCount < MAX_TUNNEL_LIGHTS) {
          placeAt(r, 0, tunH - 0.35);
          dummy.updateMatrix();
          tunnelLightMesh.setMatrixAt(tunLightCount++, dummy.matrix);

          if (haloIdx < LAMP_HALO_POOL && r >= originRow - 2 && r < originRow + 85) {
            const sp = lampHalos[haloIdx++];
            sp.visible = true;
            sp.material.map = amberGlowTex;
            sp.material.opacity = 0.65;
            sp.position.set(spineX[r], spineY[r] + tunH - 0.7, spineZ[r]);
            sp.scale.set(6.5, 3.5, 1);
          }
        }
        if (sIdx % 36 === 18 && tunFanCount < 16) {
          placeAt(r, 0, tunH - 1.15);
          dummy.rotation.set(Math.PI * 0.5, spineYaw[r], 0);
          dummy.updateMatrix();
          tunnelFanMesh.setMatrixAt(tunFanCount++, dummy.matrix);
        }
      }

      // Pórtico de Meta en seg 2
      if (sIdx === 2) {
        startGantry.group.visible = true;
        startGantry.group.position.set(spineX[r], spineY[r], spineZ[r]);
        startGantry.group.rotation.set(0, spineYaw[r], 0);
        startGantry.setCountdownLights(countdownStep);
      }

      // Ascensor Porteño animado en S2 (seg 560)
      if (sIdx === FUNICULAR_SEG) {
        funicular.group.visible = true;
        funicular.group.position.set(spineX[r] - cosY * 22, spineY[r] + 1, spineZ[r] + sinY * 22);
        funicular.group.rotation.set(0, spineYaw[r] + 0.35, 0);
        const carT = 0.5 + 0.5 * Math.sin(time * 0.45);
        funicular.car.position.set(0, 3.2 + carT * 10.5, 7.0 - carT * 13.5);
      }

      // Pórticos TAG (Telepeaje) en Bajada Ruta 68 (S4)
      for (let t = 0; t < tagGantries.length; t++) {
        if (tagGantries[t].segIdx === sIdx) {
          const g = tagGantries[t].mesh;
          g.visible = true;
          g.position.set(spineX[r], spineY[r], spineZ[r]);
          g.rotation.set(0, spineYaw[r], 0);
        }
      }

      // Letreros Verdes Oficiales del MOP Chile
      for (let m = 0; m < mopSigns.length; m++) {
        if (mopSigns[m].segIdx === sIdx) {
          const ms = mopSigns[m];
          const mOff = ms.side * 12.2;
          ms.mesh.visible = true;
          ms.mesh.position.set(spineX[r] + cosY * mOff, spineY[r], spineZ[r] - sinY * mOff);
          ms.mesh.rotation.set(0, spineYaw[r], 0);
        }
      }

      // Props registrados en track.js (faroles, casas porteñas, contenedores, grúas, palmeras, chevrons)
      const props = seg.props;
      for (let k = 0; k < props.length; k++) {
        const pr = props[k];
        const latM = pr.offset * roadW;

        if (pr.type === 'lamp' && lampCount < MAX_LAMPS) {
          const lOff = Math.sign(pr.offset || 1) * 10.4;
          placeAt(r, lOff, 4.6);
          dummy.updateMatrix();
          lampPoleMesh.setMatrixAt(lampCount, dummy.matrix);

          placeAt(r, lOff - Math.sign(lOff) * 1.1, 9.1);
          dummy.updateMatrix();
          lampHeadMesh.setMatrixAt(lampCount, dummy.matrix);
          lampCount++;

          if (haloIdx < LAMP_HALO_POOL && r >= originRow && r < originRow + 95) {
            const sp = lampHalos[haloIdx++];
            sp.visible = true;
            sp.material.map = seg.sectorId === 4 || seg.sectorId === 5 ? coolGlowTex : amberGlowTex;
            sp.material.opacity = 0.72;
            const hx = spineX[r] + cosY * (lOff - Math.sign(lOff) * 1.1);
            const hz = spineZ[r] - sinY * (lOff - Math.sign(lOff) * 1.1);
            sp.position.set(hx, spineY[r] + 8.9, hz);
            sp.scale.set(5.2, 5.2, 1);
          }
        } else if (pr.type === 'house' && houseCount < MAX_HOUSES) {
          const hOff = Math.sign(pr.offset || 1) * 16.5;
          const hScaleY = 0.8 + ((sIdx * 17 + k * 7) % 6) * 0.16;
          placeAt(r, hOff, 5.75 * hScaleY - 0.5);
          dummy.scale.set(1.0 + ((sIdx % 3) * 0.15), hScaleY, 1.0);
          dummy.updateMatrix();
          houseMesh.setMatrixAt(houseCount++, dummy.matrix);
        } else if (pr.type === 'container' && containerCount < MAX_CONTAINERS) {
          const cOff = Math.sign(pr.offset || 1) * 15.2;
          const stacks = (sIdx % 2) + 1;
          for (let lv = 0; lv < stacks && containerCount < MAX_CONTAINERS; lv++) {
            placeAt(r, cOff, 1.35 + lv * 2.75);
            dummy.updateMatrix();
            containerMesh.setMatrixAt(containerCount, dummy.matrix);
            containerMesh.setColorAt(containerCount, tmpColor.setHex(CONTAINER_COLORS[(sIdx + lv) % CONTAINER_COLORS.length]));
            containerCount++;
          }
        } else if (pr.type === 'crane' && craneCount < MAX_CRANES) {
          const crOff = Math.sign(pr.offset || 1) * 22.0;
          placeAt(r, crOff, 14.0);
          dummy.updateMatrix();
          craneTowerMesh.setMatrixAt(craneCount, dummy.matrix);

          placeAt(r, crOff - Math.sign(crOff) * 7.5, 25.5);
          dummy.updateMatrix();
          craneBoomMesh.setMatrixAt(craneCount, dummy.matrix);
          craneCount++;
        } else if (pr.type === 'palm' && palmCount < MAX_PALMS) {
          const pOff = Math.sign(pr.offset || 1) * 13.8;
          placeAt(r, pOff, 4.2);
          dummy.updateMatrix();
          palmTrunkMesh.setMatrixAt(palmCount, dummy.matrix);

          placeAt(r, pOff, 8.6);
          dummy.updateMatrix();
          palmCrownMesh.setMatrixAt(palmCount, dummy.matrix);
          palmCount++;
        } else if (pr.type === 'chevron_right' && chevRCount < MAX_CHEVRONS) {
          const chOff = seg.isTunnel ? Math.sign(pr.offset || -1) * (tunW - 0.45) : latM;
          placeAt(r, chOff, 1.85);
          dummy.updateMatrix();
          chevRightMesh.setMatrixAt(chevRCount++, dummy.matrix);
        } else if (pr.type === 'chevron_left' && chevLCount < MAX_CHEVRONS) {
          const chOff = seg.isTunnel ? Math.sign(pr.offset || 1) * (tunW - 0.45) : latM;
          placeAt(r, chOff, 1.85);
          dummy.updateMatrix();
          chevLeftMesh.setMatrixAt(chevLCount++, dummy.matrix);
        }
      }
    }

    // Ocultar halos sobrantes y aplicar conteo real de instancias
    for (let i = haloIdx; i < LAMP_HALO_POOL; i++) lampHalos[i].visible = false;

    studMesh.count = studCount;
    studMesh.instanceMatrix.needsUpdate = true;
    if (studMesh.instanceColor) studMesh.instanceColor.needsUpdate = true;

    lampPoleMesh.count = lampCount;
    lampPoleMesh.instanceMatrix.needsUpdate = true;
    lampHeadMesh.count = lampCount;
    lampHeadMesh.instanceMatrix.needsUpdate = true;

    houseMesh.count = houseCount;
    houseMesh.instanceMatrix.needsUpdate = true;

    containerMesh.count = containerCount;
    containerMesh.instanceMatrix.needsUpdate = true;
    if (containerMesh.instanceColor) containerMesh.instanceColor.needsUpdate = true;

    craneTowerMesh.count = craneCount;
    craneTowerMesh.instanceMatrix.needsUpdate = true;
    craneBoomMesh.count = craneCount;
    craneBoomMesh.instanceMatrix.needsUpdate = true;

    palmTrunkMesh.count = palmCount;
    palmTrunkMesh.instanceMatrix.needsUpdate = true;
    palmCrownMesh.count = palmCount;
    palmCrownMesh.instanceMatrix.needsUpdate = true;

    chevRightMesh.count = chevRCount;
    chevRightMesh.instanceMatrix.needsUpdate = true;
    chevLeftMesh.count = chevLCount;
    chevLeftMesh.instanceMatrix.needsUpdate = true;

    tunnelLightMesh.count = tunLightCount;
    tunnelLightMesh.instanceMatrix.needsUpdate = true;
    tunnelFanMesh.count = tunFanCount;
    tunnelFanMesh.instanceMatrix.needsUpdate = true;

    return {
      playerPose: {
        x: playerX * roadW,
        y: 0,
        z: 0,
        yaw: spineYaw[originRow],
        pitch: spinePitch[originRow],
      },
      inTunnel: Boolean(pSeg.isTunnel),
      sectorId: pSeg.sectorId,
    };
  }

  return {
    update,
    sampleWorldPose,
  };
}
