import { describe, expect, it } from 'vitest';
import { WEAPONS } from '../config';
import { LEVELS } from '../levels';
import { createState } from './gameState';
import { parseSave, saveFor } from './save';

describe('reading a save', () => {
  it('accepts a good save', () => {
    expect(parseSave({ v: 1, level: 1, reached: 1, weaponTier: 2, shardsCollected: 30, retries: 2 })).toEqual({
      level: 1,
      reached: 1,
      weaponTier: 2,
      shardsCollected: 30,
      retries: 2,
    });
  });

  it('ignores anything that is not a save', () => {
    for (const raw of [null, undefined, 'hello', 42, [], {}, { v: 2, level: 0 }, { v: 1 }]) {
      expect(parseSave(raw)).toBeNull();
    }
  });

  it('refuses levels that do not exist', () => {
    expect(parseSave({ v: 1, level: LEVELS.length })).toBeNull();
    expect(parseSave({ v: 1, level: -1 })).toBeNull();
    expect(parseSave({ v: 1, level: 0.5 })).toBeNull();
    expect(parseSave({ v: 1, level: '1' })).toBeNull();
  });

  it('repairs odd values instead of trusting them', () => {
    const save = parseSave({ v: 1, level: 1, reached: 0, weaponTier: 99, shardsCollected: -5, retries: 'lots' });
    expect(save).not.toBeNull();
    expect(save!.reached).toBe(1);
    expect(save!.weaponTier).toBe(0);
    expect(save!.shardsCollected).toBe(0);
    expect(save!.retries).toBe(0);
  });

  it('never gives a sword that does not exist', () => {
    const save = parseSave({ v: 1, level: 0, weaponTier: WEAPONS.length });
    expect(save!.weaponTier).toBe(0);
  });
});

describe('writing a save', () => {
  it('remembers the furthest level ever reached', () => {
    const state = createState('Ada', undefined, 'easy', 0);
    const before = { level: 1, reached: 1, weaponTier: 1, shardsCollected: 10, retries: 0 };
    expect(saveFor(state, before)).toMatchObject({ level: 0, reached: 1 });
    expect(saveFor(createState('Ada', undefined, 'easy', 1), null)).toMatchObject({ level: 1, reached: 1, weaponTier: 1 });
  });
});
