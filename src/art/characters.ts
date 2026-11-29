/**
 * Character artwork, painted in code: the knight, Fireball, the monsters and the swords.
 * To use your own drawings instead, see public/sprites/README.md.
 */
import Phaser from 'phaser';
import { WEAPONS } from '../config';
import type { KnightLook } from '../state/gameState';
import { OUTLINE, ellipse, line, linear, makeTexture, poly, radial, rrect, shape, withGlow, type Ctx } from './draw';
import { ARMOR_COLORS, HAIR_COLORS } from './palette';
import { overrideKey } from './overrides';

// ---------------------------------------------------------------- knight

function drawKnight(ctx: Ctx, look: KnightLook, frame: number): void {
  const armor = ARMOR_COLORS[look.armor] ?? ARMOR_COLORS[0];
  const hair = HAIR_COLORS[look.hair] ?? HAIR_COLORS[0];
  const liftL = frame === 0 ? 0 : -3;
  const liftR = frame === 0 ? -3 : 0;
  ctx.translate(0, 6);

  if (look.style === 'ponytail') {
    shape(
      ctx,
      () => {
        ctx.moveTo(42, 14);
        ctx.bezierCurveTo(60, 12, 62, 34, 54, 52);
        ctx.bezierCurveTo(52, 42, 50, 32, 40, 27);
        ctx.closePath();
      },
      hair.color,
      OUTLINE,
    );
    line(ctx, [50, 22, 54, 40], hair.shade, 2);
    ellipse(ctx, 46, 17, 3.5, 3.5, '#ff5fb8', OUTLINE, 1.5);
  }

  // legs and boots
  rrect(ctx, 22, 57 + liftL, 9, 12, 3, armor.dark, OUTLINE);
  rrect(ctx, 33, 57 + liftR, 9, 12, 3, armor.dark, OUTLINE);
  rrect(ctx, 20, 65 + liftL, 12, 8, 3, '#3a3360', OUTLINE);
  rrect(ctx, 32, 65 + liftR, 12, 8, 3, '#3a3360', OUTLINE);

  // body armor
  rrect(ctx, 19, 37, 26, 25, 8, armor.base, OUTLINE);
  rrect(ctx, 23, 40, 8, 10, 4, armor.light);
  rrect(ctx, 19, 53, 26, 5, 2, '#3a3360', OUTLINE, 1.5);
  rrect(ctx, 29, 52.5, 6, 6, 1.5, '#ffd24a', OUTLINE, 1);

  // sword-arm shoulder and shield arm
  ellipse(ctx, 47, 42, 6, 6, armor.light, OUTLINE);
  ellipse(ctx, 14, 48, 10, 11, armor.dark, OUTLINE);
  ellipse(ctx, 14, 48, 6, 7, armor.base);
  poly(ctx, [14, 43, 16, 47, 20, 48, 16, 49.5, 14, 54, 12, 49.5, 8, 48, 12, 47], '#fff7c2');

  // helmet
  ellipse(ctx, 32, 22, 16, 16, linear(ctx, 20, 8, 44, 38, [[0, armor.light], [0.55, armor.base], [1, armor.dark]]), OUTLINE);
  rrect(ctx, 21.5, 18, 21, 13, 5.5, '#241b40', OUTLINE, 1.5);
  ellipse(ctx, 27, 24.5, 2.7, 3.4, '#ffffff');
  ellipse(ctx, 37, 24.5, 2.7, 3.4, '#ffffff');
  ellipse(ctx, 27.6, 25.2, 1.3, 1.7, '#241b40');
  ellipse(ctx, 37.6, 25.2, 1.3, 1.7, '#241b40');
  rrect(ctx, 30.5, 15, 3, 10, 1.5, armor.light, OUTLINE, 1);

  if (look.style === 'plume') {
    shape(
      ctx,
      () => {
        ctx.moveTo(31, 9);
        ctx.bezierCurveTo(27, -6, 50, -6, 54, 10);
        ctx.bezierCurveTo(47, 4, 41, 6, 36, 10);
        ctx.closePath();
      },
      hair.color,
      OUTLINE,
    );
    line(ctx, [36, 4, 47, 5], hair.shade, 2);
  } else {
    rrect(ctx, 29, 3, 6, 6, 2, armor.dark, OUTLINE, 1.5);
  }

  if (look.style === 'braids') {
    for (const side of [-1, 1]) {
      const x = 32 + side * 14.5;
      ellipse(ctx, x, 34, 4.6, 4.6, hair.color, OUTLINE, 1.5);
      ellipse(ctx, x + side, 41, 4.1, 4.1, hair.color, OUTLINE, 1.5);
      ellipse(ctx, x + side * 1.5, 47.5, 3.6, 3.6, hair.color, OUTLINE, 1.5);
      ellipse(ctx, x + side * 1.5, 52, 2.4, 2.4, '#ff5fb8', OUTLINE, 1);
    }
  }
}

