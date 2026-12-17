/**
 * Cerro Veloz: Ruta Nocturna — Gestor Multiplataforma de Entradas
 * Unifica Teclado PC, Multi-Touch 2 Pulgares (PointerEvent + deslizamiento) y Gamepad API estándar.
 * Cero sticky keys, cero scroll accidental, sin dependencias externas.
 */

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

const PREVENT_KEYS = new Set([
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

export function createInputManager(options = {}) {
  const {
    touchOverlay = null,
    steerZone = null,
    btnLeft = null,
    btnRight = null,
    btnDrift = null,
    btnNitro = null,
    btnBrake = null,
    btnGas = null,
    onPause = null,
    onMute = null,
    onRetry = null,
    onFirstGesture = null,
    initialAutoAccel = null,
  } = options;

  const isCoarsePointer =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;

  const keys = Object.create(null);
  let source = isCoarsePointer ? 'touch' : 'keyboard';
  let hasTouch = isCoarsePointer;
  let hasGamepad = false;
  let autoAccelExplicit = initialAutoAccel !== null;
  let autoAccel = autoAccelExplicit ? Boolean(initialAutoAccel) : isCoarsePointer;
  let firstGestureFired = false;

  // Estado suavizado para teclado (rampa rápida 0->1 en 0.08–0.09 s)
  let smoothSteer = 0;
  let smoothThrottle = 0;
  let smoothBrake = 0;

  // Estado táctil multi-touch independiente por pointerId
  const touchState = {
    steerPointerId: null,
    steerVal: 0,
    driftPointers: new Set(),
    nitroPointers: new Set(),
    brakePointers: new Set(),
    gasPointers: new Set(),
  };

  // Flanco ascendente de pausa en Gamepad
  let prevGamepadPause = false;
  let activeGamepadIndex = -1;

  function notifyGesture() {
    if (!firstGestureFired) {
      firstGestureFired = true;
      if (typeof onFirstGesture === 'function') onFirstGesture();
    }
  }

  function syncTouchOverlayVisibility() {
    if (!touchOverlay) return;
    const showTouch = hasTouch && !hasGamepad;
    touchOverlay.classList.toggle('touch-visible', showTouch);
    touchOverlay.classList.toggle('auto-accel-on', autoAccel);
  }

  function setAutoAccel(flag) {
    autoAccelExplicit = true;
    autoAccel = Boolean(flag);
    syncTouchOverlayVisibility();
  }

  function getAutoAccel() {
    return autoAccel;
  }

  function clearAllInputs() {
    for (const k in keys) keys[k] = false;
    touchState.steerPointerId = null;
    touchState.steerVal = 0;
    touchState.driftPointers.clear();
    touchState.nitroPointers.clear();
    touchState.brakePointers.clear();
    touchState.gasPointers.clear();
    smoothSteer = 0;
    smoothThrottle = 0;
    smoothBrake = 0;
    updateTouchVisuals();
  }

  function updateTouchVisuals() {
    if (btnLeft) btnLeft.classList.toggle('active', touchState.steerVal < -0.15);
    if (btnRight) btnRight.classList.toggle('active', touchState.steerVal > 0.15);
    if (btnDrift) btnDrift.classList.toggle('active', touchState.driftPointers.size > 0);
    if (btnNitro) btnNitro.classList.toggle('active', touchState.nitroPointers.size > 0);
    if (btnBrake) btnBrake.classList.toggle('active', touchState.brakePointers.size > 0);
    if (btnGas) btnGas.classList.toggle('active', touchState.gasPointers.size > 0);
  }

  // ---------------------------------------------------------------------------
  // 1) TECLADO PC
  // ---------------------------------------------------------------------------

  function handleKeyDown(e) {
    notifyGesture();
    if (PREVENT_KEYS.has(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;

    keys[e.code] = true;
    source = 'keyboard';
    hasGamepad = false;

    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (typeof onPause === 'function') onPause();
    } else if (e.code === 'KeyM') {
      if (typeof onMute === 'function') onMute();
    } else if (e.code === 'KeyR') {
      if (typeof onRetry === 'function') onRetry();
    }
  }

  function handleKeyUp(e) {
    if (PREVENT_KEYS.has(e.code)) {
      e.preventDefault();
    }
    keys[e.code] = false;
  }

  function handleBlur() {
    clearAllInputs();
  }

  function handleVisibilityChange() {
    if (document.hidden) clearAllInputs();
  }

  function handleGlobalTouchStart() {
    notifyGesture();
    if (!hasTouch) {
      hasTouch = true;
      if (!autoAccelExplicit) autoAccel = true;
    }
    hasGamepad = false;
    source = 'touch';
    syncTouchOverlayVisibility();
  }

  // ---------------------------------------------------------------------------
  // 2) TÁCTIL 2 PULGARES (POINTER EVENTS + DESLIZAMIENTO CONTINUO EN DIRECCIÓN)
  // ---------------------------------------------------------------------------

  function computeSteerFromPointer(clientX) {
    if (!steerZone) return 0;
    const rect = steerZone.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    const norm = ((clientX - rect.left) / rect.width) * 2 - 1; // [-1..+1]
    // Zona muerta central muy pequeña (0.08) + respuesta directa al tocar izquierda/derecha
    if (Math.abs(norm) < 0.08) return 0;
    const sign = norm > 0 ? 1 : -1;
    const mag = clamp((Math.abs(norm) - 0.08) / 0.55, 0.35, 1.0);
    return sign * mag;
  }

  const cleanupFns = [];

  function bindSteerZone() {
    if (!steerZone) return;

    const onDown = (e) => {
      e.preventDefault();
      notifyGesture();
      hasTouch = true;
      hasGamepad = false;
      source = 'touch';
      syncTouchOverlayVisibility();

      touchState.steerPointerId = e.pointerId;
      touchState.steerVal = computeSteerFromPointer(e.clientX);
      try { steerZone.setPointerCapture(e.pointerId); } catch {}
      updateTouchVisuals();
    };

    const onMove = (e) => {
      if (e.pointerId !== touchState.steerPointerId) return;
      e.preventDefault();
      touchState.steerVal = computeSteerFromPointer(e.clientX);
      updateTouchVisuals();
    };

    const onUp = (e) => {
      if (e.pointerId !== touchState.steerPointerId) return;
      e.preventDefault();
      touchState.steerPointerId = null;
      touchState.steerVal = 0;
      try { steerZone.releasePointerCapture(e.pointerId); } catch {}
      updateTouchVisuals();
    };

    steerZone.addEventListener('pointerdown', onDown, { passive: false });
    steerZone.addEventListener('pointermove', onMove, { passive: false });
    steerZone.addEventListener('pointerup', onUp, { passive: false });
    steerZone.addEventListener('pointercancel', onUp, { passive: false });
    steerZone.addEventListener('lostpointercapture', onUp);

    cleanupFns.push(() => {
      steerZone.removeEventListener('pointerdown', onDown);
      steerZone.removeEventListener('pointermove', onMove);
      steerZone.removeEventListener('pointerup', onUp);
      steerZone.removeEventListener('pointercancel', onUp);
      steerZone.removeEventListener('lostpointercapture', onUp);
    });
  }

  function bindHoldButton(el, pointerSet) {
    if (!el) return;

    const onDown = (e) => {
      e.preventDefault();
      notifyGesture();
      hasTouch = true;
      hasGamepad = false;
      source = 'touch';
      syncTouchOverlayVisibility();

      pointerSet.add(e.pointerId);
      try { el.setPointerCapture(e.pointerId); } catch {}
      updateTouchVisuals();
    };

    const onUp = (e) => {
      if (!pointerSet.has(e.pointerId)) return;
      e.preventDefault();
      pointerSet.delete(e.pointerId);
      try { el.releasePointerCapture(e.pointerId); } catch {}
      updateTouchVisuals();
    };

    el.addEventListener('pointerdown', onDown, { passive: false });
    el.addEventListener('pointerup', onUp, { passive: false });
    el.addEventListener('pointercancel', onUp, { passive: false });
    el.addEventListener('lostpointercapture', onUp);

    cleanupFns.push(() => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('lostpointercapture', onUp);
    });
  }

  // ---------------------------------------------------------------------------
  // 3) GAMEPAD API ESTÁNDAR
  // ---------------------------------------------------------------------------

  function pollGamepad() {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return null;
    }
    const pads = navigator.getGamepads();
    if (!pads) return null;

    let gp = null;
    if (activeGamepadIndex >= 0 && pads[activeGamepadIndex]) {
      gp = pads[activeGamepadIndex];
    } else {
      for (let i = 0; i < pads.length; i++) {
        if (pads[i] && pads[i].connected) {
          gp = pads[i];
          activeGamepadIndex = i;
          break;
        }
      }
    }
    if (!gp) return null;

    const btn = (i) => (gp.buttons[i] ? gp.buttons[i].value : 0);
    const pressed = (i) => Boolean(gp.buttons[i] && gp.buttons[i].pressed);

    // Stick izquierdo con zona muerta 0.15 y curva |x|^1.35 + D-Pad
    let rawAxis = gp.axes[0] || 0;
    let steer = 0;
    if (Math.abs(rawAxis) > 0.15) {
      const mag = clamp((Math.abs(rawAxis) - 0.15) / 0.85, 0, 1);
      steer = Math.sign(rawAxis) * Math.pow(mag, 1.35);
    }
    if (pressed(14)) steer = -1;
    if (pressed(15)) steer = 1;

    const throttle = Math.max(btn(7), pressed(0) ? 1 : 0);
    const brake = btn(6);
    const drift = pressed(1) || pressed(4);
    const nitro = pressed(2) || pressed(5);
    const pausePressed = pressed(9);

    if (pausePressed && !prevGamepadPause) {
      if (typeof onPause === 'function') onPause();
    }
    prevGamepadPause = pausePressed;

    const anyInput =
      Math.abs(steer) > 0.05 || throttle > 0.08 || brake > 0.08 || drift || nitro;

    if (anyInput) {
      notifyGesture();
      if (!hasGamepad) {
        hasGamepad = true;
        source = 'gamepad';
        syncTouchOverlayVisibility();
      }
    }

    return { gp, anyInput, steer, throttle, brake, drift, nitro };
  }

  function triggerRumble(intensity = 0.25, durationMs = 110) {
    if (!hasGamepad || typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
    const pads = navigator.getGamepads();
    const gp = pads && pads[activeGamepadIndex];
    const act = gp && gp.vibrationActuator;
    if (act && typeof act.playEffect === 'function') {
      try {
        act.playEffect('dual-rumble', {
          startDelay: 0,
          duration: durationMs,
          weakMagnitude: intensity,
          strongMagnitude: intensity * 0.7,
        });
      } catch {}
    }
  }

  // ---------------------------------------------------------------------------
  // 4) POLLING UNIFICADO POR FRAME
  // ---------------------------------------------------------------------------

  function sample(dt) {
    const step = clamp(dt || 0.016, 0, 0.05);

    // Teclado
    const kLeft = Boolean(keys.KeyA || keys.ArrowLeft);
    const kRight = Boolean(keys.KeyD || keys.ArrowRight);
    const kUp = Boolean(keys.KeyW || keys.ArrowUp);
    const kDown = Boolean(keys.KeyS || keys.ArrowDown);
    const kSpace = Boolean(keys.Space);
    const kShift = Boolean(keys.ShiftLeft || keys.ShiftRight);
    const kNitroKey = Boolean(keys.KeyN || keys.KeyX || keys.KeyZ);

    const kRawSteer = (kRight ? 1 : 0) - (kLeft ? 1 : 0);
    const kRawThrottle = kUp ? 1 : 0;
    const kRawBrake = kDown ? 1 : 0;

    // Rampa rápida de teclado: 0->1 en ~0.08-0.09s
    const steerRate = step / 0.085;
    const pedalRate = step / 0.075;
    if (kRawSteer !== 0) {
      const target = kRawSteer;
      if (Math.sign(smoothSteer) !== Math.sign(target)) smoothSteer = 0;
      smoothSteer = clamp(smoothSteer + target * steerRate, -1, 1);
    } else {
      if (Math.abs(smoothSteer) <= steerRate) smoothSteer = 0;
      else smoothSteer -= Math.sign(smoothSteer) * steerRate;
    }

    smoothThrottle = kRawThrottle > smoothThrottle
      ? Math.min(kRawThrottle, smoothThrottle + pedalRate)
      : Math.max(kRawThrottle, smoothThrottle - pedalRate * 1.4);

    smoothBrake = kRawBrake > smoothBrake
      ? Math.min(kRawBrake, smoothBrake + pedalRate * 1.5)
      : Math.max(kRawBrake, smoothBrake - pedalRate * 1.6);

    // Regla anti-conflicto de Shift en GDD:
    // - Space siempre Drift; N/X/Z siempre Nitro.
    // - Shift + dirección lateral en curva -> Drift; Shift + acelerar sin giro -> Nitro.
    const kDrift = kSpace || (kShift && Math.abs(kRawSteer) > 0.1);
    const kNitro = kNitroKey || (kShift && Math.abs(kRawSteer) <= 0.1 && kUp);

    // Táctil
    const tSteer = touchState.steerVal;
    const tDrift = touchState.driftPointers.size > 0;
    const tNitro = touchState.nitroPointers.size > 0;
    const tBrake = touchState.brakePointers.size > 0 ? 1 : 0;
    const tGas = touchState.gasPointers.size > 0 ? 1 : 0;

    // Gamepad
    const gpState = pollGamepad();

    // Combinación unificada priorizando la fuente activa sin pisarse
    let steer = smoothSteer;
    let throttle = smoothThrottle;
    let brake = smoothBrake;
    let drift = kDrift;
    let nitro = kNitro;

    if (Math.abs(tSteer) > 0.01) steer = tSteer;
    if (tBrake > 0) brake = Math.max(brake, tBrake);
    if (tGas > 0) throttle = Math.max(throttle, tGas);
    if (tDrift) drift = true;
    if (tNitro) nitro = true;

    if (gpState && gpState.anyInput) {
      if (Math.abs(gpState.steer) > 0.01) steer = gpState.steer;
      throttle = Math.max(throttle, gpState.throttle);
      brake = Math.max(brake, gpState.brake);
      drift = drift || gpState.drift;
      nitro = nitro || gpState.nitro;
    }

    // Auto-Aceleración (activa por defecto en táctil y configurable en PC)
    if (autoAccel && brake < 0.15) {
      throttle = Math.max(throttle, 1.0);
    }

    return {
      steer: clamp(steer, -1, 1),
      throttle: clamp(throttle, 0, 1),
      brake: clamp(brake, 0, 1),
      drift,
      nitro,
      autoAccel,
      source,
      hasTouch,
      hasGamepad,
    };
  }

  // Registrar listeners
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp, { passive: false });
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('touchstart', handleGlobalTouchStart, { passive: true });
  }

  bindSteerZone();
  bindHoldButton(btnDrift, touchState.driftPointers);
  bindHoldButton(btnNitro, touchState.nitroPointers);
  bindHoldButton(btnBrake, touchState.brakePointers);
  bindHoldButton(btnGas, touchState.gasPointers);
  syncTouchOverlayVisibility();

  function destroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('touchstart', handleGlobalTouchStart);
    }
    for (let i = 0; i < cleanupFns.length; i++) cleanupFns[i]();
  }

  return {
    sample,
    clearAllInputs,
    setAutoAccel,
    getAutoAccel,
    triggerRumble,
    syncTouchOverlayVisibility,
    destroy,
  };
}
