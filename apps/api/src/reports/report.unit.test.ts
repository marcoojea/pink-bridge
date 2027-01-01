import { describe, expect, it } from "vitest";
import type { Analysis, Finding } from "@pink-bridge/shared";
import type { ReportCapture } from "./captures.js";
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
    const html = renderReportHtml(buildReport(analysis, [finding], [review], "2026-11-13"), [
      finding,
    ]);
    expect(html).toContain('<html lang="es">');
    expect(html).toContain("Una imagen no tiene texto alternativo.");
    expect(html).toContain("aceptado, no se corrige");
  });

  it("en inglés no deja textos de la herramienta en español", () => {
    const model = buildReport(analysis, [finding], [], "2026-11-13", "en");
    const html = renderReportHtml(model, [finding]);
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
    const html = renderReportHtml(buildReport(analysis, [located], [], "x", "en"), [located]);
    expect(html).toContain("<p>https://ejemplo.com/a?b=&lt;c&gt; (mobile)</p>");
    expect(html).toContain("<strong>Where it happens.</strong> https://ejemplo.com/a?b=&lt;c&gt;.");
    expect(html).not.toContain("<c>");
    expect(renderReportHtml(buildReport(analysis, [finding], [], "x"), [finding])).toContain(
      "<strong>Dónde pasa.</strong> 1 elemento afectado.",
    );
  });

  it("conserva la nota de la persona tal cual, escapada, en los dos idiomas", () => {
    for (const language of ["es", "en"] as const) {
      const html = renderReportHtml(buildReport(analysis, [finding], [review], "x", language), [
        finding,
      ]);
      expect(html).toContain("nota &lt;b&gt;");
    }
  });
});

describe("contenido del informe", () => {
  const review2: Finding = {
    ...finding,
    id: "f2",
    kind: "needs_review",
    ruleId: "regla-inventada",
    description: "Título <i>",
    impact: "critical",
  };
  const placed: Finding = {
    ...finding,
    viewport: "desktop",
    pageUrl: analysis.url,
    nodes: [
      {
        id: "f1:0",
        findingId: "f1",
        target: ["img"],
        selector: "img",
        evidence: [],
        box: { x: 100, y: 200, width: 300, height: 150 },
      },
    ],
  };
  const capture: ReportCapture = {
    index: 0,
    pageUrl: analysis.url,
    viewport: "desktop",
    width: 1280,
    height: 2000,
    data: Buffer.from("imagen de prueba"),
  };

  it("dice la fecha en UTC y en el idioma del informe", () => {
    expect(renderReportHtml(buildReport(analysis, [], [], "x"), [])).toMatch(
      /13 de noviembre de 2026.*10:00 UTC/,
    );
    expect(renderReportHtml(buildReport(analysis, [], [], "x", "en"), [])).toMatch(
      /13 November 2026.*10:00 UTC/,
    );
  });

  it("pone al final lo que debe mirar una persona, aunque sea grave", () => {
    const findings = [review2, finding];
    const html = renderReportHtml(buildReport(analysis, findings, [], "x"), findings);
    expect(html).toContain("<h1>Hay 1 cosa que impide usar esta web</h1>");
    expect(html.indexOf('id="problema-1"')).toBeLessThan(
      html.indexOf("Para que lo mire una persona"),
    );
    expect(html.indexOf('id="problema-2"')).toBeGreaterThan(
      html.indexOf("Para que lo mire una persona"),
    );
    expect(html).toContain("Título &lt;i&gt;");
  });

  it("junta los errores de consola sin perder el texto de ninguno", () => {
    const findings = ["fallo <A>", "fallo B"].map((error, index) => ({
      ...finding,
      id: `c${String(index)}`,
      kind: "needs_review" as const,
      ruleId: "qa-console-error",
      impact: "moderate" as const,
      description: `Errores en la consola del navegador: ${error}`,
    }));
    const html = renderReportHtml(buildReport(analysis, findings, [], "x"), findings);
    expect(html.match(/id="problema-\d+"/g)).toHaveLength(1);
    expect(html.split("fallo &lt;A&gt;")).toHaveLength(2);
    expect(html.split("fallo B")).toHaveLength(2);
  });

  it("sin problemas lo dice en el titular, sin dar la web por buena", () => {
    const html = renderReportHtml(buildReport(analysis, [], [], "x"), []);
    expect(html).toContain("<h1>No hemos encontrado problemas automáticos</h1>");
    expect(html).toContain("Una revisión automática no lo ve todo.");
    expect(html).toContain("Este informe no certifica la conformidad con WCAG 2.2.");
    expect(html).not.toContain('class="problem"');
  });

  it("sin resumen no dice que no haya problemas", () => {
    const html = renderReportHtml(buildReport({ ...analysis, summary: null }, [], [], "x"), []);
    expect(html).toContain("<h1>Sin resumen disponible</h1>");
    expect(html).not.toContain("No hemos encontrado problemas automáticos");
  });

  it("numera igual la captura y la lista, y lleva cada imagen una sola vez", () => {
    const html = renderReportHtml(buildReport(analysis, [placed], [], "x"), [placed], [capture]);
    expect(html).toContain('href="#problema-1"');
    expect(html).toContain('id="problema-1"');
    expect(html.split(capture.data.toString("base64"))).toHaveLength(2);
    expect(html.match(/<use href="#captura-0"/g)).toHaveLength(2);
    expect(html).not.toContain("<script");
  });
});

describe("criterios de WCAG en el informe", () => {
  const review = {
    criterion: "2.1.1",
    status: "pass",
    note: "Probado <a mano>",
    updatedAt: "2026-11-14T10:00:00.000Z",
  } as const;
  const build = (criteria: Parameters<typeof buildReport>[5]) =>
    buildReport(analysis, [finding], [], "2026-11-14T11:00:00.000Z", "es", criteria);

  it("sin revisión de una persona dice que no la hay y no da nada por cumplido", () => {
    const model = build([]);

    expect(model.criteria.items).toHaveLength(55);
    expect(model.criteria.counts.pass).toBe(0);
    const html = renderReportHtml(model, [finding]);
    expect(html).toContain("Nadie ha revisado todavía a mano los 55 criterios");
    expect(html).not.toContain('class="criteria"');
  });

  it("incluye cada criterio, quién lo decidió y su nota escapada", () => {
    const html = renderReportHtml(build([review]), [finding]);

    expect(
      html.match(/<p class="criterion-(pass|fail|not_applicable|not_checked)">/g),
    ).toHaveLength(55);
    expect(html).toContain("Cumple · lo ha decidido una persona");
    expect(html).toContain("Probado &lt;a mano&gt;");
  });

  it("si una persona descarta un problema encontrado, el informe lo enseña", () => {
    const failing = { ...finding, wcagReferences: ["2.1.1"] };
    const model = buildReport(analysis, [failing], [], "2026-11-14T11:00:00.000Z", "es", [review]);
    const html = renderReportHtml(model, [failing]);

    expect(html).toContain("aunque la revisión automática encontró:");
    expect(html).toContain('<a href="#problema-1">');
  });
});