/** Two walking frames for the chosen look. */
export function knightKeys(scene: Phaser.Scene, look: KnightLook): [string, string] {
  const ovr = overrideKey(scene, 'knight');
  if (ovr) return [ovr, ovr];
  const base = `knight_${look.armor}_${look.style}_${look.hair}`;
  for (const f of [0, 1]) makeTexture(scene, `${base}_${f}`, 64, 80, (ctx) => drawKnight(ctx, look, f));
  return [`${base}_0`, `${base}_1`];
}

// ---------------------------------------------------------------- Fireball the dragon

function drawDragon(ctx: Ctx, frame: number): void {
  const red = '#ee2b3f';
  const redDark = '#b3152b';
  const redLight = '#ff6170';
  const cream = '#ffe2ad';

  // tail with a flame on the tip
  ctx.beginPath();
  ctx.moveTo(24, 47);
  ctx.quadraticCurveTo(7, 54, 8, 38);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.strokeStyle = red;
  ctx.lineWidth = 6;
  ctx.stroke();
  withGlow(ctx, '#ff9a3d', 10, () => {
    shape(
      ctx,
      () => {
        ctx.moveTo(8, 20);
        ctx.quadraticCurveTo(17, 30, 9, 39);
        ctx.quadraticCurveTo(0, 32, 8, 20);
      },
      '#ff9a3d',
    );
  });
  shape(
    ctx,
    () => {
      ctx.moveTo(8, 27);
      ctx.quadraticCurveTo(12.5, 32, 8.5, 37);
      ctx.quadraticCurveTo(4, 33, 8, 27);
    },
    '#fff0a0',
  );

  // wing
  const wing =
    frame === 0
      ? [25, 38, 7, 10, 16, 20, 18, 6, 24, 19, 30, 8, 35, 34]
      : [25, 38, 5, 24, 15, 28, 10, 37, 20, 33, 19, 41, 33, 36];
  poly(ctx, wing, '#ff8a3d', OUTLINE);
  line(ctx, [wing[0], wing[1], wing[2], wing[3]], redDark, 3);

  // horns go behind the head
  poly(ctx, [36, 17, 33, 4, 42, 13], cream, OUTLINE, 1.5);
  poly(ctx, [45, 13, 49, 1, 52, 14], cream, OUTLINE, 1.5);

  // legs, body, belly
  ellipse(ctx, 27, 55, 5.5, 4, redDark, OUTLINE);
  ellipse(ctx, 40, 55, 5.5, 4, redDark, OUTLINE);
  ellipse(ctx, 32, 44, 14, 12.5, red, OUTLINE);
  ellipse(ctx, 35.5, 46.5, 8.5, 8, cream);
  line(ctx, [30, 44, 41, 44], '#f0c98a', 1.2);
  line(ctx, [30, 48, 41, 48], '#f0c98a', 1.2);

  // back spikes
  poly(ctx, [22, 36, 18, 30, 26, 33], '#ff8a3d', OUTLINE, 1.5);

  // head
  ellipse(ctx, 44, 25, 13, 12, radial(ctx, 40, 20, 16, [[0, redLight], [1, red]]), OUTLINE);
  ellipse(ctx, 55, 29, 8, 6.5, redLight, OUTLINE);
  ellipse(ctx, 59, 27, 1, 1.4, redDark);
  shape(
    ctx,
    () => {
      ctx.moveTo(50, 32);
      ctx.quadraticCurveTo(55, 35.5, 60, 31.5);
    },
    null,
    OUTLINE,
    1.6,
  );
  ellipse(ctx, 48.5, 31, 2.8, 1.7, 'rgba(255,190,205,0.85)');
  ellipse(ctx, 45.5, 22, 4.4, 5.4, '#ffffff', OUTLINE, 1.5);
  ellipse(ctx, 46.8, 22.8, 2.3, 3.1, '#1a1030');
  ellipse(ctx, 46, 21.2, 0.9, 0.9, '#ffffff');
}

