/** Dream shards and treasure chests. */
import Phaser from 'phaser';
import { SHARDS } from '../config';
import { shardKey } from '../art/effects';
import { chestKeys } from '../art/environment';
import { fitArt } from '../art/overrides';
import { sfx } from '../audio/sfx';
import type { GameScene } from '../scenes/GameScene';
import { addShards } from '../state/gameState';

interface ShardItem {
  img: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  phase: number;
}

export interface Chest {
  img: Phaser.GameObjects.Image;
  x: number;
  y: number;
  opened: boolean;
}

export class Pickups {
  readonly chests: Chest[] = [];
  private readonly scene: GameScene;
  private shards: ShardItem[] = [];
  private readonly shardTexture: string;
  private readonly chestTextures: [string, string];

  constructor(scene: GameScene) {
    this.scene = scene;
    this.shardTexture = shardKey(scene);
    this.chestTextures = chestKeys(scene);
  }

  get looseShardCount(): number {
    return this.shards.length;
  }

  /** Positions of shards lying around, for the "this way" arrow. */
  shardSpots(): { x: number; y: number }[] {
    return this.shards.map((s) => ({ x: s.x, y: s.y }));
  }

  spawnShard(x: number, y: number, burstAngle?: number): void {
    const glow = this.scene.add
      .image(x, y, 'glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0x7df9ff)
      .setScale(0.6)
      .setAlpha(0.4);
    const img = this.scene.add.image(x, y, this.shardTexture);
    fitArt(img, 44);
    const speed = burstAngle === undefined ? 0 : 150 + Math.random() * 90;
    this.shards.push({
      img,
      glow,
      x,
      y,
      vx: burstAngle === undefined ? 0 : Math.cos(burstAngle) * speed,
      vy: burstAngle === undefined ? 0 : Math.sin(burstAngle) * speed,
      age: burstAngle === undefined ? 1 : 0,
      phase: Math.random() * Math.PI * 2,
    });
  }

  addChest(x: number, y: number): Chest {
    const img = this.scene.add.image(x, y, this.chestTextures[0]).setOrigin(0.5, 0.9).setDepth(y);
    fitArt(img, 60);
    const chest: Chest = { img, x, y, opened: false };
    this.chests.push(chest);
    return chest;
  }

  openChest(chest: Chest): void {
    if (chest.opened) return;
    chest.opened = true;
    chest.img.setTexture(this.chestTextures[1]);
    if (this.chestTextures[0] === this.chestTextures[1]) chest.img.setTint(0x9a8fc0);
    sfx.play('chest');
    this.scene.sparks(chest.x, chest.y - 24, 0x7df9ff, 8);
    for (let i = 0; i < SHARDS.perChest; i++) {
      // Burst downwards (towards the open ground in front of the chest).
      const a = Math.PI * (0.2 + (0.6 * (i + 0.5)) / SHARDS.perChest) + (Math.random() - 0.5) * 0.3;
      this.spawnShard(chest.x, chest.y + 8, a);
    }
  }

  update(dt: number): void {
    const scene = this.scene;
    const knight = scene.knight;
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.age += dt;

      if (s.vx !== 0 || s.vy !== 0) {
        const nx = s.x + s.vx * dt;
        const ny = s.y + s.vy * dt;
        if (scene.isSolidAt(nx, ny)) {
          s.vx = 0;
          s.vy = 0;
        } else {
          s.x = nx;
          s.y = ny;
        }
        const drag = Math.exp(-5 * dt);
        s.vx *= drag;
        s.vy *= drag;
        if (Math.hypot(s.vx, s.vy) < 8) {
          s.vx = 0;
          s.vy = 0;
        }
      }

      if (!knight.dead && s.age > 0.4) {
        const dx = knight.x - s.x;
        const dy = knight.chestY + 10 - s.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 28) {
          this.collect(i);
          continue;
        }
        if (dist < SHARDS.magnetRadius) {
          const pull = 560 * dt;
          s.x += (dx / dist) * pull;
          s.y += (dy / dist) * pull;
        }
      }

      const bobY = s.y - 12 + Math.sin(s.age * 3 + s.phase) * 4;
      s.img.setPosition(s.x, bobY).setDepth(s.y);
      s.glow.setPosition(s.x, bobY).setDepth(s.y - 1);
    }
  }

  private collect(i: number): void {
    const s = this.shards[i];
    addShards(this.scene.state, 1);
    sfx.play('pickup');
    this.scene.sparks(s.x, s.y - 12, 0x7df9ff, 4);
    s.img.destroy();
    s.glow.destroy();
    this.shards.splice(i, 1);
    this.scene.onShardCollected();
  }
}
