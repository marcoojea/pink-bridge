import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "../App.js";
import { detectLanguage, setLanguage } from "../i18n/index.js";

function browserLanguage(value: string): void {
  Object.defineProperty(window.navigator, "language", { value, configurable: true });
}

beforeEach(() => {
  window.location.hash = "#/";
});

afterEach(() => {
  cleanup();
  setLanguage("es");
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
  browserLanguage("es-ES");
});

describe("LanguageSwitch", () => {
  it("cambia toda la página, incluido su lang, sin perder lo escrito", () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText("Dirección de la página"), {
      target: { value: "no-valida" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Revisar la página" }));

    const button = screen.getByRole("button", { name: "English" });
    expect(button.getAttribute("lang")).toBe("en");
    fireEvent.click(button);

    expect(document.documentElement.lang).toBe("en");
    expect(
      screen.getByRole("heading", { level: 1, name: "Check whether your web page is accessible" }),
    ).toBeTruthy();
    // El error que ya estaba en pantalla también cambia de idioma.
    expect(screen.getByText(/This does not look like a web address/)).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>("Page address").value).toBe("no-valida");

    fireEvent.click(screen.getByRole("button", { name: "Español" }));
    expect(document.documentElement.lang).toBe("es");
  });

  it("al cambiar, actualiza el idioma del enlace para que no vuelva al recargar", () => {
    window.history.replaceState(null, "", "/?lang=en#/");
    setLanguage("es");
    expect(window.location.search).toBe("?lang=es");
    expect(window.location.hash).toBe("#/");
  });
});

describe("detectLanguage", () => {
  it("prefiere el enlace, después lo elegido antes y, por último, el navegador", () => {
    browserLanguage("fr-FR");
    expect(detectLanguage()).toBe("en");
    browserLanguage("ca");
    expect(detectLanguage()).toBe("es");

    window.localStorage.setItem("pink-bridge:idioma", "en");
    expect(detectLanguage()).toBe("en");

    window.history.replaceState(null, "", "/?lang=es");
    expect(detectLanguage()).toBe("es");
    window.history.replaceState(null, "", "/?lang=xx");
    expect(detectLanguage()).toBe("en");
  });
});
