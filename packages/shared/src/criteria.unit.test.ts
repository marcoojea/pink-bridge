import { describe, expect, it } from "vitest";
import type { Finding } from "./analysis.js";
import { CRITERIA } from "./criteria-catalog.js";
import {
  countCriteria,
  criterionNeedsNote,
  criterionResults,
  updateCriterionRequestSchema,
  type CriterionReview,
} from "./criteria.js";

function finding(kind: Finding["kind"], wcagReferences: string[]): Finding {
  return {
    id: `${kind}-${wcagReferences.join()}`,
    analysisId: "0f8fad5b-d9cb-469f-a165-8c0a6a9b2d3e",
    kind,
    ruleId: "image-alt",
    description: "",
    help: "",
    helpUrl: null,
    impact: "critical",
    wcagReferences,
    affectedNodeCount: 1,
    recommendation: "",
    detectedAt: "2026-11-12T10:00:00.000Z",
    fingerprint: { strong: "a".repeat(64), loose: "b".repeat(64) },
    nodes: [],
  };
}

function review(criterion: string, status: CriterionReview["status"]): CriterionReview {
  return { criterion, status, note: null, updatedAt: "2026-11-12T10:00:00.000Z" };
}

function resultOf(id: string, findings: Finding[], reviews: CriterionReview[]) {
  return criterionResults(findings, reviews).find(({ criterion }) => criterion.id === id);
}

describe("catálogo de criterios", () => {
  it("tiene los 31 criterios A y los 24 AA de WCAG 2.2, sin repetir", () => {
    expect(CRITERIA.filter(({ level }) => level === "A")).toHaveLength(31);
    expect(CRITERIA.filter(({ level }) => level === "AA")).toHaveLength(24);
    expect(new Set(CRITERIA.map(({ id }) => id)).size).toBe(55);
    expect(CRITERIA.map(({ id }) => id)).not.toContain("4.1.1");
  });

  it("explica cada criterio en los dos idiomas", () => {
    for (const { text } of CRITERIA) {
      for (const { name, check } of [text.es, text.en]) {
        expect(name).not.toBe("");
        expect(check).not.toBe("");
      }
    }
  });
});

describe("criterionResults", () => {
  it("sin problemas ni revisión, todo queda sin comprobar y nunca como cumplido", () => {
    expect(countCriteria(criterionResults([], []))).toEqual({
      pass: 0,
      fail: 0,
      not_applicable: 0,
      not_checked: 55,
    });
  });

  it("un problema automático es un fallo; un aviso solo es una duda", () => {
    const findings = [finding("automatic", ["1.1.1"]), finding("needs_review", ["1.4.3"])];
    expect(resultOf("1.1.1", findings, [])).toMatchObject({ status: "fail", source: "automatic" });
    const doubt = resultOf("1.4.3", findings, []);
    expect(doubt).toMatchObject({ status: "not_checked", source: null });
    expect(doubt?.doubts).toHaveLength(1);
  });

  it("manda la persona, pero se conservan los problemas encontrados", () => {
    const result = resultOf("1.1.1", [finding("automatic", ["1.1.1"])], [review("1.1.1", "pass")]);
    expect(result).toMatchObject({ status: "pass", source: "person" });
    expect(result?.failures).toHaveLength(1);
  });

  it("volver a «sin comprobar» recupera el resultado automático", () => {
    expect(
      resultOf("1.1.1", [finding("automatic", ["1.1.1"])], [review("1.1.1", "not_checked")]),
    ).toMatchObject({ status: "fail", source: "automatic" });
  });
});

describe("criterionNeedsNote", () => {
  it("pide explicar lo que la revisión automática no respalda", () => {
    expect(criterionNeedsNote("fail", 0)).toBe(true);
    expect(criterionNeedsNote("fail", 1)).toBe(false);
    expect(criterionNeedsNote("pass", 0)).toBe(false);
    expect(criterionNeedsNote("pass", 1)).toBe(true);
    expect(criterionNeedsNote("not_applicable", 1)).toBe(true);
    expect(criterionNeedsNote("not_checked", 1)).toBe(false);
  });
});

describe("updateCriterionRequestSchema", () => {
  it("rechaza estados desconocidos, notas largas y campos de más", () => {
    expect(updateCriterionRequestSchema.safeParse({ status: "pass" }).success).toBe(true);
    expect(updateCriterionRequestSchema.safeParse({ status: "ok" }).success).toBe(false);
    expect(
      updateCriterionRequestSchema.safeParse({ status: "pass", note: "a".repeat(1001) }).success,
    ).toBe(false);
    expect(updateCriterionRequestSchema.safeParse({ status: "pass", extra: 1 }).success).toBe(
      false,
    );
  });
});
