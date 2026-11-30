/**
 * The background music. Each level file picks one song for exploring and one for its boss.
 * See src/audio/score.ts for how songs are written. Run `npm test` after changing one:
 * it checks that every bar adds up and every note and chord can be played.
 */
import type { Song } from './score';

export type SongId = 'forest' | 'caverns' | 'dogFight' | 'clawsFight';

/**
 * The Dream Forest: a spooky-cute lullaby in A minor. A music box sings over a gently
 * rocking harp, with soft chimes like the glowing lights along the trails.
 * Layer 1 (after the boss is beaten) drops the low bass, so it feels lighter.
 */
const FOREST: Song = {
  bpm: 66,
  beat: 3,
  bar: 6,
  layers: 2,
  chords: ['Am', 'Am', 'F', 'F', 'C', 'G', 'Am', 'E', 'Dm', 'Am', 'F', 'C', 'Dm', 'E', 'Am', 'E7'],
  echo: { steps: 3, feedback: 0.3, mix: 0.22 },
  reverb: 0.35,
  parts: [
    {
      play: 'musicBox',
      melody: `
        E5:2 A5:1 C6:2 B5:1 | A5:3 E5:3 | F5:2 A5:1 C6:2 A5:1 | G5:2 F5:1 E5:3 |
        E5:2 G5:1 C6:2 E6:1 | D6:3 B5:3 | C6:2 B5:1 A5:2 E5:1 | G#5:4 .:2 |
        F5:2 A5:1 D6:2 C6:1 | C6:2 B5:1 A5:3 | A5:2 C6:1 F6:2 E6:1 | E6:3 G5:3 |
        F5:2 E5:1 D5:2 F5:1 | E5:2 G#5:1 B5:2 D6:1 | C6:3 B5:1 A5:2 | B5:2 G#5:1 E5:3 |

        .:6 | .:3 E5:1 A5:1 B5:1 | C6:6 | A5:3 .:3 |
        .:3 G5:1 C6:1 D6:1 | E6:3 D6:3 | C6:6 | B5:3 G#5:3 |
        .:3 A5:1 D6:1 E6:1 | E6:3 C6:3 | .:3 C6:1 A5:1 F5:1 | G5:6 |
        .:3 F5:1 A5:1 D6:1 | B5:3 G#5:3 | A5:6 | .:6
      `,
    },
    { play: 'harp', arp: '.12 .32', vol: 0.8, wet: 0.6 },
    { play: 'softBass', arp: '0-- 2--', octave: -1, vol: 0.9, wet: 0.2, layers: [0] },
    { play: 'pad', strum: 'x-----', vol: 0.7, wet: 0.8 },
    { play: 'bell', arp: '...... | ....2. | ...... | ...1..', octave: 2, vol: 0.45 },
  ],
};

/**
 * The Crystal Caverns: slow and echoey in E minor. Crystal bells tumble down over a deep
 * hum, a glassy shimmer and a lonely flute, with the odd drip echoing off the rock.
 * Layer 1 (after the boss is beaten) drops the hum and the drips.
 */
const CAVERNS: Song = {
  bpm: 72,
  layers: 2,
  chords: ['Emadd9', 'Cmaj7', 'Am7', 'Bsus4', 'Emadd9', 'Cmaj7', 'Am7', 'B7'],
  echo: { steps: 3, feedback: 0.45, mix: 0.38 },
  reverb: 0.6,
  parts: [
    {
      play: 'flute',
      melody: `
        B5:6 A5:2 G5:4 F#5:4 | E5:8 G5:4 B5:4 | C6:6 B5:2 A5:4 E5:4 | F#5:12 .:4 |
        B5:6 A5:2 G5:4 B5:4 | E6:8 D6:4 B5:4 | C6:6 B5:2 A5:4 G5:4 | F#5:8 D#5:4 .:4 |
        .:16 | .:8 G5:4 B5:4 | C6:12 E6:4 | B5:16 |
        .:8 E6:4 D6:4 | B5:8 G5:8 | A5:6 C6:2 B5:4 A5:4 | F#5:12 .:4
      `,
      vol: 0.9,
    },
    { play: 'bell', arp: '0..2 ..4. .3.. 2...', octave: 1, vol: 0.55 },
    { play: 'bell', arp: '.... .... 6... .... | .... 5... .... 7...', octave: 1, vol: 0.28 },
    { play: 'glassPad', strum: 'x---------------', vol: 0.8, wet: 0.9 },
    { play: 'drone', melody: 'E2:128', wet: 0.3, layers: [0] },
    {
      drum: 'drip',
      hits: '.... .... ..x. .... | .... .... .... .... | .... .x.. .... .... | .... .... .... ..x.',
      layers: [0],
    },
  ],
};

/**
 * The three-headed dog: pounding drums and a galloping bass in D minor. It gets bigger as
 * the fight goes on. Layers: 0 = one head awake, 1 = two heads (brass tune and cymbals join),
 * 2 = three heads (big drums and a choir), 3 = the grumpy end (faster, and a step higher).
 */
