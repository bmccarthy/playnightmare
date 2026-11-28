/** Fireball, the little red dragon who follows the knight and helps in fights. */
import Phaser from 'phaser';
import { COMPANION, FONT } from '../config';
import { dragonKeys } from '../art/characters';
import { fitArt } from '../art/overrides';
import { sfx } from '../audio/sfx';
import type { GameScene } from '../scenes/GameScene';

export class Dragon {
  x: number;
  y: number;
  joined = false;

  private readonly scene: GameScene;
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly glow: Phaser.GameObjects.Image;
  private readonly frames: [string, string];
  private readonly bubble: Phaser.GameObjects.Container;
  private readonly bubbleBg: Phaser.GameObjects.Graphics;
  private readonly bubbleText: Phaser.GameObjects.Text;
  private bubbleT = 0;
  private facing = 1;
  private flapT = 0;
  private frame = 0;
  private bob = 0;
  private shotCd = 1;

  constructor(scene: GameScene, x: number, y: number) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.frames = dragonKeys(scene);
    this.shadow = scene.add.image(x, y, 'shadow').setDepth(-50).setScale(0.7).setAlpha(0.8);
    this.glow = scene.add
      .image(x, y, 'glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0xff7a3d)
      .setScale(0.9)
      .setAlpha(0.22);
    this.sprite = scene.add.image(x, y, this.frames[0]);
    fitArt(this.sprite, 64);

    this.bubbleBg = scene.add.graphics();
    this.bubbleText = scene.add
      .text(0, 0, '', {
        fontFamily: FONT,
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#2a1548',
        align: 'center',
        wordWrap: { width: 290 },
      })
      .setOrigin(0.5, 1);
    this.bubble = scene.add.container(x, y, [this.bubbleBg, this.bubbleText]).setDepth(90000).setVisible(false);
  }

  get isTalking(): boolean {
    return this.bubbleT > 0;
  }

  /** Pop up a speech bubble for a few seconds. */
  say(text: string, seconds = 3.6): void {
    this.bubbleText.setText(text);
    const w = this.bubbleText.width + 30;
    const h = this.bubbleText.height + 22;
    this.bubbleText.setPosition(0, -24);
    this.bubbleBg.clear();
    this.bubbleBg.fillStyle(0xfff7e6, 0.97).lineStyle(3, 0x2a1548, 1);
    this.bubbleBg.fillRoundedRect(-w / 2, -24 - h + 11, w, h, 14);
    this.bubbleBg.strokeRoundedRect(-w / 2, -24 - h + 11, w, h, 14);
    this.bubbleBg.fillTriangle(-10, -14, 10, -14, 0, 0);
    this.bubbleBg.lineBetween(-10, -13, 0, 0).lineBetween(10, -13, 0, 0);
    this.bubble.setVisible(true).setAlpha(1);
    this.bubbleT = seconds;
    sfx.play('talk');
  }

  hush(): void {
    this.bubbleT = 0;
    this.bubble.setVisible(false);
  }

  join(): void {
    this.joined = true;
    this.shotCd = 1;
  }

  teleportTo(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.syncVisuals();
  }

  update(dt: number): void {
    const knight = this.scene.knight;
    this.bob += dt;
    this.flapT += dt;
    if (this.flapT > 0.17) {
      this.flapT = 0;
      this.frame = 1 - this.frame;
      this.sprite.setTexture(this.frames[this.frame]);
    }

    if (this.joined) {
      // Fireball flies, so trees never block the way. If left far behind, catch up instantly.
      const tx = knight.x - knight.facing * 52;
      const ty = knight.y - 50;
      const dist = Math.hypot(tx - this.x, ty - this.y);
      if (dist > 560) {
        this.x = tx;
        this.y = ty;
      } else {
        const f = 1 - Math.exp(-5 * dt);
        this.x += (tx - this.x) * f;
        this.y += (ty - this.y) * f;
      }
      if (Math.abs(tx - this.x) > 10) this.facing = tx > this.x ? 1 : -1;
      else this.facing = knight.facing;

      this.shotCd -= dt;
      if (this.shotCd <= 0 && !knight.dead) {
        const target = this.scene.findTarget(this.x, this.y, COMPANION.range);
        if (target) {
          this.shotCd = COMPANION.shotInterval;
          this.facing = target.x >= this.x ? 1 : -1;
          const ox = this.x + this.facing * 24;
          const oy = this.y + 4;
          const a = Math.atan2(target.y - oy, target.x - ox);
          this.scene.projectiles.spawn({
            x: ox,
            y: oy,
            vx: Math.cos(a) * COMPANION.shotSpeed,
            vy: Math.sin(a) * COMPANION.shotSpeed,
            life: (COMPANION.range / COMPANION.shotSpeed) * 1.4,
            radius: 12,
            damage: COMPANION.damage,
            team: 'friend',
            texture: 'shot_dragon',
            glowTint: 0xff9a3d,
          });
          sfx.play('dragonShot');
        } else {
          this.shotCd = 0.2;
        }
      }
    } else {
      this.facing = knight.x >= this.x ? 1 : -1;
    }

    if (this.bubbleT > 0) {
      this.bubbleT -= dt;
      if (this.bubbleT <= 0.3) this.bubble.setAlpha(Math.max(0, this.bubbleT / 0.3));
      if (this.bubbleT <= 0) this.bubble.setVisible(false);
    }
    this.syncVisuals();
  }

  private syncVisuals(): void {
    const hover = Math.sin(this.bob * 4) * 4;
    this.sprite.setPosition(this.x, this.y + hover).setFlipX(this.facing < 0).setDepth(this.y + 70);
    this.glow.setPosition(this.x, this.y + hover).setDepth(this.y + 69);
    this.shadow.setPosition(this.x, this.y + 52);
    this.bubble.setPosition(this.x, this.y - 34 + hover);
  }
}
