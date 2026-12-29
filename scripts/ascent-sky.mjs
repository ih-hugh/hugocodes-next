// Separate the pink cloud banks from the sky once, when baking the artwork.
// Coordinates follow range.webp. The sun, snow line and distant peaks stay put.
const width = 1402;
const height = 432;
const skyline = [
  [400, 432], [419, 411], [443, 386], [461, 401], [475, 414],
  [489, 418], [502, 432],
];

// Open-sky colour samples between the cloud banks, from blue hour to sunset.
// Across the open water the colour changes fastest near the rim of the sun.
const columns = [0, 320, 510, 680, 1030, 1190, 1401];
const samples = [
  [120, 0x001240, 0x02113e, 0x021341, 0x021545, 0x031647, 0x071849, 0x011444],
  [202, 0x02174a, 0x011749, 0x04194c, 0x081c51, 0x0f1f57, 0x081d54, 0x041b53],
  [260, 0x031b56, 0x071f5b, 0x0a205b, 0x1b2661, 0x272965, 0x112562, 0x0d2362],
  [306, 0x0b2569, 0x10276b, 0x16286b, 0x422e69, 0x48346a, 0x242c6b, 0x14276e],
  [352, 0x1b2e78, 0x243174, 0x2f3275, 0x773968, 0x773c67, 0x383377, 0x1b2e7a],
  [390, 0x1e307a, 0x2e3479, 0x483a78, 0x964168, 0x9f4664, 0x433678, 0x36367b],
  [432, 0x323981, 0x493d7e, 0x713f7c, 0xb34866, 0xb84e62, 0x7b4178, 0x683f81],
];
const lerp = (a, b, t) => a + (b - a) * t;

// Stay clear of the Milky Way and the halo of the north star.
function bank(x, y) {
  if (x >= 1030) {
    if (x > 1240 && y > 131 && y < 235) return 1;
    if (y > 240 && y <= Math.min(391, 390 - (x - 1280) / 4) && x > 1140 - (y - 270) * 2) return 2;
  } else if (x <= 678) {
    if (x < 406 && y > Math.max(124, x * 0.41 + 104) && y < 242 + x * 0.14) return 1;
    if (y > Math.max(270, x * 0.21 + 198) && y < (x < 530 ? 416 : 397)) return 2;
  }
  return 0;
}

function snowLine(x) {
  const index = skyline.findIndex(([right]) => x <= right);
  if (index <= 0) return height;
  const [x0, y0] = skyline[index - 1];
  const [x1, y1] = skyline[index];
  return Math.round(lerp(y0, y1, (x - x0) / (x1 - x0)));
}

// Keep the sun's real gradient near the cloud edges. The exposure mask reaches
// full strength under the clouds and fades over the next few sky pixels.
function feather(mask) {
  for (let i = width; i < mask.length; i++) {
    mask[i] = Math.max(mask[i], i % width ? mask[i - 1] - 1 : 0, mask[i - width] - 1);
  }
  for (let i = mask.length - width - 1; i >= 0; i--) {
    mask[i] = Math.max(mask[i], (i + 1) % width ? mask[i + 1] - 1 : 0, mask[i + width] - 1);
  }
}

function bridgePeak(data) {
  // Continue each colour band under the summit so the moving bank doesn't
  // carry a triangular cutout into the open sky.
  for (let y = 385; y < 413; y++) {
    let left = 443, right = 443;
    while (snowLine(left) <= y + 2) left--;
    while (snowLine(right) <= y + 2) right++;
    const at = (x) => ((y + 76) * width + x) * 4;
    const a = at(left), b = at(right);
    if (!data[a + 3] && !data[b + 3]) continue;
    for (let x = left + 1; x < right; x++) {
      const offset = at(x);
      if (data[a + 3] && data[b + 3]) {
        const t = Math.round(5 * (x - left) / (right - left)) / 5;
        for (let c = 0; c < 4; c++) data[offset + c] = lerp(data[a + c], data[b + c], t);
      } else {
        const source = data[a + 3] ? a : b;
        const end = 444;
        if (data[a + 3] ? x < end : x > end) data.set(data.subarray(source, source + 4), offset);
      }
    }
  }
}

export function bakeSky(createCanvas, range) {
  const sheet = createCanvas(width, height * 2 + 128);
  const ctx = sheet.getContext("2d");
  ctx.drawImage(range, 0, 0);
  const sky = ctx.getImageData(0, 0, width, height);
  const mask = new Uint8Array(width * height);
  const original = sky.data.slice();
  const cloud = ctx.createImageData(width, height + 76);
  const peak = ctx.createImageData(width, 52);
  cloud.data.fill(0);
  peak.data.fill(0);
  const color = [0, 0, 0];
  for (let x = 0; x < width; x++) {
    if (x > 678 && x < 1030) continue;
    const col = columns.findLastIndex((v) => x >= v && v < width - 1);
    const u = (x - columns[col]) / (columns[col + 1] - columns[col]);
    const edge = snowLine(x);
    for (let y = 120; y < height; y++) {
      const p = (y * width + x) * 4;
      if (y >= edge) {
        peak.data.set(sky.data.subarray(p, p + 4), p - 380 * width * 4);
        continue;
      }
      if (x < 680 && y >= 416) continue;
      const layer = bank(x, y);
      const row = samples.findLastIndex(([at]) => at <= y);
      const a = samples[row], b = samples[row + 1];
      const v = (y - a[0]) / (b[0] - a[0]);
      for (let c = 0; c < 3; c++) {
        const channel = (rgb) => (rgb >> (16 - c * 8)) & 255;
        const sample = (r) => lerp(channel(r[col + 1]), channel(r[col + 2]), u);
        color[c] = lerp(sample(a), sample(b), v);
      }
      const [r, g, b0] = sky.data.subarray(p, p + 3);
      // Exclude white stars and keep the blue shadows on the underside.
      if ((b0 > 185 && g > 135) || (y < 288 && g >= r && g > 68)) continue;
      if (layer && (r > color[0] + 21 || b0 > color[2] + 31)) {
        cloud.data.set(sky.data.subarray(p, p + 4), p + (layer - 1) * 76 * width * 4);
        mask[p / 4] = 14;
      }
      sky.data.set(color, p);
    }
  }
  bridgePeak(cloud.data);
  feather(mask);
  for (let i = 0; i < sky.data.length; i++) {
    sky.data[i] = lerp(original[i], sky.data[i], Math.min(1, mask[i >> 2] / 11));
  }
  ctx.clearRect(0, 0, sheet.width, sheet.height);
  ctx.putImageData(sky, 0, 0);
  ctx.putImageData(cloud, 0, height);
  ctx.putImageData(peak, 0, height * 2 + 76);
  return sheet;
}