export function dragonKeys(scene: Phaser.Scene): [string, string] {
  const ovr = overrideKey(scene, 'fireball');
  if (ovr) return [ovr, ovr];
  for (const f of [0, 1]) makeTexture(scene, `dragon_${f}`, 68, 64, (ctx) => drawDragon(ctx, f));
  return ['dragon_0', 'dragon_1'];
}

// ---------------------------------------------------------------- gloomling

/** Forest or cave colors for the monsters that appear in both. */
export type ArtVariant = 'forest' | 'cave';

const GLOOM_COLORS: Record<ArtVariant, { feet: string; ears: string; inner: string; top: string; bottom: string; eyes: string; eyeGlow: string }> = {
  forest: { feet: '#24165e', ears: '#4a30c0', inner: '#ff7fd0', top: '#8466f5', bottom: '#3a22a0', eyes: '#e6ff5c', eyeGlow: '#d6ff3d' },
  cave: { feet: '#173a6a', ears: '#1f6f9a', inner: '#7df9ff', top: '#5fc8e6', bottom: '#1f4f8a', eyes: '#ffc46a', eyeGlow: '#ff9a3d' },
};

function drawGloomling(ctx: Ctx, frame: number, variant: ArtVariant): void {
  const k = GLOOM_COLORS[variant];
  ellipse(ctx, 17, 43 + (frame ? -2 : 0), 6.5, 4, k.feet, OUTLINE);
  ellipse(ctx, 35, 43 + (frame ? 0 : -2), 6.5, 4, k.feet, OUTLINE);
  poly(ctx, [10, 20, 5, 2, 21, 13], k.ears, OUTLINE);
  poly(ctx, [42, 20, 47, 2, 31, 13], k.ears, OUTLINE);
  poly(ctx, [11, 15, 9, 7, 16, 12], k.inner);
  poly(ctx, [41, 15, 43, 7, 36, 12], k.inner);
  shape(
    ctx,
    () => {
      ctx.moveTo(5, 30);
      ctx.bezierCurveTo(5, 6, 47, 6, 47, 30);
      ctx.bezierCurveTo(47, 45, 5, 45, 5, 30);
    },
    linear(ctx, 0, 10, 0, 44, [[0, k.top], [1, k.bottom]]),
    OUTLINE,
  );
  withGlow(ctx, k.eyeGlow, 7, () => {
    ellipse(ctx, 17.5, 25, 5.6, 6.6, k.eyes);
    ellipse(ctx, 34.5, 25, 5.6, 6.6, k.eyes);
  });
  ellipse(ctx, 18.5, 26, 1.8, 4, '#1a1030');
  ellipse(ctx, 33.5, 26, 1.8, 4, '#1a1030');
  line(ctx, [10, 16.5, 22, 20], OUTLINE, 2.6);
  line(ctx, [42, 16.5, 30, 20], OUTLINE, 2.6);
  rrect(ctx, 16, 34.5, 20, 6, 3, '#1a1030');
  poly(ctx, [19, 34.5, 23, 34.5, 21, 39], '#ffffff');
  poly(ctx, [29, 34.5, 33, 34.5, 31, 39], '#ffffff');
}

export function gloomlingKeys(scene: Phaser.Scene, variant: ArtVariant = 'forest'): [string, string] {
  const ovr = overrideKey(scene, 'gloomling');
  if (ovr) return [ovr, ovr];
  const base = variant === 'forest' ? 'gloomling' : `gloomling_${variant}`;
  for (const f of [0, 1]) makeTexture(scene, `${base}_${f}`, 52, 48, (ctx) => drawGloomling(ctx, f, variant));
  return [`${base}_0`, `${base}_1`];
}

