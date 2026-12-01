// Ember Orbit — the numbers that tune the game. One place for every constant, so
// balancing a wave means editing this file and nothing else.
export const STEP = 1 / 60;

/** Logical playfield; the renderer scales it to whatever window it gets. */
export const VIEW = { width: 960, height: 640 };
export const CENTER = { x: 480, y: 320 };

/** The three orbit rings the wisp can ride, innermost first. */
export const RINGS = [112, 182, 252];
/** The sun's radius: anything that drifts inside it is swallowed. */
export const SUN_RADIUS = 36;
/** Seeds and shards appear just outside this radius and drift inward. */
export const SPAWN_RADIUS = 348;

export const LIVES = 3;
export const BEST_KEY = 'ember-orbit-best';

/** The wisp: how fast it circles, how fast it changes ring, how big it is. */
export const PLAYER = {
  radius: 14,
  angularSpeed: 2.9,
  ringSpeed: 300,
  invulnerableSeconds: 1.6,
};

/** Base points for a seed caught on each ring: inner pays triple, outer pays least. */
export const RING_POINTS = [30, 20, 10];
/** A catch lifts the combo; every 4 catches in a row raises the multiplier, capped here. */
export const COMBO_STEP = 4;
export const COMBO_MAX = 5;
/** A catch only counts toward the combo if it lands within this many seconds. */
export const COMBO_WINDOW = 4;

/** A wave ends after this many seeds are caught; the next wave spawns faster. */
export const SEEDS_PER_WAVE = 10;
/** Spawn timing: a new seed or shard every interval, which shrinks with the wave. */
export const SPAWN = { baseInterval: 1.05, perWave: 0.07, minInterval: 0.34 };
/** Chance a spawn is a void shard instead of a star-seed, growing with the wave. */
export const SHARD = { baseChance: 0.12, perWave: 0.03, maxChance: 0.45 };
/** Inward drift speeds, in pixels per second, growing with the wave. */
export const DRIFT = {
  seedBase: 26,
  seedPerWave: 3,
  shardBase: 42,
  shardPerWave: 5,
};

/** How long the "WAVE 2" banner and the "VOID SHARD!" flash stay on screen. */
export const BANNER_SECONDS = 1.6;
export const FLASH_SECONDS = 1.1;
