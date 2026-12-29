// Bake the vertical climb from the BytFrontier splash model. Run with Node 24
// and ImageMagick 7 after npm ci in docs/brand/summit/source in the studio repo.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bakeSky } from "./ascent-sky.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const check = process.argv.includes("--check");
const repo = process.argv.slice(2).find((arg) => arg !== "--check");
const source = resolve(repo ?? resolve(root, "../BytFrontier"),
  "docs/brand/summit/source/First-Light.mjs");
const { createCanvas, loadImage } = createRequire(source)("@napi-rs/canvas");
const art = (name) => resolve(root, "public/studio/ascent", name);

// Expose the splash model's joints and drawing functions in memory only. The
// pack moves to the center of the back while facing the wall. The shared banner
// sheet animates the scarf independently of the climber's scroll position.
let moduleText = readFileSync(source, "utf8");
for (const [from, to] of [
  ["return {cuts,", "return {arm,leg,torso,walkingStick,cuts,"],
  ["  scarf(c, P);", ""],
  ["  pack(c);", "  c.translate(P.packOffset, 0); pack(c);"],
]) {
  assert.equal(moduleText.split(from).length, 2, `Check the new Summit drawing code at ${from}`);
  moduleText = moduleText.replace(from, to);
}
const rig = (await import("data:text/javascript;base64," + Buffer.from(moduleText).toString("base64"))).default;

// ridge.webp is painted at 4x. Each step is 33 pixels above the previous one
// in the sprite grid. Start the sprite layer 96px above the mountain for the
// summit pose. The same x coordinate runs through all eight snow lips.
const ledges = Array.from({ length: 8 }, (_, i) => ({ frame: i * 20, x: 128, y: 360 - 33 * i }));
const summit = ledges.at(-1);
const strike = { frame: 148, x: summit.x + 30, y: summit.y };
const contacts = [];
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};
const height = (i) => ledges[Math.min(i, ledges.length - 1)].y;

function drawClimber(ctx, frame) {
  const step = Math.min(6, Math.floor(frame / 20));
  const t = Math.min(1, frame / 20 - step);
  const rise = smooth(t);
  const side = step % 2 ? 1 : -1;
  const turn = step === 6 ? rise : 0;
  // At the lip, blend into the original lookout and staff strike (f = 202).
  const f = 196 + Math.max(0, frame - summit.frame) * 0.75;
  const lookout = rig.travelerPose({ f });
  const stick = rig.polePose(lookout);
  const x = summit.x + side * (1 - 2 * rise) * (1 - turn) * 3;
  const y = mix(height(step), height(step + 1), rise) - mix(40, lookout.feet[0][1] / lookout.scale, turn);
  const lean = mix(0.03 - side * 0.11 * Math.sin(t * Math.PI), lookout.lean, turn);
  const pose = {
    ...lookout, lean, scale: 1, packOffset: 9 * (1 - turn),
    swing: mix(side * Math.cos(Math.PI * t), lookout.swing, turn),
    wind: mix(128 + frame * 0.5, f, turn),
  };

  // The lower boot and the opposite hand move first. The other two contacts
  // stay planted in world space, including when scrolling stops mid-stride.
  const feet = [];
  const hands = [];
  for (const s of [-1, 1]) {
    const foot = s === side ? smooth(t / 0.91) : 0;
    const hand = s !== side ? smooth((t - 0.09) / 0.91) : 0;
    const base = step + Number(s !== side);
    const grip = step + 2 + Number(s === side);
    const bootY = mix(height(base), height(base + 2), foot) - y;
    const stance = mix(base < 7 ? 21 : 14, base + 2 < 7 ? 21 : 14, foot);
    const bootX = summit.x + s * (stance + 5 * Math.sin(foot * Math.PI)) - x;
    feet.push([bootX, bootY, -s * 0.25 * Math.sin(foot * Math.PI)]);
    if (s === side && frame === step * 20 + 19) {
      contacts.push({ frame, x: Math.round(x + bootX), y: Math.round(y + bootY) });
    }
    const gloveX = summit.x + s * (22 + 6 * Math.sin(hand * Math.PI)) - x;
    const gloveY = mix(height(grip), height(grip + 2), hand) - y + 2;
    hands.push([mix(gloveX, s < 0 ? -10 : stick.hand[0], turn),
      mix(gloveY, s < 0 ? -2 : stick.hand[1], turn)]);
  }

  return drawBody(ctx, x, y, pose, feet, hands, turn, stick);
}

// A boot skids, the free leg kicks out and the high glove catches a lip.
// Draw both leading hands so the last pose matches the step below the fall.
function drawSlip(ctx, i, side) {
  const reach = smooth(i / 7);
  const hang = smooth((i - 7) / 3);
  const recover = smooth((i - 10) / 5);
  const beat = (a, b, c, d) => mix(mix(mix(a, b, reach), c, hang), d, recover);
  const x = side * beat(0, -8, 7, 3);
  const y = -40 + beat(-2, -3, 3, 0);
  const pose = {
    ...rig.travelerPose({ f: 196 }), scale: 1, packOffset: 9,
    lean: 0.03 + side * beat(-0.18, 0.37, -0.18, 0),
    swing: side * beat(-0.3, -1, 0.4, 1), wind: 145 + i,
  };
  const feet = [];
  const hands = [];
  for (const s of [-1, 1]) {
    if (s === side) {
      feet.push([s * beat(22, 13, 18, 21) - x, beat(24, 39, 36, -y), s * beat(0.4, 0.67, 0.3, 0)]);
      hands.push([s * beat(26, 22, 22, 22) - x, beat(-37, -97 - y, -97 - y, -97 - y)]);
    } else {
      feet.push([s * beat(24, 37, 24, 21) - x, beat(14, 12, 26, -33 - y), s * beat(0.1, -0.57, 0.5, 0)]);
      hands.push([s * beat(26, 44, 32, 22) - x, beat(-30, -33, -10, -64 - y)]);
    }
  }
  return drawBody(ctx, x, y, pose, feet, hands, 0, rig.polePose(pose));
}

