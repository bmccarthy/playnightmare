/** The happy ending: the knight and Fireball wake up to a sunrise. */
import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '../config';
import { dragonKeys, knightKeys, puppyKey, swordKey, SWORD_ORIGIN_X } from '../art/characters';
import { kittenKey } from '../art/cavern';
import { linear, makeTexture } from '../art/draw';
import { fitArt } from '../art/overrides';
import { sfx } from '../audio/sfx';
import { currentWeapon, type GameState } from '../state/gameState';
import { centerDesignArea } from '../ui/view';
import { Button, textStyle } from '../ui/widgets';

const CX = GAME_WIDTH / 2;

export class VictoryScene extends Phaser.Scene {
  constructor() {
    super('Victory');
  }

  create(): void {
    const state = this.registry.get('state') as GameState;

    makeTexture(this, 'dawn', 16, 450, (ctx) => {
      ctx.fillStyle = linear(ctx, 0, 0, 0, 450, [
        [0, '#2b2462'],
        [0.35, '#a04fb8'],
        [0.62, '#ff7fa8'],
        [0.82, '#ffc46a'],
        [1, '#fff3a0'],
      ]);
      ctx.fillRect(0, 0, 16, 450);
    });
    const sky = this.add.image(0, 0, 'dawn').setOrigin(0, 0);

    const sun = this.add.image(CX, 640, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xfff3a0).setScale(11).setAlpha(0.75);
    this.tweens.add({ targets: sun, scale: 12, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    const hills = this.add.graphics();
    hills.fillStyle(0x4a2f8a, 1).fillEllipse(360, 900, 1300, 520);
    hills.fillStyle(0x3a2470, 1).fillEllipse(1300, 930, 1400, 560);
    hills.fillStyle(0x2b1a5c, 1).fillEllipse(CX, 1010, 2200, 520);
    // Screens taller than 900 see below the hills, so fill that in.
    hills.fillRect(-GAME_WIDTH, 1000, GAME_WIDTH * 3, GAME_HEIGHT);

    for (let i = 0; i < 26; i++) {
      const star = this.add
        .image(Math.random() * GAME_WIDTH, Math.random() * 380, 'spark')
        .setScale(0.2 + Math.random() * 0.5)
        .setTint([COLORS.yellow, COLORS.pink, COLORS.turquoise, 0xffffff][i % 4])
        .setAlpha(0.2);
      this.tweens.add({ targets: star, alpha: 0.95, angle: 90, duration: 1400 + Math.random() * 1600, yoyo: true, repeat: -1, delay: Math.random() * 2000 });
    }

    this.add
      .text(CX, 120, 'You Woke Up!', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '104px',
        fontStyle: 'bold',
        color: '#fff3a0',
        stroke: '#2b1a5c',
        strokeThickness: 12,
      })
      .setOrigin(0.5);
    // The name is drawn as plain canvas text, so anything typed is shown exactly as written.
    this.add
      .text(CX, 238, `${state.name} and Fireball escaped the nightmare!`, textStyle(40, '#ffffff', { fontStyle: 'bold', stroke: '#2b1a5c', strokeThickness: 8, align: 'center', wordWrap: { width: 1400 } }))
      .setOrigin(0.5);
    this.add
      .text(
        CX,
        312,
        `Dream shards found: ${state.shardsCollected}     Sword: ${currentWeapon(state).name}     Tries needed: ${state.retries + 1}`,
        textStyle(24, '#fff7c2', { stroke: '#2b1a5c', strokeThickness: 6 }),
      )
      .setOrigin(0.5);

    // The heroes.
    this.add.image(CX - 90, 716, 'shadow').setScale(3.2);
    const knight = this.add.image(CX - 90, 720, knightKeys(this, state.look)[0]).setOrigin(0.5, 0.96);
    knight.setScale(fitArt(knight, 80) * 3.4);
    const sword = this.add
      .image(CX - 30, 580, swordKey(this, state.weaponTier))
      .setOrigin(SWORD_ORIGIN_X, 0.5)
      .setScale(3.2)
      .setRotation(-1.2);
    this.tweens.add({ targets: sword, rotation: -1.35, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    const frames = dragonKeys(this);
    const dragon = this.add.image(CX + 150, 560, frames[0]);
    dragon.setScale(fitArt(dragon, 64) * 3);
    this.tweens.add({ targets: dragon, y: 536, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    let frame = 0;
    this.time.addEvent({ delay: 170, loop: true, callback: () => dragon.setTexture(frames[(frame = 1 - frame)]) });

    // The bosses, who were only having bad dreams, fast asleep.
    const puppy = this.add.image(CX + 400, 730, puppyKey(this)).setScale(1.4);
    this.tweens.add({ targets: puppy, scaleY: 1.46, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const kitten = this.add.image(CX - 420, 735, kittenKey(this)).setScale(1.4).setFlipX(true);
    this.tweens.add({ targets: kitten, scaleY: 1.46, duration: 1700, yoyo: true, repeat: -1, delay: 400, ease: 'Sine.easeInOut' });
    this.add.text(CX + 450, 640, 'z z z', { fontFamily: 'Georgia, serif', fontSize: '30px', fontStyle: 'italic', color: '#ffffff' });
    this.add.text(CX - 540, 650, 'z z z', { fontFamily: 'Georgia, serif', fontSize: '30px', fontStyle: 'italic', color: '#ffffff' });

    new Button(this, CX, 832, 380, 72, 'Play Again', () => this.scene.start('Title'), { color: COLORS.pink, fontSize: 32 });

    // The sky stretches to whatever shape the screen is.
    centerDesignArea(this, (view) => sky.setPosition(view.left, view.top).setDisplaySize(view.width, view.height));
    this.cameras.main.fadeIn(900, 255, 243, 190);
    sfx.play('victory');
  }
}
