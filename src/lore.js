/**
 * Cerro Veloz: Ruta Nocturna — Lore, Autos, Rivales y Mensajes de Radio HUD
 * Basado en docs/historia/lore_mvp_v1.md (Creador) y docs/diseno/gdd_mvp_navegador.md (Arquitecto).
 * 100% original, cero marcas reales, ES Module puro.
 */

export const LORE = {
  gameTitle: 'CERRO VELOZ: RUTA NOCTURNA',
  shortTitle: 'CERRO VELOZ',
  subtitle: 'RUTA NOCTURNA',
  tagline: 'Valparaíso de noche. Talleres libres. Cero peajes.',
  garageName: 'Maestranza Pacífico',
  synopsis:
    'Vía Cero quiere privatizar las rutas nocturnas de Valparaíso y cerrar los talleres del puerto. Desde Maestranza Pacífico, vence a los 5 Capitanes de Ruta y burla el cerco autónomo Aegis-04.',
  ui: {
    playCta: 'CORRER',
    garagePlayCta: 'SALIR A PISTA',
    garageTitle: 'MAESTRANZA PACÍFICO',
    modeRace: 'CARRERA URBANA',
    modeRaceSub: '3 vueltas · 5 Capitanes de Ruta',
    modePursuit: 'PERSECUCIÓN VÍA CERO',
    modePursuitSub: '3 vueltas · 5 Capitanes + Interceptor Aegis-04',
    radioLabel: 'RADIO FM 98.4 — PUERTO LIBRE',
    retryCta: 'CORRER DE NUEVO',
  },
};

export const CAR_LORE = {
  toro: {
    id: 'toro',
    name: 'Nissan Skyline GT-R R34',
    shortName: 'SKYLINE GT-R R34',
    archetype: 'Toro Valpo Spec · Coupé Turbo AWD',
    role: 'Equilibrado',
    motto: 'Tracción total, cuatro focos y pulso firme en cada curva.',
    description:
      'Toro Valpo Spec restaurado a mano en Maestranza Pacífico. Nissan Skyline GT-R (BNR34) con entrada a drift noble en adoquín húmedo.',
    defaultPaint: 'skyline_silver',
    defaultNeon: 'cian',
  },
  condor: {
    id: 'condor',
    name: 'Ferrari 458 Italia',
    shortName: 'FERRARI 458',
    archetype: 'Cóndor Drift Spec · V8 Motor Central',
    role: 'Especialista Drift',
    motto: 'Nació para bajar de lado mirando la bahía.',
    description:
      'Cóndor Drift Spec afinado tras los ascensores de Playa Ancha. Ferrari 458 Italia con máximo control en derrape y recarga de Nitro +20% más rápida.',
    defaultPaint: 'crimson_pearl',
    defaultNeon: 'ambar',
  },
  centella: {
    id: 'centella',
    name: 'Porsche 911 GT3 RS',
    shortName: 'PORSCHE 911 GT3 RS',
    archetype: 'Centella 68 Spec · Circuito Extremo',
    role: 'Velocidad Punta',
    motto: 'Alerón swan-neck y estela roja en la autopista.',
    description:
      'Centella 68 Spec preparado para las rectas nocturnas de Ruta 68. Porsche 911 GT3 RS con aerodinámica activa y velocidad punta demoledora con Nitro.',
    defaultPaint: 'pearl_white',
    defaultNeon: 'fucsia',
  },
};

