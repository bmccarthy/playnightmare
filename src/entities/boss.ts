/** What every boss can do, so the adventure can run any boss a level asks for. */
import type Phaser from 'phaser';
import type { BossKind } from '../levels/types';
import type { GameScene } from '../scenes/GameScene';
import { Cerberus } from './cerberus';
import { Claws } from './claws';

export interface Boss {
  /** Shown above the health bar. */
  readonly name: string;
  /** How Fireball and the menus talk about it: "the dog", "Claws". */
  readonly nickname: string;
  /** Health fractions where the fight changes, shown as little marks on the health bar. */
  readonly marks: number[];
  /** How big a target it is. */
  readonly radius: number;
  alive: boolean;
  /** True while the fight is on. */
  active: boolean;
  /** The solid body the knight bumps into. */
  readonly blocker: Phaser.Types.Physics.Arcade.ImageWithDynamicBody;
  /** Feet position, and the middle of the body (where hits are measured). */
  readonly x: number;
  readonly y: number;
  readonly cx: number;
  readonly cy: number;
  readonly healthFraction: number;

  /** The knight stepped into the boss clearing: start (or restart) the fight. */
  activate(): void;
  /** The knight left the clearing: calm down and tidy up the warnings. */
  deactivate(): void;
  /** Full health again and every hazard removed (used when the knight retries). */
  resetFight(): void;
  hurt(damage: number): void;
  update(dt: number): void;
  /** Move the pictures to match the physics body. Called after physics each frame. */
  syncVisuals(): void;
}

export function createBoss(kind: BossKind, scene: GameScene, x: number, y: number): Boss {
  return kind === 'claws' ? new Claws(scene, x, y) : new Cerberus(scene, x, y);
}
