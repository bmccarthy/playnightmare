/**
 * The monster base class and the two forest monsters (the cave monsters are in their own files).
 *
 *   Gloomling - runs up, wiggles (the warning), then pounces in a straight line.
 *   Spitbloom - rooted to the spot, puffs up (the warning), then spits a slow orb.
 */
import Phaser from 'phaser';
import { GLOOMLING, SHARDS, SPITBLOOM } from '../config';
import { gloomlingKeys, spitbloomKeys, type ArtVariant } from '../art/characters';
import { fitArt } from '../art/overrides';
import { sfx } from '../audio/sfx';
import type { EnemyKind } from '../levels/types';
import type { GameScene } from '../scenes/GameScene';

export type { EnemyKind } from '../levels/types';

export abstract class Enemy {
  alive = true;
  hp: number;
  abstract readonly kind: EnemyKind;
  /** How big a target it is for swords and Fireball's shots. */
  abstract readonly radius: number;
  readonly homeX: number;
  readonly homeY: number;

  protected readonly scene: GameScene;
  protected readonly maxHp: number;
  protected flashT = 0;

  protected constructor(scene: GameScene, x: number, y: number, hp: number) {
    this.scene = scene;
    this.homeX = x;
    this.homeY = y;
    this.hp = hp;
    this.maxHp = hp;
  }

  /** The physics body that bumps into walls, or null for monsters that never move or that fly. */
  get physicsBody(): Phaser.Types.Physics.Arcade.ImageWithDynamicBody | null {
    return null;
  }

  /** True while the sword cannot reach it (for example while flying high). */
  get swordProof(): boolean {
    return false;
  }

  /** Feet position. */
  abstract get x(): number;
  abstract get y(): number;
  /** Middle of the body, where hits are measured. */
  abstract get cx(): number;
  abstract get cy(): number;

  abstract update(dt: number): void;
  abstract syncVisuals(): void;
  /** Back to the starting spot with full health (used after the knight is knocked out). */
  abstract reset(): void;
  protected abstract onHurt(fromX: number, fromY: number): void;
  protected abstract removeVisuals(): void;

  /** Return true if a hit from this spot bounces off (armor). */
  protected deflects(_fromX: number, _fromY: number): boolean {
    return false;
  }

  hurt(damage: number, fromX: number, fromY: number): void {
    if (!this.alive) return;
    if (this.deflects(fromX, fromY)) {
      sfx.play('clang');
      this.scene.sparks(this.cx, this.cy, 0xffe066, 4);
      this.scene.onEnemyDeflect(this);
      return;
    }
    this.hp -= damage;
    this.flashT = 0.09;
    sfx.play('hit');
    this.scene.sparks(this.cx, this.cy, 0xffffff, 3);
    if (this.hp <= 0) {
      this.alive = false;
      sfx.play('enemyDown');
      this.scene.puff(this.cx, this.cy, 0xc9a8ff, 1.6);
      this.scene.sparks(this.cx, this.cy, 0xff9ad8, 6);
      for (let i = 0; i < SHARDS.perEnemy; i++) {
        this.scene.pickups.spawnShard(this.x, this.y, Math.random() * Math.PI * 2);
      }
      this.removeVisuals();
      this.scene.onEnemyDown(this);
    } else {
      this.onHurt(fromX, fromY);
    }
  }
}

type GloomState = 'idle' | 'chase' | 'windup' | 'lunge' | 'recover' | 'stun' | 'home';

export class Gloomling extends Enemy {
  readonly kind = 'gloomling' as const;
  readonly radius = 20;

  private readonly body: Phaser.Types.Physics.Arcade.ImageWithDynamicBody;
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly bang: Phaser.GameObjects.Image;
  private readonly frames: [string, string];
  private readonly baseScale: number;
  private state: GloomState = 'idle';
  private t = 0;
  private dir = { x: 0, y: 1 };
  private knock = { x: 0, y: 0 };
  private landedHit = false;
  private walkT = 0;
  private frame = 0;
  private clock = Math.random() * 10;
  private faceLeft = false;

