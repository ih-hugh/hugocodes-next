// Coordinates are native pixels in range.webp. The sky sheet contains the
// exposed sky, two cloud banks and the snow cap that hides their lower edge.
const stars = [
  [151, 29], [235, 134], [296, 170], [328, 204], [345, 146], [426, 123],
  [444, 212], [501, 20], [558, 228], [614, 209], [650, 40], [685, 175],
  [748, 154], [836, 117], [919, 143], [994, 173], [1026, 93], [1189, 116],
];

function paintSky(ctx: CanvasRenderingContext2D, sky: HTMLImageElement, time: number) {
  const width = sky.naturalWidth;
  const drift = Math.round(6 * Math.sin(time * 0.19));
  ctx.drawImage(sky, 0, 0, width, 432, 0, 0, width, 432);
  // Only the upper sky drifts. Keep the sun locked to its reflection.
  ctx.drawImage(sky, 0, 0, width, 230, drift, 0, width, 230);
  ctx.fillStyle = "#fff5cc";
  for (const [i, [x, y]] of stars.entries()) {
    const glow = Math.max(0, Math.cos(time * (1.35 + (i % 4) * 0.27) + i * 2.4)) ** 6;
    const ray = Math.round(glow * (x === 1189 ? 33 : 6));
    if (!ray) continue;
    ctx.globalAlpha = glow * 0.85;
    ctx.fillRect(x + drift - ray, y - 1, 2 * ray, 2);
    ctx.fillRect(x + drift - 1, y - ray, 2, 2 * ray);
  }
  ctx.globalAlpha = 1;

  // Let the higher streaks pass the lower banks, as in the studio banner.
  const high = Math.round(32 * (1 - Math.cos(time * 0.36)));
  const low = Math.round(25 * (1 - Math.cos(time * 0.27)));
  ctx.drawImage(sky, 0, 552, 410, 182, -high, 120, 410, 182);
  ctx.drawImage(sky, 1240, 552, 162, 116, 1240 + high, 120, 162, 116);
  ctx.drawImage(sky, 0, 778, 680, 162, -low, 270, 680, 162);
  ctx.drawImage(sky, 1030, 748, 372, 152, 1030 + low, 240, 372, 152);
  ctx.drawImage(sky, 400, 940, 103, 52, 400, 380, 103, 52);
}

// The sun's path bends around the foothills. Keep every ripple inside its
// stretch of water, with shorter highlights in the distance.
const reflections = [
  [551, 687, 17], [523, 701, 22], [483, 733, 28], [452, 741, 20],
  [412, 753, 34], [371, 760, 27], [336, 768, 45], [278, 776, 38],
  [245, 786, 38], [215, 795, 30], [187, 804, 30], [206, 816, 43],
  [260, 830, 37], [320, 836, 47], [371, 843, 34], [389, 850, 41],
  [383, 857, 28], [371, 865, 36], [335, 873, 33], [307, 881, 36],
  [254, 891, 50], [234, 900, 41], [250, 909, 18], [242, 923, 32],
  [229, 931, 66], [194, 940, 62], [255, 948, 86], [231, 957, 69], [192, 966, 38],
];

function glimmer(ctx: CanvasRenderingContext2D, time: number) {
  for (const [i, [x, y, span]] of reflections.entries()) {
    const wave = time * (2.9 + (i % 5) * 0.36) + i * 2.17;
    const crest = (0.5 + 0.5 * Math.cos(wave)) ** 2;
    const cx = Math.round(x + span * (0.3 * Math.sin(i) - 0.18 * Math.sin(wave)));
    const r = Math.round(span * (0.16 + 0.23 * crest));
    ctx.fillStyle = "#b94052";
    ctx.globalAlpha = (1 - crest) * 0.42;
    ctx.fillRect(cx - r, y + 2, r * 2, 2);
    ctx.fillStyle = "#ffae50";
    ctx.globalAlpha = crest * 0.84;
    ctx.fillRect(cx - r - 2, y - 1, r * 2 + 4, 4);
    ctx.fillStyle = "#ffffe5";
    ctx.globalAlpha = crest;
    ctx.fillRect(cx - r, y, r * 2, 2);
    ctx.fillRect(cx + r + 4, y, 4, 2);
    if (i % 3 === 0 && crest > 0.76) {
      const ray = Math.round((crest - 0.76) * 32);
      ctx.fillRect(cx - 1, y + 1 - ray, 2, ray * 2);
      ctx.fillRect(cx - 2, y - 1, 4, 4);
    }
  }
  ctx.globalAlpha = 1;
}

export function paintLandscape(
  ctx: CanvasRenderingContext2D,
  range: HTMLImageElement,
  sky: HTMLImageElement,
  time: number,
) {
  if (!time) ctx.drawImage(range, 0, 0);
  paintSky(ctx, sky, time);
  // Restore just the water between glints, leaving the ridges untouched.
  ctx.drawImage(range, 96, 675, 500, 308, 96, 675, 500, 308);
  glimmer(ctx, time);
}
