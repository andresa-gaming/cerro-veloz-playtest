/**
 * Cerro Veloz: Ruta Nocturna — Fábrica de Autos 3D Realistas (.glb + PBR Three.js r170)
 * Fase 1.6: Modelos 3D reales de autos deportivos decodificados localmente con Draco/WebP (0 CDNs):
 *  - toro        : Nissan Skyline GT-R R34    (./assets/models/skyline_r34.glb)
 *  - condor      : Ferrari 458 Italia         (./assets/models/ferrari_458.glb)
 *  - centella    : Porsche 911 GT3 RS         (./assets/models/porsche_gt3rs.glb)
 *  - interceptor : Mustang GT Interceptor     (./assets/models/mustang_gt.glb)
 */

import * as THREE from '../vendor/three.module.min.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { DRACOLoader } from '../vendor/DRACOLoader.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

// -----------------------------------------------------------------------------
// 1. CATÁLOGO PBR DE PINTURAS Y NEÓN (100% COMPATIBLE CON ALIAS v1)
// -----------------------------------------------------------------------------

export const PAINT_CATALOG = [
  { id: 'skyline_silver', alias: null, name: 'Plata Skyline R34', hex: '#C4CDD8', metalness: 0.82, roughness: 0.18 },
  { id: 'bayside_blue', alias: 'azul_pacifico', name: 'Bayside Blue', hex: '#0D47A1', metalness: 0.78, roughness: 0.19 },
  { id: 'crimson_pearl', alias: 'rojo_ascensor', name: 'Crimson Pearl', hex: '#A51C28', metalness: 0.74, roughness: 0.20 },
  { id: 'pearl_white', alias: 'blanco_niebla', name: 'Pearl White', hex: '#E8EDF4', metalness: 0.36, roughness: 0.16 },
  { id: 'midnight_purple', alias: 'magenta_puerto', name: 'Midnight Purple', hex: '#34155C', metalness: 0.84, roughness: 0.18 },
  { id: 'gunmetal_metallic', alias: 'negro_asfalto', name: 'Gunmetal Metallic', hex: '#333B4A', metalness: 0.86, roughness: 0.22 },
  { id: 'sunburst_amber', alias: 'amarillo_trole', name: 'Sunburst Amber', hex: '#E07D0A', metalness: 0.76, roughness: 0.19 },
];

export const NEON_CATALOG = [
  { id: 'off', name: 'Apagado', hex: null },
  { id: 'cian', name: 'Cian Eléctrico', hex: '#00D8FF' },
  { id: 'fucsia', name: 'Fucsia Neón', hex: '#E61E6E' },
  { id: 'ambar', name: 'Ámbar Sodio', hex: '#F59E0B' },
  { id: 'lima', name: 'Lima Turbo', hex: '#22D45E' },
  { id: 'violeta', name: 'Violeta Nocturno', hex: '#8B5CF6' },
  { id: 'blanco', name: 'Blanco Xenón', hex: '#DCEEFF' },
];

const PAINT_LOOKUP = new Map();
for (const p of PAINT_CATALOG) {
  PAINT_LOOKUP.set(p.id, p);
  if (p.alias) PAINT_LOOKUP.set(p.alias, p);
}

const NEON_LOOKUP = new Map();
for (const n of NEON_CATALOG) {
  NEON_LOOKUP.set(n.id, n.hex);
}

export function normalizePaintId(idOrHex) {
  if (!idOrHex) return 'skyline_silver';
  const found = PAINT_LOOKUP.get(idOrHex);
  return found ? found.id : idOrHex;
}

export function resolvePaintSpec(idOrHex) {
  if (!idOrHex) return PAINT_CATALOG[0];
  const found = PAINT_LOOKUP.get(idOrHex);
  if (found) return found;
  if (typeof idOrHex === 'string' && idOrHex.startsWith('#')) {
    return { id: idOrHex, name: 'Custom', hex: idOrHex, metalness: 0.76, roughness: 0.20 };
  }
  return PAINT_CATALOG[0];
}

export function resolveNeonHex(idOrHex) {
  if (!idOrHex || idOrHex === 'off' || idOrHex === 'none') return null;
  if (typeof idOrHex === 'string' && idOrHex.startsWith('#')) return idOrHex;
  return NEON_LOOKUP.get(idOrHex) ?? null;
}

// -----------------------------------------------------------------------------
// 2. CONFIGURACIÓN VERIFICADA DE LOS 4 MODELOS .GLB REALES
//    Orientación objetivo en el motor: frente hacia -Z, trasera hacia +Z, +Y arriba.
// -----------------------------------------------------------------------------

