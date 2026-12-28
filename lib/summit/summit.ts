// Native pixels in summit.webp. The sheet is baked by docs/brand/landing/render-summit.mjs.
const stars = [
  [949, 58],
  [1003, 60],
  [1062, 152],
  [1105, 39],
  [1156, 163],
  [1212, 54],
  [1294, 164],
  [1333, 13],
  [1367, 62],
  [1460, 110],
  [1523, 81],
  [1595, 53],
  [1679, 77],
] as const;

export function paintSummit(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLImageElement,
  frame: number,
  phase: number,
) {
  function stamp(sx: number, sy: number, w: number, h: number, x: number, y: number) {
    ctx.drawImage(sheet, sx, sy, w, h, x, y, w, h);
  }

  // Restore the open sky and let the original pink bank pass behind both peaks.
  stamp(0, 1616, 752, 160, 432, 176);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(430, 170);
  ctx.lineTo(1200, 170);
  ctx.lineTo(1200, 264);
  ctx.lineTo(1172, 294);
  ctx.lineTo(1150, 328);
  ctx.lineTo(1018, 321);
  ctx.lineTo(430, 334);
  ctx.clip();
  const drift = 1 - Math.cos(phase);
  stamp(752, 1616, 752, 160, 432 + 37 * drift, 176 - 2 * drift);
  ctx.restore();

  const breeze = (frame % 240) / 240;
  ctx.globalAlpha = 0.76 * Math.sin(breeze * Math.PI) ** 2;
  stamp(1696, 1616, 224, 32, 1615 - breeze * 266, 268 + breeze * 18);
  ctx.fillStyle = '#fff5cc';
  for (const [i, [x, y]] of stars.entries()) {
    const glow = Math.max(0, Math.cos(phase * (3 + (i % 4)) + i * 2.4)) ** 6;
    const ray = Math.round(glow * (x === 1679 ? 35 : 5));
    if (!ray) continue;
    ctx.globalAlpha = glow * 0.83;
    ctx.fillRect(x - ray, y - 1, 2 * ray, 2);
    ctx.fillRect(x - 1, y - ray, 2, 2 * ray);
  }
  ctx.globalAlpha = 1;

  // A brief powder slide followed by a long quiet interval.
  const snow = (frame + 225) % 240;
  if (snow < 60) {
    stamp((snow % 12) * 160, 896 + Math.floor(snow / 12) * 144, 160, 144, 1056, 312);
  }

  // Replace only the loose ends. The knot and traveler stay in the original picture.
  const tail = frame % 80;
  stamp(1504, 1616, 192, 80, 1260, 411);
  stamp((tail % 10) * 192, Math.floor(tail / 10) * 112, 192, 112, 1260, 390);
}
