// Run via check-summit.mjs so both scenes use the same media preferences and browser.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { ledges } = createRequire(import.meta.url)("../lib/ascent/poses.json");

function scroll(page, progress) {
  return page.locator(".profile-sections").evaluate((profile, p) => {
    const { top, height } = profile.getBoundingClientRect();
    scrollTo({ top: scrollY + top + p * (height - innerHeight), behavior: "instant" });
  }, progress);
}

async function leaveClimb(page) {
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForFunction(() => document.querySelector(".ascent").getBoundingClientRect().top > innerHeight);
  // Allow the IntersectionObserver to suspend the scene before taking a sample.
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function checkPosition(page, index) {
  const fraction = index / (ledges.length - 1);
  await scroll(page, fraction === 1 ? 1 : 0.88 * fraction);
  await page.waitForFunction((expected) => {
    const stage = document.querySelector(".ascent[data-painted]");
    return stage && Math.abs(Number(stage.style.getPropertyValue("--climb")) - expected) < 0.002;
  }, fraction);
  return page.locator("canvas.ascent-traveler").evaluate((canvas, step) => {
    // Verify the actual sole on each shelf. Powder and the scarf are lighter.
    const ctx = canvas.getContext("2d");
    const { width, height } = canvas;
    const pixels = ctx.getImageData(0, 0, width, height).data;
    let bottom = -1;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] > 225 && pixels[i] < 40 && pixels[i + 1] < 60 && pixels[i + 2] < 90) {
        bottom = Math.floor(i / 4 / width);
      }
    }
    if (Math.abs(bottom - step.y) > 3) throw new Error(`Boot at ${bottom}, expected ${step.y}`);
    const box = canvas.getBoundingClientRect();
    const still = document.querySelector("img.ascent-traveler").getBoundingClientRect();
    if (["x", "y", "width", "height"].some((key) => box[key] !== still[key])) {
      throw new Error("Climb canvas and still have different bounds");
    }
    return { x: box.x + box.width / 2, y: box.y + bottom * box.height / height };
  }, ledges[index]);
}

async function checkMotion(page, moving) {
  await page.locator("canvas.ascent-range").evaluate(async (canvas, moving) => {
    const range = canvas.getContext("2d");
    const still = document.querySelector("img.ascent-range").getBoundingClientRect();
    const box = canvas.getBoundingClientRect();
    if (["x", "y", "width", "height"].some((key) => box[key] !== still[key])) {
      throw new Error("Landscape canvas and still have different bounds");
    }
    const traveler = document.querySelector("canvas.ascent-traveler").getContext("2d");
    const patches = {
      scarf: () => traveler.getImageData(20, 0, 72, 384).data,
      stars: () => range.getImageData(325, 100, 150, 116).data,
      streaks: () => range.getImageData(215, 236, 130, 39).data,
      clouds: () => range.getImageData(273, 350, 111, 59).data,
      water: () => range.getImageData(259, 823, 148, 66).data,
    };
    const first = patches.scarf();
    if (!first.some((v, i) => i % 4 === 0 && v > 130 && first[i + 1] < 65)) {
      throw new Error("Missing red scarf");
    }
    const sun = () => range.getImageData(764, 270, 181, 137).data;
    const disk = sun();
    const initial = new Map(Object.entries(patches).map(([name, read]) => [name, read()]));
    const deadline = performance.now() + (moving ? 7000 : 500);
    do {
      await new Promise((resolve) => setTimeout(resolve, 100));
      for (const [name, pixels] of initial) {
        if (patches[name]().some((v, i) => v !== pixels[i])) {
          if (!moving) throw new Error(name + " still running");
          initial.delete(name);
        }
      }
      if (sun().some((v, i) => v !== disk[i])) throw new Error("Sun drifted with stars");
    } while (initial.size && performance.now() < deadline);
    if (moving && initial.size) throw new Error("Static layers: " + [...initial.keys()].join(", "));
  }, moving);
}

