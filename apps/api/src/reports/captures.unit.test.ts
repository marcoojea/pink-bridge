import { describe, expect, it } from "vitest";
import type { Finding } from "@pink-bridge/shared";
import { renderCaptures, type ReportCapture } from "./captures.js";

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
    expect(renderCaptures([], [finding()], "es")).toBe("");
  });

  it("numera los problemas de esa página y ese tamaño, con el número siempre dentro", () => {
    const html = renderCaptures(
      [capture],
      [
        finding({ viewport: "mobile", pageUrl: capture.pageUrl }),
        finding({ viewport: "tablet", pageUrl: capture.pageUrl, description: "Otro tamaño" }),
        finding({ viewport: "mobile", pageUrl: "https://otra.com/", description: "Otra página" }),
      ],
      "es",
    );
    expect(html).toContain('<circle cx="374" cy="16"');
    expect(html).toContain("Descripción &lt;b&gt;");
    expect(html).toContain("?a=1&amp;b=2");
    expect(html).not.toContain("Otro tamaño");
    expect(html).not.toContain("Otra página");
  });

  it("lo dice si no hay nada que señalar", () => {
    expect(renderCaptures([capture], [finding()], "en")).toContain(
      "There is no issue to point to in this screenshot.",
    );
  });
});