// ---------------------------------------------------------------- spitbloom

const BLOOM_COLORS: Record<ArtVariant, { leaf: string; stem: string; petal: string; glowPetal: string; head: [string, string]; iris: string; spit: string }> = {
  forest: { leaf: '#19c2b0', stem: '#1fd6b6', petal: '#ff4fb0', glowPetal: '#ff4fb0', head: ['#4ff0dc', '#0f8f8a'], iris: '#c93fff', spit: '#d68bff' },
  cave: { leaf: '#6a4fc0', stem: '#8f6bff', petal: '#7df9ff', glowPetal: '#7df9ff', head: ['#ffb0e0', '#b04f9a'], iris: '#ff9a3d', spit: '#ffc46a' },
};

function drawSpitbloom(ctx: Ctx, open: boolean, variant: ArtVariant): void {
  const k = BLOOM_COLORS[variant];
  for (const side of [-1, 1]) {
    shape(
      ctx,
      () => {
        ctx.moveTo(30, 68);
        ctx.quadraticCurveTo(30 + side * 22, 64, 30 + side * 24, 50);
        ctx.quadraticCurveTo(30 + side * 8, 54, 30, 68);
      },
      k.leaf,
      OUTLINE,
    );
  }
  ctx.beginPath();
  ctx.moveTo(30, 68);
  ctx.bezierCurveTo(21, 58, 39, 50, 30, 38);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = k.stem;
  ctx.lineWidth = 5;
  ctx.stroke();

  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 - Math.PI / 2;
    const cx = 30;
    const cy = 24;
    const tip = [cx + Math.cos(a) * 28, cy + Math.sin(a) * 26];
    const l = [cx + Math.cos(a - 0.3) * 15, cy + Math.sin(a - 0.3) * 14];
    const r = [cx + Math.cos(a + 0.3) * 15, cy + Math.sin(a + 0.3) * 14];
    poly(ctx, [l[0], l[1], tip[0], tip[1], r[0], r[1]], k.petal, OUTLINE, 1.5);
  }
  ellipse(ctx, 30, 24, 17, 16, radial(ctx, 25, 18, 20, [[0, k.head[0]], [1, k.head[1]]]), OUTLINE);
  ellipse(ctx, 30, 20.5, 8.5, 8.5, '#ffffff', OUTLINE, 1.5);
  ellipse(ctx, 30, 21.5, 5.2, 5.2, k.iris);
  ellipse(ctx, 30, 21.5, 2.5, 2.5, '#1a1030');
  ellipse(ctx, 28.4, 19.6, 1.2, 1.2, '#ffffff');
  if (open) {
    withGlow(ctx, k.iris, 8, () => ellipse(ctx, 30, 34, 5.2, 4.6, '#3a0f55', OUTLINE, 1.5));
    ellipse(ctx, 30, 34.6, 2.4, 2, k.spit);
  } else {
    shape(
      ctx,
      () => {
        ctx.moveTo(25, 33.5);
        ctx.quadraticCurveTo(30, 36.5, 35, 33.5);
      },
      null,
      OUTLINE,
      1.8,
    );
  }
}

/** [mouth closed, mouth open] */
export function spitbloomKeys(scene: Phaser.Scene, variant: ArtVariant = 'forest'): [string, string] {
  const ovr = overrideKey(scene, 'spitbloom');
  if (ovr) return [ovr, ovr];
  const base = variant === 'forest' ? 'spitbloom' : `spitbloom_${variant}`;
  makeTexture(scene, `${base}_0`, 60, 72, (ctx) => drawSpitbloom(ctx, false, variant));
  makeTexture(scene, `${base}_1`, 60, 72, (ctx) => drawSpitbloom(ctx, true, variant));
  return [`${base}_0`, `${base}_1`];
}

// ---------------------------------------------------------------- the three-headed dog

