/**
 * Sound effects made with the browser's Web Audio synthesiser - no sound files needed.
 * Audio only starts after the player clicks or presses a key (browsers require this).
 */

export type SfxName =
  | 'swing'
  | 'hit'
  | 'pickup'
  | 'craft'
  | 'hurt'
  | 'dodge'
  | 'dragonShot'
  | 'enemyShot'
  | 'enemyDown'
  | 'windup'
  | 'chest'
  | 'heal'
  | 'ui'
  | 'talk'
  | 'bossGrowl'
  | 'bossFire'
  | 'ice'
  | 'poison'
  | 'thorns'
  | 'crystal'
  | 'clang'
  | 'charge'
  | 'bonk'
  | 'swoop'
  | 'roar'
  | 'claw'
  | 'pounce'
  | 'checkpoint'
  | 'deeper'
  | 'defeat'
  | 'victory';

const MUTE_KEY = 'nightmare.muted';

interface ToneOptions {
  type?: OscillatorType;
  vol?: number;
  slideTo?: number;
  delay?: number;
  attack?: number;
}

interface NoiseOptions {
  vol?: number;
  delay?: number;
  from?: number;
  to?: number;
  q?: number;
}

class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private lastPlayed = new Map<SfxName, number>();
  private mutedFlag = false;

  constructor() {
    try {
      this.mutedFlag = window.localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      this.mutedFlag = false;
    }
  }

  get muted(): boolean {
    return this.mutedFlag;
  }

  /** The audio clock and master volume, shared with the music (null until unlocked). */
  get context(): AudioContext | null {
    return this.ctx;
  }

  get output(): GainNode | null {
    return this.master;
  }

  /** Call from a click or key press. Safe to call many times. */
  unlock(): void {
    try {
      if (!this.ctx) {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        this.ctx = new Ctor();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.mutedFlag ? 0 : 0.5;
        this.master.connect(this.ctx.destination);
        this.followPageVisibility();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      this.ctx = null;
      this.master = null;
    }
  }

  /**
   * Go quiet while the page is hidden (another tab, or the phone screen is off), and wake
   * up again when it comes back. Some phones only allow waking up on a tap, so try then too.
   */
  private followPageVisibility(): void {
    const wake = () => {
      if (this.ctx && !document.hidden && this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
    };
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) void this.ctx.suspend().catch(() => {});
      else wake();
    });
    window.addEventListener('pointerdown', wake, { passive: true });
    window.addEventListener('keydown', wake);
  }

  setMuted(muted: boolean): void {
    this.mutedFlag = muted;
    try {
      window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
      // Storage can be unavailable (private windows); the toggle still works for this session.
    }
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(muted ? 0 : 0.5, this.ctx.currentTime, 0.02);
  }

  toggleMuted(): boolean {
    this.setMuted(!this.mutedFlag);
    return this.mutedFlag;
  }

  private tone(freq: number, dur: number, o: ToneOptions = {}): void {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + (o.delay ?? 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slideTo), t0 + dur);
    const vol = o.vol ?? 0.2;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + (o.attack ?? 0.008));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  private noise(dur: number, o: NoiseOptions = {}): void {
    if (!this.ctx || !this.master) return;
    if (!this.noiseBuffer) {
      const len = this.ctx.sampleRate;
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    const t0 = this.ctx.currentTime + (o.delay ?? 0);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = o.q ?? 1.2;
    filter.frequency.setValueAtTime(o.from ?? 1200, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, o.to ?? o.from ?? 1200), t0 + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(o.vol ?? 0.2, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.03);
  }

  play(name: SfxName): void {
    if (!this.ctx || !this.master || this.mutedFlag) return;
    // Avoid stacking the same sound many times in one instant.
    const now = this.ctx.currentTime;
    if (now - (this.lastPlayed.get(name) ?? -1) < 0.04) return;
    this.lastPlayed.set(name, now);
    try {
      this.recipe(name);
    } catch {
      // A sound failing must never stop the game.
    }
  }

  private recipe(name: SfxName): void {
    switch (name) {
      case 'swing':
        this.noise(0.14, { from: 900, to: 3200, vol: 0.16, q: 0.9 });
        break;
      case 'hit':
        this.tone(190, 0.11, { type: 'square', slideTo: 80, vol: 0.16 });
        this.noise(0.07, { from: 2200, to: 700, vol: 0.14 });
        break;
      case 'pickup':
        this.tone(880, 0.09, { type: 'triangle', vol: 0.16 });
        this.tone(1320, 0.14, { type: 'triangle', vol: 0.16, delay: 0.06 });
        break;
      case 'craft':
        [0, 0.17, 0.34].forEach((d) => {
          this.tone(1500, 0.16, { type: 'triangle', vol: 0.14, delay: d, slideTo: 1100 });
          this.noise(0.05, { from: 4200, to: 2400, vol: 0.14, delay: d });
        });
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, { type: 'triangle', vol: 0.16, delay: 0.52 + i * 0.09 }));
        break;
      case 'hurt':
        this.tone(330, 0.24, { type: 'sawtooth', slideTo: 120, vol: 0.14 });
        break;
      case 'dodge':
        this.noise(0.18, { from: 500, to: 1900, vol: 0.12, q: 0.7 });
        break;
      case 'dragonShot':
        this.tone(520, 0.13, { type: 'square', slideTo: 880, vol: 0.06 });
        this.noise(0.1, { from: 1400, to: 600, vol: 0.06 });
        break;
      case 'enemyShot':
        this.tone(300, 0.18, { type: 'sine', slideTo: 160, vol: 0.14 });
        break;
      case 'enemyDown':
        this.tone(420, 0.2, { type: 'triangle', slideTo: 900, vol: 0.14 });
        this.noise(0.16, { from: 900, to: 300, vol: 0.1 });
        break;
      case 'windup':
        this.tone(260, 0.14, { type: 'triangle', slideTo: 520, vol: 0.08 });
        break;
      case 'chest':
        this.noise(0.1, { from: 500, to: 250, vol: 0.14 });
        [659, 784, 988].forEach((f, i) => this.tone(f, 0.16, { type: 'triangle', vol: 0.15, delay: 0.1 + i * 0.08 }));
        break;
      case 'heal':
        this.tone(660, 0.16, { type: 'sine', slideTo: 990, vol: 0.12 });
        break;
      case 'ui':
        this.tone(700, 0.06, { type: 'triangle', vol: 0.1 });
        break;
      case 'talk':
        this.tone(560, 0.05, { type: 'triangle', vol: 0.07 });
        this.tone(760, 0.06, { type: 'triangle', vol: 0.07, delay: 0.05 });
        break;
      case 'bossGrowl':
        this.tone(90, 0.42, { type: 'sawtooth', slideTo: 60, vol: 0.14, attack: 0.05 });
        this.tone(96, 0.42, { type: 'sawtooth', slideTo: 66, vol: 0.1, attack: 0.05 });
        break;
      case 'bossFire':
        this.noise(0.28, { from: 500, to: 1500, vol: 0.14 });
        this.tone(220, 0.24, { type: 'sawtooth', slideTo: 130, vol: 0.08 });
        break;
      case 'ice':
        this.noise(0.5, { from: 5200, to: 2600, vol: 0.12, q: 2 });
        this.tone(1900, 0.3, { type: 'sine', slideTo: 1300, vol: 0.05 });
        break;
      case 'poison':
        this.tone(180, 0.16, { type: 'sine', slideTo: 90, vol: 0.14 });
        this.tone(320, 0.1, { type: 'sine', slideTo: 520, vol: 0.08, delay: 0.1 });
        break;
      case 'thorns':
        this.noise(0.3, { from: 2600, to: 500, vol: 0.18 });
        this.tone(240, 0.24, { type: 'triangle', slideTo: 480, vol: 0.1, delay: 0.05 });
        break;
      case 'crystal':
        this.noise(0.35, { from: 6000, to: 1800, vol: 0.16, q: 3 });
        [1568, 2093, 2637, 1760].forEach((f, i) => this.tone(f, 0.25, { type: 'triangle', vol: 0.08, delay: i * 0.05 }));
        break;
      case 'clang':
        this.tone(1250, 0.22, { type: 'square', slideTo: 1100, vol: 0.07 });
        this.tone(1870, 0.18, { type: 'triangle', vol: 0.08 });
        this.noise(0.06, { from: 5000, to: 3000, vol: 0.1 });
        break;
      case 'charge':
        this.noise(0.45, { from: 300, to: 900, vol: 0.16, q: 0.8 });
        this.tone(110, 0.4, { type: 'sawtooth', slideTo: 160, vol: 0.08 });
        break;
      case 'bonk':
        this.tone(160, 0.2, { type: 'triangle', slideTo: 60, vol: 0.2 });
        this.noise(0.12, { from: 900, to: 200, vol: 0.14 });
        break;
      case 'swoop':
        this.noise(0.4, { from: 600, to: 3800, vol: 0.12, q: 1.5 });
        this.tone(900, 0.35, { type: 'sine', slideTo: 300, vol: 0.06 });
        break;
      case 'roar':
        this.tone(140, 0.55, { type: 'sawtooth', slideTo: 90, vol: 0.12, attack: 0.04 });
        this.tone(420, 0.3, { type: 'triangle', slideTo: 260, vol: 0.08, delay: 0.05 });
        this.noise(0.5, { from: 700, to: 300, vol: 0.1 });
        break;
      case 'claw':
        [0, 0.05, 0.1].forEach((d) => this.noise(0.09, { from: 3800, to: 1400, vol: 0.14, delay: d, q: 2 }));
        break;
      case 'pounce':
        this.noise(0.3, { from: 500, to: 2400, vol: 0.14 });
        this.tone(220, 0.25, { type: 'triangle', slideTo: 440, vol: 0.08 });
        break;
      case 'checkpoint':
        [523, 784, 1047].forEach((f, i) => this.tone(f, 0.2, { type: 'triangle', vol: 0.12, delay: i * 0.08 }));
        break;
      case 'deeper':
        [784, 659, 523, 392, 330].forEach((f, i) => this.tone(f, 0.45, { type: 'sine', vol: 0.1, delay: i * 0.18 }));
        this.noise(1.2, { from: 3000, to: 400, vol: 0.06, q: 0.6 });
        break;
      case 'defeat':
        [392, 330, 262].forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', vol: 0.14, delay: i * 0.2 }));
        break;
      case 'victory':
        [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) =>
          this.tone(f, i === 6 ? 0.7 : 0.2, { type: 'triangle', vol: 0.17, delay: i * 0.14 }),
        );
        [262, 330, 392].forEach((f) => this.tone(f, 1.1, { type: 'sine', vol: 0.07, delay: 0.84 }));
        break;
    }
  }
}

export const sfx = new Sfx();
