import { describe, expect, it } from "vitest";
import {
  comparisonLimitationsIn,
  errorMessageFor,
  findingText,
  RULES_EN,
  type Finding,
} from "@pink-bridge/shared";
import { COMPARISON_LIMITATIONS } from "../analysis/compare.js";
import { pageErrorFinding, qaFindings, type QaContext } from "./qa.js";
import { RULE_CATALOG } from "./ruleCatalog.js";

// Estas pruebas viven en la API porque comparan la traducción con los textos que el motor genera de verdad.
const ctx: QaContext = {
  analysisId: "a1",
  detectedAt: "2026-12-30T10:00:00.000Z",
  pageUrl: "https://ejemplo.com/",
  viewport: "mobile",
  scope: "p0:mobile",
};

const urls = Array.from({ length: 7 }, (_, index) => `https://ejemplo.com/${String(index)}`);
const findings: Finding[] = qaFindings(
  {
    observations: {
      badResponses: urls.map((url) => ({ url, status: 404 })),
      mixedContent: ["http://ejemplo.com/a.png"],
      consoleErrors: ["TypeError: x"],
      pageErrors: ["línea uno\nlínea dos"],
    },
    forms: [{ index: 1, emptySubmit: "silent", requiredFields: 2 }] as unknown as Parameters<
      typeof qaFindings
    >[0]["forms"],
    brokenLinks: [{ href: "https://ejemplo.com/roto", status: 410 }],
  },
  ctx,
);

const byRule = (ruleId: string): Finding => {
  const found = findings.find((finding) => finding.ruleId === ruleId);
  if (found === undefined) {
    throw new Error(`Falta ${ruleId}`);
  }
  return found;
};

describe("traducción de incidencias", () => {
  it("tiene en inglés exactamente las mismas reglas que el catálogo en español", () => {
    expect(Object.keys(RULES_EN).sort()).toEqual(Object.keys(RULE_CATALOG).sort());
  });

  it("traduce las incidencias QA que genera el motor y conserva sus datos", () => {
    expect(findingText(byRule("qa-resource-error"), "en").description).toBe(
      `Resources that respond with an HTTP error: ${urls
        .slice(0, 5)
        .map((url) => `404 ${url}`)
        .join(", ")} (and 2 more)`,
    );
    expect(findingText(byRule("qa-mixed-content"), "en").description).toBe(
      "The HTTPS page loads resources over HTTP: http://ejemplo.com/a.png",
    );
    expect(findingText(byRule("qa-console-error"), "en").description).toBe(
      "Errors in the browser console: línea uno\nlínea dos, TypeError: x",
    );
    expect(findingText(byRule("qa-broken-link"), "en").description).toBe(
      "Links to pages with an HTTP error: 410 https://ejemplo.com/roto",
    );
    expect(findingText(byRule("qa-form-no-feedback"), "en").description).toContain(
      "Form 2 accepts an empty submission",
    );
  });

  it("traduce una página que no se pudo auditar, con su estado HTTP", () => {
    const finding = pageErrorFinding(
      ctx,
      "http_error",
      "La página respondió con el estado HTTP 404.",
      404,
    );
    expect(findingText(finding, "en").description).toBe(
      "The page could not be audited on mobile (http_error (HTTP 404)): The page responded with HTTP status 404.",
    );
  });

  it("en español devuelve el texto guardado sin cambios", () => {
    const finding = byRule("qa-broken-link");
    expect(findingText(finding, "es")).toEqual({
      description: finding.description,
      recommendation: finding.recommendation,
    });
  });

  it("usa la ayuda original de axe en las reglas sin texto propio", () => {
    const text = findingText(
      { ruleId: "otra", description: "x", recommendation: "y", help: "Original help" },
      "en",
    );
    expect(text.description).toBe("Original help");
    expect(text.recommendation).toContain("axe-core documentation");
  });

  it("traduce los motivos de fallo por código y deja pasar los desconocidos", () => {
    expect(errorMessageFor("dns_error", "No se pudo…", "en")).toBe(
      "The host name could not be resolved.",
    );
    expect(errorMessageFor("http_error", "Error HTTP.", "en")).toBe(
      "The page responded with an HTTP error.",
    );
    expect(errorMessageFor("dns_error", "No se pudo…", "es")).toBe("No se pudo…");
    expect(errorMessageFor("raro", "Mensaje", "en")).toBe("Mensaje");
  });

  it("traduce todos los límites que envía la comparación", () => {
    const versions =
      "Las versiones de axe-core difieren (4.14.0 frente a 4.15.0); las diferencias pueden deberse a las reglas.";
    const english = comparisonLimitationsIn([...COMPARISON_LIMITATIONS, versions], "en");
    expect(english.join(" ")).not.toMatch(/[áéíóúñ]|análisis|incidencia/);
    expect(english.at(-1)).toContain("(4.14.0 and 4.15.0)");
    expect(comparisonLimitationsIn(COMPARISON_LIMITATIONS, "es")).toBe(COMPARISON_LIMITATIONS);
  });
});
