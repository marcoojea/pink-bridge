import { describe, expect, it } from "vitest";
import type { Analysis, Finding } from "@pink-bridge/shared";
import { buildReport, renderReportHtml, renderReportJson } from "./report.js";

const analysis: Analysis = {
  id: "0f8fad5b-d9cb-469f-a165-8c0a6a9b2d3e",
  url: "https://ejemplo.com/",
  normalizedUrl: "https://ejemplo.com/",
  source: "url",
  createdAt: "2026-11-13T10:00:00.000Z",
  startedAt: "2026-11-13T10:00:00.000Z",
  finishedAt: "2026-11-13T10:00:02.000Z",
  durationMs: 2000,
  status: "completed",
  stage: "completed",
  axeVersion: "4.14.0",
  summary: {
    automaticRules: 1,
    automaticFindings: 1,
    affectedNodes: 1,
    needsReview: 0,
    passedRules: 9,
    byImpact: { critical: 1, serious: 0, moderate: 0, minor: 0, unknown: 0 },
  },
  errorCode: null,
  errorMessage: null,
};

const finding: Finding = {
  id: "f1",
  analysisId: analysis.id,
  kind: "automatic",
  ruleId: "image-alt",
  description: "Una imagen no tiene texto alternativo.",
  help: "Images must have alternative text",
  helpUrl: null,
  impact: "critical",
  wcagReferences: [],
  affectedNodeCount: 1,
  recommendation: "Añade alt.",
  detectedAt: "2026-11-13T10:00:01.000Z",
  fingerprint: { strong: "a".repeat(64), loose: "b".repeat(64) },
  nodes: [],
};
const review = {
  findingId: "f1",
  status: "accepted" as const,
  note: "nota <b>",
  updatedAt: "2026-11-13T11:00:00.000Z",
};

describe("informe por idioma", () => {
  it("sale en español por defecto y declara su idioma", () => {
    const html = renderReportHtml(buildReport(analysis, [finding], [review], "2026-11-13"));
    expect(html).toContain('<html lang="es">');
    expect(html).toContain("Una imagen no tiene texto alternativo.");
    expect(html).toContain("aceptado, no se corrige");
  });

  it("en inglés no deja textos de la herramienta en español", () => {
    const model = buildReport(analysis, [finding], [], "2026-11-13", "en");
    const html = renderReportHtml(model);
    expect(html).toContain('<html lang="en">');
    expect(html).toContain("An image has no alternative text");
    expect(html).toContain("This report does not certify conformance with WCAG 2.2.");
    expect(html).not.toMatch(/[áéíóúñ¿¡]/i);
    expect(JSON.parse(renderReportJson(model))).toMatchObject({ language: "en" });
  });

  it("dice en qué página y tamaño está cada incidencia, si se sabe", () => {
    const located = {
      ...finding,
      pageUrl: "https://ejemplo.com/a?b=<c>",
      viewport: "mobile",
    } as const;
    const html = renderReportHtml(buildReport(analysis, [located], [], "x", "en"));
    expect(html).toContain("<p>Where: https://ejemplo.com/a?b=&lt;c&gt; (mobile)</p>");
    expect(renderReportHtml(buildReport(analysis, [finding], [], "x"))).not.toContain("Dónde:");
  });

  it("conserva la nota de la persona tal cual, escapada, en los dos idiomas", () => {
    for (const language of ["es", "en"] as const) {
      const html = renderReportHtml(buildReport(analysis, [finding], [review], "x", language));
      expect(html).toContain("nota &lt;b&gt;");
    }
  });
});
