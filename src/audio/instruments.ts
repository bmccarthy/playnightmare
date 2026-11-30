/**
 * The music's instruments, built from Web Audio oscillators and noise, the same way the
 * sound effects are. Each one plays a single note at an exact time into `out`.
 */
import type { Drum, Instrument } from './score';

export interface Voice {
  ctx: BaseAudioContext;
  out: AudioNode;
  /** One second of white noise, shared by every drum. */
  noise: AudioBuffer;
}

const SILENT = 0.0001;

function osc(v: Voice, type: OscillatorType, freq: number, cents = 0): OscillatorNode {
  const o = v.ctx.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  o.detune.value = cents;
  return o;
}

function gain(v: Voice, value = 0): GainNode {
  const g = v.ctx.createGain();
  g.gain.value = value;
  return g;
}

function filter(v: Voice, type: BiquadFilterType, freq: number, q = 0.7): BiquadFilterNode {
  const f = v.ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}

/** A quick rise, then a fade that does not depend on how long the note is written (bells, plucks). */
function pluck(g: GainNode, t: number, peak: number, decay: number, attack = 0.004): number {
  g.gain.setValueAtTime(SILENT, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(SILENT, t + attack + decay);
  return t + attack + decay + 0.02;
}

/** Rise, hold until the note ends, then fade out (pads, flutes, brass). */
function hold(g: GainNode, t: number, peak: number, attack: number, end: number, release: number, sustain = peak): number {
  const top = t + attack;
  g.gain.setValueAtTime(SILENT, t);
  g.gain.linearRampToValueAtTime(peak, top);
  if (sustain !== peak) g.gain.linearRampToValueAtTime(sustain, top + 0.12);
  const off = Math.max(end, top + 0.13);
  // Pin the level before fading: a fade that starts straight after a ramp can run away.
  g.gain.setValueAtTime(sustain, off);
  g.gain.setTargetAtTime(0, off, release / 4);
  return off + release + 0.05;
}

/** A gentle wobble in pitch that fades in after `delay`. */
function vibrato(v: Voice, targets: OscillatorNode[], t: number, stop: number, rate: number, cents: number, delay: number): void {
  const lfo = osc(v, 'sine', rate);
  const depth = gain(v, 0);
  depth.gain.setValueAtTime(0, t + delay);
  depth.gain.linearRampToValueAtTime(cents, t + delay + 0.35);
  lfo.connect(depth);
  for (const o of targets) depth.connect(o.detune);
  lfo.start(t);
  lfo.stop(stop);
}

function run(nodes: OscillatorNode[], t: number, stop: number): void {
  for (const o of nodes) {
    o.start(t);
    o.stop(stop);
  }
}

/** Play one note. `dur` is how long it is written; `vel` is how hard it is played (0-1). */
export function playNote(v: Voice, inst: Instrument, t: number, dur: number, freq: number, vel: number): void {
  const end = t + dur;
  switch (inst) {
    case 'musicBox': {
      const g = gain(v);
      const a = osc(v, 'sine', freq);
      const b = osc(v, 'sine', freq * 2);
      const bg = gain(v, 0.22);
      const c = osc(v, 'triangle', freq * 4);
      const cg = gain(v);
      a.connect(g);
      b.connect(bg).connect(g);
      c.connect(cg).connect(g);
      pluck(cg, t, 0.05, 0.12);
      const stop = pluck(g, t, 0.14 * vel, 1.5);
      g.connect(v.out);
      run([a, b, c], t, stop);
      break;
    }
    case 'harp': {
      const g = gain(v);
      const a = osc(v, 'triangle', freq);
      const b = osc(v, 'sine', freq * 2);
      const bg = gain(v, 0.2);
      const lp = filter(v, 'lowpass', 3000);
      a.connect(lp);
      b.connect(bg).connect(lp);
      lp.connect(g).connect(v.out);
      run([a, b], t, pluck(g, t, 0.11 * vel, 0.9));
      break;
    }
    case 'bell': {
      // Bells ring with overtones that are not whole multiples - that is what makes them shimmer.
      const parts: [number, number, number][] = [
        [1, 1, 2.6],
        [2.76, 0.3, 0.9],
        [5.4, 0.12, 0.4],
      ];
      let stop = t;
      const oscs: OscillatorNode[] = [];
      for (const [ratio, level, decay] of parts) {
        const g = gain(v);
        const o = osc(v, 'sine', freq * ratio);
        o.connect(g).connect(v.out);
        stop = Math.max(stop, pluck(g, t, 0.09 * level * vel, decay, 0.002));
        oscs.push(o);
      }
      run(oscs, t, stop);
      break;
    }
    case 'pad': {
      const g = gain(v);
      const a = osc(v, 'sawtooth', freq, -7);
      const b = osc(v, 'sawtooth', freq, 7);
      const lp = filter(v, 'lowpass', 1100);
      a.connect(lp);
      b.connect(lp);
      lp.connect(g).connect(v.out);
      run([a, b], t, hold(g, t, 0.03 * vel, 0.5, end, 0.9));
      break;
    }
    case 'glassPad': {
      const g = gain(v);
      const a = osc(v, 'triangle', freq, -5);
      const b = osc(v, 'sine', freq * 2, 4);
      const bg = gain(v, 0.4);
      const lp = filter(v, 'lowpass', 2400);
      a.connect(lp);
      b.connect(bg).connect(lp);
      lp.connect(g).connect(v.out);
      run([a, b], t, hold(g, t, 0.045 * vel, 0.9, end, 1.6));
      break;
    }
    case 'softBass': {
      const g = gain(v);
      const a = osc(v, 'sine', freq);
      const b = osc(v, 'triangle', freq);
      const bg = gain(v, 0.5);
      a.connect(g);
      b.connect(bg).connect(g);
      g.connect(v.out);
      run([a, b], t, hold(g, t, 0.2 * vel, 0.01, end, 0.2, 0.13 * vel));
      break;
    }
    case 'drone': {
      const g = gain(v);
      const a = osc(v, 'sine', freq);
      const b = osc(v, 'sine', freq * 1.004);
      const c = osc(v, 'triangle', freq * 2);
      const cg = gain(v, 0.3);
      const lp = filter(v, 'lowpass', 420);
      a.connect(lp);
      b.connect(lp);
      c.connect(cg).connect(lp);
      lp.connect(g).connect(v.out);
      run([a, b, c], t, hold(g, t, 0.1 * vel, 1.5, end, 2));
      break;
    }
    case 'flute': {
      const g = gain(v);
      const a = osc(v, 'sine', freq);
      const b = osc(v, 'triangle', freq);
      const bg = gain(v, 0.15);
      a.connect(g);
      b.connect(bg).connect(g);
      g.connect(v.out);
      const stop = hold(g, t, 0.085 * vel, 0.07, end, 0.2, 0.075 * vel);
      vibrato(v, [a, b], t, stop, 5, 14, 0.25);
      run([a, b], t, stop);
      break;
    }
    case 'pizz': {
      const g = gain(v);
      const a = osc(v, 'triangle', freq);
      const b = osc(v, 'sine', freq * 2);
      const bg = gain(v, 0.12);
      const lp = filter(v, 'lowpass', 2200);
      a.connect(lp);
      b.connect(bg).connect(lp);
      lp.connect(g).connect(v.out);
      run([a, b], t, pluck(g, t, 0.17 * vel, 0.22, 0.003));
      break;
    }
    case 'reed': {
      const g = gain(v);
      const a = osc(v, 'square', freq);
      const lp = filter(v, 'lowpass', 1300, 1);
      a.connect(lp).connect(g).connect(v.out);
      const stop = hold(g, t, 0.05 * vel, 0.02, end - 0.02, 0.08, 0.042 * vel);
      vibrato(v, [a], t, stop, 4.5, 10, 0.2);
      run([a], t, stop);
      break;
    }
    case 'bass': {
      const g = gain(v);
      const a = osc(v, 'sawtooth', freq);
      const b = osc(v, 'square', freq / 2);
      const bg = gain(v, 0.35);
      const lp = filter(v, 'lowpass', 1400, 4);
      lp.frequency.setValueAtTime(1400, t);
      lp.frequency.exponentialRampToValueAtTime(320, t + 0.16);
      a.connect(lp);
      b.connect(bg).connect(lp);
      lp.connect(g).connect(v.out);
      run([a, b], t, hold(g, t, 0.15 * vel, 0.005, t + dur * 0.85, 0.06, 0.11 * vel));
      break;
    }
    case 'strings': {
      const g = gain(v);
      const a = osc(v, 'sawtooth', freq, -6);
      const b = osc(v, 'sawtooth', freq, 6);
      const lp = filter(v, 'lowpass', 2600);
      a.connect(lp);
      b.connect(lp);
      lp.connect(g).connect(v.out);
      run([a, b], t, hold(g, t, 0.045 * vel, 0.008, t + Math.min(dur, 0.12), 0.08, 0.02 * vel));
      break;
    }
    case 'brass': {
      const g = gain(v);
      const a = osc(v, 'sawtooth', freq, -5);
      const b = osc(v, 'sawtooth', freq, 5);
      const lp = filter(v, 'lowpass', 500, 1.5);
      // The "blare": the sound brightens quickly as the note starts, then settles.
      lp.frequency.setValueAtTime(500, t);
      lp.frequency.linearRampToValueAtTime(2800, t + 0.07);
      lp.frequency.linearRampToValueAtTime(1700, t + 0.3);
      a.connect(lp);
      b.connect(lp);
      lp.connect(g).connect(v.out);
      const stop = hold(g, t, 0.08 * vel, 0.035, end - 0.03, 0.12, 0.065 * vel);
      vibrato(v, [a, b], t, stop, 5.5, 12, 0.3);
      run([a, b], t, stop);
      break;
    }
    case 'choir': {
      const g = gain(v);
      const oscs = [-9, 0, 9].map((c) => osc(v, 'sawtooth', freq, c));
      // An "ah" sound: keep the middle frequencies, where voices have their vowel.
      const vowel = filter(v, 'bandpass', 900, 1.2);
      const lp = filter(v, 'lowpass', 2200);
      for (const o of oscs) o.connect(vowel);
      vowel.connect(lp).connect(g).connect(v.out);
      const stop = hold(g, t, 0.06 * vel, 0.4, end, 0.7);
      vibrato(v, oscs, t, stop, 5, 10, 0.3);
      run(oscs, t, stop);
      break;
    }
  }
}

function noise(v: Voice, t: number, dur: number, type: BiquadFilterType, freq: number, q: number, peak: number): void {
  const src = v.ctx.createBufferSource();
  src.buffer = v.noise;
  const f = filter(v, type, freq, q);
  const g = gain(v);
  src.connect(f).connect(g).connect(v.out);
  const stop = pluck(g, t, peak, dur, 0.002);
  src.start(t, Math.random() * 0.5);
  src.stop(stop);
}

function thump(v: Voice, t: number, from: number, to: number, drop: number, peak: number, decay: number): void {
  const o = osc(v, 'sine', from);
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + drop);
  const g = gain(v);
  o.connect(g).connect(v.out);
  run([o], t, pluck(g, t, peak, decay, 0.002));
}

