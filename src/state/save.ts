/**
 * Saving progress in the browser. The game saves at the start of each level, so
 * "Continue" on the start screen goes back to the beginning of the level you reached.
 *
 * Anything read back is checked carefully, because saved data can be old, edited by
 * hand, or broken.
 */
import { WEAPONS } from '../config';
import { LEVELS } from '../levels';
import type { GameState } from './gameState';

const SAVE_KEY = 'nightmare.save';
const VERSION = 1;

export interface SaveData {
  /** The level to continue from (index into LEVELS). */
  level: number;
  /** The furthest level ever reached - every level up to this one can be picked on the start screen. */
  reached: number;
  /** The sword the knight had when that level started. */
  weaponTier: number;
  shardsCollected: number;
  retries: number;
}

function wholeNumber(value: unknown, min: number, max: number): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : null;
}

/** Turn whatever was stored into safe save data, or null if it cannot be used. */
export function parseSave(raw: unknown): SaveData | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (r.v !== VERSION) return null;
  const last = LEVELS.length - 1;
  const level = wholeNumber(r.level, 0, last);
  if (level === null) return null;
  const reached = Math.max(level, wholeNumber(r.reached, 0, last) ?? level);
  return {
    level,
    reached,
    weaponTier: wholeNumber(r.weaponTier, 0, WEAPONS.length - 1) ?? 0,
    shardsCollected: wholeNumber(r.shardsCollected, 0, 1_000_000) ?? 0,
    retries: wholeNumber(r.retries, 0, 1_000_000) ?? 0,
  };
}

export function readSave(): SaveData | null {
  try {
    return parseSave(JSON.parse(window.localStorage.getItem(SAVE_KEY) ?? 'null'));
  } catch {
    return null;
  }
}

/** What to store for this game state (keeping the furthest level ever reached). */
export function saveFor(state: GameState, previous: SaveData | null): SaveData {
  return {
    level: state.level,
    reached: Math.max(state.level, previous?.reached ?? 0),
    weaponTier: state.weaponTier,
    shardsCollected: state.shardsCollected,
    retries: state.retries,
  };
}

export function writeSave(state: GameState): void {
  try {
    const data = saveFor(state, readSave());
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({ v: VERSION, ...data }));
  } catch {
    // Storage may be unavailable (private windows); the game still works, it just cannot continue later.
  }
}
