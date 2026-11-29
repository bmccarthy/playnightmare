/** Turns a level's map into things on screen: painted ground, walls, camps, the gate and the exit. */
import Phaser from 'phaser';
import { CELL } from '../config';
import { ellipse, line, makeTexture, radial, seededRandom, withGlow, type Ctx } from '../art/draw';
import { fitArt } from '../art/overrides';
import type { Pt } from '../levels/types';
import { cellNoise, distToTrails, monsterList, px, type Layout } from './layout';
import type { Theme } from './themes';

/** How far above the top of the map the camera may look (filled with extra wall). */
export const TOP_MARGIN = 128;

export interface FadingTree {
  img: Phaser.GameObjects.Image;
  x: number;
  y: number;
}

export interface CampSpot {
  campfire: Pt;
  forge: Pt | null;
}

export interface World {
  /** Trees, rocks and other permanent walls. */
  walls: Phaser.Physics.Arcade.StaticGroup;
  /** Solid camp furniture and chests. */
  props: Phaser.Physics.Arcade.StaticGroup;
  gateBodies: Phaser.Physics.Arcade.StaticGroup;
  gateSprites: Phaser.GameObjects.Image[];
  exitBody: Phaser.GameObjects.Zone;
  exitSprite: Phaser.GameObjects.Image;
  exitGlow: Phaser.GameObjects.Image;
  /** Walls the knight can walk behind; they turn see-through when hiding the knight. */
  fadingTrees: FadingTree[];
  /** Camps in pixels, in the same order as the level file. */
  camps: CampSpot[];
}

function paintGround(ctx: Ctx, layout: Layout, theme: Theme): void {
  const level = layout.level;
  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, layout.width, layout.height);
  const at = (c: number, r: number) => r * layout.cols + c;

  // Floor: one soft blob per open square, so the edges of clearings look natural.
  for (let r = 0; r < layout.rows; r++) {
    for (let c = 0; c < layout.cols; c++) {
      if (!layout.walkable[at(c, r)]) continue;
      const arena = layout.arena[at(c, r)] === 1;
      ellipse(ctx, (c + 0.5) * CELL, (r + 0.5) * CELL, 52, 52, arena ? theme.arenaFloor : theme.floor);
    }
  }
  for (const e of layout.exit) ellipse(ctx, (e.c + 0.5) * CELL, (e.r + 0.5) * CELL, 50, 50, theme.arenaFloor);

  const rand = seededRandom(1234);
  for (let r = 0; r < layout.rows; r++) {
    for (let c = 0; c < layout.cols; c++) {
      if (!layout.walkable[at(c, r)]) continue;
      const arena = layout.arena[at(c, r)] === 1;
      for (let k = 0; k < 2; k++) {
        const x = (c + rand()) * CELL;
        const y = (r + rand()) * CELL;
        const light = rand() > 0.5;
        const specks = arena ? theme.arenaSpecks : theme.floorSpecks;
        ellipse(ctx, x, y, 14 + rand() * 22, 10 + rand() * 14, light ? specks[0] : specks[1]);
      }
    }
  }

  // The boss clearing gets a faint ring so it feels like an arena.
  const ac = px(level.arena);
  ctx.save();
  ctx.setLineDash([26, 18]);
  ellipse(ctx, ac.x, ac.y + 40, 330, 190, null, theme.arenaRing, 5);
  ctx.restore();

  // Trails: a lighter worn path with little glowing lights along both edges.
  for (const trail of level.trails) {
    const flat: number[] = [];
    for (const p of trail.map(px)) flat.push(p.x, p.y);
    line(ctx, flat, theme.trail[0], 96);
    line(ctx, flat, theme.trail[1], 52);
  }
  for (const trail of level.trails) {
    const pts = trail.map(px);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const nx = -(b.y - a.y) / len;
      const ny = (b.x - a.x) / len;
      for (let d = 30; d < len; d += 46) {
        const side = rand() > 0.5 ? 1 : -1;
        const off = side * (40 + rand() * 12);
        const x = a.x + ((b.x - a.x) * d) / len + nx * off;
        const y = a.y + ((b.y - a.y) * d) / len + ny * off;
        if (!layout.walkable[at(Math.floor(x / CELL), Math.floor(y / CELL))]) continue;
        const color = rand() > 0.5 ? theme.trailLights[0] : theme.trailLights[1];
        withGlow(ctx, color, 9, () => ellipse(ctx, x, y, 2.4 + rand() * 1.8, 2.4 + rand() * 1.8, color));
      }
    }
  }

  // Grass tufts or pebbles.
  for (let r = 0; r < layout.rows; r++) {
    for (let c = 0; c < layout.cols; c++) {
      if (!layout.walkable[at(c, r)]) continue;
      for (let k = 0; k < 2; k++) {
        const x = (c + rand()) * CELL;
        const y = (r + rand()) * CELL;
        const color = rand() > 0.75 ? theme.ground.colors[0] : theme.ground.colors[1];
        if (theme.ground.kind === 'grass') {
          line(ctx, [x - 4, y, x - 6, y - 7], color, 2);
          line(ctx, [x, y, x, y - 10], color, 2);
          line(ctx, [x + 4, y, x + 6, y - 7], color, 2);
        } else {
          ellipse(ctx, x, y, 3 + rand() * 4, 2 + rand() * 2.5, color, 'rgba(10,8,30,0.6)', 1.5);
        }
      }
    }
  }

  // Warm firelight at every camp.
  for (const camp of level.camps) {
    const fire = px(camp.campfire);
    ctx.fillStyle = radial(ctx, fire.x, fire.y, 340, [[0, 'rgba(255,170,80,0.30)'], [0.5, 'rgba(255,140,80,0.12)'], [1, 'rgba(255,140,80,0)']]);
    ctx.fillRect(fire.x - 340, fire.y - 340, 680, 680);
  }
}