export const CAR_GLB_CONFIG = {
  toro: {
    url: './assets/models/skyline_r34.glb',
    yawOffset: Math.PI, // Frente nativo +Z (HoodPaint +1.54, Spoiler -2.09) -> rotar PI hacia -Z
    targetLength: 4.58,
    maxWidth: 2.18,
    paintMaterials: ['R34_OEMPaint'],
    clearPaintMapMaterials: ['R34_OEMPaint'], // Remueve hoja de decals LBWK para pintura limpia de fábrica
    darkTrimMaterials: ['R34_Coloured'], // Mantiene labios, difusor y cinturones en carbono/negro elegante
    taillightMaterials: ['R34_GlassRed'],
    headlightMaterials: ['R34_LightA'],
    wheelSpinNodes: ['Wheel Front L', 'Wheel Front R', 'Wheel Rear L', 'Wheel Rear R'],
    wheelSteerNodes: ['Calliper Front L', 'Calliper Front R'],
    steerSpace: 'local', // Hijo de Body (+90° X): su +Y local es exactamente +Y mundial
    wheelSpinSign: 1,
    exhaustNormX: [-0.28, 0.28],
    exhaustY: 0.25,
    tailY: 0.66,
    tailNormX: [-0.30, 0.30],
    defaultPaint: 'skyline_silver',
  },
  condor: {
    url: './assets/models/ferrari_458.glb',
    yawOffset: 0, // Frente nativo ya apunta a -Z (lights -1.85, brakes +1.99, wheel_fl -1.16)
    targetLength: 4.53,
    maxWidth: 2.24,
    paintMaterials: ['Body_Color'],
    clearPaintMapMaterials: [],
    darkTrimMaterials: [],
    taillightMaterials: ['Taillight_Glass'],
    headlightMaterials: ['Projector_Glass'],
    wheelSpinNodes: ['rim_fl', 'rim_fr', 'rim_rl', 'rim_rr'],
    wheelSteerNodes: ['wheel_fl', 'wheel_fr'],
    wheelSpinSign: -1,
    exhaustNormX: [-0.07, 0.0, 0.07],
    exhaustY: 0.26,
    tailY: 0.72,
    tailNormX: [-0.31, 0.31],
    defaultPaint: 'crimson_pearl',
  },
  centella: {
    url: './assets/models/porsche_gt3rs.glb',
    yawOffset: Math.PI, // Frente nativo +Z (Hood_Paint +1.30, Taillight -2.03) -> rotar PI hacia -Z
    targetLength: 4.57,
    maxWidth: 2.18,
    paintMaterials: ['Material_Chassis_Paint'],
    clearPaintMapMaterials: [],
    darkTrimMaterials: [],
    taillightMaterials: [
      'Material_Taillight_Brake_Emissive',
      'Material_Taillight_Emissive',
      'Material_Reflector_Red_Static',
    ],
    headlightMaterials: ['Material_Headlight_Emissive'],
    wheelSpinNodes: ['Spin_Node_FL', 'Spin_Node_FR', 'Wheel_R'],
    wheelSteerNodes: ['Wheel_Node_FL', 'Wheel_Node_FR'],
    wheelSpinSign: 1,
    exhaustNormX: [-0.07, 0.07],
    exhaustY: 0.26,
    tailY: 0.74,
    tailNormX: [-0.32, 0.0, 0.32],
    defaultPaint: 'pearl_white',
  },
  interceptor: {
    url: './assets/models/mustang_gt.glb',
    yawOffset: Math.PI, // Frente nativo +Z (BumperF6/GrilleA +0.022, Boot6 -0.023) -> rotar PI hacia -Z
    targetLength: 4.72,
    maxWidth: 2.18,
    mergeStaticByMaterial: true, // Fusiona 409 mallas estáticas -> ~26 draw calls en móvil (BUG-GLB-04)
    paintMaterials: ['FordM_CarPaint_Max_016', 'FordM_CarPaintNormal_Max1'],
    clearPaintMapMaterials: [],
    darkTrimMaterials: [],
    taillightMaterials: ['FordM_LightGlass_Red_Low_006'],
    headlightMaterials: [],
    wheelSpinNodes: [],
    wheelSteerNodes: [],
    wheelSpinSign: 1,
    exhaustNormX: [-0.30, 0.30],
    exhaustY: 0.26,
    tailY: 0.72,
    tailNormX: [-0.32, 0.32],
    defaultPaint: '#101622',
  },
};

// -----------------------------------------------------------------------------
// 3. TEXTURAS Y RECURSOS PROCEDURALES COMPARTIDOS (CREADOS UNA SOLA VEZ)
// -----------------------------------------------------------------------------

let _shared = null;

