/**
 * Game progression state. Pure data and functions - no Phaser - so it is easy to test.
 */
import { DIFFICULTY, WEAPONS, type Difficulty, type WeaponSettings } from '../config';
import { LEVELS, levelAt } from '../levels';
import type { LevelDef } from '../levels/types';

export type HelmetStyle = 'plume' | 'ponytail' | 'braids';

export interface KnightLook {
  /** Index into ARMOR_COLORS. */
  armor: number;
  style: HelmetStyle;
  /** Index into HAIR_COLORS (also colors the plume). */
  hair: number;
}

export const DEFAULT_NAME = 'Brave Knight';
export const MAX_NAME_LENGTH = 14;
export const DEFAULT_LOOK: KnightLook = { armor: 0, style: 'plume', hair: 4 };

export interface GameState {
  name: string;
  look: KnightLook;
  difficulty: Difficulty;
  /** Which level is being played (index into LEVELS). */
  level: number;
  maxHealth: number;
  health: number;
  /** Shards the knight is carrying (spent at the forge). */
  shards: number;
  /** Every shard ever picked up, for the victory screen. */
  shardsCollected: number;
  /** Index into WEAPONS. */
  weaponTier: number;
  metFireball: boolean;
  /** The thorn or crystal wall in front of the boss has been broken. */
  gateCleared: boolean;
  bossMet: boolean;
  bossDefeated: boolean;
  /** The camp (index into the level's camps) the knight wakes up at after a knock-out. */
  checkpoint: number;
  retries: number;
}

/** Turn whatever was typed into a safe, short display name. */
export function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return DEFAULT_NAME;
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const clipped = Array.from(cleaned).slice(0, MAX_NAME_LENGTH).join('').trim();
  return clipped.length > 0 ? clipped : DEFAULT_NAME;
}

export function createState(
  rawName: unknown,
  look: KnightLook = DEFAULT_LOOK,
  difficulty: Difficulty = 'easy',
  level = 0,
): GameState {
  const hearts = DIFFICULTY[difficulty].hearts;
  const state: GameState = {
    name: sanitizeName(rawName),
    look: { ...look },
    difficulty,
    level: 0,
    maxHealth: hearts,
    health: hearts,
    shards: 0,
    shardsCollected: 0,
    weaponTier: 0,
    metFireball: false,
    gateCleared: false,
    bossMet: false,
    bossDefeated: false,
    checkpoint: 0,
    retries: 0,
  };
  startLevel(state, level);
  return state;
}

export function currentLevel(state: GameState): LevelDef {
  return levelAt(state.level);
}

/**
 * Get ready to play a level: full health, the level's own goals, and at least the
 * level's starting sword. Swords are kept; leftover shards stay behind (each level's
 * forge has its own prices).
 */
export function startLevel(state: GameState, index: number): void {
  const level = levelAt(index);
  state.level = LEVELS.indexOf(level);
  state.health = state.maxHealth;
  state.shards = 0;
  state.weaponTier = Math.max(state.weaponTier, level.startTier);
  state.metFireball = state.metFireball || level.fireballJoined;
  state.gateCleared = false;
  state.bossMet = false;
  state.bossDefeated = false;
  state.checkpoint = 0;
}

export function isLastLevel(state: GameState): boolean {
  return state.level >= LEVELS.length - 1;
}

export function currentWeapon(state: GameState): WeaponSettings {
  return WEAPONS[state.weaponTier];
}

export interface ForgeOffer {
  tier: number;
  cost: number;
  weapon: WeaponSettings;
}

/** The next thing this level's forge can make, or null when there is nothing better to make here. */
export function nextRecipe(state: GameState): ForgeOffer | null {
  const recipe = currentLevel(state).forge.find(
    (r) => r.tier > state.weaponTier && (r.fromTier === undefined || r.fromTier === state.weaponTier),
  );
  return recipe ? { tier: recipe.tier, cost: recipe.cost, weapon: WEAPONS[recipe.tier] } : null;
}

export function shardsMissing(state: GameState): number {
  const next = nextRecipe(state);
  return next ? Math.max(0, next.cost - state.shards) : 0;
}

export function canCraft(state: GameState): boolean {
  const next = nextRecipe(state);
  return next !== null && state.shards >= next.cost;
}

/** Spend shards on the next weapon. Returns false (and changes nothing) if it is not allowed. */
export function craft(state: GameState): boolean {
  const next = nextRecipe(state);
  if (!next || state.shards < next.cost) return false;
  state.shards -= next.cost;
  state.weaponTier = next.tier;
  return true;
}

export function addShards(state: GameState, amount: number): void {
  const n = Math.max(0, Math.floor(amount));
  state.shards += n;
  state.shardsCollected += n;
}

/** Returns true if this hit knocked the knight out. */
export function takeDamage(state: GameState, amount: number): boolean {
  if (state.health <= 0) return false;
  state.health = Math.max(0, state.health - Math.max(0, amount));
  return state.health === 0;
}

/** Returns true if a heart was actually restored. */
export function heal(state: GameState, amount = 1): boolean {
  if (state.health >= state.maxHealth) return false;
  state.health = Math.min(state.maxHealth, state.health + amount);
  return true;
}

/** After a knock-out: full health back, everything earned is kept. */
export function recoverForRetry(state: GameState): void {
  state.health = state.maxHealth;
  state.retries += 1;
}

export type ObjectiveId = 'meet' | 'collect' | 'forge' | 'gate' | 'boss' | 'exit';

export function objectiveId(state: GameState): ObjectiveId {
  if (!state.metFireball) return 'meet';
  if (state.weaponTier < currentLevel(state).gate.needsTier) return canCraft(state) ? 'forge' : 'collect';
  if (!state.gateCleared) return 'gate';
  if (!state.bossDefeated) return 'boss';
  return 'exit';
}

/** The short goal shown at the top of the screen. */
export function objectiveText(state: GameState): string {
  const level = currentLevel(state);
  const next = nextRecipe(state);
  switch (objectiveId(state)) {
    case 'meet':
      return 'Walk over to the little red dragon by the campfire.';
    case 'collect':
      return level.collectText.split('{have}').join(String(state.shards)).split('{need}').join(String(next?.cost ?? 0));
    case 'forge':
      return `Go back to a forge and craft the ${next?.weapon.name ?? 'next sword'}!`;
    case 'gate': {
      const tip = next
        ? canCraft(state)
          ? ` The forge can make a ${next.weapon.name} now!`
          : ` (${next.weapon.name}: ${state.shards}/${next.cost} shards.)`
        : '';
      return `${level.gateText}${tip}`;
    }
    case 'boss':
      return level.bossText;
    case 'exit':
      return 'Walk through the glowing gate!';
  }
}
