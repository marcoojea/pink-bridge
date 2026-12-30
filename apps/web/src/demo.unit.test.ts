import { describe, expect, it } from "vitest";
import { demoRequest } from "./demo.js";

const ID = "0f8fad5b-d9cb-469f-a165-8c0a6a9b2d3e";
const OTHER = "11111111-1111-4111-8111-111111111111";

describe("demoRequest", () => {
  it("traduce las lecturas de la API a ficheros del snapshot", () => {
    const base = `${import.meta.env.BASE_URL}demo/`;
    expect(demoRequest("/api/analyses?limit=20&offset=0", "GET")).toBe(`${base}analyses.json`);
    expect(demoRequest(`/api/analyses/${ID}`, "GET")).toBe(`${base}analyses/${ID}.json`);
    expect(demoRequest(`/api/analyses/${ID}/findings?limit=500&offset=0`, "GET")).toBe(
      `${base}analyses/${ID}/findings.json`,
    );
    expect(demoRequest(`/api/analyses/${ID}/reviews`, "GET")).toBe(
      `${base}analyses/${ID}/reviews.json`,
    );
    expect(demoRequest(`/api/analyses/${ID}/agent-prompts`, "GET")).toBe(
      `${base}analyses/${ID}/agent-prompts.md`,
    );
  });

  it("elige el formato del informe según la consulta", () => {
    const base = `${import.meta.env.BASE_URL}demo/`;
    expect(demoRequest(`/api/analyses/${ID}/report?format=html`, "GET")).toBe(
      `${base}analyses/${ID}/report.html`,
    );
    expect(demoRequest(`/api/analyses/${ID}/report?format=json`, "GET")).toBe(
      `${base}analyses/${ID}/report.json`,
    );
  });

  it("usa los ficheros en inglés cuando se piden", () => {
    const base = `${import.meta.env.BASE_URL}demo/analyses/${ID}`;
    expect(demoRequest(`/api/analyses/${ID}/report?format=html&lang=en`, "GET")).toBe(
      `${base}/report.en.html`,
    );
    expect(demoRequest(`/api/analyses/${ID}/agent-prompts?lang=en`, "GET")).toBe(
      `${base}/agent-prompts.en.md`,
    );
    expect(demoRequest(`/api/analyses/${ID}/report?format=json&lang=es`, "GET")).toBe(
      `${base}/report.json`,
    );
  });

  it("sirve la lista de capturas, cada imagen y el informe que las incluye", () => {
    const api = `/api/analyses/${ID}`;
    const base = `${import.meta.env.BASE_URL}demo/analyses/${ID}`;
    expect(demoRequest(`${api}/screenshots`, "GET")).toBe(`${base}/screenshots.json`);
    expect(demoRequest(`${api}/screenshots/2`, "GET")).toBe(`${base}/screenshots/2.jpg`);
    expect(demoRequest(`${api}/screenshots/x`, "GET")).toBeNull();
    expect(demoRequest(`${api}/screenshots`, "DELETE")).toBeNull();
    expect(demoRequest(`${api}/report?format=html&images=1`, "GET")).toBe(
      `${base}/report-images.html`,
    );
    expect(demoRequest(`${api}/report?format=html&lang=en&images=1`, "GET")).toBe(
      `${base}/report-images.en.html`,
    );
    expect(demoRequest(`${api}/report?format=json&images=1`, "GET")).toBe(`${base}/report.json`);
  });

  it("traduce la comparación según el orden de los dos análisis", () => {
    expect(demoRequest(`/api/analyses/compare?from=${ID}&to=${OTHER}`, "GET")).toBe(
      `${import.meta.env.BASE_URL}demo/compare/${ID}__${OTHER}.json`,
    );
  });

  it("rechaza cualquier escritura y las rutas que no existen en la demo", () => {
    expect(demoRequest("/api/analyses", "POST")).toBeNull();
    expect(demoRequest(`/api/findings/${ID}/review`, "PATCH")).toBeNull();
    expect(demoRequest("/api/health", "GET")).toBeNull();
    expect(demoRequest("/api/analyses/no-es-un-uuid", "GET")).toBeNull();
    expect(demoRequest(`/api/analyses/${ID}/otra-cosa`, "GET")).toBeNull();
    expect(demoRequest(`/api/analyses/${ID}/a/b`, "GET")).toBeNull();
    expect(demoRequest("/otra/ruta", "GET")).toBeNull();
  });
});
