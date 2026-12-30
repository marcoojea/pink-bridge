import { describe, expect, it } from "vitest";
import { cropAround } from "./crop.js";

const CAPTURE = { width: 1280, height: 1269 };

describe("cropAround", () => {
  it("centra el elemento en un recorte de 5 a 2", () => {
    expect(cropAround({ x: 600, y: 600, width: 100, height: 40 }, CAPTURE)).toEqual({
      x: 530,
      y: 572,
      width: 240,
      height: 96,
    });
  });

  it("no se sale de la captura cuando el elemento está en una esquina", () => {
    const crop = cropAround({ x: 1240, y: 0, width: 40, height: 40 }, CAPTURE);
    expect(crop.x + crop.width).toBe(CAPTURE.width);
    expect(crop.y).toBe(0);
  });

  it("no pide más ancho ni más alto que la captura", () => {
    const crop = cropAround({ x: 0, y: 0, width: 390, height: 900 }, { width: 390, height: 100 });
    expect(crop).toEqual({ x: 0, y: 0, width: 390, height: 100 });
  });
});
