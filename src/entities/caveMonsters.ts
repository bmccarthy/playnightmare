/**
 * The two Crystal Caverns monsters.
 *
 *   Shellback - armored in front. Paws the ground (an arrow shows where it will run), then
 *               charges in a straight line. If it bonks a wall it gets dizzy: hit it then!
 *   Swooper   - flies too high for the sword while it circles. A dashed line shows where it
 *               will dive; after the dive it is stuck on the ground for a moment.
 */
import Phaser from 'phaser';
import { SHELLBACK, SWOOPER, SWORD_REACH_HEIGHT } from '../config';
import { shellbackKeys, swooperKeys } from '../art/cavern';
import { fitArt } from '../art/overrides';
import { sfx } from '../audio/sfx';
import type { GameScene } from '../scenes/GameScene';
import { Enemy } from './enemies';

const WARN_ORANGE = 0xff9a3d;

/** Little stars that circle a dizzy monster's head. */
class DizzyStars {
  private readonly stars: Phaser.GameObjects.Image[];

  constructor(scene: Phaser.Scene) {
    this.stars = [0, 1, 2].map(() => scene.add.image(0, 0, 'spark').setTint(0xffe066).setScale(0.45).setVisible(false));
  }

  show(x: number, y: number, clock: number, depth: number): void {
    this.stars.forEach((s, i) => {
      const a = clock * 5 + (i * Math.PI * 2) / 3;
      s.setVisible(true).setPosition(x + Math.cos(a) * 20, y + Math.sin(a) * 6).setDepth(depth).setAngle(clock * 200);
    });
  }

  hide(): void {
    for (const s of this.stars) s.setVisible(false);
  }

  destroy(): void {
    for (const s of this.stars) s.destroy();
  }
}

// ---------------------------------------------------------------- Shellback

type ShellState = 'idle' | 'walk' | 'aim' | 'charge' | 'dizzy' | 'rest' | 'stun' | 'home';

export class Shellback extends Enemy {
  readonly kind = 'shellback' as const;
  readonly radius = 26;

