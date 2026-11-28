/**
 * The map. Pure data and maths - no Phaser - so it can be tested.
 *
 * Positions are written in "map squares" (1 square = CELL pixels). The forest
 * starts as solid trees; clearings and trails are carved out of it.
 */
import { CELL, SHARDS } from '../config';

export const GRID_W = 52;
export const GRID_H = 36;
export const WORLD_WIDTH = GRID_W * CELL;
export const WORLD_HEIGHT = GRID_H * CELL;

export interface Pt {
  x: number;
  y: number;
}
export interface CellRef {
  c: number;
  r: number;
}
interface Clearing extends Pt {
  rx: number;
  ry: number;
}

/** Round-ish open areas. */
export const CLEARINGS: Record<string, Clearing> = {
  camp: { x: 8, y: 28, rx: 5.5, ry: 4.3 },
  glade: { x: 22, y: 27.5, rx: 5.5, ry: 4.3 },
  nookA: { x: 33.5, y: 31, rx: 3, ry: 2.4 },
  hollow: { x: 19, y: 14, rx: 6, ry: 4.3 },
  nookB: { x: 6, y: 12.5, rx: 3.2, ry: 2.6 },
  crossing: { x: 33, y: 18.5, rx: 5.5, ry: 4.2 },
  nookC: { x: 46, y: 22, rx: 3.2, ry: 2.6 },
};

/** The boss clearing is a big rounded rectangle. */
export const ARENA = { x: 40, y: 6.5, rx: 7, ry: 4.6 };

/** Trails connecting the clearings (also drawn as glowing paths). */
export const TRAILS: Pt[][] = [
  [{ x: 8, y: 28 }, { x: 15, y: 28.5 }, { x: 22, y: 27.5 }],
  [{ x: 22, y: 27.5 }, { x: 28, y: 30.5 }, { x: 33.5, y: 31 }],
  [{ x: 22, y: 27.5 }, { x: 23, y: 21 }, { x: 19, y: 14 }],
  [{ x: 19, y: 14 }, { x: 12, y: 12 }, { x: 6, y: 12.5 }],
  [{ x: 19, y: 14 }, { x: 26, y: 16 }, { x: 33, y: 18.5 }],
  [{ x: 33, y: 18.5 }, { x: 40, y: 21.5 }, { x: 46, y: 22 }],
  [{ x: 33, y: 18.5 }, { x: 39.5, y: 15.5 }, { x: 39.5, y: 10 }],
];
const TRAIL_HALF_WIDTH = 1.25;

/** The thorn wall sits on this row of the trail to the boss. */
const BRAMBLE_ROW = 12;
const BRAMBLE_COLS: [number, number] = [36, 43];

/** The exit gate squares at the top of the boss clearing. */
const EXIT_CELLS: CellRef[] = [
  { c: 39, r: 1 },
  { c: 40, r: 1 },
];

/** Where things are placed, in map squares. */
export const PLACEMENTS = {
  playerStart: { x: 8, y: 29.7 },
  campfire: { x: 8, y: 27.5 },
  forge: { x: 4.9, y: 26.5 },
  tent: { x: 11.2, y: 26 },
  dragonStart: { x: 9.7, y: 28 },
  bossDoor: { x: 39.5, y: 11.6 },
  boss: { x: 40, y: 5.4 },
  exit: { x: 40, y: 2 },
  bramble: { x: 39.5, y: 12.5 },
  shards: [
    { x: 12.6, y: 28.4 },
    { x: 17.8, y: 28.3 },
    { x: 20.5, y: 30.4 },
    { x: 23, y: 21.5 },
    { x: 12, y: 12.2 },
    { x: 26, y: 16 },
    { x: 40, y: 21.4 },
  ] as Pt[],
  chests: [
    { x: 34.6, y: 31 },
    { x: 4.7, y: 12.4 },
    { x: 47.4, y: 22 },
  ] as Pt[],
  gloomlings: [
    { x: 20, y: 26.4 },
    { x: 25.2, y: 26 },
    { x: 24.6, y: 29.6 },
    { x: 31.8, y: 30.7 },
    { x: 22.6, y: 15.6 },
    { x: 16, y: 16 },
    { x: 31, y: 17 },
    { x: 35, y: 20.6 },
    { x: 32.6, y: 21.2 },
    { x: 44.6, y: 21.3 },
    { x: 45, y: 23.3 },
  ] as Pt[],
  spitblooms: [
    { x: 19, y: 11.2 },
    { x: 14.8, y: 13.2 },
    { x: 7.4, y: 10.9 },
    { x: 36.6, y: 17.4 },
    { x: 29.6, y: 20.4 },
  ] as Pt[],
};

/** Shards that are guaranteed even if the player never fights anything. */
export function guaranteedShardsWithoutFighting(): number {
  return PLACEMENTS.shards.length + PLACEMENTS.chests.length * SHARDS.perChest;
}

