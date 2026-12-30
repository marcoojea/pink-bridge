import { describe, expect, it } from "vitest";
import { plainText } from "./plain.js";
import { PLAIN_EN } from "./plain.en.js";
import { PLAIN_ES } from "./plain.es.js";

describe("plainText", () => {
  it("explica las mismas reglas en los dos idiomas, con o sin ejemplo", () => {
    expect(Object.keys(PLAIN_EN)).toEqual(Object.keys(PLAIN_ES));
    for (const [ruleId, text] of Object.entries(PLAIN_ES)) {
      expect(PLAIN_EN[ruleId]?.example?.sense).toBe(text?.example?.sense);
    }
    expect(JSON.stringify(PLAIN_EN)).not.toMatch(/[áéíóúñ¿¡«»]/i);
  });

  it("no inventa texto para una regla sin entrada", () => {
    expect(plainText("image-alt", "es")?.title).toBe("Una imagen no tiene descripción");
    expect(plainText("regla-inventada", "en")).toBeUndefined();
  });

  it.each([
    "skip-link",
    "nested-interactive",
    "landmark-unique",
    "frame-tested",
    "frame-title-unique",
    "empty-heading",
    "image-redundant-alt",
    "aria-allowed-role",
    "definition-list",
    "aria-valid-attr-value",
    "aria-prohibited-attr",
    "form-field-multiple-labels",
    "video-caption",
    "scrollable-region-focusable",
    "aria-hidden-focus",
    "link-in-text-block",
    "svg-img-alt",
    "role-img-alt",
    "input-button-name",
    "aria-command-name",
    "aria-input-field-name",
    "aria-dialog-name",
    "aria-required-children",
    "aria-required-parent",
    "label-content-name-mismatch",
    "tabindex",
    "qa-console-error",
    "qa-resource-error",
  ])("explica %s, que sale a menudo en webs reales, en los dos idiomas", (ruleId) => {
    for (const language of ["es", "en"] as const) {
      const text = plainText(ruleId, language);
      expect(text?.title).toBeTruthy();
      expect(`${text?.title ?? ""} ${text?.what ?? ""}`).not.toMatch(
        /\b(aria|iframe|HTTP|landmark)/i,
      );
    }
  });
});
