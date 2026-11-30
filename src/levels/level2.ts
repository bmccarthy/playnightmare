/**
 * Level 2: The Crystal Caverns.
 * See src/levels/types.ts for what every field means. Run `npm test` after changes.
 *
 * The way through: start camp (bottom left) -> geode -> echo hall -> shell pit ->
 * second camp (bottom right) -> swooper chasm -> crossing -> crystal wall -> Claws's den (top).
 * Side nooks hold the treasure chests.
 */
import type { LevelDef } from './types';

export const LEVEL_2: LevelDef = {
  id: 'caverns',
  name: 'The Crystal Caverns',
  theme: 'caverns',
  size: { w: 64, h: 46 },

  clearings: {
    camp: { x: 9, y: 39, rx: 5.5, ry: 4.3 },
    geode: { x: 24, y: 39, rx: 5.5, ry: 4.2 },
    nookA: { x: 37, y: 41.5, rx: 3, ry: 2.4 },
    echoHall: { x: 20, y: 26, rx: 6, ry: 4.3 },
    nookB: { x: 6, y: 25, rx: 3.2, ry: 2.6 },
    grotto: { x: 11, y: 13, rx: 3.5, ry: 2.8 },
    shellPit: { x: 37, y: 31, rx: 6.5, ry: 4.5 },
    secondCamp: { x: 52, y: 36, rx: 5, ry: 4 },
    chasm: { x: 53, y: 21, rx: 6, ry: 4.5 },
    nookC: { x: 59, y: 9, rx: 3, ry: 2.4 },
    crossing: { x: 39, y: 18.5, rx: 5.5, ry: 4.2 },
  },
  trails: [
    [{ x: 9, y: 39 }, { x: 16.5, y: 39.5 }, { x: 24, y: 39 }],
    [{ x: 24, y: 39 }, { x: 31, y: 41.5 }, { x: 37, y: 41.5 }],
    [{ x: 24, y: 39 }, { x: 25, y: 32 }, { x: 20, y: 26 }],
    [{ x: 20, y: 26 }, { x: 12, y: 24.5 }, { x: 6, y: 25 }],
    [{ x: 20, y: 26 }, { x: 15, y: 19 }, { x: 11, y: 13 }],
    [{ x: 20, y: 26 }, { x: 28, y: 29 }, { x: 37, y: 31 }],
    [{ x: 37, y: 31 }, { x: 45, y: 34 }, { x: 52, y: 36 }],
    [{ x: 52, y: 36 }, { x: 54, y: 29 }, { x: 53, y: 21 }],
    [{ x: 53, y: 21 }, { x: 58, y: 15 }, { x: 59, y: 9 }],
    [{ x: 53, y: 21 }, { x: 46, y: 20 }, { x: 39, y: 18.5 }],
    [{ x: 39, y: 18.5 }, { x: 31.5, y: 15 }, { x: 31.5, y: 10 }],
  ],
  arena: { x: 31, y: 6.5, rx: 7, ry: 4.6 },
  exitCells: [
    { c: 30, r: 1 },
    { c: 31, r: 1 },
  ],

  start: { knight: { x: 9, y: 40.7 }, fireball: { x: 10.7, y: 39 } },
  fireballJoined: true,
  startTier: 1,
  camps: [
    { campfire: { x: 9, y: 38.5 }, forge: { x: 5.9, y: 37.5 }, tent: { x: 12.2, y: 37 } },
    { campfire: { x: 52, y: 35.5 }, forge: { x: 48.9, y: 34.5 } },
  ],
  // The Crystal Sword costs less for someone who already made the Fire Sword.
  forge: [
    { tier: 3, cost: 10, fromTier: 1 },
    { tier: 3, cost: 6, fromTier: 2 },
  ],
  gate: { look: 'crystal', row: 12, cols: [28, 35], at: { x: 31.5, y: 12.5 }, needsTier: 3 },

  boss: 'claws',
  music: { explore: 'caverns', boss: 'clawsFight' },
  bossAt: { x: 31, y: 6.2 },
  bossDoor: { x: 31.5, y: 11.6 },
  exit: { x: 31, y: 2 },

  shards: [
    { x: 19.5, y: 40.2 },
    { x: 28, y: 37.6 },
    { x: 25, y: 32.5 },
    { x: 16, y: 27.6 },
    { x: 15, y: 19 },
    { x: 45, y: 34 },
    { x: 50, y: 22.4 },
    { x: 42.4, y: 19.6 },
  ],
  chests: [
    { x: 38.6, y: 41.5 },
    { x: 4.7, y: 24.9 },
    { x: 9, y: 12.6 },
    { x: 60.4, y: 9 },
  ],
  monsters: {
    gloomling: [
      { x: 21.5, y: 37.6 },
      { x: 26.4, y: 37.8 },
      { x: 25.4, y: 41.2 },
      { x: 28.2, y: 39.8 },
      { x: 35.6, y: 41.2 },
      { x: 18, y: 24.6 },
      { x: 23, y: 27.8 },
      { x: 12.5, y: 14 },
      { x: 36.4, y: 17.6 },
      { x: 41, y: 20 },
    ],
    spitbloom: [
      { x: 16.5, y: 24 },
      { x: 20.5, y: 23 },
      { x: 24.5, y: 25.4 },
      { x: 7.4, y: 23.6 },
      { x: 9.8, y: 11.4 },
      { x: 42.6, y: 16.6 },
    ],
    // The first Shellback waits alone where the trail enters the pit.
    shellback: [
      { x: 33, y: 30 },
      { x: 39.5, y: 28.6 },
      { x: 40.5, y: 33 },
      { x: 57.6, y: 10.2 },
      { x: 37, y: 20.6 },
    ],
    // The first Swooper waits alone at the bottom of the chasm.
    swooper: [
      { x: 54, y: 23.5 },
      { x: 50, y: 18 },
      { x: 56.5, y: 19.5 },
      { x: 60, y: 7.8 },
      { x: 40, y: 16 },
    ],
  },

  collectText: 'Explore the caverns and collect dream shards ({have}/{need}).',
  gateText: 'Smash the crystal wall at the top of the caverns.',
  bossText: 'Defeat Claws!',

  story: {
    intro: [
      { speaker: 'story', text: 'You tumble down, down, down... and land softly on a pile of glowing crystals.' },
      { speaker: 'fireball', text: "Ow. Ooh, sparkly! {name}, we didn't wake up. We fell even DEEPER into the dream!" },
      { speaker: 'fireball', text: "It's a crystal cave. There's a forge here, so we can make a sword strong enough to smash crystal." },
      { speaker: 'fireball', text: "Our old shards stayed behind in the forest, so let's find new ones. And... do you hear that? Something big is purring." },
    ],
    bossIntro: [
      { speaker: 'claws', text: 'MRRROWWW! Who dares to wake CLAWS?' },
      { speaker: 'fireball', text: "Half cat, half dragon! Watch the red marks on the ground, {name}. That's where it will strike." },
      { speaker: 'fireball', text: 'If it pounces and misses, it gets dizzy. That is your chance!' },
    ],
    bossDefeated: [
      { speaker: 'fireball', text: "You did it, {name}! Look... it's only a little kitten in dragon pajamas." },
      { speaker: 'fireball', text: 'It just wanted someone to play with. Shh... it is falling asleep.' },
      { speaker: 'fireball', text: "The gate is glowing! This time I'm sure. Let's wake up!" },
    ],
  },
  gateBarks: {
    tooTough: 'That crystal wall is too hard! We need a Crystal Sword from a forge.',
    near: 'A crystal wall! Smash it with the Crystal Sword!',
    broken: 'SMASH! ...Is that purring getting louder?',
  },
};
