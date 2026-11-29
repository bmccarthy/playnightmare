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
  /** Multiplier on the rest between boss attacks (higher = more breathing room). Boss health is with each boss below. */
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
  /** Shown in the forge. */
  blurb: string;
}

/** EASY TO CHANGE: weapon strength. Forge prices are in each level file (src/levels/). */
export const WEAPONS: WeaponSettings[] = [
  {
    key: 'training',
    name: 'Training Sword',
    damage: 1,
    range: 66,
    arcDeg: 110,
    cooldown: 0.42,
    blurb: 'A wooden practice sword. Better than nothing!',
  },
  {
    key: 'knight',
    name: "Knight's Sword",
    damage: 2,
    range: 80,
    arcDeg: 125,
    cooldown: 0.38,
    blurb: 'Hits twice as hard, reaches farther, and can cut through thorns.',
  },
  {
    key: 'fire',
    name: 'Fire Sword',
    damage: 3,
    range: 96,
    arcDeg: 145,
    cooldown: 0.34,
    blurb: 'A glowing blade full of dragon fire. Hits hard, with a huge fast swing.',
  },
  {
    key: 'crystal',
    name: 'Crystal Sword',
    damage: 4,
    range: 104,
    arcDeg: 150,
    cooldown: 0.32,
    blurb: 'Made of dream crystal. The strongest sword of all, and it can smash crystal walls.',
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

/** The armored cave beetle that charges in a straight line. */
export const SHELLBACK = {
  health: 6,
  /** Walking speed while getting close. */
  speed: 70,
  aggro: 360,
  leash: 640,
  /** It starts aiming a charge from this far away (if it can see the knight). */
  chargeFrom: 330,
  /** Warning time: it paws the ground and an arrow shows where it will run. */
  windup: 0.85,
  chargeSpeed: 470,
  /** Longest charge, in seconds. */
  chargeTime: 0.95,
  /** Dizzy time after bonking a wall - hit it from any side! */
  dizzy: 2.0,
  /** Short rest after a charge that did not hit a wall. */
  rest: 0.8,
  damage: 1,
  /** Swords and shots hitting this wide a slice of its front just bounce off (degrees). */
  armorArcDeg: 130,
};

/** The flying cave moth that circles high, then dives. */
export const SWOOPER = {
  health: 3,
  aggro: 380,
  leash: 700,
  /** How far from the knight it circles, and how fast it flies. */
  circleRadius: 175,
  flySpeed: 230,
  /** Seconds of circling before each dive (picked between these). */
  circleTime: [1.6, 2.6] as [number, number],
  /** Flying height in pixels. Above SWORD_REACH_HEIGHT the sword cannot reach it. */
  height: 78,
  /** Warning time: a dashed line shows where it will dive. */
  windup: 0.8,
  diveSpeed: 560,
  /** The dive keeps going this far past where the knight was standing. */
  diveOvershoot: 120,
  /** Stuck on the ground after a dive - the moment to hit it with the sword. */
  grounded: 1.5,
  damage: 1,
};

/** Flying monsters higher than this are out of the sword's reach (Fireball can still hit them). */
export const SWORD_REACH_HEIGHT = 30;

/** EASY TO CHANGE: the three-headed dog. The rest between attacks also depends on DIFFICULTY above. */
export const BOSS = {
  name: 'The Three-Headed Dog',
  health: { easy: 80, normal: 125 } as Record<Difficulty, number>,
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

/** EASY TO CHANGE: Claws, the half cat, half dragon. The rest between attacks also depends on DIFFICULTY. */
export const CLAWS = {
  name: 'Claws',
  health: { easy: 170, normal: 280 } as Record<Difficulty, number>,
  /** Seconds of prowling between attacks (multiplied by the difficulty setting). */
  attackGap: 1.7,
  firstAttackDelay: 2.0,
  /** Health fractions where fire breath starts and where it gets faster. */
  fireAt: 0.5,
  frenzyAt: 0.25,
  /** Pause when it starts breathing fire - a free chance to attack. */
  stagger: 1.6,
  prowlSpeed: 105,
  /** How much faster everything gets when it is tired and grumpy (below frenzyAt). */
  frenzySpeed: 1.3,
  /** It swipes if the knight is closer than `range` when an attack starts. */
  /** During the swipe warning it creeps forward at `creep` pixels a second. */
  swipe: { range: 190, reach: 172, halfAngleDeg: 70, telegraph: 0.8, aimUntil: 0.55, creep: 50, damage: 1, recover: 0.55 },
  /**
   * Pounce: a red lane shows where it will leap. If it misses, it gets dizzy.
   * When grumpy (below frenzyAt) a missed pounce is sometimes followed straight away by a second one.
   */
  pounce: { telegraph: 0.9, aimUntil: 0.7, speed: 780, maxDistance: 540, width: 120, damage: 1, dizzy: 2.0, recover: 0.7, doubleChance: 0.5 },
  fire: { telegraph: 1.05, aimUntil: 0.55, breathTime: 0.75, length: 480, halfAngleDeg: 24, damage: 1 },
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
  clawsOrange: 0xff9a3d,
  clawsRed: 0xff4f6a,
};
