import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { groupFindings, type CriterionReview, type Finding } from "@pink-bridge/shared";
import { CriteriaReview } from "./CriteriaReview.js";
import { ANALYSIS_ID, makeFinding, stubFetch } from "../../test/fixtures.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function show(findings: readonly Finding[] = [], reviews: readonly CriterionReview[] = []) {
  const onOpenProblem = vi.fn();
  render(
    <CriteriaReview
      analysisId={ANALYSIS_ID}
      findings={findings}
      groups={groupFindings(findings)}
      initialReviews={reviews}
      onOpenProblem={onOpenProblem}
    />,
  );
  return onOpenProblem;
}

/** Abre un criterio. jsdom no avisa al abrir un `details`, así que se avisa a mano. */
function open(criterion: string): HTMLElement {
  const details = document.getElementById(`criterio-${criterion}`)?.closest("details");
  if (!details) {
    throw new Error(`No está el criterio ${criterion}`);
  }
  details.open = true;
  fireEvent(details, new Event("toggle"));
  return details;
}

describe("CriteriaReview", () => {
  it("sin revisar nada, los 55 criterios salen sin comprobar y ninguno cumplido", () => {
    show();

    expect(screen.getByText("Sin comprobar: 55")).toBeTruthy();
    expect(screen.getByText("Cumple: 0")).toBeTruthy();
  });

  it("las pruebas con lector de pantalla van aparte de los 55 y empiezan sin comprobar", () => {
    show();

    expect(screen.getByText("8 de 8 sin comprobar")).toBeTruthy();
    const item = open("sr-title");
    expect(item.textContent).toContain("Al entrar se sabe dónde estás");
    expect(item.textContent).not.toContain("sr-title");
    expect(screen.getByText("Sin comprobar: 55")).toBeTruthy();
  });

  it("guarda el resultado, lo confirma y actualiza el recuento", async () => {
    const mock = stubFetch(() => ({
      status: 200,
      body: {
        criterion: "1.1.1",
        status: "pass",
        note: null,
        updatedAt: "2026-11-12T10:05:00.000Z",
      },
    }));
    show();
    const item = within(open("1.1.1"));

    fireEvent.change(item.getByLabelText("Resultado"), { target: { value: "pass" } });
    fireEvent.click(item.getByRole("button", { name: "Guardar resultado" }));

    expect(await item.findByText("Resultado guardado.")).toBeTruthy();
    expect(screen.getByText("Cumple: 1")).toBeTruthy();
    expect(screen.getByText("Sin comprobar: 54")).toBeTruthy();
    expect(mock.mock.calls[0]?.[0]).toBe(`/api/analyses/${ANALYSIS_ID}/criteria/1.1.1`);
  });

  it("no deja marcar un fallo sin explicarlo", () => {
    const mock = stubFetch(() => ({ status: 200, body: {} }));
    show();
    const item = within(open("1.1.1"));

    fireEvent.change(item.getByLabelText("Resultado"), { target: { value: "fail" } });
    fireEvent.click(item.getByRole("button", { name: "Guardar resultado" }));

    expect(item.getByRole("alert").textContent).toContain("Falta la explicación");
    expect(document.activeElement).toBe(item.getByLabelText("Explicación (obligatoria)"));
    expect(mock).not.toHaveBeenCalled();
  });

  it("si falla al guardar lo dice y no cambia el recuento", async () => {
    stubFetch(() => ({ status: 200, body: {} }));
    show();
    const item = within(open("1.1.1"));

    fireEvent.change(item.getByLabelText("Resultado"), { target: { value: "pass" } });
    fireEvent.click(item.getByRole("button", { name: "Guardar resultado" }));

    expect(await item.findByRole("alert")).toBeTruthy();
    expect(screen.getByText("Cumple: 0")).toBeTruthy();
  });

  it("enseña los problemas encontrados y lleva a ellos", () => {
    const finding = { ...makeFinding(), wcagReferences: ["1.1.1"] };
    const onOpenProblem = show([finding]);

    expect(screen.getByText("Falla: 1")).toBeTruthy();
    const item = within(open("1.1.1"));
    fireEvent.click(item.getByRole("button", { name: /^1\. / }));
    expect(onOpenProblem).toHaveBeenCalledOnce();
  });

  it("lleva al siguiente criterio sin comprobar", () => {
    show();

    fireEvent.click(screen.getByRole("button", { name: "Comprobar el siguiente" }));
    expect(document.activeElement?.id).toBe("criterio-1.1.1");

    const item = within(open("1.1.1"));
    fireEvent.click(item.getByRole("button", { name: "Pasar al siguiente sin comprobar" }));
    expect(document.activeElement?.id).toBe("criterio-1.2.1");
  });
});
