import { describe, expect, it } from "vitest";
import { comparisonLimitationsIn, errorMessageFor, findingText, languageSchema } from "./i18n.js";

/** Textos tal y como los guarda el motor. La API comprueba aparte que siguen coincidiendo. */
const text = (ruleId: string, description: string): string =>
  findingText({ ruleId, description, recommendation: "r", help: "Axe help" }, "en").description;

describe("findingText", () => {
  it("devuelve el texto guardado en español", () => {
    expect(
      findingText({ ruleId: "label", description: "d", recommendation: "r", help: "h" }, "es"),
    ).toEqual({ description: "d", recommendation: "r" });
  });

  it("traduce las reglas de axe por su nombre y usa la ayuda original en las demás", () => {
    expect(text("label", "d")).toBe("A form field has no associated label.");
    expect(text("regla-nueva", "d")).toBe("Axe help");
  });

  it.each([
    [
      "qa-resource-error",
      "Recursos que responden con error HTTP: 404 a (y 2 más)",
      "Resources that respond with an HTTP error: 404 a (and 2 more)",
    ],
    [
      "qa-mixed-content",
      "La página HTTPS carga recursos por HTTP: http://a",
      "The HTTPS page loads resources over HTTP: http://a",
    ],
    [
      "qa-console-error",
      "Errores en la consola del navegador: x",
      "Errors in the browser console: x",
    ],
    [
      "qa-broken-link",
      "Enlaces a páginas con error HTTP: 404 b",
      "Links to pages with an HTTP error: 404 b",
    ],
    [
      "qa-form-no-feedback",
      "El formulario 1 acepta un envío vacío sin mostrar ningún error, aunque tiene 2 campo(s) obligatorio(s) o campos tipados.",
      "Form 1 accepts an empty submission without showing any error, although it has required fields (2) or typed fields.",
    ],
    [
      "qa-page-unreachable",
      "La página no se pudo auditar en tablet (dns_error): No se pudo resolver el nombre de host.",
      "The page could not be audited on tablet (dns_error): The host name could not be resolved.",
    ],
  ])("traduce %s y conserva los datos de la página", (ruleId, spanish, english) => {
    expect(text(ruleId, spanish)).toBe(english);
  });

  it("si no reconoce la frase guardada, la deja como está en vez de perder datos", () => {
    expect(text("qa-broken-link", "Otro texto")).toBe("Otro texto");
  });
});

describe("errorMessageFor", () => {
  it("traduce por código y conserva el estado HTTP", () => {
    expect(errorMessageFor("http_error", "Estado HTTP 503.", "en")).toBe(
      "The page responded with HTTP status 503.",
    );
    expect(errorMessageFor("http_error", "Error HTTP.", "en")).toBe(
      "The page responded with an HTTP error.",
    );
  });

  it("no cambia el mensaje en español ni los códigos desconocidos", () => {
    expect(errorMessageFor("dns_error", "Mensaje", "es")).toBe("Mensaje");
    expect(errorMessageFor("raro", "Mensaje", "en")).toBe("Mensaje");
  });
});

it("traduce los límites de una comparación y deja los que no conoce", () => {
  const spanish = [
    "Las versiones de axe-core difieren (4.1.0 frente a 4.2.0); las diferencias…",
    "Otro",
  ];
  expect(comparisonLimitationsIn(spanish, "en")).toEqual([
    "The axe-core versions differ (4.1.0 and 4.2.0); the differences may come from the rules.",
    "Otro",
  ]);
  expect(comparisonLimitationsIn(spanish, "es")).toBe(spanish);
});

it("solo admite español e inglés", () => {
  expect(languageSchema.safeParse("en").success).toBe(true);
  expect(languageSchema.safeParse("fr").success).toBe(false);
});
