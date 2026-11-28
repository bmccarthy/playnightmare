import { describe, expect, it } from 'vitest';
import { WEAPONS } from '../config';
import {
  PLACEMENTS,
  buildLayout,
  guaranteedShardsWithoutFighting,
  isReachable,
  reachableFrom,
  totalShardsAvailable,
  type Pt,
} from './layout';

const layout = buildLayout();
const start = PLACEMENTS.playerStart;

describe('map layout', () => {
  it('keeps a solid border of trees around the whole map', () => {
    for (let c = 0; c < layout.cols; c++) {
      expect(layout.walkable[c]).toBe(0);
      expect(layout.walkable[(layout.rows - 1) * layout.cols + c]).toBe(0);
    }
    for (let r = 0; r < layout.rows; r++) {
      expect(layout.walkable[r * layout.cols]).toBe(0);
      expect(layout.walkable[r * layout.cols + layout.cols - 1]).toBe(0);
    }
  });

  it('lets the knight reach every shard, chest, and monster before the thorns are cut', () => {
    const seen = reachableFrom(layout, start, { bramblesOpen: false, exitOpen: false });
    const mustReach: Pt[] = [
      PLACEMENTS.dragonStart,
      ...PLACEMENTS.shards,
      ...PLACEMENTS.chests,
      ...PLACEMENTS.gloomlings,
      ...PLACEMENTS.spitblooms,
    ];
    for (const p of mustReach) {
      expect(isReachable(seen, p), `(${p.x}, ${p.y}) should be reachable`).toBe(true);
    }
  });

  it('has room to stand next to the forge and campfire', () => {
    const seen = reachableFrom(layout, start, { bramblesOpen: false, exitOpen: false });
    for (const p of [PLACEMENTS.forge, PLACEMENTS.campfire]) {
      expect(isReachable(seen, { x: p.x, y: p.y + 1 })).toBe(true);
    }
  });

  it('blocks the boss clearing until the thorns are cut', () => {
    expect(layout.brambles.length).toBeGreaterThan(0);
    const closed = reachableFrom(layout, start, { bramblesOpen: false, exitOpen: false });
    expect(isReachable(closed, PLACEMENTS.boss)).toBe(false);
    expect(isReachable(closed, PLACEMENTS.bossDoor)).toBe(false);

    const open = reachableFrom(layout, start, { bramblesOpen: true, exitOpen: false });
    expect(isReachable(open, PLACEMENTS.boss)).toBe(true);
    expect(isReachable(open, PLACEMENTS.bossDoor)).toBe(true);
  });

  it('only opens the exit after the boss is beaten', () => {
    const exitSquare = { x: layout.exit[0].c + 0.5, y: layout.exit[0].r + 0.5 };
    const closed = reachableFrom(layout, start, { bramblesOpen: true, exitOpen: false });
    expect(isReachable(closed, exitSquare)).toBe(false);
    const open = reachableFrom(layout, start, { bramblesOpen: true, exitOpen: true });
    expect(isReachable(open, exitSquare)).toBe(true);
  });
});

describe('dream shard supply', () => {
  const bothSwords = WEAPONS[1].cost + WEAPONS[2].cost;

  it('can afford both swords from chests and loose shards alone', () => {
    expect(guaranteedShardsWithoutFighting()).toBeGreaterThanOrEqual(bothSwords);
  });

  it('can afford the first sword without opening any chest', () => {
    expect(PLACEMENTS.shards.length).toBeGreaterThanOrEqual(WEAPONS[1].cost);
  });

  it('has plenty to spare overall', () => {
    expect(totalShardsAvailable()).toBeGreaterThanOrEqual(bothSwords + 5);
  });
});
