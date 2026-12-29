import { knots, ledges, slips } from "./poses.json";

export const summitFrame = ledges[ledges.length - 1].frame;

export function climbProgress(top: number, height: number, viewport: number) {
  // Start at About, finish at Contact. Opening Earlier roles changes the run.
  const run = height - viewport;
  if (run <= 0) return 0;
  return Math.max(0, Math.min(1, -top / run));
}

export function climbTarget(progress: number) {
  // Each grip tracks the scroll. Let the final pole plant finish on its own.
  return progress < 0.88 ? summitFrame * progress / 0.88 : knots.length - 1;
}

export function advanceFrame(frame: number, target: number, seconds: number) {
  const distance = target - frame;
  const speed = Math.max(38, Math.abs(distance) * 6);
  return frame + Math.sign(distance) * Math.min(Math.abs(distance), speed * seconds);
}

// Opening Earlier roles lengthens the route. Catch an actual snow lip, then
// let normal scroll tracking finish the reach to the new fractional position.
export function startSlip(from: number, target: number, start: number) {
  if (Math.min(from, summitFrame) - target < 3) return;
  // Within a quarter-step of the next foothold the boot is already over it.
  // On tall screens the traveler may already be standing at the summit.
  // In that case, hang from the summit itself before pulling back up.
  const step = ledges.findLastIndex(({ frame }, i) =>
    i + 3 < ledges.length && frame <= Math.min(target + 5, from - 2));
  if (step < 0) return;
  const grip = ledges[step + 3];
  const foot = ledges[step];
  const row = step % 2;
  return {
    from, target, start, foot, row,
    grip: { x: grip.x + (row ? 22 : -22), y: grip.y },
  };
}

export type Slip = NonNullable<ReturnType<typeof startSlip>>;

export function slipPose(slip: Slip, seconds: number) {
  const { row, from, foot } = slip;
  const offsets = slips[row];
  const tick = (seconds - slip.start) * 20;
  const i = Math.floor(tick);
  if (i >= offsets.length) return;
  // Two beats to lose footing, then accelerate until the glove catches.
  const fall = Math.max(0, Math.min(1, (tick - 2) / 6)) ** 2;
  const [dx, dy] = offsets[i];
  const y = knots[Math.round(from)][1];
  const drop = knots[foot.frame][1] - y;
  return {
    frame: from + (foot.frame - from) * fall,
    pose: knots.length + row * offsets.length + i,
    x: foot.x + dx,
    y: foot.y + dy - Math.round(drop * (1 - fall)),
    caught: fall === 1,
  };
}