async function checkRoles(page) {
  const summary = page.locator(".earlier summary");
  await summary.evaluate((el) => scrollBy({
    top: el.getBoundingClientRect().top - innerHeight * 0.65, behavior: "instant",
  }));
  const settled = () => page.waitForFunction(() => {
    const { top, height } = document.querySelector(".profile-sections").getBoundingClientRect();
    const camera = Number(document.querySelector(".ascent").style.getPropertyValue("--climb"));
    return Math.abs(camera + top / ((height - innerHeight) * 0.88)) < 0.001 && camera;
  }).then((handle) => handle.jsonValue());
  const before = await settled();
  const scrollTop = await page.evaluate(() => scrollY);
  // Only the slip poses swing the dark glove out this far on either side.
  await Promise.all([
    page.waitForFunction(() => {
      const ctx = document.querySelector("canvas.ascent-traveler").getContext("2d");
      return [77, 168].some((x) => {
        const pixels = ctx.getImageData(x, 0, 11, 384).data;
        for (let i = 0; i < pixels.length; i += 4) {
          if (pixels[i + 3] > 220 && pixels[i] < 40 && pixels[i + 1] < 60 &&
              pixels[i + 2] > 24 && pixels[i + 2] < 90) return true;
        }
        return false;
      });
    }, null, { timeout: 8000 }),
    summary.tap(),
  ]);
  const lower = await settled();
  assert.ok(lower < before - 0.05, "Opening roles did not extend the climb");
  assert.ok(Math.abs(await page.evaluate(() => scrollY) - scrollTop) < 2, "Opening roles moved the page");
  await checkMotion(page, true);
  await summary.press("Enter");
  assert.ok(Math.abs(await settled() - before) < 0.002, "Closing roles lost the original position");
}

export async function checkRecovery(browser, url) {
  for (const name of ["traveler.webp", "sky.webp"]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.route("**/studio/ascent/" + name, (route) => route.abort(), { times: 1 });
    await page.goto(url);
    const blocked = page.waitForEvent("requestfailed", (request) => request.url().endsWith(name));
    await scroll(page, 0);
    await blocked;
    for (const layer of ["traveler", "range"]) {
      const still = page.locator("img.ascent-" + layer);
      await still.evaluate((img) => img.decode());
      assert.equal(await still.isVisible(), true);
    }
    assert.equal(await page.locator(".ascent .summit-motion").isVisible(), false);
    await leaveClimb(page);
    await checkPosition(page, 0);
    await checkMotion(page, true);
    await page.close();
  }
}

export async function checkAscent(page, mode, assets) {
  const still = page.locator("img.ascent-traveler");
  const toggle = page.locator(".ascent .summit-motion");
  await scroll(page, 0);
  await page.locator(".ascent img").evaluateAll((images) => Promise.all(images.map((i) => i.decode())));
  if (mode !== "active") {
    await scroll(page, 1);
    assert.equal(await still.isVisible(), true);
    assert.equal(await page.locator("img.ascent-range").isVisible(), true);
    assert.equal(await toggle.isVisible(), false);
    assert.deepEqual(assets, []);
    return;
  }

  // The ascent runs on a fixed vertical axis on both sides of a rotation.
  for (const viewport of [{ width: 939, height: 577 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    const start = await checkPosition(page, 0);
    assert.equal(await still.isVisible(), false);
    assert.equal(await page.locator("img.ascent-range").isVisible(), false);
    await checkMotion(page, true);
    let last = start;
    for (let index = 1; index < ledges.length; index++) {
      const point = await checkPosition(page, index);
      assert.ok(Math.abs(start.x - point.x) < 1, "Cliff drifted sideways");
      assert.ok(point.y < last.y, "Traveler did not ascend");
      last = point;
    }
    assert.ok(start.y - last.y > 0.4 * (await page.locator(".ascent").boundingBox()).height);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await checkRoles(page);
  }

  await page.getByRole("button", { name: "Pause climb animation" }).tap();
  await scroll(page, 0);
  await checkMotion(page, false);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await still.waitFor();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByRole("button", { name: "Resume climb animation" }).tap();
  await checkPosition(page, 0);
  await checkMotion(page, true);

  // Exercise the modal guard while the climb is visible, without starting a second film.
  const reel = page.locator(".studio-player");
  await reel.evaluate((dialog) => dialog.showModal());
  await checkMotion(page, false);
  await reel.evaluate((dialog) => dialog.close());
  await checkMotion(page, true);
  await leaveClimb(page);
  await checkMotion(page, false);
}