function makeCanvas(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function getSharedCarResources() {
  if (_shared) return _shared;

  // 1) Sombra de contacto suave bajo chasis (centro exacto (64,64) antes de scale(1,2) -> BUG-3D-03)
  const shadowCanvas = makeCanvas(128, 256);
  let shadowTex = null;
  if (shadowCanvas) {
    const ctx = shadowCanvas.getContext('2d');
    ctx.clearRect(0, 0, 128, 256);
    const g = ctx.createRadialGradient(64, 64, 16, 64, 64, 60);
    g.addColorStop(0, 'rgba(0, 0, 0, 0.90)');
    g.addColorStop(0.55, 'rgba(0, 0, 0, 0.58)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.save();
    ctx.scale(1, 2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.restore();
    shadowTex = new THREE.CanvasTexture(shadowCanvas);
  }

  // 2) Neón underglow gaussiano suave (centro exacto (64,64) antes de scale(1,2) -> BUG-3D-03)
  const glowCanvas = makeCanvas(128, 256);
  let underglowTex = null;
  if (glowCanvas) {
    const ctx = glowCanvas.getContext('2d');
    ctx.clearRect(0, 0, 128, 256);
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
    g.addColorStop(0.45, 'rgba(255, 255, 255, 0.44)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.save();
    ctx.scale(1, 2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.restore();
    underglowTex = new THREE.CanvasTexture(glowCanvas);
  }

  // 3) Proyección trapezoidal doble de faros delanteros LED 6000K en asfalto
  const beamCanvas = makeCanvas(256, 256);
  let beamTex = null;
  if (beamCanvas) {
    const ctx = beamCanvas.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    const drawCone = (cx) => {
      const grad = ctx.createLinearGradient(cx, 256, cx, 0);
      grad.addColorStop(0, 'rgba(224, 242, 255, 0.80)');
      grad.addColorStop(0.35, 'rgba(200, 232, 255, 0.36)');
      grad.addColorStop(0.8, 'rgba(180, 218, 255, 0.08)');
      grad.addColorStop(1, 'rgba(180, 218, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx - 12, 256);
      ctx.lineTo(cx + 12, 256);
      ctx.lineTo(cx + 84, 0);
      ctx.lineTo(cx - 84, 0);
      ctx.closePath();
      ctx.fill();
    };
    drawCone(82);
    drawCone(174);
    beamTex = new THREE.CanvasTexture(beamCanvas);
  }

  // 4) Sprite radial para halos de luces de freno y baliza policial
  const haloCanvas = makeCanvas(128, 128);
  let haloTex = null;
  if (haloCanvas) {
    const ctx = haloCanvas.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
    g.addColorStop(0.28, 'rgba(255, 255, 255, 0.58)');
    g.addColorStop(0.65, 'rgba(255, 255, 255, 0.14)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    haloTex = new THREE.CanvasTexture(haloCanvas);
  }

  // Materiales compartidos para placeholder temporal y barra policial
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x090E18,
    metalness: 0.2,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.0,
  });

  const trimDarkMat = new THREE.MeshStandardMaterial({
    color: 0x151922,
    metalness: 0.3,
    roughness: 0.55,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x14171D,
    metalness: 0.05,
    roughness: 0.88,
  });

  _shared = {
    shadowTex,
    underglowTex,
    beamTex,
    haloTex,
    glassMat,
    trimDarkMat,
    tireMat,
  };
  return _shared;
}

// -----------------------------------------------------------------------------
// 4. CLONADOR DE ESCENAS CON SOPORTE COMPLETO PARA SKINNEDMESH (SkeletonUtils)
//    Crítico para skyline_r34.glb (57 SkinnedMesh + 39 huesos)
// -----------------------------------------------------------------------------

function cloneGltfScene(source) {
  const sourceLookup = new Map();
  const cloneLookup = new Map();
  const clone = source.clone(true);

  const parallelTraverse = (a, b, fn) => {
    fn(a, b);
    for (let i = 0; i < a.children.length; i++) {
      parallelTraverse(a.children[i], b.children[i], fn);
    }
  };

  parallelTraverse(source, clone, (srcNode, clnNode) => {
    sourceLookup.set(clnNode, srcNode);
    cloneLookup.set(srcNode, clnNode);
  });

  clone.traverse((node) => {
    if (!node.isSkinnedMesh) return;
    const srcMesh = sourceLookup.get(node);
    const srcBones = srcMesh.skeleton.bones;
    node.skeleton = srcMesh.skeleton.clone();
    node.bindMatrix.copy(srcMesh.bindMatrix);
    node.skeleton.bones = srcBones.map((bone) => cloneLookup.get(bone));
    node.skeleton.boneInverses = srcMesh.skeleton.boneInverses.map((inv) => inv.clone());
    node.bind(node.skeleton, node.bindMatrix);
    node.frustumCulled = false;
  });

  return clone;
}

// -----------------------------------------------------------------------------
// 5. CARGADOR COMPARTIDO GLTFLoader + DRACOLoader LOCAL Y CACHÉ ÚNICA POR .GLB
// -----------------------------------------------------------------------------

let _gltfLoader = null;
const modelTemplateCache = new Map(); // modelId -> Promise<template | null>
const modelLoadState = {
  total: Object.keys(CAR_GLB_CONFIG).length,
  loaded: 0,
  failed: 0,
  done: false,
};
const progressListeners = new Set();

function notifyLoadProgress() {
  const snapshot = { ...modelLoadState };
  progressListeners.forEach((cb) => {
    try { cb(snapshot); } catch {}
  });
}

export function getModelsLoadState() {
  return { ...modelLoadState };
}

function getSharedGltfLoader() {
  if (_gltfLoader) return _gltfLoader;
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;

  const dracoLoader = new DRACOLoader();
  // Ruta relativa a index.html: funciona tanto en localhost como en /cerro-veloz-playtest/
  dracoLoader.setDecoderPath('./vendor/draco/');
  dracoLoader.preload();

  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);
  _gltfLoader = gltfLoader;
  return _gltfLoader;
}

/**
 * Fusiona geometrías estáticas agrupadas por material usando BufferGeometryUtils.mergeGeometries
 * para reducir drásticamente draw calls en modelos fragmentados (ej. mustang_gt.glb: 409 -> ~26, BUG-GLB-04).
 */
function flipNonIndexedWinding(geo) {
  for (const attrName in geo.attributes) {
    const attr = geo.attributes[attrName];
    const itemSize = attr.itemSize;
    const arr = attr.array;
    for (let i = 0; i + 2 < attr.count; i += 3) {
      const i1 = (i + 1) * itemSize;
      const i2 = (i + 2) * itemSize;
      for (let k = 0; k < itemSize; k++) {
        const tmp = arr[i1 + k];
        arr[i1 + k] = arr[i2 + k];
        arr[i2 + k] = tmp;
      }
    }
    attr.needsUpdate = true;
  }
}

function mergeStaticGeometriesByMaterial(wrapper) {
  try {
    wrapper.updateMatrixWorld(true);
    const buckets = new Map(); // material -> { mat, geos: BufferGeometry[], hasUv: boolean }
    let hasSkinned = false;

    wrapper.traverse((obj) => {
      if (obj.isSkinnedMesh) {
        hasSkinned = true;
        return;
      }
      if (!obj.isMesh || !obj.geometry || !obj.material) return;
      if (Array.isArray(obj.material)) return; // fallback seguro si existiera multi-material

      const baseGeo = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
      baseGeo.applyMatrix4(obj.matrixWorld);
      if (obj.matrixWorld.determinant() < 0) {
        flipNonIndexedWinding(baseGeo);
      }
      if (!baseGeo.hasAttribute('normal')) {
        baseGeo.computeVertexNormals();
      }

      let bucket = buckets.get(obj.material);
      if (!bucket) {
        bucket = { mat: obj.material, geos: [], hasUv: false };
        buckets.set(obj.material, bucket);
      }
      if (baseGeo.hasAttribute('uv')) bucket.hasUv = true;
      bucket.geos.push(baseGeo);
    });

    if (hasSkinned || buckets.size === 0) return wrapper;

    const mergedRoot = new THREE.Group();
    mergedRoot.name = 'glb_merged_static_root';

    for (const bucket of buckets.values()) {
      const normalized = [];
      for (let i = 0; i < bucket.geos.length; i++) {
        const g = bucket.geos[i];
        const pos = g.getAttribute('position');
        if (!pos || pos.count === 0) {
          g.dispose();
          continue;
        }
        // Unificar set exacto de atributos Float32 (seguro incluso con buffers intercalados/cuantizados)
        const clean = new THREE.BufferGeometry();
        const posArr = new Float32Array(pos.count * 3);
        for (let v = 0; v < pos.count; v++) {
          posArr[v * 3] = pos.getX(v);
          posArr[v * 3 + 1] = pos.getY(v);
          posArr[v * 3 + 2] = pos.getZ(v);
        }
        clean.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
        const norm = g.getAttribute('normal');
        if (norm) {
          const normArr = new Float32Array(pos.count * 3);
          for (let v = 0; v < pos.count; v++) {
            normArr[v * 3] = norm.getX(v);
            normArr[v * 3 + 1] = norm.getY(v);
            normArr[v * 3 + 2] = norm.getZ(v);
          }
          clean.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
        } else {
          clean.computeVertexNormals();
        }
        if (bucket.hasUv) {
          const uv = g.getAttribute('uv');
          if (uv && uv.itemSize >= 2) {
            const uvArr = new Float32Array(pos.count * 2);
            for (let v = 0; v < pos.count; v++) {
              uvArr[v * 2] = uv.getX(v);
              uvArr[v * 2 + 1] = uv.getY(v);
            }
            clean.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
          } else {
            clean.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.count * 2), 2));
          }
        }
        g.dispose();
        normalized.push(clean);
      }

      if (normalized.length === 0) continue;
      const merged = normalized.length === 1 ? normalized[0] : mergeGeometries(normalized, false);
      if (normalized.length > 1) {
        for (let i = 0; i < normalized.length; i++) normalized[i].dispose();
      }
      if (!merged) {
        // Fallback seguro si fallara cualquier bucket
        mergedRoot.traverse((c) => { if (c.isMesh && c.geometry) c.geometry.dispose(); });
        return wrapper;
      }
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, bucket.mat);
      mesh.name = `merged_${bucket.mat.name || 'mat'}`;
      mergedRoot.add(mesh);
    }

    if (mergedRoot.children.length === 0) return wrapper;

    // Liberar geometrías originales tras fusionar exitosamente
    wrapper.traverse((obj) => {
      if (obj.isMesh && obj.geometry) obj.geometry.dispose();
    });
    return mergedRoot;
  } catch (err) {
    console.warn('[cars3d] Fallback a escena sin fusionar:', err);
    return wrapper;
  }
}

