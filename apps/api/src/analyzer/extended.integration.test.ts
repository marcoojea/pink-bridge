import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { runAnalysis } from "./runAnalysis.js";

const FIXTURE = fileURLToPath(
  new URL("../../../../tests/fixtures/extended/index.html", import.meta.url),
);

describe("interacción y adaptación (integración con Chromium)", () => {
  it("revisa lo que se abre, los errores de formulario y la pantalla adaptada", async () => {
    const { raw } = await runAnalysis({ source: { kind: "demo", fixturePath: FIXTURE } });
    const found = Object.fromEntries(
      raw.violations.map((rule) => [rule.id, rule.nodes.map(({ target }) => String(target[0]))]),
    );
    expect(found["image-alt"]).toHaveLength(1);
    expect(found["dialog-focus"]).toEqual(["#box"]);
    expect(found["dialog-escape"]).toEqual(["#box"]);
    expect(found["form-error-silent"]).toEqual(["#signup"]);
    expect(found["reflow-horizontal-scroll"]).toEqual(["#wide"]);
    expect(found["text-resize-clipped"]).toContain("#fixed");
  }, 90_000);
});
