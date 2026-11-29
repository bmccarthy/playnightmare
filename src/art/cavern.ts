/**
 * Artwork for the Crystal Caverns characters, painted in code: the Shellback, the Swooper,
 * Claws (half cat, half dragon) and the kitten Claws really is.
 * To use your own drawings instead, see public/sprites/README.md.
 */
import Phaser from 'phaser';
import { OUTLINE, ellipse, line, linear, makeTexture, poly, radial, rrect, shape, withGlow, type Ctx } from './draw';
import { overrideKey } from './overrides';

// ---------------------------------------------------------------- shellback

function drawShellback(ctx: Ctx, frame: number): void {
  const step = frame === 0 ? 0 : 2;
  // stubby legs
  for (const [x, lift] of [[16, step], [30, 2 - step], [44, step]] as const) {
    rrect(ctx, x - 5, 42 - lift, 10, 11, 4, '#2a2552', OUTLINE, 2);
  }
  // shell
  shape(
    ctx,
    () => {
      ctx.moveTo(4, 44);
      ctx.bezierCurveTo(2, 8, 50, 2, 58, 40);
      ctx.lineTo(58, 46);
      ctx.closePath();
    },
    linear(ctx, 0, 6, 0, 46, [[0, '#8a7fd0'], [0.55, '#5a4fa0'], [1, '#342c6a']]),
    OUTLINE,
    2.5,
  );
  for (const [x0, x1] of [[14, 20], [28, 32], [42, 46]]) {
    shape(
      ctx,
      () => {
        ctx.moveTo(x0, 43);
        ctx.quadraticCurveTo(x0 - 2, 22, x1, 12);
      },
      null,
      '#2f2860',
      2,
    );
  }
  // crystal spikes on top
  const spikes: [number, number, number][] = [[18, 14, -0.4], [31, 8, -0.1], [44, 12, 0.3]];
  for (const [x, y, a] of spikes) {
    const tip = [x + Math.sin(a) * 14, y - Math.cos(a) * 14];
    withGlow(ctx, '#7df9ff', 6, () => poly(ctx, [x - 5, y + 3, tip[0], tip[1], x + 5, y + 3], '#7df0ff', OUTLINE, 1.5));
    line(ctx, [x - 1, y + 1, tip[0] - 1, tip[1] + 3], '#e8feff', 1.2);
  }
  // face under the armor plate
  ellipse(ctx, 60, 40, 9, 8, '#3a3170', OUTLINE, 2);
  withGlow(ctx, '#ffe066', 6, () => ellipse(ctx, 63, 39, 2.6, 2.2, '#ffe066'));
  // armor plate on the front (this side bounces swords)
  shape(
    ctx,
    () => {
      ctx.moveTo(50, 14);
      ctx.quadraticCurveTo(68, 18, 70, 34);
      ctx.lineTo(60, 32);
      ctx.quadraticCurveTo(58, 22, 48, 20);
      ctx.closePath();
    },
    linear(ctx, 48, 0, 70, 0, [[0, '#c8fdff'], [1, '#4fb8e0']]),
    OUTLINE,
    2,
  );
  // horn
  withGlow(ctx, '#7df9ff', 5, () => poly(ctx, [62, 28, 71, 22, 67, 31], '#e8feff', OUTLINE, 1.5));
}

export function shellbackKeys(scene: Phaser.Scene): [string, string] {
  const ovr = overrideKey(scene, 'shellback');
  if (ovr) return [ovr, ovr];
  for (const f of [0, 1]) makeTexture(scene, `shellback_${f}`, 74, 56, (ctx) => drawShellback(ctx, f));
  return ['shellback_0', 'shellback_1'];
}

// ---------------------------------------------------------------- swooper

