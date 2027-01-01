import { describe, expect, it } from "vitest";
import type { Finding } from "../analysis.js";
import { groupFindings, isWholePage, type ProblemGroup } from "./groups.js";
import { PROBLEM_TEXTS, problemTitle, ruleName, whereText } from "./texts.js";

function group(places: readonly Partial<Finding>[]): ProblemGroup {
  const [first] = groupFindings(
    places.map((place, index) => ({
      id: String(index),
      analysisId: "0f8fad5b-d9cb-469f-a165-8c0a6a9b2d3e",
      kind: "automatic",
      ruleId: "image-alt",
      description: "",
      help: "",
      helpUrl: null,
      impact: "critical",
      wcagReferences: [],
      affectedNodeCount: 2,
      recommendation: "",
      detectedAt: "2026-11-12T10:00:00.000Z",
      fingerprint: { strong: "a".repeat(64), loose: "b".repeat(64) },
      nodes: [],
      ...place,
    })),
  );
  if (!first) {
    throw new Error("Falta el grupo");
  }
  return first;
}

describe("frases comunes de los problemas", () => {
  it("concuerda el titular en los dos idiomas", () => {
    expect(PROBLEM_TEXTS.es.headline.blocks(1)).toBe("Hay 1 cosa que impide usar esta web");
    expect(PROBLEM_TEXTS.es.headline.blocks(2)).toBe("Hay 2 cosas que impiden usar esta web");
    expect(PROBLEM_TEXTS.es.rest(3)).toBe("Otras 3 cosas la hacen más incómoda.");
    expect(PROBLEM_TEXTS.en.headline.hard(1)).toBe("1 thing makes this site hard to use");
    expect(PROBLEM_TEXTS.en.toReview(1)).toBe("One point needs a person to look at it.");
  });

  it("no mezcla idiomas ni deja frases vacías", () => {
    const phrases = (value: unknown): string[] =>
      typeof value === "string"
        ? [value]
        : typeof value === "function"
          ? [1, 2].map((n) => (value as (...values: unknown[]) => string)(n, n))
          : Object.values(value as object).flatMap(phrases);
    // El resumen del teclado recibe un recorrido, no números: se prueba en keyboard.unit.test.ts.
    const all = (language: "es" | "en"): string[] =>
      phrases({ ...PROBLEM_TEXTS[language], keyboardSummary: "-" });
    const english = all("en");
    expect(english.length).toBe(all("es").length);
    expect(english.filter((text) => /[áéíóúñ¿¡«»]/i.test(text))).toEqual([]);
    expect([...english, ...all("es")]).not.toContain("");
  });

  it("usa el título llano y, si no lo hay, el nombre de la regla", () => {
    expect(problemTitle("image-alt", "es")).not.toBe(ruleName("image-alt", "es"));
    expect(problemTitle("otra", "es")).toBe("Regla técnica otra");
    expect(problemTitle("otra", "en")).toBe("Technical rule otra");
  });

  it("dice dónde pasa: páginas y tamaños", () => {
    const pageUrl = "https://ejemplo.es/";
    const both = group([
      { pageUrl, viewport: "mobile" },
      { pageUrl, viewport: "desktop" },
    ]);
    expect(whereText(both, ["mobile", "desktop"], "es")).toBe(
      "https://ejemplo.es/. En todos los tamaños revisados.",
    );
    expect(whereText(both, ["mobile", "tablet", "desktop"], "en")).toBe(
      "https://ejemplo.es/. Mobile, Desktop.",
    );
    expect(whereText(group([{ viewport: "mobile" }]), ["mobile", "desktop"], "es")).toBe(
      "2 elementos afectados. Solo en móvil.",
    );
    expect(whereText(group([{}]), ["desktop"], "es")).toBe("2 elementos afectados.");
  });

  it("reconoce lo que afecta a la página entera", () => {
    expect(isWholePage(group([{ nodes: [{ selector: "html" }] as Finding["nodes"] }]))).toBe(true);
    expect(isWholePage(group([{}]))).toBe(false);
  });
});
