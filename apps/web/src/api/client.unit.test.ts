import { afterEach, describe, expect, it, vi } from "vitest";
import { getAnalysis } from "./client.js";

describe("cliente de la API", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("si el programa está cerrado, dice cómo volver a abrirlo", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));

    await expect(getAnalysis("cualquiera")).rejects.toMatchObject({
      code: "app_closed",
      message: expect.stringContaining("Ábrelo otra vez") as string,
    });
  });
});
