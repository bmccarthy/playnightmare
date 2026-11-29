/** Scenery artwork, painted in code: trees, cave rocks and crystals, mushrooms, the camp, chests, gates. */
import Phaser from 'phaser';
import { OUTLINE, ellipse, line, linear, makeTexture, poly, radial, rrect, shape, withGlow, type Ctx } from './draw';
import { overrideKey } from './overrides';

const TRUNK = '#3d2757';
const LEAF = '#172554';
const LEAF_LIGHT = '#24397d';

function drawRoundTree(ctx: Ctx): void {
  shape(
    ctx,
    () => {
      ctx.moveTo(44, 134);
      ctx.quadraticCurveTo(52, 112, 48, 84);
      ctx.lineTo(64, 84);
      ctx.quadraticCurveTo(60, 112, 70, 134);
      ctx.closePath();
    },
    TRUNK,
    OUTLINE,
    3,
  );
  line(ctx, [55, 92, 54, 122], '#2b1a40', 2);
  const blobs: [number, number, number][] = [
    [34, 64, 26],
    [78, 64, 26],
    [56, 44, 34],
    [56, 74, 28],
  ];
  for (const [x, y, r] of blobs) ellipse(ctx, x, y, r, r, null, OUTLINE, 6);
  for (const [x, y, r] of blobs) ellipse(ctx, x, y, r, r, LEAF);
  ellipse(ctx, 46, 36, 19, 16, LEAF_LIGHT);
  ellipse(ctx, 28, 58, 12, 10, LEAF_LIGHT);
  ellipse(ctx, 74, 52, 12, 10, LEAF_LIGHT);
  const specks: [number, number, string][] = [
    [40, 30, '#35e0d0'],
    [66, 40, '#ff5fb8'],
    [24, 66, '#35e0d0'],
    [84, 70, '#35e0d0'],
    [56, 82, '#ff5fb8'],
    [50, 58, '#35e0d0'],
  ];
  for (const [x, y, c] of specks) withGlow(ctx, c, 5, () => ellipse(ctx, x, y, 1.8, 1.8, c));
}

function drawPineTree(ctx: Ctx): void {
  rrect(ctx, 49, 110, 14, 24, 3, TRUNK, OUTLINE, 3);
  const tiers: number[][] = [
    [56, 60, 102, 120, 10, 120],
    [56, 32, 94, 88, 18, 88],
    [56, 6, 84, 56, 28, 56],
  ];
  const fills = ['#221353', '#2a1866', '#33207a'];
  tiers.forEach((t, i) => {
    poly(ctx, t, fills[i], OUTLINE, 3);
    line(ctx, [t[0], t[1] + 6, t[4] + 10, t[5] - 4], '#6548d0', 2.5);
  });
  const tips: [number, number][] = [
    [12, 119],
    [100, 119],
    [20, 87],
    [92, 87],
    [56, 8],
  ];
  for (const [x, y] of tips) withGlow(ctx, '#ff5fb8', 5, () => ellipse(ctx, x, y, 2.2, 2.2, '#ff8fd0'));
}

function drawSpookyTree(ctx: Ctx): void {
  shape(
    ctx,
    () => {
      ctx.moveTo(38, 134);
      ctx.quadraticCurveTo(50, 102, 44, 72);
      ctx.lineTo(28, 42);
      ctx.lineTo(37, 38);
      ctx.lineTo(52, 62);
      ctx.lineTo(54, 26);
      ctx.lineTo(64, 26);
      ctx.lineTo(64, 60);
      ctx.lineTo(82, 36);
      ctx.lineTo(90, 42);
      ctx.lineTo(71, 74);
      ctx.quadraticCurveTo(64, 104, 78, 134);
      ctx.closePath();
    },
    '#34224e',
    OUTLINE,
    3,
  );
  ellipse(ctx, 58, 94, 8, 11, '#0d0920', OUTLINE, 2);
  withGlow(ctx, '#ffe066', 5, () => {
    ellipse(ctx, 55, 93, 1.8, 2.4, '#ffe066');
    ellipse(ctx, 61, 93, 1.8, 2.4, '#ffe066');
  });
  const puffs: [number, number, number, number][] = [
    [28, 34, 18, 14],
    [59, 18, 20, 15],
    [90, 34, 18, 14],
  ];
  for (const [x, y, rx, ry] of puffs) {
    ellipse(ctx, x, y, rx, ry, LEAF, OUTLINE, 3);
    ellipse(ctx, x - 4, y - 4, rx * 0.5, ry * 0.45, LEAF_LIGHT);
  }
}

