/**
 * Every line of story text in one place, so it is easy to rewrite together.
 * Use {name} wherever the knight's chosen name should appear.
 */

export type Speaker = 'fireball' | 'dog' | 'story';

export interface DialogueLine {
  speaker: Speaker;
  text: string;
}

export const SPEAKER_NAMES: Record<Speaker, string> = {
  fireball: 'Fireball',
  dog: 'The Three-Headed Dog',
  story: '',
};

export const DIALOGUE = {
  wakeUp: [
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
    { speaker: 'fireball', text: "The gate is open! Come on, let's wake up!" },
  ],
} satisfies Record<string, DialogueLine[]>;

/** Short speech bubbles Fireball pops up during play (they do not pause the game). */
export const BARKS = {
  firstShard: "Ooh, shiny! That's a dream shard!",
  firstGloomling: 'A Gloomling! It wiggles before it pounces. Step aside, then swing!',
  firstSpitbloom: 'A Spitbloom! Its spit is slow. Walk around it or dodge with Shift!',
  enoughForSword: "That's enough shards! Back to the forge at camp!",
  enoughForFire: 'We have enough shards for a FIRE sword! To the forge!',
  craftedKnight: "Now THAT is a knight's sword! Those thorns past the far clearing don't stand a chance.",
  craftedFire: 'A FIRE sword! It glows just like me!',
  thornsTooTough: 'Those thorns are too tough for a training sword. We need the forge!',
  thornsNear: 'A wall of thorns! Chop it with your new sword!',
  thornsCut: 'Chop chop! Hmm... I smell wet dog up ahead.',
  lowHealth: 'Careful, {name}! The campfire will fix you right up.',
  healed: 'Mmm, toasty. All better!',
  chest: 'Treasure! I LOVE treasure!',
  blueHead: 'The blue head woke up! Stay out of the icy cone!',
  greenHead: "Now the green one! Don't stand in the bubbling circles!",
  frenzy: "It's getting sleepy! Keep going, {name}!",
  bossRetry: 'Round two! Watch the colors and wait for your turn.',
  quips: [
    "I'm not scared. My tail is only shaking from... bravery.",
    'Do you think monsters have bedtimes?',
    'I can roast marshmallows too, you know.',
    'These mushrooms glow almost as nicely as I do.',
  ],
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
