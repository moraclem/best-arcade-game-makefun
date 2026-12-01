// The world: one wisp circling a sun, star-seeds drifting in to be caught and
// void-shards drifting in to be dodged. A step advances the simulation by a fixed
// 1/60 s and reports what happened as event flags, so the main loop and the
// screenshot autopilot drive the same rules.
//
// The rule, learned in ten seconds: steer around the sun, catch the glowing seeds,
// dodge the black shards. The depth: a seed caught on the inner ring pays triple,
// so the best scores live where the shards arrive fastest — and every catch in a
// row lifts a combo multiplier that a single hit wipes out.
import {
  CENTER,
  COMBO_MAX,
  COMBO_STEP,
  COMBO_WINDOW,
  DRIFT,
  LIVES,
  PLAYER,
  RING_POINTS,
  RINGS,
  SEEDS_PER_WAVE,
  SHARD,
  SPAWN,
  SPAWN_RADIUS,
  STEP,
  SUN_RADIUS,
} from './config.js';

export const EVENT_CATCH = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE = 8;

export const KIND_SEED = 'seed';
export const KIND_SHARD = 'shard';

const TAU = Math.PI * 2;

/** Where an entity sits, from its polar coordinates around the sun. */
export function entityPosition(entity) {
  return {
    x: CENTER.x + Math.cos(entity.angle) * entity.radius,
    y: CENTER.y + Math.sin(entity.angle) * entity.radius,
  };
}

/** The wisp's screen position from its angle and its (possibly mid-change) ring. */
export function playerPosition(player) {
  const radius = RINGS[0] + (RINGS[RINGS.length - 1] - RINGS[0]) * player.ringFloat / (RINGS.length - 1);
  return {
    x: CENTER.x + Math.cos(player.angle) * radius,
    y: CENTER.y + Math.sin(player.angle) * radius,
  };
}

function makeSeed(random, wave) {
  return {
    kind: KIND_SEED,
    angle: random.next() * TAU,
    radius: SPAWN_RADIUS + random.range(0, 30),
    speed: DRIFT.seedBase + DRIFT.seedPerWave * wave + random.range(-4, 6),
    wobble: random.range(0.1, 0.45) * (random.next() < 0.5 ? -1 : 1),
    phase: random.next() * TAU,
    size: random.range(9, 12),
    hue: random.pick([48, 38, 58, 175]),
    active: true,
  };
}

function makeShard(random, wave) {
  return {
    kind: KIND_SHARD,
    angle: random.next() * TAU,
    radius: SPAWN_RADIUS + random.range(0, 30),
    speed: DRIFT.shardBase + DRIFT.shardPerWave * wave + random.range(-4, 8),
    wobble: random.range(0.05, 0.25) * (random.next() < 0.5 ? -1 : 1),
    phase: random.next() * TAU,
    size: random.range(13, 17),
    spin: random.range(-2.4, 2.4),
    rotation: random.next() * TAU,
    active: true,
  };
}

