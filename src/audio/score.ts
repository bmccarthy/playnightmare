/**
 * How the background music is written down. A song is plain data: a list of chords
 * (one per bar) and some parts, each played by one instrument. src/audio/songs.ts has
 * the songs themselves; this file turns them into notes the music player can schedule.
 *
 * Time is counted in "steps". A bar has 16 steps unless the song says otherwise, so
 * in a normal song one step is a sixteenth note and 4 steps are one beat.
 *
 * Patterns (for `arp`, `strum` and `hits`) have one character per step:
 *   0-9  a note of the bar's chord: 0 = lowest, 1 = next one up, and so on
 *        (past the top of the chord it carries on an octave higher)
 *   x    a loud hit (strum and hits) / o a soft hit
 *   -    keep holding the note before
 *   .    silence
 * Spaces and | are ignored, so you can split a pattern into beats or bars.
 * A pattern that is one bar long repeats every bar; a longer one plays all the way through.
 *
 * Melodies are written as NOTE:STEPS, for example "E5:4 G5:2 .:2" (. is a rest).
 */

/** Instruments that play notes. */
export type Instrument =
  | 'musicBox'
  | 'harp'
  | 'bell'
  | 'pad'
  | 'glassPad'
  | 'softBass'
  | 'drone'
  | 'flute'
  | 'pizz'
  | 'reed'
  | 'bass'
  | 'strings'
  | 'brass'
  | 'choir';

/** Drums and other sounds without a note. */
export type Drum = 'kick' | 'snare' | 'hat' | 'tom' | 'taiko' | 'cymbal' | 'click' | 'drip';

interface PartBase {
  /** Loudness of this part (1 = normal). */
  vol?: number;
  /** How much echo and room sound it gets (0 = none, 1 = normal). */
  wet?: number;
  /** Which layers of the song it plays in (leave out to always play). See Song.layers. */
  layers?: number[];
}

/** A tune with exact notes. */
export interface MelodyPart extends PartBase {
  play: Instrument;
  melody: string;
}

/** Notes picked from the bar's chord, one at a time. */
export interface ArpPart extends PartBase {
  play: Instrument;
  arp: string;
  /** Octaves up (or down, if negative) from the chord's home octave (around C3). */
  octave?: number;
}

/** The whole chord at once. */
export interface StrumPart extends PartBase {
  play: Instrument;
  strum: string;
  octave?: number;
}

export interface DrumPart extends PartBase {
  drum: Drum;
  hits: string;
}

export type Part = MelodyPart | ArpPart | StrumPart | DrumPart;

export interface Song {
  /** Beats per minute. */
  bpm: number;
  /** Loudness of the whole song (1 = normal). */
  volume?: number;
  /** Steps in one beat (default 4). */
  beat?: number;
  /** Steps in one bar (default 16). */
  bar?: number;
  /** One chord per bar, repeated. Examples: Am, F, C, G7, Cmaj7, Bsus4, Em(add9) is written Emadd9. */
  chords: string[];
  parts: Part[];
  /**
   * How many layers the song has. The game picks a layer (for a boss: how far into the
   * fight it is) and only parts listed for that layer play. Layer 0 is the start.
   */
  layers?: number;
  /** Tempo for each layer (leave out to use bpm for all). */
  layerBpm?: number[];
  /** Semitones to shift every note up, for each layer. */
  layerTranspose?: number[];
  /** Echo that repeats each sound: delay in steps, how much each repeat keeps, how loud. */
  echo?: { steps: number; feedback: number; mix: number };
  /** How big and roomy it sounds (0 = dry, 1 = huge cave). */
  reverb?: number;
}

// ------------------------------------------------------------------ notes and chords

const PITCH: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "A4" -> 69 (MIDI note number). Returns null if it is not a note. */
export function noteNumber(name: string): number | null {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
  if (!m) return null;
  const accidental = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return 12 * (Number(m[3]) + 1) + PITCH[m[1]] + accidental;
}

export function frequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const CHORD_SHAPES: Record<string, number[]> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  '7': [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  dim: [0, 3, 6],
  aug: [0, 4, 8],
  add9: [0, 4, 7, 14],
  madd9: [0, 3, 7, 14],
  m9: [0, 3, 7, 10, 14],
  '5': [0, 7],
};

