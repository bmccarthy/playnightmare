/**
 * On-screen controls for phones and tablets.
 *
 *   Left side   a joystick that appears wherever the thumb lands, and follows it
 *   Right side  Swing, Dodge and Use buttons
 *
 * Several fingers work at once, so the knight can walk and swing together.
 * Only real touches are used; a mouse click never presses these.
 */
import Phaser from 'phaser';
import { COLORS } from '../config';
import { touchInput } from '../input/touch';
import type { ViewRect } from './view';
import { textStyle } from './widgets';

const STICK_RADIUS = 120;
const KNOB_RADIUS = 54;
/** How far the thumb must move before the knight walks. */
const DEAD_ZONE = 22;
/** Buttons are easier to hit than they look. */
const HIT_SLOP = 26;
/** Keep clear of the hearts and pause button along the top. */
const TOP_CLEAR = 190;

type ButtonId = 'attack' | 'dodge' | 'interact';

interface PadButton {
  id: ButtonId;
  r: number;
  color: number;
  x: number;
  y: number;
  gfx: Phaser.GameObjects.Graphics;
  text: Phaser.GameObjects.Text;
  pointerId: number | null;
}

export class TouchPad {
  private readonly scene: Phaser.Scene;
  private readonly root: Phaser.GameObjects.Container;
  private readonly stickBase: Phaser.GameObjects.Graphics;
  private readonly stickKnob: Phaser.GameObjects.Graphics;
  private readonly buttons: PadButton[];
  private readonly tmp = new Phaser.Math.Vector2();
  private view: ViewRect = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
  private home = { x: 0, y: 0 };
  private base = { x: 0, y: 0 };
  private stickPointer: number | null = null;
  private shown = false;
  private canInteract = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.root = scene.add.container(0, 0).setDepth(900).setVisible(false);

    this.stickBase = scene.add.graphics();
    this.stickBase.fillStyle(COLORS.panel, 0.4).fillCircle(0, 0, STICK_RADIUS);
    this.stickBase.lineStyle(5, COLORS.turquoise, 0.7).strokeCircle(0, 0, STICK_RADIUS);
    this.stickKnob = scene.add.graphics();
    this.stickKnob.fillStyle(COLORS.turquoise, 0.6).fillCircle(0, 0, KNOB_RADIUS);
    this.stickKnob.lineStyle(4, 0xffffff, 0.8).strokeCircle(0, 0, KNOB_RADIUS);
    this.root.add([this.stickBase, this.stickKnob]);

    const make = (id: ButtonId, label: string, r: number, color: number, size: number): PadButton => {
      const gfx = scene.add.graphics();
      const text = scene.add.text(0, 0, label, textStyle(size, '#ffffff', { fontStyle: 'bold', stroke: '#07061a', strokeThickness: 5 })).setOrigin(0.5);
      this.root.add([gfx, text]);
      return { id, r, color, x: 0, y: 0, gfx, text, pointerId: null };
    };
    this.buttons = [
      make('attack', 'Swing', 96, COLORS.pink, 30),
      make('dodge', 'Dodge', 68, COLORS.turquoise, 24),
      make('interact', 'Use', 68, COLORS.yellow, 26),
    ];

