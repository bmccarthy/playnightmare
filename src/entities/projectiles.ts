/** Everything that flies: Fireball's shots, Spitbloom spit and the pink head's fireballs. */
import Phaser from 'phaser';
import type { GameScene } from '../scenes/GameScene';

export type Team = 'friend' | 'foe';

export interface ShotOptions {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Seconds before it fizzles out. */
  life: number;
  radius: number;
  damage: number;
  team: Team;
  texture: string;
  glowTint?: number;
  /** Turn the picture to face the way it is flying. */
  faceVelocity?: boolean;
}

interface Shot extends ShotOptions {
  img: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image | null;
}

export class Projectiles {
  private readonly scene: GameScene;
  private shots: Shot[] = [];

  constructor(scene: GameScene) {
    this.scene = scene;
  }

  get count(): number {
    return this.shots.length;
  }

  countFor(team: Team): number {
    return this.shots.filter((s) => s.team === team).length;
  }

  spawn(o: ShotOptions): void {
    const img = this.scene.add.image(o.x, o.y, o.texture);
    if (o.faceVelocity) img.setRotation(Math.atan2(o.vy, o.vx));
    const glow =
      o.glowTint !== undefined
        ? this.scene.add
            .image(o.x, o.y, 'glow')
            .setBlendMode(Phaser.BlendModes.ADD)
            .setTint(o.glowTint)
            .setScale(0.6)
            .setAlpha(0.45)
        : null;
    this.shots.push({ ...o, img, glow });
  }

  update(dt: number): void {
    const scene = this.scene;
    const knight = scene.knight;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      s.img.setPosition(s.x, s.y).setDepth(s.y + 60);
      s.glow?.setPosition(s.x, s.y).setDepth(s.y + 59);

      let gone = s.life <= 0 || scene.isSolidAt(s.x, s.y);
      if (!gone && s.team === 'foe') {
        if (scene.inSafeZone(s.x, s.y)) {
          gone = true;
        } else if (!knight.dead && Math.hypot(s.x - knight.x, s.y - knight.chestY) < s.radius + 16) {
          // While dodging or still safe from the last hit, shots pass straight through.
          if (knight.takeHit(s.damage, s.x, s.y)) gone = true;
        }
      } else if (!gone && s.team === 'friend') {
        if (scene.hitEnemiesAt(s.x, s.y, s.radius, s.damage)) gone = true;
      }

      if (gone) {
        scene.puff(s.x, s.y, s.glowTint ?? 0xffffff, 0.7);
        this.remove(i);
      }
    }
  }

  private remove(i: number): void {
    const s = this.shots[i];
    s.img.destroy();
    s.glow?.destroy();
    this.shots.splice(i, 1);
  }

  /** Remove every shot (or only one team's). Used when retrying and when the boss is beaten. */
  clear(team?: Team): void {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      if (!team || this.shots[i].team === team) this.remove(i);
    }
  }
}
