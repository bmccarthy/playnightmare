/**
 * The background music player. The game says which song (and which layer of it) should be
 * playing, many times a second; the player fades between songs and keeps the beat steady.
 *
 * Notes are booked a quarter of a second ahead at exact times on the audio clock, so the
 * rhythm stays steady even if the game stutters. Music goes through the same master volume
 * as the sound effects, so the Sound button turns everything on and off together.
 */
import { playDrum, playNote, type Voice } from './instruments';
import { chordTone, compileSong, frequency, type CompiledSong } from './score';
import { sfx } from './sfx';
import { SONGS, type SongId } from './songs';

/** Music loudness compared with the sound effects (kept well below them, so swings and hits stand out). */
export const VOLUME = 0.2;
/** How far ahead notes are booked, in seconds. */
const LOOKAHEAD = 0.25;
const TICK_MS = 50;

const compiled = new Map<SongId, CompiledSong>();

export function getSong(id: SongId): CompiledSong {
  let song = compiled.get(id);
  if (!song) {
    song = compileSong(SONGS[id]).compiled;
    compiled.set(id, song);
  }
  return song;
}

/** Plays one song: its own echo and room sound, and one volume knob per part. */
export class Player {
  readonly mix: GainNode;
  private readonly voices: Voice[];
  private readonly delay: DelayNode;
  private step = 0;
  private next: number;
  private layer: number;
  private pendingLayer: number;
  private stepDur = 0.1;
  private transpose = 0;

  constructor(
    private readonly ctx: BaseAudioContext,
    dest: AudioNode,
    private readonly song: CompiledSong,
    noise: AudioBuffer,
    room: AudioBuffer,
    layer: number,
    fadeIn: number,
  ) {
    const s = song.song;
    const now = ctx.currentTime;
    this.mix = ctx.createGain();
    this.mix.gain.setValueAtTime(0.0001, now);
    this.mix.gain.linearRampToValueAtTime(1, now + Math.max(0.05, fadeIn));
    this.mix.connect(dest);

    // Echo: a delay that feeds back into itself, a little duller each time round.
    const wet = ctx.createGain();
    this.delay = ctx.createDelay(4);
    const feedback = ctx.createGain();
    feedback.gain.value = s.echo?.feedback ?? 0;
    const dull = ctx.createBiquadFilter();
    dull.type = 'lowpass';
    dull.frequency.value = 3200;
    const echoOut = ctx.createGain();
    echoOut.gain.value = s.echo?.mix ?? 0;
    wet.connect(this.delay);
    this.delay.connect(dull).connect(feedback).connect(this.delay);
    this.delay.connect(echoOut).connect(this.mix);

    // Room sound.
    const reverb = ctx.createConvolver();
    reverb.buffer = room;
    const reverbOut = ctx.createGain();
    reverbOut.gain.value = s.reverb ?? 0;
    wet.connect(reverb).connect(reverbOut).connect(this.mix);

    this.voices = song.parts.map(({ part }) => {
      const out = ctx.createGain();
      out.gain.value = (part.vol ?? 1) * (s.volume ?? 1);
      out.connect(this.mix);
      const send = ctx.createGain();
      send.gain.value = part.wet ?? 1;
      out.connect(send).connect(wet);
      return { ctx, out, noise };
    });

    this.layer = this.pendingLayer = this.clampLayer(layer);
    this.applyLayer();
    this.next = now + 0.06;
  }

  private clampLayer(n: number): number {
    return Math.max(0, Math.min((this.song.song.layers ?? 1) - 1, n));
  }

  /** Change layer at the start of the next bar, so it stays in time. */
  setLayer(n: number): void {
    this.pendingLayer = this.clampLayer(n);
  }

  private applyLayer(): void {
    const s = this.song.song;
    const bpm = s.layerBpm?.[this.layer] ?? s.bpm;
    this.stepDur = 60 / bpm / this.song.beat;
    this.transpose = s.layerTranspose?.[this.layer] ?? 0;
    const echoTime = Math.min(3.9, (s.echo?.steps ?? 3) * this.stepDur);
    this.delay.delayTime.setTargetAtTime(echoTime, this.ctx.currentTime, 0.05);
  }

