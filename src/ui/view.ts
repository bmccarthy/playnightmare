/**
 * Every screen is designed on a 1600x900 area. Screens of a different shape (a phone is
 * wider, an old monitor is taller) get extra space around that area instead of black bars.
 * These helpers keep the design area centred and say where the real screen edges are,
 * so corner pieces like the hearts and the pause button can sit in the corners.
 */
import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';

/** The visible part of the scene, in the same coordinates as the 1600x900 design area. */
export interface ViewRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export function viewRect(scene: Phaser.Scene): ViewRect {
  const { width, height } = scene.scale;
  const ox = (width - GAME_WIDTH) / 2;
  const oy = (height - GAME_HEIGHT) / 2;
  return { left: -ox, top: -oy, right: GAME_WIDTH + ox, bottom: GAME_HEIGHT + oy, width, height };
}

/**
 * Centre the design area on screen, now and whenever the window changes size.
 * `onChange` runs straight away and after each resize, to move the corner pieces.
 */
export function centerDesignArea(scene: Phaser.Scene, onChange?: (view: ViewRect) => void): void {
  const apply = () => {
    const view = viewRect(scene);
    scene.cameras.main.setScroll(view.left, view.top);
    onChange?.(view);
  };
  apply();
  scene.scale.on(Phaser.Scale.Events.RESIZE, apply);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.scale.off(Phaser.Scale.Events.RESIZE, apply));
}
