import Phaser from 'phaser';

/**
 * Remembers that a key was pressed until the game asks about it.
 *
 * Checking "is the key down right now?" once per frame can miss a very quick tap
 * (pressed and released between two frames), especially on a slow computer.
 * Listening for the press itself never misses one.
 */
export class KeyLatch {
  readonly key: Phaser.Input.Keyboard.Key;
  private pressed = false;

  constructor(key: Phaser.Input.Keyboard.Key) {
    this.key = key;
    key.on(Phaser.Input.Keyboard.Events.DOWN, () => {
      this.pressed = true;
    });
  }

  /** True once per press. */
  take(): boolean {
    const was = this.pressed;
    this.pressed = false;
    return was;
  }

  clear(): void {
    this.pressed = false;
  }
}
