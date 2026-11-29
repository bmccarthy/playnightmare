/**
 * Turns a level file into a grid of open and solid squares. Pure data and maths -
 * no Phaser - so it can be tested.
 *
 * The map starts as solid wall; clearings and trails are carved out of it.
 */
import { CAMP, CELL, SHARDS } from '../config';
import type { CellRef, Clearing, EnemyKind, LevelDef, Pt } from '../levels/types';

export type { CellRef, Pt } from '../levels/types';

const TRAIL_HALF_WIDTH = 1.25;

/** Every monster in a level, with its kind. */
export function monsterList(level: LevelDef): { kind: EnemyKind; at: Pt }[] {
  const out: { kind: EnemyKind; at: Pt }[] = [];
  for (const [kind, spots] of Object.entries(level.monsters) as [EnemyKind, Pt[]][]) {
    for (const at of spots) out.push({ kind, at });
  }
  return out;
}

/** Shards that are guaranteed even if the player never fights anything. */
export function guaranteedShardsWithoutFighting(level: LevelDef): number {
  return level.shards.length + level.chests.length * SHARDS.perChest;
}

export function totalShardsAvailable(level: LevelDef): number {
  return guaranteedShardsWithoutFighting(level) + monsterList(level).length * SHARDS.perEnemy;
}

/**
 * The most shards anyone could need to craft every sword this level offers,
 * starting from the weakest sword allowed here.
 */
export function mostShardsNeeded(level: LevelDef): number {
  const best = (tier: number): number => {
    let most = 0;
    for (const r of level.forge) {
      if (r.tier > tier && (r.fromTier === undefined || r.fromTier === tier)) most = Math.max(most, r.cost + best(r.tier));
    }
    return most;
  };
  return best(level.startTier);
}

/** The fewest shards needed to get a sword good enough for the gate, from the weakest starting sword. */
export function shardsNeededForGate(level: LevelDef, fromTier = level.startTier): number {
  if (fromTier >= level.gate.needsTier) return 0;
  let fewest = Infinity;
  for (const r of level.forge) {
    if (r.tier > fromTier && (r.fromTier === undefined || r.fromTier === fromTier)) {
      fewest = Math.min(fewest, r.cost + shardsNeededForGate(level, r.tier));
    }
  }
  return fewest;
}

export interface Layout {
  level: LevelDef;
  cols: number;
  rows: number;
  /** Map size in pixels. */
  width: number;
  height: number;
  /** 1 = open ground (the gate squares count as ground; they are blocked separately). */
  walkable: Uint8Array;
  /** 1 = part of the boss clearing. */
  arena: Uint8Array;
  gate: CellRef[];
  exit: CellRef[];
}

/** A steady pseudo-random number (0..1) for a map square, so the map looks the same every time. */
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

export function distToTrails(trails: Pt[][], p: Pt): number {
  let best = Infinity;
  for (const trail of trails) {
    for (let i = 0; i < trail.length - 1; i++) {
      best = Math.min(best, distToSegment(p, trail[i], trail[i + 1]));
    }
  }
  return best;
}

/** Is this point (in squares) inside the boss clearing? `shrink` below 1 tests a smaller area. */
export function inArena(arena: Clearing, p: Pt, shrink = 1): boolean {
  const dx = Math.abs((p.x - arena.x) / (arena.rx * shrink));
  const dy = Math.abs((p.y - arena.y) / (arena.ry * shrink));
  return dx ** 4 + dy ** 4 <= 1;
}

export function buildLayout(level: LevelDef): Layout {
  const cols = level.size.w;
  const rows = level.size.h;
  const at = (c: number, r: number) => r * cols + c;
  const walkable = new Uint8Array(cols * rows);
  const arena = new Uint8Array(cols * rows);
  const clearings = Object.values(level.clearings);

  for (let r = 1; r < rows - 1; r++) {
    for (let c = 1; c < cols - 1; c++) {
      const p = { x: c + 0.5, y: r + 0.5 };
      let open = false;
      if (inArena(level.arena, p)) {
        open = true;
        arena[at(c, r)] = 1;
      }
      if (!open) {
        // Wobble the edge of each clearing a little so it does not look like a perfect oval.
        const wobble = 0.93 + cellNoise(c, r) * 0.14;
        for (const e of clearings) {
          const dx = (p.x - e.x) / (e.rx * wobble);
          const dy = (p.y - e.y) / (e.ry * wobble);
          if (dx * dx + dy * dy <= 1) {
            open = true;
            break;
          }
        }
      }
      if (!open && distToTrails(level.trails, p) <= TRAIL_HALF_WIDTH) open = true;
      if (open) walkable[at(c, r)] = 1;
    }
  }

  for (const e of level.exitCells) walkable[at(e.c, e.r)] = 0;

  const gate: CellRef[] = [];
  for (let c = level.gate.cols[0]; c <= level.gate.cols[1]; c++) {
    if (walkable[at(c, level.gate.row)]) gate.push({ c, r: level.gate.row });
  }

  return {
    level,
    cols,
    rows,
    width: cols * CELL,
    height: rows * CELL,
    walkable,
    arena,
    gate,
    exit: level.exitCells.map((e) => ({ ...e })),
  };
}

export interface SolidOptions {
  gateOpen: boolean;
  exitOpen: boolean;
}

/** A grid of what currently blocks movement and shots (1 = solid). */
export function buildSolidGrid(layout: Layout, opts: SolidOptions): Uint8Array {
  const solid = new Uint8Array(layout.cols * layout.rows);
  for (let i = 0; i < solid.length; i++) solid[i] = layout.walkable[i] ? 0 : 1;
  if (!opts.gateOpen) for (const b of layout.gate) solid[b.r * layout.cols + b.c] = 1;
  if (opts.exitOpen) for (const e of layout.exit) solid[e.r * layout.cols + e.c] = 0;
  return solid;
}

/** Flood fill from a map square: which squares can be walked to? */
export function reachableFrom(layout: Layout, start: Pt, opts: SolidOptions): Uint8Array {
  const solid = buildSolidGrid(layout, opts);
  const seen = new Uint8Array(solid.length);
  const sc = Math.floor(start.x);
  const sr = Math.floor(start.y);
  const first = sr * layout.cols + sc;
  if (solid[first]) return seen;
  const stack: number[] = [first];
  seen[first] = 1;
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
      const ni = nr * layout.cols + nc;
      if (seen[ni] || solid[ni]) continue;
      seen[ni] = 1;
      stack.push(ni);
    }
  }
  return seen;
}

export function isReachable(layout: Layout, seen: Uint8Array, p: Pt): boolean {
  return seen[Math.floor(p.y) * layout.cols + Math.floor(p.x)] === 1;
}

/** Is any monster close enough to a campfire to be inside its safe circle? */
export function monstersInCamps(level: LevelDef): Pt[] {
  const safe = CAMP.safeRadius / CELL;
  return monsterList(level)
    .map((m) => m.at)
    .filter((p) => level.camps.some((camp) => Math.hypot(p.x - camp.campfire.x, p.y - camp.campfire.y) < safe + 0.5));
}

/** Map squares to pixels. */
export function px(p: Pt): Pt {
  return { x: p.x * CELL, y: p.y * CELL };
}
