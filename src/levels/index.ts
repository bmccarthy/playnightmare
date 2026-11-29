/**
 * Every level, in the order they are played. To add a level, make a new file like
 * level1.ts and add it to this list.
 */
import { LEVEL_1 } from './level1';
import { LEVEL_2 } from './level2';
import type { LevelDef } from './types';

export const LEVELS: LevelDef[] = [LEVEL_1, LEVEL_2];

/** The level at this position in the list (falls back to the first level). */
export function levelAt(index: number): LevelDef {
  return LEVELS[index] ?? LEVELS[0];
}

export type { LevelDef } from './types';
