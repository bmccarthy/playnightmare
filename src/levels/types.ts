/**
 * The shape of a level file. A level is plain data - no code - so it is easy to read,
 * copy and change. Positions are in "map squares" (1 square = 64 pixels), with
 * x going right and y going down from the top-left corner of the map.
 *
 * Run `npm test` after editing a level: it checks that everything can be reached,
 * that there are enough dream shards, and that no monster sits inside a camp.
 */
import type { SongId } from '../audio/songs';
import type { DialogueLine } from '../content/dialogue';

export interface Pt {
  x: number;
  y: number;
}

export interface CellRef {
  c: number;
  r: number;
}

/** A round-ish open area carved out of the walls. */
export interface Clearing extends Pt {
  /** Half the width, in squares. */
  rx: number;
  /** Half the height, in squares. */
  ry: number;
}

/** The kinds of monster a level can place. */
export type EnemyKind = 'gloomling' | 'spitbloom' | 'shellback' | 'swooper';

/** The bosses a level can use. */
export type BossKind = 'dog' | 'claws';

/** The look of a level: ground, walls and scenery. */
export type ThemeId = 'forest' | 'caverns';

/** A camp: the campfire heals, keeps monsters away, and is where the knight wakes up after a knock-out. */
export interface Camp {
  campfire: Pt;
  /** Optional forge for crafting swords. */
  forge?: Pt;
  /** Optional tent, just for looks. */
  tent?: Pt;
}

/** One thing the forge in this level can make. */
export interface Recipe {
  /** Index into WEAPONS in src/config.ts. */
  tier: number;
  /** Dream shards it costs. */
  cost: number;
  /** Only offered while holding this sword (leave out to offer it to anyone with a weaker sword). */
  fromTier?: number;
}

/** The wall that blocks the way to the boss until a good enough sword cuts it. */
export interface Gate {
  /** 'thorns' (pink brambles) or 'crystal' (a wall of crystals). */
  look: 'thorns' | 'crystal';
  /** The row of squares it sits on, and the first and last column it may fill. */
  row: number;
  cols: [number, number];
  /** Where Fireball's arrow points and where the sparkles appear. */
  at: Pt;
  /** The sword (index into WEAPONS) needed to break it. */
  needsTier: number;
}

export interface LevelStory {
  /** Shown when the level starts. */
  intro: DialogueLine[];
  /** Shown when the knight first walks up to Fireball (only if Fireball does not start with you). */
  meetFireball?: DialogueLine[];
  bossIntro: DialogueLine[];
  bossDefeated: DialogueLine[];
}

/** Fireball's short speech bubbles about this level's gate. */
export interface GateBarks {
  /** Swinging at it, or walking up to it, with a sword that is not good enough. */
  tooTough: string;
  /** Walking up to it with the right sword. */
  near: string;
  /** Just broke it. */
  broken: string;
}

export interface LevelDef {
  /** Short name used in code and saves. */
  id: string;
  /** Shown on the "deeper" screen and the level picker. */
  name: string;
  theme: ThemeId;
  /** Map size in squares. The outer ring of squares is always wall. */
  size: { w: number; h: number };

  /** Open areas. The names are only for you. */
  clearings: Record<string, Clearing>;
  /** Paths between clearings, each a list of points. They are also drawn as glowing trails. */
  trails: Pt[][];
  /** The boss clearing: a big rounded rectangle at the top of the map. */
  arena: Clearing;
  /** The exit squares in the top wall of the boss clearing. */
  exitCells: CellRef[];

  /** Where the knight and Fireball start. */
  start: { knight: Pt; fireball: Pt };
  /** True if Fireball is already your friend when the level starts. */
  fireballJoined: boolean;
  /** The weakest sword the knight can have here (someone starting at this level gets it). */
  startTier: number;
  /** The first camp is where the level starts. */
  camps: Camp[];
  /** What the forges in this level can make. */
  forge: Recipe[];
  gate: Gate;

  boss: BossKind;
  /** The background music: a song while exploring and one for the boss fight (see src/audio/songs.ts). */
  music: { explore: SongId; boss: SongId };
  /** Where the boss stands, where a retry puts the knight, and where the exit gate is. */
  bossAt: Pt;
  bossDoor: Pt;
  exit: Pt;

  /** Dream shards lying on the ground. */
  shards: Pt[];
  /** Treasure chests (each holds SHARDS.perChest shards). */
  chests: Pt[];
  /** Monsters, by kind. */
  monsters: Partial<Record<EnemyKind, Pt[]>>;

  /** The goal shown at the top while exploring. Write {have} and {need} for the shard count. */
  collectText: string;
  /** The goal shown once the sword is ready and the gate is still there. */
  gateText: string;
  /** The goal shown during the boss fight. */
  bossText: string;

  story: LevelStory;
  gateBarks: GateBarks;
}
