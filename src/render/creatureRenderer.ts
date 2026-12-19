/**
 * Procedural rectangle-based creature sprite renderer.
 * Every enemy, bird, animal, boss, and shoulder pet is drawn using crisp rectangles
 * with a 1px outline in a darker shade of its main color, 2-4 frame animations,
 * and clean white hit flashes.
 */

import { BIRDS } from '../data/fauna';
import type { ActiveBoss } from '../entities/bosses';
import type { EnemyEntity } from '../entities/enemies';
import type { AnimalEntity, BirdEntity } from '../entities/fauna';
import type { ArenaHazard, FirePatch, FloatingText, Projectile } from '../entities/projectiles';

const shadeCache = new Map<string, string>();

function darkenHex(hex: string, factor = 0.58): string {
  const key = `${hex}_${factor}`;
  const cached = shadeCache.get(key);
  if (cached) return cached;
  const clean = hex.replace('#', '');
  const r = Math.max(0, Math.floor(parseInt(clean.slice(0, 2), 16) * factor));
  const g = Math.max(0, Math.floor(parseInt(clean.slice(2, 4), 16) * factor));
  const b = Math.max(0, Math.floor(parseInt(clean.slice(4, 6), 16) * factor));
  const out = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  shadeCache.set(key, out);
  return out;
}

/** Draw a pixel-aligned rectangle with a 1px darker outline. */
function rectOutline(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline?: string
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  ctx.fillStyle = outline ?? darkenHex(fill, 0.55);
  ctx.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
  ctx.fillStyle = fill;
  ctx.fillRect(rx, ry, rw, rh);
}

