import { describe, expect, it } from "vitest";
import { criterionIdSchema } from "./criteria.js";
import { screenReaderResults, SCREEN_READER_TESTS } from "./screen-reader.js";

describe("pruebas con lector de pantalla", () => {
  it("sin nadie que las haga quedan sin comprobar", () => {
    expect(screenReaderResults([]).every(({ status }) => status === "not_checked")).toBe(true);
  });

  it("se guardan con su propio identificador, sin contar como criterio", () => {
    for (const { id } of SCREEN_READER_TESTS) {
      expect(criterionIdSchema.safeParse(id).success).toBe(true);
    }
    expect(criterionIdSchema.safeParse("sr-inventada").success).toBe(false);
  });
});
