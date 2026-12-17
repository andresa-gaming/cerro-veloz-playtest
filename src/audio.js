/**
 * Cerro Veloz: Ruta Nocturna — Motor Musical y SFX 100% Web Audio API
 * Elaborado por: Diseñadora — Andresa Gemini Gaming
 * ES Module puro, cero archivos externos ni dependencias.
 * Estilo musical: Synth-Rock / Outrun Porteño en Re menor (D minor).
 */

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// -----------------------------------------------------------------------------
// PATRONES MUSICALES EN RE MENOR (D MINOR)
// -----------------------------------------------------------------------------

// Acordes de Menú (4 compases: Dm9 -> Bbmaj7 -> C6 -> Am7)
const MENU_CHORDS = [
  { root: 38, pad: [50, 57, 60, 64], arp: [62, 65, 69, 72, 74, 72, 69, 65] }, // Dm9
  { root: 34, pad: [46, 53, 57, 62], arp: [58, 62, 65, 69, 70, 69, 65, 62] }, // Bbmaj7
  { root: 36, pad: [48, 55, 57, 64], arp: [60, 64, 67, 69, 72, 69, 67, 64] }, // C6
  { root: 33, pad: [45, 52, 55, 60], arp: [57, 60, 64, 67, 69, 67, 64, 60] }, // Am7
];

// Progresión de Carrera 128 BPM (8 compases = 128 semicorcheas, Sección A + Sección B)
const RACE_BARS = [
  { root: 38, pad: [50, 57, 62, 65], arp: [62, 65, 69, 74] }, // Bar 0: Dm
  { root: 34, pad: [46, 53, 58, 62], arp: [58, 62, 65, 70] }, // Bar 1: Bb
  { root: 36, pad: [48, 55, 60, 64], arp: [60, 64, 67, 72] }, // Bar 2: C
  { root: 33, pad: [45, 52, 57, 60], arp: [57, 60, 64, 69] }, // Bar 3: Am
  { root: 38, pad: [50, 57, 62, 65], arp: [62, 65, 69, 74] }, // Bar 4: Dm
  { root: 34, pad: [46, 53, 58, 62], arp: [58, 62, 65, 70] }, // Bar 5: Bb
  { root: 41, pad: [53, 57, 60, 65], arp: [65, 69, 72, 77] }, // Bar 6: F
  { root: 36, pad: [48, 55, 60, 64], arp: [60, 64, 67, 73] }, // Bar 7: C -> A7 tension
];

// Melodía Lead Synth-Rock (16 pasos por compás × 8 compases; null = silencio, >0 = nota MIDI)
const RACE_LEAD_PATTERN = [
  // Compás 0 (Dm)
  74, null, null, 74, null, null, 77, null, 76, null, 74, null, 69, null, null, null,
  // Compás 1 (Bb)
  70, null, null, 70, null, null, 74, null, 72, null, 70, null, 69, null, 65, null,
  // Compás 2 (C)
  72, null, null, 72, null, null, 76, null, 74, null, 72, null, 67, null, null, null,
  // Compás 3 (Am)
  69, null, 72, null, 74, null, 72, null, 69, null, null, null, 67, null, 69, null,
  // Compás 4 (Dm — Sección B más heroica)
  77, null, null, 77, null, null, 81, null, 79, null, 77, null, 74, null, null, null,
  // Compás 5 (Bb)
  74, null, null, 77, null, null, 79, null, 77, null, 74, null, 70, null, null, null,
  // Compás 6 (F)
  81, null, null, 81, null, null, 84, null, 81, null, 79, null, 77, null, 74, null,
  // Compás 7 (C / A7 cierre hacia el loop)
  76, null, 79, null, 76, null, 74, null, 73, null, null, null, 76, null, 73, null,
];

// -----------------------------------------------------------------------------
// FÁBRICA DEL MOTOR DE AUDIO PROCEDURAL
// -----------------------------------------------------------------------------