/**
 * Calcula la caja envolvente real en espacio de mundo (soportando SkinnedMesh)
 * y envuelve el modelo normalizado: frente en -Z, centrado en X=0 y Z=0, base en Y=0.
 */
export function normalizeLoadedTemplate(rawScene, cfg) {
  const wrapper = new THREE.Group();
  wrapper.name = 'glb_normalized_root';

  const oriented = new THREE.Group();
  oriented.rotation.y = cfg.yawOffset || 0;
  oriented.add(rawScene);
  wrapper.add(oriented);

  // Forzar actualización de matrices y esqueletos antes de medir Box3
  wrapper.updateMatrixWorld(true);
  rawScene.traverse((obj) => {
    if (obj.isSkinnedMesh && obj.skeleton) {
      obj.frustumCulled = false;
      obj.skeleton.update();
    }
  });

  const box = new THREE.Box3().setFromObject(wrapper);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  // Evitar división por cero si un modelo viniera degenerado
  const rawLen = Math.max(0.0001, size.z);
  const rawWidth = Math.max(0.0001, size.x);

  let uniformScale = cfg.targetLength / rawLen;
  if (rawWidth * uniformScale > cfg.maxWidth) {
    uniformScale = cfg.maxWidth / rawWidth;
  }

  oriented.scale.setScalar(uniformScale);
  // Centrar en X=0, Z=0 y apoyar neumáticos exactamente en Y=0
  oriented.position.set(
    -center.x * uniformScale,
    -box.min.y * uniformScale,
    -center.z * uniformScale
  );

  wrapper.updateMatrixWorld(true);
  const finalScene = cfg.mergeStaticByMaterial ? mergeStaticGeometriesByMaterial(wrapper) : wrapper;
  finalScene.updateMatrixWorld(true);

  const finalBox = new THREE.Box3().setFromObject(finalScene);
  const finalSize = new THREE.Vector3();
  finalBox.getSize(finalSize);

  return {
    scene: finalScene,
    dims: {
      width: finalSize.x,
      height: finalSize.y,
      length: finalSize.z,
      minY: finalBox.min.y,
      maxY: finalBox.max.y,
      minZ: finalBox.min.z,
      maxZ: finalBox.max.z,
    },
  };
}

function loadCarTemplate(modelId) {
  const key = CAR_GLB_CONFIG[modelId] ? modelId : 'toro';
  if (modelTemplateCache.has(key)) {
    return modelTemplateCache.get(key);
  }

  const cfg = CAR_GLB_CONFIG[key];
  const loader = getSharedGltfLoader();
  if (!loader) {
    // Entorno headless (ej. tests en Deno sin DOM/WebGL)
    const p = Promise.resolve(null);
    modelTemplateCache.set(key, p);
    return p;
  }

  const promise = new Promise((resolve) => {
    loader.load(
      cfg.url,
      (gltf) => {
        try {
          const normalized = normalizeLoadedTemplate(gltf.scene, cfg);
          modelLoadState.loaded += 1;
          modelLoadState.done = modelLoadState.loaded + modelLoadState.failed >= modelLoadState.total;
          notifyLoadProgress();
          resolve(normalized);
        } catch (err) {
          console.warn(`[cars3d] Error normalizando ${cfg.url}:`, err);
          modelLoadState.failed += 1;
          modelLoadState.done = modelLoadState.loaded + modelLoadState.failed >= modelLoadState.total;
          notifyLoadProgress();
          resolve(null);
        }
      },
      undefined,
      (err) => {
        console.warn(`[cars3d] No se pudo cargar ${cfg.url}:`, err);
        modelLoadState.failed += 1;
        modelLoadState.done = modelLoadState.loaded + modelLoadState.failed >= modelLoadState.total;
        notifyLoadProgress();
        resolve(null);
      }
    );
  });

  modelTemplateCache.set(key, promise);
  return promise;
}

/**
 * Precarga una sola vez los 4 modelos .glb en segundo plano (sin bloquear el arranque).
 */
export function preloadCarModels(onProgress) {
  if (typeof onProgress === 'function') {
    progressListeners.add(onProgress);
    onProgress({ ...modelLoadState });
  }
  const keys = Object.keys(CAR_GLB_CONFIG);
  const all = Promise.all(keys.map((k) => loadCarTemplate(k))).then(() => {
    modelLoadState.done = true;
    notifyLoadProgress();
    if (typeof onProgress === 'function') {
      progressListeners.delete(onProgress);
    }
    return { ...modelLoadState };
  });
  return all;
}

// -----------------------------------------------------------------------------
// 6. COMPONENTES AUXILIARES: PLACEHOLDER LIGERO, LLAMAS NITRO Y BALIZA POLICIAL
// -----------------------------------------------------------------------------

