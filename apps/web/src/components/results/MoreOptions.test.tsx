import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ANALYSIS_ID, makeAnalysis, stubFetch, type MockResponse } from "../../test/fixtures.js";
import { MoreOptions } from "./MoreOptions.js";

const PREVIOUS_ID = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
const OTHER_ID = "550e8400-e29b-41d4-a716-446655440000";
const analysis = makeAnalysis({ status: "completed" });

function listing(items: readonly unknown[]): MockResponse {
  return { status: 200, body: { items, total: items.length, limit: 50, offset: 0 } };
}

function open(onCapturesDeleted = vi.fn(), hasCaptures = true) {
  render(
    <MoreOptions
      analysis={analysis}
      hasCaptures={hasCaptures}
      onCapturesDeleted={onCapturesDeleted}
    />,
  );
  fireEvent.click(screen.getByText("Más opciones"));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("MoreOptions", () => {
  it("enlaza la comparación con la revisión completada anterior de la misma dirección", async () => {
    stubFetch(() =>
      listing([
        analysis,
        makeAnalysis({
          id: OTHER_ID,
          status: "completed",
          url: "https://otra.example/",
          normalizedUrl: "https://otra.example/",
        }),
        makeAnalysis({ id: PREVIOUS_ID, status: "completed" }),
      ]),
    );
    open();
    const link = await screen.findByRole("link", { name: /Comparar/ });
    expect(link.getAttribute("href")).toBe(`#/comparar/${PREVIOUS_ID}/${ANALYSIS_ID}`);
  });

  it("no ofrece comparar si el listado falla o no hay una anterior", async () => {
    const mock = stubFetch(() => ({ status: 500, body: {} }));
    open();
    await waitFor(() => {
      expect(mock).toHaveBeenCalled();
    });
    expect(screen.queryByRole("link", { name: /Comparar/ })).toBeNull();
    expect(screen.getByRole("link", { name: "Datos completos (JSON)" })).toBeDefined();
  });

  it("borra las capturas solo tras confirmarlo y devuelve el foco al cancelar", async () => {
    const onDeleted = vi.fn();
    const deletes: string[] = [];
    let fail = true;
    stubFetch((url, init) => {
      if (init?.method === "DELETE") {
        deletes.push(url);
        return fail
          ? { status: 500, body: { error: { code: "internal", message: "fallo" } } }
          : { status: 200, body: {} };
      }
      return listing([]);
    });
    open(onDeleted);

    fireEvent.click(screen.getByRole("button", { name: "Borrar las capturas" }));
    const cancel = screen.getByRole("button", { name: "No, dejarlas" });
    expect(document.activeElement).toBe(cancel);
    fireEvent.click(cancel);
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Borrar las capturas" }),
    );
    expect(deletes).toEqual([]);

    fireEvent.click(screen.getByRole("button", { name: "Borrar las capturas" }));
    fireEvent.click(screen.getByRole("button", { name: "Sí, borrar las capturas" }));
    await screen.findByRole("alert");
    expect(onDeleted).not.toHaveBeenCalled();

    fail = false;
    fireEvent.click(screen.getByRole("button", { name: "Sí, borrar las capturas" }));
    const done = await screen.findByText("Las capturas están borradas.");
    expect(document.activeElement).toBe(done);
    expect(onDeleted).toHaveBeenCalledOnce();
    expect(deletes).toEqual(Array(2).fill(`/api/analyses/${ANALYSIS_ID}/screenshots`));
  });

  it("no ofrece borrar capturas que no existen", () => {
    stubFetch(() => listing([]));
    open(vi.fn(), false);
    expect(screen.queryByRole("button", { name: "Borrar las capturas" })).toBeNull();
  });
});
