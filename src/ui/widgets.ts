/** Shared interface pieces: panels, buttons and key caps. */
import Phaser from 'phaser';
import { COLORS, FONT } from '../config';
import { sfx } from '../audio/sfx';

export function textStyle(size: number, color = '#ffffff', extra: Phaser.Types.GameObjects.Text.TextStyle = {}): Phaser.Types.GameObjects.Text.TextStyle {
  return { fontFamily: FONT, fontSize: `${size}px`, color, ...extra };
}

/** A rounded dark panel with a neon edge, centred on (x, y). */
export function panel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  stroke: number = COLORS.turquoise,
  alpha = 0.94,
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(COLORS.panel, alpha).fillRoundedRect(x - w / 2, y - h / 2, w, h, 22);
  g.lineStyle(4, stroke, 1).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 22);
  return g;
}

export interface ButtonOptions {
  color?: number;
  fontSize?: number;
}

export class Button {
  readonly container: Phaser.GameObjects.Container;
  private readonly bg: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private readonly w: number;
  private readonly h: number;
  private readonly color: number;
  private enabled = true;
  private hover = false;
  private selected = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    w: number,
    h: number,
    text: string,
    onClick: () => void,
    options: ButtonOptions = {},
  ) {
    this.w = w;
    this.h = h;
    this.color = options.color ?? COLORS.turquoise;
    this.bg = scene.add.graphics();
    this.label = scene.add.text(0, 0, text, textStyle(options.fontSize ?? 26, '#ffffff', { fontStyle: 'bold' })).setOrigin(0.5);
    this.container = scene.add.container(x, y, [this.bg, this.label]);
    this.container.setSize(w, h).setInteractive({ useHandCursor: true });
    this.container.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => {
      this.hover = true;
      this.redraw();
    });
    this.container.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => {
      this.hover = false;
      this.redraw();
    });
    this.container.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      if (!this.enabled) return;
      sfx.unlock();
      sfx.play('ui');
      onClick();
    });
    this.redraw();
  }

  setText(text: string): this {
    this.label.setText(text);
    return this;
  }

  setEnabled(enabled: boolean): this {
    this.enabled = enabled;
    this.redraw();
    return this;
  }

  /** Highlight as the chosen option in a group. */
  setSelected(selected: boolean): this {
    this.selected = selected;
    this.redraw();
    return this;
  }

  get isEnabled(): boolean {
    return this.enabled;
  }

  private redraw(): void {
    const { w, h } = this;
    const g = this.bg;
    g.clear();
    if (!this.enabled) {
      g.fillStyle(0x2a2550, 0.9).fillRoundedRect(-w / 2, -h / 2, w, h, 14);
      g.lineStyle(3, 0x5d5790, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
      this.label.setColor('#8f88b8');
      return;
    }
    const lit = this.hover || this.selected;
    g.fillStyle(lit ? this.color : 0x211a52, lit ? (this.selected && !this.hover ? 0.85 : 1) : 0.95);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, 14);
    g.lineStyle(3, this.color, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
    this.label.setColor(lit ? '#130f33' : '#ffffff');
  }
}

/** A little keyboard key picture with a label, used in the controls guide. */
export function keyCap(scene: Phaser.Scene, x: number, y: number, text: string, size = 22): Phaser.GameObjects.Container {
  const label = scene.add.text(0, 0, text, textStyle(size, '#130f33', { fontStyle: 'bold' })).setOrigin(0.5);
  const w = Math.max(44, label.width + 24);
  const h = size + 20;
  const g = scene.add.graphics();
  g.fillStyle(0x8f88b8, 1).fillRoundedRect(-w / 2, -h / 2 + 4, w, h, 9);
  g.fillStyle(0xf2efff, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 9);
  const c = scene.add.container(x, y, [g, label]);
  c.setSize(w, h);
  return c;
}