function drawSwooper(ctx: Ctx, pose: 'up' | 'down' | 'grounded'): void {
  const cx = 38;
  const cy = pose === 'grounded' ? 36 : 28;
  const wing = (side: number) => {
    const x = (v: number) => cx + side * v;
    let pts: number[];
    if (pose === 'up') pts = [x(6), cy - 2, x(18), cy - 22, x(34), cy - 24, x(30), cy - 10, x(36), cy - 2, x(22), cy + 2];
    else if (pose === 'down') pts = [x(6), cy, x(22), cy + 2, x(36), cy + 12, x(28), cy + 16, x(30), cy + 22, x(14), cy + 10];
    else pts = [x(6), cy + 2, x(20), cy + 4, x(36), cy + 12, x(24), cy + 14, x(12), cy + 12];
    poly(ctx, pts, '#7a4fd0', OUTLINE, 2);
    poly(ctx, pts.map((v, i) => (i % 2 === 0 ? cx + (v - cx) * 0.7 : cy + (v - cy) * 0.7)), '#a57bff');
    withGlow(ctx, '#7df9ff', 5, () => ellipse(ctx, x(pose === 'up' ? 22 : 20), cy + (pose === 'up' ? -14 : 8), 2.6, 2.6, '#7df9ff'));
  };
  wing(-1);
  wing(1);
  // feathery antennae
  for (const side of [-1, 1]) {
    line(ctx, [cx + side * 4, cy - 10, cx + side * 9, cy - 20], OUTLINE, 3);
    line(ctx, [cx + side * 4, cy - 10, cx + side * 9, cy - 20], '#ffd0ea', 1.5);
    ellipse(ctx, cx + side * 9.5, cy - 21, 2.6, 2.6, '#ffe066', OUTLINE, 1.2);
  }
  // fuzzy body
  ellipse(ctx, cx, cy, 13, pose === 'grounded' ? 10 : 12, radial(ctx, cx - 4, cy - 5, 16, [[0, '#ffc0e6'], [1, '#d64fa0']]), OUTLINE, 2);
  ellipse(ctx, cx, cy + 5, 7, 4, '#ffe0f4');
  // eyes
  const dizzy = pose === 'grounded';
  for (const side of [-1, 1]) {
    ellipse(ctx, cx + side * 5, cy - 3, 4.4, 5, '#ffffff', OUTLINE, 1.2);
    if (dizzy) {
      line(ctx, [cx + side * 5 - 2.5, cy - 5.5, cx + side * 5 + 2.5, cy - 0.5], '#1a1030', 1.6);
      line(ctx, [cx + side * 5 + 2.5, cy - 5.5, cx + side * 5 - 2.5, cy - 0.5], '#1a1030', 1.6);
    } else {
      ellipse(ctx, cx + side * 5 + 1, cy - 2.4, 2.1, 2.8, '#1a1030');
    }
  }
  poly(ctx, [cx - 3, cy + 4, cx - 1.5, cy + 7.5, cx, cy + 4], '#ffffff');
  poly(ctx, [cx + 3, cy + 4, cx + 1.5, cy + 7.5, cx, cy + 4], '#ffffff');
}

/** [wings up, wings down, stuck on the ground] */
export function swooperKeys(scene: Phaser.Scene): [string, string, string] {
  const ovr = overrideKey(scene, 'swooper');
  if (ovr) return [ovr, ovr, ovr];
  makeTexture(scene, 'swooper_0', 76, 54, (ctx) => drawSwooper(ctx, 'up'));
  makeTexture(scene, 'swooper_1', 76, 54, (ctx) => drawSwooper(ctx, 'down'));
  makeTexture(scene, 'swooper_2', 76, 54, (ctx) => drawSwooper(ctx, 'grounded'));
  return ['swooper_0', 'swooper_1', 'swooper_2'];
}

// ---------------------------------------------------------------- Claws

export type ClawsPose = 'idle0' | 'idle1' | 'crouch' | 'swipe' | 'roar' | 'dizzy';

const FUR = '#f08a3d';
const FUR_DARK = '#b8551f';
const FUR_LIGHT = '#ffd9a8';
const SCALE = '#2fb8a0';
const SCALE_DARK = '#1d7a6a';
const WING = '#5a3fd0';
const WING_LIGHT = '#8f6bff';
const CLAW = '#fffbe8';

function claw(ctx: Ctx, x: number, y: number, angle: number, len: number): void {
  const tipX = x + Math.cos(angle) * len;
  const tipY = y + Math.sin(angle) * len;
  const nx = Math.cos(angle + Math.PI / 2) * 3.4;
  const ny = Math.sin(angle + Math.PI / 2) * 3.4;
  shape(
    ctx,
    () => {
      ctx.moveTo(x - nx, y - ny);
      ctx.quadraticCurveTo(x + Math.cos(angle) * len * 0.6 + nx * 1.6, y + Math.sin(angle) * len * 0.6 + ny * 1.6, tipX, tipY);
      ctx.lineTo(x + nx, y + ny);
      ctx.closePath();
    },
    CLAW,
    OUTLINE,
    1.6,
  );
}

