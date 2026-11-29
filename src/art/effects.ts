/** Small effect and interface artwork: glows, shots, hearts, dream shards. */
import Phaser from 'phaser';
import { OUTLINE, ellipse, line, linear, makeTexture, poly, radial, shape, withGlow, type Ctx } from './draw';
import { overrideKey } from './overrides';

function drawShard(ctx: Ctx): void {
  const body = [18, 3, 31, 19, 18, 41, 5, 19];
  withGlow(ctx, '#7df9ff', 8, () => {
    poly(ctx, body, linear(ctx, 0, 3, 0, 41, [[0, '#c8fdff'], [0.45, '#5fe6ff'], [1, '#b36bff']]));
  });
  poly(ctx, [18, 3, 31, 19, 18, 19], 'rgba(255,255,255,0.35)');
  poly(ctx, [5, 19, 18, 19, 18, 41], 'rgba(60,20,140,0.22)');
  poly(ctx, body, null, '#ffffff', 1.6);
  line(ctx, [5, 19, 31, 19], 'rgba(255,255,255,0.7)', 1.2);
  line(ctx, [18, 3, 18, 41], 'rgba(255,255,255,0.5)', 1.2);
  poly(ctx, [11, 13, 14, 9, 15, 15], '#ffffff');
}

export function shardKey(scene: Phaser.Scene): string {
  const ovr = overrideKey(scene, 'shard');
  if (ovr) return ovr;
  makeTexture(scene, 'shard', 36, 44, drawShard);
  return 'shard';
}

function drawHeart(ctx: Ctx, full: boolean): void {
  const build = () => {
    ctx.moveTo(18, 30);
    ctx.bezierCurveTo(-2, 16, 6, 0, 18, 9);
    ctx.bezierCurveTo(30, 0, 38, 16, 18, 30);
  };
  if (full) {
    shape(ctx, build, linear(ctx, 0, 4, 0, 30, [[0, '#ff7fa8'], [1, '#ff2f6a']]), OUTLINE, 2.5);
    ellipse(ctx, 11.5, 11.5, 3.2, 2.4, 'rgba(255,255,255,0.85)');
  } else {
    shape(ctx, build, 'rgba(30,22,70,0.85)', '#5d5790', 2.5);
  }
}

function drawStar(ctx: Ctx, cx: number, cy: number, outer: number, inner: number, fill: string): void {
  const pts: number[] = [];
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    pts.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  poly(ctx, pts, fill);
}

function drawSnowflake(ctx: Ctx): void {
  withGlow(ctx, '#aee6ff', 5, () => {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI;
      line(ctx, [14 - Math.cos(a) * 11, 14 - Math.sin(a) * 11, 14 + Math.cos(a) * 11, 14 + Math.sin(a) * 11], '#eaf8ff', 2.4);
    }
  });
  ellipse(ctx, 14, 14, 2.6, 2.6, '#ffffff');
}

function drawPuddle(ctx: Ctx): void {
  shape(
    ctx,
    () => {
      ctx.moveTo(8, 48);
      ctx.bezierCurveTo(2, 18, 40, 4, 72, 8);
      ctx.bezierCurveTo(112, 2, 142, 22, 134, 50);
      ctx.bezierCurveTo(138, 78, 100, 88, 70, 84);
      ctx.bezierCurveTo(34, 92, 6, 76, 8, 48);
    },
    radial(ctx, 70, 46, 70, [[0, 'rgba(170,255,110,0.9)'], [0.7, 'rgba(95,210,60,0.85)'], [1, 'rgba(40,140,40,0.85)']]),
    '#2a7a24',
    3,
  );
  const bubbles: [number, number, number][] = [[40, 36, 7], [84, 30, 5], [100, 56, 8], [58, 62, 5], [72, 44, 4]];
  for (const [x, y, r] of bubbles) {
    ellipse(ctx, x, y, r, r * 0.8, 'rgba(220,255,170,0.75)', '#3f9a2f', 1.5);
    ellipse(ctx, x - r * 0.3, y - r * 0.3, r * 0.25, r * 0.2, '#ffffff');
  }
}