function buildSleekPlaceholder(bodyMat, tailMat, shared) {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.52, 4.46), bodyMat);
  base.position.set(0, 0.48, 0);
  group.add(base);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.44, 2.05), shared.glassMat);
  cabin.position.set(0, 0.94, 0.12);
  group.add(cabin);

  const tailStrip = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.10, 0.06), tailMat);
  tailStrip.position.set(0, 0.56, 2.24);
  group.add(tailStrip);

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.26, 12);
  wheelGeo.rotateZ(Math.PI * 0.5);
  for (const [wx, wz] of [[-0.90, -1.32], [0.90, -1.32], [-0.90, 1.32], [0.90, 1.32]]) {
    const w = new THREE.Mesh(wheelGeo, shared.tireMat);
    w.position.set(wx, 0.32, wz);
    group.add(w);
  }
  return group;
}

function createExhaustFlames(exhaustPositions) {
  const group = new THREE.Group();
  const outerMat = new THREE.MeshBasicMaterial({
    color: 0x00D8FF,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xFFFFFF,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const outerGeo = new THREE.ConeGeometry(0.09, 0.86, 10);
  outerGeo.rotateX(Math.PI * 0.5);
  outerGeo.translate(0, 0, 0.43);

  const coreGeo = new THREE.ConeGeometry(0.048, 0.52, 8);
  coreGeo.rotateX(Math.PI * 0.5);
  coreGeo.translate(0, 0, 0.26);

  const cones = [];
  for (const [ex, ey, ez] of exhaustPositions) {
    const flameRoot = new THREE.Group();
    flameRoot.position.set(ex, ey, ez);
    flameRoot.add(new THREE.Mesh(outerGeo, outerMat));
    flameRoot.add(new THREE.Mesh(coreGeo, coreMat));
    group.add(flameRoot);
    cones.push(flameRoot);
  }
  group.visible = false;
  return { group, cones, outerMat };
}

function createInterceptorRig(shared, roofY = 1.34) {
  const barGroup = new THREE.Group();
  barGroup.position.set(0, roofY, 0.08);

  const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.055, 0.20), shared.trimDarkMat);
  barGroup.add(barBase);

  const blueBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x0078FF,
    emissive: 0x0078FF,
    emissiveIntensity: 4.5,
    toneMapped: false,
  });
  const redBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xFF1744,
    emissive: 0xFF1744,
    emissiveIntensity: 4.5,
    toneMapped: false,
  });

  const blueBar = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.072, 0.17), blueBeaconMat);
  blueBar.position.set(-0.27, 0.04, 0);
  const redBar = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.072, 0.17), redBeaconMat);
  redBar.position.set(0.27, 0.04, 0);
  barGroup.add(blueBar, redBar);

  const blueSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: shared.haloTex,
    color: 0x0090FF,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  blueSprite.position.set(-0.34, 0.08, 0);
  blueSprite.scale.set(1.65, 1.12, 1);

  const redSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: shared.haloTex,
    color: 0xFF1744,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  redSprite.position.set(0.34, 0.08, 0);
  redSprite.scale.set(1.65, 1.12, 1);
  barGroup.add(blueSprite, redSprite);

  const beaconLight = new THREE.PointLight(0x0088FF, 7.0, 20, 2);
  beaconLight.position.set(0, 0.45, 0.05);
  barGroup.add(beaconLight);

  // Anillo expansivo EMP a ras de suelo
  const empRingMat = new THREE.MeshBasicMaterial({
    color: 0x00D8FF,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const empRing = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.98, 32), empRingMat);
  empRing.rotation.x = -Math.PI * 0.5;
  empRing.position.y = 0.08;
  empRing.visible = false;

  return {
    barGroup,
    blueBeaconMat,
    redBeaconMat,
    blueSprite,
    redSprite,
    beaconLight,
    empRing,
    empRingMat,
  };
}

// -----------------------------------------------------------------------------
// 7. PREPARACIÓN DE MATERIALES Y RUEDAS EN CLON .GLB (100% AISLADO POR INSTANCIA)
// -----------------------------------------------------------------------------

function upgradeToCarPaintMaterial(srcMat, clearMap) {
  const physical = new THREE.MeshPhysicalMaterial({
    name: srcMat.name,
    color: srcMat.color ? srcMat.color.clone() : new THREE.Color(0xC4CDD8),
    map: clearMap ? null : (srcMat.map || null),
    normalMap: srcMat.normalMap || null,
    normalScale: srcMat.normalScale ? srcMat.normalScale.clone() : new THREE.Vector2(1, 1),
    roughnessMap: srcMat.roughnessMap || null,
    metalnessMap: srcMat.metalnessMap || null,
    aoMap: srcMat.aoMap || null,
    aoMapIntensity: srcMat.aoMapIntensity ?? 1.0,
    metalness: 0.78,
    roughness: 0.19,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
    transmission: 0,
    reflectivity: 0.98,
    envMapIntensity: 1.95,
    side: srcMat.side ?? THREE.FrontSide,
  });
  return physical;
}

