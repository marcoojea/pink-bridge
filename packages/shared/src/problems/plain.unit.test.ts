import { describe, expect, it } from "vitest";
import { plainText } from "./plain.js";
import { PLAIN_EN } from "./plain.en.js";
import { PLAIN_ES } from "./plain.es.js";

describe("plainText", () => {
  it("explica las mismas reglas en los dos idiomas, con o sin ejemplo", () => {
    expect(Object.keys(PLAIN_EN)).toEqual(Object.keys(PLAIN_ES));
    for (const [ruleId, text] of Object.entries(PLAIN_ES)) {
      expect(PLAIN_EN[ruleId]?.example?.sense).toBe(text?.example?.sense);
    }
    expect(JSON.stringify(PLAIN_EN)).not.toMatch(/[áéíóúñ¿¡«»]/i);
  });

  it("no inventa texto para una regla sin entrada", () => {
    expect(plainText("image-alt", "es")?.title).toBe("Una imagen no tiene descripción");
    expect(plainText("qa-console-error", "en")).toBeUndefined();
  });
});
