import { describe, expect, it } from "vitest";
import { advanceFrame, climbProgress, climbTarget, slipPose, startSlip, summitFrame } from "./ascent";
import { contacts, knots, ledges, slips, strike } from "./poses.json";

describe("Summit scroll choreography", () => {
  it("uses only the profile scroll range, including newly opened roles", () => {
    expect(climbProgress(950, 4200, 900)).toBe(0);
    expect(climbProgress(0, 4200, 900)).toBe(0);
    expect(climbProgress(-1650, 4200, 900)).toBe(0.5);
    expect(climbProgress(-1650, 7500, 900)).toBe(0.25);
    expect(climbProgress(-3300, 4200, 900)).toBe(1);
    expect(climbProgress(-3500, 4200, 900)).toBe(1);
    expect(climbProgress(-12, 900, 900)).toBe(0);
  });

  it("tracks scroll continuously, then finishes the pole plant before the footer", () => {
    expect(climbTarget(0)).toBe(0);
    expect(climbTarget(0.44)).toBe(summitFrame / 2);
    expect(climbTarget(0.87)).toBeLessThan(summitFrame);
    expect(strike.frame).toBeGreaterThan(summitFrame);
    expect(climbTarget(0.9)).toBeGreaterThan(strike.frame);
    expect(climbTarget(1)).toBe(knots.length - 1);
  });

  it("climbs seven levels on one vertical line, allowing shoulder sway", () => {
    expect(ledges).toHaveLength(8);
    const [startX, startY] = knots[0];
    for (const [i, { frame, x, y }] of ledges.entries()) {
      expect(x).toBe(ledges[0].x);
      expect(y).toBe(ledges[0].y - 33 * i);
      expect(y - knots[frame][1]).toBeGreaterThan(64);
      expect(y - knots[frame][1]).toBeLessThan(71);
    }
    for (const [x] of knots) expect(Math.abs(x - startX)).toBeLessThan(12);
    expect(startY - knots.at(-1)![1]).toBeGreaterThan(225);
  });

  it("kicks up snow at alternating boots and plants the staff on the summit", () => {
    expect(contacts).toHaveLength(ledges.length - 1);
    for (const [i, contact] of contacts.entries()) {
      const step = ledges[Math.min(i + 2, ledges.length - 1)];
      expect(contact.y).toBe(step.y);
      expect(Math.sign(contact.x - step.x)).toBe(i % 2 ? 1 : -1);
      expect(contact.frame).toBe(ledges[i + 1].frame - 1);
    }
    expect(strike.y).toBe(ledges.at(-1)!.y);
    expect(strike.x).toBeGreaterThan(contacts.at(-2)!.x);
  });

  it("lands exactly, including after a mid-step reversal or a long frame", () => {
    let frame = advanceFrame(0, 15, 0.1);
    expect(frame).toBeGreaterThan(0);
    expect(frame).toBeLessThan(15);
    frame = advanceFrame(frame, 0, 0.01);
    expect(frame).toBeGreaterThan(0);
    expect(advanceFrame(frame, 0, 1)).toBe(0);
    for (const { frame: target } of [...ledges, ...ledges.toReversed()]) {
      for (let i = 0; i < 90; i++) frame = advanceFrame(frame, target, 1 / 60);
      expect(frame).toBe(target);
    }
  });

  it("only slips if the route has grown under the traveler", () => {
    expect(startSlip(-1, 34, 0)).toBeUndefined();
    expect(startSlip(52, 52, 0)).toBeUndefined();
    expect(startSlip(55, 54, 0)).toBeUndefined();
    expect(startSlip(55, 83, 0)).toBeUndefined();
    expect(startSlip(knots.length - 1, summitFrame, 0)).toBeUndefined();
  });

  it("can catch the summit when Earlier roles opens on a tall portrait display", () => {
    const slip = startSlip(knots.length - 1, 115, 0)!;
    expect(slip.grip.y).toBe(ledges.at(-1)!.y);
    expect(slip.foot.y - slip.grip.y).toBe(99);
    expect(slipPose(slip, 0.5)!.caught).toBe(true);
  });

  it("catches either hand on the snow, settles into a matching pose and releases the camera", () => {
    for (const target of [46, 58.5, 63, 87]) {
      const slip = startSlip(102.25, target, 12)!;
      const { foot, grip } = slip;
      expect(foot.frame - target).toBeLessThanOrEqual(5);
      expect(target - foot.frame).toBeLessThan(15);
      expect(grip.y).toBe(foot.y - 3 * 33);
      expect(Math.sign(grip.x - foot.x)).toBe(slip.row ? 1 : -1);
      expect(slipPose(slip, 12.09)!.frame).toBe(slip.from);
      const falling = slipPose(slip, 12.25)!;
      expect(falling.frame).toBeLessThan(slip.from);
      expect(falling.frame).toBeGreaterThan(foot.frame);
      expect(falling.pose).toBeGreaterThanOrEqual(knots.length);
      expect(falling.caught).toBe(false);
      const hang = slipPose(slip, 12.51)!;
      expect(hang.caught).toBe(true);
      expect(hang.frame).toBe(foot.frame);
      const rest = slipPose(slip, 12.79)!;
      expect(rest.pose).toBeLessThan(knots.length + slips.flat().length);
      expect([rest.x, rest.y]).toEqual(knots[foot.frame]);
      expect(slipPose(slip, 12.81)).toBeUndefined();
    }
  });
});
