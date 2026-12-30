import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SharePanel } from "./SharePanel.js";

const reportLink = () => screen.getByRole("link", { name: "Descargar informe" });

afterEach(cleanup);

describe("SharePanel", () => {
  it("solo incluye las capturas si la persona lo pide, y avisa antes", () => {
    render(<SharePanel analysisId="abc" hasCaptures />);
    expect(screen.queryByRole("link", { name: "Descargar informe" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Compartir informe" }));
    expect(reportLink().getAttribute("href")).toBe("/api/analyses/abc/report?format=html&lang=es");

    const box = screen.getByRole("checkbox", {
      name: "Incluir las capturas",
      description: /datos/,
    });
    fireEvent.click(box);
    expect(reportLink().getAttribute("href")).toContain("&images=1");
  });

  it("sin capturas no ofrece incluirlas", () => {
    render(<SharePanel analysisId="abc" hasCaptures={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Compartir informe" }));
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(reportLink().getAttribute("href")).not.toContain("images");
  });

  it("Escape lo cierra, devuelve el foco al botón y no llega al resto de la página", () => {
    const onPage = vi.fn();
    document.addEventListener("keydown", onPage);
    render(<SharePanel analysisId="abc" hasCaptures />);
    const button = screen.getByRole("button", { name: "Compartir informe" });
    fireEvent.click(button);
    fireEvent.keyDown(reportLink(), { key: "Escape" });
    document.removeEventListener("keydown", onPage);

    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(button);
    expect(onPage).not.toHaveBeenCalled();
  });
});
