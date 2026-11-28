/**
 * NIGHTMARE - tuning values.
 *
 * Everything you are likely to want to change while play-testing lives here.
 * Distances are in pixels, times are in seconds, health is in hearts.
 */

export const GAME_WIDTH = 1600;
export const GAME_HEIGHT = 900;

/** Size of one map square in pixels. The map itself is described in src/world/layout.ts. */
export const CELL = 64;

export type Difficulty = 'easy' | 'normal';

export interface DifficultySettings {
  label: string;
  blurb: string;
  /** How many hearts the knight has. */
  hearts: number;
  /** Multiplier on how fast monsters move (lower = slower). */
  enemySpeed: number;
  /** Multiplier on warning time before an attack (higher = more warning). */
  windup: number;
  /** Multiplier on how fast enemy shots fly (lower = easier to dodge). */
  projectileSpeed: number;
  /** Boss health. */
  bossHealth: number;
  /** Multiplier on the rest between boss attacks (higher = more breathing room). */
  bossAttackGap: number;
  /** Hearts lost when caught in the ice breath (it always slows). */
  iceDamage: number;
}

/** EASY TO CHANGE: the two difficulty choices on the start screen. */
export const DIFFICULTY: Record<Difficulty, DifficultySettings> = {
  easy: {
    label: 'Easy',
    blurb: 'More hearts, slower monsters, extra warning.',
    hearts: 8,
    enemySpeed: 0.8,
    windup: 1.35,
    projectileSpeed: 0.8,
    bossHealth: 80,
    bossAttackGap: 1.6,
    iceDamage: 0,
  },
  normal: {
    label: 'Normal',
    blurb: 'A fair challenge. The dog may win once or twice!',
    hearts: 6,
    enemySpeed: 1,
    windup: 1,
    projectileSpeed: 1,
    bossHealth: 125,
    bossAttackGap: 1,
    iceDamage: 1,
  },
};

export const KNIGHT = {
  speed: 235,
  dodgeSpeed: 640,
  dodgeTime: 0.2,
  dodgeCooldown: 0.85,
  /** Seconds of safety after being hurt. */
  hurtInvulnerable: 1.3,
  knockback: 320,
  /** Speed multiplier while frozen by the ice breath. */
  slowFactor: 0.55,
};

export interface WeaponSettings {
  key: string;
  name: string;
  damage: number;
  /** How far the swing reaches from the knight. */
  range: number;
  /** Width of the swing in degrees. */
  arcDeg: number;
  /** Seconds between swings. */
  cooldown: number;
  /** Dream shards needed to craft this weapon from the previous one. */
  cost: number;
  /** Shown in the forge. */
  blurb: string;
}

/** EASY TO CHANGE: weapon strength and forge prices. */
export const WEAPONS: WeaponSettings[] = [
  {
    key: 'training',
    name: 'Training Sword',
    damage: 1,
    range: 66,
    arcDeg: 110,
    cooldown: 0.42,
    cost: 0,
    blurb: 'A wooden practice sword. Better than nothing!',
  },
  {
    key: 'knight',
    name: "Knight's Sword",
    damage: 2,
    range: 80,
    arcDeg: 125,
    cooldown: 0.38,
    cost: 5,
    blurb: 'Hits twice as hard, reaches farther, and can cut through thorns.',
  },
  {
    key: 'fire',
    name: 'Fire Sword',
    damage: 3,
    range: 96,
    arcDeg: 145,
    cooldown: 0.34,
    cost: 8,
    blurb: 'A glowing blade full of dragon fire. Hits hardest, with a huge fast swing.',
  },
];

/** Fireball the dragon. */
export const COMPANION = {
  shotInterval: 1.5,
  range: 340,
  damage: 1,
  shotSpeed: 470,
};

/** The small creature that runs up and pounces. */
export const GLOOMLING = {
  health: 3,
  speed: 95,
  /** It notices the knight inside this distance. */
  aggro: 300,
  /** It gives up and goes home if it gets this far from where it started. */
  leash: 520,
  attackRange: 82,
  windup: 0.55,
  lungeSpeed: 380,
  lungeTime: 0.28,
  /** Dizzy time after a pounce - the best moment to hit it. */
  recover: 0.95,
  damage: 1,
};

/** The rooted plant creature that spits slow orbs. */
export const SPITBLOOM = {
  health: 4,
  range: 430,
  windup: 0.75,
  cooldown: 2.6,
  shotSpeed: 150,
  shotLife: 3.2,
  damage: 1,
};

/** EASY TO CHANGE: the three-headed dog. Health and pacing are in DIFFICULTY above. */
export const BOSS = {
  name: 'The Three-Headed Dog',
  /** Seconds of rest between attacks (multiplied by the difficulty setting). */
  attackGap: 2.3,
  /** Quiet time when the fight starts or restarts. */
  firstAttackDelay: 2.2,
  /** Health fractions where new heads wake up. */
  blueHeadAt: 0.75,
  greenHeadAt: 0.5,
  /** Below this the dog sometimes chains two attacks. */
  frenzyAt: 0.25,
  /** Pause after a new head wakes up - a free chance to attack. */
  stagger: 1.6,
  paceSpeed: 34,
  /**
   * "aimUntil" is how far through the warning the attack keeps following the knight
   * (0.5 = it stops turning halfway, leaving the rest of the warning to step aside).
   */
  fire: { telegraph: 0.9, aimUntil: 0.65, speed: 230, damage: 1, spreadDeg: 20 },
  ice: { telegraph: 1.2, aimUntil: 0.45, breathTime: 0.55, length: 440, halfAngleDeg: 24, slowTime: 2.5 },
  poison: { telegraph: 1.05, flight: 0.55, radius: 62, life: 4.5, damage: 1 },
};

export const SHARDS = {
  perChest: 3,
  perEnemy: 1,
  /** Shards fly to the knight inside this distance. */
  magnetRadius: 115,
};

export const CAMP = {
  /** Standing this close to the campfire heals the knight. */
  healRadius: 160,
  healEvery: 0.45,
  /** Monsters and their shots never come this close to the campfire. */
  safeRadius: 400,
};

export const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

/** Shared colors (0xRRGGBB for Phaser, strings for text). */
export const COLORS = {
  pink: 0xff5fb8,
  turquoise: 0x35e0d0,
  purple: 0xa57bff,
  yellow: 0xffe066,
  orange: 0xff9a3d,
  panel: 0x130f33,
  ink: 0x07061a,
  bossPink: 0xff5fa8,
  bossBlue: 0x5fc2ff,
  bossGreen: 0x7be04f,
};