  constructor(scene: GameScene, x: number, y: number, variant: ArtVariant) {
    super(scene, x, y, GLOOMLING.health);
    this.frames = gloomlingKeys(scene, variant);
    this.body = scene.physics.add.image(x, y, 'px').setVisible(false);
    this.body.body.setSize(30, 20, true);
    this.body.setCollideWorldBounds(true);
    this.shadow = scene.add.image(x, y, 'shadow').setDepth(-50).setScale(0.8);
    this.sprite = scene.add.image(x, y, this.frames[0]).setOrigin(0.5, 0.94);
    this.baseScale = fitArt(this.sprite, 48);
    this.bang = scene.add.image(x, y, 'bang').setVisible(false);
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
    return this.body.y - 10;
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
    const speed = GLOOMLING.speed * diff.enemySpeed;
    let vx = 0;
    let vy = 0;

    switch (this.state) {
      case 'idle':
        if (!knightSafe && dist < GLOOMLING.aggro) {
          this.state = 'chase';
          scene.onEnemyNoticed(this.kind);
        }
        break;
      case 'chase':
        if (knightSafe || fromHome > GLOOMLING.leash || scene.inSafeZone(this.x, this.y)) {
          this.state = 'home';
        } else if (dist < GLOOMLING.attackRange) {
          this.state = 'windup';
          this.t = GLOOMLING.windup * diff.windup;
          this.dir = { x: dx / dist, y: dy / dist };
          sfx.play('windup');
        } else {
          vx = (dx / dist) * speed;
          vy = (dy / dist) * speed;
        }
        break;
      case 'windup':
        this.t -= dt;
        if (this.t <= 0) {
          this.state = 'lunge';
          this.t = GLOOMLING.lungeTime;
          this.landedHit = false;
        }
        break;
      case 'lunge': {
        const lunge = GLOOMLING.lungeSpeed * diff.enemySpeed;
        vx = this.dir.x * lunge;
        vy = this.dir.y * lunge;
        if (!this.landedHit && Math.hypot(knight.x - this.cx, knight.chestY - this.cy) < 36) {
          if (knight.takeHit(GLOOMLING.damage, this.x, this.y)) this.landedHit = true;
        }
        this.t -= dt;
        if (this.t <= 0) {
          this.state = 'recover';
          this.t = GLOOMLING.recover;
        }
        break;
      }
      case 'recover':
        this.t -= dt;
        if (this.t <= 0) this.state = 'chase';
        break;
      case 'stun':
        this.t -= dt;
        vx = this.knock.x * 240 * Math.max(0, this.t / 0.22);
        vy = this.knock.y * 240 * Math.max(0, this.t / 0.22);
        if (this.t <= 0) this.state = 'chase';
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
          if (!knightSafe && dist < GLOOMLING.aggro * 0.7 && fromHome < GLOOMLING.leash * 0.5) this.state = 'chase';
        }
        break;
      }
    }

    this.body.setVelocity(vx, vy);
    if (this.state === 'chase' || this.state === 'home') {
      if (Math.abs(vx) > 5) this.faceLeft = vx < 0;
      this.walkT += dt;
      if (this.walkT > 0.18) {
        this.walkT = 0;
        this.frame = 1 - this.frame;
        this.sprite.setTexture(this.frames[this.frame]);
      }
    } else if (this.state === 'windup' || this.state === 'lunge') {
      this.faceLeft = this.dir.x < 0;
    }
  }

  protected onHurt(fromX: number, fromY: number): void {
    // Getting hit interrupts whatever it was doing - a reward for attacking first.
    const dx = this.x - fromX;
    const dy = this.y - fromY;
    const len = Math.hypot(dx, dy) || 1;
    this.knock = { x: dx / len, y: dy / len };
    this.state = 'stun';
    this.t = 0.22;
  }

  protected removeVisuals(): void {
    this.body.disableBody(true, true);
    this.sprite.destroy();
    this.shadow.destroy();
    this.bang.destroy();
  }

  reset(): void {
    if (!this.alive) return;
    this.body.body.reset(this.homeX, this.homeY);
    this.hp = this.maxHp;
    this.state = 'idle';
    this.t = 0;
    this.flashT = 0;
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
    if (this.state === 'windup') {
      // Squash down and wiggle: "I am about to pounce!"
      sx = 1.2;
      sy = 0.78;
      ox = Math.sin(this.clock * 34) * 2.5;
      this.sprite.setTint(0xffb0dc);
    } else if (this.state === 'lunge') {
      sx = 0.9;
      sy = 1.15;
    } else if (this.state === 'recover') {
      angle = Math.sin(this.clock * 9) * 9;
    } else if (this.state === 'idle') {
      sy = 1 + Math.sin(this.clock * 2.4) * 0.04;
    }
    if (this.flashT > 0) this.sprite.setTintFill(0xffffff);
    this.sprite
      .setPosition(x + ox, feetY)
      .setScale(this.baseScale * sx, this.baseScale * sy)
      .setAngle(angle)
      .setFlipX(this.faceLeft)
      .setDepth(feetY);
    this.shadow.setPosition(x, feetY - 2);
    this.bang.setVisible(this.state === 'windup').setPosition(x, feetY - 62).setDepth(feetY + 5);
  }
}

type BloomState = 'idle' | 'windup' | 'cooldown';

export class Spitbloom extends Enemy {
  readonly kind = 'spitbloom' as const;
  readonly radius = 22;

