// Keyboard and pointer input. Held keys give a steering direction; a pointer press on a
// plot sets a walk target the gardener follows and works on arrival; one-shot presses
// (work, sleep, pause, mute, seed choice) are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_SLEEP = 2;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space']);
const SLEEP = new Set(['Enter', 'KeyE']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);
const SEED_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'];

/**
 * `toField(clientX, clientY)` turns a pointer position into garden coordinates.
 * `hit` answers clicks on the interface: seedAt(x, y) returns a crop key or null,
 * sleepAt(x, y) says the Sleep button was hit.
 */
export function createInput(canvas, toField, hit) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let actions = 0;
  let selected = null;
  let goto = null;
  let pointerDown = false;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (SLEEP.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SLEEP;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (SEED_KEYS.includes(event.code)) {
      selected = SEED_KEYS.indexOf(event.code);
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    up = false;
    down = false;
    pointerDown = false;
    goto = null;
  });

  function point(event) {
    return toField(event.clientX, event.clientY);
  }

  canvas.addEventListener('pointerdown', (event) => {
    pointerDown = true;
    const p = point(event);
    const seed = hit.seedAt(p.x, p.y);
    if (seed) {
      selected = seed;
      return;
    }
    if (hit.sleepAt(p.x, p.y)) {
      actions |= ACTION_SLEEP;
      return;
    }
    goto = p;
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!pointerDown) return;
    goto = point(event);
  });
  canvas.addEventListener('pointerup', () => {
    pointerDown = false;
  });

  return {
    /** Steering this frame: keys first, else toward the pointer's walk target. */
    direction(gardener) {
      const kx = (right ? 1 : 0) - (left ? 1 : 0);
      const ky = (down ? 1 : 0) - (up ? 1 : 0);
      if (kx !== 0 || ky !== 0) {
        goto = null;
        return { x: kx, y: ky };
      }
      if (goto) {
        const dx = goto.x - gardener.x;
        const dy = goto.y - gardener.y;
        const d = Math.hypot(dx, dy);
        if (d < 12) {
          goto = null;
          return { x: 0, y: 0 };
        }
        return { x: dx / d, y: dy / d };
      }
      return { x: 0, y: 0 };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** A seed index (0..4) chosen since the last call, or a crop key, or null. */
    takeSelected() {
      const taken = selected;
      selected = null;
      return taken;
    },
    /** The walk target the pointer set, or null. */
    walkTarget() {
      return goto;
    },
    clearWalk() {
      goto = null;
    },
  };
}
