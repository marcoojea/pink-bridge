import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ANALYSIS_ID, makeAnalysis, stubFetch } from "../test/fixtures.js";

// La demo se decide al construir: hay que fijar la variable antes de cargar la aplicación.
async function renderDemo(): Promise<void> {
  vi.resetModules();
  vi.stubEnv("VITE_DEMO", "1");
  const { App } = await import("../App.js");
  render(<App />);
}

beforeEach(() => {
  window.location.hash = "#/";
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("en la demo «Ver un ejemplo» abre la primera revisión guardada", async () => {
  const analysis = makeAnalysis({ status: "completed" });
  stubFetch((url) =>
    url.endsWith("demo/analyses.json")
      ? { status: 200, body: { items: [analysis], total: 1, limit: 20, offset: 0 } }
      : { status: 404, body: { error: { code: "not_found", message: "No existe" } } },
  );
  await renderDemo();

  fireEvent.click(screen.getByRole("button", { name: "Ver un ejemplo" }));

  await waitFor(() => {
    expect(window.location.hash).toBe(`#/analisis/${ANALYSIS_ID}`);
  });
});

it("en la demo no hay controles que no funcionen y se enlaza al repositorio", async () => {
  await renderDemo();

  expect(screen.queryByRole("textbox")).toBeNull();
  for (const button of screen.getAllByRole<HTMLButtonElement>("button")) {
    expect(button.disabled).toBe(false);
    expect(button.getAttribute("aria-disabled")).not.toBe("true");
  }
  expect(screen.getByRole("link", { name: "Usarlo con mi web" }).getAttribute("href")).toBe(
    "https://github.com/marcoojea/pink-bridge",
  );
});

it("en la demo avisa si el ejemplo no se puede abrir", async () => {
  stubFetch(() => ({ status: 500, body: { error: { code: "internal", message: "Fallo" } } }));
  await renderDemo();

  fireEvent.click(screen.getByRole("button", { name: "Ver un ejemplo" }));

  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(window.location.hash).toBe("#/");
});

it("con el servicio público en marcha, la demo enseña el campo y lleva allí la dirección", async () => {
  vi.stubEnv("VITE_SERVICE_URL", "https://servicio.example/");
  await renderDemo();
  const assign = vi.fn();
  vi.stubGlobal("location", { hash: "#/", assign });

  fireEvent.change(screen.getByLabelText("Dirección de tu web"), {
    target: { value: "tuweb.com" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Revisar" }));

  expect(assign).toHaveBeenCalledWith(
    "https://servicio.example/#/?direccion=https%3A%2F%2Ftuweb.com",
  );
  expect(screen.queryByRole("checkbox")).toBeNull();
});