export const HEAD_COLORS = {
  pink: { base: '#ff5fa8', dark: '#c22f76', light: '#ffa9d2' },
  blue: { base: '#4fb4ff', dark: '#1f6fc4', light: '#aadfff' },
  green: { base: '#6fdc4a', dark: '#2f9a2a', light: '#bdf7a0' },
};
export type HeadColor = keyof typeof HEAD_COLORS;

function drawDogBody(ctx: Ctx): void {
  const fur = '#3b3270';
  const furDark = '#27204f';
  const furLight = '#564b96';
  ctx.beginPath();
  ctx.moveTo(214, 132);
  ctx.quadraticCurveTo(266, 124, 252, 72);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 24;
  ctx.stroke();
  ctx.strokeStyle = fur;
  ctx.lineWidth = 17;
  ctx.stroke();
  ellipse(ctx, 252, 66, 13, 15, furLight, OUTLINE, 3);

  ellipse(ctx, 68, 152, 42, 38, furDark, OUTLINE, 3);
  ellipse(ctx, 212, 152, 42, 38, furDark, OUTLINE, 3);
  ellipse(ctx, 72, 72, 30, 32, fur, OUTLINE, 3);
  ellipse(ctx, 208, 72, 30, 32, fur, OUTLINE, 3);
  ellipse(ctx, 140, 58, 32, 36, fur, OUTLINE, 3);
  ellipse(ctx, 140, 118, 88, 66, linear(ctx, 0, 60, 0, 184, [[0, furLight], [1, fur]]), OUTLINE, 3);
  ellipse(ctx, 140, 136, 44, 40, '#6f64b4');
  for (const x of [92, 154]) {
    rrect(ctx, x, 128, 34, 60, 14, fur, OUTLINE, 3);
    ellipse(ctx, x + 17, 186, 25, 12, furLight, OUTLINE, 3);
    line(ctx, [x + 9, 184, x + 9, 194], OUTLINE, 2);
    line(ctx, [x + 25, 184, x + 25, 194], OUTLINE, 2);
  }
  // chest fluff
  poly(ctx, [118, 96, 128, 112, 140, 98, 152, 112, 162, 96], null, furDark, 3);
}

function drawDogHead(ctx: Ctx, color: HeadColor, open: boolean): void {
  const c = HEAD_COLORS[color];
  for (const s of [1, -1]) {
    const x = (v: number) => (s === 1 ? v : 104 - v);
    poly(ctx, [x(20), 42, x(12), 5, x(44), 25], c.dark, OUTLINE, 3);
    poly(ctx, [x(22), 33, x(18), 15, x(34), 26], c.light);
  }
  ellipse(ctx, 52, 48, 33, 31, radial(ctx, 44, 36, 40, [[0, c.light], [0.6, c.base], [1, c.dark]]), OUTLINE, 3);
  if (open) {
    ellipse(ctx, 52, 77, 15, 12, '#3a0f2a', OUTLINE, 2.5);
    ellipse(ctx, 52, 82.5, 8, 4.5, '#ff7aa8');
  }
  ellipse(ctx, 52, 65, 22, 15, c.light, OUTLINE, 2.5);
  ellipse(ctx, 52, 56.5, 7.5, 5.2, '#1a1030');
  ellipse(ctx, 50, 55, 2, 1.2, 'rgba(255,255,255,0.7)');
  withGlow(ctx, '#ffffff', 8, () => {
    ellipse(ctx, 37, 41, 7.2, 8.2, '#fffbe0');
    ellipse(ctx, 67, 41, 7.2, 8.2, '#fffbe0');
  });
  ellipse(ctx, 38.6, 42.6, 3, 4, '#1a1030');
  ellipse(ctx, 65.4, 42.6, 3, 4, '#1a1030');
  line(ctx, [26, 29, 45, 36], OUTLINE, 4.5);
  line(ctx, [78, 29, 59, 36], OUTLINE, 4.5);
  if (open) {
    poly(ctx, [41, 73, 46.5, 72, 44, 81], '#ffffff', OUTLINE, 1.2);
    poly(ctx, [63, 73, 57.5, 72, 60, 81], '#ffffff', OUTLINE, 1.2);
  } else {
    shape(
      ctx,
      () => {
        ctx.moveTo(40, 70);
        ctx.quadraticCurveTo(52, 77, 64, 70);
      },
      null,
      OUTLINE,
      2.5,
    );
    poly(ctx, [42, 72, 47, 73.5, 44.5, 80], '#ffffff', OUTLINE, 1.2);
    poly(ctx, [62, 72, 57, 73.5, 59.5, 80], '#ffffff', OUTLINE, 1.2);
  }
  rrect(ctx, 28, 90, 48, 10, 5, '#1a1030', OUTLINE, 2);
  for (const sx of [36, 46, 58, 68]) ellipse(ctx, sx, 95, 2.6, 2.6, c.base);
}

