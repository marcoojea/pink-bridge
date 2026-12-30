import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { createPinkBridge } from "../app.js";

const EXAMPLE = fileURLToPath(
  new URL("../../../../tests/fixtures/horno/index.html", import.meta.url),
);

// Los defectos están descritos en docs/fixture-catalog.md: si cambian, cambia lo que cuenta la demo.
it("la página de ejemplo tiene sus cinco problemas, todos señalados en la captura", async () => {
  const bridge = createPinkBridge({ service: { demoFixturePath: EXAMPLE } });
  try {
    const created = await bridge.app.inject({
      method: "POST",
      url: "/api/analyses",
      payload: { target: "demo", submissionToken: randomUUID() },
    });
    await bridge.service.drain();
    const { id } = created.json<{ id: string }>();
    const findings = (await bridge.service.findings(id, {})) ?? [];

    expect(findings.map((finding) => finding.ruleId)).toEqual([
      "button-name",
      "image-alt",
      "color-contrast",
      "link-name",
      "heading-order",
    ]);
    for (const finding of findings) {
      expect(finding.nodes).toHaveLength(1);
      expect(finding.nodes[0]?.box).toBeDefined();
    }
    expect(await bridge.service.screenshots(id)).toHaveLength(1);
  } finally {
    await bridge.app.close();
  }
}, 120_000);