/** The tree pictures to scatter through the forest (round ones appear most often). */
export function treeKeys(scene: Phaser.Scene): string[] {
  const ovr = overrideKey(scene, 'tree');
  if (ovr) return [ovr];
  makeTexture(scene, 'tree_round', 112, 140, drawRoundTree);
  makeTexture(scene, 'tree_pine', 112, 140, drawPineTree);
  makeTexture(scene, 'tree_spooky', 112, 140, drawSpookyTree);
  return ['tree_round', 'tree_round', 'tree_pine', 'tree_round', 'tree_pine', 'tree_spooky'];
}

function mushroom(ctx: Ctx, x: number, y: number, s: number, cap: string, glow: string): void {
  rrect(ctx, x - 4 * s, y - 16 * s, 8 * s, 17 * s, 4 * s, '#ffe9d6', OUTLINE, 1.5);
  withGlow(ctx, glow, 9, () => {
    shape(
      ctx,
      () => {
        ctx.moveTo(x - 16 * s, y - 14 * s);
        ctx.quadraticCurveTo(x, y - 42 * s, x + 16 * s, y - 14 * s);
        ctx.quadraticCurveTo(x, y - 8 * s, x - 16 * s, y - 14 * s);
      },
      cap,
      OUTLINE,
      1.5,
    );
  });
  ellipse(ctx, x - 6 * s, y - 20 * s, 2.6 * s, 2 * s, 'rgba(255,255,255,0.9)');
  ellipse(ctx, x + 5 * s, y - 23 * s, 2 * s, 1.6 * s, 'rgba(255,255,255,0.9)');
  ellipse(ctx, x + 1 * s, y - 16 * s, 1.5 * s, 1.2 * s, 'rgba(255,255,255,0.9)');
}