export function createAudioEngine() {
  let ctx = null;
  let masterGain = null;
  let compressor = null;
  let musicGain = null;
  let sfxGain = null;
  let noiseBuffer = null;

  let muted = false;
  let masterVol = 0.85;
  let musicVol = 0.55;
  let sfxVol = 0.78;

  // Estado del secuenciador musical
  let musicMode = null; // 'menu' | 'race' | null
  let desiredMode = null;
  let musicIntensity = 0.5;
  let schedulerTimer = null;
  let nextNoteTime = 0;
  let currentStep = 0;

  // Rig continuo del motor / drift / nitro / offroad
  let engineRig = null;

  function createNoiseBuffer(audioCtx) {
    const length = audioCtx.sampleRate * 2;
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  function applyGainLevels() {
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;
    const targetMaster = muted ? 0 : masterVol;
    masterGain.gain.setTargetAtTime(targetMaster, now, 0.025);
    if (musicGain) musicGain.gain.setTargetAtTime(musicVol, now, 0.03);
    if (sfxGain) sfxGain.gain.setTargetAtTime(sfxVol, now, 0.03);
  }

  function ensureContext() {
    if (ctx) return true;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      ctx = new AudioCtx();

      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-12, ctx.currentTime);
      compressor.knee.setValueAtTime(16, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);
      compressor.attack.setValueAtTime(0.005, ctx.currentTime);
      compressor.release.setValueAtTime(0.14, ctx.currentTime);

      masterGain = ctx.createGain();
      musicGain = ctx.createGain();
      sfxGain = ctx.createGain();

      masterGain.gain.setValueAtTime(muted ? 0 : masterVol, ctx.currentTime);
      musicGain.gain.setValueAtTime(musicVol, ctx.currentTime);
      sfxGain.gain.setValueAtTime(sfxVol, ctx.currentTime);

      musicGain.connect(masterGain);
      sfxGain.connect(masterGain);
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);

      noiseBuffer = createNoiseBuffer(ctx);
      return true;
    } catch {
      return false;
    }
  }

  function unlock() {
    try {
      if (!ensureContext()) return false;
      if (ctx.state === 'suspended') {
        const p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
      applyGainLevels();
      if (desiredMode && !schedulerTimer) {
        startMusic(desiredMode, musicIntensity);
      }
      return true;
    } catch {
      return false;
    }
  }

  function setMuted(flag) {
    muted = Boolean(flag);
    applyGainLevels();
  }

  function isMuted() {
    return muted;
  }

  function setMasterVolume(v) {
    masterVol = clamp(Number(v) || 0, 0, 1);
    applyGainLevels();
  }

  function setMusicVolume(v) {
    musicVol = clamp(Number(v) || 0, 0, 1);
    applyGainLevels();
  }

  function setSfxVolume(v) {
    sfxVol = clamp(Number(v) || 0, 0, 1);
    applyGainLevels();
  }

  // ---------------------------------------------------------------------------
  // SINTETIZADORES DE INSTRUMENTOS MUSICALES (PROGRAMADOS CON TIEMPO EXACTO)
  // ---------------------------------------------------------------------------

  function triggerKick(time, gainAmt = 0.55) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(155, time);
    osc.frequency.exponentialRampToValueAtTime(44, time + 0.095);

    g.gain.setValueAtTime(gainAmt, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

    osc.connect(g);
    g.connect(musicGain);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  function triggerSnare(time, gainAmt = 0.28) {
    // Capa ruido pasa-banda estilo ochentero
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1750, time);
    filter.Q.setValueAtTime(0.9, time);

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(gainAmt, time);
    ng.gain.exponentialRampToValueAtTime(0.001, time + 0.16);

    src.connect(filter);
    filter.connect(ng);
    ng.connect(musicGain);
    src.start(time);
    src.stop(time + 0.18);

    // Cuerpo tonal del snare
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(205, time);
    osc.frequency.exponentialRampToValueAtTime(115, time + 0.08);
    og.gain.setValueAtTime(gainAmt * 0.72, time);
    og.gain.exponentialRampToValueAtTime(0.001, time + 0.1);

    osc.connect(og);
    og.connect(musicGain);
    osc.start(time);
    osc.stop(time + 0.12);
  }

  function triggerHat(time, open = false, gainAmt = 0.1) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(open ? 6500 : 8200, time);

    const dur = open ? 0.14 : 0.04;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainAmt, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);

    src.connect(hp);
    hp.connect(g);
    g.connect(musicGain);
    src.start(time);
    src.stop(time + dur + 0.015);
  }

  function triggerBass(time, midiNote, dur, cutoff, gainAmt = 0.26) {
    const freq = midiToFreq(midiNote);
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff * 1.45, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(180, cutoff * 0.6), time + dur);
    filter.Q.setValueAtTime(2.6, time);

    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(gainAmt, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(g);
    g.connect(musicGain);

    osc.start(time);
    sub.start(time);
    osc.stop(time + dur + 0.02);
    sub.stop(time + dur + 0.02);
  }

  function triggerPadChord(time, midiNotes, dur, gainAmt = 0.065) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620 + musicIntensity * 520, time);
    filter.Q.setValueAtTime(0.7, time);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0005, time);
    g.gain.linearRampToValueAtTime(gainAmt, time + Math.min(0.28, dur * 0.25));
    g.gain.setValueAtTime(gainAmt * 0.85, time + dur * 0.72);
    g.gain.exponentialRampToValueAtTime(0.0005, time + dur);

    filter.connect(g);
    g.connect(musicGain);

    for (let i = 0; i < midiNotes.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(midiNotes[i]), time);
      osc.detune.setValueAtTime((i - 1.5) * 4.5, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.04);
    }
  }

  function triggerArp(time, midiNote, dur, gainAmt = 0.11) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midiNote), time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200 + musicIntensity * 1400, time);

    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(gainAmt, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(g);
    g.connect(musicGain);

    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  function triggerLead(time, midiNote, dur, gainAmt = 0.14, addFifth = false) {
    const freq = midiToFreq(midiNote);
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, time);
    osc1.detune.setValueAtTime(-5, time);

    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq, time);
    osc2.detune.setValueAtTime(5, time);

    filter.type = 'lowpass';
    const cut = 1150 + musicIntensity * 1650;
    filter.frequency.setValueAtTime(cut, time);
    filter.frequency.exponentialRampToValueAtTime(cut * 0.65, time + dur);
    filter.Q.setValueAtTime(1.8, time);

    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(gainAmt, time + 0.012);
    g.gain.setValueAtTime(gainAmt * 0.82, time + dur * 0.65);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc1.connect(filter);
    osc2.connect(filter);

    if (addFifth) {
      const osc5 = ctx.createOscillator();
      osc5.type = 'triangle';
      osc5.frequency.setValueAtTime(midiToFreq(midiNote + 7), time);
      const g5 = ctx.createGain();
      g5.gain.setValueAtTime(0.38, time);
      osc5.connect(g5);
      g5.connect(filter);
      osc5.start(time);
      osc5.stop(time + dur + 0.03);
    }

    filter.connect(g);
    g.connect(musicGain);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.03);
    osc2.stop(time + dur + 0.03);
  }

  // ---------------------------------------------------------------------------
  // SECUENCIADOR LOOKAHEAD (PRECISO A 104 BPM EN MENÚ / 128 BPM EN CARRERA)
  // ---------------------------------------------------------------------------

  function scheduleMenuStep(step, time, stepDur) {
    const barIdx = Math.floor(step / 16) % MENU_CHORDS.length;
    const stepInBar = step % 16;
    const chord = MENU_CHORDS[barIdx];

    // Pad cálido al inicio de cada compás
    if (stepInBar === 0) {
      triggerPadChord(time, chord.pad, stepDur * 15.8, 0.075);
    }

    // Pulso de bajo nocturno en corcheas
    if (stepInBar % 2 === 0) {
      const octaveBoost = stepInBar % 4 === 2 ? 12 : 0;
      triggerBass(time, chord.root + octaveBoost, stepDur * 1.7, 360 + musicIntensity * 260, 0.2);
    }

    // Arpegio cristalino porteño
    if (stepInBar % 2 === 0) {
      const arpNote = chord.arp[(stepInBar / 2) % chord.arp.length];
      triggerArp(time, arpNote, stepDur * 1.9, 0.085);
    }

    // Pulso de kick suave en 1 y 3
    if (stepInBar === 0 || stepInBar === 8) {
      triggerKick(time, 0.34);
    }
    if (stepInBar === 12) {
      triggerHat(time, false, 0.05);
    }
  }

  function scheduleRaceStep(step, time, stepDur) {
    const barIdx = Math.floor(step / 16) % RACE_BARS.length;
    const stepInBar = step % 16;
    const bar = RACE_BARS[barIdx];
    const inten = musicIntensity;

    // 1) Kick punchy (4-on-the-floor + syncopation en cierre de frase)
    if (stepInBar % 4 === 0 || ((barIdx === 3 || barIdx === 7) && stepInBar === 14)) {
      triggerKick(time, 0.56);
    }

    // 2) Snare en tiempos 2 y 4
    if (stepInBar === 4 || stepInBar === 12) {
      triggerSnare(time, 0.28 + inten * 0.08);
    }

    // 3) Hi-hats en semicorcheas (más activos a mayor intensidad)
    if (stepInBar % 2 === 0 || inten > 0.35) {
      const isOpen = stepInBar % 4 === 2 && inten > 0.45;
      const accent = stepInBar % 2 === 0 ? 0.095 : 0.055;
      triggerHat(time, isOpen, accent * (0.75 + inten * 0.4));
    }

    // 4) Bajo arpegiado en Re menor (semicorcheas en octavas)
    const bassOctave = (stepInBar % 4 === 2 || stepInBar % 4 === 3) ? 12 : 0;
    const passingNote = (barIdx === 7 && stepInBar >= 12) ? 33 : bar.root; // turnaround A1
    const bassCutoff = 340 + inten * 1150;
    triggerBass(time, passingNote + bassOctave, stepDur * 0.92, bassCutoff, 0.25);

    // 5) Pad armónico atmosférico al inicio del compás
    if (stepInBar === 0) {
      triggerPadChord(time, bar.pad, stepDur * 15.5, 0.05 + inten * 0.025);
    }

    // 6) Melodía Lead Synth-Rock (entra desde intensidad moderada)
    if (inten >= 0.22) {
      const leadNote = RACE_LEAD_PATTERN[step % RACE_LEAD_PATTERN.length];
      if (leadNote !== null) {
        const leadGain = 0.09 + inten * 0.075;
        triggerLead(time, leadNote, stepDur * 2.4, leadGain, inten > 0.7);
      }
    }

    // 7) Capa extra de arpegio brillante en octava alta al acelerar / Nitro / Persecución
    if (inten >= 0.62) {
      const arpNote = bar.arp[stepInBar % bar.arp.length] + 12;
      triggerArp(time, arpNote, stepDur * 0.85, 0.055 + (inten - 0.62) * 0.12);
    }
  }

  function runScheduler() {
    if (!ctx || ctx.state !== 'running' || !musicMode) return;
    const bpm = musicMode === 'race' ? 128 : 104;
    const stepDur = 60 / bpm / 4; // semicorchea
    const lookahead = 0.12;

    // Resincronizar reloj al volver de pestaña en segundo plano (evita tormenta de nodos Web Audio)
    if (nextNoteTime < ctx.currentTime - 0.15) {
      nextNoteTime = ctx.currentTime + 0.05;
    }

    while (nextNoteTime < ctx.currentTime + lookahead) {
      if (musicMode === 'race') {
        scheduleRaceStep(currentStep, nextNoteTime, stepDur);
        currentStep = (currentStep + 1) % (RACE_BARS.length * 16);
      } else {
        scheduleMenuStep(currentStep, nextNoteTime, stepDur);
        currentStep = (currentStep + 1) % (MENU_CHORDS.length * 16);
      }
      nextNoteTime += stepDur;
    }
  }

  function startMusic(mode = 'menu', intensity = 0.5) {
    const normalizedMode = mode === 'race' ? 'race' : 'menu';
    desiredMode = normalizedMode;
    musicIntensity = clamp(intensity, 0, 1);

    if (!ctx) {
      ensureContext();
    }
    if (!ctx) return;

    if (musicMode === normalizedMode && schedulerTimer) {
      return;
    }

    stopMusic();
    musicMode = normalizedMode;
    desiredMode = normalizedMode;
    currentStep = 0;
    nextNoteTime = ctx.currentTime + 0.05;
    schedulerTimer = window.setInterval(runScheduler, 25);
  }

  function setMusicIntensity(v) {
    musicIntensity = clamp(Number(v) || 0, 0, 1);
  }

  function stopMusic() {
    if (schedulerTimer) {
      window.clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
    musicMode = null;
  }

  // ---------------------------------------------------------------------------
  // MOTOR CONTINUO MODULABLE POR RPM, DRIFT, NITRO Y OFF-ROAD
  // ---------------------------------------------------------------------------

  function ensureEngineRig() {
    if (engineRig || !ctx || !sfxGain) return engineRig;
    const now = ctx.currentTime;

    // Sub-bus de motor
    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, now);
    outGain.connect(sfxGain);

    // Filtro cálido pasa-bajos (evita sonido estridente/molesto)
    const engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.setValueAtTime(240, now);
    engFilter.Q.setValueAtTime(1.6, now);
    engFilter.connect(outGain);

    const oscMain = ctx.createOscillator();
    oscMain.type = 'sawtooth';
    oscMain.frequency.setValueAtTime(52, now);
    const gMain = ctx.createGain();
    gMain.gain.setValueAtTime(0.45, now);
    oscMain.connect(gMain);
    gMain.connect(engFilter);

    const oscSub = ctx.createOscillator();
    oscSub.type = 'triangle';
    oscSub.frequency.setValueAtTime(26, now);
    const gSub = ctx.createGain();
    gSub.gain.setValueAtTime(0.62, now);
    oscSub.connect(gSub);
    gSub.connect(engFilter);

    const oscHarm = ctx.createOscillator();
    oscHarm.type = 'triangle';
    oscHarm.frequency.setValueAtTime(78, now);
    const gHarm = ctx.createGain();
    gHarm.gain.setValueAtTime(0.18, now);
    oscHarm.connect(gHarm);
    gHarm.connect(engFilter);

    oscMain.start(now);
    oscSub.start(now);
    oscHarm.start(now);

    // Chirrido de neumáticos en drift (ruido filtrado suave)
    const driftSrc = ctx.createBufferSource();
    driftSrc.buffer = noiseBuffer;
    driftSrc.loop = true;
    const driftFilter = ctx.createBiquadFilter();
    driftFilter.type = 'bandpass';
    driftFilter.frequency.setValueAtTime(1320, now);
    driftFilter.Q.setValueAtTime(6.2, now);
    const driftGain = ctx.createGain();
    driftGain.gain.setValueAtTime(0.0001, now);
    driftSrc.connect(driftFilter);
    driftFilter.connect(driftGain);
    driftGain.connect(sfxGain);
    driftSrc.start(now);

    // Turbo / Nitro whoosh continuo
    const nitroSrc = ctx.createBufferSource();
    nitroSrc.buffer = noiseBuffer;
    nitroSrc.loop = true;
    const nitroFilter = ctx.createBiquadFilter();
    nitroFilter.type = 'bandpass';
    nitroFilter.frequency.setValueAtTime(780, now);
    nitroFilter.Q.setValueAtTime(1.2, now);
    const nitroGain = ctx.createGain();
    nitroGain.gain.setValueAtTime(0.0001, now);
    nitroSrc.connect(nitroFilter);
    nitroFilter.connect(nitroGain);
    nitroGain.connect(sfxGain);
    nitroSrc.start(now);

    // Silbido sutil de turbina en Nitro
    const turboOsc = ctx.createOscillator();
    turboOsc.type = 'triangle';
    turboOsc.frequency.setValueAtTime(740, now);
    const turboGain = ctx.createGain();
    turboGain.gain.setValueAtTime(0.0001, now);
    turboOsc.connect(turboGain);
    turboGain.connect(sfxGain);
    turboOsc.start(now);

    // Gravilla / berma off-road
    const offSrc = ctx.createBufferSource();
    offSrc.buffer = noiseBuffer;
    offSrc.loop = true;
    const offFilter = ctx.createBiquadFilter();
    offFilter.type = 'lowpass';
    offFilter.frequency.setValueAtTime(180, now);
    const offGain = ctx.createGain();
    offGain.gain.setValueAtTime(0.0001, now);
    offSrc.connect(offFilter);
    offFilter.connect(offGain);
    offGain.connect(sfxGain);
    offSrc.start(now);

    engineRig = {
      outGain,
      engFilter,
      oscMain,
      oscSub,
      oscHarm,
      driftFilter,
      driftGain,
      nitroFilter,
      nitroGain,
      turboOsc,
      turboGain,
      offGain,
    };
    return engineRig;
  }

  function updateEngine(params = {}) {
    if (!ctx || ctx.state !== 'running') return;
    const rig = ensureEngineRig();
    if (!rig) return;

    const {
      speedRatio = 0,
      rpmRatio = 0,
      gear = 1,
      drifting = false,
      nitro = false,
      offroad = false,
      active = false,
    } = params;

    const now = ctx.currentTime;
    const spd = clamp(speedRatio, 0, 1.5);
    const rpm = clamp(rpmRatio, 0, 1.2);
    const gNum = clamp(gear || 1, 1, 6);

    if (!active) {
      rig.outGain.gain.setTargetAtTime(0.0001, now, 0.05);
      rig.driftGain.gain.setTargetAtTime(0.0001, now, 0.04);
      rig.nitroGain.gain.setTargetAtTime(0.0001, now, 0.05);
      rig.turboGain.gain.setTargetAtTime(0.0001, now, 0.05);
      rig.offGain.gain.setTargetAtTime(0.0001, now, 0.05);
      return;
    }

    // Frecuencia base cálida y musical modulada por RPM y marcha
    const baseFreq = 46 + rpm * 86 + (gNum - 1) * 7 + (nitro ? 16 : 0);
    rig.oscMain.frequency.setTargetAtTime(baseFreq, now, 0.035);
    rig.oscSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.035);
    rig.oscHarm.frequency.setTargetAtTime(baseFreq * 1.5, now, 0.035);

    // Filtro pasa-bajos se abre con RPM y Nitro, manteniéndose siempre cálido (< 1050 Hz)
    const cutoff = 210 + rpm * 540 + spd * 110 + (nitro ? 190 : 0);
    rig.engFilter.frequency.setTargetAtTime(clamp(cutoff, 190, 1080), now, 0.04);

    // Volumen moderado y constante del motor
    const engVol = 0.095 + spd * 0.065 + (nitro ? 0.03 : 0);
    rig.outGain.gain.setTargetAtTime(clamp(engVol, 0.06, 0.21), now, 0.045);

    // Chirrido de drift
    const driftTarget = drifting && spd > 0.24 ? clamp(0.045 + spd * 0.04, 0, 0.095) : 0.0001;
    rig.driftFilter.frequency.setTargetAtTime(1180 + spd * 340, now, 0.05);
    rig.driftGain.gain.setTargetAtTime(driftTarget, now, 0.045);

    // Nitro whoosh + turbina sutil
    rig.nitroFilter.frequency.setTargetAtTime(620 + spd * 480, now, 0.05);
    rig.nitroGain.gain.setTargetAtTime(nitro ? 0.13 : 0.0001, now, 0.05);
    rig.turboOsc.frequency.setTargetAtTime(680 + spd * 360, now, 0.06);
    rig.turboGain.gain.setTargetAtTime(nitro ? 0.022 : 0.0001, now, 0.06);

    // Gravilla off-road
    rig.offGain.gain.setTargetAtTime(offroad && spd > 0.12 ? 0.11 : 0.0001, now, 0.05);
  }

  // ---------------------------------------------------------------------------
  // CATÁLOGO DE EFECTOS DE SONIDO (11 SFX DEDICADOS)
  // ---------------------------------------------------------------------------

  function playTone(freq, dur, type = 'triangle', gainAmt = 0.2, delay = 0, endFreq = null) {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + dur);
    }
    g.gain.setValueAtTime(0.001, start);
    g.gain.linearRampToValueAtTime(gainAmt, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);

    osc.connect(g);
    g.connect(sfxGain);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  function playNoiseBurst(dur, filterType, startFreq, endFreq, gainAmt = 0.25, q = 1.0, delay = 0) {
    const start = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(startFreq, start);
    if (endFreq !== startFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + dur);
    }
    filter.Q.setValueAtTime(q, start);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainAmt, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(sfxGain);
    src.start(start);
    src.stop(start + dur + 0.02);
  }

  function playSfx(type) {
    if (!ctx || ctx.state !== 'running') {
      if (!unlock() || !ctx || ctx.state !== 'running') return;
    }

    switch (type) {
      case 'countdown':
        playTone(440, 0.14, 'triangle', 0.22);
        playTone(880, 0.08, 'sine', 0.1);
        break;

      case 'go':
        playTone(587.33, 0.36, 'sawtooth', 0.16); // D5
        playTone(880.0, 0.38, 'triangle', 0.2);   // A5
        playTone(1174.66, 0.42, 'sine', 0.16);    // D6
        break;

      case 'nitro_start':
        playTone(130, 0.24, 'sine', 0.32, 0, 52); // sub punch
        playNoiseBurst(0.42, 'bandpass', 380, 2200, 0.3, 1.4);
        playTone(320, 0.26, 'triangle', 0.12, 0.02, 1180);
        break;

      case 'collision':
        playTone(125, 0.18, 'sine', 0.34, 0, 38);
        playNoiseBurst(0.16, 'bandpass', 950, 260, 0.28, 0.9);
        break;

      case 'overtake':
        playNoiseBurst(0.22, 'bandpass', 450, 1900, 0.16, 1.5);
        playTone(659.25, 0.1, 'triangle', 0.14, 0.02); // E5
        playTone(880.0, 0.16, 'triangle', 0.16, 0.09); // A5
        break;

      case 'lap':
        playTone(587.33, 0.11, 'triangle', 0.18, 0.0);  // D5
        playTone(698.46, 0.11, 'triangle', 0.18, 0.08); // F5
        playTone(880.0, 0.12, 'triangle', 0.2, 0.16);   // A5
        playTone(1174.66, 0.28, 'sine', 0.22, 0.24);    // D6
        break;

      case 'win': {
        // Fanfarria Outrun victoriosa
        const notes = [587.33, 698.46, 880.0, 1046.5, 1174.66];
        notes.forEach((f, idx) => {
          playTone(f, idx === notes.length - 1 ? 0.55 : 0.14, 'triangle', 0.2, idx * 0.09);
        });
        playTone(293.66, 0.65, 'sawtooth', 0.12, 0.36);
        break;
      }

      case 'lose': {
        // Cadencia nocturna descendente
        const notes = [587.33, 523.25, 466.16, 440.0];
        notes.forEach((f, idx) => {
          playTone(f, idx === notes.length - 1 ? 0.48 : 0.18, 'triangle', 0.18, idx * 0.14);
        });
        break;
      }

      case 'emp_warn':
        playTone(960, 0.11, 'sawtooth', 0.14, 0.0, 620);
        playTone(1120, 0.12, 'sawtooth', 0.15, 0.13, 520);
        break;

      case 'ui_click':
        playTone(760, 0.045, 'triangle', 0.14, 0, 1180);
        break;

      case 'ui_upgrade':
        playNoiseBurst(0.07, 'bandpass', 1600, 900, 0.14, 2.0);
        playTone(587.33, 0.09, 'triangle', 0.16, 0.03); // D5
        playTone(739.99, 0.09, 'triangle', 0.17, 0.1);  // F#5
        playTone(880.0, 0.1, 'triangle', 0.18, 0.17);   // A5
        playTone(1174.66, 0.24, 'sine', 0.2, 0.24);     // D6
        break;

      default:
        break;
    }
  }

  return {
    unlock,
    setMuted,
    isMuted,
    setMasterVolume,
    setMusicVolume,
    setSfxVolume,
    startMusic,
    setMusicIntensity,
    stopMusic,
    updateEngine,
    playSfx,
  };
}