function drawPuppy(ctx: Ctx): void {
  const fur = '#564b96';
  ellipse(ctx, 62, 66, 46, 22, fur, OUTLINE, 3);
  ellipse(ctx, 62, 72, 26, 12, '#6f64b4');
  const heads: [number, number, HeadColor][] = [
    [30, 46, 'pink'],
    [62, 38, 'blue'],
    [94, 46, 'green'],
  ];
  for (const [x, y, color] of heads) {
    const c = HEAD_COLORS[color];
    poly(ctx, [x - 14, y - 4, x - 15, y - 20, x - 3, y - 12], c.dark, OUTLINE, 2);
    poly(ctx, [x + 14, y - 4, x + 15, y - 20, x + 3, y - 12], c.dark, OUTLINE, 2);
    ellipse(ctx, x, y, 16, 15, c.base, OUTLINE, 2.5);
    ellipse(ctx, x, y + 6, 8, 6, c.light, OUTLINE, 1.5);
    ellipse(ctx, x, y + 3, 2.6, 2, '#1a1030');
    for (const s of [-1, 1]) {
      shape(
        ctx,
        () => {
          ctx.moveTo(x + s * 4, y - 3);
          ctx.quadraticCurveTo(x + s * 7.5, y, x + s * 11, y - 3);
        },
        null,
        OUTLINE,
        2,
      );
    }
  }
}

export interface DogArt {
  /** One picture for the whole dog (a PNG override), or null when using the painted parts. */
  whole: string | null;
  body: string;
  heads: Record<HeadColor, [string, string]>;
}

export function dogArt(scene: Phaser.Scene): DogArt {
  makeTexture(scene, 'dog_body', 280, 200, drawDogBody);
  const heads = {} as Record<HeadColor, [string, string]>;
  for (const color of Object.keys(HEAD_COLORS) as HeadColor[]) {
    makeTexture(scene, `dog_head_${color}_0`, 104, 104, (ctx) => drawDogHead(ctx, color, false));
    makeTexture(scene, `dog_head_${color}_1`, 104, 104, (ctx) => drawDogHead(ctx, color, true));
    heads[color] = [`dog_head_${color}_0`, `dog_head_${color}_1`];
  }
  return { whole: overrideKey(scene, 'dog'), body: 'dog_body', heads };
}

export function puppyKey(scene: Phaser.Scene): string {
  makeTexture(scene, 'puppy', 124, 96, drawPuppy);
  return 'puppy';
}

// ---------------------------------------------------------------- swords

