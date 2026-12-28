// Source rectangles in the three paintings, also used by render-trees.mjs.
// The bottom edge is the fixed joint. Flex is the travel of the crown in art pixels.
type Tree = readonly [
  species: 'pine' | 'palm' | 'cypress' | 'cherry',
  x: number,
  y: number,
  width: number,
  height: number,
  flex: number,
];

export const groves = {
  summit: [
    ['pine', 296, 430, 62, 100, 9],
    ['pine', 355, 450, 62, 104, 11],
    ['pine', 449, 591, 40, 70, 6],
    ['pine', 498, 561, 93, 134, 14],
    ['pine', 598, 639, 50, 80, 8],
    ['pine', 659, 679, 58, 85, 6],
    ['pine', 948, 672, 57, 82, 8],
    ['pine', 1049, 641, 50, 78, 8],
    ['pine', 1097, 604, 44, 69, 8],
    ['pine', 1139, 601, 32, 54, 6],
    ['pine', 1169, 593, 37, 55, 7],
    ['pine', 1203, 539, 76, 91, 11],
    ['pine', 1784, 541, 117, 142, 15],
  ],
  horizon: [
    ['palm', 0, 494, 117, 125, 14],
    ['palm', 112, 564, 84, 91, 11],
    ['palm', 416, 638, 38, 46, 6],
    ['palm', 449, 652, 34, 43, 5],
    ['cypress', 1227, 619, 25, 50, 4],
    ['cypress', 1251, 611, 31, 60, 5],
    ['cypress', 1381, 587, 26, 55, 5],
    ['cypress', 1406, 604, 22, 41, 4],
    ['cherry', 999, 677, 100, 40, 5],
    ['cherry', 1219, 665, 53, 32, 4],
    ['cherry', 1441, 606, 130, 73, 8],
  ],
  mobile: [
    ['palm', 0, 1274, 76, 92, 11],
    ['palm', 61, 1314, 64, 69, 9],
    ['palm', 216, 1364, 32, 34, 5],
    ['cypress', 618, 1370, 19, 45, 4],
    ['cypress', 637, 1356, 23, 53, 5],
    ['cypress', 717, 1334, 24, 51, 5],
    ['cherry', 508, 1414, 57, 31, 4],
    ['cherry', 744, 1367, 79, 53, 6],
  ],
} as const satisfies Record<string, readonly Tree[]>;

export type Landscape = keyof typeof groves;

// Each row holds the color behind the branches. Its alpha doubles as the tree mask.
export const stripHeight = 144;
export const rows = { summit: 0, horizon: stripHeight, mobile: 2 * stripHeight };

/** Cut the moving branches from the loaded painting once, with no pixel readbacks. */
export function prepareGrove(scene: Landscape, art: HTMLImageElement, mask: HTMLImageElement) {
  const crowns = document.createElement('canvas');
  crowns.width = mask.naturalWidth;
  crowns.height = stripHeight;
  const layer = crowns.getContext('2d');
  if (!layer) return;
  const trees = groves[scene];
  const row = rows[scene];
  let col = 0;
  for (const [, x, y, w, h] of trees) {
    layer.drawImage(art, x, y, w, h, col, 0, w, h);
    col += w + 2;
  }
  layer.globalCompositeOperation = 'destination-in';
  layer.drawImage(mask, 0, row, col, stripHeight, 0, 0, col, stripHeight);

  return (ctx: CanvasRenderingContext2D, phase: number) => {
    let sx = 0;
    for (const [, x, y, w, h] of trees) {
      ctx.drawImage(mask, sx, row, w, h, x, y, w, h);
      sx += w + 2;
    }

    // Wind arrives from the scarf's right. A wave crosses each stand, with a
    // slower change in strength and a quicker recoil in the upper branches.
    sx = 0;
    for (const [kind, x, y, w, h, flex] of trees) {
      const gust = phase * 6 + (x + w / 2 - 1240) * 0.014;
      const strength = 0.8 + 0.2 * Math.cos(phase * 2 + x * 0.007);
      const lean = flex * strength * (0.32 - 0.5 * Math.cos(gust) + 0.14 * Math.sin(2 * gust));
      const recoil = flex * 0.16 * Math.sin(phase * (kind === 'palm' ? 17 : 11) + x * 0.037);
      // Join three short sections at exact shared endpoints. The base stays
      // planted while the crown bends farther and springs back a little later.
      let below = 0,
        base = 0;
      for (let part = 1; part <= 3; part++) {
        const rise = Math.round((h * part) / 3);
        const t = rise / h;
        const bend = (lean * (0.35 + 0.65 * t) + recoil * t * t) * t;
        const length = rise - below;
        ctx.setTransform(1, 0, (bend - base) / length, 1, x - base, y + h - below);
        ctx.drawImage(crowns, sx, h - rise, w, length, 0, -length, w, length);
        base = bend;
        below = rise;
      }
      sx += w + 2;
    }
    ctx.resetTransform();
  };
}