    const input = scene.input;
    input.on(Phaser.Input.Events.POINTER_DOWN, this.onDown, this);
    input.on(Phaser.Input.Events.POINTER_MOVE, this.onMove, this);
    input.on(Phaser.Input.Events.POINTER_UP, this.onUp, this);
    input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.onUp, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      input.off(Phaser.Input.Events.POINTER_DOWN, this.onDown, this);
      input.off(Phaser.Input.Events.POINTER_MOVE, this.onMove, this);
      input.off(Phaser.Input.Events.POINTER_UP, this.onUp, this);
      input.off(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.onUp, this);
      touchInput.release();
    });
  }

  /** Put the joystick and buttons in the bottom corners of the screen. */
  layout(view: ViewRect): void {
    this.view = view;
    this.home = { x: view.left + 240, y: view.bottom - 230 };
    const ax = view.right - 200;
    const ay = view.bottom - 210;
    const spots: Record<ButtonId, [number, number]> = {
      attack: [ax, ay],
      dodge: [ax - 225, ay + 70],
      interact: [ax - 120, ay - 205],
    };
    for (const b of this.buttons) {
      [b.x, b.y] = spots[b.id];
      b.text.setPosition(b.x, b.y);
      this.drawButton(b);
    }
    this.releaseStick();
  }

  /** Shown while playing on a touch screen, hidden while a menu or dialogue is open. */
  setVisible(show: boolean): void {
    if (show === this.shown) return;
    this.shown = show;
    this.root.setVisible(show);
    if (!show) this.releaseAll();
  }

  /** Light up the Use button when there is something nearby to use. */
  setCanInteract(can: boolean): void {
    if (can === this.canInteract) return;
    this.canInteract = can;
    const use = this.buttons.find((b) => b.id === 'interact');
    if (use) this.drawButton(use);
  }

  private releaseAll(): void {
    this.releaseStick();
    for (const b of this.buttons) {
      b.pointerId = null;
      this.drawButton(b);
    }
    touchInput.release();
  }

  private toScene(pointer: Phaser.Input.Pointer): Phaser.Math.Vector2 {
    return pointer.positionToCamera(this.scene.cameras.main, this.tmp) as Phaser.Math.Vector2;
  }

  private onDown(pointer: Phaser.Input.Pointer): void {
    if (!this.shown || !pointer.wasTouch) return;
    const p = this.toScene(pointer);
    for (const b of this.buttons) {
      if (Math.hypot(p.x - b.x, p.y - b.y) <= b.r + HIT_SLOP) {
        b.pointerId = pointer.id;
        touchInput[b.id] = true;
        this.drawButton(b);
        return;
      }
    }
    const v = this.view;
    if (this.stickPointer === null && p.x < v.left + v.width / 2 && p.y > v.top + TOP_CLEAR) {
      this.stickPointer = pointer.id;
      this.base = { x: p.x, y: p.y };
      this.moveStick(p.x, p.y);
    }
  }

  private onMove(pointer: Phaser.Input.Pointer): void {
    if (pointer.id !== this.stickPointer) return;
    const p = this.toScene(pointer);
    this.moveStick(p.x, p.y);
  }

  private onUp(pointer: Phaser.Input.Pointer): void {
    if (pointer.id === this.stickPointer) this.releaseStick();
    for (const b of this.buttons) {
      if (b.pointerId === pointer.id) {
        b.pointerId = null;
        this.drawButton(b);
      }
    }
  }

  private moveStick(x: number, y: number): void {
    let dx = x - this.base.x;
    let dy = y - this.base.y;
    let d = Math.hypot(dx, dy);
    // Past the edge the joystick slides along under the thumb, so it never runs out of room.
    if (d > STICK_RADIUS) {
      const pull = (d - STICK_RADIUS) / d;
      this.base.x += dx * pull;
      this.base.y += dy * pull;
      dx = x - this.base.x;
      dy = y - this.base.y;
      d = STICK_RADIUS;
    }
    this.stickBase.setPosition(this.base.x, this.base.y).setAlpha(1);
    this.stickKnob.setPosition(this.base.x + dx, this.base.y + dy).setAlpha(1);
    if (d < DEAD_ZONE) {
      touchInput.x = 0;
      touchInput.y = 0;
    } else {
      touchInput.x = dx / d;
      touchInput.y = dy / d;
    }
  }

  private releaseStick(): void {
    this.stickPointer = null;
    this.base = { ...this.home };
    this.stickBase.setPosition(this.home.x, this.home.y).setAlpha(0.55);
    this.stickKnob.setPosition(this.home.x, this.home.y).setAlpha(0.55);
    touchInput.x = 0;
    touchInput.y = 0;
  }

  private drawButton(b: PadButton): void {
    const pressed = b.pointerId !== null;
    const dim = b.id === 'interact' && !this.canInteract;
    const g = b.gfx;
    g.clear();
    g.fillStyle(pressed ? b.color : COLORS.panel, pressed ? 0.85 : 0.5).fillCircle(b.x, b.y, b.r);
    g.lineStyle(5, b.color, dim ? 0.35 : 0.9).strokeCircle(b.x, b.y, b.r);
    b.text.setAlpha(dim ? 0.45 : 1);
  }
}