function drawSword(ctx: Ctx, tier: number): void {
  if (tier === 0) {
    rrect(ctx, 8, 16.5, 14, 7, 3, '#8a5a2e', OUTLINE, 1.5);
    rrect(ctx, 21, 12, 5, 16, 2, '#b07a40', OUTLINE, 1.5);
    rrect(ctx, 26, 15, 34, 10, 5, '#e0a868', OUTLINE, 1.5);
    line(ctx, [31, 20, 54, 20], '#b98447', 1.5);
    return;
  }
  if (tier >= 3) {
    // The Crystal Sword: a long faceted blade of dream crystal.
    rrect(ctx, 6, 16.5, 15, 7, 3, '#2a5f8a', OUTLINE, 1.5);
    withGlow(ctx, '#ff9ad8', 6, () => ellipse(ctx, 6, 20, 4.2, 4.2, '#ff9ad8', OUTLINE, 1.5));
    const tip = 86;
    const blade = [26, 13, tip - 14, 12, tip, 20, tip - 14, 28, 26, 27];
    withGlow(ctx, '#7df9ff', 14, () => {
      poly(ctx, blade, linear(ctx, 0, 12, 0, 28, [[0, '#e8feff'], [0.5, '#7df0ff'], [1, '#3aa6d8']]));
    });
    poly(ctx, [26, 13, tip - 14, 12, tip, 20, 26, 20], 'rgba(255,255,255,0.45)');
    poly(ctx, blade, null, '#e8feff', 1.6);
    line(ctx, [30, 20, tip - 6, 20], '#ffffff', 1.6);
    poly(ctx, [19, 6, 26, 14, 26, 26, 19, 34, 23, 20], '#b68bff', OUTLINE, 1.5);
    return;
  }
  const fire = tier >= 2;
  const tip = fire ? 80 : 73;
  rrect(ctx, 8, 16.5, 14, 7, 3, fire ? '#7a2a4a' : '#5a3a8a', OUTLINE, 1.5);
  ellipse(ctx, 8, 20, 4, 4, '#ffd24a', OUTLINE, 1.5);
  const blade = [26, 14.5, tip - 9, 14.5, tip, 20, tip - 9, 25.5, 26, 25.5];
  if (fire) {
    withGlow(ctx, '#ff9a3d', 12, () => {
      poly(ctx, blade, linear(ctx, 26, 0, tip, 0, [[0, '#fff6a8'], [0.5, '#ffb13d'], [1, '#ff5fb8']]));
    });
    poly(ctx, blade, null, '#fff6c8', 1.5);
    line(ctx, [30, 20, tip - 10, 20], '#ffffff', 2);
  } else {
    poly(ctx, blade, linear(ctx, 0, 14, 0, 26, [[0, '#f6f9ff'], [1, '#aebce6']]), OUTLINE, 1.5);
    line(ctx, [30, 20, tip - 10, 20], '#8f9fd0', 1.5);
  }
  rrect(ctx, 21, 10, 5, 20, 2, fire ? '#ffb13d' : '#ffd24a', OUTLINE, 1.5);
  if (fire) ellipse(ctx, 23.5, 20, 2.2, 2.2, '#ff3d6a');
}

/** Sword pictures point to the right, with the handle on the left. */
export const SWORD_ORIGIN_X = 10 / 92;

export function swordKey(scene: Phaser.Scene, tier: number): string {
  const key = `sword_${tier}`;
  makeTexture(scene, key, 92, 40, (ctx) => drawSword(ctx, tier));
  return key;
}

export const SLASH_RADIUS = 100;
export const SLASH_ORIGIN_X = 14 / 132;

export function slashKey(scene: Phaser.Scene, tier: number): string {
  const key = `slash_${tier}`;
  makeTexture(scene, key, 132, 212, (ctx) => {
    const cx = 14;
    const cy = 106;
    const a = ((WEAPONS[tier].arcDeg / 2) * Math.PI) / 180;
    const build = () => {
      ctx.arc(cx, cy, SLASH_RADIUS, -a, a);
      ctx.quadraticCurveTo(cx + SLASH_RADIUS * 0.62, cy, cx + Math.cos(-a) * SLASH_RADIUS, cy + Math.sin(-a) * SLASH_RADIUS);
    };
    if (tier >= 3) {
      withGlow(ctx, '#7df9ff', 14, () => {
        shape(ctx, build, linear(ctx, cx + 50, 0, cx + 104, 0, [[0, 'rgba(182,139,255,0.2)'], [0.6, '#7df0ff'], [1, '#e8feff']]));
      });
    } else if (tier >= 2) {
      withGlow(ctx, '#ff9a3d', 14, () => {
        shape(ctx, build, linear(ctx, cx + 50, 0, cx + 104, 0, [[0, 'rgba(255,95,184,0.2)'], [0.6, '#ffb13d'], [1, '#fff6a8']]));
      });
    } else {
      const edge = tier === 1 ? 'rgba(225,235,255,0.95)' : 'rgba(255,236,200,0.85)';
      shape(ctx, build, linear(ctx, cx + 50, 0, cx + 104, 0, [[0, 'rgba(255,255,255,0.05)'], [1, edge]]));
    }
  });
  return key;
}
