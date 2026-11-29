/** The player's knight: movement, sword swings, dodging and getting hurt. */
import Phaser from 'phaser';
import { KNIGHT } from '../config';
import { SLASH_ORIGIN_X, SLASH_RADIUS, SWORD_ORIGIN_X, knightKeys, slashKey, swordKey } from '../art/characters';
import { fitArt } from '../art/overrides';
import { sfx } from '../audio/sfx';
import type { GameScene } from '../scenes/GameScene';
import { currentWeapon, takeDamage } from '../state/gameState';

const SWING_TIME = 0.16;
const KNOCK_TIME = 0.18;
/** The knight's position is the feet; the chest is this far above. */
const CHEST = -26;

export class Knight {
  readonly body: Phaser.Types.Physics.Arcade.ImageWithDynamicBody;
  dead = false;
  facing = 1;

  private readonly scene: GameScene;
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly sword: Phaser.GameObjects.Image;
  private readonly swordGlow: Phaser.GameObjects.Image;
  private readonly slash: Phaser.GameObjects.Image;
  private readonly dodgeBar: Phaser.GameObjects.Graphics;
  private readonly frames: [string, string];
  private readonly baseScale: number;

  private lastDir = { x: 0, y: 1 };
  private swingCd = 0;
  private swingT = 0;
  private swingAngle = 0;
  private swingSide = 1;
  private dodgeCd = 0;
  private dodgeT = 0;
  private dodgeDir = { x: 0, y: 1 };
  private invuln = 0;
  private slowT = 0;
  private knockT = 0;
  private knock = { x: 0, y: 0 };
  private flashT = 0;
  private walkT = 0;
  private frame = 0;
  private ghostT = 0;
  private clock = 0;
  private shownTier = -1;

