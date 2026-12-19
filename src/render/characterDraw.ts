/**
 * Shared procedural pixel-art character sprite renderer.
 * Renders all 8 hairstyles, eye styles & colours, skin tone, shirt/undershirt/pants colours,
 * and 6 vanity outfits (Explorer, Knight Armour, Ninja Garb, Wizard Robes, Futuristic Suit, Royal Costume).
 * Reused across the live game canvas, remote co-op peers, and Character Creator previews.
 */

import type { CharacterAppearance } from '../data/classes';

export interface DrawCharacterOpts {
  appearance: CharacterAppearance;
  elapsedSec: number;
  stride?: number;
  bob?: number;
  facing?: 1 | -1;
  mounted?: boolean;
  canGlide?: boolean;
  grounded?: boolean;
  walkPhase?: number;
  isMoving?: boolean;
  showWisp?: boolean;
}

export function drawCustomCharacter(ctx: CanvasRenderingContext2D, opts: DrawCharacterOpts): void {
  const {
    appearance: app,
    elapsedSec,
    stride = 0,
    bob = 0,
    facing = 1,
    mounted = false,
    canGlide = false,
    grounded = true,
    walkPhase = 0,
    isMoving = false,
    showWisp = app.classId === 'warden',
  } = opts;

  // Summoner orbiting Spirit Wisp companion
  if (showWisp) {
    const wx = Math.cos(elapsedSec * 2.8) * 17;
    const wy = -23 + Math.sin(elapsedSec * 4.2) * 4;
    ctx.save();
    ctx.fillStyle = 'rgba(167, 139, 250, 0.3)';
    ctx.beginPath();
    ctx.arc(wx, wy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ddd6fe';
    ctx.beginPath();
    ctx.arc(wx, wy, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Contact shadow
  if (grounded) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    const sw = mounted ? 20 : 12;
    ctx.fillRect(-sw / 2, -1, sw, 2);
  }

  ctx.save();
  ctx.scale(facing, 1);

  // Ember Strider mount beneath player when mounted
  let riderLift = 0;
  if (mounted) {
    riderLift = 6;
    const mLeg = isMoving ? Math.sin(walkPhase * 2.8) * 3 : 0;
    ctx.fillStyle = '#291c18';
    ctx.fillRect(Math.round(-7 + mLeg), -5, 3, 5);
    ctx.fillRect(Math.round(-2 - mLeg), -5, 3, 5);
    ctx.fillRect(Math.round(3 + mLeg), -5, 3, 5);
    ctx.fillRect(Math.round(6 - mLeg), -5, 3, 5);
    ctx.fillStyle = '#5c2b1e';
    ctx.fillRect(-9, Math.round(-12 - bob * 0.6), 18, 7);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-5, Math.round(-12 - bob * 0.6), 10, 3);
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(6, Math.round(-17 - bob * 0.6), 6, 7);
    ctx.fillStyle = '#ff9a3c';
    ctx.fillRect(4, Math.round(-18 - bob * 0.6), 3, 5);
    ctx.fillRect(-12, Math.round(-11 - bob * 0.6), 4, 3);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(10, Math.round(-15 - bob * 0.6), 1, 2);
  }

  ctx.translate(0, -riderLift);

  // Obsidian Wings accessory behind shoulders
  if (canGlide) {
    const flap = grounded ? 0 : Math.sin(elapsedSec * 14) * 3.5;
    ctx.fillStyle = 'rgba(30, 27, 46, 0.92)';
    ctx.fillRect(-11, Math.round(-20 - bob + flap * 0.4), 7, 9);
    ctx.fillRect(-14, Math.round(-22 - bob + flap), 4, 6);
    ctx.fillStyle = 'rgba(139, 92, 246, 0.55)';
    ctx.fillRect(-10, Math.round(-19 - bob + flap * 0.4), 5, 2);
  }

  const outfit = app.vanityOutfit;
  const wave = Math.sin(elapsedSec * 9) * (isMoving ? 2.2 : 0.7);

  // Back cape / scarf depending on vanity outfit
  if (outfit === 'royal') {
    ctx.fillStyle = '#be123c';
    ctx.fillRect(-7, Math.round(-16 - bob), 4, 11);
    ctx.fillRect(Math.round(-9 - wave * 0.3), Math.round(-10 - bob), 3, 6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-7, Math.round(-6 - bob), 4, 1);
  } else if (outfit === 'wizard') {
    ctx.fillStyle = '#312e81';
    ctx.fillRect(-6, Math.round(-15 - bob), 3, 9);
  } else {
    ctx.fillStyle = outfit === 'ninja' ? '#ef4444' : outfit === 'futuristic' ? '#38bdf8' : '#c94c38';
    ctx.fillRect(-7, Math.round(-16 - bob + wave * 0.35), 4, 2);
    ctx.fillRect(-9, Math.round(-15 - bob + wave * 0.6), 3, 2);
  }

  // Boots & pants
  const pantsColor =
    outfit === 'knight' ? '#64748b' : outfit === 'ninja' ? '#1e1b2e' : outfit === 'futuristic' ? '#1e293b' : app.pantsColor;
  ctx.fillStyle = '#1f1916';
  ctx.fillRect(Math.round(-3 - stride * 0.7), -5, 3, 5);
  ctx.fillRect(Math.round(1 + stride * 0.7), -5, 3, 5);
  ctx.fillStyle = pantsColor;
  ctx.fillRect(Math.round(-3 - stride * 0.7), -9, 3, 4);
  ctx.fillRect(Math.round(1 + stride * 0.7), -9, 3, 4);

  // Torso (undershirt + shirt/armour overlay)
  const shirtColor = app.shirtColor || app.tunicColor;
  const by = Math.round(-16 - bob);
  if (outfit === 'knight') {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-4, by, 8, 8);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-3, by + 1, 6, 4);
    ctx.fillStyle = app.helmetColor;
    ctx.fillRect(-5, by, 2, 3);
    ctx.fillRect(3, by, 2, 3);
  } else if (outfit === 'ninja') {
    ctx.fillStyle = '#1e1b2e';
    ctx.fillRect(-4, by, 8, 8);
    ctx.fillStyle = '#312e47';
    ctx.fillRect(-3, by, 6, 5);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-4, by + 5, 8, 2);
  } else if (outfit === 'wizard') {
    ctx.fillStyle = '#312e81';
    ctx.fillRect(-4, by, 8, 10);
    ctx.fillStyle = shirtColor;
    ctx.fillRect(-3, by + 1, 6, 7);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0, by + 3, 2, 2);
    ctx.fillRect(-2, by + 6, 1, 1);
  } else if (outfit === 'futuristic') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-4, by, 8, 8);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-3, by, 6, 6);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(-1, by + 2, 3, 2);
  } else if (outfit === 'royal') {
    ctx.fillStyle = shirtColor;
    ctx.fillRect(-4, by, 8, 8);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-1, by, 2, 8);
    ctx.fillRect(-4, by + 6, 8, 1);
  } else {
    // Explorer / standard layered undershirt + shirt
    ctx.fillStyle = app.undershirtColor;
    ctx.fillRect(-4, by, 8, 8);
    ctx.fillStyle = shirtColor;
    ctx.fillRect(-4, by, 8, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(-3, by, 5, 4);
    // Belt + buckle
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(-4, by + 6, 8, 2);
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(0, by + 6, 2, 2);
  }

  // Head
  const hy = Math.round(-23 - bob);
  ctx.fillStyle = app.skinColor;
  ctx.fillRect(-4, hy, 8, 7);

  // Back/side hair lengths
  ctx.fillStyle = app.hairColor;
  switch (app.hairStyle) {
    case 'long':
      ctx.fillRect(-5, hy - 1, 3, 10);
      ctx.fillRect(-4, hy - 2, 8, 3);
      break;
    case 'bob':
      ctx.fillRect(-5, hy, 3, 6);
      ctx.fillRect(-4, hy - 2, 8, 3);
      break;
    case 'ponytail':
      ctx.fillRect(-7, hy + 1, 3, 5);
      ctx.fillRect(-4, hy - 2, 8, 3);
      break;
    case 'twintails':
      ctx.fillRect(-6, hy + 1, 2, 8);
      ctx.fillRect(3, hy + 2, 2, 6);
      ctx.fillRect(-4, hy - 2, 8, 3);
      break;
    case 'spiky':
      ctx.fillRect(-5, hy - 2, 9, 3);
      ctx.fillRect(-4, hy - 4, 2, 2);
      ctx.fillRect(-1, hy - 5, 2, 3);
      ctx.fillRect(2, hy - 4, 2, 2);
      break;
    case 'mohawk':
      ctx.fillRect(-2, hy - 5, 4, 4);
      ctx.fillRect(-4, hy - 2, 2, 3);
      break;
    case 'curly':
      ctx.fillRect(-5, hy - 2, 10, 4);
      ctx.fillRect(-5, hy + 1, 2, 4);
      break;
    case 'classic':
    default:
      ctx.fillRect(-4, hy - 2, 8, 3);
      ctx.fillRect(-4, hy, 2, 4);
      break;
  }

  // Ninja lower face mask
  if (outfit === 'ninja') {
    ctx.fillStyle = '#1e1b2e';
    ctx.fillRect(-4, hy + 4, 8, 3);
  }

  // Eye style & color
  if (app.eyeStyle === 'anime') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1, hy + 3, 3, 2);
    ctx.fillStyle = app.eyeColor;
    ctx.fillRect(2, hy + 3, 2, 2);
  } else if (app.eyeStyle === 'cheerful') {
    ctx.fillStyle = app.eyeColor;
    ctx.fillRect(2, hy + 3, 1, 1);
    ctx.fillRect(3, hy + 2, 1, 1);
  } else if (app.eyeStyle === 'glowing') {
    ctx.fillStyle = app.eyeColor;
    ctx.fillRect(1, hy + 3, 3, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, hy + 3, 1, 1);
  } else {
    ctx.fillStyle = app.eyeColor;
    ctx.fillRect(2, hy + 3, 1, 2);
  }

  // Headgear per vanity outfit
  if (outfit === 'knight') {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-5, hy - 2, 10, 4);
    ctx.fillRect(-4, hy - 4, 8, 2);
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, hy + 1, 5, 3);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-3, hy - 6, 4, 2);
  } else if (outfit === 'ninja') {
    ctx.fillStyle = '#1e1b2e';
    ctx.fillRect(-5, hy - 2, 10, 3);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-4, hy, 9, 1);
  } else if (outfit === 'wizard') {
    ctx.fillStyle = '#312e81';
    ctx.fillRect(-6, hy - 2, 12, 2);
    ctx.fillRect(-4, hy - 5, 8, 3);
    ctx.fillRect(-2, hy - 8, 4, 3);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-1, hy - 4, 2, 2);
  } else if (outfit === 'futuristic') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(-5, hy - 2, 10, 4);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(0, hy + 1, 5, 2);
  } else if (outfit === 'royal') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-4, hy - 3, 8, 2);
    ctx.fillRect(-4, hy - 5, 2, 2);
    ctx.fillRect(-1, hy - 5, 2, 2);
    ctx.fillRect(2, hy - 5, 2, 2);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(0, hy - 3, 1, 1);
  } else {
    // Explorer leather/amber helmet + headlamp
    ctx.fillStyle = app.helmetColor;
    ctx.fillRect(-5, hy - 2, 10, 3);
    ctx.fillRect(-4, hy - 4, 8, 2);
    ctx.fillStyle = '#ffec9e';
    ctx.fillRect(3, hy - 2, 2, 2);
  }

  ctx.restore();
}