function drawBody(ctx, x, y, pose, feet, hands, turn, stick) {
  const { lean } = pose;
  const collarX = -7 * Math.cos(lean) + 28 * Math.sin(lean);
  const collarY = -7 * Math.sin(lean) - 28 * Math.cos(lean);
  ctx.translate(60 - collarX, 40 - collarY);
  ctx.lineJoin = ctx.lineCap = "round";
  // Mirror the left elbow and knee so both point away from the cliff.
  ctx.save();
  ctx.scale(-1, 1);
  rig.arm(ctx, [10 - 24 * Math.sin(lean), -24], [-hands[0][0], hands[0][1]], 0);
  ctx.translate(6.6, 0);
  const [bx, by, angle] = feet[0];
  rig.leg(ctx, { ...pose, feet: [[-bx - 6.6, by, -angle]] }, 0);
  ctx.restore();
  rig.leg(ctx, { ...pose, feet }, 1);
  // Carry the shortened staff strapped to the pack until the last pull-up.
  const shaft = mix(0.15, stick.theta, turn);
  const poleScale = mix(0.72, 1, turn);
  const length = mix(36, Math.hypot(stick.end[0] - stick.hand[0], stick.end[1] - stick.hand[1]), turn);
  ctx.save();
  ctx.translate(mix(-13, stick.hand[0], turn), mix(-28, stick.hand[1], turn));
  ctx.scale(poleScale, poleScale);
  rig.walkingStick(ctx, { hand: [0, 0], theta: shaft,
    end: [length * Math.sin(shaft), length * Math.cos(shaft)] });
  ctx.restore();
  rig.torso(ctx, pose);
  rig.arm(ctx, [10 + 24 * Math.sin(lean), -24], hands[1], 1);
  return [Math.round(x + collarX), Math.round(y + collarY)];
}

const size = 128;
const atlas = createCanvas(size * 16, size * 12);
const sheet = atlas.getContext("2d");
const knots = [];
function lightEdges(pixels, strength) {
  // One pixel of reflected light separates the dark coat from the rock.
  const silhouette = pixels.data.slice();
  for (let i = size; i < size * (size - 1); i++) {
    if (silhouette[4 * i + 3]) continue;
    const cool = silhouette[4 * (i + 1) + 3];
    const warm = silhouette[4 * (i - 1) + 3];
    if (cool || warm) {
      const light = cool ? [92, 233, 231] : [255, 187, 90];
      pixels.data.set([...light, Math.round(strength * 192)], 4 * i);
    }
  }
}
function bake(frame, draw, rim) {
  const ctx = createCanvas(size, size).getContext("2d");
  const knot = draw(ctx);
  const pixels = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < size * size; i++) {
    const alpha = 4 * i + 3;
    if (!pixels.data[alpha]) continue;
    assert(i >= size && i < size * (size - 1) && i % size && i % size !== size - 1,
      `Traveler clipped in frame ${frame}`);
    pixels.data[alpha] = pixels.data[alpha] < 100 ? 0 : 255;
  }
  lightEdges(pixels, rim);
  sheet.putImageData(pixels, (frame % 16) * size, Math.floor(frame / 16) * size);
  return knot;
}
for (let frame = 0; frame < 160; frame++) {
  knots.push(bake(frame, (ctx) => drawClimber(ctx, frame), smooth((140 - frame) / 45)));
}
const slips = [-1, 1].map((side, row) => Array.from({ length: 16 }, (_, i) =>
  bake(knots.length + row * 16 + i, (ctx) => drawSlip(ctx, i, side), 1)));

function save(path, bytes) {
  if (check) assert.ok(readFileSync(path).equals(bytes), `Out of sync: ${path}`);
  else writeFileSync(path, bytes);
}
const encode = (canvas) => execFileSync("magick", [
  "png:-", "+dither", "-colors", "128", "-define", "webp:lossless=true", "webp:-",
], { input: canvas.toBuffer("image/png") });
const traveler = encode(atlas);
save(art("traveler.webp"), traveler);
save(resolve(root, "lib/ascent/poses.json"),
  Buffer.from(JSON.stringify({ ledges, knots, contacts, strike, slips }) + "\n"));

// The first live frame and the still are registered to the same collar.
const still = createCanvas(256, 384);
const ctx = still.getContext("2d");
ctx.imageSmoothingEnabled = false;
const [x, y] = knots[0];
ctx.drawImage(await loadImage(traveler), 0, 0, size, size, x - 60, y - 40, size, size);
ctx.drawImage(await loadImage(resolve(root, "public/studio/summit-motion.webp")),
  0, 0, 192, 112, x - 91, y - 19, 96, 56);
save(art("trailhead.webp"), encode(still));

const sky = bakeSky(createCanvas, await loadImage(art("range.webp")));
save(art("sky.webp"), execFileSync("magick", [
  "png:-", "-quality", "92", "webp:-",
], { input: sky.toBuffer("image/png") }));