const DOG_FIGHT: Song = {
  bpm: 138,
  volume: 1.3,
  layers: 4,
  layerBpm: [138, 142, 148, 158],
  layerTranspose: [0, 0, 0, 1],
  chords: ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'Gm', 'A'],
  echo: { steps: 3, feedback: 0.2, mix: 0.1 },
  reverb: 0.25,
  parts: [
    { play: 'bass', arp: '0.00 .00. 0.00 .0.2', octave: -1, wet: 0 },
    { play: 'strings', arp: '0102 0102 0102 0102', octave: 1, vol: 0.8, wet: 0.4 },
    { drum: 'kick', hits: 'x... ..x. x... ....', wet: 0 },
    { drum: 'snare', hits: '.... x... .... x...', wet: 0.3 },
    { drum: 'hat', hits: 'x.o. x.o. x.o. x.o.', wet: 0, layers: [1, 2, 3] },
    { drum: 'cymbal', hits: 'x...............' + '.'.repeat(48), wet: 0.5, layers: [1, 2, 3] },
    {
      play: 'brass',
      melody: `
        D5:6 A4:2 D5:4 E5:4 | F5:8 E5:4 D5:4 | F5:6 D5:2 F5:4 Bb5:4 | G5:12 E5:4 |
        D5:6 A4:2 D5:4 F5:4 | A5:8 G5:4 F5:4 | G5:6 A5:2 Bb5:4 D6:4 | C#6:8 A5:4 E5:4
      `,
      wet: 0.5,
      layers: [1, 2, 3],
    },
    {
      drum: 'taiko',
      hits: 'x... .... x... .... | x... .... x... .... | x... .... x... .... | x..x ..x. x.x. xxxx',
      wet: 0.4,
      layers: [2, 3],
    },
    { play: 'choir', strum: 'x---------------', octave: 1, vol: 0.9, wet: 0.9, layers: [2, 3] },
    { play: 'strings', arp: '0123 0123 0123 0123', octave: 2, vol: 0.45, wet: 0.4, layers: [3] },
  ],
};

/**
 * Claws: it starts sneaky, with tiptoeing plucked strings, a heartbeat drum and claws
 * clicking on the rock (C minor, with a creepy half-step up to D flat). At half health,
 * when the fire breath starts, the full drums, brass and choir crash in.
 * Layers: 0 = prowling, 1 = fire breath, 2 = the grumpy end (faster, and a step higher).
 */
const CLAWS_FIGHT: Song = {
  bpm: 116,
  volume: 1.2,
  layers: 3,
  layerBpm: [116, 140, 150],
  layerTranspose: [0, 0, 1],
  chords: ['Cm', 'Db', 'Cm', 'G', 'Cm', 'Db', 'Fm', 'G'],
  echo: { steps: 3, feedback: 0.28, mix: 0.14 },
  reverb: 0.4,
  parts: [
    // Prowling.
    { play: 'pizz', arp: '0..2 .1.. 0..2 .1..', vol: 2, wet: 0.4, layers: [0] },
    { play: 'pizz', arp: '0... .... 0... 0...', octave: -1, vol: 2.4, wet: 0.2, layers: [0] },
    {
      play: 'reed',
      melody: `
        .:8 G4:2 Ab4:2 G4:2 Eb4:2 | F4:4 Ab4:4 .:8 | .:8 G4:2 Ab4:2 G4:2 C5:2 | B4:8 .:8 |
        .:8 Eb5:2 D5:2 C5:2 G4:2 | Ab4:4 F4:4 .:8 | .:8 C5:2 Ab4:2 F4:2 Ab4:2 | B4:4 D5:4 .:8
      `,
      vol: 2,
      wet: 0.5,
      layers: [0],
    },
    { play: 'pad', strum: 'x---------------', vol: 1.1, wet: 0.7, layers: [0] },
    { drum: 'tom', hits: 'x..o .... .... ....', vol: 1.8, wet: 0.3, layers: [0] },
    { drum: 'click', hits: '.... x... .... x.x.', vol: 1.6, wet: 0.5, layers: [0] },

    // Fire breath.
    { play: 'bass', arp: '0.00 .00. 0.00 .0.2', octave: -1, wet: 0, layers: [1, 2] },
    { play: 'strings', arp: '0102 0102 0102 0102', octave: 1, vol: 0.8, wet: 0.4, layers: [1, 2] },
    { drum: 'kick', hits: 'x... ..x. ..x. ....', wet: 0, layers: [1, 2] },
    { drum: 'snare', hits: '.... x... .... x..x', wet: 0.3, layers: [1, 2] },
    { drum: 'hat', hits: 'x.o. x.o. x.o. x.o.', wet: 0, layers: [1, 2] },
    { drum: 'cymbal', hits: 'x...............' + '.'.repeat(48), wet: 0.5, layers: [1, 2] },
    {
      drum: 'taiko',
      hits: 'x... .... x... .... | x... .... x... .... | x... .... x... .... | x..x ..x. x.x. xxxx',
      wet: 0.4,
      layers: [1, 2],
    },
    {
      play: 'brass',
      melody: `
        C5:6 G4:2 C5:4 Eb5:4 | F5:8 Ab5:4 F5:4 | G5:6 Eb5:2 C5:4 G5:4 | G5:8 D5:4 B4:4 |
        C6:6 G5:2 Eb5:4 C5:4 | Db6:8 Ab5:4 F5:4 | C6:6 Ab5:2 F5:4 Ab5:4 | G5:4 B5:4 D6:8
      `,
      wet: 0.5,
      layers: [1, 2],
    },
    { play: 'choir', strum: 'x---------------', octave: 1, vol: 0.9, wet: 0.9, layers: [1, 2] },
    { play: 'strings', arp: '0123 0123 0123 0123', octave: 2, vol: 0.45, wet: 0.4, layers: [2] },
  ],
};

export const SONGS: Record<SongId, Song> = {
  forest: FOREST,
  caverns: CAVERNS,
  dogFight: DOG_FIGHT,
  clawsFight: CLAWS_FIGHT,
};