// Ordenados por parrilla inicial (pos 1 = líder a batir, pos 5 = más cercano al jugador que parte 6.°)
export const RIVALS_LORE = [
  {
    id: 'faro',
    gridPos: 1,
    nickname: 'Faro Negro',
    fullName: 'Diego "Faro Negro" Fuenzalida',
    title: 'Capitán Jefe del Circuito Porteño',
    carName: 'Valkiria Valpo R-Zero',
    carModel: 'centella',
    baseColor: '#0F172A',
    neonColor: '#38BDF8',
    speedFactor: 1.03,
    cornerSkill: 0.96,
    preferredLane: 0.0,
    usesSprintNitro: true,
    radioLines: [
      'Si me ganas esta noche, el puerto entero sabrá tu nombre.',
      'El nitro te da empuje, pero solo el pulso te hace leyenda.',
    ],
  },
  {
    id: 'cota_mil',
    gridPos: 2,
    nickname: 'Cota Mil',
    fullName: 'Camila "Cota Mil" Vega',
    title: 'Capitana de la Bajada 68',
    carName: 'Niebla Apex GT-4',
    carModel: 'condor',
    baseColor: '#E2E8F0',
    neonColor: '#A855F7',
    speedFactor: 0.99,
    cornerSkill: 0.95,
    preferredLane: -0.45,
    usesSprintNitro: false,
    radioLines: [
      'Cero roces, ángulo perfecto. Demuéstrame si sabes domar el derrape.',
      'Impresionante control lateral. Ahora sube el ritmo en la recta.',
    ],
  },
  {
    id: 'yunque',
    gridPos: 3,
    nickname: 'El Yunque',
    fullName: 'Héctor "El Yunque" Paredes',
    title: 'Capitán de la Caleta Industrial',
    carName: 'Mastodonte V8 Porteño',
    carModel: 'centella',
    baseColor: '#7F1D1D',
    neonColor: '#FF3B30',
    speedFactor: 0.95,
    cornerSkill: 0.88,
    preferredLane: 0.45,
    usesSprintNitro: false,
    radioLines: [
      'Mucha luz de neón, poco torque. Escucha rugir un motor de verdad.',
      'Bien jugado, novato. Esa salida de curva tuvo olor a taller viejo.',
    ],
  },
  {
    id: 'brujula',
    gridPos: 4,
    nickname: 'Brújula',
    fullName: 'Sofía "Brújula" Morales',
    title: 'Capitana del Mirador y Subidas',
    carName: 'Albatros Coupé S',
    carModel: 'condor',
    baseColor: '#10B981',
    neonColor: '#A3E635',
    speedFactor: 0.91,
    cornerSkill: 0.92,
    preferredLane: -0.5,
    usesSprintNitro: false,
    radioLines: [
      'Frena antes del mirador; la neblina no perdona a los apurados.',
      'Te leo el espejo hace dos curvas. Veamos qué traes en el motor.',
    ],
  },
  {
    id: 'chispa',
    gridPos: 5,
    nickname: 'Chispa',
    fullName: 'Matías "Chispa" Riquelme',
    title: 'Capitán de Cerro Bellavista',
    carName: 'Puelche Hatch 16V',
    carModel: 'toro',
    baseColor: '#EAB308',
    neonColor: '#FF6B00',
    speedFactor: 0.87,
    cornerSkill: 0.86,
    preferredLane: 0.5,
    usesSprintNitro: false,
    radioLines: [
      '¿Ese fierro anda o solo hace humo? ¡Sígueme si puedes en la bajada!',
      '¡Buena trazada! Pero en los adoquines de Bellavista mando yo.',
    ],
  },
];

export const INTERCEPTOR_LORE = {
  id: 'interceptor_via_cero',
  nickname: 'Aegis-04',
  fullName: 'Mustang GT Interceptor (Vía Cero Aegis-04)',
  carName: 'Mustang GT Interceptor',
  baseColor: '#101622',
  accentColor: '#E8EDF2',
  beaconColors: ['#FF1744', '#0070FF'],
  radioLines: [
    'Alerta Vía Cero: vehículo manual detectado. Iniciando contención.',
    'Por su seguridad, ceda el volante. Cerco magnético en progreso.',
  ],
};

