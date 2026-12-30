import { describe, expect, it } from "vitest";
import { toVisibleBox } from "./capture.js";

const SIZE = { width: 1280, height: 800 };

describe("toVisibleBox", () => {
  it("redondea hacia fuera para no cortar el elemento", () => {
    expect(toVisibleBox([10.6, 20.2, 30.1, 40.1], SIZE)).toEqual({
      x: 10,
      y: 20,
      width: 31,
      height: 41,
    });
  });

  it("recorta lo que se sale de la captura", () => {
    expect(toVisibleBox([-20, 780, 2000, 100], SIZE)).toEqual({
      x: 0,
      y: 780,
      width: 1280,
      height: 20,
    });
  });

  it("descarta lo que no se ve", () => {
    expect(toVisibleBox([-9999, 0, 50, 50], SIZE)).toBeNull();
    expect(toVisibleBox([0, 900, 50, 50], SIZE)).toBeNull();
    expect(toVisibleBox([10, 10, 0, 0], SIZE)).toBeNull();
    expect(toVisibleBox([10, 10, 1, 1], SIZE)).toBeNull();
  });

  it("no se fía de lo que devuelve la página", () => {
    expect(toVisibleBox(null, SIZE)).toBeNull();
    expect(toVisibleBox([1, 2, 3], SIZE)).toBeNull();
    expect(toVisibleBox(["1", 2, 3, 4], SIZE)).toBeNull();
    expect(toVisibleBox([Number.NaN, 2, 3, 4], SIZE)).toBeNull();
  });
});
