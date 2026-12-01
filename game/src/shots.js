// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (pick a ripe crop, water a thirsty one, sow a seed, sleep when there is nothing to do),
// so the frame is what a short game really looks like and the same seed always gives
// the same frame.

import { CROPS, CROP_ORDER, STEP, TOTAL_DAYS } from './config.js';
import { EVENT_OVER, stageOf } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_DAYS = 4;
const STEP_CAP = 220000;

/** Put a crop on a plot at a given stage (0 seed .. 3 ripe) and wetness. */
function setCrop(plot, key, stage, moisture) {
  const days = CROPS[key].days;
  plot.crop = key;
  plot.growth = stage === 0 ? 0 : stage === 1 ? days * 0.4 : stage === 2 ? days * 0.75 : days;
  plot.moisture = moisture;
}

/** A demo garden for the title screen: every crop at several stages, some thirsty. */
function demoGarden(world) {
  const plots = world.state.plots;
  const plan = [
    ['radish', 3, 80], ['carrot', 2, 40], ['tomato', 1, 90], ['pumpkin', 0, 60], ['sunflower', 2, 20], ['radish', 3, 70],
    ['carrot', 3, 85], ['tomato', 2, 15], ['pumpkin', 1, 75], ['sunflower', 3, 55], ['radish', 2, 30], ['carrot', 0, 65],
    ['tomato', 3, 95], ['pumpkin', 2, 45], ['sunflower', 1, 80], ['radish', 1, 10], ['carrot', 2, 70], ['tomato', 0, 50],
  ];
  for (let i = 0; i < plots.length && i < plan.length; i += 1) {
    setCrop(plots[i], plan[i][0], plan[i][1], plan[i][2]);
  }
  world.state.gardener.x = 640;
  world.state.gardener.y = 620;
}

/**
 * The autopilot: each call returns the steering and the one-shot actions for one step.
 * It keeps a target plot (ripe first, thirsty second, empty third) and walks to it,
 * works it on arrival, then picks the next. When nothing is left to do it sleeps.
 * Seeds are sown round-robin so the garden shows every crop.
 */
function createAutopilot(world) {
  let target = null;
  let plantIndex = 0;

  function pickTarget() {
    const plots = world.state.plots;
    for (const plot of plots) {
      if (plot.crop && stageOf(plot) === 3) return plot;
    }
    for (const plot of plots) {
      if (plot.crop && plot.moisture < 25) return plot;
    }
    for (const plot of plots) {
      if (!plot.crop) return plot;
    }
    return null;
  }

  function chooseSeed() {
    for (let tries = 0; tries < CROP_ORDER.length; tries += 1) {
      const key = CROP_ORDER[plantIndex % CROP_ORDER.length];
      plantIndex += 1;
      if (world.state.seeds[key] > 0) {
        world.state.selected = key;
        return true;
      }
    }
    return false;
  }

  return function drive() {
    const g = world.state.gardener;
    if (!target) {
      target = pickTarget();
      if (target && !target.crop && !chooseSeed()) target = null;
    }
    if (!target) return { x: 0, y: 0, act: false, sleep: true };
    const dx = target.cx - g.x;
    const dy = target.cy - g.y;
    const d = Math.hypot(dx, dy);
    if (d < 40) {
      target = null;
      return { x: 0, y: 0, act: true, sleep: false };
    }
    return { x: dx / d, y: dy / d, act: false, sleep: false };
  };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return
 * the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    demoGarden(world);
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, 0, false, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const drive = createAutopilot(world);
  const endDay = name === 'end' ? TOTAL_DAYS + 1 : PLAY_DAYS + 1;
  let steps = 0;
  while (world.state.day < endDay && steps < STEP_CAP) {
    const move = drive();
    const events = world.step(STEP, move.x, move.y, move.act, move.sleep, false);
    steps += 1;
    if (events & EVENT_OVER) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.coins };
}