function paw(ctx: Ctx, x: number, y: number, raised: boolean): void {
  ellipse(ctx, x, y, 15, 11, FUR, OUTLINE, 2.5);
  ellipse(ctx, x + 2, y + 3, 8, 5, FUR_LIGHT);
  const base = raised ? -0.5 : 0.35;
  for (let i = 0; i < 3; i++) claw(ctx, x + 10, y - 6 + i * 6, base + (i - 1) * 0.35, raised ? 24 : 16);
}

function drawClaws(ctx: Ctx, pose: ClawsPose): void {
  const low = pose === 'crouch' ? 12 : 0;
  const tailSwing = pose === 'idle1' ? 10 : 0;

  // dragon tail with spikes
  ctx.beginPath();
  ctx.moveTo(70, 132 + low);
  ctx.bezierCurveTo(30, 150, 12, 110 - tailSwing, 22, 62 - tailSwing);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 20;
  ctx.stroke();
  ctx.strokeStyle = SCALE;
  ctx.lineWidth = 14;
  ctx.stroke();
  for (const [x, y] of [[40, 130], [26, 108], [22, 86]]) poly(ctx, [x - 7, y - tailSwing * 0.5, x - 16, y - 8 - tailSwing * 0.5, x - 3, y - 6 - tailSwing * 0.5], SCALE_DARK, OUTLINE, 1.5);
  poly(ctx, [10, 66 - tailSwing, 22, 40 - tailSwing, 34, 64 - tailSwing, 22, 58 - tailSwing], '#ff4f6a', OUTLINE, 2);

  // back legs (dragon, scaly)
  for (const x of [72, 98]) {
    rrect(ctx, x - 11, 140 + low * 0.5, 22, 44 - low * 0.5, 9, SCALE_DARK, OUTLINE, 2.5);
    for (let i = 0; i < 3; i++) claw(ctx, x + 6 - i * 6, 182, Math.PI / 2 - 0.4, 8);
  }

  // wing, folded on the back
  const wingUp = pose === 'roar' ? -22 : 0;
  const wingPts = [118, 104 + low, 84, 36 + wingUp + low, 98, 54 + wingUp + low, 112, 30 + wingUp + low, 124, 56 + wingUp + low, 142, 46 + wingUp + low, 140, 100 + low];
  poly(ctx, wingPts, WING_LIGHT, OUTLINE, 3);
  line(ctx, [118, 104 + low, 84, 36 + wingUp + low], WING, 4);
  line(ctx, [120, 102 + low, 112, 30 + wingUp + low], WING, 3);
  line(ctx, [124, 102 + low, 142, 46 + wingUp + low], WING, 3);

  // body: scaly dragon back half, furry cat front half
  ellipse(ctx, 128, 136 + low, 76, 44, FUR, OUTLINE, 3);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 112, 210);
  ctx.clip();
  ellipse(ctx, 128, 136 + low, 76, 44, linear(ctx, 52, 0, 112, 0, [[0, SCALE_DARK], [1, SCALE]]), OUTLINE, 3);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 3; j++) {
      shape(
        ctx,
        () => {
          const x = 64 + i * 13 + (j % 2) * 6;
          const y = 116 + low + j * 14;
          ctx.moveTo(x - 6, y);
          ctx.quadraticCurveTo(x, y + 8, x + 6, y);
        },
        null,
        SCALE_DARK,
        2,
      );
    }
  }
  ctx.restore();
  // tabby stripes on the fur
  for (const x of [128, 146, 164]) line(ctx, [x, 96 + low, x + 6, 116 + low], FUR_DARK, 5);
  ellipse(ctx, 160, 154 + low, 34, 20, FUR_LIGHT);
  // spikes along the back
  for (const x of [70, 86, 102]) poly(ctx, [x - 7, 102 + low, x, 86 + low, x + 7, 101 + low], '#ff4f6a', OUTLINE, 1.5);

  // front legs (cat) with big claws
  const pawRaised = pose === 'swipe';
  rrect(ctx, 150, 142 + low * 0.5, 22, 40 - low * 0.5, 10, FUR, OUTLINE, 2.5);
  paw(ctx, 166, 184, false);
  if (pawRaised) {
    shape(
      ctx,
      () => {
        ctx.moveTo(176, 140);
        ctx.quadraticCurveTo(206, 120, 222, 96);
        ctx.lineTo(234, 106);
        ctx.quadraticCurveTo(214, 136, 190, 156);
        ctx.closePath();
      },
      FUR,
      OUTLINE,
      2.5,
    );
    paw(ctx, 228, 96, true);
  } else {
    rrect(ctx, 182, 142 + low * 0.5, 22, 40 - low * 0.5, 10, FUR, OUTLINE, 2.5);
    paw(ctx, 198, 184, false);
  }

  // head (cat) with little dragon horns
  const hx = 196;
  const hy = 86 + low * 1.4;
  poly(ctx, [hx - 30, hy - 14, hx - 30, hy - 54, hx - 6, hy - 30], FUR, OUTLINE, 2.5);
  poly(ctx, [hx + 8, hy - 30, hx + 28, hy - 54, hx + 32, hy - 12], FUR, OUTLINE, 2.5);
  poly(ctx, [hx - 26, hy - 20, hx - 26, hy - 44, hx - 12, hy - 30], '#ff9ad0');
  poly(ctx, [hx + 12, hy - 30, hx + 25, hy - 44, hx + 27, hy - 18], '#ff9ad0');
  poly(ctx, [hx - 14, hy - 32, hx - 20, hy - 56, hx - 6, hy - 34], '#ffe9c8', OUTLINE, 1.8);
  poly(ctx, [hx + 4, hy - 34, hx + 12, hy - 58, hx + 14, hy - 32], '#ffe9c8', OUTLINE, 1.8);
  ellipse(ctx, hx, hy, 38, 34, radial(ctx, hx - 10, hy - 12, 44, [[0, '#ffb070'], [1, FUR]]), OUTLINE, 3);
  line(ctx, [hx - 6, hy - 32, hx - 4, hy - 20], FUR_DARK, 4);
  line(ctx, [hx + 6, hy - 32, hx + 5, hy - 20], FUR_DARK, 4);
  ellipse(ctx, hx + 6, hy + 14, 20, 14, FUR_LIGHT, OUTLINE, 2);

  // eyes
  if (pose === 'dizzy') {
    for (const ex of [hx - 14, hx + 16]) {
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 4; a += 0.3) {
        const r = 1 + a * 0.9;
        const px = ex + Math.cos(a) * r;
        const py = hy - 6 + Math.sin(a) * r;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = '#1a1030';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  } else {
    withGlow(ctx, '#d6ff3d', 8, () => {
      ellipse(ctx, hx - 14, hy - 6, 9, 10, '#e6ff5c', OUTLINE, 2);
      ellipse(ctx, hx + 16, hy - 6, 9, 10, '#e6ff5c', OUTLINE, 2);
    });
    ellipse(ctx, hx - 13, hy - 5, 2.4, 7.5, '#1a1030');
    ellipse(ctx, hx + 17, hy - 5, 2.4, 7.5, '#1a1030');
    ellipse(ctx, hx - 16, hy - 10, 1.8, 1.8, '#ffffff');
    ellipse(ctx, hx + 14, hy - 10, 1.8, 1.8, '#ffffff');
    // grumpy brows
    line(ctx, [hx - 26, hy - 20, hx - 6, hy - 14], OUTLINE, 3.5);
    line(ctx, [hx + 28, hy - 20, hx + 8, hy - 14], OUTLINE, 3.5);
  }

  // nose, mouth, whiskers
  poly(ctx, [hx + 2, hy + 6, hx + 10, hy + 6, hx + 6, hy + 11], '#ff7aa8', OUTLINE, 1.5);
  if (pose === 'roar' || pose === 'swipe') {
    withGlow(ctx, pose === 'roar' ? '#ff9a3d' : '#ff4f6a', 10, () => ellipse(ctx, hx + 6, hy + 22, 12, 9, '#3a0f2a', OUTLINE, 2));
    if (pose === 'roar') ellipse(ctx, hx + 6, hy + 24, 6, 4, '#ffb13d');
    poly(ctx, [hx - 3, hy + 14, hx + 1, hy + 14, hx - 1, hy + 21], '#ffffff', OUTLINE, 1);
    poly(ctx, [hx + 11, hy + 14, hx + 15, hy + 14, hx + 13, hy + 21], '#ffffff', OUTLINE, 1);
  } else {
    shape(
      ctx,
      () => {
        ctx.moveTo(hx - 4, hy + 14);
        ctx.quadraticCurveTo(hx + 1, hy + 19, hx + 6, hy + 13);
        ctx.quadraticCurveTo(hx + 11, hy + 19, hx + 16, hy + 14);
      },
      null,
      OUTLINE,
      2,
    );
    poly(ctx, [hx - 1, hy + 15, hx + 2, hy + 15, hx + 0.5, hy + 20], '#ffffff', OUTLINE, 1);
    poly(ctx, [hx + 10, hy + 15, hx + 13, hy + 15, hx + 11.5, hy + 20], '#ffffff', OUTLINE, 1);
  }
  for (const [dy, len] of [[-2, 30], [4, 32], [10, 28]] as const) {
    line(ctx, [hx + 20, hy + 9 + dy * 0.3, hx + 20 + len, hy + 4 + dy], '#fff3e0', 1.6);
    line(ctx, [hx - 8, hy + 9 + dy * 0.3, hx - 8 - len, hy + 4 + dy], '#fff3e0', 1.6);
  }
}

