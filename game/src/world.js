// The garden's rules and state, with no drawing and no browser in it: the beds and their
// crops, the gardener and the watering can, the day and the seasons, coins and the seed and
// harvest inventories. step() advances one fixed step and returns what happened as bit
// flags, so the caller can react without the world knowing about screens or sound.

import {
  CROPS, CROP_ORDER, DAILY_SEEDS, DAY_SECONDS, DAYS_PER_SEASON, FAVORITE_MULT,
  GARDENER, GRID, SEASONS, TOTAL_DAYS, WATER,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_DAY = 8;
export const EVENT_OVER = 16;

/** A crop's growth stage: 0 seed, 1 sprout, 2 growing, 3 ripe and ready to pick. */
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const days = CROPS[plot.crop].days;
  if (plot.growth >= days) return 3;
  if (plot.growth >= days * 0.66) return 2;
  if (plot.growth >= days * 0.33) return 1;
  return 0;
}

export function createWorld(random) {
  const plots = [];
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      plots.push({
        col, row,
        cx: GRID.x + col * (GRID.plotW + GRID.gapX) + GRID.plotW / 2,
        cy: GRID.y + row * (GRID.plotH + GRID.gapY) + GRID.plotH / 2,
        crop: null, growth: 0, moisture: 0,
      });
    }
  }
  const gardener = { x: 0, y: 0, facing: 1, watering: 0, planting: 0, cooldown: 0 };
  const seeds = {};
  const harvest = {};
  for (const key of CROP_ORDER) {
    seeds[key] = 0;
    harvest[key] = 0;
  }
  const state = {
    plots, gardener, seeds, harvest,
    coins: 0, day: 1, dayTimer: DAY_SECONDS, selected: 'carrot',
    over: false, harvested: 0,
  };

  function seasonIndex() {
    return Math.min(SEASONS.length - 1, Math.floor((state.day - 1) / DAYS_PER_SEASON));
  }
  function season() {
    return SEASONS[seasonIndex()];
  }
  function dayOfSeason() {
    return ((state.day - 1) % DAYS_PER_SEASON) + 1;
  }
  function isFavorite(key) {
    return season().favorite === key;
  }
  function sellPrice(key) {
    return CROPS[key].sell * (isFavorite(key) ? FAVORITE_MULT : 1);
  }

  function reset() {
    for (const plot of plots) {
      plot.crop = null;
      plot.growth = 0;
      plot.moisture = 0;
    }
    gardener.x = 640;
    gardener.y = 620;
    gardener.facing = 1;
    gardener.watering = 0;
    gardener.planting = 0;
    gardener.cooldown = 0;
    for (const key of CROP_ORDER) {
      seeds[key] = CROPS[key].seed;
      harvest[key] = 0;
    }
    state.coins = 20;
    state.day = 1;
    state.dayTimer = DAY_SECONDS;
    state.selected = 'carrot';
    state.over = false;
    state.harvested = 0;
  }

  /** The plot nearest to (x, y), when it is close enough to work. */
  function nearestPlot(x, y) {
    let best = null;
    let bestDist = GARDENER.reach;
    for (const plot of plots) {
      const d = Math.hypot(plot.cx - x, plot.cy - y);
      if (d < bestDist) {
        bestDist = d;
        best = plot;
      }
    }
    return best;
  }

  function plant(plot) {
    const key = state.selected;
    if (!plot || plot.crop || seeds[key] <= 0) return 0;
    plot.crop = key;
    plot.growth = 0;
    plot.moisture = Math.max(plot.moisture, 40);
    seeds[key] -= 1;
    gardener.planting = 0.4;
    return EVENT_PLANT;
  }

  function water(plot) {
    if (!plot || !plot.crop || plot.moisture >= WATER.full) return 0;
    plot.moisture = WATER.full;
    gardener.watering = 0.5;
    return EVENT_WATER;
  }

  function pickCrop(plot) {
    if (!plot || !plot.crop || stageOf(plot) !== 3) return 0;
    const key = plot.crop;
    const price = sellPrice(key);
    state.coins += price;
    harvest[key] += 1;
    state.harvested += 1;
    plot.crop = null;
    plot.growth = 0;
    plot.moisture = Math.max(0, plot.moisture - 20);
    return EVENT_HARVEST;
  }

  /** The one context action on a plot: pick a ripe crop, water a thirsty one, or sow a seed. */
  function interact(plot) {
    if (!plot) return 0;
    if (plot.crop && stageOf(plot) === 3) return pickCrop(plot);
    if (plot.crop && plot.moisture < WATER.full) return water(plot);
    if (!plot.crop) return plant(plot);
    return 0;
  }

  /** Close the day: watered crops grow, the soil dries, a new day begins. */
  function endDay() {
    if (state.over) return EVENT_OVER;
    for (const plot of plots) {
      if (plot.crop && plot.moisture >= WATER.growthNeeds) {
        plot.growth = Math.min(CROPS[plot.crop].days, plot.growth + 1);
      }
      plot.moisture = Math.max(0, plot.moisture - WATER.dryPerDay);
    }
    state.day += 1;
    if (state.day > TOTAL_DAYS) {
      state.over = true;
      return EVENT_DAY | EVENT_OVER;
    }
    for (const key of CROP_ORDER) seeds[key] += DAILY_SEEDS;
    state.dayTimer = DAY_SECONDS;
    return EVENT_DAY;
  }

  /**
   * One fixed step. `dirX`/`dirY` is the gardener's steering (-1..1 each way). `act`
   * asks to work the nearest plot; `sleep` asks to end the day now. With `harmless`
   * set (the title screen's backdrop) the day never ends and nothing scores.
   */
  function step(dt, dirX, dirY, act, sleep, harmless) {
    let events = 0;
    if (state.over) return EVENT_OVER;
    if (gardener.cooldown > 0) gardener.cooldown = Math.max(0, gardener.cooldown - dt);
    if (gardener.watering > 0) gardener.watering = Math.max(0, gardener.watering - dt);
    if (gardener.planting > 0) gardener.planting = Math.max(0, gardener.planting - dt);

    const len = Math.hypot(dirX, dirY);
    if (len > 0.01) {
      gardener.x += (dirX / len) * GARDENER.speed * dt;
      gardener.y += (dirY / len) * GARDENER.speed * dt;
      gardener.x = Math.min(1240, Math.max(40, gardener.x));
      gardener.y = Math.min(660, Math.max(90, gardener.y));
      if (dirX !== 0) gardener.facing = dirX > 0 ? 1 : -1;
    }

    if (act && gardener.cooldown === 0) {
      const plot = nearestPlot(gardener.x, gardener.y);
      const done = interact(plot);
      if (done) {
        gardener.cooldown = 0.25;
        events |= done;
      }
    }

    if (!harmless) {
      if (sleep) {
        events |= endDay();
      } else {
        state.dayTimer -= dt;
        if (state.dayTimer <= 0) events |= endDay();
      }
    }
    return events;
  }

  reset();
  return {
    state, reset, step, interact, endDay, plant, water, pickCrop,
    nearestPlot, season, seasonIndex, dayOfSeason, isFavorite, sellPrice, stageOf,
  };
}