  private readonly px: number;
  private readonly py: number;
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly ring: Phaser.GameObjects.Image;
  private readonly frames: [string, string];
  private readonly baseScale: number;
  private readonly variant: ArtVariant;
  private state: BloomState = 'cooldown';
  private t = 0.6 + Math.random();
  private windupTotal = 1;
  private clock = Math.random() * 10;
  private shake = 0;

  constructor(scene: GameScene, x: number, y: number, variant: ArtVariant) {
    super(scene, x, y, SPITBLOOM.health);
    this.px = x;
    this.py = y;
    this.variant = variant;
    this.frames = spitbloomKeys(scene, variant);
    this.shadow = scene.add.image(x, y, 'shadow').setDepth(-50).setScale(0.9);
    this.sprite = scene.add.image(x, y + 6, this.frames[0]).setOrigin(0.5, 0.97).setDepth(y + 6);
    this.baseScale = fitArt(this.sprite, 72);
    this.ring = scene.add.image(x, y - 38, 'ring').setTint(0xd68bff).setVisible(false).setDepth(y + 7);
  }

  get x(): number {
    return this.px;
  }
  get y(): number {
    return this.py;
  }
  get cx(): number {
    return this.px;
  }
  get cy(): number {
    return this.py - 34;
  }

  update(dt: number): void {
    if (!this.alive) return;
    const scene = this.scene;
    const knight = scene.knight;
    this.clock += dt;
    this.flashT = Math.max(0, this.flashT - dt);
    this.shake = Math.max(0, this.shake - dt);

    const dist = Math.hypot(knight.x - this.cx, knight.chestY - this.cy);
    const canSee =
      !knight.dead &&
      dist < SPITBLOOM.range &&
      !scene.inSafeZone(knight.x, knight.y) &&
      scene.hasLineOfSight(this.cx, this.cy, knight.x, knight.chestY);

    switch (this.state) {
      case 'idle':
        if (canSee) {
          this.state = 'windup';
          this.windupTotal = SPITBLOOM.windup * scene.diff.windup;
          this.t = this.windupTotal;
          this.sprite.setTexture(this.frames[1]);
          sfx.play('windup');
          scene.onEnemyNoticed(this.kind);
        }
        break;
      case 'windup':
        this.t -= dt;
        if (this.t <= 0) {
          this.sprite.setTexture(this.frames[0]);
          this.state = 'cooldown';
          this.t = SPITBLOOM.cooldown;
          if (canSee) this.spit();
        }
        break;
      case 'cooldown':
        this.t -= dt;
        if (this.t <= 0) this.state = 'idle';
        break;
    }
  }

  private spit(): void {
    const knight = this.scene.knight;
    const speed = SPITBLOOM.shotSpeed * this.scene.diff.projectileSpeed;
    const a = Math.atan2(knight.chestY - this.cy, knight.x - this.cx);
    this.scene.projectiles.spawn({
      x: this.cx + Math.cos(a) * 20,
      y: this.cy + Math.sin(a) * 20,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: SPITBLOOM.shotLife,
      radius: 11,
      damage: SPITBLOOM.damage,
      team: 'foe',
      texture: this.variant === 'cave' ? 'shot_spit_cave' : 'shot_spit',
      glowTint: this.variant === 'cave' ? 0xff9a3d : 0xc93fff,
    });
    sfx.play('enemyShot');
  }

  protected onHurt(): void {
    this.shake = 0.25;
  }

  protected removeVisuals(): void {
    this.sprite.destroy();
    this.shadow.destroy();
    this.ring.destroy();
  }

  reset(): void {
    if (!this.alive) return;
    this.hp = this.maxHp;
    this.state = 'cooldown';
    this.t = 1 + Math.random();
    this.sprite.setTexture(this.frames[0]);
    this.syncVisuals();
  }

  syncVisuals(): void {
    if (!this.alive) return;
    let scale = 1 + Math.sin(this.clock * 2) * 0.025;
    if (this.state === 'windup') {
      // Puff up while a ring closes in: "I am about to spit!"
      const p = 1 - this.t / this.windupTotal;
      scale = 1 + 0.22 * p;
      this.ring.setVisible(true).setScale(0.95 - 0.55 * p).setAlpha(0.35 + 0.55 * p).setRotation(this.clock * 1.5);
    } else {
      this.ring.setVisible(false);
    }
    const sway = Math.sin(this.clock * 1.7) * 3 + (this.shake > 0 ? Math.sin(this.clock * 60) * 5 : 0);
    if (this.flashT > 0) this.sprite.setTintFill(0xffffff);
    else this.sprite.clearTint();
    this.sprite.setScale(this.baseScale * scale).setAngle(sway);
  }
}