  constructor(scene: GameScene, x: number, y: number) {
    this.scene = scene;
    this.frames = knightKeys(scene, scene.state.look);

    this.body = scene.physics.add.image(x, y, 'px').setVisible(false);
    this.body.body.setSize(26, 18, true);
    this.body.setCollideWorldBounds(true);

    this.shadow = scene.add.image(x, y, 'shadow').setDepth(-50);
    this.sprite = scene.add.image(x, y, this.frames[0]).setOrigin(0.5, 0.96);
    this.baseScale = fitArt(this.sprite, 80);
    this.swordGlow = scene.add
      .image(x, y, 'glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0xff9a3d)
      .setScale(0.55)
      .setAlpha(0.5)
      .setVisible(false);
    this.sword = scene.add.image(x, y, swordKey(scene, 0)).setOrigin(SWORD_ORIGIN_X, 0.5);
    this.slash = scene.add.image(x, y, slashKey(scene, 0)).setOrigin(SLASH_ORIGIN_X, 0.5).setAlpha(0);
    this.dodgeBar = scene.add.graphics();
    this.refreshWeapon();
    this.syncVisuals();
  }

  get x(): number {
    return this.body.x;
  }
  get y(): number {
    return this.body.y;
  }
  get chestY(): number {
    return this.body.y + CHEST;
  }
  get isDodging(): boolean {
    return this.dodgeT > 0;
  }
  get isSlowed(): boolean {
    return this.slowT > 0;
  }

  /** Show the right sword for the current weapon. */
  refreshWeapon(): void {
    const tier = this.scene.state.weaponTier;
    if (tier === this.shownTier) return;
    this.shownTier = tier;
    this.sword.setTexture(swordKey(this.scene, tier));
    this.slash.setTexture(slashKey(this.scene, tier));
    this.swordGlow.setVisible(tier >= 2).setTint(tier >= 3 ? 0x7df9ff : 0xff9a3d);
  }

  update(dt: number): void {
    const controls = this.scene.controls;
    this.clock += dt;
    if (this.dead) {
      this.body.setVelocity(0, 0);
      controls.takeAttack();
      controls.dodgePressed();
      return;
    }

    this.swingCd = Math.max(0, this.swingCd - dt);
    this.swingT = Math.max(0, this.swingT - dt);
    this.dodgeCd = Math.max(0, this.dodgeCd - dt);
    this.dodgeT = Math.max(0, this.dodgeT - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.slowT = Math.max(0, this.slowT - dt);
    this.knockT = Math.max(0, this.knockT - dt);
    this.flashT = Math.max(0, this.flashT - dt);

    const mv = controls.move();
    const moving = mv.x !== 0 || mv.y !== 0;
    if (moving) this.lastDir = mv;

    if (controls.dodgePressed() && this.dodgeCd <= 0 && this.dodgeT <= 0) {
      this.dodgeT = KNIGHT.dodgeTime;
      this.dodgeCd = KNIGHT.dodgeCooldown;
      this.dodgeDir = { ...this.lastDir };
      this.knockT = 0;
      sfx.play('dodge');
    }

    let vx = 0;
    let vy = 0;
    if (this.dodgeT > 0) {
      vx = this.dodgeDir.x * KNIGHT.dodgeSpeed;
      vy = this.dodgeDir.y * KNIGHT.dodgeSpeed;
    } else if (this.knockT > 0) {
      const k = this.knockT / KNOCK_TIME;
      vx = this.knock.x * KNIGHT.knockback * k;
      vy = this.knock.y * KNIGHT.knockback * k;
    } else {
      const speed = KNIGHT.speed * (this.slowT > 0 ? KNIGHT.slowFactor : 1);
      vx = mv.x * speed;
      vy = mv.y * speed;
    }
    this.body.setVelocity(vx, vy);

    const attack = controls.takeAttack();
    if (attack && this.swingCd <= 0 && this.dodgeT <= 0) {
      let angle: number;
      if (attack === 'mouse') {
        const p = controls.pointerWorld();
        angle = Math.atan2(p.y - this.chestY, p.x - this.x);
      } else {
        angle = Math.atan2(this.lastDir.y, this.lastDir.x);
      }
      this.swing(angle);
    }

    if (this.swingT > 0) {
      const c = Math.cos(this.swingAngle);
      if (Math.abs(c) > 0.15) this.facing = c > 0 ? 1 : -1;
    } else if (mv.x !== 0) {
      this.facing = mv.x > 0 ? 1 : -1;
    }

    if (moving && this.dodgeT <= 0) {
      this.walkT += dt;
      if (this.walkT > 0.15) {
        this.walkT = 0;
        this.frame = 1 - this.frame;
        this.sprite.setTexture(this.frames[this.frame]);
      }
    }

    if (this.dodgeT > 0) {
      this.ghostT -= dt;
      if (this.ghostT <= 0) {
        this.ghostT = 0.045;
        this.spawnGhost();
      }
    }
  }

  private swing(angle: number): void {
    const weapon = currentWeapon(this.scene.state);
    this.swingCd = weapon.cooldown;
    this.swingT = SWING_TIME;
    this.swingAngle = angle;
    this.swingSide = -this.swingSide;
    sfx.play('swing');

    this.scene.tweens.killTweensOf(this.slash);
    this.slash
      .setPosition(this.x, this.chestY)
      .setRotation(angle - 0.25 * this.swingSide)
      .setScale(weapon.range / SLASH_RADIUS)
      .setAlpha(0.95)
      .setDepth(this.y + 60);
    this.scene.tweens.add({
      targets: this.slash,
      alpha: 0,
      rotation: angle + 0.25 * this.swingSide,
      duration: 170,
      ease: 'Quad.easeOut',
    });

    this.scene.resolveSwing(this.x, this.chestY, angle, weapon);
  }

  private spawnGhost(): void {
    const ghost = this.scene.add
      .image(this.sprite.x, this.sprite.y, this.sprite.texture.key)
      .setOrigin(0.5, 0.96)
      .setScale(this.sprite.scaleX, this.sprite.scaleY)
      .setFlipX(this.sprite.flipX)
      .setTint(0x35e0d0)
      .setAlpha(0.45)
      .setDepth(this.sprite.depth - 1);
    this.scene.tweens.add({ targets: ghost, alpha: 0, duration: 220, onComplete: () => ghost.destroy() });
  }

  /** Returns true if the hit landed (false while dodging or still safe from the last hit). */
  takeHit(amount: number, fromX: number, fromY: number): boolean {
    if (this.dead || this.invuln > 0 || this.dodgeT > 0 || amount <= 0) return false;
    const knockedOut = takeDamage(this.scene.state, amount);
    this.invuln = KNIGHT.hurtInvulnerable;
    this.flashT = 0.1;
    const dx = this.x - fromX;
    const dy = this.y - fromY;
    const len = Math.hypot(dx, dy) || 1;
    this.knock = { x: dx / len, y: dy / len };
    this.knockT = KNOCK_TIME;
    sfx.play('hurt');
    this.scene.cameras.main.shake(110, 0.004);
    if (knockedOut) this.fall();
    return true;
  }

  applySlow(seconds: number): void {
    if (this.dead) return;
    this.slowT = Math.max(this.slowT, seconds);
  }

  private fall(): void {
    this.dead = true;
    this.body.setVelocity(0, 0);
    this.sword.setVisible(false);
    this.swordGlow.setVisible(false);
    this.dodgeBar.clear();
    this.scene.tweens.add({ targets: this.sprite, angle: 90 * this.facing, duration: 420, ease: 'Bounce.easeOut' });
    this.scene.onKnightDown();
  }

  /** Stand back up at a new spot with all timers cleared. */
  revive(x: number, y: number): void {
    this.dead = false;
    this.body.body.reset(x, y);
    this.scene.tweens.killTweensOf(this.sprite);
    this.sprite.setAngle(0);
    this.sword.setVisible(true);
    this.swordGlow.setVisible(this.scene.state.weaponTier >= 2);
    this.swingCd = 0;
    this.swingT = 0;
    this.dodgeCd = 0;
    this.dodgeT = 0;
    this.slowT = 0;
    this.knockT = 0;
    this.flashT = 0;
    this.invuln = 1.5;
    this.facing = 1;
    this.lastDir = { x: 0, y: 1 };
    this.scene.controls.clearPresses();
    this.syncVisuals();
  }

  /** Move the pictures to match the physics body. Called after physics each frame. */
  syncVisuals(): void {
    const x = this.body.x;
    const y = this.body.y;
    const feetY = y + 10;
    const depth = feetY;

    this.shadow.setPosition(x, feetY - 2);
    this.sprite.setPosition(x, feetY).setFlipX(this.facing < 0).setDepth(depth);

    const squashX = this.dodgeT > 0 ? 1.18 : 1;
    const squashY = this.dodgeT > 0 ? 0.82 : 1;
    this.sprite.setScale(this.baseScale * squashX, this.baseScale * squashY);

    if (this.flashT > 0) {
      this.sprite.setTintFill(0xffffff);
    } else if (this.slowT > 0) {
      this.sprite.setTint(0x9fd8ff);
    } else {
      this.sprite.clearTint();
    }
    // A slow, gentle fade while safe after a hit (no fast flashing).
    const safe = this.invuln > 0 && !this.dead;
    this.sprite.setAlpha(safe ? 0.62 + 0.2 * Math.sin(this.clock * 9) : 1);

    let rot: number;
    let sx: number;
    let sy: number;
    if (this.swingT > 0) {
      const p = 1 - this.swingT / SWING_TIME;
      rot = this.swingAngle + (-1.15 + 2.3 * p) * this.swingSide;
      sx = x + Math.cos(rot) * 14;
      sy = y + CHEST + Math.sin(rot) * 14;
    } else {
      rot = this.facing > 0 ? -0.95 : Math.PI + 0.95;
      sx = x + this.facing * 16;
      sy = y - 14;
    }
    this.sword.setPosition(sx, sy).setRotation(rot).setDepth(depth + (Math.sin(rot) > 0.2 ? 1 : -1));
    this.swordGlow.setPosition(sx + Math.cos(rot) * 40, sy + Math.sin(rot) * 40).setDepth(depth + 2);

    this.dodgeBar.clear();
    if (this.dodgeCd > 0 && !this.dead) {
      const p = 1 - this.dodgeCd / KNIGHT.dodgeCooldown;
      this.dodgeBar.setDepth(depth + 3);
      this.dodgeBar.fillStyle(0x07061a, 0.7).fillRoundedRect(x - 20, feetY + 6, 40, 7, 3);
      this.dodgeBar.fillStyle(0x35e0d0, 1).fillRoundedRect(x - 18, feetY + 8, 36 * p, 3, 1.5);
    }
  }
}
