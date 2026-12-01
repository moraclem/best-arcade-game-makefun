// The painter: everything on screen is drawn in code on one canvas — the star
// field, the pulsing sun, the orbit rings, the wisp and its trail, the drifting
// seeds and shards, the particles, and every screen: title, play (with the HUD),
// paused and game over. The HUD never moves: wave top-left, score top-centre,
// lives top-right, so a screenshot always shows a complete arcade game.
import { CENTER, LIVES, RINGS, SUN_RADIUS, VIEW } from './config.js';
import { entityPosition, playerPosition } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TAU = Math.PI * 2;

/** Fixed stars, placed once so the sky never flickers between frames. */
function makeStars() {
  const stars = [];
  let seed = 1234567;
  const next = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let index = 0; index < 130; index += 1) {
    stars.push({ x: next() * VIEW.width, y: next() * VIEW.height, size: 0.6 + next() * 1.5, phase: next() * TAU, speed: 0.6 + next() * 1.8 });
  }
  return stars;
}

function padScore(score) {
  return String(Math.max(0, Math.floor(score))).padStart(6, '0');
}

function drawBackground(ctx, time) {
  const gradient = ctx.createRadialGradient(CENTER.x, CENTER.y, 40, CENTER.x, CENTER.y, 560);
  gradient.addColorStop(0, '#1c1030');
  gradient.addColorStop(0.55, '#0d0a1e');
  gradient.addColorStop(1, '#05060f');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const star of drawBackground.stars) {
    const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(time * star.speed + star.phase));
    ctx.globalAlpha = twinkle * 0.9;
    ctx.fillStyle = '#cfe4ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}
drawBackground.stars = makeStars();

function drawSun(ctx, time, flare) {
  const pulse = 1 + 0.04 * Math.sin(time * 2.2);
  const radius = SUN_RADIUS * pulse + flare * 10;
  const glow = ctx.createRadialGradient(CENTER.x, CENTER.y, 4, CENTER.x, CENTER.y, radius + 70);
  glow.addColorStop(0, 'rgba(255, 196, 66, 0.95)');
  glow.addColorStop(0.35, 'rgba(255, 120, 40, 0.55)');
  glow.addColorStop(1, 'rgba(255, 80, 20, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, radius + 70, 0, TAU);
  ctx.fill();
  const body = ctx.createRadialGradient(CENTER.x - 8, CENTER.y - 10, 4, CENTER.x, CENTER.y, radius);
  body.addColorStop(0, '#fff3c4');
  body.addColorStop(0.6, '#ffb347');
  body.addColorStop(1, '#ff7a1a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, radius, 0, TAU);
  ctx.fill();
  // Twelve slow rays, so the sun reads as the centre of everything.
  ctx.strokeStyle = 'rgba(255, 180, 80, 0.5)';
  ctx.lineWidth = 2;
  for (let index = 0; index < 12; index += 1) {
    const angle = (index / 12) * TAU + time * 0.12;
    const inner = radius + 6;
    const outer = radius + 16 + 6 * Math.sin(time * 2 + index);
    ctx.beginPath();
    ctx.moveTo(CENTER.x + Math.cos(angle) * inner, CENTER.y + Math.sin(angle) * inner);
    ctx.lineTo(CENTER.x + Math.cos(angle) * outer, CENTER.y + Math.sin(angle) * outer);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 240, 200, 0.9)';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE SUN', CENTER.x, CENTER.y + radius + 34);
}

function drawRings(ctx, playerRing) {
  for (let index = 0; index < RINGS.length; index += 1) {
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, RINGS[index], 0, TAU);
    ctx.strokeStyle = index === playerRing ? 'rgba(120, 220, 255, 0.55)' : 'rgba(140, 160, 220, 0.18)';
    ctx.lineWidth = index === playerRing ? 2 : 1;
    ctx.stroke();
  }
  const labels = ['x3', 'x2', 'x1'];
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  for (let index = 0; index < RINGS.length; index += 1) {
    ctx.fillStyle = index === 0 ? 'rgba(255, 210, 90, 0.85)' : 'rgba(160, 180, 230, 0.55)';
    ctx.fillText(`${labels[index]} PTS`, CENTER.x + RINGS[index] - 8, CENTER.y - RINGS[index] + 16);
  }
}

