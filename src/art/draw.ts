/**
 * Small helpers for painting sprites with the browser's 2D canvas.
 * All of the game's artwork is drawn in code with these.
 */
import Phaser from 'phaser';

export type Ctx = CanvasRenderingContext2D;
export type Paint = string | CanvasGradient;

export const OUTLINE = '#120e2c';

/** Paint a new texture, unless one with this key already exists (for example a PNG override). */
export function makeTexture(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: Ctx) => void,
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  draw(ctx);
  tex.refresh();
}

function finish(ctx: Ctx, fill?: Paint | null, stroke?: string | null, lw = 2): void {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

export function ellipse(
  ctx: Ctx,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill?: Paint | null,
  stroke?: string | null,
  lw = 2,
): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  finish(ctx, fill, stroke, lw);
}

export function rrect(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill?: Paint | null,
  stroke?: string | null,
  lw = 2,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  finish(ctx, fill, stroke, lw);
}

/** A closed shape through the given points: [x0, y0, x1, y1, ...]. */
export function poly(ctx: Ctx, pts: number[], fill?: Paint | null, stroke?: string | null, lw = 2): void {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  finish(ctx, fill, stroke, lw);
}

/** A custom path. `build` should add path commands; this fills and outlines it. */
export function shape(ctx: Ctx, build: () => void, fill?: Paint | null, stroke?: string | null, lw = 2): void {
  ctx.beginPath();
  build();
  finish(ctx, fill, stroke, lw);
}

export function line(ctx: Ctx, pts: number[], stroke: string, lw: number): void {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
}

/** Run some drawing with a soft glow around it. */
export function withGlow(ctx: Ctx, color: string, blur: number, fn: () => void): void {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  fn();
  ctx.restore();
}

export function radial(ctx: Ctx, x: number, y: number, r: number, stops: [number, string][]): CanvasGradient {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

export function linear(
  ctx: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: [number, string][],
): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

/** A repeatable random number generator, so decorations land in the same place every time. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