export function playDrum(v: Voice, drum: Drum, t: number, vel: number): void {
  switch (drum) {
    case 'kick':
      thump(v, t, 140, 42, 0.12, 0.55 * vel, 0.32);
      noise(v, t, 0.015, 'lowpass', 2000, 0.7, 0.08 * vel);
      break;
    case 'taiko':
      thump(v, t, 95, 48, 0.25, 0.6 * vel, 0.7);
      noise(v, t, 0.15, 'lowpass', 350, 0.7, 0.3 * vel);
      break;
    case 'snare':
      noise(v, t, 0.17, 'bandpass', 1900, 0.7, 0.35 * vel);
      thump(v, t, 210, 160, 0.09, 0.18 * vel, 0.09);
      break;
    case 'hat':
      noise(v, t, vel < 1 ? 0.03 : 0.05, 'highpass', 7500, 0.7, 0.16 * vel);
      break;
    case 'cymbal':
      noise(v, t, 1.2, 'highpass', 5000, 0.7, 0.12 * vel);
      break;
    case 'tom':
      thump(v, t, 170, 95, 0.2, 0.35 * vel, 0.28);
      break;
    case 'click':
      noise(v, t, 0.025, 'bandpass', 3400, 5, 0.3 * vel);
      break;
    case 'drip': {
      // A water drop: a tiny high "bloop" that bends up in pitch. Each one is a little different.
      const f = 1300 + Math.random() * 900;
      thump(v, t, f, f * 1.7, 0.05, 0.12 * vel, 0.14);
      break;
    }
  }
}
