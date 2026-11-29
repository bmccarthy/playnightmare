/**
 * Keyboard and mouse input for the knight.
 *
 *   Move      WASD or arrow keys
 *   Swing     Space (aims where the knight last walked) or left click (aims at the mouse)
 *   Dodge     Shift
 *   Interact  E
 *
 * On a touch screen the on-screen joystick and buttons do the same jobs (see src/input/touch.ts).
 */
import Phaser from 'phaser';
import { KeyLatch } from './keyLatch';
import { touchInput } from './touch';

export type AttackSource = 'mouse' | 'keyboard';

const MOVE_KEYS: Record<string, [number, number]> = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

export class Controls {
  private readonly scene: Phaser.Scene;
  private readonly attackKey: KeyLatch;
  private readonly dodgeKey: KeyLatch;
  private readonly interactKey: KeyLatch;
  /**
   * Movement keys that are physically held right now. These are tracked straight from the
   * browser, so a key released while a menu is open is noticed (no "stuck" walking), and a
   * key still held when the menu closes keeps working.
   */
  private readonly held = new Set<string>();
  private clickQueued = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const kb = scene.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    // Keys are added without "capture" so typing in the name box on the start screen still works.
    this.attackKey = new KeyLatch(kb.addKey(K.SPACE, false));
    this.dodgeKey = new KeyLatch(kb.addKey(K.SHIFT, false));
    this.interactKey = new KeyLatch(kb.addKey(K.E, false));

    const onPointerDown = (pointer: Phaser.Input.Pointer) => {
      // Touches are handled by the on-screen buttons, so a tap on the joystick does not swing.
      if (pointer.button === 0 && !pointer.wasTouch) this.clickQueued = true;
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.code in MOVE_KEYS) this.held.add(ev.code);
    };
    const onKeyUp = (ev: KeyboardEvent) => {
      this.held.delete(ev.code);
    };
    // If the window loses focus while a key is held, the "key up" never arrives,
    // so forget everything. This stops the knight from walking off alone.
    const onFocusLost = () => this.releaseAll();
    const onScenePaused = () => this.clearPresses();

    scene.input.on(Phaser.Input.Events.POINTER_DOWN, onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onFocusLost);
    document.addEventListener('visibilitychange', onFocusLost);
    scene.game.events.on(Phaser.Core.Events.BLUR, onFocusLost);
    scene.events.on(Phaser.Scenes.Events.PAUSE, onScenePaused);

    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.input.off(Phaser.Input.Events.POINTER_DOWN, onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onFocusLost);
      document.removeEventListener('visibilitychange', onFocusLost);
      scene.game.events.off(Phaser.Core.Events.BLUR, onFocusLost);
      scene.events.off(Phaser.Scenes.Events.PAUSE, onScenePaused);
    });
  }

  /** Forget queued attack, dodge and interact presses (held walk keys are kept). */
  clearPresses(): void {
    this.clickQueued = false;
    this.attackKey.clear();
    this.dodgeKey.clear();
    this.interactKey.clear();
    touchInput.clearPresses();
  }

  /** Forget everything, including held walk keys. */
  releaseAll(): void {
    this.held.clear();
    touchInput.release();
    this.clearPresses();
  }

  /** How many walk keys the game thinks are held (used by tests). */
  get heldCount(): number {
    return this.held.size;
  }

  /** Movement direction with length 0 or 1, so diagonals are not faster. */
  move(): { x: number; y: number } {
    let x = 0;
    let y = 0;
    for (const code of this.held) {
      const dir = MOVE_KEYS[code];
      x += dir[0];
      y += dir[1];
    }
    if (x === 0 && y === 0) return { x: touchInput.x, y: touchInput.y };
    x = Math.sign(x);
    y = Math.sign(y);
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    return { x, y };
  }

  /** Was an attack asked for since the last check, and how? */
  takeAttack(): AttackSource | null {
    const click = this.clickQueued;
    this.clickQueued = false;
    const tapped = touchInput.attack;
    touchInput.attack = false;
    if (this.attackKey.take() || tapped) return 'keyboard';
    return click ? 'mouse' : null;
  }

  dodgePressed(): boolean {
    const tapped = touchInput.dodge;
    touchInput.dodge = false;
    return this.dodgeKey.take() || tapped;
  }

  interactPressed(): boolean {
    const tapped = touchInput.interact;
    touchInput.interact = false;
    return this.interactKey.take() || tapped;
  }

  /** Where the mouse is pointing in the game world. */
  pointerWorld(): Phaser.Math.Vector2 {
    const pointer = this.scene.input.activePointer;
    return pointer.positionToCamera(this.scene.cameras.main) as Phaser.Math.Vector2;
  }
}
