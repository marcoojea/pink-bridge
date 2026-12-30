import { describe, expect, it } from "vitest";
import type { AnalysisSummary } from "@pink-bridge/shared";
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
