/** Choices offered on the start screen for the knight's look. */
import type { HelmetStyle } from '../state/gameState';

export interface ArmorColor {
  name: string;
  base: string;
  light: string;
  dark: string;
}

export const ARMOR_COLORS: ArmorColor[] = [
  { name: 'Silver', base: '#aab8e8', light: '#e9eeff', dark: '#6673b0' },
  { name: 'Rose', base: '#ff7fbf', light: '#ffd0ea', dark: '#c2408a' },
  { name: 'Violet', base: '#a57bff', light: '#dccdff', dark: '#6a3fd0' },
  { name: 'Teal', base: '#3fd9c8', light: '#c0fff6', dark: '#1a9488' },
  { name: 'Gold', base: '#ffd24a', light: '#fff3b8', dark: '#c98f1a' },
];

export interface HairColor {
  name: string;
  color: string;
  shade: string;
}

export const HAIR_COLORS: HairColor[] = [
  { name: 'Brown', color: '#8a5530', shade: '#5c361c' },
  { name: 'Black', color: '#3a3148', shade: '#211b2c' },
  { name: 'Blonde', color: '#ffd76a', shade: '#d9a23a' },
  { name: 'Red', color: '#e8592e', shade: '#a8371a' },
  { name: 'Pink', color: '#ff6fc8', shade: '#c93f96' },
  { name: 'Turquoise', color: '#35e0d0', shade: '#1b9c92' },
];

export const HELMET_STYLES: { id: HelmetStyle; label: string }[] = [
  { id: 'plume', label: 'Plume' },
  { id: 'ponytail', label: 'Ponytail' },
  { id: 'braids', label: 'Braids' },
];

export function cssToNumber(css: string): number {
  return parseInt(css.replace('#', ''), 16);
}
