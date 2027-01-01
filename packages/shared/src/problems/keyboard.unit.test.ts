import { describe, expect, it } from "vitest";
import type { KeyboardPath } from "../analysis.js";
import { keyboardMarks } from "./keyboard.js";
import { PROBLEM_TEXTS } from "./texts.js";

const SIZE = { width: 400, height: 300 };
const PATH: KeyboardPath = {
  complete: true,
  stops: [
    { box: { x: 50, y: 50, width: 40, height: 20 } },
    { box: null, problem: "focus" },
    { box: { x: 200, y: 200, width: 40, height: 20 }, problem: "order" },
  ],
  unreachable: [{ x: 300, y: 100, width: 40, height: 20 }],
};

describe("keyboardMarks", () => {
  it("no dibuja las paradas que no se ven, pero no les quita el número", () => {
    expect(keyboardMarks(PATH, 26, SIZE)).toMatchObject([
      { number: 1, failed: false },
      { number: 3, failed: true },
    ]);
  });
});

describe("resumen del recorrido", () => {
  it("cuenta las paradas, las que fallan y lo que queda fuera", () => {
    expect(PROBLEM_TEXTS.es.keyboardSummary(PATH)).toBe(
      "El tabulador para en 3 sitios. Paradas con algún problema: 2. Controles a los que no llega: 1.",
    );
    expect(PROBLEM_TEXTS.en.keyboardSummary({ ...PATH, stops: PATH.stops.slice(0, 1) })).toBe(
      "The Tab key stops in 1 place. Stops with a problem: 0. Controls it can’t reach: 1.",
    );
  });

  it("si no llegó al final, no da por bueno lo que falta", () => {
    const cut = { ...PATH, complete: false, unreachable: [] };
    expect(PROBLEM_TEXTS.es.keyboardSummary(cut)).toContain("no sabemos qué se queda fuera");
    expect(PROBLEM_TEXTS.en.keyboardSummary(cut)).toContain("we don’t know what is left out");
  });
});
