import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './config';
import { BootScene } from './scenes/BootScene';
import { DeeperScene } from './scenes/DeeperScene';
import { GameScene } from './scenes/GameScene';
import { TitleScene } from './scenes/TitleScene';
import { UIScene } from './scenes/UIScene';
import { VictoryScene } from './scenes/VictoryScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#07061a',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  scale: {
    // Screens are designed at 1600x900 and scaled to fit the window. A window of a different
    // shape (like a phone on its side) shows extra space around that area instead of black bars;
    // src/ui/view.ts keeps each screen centred. index.html caps how wide or tall it can get.
    mode: Phaser.Scale.EXPAND,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  // Up to three fingers at once: walk, swing and dodge.
  input: { activePointers: 3 },
  dom: { createContainer: true },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: 0 }, debug: false },
  },
  scene: [BootScene, TitleScene, GameScene, UIScene, DeeperScene, VictoryScene],
});

// Handy while developing: poke at the running game from the browser console.
if (import.meta.env.DEV) {
  (window as unknown as { __nightmare?: Phaser.Game }).__nightmare = game;
}
