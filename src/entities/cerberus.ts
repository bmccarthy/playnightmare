/**
 * The three-headed dog.
 *
 *   Pink head  - fireballs. Warning: pink arrows point where they will fly.
 *   Blue head  - icy breath that slows. Warning: a blue cone on the ground.
 *   Green head - poison puddles. Warning: dashed green circles where they will land.
 *
 * The heads wake up one at a time as the dog loses health, and there is always
 * a rest between attacks so the knight has a turn.
 */
import Phaser from 'phaser';
import { BOSS, CELL, COLORS } from '../config';
import { dogArt, puppyKey, type HeadColor } from '../art/characters';
import { fitArt } from '../art/overrides';
import { sfx } from '../audio/sfx';
import type { GameScene } from '../scenes/GameScene';
import type { Boss } from './boss';

type BossState = 'idle' | 'telegraph' | 'breath' | 'stagger' | 'dead';

const HEADS: HeadColor[] = ['pink', 'blue', 'green'];
const HEAD_OFFSET: Record<HeadColor, { x: number; y: number }> = {
  pink: { x: -76, y: -150 },
  blue: { x: 0, y: -180 },
  green: { x: 76, y: -150 },
};
const HEAD_TINT: Record<HeadColor, number> = {
  pink: COLORS.bossPink,
  blue: COLORS.bossBlue,
  green: COLORS.bossGreen,
};

interface Puddle {
  img: Phaser.GameObjects.Image;
  x: number;
  y: number;
  rx: number;
  ry: number;
  life: number;
}

interface Blob {
  img: Phaser.GameObjects.Image;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  t: number;
}

export class Cerberus implements Boss {
  readonly name = BOSS.name;
  readonly nickname = 'the dog';
  readonly marks = [BOSS.blueHeadAt, BOSS.greenHeadAt, BOSS.frenzyAt];
  alive = true;
  active = false;
  hp: number;
  readonly maxHp: number;
  /** How big a target the dog is. */
  readonly radius = 100;
  readonly blocker: Phaser.Types.Physics.Arcade.ImageWithDynamicBody;

  private readonly scene: GameScene;
  private readonly homeX: number;
  private readonly homeY: number;
  private readonly bodyImg: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly heads: Record<HeadColor, Phaser.GameObjects.Image>;
  private readonly headGlow: Record<HeadColor, Phaser.GameObjects.Image>;
  private readonly headFrames: Record<HeadColor, [string, string]>;
  private readonly fx: Phaser.GameObjects.Graphics;
  private rings: Phaser.GameObjects.Image[] = [];
  private puddles: Puddle[] = [];
  private blobs: Blob[] = [];

  private state: BossState = 'idle';
  private t = 0;
  private total = 1;
  private head: HeadColor = 'pink';
  private lastHead: HeadColor | null = null;
  private forcedNext: HeadColor | null = null;
  private unlocked = { blue: false, green: false, frenzy: false };
  private aim = Math.PI / 2;
  private targets: { x: number; y: number }[] = [];
  private breathLanded = false;
  private snowT = 0;
  private flashT = 0;
  private clock = 0;

  constructor(scene: GameScene, x: number, y: number) {
    this.scene = scene;
    this.homeX = x;
    this.homeY = y;
    this.maxHp = BOSS.health[scene.state.difficulty];
    this.hp = this.maxHp;

    const art = dogArt(scene);
    this.headFrames = art.heads;
    this.blocker = scene.physics.add.image(x, y - 34, 'px').setVisible(false);
    this.blocker.body.setSize(190, 68, true);
    this.blocker.setImmovable(true);

    this.fx = scene.add.graphics().setDepth(-80);
    this.shadow = scene.add.image(x, y - 4, 'shadow').setDepth(-50).setScale(4.2, 2.4);
    this.bodyImg = scene.add.image(x, y, art.whole ?? art.body).setOrigin(0.5, 0.96);
    fitArt(this.bodyImg, 300);

    this.heads = {} as Record<HeadColor, Phaser.GameObjects.Image>;
    this.headGlow = {} as Record<HeadColor, Phaser.GameObjects.Image>;
    for (const color of HEADS) {
      this.headGlow[color] = scene.add
        .image(x, y, 'glow')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(HEAD_TINT[color])
        .setScale(1.7)
        .setAlpha(0);
      this.heads[color] = scene.add.image(x, y, art.heads[color][0]).setVisible(art.whole === null);
    }
    this.syncVisuals();
  }

