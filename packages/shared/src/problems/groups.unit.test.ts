import { describe, expect, it } from "vitest";
import type { Finding, Screenshot } from "../analysis.js";
import { boxesIn, firstPlace, groupFindings, headlineOf } from "./groups.js";

function makeFinding(overrides: Partial<Finding> = {}): Finding {
  return {
    id: "x",
    analysisId: "0f8fad5b-d9cb-469f-a165-8c0a6a9b2d3e",
    kind: "automatic",
    ruleId: "image-alt",
    description: "",
    help: "",
    helpUrl: null,
    impact: "critical",
    wcagReferences: [],
    affectedNodeCount: 1,
    recommendation: "",
    detectedAt: "2026-11-12T10:00:00.000Z",
    fingerprint: { strong: "a".repeat(64), loose: "b".repeat(64) },
    nodes: [],
    ...overrides,
  };
}

const PAGE = "https://ejemplo.es/";
const capture = (index: number, viewport: Screenshot["viewport"], pageUrl = PAGE): Screenshot => ({
  index,
  viewport,
  pageUrl,
  width: 1000,
  height: 800,
});
const node = (y: number): Finding["nodes"][number] => ({
  id: `n${String(y)}`,
  findingId: "x",
  target: ["img"],
  selector: "img",
  evidence: [],
  box: { x: 10, y, width: 50, height: 50 },
});

describe("groupFindings", () => {
  it("junta la misma regla en varios tamaños, con la peor gravedad, y numera por gravedad", () => {
    const groups = groupFindings([
      makeFinding({ id: "1", ruleId: "region", impact: "moderate", viewport: "desktop" }),
      makeFinding({ id: "2", ruleId: "label", impact: "serious", viewport: "desktop" }),
      makeFinding({ id: "3", ruleId: "label", impact: "critical", viewport: "mobile" }),
      makeFinding({ id: "4", ruleId: "region", impact: "moderate", viewport: "mobile" }),
    ]);
    expect(groups.map((g) => [g.number, g.ruleId, g.impact, g.findings.length])).toEqual([
      [1, "label", "critical", 2],
      [2, "region", "moderate", 2],
    ]);
  });

  it("separa las comprobaciones propias por descripción y deja para el final lo que mira una persona", () => {
    const groups = groupFindings([
      makeFinding({ id: "1", ruleId: "color-contrast", kind: "needs_review" }),
      makeFinding({ id: "2", ruleId: "color-contrast", impact: "serious" }),
      makeFinding({ id: "3", ruleId: "qa-broken-link", impact: "serious", description: "/a" }),
      makeFinding({ id: "4", ruleId: "qa-broken-link", impact: "serious", description: "/b" }),
    ]);
    expect(groups.map((g) => g.findings[0].id)).toEqual(["2", "3", "4", "1"]);
  });

  it("junta los errores de consola y los de recursos, y los pone al final de su lista", () => {
    const resource = { ruleId: "qa-resource-error", impact: "serious" } as const;
    const consoleError = {
      ruleId: "qa-console-error",
      kind: "needs_review",
      impact: "moderate",
    } as const;
    const groups = groupFindings([
      makeFinding({ id: "1", ...resource, description: "404 /a.png" }),
      makeFinding({ id: "2", ...resource, description: "404 /b.png" }),
      makeFinding({ id: "3", ...consoleError, description: "fallo A" }),
      makeFinding({ id: "4", ...consoleError, description: "fallo B" }),
      makeFinding({ id: "5", ruleId: "region", impact: "minor" }),
      makeFinding({ id: "6", ruleId: "color-contrast", kind: "needs_review", impact: "minor" }),
    ]);
    expect(groups.map((g) => [g.number, g.findings.map(({ id }) => id).join()])).toEqual([
      [1, "5"],
      [2, "1,2"],
      [3, "6"],
      [4, "3,4"],
    ]);
  });
});

describe("headlineOf", () => {
  const of = (...impacts: Finding["impact"][]) =>
    headlineOf(
      groupFindings(impacts.map((impact, i) => makeFinding({ ruleId: `r${String(i)}`, impact }))),
    );

  it("cuenta lo más grave en el titular y el resto aparte", () => {
    expect(of("critical", "critical", "serious", "minor")).toEqual({
      level: "blocks",
      main: 2,
      rest: 2,
      review: 0,
    });
    expect(of("serious", "minor")).toMatchObject({ level: "hard", main: 1, rest: 1 });
    expect(of("minor", "unknown")).toMatchObject({ level: "annoying", main: 2, rest: 0 });
  });

  it("no cuenta como problema lo que tiene que mirar una persona", () => {
    expect(headlineOf(groupFindings([makeFinding({ kind: "needs_review" })]))).toEqual({
      level: "none",
      main: 0,
      rest: 0,
      review: 1,
    });
  });
});

describe("sitios en la captura", () => {
  const captures = [capture(0, "desktop"), capture(1, "mobile")];
  const [group] = groupFindings([
    makeFinding({ viewport: "desktop", pageUrl: PAGE, nodes: [node(5000)] }),
    makeFinding({ viewport: "mobile", pageUrl: PAGE, nodes: [node(20), node(90)] }),
  ]);

  it("ignora las cajas que quedan fuera de la imagen y busca el primer sitio visible", () => {
    if (!group || !captures[0] || !captures[1]) throw new Error("faltan datos");
    expect(boxesIn(group, captures[0], captures)).toEqual([]);
    expect(boxesIn(group, captures[1], captures).map((box) => box.y)).toEqual([20, 90]);
    expect(firstPlace(group, captures, captures[0])).toMatchObject({
      capture: { index: 1 },
      box: { y: 20 },
    });
  });

  it("sin dirección de página solo empareja si no hay duda", () => {
    const [loose] = groupFindings([makeFinding({ nodes: [node(20)] })]);
    if (!loose) throw new Error("faltan datos");
    expect(firstPlace(loose, captures)?.capture.index).toBe(0);
    expect(
      firstPlace(loose, [capture(0, "desktop"), capture(1, "desktop", `${PAGE}b`)]),
    ).toBeNull();
  });
});
