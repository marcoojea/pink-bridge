import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ANALYSIS_ID, makeAnalysis, stubFetch } from "../test/fixtures.js";

const KEY = "pink-bridge:mis-revisiones";

// El servicio público se decide al construir: la variable va antes de cargar la aplicación.
async function renderPublic(hash = "#/"): Promise<void> {
  window.location.hash = hash;
  vi.resetModules();
  vi.stubEnv("VITE_PUBLIC", "1");
  const { App } = await import("../App.js");
  render(<App />);
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("servicio público", () => {
  it("revisa una dirección real y recuerda la revisión en este navegador", async () => {
    stubFetch((_url, init) =>
      init?.method === "POST"
        ? { status: 202, body: makeAnalysis() }
        : { status: 200, body: makeAnalysis({ status: "failed" }) },
    );
    await renderPublic();
    expect(screen.getByText(/Gratis y sin registro/)).toBeTruthy();
    expect(screen.queryByText("Token de acceso")).toBeNull();

    fireEvent.change(screen.getByLabelText("Dirección de tu web"), {
      target: { value: "tuweb.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Revisar" }));

    await waitFor(() => {
      expect(window.location.hash).toBe(`#/analisis/${ANALYSIS_ID}`);
    });
    expect(JSON.parse(window.localStorage.getItem(KEY) ?? "")).toEqual([ANALYSIS_ID]);
  });

  it("revisa la dirección con la que se llega desde la demo, una sola vez", async () => {
    const mock = stubFetch((_url, init) =>
      init?.method === "POST"
        ? { status: 202, body: makeAnalysis() }
        : { status: 200, body: makeAnalysis({ status: "failed" }) },
    );
    await renderPublic("#/?direccion=tuweb.com");
    await waitFor(() => {
      expect(window.location.hash).toBe(`#/analisis/${ANALYSIS_ID}`);
    });
    const posts = mock.mock.calls.filter((call) => call[1]?.method === "POST");
    expect(posts).toHaveLength(1);
    expect(JSON.parse(posts[0]?.[1]?.body as string)).toMatchObject({ url: "https://tuweb.com" });
  });

  it("si la dirección con la que se llega no vale, lo explica y no revisa nada", async () => {
    const mock = stubFetch(() => ({ status: 500, body: null }));
    await renderPublic("#/?direccion=hola");
    expect(await screen.findByText(/Esto no parece una dirección web/)).toBeTruthy();
    expect(mock).not.toHaveBeenCalled();
  });

  it("no deja pedir más páginas de las que admite", async () => {
    await renderPublic();
    fireEvent.click(screen.getByLabelText("Revisar también otras páginas"));
    const pages = screen.getByLabelText<HTMLInputElement>("Número máximo de páginas (de 1 a 3)");
    fireEvent.change(pages, { target: { value: "9" } });
    expect(pages.value).toBe("3");
  });

  it("la lista pide solo las revisiones de este navegador", async () => {
    window.localStorage.setItem(KEY, JSON.stringify([ANALYSIS_ID, "otra cosa", 3]));
    const mock = stubFetch(() => ({
      status: 200,
      body: { items: [makeAnalysis()], total: 1, limit: 20, offset: 0 },
    }));
    await renderPublic("#/historial");
    expect(await screen.findByRole("link", { name: "https://ejemplo.com/" })).toBeTruthy();
    expect(screen.getByText(/Se borran solas/)).toBeTruthy();
    expect(mock.mock.calls[0]?.[0]).toBe(`/api/analyses?limit=20&offset=0&ids=${ANALYSIS_ID}`);
  });

  it.each(["", "{roto", "7"])("sin revisiones recordadas («%s») no pregunta", async (saved) => {
    window.localStorage.setItem(KEY, saved);
    const mock = stubFetch(() => ({ status: 500, body: null }));
    await renderPublic("#/historial");
    expect(await screen.findByText("Todavía no has revisado ninguna página.")).toBeTruthy();
    expect(mock).not.toHaveBeenCalled();
  });

  it("mientras se revisa, espera a que el servidor avise de los cambios", async () => {
    let calls = 0;
    const mock = stubFetch(() => {
      calls += 1;
      return {
        status: 200,
        body: makeAnalysis(calls < 3 ? { status: "running" } : { status: "failed" }),
      };
    });
    await renderPublic(`#/analisis/${ANALYSIS_ID}`);
    expect(await screen.findByText("No se pudo terminar la revisión")).toBeTruthy();
    expect(mock.mock.calls.map((call) => call[0])).toEqual([
      `/api/analyses/${ANALYSIS_ID}`,
      `/api/analyses/${ANALYSIS_ID}?wait=1`,
      `/api/analyses/${ANALYSIS_ID}?wait=1`,
    ]);
  });
});
