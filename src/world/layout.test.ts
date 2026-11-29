import { describe, expect, it } from 'vitest';
import { CAMP, CELL, WEAPONS } from '../config';
import { LEVELS } from '../levels';
import type { Pt } from '../levels/types';
import {
  buildLayout,
  guaranteedShardsWithoutFighting,
  inArena,
  isReachable,
  monsterList,
  monstersInCamps,
  mostShardsNeeded,
  reachableFrom,
  shardsNeededForGate,
  totalShardsAvailable,
} from './layout';

// Every level gets the same checks, so a new level is tested as soon as it is added to LEVELS.
for (const [index, level] of LEVELS.entries()) {
  const layout = buildLayout(level);
  const start = level.start.knight;
  const closed = { gateOpen: false, exitOpen: false };
  const name = `level ${index + 1} (${level.id})`;

  describe(`${name}: map`, () => {
    it('fits in one picture the game can paint (at most 64 x 64 squares)', () => {
      expect(level.size.w).toBeLessThanOrEqual(64);
      expect(level.size.h).toBeLessThanOrEqual(64);
    });

    it('keeps a solid border of wall around the whole map', () => {
      for (let c = 0; c < layout.cols; c++) {
        expect(layout.walkable[c]).toBe(0);
        expect(layout.walkable[(layout.rows - 1) * layout.cols + c]).toBe(0);
      }
      for (let r = 0; r < layout.rows; r++) {
        expect(layout.walkable[r * layout.cols]).toBe(0);
        expect(layout.walkable[r * layout.cols + layout.cols - 1]).toBe(0);
      }
    });

    it('lets the knight reach every shard, chest, camp and monster before the gate is broken', () => {
      const seen = reachableFrom(layout, start, closed);
      const mustReach: Pt[] = [
        level.start.fireball,
        ...level.shards,
        ...level.chests,
        ...monsterList(level).map((m) => m.at),
        ...level.camps.map((c) => ({ x: c.campfire.x, y: c.campfire.y + 1 })),
        ...level.camps.flatMap((c) => (c.forge ? [{ x: c.forge.x, y: c.forge.y + 1 }] : [])),
      ];
      for (const p of mustReach) {
        expect(isReachable(layout, seen, p), `(${p.x}, ${p.y}) should be reachable`).toBe(true);
      }
    });

    it('has a forge in the first camp', () => {
      expect(level.camps.length).toBeGreaterThan(0);
      expect(level.camps[0].forge).toBeDefined();
    });

    it('keeps monsters out of the camps (where monsters cannot go)', () => {
      expect(monstersInCamps(level)).toEqual([]);
    });

    it('blocks the boss clearing until the gate is broken', () => {
      expect(layout.gate.length).toBeGreaterThan(0);
      const seenClosed = reachableFrom(layout, start, closed);
      expect(isReachable(layout, seenClosed, level.bossAt)).toBe(false);
      expect(isReachable(layout, seenClosed, level.bossDoor)).toBe(false);

      const open = reachableFrom(layout, start, { gateOpen: true, exitOpen: false });
      expect(isReachable(layout, open, level.bossAt)).toBe(true);
      expect(isReachable(layout, open, level.bossDoor)).toBe(true);
    });

    it('puts the boss inside the boss clearing, and its door just outside', () => {
      expect(inArena(level.arena, level.bossAt)).toBe(true);
      const bottom = level.arena.y + level.arena.ry;
      expect(level.bossDoor.y).toBeGreaterThan(bottom - 0.2);
      expect(level.bossDoor.y).toBeLessThan(bottom + 1);
    });

    it('only opens the exit after the boss is beaten', () => {
      const exitSquare = { x: layout.exit[0].c + 0.5, y: layout.exit[0].r + 0.5 };
      const shut = reachableFrom(layout, start, { gateOpen: true, exitOpen: false });
      expect(isReachable(layout, shut, exitSquare)).toBe(false);
      const open = reachableFrom(layout, start, { gateOpen: true, exitOpen: true });
      expect(isReachable(layout, open, exitSquare)).toBe(true);
    });

    it('keeps the camp safe zones away from the boss clearing', () => {
      for (const camp of level.camps) {
        const d = Math.hypot(camp.campfire.x - level.bossDoor.x, camp.campfire.y - level.bossDoor.y) * CELL;
        expect(d).toBeGreaterThan(CAMP.safeRadius + CELL * 2);
      }
    });
  });

  describe(`${name}: swords and dream shards`, () => {
    it('only lists real swords in its forge', () => {
      for (const r of level.forge) {
        expect(WEAPONS[r.tier]).toBeDefined();
        expect(r.cost).toBeGreaterThan(0);
      }
    });

    it('can always make a sword good enough for the gate', () => {
      for (let tier = level.startTier; tier < level.gate.needsTier; tier++) {
        expect(shardsNeededForGate(level, tier), `from sword ${tier}`).toBeLessThan(Infinity);
      }
    });

    it('can afford every sword from chests and loose shards alone', () => {
      expect(guaranteedShardsWithoutFighting(level)).toBeGreaterThanOrEqual(mostShardsNeeded(level));
    });

    it('can afford the first sword without opening any chest', () => {
      expect(level.shards.length).toBeGreaterThanOrEqual(Math.min(...level.forge.map((r) => r.cost)));
    });

    it('has plenty to spare overall', () => {
      expect(totalShardsAvailable(level)).toBeGreaterThanOrEqual(mostShardsNeeded(level) + 5);
    });
  });
}

describe('the levels together', () => {
  it('uses a different id for every level', () => {
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
  });

  it('lets each level start with a sword the one before it could finish with', () => {
    for (let i = 1; i < LEVELS.length; i++) {
      expect(LEVELS[i].startTier).toBeLessThanOrEqual(LEVELS[i - 1].gate.needsTier);
    }
  });
});