  /** Book every note that starts before `until`. When `silent`, keep time without making sound. */
  schedule(until: number, silent: boolean): void {
    const now = this.ctx.currentTime;
    // After a long stall, skip ahead instead of playing a burst of late notes.
    if (this.next < now - 0.2) this.next = now + 0.05;
    const { bar, chords, parts } = this.song;
    while (this.next < until) {
      if (this.step % bar === 0 && this.pendingLayer !== this.layer) {
        this.layer = this.pendingLayer;
        this.applyLayer();
      }
      if (!silent) {
        const chord = chords[Math.floor(this.step / bar) % chords.length];
        for (let i = 0; i < parts.length; i++) {
          const { part, hits, length } = parts[i];
          if (part.layers && !part.layers.includes(this.layer)) continue;
          const hit = hits[this.step % length];
          if (!hit) continue;
          const v = this.voices[i];
          const t = this.next;
          try {
            if (hit.kind === 'drum') {
              if ('drum' in part) playDrum(v, part.drum, t, hit.vel);
            } else if ('play' in part) {
              const dur = hit.len * this.stepDur;
              const octave = 'octave' in part ? (part.octave ?? 0) : 0;
              if (hit.kind === 'note') {
                playNote(v, part.play, t, dur, frequency(hit.midi + this.transpose), 1);
              } else if (hit.kind === 'tone') {
                playNote(v, part.play, t, dur, frequency(chordTone(chord, hit.index, octave) + this.transpose), 1);
              } else {
                for (const n of chord) playNote(v, part.play, t, dur, frequency(n + 12 * octave + this.transpose), hit.vel);
              }
            }
          } catch {
            // A note failing must never stop the game.
          }
        }
      }
      this.next += this.stepDur;
      this.step++;
    }
  }

  /** Fade to silence. Returns the audio time after which it can be unplugged. */
  fadeOut(seconds: number): number {
    const now = this.ctx.currentTime;
    const g = this.mix.gain;
    if (typeof g.cancelAndHoldAtTime === 'function') {
      g.cancelAndHoldAtTime(now);
    } else {
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
    }
    g.linearRampToValueAtTime(0.0001, now + Math.max(0.05, seconds));
    return now + seconds + 0.5;
  }

  disconnect(): void {
    this.mix.disconnect();
  }
}

class Music {
  private ctx: AudioContext | null = null;
  private bus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private room: AudioBuffer | null = null;
  private current: { id: SongId; player: Player } | null = null;
  private fading: { player: Player; until: number }[] = [];
  private want: { id: SongId; layer: number; fade: number } | null = null;
  private stopFade = 0.8;
  private ducks = new Map<string, number>();
  private timer: ReturnType<typeof setInterval> | null = null;

  /**
   * Play this song (and layer). Calling it again with the same song does nothing, so it is
   * fine to call every frame. `fade` is how many seconds to fade from the song before.
   */
  play(id: SongId, layer = 0, fade = 1.2): void {
    const w = this.want;
    if (w && w.id === id && w.layer === layer) return;
    this.want = { id, layer, fade };
    this.wake();
  }

  /** Fade the music out over `fade` seconds. */
  stop(fade = 0.8): void {
    if (!this.want) return;
    this.want = null;
    this.stopFade = fade;
    this.wake();
  }

  /**
   * Make the music quieter for a reason (for example 'menu' or 'camp'): 1 = full volume.
   * When several reasons apply, the quietest one wins.
   */
  duck(reason: string, level: number): void {
    if (this.ducks.get(reason) === level) return;
    this.ducks.set(reason, level);
    this.applyVolume();
  }

  private applyVolume(): void {
    if (!this.ctx || !this.bus) return;
    const level = Math.min(1, ...this.ducks.values());
    this.bus.gain.setTargetAtTime(VOLUME * level, this.ctx.currentTime, 0.25);
  }

  private wake(): void {
    if (!this.timer) this.timer = setInterval(() => this.tick(), TICK_MS);
    this.tick();
  }

  private setup(ctx: AudioContext, master: AudioNode): void {
    this.ctx = ctx;
    this.current = null;
    this.fading = [];
    this.bus = ctx.createGain();
    this.bus.gain.value = 0;
    this.bus.connect(master);

    const rate = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, rate, rate);
    const n = this.noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;

    // The sound of a big room: a short burst of noise that dies away.
    const len = Math.floor(rate * 2.8);
    this.room = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = this.room.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    this.applyVolume();
  }

  private tick(): void {
    try {
      const ctx = sfx.context;
      const master = sfx.output;
      // Nothing can play until the player has clicked or pressed a key once.
      if (!ctx || !master) return;
      if (ctx !== this.ctx) this.setup(ctx, master);
      if (!this.bus || !this.noise || !this.room) return;
      const now = ctx.currentTime;

      const want = this.want;
      if (!want) {
        if (this.current) this.retire(this.current.player, this.stopFade);
        this.current = null;
      } else if (!this.current || this.current.id !== want.id) {
        if (this.current) this.retire(this.current.player, want.fade);
        const player = new Player(ctx, this.bus, getSong(want.id), this.noise, this.room, want.layer, want.fade);
        this.current = { id: want.id, player };
      } else {
        this.current.player.setLayer(want.layer);
      }

      this.current?.player.schedule(now + LOOKAHEAD, sfx.muted);

      this.fading = this.fading.filter((f) => {
        if (now < f.until) return true;
        f.player.disconnect();
        return false;
      });
      if (!this.current && this.fading.length === 0 && this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
    } catch {
      // Music failing must never stop the game.
    }
  }

  private retire(player: Player, fade: number): void {
    this.fading.push({ player, until: player.fadeOut(fade) });
  }
}

export const music = new Music();
