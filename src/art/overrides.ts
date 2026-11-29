/**
 * Swap any painted character for your own picture.
 *
 * Put a PNG in public/sprites/ and list it in public/sprites/overrides.json,
 * for example { "fireball": "fireball.png" }. See public/sprites/README.md.
 */
import Phaser from 'phaser';

export const OVERRIDE_SLOTS = [
  'knight',
  'fireball',
  'gloomling',
  'spitbloom',
  'dog',
  'shellback',
  'swooper',
  'claws',
  'shard',
  'chest',
  'tree',
  'rock',
  'mushroom',
] as const;
export type OverrideSlot = (typeof OVERRIDE_SLOTS)[number];

const PREFIX = 'ovr_';

export function isOverrideSlot(value: string): value is OverrideSlot {
  return (OVERRIDE_SLOTS as readonly string[]).includes(value);
}

export function overrideTextureName(slot: OverrideSlot): string {
  return PREFIX + slot;
}

/** The texture key of the player's own picture for this slot, or null if there is none. */
export function overrideKey(scene: Phaser.Scene, slot: OverrideSlot): string | null {
  const key = PREFIX + slot;
  return scene.textures.exists(key) ? key : null;
}

/**
 * Custom pictures can be any size, so scale them to the height the game expects.
 * Returns the scale that was applied (1 for the built-in artwork).
 */
export function fitArt(img: Phaser.GameObjects.Image, designHeight: number): number {
  if (!img.texture.key.startsWith(PREFIX)) return 1;
  const scale = designHeight / Math.max(1, img.frame.height);
  img.setScale(scale);
  return scale;
}