export function bindClonedGlbInstance(clonedRoot, cfg, model) {
  const paintSet = new Set(cfg.paintMaterials || []);
  const clearMapSet = new Set(cfg.clearPaintMapMaterials || []);
  const darkTrimSet = new Set(cfg.darkTrimMaterials || []);
  const tailSet = new Set(cfg.taillightMaterials || []);
  const headSet = new Set(cfg.headlightMaterials || []);

  // Reutilizar el clon de material por nombre DENTRO de esta misma instancia de auto
  const clonedPaintMap = new Map();
  const clonedTailMap = new Map();
  const clonedHeadMap = new Map();
  const clonedTrimMap = new Map();
  const clonedGenericMap = new Map();

  const paintMaterials = [];
  const tailMaterials = [];

  const processMat = (mat) => {
    if (!mat) return mat;
    const name = mat.name || '';

    if (paintSet.has(name)) {
      let m = clonedPaintMap.get(name);
      if (!m) {
        m = upgradeToCarPaintMaterial(mat, clearMapSet.has(name));
        clonedPaintMap.set(name, m);
        paintMaterials.push(m);
      }
      return m;
    }

    if (darkTrimSet.has(name)) {
      let m = clonedTrimMap.get(name);
      if (!m) {
        m = mat.clone();
        if ('transmission' in m) m.transmission = 0;
        if (m.color) m.color.set('#181D26');
        if ('metalness' in m) m.metalness = 0.55;
        if ('roughness' in m) m.roughness = 0.28;
        if ('envMapIntensity' in m) m.envMapIntensity = 1.5;
        clonedTrimMap.set(name, m);
      }
      return m;
    }

    if (tailSet.has(name)) {
      let m = clonedTailMap.get(name);
      if (!m) {
        m = mat.clone();
        // Neutralizar KHR_materials_transmission en micas de freno (BUG-GLB-02)
        if ('transmission' in m && m.transmission > 0) {
          m.transmission = 0;
          m.transparent = false;
          m.opacity = 1.0;
        }
        if (m.color) m.color.setHex(0xFF1A2B);
        if (m.emissive) {
          m.emissive.setHex(0xC8001A);
          m.emissiveIntensity = 1.9;
        }
        m.toneMapped = false;
        clonedTailMap.set(name, m);
        tailMaterials.push(m);
      }
      return m;
    }

    if (headSet.has(name)) {
      let m = clonedHeadMap.get(name);
      if (!m) {
        m = mat.clone();
        if ('transmission' in m && m.transmission > 0) {
          m.transmission = 0;
          m.transparent = false;
          m.opacity = 1.0;
        }
        if (m.emissive) {
          m.emissive.setHex(0xD8EEFF);
          m.emissiveIntensity = 2.4;
        }
        m.toneMapped = false;
        clonedHeadMap.set(name, m);
      }
      return m;
    }

    // Resto de materiales PBR del .glb (llantas, vidrios, interiores, fibra de carbono):
    // potenciamos envMapIntensity y neutralizamos transmission > 0 para evitar doble render (BUG-GLB-02)
    let gm = clonedGenericMap.get(mat);
    if (!gm) {
      gm = mat.clone();
      if ('transmission' in gm && gm.transmission > 0) {
        gm.transmission = 0;
        gm.transparent = true;
        gm.opacity = Math.min(gm.opacity ?? 1.0, 0.34);
        if ('roughness' in gm) gm.roughness = Math.min(gm.roughness ?? 0.12, 0.12);
        if ('metalness' in gm) gm.metalness = Math.max(gm.metalness ?? 0, 0.15);
        gm.depthWrite = false;
      }
      if ('envMapIntensity' in gm) {
        gm.envMapIntensity = Math.max(gm.envMapIntensity || 1.0, 1.5);
      }
      // Si es el Interceptor Mustang, aclarar apenas llantas/cromo para legibilidad nocturna
      if (model === 'interceptor' && /Rim|Chrome|Nickel/i.test(name) && gm.color) {
        gm.color.offsetHSL(0, 0, 0.08);
      }
      clonedGenericMap.set(mat, gm);
    }
    return gm;
  };

  const spinSet = new Set(cfg.wheelSpinNodes || []);
  const steerSet = new Set(cfg.wheelSteerNodes || []);
  const spinTargets = [];
  const steerTargets = [];
  const spinNodesSet = new Set();

  // Actualizar matrices mundiales para proyectar el eje exacto de rodadura (-1,0,0) -> avance hacia -Z (BUG-GLB-01)
  clonedRoot.updateMatrixWorld(true);
  const parentWorldQuat = new THREE.Quaternion();

  clonedRoot.traverse((obj) => {
    if (obj.isMesh) {
      if (obj.isSkinnedMesh) obj.frustumCulled = false;
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map(processMat);
      } else {
        obj.material = processMat(obj.material);
      }
    }
    if (spinSet.has(obj.name)) {
      // Evitar doble rotación si un grupo padre ya fue registrado en spinTargets
      let p = obj.parent;
      let ancestorMatched = false;
      while (p) {
        if (spinNodesSet.has(p)) { ancestorMatched = true; break; }
        p = p.parent;
      }
      if (!ancestorMatched) {
        if (obj.parent) {
          obj.parent.getWorldQuaternion(parentWorldQuat);
        } else {
          parentWorldQuat.identity();
        }
        const spinAxis = new THREE.Vector3(-1, 0, 0)
          .applyQuaternion(parentWorldQuat.clone().invert())
          .normalize();
        spinNodesSet.add(obj);
        spinTargets.push({ node: obj, baseQuat: obj.quaternion.clone(), spinAxis });
      }
    }
    if (steerSet.has(obj.name)) {
      steerTargets.push({ node: obj, baseQuat: obj.quaternion.clone() });
    }
  });

  return { paintMaterials, tailMaterials, spinTargets, steerTargets };
}

// -----------------------------------------------------------------------------
// 8. FÁBRICA PRINCIPAL DE AUTOS 3D (SÍNCRONA + CARGA ASÍNCRONA SIN BLOQUEOS)
// -----------------------------------------------------------------------------

const _axisX = new THREE.Vector3(1, 0, 0);
const _axisY = new THREE.Vector3(0, 1, 0);
const _tmpQuat = new THREE.Quaternion();