function drawFern(ctx: Ctx): void {
  const blades: [number, number, number, number][] = [
    [4, 14, 10, 30],
    [12, 4, 18, 22],
    [24, 0, 24, 20],
    [36, 4, 30, 22],
    [44, 14, 38, 30],
  ];
  for (const [tx, ty, cx, cy] of blades) {
    ctx.beginPath();
    ctx.moveTo(24, 40);
    ctx.quadraticCurveTo(cx, cy, tx, ty);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = '#22d3c0';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
}

function drawBulbPlant(ctx: Ctx): void {
  const stalks: [number, number, number][] = [
    [10, 16, 5],
    [20, 6, 6],
    [30, 20, 4.5],
  ];
  for (const [x, y, r] of stalks) {
    line(ctx, [20, 46, x, y], OUTLINE, 5);
    line(ctx, [20, 46, x, y], '#1a9c90', 2.5);
    withGlow(ctx, '#35e0d0', 9, () => ellipse(ctx, x, y, r, r, '#7dfff0', OUTLINE, 1.2));
  }
}

function drawRock(ctx: Ctx): void {
  poly(ctx, [6, 40, 12, 16, 30, 6, 50, 14, 58, 38, 44, 46, 16, 46], '#544c80', OUTLINE, 3);
  poly(ctx, [16, 20, 30, 10, 42, 16, 30, 24], '#7a70ad');
  line(ctx, [34, 26, 40, 40], '#3d3663', 2);
}

function drawBramble(ctx: Ctx): void {
  const vines: number[][] = [
    [4, 76, 20, 30, 50, 60, 76, 12],
    [2, 30, 30, 50, 46, 10, 78, 44],
    [10, 8, 30, 40, 60, 30, 70, 78],
    [36, 82, 30, 50, 60, 54, 44, 4],
  ];
  for (const v of vines) {
    ctx.beginPath();
    ctx.moveTo(v[0], v[1]);
    ctx.bezierCurveTo(v[2], v[3], v[4], v[5], v[6], v[7]);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 13;
    ctx.stroke();
    ctx.strokeStyle = '#8a35a8';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = '#b866d6';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  const thorns: [number, number, number][] = [
    [16, 44, -0.6], [30, 28, 0.4], [46, 46, 2.2], [60, 26, -1.2], [24, 62, 2.8],
    [52, 66, 0.9], [66, 52, -0.2], [38, 14, -1.6], [12, 20, 3.4], [62, 70, 1.8],
  ];
  for (const [x, y, a] of thorns) {
    const tip = [x + Math.cos(a) * 12, y + Math.sin(a) * 12];
    const l = [x + Math.cos(a + 1.6) * 4, y + Math.sin(a + 1.6) * 4];
    const r = [x + Math.cos(a - 1.6) * 4, y + Math.sin(a - 1.6) * 4];
    withGlow(ctx, '#ff5fb8', 5, () => poly(ctx, [l[0], l[1], tip[0], tip[1], r[0], r[1]], '#ff6fc4', OUTLINE, 1.2));
  }
}

function drawForge(ctx: Ctx): void {
  rrect(ctx, 44, 4, 26, 30, 4, '#3f3966', OUTLINE, 3);
  rrect(ctx, 14, 26, 86, 90, 12, '#514a80', OUTLINE, 3);
  const bricks: number[][] = [
    [14, 50, 100, 50], [14, 76, 100, 76], [14, 98, 100, 98], [38, 26, 38, 50],
    [76, 26, 76, 50], [24, 76, 24, 98], [90, 76, 90, 98],
  ];
  for (const b of bricks) line(ctx, b, '#39335e', 2);
  withGlow(ctx, '#ff9a3d', 16, () => {
    shape(
      ctx,
      () => {
        ctx.moveTo(34, 98);
        ctx.lineTo(34, 70);
        ctx.quadraticCurveTo(57, 40, 80, 70);
        ctx.lineTo(80, 98);
        ctx.closePath();
      },
      radial(ctx, 57, 90, 36, [[0, '#fff3a0'], [0.5, '#ff9a3d'], [1, '#d6342a']]),
      OUTLINE,
      3,
    );
  });
  // anvil
  shape(
    ctx,
    () => {
      ctx.moveTo(72, 92);
      ctx.lineTo(118, 92);
      ctx.lineTo(112, 102);
      ctx.lineTo(102, 104);
      ctx.lineTo(106, 118);
      ctx.lineTo(80, 118);
      ctx.lineTo(84, 104);
      ctx.lineTo(70, 100);
      ctx.closePath();
    },
    '#8d93b8',
    OUTLINE,
    3,
  );
  line(ctx, [76, 95, 112, 95], '#c9cdea', 2);
}

function drawCampfire(ctx: Ctx, frame: number): void {
  const stones: [number, number][] = [[14, 62], [26, 72], [42, 76], [58, 72], [70, 62]];
  for (const [x, y] of stones) ellipse(ctx, x, y, 8, 6, '#6b6399', OUTLINE, 2);
  ctx.save();
  ctx.translate(42, 62);
  for (const rot of [-0.35, 0.35]) {
    ctx.save();
    ctx.rotate(rot);
    rrect(ctx, -24, -5, 48, 10, 5, '#7a4a2a', OUTLINE, 2);
    ctx.restore();
  }
  ctx.restore();
  const lean = frame === 0 ? -4 : 4;
  withGlow(ctx, '#ff9a3d', 14, () => {
    shape(
      ctx,
      () => {
        ctx.moveTo(42 + lean, 10);
        ctx.quadraticCurveTo(66, 40, 54, 60);
        ctx.quadraticCurveTo(42, 68, 30, 60);
        ctx.quadraticCurveTo(18, 40, 42 + lean, 10);
      },
      '#ff8a3d',
    );
  });
  shape(
    ctx,
    () => {
      ctx.moveTo(42 - lean * 0.6, 28);
      ctx.quadraticCurveTo(56, 46, 49, 59);
      ctx.quadraticCurveTo(42, 64, 35, 59);
      ctx.quadraticCurveTo(28, 46, 42 - lean * 0.6, 28);
    },
    '#ffe066',
  );
  ellipse(ctx, 42, 54, 5, 7, '#fffbe0');
}

function drawTent(ctx: Ctx): void {
  poly(ctx, [80, 8, 152, 118, 8, 118], '#2a8f9c', OUTLINE, 3);
  poly(ctx, [80, 8, 116, 118, 44, 118], '#35b8c4');
  poly(ctx, [80, 44, 100, 118, 60, 118], '#1a1438', OUTLINE, 3);
  line(ctx, [80, 8, 152, 118], OUTLINE, 3);
  line(ctx, [80, 8, 8, 118], OUTLINE, 3);
  line(ctx, [80, 8, 80, -2], OUTLINE, 3);
  poly(ctx, [80, 0, 100, 6, 80, 12], '#ff5fb8', OUTLINE, 1.5);
  ellipse(ctx, 40, 96, 6, 6, '#ff5fb8');
  ellipse(ctx, 124, 100, 5, 5, '#ffe066');
  ellipse(ctx, 114, 78, 4, 4, '#ff5fb8');
}

function drawChest(ctx: Ctx, open: boolean): void {
  if (open) {
    rrect(ctx, 6, 4, 52, 20, 6, '#56308a', OUTLINE, 2.5);
    rrect(ctx, 10, 8, 44, 12, 4, '#2a1548');
    withGlow(ctx, '#7df9ff', 14, () => rrect(ctx, 9, 22, 46, 10, 3, '#bdfcff'));
  } else {
    shape(
      ctx,
      () => {
        ctx.moveTo(6, 30);
        ctx.quadraticCurveTo(6, 10, 32, 10);
        ctx.quadraticCurveTo(58, 10, 58, 30);
        ctx.closePath();
      },
      '#7c48bd',
      OUTLINE,
      2.5,
    );
    line(ctx, [20, 13, 20, 29], '#ffd24a', 4);
    line(ctx, [44, 13, 44, 29], '#ffd24a', 4);
  }
  rrect(ctx, 6, 28, 52, 26, 5, '#6b3fa0', OUTLINE, 2.5);
  rrect(ctx, 18, 28, 4, 26, 0, '#ffd24a');
  rrect(ctx, 42, 28, 4, 26, 0, '#ffd24a');
  rrect(ctx, 6, 28, 52, 5, 2, '#ffd24a', OUTLINE, 1.5);
  if (!open) rrect(ctx, 27, 26, 10, 12, 3, '#ffe890', OUTLINE, 2);
}

function drawExit(ctx: Ctx, open: boolean): void {
  if (open) {
    withGlow(ctx, '#fff3a0', 26, () => {
      shape(
        ctx,
        () => {
          ctx.moveTo(48, 138);
          ctx.lineTo(48, 70);
          ctx.quadraticCurveTo(104, 4, 160, 70);
          ctx.lineTo(160, 138);
          ctx.closePath();
        },
        linear(ctx, 0, 20, 0, 138, [[0, '#fffbe0'], [0.6, '#ffe066'], [1, '#ff9ad0']]),
      );
    });
  } else {
    shape(
      ctx,
      () => {
        ctx.moveTo(48, 138);
        ctx.lineTo(48, 70);
        ctx.quadraticCurveTo(104, 4, 160, 70);
        ctx.lineTo(160, 138);
        ctx.closePath();
      },
      '#0d0920',
    );
    for (let x = 62; x <= 146; x += 14) line(ctx, [x, 40, x, 138], '#5d5790', 5);
    line(ctx, [48, 84, 160, 84], '#5d5790', 5);
    rrect(ctx, 92, 92, 24, 22, 5, '#ffd24a', OUTLINE, 2.5);
    ellipse(ctx, 104, 101, 3.5, 3.5, OUTLINE);
    line(ctx, [104, 101, 104, 109], OUTLINE, 3);
  }
  // stone arch
  shape(
    ctx,
    () => {
      ctx.moveTo(22, 140);
      ctx.lineTo(22, 66);
      ctx.quadraticCurveTo(104, -34, 186, 66);
      ctx.lineTo(186, 140);
      ctx.lineTo(160, 140);
      ctx.lineTo(160, 70);
      ctx.quadraticCurveTo(104, 4, 48, 70);
      ctx.lineTo(48, 140);
      ctx.closePath();
    },
    '#5a5389',
    OUTLINE,
    3,
  );
  const seams: number[][] = [[22, 100, 48, 100], [160, 100, 186, 100], [26, 62, 50, 70], [158, 70, 182, 62], [60, 26, 74, 46], [134, 46, 148, 26], [104, 8, 104, 34]];
  for (const s of seams) line(ctx, s, '#3f3966', 2.5);
  const gem = open ? '#fff3a0' : '#ff5fb8';
  withGlow(ctx, gem, 8, () => poly(ctx, [104, 12, 111, 21, 104, 30, 97, 21], gem, OUTLINE, 1.5));
}

// ---------------------------------------------------------------- crystal caverns

interface CrystalColors {
  light: string;
  base: string;
  dark: string;
  glow: string;
}

const TEAL_CRYSTAL: CrystalColors = { light: '#c8fdff', base: '#5fe6ff', dark: '#2a8fb8', glow: '#7df9ff' };
const PINK_CRYSTAL: CrystalColors = { light: '#ffe0f4', base: '#ff8fd8', dark: '#c24f9e', glow: '#ff9ad8' };
const VIOLET_CRYSTAL: CrystalColors = { light: '#ece0ff', base: '#b68bff', dark: '#6a3fd0', glow: '#c9a8ff' };
const ROCK = '#3a3566';
const ROCK_LIGHT = '#544c88';
const ROCK_DARK = '#28244a';

/** One six-sided crystal standing on (x, y), `h` tall, leaning sideways by `lean`. */
function crystal(ctx: Ctx, x: number, y: number, w: number, h: number, lean: number, c: CrystalColors, glow = 8): void {
  const tip = [x + lean, y - h];
  const sl = [x - w / 2 + lean * 0.7, y - h * 0.72];
  const sr = [x + w / 2 + lean * 0.7, y - h * 0.72];
  const mid = [x + lean * 0.75, y - h * 0.7];
  withGlow(ctx, c.glow, glow, () => {
    poly(ctx, [x - w / 2, y, sl[0], sl[1], tip[0], tip[1], sr[0], sr[1], x + w / 2, y], c.base, OUTLINE, 2);
  });
  poly(ctx, [x - w / 2, y, sl[0], sl[1], tip[0], tip[1], mid[0], mid[1], x + lean * 0.1, y], c.light);
  poly(ctx, [x + w / 2, y, sr[0], sr[1], tip[0], tip[1], mid[0], mid[1], x + lean * 0.1, y], c.dark);
  poly(ctx, [x - w / 2, y, sl[0], sl[1], tip[0], tip[1], sr[0], sr[1], x + w / 2, y], null, OUTLINE, 2);
  line(ctx, [x - w * 0.22 + lean * 0.2, y - h * 0.12, sl[0] + w * 0.18, sl[1] + 4], 'rgba(255,255,255,0.75)', 1.6);
}

function boulder(ctx: Ctx, x: number, y: number, rx: number, ry: number): void {
  ellipse(ctx, x, y, rx, ry, ROCK, OUTLINE, 3);
  ellipse(ctx, x - rx * 0.25, y - ry * 0.35, rx * 0.55, ry * 0.4, ROCK_LIGHT);
  line(ctx, [x + rx * 0.2, y - ry * 0.1, x + rx * 0.45, y + ry * 0.45], ROCK_DARK, 2);
}

function drawRockPillar(ctx: Ctx): void {
  boulder(ctx, 56, 112, 44, 24);
  boulder(ctx, 50, 80, 36, 24);
  boulder(ctx, 62, 50, 30, 22);
  boulder(ctx, 52, 24, 20, 16);
  for (const [x, y, c] of [[34, 98, '#7df9ff'], [78, 70, '#ff9ad8'], [44, 40, '#7df9ff']] as const) {
    withGlow(ctx, c, 6, () => ellipse(ctx, x, y, 2, 2, c));
  }
}

function drawCrystalCluster(ctx: Ctx, c: CrystalColors): void {
  boulder(ctx, 56, 116, 48, 20);
  crystal(ctx, 34, 118, 20, 58, -12, c);
  crystal(ctx, 80, 118, 20, 64, 12, c);
  crystal(ctx, 56, 120, 30, 112, 2, c, 12);
  crystal(ctx, 44, 124, 14, 34, -6, c);
}

function drawStalagmite(ctx: Ctx): void {
  shape(
    ctx,
    () => {
      ctx.moveTo(18, 134);
      ctx.quadraticCurveTo(36, 90, 50, 14);
      ctx.quadraticCurveTo(58, 2, 64, 16);
      ctx.quadraticCurveTo(76, 90, 96, 134);
      ctx.closePath();
    },
    linear(ctx, 20, 0, 96, 0, [[0, ROCK_LIGHT], [0.5, ROCK], [1, ROCK_DARK]]),
    OUTLINE,
    3,
  );
  for (const y of [110, 84, 58, 36]) line(ctx, [57 - (134 - y) * 0.2 + 6, y, 57 + (134 - y) * 0.2 - 6 + 20 * (y / 134), y - 4], ROCK_DARK, 2);
  crystal(ctx, 86, 134, 14, 30, 6, TEAL_CRYSTAL);
}

/** The cave walls: rock pillars, stalagmites and crystal clusters. */
export function caveWallKeys(scene: Phaser.Scene): string[] {
  const ovr = overrideKey(scene, 'rock');
  if (ovr) return [ovr];
  makeTexture(scene, 'cave_pillar', 112, 140, drawRockPillar);
  makeTexture(scene, 'cave_stalagmite', 112, 140, drawStalagmite);
  makeTexture(scene, 'cave_crystal_teal', 112, 140, (ctx) => drawCrystalCluster(ctx, TEAL_CRYSTAL));
  makeTexture(scene, 'cave_crystal_pink', 112, 140, (ctx) => drawCrystalCluster(ctx, PINK_CRYSTAL));
  makeTexture(scene, 'cave_crystal_violet', 112, 140, (ctx) => drawCrystalCluster(ctx, VIOLET_CRYSTAL));
  return [
    'cave_pillar',
    'cave_pillar',
    'cave_stalagmite',
    'cave_pillar',
    'cave_crystal_teal',
    'cave_stalagmite',
    'cave_crystal_violet',
    'cave_pillar',
    'cave_crystal_pink',
  ];
}

/** Little glowing crystals on the cave floor. */
export function crystalDecorKeys(scene: Phaser.Scene): string[] {
  makeTexture(scene, 'floor_crystal_a', 44, 48, (ctx) => {
    crystal(ctx, 15, 46, 10, 22, -4, TEAL_CRYSTAL, 6);
    crystal(ctx, 26, 46, 14, 38, 2, TEAL_CRYSTAL, 6);
    crystal(ctx, 34, 46, 9, 18, 5, TEAL_CRYSTAL, 6);
  });
  makeTexture(scene, 'floor_crystal_b', 44, 48, (ctx) => {
    crystal(ctx, 16, 46, 12, 30, -5, PINK_CRYSTAL, 6);
    crystal(ctx, 29, 46, 11, 24, 4, PINK_CRYSTAL, 6);
  });
  makeTexture(scene, 'floor_crystal_c', 44, 48, (ctx) => {
    crystal(ctx, 22, 46, 13, 34, 0, VIOLET_CRYSTAL, 6);
    crystal(ctx, 12, 46, 8, 16, -5, TEAL_CRYSTAL, 6);
  });
  return ['floor_crystal_a', 'floor_crystal_b', 'floor_crystal_a', 'floor_crystal_c'];
}

/** One piece of the crystal wall in front of Claws's den. */
function drawCrystalWall(ctx: Ctx): void {
  crystal(ctx, 22, 84, 22, 62, -10, TEAL_CRYSTAL, 10);
  crystal(ctx, 60, 84, 22, 58, 9, VIOLET_CRYSTAL, 10);
  crystal(ctx, 40, 86, 30, 82, 1, TEAL_CRYSTAL, 14);
  crystal(ctx, 52, 86, 14, 30, 4, PINK_CRYSTAL, 6);
}

export function mushroomKeys(scene: Phaser.Scene): string[] {
  const ovr = overrideKey(scene, 'mushroom');
  if (ovr) return [ovr];
  makeTexture(scene, 'mushroom_a', 44, 48, (ctx) => mushroom(ctx, 22, 44, 1, '#ff4fb0', '#ff4fb0'));
  makeTexture(scene, 'mushroom_b', 72, 52, (ctx) => {
    mushroom(ctx, 16, 46, 0.7, '#ff7fd0', '#ff4fb0');
    mushroom(ctx, 54, 48, 0.8, '#35e0d0', '#35e0d0');
    mushroom(ctx, 34, 50, 1.05, '#ff4fb0', '#ff4fb0');
  });
  return ['mushroom_a', 'mushroom_b'];
}

export function chestKeys(scene: Phaser.Scene): [string, string] {
  const ovr = overrideKey(scene, 'chest');
  if (ovr) return [ovr, ovr];
  makeTexture(scene, 'chest_closed', 64, 60, (ctx) => drawChest(ctx, false));
  makeTexture(scene, 'chest_open', 64, 60, (ctx) => drawChest(ctx, true));
  return ['chest_closed', 'chest_open'];
}

/** Paint the scenery that has no override. */
export function makeEnvironmentTextures(scene: Phaser.Scene): void {
  makeTexture(scene, 'fern', 48, 44, drawFern);
  makeTexture(scene, 'bulbs', 40, 50, drawBulbPlant);
  makeTexture(scene, 'rock', 64, 52, drawRock);
  makeTexture(scene, 'bramble', 80, 86, drawBramble);
  makeTexture(scene, 'crystal_wall', 80, 90, drawCrystalWall);
  makeTexture(scene, 'forge', 124, 124, drawForge);
  makeTexture(scene, 'campfire_0', 84, 84, (ctx) => drawCampfire(ctx, 0));
  makeTexture(scene, 'campfire_1', 84, 84, (ctx) => drawCampfire(ctx, 1));
  makeTexture(scene, 'tent', 160, 124, (ctx) => {
    ctx.translate(0, 4);
    drawTent(ctx);
  });
  makeTexture(scene, 'exit_closed', 208, 144, (ctx) => drawExit(ctx, false));
  makeTexture(scene, 'exit_open', 208, 144, (ctx) => drawExit(ctx, true));
}
