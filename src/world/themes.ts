/**
 * The look of each kind of level: ground colors, what the walls are made of, and
 * which little plants or crystals are scattered around. A level picks one by name.
 */
import Phaser from 'phaser';
import { caveWallKeys, crystalDecorKeys, mushroomKeys, treeKeys } from '../art/environment';
import type { ThemeId } from '../levels/types';

export interface Decoration {
  /** The pictures to pick from. */
  keys: (scene: Phaser.Scene) => string[];
  /** Chance per open square next to a wall, and per open square in the middle of a clearing. */
  edge: number;
  open: number;
  /** A soft colored glow under it (0 = none). */
  glow: number;
  /** Height for custom pictures, when the picture is an override. */
  height: number;
}

export interface Theme {
  /** Color of the darkness outside the map. */
  background: string;
  floor: string;
  arenaFloor: string;
  floorSpecks: [string, string];
  arenaSpecks: [string, string];
  /** The worn path under each trail (wide stroke, narrow stroke). */
  trail: [string, string];
  /** The little lights along trail edges. */
  trailLights: [string, string];
  /** Small ground details: grass tufts or pebbles. */
  ground: { kind: 'grass' | 'pebbles'; colors: [string, string] };
  arenaRing: string;
  /** Wall pictures (repeat a key to make it more common). */
  walls: (scene: Phaser.Scene) => string[];
  /** Colors of the glowing eyes that peek out of the walls. */
  eyes: number[];
  decorations: Decoration[];
}

export const THEMES: Record<ThemeId, Theme> = {
  forest: {
    background: '#0a0822',
    floor: '#2b2462',
    arenaFloor: '#33194f',
    floorSpecks: ['#332b72', '#251f57'],
    arenaSpecks: ['#3d2060', '#2b1444'],
    trail: ['rgba(96,84,184,0.30)', 'rgba(132,116,224,0.20)'],
    trailLights: ['#35e0d0', '#ff7fd0'],
    ground: { kind: 'grass', colors: ['#2f8f96', '#4a43a0'] },
    arenaRing: 'rgba(255,95,184,0.16)',
    walls: treeKeys,
    eyes: [0xffe066, 0xff7fd0, 0x7df9ff],
    decorations: [
      { keys: mushroomKeys, edge: 0.3, open: 0.07, glow: 0xff4fb0, height: 48 },
      { keys: () => ['fern'], edge: 0.1, open: 0.1, glow: 0, height: 44 },
      { keys: () => ['bulbs'], edge: 0.07, open: 0.07, glow: 0x35e0d0, height: 50 },
    ],
  },
  caverns: {
    background: '#070a1c',
    floor: '#1f2547',
    arenaFloor: '#2c1d4a',
    floorSpecks: ['#283058', '#191e3c'],
    arenaSpecks: ['#3a2760', '#22163c'],
    trail: ['rgba(70,140,190,0.26)', 'rgba(120,220,240,0.16)'],
    trailLights: ['#7df9ff', '#ff9ad8'],
    ground: { kind: 'pebbles', colors: ['#38406e', '#2a3058'] },
    arenaRing: 'rgba(255,154,61,0.18)',
    walls: caveWallKeys,
    eyes: [0x7df9ff, 0xffe066, 0xff9a3d],
    decorations: [
      { keys: crystalDecorKeys, edge: 0.28, open: 0.05, glow: 0x7df9ff, height: 48 },
      { keys: mushroomKeys, edge: 0.08, open: 0.03, glow: 0xff4fb0, height: 48 },
      { keys: () => ['bulbs'], edge: 0.06, open: 0.05, glow: 0x35e0d0, height: 50 },
    ],
  },
};
