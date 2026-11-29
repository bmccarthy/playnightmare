/**
 * Story text shared by every level, in one place so it is easy to rewrite together.
 * Each level's own story (intro, boss intro, ending) is in its level file in src/levels/.
 * Use {name} wherever the knight's chosen name should appear.
 */
import type { BossKind, EnemyKind } from '../levels/types';

export type Speaker = 'fireball' | 'dog' | 'claws' | 'story';

export interface DialogueLine {
  speaker: Speaker;
  text: string;
}

export const SPEAKER_NAMES: Record<Speaker, string> = {
  fireball: 'Fireball',
  dog: 'The Three-Headed Dog',
  claws: 'Claws',
  story: '',
};

/** Short speech bubbles Fireball pops up during play (they do not pause the game). */
export const BARKS = {
  firstShard: "Ooh, shiny! That's a dream shard!",
  lowHealth: 'Careful, {name}! A campfire will fix you right up.',
  healed: 'Mmm, toasty. All better!',
  chest: 'Treasure! I LOVE treasure!',
  checkpoint: "Another campfire! If we trip, we'll wake up right here.",
  quips: [
    "I'm not scared. My tail is only shaking from... bravery.",
    'Do you think monsters have bedtimes?',
    'I can roast marshmallows too, you know.',
    'These mushrooms glow almost as nicely as I do.',
  ],
};

/** What Fireball says the first time each kind of monster shows up. */
export const ENEMY_BARKS: Record<EnemyKind, string> = {
  gloomling: 'A Gloomling! It wiggles before it pounces. Step aside, then swing!',
  spitbloom: 'A Spitbloom! Its spit is slow. Walk around it or dodge with Shift!',
  shellback: "A Shellback! Its front is too tough. Step aside when it charges and let it bonk the wall!",
  swooper: "A Swooper! It's too high for your sword. I'll toast it - you whack it when it lands!",
};

/** Fireball notices there are enough shards for this sword (by index into WEAPONS). */
export const ENOUGH_FOR: Record<number, string> = {
  1: "That's enough shards! Back to the forge!",
  2: 'We have enough shards for a FIRE sword! To the forge!',
  3: "That's enough for a Crystal Sword! Let's find a forge!",
};

/** Fireball reacts to a newly crafted sword (by index into WEAPONS). */
export const CRAFTED: Record<number, string> = {
  1: "Now THAT is a knight's sword! Those thorns past the far clearing don't stand a chance.",
  2: 'A FIRE sword! It glows just like me!',
  3: 'A CRYSTAL sword! It sparkles even more than me. Almost.',
};

/** What Fireball says during each boss fight. */
export const BOSS_BARKS: Record<BossKind, Record<string, string>> = {
  dog: {
    blue: 'The blue head woke up! Stay out of the icy cone!',
    green: "Now the green one! Don't stand in the bubbling circles!",
    frenzy: "It's getting sleepy! Keep going, {name}!",
    retry: 'Round two! Watch the colors and wait for your turn.',
  },
  claws: {
    fire: 'Claws is breathing fire now! Stay out of the orange cone!',
    frenzy: "It's getting tired and grumpy! Keep dodging, {name}!",
    dizzy: 'It missed and got dizzy! Hit it now!',
    retry: 'Round two! Step aside when it pounces, then strike!',
  },
};

export const RETRY_LINES = [
  'Everybody trips in a dream sometimes. Up we get, {name}!',
  'That was only a practice round!',
  'I believe in you, {name}! One more try!',
  'Even dragons need a second go sometimes.',
];

export function fill(text: string, name: string): string {
  return text.split('{name}').join(name);
}
