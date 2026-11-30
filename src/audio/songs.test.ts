import { describe, expect, it } from 'vitest';
import { LEVELS } from '../levels';
import { chordNotes, chordTone, compileSong, noteNumber } from './score';
import { SONGS } from './songs';

describe('reading notes and chords', () => {
  it('knows where notes are', () => {
    expect(noteNumber('A4')).toBe(69);
    expect(noteNumber('C4')).toBe(60);
    expect(noteNumber('F#5')).toBe(78);
    expect(noteNumber('Bb3')).toBe(58);
    expect(noteNumber('H2')).toBeNull();
  });

  it('builds chords from their names', () => {
    expect(chordNotes('Am')).toEqual([57, 60, 64]);
    expect(chordNotes('C')).toEqual([48, 52, 55]);
    expect(chordNotes('Cmaj7')).toEqual([48, 52, 55, 59]);
    expect(chordNotes('Bb')).toEqual([58, 62, 65]);
    expect(chordNotes('Xm')).toBeNull();
    expect(chordNotes('Cwobble')).toBeNull();
  });

  it('climbs into the next octave past the top of a chord', () => {
    const am = chordNotes('Am')!;
    expect(chordTone(am, 0)).toBe(57);
    expect(chordTone(am, 3)).toBe(69);
    expect(chordTone(am, 1, -1)).toBe(48);
  });

  it('catches mistakes in a song', () => {
    const { errors } = compileSong({
      bpm: 100,
      chords: ['Am', 'Qm'],
      parts: [
        { play: 'harp', arp: '0123' },
        { play: 'flute', melody: 'A4:16 Z9:16' },
        { drum: 'kick', hits: 'x...x...x...x..?', layers: [2] },
      ],
    });
    expect(errors.join('\n')).toMatch(/"Qm" is not a chord/);
    expect(errors.join('\n')).toMatch(/part 1 is 4 steps long/);
    expect(errors.join('\n')).toMatch(/"Z9" is not a note/);
    expect(errors.join('\n')).toMatch(/"\?" is not allowed/);
    expect(errors.join('\n')).toMatch(/layer 2/);
  });

  it('holds a note for each - after it', () => {
    const { compiled } = compileSong({ bpm: 100, bar: 4, chords: ['C'], parts: [{ play: 'pad', strum: 'x--o' }] });
    expect(compiled.parts[0].hits).toEqual([{ kind: 'chord', len: 3, vel: 1 }, null, null, { kind: 'chord', len: 1, vel: 0.6 }]);
  });
});

// Every song gets the same checks, so a new or changed song is tested straight away.
for (const [id, song] of Object.entries(SONGS)) {
  describe(`song "${id}"`, () => {
    const { compiled, errors } = compileSong(song);

    it('has no mistakes', () => {
      expect(errors).toEqual([]);
    });

    it('plays something in every layer', () => {
      for (let layer = 0; layer < (song.layers ?? 1); layer++) {
        const playing = compiled.parts.filter((p) => !p.part.layers || p.part.layers.includes(layer));
        expect(playing.length, `layer ${layer}`).toBeGreaterThan(0);
      }
    });

    it('keeps every note within what ears (and speakers) can enjoy', () => {
      const shift = Math.max(0, ...(song.layerTranspose ?? [0]));
      for (const p of compiled.parts) {
        for (const hit of p.hits) {
          if (hit?.kind === 'note') {
            expect(hit.midi).toBeGreaterThanOrEqual(24);
            expect(hit.midi + shift).toBeLessThanOrEqual(100);
          }
        }
      }
    });
  });
}

describe('levels and their music', () => {
  for (const level of LEVELS) {
    it(`${level.id} picks songs that exist`, () => {
      expect(SONGS[level.music.explore], level.music.explore).toBeDefined();
      expect(SONGS[level.music.boss], level.music.boss).toBeDefined();
    });
  }

  it('gives each boss its own music, different from exploring', () => {
    const bossSongs = LEVELS.map((l) => l.music.boss);
    expect(new Set(bossSongs).size).toBe(bossSongs.length);
    for (const level of LEVELS) expect(level.music.boss).not.toBe(level.music.explore);
  });
});