  private readonly body: Phaser.Types.Physics.Arcade.ImageWithDynamicBody;
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly fx: Phaser.GameObjects.Graphics;
  private readonly stars: DizzyStars;
  private readonly frames: [string, string];
  private readonly baseScale: number;
  private state: ShellState = 'idle';
  private t = 0;
  private total = 1;
  private elapsed = 0;
  private dir = { x: 1, y: 0 };
  private facing = { x: 1, y: 0 };
  private knock = { x: 0, y: 0 };
  private landedHit = false;
  private dustT = 0;
  private walkT = 0;
  private frame = 0;
  private clock = Math.random() * 10;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, SHELLBACK.health);
    this.frames = shellbackKeys(scene);
    this.body = scene.physics.add.image(x, y, 'px').setVisible(false);
    this.body.body.setSize(40, 24, true);
    this.body.setCollideWorldBounds(true);
    this.fx = scene.add.graphics().setDepth(-70);
    this.shadow = scene.add.image(x, y, 'shadow').setDepth(-50).setScale(1.05);
    this.sprite = scene.add.image(x, y, this.frames[0]).setOrigin(0.5, 0.92);
    this.baseScale = fitArt(this.sprite, 56);
    this.stars = new DizzyStars(scene);
  }

  override get physicsBody(): Phaser.Types.Physics.Arcade.ImageWithDynamicBody {
    return this.body;
  }
  get x(): number {
    return this.body.x;
  }
  get y(): number {
    return this.body.y;
  }
  get cx(): number {
    return this.body.x;
  }
  get cy(): number {
    return this.body.y - 14;
  }

  /** The armored front bounces swords and shots, unless it is dizzy. */
  protected override deflects(fromX: number, fromY: number): boolean {
    if (this.state === 'dizzy') return false;
    const toHit = Math.atan2(fromY - this.cy, fromX - this.cx);
    const front = Math.atan2(this.facing.y, this.facing.x);
    return Math.abs(Phaser.Math.Angle.Wrap(toHit - front)) < (SHELLBACK.armorArcDeg * Math.PI) / 360;
  }

  private chargeLength(): number {
    return SHELLBACK.chargeSpeed * this.scene.diff.enemySpeed * SHELLBACK.chargeTime;
  }

  update(dt: number): void {
    if (!this.alive) return;
    const scene = this.scene;
    const knight = scene.knight;
    const diff = scene.diff;
    this.clock += dt;
    this.flashT = Math.max(0, this.flashT - dt);

    const dx = knight.x - this.x;
    const dy = knight.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const fromHome = Math.hypot(this.x - this.homeX, this.y - this.homeY);
    const knightSafe = knight.dead || scene.inSafeZone(knight.x, knight.y);
    const speed = SHELLBACK.speed * diff.enemySpeed;
    let vx = 0;
    let vy = 0;

    switch (this.state) {
      case 'idle':
        if (!knightSafe && dist < SHELLBACK.aggro) {
          this.state = 'walk';
          scene.onEnemyNoticed(this.kind);
        }
        break;
      case 'walk':
        if (knightSafe || fromHome > SHELLBACK.leash || scene.inSafeZone(this.x, this.y)) {
          this.state = 'home';
        } else if (dist < SHELLBACK.chargeFrom && scene.hasLineOfSight(this.x, this.y, knight.x, knight.y)) {
          this.state = 'aim';
          this.total = SHELLBACK.windup * diff.windup;
          this.t = this.total;
          this.dir = { x: dx / dist, y: dy / dist };
          sfx.play('windup');
        } else {
          vx = (dx / dist) * speed;
          vy = (dy / dist) * speed;
          this.facing = { x: dx / dist, y: dy / dist };
        }
        break;
      case 'aim':
        this.t -= dt;
        // It keeps turning towards the knight for the first part of the warning, then locks in.
        if (this.t > this.total * 0.4) this.dir = { x: dx / dist, y: dy / dist };
        this.facing = this.dir;
        this.dustT -= dt;
        if (this.dustT <= 0) {
          this.dustT = 0.14;
          scene.puff(this.x - this.dir.x * 22, this.y + 6, 0x8f88b8, 0.5);
        }
        if (this.t <= 0) {
          this.state = 'charge';
          this.t = SHELLBACK.chargeTime;
          this.elapsed = 0;
          this.landedHit = false;
          sfx.play('charge');
        }
        break;
      case 'charge': {
        this.t -= dt;
        this.elapsed += dt;
        const run = SHELLBACK.chargeSpeed * diff.enemySpeed;
        vx = this.dir.x * run;
        vy = this.dir.y * run;
        if (!this.landedHit && !knight.dead && Math.hypot(knight.x - this.cx, knight.chestY - this.cy) < 40) {
          if (knight.takeHit(SHELLBACK.damage, this.x, this.y)) this.landedHit = true;
        }
        const b = this.body.body;
        const bonked = this.elapsed > 0.06 && (!b.blocked.none || !b.touching.none);
        if (bonked) {
          this.state = 'dizzy';
          this.t = SHELLBACK.dizzy * diff.windup;
          vx = 0;
          vy = 0;
          sfx.play('bonk');
          scene.puff(this.x + this.dir.x * 26, this.cy, 0xc8fdff, 1.2);
          scene.sparks(this.x + this.dir.x * 26, this.cy, 0x7df9ff, 5);
          scene.onShellbackBonk();
        } else if (this.t <= 0 || scene.inSafeZone(this.x + this.dir.x * 40, this.y + this.dir.y * 40)) {
          this.state = 'rest';
          this.t = SHELLBACK.rest;
          vx = 0;
          vy = 0;
        }
        break;
      }
      case 'dizzy':
        this.t -= dt;
        if (this.t <= 0) this.state = 'walk';
        break;
      case 'rest':
        this.t -= dt;
        if (this.t <= 0) this.state = 'walk';
        break;
      case 'stun':
        this.t -= dt;
        vx = this.knock.x * 200 * Math.max(0, this.t / 0.2);
        vy = this.knock.y * 200 * Math.max(0, this.t / 0.2);
        if (this.t <= 0) this.state = 'walk';
        break;
      case 'home': {
        const hx = this.homeX - this.x;
        const hy = this.homeY - this.y;
        const hd = Math.hypot(hx, hy);
        if (hd < 10) {
          this.state = 'idle';
        } else {
          vx = (hx / hd) * speed;
          vy = (hy / hd) * speed;
          this.facing = { x: hx / hd, y: hy / hd };
          if (!knightSafe && dist < SHELLBACK.aggro * 0.7 && fromHome < SHELLBACK.leash * 0.5) this.state = 'walk';
        }
        break;
      }
    }

    this.body.setVelocity(vx, vy);
    if (this.state === 'walk' || this.state === 'home' || this.state === 'charge') {
      this.walkT += dt * (this.state === 'charge' ? 3 : 1);
      if (this.walkT > 0.2) {
        this.walkT = 0;
        this.frame = 1 - this.frame;
        this.sprite.setTexture(this.frames[this.frame]);
      }
    }
    this.drawWarning();
  }

  private drawWarning(): void {
    const g = this.fx;
    g.clear();
    if (this.state !== 'aim') return;
    const p = 1 - this.t / this.total;
    const len = this.chargeLength();
    // Chevrons marching along the path it will charge down, stopping at the first wall.
    for (let d = 40; d < len; d += 46) {
      const x = this.x + this.dir.x * d;
      const y = this.y + this.dir.y * d;
      if (this.scene.isSolidAt(x, y)) break;
      const a = Math.atan2(this.dir.y, this.dir.x);
      const shift = (this.clock * 120) % 46;
      const cx = x + this.dir.x * shift;
      const cy = y + this.dir.y * shift;
      g.fillStyle(WARN_ORANGE, (0.35 + 0.5 * p) * (1 - d / (len * 1.3)));
      g.fillTriangle(
        cx + Math.cos(a) * 14,
        cy + Math.sin(a) * 14,
        cx + Math.cos(a + 2.4) * 13,
        cy + Math.sin(a + 2.4) * 13,
        cx + Math.cos(a - 2.4) * 13,
        cy + Math.sin(a - 2.4) * 13,
      );
    }
  }

  protected onHurt(fromX: number, fromY: number): void {
    // While dizzy it stays dizzy, so every hit counts.
    if (this.state === 'dizzy') return;
    const dx = this.x - fromX;
    const dy = this.y - fromY;
    const len = Math.hypot(dx, dy) || 1;
    this.knock = { x: dx / len, y: dy / len };
    this.state = 'stun';
    this.t = 0.2;
  }

  protected removeVisuals(): void {
    this.body.disableBody(true, true);
    this.sprite.destroy();
    this.shadow.destroy();
    this.fx.destroy();
    this.stars.destroy();
  }

  reset(): void {
    if (!this.alive) return;
    this.body.body.reset(this.homeX, this.homeY);
    this.hp = this.maxHp;
    this.state = 'idle';
    this.t = 0;
    this.flashT = 0;
    this.fx.clear();
    this.syncVisuals();
  }

  syncVisuals(): void {
    if (!this.alive) return;
    const x = this.body.x;
    const feetY = this.body.y + 12;
    let sx = 1;
    let sy = 1;
    let ox = 0;
    let angle = 0;
    this.sprite.clearTint();
    if (this.state === 'aim') {
      // Lean back and shake: "I am about to charge!"
      sx = 1.08;
      sy = 0.9;
      ox = Math.sin(this.clock * 30) * 2;
      this.sprite.setTint(0xffd0a0);
    } else if (this.state === 'charge') {
      sx = 1.1;
      sy = 0.94;
    } else if (this.state === 'dizzy') {
      angle = Math.sin(this.clock * 7) * 10;
    }
    if (this.flashT > 0) this.sprite.setTintFill(0xffffff);
    this.sprite
      .setPosition(x + ox, feetY)
      .setScale(this.baseScale * sx, this.baseScale * sy)
      .setAngle(angle)
      .setFlipX(this.facing.x < 0)
      .setDepth(feetY);
    this.shadow.setPosition(x, feetY - 2);
    if (this.state === 'dizzy') this.stars.show(x, feetY - 58, this.clock, feetY + 5);
    else this.stars.hide();
  }
}

