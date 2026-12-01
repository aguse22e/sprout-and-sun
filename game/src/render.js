// Drawing only: the garden's state and the current screen in, pixels out. The 1280x720
// garden is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat shapes and canvas text for the HUD, the beds and the panels.

import { CROP_ORDER, CROPS, FIELD, FONT, GRID, PALETTE, SEASONS } from './config.js';
import { stageOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, top: 150, line: 34, bottom: 76 };
const SEED_CHIP = { w: 62, h: 52, gap: 8 };
const SEED_X0 = 1280 - 16 - CROP_ORDER.length * (SEED_CHIP.w + SEED_CHIP.gap) + SEED_CHIP.gap;
const SLEEP_BTN = { x: 1280 - 176, y: 656, w: 160, h: 44 };

function lerp(a, b, t) {
  return Math.round(a + (b - a) * t);
}
function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mixHex(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  return `rgb(${lerp(ca[0], cb[0], t)},${lerp(ca[1], cb[1], t)},${lerp(ca[2], cb[2], t)})`;
}

/** Where the seed chips sit, so input can hit-test them. */
export function seedAt(x, y) {
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const cx = SEED_X0 + i * (SEED_CHIP.w + SEED_CHIP.gap);
    if (x >= cx && x <= cx + SEED_CHIP.w && y >= 10 && y <= 10 + SEED_CHIP.h) return CROP_ORDER[i];
  }
  return null;
}
/** Whether a point hits the Sleep button. */
export function sleepAt(x, y) {
  return x >= SLEEP_BTN.x && x <= SLEEP_BTN.x + SLEEP_BTN.w && y >= SLEEP_BTN.y && y <= SLEEP_BTN.y + SLEEP_BTN.h;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, baseline) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = baseline || 'alphabetic';
    context.fillText(value, x, y);
  }
  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }
  function circle(x, y, r) {
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }
  function leaf(x, y, len, angle, color) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawCrop(plot) {
    const key = plot.crop;
    if (!key) return;
    const crop = CROPS[key];
    const stage = stageOf(plot);
    const cx = plot.cx;
    const base = plot.cy + GRID.plotH / 2 - 26;
    if (stage === 0) {
      context.fillStyle = '#5a3a1e';
      circle(cx - 14, base - 4, 3);
      circle(cx + 2, base - 8, 3);
      circle(cx + 16, base - 3, 3);
      return;
    }
    if (stage === 1) {
      context.strokeStyle = crop.leaf;
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(cx, base);
      context.lineTo(cx, base - 14);
      context.stroke();
      leaf(cx - 4, base - 12, 12, -0.7, crop.leaf);
      leaf(cx + 4, base - 12, 12, 0.7, crop.leaf);
      return;
    }
    if (stage === 2) {
      context.strokeStyle = crop.leaf;
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(cx, base);
      context.lineTo(cx, base - 30);
      context.stroke();
      leaf(cx - 8, base - 18, 18, -0.8, crop.leaf);
      leaf(cx + 8, base - 20, 18, 0.8, crop.leaf);
      leaf(cx, base - 30, 16, 0, crop.leaf);
      return;
    }
    // Stage 3: ripe, the vegetable itself shows.
    if (key === 'radish') {
      leaf(cx - 8, base - 26, 22, -0.6, crop.leaf);
      leaf(cx + 8, base - 26, 22, 0.6, crop.leaf);
      leaf(cx, base - 30, 20, 0, crop.leaf);
      context.fillStyle = crop.ripe;
      circle(cx, base - 8, 17);
      context.fillStyle = '#f7a8bc';
      circle(cx - 5, base - 12, 5);
    } else if (key === 'carrot') {
      leaf(cx - 8, base - 34, 24, -0.7, crop.leaf);
      leaf(cx + 8, base - 34, 24, 0.7, crop.leaf);
      leaf(cx, base - 38, 22, 0, crop.leaf);
      context.fillStyle = crop.ripe;
      context.beginPath();
      context.moveTo(cx - 13, base - 22);
      context.lineTo(cx + 13, base - 22);
      context.lineTo(cx, base + 8);
      context.closePath();
      context.fill();
    } else if (key === 'tomato') {
      context.fillStyle = crop.leaf;
      circle(cx - 16, base - 14, 14);
      circle(cx + 16, base - 14, 14);
      circle(cx, base - 26, 16);
      context.fillStyle = crop.ripe;
      circle(cx - 14, base - 10, 9);
      circle(cx + 14, base - 10, 9);
      circle(cx, base - 22, 10);
      context.fillStyle = '#ff8a7a';
      circle(cx - 16, base - 13, 3);
      circle(cx + 12, base - 13, 3);
    } else if (key === 'pumpkin') {
      context.strokeStyle = crop.leaf;
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(cx, base - 6);
      context.quadraticCurveTo(cx + 22, base - 26, cx + 34, base - 12);
      context.stroke();
      leaf(cx + 20, base - 18, 14, -0.5, crop.leaf);
      context.fillStyle = crop.ripe;
      context.beginPath();
      context.ellipse(cx, base - 4, 40, 26, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#c96a1e';
      context.beginPath();
      context.ellipse(cx, base - 4, 40, 26, 0, -0.6, 0.6);
      context.fill();
      context.fillStyle = crop.ripe;
      context.beginPath();
      context.ellipse(cx, base - 4, 40, 26, 0, Math.PI - 0.6, Math.PI + 0.6);
      context.fill();
      context.fillStyle = '#7a4a12';
      context.fillRect(cx - 3, base - 32, 6, 8);
    } else if (key === 'sunflower') {
      context.strokeStyle = crop.leaf;
      context.lineWidth = 5;
      context.beginPath();
      context.moveTo(cx, base);
      context.lineTo(cx, base - 58);
      context.stroke();
      leaf(cx - 8, base - 26, 18, -0.8, crop.leaf);
      leaf(cx + 8, base - 34, 18, 0.8, crop.leaf);
      for (let p = 0; p < 10; p += 1) {
        const a = (p / 10) * Math.PI * 2;
        context.fillStyle = crop.ripe;
        context.beginPath();
        context.ellipse(cx + Math.cos(a) * 20, base - 66 + Math.sin(a) * 20, 9, 5, a, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = '#6b4a12';
      circle(cx, base - 66, 13);
      context.fillStyle = '#8a6a2a';
      circle(cx - 4, base - 69, 2);
      circle(cx + 4, base - 63, 2);
      circle(cx + 3, base - 70, 2);
    }
  }

  function drawPlot(plot) {
    const x = plot.cx - GRID.plotW / 2;
    const y = plot.cy - GRID.plotH / 2;
    const wet = plot.moisture / 100;
    context.fillStyle = mixHex(PALETTE.soilDry, PALETTE.soilWet, wet);
    roundRect(x, y, GRID.plotW, GRID.plotH, 12);
    context.fill();
    context.strokeStyle = PALETTE.soilEdge;
    context.lineWidth = 3;
    context.stroke();
    // Furrows.
    context.strokeStyle = 'rgba(0,0,0,0.12)';
    context.lineWidth = 2;
    for (let f = 1; f <= 3; f += 1) {
      const fy = y + (GRID.plotH / 4) * f;
      context.beginPath();
      context.moveTo(x + 10, fy);
      context.lineTo(x + GRID.plotW - 10, fy);
      context.stroke();
    }
    drawCrop(plot);
    if (plot.crop && stageOf(plot) === 3) {
      // Ripe: a gold sparkle so the eye finds it.
      const sx = x + GRID.plotW - 22;
      const sy = y + 22;
      context.fillStyle = PALETTE.coin;
      context.beginPath();
      context.moveTo(sx, sy - 10);
      context.lineTo(sx + 3, sy - 3);
      context.lineTo(sx + 10, sy);
      context.lineTo(sx + 3, sy + 3);
      context.lineTo(sx, sy + 10);
      context.lineTo(sx - 3, sy + 3);
      context.lineTo(sx - 10, sy);
      context.lineTo(sx - 3, sy - 3);
      context.closePath();
      context.fill();
    } else if (plot.crop && plot.moisture < 25) {
      // Thirsty: a blue droplet asks to be watered.
      context.fillStyle = PALETTE.water;
      context.beginPath();
      context.moveTo(x + GRID.plotW - 20, y + 14);
      context.quadraticCurveTo(x + GRID.plotW - 30, y + 28, x + GRID.plotW - 20, y + 30);
      context.quadraticCurveTo(x + GRID.plotW - 10, y + 28, x + GRID.plotW - 20, y + 14);
      context.fill();
    }
  }

  function drawGardener(g) {
    const x = g.x;
    const y = g.y;
    // Shadow.
    context.fillStyle = 'rgba(0,0,0,0.18)';
    context.beginPath();
    context.ellipse(x, y + 20, 20, 7, 0, 0, Math.PI * 2);
    context.fill();
    // Body: blue overalls.
    context.fillStyle = PALETTE.gardener;
    roundRect(x - 13, y - 6, 26, 26, 8);
    context.fill();
    // Head and straw hat.
    context.fillStyle = '#f2c9a0';
    circle(x, y - 16, 11);
    context.fillStyle = PALETTE.hat;
    context.beginPath();
    context.ellipse(x, y - 22, 17, 6, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#e8b64c';
    context.beginPath();
    context.ellipse(x, y - 26, 10, 5, 0, Math.PI, 0);
    context.fill();
    // The watering can, held out in front.
    const canX = x + g.facing * 20;
    context.fillStyle = PALETTE.can;
    roundRect(canX - 9, y - 4, 18, 13, 4);
    context.fill();
    context.strokeStyle = PALETTE.can;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(canX + g.facing * 9, y + 2);
    context.lineTo(canX + g.facing * 18, y - 6);
    context.stroke();
    context.fillStyle = '#7fb8e8';
    circle(canX + g.facing * 19, y - 7, 3);
    // Watering: droplets falling from the spout.
    if (g.watering > 0) {
      context.fillStyle = PALETTE.water;
      for (let d = 0; d < 5; d += 1) {
        const dy = y + 8 + d * 7 + ((0.5 - g.watering) * 40);
        circle(canX + g.facing * (19 + d * 2), dy, 2.5);
      }
    }
    // Planting: a little puff of soil.
    if (g.planting > 0) {
      context.fillStyle = 'rgba(122,74,18,0.5)';
      circle(x + g.facing * 16, y + 14, 4);
      circle(x + g.facing * 22, y + 10, 3);
    }
  }

  function drawHud(state, seasonInfo) {
    // Top bar.
    context.fillStyle = 'rgba(44,36,23,0.55)';
    context.fillRect(0, 0, FIELD.width, 72);
    // Coins and day, left.
    context.fillStyle = PALETTE.coin;
    circle(30, 26, 11);
    context.fillStyle = '#b8860b';
    text('$', 30, 26, 18, '#b8860b', 'center', 'middle');
    text(`Coins ${state.coins}`, 48, 22, 26, '#fff8e6', 'left', 'top');
    text(`Day ${seasonInfo.day} of ${seasonInfo.totalDays}`, 48, 48, 16, '#e8dcc0', 'left', 'top');
    // Season calendar, centre.
    const calW = 400;
    const calX = (FIELD.width - calW) / 2;
    text(`${seasonInfo.season.name}  ·  Day ${seasonInfo.dayOfSeason} of ${seasonInfo.daysPerSeason}  ·  ★ ${CROPS[seasonInfo.season.favorite].name} pays double`, FIELD.width / 2, 12, 19, '#fff8e6', 'center', 'top');
    for (let s = 0; s < SEASONS.length; s += 1) {
      const w = 88;
      const x = calX + s * (w + 8);
      const active = s === seasonInfo.seasonIndex;
      context.fillStyle = active ? SEASONS[s].color : 'rgba(255,255,255,0.18)';
      roundRect(x, 36, w, 26, 8);
      context.fill();
      text(SEASONS[s].name, x + w / 2, 49, 14, active ? '#3a2c17' : '#fff8e6', 'center', 'middle');
      if (SEASONS[s].favorite) {
        text('★', x + w - 12, 49, 12, active ? '#8a5a00' : '#f2c94c', 'center', 'middle');
      }
    }
    // Season favourite note.
    // (The favourite is named in the calendar line above and starred on its season chip.)
    // Seed inventory, right: one chip per crop, the chosen one lifted.
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const key = CROP_ORDER[i];
      const x = SEED_X0 + i * (SEED_CHIP.w + SEED_CHIP.gap);
      const chosen = state.selected === key;
      context.fillStyle = chosen ? '#fff8e6' : 'rgba(255,255,255,0.16)';
      roundRect(x, chosen ? 6 : 10, SEED_CHIP.w, SEED_CHIP.h, 10);
      context.fill();
      if (chosen) {
        context.strokeStyle = PALETTE.coin;
        context.lineWidth = 3;
        context.stroke();
      }
      text(`${i + 1}`, x + 6, 16, 11, chosen ? PALETTE.muted : '#fff8e6', 'left', 'top');
      context.fillStyle = CROPS[key].ripe;
      circle(x + SEED_CHIP.w / 2, 30, 9);
      context.fillStyle = '#3f9e4d';
      context.fillRect(x + SEED_CHIP.w / 2 - 1, 14, 2, 6);
      text(`×${state.seeds[key]}`, x + SEED_CHIP.w / 2, 50, 14, chosen ? PALETTE.text : '#fff8e6', 'center', 'top');
    }
  }

  function drawBottom(state, seasonInfo) {
    // Bottom bar: harvest tally, the day clock, and the Sleep button.
    context.fillStyle = 'rgba(44,36,23,0.55)';
    context.fillRect(0, 648, FIELD.width, 72);
    let hx = 16;
    text('Harvest', hx, 664, 16, '#e8dcc0', 'left', 'top');
    hx += 78;
    for (const key of CROP_ORDER) {
      context.fillStyle = CROPS[key].ripe;
      circle(hx + 8, 672, 8);
      text(`×${state.harvest[key]}`, hx + 20, 664, 16, '#fff8e6', 'left', 'top');
      hx += 62;
    }
    text(`Picked ${state.harvested} in all`, 16, 692, 14, '#c9b98f', 'left', 'top');
    // Day clock.
    const barX = 470;
    const barW = 340;
    const frac = Math.max(0, state.dayTimer / seasonInfo.daySeconds);
    text('Daylight', barX, 660, 15, '#e8dcc0', 'left', 'top');
    context.fillStyle = 'rgba(255,255,255,0.2)';
    roundRect(barX, 680, barW, 14, 7);
    context.fill();
    context.fillStyle = frac > 0.25 ? '#f2c94c' : '#e5534b';
    roundRect(barX, 680, barW * frac, 14, 7);
    context.fill();
    text(`${Math.ceil(state.dayTimer)}s left`, barX + barW + 10, 682, 14, '#fff8e6', 'left', 'top');
    // Selected seed + hint.
    text(`${CROPS[state.selected].name} selected — ${CROPS[state.selected].days}d to ripe, sells ${state.selected === seasonInfo.season.favorite ? CROPS[state.selected].sell * 2 : CROPS[state.selected].sell} coins`, 470, 706, 13, '#c9b98f', 'left', 'top');
    // Sleep button.
    context.fillStyle = '#f2c94c';
    roundRect(SLEEP_BTN.x, SLEEP_BTN.y, SLEEP_BTN.w, SLEEP_BTN.h, 10);
    context.fill();
    text('Sleep  ⏎', SLEEP_BTN.x + SLEEP_BTN.w / 2, SLEEP_BTN.y + SLEEP_BTN.h / 2 + 1, 20, '#3a2c17', 'center', 'middle');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(44,36,23,0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, PANEL.width, height, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, '#b8860b', 'center');
  }

  /** Paint one frame: the garden, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, seasonInfo) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    // Grass and a path.
    context.fillStyle = seasonInfo.season.sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, 72, FIELD.width, 576);
    context.fillStyle = PALETTE.grassDark;
    for (let gx = 0; gx < FIELD.width; gx += 64) {
      context.fillRect(gx, 72, 32, 576);
    }
    context.fillStyle = PALETTE.path;
    context.fillRect(0, 596, FIELD.width, 52);
    for (const plot of state.plots) drawPlot(plot);
    drawGardener(state.gardener);
    if (screen === SCREEN_TITLE) {
      drawPanel('Sprout & Sun', [
        'A year in your garden: sow, water and pick,',
        'season by season, and sell the harvest.',
        'Season favourites pay double — plant them!',
        'Arrows/WASD or click to move · Space works a bed',
        best > 0 ? `Best year yet: ${best} coins` : '',
      ], 'Press Space or click to start');
      return;
    }
    drawHud(state, seasonInfo);
    drawBottom(state, seasonInfo);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The garden will wait for you.'], 'Press P to keep gardening');
    } else if (screen === SCREEN_OVER) {
      const lines = [
        `Final harvest: ${state.harvested} crops picked`,
        `Coins earned: ${state.coins}`,
        best > 0 ? `Best year: ${best} coins` : '',
      ];
      drawPanel('The year is over', lines, 'Press Space or click to plant a new year');
    }
  }

  /** Turn a pointer position in the window into garden coordinates. */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = (clientX - rect.left) * (canvas.width / rect.width);
    const py = (clientY - rect.top) * (canvas.height / rect.height);
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField };
}
