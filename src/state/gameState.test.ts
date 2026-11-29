import { describe, expect, it } from 'vitest';
import { DIFFICULTY, WEAPONS } from '../config';
import { LEVELS } from '../levels';
import {
  DEFAULT_NAME,
  MAX_NAME_LENGTH,
  addShards,
  canCraft,
  craft,
  createState,
  currentWeapon,
  heal,
  nextRecipe,
  isLastLevel,
  objectiveId,
  objectiveText,
  recoverForRetry,
  sanitizeName,
  shardsMissing,
  startLevel,
  takeDamage,
} from './gameState';

const FOREST_COSTS = LEVELS[0].forge.map((r) => r.cost);

describe('knight name', () => {
  it('falls back to a default for blank or missing names', () => {
    expect(sanitizeName('')).toBe(DEFAULT_NAME);
    expect(sanitizeName('    ')).toBe(DEFAULT_NAME);
    expect(sanitizeName(undefined)).toBe(DEFAULT_NAME);
    expect(sanitizeName(42)).toBe(DEFAULT_NAME);
  });

  it('trims, collapses spaces, and limits length', () => {
    expect(sanitizeName('  Lily   Rose  ')).toBe('Lily Rose');
    expect(sanitizeName('x'.repeat(50))).toHaveLength(MAX_NAME_LENGTH);
    expect(sanitizeName('line\nbreak\ttab')).toBe('line break tab');
  });

  it('keeps unusual characters as plain text', () => {
    expect(sanitizeName('<b>Zoë</b>')).toBe('<b>Zoë</b>');
  });
});

describe('crafting', () => {
  it('starts with the training sword and no shards', () => {
    const s = createState('Ada');
    expect(currentWeapon(s).key).toBe('training');
    expect(s.shards).toBe(0);
    expect(canCraft(s)).toBe(false);
    expect(craft(s)).toBe(false);
    expect(s.weaponTier).toBe(0);
  });

  it('crafts each sword once, spending exactly the cost', () => {
    const s = createState('Ada');
    addShards(s, FOREST_COSTS[0] - 1);
    expect(shardsMissing(s)).toBe(1);
    expect(craft(s)).toBe(false);

    addShards(s, 1);
    expect(canCraft(s)).toBe(true);
    expect(craft(s)).toBe(true);
    expect(currentWeapon(s).key).toBe('knight');
    expect(s.shards).toBe(0);

    // A second press with no shards must not buy anything.
    expect(craft(s)).toBe(false);
    expect(s.weaponTier).toBe(1);

    addShards(s, FOREST_COSTS[1] + 3);
    expect(craft(s)).toBe(true);
    expect(currentWeapon(s).key).toBe('fire');
    expect(s.shards).toBe(3);

    // Nothing left to craft, even with shards to spare.
    expect(nextRecipe(s)).toBeNull();
    expect(canCraft(s)).toBe(false);
    expect(craft(s)).toBe(false);
    expect(s.shards).toBe(3);
  });

  it('makes every sword stronger than the last', () => {
    for (let i = 1; i < WEAPONS.length; i++) {
      expect(WEAPONS[i].damage).toBeGreaterThan(WEAPONS[i - 1].damage);
      expect(WEAPONS[i].range).toBeGreaterThan(WEAPONS[i - 1].range);
    }
  });
});

describe('health and retry', () => {
  it('uses the hearts for the chosen difficulty', () => {
    expect(createState('A', undefined, 'easy').maxHealth).toBe(DIFFICULTY.easy.hearts);
    expect(createState('A', undefined, 'normal').maxHealth).toBe(DIFFICULTY.normal.hearts);
  });

  it('reports a knock-out once and never goes below zero', () => {
    const s = createState('Ada', undefined, 'normal');
    expect(takeDamage(s, s.maxHealth - 1)).toBe(false);
    expect(takeDamage(s, 5)).toBe(true);
    expect(s.health).toBe(0);
    expect(takeDamage(s, 1)).toBe(false);
  });

  it('heals up to the maximum only', () => {
    const s = createState('Ada');
    expect(heal(s)).toBe(false);
    takeDamage(s, 2);
    expect(heal(s)).toBe(true);
    expect(heal(s)).toBe(true);
    expect(heal(s)).toBe(false);
    expect(s.health).toBe(s.maxHealth);
  });

  it('keeps weapons and shards after a retry', () => {
    const s = createState('Ada');
    addShards(s, 9);
    craft(s);
    takeDamage(s, 99);
    recoverForRetry(s);
    expect(s.health).toBe(s.maxHealth);
    expect(s.weaponTier).toBe(1);
    expect(s.shards).toBe(4);
    expect(s.retries).toBe(1);
  });
});

describe('objectives', () => {
  it('walks through the whole adventure in order', () => {
    const s = createState('Ada');
    expect(objectiveId(s)).toBe('meet');
    s.metFireball = true;
    expect(objectiveId(s)).toBe('collect');
    expect(objectiveText(s)).toContain('0/5');
    addShards(s, 5);
    expect(objectiveId(s)).toBe('forge');
    craft(s);
    expect(objectiveId(s)).toBe('gate');
    s.gateCleared = true;
    expect(objectiveId(s)).toBe('boss');
    s.bossDefeated = true;
    expect(objectiveId(s)).toBe('exit');
  });

  it('mentions the optional fire sword once it is affordable', () => {
    const s = createState('Ada');
    s.metFireball = true;
    addShards(s, 5);
    craft(s);
    expect(objectiveText(s)).toContain('0/8');
    addShards(s, 8);
    expect(objectiveText(s)).toContain('Fire Sword now');
  });
});

describe('moving between levels', () => {
  it('keeps the sword, refills hearts and starts the new level fresh', () => {
    const s = createState('Ada', undefined, 'normal');
    s.metFireball = true;
    addShards(s, 20);
    craft(s);
    craft(s);
    expect(s.weaponTier).toBe(2);
    s.gateCleared = true;
    s.bossDefeated = true;
    takeDamage(s, 3);
    expect(isLastLevel(s)).toBe(LEVELS.length === 1);

    startLevel(s, 1);
    expect(s.level).toBe(Math.min(1, LEVELS.length - 1));
    expect(s.weaponTier).toBe(2);
    expect(s.health).toBe(s.maxHealth);
    expect(s.shards).toBe(0);
    expect(s.shardsCollected).toBe(20);
    expect(s.gateCleared).toBe(false);
    expect(s.bossDefeated).toBe(false);
    expect(s.checkpoint).toBe(0);
    expect(s.metFireball).toBe(true);
  });

  it("gives anyone starting at a later level that level's starting sword", () => {
    for (const [i, level] of LEVELS.entries()) {
      const s = createState('Ada', undefined, 'easy', i);
      expect(s.level).toBe(i);
      expect(s.weaponTier).toBe(level.startTier);
      expect(s.metFireball).toBe(level.fireballJoined);
    }
  });

  it('falls back to the first level for a level that does not exist', () => {
    expect(createState('Ada', undefined, 'easy', 99).level).toBe(0);
    expect(createState('Ada', undefined, 'easy', -1).level).toBe(0);
  });
});
