// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the garden's pattern. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.
import { BEST_KEY, CROP_ORDER, DAY_SECONDS, GARDENER, STEP, TOTAL_DAYS } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DAY, EVENT_HARVEST, EVENT_OVER, EVENT_PLANT, EVENT_WATER } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_SLEEP, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, seedAt, sleepAt } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function seasonInfo() {
  // Once the year is over the day stays at the last day (28), not one past it.
  const day = Math.min(world.state.day, TOTAL_DAYS);
  const seasonIndex = Math.min(3, Math.floor((day - 1) / 7));
  return {
    season: world.season(),
    seasonIndex,
    dayOfSeason: ((day - 1) % 7) + 1,
    daysPerSeason: 7,
    totalDays: TOTAL_DAYS,
    daySeconds: DAY_SECONDS,
    day,
  };
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, seasonInfo());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.toField, { seedAt, sleepAt });
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each harvest.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Sow, water and pick. 28 days in the year.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.coins > best) {
      best = world.state.coins;
      saveBest(best);
    }
    announce(`The year is over. Coins ${world.state.coins}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    const chosen = input.takeSelected();
    if (typeof chosen === 'number') {
      world.state.selected = CROP_ORDER[chosen];
    } else if (typeof chosen === 'string') {
      world.state.selected = chosen;
    }
    if (actions & ACTION_MUTE) sound.toggleMute();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    return actions;
  }

  function step(actions) {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, 0, 0, false, false, true);
      return;
    }
    const dir = input.direction(world.state.gardener);
    // Clicking a bed walks the gardener over and works it on arrival.
    let act = Boolean(actions & ACTION_CONFIRM);
    const wt = input.walkTarget();
    if (wt && !act) {
      const plot = world.nearestPlot(wt.x, wt.y);
      if (plot && Math.hypot(plot.cx - world.state.gardener.x, plot.cy - world.state.gardener.y) < GARDENER.reach) {
        act = true;
        input.clearWalk();
      }
    }
    const sleep = Boolean(actions & ACTION_SLEEP);
    const events = world.step(STEP, dir.x, dir.y, act, sleep, false);
    if (events & EVENT_PLANT) sound.plant();
    if (events & EVENT_WATER) sound.water();
    if (events & EVENT_HARVEST) {
      sound.harvest();
      announce(`Picked a crop. ${world.state.coins} coins.`);
    }
    if (events & EVENT_DAY) sound.day();
    if (events & EVENT_OVER) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(actions);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, seasonInfo());
  }

  // Leaving the tab pauses a running game rather than letting the daylight run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sprout and Sun. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