export const RADIO_EVENTS = {
  start: [
    { speaker: 'Elena "La Llave"', accent: '#FFB703', text: 'Luces arriba, motor caliente. ¡Toma la punta en el cerro!' },
    { speaker: 'Elena "La Llave"', accent: '#FFB703', text: 'Vía Cero mira desde las cámaras. ¡Enséñales cómo se maneja!' },
    { speaker: 'Radio Puerto FM', accent: '#00F5FF', text: 'Señal libre en Valparaíso. ¡Pisa a fondo y domina la noche!' },
  ],
  overtake: [
    { speaker: 'Elena "La Llave"', accent: '#FFB703', text: '¡Adelantamiento limpio! Dejaste atrás su estela.' },
    { speaker: 'Chispa', accent: '#EAB308', text: '¡Ey! ¿De dónde sacaste esa salida de curva?' },
    { speaker: 'Brújula', accent: '#10B981', text: 'Buen hueco en el interior. Mantén esa línea.' },
  ],
  drift_combo: [
    { speaker: 'Elena "La Llave"', accent: '#FFB703', text: '¡Sostén ese ángulo! El taller entero está celebrando.' },
    { speaker: 'Cota Mil', accent: '#A855F7', text: 'Drift quirúrgico en adoquín. Así se baja un cerro.' },
    { speaker: 'Elena "La Llave"', accent: '#FFB703', text: '¡Combo de humo y neón! Tu barra de nitro sube al máximo.' },
  ],
  nitro: [
    { speaker: 'Elena "La Llave"', accent: '#FFB703', text: '¡Nitro encendido! Que vibre todo el mirador.' },
    { speaker: 'Radio Puerto FM', accent: '#00F5FF', text: '¡Descarga total! Velocidad punta liberada en el puerto.' },
    { speaker: 'El Yunque', accent: '#FF3B30', text: '¡Eso es empuje! Aguanta firme el volante.' },
  ],
  final_lap: [
    { speaker: 'Elena "La Llave"', accent: '#FFB703', text: '¡Última vuelta! Todo o nada hasta la meta del puerto.' },
    { speaker: 'Faro Negro', accent: '#38BDF8', text: 'Último giro. Aquí se separan los novatos de los capitanes.' },
    { speaker: 'Radio Puerto FM', accent: '#00F5FF', text: '¡Vuelta final! No sueltes la trazada ni un segundo.' },
  ],
  win: [
    { speaker: 'Elena "La Llave"', accent: '#FFB703', text: '¡Victoria porteña! Maestranza Pacífico sigue en pie.' },
    { speaker: 'Faro Negro', accent: '#38BDF8', text: 'Te ganaste el respeto del cerro. Esta ruta es tuya.' },
    { speaker: 'Radio Puerto FM', accent: '#00F5FF', text: '¡Triunfo en la noche! El volante sigue en manos humanas.' },
  ],
  lose: [
    { speaker: 'Elena "La Llave"', accent: '#FFB703', text: 'Tranquilo: vuelve al taller, afina la línea y sal de nuevo.' },
    { speaker: 'Chispa', accent: '#EAB308', text: 'Casi me alcanzas, pero hoy el cerro fue mío. ¿Revancha?' },
    { speaker: 'Elena "La Llave"', accent: '#FFB703', text: 'Un tropiezo no cierra el taller. Recarga y vuelve a pista.' },
  ],
  interceptor_alert: [
    { speaker: 'Aegis-04 (Vía Cero)', accent: '#00C2FF', text: 'Alerta Vía Cero: auto manual detectado. Iniciando cerco.' },
    { speaker: 'Elena "La Llave"', accent: '#FFB703', text: '¡Interceptor en el espejo! Usa drift y nitro para soltarlo.' },
    { speaker: 'Aegis-04 (Vía Cero)', accent: '#00C2FF', text: 'Por su bienestar, reduzca velocidad. Contención activa.' },
  ],
  emp_hit: [
    { speaker: 'Aegis-04 (Vía Cero)', accent: '#FF1E56', text: 'Tracción restringida. Homologación en curso.' },
    { speaker: 'Elena "La Llave"', accent: '#FFB703', text: '¡Pulso EMP! Aguanta un segundo y quema nitro al salir.' },
  ],
  evasion: [
    { speaker: 'Elena "La Llave"', accent: '#39FF14', text: '¡Evasión limpia! Dejaste atrás el cerco de Vía Cero.' },
    { speaker: 'Aegis-04 (Vía Cero)', accent: '#00C2FF', text: 'Objetivo fuera de rango magnético. Recalculando ruta.' },
  ],
};

const _lastPickIdx = Object.create(null);

/**
 * Devuelve un mensaje de radio sin repetir el mismo índice dos veces seguidas.
 */
export function pickRadioMessage(eventKey) {
  const list = RADIO_EVENTS[eventKey];
  if (!list || list.length === 0) return null;
  const prev = _lastPickIdx[eventKey] ?? -1;
  let idx = Math.floor(Math.random() * list.length);
  if (list.length > 1 && idx === prev) {
    idx = (idx + 1) % list.length;
  }
  _lastPickIdx[eventKey] = idx;
  return list[idx];
}
