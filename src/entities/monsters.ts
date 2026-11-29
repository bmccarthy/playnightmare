/** Makes a monster of any kind a level asks for. */
import type { ArtVariant } from '../art/characters';
import type { EnemyKind } from '../levels/types';
import type { GameScene } from '../scenes/GameScene';
import { Shellback, Swooper } from './caveMonsters';
import { Enemy, Gloomling, Spitbloom } from './enemies';

export function createEnemy(kind: EnemyKind, scene: GameScene, x: number, y: number, variant: ArtVariant): Enemy {
  switch (kind) {
    case 'gloomling':
      return new Gloomling(scene, x, y, variant);
    case 'spitbloom':
      return new Spitbloom(scene, x, y, variant);
    case 'shellback':
      return new Shellback(scene, x, y);
    case 'swooper':
      return new Swooper(scene, x, y);
  }
}