export function createWorld(random) {
  const state = {
    player: { angle: -Math.PI / 2, ring: 1, ringFloat: 1, invulnerable: 0 },
    entities: [],
    particles: [],
    floaters: [],
    score: 0,
    lives: LIVES,
    wave: 1,
    caught: 0,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    spawnTimer: 0.6,
    time: 0,
    banner: 0,
    flash: 0,
    flashReason: '',
    shake: 0,
    sunFlare: 0,
  };

  function reset() {
    state.player.angle = -Math.PI / 2;
    state.player.ring = 1;
    state.player.ringFloat = 1;
    state.player.invulnerable = 0;
    state.entities = [];
    state.particles = [];
    state.floaters = [];
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.caught = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.multiplier = 1;
    state.spawnTimer = 0.6;
    state.time = 0;
    state.banner = 0;
    state.flash = 0;
    state.flashReason = '';
    state.shake = 0;
    state.sunFlare = 0;
  }

  function burst(x, y, hue, count, speed) {
    for (let index = 0; index < count; index += 1) {
      const angle = random.next() * TAU;
      const velocity = speed * (0.4 + random.next() * 0.8);
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: random.range(0.35, 0.7),
        maxLife: 0.7,
        hue,
        size: random.range(2, 4.5),
      });
    }
  }

  function spawn() {
    const shardChance = Math.min(SHARD.maxChance, SHARD.baseChance + SHARD.perWave * state.wave);
    state.entities.push(random.next() < shardChance ? makeShard(random, state.wave) : makeSeed(random, state.wave));
  }

  function catchSeed(seed, playerPos) {
    const ringIndex = state.player.ring;
    const points = RING_POINTS[ringIndex] * state.multiplier;
    state.score += points;
    state.caught += 1;
    state.combo += 1;
    state.comboTimer = COMBO_WINDOW;
    state.multiplier = Math.min(COMBO_MAX, 1 + Math.floor(state.combo / COMBO_STEP));
    state.floaters.push({ x: playerPos.x, y: playerPos.y - 22, text: `+${points}`, life: 0.9, maxLife: 0.9 });
    burst(playerPos.x, playerPos.y, seed.hue, 10, 130);
    const wave = 1 + Math.floor(state.caught / SEEDS_PER_WAVE);
    if (wave !== state.wave) {
      state.wave = wave;
      state.banner = 1.6;
      return EVENT_CATCH | EVENT_WAVE;
    }
    return EVENT_CATCH;
  }

  function hitShard(shard, playerPos) {
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.multiplier = 1;
    state.player.invulnerable = PLAYER.invulnerableSeconds;
    state.flash = 1.1;
    state.flashReason = 'VOID SHARD!';
    state.shake = 0.35;
    burst(playerPos.x, playerPos.y, 280, 16, 200);
    if (state.lives <= 0) return EVENT_HIT | EVENT_OVER;
    return EVENT_HIT;
  }

  /**
   * Advance the world one fixed step. `direction` is -1, 0 or 1 around the sun and
   * `ringStep` a queued ring change; in attract mode the wisp drifts on its own
   * and nothing can hurt it. Returns event flags (catch, hit, over, wave).
   */
  function step(dt, direction, ringStep, attract) {
    let events = 0;
    state.time += dt;
    const player = state.player;

    if (player.invulnerable > 0) player.invulnerable -= dt;
    if (state.banner > 0) state.banner -= dt;
    if (state.flash > 0) state.flash -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (state.sunFlare > 0) state.sunFlare -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 0;
        state.multiplier = 1;
      }
    }

    if (attract) {
      player.angle += 0.55 * dt;
    } else {
      player.angle += direction * PLAYER.angularSpeed * dt;
      if (ringStep !== 0) player.ring = Math.min(RINGS.length - 1, Math.max(0, player.ring + ringStep));
    }
    const ringTarget = player.ring;
    const ringDelta = ringTarget - player.ringFloat;
    const ringMove = PLAYER.ringSpeed * dt / (RINGS[1] - RINGS[0]);
    player.ringFloat += Math.abs(ringDelta) <= ringMove ? ringDelta : Math.sign(ringDelta) * ringMove;

    // Spawn the next drifter on the wave's clock.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawn();
      const interval = Math.max(SPAWN.minInterval, SPAWN.baseInterval - SPAWN.perWave * state.wave);
      state.spawnTimer = interval * random.range(0.8, 1.2);
    }

    const playerPos = playerPosition(player);
    for (const entity of state.entities) {
      if (!entity.active) continue;
      entity.radius -= entity.speed * dt;
      entity.angle += entity.wobble * dt;
      entity.phase += dt;
      if (entity.kind === KIND_SHARD) entity.rotation += entity.spin * dt;
      if (entity.radius <= SUN_RADIUS + 4) {
        entity.active = false;
        state.sunFlare = 0.5;
        continue;
      }
      const pos = entityPosition(entity);
      const dx = pos.x - playerPos.x;
      const dy = pos.y - playerPos.y;
      const distance = Math.hypot(dx, dy);
      if (attract || player.invulnerable > 0) continue;
      if (entity.kind === KIND_SEED && distance < PLAYER.radius + entity.size + 6) {
        entity.active = false;
        events |= catchSeed(entity, playerPos);
      } else if (entity.kind === KIND_SHARD && distance < PLAYER.radius + entity.size - 2) {
        entity.active = false;
        events |= hitShard(entity, playerPos);
        if (events & EVENT_OVER) break;
      }
    }
    state.entities = state.entities.filter((entity) => entity.active);

    for (const particle of state.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 1 - 2.2 * dt;
      particle.vy *= 1 - 2.2 * dt;
      particle.life -= dt;
    }
    state.particles = state.particles.filter((particle) => particle.life > 0);
    for (const floater of state.floaters) {
      floater.y -= 34 * dt;
      floater.life -= dt;
    }
    state.floaters = state.floaters.filter((floater) => floater.life > 0);
    return events;
  }

  return { state, reset, step };
}

// Re-exported so the shot autopilot and the renderer share one step size.
export { STEP };