  /** Feet position. */
  get x(): number {
    return this.blocker.x;
  }
  get y(): number {
    return this.blocker.y + 34;
  }
  /** Middle of the body, where hits are measured. */
  get cx(): number {
    return this.x;
  }
  get cy(): number {
    return this.y - 84;
  }
  get healthFraction(): number {
    return Math.max(0, this.hp / this.maxHp);
  }
  get hazardCount(): number {
    return this.puddles.length + this.blobs.length + this.rings.length;
  }

  private mouth(color: HeadColor): { x: number; y: number } {
    return { x: this.x + HEAD_OFFSET[color].x, y: this.y + HEAD_OFFSET[color].y + 30 };
  }

  private headAwake(color: HeadColor): boolean {
    if (color === 'pink') return true;
    return color === 'blue' ? this.unlocked.blue : this.unlocked.green;
  }

  /** The knight stepped into the clearing: start (or restart) the fight. */
  activate(): void {
    if (!this.alive || this.active) return;
    this.active = true;
    this.state = 'idle';
    this.t = BOSS.firstAttackDelay;
    sfx.play('bossGrowl');
  }

  /** The knight left the clearing: calm down and tidy up the warnings. */
  deactivate(): void {
    if (!this.active) return;
    this.active = false;
    this.cancelAttack();
    this.state = this.alive ? 'idle' : 'dead';
  }

  /** Full health again and every hazard removed (used when the knight retries). */
  resetFight(): void {
    this.clearHazards();
    if (!this.alive) return;
    this.hp = this.maxHp;
    this.active = false;
    this.state = 'idle';
    this.t = BOSS.firstAttackDelay;
    this.lastHead = null;
    this.forcedNext = null;
    this.unlocked = { blue: false, green: false, frenzy: false };
    this.blocker.body.reset(this.homeX, this.homeY - 34);
    this.syncVisuals();
  }

  private cancelAttack(): void {
    this.fx.clear();
    for (const r of this.rings) r.destroy();
    this.rings = [];
    this.targets = [];
    for (const color of HEADS) this.heads[color].setTexture(this.headFrames[color][0]);
  }

  /** Remove warnings, flying blobs and puddles. */
  clearHazards(): void {
    this.cancelAttack();
    for (const p of this.puddles) p.img.destroy();
    this.puddles = [];
    for (const b of this.blobs) b.img.destroy();
    this.blobs = [];
  }

  hurt(damage: number): void {
    if (!this.alive) return;
    this.hp = Math.max(0, this.hp - damage);
    this.flashT = 0.08;
    sfx.play('hit');
    this.scene.sparks(this.cx + (Math.random() - 0.5) * 80, this.cy + 20, 0xffffff, 3);
    if (this.hp <= 0) {
      this.defeat();
      return;
    }
    const f = this.healthFraction;
    if (!this.unlocked.blue && f <= BOSS.blueHeadAt) {
      this.unlocked.blue = true;
      this.wakeHead('blue');
    } else if (!this.unlocked.green && f <= BOSS.greenHeadAt) {
      this.unlocked.green = true;
      this.wakeHead('green');
    } else if (!this.unlocked.frenzy && f <= BOSS.frenzyAt) {
      this.unlocked.frenzy = true;
      this.scene.onBossPhase('frenzy');
    }
  }

