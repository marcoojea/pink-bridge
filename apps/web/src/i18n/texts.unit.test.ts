import { describe, expect, it } from "vitest";
import type { AnalysisSummary } from "@pink-bridge/shared";
import { en } from "./en.js";
import { es } from "./es.js";

const summary = (
  automaticFindings: number,
  severe: number,
  needsReview: number,
): AnalysisSummary => ({
  automaticRules: automaticFindings,
  automaticFindings,
  affectedNodes: automaticFindings,
  needsReview,
  passedRules: 10,
  byImpact: { critical: severe, serious: 0, moderate: 0, minor: 0, unknown: 0 },
});

describe("textos en español", () => {
  it("resume la revisión con el singular y el plural correctos", () => {
    const { summarySentence } = es.analysis;
    expect(summarySentence(null)).toBe("Todavía no hay resultados.");
    expect(summarySentence(summary(0, 0, 0))).toContain("Eso no garantiza");
    expect(summarySentence(summary(1, 1, 1))).toBe(
      "Hemos encontrado 1 problema automático. 1 es crítico o grave. Empieza por él. Además, 1 punto necesita que lo revise una persona.",
    );
    expect(summarySentence(summary(3, 2, 2))).toBe(
      "Hemos encontrado 3 problemas automáticos. 2 son críticos o graves. Empieza por ellos. Además, 2 puntos necesitan que lo revise una persona.",
    );
  });

  it("concuerda los recuentos de la lista y del historial", () => {
    expect(es.findings.showing(1, 5)).toBe("Mostrando 1 problema de 5 problemas.");
    expect(es.findings.truncated(20, 45)).toBe("Se muestran los primeros 20 de 45 elementos.");
    expect(es.history.automatic(1)).toBe("1 problema automático");
    expect(es.history.position(2, 3)).toBe("Página 2 de 3");
  });

  it("muestra el nombre técnico de una regla sin nombre propio", () => {
    expect(es.ruleTitle("image-alt")).toBe("Imagen sin descripción");
    expect(es.ruleTitle("otra")).toBe("Regla técnica otra");
  });
});

/** Reúne todas las frases de un idioma, para comprobar que no se cuela el otro. */
function phrases(value: unknown): string[] {
  if (typeof value === "string") {
    return [value];
  }
  return typeof value === "object" && value !== null ? Object.values(value).flatMap(phrases) : [];
}

describe("textos en inglés", () => {
  it("no contienen frases en español", () => {
    const all = phrases(en);
    expect(all.length).toBe(phrases(es).length);
    expect(all.filter((text) => /[áéíóúñ¿¡«»]/i.test(text))).toEqual([]);
  });

  it("resume la revisión con el singular y el plural correctos", () => {
    const { summarySentence } = en.analysis;
    expect(summarySentence(null)).toBe("There are no results yet.");
    expect(summarySentence(summary(0, 0, 0))).toContain("does not guarantee");
    expect(summarySentence(summary(1, 1, 1))).toBe(
      "We found 1 automatic problem. 1 is critical or serious. Start with that one. 1 point also needs to be reviewed by a person.",
    );
    expect(summarySentence(summary(3, 2, 2))).toBe(
      "We found 3 automatic problems. 2 are critical or serious. Start with those. 2 points also need to be reviewed by a person.",
    );
  });

  it("concuerda los recuentos y nombra lo que no conoce", () => {
    expect(en.findings.showing(1, 5)).toBe("Showing 1 of 5 problems.");
    expect(en.findings.truncated(20, 45)).toBe("Showing the first 20 of 45 elements.");
    expect(en.findings.wcag("1.1.1")).toContain("WCAG 1.1.1.");
    expect(en.history.position(2, 3)).toBe("Page 2 of 3");
    expect(en.history.automatic(2)).toBe("2 automatic problems");
    expect(en.comparison.affected(1)).toBe("1 part of the page affected");
    expect(en.ruleTitle("image-alt")).toBe("Image without a description");
    expect(en.ruleTitle("otra")).toBe("Technical rule otra");
  });

  it("traduce los errores por código y nunca enseña un mensaje en español", () => {
    const { apiError } = en.common;
    expect(apiError("rate_limited", "Has pedido…")).toContain("Wait a minute");
    expect(apiError("dns_error", "No se pudo…")).toBe("The host name could not be resolved.");
    expect(apiError("nuevo", "Mensaje en español")).toBe(en.common.unexpectedError);
  });
});