/** Paint all the little effect textures. Call once when the game boots. */
export function makeEffectTextures(scene: Phaser.Scene): void {
  makeTexture(scene, 'px', 4, 4, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 4, 4);
  });
  makeTexture(scene, 'glow', 128, 128, (ctx) => {
    ctx.fillStyle = radial(ctx, 64, 64, 64, [[0, 'rgba(255,255,255,0.9)'], [0.35, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]);
    ctx.fillRect(0, 0, 128, 128);
  });
  makeTexture(scene, 'shadow', 64, 28, (ctx) => {
    ctx.save();
    ctx.scale(1, 28 / 64);
    ctx.fillStyle = radial(ctx, 32, 32, 32, [[0, 'rgba(4,2,20,0.55)'], [0.7, 'rgba(4,2,20,0.35)'], [1, 'rgba(4,2,20,0)']]);
    ctx.fillRect(0, 0, 64, 64);
    ctx.restore();
  });
  makeTexture(scene, 'spark', 28, 28, (ctx) => drawStar(ctx, 14, 14, 13, 4, '#ffffff'));
  makeTexture(scene, 'puff', 40, 40, (ctx) => {
    ctx.fillStyle = radial(ctx, 20, 20, 20, [[0, 'rgba(255,255,255,0.95)'], [0.6, 'rgba(255,255,255,0.6)'], [1, 'rgba(255,255,255,0)']]);
    ctx.fillRect(0, 0, 40, 40);
  });
  makeTexture(scene, 'ring', 132, 132, (ctx) => {
    ctx.setLineDash([16, 11]);
    ellipse(ctx, 66, 66, 60, 60, null, '#ffffff', 5);
  });
  makeTexture(scene, 'shot_dragon', 36, 36, (ctx) => {
    ctx.fillStyle = radial(ctx, 18, 18, 18, [[0, '#ffffff'], [0.3, '#fff0a0'], [0.6, '#ff9a3d'], [1, 'rgba(255,90,40,0)']]);
    ctx.fillRect(0, 0, 36, 36);
  });
  makeTexture(scene, 'shot_spit', 34, 34, (ctx) => {
    withGlow(ctx, '#c93fff', 7, () => ellipse(ctx, 17, 17, 10.5, 10.5, radial(ctx, 14, 13, 12, [[0, '#f0c8ff'], [1, '#a13fe0']]), OUTLINE, 2));
    ellipse(ctx, 13.5, 13, 2.6, 2, '#ffffff');
  });
  makeTexture(scene, 'shot_spit_cave', 34, 34, (ctx) => {
    withGlow(ctx, '#ff9a3d', 7, () => ellipse(ctx, 17, 17, 10.5, 10.5, radial(ctx, 14, 13, 12, [[0, '#fff0c8'], [1, '#ff9a3d']]), OUTLINE, 2));
    ellipse(ctx, 13.5, 13, 2.6, 2, '#ffffff');
  });
  makeTexture(scene, 'shot_fire', 52, 52, (ctx) => {
    withGlow(ctx, '#ff5fa8', 10, () => {
      shape(
        ctx,
        () => {
          ctx.moveTo(4, 26);
          ctx.quadraticCurveTo(22, 4, 40, 12);
          ctx.quadraticCurveTo(50, 26, 40, 40);
          ctx.quadraticCurveTo(22, 48, 4, 26);
        },
        linear(ctx, 4, 0, 46, 0, [[0, '#ff9a3d'], [1, '#ff5fa8']]),
        '#ffe0f0',
        2,
      );
    });
    ellipse(ctx, 33, 26, 9, 8, '#fff6c8');
  });
  makeTexture(scene, 'shot_poison', 40, 40, (ctx) => {
    withGlow(ctx, '#7be04f', 8, () => ellipse(ctx, 20, 20, 13, 13, radial(ctx, 16, 15, 15, [[0, '#d8ffa8'], [1, '#4fb82f']]), '#2a7a24', 2.5));
    ellipse(ctx, 15, 15, 3, 2.4, '#ffffff');
  });
  makeTexture(scene, 'puddle', 144, 92, drawPuddle);
  makeTexture(scene, 'snow', 28, 28, drawSnowflake);
  makeTexture(scene, 'bang', 20, 34, (ctx) => {
    withGlow(ctx, '#ffe066', 6, () => {
      poly(ctx, [5, 3, 15, 3, 12.5, 21, 7.5, 21], '#ffe066', OUTLINE, 2);
      ellipse(ctx, 10, 28, 3.6, 3.6, '#ffe066', OUTLINE, 2);
    });
  });
  makeTexture(scene, 'eyes', 30, 14, (ctx) => {
    withGlow(ctx, '#ffffff', 5, () => {
      ellipse(ctx, 8, 7, 4.5, 3.4, '#ffffff');
      ellipse(ctx, 22, 7, 4.5, 3.4, '#ffffff');
    });
    ellipse(ctx, 8, 7, 1.3, 2.6, '#0d0920');
    ellipse(ctx, 22, 7, 1.3, 2.6, '#0d0920');
  });
  makeTexture(scene, 'heart_full', 36, 34, (ctx) => drawHeart(ctx, true));
  makeTexture(scene, 'heart_empty', 36, 34, (ctx) => drawHeart(ctx, false));
  makeTexture(scene, 'arrow', 40, 40, (ctx) => {
    withGlow(ctx, '#ffe066', 8, () => poly(ctx, [8, 8, 34, 20, 8, 32, 15, 20], '#ffe066', OUTLINE, 2));
  });
  makeTexture(scene, 'vignette', 400, 225, (ctx) => {
    ctx.save();
    ctx.scale(1, 225 / 400);
    ctx.fillStyle = radial(ctx, 200, 200, 290, [[0, 'rgba(5,3,22,0)'], [0.6, 'rgba(5,3,22,0)'], [1, 'rgba(5,3,22,0.72)']]);
    ctx.fillRect(0, 0, 400, 400);
    ctx.restore();
  });
}
