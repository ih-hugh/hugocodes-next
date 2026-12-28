import { reflect } from './reflections';
import { paintSummit } from './summit';
import { prepareGrove, type Landscape } from './trees';

const frameMs = 50;
const cycle = 480;

/** Keep the two independent scenes on the same motion and data-saving policy. */
export function animateLandscapes(home: HTMLElement) {
  const mask = new Image();
  const scenes = Array.from(
    home.querySelectorAll<HTMLCanvasElement>('[data-summit], [data-bay]'),
    (canvas) => animateLandscape(canvas, mask),
  );
  return () => scenes.forEach((stop) => stop?.());
}

function animateLandscape(canvas: HTMLCanvasElement, mask: HTMLImageElement) {
  const main = canvas.closest('main');
  const art = canvas.parentElement?.querySelector('img');
  if (!art) return;
  const sheet = canvas.hasAttribute('data-summit') ? new Image() : null;
  const reducedData = matchMedia('(prefers-reduced-data: reduce)');
  const connection = (
    navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }
  ).connection;
  let visible = false;
  let stopped = false;
  let context: CanvasRenderingContext2D | null = null;
  let scene: Landscape | undefined;
  let revision = 0;
  let grove: ReturnType<typeof prepareGrove>;
  let request = 0;
  let next = 0;
  let frame = 0;

  function draw(now: number) {
    if (now >= next && context && scene) {
      const phase = (frame / cycle) * 2 * Math.PI;
      context.clearRect(0, 0, canvas.width, canvas.height);
      reflect(context, scene, phase);
      grove?.(context, phase);
      if (sheet) paintSummit(context, sheet, frame, phase);
      frame = (frame + 1) % cycle;
      // Absorb display jitter without skipping poses after a slow first paint.
      next = Math.max(next + frameMs, now + frameMs / 2);
    }
    request = requestAnimationFrame(draw);
  }

  const sync = () => {
    if (stopped) return;
    const saveData = reducedData.matches || connection?.saveData;
    if (!visible || saveData || document.hidden || main?.inert) {
      cancelAnimationFrame(request);
      next = request = 0;
      if (saveData) {
        context?.clearRect(0, 0, canvas.width, canvas.height);
        frame = 0;
      }
      return;
    }
    if (!art.complete || !art.naturalWidth) return;
    const current = sheet ? 'summit' : art.naturalWidth < art.naturalHeight ? 'mobile' : 'horizon';
    if (scene !== current) {
      // A rotation can swap the painting during decode. Never reuse an old
      // foreground, or let a late result overwrite a newer orientation.
      scene = current;
      const version = ++revision;
      cancelAnimationFrame(request);
      next = request = 0;
      context = null;
      grove = undefined;
      canvas.width = art.naturalWidth;
      canvas.height = art.naturalHeight;
      if (!mask.src) mask.src = '/studio/trees.webp';
      if (sheet && !sheet.src) sheet.src = '/studio/summit-motion.webp';
      // In WebKit the image can be complete before drawImage can copy its
      // pixels. An empty copy would leave just the background under the trees.
      Promise.all([
        art.decode(),
        sheet?.decode(),
        mask.decode().then(
          () => mask,
          () => null,
        ),
      ])
        .then(([, , trees]) => {
          if (stopped || version !== revision) return;
          if (trees) grove = prepareGrove(current, art, trees);
          context = canvas.getContext('2d');
          sync();
        })
        .catch(() => {
          // Keep the original art. A later load can retry an interrupted decode.
          if (version === revision) scene = undefined;
        });
      return;
    }
    if (context && !request) request = requestAnimationFrame(draw);
  };

  const observer = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting);
    sync();
  });
  observer.observe(canvas);
  const dialog = new MutationObserver(sync);
  if (main) dialog.observe(main, { attributes: true, attributeFilter: ['inert'] });
  art.addEventListener('load', sync);
  document.addEventListener('visibilitychange', sync);
  reducedData.addEventListener('change', sync);
  connection?.addEventListener('change', sync);

  return () => {
    stopped = true;
    cancelAnimationFrame(request);
    context?.clearRect(0, 0, canvas.width, canvas.height);
    observer.disconnect();
    dialog.disconnect();
    art.removeEventListener('load', sync);
    document.removeEventListener('visibilitychange', sync);
    reducedData.removeEventListener('change', sync);
    connection?.removeEventListener('change', sync);
  };
}
