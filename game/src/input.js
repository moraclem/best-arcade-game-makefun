// Keyboard and mouse, read as one input. Arrows or A/D circle the sun, W/S or
// Up/Down change orbit ring, Space or Enter confirms, R restarts instantly, P
// pauses. The mouse steers too: move the pointer and the wisp circles toward it,
// the wheel steps between rings, a click confirms. Input is sampled every frame,
// so a press answers in the same frame it lands.
import { CENTER } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

const CONFIRM_KEYS = new Set([' ', 'Enter']);
const PAUSE_KEYS = new Set(['p', 'P', 'Escape']);
const RESTART_KEYS = new Set(['r', 'R']);

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  /** The angle the mouse is pointing at, or null until the pointer first moves. */
  let mouseAngle = null;
  let mouseFresh = false;
  let ringStep = 0;

  function keyDown(event) {
    if (event.repeat) return;
    keys.add(event.key.length === 1 ? event.key.toLowerCase() : event.key);
    if (CONFIRM_KEYS.has(event.key)) actions |= ACTION_CONFIRM;
    if (PAUSE_KEYS.has(event.key)) actions |= ACTION_PAUSE;
    if (RESTART_KEYS.has(event.key)) actions |= ACTION_RESTART;
    if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') ringStep -= 1;
    if (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S') ringStep += 1;
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) event.preventDefault();
  }

  function keyUp(event) {
    keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  }

  function pointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width / canvas.width;
    const scaleY = rect.height / canvas.height;
    const x = (event.clientX - rect.left) / scaleX;
    const y = (event.clientY - rect.top) / scaleY;
    mouseAngle = Math.atan2(y - CENTER.y, x - CENTER.x);
    mouseFresh = true;
  }

  function wheel(event) {
    event.preventDefault();
    ringStep += event.deltaY > 0 ? 1 : -1;
  }

  function pointerDown() {
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('wheel', wheel, { passive: false });
  canvas.addEventListener('pointerdown', pointerDown);

  function keyHeld(...names) {
    return names.some((name) => keys.has(name));
  }

  return {
    /** -1, 0 or 1: which way around the sun this frame. Keys win over the mouse. */
    direction(playerAngle) {
      if (keyHeld('ArrowLeft', 'a', 'A')) return -1;
      if (keyHeld('ArrowRight', 'd', 'D')) return 1;
      if (mouseAngle === null || !mouseFresh) return 0;
      let delta = mouseAngle - playerAngle;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      if (Math.abs(delta) < 0.03) return 0;
      return delta > 0 ? 1 : -1;
    },
    /** -1, 0 or 1: a ring step queued since the last read (keys or wheel). */
    takeRingStep() {
      const step = Math.sign(ringStep);
      ringStep = 0;
      return step;
    },
    /** One-shot actions queued since the last read (confirm, pause, restart). */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