export interface ClawsArt {
  /** One picture for every pose (a PNG override), or null when using the painted poses. */
  whole: string | null;
  poses: Record<ClawsPose, string>;
}

export function clawsArt(scene: Phaser.Scene): ClawsArt {
  const poses = {} as Record<ClawsPose, string>;
  for (const pose of ['idle0', 'idle1', 'crouch', 'swipe', 'roar', 'dizzy'] as ClawsPose[]) {
    makeTexture(scene, `claws_${pose}`, 260, 200, (ctx) => drawClaws(ctx, pose));
    poses[pose] = `claws_${pose}`;
  }
  return { whole: overrideKey(scene, 'claws'), poses };
}

// ---------------------------------------------------------------- the kitten in dragon pajamas

function drawKitten(ctx: Ctx): void {
  // curled-up body in a green dragon onesie
  ctx.beginPath();
  ctx.moveTo(30, 74);
  ctx.bezierCurveTo(6, 74, 6, 48, 26, 50);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.strokeStyle = '#3fc48a';
  ctx.lineWidth = 7;
  ctx.stroke();
  poly(ctx, [24, 44, 30, 36, 34, 48], '#ff4f6a', OUTLINE, 1.5);
  ellipse(ctx, 62, 66, 40, 22, '#3fc48a', OUTLINE, 3);
  ellipse(ctx, 64, 72, 22, 10, '#a8f0c8');
  for (const x of [50, 62, 74]) poly(ctx, [x - 5, 46, x, 36, x + 5, 46], '#ff4f6a', OUTLINE, 1.5);
  // tiny pajama wings
  poly(ctx, [48, 50, 34, 30, 44, 36, 50, 26, 58, 46], '#8f6bff', OUTLINE, 2);
  // sleeping kitten face in a hood
  ellipse(ctx, 96, 56, 22, 20, '#3fc48a', OUTLINE, 3);
  poly(ctx, [80, 42, 82, 24, 92, 36], '#ffe9c8', OUTLINE, 1.5);
  poly(ctx, [100, 36, 110, 24, 112, 42], '#ffe9c8', OUTLINE, 1.5);
  ellipse(ctx, 96, 60, 15, 13, '#ffb070', OUTLINE, 2);
  for (const side of [-1, 1]) {
    shape(
      ctx,
      () => {
        ctx.moveTo(96 + side * 9, 57);
        ctx.quadraticCurveTo(96 + side * 6, 60, 96 + side * 3, 57);
      },
      null,
      OUTLINE,
      1.8,
    );
  }
  poly(ctx, [94, 62, 98, 62, 96, 65], '#ff7aa8');
  ellipse(ctx, 88, 64, 2.6, 1.6, 'rgba(255,140,170,0.8)');
  ellipse(ctx, 104, 64, 2.6, 1.6, 'rgba(255,140,170,0.8)');
  // little paws
  ellipse(ctx, 76, 84, 7, 5, '#ffb070', OUTLINE, 1.5);
  ellipse(ctx, 90, 82, 7, 5, '#ffb070', OUTLINE, 1.5);
}

export function kittenKey(scene: Phaser.Scene): string {
  makeTexture(scene, 'kitten', 124, 96, drawKitten);
  return 'kitten';
}
