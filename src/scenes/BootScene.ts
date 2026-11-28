/** Loads any custom pictures, paints the built-in artwork, then opens the title screen. */
import Phaser from 'phaser';
import { makeEffectTextures } from '../art/effects';
import { makeEnvironmentTextures } from '../art/environment';
import { isOverrideSlot, overrideTextureName } from '../art/overrides';

const SAFE_FILE = /^[\w.\- ]+\.(png|jpe?g|webp)$/i;

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    // Optional list of custom pictures; the game works fine if it is empty or missing.
    this.load.json('overrides', 'sprites/overrides.json');
  }

  create(): void {
    const list: unknown = this.cache.json.get('overrides');
    let pending = 0;
    if (list && typeof list === 'object') {
      for (const [slot, file] of Object.entries(list as Record<string, unknown>)) {
        if (!isOverrideSlot(slot) || typeof file !== 'string' || !SAFE_FILE.test(file)) continue;
        this.load.image(overrideTextureName(slot), `sprites/${file}`);
        pending += 1;
      }
    }

    const start = () => {
      makeEffectTextures(this);
      makeEnvironmentTextures(this);
      this.scene.start('Title');
    };

    if (pending > 0) {
      this.load.once(Phaser.Loader.Events.COMPLETE, start);
      this.load.start();
    } else {
      start();
    }
  }
}
