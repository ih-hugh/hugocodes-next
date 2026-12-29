// Use the Playwright installation from the BytFrontier web suite. See AGENTS.md.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { checkAscent, checkRecovery } from "./check-ascent.mjs";

const { webkit, chromium } = createRequire(import.meta.url)("@playwright/test");
const [url = "http://localhost:3000/", engine = "webkit"] = process.argv.slice(2);
assert.ok(["webkit", "chrome"].includes(engine));
const browser = engine === "webkit"
  ? await webkit.launch()
  : await chromium.launch({ executablePath: process.env.CHROME_BIN, channel: "chrome" });

async function check(mode) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: mode === "reduced" ? "reduce" : "no-preference",
    javaScriptEnabled: mode !== "noscript",
  });
  const assets = [];
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (/\/(trees|summit-motion|traveler|sky)\.webp$|\.mp4$/.test(path)) assets.push(path);
  });
  if (mode === "save") {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "connection", {
        value: Object.assign(new EventTarget(), { saveData: true }),
      });
    });
  }

  await page.goto(url);
  const art = page.locator("img.summit-art");
  const canvas = page.locator("[data-summit]");
  const toggle = page.locator(".summit .summit-motion");
  const waitForScarf = (visible) => page.waitForFunction((expected) => {
    const c = document.querySelector("[data-summit]").getContext("2d");
    return c.getImageData(1330, 411, 91, 66).data.some(Boolean) === expected;
  }, visible);
  await art.evaluate((image) => image.decode());
  assert.equal(await page.locator("main").evaluate((el) => getComputedStyle(el).opacity), "1");
  assert.equal(await page.locator("h1").isVisible(), true);

  if (mode === "active") {
    // Observe actual pixels in each independent layer, including after rotation.
    for (const viewport of [{ width: 390, height: 844 }, { width: 939, height: 577 }]) {
      await page.setViewportSize(viewport);
      await waitForScarf(true);
      assert.deepEqual(await canvas.boundingBox(), await art.boundingBox());
      await canvas.evaluate(async (layer) => {
        const context = layer.getContext("2d");
        const areas = {
          scarf: [1320, 410, 90, 72],
          pine: [1210, 540, 58, 42],
          river: [938, 553, 131, 32],
        };
        const pixels = (box) => context.getImageData(...box).data;
        for (const [name, box] of Object.entries(areas)) {
          const first = pixels(box);
          const deadline = performance.now() + 8000;
          while (!pixels(box).some((value, i) => value !== first[i])) {
            if (performance.now() > deadline) throw new Error(name + " is static");
            await new Promise((resolve) => setTimeout(resolve, 100));
          }
        }
      });
    }
    assert.deepEqual(assets.sort(), ["/studio/summit-motion.webp", "/studio/trees.webp"]);
    await page.getByRole("button", { name: "Pause banner animation" }).tap();
    await waitForScarf(false);
    await page.getByRole("button", { name: "Resume banner animation" }).tap();
    await waitForScarf(true);
    await page.locator(".reel-trigger").tap();
    await page.waitForFunction(() => document.querySelector(".studio-player video")?.currentTime > 0.2);
    assert.equal(await canvas.isVisible(), false);
    await page.getByRole("button", { name: "Close reel" }).tap();
    await canvas.waitFor();
    await waitForScarf(true);
  } else {
    assert.equal(await toggle.isVisible(), false);
    assert.deepEqual(assets, []);
  }
  await checkAscent(page, mode, assets);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(engine, browser.version(), mode, "passed");
}

try {
  for (const mode of ["active", "reduced", "save", "noscript"]) await check(mode);
  await checkRecovery(browser, url);
  console.log(engine, browser.version(), "climb recovery passed");
} finally {
  await browser.close();
}