function drawSeed(ctx, entity, time) {
  const pos = entityPosition(entity);
  const bob = 1 + 0.12 * Math.sin(entity.phase * 3);
  const glow = ctx.createRadialGradient(pos.x, pos.y, 1, pos.x, pos.y, entity.size * 2.4);
  glow.addColorStop(0, `hsla(${entity.hue}, 100%, 72%, 0.9)`);
  glow.addColorStop(1, `hsla(${entity.hue}, 100%, 60%, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, entity.size * 2.4, 0, TAU);
  ctx.fill();
  // A four-point star: two crossed diamonds, bright enough to spot at a glance.
  ctx.fillStyle = `hsl(${entity.hue}, 100%, 78%)`;
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(Math.sin(entity.phase) * 0.3);
  const size = entity.size * bob;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.38, -size * 0.38);
  ctx.lineTo(size, 0);
  ctx.lineTo(size * 0.38, size * 0.38);
  ctx.lineTo(0, size);
  ctx.lineTo(-size * 0.38, size * 0.38);
  ctx.lineTo(-size, 0);
  ctx.lineTo(-size * 0.38, -size * 0.38);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawShard(ctx, entity) {
  const pos = entityPosition(entity);
  const glow = ctx.createRadialGradient(pos.x, pos.y, 1, pos.x, pos.y, entity.size * 2);
  glow.addColorStop(0, 'rgba(190, 60, 220, 0.55)');
  glow.addColorStop(1, 'rgba(190, 60, 220, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, entity.size * 2, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(entity.rotation);
  ctx.fillStyle = '#1a0b26';
  ctx.strokeStyle = '#d040e0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const spikes = 7;
  for (let index = 0; index < spikes * 2; index += 1) {
    const angle = (index / (spikes * 2)) * TAU;
    const radius = index % 2 === 0 ? entity.size : entity.size * 0.45;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ff5ce1';
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, 3, 0, TAU);
  ctx.fill();
}

function drawPlayer(ctx, state, time) {
  const player = state.player;
  const pos = playerPosition(player);
  const blinking = player.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  // A short fading trail behind the wisp, so its motion reads at speed.
  for (let index = 1; index <= 6; index += 1) {
    const trailAngle = player.angle - index * 0.045 * Math.sign(1);
    const radius = RINGS[0] + (RINGS[RINGS.length - 1] - RINGS[0]) * player.ringFloat / (RINGS.length - 1);
    const x = CENTER.x + Math.cos(trailAngle) * radius;
    const y = CENTER.y + Math.sin(trailAngle) * radius;
    ctx.globalAlpha = 0.35 * (1 - index / 7);
    ctx.fillStyle = '#7ee7ff';
    ctx.beginPath();
    ctx.arc(x, y, 9 * (1 - index / 8), 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (blinking) ctx.globalAlpha = 0.35;
  const glow = ctx.createRadialGradient(pos.x, pos.y, 2, pos.x, pos.y, 30);
  glow.addColorStop(0, 'rgba(140, 240, 255, 0.95)');
  glow.addColorStop(0.5, 'rgba(60, 180, 255, 0.4)');
  glow.addColorStop(1, 'rgba(60, 180, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, 30, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#eafcff';
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, 12, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#0b2a3a';
  ctx.beginPath();
  ctx.arc(pos.x - 4, pos.y - 2, 2.4, 0, TAU);
  ctx.arc(pos.x + 4, pos.y - 2, 2.4, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, state) {
  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = `hsl(${particle.hue}, 100%, 70%)`;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const floater of state.floaters) {
    ctx.globalAlpha = Math.max(0, floater.life / floater.maxLife);
    ctx.fillStyle = '#ffe27a';
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, state, best) {
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(5, 8, 18, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, 52);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`WAVE ${state.wave}`, 18, 32);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SCORE ${padScore(state.score)}`, VIEW.width / 2, 33);
  ctx.textAlign = 'right';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffd76a';
  const lives = '●'.repeat(Math.max(0, state.lives)) + '○'.repeat(Math.max(0, LIVES - state.lives));
  ctx.fillText(lives, VIEW.width - 18, 26);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`BEST ${padScore(best)}`, VIEW.width - 18, 44);
  if (state.multiplier > 1) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe27a';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(`COMBO x${state.multiplier}  (${state.combo} in a row)`, VIEW.width / 2, 50);
  }
  if (state.banner > 0) {
    ctx.globalAlpha = Math.min(1, state.banner);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe27a';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(`WAVE ${state.wave}`, VIEW.width / 2, 150);
    ctx.globalAlpha = 1;
  }
  if (state.flash > 0) {
    ctx.globalAlpha = Math.min(1, state.flash);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5ce1';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(state.flashReason, VIEW.width / 2, 200);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#ffb3ec';
    ctx.fillText(`${state.lives} ${state.lives === 1 ? 'life' : 'lives'} left`, VIEW.width / 2, 226);
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, state, best) {
  ctx.fillStyle = 'rgba(4, 6, 14, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe27a';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('EMBER ORBIT', VIEW.width / 2, 190);
  ctx.fillStyle = '#bfe9ff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Catch the star-seeds. Dodge the void-shards.', VIEW.width / 2, 228);
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Steer with ← → or A / D — or move the mouse.', VIEW.width / 2, 300);
  ctx.fillText('Change ring with ↑ ↓ or W / S — or the mouse wheel.', VIEW.width / 2, 326);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('Inner ring pays x3. Outer ring pays x1. Risk pays.', VIEW.width / 2, 360);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Chain catches to raise your combo — one shard hit wipes it out.', VIEW.width / 2, 386);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) ctx.fillText('PRESS SPACE OR CLICK TO PLAY', VIEW.width / 2, 452);
  if (best > 0) {
    ctx.fillStyle = '#9fb4d8';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`BEST SCORE ${padScore(best)}`, VIEW.width / 2, 490);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4, 6, 14, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#bfe9ff';
  ctx.fillText('Press P or Space to keep playing', VIEW.width / 2, VIEW.height / 2 + 28);
}

