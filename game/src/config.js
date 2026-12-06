// Every tuning number, colour and layout constant in one place. The game
// draws on a fixed 1280x720 field; the renderer letterboxes it onto any
// window, so no rule below depends on the screen size.

/** The field every screen draws in. */
export const VIEW = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds on the clock for the whole game: ten fusions to find. */
export const GAME_SECONDS = 120;
/** Wrong fusions allowed before the game ends. */
export const MAX_STRIKES = 3;
/** Hints per game; each one costs points. */
export const HINTS_PER_GAME = 3;
export const HINT_COST = 25;

/** Points for a fusion: base plus a streak bonus, capped. */
export const SCORE = { base: 100, streakStep: 25, streakCap: 200, winTimeBonus: 5 };

/** How long each fusion phase lasts, in seconds. */
export const PHASE = {
  /** Two tiles glow and drift together before the verdict. */
  fusing: 0.45,
  /** The fused word hangs big in the middle after a hit. */
  fused: 1.4,
  /** The wrong pair shakes and fades after a miss. */
  wrong: 0.9,
  /** A hinted tile glows for this long. */
  hint: 3,
};

/** The tray: two rows of four tiles. */
export const TRAY = {
  cols: 4,
  rows: 2,
  tileW: 200,
  tileH: 92,
  gapX: 18,
  gapY: 16,
  x: 216,
  y: 452,
};

/** The fusion stage: where the big word appears. */
export const STAGE = { x: 40, y: 92, w: 820, h: 330 };

/** The alchemy log panel. */
export const LOG = { x: 884, y: 92, w: 356, h: 330 };

/** The candy colours the tiles cycle through, one per tray slot. */
export const TILE_COLORS = ['#ff5a8a', '#ffb02e', '#2ee6c8', '#7b5cff', '#35e0ff', '#59d867', '#ff7a1a', '#e3b3ff'];

export const PALETTE = {
  backdropTop: '#160a2e',
  backdropBottom: '#3b0f54',
  panel: 'rgba(12, 8, 32, 0.82)',
  panelEdge: 'rgba(255, 176, 46, 0.45)',
  text: '#f4f0ff',
  muted: '#b9a8e0',
  gold: '#ffc94d',
  green: '#59d867',
  red: '#ff5a5a',
  cyan: '#35e0ff',
  pink: '#ff5a8a',
  ink: '#1a1033',
  tileEdge: 'rgba(255, 255, 255, 0.55)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'word-alchemy.best';
