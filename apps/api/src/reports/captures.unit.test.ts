import { describe, expect, it } from "vitest";
import { groupFindings, type Finding } from "@pink-bridge/shared";
import {
  renderCaptures,
  renderCrop,
  renderImages,
  renderKeyboard,
  type ReportCapture,
} from "./captures.js";

const ID = "6f0c1f39-5f0c-4c39-9b0f-0a3f0a7b1a11";

function finding(overrides: Partial<Finding> = {}): Finding {
  return {
    id: "f",
    analysisId: ID,
    kind: "automatic",
    ruleId: "regla-inventada",
    description: "Descripción <b>",
    help: "",
    helpUrl: null,
    impact: "critical",
    wcagReferences: [],
    affectedNodeCount: 1,
    recommendation: "",
    detectedAt: "2026-12-30T10:00:00.000Z",
    fingerprint: { strong: "a".repeat(64), loose: "b".repeat(64) },
    nodes: [
      {
        id: "f:0",
        findingId: "f",
        target: ["button"],
        selector: "button",
        evidence: [],
        box: { x: 380, y: 0, width: 10, height: 10 },
      },
    ],
    ...overrides,
  };
}

const capture: ReportCapture = {
  index: 0,
  pageUrl: "https://ejemplo.com/?a=1&b=2",
  viewport: "mobile",
  width: 390,
  height: 800,
  data: Buffer.from("jpg"),
};

describe("renderCaptures", () => {
  it("no añade nada si no hay capturas", () => {
    expect(renderCaptures([], groupFindings([finding()]), "es")).toBe("");
    expect(renderImages([])).toBe("");
  });

  it("señala solo los problemas de esa página y ese tamaño, con el número siempre dentro", () => {
    const html = renderCaptures(
      [capture],
      groupFindings([
        finding({ viewport: "mobile", pageUrl: capture.pageUrl }),
        finding({ viewport: "tablet", pageUrl: capture.pageUrl, ruleId: "otro-tamano" }),
        finding({ viewport: "mobile", pageUrl: "https://otra.com/", ruleId: "otra-pagina" }),
      ]),
      "es",
    );
    expect(html.match(/class="pin"/g)).toHaveLength(1);
    const spots = [...html.matchAll(/--s?[xy]:([\d.-]+)%/g)].map(([, value]) => Number(value));
    expect(spots).toHaveLength(4);
    expect(spots.every((value) => value > 0 && value < 100)).toBe(true);
    expect(html).toContain("?a=1&amp;b=2");
    expect(html).not.toContain("a=1&b=2");
  });

  it("usa el número del problema en la lista, aunque sea el único de su captura", () => {
    const desktop: ReportCapture = { ...capture, index: 1, viewport: "desktop", width: 1280 };
    const html = renderCaptures(
      [capture, desktop],
      groupFindings([
        finding({ viewport: "desktop", pageUrl: capture.pageUrl, ruleId: "grave" }),
        finding({
          viewport: "mobile",
          pageUrl: capture.pageUrl,
          ruleId: "leve",
          impact: "minor",
        }),
      ]),
      "es",
    );
    const [main = "", mobile = ""] = html.split("<details");
    expect(main).toContain('href="#problema-1"');
    expect(main).not.toContain('href="#problema-2"');
    expect(mobile).toContain('href="#problema-2"');
    expect(mobile).not.toContain('href="#problema-1"');
  });

  it("lo dice si no hay nada que señalar", () => {
    expect(renderCaptures([capture], groupFindings([finding()]), "en")).toContain(
      "There is no issue to point to in this screenshot.",
    );
  });
});

describe("renderKeyboard", () => {
  const walked: ReportCapture = {
    ...capture,
    viewport: "desktop",
    width: 1280,
    keyboard: {
      complete: true,
      stops: [
        { box: { x: 10, y: 10, width: 80, height: 20 } },
        { box: { x: 10, y: 200, width: 80, height: 20 }, problem: "focus" },
      ],
      unreachable: [{ x: 10, y: 400, width: 80, height: 20 }],
    },
  };

  it("no añade nada si no se recorrió ninguna página con el teclado", () => {
    expect(renderKeyboard([capture], "es")).toBe("");
  });

  it("numera las paradas y separa las que fallan y lo que no se alcanza", () => {
    const html = renderKeyboard([capture, walked], "es");
    expect([...html.matchAll(/<text[^>]*>([^<]+)</g)].map(([, text]) => text)).toEqual([
      "✕",
      "1",
      "2",
    ]);
    expect(html.match(/class="stop failed"/g)).toHaveLength(2);
    expect(html).toContain("El tabulador para en 2 sitios.");
    expect(html).not.toContain("<details>");
  });

  it("pliega las demás páginas", () => {
    expect(
      renderKeyboard([walked, { ...walked, index: 1 }], "en").match(/<details>/g),
    ).toHaveLength(1);
  });
});

describe("renderCrop", () => {
  it("amplía el sitio sin repetir la imagen", () => {
    const [group] = groupFindings([finding({ viewport: "mobile", pageUrl: capture.pageUrl })]);
    const html = group ? renderCrop(group, [capture], "es") : "";
    expect(html).toContain('<use href="#captura-0"');
    expect(html).not.toContain("base64");
  });

  it("queda vacío si el problema no está en ninguna captura", () => {
    const [group] = groupFindings([finding()]);
    expect(group && renderCrop(group, [capture], "es")).toBe("");
  });
});
