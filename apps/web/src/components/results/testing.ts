import type { Finding } from "@pink-bridge/shared";

export function makeFinding(overrides: Partial<Finding> = {}): Finding {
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