/** "Am" -> the notes of A minor, root in the octave starting at C3. Returns null if unknown. */
export function chordNotes(symbol: string): number[] | null {
  const m = /^([A-G])(#|b)?(.*)$/.exec(symbol);
  if (!m) return null;
  const shape = CHORD_SHAPES[m[3]];
  if (!shape) return null;
  const root = 48 + PITCH[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return shape.map((i) => root + i);
}

/** Note number `index` of a chord, carrying on into higher octaves past the top. */
export function chordTone(chord: number[], index: number, octave = 0): number {
  const n = chord.length;
  return chord[index % n] + 12 * (Math.floor(index / n) + octave);
}

// ------------------------------------------------------------------ compiling a song

/** One thing to play on one step. */
export type Hit =
  | { kind: 'note'; midi: number; len: number }
  | { kind: 'tone'; index: number; len: number }
  | { kind: 'chord'; len: number; vel: number }
  | { kind: 'drum'; vel: number };

export interface CompiledPart {
  part: Part;
  /** How many steps until the part repeats. */
  length: number;
  /** What starts on each step (null = nothing new). */
  hits: (Hit | null)[];
}

export interface CompiledSong {
  song: Song;
  beat: number;
  bar: number;
  chords: number[][];
  parts: CompiledPart[];
}

function cleanPattern(p: string): string {
  return p.replace(/[\s|]/g, '');
}

/** How many '-' follow position i. */
function holdLength(chars: string, i: number): number {
  let len = 1;
  while (i + len < chars.length && chars[i + len] === '-') len++;
  return len;
}

function compilePattern(part: ArpPart | StrumPart | DrumPart, errors: string[], label: string): (Hit | null)[] {
  const chars = cleanPattern('arp' in part ? part.arp : 'strum' in part ? part.strum : part.hits);
  const hits: (Hit | null)[] = [];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === '.' || ch === '-') {
      hits.push(null);
    } else if ('arp' in part && /\d/.test(ch)) {
      hits.push({ kind: 'tone', index: Number(ch), len: holdLength(chars, i) });
    } else if ('strum' in part && (ch === 'x' || ch === 'o')) {
      hits.push({ kind: 'chord', len: holdLength(chars, i), vel: ch === 'x' ? 1 : 0.6 });
    } else if ('hits' in part && (ch === 'x' || ch === 'o')) {
      hits.push({ kind: 'drum', vel: ch === 'x' ? 1 : 0.6 });
    } else {
      errors.push(`${label}: "${ch}" is not allowed in this pattern`);
      hits.push(null);
    }
  }
  return hits;
}

function compileMelody(part: MelodyPart, errors: string[], label: string): (Hit | null)[] {
  const hits: (Hit | null)[] = [];
  for (const token of part.melody.split(/[\s|]+/).filter(Boolean)) {
    const m = /^([^:]+):(\d+)$/.exec(token);
    if (!m || Number(m[2]) < 1) {
      errors.push(`${label}: "${token}" should look like E5:4 or .:2`);
      continue;
    }
    const len = Number(m[2]);
    if (m[1] === '.') {
      for (let i = 0; i < len; i++) hits.push(null);
      continue;
    }
    const midi = noteNumber(m[1]);
    if (midi === null) errors.push(`${label}: "${m[1]}" is not a note (write it like C5, F#4 or Bb3)`);
    hits.push(midi === null ? null : { kind: 'note', midi, len });
    for (let i = 1; i < len; i++) hits.push(null);
  }
  return hits;
}

/** Check a song and turn it into hits. Problems are listed in `errors` (empty = all good). */
export function compileSong(song: Song): { compiled: CompiledSong; errors: string[] } {
  const errors: string[] = [];
  const beat = song.beat ?? 4;
  const bar = song.bar ?? 16;
  const layers = song.layers ?? 1;

  if (song.bpm <= 0) errors.push('bpm must be more than 0');
  if (song.chords.length === 0) errors.push('a song needs at least one chord');
  const chords = song.chords.map((c) => {
    const notes = chordNotes(c);
    if (!notes) errors.push(`"${c}" is not a chord this player knows`);
    return notes ?? [48];
  });
  for (const list of [song.layerBpm, song.layerTranspose]) {
    if (list && list.length !== layers) errors.push(`layerBpm and layerTranspose need one number per layer (${layers})`);
  }

  const parts = song.parts.map((part, i) => {
    const label = `part ${i + 1}`;
    const hits = 'melody' in part ? compileMelody(part, errors, label) : compilePattern(part, errors, label);
    if (hits.length === 0) errors.push(`${label} is empty`);
    else if (hits.length % bar !== 0) errors.push(`${label} is ${hits.length} steps long; it must be whole bars of ${bar} steps`);
    else if ('melody' in part) {
      // A tune has to line up with the chords every time round, or it drifts out of key.
      const chordLoop = bar * song.chords.length;
      if (hits.length % chordLoop !== 0 && chordLoop % hits.length !== 0) {
        errors.push(`${label} is ${hits.length / bar} bars long; it must fit evenly with the ${song.chords.length} bars of chords`);
      }
    }
    for (const layer of part.layers ?? []) {
      if (layer < 0 || layer >= layers) errors.push(`${label} plays in layer ${layer}, but the song only has layers 0 to ${layers - 1}`);
    }
    return { part, length: Math.max(1, hits.length), hits };
  });

  return { compiled: { song, beat, bar, chords, parts }, errors };
}
