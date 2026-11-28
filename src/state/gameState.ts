/**
 * Game progression state. Pure data and functions - no Phaser - so it is easy to test.
 */
import { DIFFICULTY, WEAPONS, type Difficulty, type WeaponSettings } from '../config';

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
  maxHealth: number;
  health: number;
  /** Shards the knight is carrying (spent at the forge). */
  shards: number;
  /** Every shard ever picked up, for the victory screen. */
  shardsCollected: number;
  /** Index into WEAPONS. */
  weaponTier: number;
  metFireball: boolean;
  bramblesCleared: boolean;
  bossMet: boolean;
  bossDefeated: boolean;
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
): GameState {
  const hearts = DIFFICULTY[difficulty].hearts;
  return {
    name: sanitizeName(rawName),
    look: { ...look },
    difficulty,
    maxHealth: hearts,
    health: hearts,
    shards: 0,
    shardsCollected: 0,
    weaponTier: 0,
    metFireball: false,
    bramblesCleared: false,
    bossMet: false,
    bossDefeated: false,
    retries: 0,
  };
}

export function currentWeapon(state: GameState): WeaponSettings {
  return WEAPONS[state.weaponTier];
}

/** The next thing the forge can make, or null when the best sword is already crafted. */
export function nextRecipe(state: GameState): WeaponSettings | null {
  return WEAPONS[state.weaponTier + 1] ?? null;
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
  state.weaponTier += 1;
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

export type ObjectiveId = 'meet' | 'collect' | 'forge' | 'thorns' | 'boss' | 'exit';

export function objectiveId(state: GameState): ObjectiveId {
  if (!state.metFireball) return 'meet';
  if (state.weaponTier === 0) return canCraft(state) ? 'forge' : 'collect';
  if (!state.bramblesCleared) return 'thorns';
  if (!state.bossDefeated) return 'boss';
  return 'exit';
}

/** The short goal shown at the top of the screen. */
export function objectiveText(state: GameState): string {
  switch (objectiveId(state)) {
    case 'meet':
      return 'Walk over to the little red dragon by the campfire.';
    case 'collect':
      return `Explore the forest and collect dream shards (${state.shards}/${WEAPONS[1].cost}).`;
    case 'forge':
      return "Go back to the forge at camp and craft a Knight's Sword!";
    case 'thorns': {
      const next = nextRecipe(state);
      const tip = next
        ? canCraft(state)
          ? ' The forge can make a Fire Sword now!'
          : ` (Fire Sword: ${state.shards}/${next.cost} shards.)`
        : '';
      return `Cut through the thorn wall beyond the far clearing.${tip}`;
    }
    case 'boss':
      return 'Defeat the three-headed dog!';
    case 'exit':
      return 'Walk through the glowing gate!';
  }
}
