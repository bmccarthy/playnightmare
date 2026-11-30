/**
 * Level 1: The Nightmare Forest.
 * See src/levels/types.ts for what every field means. Run `npm test` after changes.
 */
import type { LevelDef } from './types';

export const LEVEL_1: LevelDef = {
  id: 'forest',
  name: 'The Nightmare Forest',
  theme: 'forest',
  size: { w: 52, h: 36 },

  clearings: {
    camp: { x: 8, y: 28, rx: 5.5, ry: 4.3 },
    glade: { x: 22, y: 27.5, rx: 5.5, ry: 4.3 },
    nookA: { x: 33.5, y: 31, rx: 3, ry: 2.4 },
    hollow: { x: 19, y: 14, rx: 6, ry: 4.3 },
    nookB: { x: 6, y: 12.5, rx: 3.2, ry: 2.6 },
    crossing: { x: 33, y: 18.5, rx: 5.5, ry: 4.2 },
    nookC: { x: 46, y: 22, rx: 3.2, ry: 2.6 },
  },
  trails: [
    [{ x: 8, y: 28 }, { x: 15, y: 28.5 }, { x: 22, y: 27.5 }],
    [{ x: 22, y: 27.5 }, { x: 28, y: 30.5 }, { x: 33.5, y: 31 }],
    [{ x: 22, y: 27.5 }, { x: 23, y: 21 }, { x: 19, y: 14 }],
    [{ x: 19, y: 14 }, { x: 12, y: 12 }, { x: 6, y: 12.5 }],
    [{ x: 19, y: 14 }, { x: 26, y: 16 }, { x: 33, y: 18.5 }],
    [{ x: 33, y: 18.5 }, { x: 40, y: 21.5 }, { x: 46, y: 22 }],
    [{ x: 33, y: 18.5 }, { x: 39.5, y: 15.5 }, { x: 39.5, y: 10 }],
  ],
  arena: { x: 40, y: 6.5, rx: 7, ry: 4.6 },
  exitCells: [
    { c: 39, r: 1 },
    { c: 40, r: 1 },
  ],

  start: { knight: { x: 8, y: 29.7 }, fireball: { x: 9.7, y: 28 } },
  fireballJoined: false,
  startTier: 0,
  camps: [{ campfire: { x: 8, y: 27.5 }, forge: { x: 4.9, y: 26.5 }, tent: { x: 11.2, y: 26 } }],
  forge: [
    { tier: 1, cost: 5 },
    { tier: 2, cost: 8 },
  ],
  gate: { look: 'thorns', row: 12, cols: [36, 43], at: { x: 39.5, y: 12.5 }, needsTier: 1 },

  boss: 'dog',
  music: { explore: 'forest', boss: 'dogFight' },
  bossAt: { x: 40, y: 5.4 },
  bossDoor: { x: 39.5, y: 11.6 },
  exit: { x: 40, y: 2 },

  shards: [
    { x: 12.6, y: 28.4 },
    { x: 17.8, y: 28.3 },
    { x: 20.5, y: 30.4 },
    { x: 23, y: 21.5 },
    { x: 12, y: 12.2 },
    { x: 26, y: 16 },
    { x: 40, y: 21.4 },
  ],
  chests: [
    { x: 34.6, y: 31 },
    { x: 4.7, y: 12.4 },
    { x: 47.4, y: 22 },
  ],
  monsters: {
    gloomling: [
      { x: 20, y: 26.4 },
      { x: 25.2, y: 26 },
      { x: 24.6, y: 29.6 },
      { x: 31.8, y: 30.7 },
      { x: 22.6, y: 15.6 },
      { x: 16, y: 16 },
      { x: 31, y: 17 },
      { x: 35, y: 20.6 },
      { x: 32.6, y: 21.2 },
      { x: 44.6, y: 21.3 },
      { x: 45, y: 23.3 },
    ],
    spitbloom: [
      { x: 19, y: 11.2 },
      { x: 14.8, y: 13.2 },
      { x: 7.4, y: 10.9 },
      { x: 36.6, y: 17.4 },
      { x: 29.6, y: 20.4 },
    ],
  },

  collectText: 'Explore the forest and collect dream shards ({have}/{need}).',
  gateText: 'Cut through the thorn wall beyond the far clearing.',
  bossText: 'Defeat the three-headed dog!',

  story: {
    intro: [
      { speaker: 'story', text: 'You wake up beside a campfire in a strange, glowing forest...' },
      { speaker: 'story', text: 'A tiny red dragon is watching you. Walk over and say hello!' },
    ],
    meetFireball: [
      { speaker: 'fireball', text: "Psst! You're awake! I'm Fireball. I'm a dragon. A small one. But VERY fierce." },
      { speaker: 'fireball', text: "You must be {name}. We're both stuck inside this nightmare forest." },
      { speaker: 'fireball', text: 'A giant three-headed dog guards the only way out. Three heads. Three very big problems.' },
      { speaker: 'fireball', text: "Your training sword is... um... cute. Let's find glowing dream shards and build a real one at the forge!" },
      { speaker: 'fireball', text: "I'll fly right behind you and toast any monster that gets close. Follow the glowing trail!" },
    ],
    bossIntro: [
      { speaker: 'dog', text: 'GRRRR! WOOF! WOOF! ...WOOF!' },
      { speaker: 'fireball', text: 'Uh oh. Each head does something different. Watch the colors, {name}!' },
      { speaker: 'fireball', text: 'Pink means fire! Dodge with Shift, then whack it while it rests.' },
    ],
    bossDefeated: [
      { speaker: 'fireball', text: 'You did it, {name}! Look... it was only a sleepy puppy having a bad dream.' },
      { speaker: 'fireball', text: 'The gate is open! But... hmm. It does not smell like home. It smells like... crystals?' },
      { speaker: 'fireball', text: "Only one way to find out. Let's go, {name}!" },
    ],
  },
  gateBarks: {
    tooTough: 'Those thorns are too tough for a training sword. We need the forge!',
    near: 'A wall of thorns! Chop it with your new sword!',
    broken: 'Chop chop! Hmm... I smell wet dog up ahead.',
  },
};