function drawOver(ctx, state, best) {
  ctx.fillStyle = 'rgba(8, 4, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5c7a';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('GAME OVER', VIEW.width / 2, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE ${padScore(state.score)}`, VIEW.width / 2, 288);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(`BEST ${padScore(best)}   •   WAVE ${state.wave}   •   ${state.caught} SEEDS CAUGHT`, VIEW.width / 2, 326);
  ctx.fillStyle = '#bfe9ff';
  ctx.font = '16px system-ui, sans-serif';
  const line = state.score >= best && state.score > 0
    ? 'A new best — the sun remembers your orbit.'
    : 'The shards got you. The sun is still burning.';
  ctx.fillText(line, VIEW.width / 2, 360);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', VIEW.width / 2, 430);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.scale(dpr, dpr);

  function draw(state, screen, best) {
    ctx.save();
    if (state.shake > 0) {
      const magnitude = state.shake * 22;
      ctx.translate((Math.random() - 0.5) * magnitude, (Math.random() - 0.5) * magnitude);
    }
    drawBackground(ctx, state.time);
    drawSun(ctx, state.time, state.sunFlare);
    drawRings(ctx, state.player.ring);
    for (const entity of state.entities) {
      if (entity.kind === 'seed') drawSeed(ctx, entity, state.time);
      else drawShard(ctx, entity);
    }
    drawPlayer(ctx, state, state.time);
    drawParticles(ctx, state);
    // The title screen shows the HUD too (score 0, 3 lives, wave 1), painted
    // over the title dim so the cover screenshot already reads as a complete
    // arcade game.
    if (screen === SCREEN_TITLE) drawTitle(ctx, state, best);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_TITLE) drawHud(ctx, state, best);
    else if (screen === SCREEN_PAUSED) drawPaused(ctx);
    else if (screen === SCREEN_OVER) drawOver(ctx, state, best);
    ctx.restore();
  }

  return { draw };
}