export function drawEnemySprite(ctx: CanvasRenderingContext2D, e: EnemyEntity): void {
  const { def } = e;
  const pal = def.palette;
  const flash = e.hitFlash > 0;
  const frame = Math.floor(e.animTime * 6) % 4;
  const main = flash ? '#FFFFFF' : pal.main;
  const shade = flash ? '#FFFFFF' : pal.shade;
  const accent = flash ? '#FFFFFF' : (pal.accent ?? pal.shade);
  const outline = flash ? '#E2E8F0' : darkenHex(pal.main, 0.48);

  if (e.blinkTimer > 0 && Math.floor(e.blinkTimer * 20) % 2 === 0) return;

  ctx.save();
  ctx.translate(Math.round(e.x + def.width * 0.5), Math.round(e.y + def.height));
  ctx.scale(e.facing, 1);

  switch (def.id) {
    case 'gloop':
    case 'rimeblob':
    case 'cinderblob': {
      const squish = e.grounded ? (frame % 2 === 0 ? 1 : -1) : -1;
      const w = def.width + squish;
      const h = def.height - squish;
      rectOutline(ctx, -w / 2, -h, w, h, main, def.id === 'cinderblob' ? shade : outline);
      if (!flash) {
        ctx.fillStyle = shade;
        ctx.fillRect(Math.round(-w / 2), -4, Math.round(w), 4);
        ctx.fillStyle = accent;
        if (def.id === 'cinderblob') {
          const pulse = Math.sin(e.animTime * 8) > 0 ? 6 : 4;
          ctx.fillRect(-pulse / 2, -h / 2 - pulse / 2, pulse, pulse);
        } else {
          ctx.fillRect(-w / 2 + 2, -h + 2, 4, 2);
          ctx.fillRect(-w / 2 + 2, -h + 4, 2, 2);
        }
        ctx.fillStyle = pal.eyes ?? '#1B1420';
        ctx.fillRect(1, -h + 5, 2, 2);
        ctx.fillRect(5, -h + 5, 2, 2);
      }
      break;
    }

    case 'shambler':
    case 'dustwrapped': {
      const step = frame % 2 === 0 ? 1 : -1;
      // Legs
      rectOutline(ctx, -5, -10 + (step > 0 ? 0 : -1), 4, 10, accent, outline);
      rectOutline(ctx, 1, -10 + (step < 0 ? 0 : -1), 4, 10, accent, outline);
      // Torso
      rectOutline(ctx, -6, -22, 12, 13, shade, outline);
      // Outstretched arms
      rectOutline(ctx, 4, -20 + (frame % 2), 7, 3, main, outline);
      // Head
      rectOutline(ctx, -5, -31, 10, 9, main, outline);
      if (!flash) {
        ctx.fillStyle = pal.eyes ?? '#D83A3A';
        ctx.fillRect(1, -28, 2, 2);
        ctx.fillRect(4, -28, 1, 2);
      }
      break;
    }

    case 'rattler': {
      const step = frame % 2 === 0 ? 1 : -1;
      rectOutline(ctx, -4, -10 + step, 3, 10, main, outline);
      rectOutline(ctx, 1, -10 - step, 3, 10, main, outline);
      rectOutline(ctx, -4, -21, 8, 11, main, outline);
      if (!flash) {
        ctx.fillStyle = shade;
        ctx.fillRect(-3, -19, 6, 1);
        ctx.fillRect(-3, -16, 6, 1);
        ctx.fillRect(-3, -13, 6, 1);
      }
      rectOutline(ctx, -5, -31, 10, 9, main, outline);
      if (!flash) {
        ctx.fillStyle = pal.eyes ?? '#1B1420';
        ctx.fillRect(0, -28, 2, 2);
        ctx.fillRect(3, -28, 2, 2);
        // Wooden bow
        ctx.fillStyle = pal.extra ?? '#7A4B2A';
        ctx.fillRect(6, -24, 2, 12);
        ctx.fillRect(5, -22, 1, 8);
      }
      break;
    }

    case 'grimbat':
    case 'stingwing':
    case 'gale_harpy': {
      const flap = frame % 2 === 0 ? -4 : 3;
      const bw = def.width;
      const bh = def.height;
      // Wings
      if (def.id === 'stingwing' && !flash) {
        ctx.fillStyle = 'rgba(207, 233, 245, 0.72)';
        ctx.fillRect(-6, -bh + flap, 6, 5);
        ctx.fillRect(1, -bh + flap, 6, 5);
      } else {
        rectOutline(ctx, -bw / 2 - 2, -bh / 2 - 4 + flap, 7, 5, shade, outline);
        rectOutline(ctx, bw / 2 - 5, -bh / 2 - 4 + flap, 7, 5, shade, outline);
      }
      rectOutline(ctx, -bw / 3, -bh + 2, (bw * 2) / 3, bh - 2, main, outline);
      if (!flash) {
        if (def.id === 'stingwing') {
          ctx.fillStyle = shade;
          ctx.fillRect(-2, -bh + 2, 2, bh - 2);
          ctx.fillRect(2, -bh + 2, 2, bh - 2);
        }
        ctx.fillStyle = pal.eyes ?? '#F5E050';
        ctx.fillRect(1, -bh + 4, 2, 2);
        if (def.id === 'gale_harpy') {
          ctx.fillStyle = pal.extra ?? '#F1C27D';
          ctx.fillRect(-3, -bh + 2, 6, 5);
          ctx.fillStyle = pal.accent ?? '#E0A030';
          ctx.fillRect(-3, -2, 2, 2);
          ctx.fillRect(2, -2, 2, 2);
        }
      }
      break;
    }

    case 'sand_skitter': {
      const raiseTail = e.state === 'telegraph' ? -6 : 0;
      rectOutline(ctx, -8, -8, 15, 7, main, outline);
      // Claws
      rectOutline(ctx, 6, -9, 5, 3, shade, outline);
      // Raised stinger tail
      rectOutline(ctx, -11, -13 + raiseTail, 4, 8, shade, outline);
      rectOutline(ctx, -9, -15 + raiseTail, 3, 3, accent, outline);
      if (!flash) {
        ctx.fillStyle = '#1B1420';
        ctx.fillRect(4, -6, 1, 1);
      }
      break;
    }

    case 'frostfang': {
      const crouch = e.state === 'telegraph' ? 4 : 0;
      const step = frame % 2 === 0 ? 1 : -1;
      // Legs
      rectOutline(ctx, -10, -6 + step, 3, 6 - Math.min(2, crouch), shade, outline);
      rectOutline(ctx, 5, -6 - step, 3, 6 - Math.min(2, crouch), shade, outline);
      // Body + Head
      rectOutline(ctx, -11, -13 + crouch, 19, 8, main, outline);
      rectOutline(ctx, 6, -15 + crouch, 8, 7, main, outline);
      if (!flash) {
        ctx.fillStyle = pal.eyes ?? '#3AA0FF';
        ctx.fillRect(10, -13 + crouch, 2, 2);
      }
      break;
    }

    case 'vine_lurker': {
      const height = e.state === 'hidden' ? 8 : 30;
      rectOutline(ctx, -4, -height, 8, height, main, outline);
      rectOutline(ctx, -7, -height - 4, 14, 10, accent, outline);
      if (!flash) {
        ctx.fillStyle = pal.extra ?? '#F4F8FF';
        ctx.fillRect(-4, -height + 3, 2, 2);
        ctx.fillRect(2, -height + 3, 2, 2);
      }
      break;
    }

    case 'geode_crawler': {
      const curled = e.state === 'curled';
      const w = curled ? 14 : 20;
      const h = curled ? 12 : 10;
      rectOutline(ctx, -w / 2, -h, w, h, main, outline);
      if (!flash) {
        ctx.fillStyle = accent;
        ctx.fillRect(-4, -h - 2, 3, 4);
        ctx.fillRect(1, -h - 1, 3, 3);
        if (!curled) {
          ctx.fillStyle = shade;
          ctx.fillRect(-8, -2, 2, 2);
          ctx.fillRect(-3, -2, 2, 2);
          ctx.fillRect(3, -2, 2, 2);
          ctx.fillRect(7, -2, 2, 2);
        }
      }
      break;
    }

    case 'ember_imp': {
      const flap = frame % 2 === 0 ? -3 : 2;
      rectOutline(ctx, -8, -13 + flap, 5, 6, shade, outline);
      rectOutline(ctx, 4, -13 + flap, 5, 6, shade, outline);
      rectOutline(ctx, -5, -14, 10, 12, main, outline);
      if (!flash) {
        ctx.fillStyle = accent;
        ctx.fillRect(-4, -17, 2, 3);
        ctx.fillRect(2, -17, 2, 3);
        ctx.fillStyle = pal.eyes ?? '#FFD23C';
        ctx.fillRect(1, -11, 2, 2);
      }
      break;
    }

    case 'snapclaw': {
      const snip = frame % 2 === 0 ? 1 : 0;
      rectOutline(ctx, -7, -7, 14, 6, main, outline);
      rectOutline(ctx, -10, -8 - snip, 4, 3, accent, outline);
      rectOutline(ctx, 6, -8 + snip, 4, 3, accent, outline);
      if (!flash) {
        ctx.fillStyle = '#1B1420';
        ctx.fillRect(-3, -10, 1, 3);
        ctx.fillRect(2, -10, 1, 3);
      }
      break;
    }

    default: {
      // Thornling minion
      rectOutline(ctx, -def.width / 2, -def.height, def.width, def.height, main, outline);
      if (!flash) {
        ctx.fillStyle = pal.eyes ?? '#FFE066';
        ctx.fillRect(1, -def.height + 5, 2, 2);
      }
      break;
    }
  }

  ctx.restore();

  // Compact damaged enemy HP bar above head
  if (e.hp < e.maxHp) {
    const bw = Math.max(16, def.width);
    const bx = Math.round(e.x + def.width * 0.5 - bw * 0.5);
    const by = Math.round(e.y - 6);
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(bx, by, bw, 3);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(bx, by, Math.max(1, (bw * e.hp) / e.maxHp), 3);
  }
}

