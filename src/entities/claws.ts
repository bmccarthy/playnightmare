/**
 * Claws: half cat, half dragon, with big sharp claws. It prowls around its den.
 *
 *   Swipe  - when the knight is close. Warning: a red wedge in front of it.
 *   Pounce - when the knight is far. Warning: a red lane where it will leap.
 *            If it misses, it lands dizzy for a while - the best time to hit it!
 *   Fire   - from half health. Warning: a long orange cone.
 *
 * Below a quarter health it gets faster and grumpier. There is always a short rest
 * between attacks so the knight has a turn.
 */
import Phaser from 'phaser';
import { CELL, CLAWS, COLORS } from '../config';
import { clawsArt, kittenKey, type ClawsPose } from '../art/cavern';
import { fitArt } from '../art/overrides';
import { sfx } from '../audio/sfx';
import type { GameScene } from '../scenes/GameScene';
import { inArena } from '../world/layout';
import type { Boss } from './boss';

type ClawsState = 'idle' | 'telegraph' | 'act' | 'recover' | 'dizzy' | 'stagger' | 'dead';
type Attack = 'swipe' | 'pounce' | 'fire';

/** Height of the body above the feet, where hits are measured. */
const BODY_Y = -72;

export class Claws implements Boss {
  readonly name = CLAWS.name;
  readonly nickname = 'Claws';
  readonly marks = [CLAWS.fireAt, CLAWS.frenzyAt];
  readonly radius = 80;
  alive = true;
  active = false;
  hp: number;
  readonly maxHp: number;
  readonly blocker: Phaser.Types.Physics.Arcade.ImageWithDynamicBody;

  private readonly scene: GameScene;
  private readonly homeX: number;
  private readonly homeY: number;
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly glow: Phaser.GameObjects.Image;
  private readonly fx: Phaser.GameObjects.Graphics;
  private readonly poses: Record<ClawsPose, string>;
  private readonly whole: string | null;
  private readonly baseScale: number;
  private readonly stars: Phaser.GameObjects.Image[];

  private state: ClawsState = 'idle';
  private attack: Attack = 'pounce';
  private t = 0;
  private total = 1;
  private aim = Math.PI / 2;
  private from = { x: 0, y: 0 };
  private to = { x: 0, y: 0 };
  private landedHit = false;
  private fireOn = false;
  private frenzy = false;
  private forcedNext: Attack | null = null;
  private saidDizzy = false;
  private secondPounce = false;
  private prowlSide = 1;
  private facing = -1;
  private emberT = 0;
  private flashT = 0;
  private clock = 0;