  private wakeHead(color: 'blue' | 'green'): void {
    // A new head wakes up: the dog stops to howl, which gives the knight a free turn.
    this.cancelAttack();
    this.forcedNext = color;
    this.state = 'stagger';
    this.t = BOSS.stagger;
    sfx.play('bossGrowl');
    this.scene.onBossPhase(color);
  }

  private defeat(): void {
    this.alive = false;
    this.active = false;
    this.state = 'dead';
    this.clearHazards();
    this.blocker.disableBody(true, true);
    const scene = this.scene;
    const parts = [this.bodyImg, this.shadow, ...HEADS.map((h) => this.heads[h])];
    for (const h of HEADS) this.headGlow[h].setAlpha(0);
    for (const part of parts) part.clearTint();
    scene.puff(this.cx, this.cy, 0xffffff, 5);
    scene.sparks(this.cx, this.cy, 0xffe066, 14);
    scene.tweens.add({
      targets: parts,
      scale: 0.2,
      alpha: 0,
      duration: 900,
      ease: 'Quad.easeIn',
      onComplete: () => {
        for (const part of parts) part.setVisible(false);
      },
    });
    const px = this.x;
    const py = this.y - 20;
    const puppy = scene.add.image(px, py, puppyKey(scene)).setDepth(py).setScale(0).setOrigin(0.5, 0.8);
    scene.tweens.add({ targets: puppy, scale: 1, delay: 700, duration: 500, ease: 'Back.easeOut' });
    const zzz = scene.add
      .text(px + 46, py - 70, 'z z z', { fontFamily: 'Georgia, serif', fontSize: '26px', fontStyle: 'italic', color: '#c8fdff' })
      .setDepth(py + 1)
      .setAlpha(0);
    scene.tweens.add({ targets: zzz, alpha: 0.9, y: py - 84, delay: 1300, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    scene.onBossDefeated();
  }

  update(dt: number): void {
    this.clock += dt;
    this.flashT = Math.max(0, this.flashT - dt);
    if (!this.alive) return;

    this.updateBlobs(dt);
    this.updatePuddles(dt);

    const knight = this.scene.knight;
    let vx = 0;
    if (this.active) {
      if (this.state === 'idle') {
        // Pace slowly sideways to stay roughly in front of the knight.
        const dx = knight.x - this.x;
        if (Math.abs(dx) > 40) vx = Math.sign(dx) * BOSS.paceSpeed;
        const minX = this.homeX - 3.4 * CELL;
        const maxX = this.homeX + 3.4 * CELL;
        if ((this.x <= minX && vx < 0) || (this.x >= maxX && vx > 0)) vx = 0;

        this.t -= dt;
        if (this.t <= 0 && !knight.dead) this.startTelegraph(this.pickHead());
      } else if (this.state === 'telegraph') {
        this.t -= dt;
        // Fire and ice follow the knight for the first part of the warning, then lock in.
        const aimUntil = this.head === 'blue' ? BOSS.ice.aimUntil : BOSS.fire.aimUntil;
        if (this.head !== 'green' && this.t > this.total * (1 - aimUntil)) {
          const m = this.mouth(this.head);
          this.aim = Math.atan2(knight.y - m.y, knight.x - m.x);
        }
        if (this.t <= 0) this.unleash();
      } else if (this.state === 'breath') {
        this.t -= dt;
        this.updateBreath(dt);
        if (this.t <= 0) this.rest();
      } else if (this.state === 'stagger') {
        this.t -= dt;
        if (this.t <= 0) {
          this.state = 'idle';
          this.t = 0.5;
        }
      }
    }
    this.blocker.setVelocity(vx, 0);
    this.drawWarnings();
  }

  private pickHead(): HeadColor {
    if (this.forcedNext) {
      const h = this.forcedNext;
      this.forcedNext = null;
      return h;
    }
    const awake = HEADS.filter((h) => this.headAwake(h));
    const choices = awake.length > 1 ? awake.filter((h) => h !== this.lastHead) : awake;
    return choices[Math.floor(Math.random() * choices.length)];
  }

  private startTelegraph(head: HeadColor): void {
    const knight = this.scene.knight;
    const windup = this.scene.diff.windup;
    this.head = head;
    this.lastHead = head;
    this.state = 'telegraph';
    this.heads[head].setTexture(this.headFrames[head][1]);
    sfx.play('windup');
    const m = this.mouth(head);
    this.aim = Math.atan2(knight.y - m.y, knight.x - m.x);

    if (head === 'pink') {
      this.total = BOSS.fire.telegraph * windup;
    } else if (head === 'blue') {
      this.total = BOSS.ice.telegraph * windup;
    } else {
      this.total = BOSS.poison.telegraph * windup;
      const count = this.unlocked.frenzy ? 3 : 2;
      this.targets = [{ x: knight.x, y: knight.y }];
      let guard = 0;
      while (this.targets.length < count && guard++ < 40) {
        const a = Math.random() * Math.PI * 2;
        const d = 130 + Math.random() * 90;
        const p = { x: knight.x + Math.cos(a) * d, y: knight.y + Math.sin(a) * d };
        const tooClose = this.targets.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < BOSS.poison.radius * 1.5);
        if (!tooClose && !this.scene.isSolidAt(p.x, p.y) && p.y > this.y + 20) this.targets.push(p);
      }
      for (const p of this.targets) {
        const ring = this.scene.add
          .image(p.x, p.y, 'ring')
          .setTint(COLORS.bossGreen)
          .setDepth(-70)
          .setScale(BOSS.poison.radius / 60, (BOSS.poison.radius / 60) * 0.62);
        this.rings.push(ring);
      }
    }
    this.t = this.total;
  }

  private unleash(): void {
    const scene = this.scene;
    const m = this.mouth(this.head);
    if (this.head === 'pink') {
      const speed = BOSS.fire.speed * scene.diff.projectileSpeed;
      const count = this.unlocked.blue ? 3 : 1;
      const spread = (BOSS.fire.spreadDeg * Math.PI) / 180;
      for (let i = 0; i < count; i++) {
        const a = this.aim + (i - (count - 1) / 2) * spread;
        scene.projectiles.spawn({
          x: m.x,
          y: m.y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          life: 3.4,
          radius: 15,
          damage: BOSS.fire.damage,
          team: 'foe',
          texture: 'shot_fire',
          glowTint: COLORS.bossPink,
          faceVelocity: true,
        });
      }
      sfx.play('bossFire');
      this.rest();
    } else if (this.head === 'blue') {
      this.state = 'breath';
      this.t = BOSS.ice.breathTime;
      this.breathLanded = false;
      this.snowT = 0;
      sfx.play('ice');
    } else {
      for (const p of this.targets) {
        const img = scene.add.image(m.x, m.y, 'shot_poison').setDepth(90000);
        this.blobs.push({ img, sx: m.x, sy: m.y, tx: p.x, ty: p.y, t: 0 });
      }
      this.targets = [];
      sfx.play('enemyShot');
      this.rest();
    }
  }

  /** Close the mouth and take a break so the knight gets a turn. */
  private rest(): void {
    this.fx.clear();
    this.heads[this.head].setTexture(this.headFrames[this.head][0]);
    this.state = 'idle';
    let gap = BOSS.attackGap * this.scene.diff.bossAttackGap;
    if (this.unlocked.frenzy) gap *= Math.random() < 0.5 ? 0.4 : 0.85;
    this.t = gap;
  }

  private insideCone(px: number, py: number): boolean {
    const m = this.mouth('blue');
    const dx = px - m.x;
    const dy = py - m.y;
    const dist = Math.hypot(dx, dy);
    if (dist > BOSS.ice.length) return false;
    const diff = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - this.aim));
    return diff <= (BOSS.ice.halfAngleDeg * Math.PI) / 180;
  }

  private updateBreath(dt: number): void {
    const scene = this.scene;
    const knight = scene.knight;
    if (!this.breathLanded && !knight.dead && !knight.isDodging && this.insideCone(knight.x, knight.y)) {
      this.breathLanded = true;
      knight.applySlow(BOSS.ice.slowTime);
      const m = this.mouth('blue');
      if (scene.diff.iceDamage > 0) knight.takeHit(scene.diff.iceDamage, m.x, m.y);
    }
    this.snowT -= dt;
    if (this.snowT <= 0) {
      this.snowT = 0.05;
      const m = this.mouth('blue');
      const half = (BOSS.ice.halfAngleDeg * Math.PI) / 180;
      const a = this.aim + (Math.random() * 2 - 1) * half * 0.9;
      const d = BOSS.ice.length * (0.55 + Math.random() * 0.45);
      const flake = scene.add.image(m.x, m.y, 'snow').setDepth(90000).setScale(0.6 + Math.random() * 0.7);
      scene.tweens.add({
        targets: flake,
        x: m.x + Math.cos(a) * d,
        y: m.y + Math.sin(a) * d,
        alpha: 0,
        angle: 180,
        duration: 480,
        onComplete: () => flake.destroy(),
      });
    }
  }

  private updateBlobs(dt: number): void {
    for (let i = this.blobs.length - 1; i >= 0; i--) {
      const b = this.blobs[i];
      b.t += dt / BOSS.poison.flight;
      const p = Math.min(1, b.t);
      const arc = Math.sin(p * Math.PI) * 110;
      b.img.setPosition(b.sx + (b.tx - b.sx) * p, b.sy + (b.ty - b.sy) * p - arc).setScale(1 + Math.sin(p * Math.PI) * 0.5);
      if (p >= 1) {
        b.img.destroy();
        this.blobs.splice(i, 1);
        this.landPuddle(b.tx, b.ty);
      }
    }
    // Warning rings disappear once every blob has landed.
    if (this.blobs.length === 0 && this.state !== 'telegraph' && this.rings.length > 0) {
      for (const r of this.rings) r.destroy();
      this.rings = [];
    }
  }

  private landPuddle(x: number, y: number): void {
    const scale = BOSS.poison.radius / 66;
    const img = this.scene.add.image(x, y, 'puddle').setDepth(-75).setScale(scale * 0.3).setAlpha(0.95);
    this.scene.tweens.add({ targets: img, scale, duration: 160, ease: 'Back.easeOut' });
    this.puddles.push({ img, x, y, rx: 66 * scale, ry: 40 * scale, life: BOSS.poison.life });
    this.scene.puff(x, y, COLORS.bossGreen, 1.4);
    sfx.play('poison');
  }

  private updatePuddles(dt: number): void {
    const knight = this.scene.knight;
    for (let i = this.puddles.length - 1; i >= 0; i--) {
      const p = this.puddles[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.img.destroy();
        this.puddles.splice(i, 1);
        continue;
      }
      if (p.life < 0.8) p.img.setAlpha(p.life / 0.8);
      const dx = (knight.x - p.x) / p.rx;
      const dy = (knight.y - p.y) / p.ry;
      // The knight's safe time after a hit stops this from hurting every frame.
      if (p.life > 0.3 && dx * dx + dy * dy <= 1) knight.takeHit(BOSS.poison.damage, p.x, p.y);
    }
  }

  private drawWarnings(): void {
    const g = this.fx;
    g.clear();
    if (this.state === 'telegraph') {
      const p = 1 - this.t / this.total;
      if (this.head === 'pink') {
        const m = this.mouth('pink');
        const count = this.unlocked.blue ? 3 : 1;
        const spread = (BOSS.fire.spreadDeg * Math.PI) / 180;
        for (let i = 0; i < count; i++) {
          const a = this.aim + (i - (count - 1) / 2) * spread;
          // A row of arrow heads marching outwards along the path of each fireball.
          for (let k = 0; k < 6; k++) {
            const d = 70 + k * 58 + ((this.clock * 90) % 58);
            const x = m.x + Math.cos(a) * d;
            const y = m.y + Math.sin(a) * d;
            g.fillStyle(COLORS.bossPink, (0.5 + 0.45 * p) * (1 - k / 8));
            g.fillTriangle(
              x + Math.cos(a) * 16,
              y + Math.sin(a) * 16,
              x + Math.cos(a + 2.4) * 14,
              y + Math.sin(a + 2.4) * 14,
              x + Math.cos(a - 2.4) * 14,
              y + Math.sin(a - 2.4) * 14,
            );
          }
        }
      } else if (this.head === 'blue') {
        this.drawCone(0.14 + 0.2 * p, 0.5 + 0.4 * p);
      } else {
        for (const ring of this.rings) {
          ring.setRotation(this.clock * 0.8).setAlpha(0.55 + 0.4 * p);
          g.fillStyle(COLORS.bossGreen, 0.1 + 0.16 * p);
          g.fillEllipse(ring.x, ring.y, BOSS.poison.radius * 2, BOSS.poison.radius * 2 * 0.62);
        }
      }
    } else if (this.state === 'breath') {
      this.drawCone(0.5, 0.9);
    }
  }

  private drawCone(fillAlpha: number, lineAlpha: number): void {
    const g = this.fx;
    const m = this.mouth('blue');
    const half = (BOSS.ice.halfAngleDeg * Math.PI) / 180;
    const len = BOSS.ice.length;
    g.fillStyle(this.state === 'breath' ? 0xd6f2ff : COLORS.bossBlue, fillAlpha);
    g.slice(m.x, m.y, len, this.aim - half, this.aim + half, false);
    g.fillPath();
    g.lineStyle(4, 0xd6f2ff, lineAlpha);
    g.slice(m.x, m.y, len, this.aim - half, this.aim + half, false);
    g.strokePath();
    g.lineStyle(3, 0xd6f2ff, lineAlpha * 0.6);
    for (const f of [0.35, 0.68]) {
      g.beginPath();
      g.arc(m.x, m.y, len * f, this.aim - half, this.aim + half, false);
      g.strokePath();
    }
  }

  /** Move the pictures to match the physics body. Called after physics each frame. */
  syncVisuals(): void {
    if (!this.alive) return;
    const x = this.x;
    const y = this.y;
    const breathe = 1 + Math.sin(this.clock * 2) * 0.012;
    const stagger = this.state === 'stagger' ? Math.sin(this.clock * 30) * 3 : 0;
    this.bodyImg.setPosition(x + stagger, y).setDepth(y).setScale(this.bodyImg.scaleX, this.bodyImg.scaleX * breathe);
    this.shadow.setPosition(x, y - 6);
    if (this.flashT > 0) this.bodyImg.setTintFill(0xffffff);
    else this.bodyImg.clearTint();

    HEADS.forEach((color, i) => {
      const head = this.heads[color];
      const o = HEAD_OFFSET[color];
      const awake = this.headAwake(color);
      const busy = (this.state === 'telegraph' || this.state === 'breath') && this.head === color;
      const bobY = Math.sin(this.clock * 2.2 + i * 1.7) * 4 + (awake ? 0 : 10);
      head.setPosition(x + o.x + stagger, y + o.y + bobY).setDepth(y + 1 + (color === 'blue' ? 1 : 0));
      head.setScale(busy ? 1.14 : 1).setAngle(awake ? Math.sin(this.clock * 1.6 + i) * 3 : (i - 1) * 8);
      if (this.flashT > 0) head.setTintFill(0xffffff);
      else if (!awake) head.setTint(0x8f88b8);
      else head.clearTint();
      this.headGlow[color]
        .setPosition(head.x, head.y)
        .setDepth(y)
        .setAlpha(busy ? 0.4 + 0.2 * Math.sin(this.clock * 6) : 0);
    });
  }
}