export function totalShardsAvailable(): number {
  const enemies = PLACEMENTS.gloomlings.length + PLACEMENTS.spitblooms.length;
  return guaranteedShardsWithoutFighting() + enemies * SHARDS.perEnemy;
}

export interface Layout {
  cols: number;
  rows: number;
  /** 1 = open ground (the thorn squares count as ground; they are blocked separately). */
  walkable: Uint8Array;
  /** 1 = part of the boss clearing. */
  arena: Uint8Array;
  brambles: CellRef[];
  exit: CellRef[];
}

/** A steady pseudo-random number (0..1) for a map square, so the forest is the same every time. */
export function cellNoise(c: number, r: number, salt = 0): number {
  let h = (c * 374761393 + r * 668265263 + salt * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function distToSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export function distToTrails(p: Pt): number {
  let best = Infinity;
  for (const trail of TRAILS) {
    for (let i = 0; i < trail.length - 1; i++) {
      best = Math.min(best, distToSegment(p, trail[i], trail[i + 1]));
    }
  }
  return best;
}

function inArena(p: Pt): boolean {
  const dx = Math.abs((p.x - ARENA.x) / ARENA.rx);
  const dy = Math.abs((p.y - ARENA.y) / ARENA.ry);
  return dx ** 4 + dy ** 4 <= 1;
}

export function idx(c: number, r: number): number {
  return r * GRID_W + c;
}

export function buildLayout(): Layout {
  const walkable = new Uint8Array(GRID_W * GRID_H);
  const arena = new Uint8Array(GRID_W * GRID_H);

  for (let r = 1; r < GRID_H - 1; r++) {
    for (let c = 1; c < GRID_W - 1; c++) {
      const p = { x: c + 0.5, y: r + 0.5 };
      let open = false;
      if (inArena(p)) {
        open = true;
        arena[idx(c, r)] = 1;
      }
      if (!open) {
        // Wobble the edge of each clearing a little so it does not look like a perfect oval.
        const wobble = 0.93 + cellNoise(c, r) * 0.14;
        for (const e of Object.values(CLEARINGS)) {
          const dx = (p.x - e.x) / (e.rx * wobble);
          const dy = (p.y - e.y) / (e.ry * wobble);
          if (dx * dx + dy * dy <= 1) {
            open = true;
            break;
          }
        }
      }
      if (!open && distToTrails(p) <= TRAIL_HALF_WIDTH) open = true;
      if (open) walkable[idx(c, r)] = 1;
    }
  }

  for (const e of EXIT_CELLS) walkable[idx(e.c, e.r)] = 0;

  const brambles: CellRef[] = [];
  for (let c = BRAMBLE_COLS[0]; c <= BRAMBLE_COLS[1]; c++) {
    if (walkable[idx(c, BRAMBLE_ROW)]) brambles.push({ c, r: BRAMBLE_ROW });
  }

  return { cols: GRID_W, rows: GRID_H, walkable, arena, brambles, exit: EXIT_CELLS.map((e) => ({ ...e })) };
}

export interface SolidOptions {
  bramblesOpen: boolean;
  exitOpen: boolean;
}

/** A grid of what currently blocks movement and shots (1 = solid). */
export function buildSolidGrid(layout: Layout, opts: SolidOptions): Uint8Array {
  const solid = new Uint8Array(layout.cols * layout.rows);
  for (let i = 0; i < solid.length; i++) solid[i] = layout.walkable[i] ? 0 : 1;
  if (!opts.bramblesOpen) for (const b of layout.brambles) solid[idx(b.c, b.r)] = 1;
  if (opts.exitOpen) for (const e of layout.exit) solid[idx(e.c, e.r)] = 0;
  return solid;
}

/** Flood fill from a map square: which squares can be walked to? */
export function reachableFrom(layout: Layout, start: Pt, opts: SolidOptions): Uint8Array {
  const solid = buildSolidGrid(layout, opts);
  const seen = new Uint8Array(solid.length);
  const sc = Math.floor(start.x);
  const sr = Math.floor(start.y);
  if (solid[idx(sc, sr)]) return seen;
  const stack: number[] = [idx(sc, sr)];
  seen[idx(sc, sr)] = 1;
  while (stack.length > 0) {
    const i = stack.pop()!;
    const c = i % layout.cols;
    const r = Math.floor(i / layout.cols);
    const neighbours: [number, number][] = [
      [c + 1, r],
      [c - 1, r],
      [c, r + 1],
      [c, r - 1],
    ];
    for (const [nc, nr] of neighbours) {
      if (nc < 0 || nr < 0 || nc >= layout.cols || nr >= layout.rows) continue;
      const ni = idx(nc, nr);
      if (seen[ni] || solid[ni]) continue;
      seen[ni] = 1;
      stack.push(ni);
    }
  }
  return seen;
}

export function isReachable(seen: Uint8Array, p: Pt): boolean {
  return seen[idx(Math.floor(p.x), Math.floor(p.y))] === 1;
}

/** Map squares to pixels. */
export function px(p: Pt): Pt {
  return { x: p.x * CELL, y: p.y * CELL };
}