  constructor(scene: GameScene, x: number, y: number) {
    this.scene = scene;
    this.homeX = x;
    this.homeY = y;
    this.maxHp = CLAWS.health[scene.state.difficulty];
    this.hp = this.maxHp;

    const art = clawsArt(scene);
    this.poses = art.poses;
    this.whole = art.whole;
    this.blocker = scene.physics.add.image(x, y - 26, 'px').setVisible(false);
    this.blocker.body.setSize(150, 52, true);
    this.blocker.setImmovable(true);

    this.fx = scene.add.graphics().setDepth(-80);
    this.shadow = scene.add.image(x, y, 'shadow').setDepth(-50).setScale(3.6, 2.1);
    this.glow = scene.add.image(x, y, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(COLORS.clawsOrange).setAlpha(0).setScale(2.4);
    this.sprite = scene.add.image(x, y, this.whole ?? this.poses.idle0).setOrigin(0.5, 0.94);
    this.baseScale = fitArt(this.sprite, 220);
    this.stars = [0, 1, 2, 3].map(() => scene.add.image(x, y, 'spark').setTint(0xffe066).setScale(0.6).setVisible(false));
    this.syncVisuals();
  }

  /** Feet position. */
  get x(): number {
    return this.blocker.x;
  }
  get y(): number {
    return this.blocker.y + 26;
  }
  get cx(): number {
    return this.x;
  }
  get cy(): number {
    return this.y + BODY_Y;
  }
  get healthFraction(): number {
    return Math.max(0, this.hp / this.maxHp);
  }

  private get speedMul(): number {
    return this.frenzy ? CLAWS.frenzySpeed : 1;
  }

  /** Keep Claws inside its den, a little away from the walls (pounces may reach a bit further). */
  private insideDen(px: number, py: number, shrink = 0.84): boolean {
    return inArena(this.scene.level.arena, { x: px / CELL, y: py / CELL }, shrink);
  }

  activate(): void {
    if (!this.alive || this.active) return;
    this.active = true;
    this.state = 'idle';
    this.t = CLAWS.firstAttackDelay;
    sfx.play('roar');
  }

  deactivate(): void {
    if (!this.active) return;
    this.active = false;
    this.fx.clear();
    this.state = this.alive ? 'idle' : 'dead';
    this.blocker.setVelocity(0, 0);
  }

  resetFight(): void {
    this.fx.clear();
    if (!this.alive) return;
    this.hp = this.maxHp;
    this.active = false;
    this.state = 'idle';
    this.t = CLAWS.firstAttackDelay;
    this.fireOn = false;
    this.frenzy = false;
    this.forcedNext = null;
    this.blocker.body.reset(this.homeX, this.homeY - 26);
    this.syncVisuals();
  }

  hurt(damage: number): void {
    if (!this.alive) return;
    this.hp = Math.max(0, this.hp - damage);
    this.flashT = 0.08;
    sfx.play('hit');
    this.scene.sparks(this.cx + (Math.random() - 0.5) * 60, this.cy, 0xffffff, 3);
    if (this.hp <= 0) {
      this.defeat();
      return;
    }
    const f = this.healthFraction;
    if (!this.fireOn && f <= CLAWS.fireAt) {
      // Claws spreads its wings and roars: a free turn for the knight, then fire breath.
      this.fireOn = true;
      this.fx.clear();
      this.forcedNext = 'fire';
      this.state = 'stagger';
      this.t = CLAWS.stagger;
      this.blocker.setVelocity(0, 0);
      sfx.play('roar');
      this.scene.onBossPhase('fire');
    } else if (!this.frenzy && f <= CLAWS.frenzyAt) {
      this.frenzy = true;
      this.scene.onBossPhase('frenzy');
    }
  }

  private defeat(): void {
    this.alive = false;
    this.active = false;
    this.state = 'dead';
    this.fx.clear();
    this.blocker.disableBody(true, true);
    const scene = this.scene;
    for (const s of this.stars) s.setVisible(false);
    this.glow.setAlpha(0);
    this.sprite.clearTint();
    scene.puff(this.cx, this.cy, 0xffffff, 5);
    scene.sparks(this.cx, this.cy, 0xffe066, 14);
    scene.tweens.add({
      targets: [this.sprite, this.shadow],
      scale: 0.2,
      alpha: 0,
      duration: 900,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this.sprite.setVisible(false);
        this.shadow.setVisible(false);
      },
    });
    const kx = this.x;
    const ky = this.y - 10;
    const kitten = scene.add.image(kx, ky, kittenKey(scene)).setDepth(ky).setScale(0).setOrigin(0.5, 0.85);
    scene.tweens.add({ targets: kitten, scale: 1, delay: 700, duration: 500, ease: 'Back.easeOut' });
    const zzz = scene.add
      .text(kx + 50, ky - 80, 'z z z', { fontFamily: 'Georgia, serif', fontSize: '26px', fontStyle: 'italic', color: '#c8fdff' })
      .setDepth(ky + 1)
      .setAlpha(0);
    scene.tweens.add({ targets: zzz, alpha: 0.9, y: ky - 94, delay: 1300, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    scene.onBossDefeated();
  }

  update(dt: number): void {
    this.clock += dt;
    this.flashT = Math.max(0, this.flashT - dt);
    if (!this.alive) return;

    const knight = this.scene.knight;
    let vx = 0;
    let vy = 0;
    if (this.active) {
      switch (this.state) {
        case 'idle': {
          // Prowl: circle around the knight at a respectful distance.
          const dx = this.x - knight.x;
          const dy = this.y - knight.y;
          const d = Math.hypot(dx, dy) || 1;
          if (Math.random() < dt * 0.4) this.prowlSide = -this.prowlSide;
          const want = 250;
          const tx = knight.x + (dx / d) * want - (dy / d) * 90 * this.prowlSide;
          const ty = knight.y + (dy / d) * want + (dx / d) * 90 * this.prowlSide;
          const mx = tx - this.x;
          const my = ty - this.y;
          const md = Math.hypot(mx, my);
          if (md > 24) {
            const speed = CLAWS.prowlSpeed * this.speedMul;
            vx = (mx / md) * speed;
            vy = (my / md) * speed;
          }
          this.facing = knight.x < this.x ? -1 : 1;
          this.t -= dt;
          if (this.t <= 0 && !knight.dead) this.startAttack(this.pickAttack());
          break;
        }
        case 'telegraph':
          this.t -= dt;
          this.trackKnight();
          if (this.attack === 'swipe') {
            // Creep forward while raising the paw.
            const speed = CLAWS.swipe.creep * this.speedMul;
            vx = Math.cos(this.aim) * speed;
            vy = Math.sin(this.aim) * speed;
          }
          if (this.t <= 0) this.unleash();
          break;
        case 'act':
          if (this.attack === 'pounce') {
            const v = this.updatePounce(dt);
            vx = v.x;
            vy = v.y;
          } else {
            this.t -= dt;
            this.updateFire(dt);
            if (this.t <= 0) this.rest();
          }
          break;
        case 'recover':
          this.t -= dt;
          if (this.t <= 0) this.rest();
          break;
        case 'dizzy':
          this.t -= dt;
          if (this.t <= 0) {
            this.state = 'idle';
            this.t = this.gap() * 0.6;
          }
          break;
        case 'stagger':
          this.t -= dt;
          if (this.t <= 0) {
            this.state = 'idle';
            this.t = 0.4;
          }
          break;
        case 'dead':
          break;
      }
    }
    // Never leave the den. (A pounce's lane was already checked when it was aimed.)
    const pouncing = this.state === 'act' && this.attack === 'pounce';
    if (!pouncing && !this.insideDen(this.x + vx * dt * 2, this.y + vy * dt * 2)) {
      const hx = this.homeX - this.x;
      const hy = this.homeY - this.y;
      const hd = Math.hypot(hx, hy) || 1;
      vx = (hx / hd) * 80;
      vy = (hy / hd) * 80;
    }
    this.blocker.setVelocity(vx, vy);
    this.drawWarnings();
  }

  private gap(): number {
    return (CLAWS.attackGap * this.scene.diff.bossAttackGap) / (this.frenzy ? 1.4 : 1);
  }

  private pickAttack(): Attack {
    if (this.forcedNext) {
      const a = this.forcedNext;
      this.forcedNext = null;
      return a;
    }
    const knight = this.scene.knight;
    const d = Math.hypot(knight.x - this.x, knight.y - this.y);
    if (d < CLAWS.swipe.range) return 'swipe';
    if (this.fireOn && Math.random() < 0.45) return 'fire';
    return 'pounce';
  }

  private settings(a: Attack): { telegraph: number; aimUntil: number } {
    return a === 'swipe' ? CLAWS.swipe : a === 'pounce' ? CLAWS.pounce : CLAWS.fire;
  }

  private startAttack(a: Attack): void {
    this.attack = a;
    this.state = 'telegraph';
    this.total = (this.settings(a).telegraph * this.scene.diff.windup) / (this.frenzy ? 1.15 : 1);
    this.t = this.total;
    this.trackKnight(true);
    sfx.play(a === 'fire' ? 'roar' : 'windup');
  }

  private mouth(): { x: number; y: number } {
    return { x: this.x + this.facing * 70, y: this.y - 92 };
  }

  /** Follow the knight for the first part of the warning, then lock in. */
  private trackKnight(force = false): void {
    if (!force && this.t <= this.total * (1 - this.settings(this.attack).aimUntil)) return;
    const knight = this.scene.knight;
    this.facing = knight.x < this.x ? -1 : 1;
    if (this.attack === 'fire') {
      const m = this.mouth();
      this.aim = Math.atan2(knight.y - m.y, knight.x - m.x);
      return;
    }
    this.aim = Math.atan2(knight.y - this.y, knight.x - this.x);
    if (this.attack === 'pounce') {
      const d = Math.hypot(knight.x - this.x, knight.y - this.y);
      let reach = 0;
      const want = Math.min(CLAWS.pounce.maxDistance, d + 70);
      for (let s = 16; s <= want; s += 16) {
        if (!this.insideDen(this.x + Math.cos(this.aim) * s, this.y + Math.sin(this.aim) * s, 0.95)) break;
        reach = s;
      }
      this.from = { x: this.x, y: this.y };
      this.to = { x: this.x + Math.cos(this.aim) * reach, y: this.y + Math.sin(this.aim) * reach };
    }
  }

  private unleash(): void {
    const scene = this.scene;
    const knight = scene.knight;
    if (this.attack === 'swipe') {
      sfx.play('claw');
      this.clawMarks();
      if (!knight.dead && this.inSwipe(knight.x, knight.y)) knight.takeHit(CLAWS.swipe.damage, this.x, this.y);
      this.state = 'recover';
      this.t = CLAWS.swipe.recover;
    } else if (this.attack === 'pounce') {
      this.state = 'act';
      this.landedHit = false;
      this.from = { x: this.x, y: this.y };
      sfx.play('pounce');
    } else {
      this.state = 'act';
      this.t = CLAWS.fire.breathTime;
      this.landedHit = false;
      sfx.play('bossFire');
    }
  }

  private inSwipe(px: number, py: number): boolean {
    const dx = px - this.x;
    const dy = py - (this.y - 20);
    if (Math.hypot(dx, dy) > CLAWS.swipe.reach) return false;
    return Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - this.aim)) <= (CLAWS.swipe.halfAngleDeg * Math.PI) / 180;
  }