export function createCar3D(carId = 'toro', opts = {}) {
  const shared = getSharedCarResources();
  const model = opts.isInterceptor || carId === 'interceptor' ? 'interceptor' : (CAR_GLB_CONFIG[carId] ? carId : 'toro');
  const cfg = CAR_GLB_CONFIG[model];

  let currentPaint = opts.bodyColor || cfg.defaultPaint;
  let currentNeon = opts.neonColor !== undefined
    ? opts.neonColor
    : (model === 'toro' ? 'cian' : model === 'condor' ? 'ambar' : model === 'centella' ? 'fucsia' : '#0070FF');

  const initialSpec = resolvePaintSpec(currentPaint);

  // Material base usado por el placeholder mientras termina de decodificar el .glb
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(model === 'interceptor' ? '#101622' : initialSpec.hex),
    metalness: model === 'interceptor' ? 0.68 : initialSpec.metalness,
    roughness: model === 'interceptor' ? 0.22 : initialSpec.roughness,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    reflectivity: 0.96,
    envMapIntensity: 1.85,
  });

  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xFF1A2B,
    emissive: 0xC8001A,
    emissiveIntensity: 1.9,
    roughness: 0.14,
    toneMapped: false,
  });

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group(); // recibe suspensión pitch/roll
  root.add(bodyGroup);

  // Placeholder instantáneo mientras resuelve la promesa cacheada del .glb
  const placeholder = buildSleekPlaceholder(bodyMat, tailMat, shared);
  bodyGroup.add(placeholder);

  // Dimensiones iniciales aproximadas (se ajustan al milímetro con el Box3 real al montar el .glb)
  let carWidth = 1.94;
  let carLen = cfg.targetLength;

  // Sombra de contacto suave bajo chasis (y = 0.025)
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(carWidth * 1.30, carLen * 1.15),
    new THREE.MeshBasicMaterial({
      map: shared.shadowTex,
      transparent: true,
      opacity: 0.90,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI * 0.5;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  // Neón Underglow realista (y = 0.032)
  const underglowMat = new THREE.MeshBasicMaterial({
    map: shared.underglowTex,
    color: 0x00D8FF,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const underglowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(carWidth * 1.62, carLen * 1.24),
    underglowMat
  );
  underglowMesh.rotation.x = -Math.PI * 0.5;
  underglowMesh.position.y = 0.032;
  root.add(underglowMesh);

  // Proyección de faros LED 6000K en el asfalto (y = 0.045, hacia -Z)
  const beamMat = new THREE.MeshBasicMaterial({
    map: shared.beamTex,
    color: 0xD2EAFF,
    transparent: true,
    opacity: opts.isPlayer ? 0.34 : 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const beamLen = opts.isPlayer ? 20 : 12;
  const beamMesh = new THREE.Mesh(new THREE.PlaneGeometry(carWidth * 3.1, beamLen), beamMat);
  beamMesh.rotation.x = -Math.PI * 0.5;
  beamMesh.position.set(0, 0.045, -(carLen * 0.5 + beamLen * 0.48));
  root.add(beamMesh);

  // Halos aditivos de luces de freno traseras (se alinean al extremo +Z del .glb)
  const brakeSprites = [];
  const initMaxZ = carLen * 0.5;
  for (const nx of cfg.tailNormX) {
    const spMat = new THREE.SpriteMaterial({
      map: shared.haloTex,
      color: 0xFF1A2B,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(spMat);
    sp.position.set(nx * carWidth, cfg.tailY, initMaxZ + 0.06);
    sp.scale.set(0.84, 0.44, 1);
    bodyGroup.add(sp);
    brakeSprites.push(sp);
  }

  // Llamas volumétricas de Nitro (se alinean a maxZ del .glb)
  const exhaustPositions = cfg.exhaustNormX.map((nx) => [nx * carWidth, cfg.exhaustY, initMaxZ + 0.02]);
  const nitroFlames = createExhaustFlames(exhaustPositions);
  bodyGroup.add(nitroFlames.group);

  // Baliza LED policial + anillo EMP (solo para Interceptor Mustang GT)
  let interceptorState = null;
  if (model === 'interceptor') {
    interceptorState = createInterceptorRig(shared, 1.34);
    bodyGroup.add(interceptorState.barGroup);
    root.add(interceptorState.empRing);
  }

  // Referencias dinámicas que se pueblan al montar el .glb real
  let glbPaintMaterials = [];
  let glbTailMaterials = [];
  let glbSpinTargets = [];
  let glbSteerTargets = [];
  let glbLoaded = false;

  function applyPaintToMaterials(paintIdOrHex) {
    if (model === 'interceptor') {
      // Interceptor mantiene negro táctico metálico profundo con brillo de pista nocturna
      for (let i = 0; i < glbPaintMaterials.length; i++) {
        const m = glbPaintMaterials[i];
        m.color.set('#101622');
        m.metalness = 0.72;
        m.roughness = 0.20;
        m.clearcoat = 1.0;
        m.clearcoatRoughness = 0.07;
        m.envMapIntensity = 2.0;
        m.needsUpdate = true;
      }
      return;
    }

    const spec = resolvePaintSpec(paintIdOrHex);
    bodyMat.color.set(spec.hex);
    bodyMat.metalness = spec.metalness;
    bodyMat.roughness = spec.roughness;
    bodyMat.needsUpdate = true;

    for (let i = 0; i < glbPaintMaterials.length; i++) {
      const m = glbPaintMaterials[i];
      m.color.set(spec.hex);
      m.metalness = spec.metalness;
      m.roughness = spec.roughness;
      m.clearcoat = 1.0;
      m.clearcoatRoughness = 0.07;
      m.envMapIntensity = 2.0;
      m.needsUpdate = true;
    }
  }

  function setPaint(paintIdOrHex) {
    currentPaint = paintIdOrHex;
    applyPaintToMaterials(paintIdOrHex);
  }

  function setNeon(neonIdOrHex) {
    currentNeon = neonIdOrHex;
    if (model === 'interceptor') {
      underglowMesh.visible = true;
      underglowMat.color.set('#0070FF');
      underglowMat.opacity = 0.36;
      return;
    }
    const hex = resolveNeonHex(neonIdOrHex);
    if (!hex) {
      underglowMesh.visible = false;
    } else {
      underglowMesh.visible = true;
      underglowMat.color.set(hex);
      underglowMat.opacity = 0.46;
    }
  }

  setNeon(currentNeon);

  // Montaje asíncrono del modelo .glb real una vez decodificado en caché
  const whenReady = loadCarTemplate(model).then((template) => {
    if (!template) return false;

    const clonedScene = cloneGltfScene(template.scene);
    const bound = bindClonedGlbInstance(clonedScene, cfg, model);

    glbPaintMaterials = bound.paintMaterials;
    glbTailMaterials = bound.tailMaterials;
    glbSpinTargets = bound.spinTargets;
    glbSteerTargets = bound.steerTargets;
    glbLoaded = true;

    // Reemplazar placeholder por el modelo 3D real
    placeholder.visible = false;
    bodyGroup.remove(placeholder);
    bodyGroup.add(clonedScene);

    // Reajustar sombra, underglow, faros, halos traseros, llamas y baliza al Box3 exacto
    const d = template.dims;
    carWidth = d.width;
    carLen = d.length;

    contactShadow.scale.set(
      (d.width * 1.26) / (1.94 * 1.30),
      (d.length * 1.12) / (cfg.targetLength * 1.15),
      1
    );
    underglowMesh.scale.set(
      (d.width * 1.56) / (1.94 * 1.62),
      (d.length * 1.20) / (cfg.targetLength * 1.24),
      1
    );
    beamMesh.position.z = d.minZ - beamLen * 0.48;

    for (let i = 0; i < brakeSprites.length; i++) {
      const nx = cfg.tailNormX[i] ?? 0;
      brakeSprites[i].position.set(nx * d.width, cfg.tailY, d.maxZ + 0.07);
    }
    for (let i = 0; i < nitroFlames.cones.length; i++) {
      const nx = cfg.exhaustNormX[i] ?? 0;
      nitroFlames.cones[i].position.set(nx * d.width, cfg.exhaustY, d.maxZ + 0.02);
    }
    if (interceptorState) {
      // Baliza LED policial asentada exactamente sobre el techo del Mustang GT
      interceptorState.barGroup.position.set(0, d.maxY - 0.04, 0.14);
    }

    // Aplicar inmediatamente la pintura más reciente elegida por el jugador o rival
    applyPaintToMaterials(currentPaint);
    return true;
  });

  function update(params = {}) {
    const {
      wheelSpin = 0,
      steer = 0,
      braking = false,
      nitro = false,
      driftAngle = 0,
      empPulse = 0,
      time = 0,
    } = params;

    // Girar ruedas hacia adelante (-Z) alrededor de su eje mundial exacto proyectado (BUG-GLB-01 & BUG-GLB-03)
    const spinRad = wheelSpin * 2.4;
    if (glbSpinTargets.length > 0) {
      for (let i = 0; i < glbSpinTargets.length; i++) {
        const t = glbSpinTargets[i];
        _tmpQuat.setFromAxisAngle(t.spinAxis, spinRad);
        t.node.quaternion.copy(t.baseQuat).premultiply(_tmpQuat);
      }
    }

    const steerRad = -steer * 0.34;
    if (glbSteerTargets.length > 0) {
      _tmpQuat.setFromAxisAngle(_axisY, steerRad);
      const useLocal = cfg.steerSpace === 'local';
      for (let i = 0; i < glbSteerTargets.length; i++) {
        const t = glbSteerTargets[i];
        if (useLocal) {
          t.node.quaternion.copy(t.baseQuat).multiply(_tmpQuat);
        } else {
          t.node.quaternion.copy(t.baseQuat).premultiply(_tmpQuat);
        }
      }
    }

    // Balanceo realista de suspensión (body roll al girar/derrapar + cabeceo al frenar/nitro)
    const normDrift = Math.abs(driftAngle) > 1.5 ? driftAngle / 30 : driftAngle;
    bodyGroup.rotation.z = -(steer * 0.032 + normDrift * 0.045);
    bodyGroup.rotation.x = braking ? -0.024 : nitro ? 0.02 : 0;

    // Luces de freno (emissive del .glb + halos rojos aditivos)
    const tailColorHex = braking ? 0xFF1A2B : 0xC8001A;
    const tailIntensity = braking ? 4.4 : 1.85;
    tailMat.emissive.setHex(tailColorHex);
    tailMat.emissiveIntensity = tailIntensity;
    for (let i = 0; i < glbTailMaterials.length; i++) {
      const tm = glbTailMaterials[i];
      if (tm.emissive) {
        tm.emissive.setHex(tailColorHex);
        tm.emissiveIntensity = tailIntensity;
      }
    }

    const targetSpriteOp = braking ? 0.86 : 0.32;
    const targetSpriteScale = braking ? 1.32 : 0.92;
    for (let i = 0; i < brakeSprites.length; i++) {
      brakeSprites[i].material.opacity = targetSpriteOp;
      brakeSprites[i].scale.x = 0.86 * targetSpriteScale;
      brakeSprites[i].scale.y = 0.44 * targetSpriteScale;
    }

    // Llamas animadas de Nitro en los escapes traseros
    nitroFlames.group.visible = Boolean(nitro);
    if (nitro) {
      const flick = 0.8 + 0.38 * Math.sin(time * 48 + wheelSpin * 5);
      for (let i = 0; i < nitroFlames.cones.length; i++) {
        nitroFlames.cones[i].scale.set(1, 1, flick);
      }
      nitroFlames.outerMat.color.setHex(Math.sin(time * 36) > 0 ? 0x00D8FF : 0xFF6B2B);
    }

    // Baliza policial estroboscópica L-L / R-R y anillo EMP (Interceptor Mustang GT)
    if (interceptorState) {
      const phase = (time * 3.4) % 1;
      const blueOn = (phase > 0.0 && phase < 0.14) || (phase > 0.22 && phase < 0.36);
      const redOn = (phase > 0.5 && phase < 0.64) || (phase > 0.72 && phase < 0.86);

      interceptorState.blueBeaconMat.emissiveIntensity = blueOn ? 5.5 : 0.4;
      interceptorState.redBeaconMat.emissiveIntensity = redOn ? 5.5 : 0.4;
      interceptorState.blueSprite.visible = blueOn;
      interceptorState.redSprite.visible = redOn;

      if (blueOn) {
        interceptorState.beaconLight.color.setHex(0x0088FF);
        interceptorState.beaconLight.intensity = 8.0;
        underglowMat.color.setHex(0x0070FF);
      } else if (redOn) {
        interceptorState.beaconLight.color.setHex(0xFF1744);
        interceptorState.beaconLight.intensity = 8.0;
        underglowMat.color.setHex(0xFF1744);
      } else {
        interceptorState.beaconLight.intensity = 1.4;
      }

      if (empPulse > 0.02) {
        interceptorState.empRing.visible = true;
        const expand = 1.0 + (1 - empPulse) * 4.2;
        interceptorState.empRing.scale.set(expand, expand, 1);
        interceptorState.empRingMat.opacity = empPulse * 0.85;
      } else {
        interceptorState.empRing.visible = false;
      }
    }
  }

  return {
    model,
    mesh: root,
    bodyMat,
    get isGlbLoaded() { return glbLoaded; },
    whenReady,
    setPaint,
    setNeon,
    update,
  };
}
