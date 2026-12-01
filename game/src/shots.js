// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot, so the frame is what a short game really looks like and the
// same seed always gives the same frame.
//
// The pilot chases the nearest star-seed (switching rings to meet it) and keeps
// clear of shards it can see coming. The play scene's pilot looks well ahead and
// keeps its lives; the end scene's pilot is reckless — it chases seeds and ignores
// shards — so it is caught out once the waves speed up, as a hurried player is.
import { RINGS, STEP } from './config.js';
import { entityPosition, EVENT_OVER, KIND_SEED, KIND_SHARD, playerPosition } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
const HORIZON_PLAY = 0.9;
const HORIZON_END = 0.2;

/** Shortest signed angle from `from` to `to`, in (-PI, PI]. */
function angleDelta(from, to) {
  let delta = to - from;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta <= -Math.PI) delta += Math.PI * 2;
  return delta;
}

/** Seconds until a shard the wisp would meet if it kept circling this way. */
function timeToShard(state, direction, horizon) {
  const player = state.player;
  const radius = RINGS[player.ring];
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const angle = player.angle + direction * 2.9 * t;
    const x = 480 + Math.cos(angle) * radius;
    const y = 320 + Math.sin(angle) * radius;
    for (const entity of state.entities) {
      if (!entity.active || entity.kind !== KIND_SHARD) continue;
      const future = entityPosition({ ...entity, radius: entity.radius - entity.speed * t });
      if (Math.hypot(future.x - x, future.y - y) < 34) return t;
    }
  }
  return Infinity;
}

/** Steer toward the nearest seed, on the ring that meets it, unless a shard is near. */
function autopilot(state, horizon, reckless) {
  const player = state.player;
  const playerPos = playerPosition(player);
  let seed = null;
  let seedDistance = Infinity;
  for (const entity of state.entities) {
    if (!entity.active || entity.kind !== KIND_SEED) continue;
    const pos = entityPosition(entity);
    const distance = Math.hypot(pos.x - playerPos.x, pos.y - playerPos.y);
    if (distance < seedDistance) {
      seedDistance = distance;
      seed = entity;
    }
  }
  if (seed === null) return { direction: 0, ringStep: 0 };
  const seedPos = entityPosition(seed);
  const seedAngle = Math.atan2(seedPos.y - 320, seedPos.x - 480);
  const delta = angleDelta(player.angle, seedAngle);
  let direction = Math.abs(delta) < 0.05 ? 0 : delta > 0 ? 1 : -1;
  // A shard on the way in: circle the other way instead.
  if (!reckless) {
    const danger = timeToShard(state, direction, horizon);
    if (danger !== Infinity && timeToShard(state, -direction, horizon) > danger) direction = -direction;
  }
  // Meet the seed on its ring: the seed's radius picks the closest ring.
  const seedRadius = Math.hypot(seedPos.x - 480, seedPos.y - 320);
  let nearestRing = 0;
  for (let index = 1; index < RINGS.length; index += 1) {
    if (Math.abs(RINGS[index] - seedRadius) < Math.abs(RINGS[nearestRing] - seedRadius)) nearestRing = index;
  }
  const ringStep = nearestRing === player.ring ? 0 : nearestRing > player.ring ? 1 : -1;
  return { direction, ringStep };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, 0, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const reckless = name === 'end';
  const limit = reckless ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = reckless ? HORIZON_END : HORIZON_PLAY;
  for (let index = 0; index < limit / STEP; index += 1) {
    const move = autopilot(world.state, horizon, reckless);
    if (world.step(STEP, move.direction, move.ringStep, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
