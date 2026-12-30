import { describe, expect, it } from "vitest";

import { placeMenuWithinViewport } from "../menuPosition";

const anchor = (overrides: Partial<{ top: number; right: number; bottom: number; left: number }>) => ({
  top: 100,
  right: 200,
  bottom: 128,
  left: 176,
  ...overrides,
});

describe("placeMenuWithinViewport", () => {
  it("opens to the right of the trigger when there is room", () => {
    expect(
      placeMenuWithinViewport({
        anchor: anchor({}),
        menuWidth: 160,
        menuHeight: 180,
        viewport: { width: 1000, height: 800 },
      }),
    ).toEqual({ left: 204, top: 100, maxHeight: 784 });
  });

  it("flips to the left of a trigger near the right edge", () => {
    expect(
      placeMenuWithinViewport({
        anchor: anchor({ left: 340, right: 372 }),
        menuWidth: 160,
        menuHeight: 180,
        viewport: { width: 390, height: 844 },
      }),
    ).toEqual({ left: 176, top: 100, maxHeight: 828 });
  });

  it("clamps a narrow viewport where neither side fits", () => {
    expect(
      placeMenuWithinViewport({
        anchor: anchor({ left: 5, right: 30 }),
        menuWidth: 160,
        menuHeight: 180,
        viewport: { width: 180, height: 320 },
      }),
    ).toEqual({ left: 12, top: 100, maxHeight: 304 });
  });

  it("clamps vertically and caps the height on a short landscape screen", () => {
    const placed = placeMenuWithinViewport({
      anchor: anchor({ top: 300, right: 800, left: 770, bottom: 330 }),
      menuWidth: 160,
      menuHeight: 220,
      viewport: { width: 844, height: 390 },
    });
    expect(placed.top + 220).toBeLessThanOrEqual(390 - 8);
    expect(placed.top).toBeGreaterThanOrEqual(8);
    expect(placed.maxHeight).toBe(374);

    const taller = placeMenuWithinViewport({
      anchor: anchor({ top: 100 }),
      menuWidth: 160,
      menuHeight: 600,
      viewport: { width: 390, height: 390 },
    });
    expect(taller.top).toBe(8);
    expect(taller.maxHeight).toBe(374);
  });
});