// ---------------------------------------------------------------- Swooper

type SwoopState = 'perch' | 'circle' | 'aim' | 'dive' | 'grounded' | 'rise' | 'home';

export class Swooper extends Enemy {
  readonly kind = 'swooper' as const;
  readonly radius = 22;

  private readonly sprite: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly fx: Phaser.GameObjects.Graphics;
  private readonly stars: DizzyStars;
  private readonly frames: [string, string, string];
  private readonly baseScale: number;
  private gx: number;
  private gy: number;
  /** How high it is flying, in pixels. */
  private h = 40;
  private state: SwoopState = 'perch';
  private t = 0;
  private total = 1;
  private orbit = 0;
  private from = { x: 0, y: 0 };
  private to = { x: 0, y: 0 };
  private landedHit = false;
  private flapT = 0;
  private frame = 0;
  private faceLeft = false;
  private clock = Math.random() * 10;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, SWOOPER.health);
    this.gx = x;
    this.gy = y;
    this.frames = swooperKeys(scene);
    this.fx = scene.add.graphics().setDepth(-70);
    this.shadow = scene.add.image(x, y, 'shadow').setDepth(-50).setScale(0.8);
    this.sprite = scene.add.image(x, y, this.frames[0]).setOrigin(0.5, 0.6);
    this.baseScale = fitArt(this.sprite, 54);
    this.stars = new DizzyStars(scene);
  }

  get x(): number {
    return this.gx;
  }
  get y(): number {
    return this.gy;
  }
  get cx(): number {
    return this.gx;
  }
  get cy(): number {
    return this.gy - this.h - 14;
  }
  override get swordProof(): boolean {
    return this.h > SWORD_REACH_HEIGHT;
  }

  /** Fly towards a spot, sliding along walls instead of flying over them. */
  private flyTowards(tx: number, ty: number, speed: number, dt: number): void {
    const dx = tx - this.gx;
    const dy = ty - this.gy;
    const d = Math.hypot(dx, dy);
    if (d < 2) return;
    const step = Math.min(d, speed * dt);
    const nx = this.gx + (dx / d) * step;
    const ny = this.gy + (dy / d) * step;
    if (!this.scene.isSolidAt(nx, this.gy)) this.gx = nx;
    if (!this.scene.isSolidAt(this.gx, ny)) this.gy = ny;
    if (Math.abs(dx) > 4) this.faceLeft = dx < 0;
  }

  private startCircling(): void {
    this.state = 'circle';
    const [a, b] = SWOOPER.circleTime;
    this.t = a + Math.random() * (b - a);
    const knight = this.scene.knight;
    this.orbit = Math.atan2(this.gy - knight.y, this.gx - knight.x);
  }

  /** Where the dive will end: past the knight, but never into a wall. */
  private aimAt(kx: number, ky: number): void {
    const dx = kx - this.gx;
    const dy = ky - this.gy;
    const d = Math.hypot(dx, dy) || 1;
    const total = d + SWOOPER.diveOvershoot;
    let reach = 0;
    for (let s = 16; s <= total; s += 16) {
      if (this.scene.isSolidAt(this.gx + (dx / d) * s, this.gy + (dy / d) * s)) break;
      reach = s;
    }
    this.from = { x: this.gx, y: this.gy };
    this.to = { x: this.gx + (dx / d) * reach, y: this.gy + (dy / d) * reach };
    this.faceLeft = dx < 0;
  }

  update(dt: number): void {
    if (!this.alive) return;
    const scene = this.scene;
    const knight = scene.knight;
    const diff = scene.diff;
    this.clock += dt;
    this.flashT = Math.max(0, this.flashT - dt);

    const dist = Math.hypot(knight.x - this.gx, knight.y - this.gy);
    const fromHome = Math.hypot(this.gx - this.homeX, this.gy - this.homeY);
    const knightSafe = knight.dead || scene.inSafeZone(knight.x, knight.y);
    const fly = SWOOPER.flySpeed * diff.enemySpeed;
    const rise = (target: number, rate: number) => {
      this.h += Math.sign(target - this.h) * Math.min(Math.abs(target - this.h), rate * dt);
    };

    switch (this.state) {
      case 'perch':
        rise(40 + Math.sin(this.clock * 2) * 6, 60);
        if (!knightSafe && dist < SWOOPER.aggro) {
          this.startCircling();
          scene.onEnemyNoticed(this.kind);
        }
        break;
      case 'circle':
        if (knightSafe || fromHome > SWOOPER.leash) {
          this.state = 'home';
          break;
        }
        this.orbit += dt * (fly / SWOOPER.circleRadius) * 0.8;
        this.flyTowards(
          knight.x + Math.cos(this.orbit) * SWOOPER.circleRadius,
          knight.y + Math.sin(this.orbit) * SWOOPER.circleRadius * 0.75,
          fly,
          dt,
        );
        rise(SWOOPER.height, 120);
        this.t -= dt;
        if (this.t <= 0 && !knight.dead) {
          this.state = 'aim';
          this.total = SWOOPER.windup * diff.windup;
          this.t = this.total;
          this.aimAt(knight.x, knight.y);
          sfx.play('windup');
        }
        break;
      case 'aim':
        this.t -= dt;
        rise(SWOOPER.height + 10, 80);
        // The dive line follows the knight for the first half of the warning, then locks.
        if (this.t > this.total * 0.5) this.aimAt(knight.x, knight.y);
        if (this.t <= 0) {
          this.state = 'dive';
          this.landedHit = false;
          sfx.play('swoop');
        }
        break;
      case 'dive': {
        const total = Math.hypot(this.to.x - this.from.x, this.to.y - this.from.y);
        const done = Math.hypot(this.gx - this.from.x, this.gy - this.from.y);
        const p = total > 0 ? Math.min(1, done / total) : 1;
        this.h = (SWOOPER.height + 10) * (1 - p) ** 1.5 + 4;
        const before = { x: this.gx, y: this.gy };
        this.flyTowards(this.to.x, this.to.y, SWOOPER.diveSpeed * diff.enemySpeed, dt);
        if (!this.landedHit && !knight.dead && this.h < 60 && Math.hypot(knight.x - this.gx, knight.y - this.gy) < 38) {
          if (knight.takeHit(SWOOPER.damage, this.gx, this.gy)) this.landedHit = true;
        }
        const stuck = Math.hypot(this.gx - before.x, this.gy - before.y) < 0.5;
        if (p >= 1 || stuck) {
          this.state = 'grounded';
          this.t = SWOOPER.grounded * diff.windup;
          this.h = 0;
          sfx.play('bonk');
          scene.puff(this.gx, this.gy, 0x8f88b8, 1);
        }
        break;
      }
      case 'grounded':
        this.h = 0;
        this.t -= dt;
        if (this.t <= 0) {
          this.state = 'rise';
          this.t = 0.45;
        }
        break;
      case 'rise':
        rise(SWOOPER.height, 200);
        this.t -= dt;
        if (this.t <= 0) this.startCircling();
        break;
      case 'home':
        this.flyTowards(this.homeX, this.homeY, fly, dt);
        rise(40, 80);
        if (fromHome < 8) this.state = 'perch';
        else if (!knightSafe && dist < SWOOPER.aggro * 0.7 && fromHome < SWOOPER.leash * 0.5) this.startCircling();
        break;
    }

    if (this.state !== 'grounded') {
      this.flapT += dt;
      if (this.flapT > (this.state === 'dive' ? 0.3 : 0.12)) {
        this.flapT = 0;
        this.frame = 1 - this.frame;
      }
    }
    this.drawWarning();
  }

  private drawWarning(): void {
    const g = this.fx;
    g.clear();
    if (this.state !== 'aim') return;
    const p = 1 - this.t / this.total;
    const dx = this.to.x - this.from.x;
    const dy = this.to.y - this.from.y;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;
    // A dashed line on the ground and a ring where the dive ends.
    g.lineStyle(6, 0xff5fb8, 0.35 + 0.55 * p);
    for (let d = 0; d < len; d += 34) {
      const e = Math.min(len, d + 20);
      g.lineBetween(this.from.x + (dx * d) / len, this.from.y + (dy * d) / len, this.from.x + (dx * e) / len, this.from.y + (dy * e) / len);
    }
    g.fillStyle(0xff5fb8, 0.12 + 0.2 * p);
    g.fillEllipse(this.to.x, this.to.y, 70, 44);
    g.lineStyle(3, 0xff9ad8, 0.5 + 0.4 * p);
    g.strokeEllipse(this.to.x, this.to.y, 70, 44);
  }

  protected onHurt(): void {
    // A hit in the air makes it wobble; on the ground it stays stuck.
    if (this.state !== 'grounded') this.h = Math.max(this.h - 10, SWORD_REACH_HEIGHT + 4);
  }

  protected removeVisuals(): void {
    this.sprite.destroy();
    this.shadow.destroy();
    this.fx.destroy();
    this.stars.destroy();
  }

  reset(): void {
    if (!this.alive) return;
    this.gx = this.homeX;
    this.gy = this.homeY;
    this.h = 40;
    this.hp = this.maxHp;
    this.state = 'perch';
    this.t = 0;
    this.flashT = 0;
    this.fx.clear();
    this.syncVisuals();
  }

  syncVisuals(): void {
    if (!this.alive) return;
    const grounded = this.state === 'grounded';
    const key = grounded ? this.frames[2] : this.frames[this.frame];
    if (this.sprite.texture.key !== key) this.sprite.setTexture(key);
    const bob = grounded ? 0 : Math.sin(this.clock * 6) * 3;
    const y = this.gy - this.h + bob;
    let angle = 0;
    if (this.state === 'dive') angle = this.faceLeft ? -25 : 25;
    else if (this.state === 'aim') angle = Math.sin(this.clock * 30) * 4;
    if (this.flashT > 0) this.sprite.setTintFill(0xffffff);
    else if (this.state === 'aim') this.sprite.setTint(0xffb0dc);
    else this.sprite.clearTint();
    // Flying monsters are drawn above walls and trees.
    const depth = grounded ? this.gy + 10 : this.gy + 120 + this.h;
    this.sprite.setPosition(this.gx, y).setScale(this.baseScale).setAngle(angle).setFlipX(this.faceLeft).setDepth(depth);
    const s = 0.9 - Math.min(0.5, this.h / 200);
    this.shadow.setPosition(this.gx, this.gy + 4).setScale(s, s).setAlpha(0.9 - this.h / 220);
    if (grounded) this.stars.show(this.gx, this.gy - 40, this.clock, this.gy + 12);
    else this.stars.hide();
  }
}
