/** Between levels: the knight and Fireball tumble deeper into the dream. */
import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '../config';
import { dragonKeys, knightKeys } from '../art/characters';
import { fitArt } from '../art/overrides';
import { sfx } from '../audio/sfx';
import { currentLevel, type GameState } from '../state/gameState';
import { isTouchMode } from '../input/touch';
import { centerDesignArea } from '../ui/view';
import { textStyle } from '../ui/widgets';

const CX = GAME_WIDTH / 2;
const CY = GAME_HEIGHT / 2;

export class DeeperScene extends Phaser.Scene {
  private leaving = false;

  constructor() {
    super('Deeper');
  }

  create(): void {
    this.leaving = false;
    const state = this.registry.get('state') as GameState;
    const level = currentLevel(state);

    const g = this.add.graphics();
    g.fillStyle(0x07061a, 1).fillRect(-GAME_WIDTH, -GAME_HEIGHT, GAME_WIDTH * 3, GAME_HEIGHT * 3);

    // Glittering bits of dream falling past (it looks like the heroes are falling).
    const tints = [COLORS.turquoise, COLORS.pink, COLORS.purple, 0xffffff];
    for (let i = 0; i < 40; i++) {
      const s = this.add
        .image(Math.random() * GAME_WIDTH, Math.random() * GAME_HEIGHT, 'spark')
        .setTint(tints[i % tints.length])
        .setScale(0.2 + Math.random() * 0.5)
        .setAlpha(0.6);
      this.tweens.add({
        targets: s,
        y: s.y - GAME_HEIGHT - 100,
        angle: 360,
        duration: 1800 + Math.random() * 2200,
        repeat: -1,
        onRepeat: () => s.setPosition(Math.random() * GAME_WIDTH, GAME_HEIGHT + 50),
      });
    }

    const knight = this.add.image(CX - 60, CY + 120, knightKeys(this, state.look)[0]);
    knight.setScale(fitArt(knight, 80) * 2).setAngle(-20);
    const dragon = this.add.image(CX + 90, CY + 80, dragonKeys(this)[0]);
    dragon.setScale(fitArt(dragon, 64) * 1.8);
    this.tweens.add({ targets: knight, angle: 340, duration: 3600, repeat: -1 });
    this.tweens.add({ targets: [knight, dragon], y: '+=24', duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    this.add
      .text(CX, CY - 190, 'Deeper into the dream...', textStyle(54, '#c8fdff', { fontStyle: 'italic', stroke: '#07061a', strokeThickness: 8 }))
      .setOrigin(0.5);
    this.add
      .text(CX, CY - 110, `Level ${state.level + 1}: ${level.name}`, textStyle(40, '#ffe066', { fontStyle: 'bold', stroke: '#07061a', strokeThickness: 8 }))
      .setOrigin(0.5);
    const hint = this.add
      .text(CX, GAME_HEIGHT - 70, isTouchMode() ? 'Tap to continue' : 'Press Space or click to continue', textStyle(22, '#b7b0e6'))
      .setOrigin(0.5)
      .setAlpha(0);
    this.tweens.add({ targets: hint, alpha: 1, delay: 1200, duration: 400 });

    centerDesignArea(this);
    this.cameras.main.fadeIn(700, 7, 6, 26);
    sfx.play('deeper');

    const go = () => this.leave();
    this.time.delayedCall(1200, () => {
      this.input.once(Phaser.Input.Events.POINTER_DOWN, go);
      this.input.keyboard?.once('keydown', go);
    });
    this.time.delayedCall(4500, go);
  }

  private leave(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(500, 7, 6, 26);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Game'));
  }
}