  private inFire(px: number, py: number): boolean {
    const m = this.mouth();
    const dx = px - m.x;
    const dy = py - m.y;
    if (Math.hypot(dx, dy) > CLAWS.fire.length) return false;
    return Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - this.aim)) <= (CLAWS.fire.halfAngleDeg * Math.PI) / 180;
  }

  private updatePounce(dt: number): { x: number; y: number } {
    const knight = this.scene.knight;
    const total = Math.hypot(this.to.x - this.from.x, this.to.y - this.from.y);
    const done = Math.hypot(this.x - this.from.x, this.y - this.from.y);
    if (!this.landedHit && !knight.dead && Math.hypot(knight.x - this.x, knight.y - this.y) < 78) {
      if (knight.takeHit(CLAWS.pounce.damage, this.x, this.y)) this.landedHit = true;
    }
    const speed = CLAWS.pounce.speed * this.speedMul;
    if (done + speed * dt >= total) {
      // One last check where it lands.
      if (!this.landedHit && !knight.dead && Math.hypot(knight.x - this.to.x, knight.y - this.to.y) < 78) {
        if (knight.takeHit(CLAWS.pounce.damage, this.x, this.y)) this.landedHit = true;
      }
      this.blocker.body.reset(this.to.x, this.to.y - 26);
      this.land(this.landedHit);
      return { x: 0, y: 0 };
    }
    return { x: Math.cos(this.aim) * speed, y: Math.sin(this.aim) * speed };
  }

  private land(hit: boolean): void {
    this.scene.puff(this.x, this.y, 0x8f88b8, 2.2);
    this.scene.cameras.main.shake(120, 0.004);
    sfx.play('bonk');
    if (hit) {
      this.state = 'recover';
      this.t = CLAWS.pounce.recover;
      this.secondPounce = false;
    } else if (this.frenzy && !this.secondPounce && Math.random() < CLAWS.pounce.doubleChance) {
      // Grumpy: straight into another pounce (with its own warning).
      this.secondPounce = true;
      this.startAttack('pounce');
    } else {
      this.secondPounce = false;
      this.state = 'dizzy';
      this.t = CLAWS.pounce.dizzy * this.scene.diff.windup;
      if (!this.saidDizzy) {
        this.saidDizzy = true;
        this.scene.onBossPhase('dizzy');
      }
    }
  }

  private updateFire(dt: number): void {
    const scene = this.scene;
    const knight = scene.knight;
    if (!this.landedHit && !knight.dead && !knight.isDodging && this.inFire(knight.x, knight.y)) {
      const m = this.mouth();
      if (knight.takeHit(CLAWS.fire.damage, m.x, m.y)) this.landedHit = true;
    }
    this.emberT -= dt;
    if (this.emberT <= 0) {
      this.emberT = 0.04;
      const m = this.mouth();
      const half = (CLAWS.fire.halfAngleDeg * Math.PI) / 180;
      const a = this.aim + (Math.random() * 2 - 1) * half * 0.85;
      const d = CLAWS.fire.length * (0.5 + Math.random() * 0.5);
      const ember = scene.add
        .image(m.x, m.y, 'shot_dragon')
        .setDepth(90000)
        .setScale(0.6 + Math.random() * 0.8)
        .setTint(Math.random() < 0.5 ? COLORS.clawsOrange : 0xffe066);
      scene.tweens.add({
        targets: ember,
        x: m.x + Math.cos(a) * d,
        y: m.y + Math.sin(a) * d,
        alpha: 0,
        scale: 1.6,
        duration: 420,
        onComplete: () => ember.destroy(),
      });
    }
  }

  /** Three claw scratches in the air after a swipe. */
  private clawMarks(): void {
    const scene = this.scene;
    const g = scene.add.graphics().setDepth(90000);
    const cx = this.x + Math.cos(this.aim) * 90;
    const cy = this.y - 30 + Math.sin(this.aim) * 90;
    const n = { x: Math.cos(this.aim + Math.PI / 2), y: Math.sin(this.aim + Math.PI / 2) };
    const along = { x: Math.cos(this.aim), y: Math.sin(this.aim) };
    g.lineStyle(7, 0xffffff, 0.95);
    for (const k of [-1, 0, 1]) {
      const ox = cx + n.x * k * 22;
      const oy = cy + n.y * k * 22;
      g.lineBetween(ox - along.x * 40 - n.x * 30, oy - along.y * 40 - n.y * 30, ox + along.x * 40 + n.x * 30, oy + along.y * 40 + n.y * 30);
    }
    scene.tweens.add({ targets: g, alpha: 0, duration: 320, onComplete: () => g.destroy() });
  }

  private rest(): void {
    this.state = 'idle';
    this.t = this.gap();
  }

  private drawWarnings(): void {
    const g = this.fx;
    g.clear();
    const breathing = this.state === 'act' && this.attack === 'fire';
    if (this.state !== 'telegraph' && !breathing) return;
    const p = breathing ? 1 : 1 - this.t / this.total;
    if (this.attack === 'swipe') {
      const half = (CLAWS.swipe.halfAngleDeg * Math.PI) / 180;
      g.fillStyle(COLORS.clawsRed, 0.16 + 0.26 * p);
      g.slice(this.x, this.y - 20, CLAWS.swipe.reach, this.aim - half, this.aim + half, false);
      g.fillPath();
      g.lineStyle(4, 0xffd0da, 0.5 + 0.4 * p);
      g.slice(this.x, this.y - 20, CLAWS.swipe.reach, this.aim - half, this.aim + half, false);
      g.strokePath();
    } else if (this.attack === 'pounce') {
      const len = Math.hypot(this.to.x - this.from.x, this.to.y - this.from.y);
      const a = this.aim;
      const w = CLAWS.pounce.width / 2;
      const nx = Math.cos(a + Math.PI / 2) * w;
      const ny = Math.sin(a + Math.PI / 2) * w;
      const ex = this.from.x + Math.cos(a) * len;
      const ey = this.from.y + Math.sin(a) * len;
      g.fillStyle(COLORS.clawsRed, 0.12 + 0.22 * p);
      g.fillPoints(
        [
          new Phaser.Math.Vector2(this.from.x + nx, this.from.y + ny),
          new Phaser.Math.Vector2(ex + nx, ey + ny),
          new Phaser.Math.Vector2(ex - nx, ey - ny),
          new Phaser.Math.Vector2(this.from.x - nx, this.from.y - ny),
        ],
        true,
      );
      // Paw prints marching along the lane.
      for (let d = 60; d < len; d += 56) {
        const s = d + ((this.clock * 110) % 56);
        if (s > len) continue;
        const x = this.from.x + Math.cos(a) * s;
        const y = this.from.y + Math.sin(a) * s;
        g.fillStyle(0xffd0da, 0.45 + 0.45 * p);
        g.fillCircle(x, y, 8);
        for (const k of [-1, 0, 1]) g.fillCircle(x + Math.cos(a) * 11 + Math.cos(a + Math.PI / 2) * k * 7, y + Math.sin(a) * 11 + Math.sin(a + Math.PI / 2) * k * 7, 3.5);
      }
      g.lineStyle(3, 0xffd0da, 0.4 + 0.5 * p);
      g.strokeEllipse(ex, ey, 110, 66);
    } else {
      const m = this.mouth();
      const half = (CLAWS.fire.halfAngleDeg * Math.PI) / 180;
      g.fillStyle(breathing ? 0xffe066 : COLORS.clawsOrange, breathing ? 0.45 : 0.14 + 0.22 * p);
      g.slice(m.x, m.y, CLAWS.fire.length, this.aim - half, this.aim + half, false);
      g.fillPath();
      g.lineStyle(4, 0xffe066, 0.5 + 0.4 * p);
      g.slice(m.x, m.y, CLAWS.fire.length, this.aim - half, this.aim + half, false);
      g.strokePath();
    }
  }

  private pose(): ClawsPose {
    switch (this.state) {
      case 'telegraph':
        return this.attack === 'swipe' ? 'swipe' : this.attack === 'pounce' ? 'crouch' : 'roar';
      case 'act':
        return this.attack === 'fire' ? 'roar' : 'swipe';
      case 'dizzy':
        return 'dizzy';
      case 'stagger':
        return 'roar';
      default:
        return Math.floor(this.clock * 2.5) % 2 === 0 ? 'idle0' : 'idle1';
    }
  }

  syncVisuals(): void {
    if (!this.alive) return;
    const x = this.x;
    const y = this.y;
    const key = this.whole ?? this.poses[this.pose()];
    if (this.sprite.texture.key !== key) this.sprite.setTexture(key);
    const wiggle = this.state === 'telegraph' && this.attack === 'pounce' ? Math.sin(this.clock * 32) * 3 : 0;
    const stagger = this.state === 'stagger' ? Math.sin(this.clock * 30) * 3 : 0;
    const breathe = 1 + Math.sin(this.clock * 2.2) * 0.015;
    this.sprite
      .setPosition(x + wiggle + stagger, y)
      .setFlipX(this.facing < 0)
      .setScale(this.baseScale, this.baseScale * breathe)
      .setDepth(y);
    this.shadow.setPosition(x, y - 4);
    if (this.flashT > 0) this.sprite.setTintFill(0xffffff);
    else if (this.state === 'telegraph') this.sprite.setTint(this.attack === 'fire' ? 0xffd8a0 : 0xffc0c8);
    else this.sprite.clearTint();
    const glowing = (this.state === 'telegraph' && this.attack === 'fire') || (this.state === 'act' && this.attack === 'fire');
    const m = this.mouth();
    this.glow.setPosition(m.x, m.y).setDepth(y + 1).setAlpha(glowing ? 0.5 + 0.2 * Math.sin(this.clock * 9) : 0);
    const dizzy = this.state === 'dizzy';
    this.stars.forEach((s, i) => {
      const a = this.clock * 4 + (i * Math.PI) / 2;
      s.setVisible(dizzy)
        .setPosition(x + this.facing * 60 + Math.cos(a) * 36, y - 150 + Math.sin(a) * 10)
        .setDepth(y + 2)
        .setAngle(this.clock * 220);
    });
  }
}
