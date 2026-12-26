import { describe, expect, it } from "vitest";

import {
  createChaosIcon,
  getChaosTransform,
  ICON_SIZE,
  stepChaosIcon,
  type ChaosIcon,
} from "@/lib/chaos-animation";

const BOUNDS = { width: 600, height: 400 };

const ICON: ChaosIcon = {
  x: 200,
  y: 150,
  velocityX: 30,
  velocityY: 0,
  cruiseSpeed: 30,
  phase: 0,
};

const getSpeed = (icon: ChaosIcon) => Math.hypot(icon.velocityX, icon.velocityY);

describe("createChaosIcon", () => {
  it("starts icons in separate grid cells", () => {
    const icons = [0, 1, 3].map((index) => createChaosIcon(index, BOUNDS, () => 0));

    expect(icons.map(({ x, y }) => [x, Math.round(y)])).toEqual([
      [0, 0],
      [200, 0],
      [0, 133],
    ]);
  });

  it("keeps icons inside the area and moving at their cruise speed", () => {
    for (let index = 0; index < 8; index++) {
      const icon = createChaosIcon(index, BOUNDS, () => 0.999);

      expect(icon.x).toBeLessThanOrEqual(BOUNDS.width - ICON_SIZE);
      expect(icon.y).toBeLessThanOrEqual(BOUNDS.height - ICON_SIZE);
      expect(getSpeed(icon)).toBeCloseTo(icon.cruiseSpeed);
    }
  });
});

describe("stepChaosIcon", () => {
  it("drifts by velocity times time without changing the original", () => {
    expect(stepChaosIcon(ICON, BOUNDS, 0.5)).toMatchObject({ x: 215, y: 150 });
    expect(ICON.x).toBe(200);
  });

  it("bounces off each wall", () => {
    const maxX = BOUNDS.width - ICON_SIZE;
    const maxY = BOUNDS.height - ICON_SIZE;
    const step = (changes: Partial<ChaosIcon>) =>
      stepChaosIcon({ ...ICON, ...changes }, BOUNDS, 0.1);

    const left = step({ x: 1, velocityX: -30 });
    expect(left.x).toBe(0);
    expect(left.velocityX).toBeGreaterThan(0);

    const right = step({ x: maxX - 1 });
    expect(right.x).toBe(maxX);
    expect(right.velocityX).toBeLessThan(0);

    const top = step({ y: 1, velocityX: 0, velocityY: -30 });
    expect(top.y).toBe(0);
    expect(top.velocityY).toBeGreaterThan(0);

    const bottom = step({ y: maxY - 1, velocityX: 0, velocityY: 30 });
    expect(bottom.y).toBe(maxY);
    expect(bottom.velocityY).toBeLessThan(0);
  });

  it("moves away from a nearby pointer and ignores a distant one", () => {
    const center = { x: ICON.x + ICON_SIZE / 2, y: ICON.y + ICON_SIZE / 2 };

    const pushed = stepChaosIcon(ICON, BOUNDS, 0.05, { x: center.x + 40, y: center.y });
    expect(pushed.velocityX).toBeLessThan(0);

    const distant = stepChaosIcon(ICON, BOUNDS, 0.05, { x: center.x + 121, y: center.y });
    expect(distant).toEqual(stepChaosIcon(ICON, BOUNDS, 0.05));
  });

  it("caps the speed and eases back to the cruise speed", () => {
    let icon = stepChaosIcon({ ...ICON, velocityX: 5000 }, BOUNDS, 0.01);
    expect(getSpeed(icon)).toBeCloseTo(320);

    for (let frame = 0; frame < 600; frame++) icon = stepChaosIcon(icon, BOUNDS, 1 / 60);
    expect(getSpeed(icon)).toBeCloseTo(ICON.cruiseSpeed, 1);
  });

  it("pulls an icon back inside after the area shrinks, keeping its speed", () => {
    const icon = stepChaosIcon(ICON, { width: 100, height: 100 }, 0);

    expect(icon).toMatchObject({ x: 44, y: 44 });
    expect(getSpeed(icon)).toBeCloseTo(30);
  });

  it("stays at the corner when the area is smaller than an icon", () => {
    expect(stepChaosIcon(ICON, { width: 0, height: 0 }, 0)).toMatchObject({ x: 0, y: 0 });
  });
});

describe("getChaosTransform", () => {
  it("combines position, rotation and scale", () => {
    expect(getChaosTransform(ICON, 0)).toBe("translate(200px, 150px) rotate(0deg) scale(1)");
  });
});
