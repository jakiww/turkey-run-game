// Gobble Dash — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 620, horizonY: 400 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many metres the turkey must cover to reach the woods and escape. */
export const ESCAPE_DISTANCE = 3000;

/** Pixels of scroll per metre of distance. */
export const PX_PER_METRE = 10;

export const TURKEY = {
  baseX: 230,
  minX: 120,
  maxX: 480,
  width: 66,
  height: 58,
  duckHeight: 34,
  moveSpeed: 340,
  driftBack: 90,
  jumpVelocity: 860,
  gravity: 2500,
  /** Releasing jump early cuts the rise, so taps hop and holds leap. */
  jumpCut: 0.45,
  hideSeconds: 2.6,
  hideCooldown: 6,
  invulnerable: 1.4,
};

export const FARMER = {
  startGap: 250,
  maxGap: 300,
  /** Gap the turkey wins back each clean second of running. */
  recoverPerSecond: 5,
  /** Gap lost when the turkey stumbles into something. */
  stumbleLoss: 62,
  /** Gap lost when a knife lands on the turkey. */
  knifeLoss: 48,
  /** Gap won while the farmer searches a haystack. */
  searchBonus: 120,
  /** Seconds between the farmer's sprint lunges. */
  sprintEvery: 20,
  sprintTelegraph: 0.8,
  sprintLunge: 0.7,
  sprintLoss: 92,
};

export const LIVES = 3;

export const STAGES = [
  { name: 'THE FARMYARD', from: 0, to: 900, speed: 280, knife: false, oven: false },
  { name: 'THE BARN', from: 900, to: 1900, speed: 330, knife: true, oven: false },
  { name: 'THE KITCHEN', from: 1900, to: 3000, speed: 385, knife: true, oven: true },
];

/** Speed grows with distance, on top of the stage's base speed. */
export const SPEED_PER_METRE = 0.045;
export const SPEED_MAX = 560;

export const SPAWN = {
  /** Seconds between ground obstacles; shrinks as the run goes on. */
  obstacleEvery: 1.55,
  obstacleShrink: 0.00012,
  obstacleMin: 0.85,
  knifeEvery: 2.6,
  knifeMin: 1.5,
  cornEvery: 1.1,
  cornJitter: 0.7,
  goldenChance: 0.14,
  featherChance: 0.05,
  haystackEvery: 14,
  /** Minimum scroll pixels between two tall obstacles, so every jump stays fair. */
  minObstacleGap: 260,
};

export const SCORE = {
  perMetre: 1,
  corn: 10,
  goldenCorn: 25,
  stageBonus: 150,
  escapeBonus: 500,
};

export const PALETTE = {
  skyTop: '#f7b267',
  skyMid: '#f4845f',
  skyLow: '#f7d08a',
  kitchenWall: '#e8b48a',
  kitchenTile: '#c96f4a',
  hillFar: '#b5773a',
  hillNear: '#8a5a2b',
  grass: '#7d9b3f',
  dirt: '#a4713d',
  dirtDark: '#8a5c2e',
  fence: '#7a4a26',
  hay: '#e8c25a',
  hayDark: '#c99a2e',
  mud: '#6b4a26',
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3d22',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c96f4a'],
  turkeyHead: '#e8e2d5',
  wattle: '#e5534b',
  beak: '#f2a93b',
  farmerShirt: '#c0392b',
  farmerOveralls: '#3b5b8a',
  farmerSkin: '#e8b48a',
  farmerHat: '#e8c25a',
  knifeBlade: '#dfe5ec',
  knifeHandle: '#5a3a22',
  corn: '#f2c94c',
  cornHusk: '#5a8a3c',
  gold: '#ffd94a',
  oven: '#5a5f6b',
  ovenDoor: '#2b2f38',
  flame: ['#ff9d00', '#ff6a00', '#ffd23e'],
  panel: 'rgba(43, 32, 22, 0.82)',
  text: '#fff3dd',
  muted: '#d8c3a5',
  danger: '#ff5a4a',
  good: '#8fd14f',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
