import type { Landscape } from './trees';

// Each run follows a painted reflection, staying inside its two banks.
type Run = readonly [x: number, y: number, span: number, depth: number, tint: string];
const gold = '#ffcc51',
  coral = '#ff8092',
  blue = '#68e7ff',
  sun = '#ffb24f';
const runs = {
  summit: [
    [1017, 553, 51, 6, sun],
    [973, 563, 78, 11, sun],
    [1051, 580, 44, 6, sun],
    [1088, 584, 78, 8, sun],
    [1069, 593, 31, 9, sun],
    [1020, 608, 23, 6, sun],
    [984, 621, 32, 9, sun],
    [946, 637, 94, 20, sun],
    [883, 663, 35, 7, sun],
    [845, 676, 46, 15, sun],
  ],
  horizon: [
    [161, 731, 33, 36, blue],
    [264, 731, 55, 49, gold],
    [350, 734, 48, 60, gold],
    [449, 734, 54, 53, coral],
    [554, 731, 40, 40, blue],
    [612, 734, 26, 31, blue],
    [675, 758, 63, 19, blue],
    [970, 754, 70, 22, blue],
    [1072, 741, 51, 56, coral],
    [1123, 741, 29, 36, gold],
    [1200, 738, 46, 40, blue],
    [1253, 748, 30, 40, coral],
    [1301, 745, 64, 71, gold],
    [1439, 774, 88, 19, blue],
  ],
  mobile: [
    [151, 1451, 38, 55, gold],
    [202, 1453, 32, 44, gold],
    [255, 1452, 43, 59, coral],
    [314, 1449, 29, 44, blue],
    [357, 1478, 48, 21, blue],
    [557, 1462, 39, 45, coral],
    [622, 1459, 33, 47, blue],
    [682, 1467, 40, 62, gold],
    [770, 1492, 58, 16, blue],
  ],
} as const satisfies Record<Landscape, readonly Run[]>;

/** A moving slope catches the light briefly, then breaks up into smaller ripples. */
export function reflect(ctx: CanvasRenderingContext2D, scene: Landscape, phase: number) {
  for (const [x, y, span, depth, tint] of runs[scene]) {
    const river = tint === sun;
    const step = river ? 3 : 5;
    for (let j = 0; j < depth; j += step) {
      const seed = x + j * 1.73;
      const swell = Math.sin(phase * 6 + x * 0.014 + j * 0.2);
      const wave = phase * (12 + ((x + j) % 7)) + x * 0.09 + j * 0.62 + 0.55 * swell;
      const crest = (0.5 + 0.5 * Math.cos(wave)) ** 2;
      const reach = span * (1 - 0.42 * (j / depth));
      const cx = Math.round(x + reach * (0.19 * Math.sin(seed) - 0.15 * Math.sin(wave)));
      const cy = y + j;
      const r = Math.round((0.14 + 0.14 * crest) * reach);
      ctx.fillStyle = river ? '#ac444c' : '#051b42';
      ctx.globalAlpha = 0.48 * (1 - crest);
      ctx.fillRect(cx - r, cy + 1, 2 * r, 2);
      ctx.fillStyle = tint;
      ctx.globalAlpha = 0.7 * crest;
      ctx.fillRect(cx - r, cy - 1, 2 * r + 1, 3);
      ctx.fillStyle = '#ffffed';
      ctx.globalAlpha = crest;
      const core = Math.round(r * (0.64 + 0.2 * swell));
      ctx.fillRect(cx - core, cy, core * 2, 2);
      if (crest > 0.76) {
        const flash = (crest - 0.76) * 4;
        ctx.globalAlpha = flash;
        ctx.fillRect(cx + r + 2, cy, 4, 2);
        if ((x + j / step) % (river ? 3 : 5) === 0) {
          const ray = Math.round(flash * 6);
          ctx.fillRect(cx - 1, cy + 1 - ray, 2, 2 * ray);
          ctx.fillRect(cx - 2, cy - 1, 4, 4);
        }
      }
    }
  }
  ctx.globalAlpha = 1;
}