function addBlock(
  scene: Phaser.Scene,
  group: Phaser.Physics.Arcade.StaticGroup,
  x: number,
  y: number,
  w: number,
  h: number,
): Phaser.GameObjects.Zone {
  const zone = scene.add.zone(x, y, w, h);
  scene.physics.add.existing(zone, true);
  group.add(zone);
  return zone;
}

function importantSpots(layout: Layout): Pt[] {
  const level = layout.level;
  const spots: Pt[] = [level.start.knight, level.start.fireball, ...level.shards, ...level.chests];
  for (const camp of level.camps) {
    spots.push(camp.campfire);
    if (camp.forge) spots.push(camp.forge);
    if (camp.tent) spots.push(camp.tent);
  }
  for (const m of monsterList(level)) spots.push(m.at);
  return spots;
}

function addCampfire(scene: Phaser.Scene, props: Phaser.Physics.Arcade.StaticGroup, fire: Pt): void {
  const fireImg = scene.add.image(fire.x, fire.y + 22, 'campfire_0').setOrigin(0.5, 0.9).setDepth(fire.y + 22);
  let fireFrame = 0;
  scene.time.addEvent({
    delay: 280,
    loop: true,
    callback: () => {
      fireFrame = 1 - fireFrame;
      fireImg.setTexture(fireFrame ? 'campfire_1' : 'campfire_0');
    },
  });
  const fireGlow = scene.add
    .image(fire.x, fire.y, 'glow')
    .setBlendMode(Phaser.BlendModes.ADD)
    .setTint(0xff9a3d)
    .setScale(3.2)
    .setAlpha(0.3)
    .setDepth(-190);
  scene.tweens.add({ targets: fireGlow, scale: 3.5, alpha: 0.36, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  addBlock(scene, props, fire.x, fire.y + 6, 52, 26);
}

function addForge(scene: Phaser.Scene, props: Phaser.Physics.Arcade.StaticGroup, forge: Pt): void {
  scene.add.image(forge.x, forge.y + 26, 'forge').setOrigin(0.5, 0.95).setDepth(forge.y + 26);
  scene.add
    .image(forge.x - 4, forge.y, 'glow')
    .setBlendMode(Phaser.BlendModes.ADD)
    .setTint(0xff9a3d)
    .setScale(1.6)
    .setAlpha(0.3)
    .setDepth(forge.y + 27);
  addBlock(scene, props, forge.x, forge.y, 96, 44);
}

export function buildWorld(scene: Phaser.Scene, layout: Layout, theme: Theme): World {
  const level = layout.level;
  // One painted ground per level; drop any other level's ground to save memory.
  const groundKey = `ground_${level.id}`;
  for (const key of scene.textures.getTextureKeys()) {
    if (key.startsWith('ground_') && key !== groundKey) scene.textures.remove(key);
  }
  makeTexture(scene, groundKey, layout.width, layout.height, (ctx) => paintGround(ctx, layout, theme));
  scene.add.image(0, 0, groundKey).setOrigin(0, 0).setDepth(-1000);

  const walls = scene.physics.add.staticGroup();
  const props = scene.physics.add.staticGroup();
  const gateBodies = scene.physics.add.staticGroup();
  const at = (c: number, r: number) => r * layout.cols + c;
  const isExit = (c: number, r: number) => layout.exit.some((e) => e.c === c && e.r === r);
  const open = (c: number, r: number) =>
    c >= 0 && r >= 0 && c < layout.cols && r < layout.rows && layout.walkable[at(c, r)] === 1;

  // Walls: join each row's run of solid squares into one long block.
  for (let r = 0; r < layout.rows; r++) {
    let runStart = -1;
    for (let c = 0; c <= layout.cols; c++) {
      const solid = c < layout.cols && !open(c, r) && !isExit(c, r);
      if (solid && runStart < 0) runStart = c;
      if (!solid && runStart >= 0) {
        const w = (c - runStart) * CELL;
        addBlock(scene, walls, runStart * CELL + w / 2, r * CELL + CELL / 2, w, CELL);
        runStart = -1;
      }
    }
  }

  // Trees or rocks.
  const wallKeys = theme.walls(scene);
  const fadingTrees: FadingTree[] = [];
  for (let r = 0; r < layout.rows; r++) {
    for (let c = 0; c < layout.cols; c++) {
      if (open(c, r) || isExit(c, r)) continue;
      const inFront = open(c, r - 1);
      const key = wallKeys[Math.floor(cellNoise(c, r, 1) * wallKeys.length)];
      const x = (c + 0.5) * CELL + (cellNoise(c, r, 2) - 0.5) * 20;
      const y = (r + 1) * CELL - 2 - (inFront ? 0 : cellNoise(c, r, 3) * 12);
      // Walls just below open ground are smaller so they hide less of the action.
      const scale = inFront ? 0.78 + cellNoise(c, r, 4) * 0.06 : 0.98 + cellNoise(c, r, 4) * 0.24;
      const img = scene.add.image(x, y, key).setOrigin(0.5, 0.955).setDepth(y).setFlipX(cellNoise(c, r, 5) > 0.5);
      const fit = fitArt(img, 140);
      img.setScale(fit * scale);
      if (inFront) fadingTrees.push({ img, x, y });
    }
  }

  // Extra rows of wall above the top edge, so there is something behind the boss clearing.
  for (let r = -3; r < 0; r++) {
    for (let c = 0; c < layout.cols; c++) {
      const key = wallKeys[Math.floor(cellNoise(c, r, 1) * wallKeys.length)];
      const x = (c + 0.5) * CELL + (cellNoise(c, r, 2) - 0.5) * 20;
      const y = (r + 1) * CELL - 2 - cellNoise(c, r, 3) * 12;
      const img = scene.add.image(x, y, key).setOrigin(0.5, 0.955).setDepth(y - 2000).setFlipX(cellNoise(c, r, 5) > 0.5);
      img.setScale(fitArt(img, 140) * (0.98 + cellNoise(c, r, 4) * 0.24));
    }
  }

  // Glowing eyes peeking out of the dark.
  for (let r = 1; r < layout.rows - 1; r++) {
    for (let c = 1; c < layout.cols - 1; c++) {
      if (open(c, r) || isExit(c, r) || cellNoise(c, r, 9) > 0.045) continue;
      const nearOpen = open(c, r + 1) || open(c, r + 2) || open(c - 1, r + 1) || open(c + 1, r + 1);
      if (!nearOpen) continue;
      const eyes = scene.add
        .image((c + 0.5) * CELL, (r + 0.35) * CELL, 'eyes')
        .setTint(theme.eyes[Math.floor(cellNoise(c, r, 10) * theme.eyes.length)])
        .setDepth((r + 3) * CELL)
        .setAlpha(0);
      scene.tweens.add({
        targets: eyes,
        alpha: 0.9,
        duration: 1400,
        hold: 2200,
        yoyo: true,
        repeat: -1,
        repeatDelay: 2500 + cellNoise(c, r, 11) * 5000,
        delay: cellNoise(c, r, 12) * 6000,
        ease: 'Sine.easeInOut',
      });
    }
  }

  // Plants or crystals on open ground (never where something important sits).
  const spots = importantSpots(layout);
  const nearSomething = (p: Pt) => spots.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < 1.3);
  const decorKeys = theme.decorations.map((d) => d.keys(scene));
  for (let r = 1; r < layout.rows - 1; r++) {
    for (let c = 1; c < layout.cols - 1; c++) {
      if (!open(c, r) || layout.arena[at(c, r)]) continue;
      if (layout.gate.some((b) => b.c === c && Math.abs(b.r - r) <= 1)) continue;
      const centre = { x: c + 0.5, y: r + 0.5 };
      if (nearSomething(centre)) continue;
      if (distToTrails(level.trails, centre) < 0.9) continue;
      const atEdge = !open(c - 1, r) || !open(c + 1, r) || !open(c, r - 1);
      const n = cellNoise(c, r, 20);
      let total = 0;
      let pick = -1;
      for (let i = 0; i < theme.decorations.length; i++) {
        total += atEdge ? theme.decorations[i].edge : theme.decorations[i].open;
        if (n < total) {
          pick = i;
          break;
        }
      }
      if (pick < 0) continue;
      const deco = theme.decorations[pick];
      const keys = decorKeys[pick];
      const key = keys[Math.floor(cellNoise(c, r, 23) * keys.length)];
      const x = (c + 0.2 + cellNoise(c, r, 21) * 0.6) * CELL;
      const y = (r + 0.4 + cellNoise(c, r, 22) * 0.5) * CELL;
      const img = scene.add.image(x, y, key).setOrigin(0.5, 0.95).setDepth(y - 8).setFlipX(cellNoise(c, r, 24) > 0.5);
      if (key.startsWith('ovr_')) fitArt(img, deco.height);
      if (deco.glow) {
        scene.add
          .image(x, y - 16, 'glow')
          .setBlendMode(Phaser.BlendModes.ADD)
          .setTint(deco.glow)
          .setScale(0.75)
          .setAlpha(0.16)
          .setDepth(-200);
      }
    }
  }

  // Camps: campfire, and maybe a forge and a tent.
  const camps: CampSpot[] = [];
  for (const camp of level.camps) {
    const fire = px(camp.campfire);
    addCampfire(scene, props, fire);
    const forge = camp.forge ? px(camp.forge) : null;
    if (forge) addForge(scene, props, forge);
    if (camp.tent) {
      const tent = px(camp.tent);
      scene.add.image(tent.x, tent.y + 30, 'tent').setOrigin(0.5, 0.97).setDepth(tent.y + 30);
      addBlock(scene, props, tent.x, tent.y + 6, 120, 40);
    }
    camps.push({ campfire: fire, forge });
  }

  // The thorn or crystal wall.
  const crystal = level.gate.look === 'crystal';
  const gateSprites: Phaser.GameObjects.Image[] = [];
  for (const b of layout.gate) {
    const x = (b.c + 0.5) * CELL;
    const y = (b.r + 0.5) * CELL;
    addBlock(scene, gateBodies, x, y, CELL, CELL);
    const glow = scene.add
      .image(x, y, 'glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(crystal ? 0x7df9ff : 0xff5fb8)
      .setScale(1.3)
      .setAlpha(0.22)
      .setDepth(y + 29);
    gateSprites.push(glow);
    for (const off of [-18, 18]) {
      const img = scene.add
        .image(x + off, y + 34, crystal ? 'crystal_wall' : 'bramble')
        .setOrigin(0.5, 0.95)
        .setScale(crystal ? 1.05 : 1.2)
        .setDepth(y + 34)
        .setFlipX(off > 0);
      gateSprites.push(img);
    }
  }

  // The exit gate.
  const exit = px(level.exit);
  const exitSprite = scene.add.image(exit.x, exit.y + 8, 'exit_closed').setOrigin(0.5, 1).setDepth(exit.y + 8);
  const exitGlow = scene.add
    .image(exit.x, exit.y - 40, 'glow')
    .setBlendMode(Phaser.BlendModes.ADD)
    .setTint(0xfff3a0)
    .setScale(4)
    .setAlpha(0)
    .setDepth(exit.y + 9);
  const exitBody = scene.add.zone(exit.x, exit.y - CELL / 2, CELL * 2, CELL);
  scene.physics.add.existing(exitBody, true);

  return {
    walls,
    props,
    gateBodies,
    gateSprites,
    exitBody,
    exitSprite,
    exitGlow,
    fadingTrees,
    camps,
  };
}
