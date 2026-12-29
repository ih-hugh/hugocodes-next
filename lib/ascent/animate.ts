import { advanceFrame, climbProgress, climbTarget, slipPose, startSlip, summitFrame, type Slip } from "./ascent";
import { paintLandscape } from "./landscape";
import { contacts, knots, strike } from "./poses.json";

type Impact = { x: number; y: number; start: number; pole: boolean };

// Snow shakes loose on contact. The final staff strike has its own gold flash.
function powder(ctx: CanvasRenderingContext2D, hit: Impact, time: number) {
  const p = (time - hit.start) / 0.55;
  if (p >= 1) return;
  const { x, y, pole } = hit;
  ctx.globalAlpha = 1 - p * p;
  for (let i = 0; i < (pole ? 19 : 10); i++) {
    const dx = (i % 2 ? 1 : -1) * (3 + p * (13 + (i * 19) % 31));
    const dy = 44 * p * p - p * (35 + (i * 23) % 47);
    const size = i % 3 ? 1 : 2;
    ctx.fillStyle = i % 2 ? "#fff9db" : pole ? "#ffba54" : "#a5fced";
    ctx.fillRect(Math.round(x + dx), Math.round(y + dy), size, size);
  }
  if (pole && p < 0.7) {
    const ray = Math.round(14 * (1 - p / 0.7) ** 2);
    ctx.fillStyle = "#fff5bb";
    for (let i = 0; i < ray; i++) {
      const half = Math.round(ray * 0.26 * (1 - i / ray) ** 5);
      ctx.fillRect(x - i, y - half, 2 * i + 1, 2 * half + 1);
      ctx.fillRect(x - half, y - i, 2 * half + 1, 2 * i + 1);
    }
  }
  ctx.globalAlpha = 1;
}

export function animateAscent(stage: HTMLElement) {
  const profile = stage.parentElement;
  const canvas = stage.querySelector<HTMLCanvasElement>("canvas.ascent-traveler");
  const landscape = stage.querySelector<HTMLCanvasElement>("canvas.ascent-range");
  const range = stage.querySelector<HTMLImageElement>("img.ascent-range");
  const ridge = stage.querySelector<HTMLImageElement>(".ascent-ridge > img");
  if (!profile || !canvas || !landscape || !range || !ridge) return null;
  const ctx = canvas.getContext("2d");
  const background = landscape.getContext("2d");
  if (!ctx || !background) return null;
  ctx.imageSmoothingEnabled = false;
  background.imageSmoothingEnabled = false;
  const reel = document.querySelector<HTMLDialogElement>(".studio-player");
  const earlier = profile.querySelector<HTMLDetailsElement>("details.earlier");
  const traveler = new Image();
  const scarf = new Image();
  const sky = new Image();
  let visible = false;
  let paused = false;
  let stopped = false;
  let loading = false;
  let ready = false;
  let request = 0;
  let previous = 0;
  let clock = 0;
  let frame = -1;
  let lastPose = -1;
  let lastWind = -1;
  let dirty = true;
  let progress = 0;
  let impact: Impact | undefined;
  let opening = false;
  let slip: Slip | undefined;

  const draw = (now: number) => {
    const dt = previous ? Math.min(0.05, (now - previous) / 1000) : 0;
    previous = now;
    clock += dt;
    if (dirty) {
      const { top, height } = profile.getBoundingClientRect();
      progress = climbProgress(top, height, window.innerHeight);
    }
    const target = climbTarget(progress);
    const before = frame;
    if (opening) {
      slip = startSlip(frame, target, clock);
      opening = false;
    }
    // The reader can interrupt the catch by continuing to scroll or closing
    // the details. Don't hold the camera at a stale position.
    if (slip && Math.abs(target - slip.target) > 8) slip = undefined;
    const stumble = slip && slipPose(slip, clock);
    if (slip && stumble?.caught && before > slip.foot.frame) {
      impact = { ...slip.grip, start: clock, pole: false };
    }
    if (!stumble) slip = undefined;
    frame = stumble?.frame ?? (frame < 0 ? target : advanceFrame(frame, target, dt));
    const pose = stumble?.pose ?? Math.round(frame);
    const wind = Math.floor(clock * 20) % 80;

    if (dirty || before !== frame) {
      const camera = Math.min(1, frame / summitFrame);
      stage.style.setProperty("--climb", camera.toFixed(5));
      dirty = false;
    }
    if (before >= 0 && frame > before) {
      const step = contacts.find(({ frame: at }) => before < at && frame >= at);
      if (step) impact = { ...step, start: clock, pole: false };
      if (before < strike.frame && frame >= strike.frame) {
        impact = { ...strike, start: clock, pole: true };
      }
    }
    if (wind !== lastWind) paintLandscape(background, range, sky, clock);
    if (pose !== lastPose || wind !== lastWind || impact || stumble) {
      lastPose = pose;
      lastWind = wind;
      const [x, y] = stumble ? [stumble.x, stumble.y] : knots[pose];
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(traveler, (pose % 16) * 128, Math.floor(pose / 16) * 128,
        128, 128, x - 60, y - 40, 128, 128);
      // Same 80 wind poses and collar anchor as the summit banner.
      ctx.drawImage(scarf, (wind % 10) * 192, Math.floor(wind / 10) * 112,
        192, 112, x - 91, y - 19, 96, 56);
      if (impact) {
        powder(ctx, impact, clock);
        if (clock - impact.start >= 0.55) impact = undefined;
      }
      if (before < 0) stage.dataset.painted = "";
    }
    request = requestAnimationFrame(draw);
  };

  const sync = () => {
    if (stopped) return;
    if (!visible || document.hidden || paused || reel?.open) {
      cancelAnimationFrame(request);
      previous = request = 0;
      opening = false;
      if (!visible) slip = undefined;
      return;
    }
    if (!ready && !loading) {
      loading = true;
      traveler.src = "/studio/ascent/traveler.webp";
      scarf.src = "/studio/summit-motion.webp";
      sky.src = "/studio/ascent/sky.webp";
      Promise.all([ridge.decode(), range.decode(), traveler.decode(), scarf.decode(), sky.decode()])
        .then(() => { ready = true; sync(); })
        .catch(() => {
          // WebKit can reuse a failed decode if assigned the same URL. Clear
          // the detached sheets so returning to the climb can retry them.
          traveler.removeAttribute("src");
          scarf.removeAttribute("src");
          sky.removeAttribute("src");
          loading = false;
        });
    }
    if (ready && !request) {
      dirty = true;
      request = requestAnimationFrame(draw);
    }
  };

  const measure = () => { dirty = true; };
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const resize = new ResizeObserver(measure);
  const modal = new MutationObserver(sync);
  const roles = new MutationObserver(() => {
    opening = Boolean(earlier?.open && request);
    if (!opening) slip = undefined;
    measure();
  });
  view.observe(stage);
  resize.observe(profile);
  if (reel) modal.observe(reel, { attributes: true, attributeFilter: ["open"] });
  if (earlier) roles.observe(earlier, { attributes: true, attributeFilter: ["open"] });
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("scroll", measure, { passive: true });
  window.addEventListener("resize", measure);

  return {
    setPaused(value: boolean) {
      paused = value;
      sync();
    },
    destroy() {
      stopped = true;
      cancelAnimationFrame(request);
      view.disconnect();
      resize.disconnect();
      modal.disconnect();
      roles.disconnect();
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      stage.style.removeProperty("--climb");
      delete stage.dataset.painted;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      background.clearRect(0, 0, landscape.width, landscape.height);
    },
  };
}
