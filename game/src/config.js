// Every tuning number and colour in one place. The garden is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds of real time in one garden day; the day ends early when the player sleeps. */
export const DAY_SECONDS = 50;

/** Days in a season, and seasons in a year: 4 seasons of 7 days, 28 days in all. */
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { name: 'Spring', color: '#7ec850', favorite: 'radish', sky: '#bfe8a8', soil: '#8a5a33' },
  { name: 'Summer', color: '#f2c94c', favorite: 'tomato', sky: '#ffe9a8', soil: '#7d5230' },
  { name: 'Autumn', color: '#e8862e', favorite: 'pumpkin', sky: '#f7c98a', soil: '#6e4a2c' },
  { name: 'Winter', color: '#7fb2d9', favorite: 'carrot', sky: '#cfe4f2', soil: '#5f4630' },
];
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length;

/** The garden beds: 6 columns by 3 rows of plots. */
export const GRID = { cols: 6, rows: 3, plotW: 176, plotH: 150, gapX: 16, gapY: 18, x: 72, y: 96 };

export const GARDENER = {
  radius: 20,
  speed: 280,
  /** How close the gardener must be to a plot to work it. */
  reach: 78,
  /** Seconds a water or plant action takes before it lands. */
  actionTime: 0.35,
};

/** Water: a watering sets a bed's moisture to full; it dries a little each day. */
export const WATER = { full: 100, dryPerDay: 35, growthNeeds: 25 };

/** Crops: days to mature, coins a harvest sells for, and the colour of the ripe crop. */
export const CROPS = {
  radish: { name: 'Radish', days: 1, sell: 6, ripe: '#e14b6a', leaf: '#3f9e4d', seed: 4 },
  carrot: { name: 'Carrot', days: 2, sell: 14, ripe: '#ef7d2e', leaf: '#3f9e4d', seed: 4 },
  tomato: { name: 'Tomato', days: 2, sell: 18, ripe: '#d9392b', leaf: '#2f7d3a', seed: 4 },
  pumpkin: { name: 'Pumpkin', days: 3, sell: 30, ripe: '#e8862e', leaf: '#2f7d3a', seed: 4 },
  sunflower: { name: 'Sunflower', days: 3, sell: 24, ripe: '#f2c94c', leaf: '#3f9e4d', seed: 4 },
};
export const CROP_ORDER = ['radish', 'carrot', 'tomato', 'pumpkin', 'sunflower'];
/** Seeds the morning delivery brings at the start of each day. */
export const DAILY_SEEDS = 2;
/** A season favourite sells for twice its price. */
export const FAVORITE_MULT = 2;

export const PALETTE = {
  backdrop: '#2c2417',
  panel: '#fff8e6',
  panelEdge: '#d9c48f',
  text: '#3a2c17',
  muted: '#8a7a5c',
  coin: '#f2c94c',
  sky: '#bfe8a8',
  grass: '#8fce62',
  grassDark: '#79b34e',
  soilWet: '#5f3d22',
  soilDry: '#a97e4f',
  soilEdge: '#6b4a2a',
  gardener: '#4a7ec2',
  hat: '#f2d06b',
  can: '#4a90d9',
  water: '#5fb8f0',
  path: '#d9c48f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'sprout-and-sun.best';
