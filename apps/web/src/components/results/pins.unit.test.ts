import { describe, expect, it } from "vitest";
import { spreadPins, type Point } from "./pins.js";

const SIZE = { width: 400, height: 300 };

function overlaps(points: readonly Point[], gap: number): boolean {
  return points.some((a, i) =>
    points.some((b, j) => i < j && Math.abs(a.x - b.x) < gap && Math.abs(a.y - b.y) < gap),
  );
}

describe("spreadPins", () => {
  it("no mueve los números que ya están separados", () => {
    const points = [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
    ];
    expect(spreadPins(points, 44, SIZE)).toEqual(points);
  });

  it("separa los que coinciden y deja el primero en su sitio", () => {
    const same = Array.from({ length: 5 }, () => ({ x: 200, y: 150 }));
    const placed = spreadPins(same, 44, SIZE);
    expect(placed[0]).toEqual({ x: 200, y: 150 });
    expect(overlaps(placed, 44)).toBe(false);
  });

  it("mantiene todos los números dentro de la imagen", () => {
    const placed = spreadPins(
      [
        { x: 0, y: 0 },
        { x: 0, y: 0 },
        { x: 400, y: 300 },
      ],
      44,
      SIZE,
    );
    for (const { x, y } of placed) {
      expect(x).toBeGreaterThanOrEqual(22);
      expect(x).toBeLessThanOrEqual(378);
      expect(y).toBeGreaterThanOrEqual(22);
      expect(y).toBeLessThanOrEqual(278);
    }
    expect(overlaps(placed, 44)).toBe(false);
  });
});