export function drawBirdSprite(ctx: CanvasRenderingContext2D, b: BirdEntity): void {
  const { def } = b;
  const flying = b.state === 'fly' || b.state === 'flee' || def.alwaysFlying;
  const flap = flying ? (Math.floor(b.animTime * 14) % 2 === 0 ? -3 : 1) : 0;

  ctx.save();
  ctx.translate(Math.round(b.x + def.width * 0.5), Math.round(b.y + def.height));
  ctx.scale(b.facing, 1);

  if (def.lightEmit && def.lightEmit > 0) {
    const g = ctx.createRadialGradient(0, -3, 1, 0, -3, 18);
    g.addColorStop(0, 'rgba(255, 190, 80, 0.38)');
    g.addColorStop(1, 'rgba(255, 140, 40, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-18, -21, 36, 36);
  }

  rectOutline(ctx, -def.width / 2, -def.height, def.width, def.height, def.body);
  if (def.belly) {
    ctx.fillStyle = def.belly;
    ctx.fillRect(-2, -3, Math.max(2, def.width - 3), 2);
  }
  if (def.crest) {
    ctx.fillStyle = def.crest;
    ctx.fillRect(-2, -def.height - 2, 4, 2);
  }
  if (def.tail) {
    ctx.fillStyle = def.tail;
    ctx.fillRect(-def.width / 2 - 3, -def.height + 1, 3, 2);
  }
  // Wing
  ctx.fillStyle = def.wing;
  ctx.fillRect(-2, -def.height + 1 + flap, Math.max(3, def.width / 2), 3);
  // Beak & eye
  ctx.fillStyle = def.beak;
  ctx.fillRect(def.width / 2, -def.height + 2, 2, 2);
  ctx.fillStyle = b.state === 'sleep' ? darkenHex(def.body, 0.4) : def.eye;
  ctx.fillRect(def.width / 2 - 2, -def.height + 1, 1, 1);

  ctx.restore();
}

export function drawPetBird(
  ctx: CanvasRenderingContext2D,
  birdId: string,
  x: number,
  y: number,
  facing: 1 | -1,
  elapsedSec: number
): void {
  const def = BIRDS[birdId];
  if (!def) return;
  const bob = Math.sin(elapsedSec * 7) * 2.5;
  drawBirdSprite(ctx, {
    uid: -1,
    def,
    x: x - def.width * 0.5,
    y: y + bob,
    vx: 0,
    vy: 0,
    facing,
    state: 'fly',
    stateTimer: 1,
    targetX: x,
    targetY: y,
    hopsRemaining: 0,
    animTime: elapsedSec,
    chirpTimer: 99,
    returnTimer: 0,
  });
}

export function drawAnimalSprite(ctx: CanvasRenderingContext2D, a: AnimalEntity): void {
  const { def } = a;
  const flash = a.hitFlash > 0;
  const body = flash ? '#FFFFFF' : a.color;
  const frame = Math.floor(a.animTime * 6) % 2;

  ctx.save();
  ctx.translate(Math.round(a.x + def.width * 0.5), Math.round(a.y + def.height));
  ctx.scale(a.facing, 1);

  if (def.lightEmit && def.lightEmit > 0) {
    const g = ctx.createRadialGradient(0, -def.height * 0.5, 1, 0, -def.height * 0.5, 16);
    g.addColorStop(0, def.id === 'firefly' ? 'rgba(216,255,90,0.45)' : 'rgba(191,168,255,0.4)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-16, -def.height - 10, 32, 32);
  }

  if (def.id === 'firefly') {
    ctx.fillStyle = body;
    ctx.fillRect(-1, -2, 2, 2);
  } else if (def.id === 'butterfly') {
    const wing = frame === 0 ? 3 : 1;
    ctx.fillStyle = body;
    ctx.fillRect(-3, -4 - wing, 3, 3);
    ctx.fillRect(1, -4 - wing, 3, 3);
    ctx.fillStyle = def.shade;
    ctx.fillRect(0, -4, 1, 4);
  } else if (def.id === 'deer') {
    rectOutline(ctx, -10, -14, 16, 8, body);
    rectOutline(ctx, 4, -20, 6, 7, body);
    ctx.fillStyle = def.extra ?? '#6B4423';
    ctx.fillRect(5, -24, 1, 4);
    ctx.fillRect(7, -25, 2, 2);
    ctx.fillStyle = def.shade;
    ctx.fillRect(-8, -6, 2, 6);
    ctx.fillRect(3, -6, 2, 6);
  } else {
    rectOutline(ctx, -def.width / 2, -def.height, def.width, def.height, body);
    if (!flash && def.accent) {
      ctx.fillStyle = def.accent;
      if (def.id === 'penguin') {
        ctx.fillRect(-2, -def.height + 5, 5, 9);
      } else {
        ctx.fillRect(-def.width / 2 - 1, -def.height + 2, 3, 3);
      }
    }
    if (!flash && def.extra) {
      ctx.fillStyle = def.extra;
      ctx.fillRect(def.width / 2 - 1, -def.height + 4, 2, 2);
    }
  }

  ctx.restore();
}

export function drawBossSprite(ctx: CanvasRenderingContext2D, b: ActiveBoss): void {
  const { def } = b;
  const pal = def.palette;
  const flash = b.hitFlash > 0;
  const main = flash ? '#FFFFFF' : pal.main;
  const dark = flash ? '#FFFFFF' : pal.dark;
  const accent = flash ? '#FFFFFF' : pal.accent;
  const outline = flash ? '#F8FAFC' : darkenHex(pal.dark, 0.65);

  if (def.id === 'ashen_wyrm') {
    // Draw trailing 14 segments first
    for (let i = b.segments.length - 1; i >= 0; i--) {
      const s = b.segments[i];
      rectOutline(ctx, s.x, s.y, 16, 16, main, outline);
      if (!flash) {
        ctx.fillStyle = i % 2 === 0 ? pal.accent : pal.secondary;
        ctx.fillRect(Math.round(s.x + 3), Math.round(s.y + 7), 10, 2);
      }
    }
    // Head 24x24
    rectOutline(ctx, b.x, b.y, 24, 24, main, outline);
    if (!flash) {
      ctx.fillStyle = pal.accent;
      ctx.fillRect(Math.round(b.x + 4), Math.round(b.y + 18), 16, 3);
      ctx.fillStyle = pal.eyes;
      ctx.fillRect(Math.round(b.x + 5), Math.round(b.y + 6), 4, 4);
      ctx.fillRect(Math.round(b.x + 15), Math.round(b.y + 6), 4, 4);
    }
    return;
  }

  ctx.save();
  ctx.translate(Math.round(b.x + def.width * 0.5), Math.round(b.y + def.height));

  if (def.id === 'verdant_warden') {
    // Bark trunk body
    rectOutline(ctx, -18, -48, 36, 48, main, outline);
    // Darker bark grooves
    if (!flash) {
      ctx.fillStyle = dark;
      ctx.fillRect(-12, -44, 4, 40);
      ctx.fillRect(8, -40, 4, 34);
    }
    // Leafy crown
    rectOutline(ctx, -24, -64, 48, 22, accent, outline);
    if (!flash) {
      ctx.fillStyle = pal.secondary;
      ctx.fillRect(-18, -62, 16, 8);
      ctx.fillRect(4, -60, 14, 7);
      // Glowing eyes
      ctx.fillStyle = pal.eyes;
      ctx.fillRect(-10, -40, 6, 4);
      ctx.fillRect(4, -40, 6, 4);
      // Exposed glowing chest core in Phase 3
      const coreGlow = b.coreExposed ? 14 : 8;
      ctx.fillStyle = pal.core;
      ctx.fillRect(-coreGlow / 2, -26 - coreGlow / 2, coreGlow, coreGlow);
    }
    // Telegraph glow on ground slam
    if (b.telegraphType === 'root_slam' || b.telegraphType === 'vine_sweep') {
      ctx.strokeStyle = 'rgba(155, 255, 106, 0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-26, -66, 52, 68);
    }
  } else if (def.id === 'crystal_colossus') {
    const legGlow = b.telegraphType === 'stomp';
    // Stone legs
    rectOutline(ctx, -22, -24, 16, 24, legGlow ? '#7AE0F5' : dark, outline);
    rectOutline(ctx, 6, -24, 16, 24, legGlow ? '#7AE0F5' : dark, outline);
    // Armored torso
    rectOutline(ctx, -28, -66, 56, 44, main, outline);
    // Shoulder crystal spires
    rectOutline(ctx, -32, -80, 14, 24, accent, outline);
    rectOutline(ctx, 18, -80, 14, 24, accent, outline);
    if (!flash) {
      ctx.fillStyle = dark;
      ctx.fillRect(-20, -58, 40, 10);
      ctx.fillStyle = pal.core;
      const corePulse = Math.sin(b.animTime * 8) * 2 + 12;
      ctx.fillRect(-corePulse / 2, -42 - corePulse / 2, corePulse, corePulse);
      ctx.fillStyle = pal.eyes;
      ctx.fillRect(-10, -56, 5, 4);
      ctx.fillRect(5, -56, 5, 4);
    }
  }

  ctx.restore();

  // Verdant Warden healing sprouts
  for (const s of b.sprouts) {
    rectOutline(ctx, s.x - 6, s.y - 14, 12, 14, s.hitFlash > 0 ? '#FFFFFF' : '#7CCB4A');
    ctx.fillStyle = '#9BFF6A';
    ctx.fillRect(Math.round(s.x - 3), Math.round(s.y - 18), 6, 4);
  }

  // Crystal Colossus orbiting P3 crystals
  for (const c of b.orbitCrystals) {
    if (!c.alive) continue;
    rectOutline(ctx, c.x - 7, c.y - 9, 14, 18, c.hitFlash > 0 ? '#FFFFFF' : '#7AE0F5');
    ctx.fillStyle = '#FF5FA8';
    ctx.fillRect(Math.round(c.x - 2), Math.round(c.y - 2), 4, 4);
  }
}

export function drawCombatEffects(
  ctx: CanvasRenderingContext2D,
  projectiles: Projectile[],
  firePatches: FirePatch[],
  hazards: ArenaHazard[],
  floatingTexts: FloatingText[],
  elapsedSec: number
): void {
  // Temporary fire patches
  for (const f of firePatches) {
    const flick = Math.sin(elapsedSec * 18 + f.x) * 2;
    ctx.fillStyle = '#FF6A1A';
    ctx.fillRect(Math.round(f.x - 6), Math.round(f.y - 8 - flick), 12, 8 + flick);
    ctx.fillStyle = '#FFD23C';
    ctx.fillRect(Math.round(f.x - 3), Math.round(f.y - 5), 6, 5);
  }

  // Boss arena hazards & telegraphs
  for (const h of hazards) {
    if (h.kind === 'root_crack') {
      ctx.fillStyle = 'rgba(155, 255, 106, 0.85)';
      ctx.fillRect(Math.round(h.x - h.w * 0.5), Math.round(h.y - 3), h.w, 4);
    } else if (h.kind === 'root_spike') {
      rectOutline(ctx, h.x - h.w * 0.5, h.y, h.w, h.h, h.color);
    } else if (h.kind === 'shard_shadow') {
      ctx.fillStyle = 'rgba(122, 224, 245, 0.35)';
      ctx.fillRect(Math.round(h.x - 10), Math.round(h.y - 2), 20, 4);
    } else if (h.kind === 'shockwave') {
      ctx.fillStyle = h.color;
      ctx.fillRect(Math.round(h.x - h.w * 0.5), Math.round(h.y - h.h), h.w, h.h);
    } else if (h.kind === 'crystal_beam') {
      const ex = h.x + Math.cos(h.angle) * h.length;
      const ey = h.y + Math.sin(h.angle) * h.length;
      ctx.save();
      ctx.strokeStyle = h.active ? h.color : 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = h.active ? 8 : 1.5;
      if (!h.active) ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(h.x, h.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Projectiles
  for (const p of projectiles) {
    if (p.kind === 'wind_gust') {
      ctx.fillStyle = 'rgba(220, 239, 250, 0.72)';
      ctx.fillRect(Math.round(p.x - 7), Math.round(p.y - 4), 14, 3);
      ctx.fillRect(Math.round(p.x - 5), Math.round(p.y + 1), 10, 3);
    } else {
      rectOutline(ctx, p.x - p.radius, p.y - p.radius, p.radius * 2, p.radius * 2, p.color);
      ctx.fillStyle = p.accent;
      ctx.fillRect(Math.round(p.x - 1), Math.round(p.y - 1), 2, 2);
    }
  }

  // Floating damage / heal numbers
  ctx.save();
  ctx.font = 'bold 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  for (const t of floatingTexts) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.fillStyle = '#0a0f17';
    ctx.fillText(t.text, Math.round(t.x + 1), Math.round(t.y + 1));
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, Math.round(t.x), Math.round(t.y));
  }
  ctx.restore();
}
