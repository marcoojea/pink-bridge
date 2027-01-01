import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App.js";
import { setToken } from "../api/token.js";
import { completeAddress, localUrlError } from "./HomeView.js";
import { ANALYSIS_ID, makeAnalysis, makeFinding, stubFetch } from "../test/fixtures.js";

function requestBody(call: unknown[] | undefined): string {
  const init = call?.[1] as { body?: unknown } | undefined;
  return typeof init?.body === "string" ? init.body : "{}";
}

const SUMMARY = {
  automaticRules: 1,
  automaticFindings: 1,
  affectedNodes: 1,
  needsReview: 1,
  passedRules: 12,
  byImpact: { critical: 1, serious: 0, moderate: 0, minor: 0, unknown: 0 },
};

const EMPTY_PAGE = { items: [], total: 0, limit: 500, offset: 0 };

const COMPLETED = makeAnalysis({
  status: "completed",
  stage: "completed",
  summary: SUMMARY,
  durationMs: 3000,
  axeVersion: "4.14.0",
  finishedAt: "2026-11-12T10:00:05.000Z",
});

const CAPTURE = {
  index: 0,
  pageUrl: COMPLETED.url,
  viewport: "desktop",
  width: 1280,
  height: 1000,
} as const;

const REVIEW_FINDING = makeFinding({
  id: `${ANALYSIS_ID}:needs_review:focus-order-semantics`,
  kind: "needs_review",
  ruleId: "focus-order-semantics",
  impact: "minor",
  description: "Revisar el orden de foco.",
  wcagReferences: [],
  helpUrl: null,
  nodes: [],
  affectedNodeCount: 0,
});

/** API con una revisión terminada; `screenshots` y `findings` se pueden cambiar o hacer fallar. */
function stubResults(
  findings: readonly unknown[],
  screenshots: { status: number; body: unknown } = { status: 200, body: { items: [] } },
) {
  return stubFetch((url) => {
    if (/\/(reviews|criteria)$/.test(url)) return { status: 200, body: { items: [] } };
    if (url.endsWith("/screenshots")) return screenshots;
    if (url.includes("/screenshots/")) return { status: 404, body: {} };
    if (url.includes("/findings?")) {
      return { status: 200, body: { ...EMPTY_PAGE, items: findings, total: findings.length } };
    }
    if (url.startsWith("/api/analyses?")) return { status: 200, body: EMPTY_PAGE };
    return { status: 200, body: COMPLETED };
  });
}

function openResults(query = ""): void {
  window.location.hash = `#/analisis/${ANALYSIS_ID}${query}`;
  render(<App />);
}

beforeEach(() => {
  window.location.hash = "#/";
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("completeAddress", () => {
  it("añade https:// solo si falta el protocolo", () => {
    expect(completeAddress(" ejemplo.com ")).toBe("https://ejemplo.com");
    expect(completeAddress("http://ejemplo.com")).toBe("http://ejemplo.com");
    expect(completeAddress("ftp://ejemplo.com")).toBe("ftp://ejemplo.com");
    expect(completeAddress("")).toBe("");
  });
});

describe("localUrlError", () => {
  it("acepta http y https y rechaza lo demás antes de llamar a la API", () => {
    expect(localUrlError("https://ejemplo.com")).toBeNull();
    expect(localUrlError("http://ejemplo.com/ruta")).toBeNull();
    expect(localUrlError("   ")).toBe("empty");
    expect(localUrlError("ejemplo")).toBe("invalid");
    expect(localUrlError("hola@ejemplo.com")).toBe("invalid");
    expect(localUrlError("dos palabras.com")).toBe("invalid");
    expect(localUrlError("www.ejemplo.com/ruta")).toBeNull();
    expect(localUrlError("ftp://ejemplo.com")).toBe("protocol");
  });
});

describe("Inicio", () => {
  it("muestra el título, el formulario y el histórico", () => {
    render(<App />);
    expect(
      screen.getByRole("heading", { level: 1, name: "¿Puede usar tu web todo el mundo?" }),
    ).toBeTruthy();
    expect(screen.getByLabelText("Dirección de tu web")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Revisiones" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Saltar al contenido" })).toBeTruthy();
  });

  it("marca el campo y no llama a la API si la dirección no es válida", () => {
    const mock = stubFetch(() => ({ status: 500, body: {} }));
    render(<App />);

    fireEvent.change(screen.getByLabelText("Dirección de tu web"), {
      target: { value: "no-valida" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Revisar" }));

    const input = screen.getByLabelText("Dirección de tu web");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(
      screen.getByText(
        "Esto no parece una dirección web. Escríbela como en el navegador, por ejemplo tuweb.com",
      ),
    ).toBeTruthy();
    expect(mock).not.toHaveBeenCalled();
  });

  it("envía la URL con un token de envío y navega al análisis creado", async () => {
    const mock = stubFetch((url, init) => {
      if (url === "/api/analyses" && init?.method === "POST") {
        return { status: 202, body: makeAnalysis({ id: ANALYSIS_ID }) };
      }
      return { status: 404, body: { error: { code: "not_found", message: "x" } } };
    });
    render(<App />);

    fireEvent.change(screen.getByLabelText("Dirección de tu web"), {
      target: { value: "https://ejemplo.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Revisar" }));

    await waitFor(() => {
      expect(window.location.hash).toBe(`#/analisis/${ANALYSIS_ID}`);
    });
    const body = JSON.parse(requestBody(mock.mock.calls[0])) as {
      url: string;
      submissionToken: string;
    };
    expect(body.url).toBe("https://ejemplo.com");
    expect(body.submissionToken).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("muestra el error de la API en una alerta accesible", async () => {
    stubFetch(() => ({
      status: 400,
      body: { error: { code: "blocked_destination", message: "El destino no está permitido." } },
    }));
    render(<App />);

    fireEvent.change(screen.getByLabelText("Dirección de tu web"), {
      target: { value: "https://ejemplo.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Revisar" }));

    expect((await screen.findByRole("alert")).textContent).toBe("El destino no está permitido.");
  });

  it("lanza la demostración con target demo", async () => {
    const mock = stubFetch(() => ({ status: 202, body: makeAnalysis({ source: "demo" }) }));
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Ver un ejemplo" }));

    await waitFor(() => {
      expect(mock).toHaveBeenCalledTimes(1);
    });
    const body = JSON.parse(requestBody(mock.mock.calls[0])) as { target: string };
    expect(body.target).toBe("demo");
  });

  it("solo pide no guardar capturas cuando se marca la casilla", async () => {
    const mock = stubFetch(() => ({ status: 202, body: makeAnalysis() }));
    const { unmount } = render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Ver un ejemplo" }));
    await waitFor(() => {
      expect(mock).toHaveBeenCalled();
    });
    expect(JSON.parse(requestBody(mock.mock.calls[0]))).not.toHaveProperty("screenshots");

    unmount();
    mock.mockClear();
    window.location.hash = "#/";
    render(<App />);
    fireEvent.change(screen.getByLabelText("Dirección de tu web"), {
      target: { value: "https://ejemplo.com" },
    });
    fireEvent.click(screen.getByLabelText("No guardar capturas"));
    fireEvent.click(screen.getByRole("button", { name: "Revisar" }));
    await waitFor(() => {
      expect(mock).toHaveBeenCalled();
    });
    expect(JSON.parse(requestBody(mock.mock.calls[0]))).toMatchObject({ screenshots: false });
  });
});

describe("Análisis", () => {
  it("muestra el progreso con la etapa actual y hace sondeo hasta completar", async () => {
    let calls = 0;
    stubFetch((url) => {
      if (/\/(reviews|criteria|screenshots)$/.test(url))
        return { status: 200, body: { items: [] } };
      if (/\/findings\?|analyses\?/.test(url)) return { status: 200, body: EMPTY_PAGE };
      calls += 1;
      if (calls === 1) {
        return { status: 200, body: makeAnalysis({ status: "running", stage: "navigating" }) };
      }
      return {
        status: 200,
        body: makeAnalysis({
          status: "completed",
          stage: "completed",
          finishedAt: "2026-11-12T10:00:05.000Z",
          durationMs: 4000,
          axeVersion: "4.14.0",
          summary: SUMMARY,
        }),
      };
    });

    window.location.hash = `#/analisis/${ANALYSIS_ID}`;
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toBe("Cargando la página");
    });
    expect(
      screen.getByRole("heading", { level: 1, name: "Estamos revisando la página" }),
    ).toBeTruthy();
    const currentStep = document.querySelector('li[aria-current="step"]');
    expect(currentStep?.textContent).toContain("Cargando la página");

    expect(
      await screen.findByRole(
        "heading",
        { level: 1, name: "No hemos encontrado problemas automáticos" },
        { timeout: 4000 },
      ),
    ).toBe(document.activeElement);
    expect(screen.getByText("Comprobaciones que sí superó").nextElementSibling?.textContent).toBe(
      "12",
    );
  }, 10000);

  it("muestra el fallo con su código y sin presentarlo como ausencia de incidencias", async () => {
    stubFetch(() => ({
      status: 200,
      body: makeAnalysis({
        status: "failed",
        errorCode: "navigation_timeout",
        errorMessage: "La página tardó demasiado en cargar.",
      }),
    }));

    window.location.hash = `#/analisis/${ANALYSIS_ID}`;
    render(<App />);

    expect(
      await screen.findByRole("heading", { level: 1, name: "No se pudo terminar la revisión" }),
    ).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toBe("La página tardó demasiado en cargar.");
    expect(screen.getByText("navigation_timeout")).toBeTruthy();
    expect(screen.getByText(/no se ha podido comprobar/)).toBeTruthy();
  });

  it("informa de un identificador inexistente con un error legible", async () => {
    stubFetch(() => ({
      status: 404,
      body: { error: { code: "not_found", message: "Análisis no encontrado." } },
    }));

    window.location.hash = `#/analisis/${ANALYSIS_ID}`;
    render(<App />);

    expect((await screen.findByRole("alert")).textContent).toBe("Análisis no encontrado.");
  });

  it("muestra las incidencias, filtra por gravedad y abre el detalle", async () => {
    stubResults([makeFinding(), REVIEW_FINDING]);
    openResults();

    const title = await screen.findByRole("heading", {
      level: 1,
      name: "Hay 1 cosa que impide usar esta web",
    });
    expect(document.activeElement).toBe(title);
    expect(screen.getByText("Un punto lo tiene que mirar una persona.")).toBeTruthy();

    // Los filtros cuentan los problemas visibles, viven en la dirección y no cambian los números.
    fireEvent.change(screen.getByLabelText("Gravedad"), { target: { value: "critical" } });
    expect(screen.getByText("Mostrando 1 de 2 problemas.")).toBeTruthy();
    expect(window.location.hash).toContain("gravedad=critical");
    fireEvent.change(screen.getByLabelText("Gravedad"), { target: { value: "serious" } });
    expect(screen.getByText("No hay problemas que coincidan con estos filtros.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Quitar filtros" }));
    expect(screen.queryByText(/^Mostrando/)).toBeNull();
    expect(window.location.hash).not.toContain("gravedad");

    // El más grave sale abierto.
    const button = screen.getByRole("button", { name: /Una imagen no tiene descripción/ });
    expect(button.getAttribute("aria-expanded")).toBe("true");
    const detail = detailOf(button);
    expect(detail.getByText(/no sabe qué hay en ella/)).toBeTruthy();
    expect(detail.getByText("Una imagen no tiene texto alternativo.")).toBeTruthy();
    expect(detail.getByText("img.logo")).toBeTruthy();
    expect(detail.getByText(/WCAG 1\.1\.1/)).toBeTruthy();

    // Escape en la nota no cierra: se perdería lo escrito.
    fireEvent.keyDown(detail.getByLabelText("Nota (opcional)"), { key: "Escape" });
    expect(button.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(detail.getByText("img.logo"), { key: "Escape" });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(button);

    const review = screen.getByRole("button", { name: /Regla técnica focus-order-semantics/ });
    fireEvent.click(review);
    expect(review.getAttribute("aria-expanded")).toBe("true");
    expect(detailOf(review).getByText(/no puede decidirlo sola/)).toBeTruthy();
    expect(detailOf(review).getByText(/buena práctica/)).toBeTruthy();

    // Volver a pulsar lo cierra.
    fireEvent.click(review);
    expect(review.getAttribute("aria-expanded")).toBe("false");
  });

  it("abre el problema desde su número en la captura y Escape devuelve el foco allí", async () => {
    const [node] = makeFinding().nodes;
    stubResults(
      [
        makeFinding({
          nodes: node ? [{ ...node, box: { x: 100, y: 80, width: 200, height: 60 } }] : [],
        }),
        REVIEW_FINDING,
      ],
      { status: 200, body: { items: [CAPTURE] } },
    );
    openResults("?tipo=automatic");

    // El filtro de la dirección se aplica al entrar.
    expect(await screen.findByText("Mostrando 1 de 2 problemas.")).toBeTruthy();
    const pin = screen.getByRole("button", { name: "1: Una imagen no tiene descripción" });
    const button = screen.getByRole("button", { name: /Impide usarla/ });
    fireEvent.click(button);
    expect(pin.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(pin);
    expect(pin.getAttribute("aria-pressed")).toBe("true");
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(button);
    fireEvent.keyDown(button, { key: "Escape" });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(pin);
  });

  it("enseña el camino del teclado sobre la captura y vuelve a los problemas", async () => {
    const box = { x: 100, y: 80, width: 200, height: 60 };
    const [node] = makeFinding().nodes;
    const keyboard = {
      complete: false,
      stops: [{ box }, { box, problem: "trap" }],
      unreachable: [box],
    };
    stubResults([makeFinding({ nodes: node ? [{ ...node, box }] : [] })], {
      status: 200,
      body: { items: [{ ...CAPTURE, keyboard }] },
    });
    openResults();

    const toggle = await screen.findByRole("button", { name: "Ver el recorrido con el teclado" });
    const pin = { name: "1: Una imagen no tiene descripción" };
    expect(screen.getByRole("button", pin)).toBeTruthy();
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(
      screen.getByText(/El tabulador para en 2 sitios\..*No se pudo llegar al final/),
    ).toBeTruthy();
    expect(screen.queryByRole("button", pin)).toBeNull();
    fireEvent.click(toggle);
    expect(screen.getByRole("button", pin)).toBeTruthy();
  });

  it("explica en una frase que no hay capturas o que no se han podido cargar", async () => {
    stubResults([makeFinding()]);
    openResults();
    expect(await screen.findByText("Esta revisión no tiene capturas.")).toBeTruthy();
    cleanup();

    stubResults([makeFinding()], {
      status: 500,
      body: { error: { code: "internal_error", message: "x" } },
    });
    openResults();
    expect(await screen.findByText("No se ha podido cargar la captura.")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Una imagen no tiene descripción/ })).toBeTruthy();
  });

  it("avisa si los problemas no se pueden cargar, sin decir que no hay ninguno", async () => {
    stubFetch((url) =>
      url.includes("/findings?")
        ? { status: 500, body: { error: { code: "internal_error", message: "Fallo interno." } } }
        : { status: 200, body: url.endsWith(ANALYSIS_ID) ? COMPLETED : { items: [] } },
    );
    openResults();
    expect((await screen.findByRole("alert")).textContent).toBe("Fallo interno.");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Resultados de la revisión");
  });

  /** Dos problemas y tres tamaños: la imagen falla en escritorio y móvil; el botón, solo en móvil. */
  function stubSizes() {
    const [node] = makeFinding().nodes;
    const nodes = node ? [{ ...node, box: { x: 20, y: 80, width: 200, height: 60 } }] : [];
    return stubResults(
      [
        makeFinding({ id: "escritorio", viewport: "desktop", nodes }),
        makeFinding({ id: "movil", viewport: "mobile", nodes }),
        makeFinding({ id: "boton", ruleId: "button-name", viewport: "mobile", nodes }),
      ],
      {
        status: 200,
        body: {
          items: [
            CAPTURE,
            { ...CAPTURE, index: 1, viewport: "tablet", width: 768 },
            { ...CAPTURE, index: 2, viewport: "mobile", width: 390 },
          ],
        },
      },
    );
  }

  it("cambia de captura al elegir otro tamaño o un problema que solo está en otra", async () => {
    stubSizes();
    openResults();

    const select = await screen.findByLabelText<HTMLSelectElement>("Página y tamaño");
    expect(screen.getByRole("img", { name: /^Captura de .* en escritorio$/i })).toBeTruthy();

    // En la tablet no hay nada que señalar.
    fireEvent.change(select, { target: { value: "1" } });
    expect(screen.getByRole("img", { name: /^Captura de .* en tablet$/i })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^\d+: / })).toBeNull();

    const button = screen.getByRole("button", { name: /Un botón no dice para qué sirve/ });
    fireEvent.click(button);
    expect(select.value).toBe("2");
    expect(detailOf(button).getByText(/Solo en móvil\.$/)).toBeTruthy();

    const image = screen.getByRole("button", { name: /^(?!\d+: ).*Una imagen no tiene/ });
    fireEvent.click(image);
    expect(detailOf(image).getByText(/Escritorio.*Móvil|Móvil.*Escritorio/)).toBeTruthy();
  });

  it("avisa si la imagen de la captura no carga y la lista sigue funcionando", async () => {
    stubSizes();
    openResults();

    fireEvent.error(await screen.findByRole("img", { name: /^Captura de/ }));
    expect(screen.getByRole("alert").textContent).toBe("No se ha podido cargar la captura.");
    expect(screen.getByRole("button", { name: /Un botón no dice para qué sirve/ })).toBeTruthy();
  });

  describe("con contraseña", () => {
    const createObjectURL = vi.fn(() => "blob:captura");
    const revokeObjectURL = vi.fn();

    beforeEach(() => {
      setToken("prueba");
      // jsdom no trae estas dos funciones.
      Object.assign(URL, { createObjectURL, revokeObjectURL });
    });

    afterEach(() => {
      setToken("");
      Reflect.deleteProperty(URL, "createObjectURL");
      Reflect.deleteProperty(URL, "revokeObjectURL");
    });

    it("pide la captura con su cabecera y libera la memoria al salir", async () => {
      const api = stubSizes().getMockImplementation();
      const mock = vi.fn((input: RequestInfo | URL, init?: RequestInit) =>
        typeof input === "string" && input.includes("/screenshots/")
          ? Promise.resolve(new Response("imagen"))
          : (api?.(input, init) ?? Promise.reject(new Error("sin simulador"))),
      );
      vi.stubGlobal("fetch", mock);
      openResults();

      const image = await screen.findByRole("img", { name: /^Captura de/ });
      expect(image.getAttribute("src")).toBe("blob:captura");
      const request = mock.mock.calls.find(
        ([url]) => typeof url === "string" && url.includes("/screenshots/0"),
      );
      expect(new Headers(request?.[1]?.headers).get("authorization")).toBe("Bearer prueba");

      cleanup();
      expect(revokeObjectURL).toHaveBeenCalledWith("blob:captura");
    });

    it("avisa si la API no entrega la captura", async () => {
      stubSizes();
      openResults();
      expect(await screen.findByText("No se ha podido cargar la captura.")).toBeTruthy();
    });
  });

  it("al borrar las capturas desaparece la imagen y queda la confirmación", async () => {
    const api = stubSizes().getMockImplementation();
    vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) =>
      init?.method === "DELETE"
        ? Promise.resolve(new Response(null, { status: 204 }))
        : api?.(input, init),
    );
    openResults();

    await screen.findByRole("img", { name: /^Captura de/ });
    fireEvent.click(screen.getByText("Más opciones"));
    fireEvent.click(screen.getByRole("button", { name: "Borrar las capturas" }));
    fireEvent.click(screen.getByRole("button", { name: "Sí, borrar las capturas" }));

    expect(await screen.findByText("Las capturas están borradas.")).toBeTruthy();
    expect(screen.queryByRole("img", { name: /^Captura de/ })).toBeNull();
    expect(screen.getByText("Esta revisión no tiene capturas.")).toBeTruthy();
  });

  it("separa más los números que coinciden cuando la captura se ve pequeña", async () => {
    let resize: (width: number) => void = () => undefined;
    const disconnect = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: (entries: { contentRect: { width: number } }[]) => void) {
          resize = (width) => {
            callback([{ contentRect: { width } }]);
          };
        }
        observe = vi.fn();
        disconnect = disconnect;
      },
    );
    stubSizes();
    openResults();
    fireEvent.change(await screen.findByLabelText("Página y tamaño"), { target: { value: "2" } });

    const places = () =>
      screen
        .getAllByRole("button", { name: /^\d+: / })
        .map(({ style }) => `${style.left} ${style.top}`);
    const wide = places();
    expect(new Set(wide).size).toBe(2);
    act(() => {
      resize(160);
    });
    expect(new Set(places()).size).toBe(2);
    expect(places()).not.toEqual(wide);

    cleanup();
    expect(disconnect).toHaveBeenCalled();
  });

  it("dice que afecta a toda la página y conserva el seguimiento guardado", async () => {
    const [node] = makeFinding().nodes;
    const finding = makeFinding({ nodes: node ? [{ ...node, selector: "html" }] : [] });
    const api = stubResults([finding], {
      status: 200,
      body: { items: [CAPTURE] },
    }).getMockImplementation();
    const review = { status: "reviewed", note: null, updatedAt: "2026-11-12T10:05:00.000Z" };
    vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) =>
      init?.method === "PATCH"
        ? Promise.resolve(Response.json({ findingId: finding.id, ...review }))
        : api?.(input, init),
    );
    openResults();

    const button = await screen.findByRole("button", { name: /Una imagen no tiene descripción/ });
    expect(detailOf(button).getByText("Afecta a toda la página.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("¿En qué punto estás?"), {
      target: { value: "reviewed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar mi seguimiento" }));
    expect(await screen.findByText("Tu seguimiento está guardado.")).toBeTruthy();

    // Cerrar y volver a abrir desmonta el formulario: el estado sale de lo guardado.
    fireEvent.click(button);
    expect(screen.queryByLabelText("¿En qué punto estás?")).toBeNull();
    fireEvent.click(button);
    expect(screen.getByLabelText<HTMLSelectElement>("¿En qué punto estás?").value).toBe("reviewed");
  });
});

function detailOf(button: HTMLElement) {
  const detail = document.getElementById(button.getAttribute("aria-controls") ?? "");
  if (detail === null) throw new Error("El botón no apunta a ningún detalle");
  return within(detail);
}

describe("Histórico", () => {
  it("pasa de página y, en los extremos, el botón conserva el foco y no hace nada", async () => {
    const mock = stubFetch(() => ({
      status: 200,
      body: { items: [makeAnalysis({ status: "completed" })], total: 25, limit: 20, offset: 0 },
    }));
    window.location.hash = "#/historial";
    render(<App />);

    expect(await screen.findByText("Página 1 de 2")).toBeTruthy();
    const next = screen.getByRole("button", { name: "Siguiente" });
    next.focus();
    fireEvent.click(next);
    expect(await screen.findByText("Página 2 de 2")).toBeTruthy();
    expect(next.getAttribute("aria-disabled")).toBe("true");
    expect(document.activeElement).toBe(next);

    const requests = mock.mock.calls.length;
    fireEvent.click(next);
    expect(screen.getByText("Página 2 de 2")).toBeTruthy();
    expect(mock.mock.calls).toHaveLength(requests);

    fireEvent.click(screen.getByRole("button", { name: "Anterior" }));
    expect(await screen.findByText("Página 1 de 2")).toBeTruthy();
  });

  it("lista los análisis con su estado y permite repetir uno", async () => {
    const mock = stubFetch((url, init) => {
      if (url.startsWith("/api/analyses?") && (init?.method ?? "GET") === "GET") {
        return {
          status: 200,
          body: {
            items: [makeAnalysis({ status: "failed", errorCode: "dns_error" })],
            total: 1,
            limit: 20,
            offset: 0,
          },
        };
      }
      return { status: 202, body: makeAnalysis({ id: "11111111-1111-4111-8111-111111111111" }) };
    });

    window.location.hash = "#/historial";
    render(<App />);

    expect(await screen.findByRole("link", { name: "https://ejemplo.com/" })).toBeTruthy();
    expect(screen.getByText(/No completada/)).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Repetir revisión de https://ejemplo.com/" }),
    );
    await waitFor(() => {
      expect(window.location.hash).toBe("#/analisis/11111111-1111-4111-8111-111111111111");
    });
    const posts = mock.mock.calls.filter((call) => call[1]?.method === "POST");
    expect(posts).toHaveLength(1);
  });

  it("ofrece comparar con la anterior de la misma dirección, no con otras", async () => {
    const older = "11111111-1111-4111-8111-111111111111";
    const other = "22222222-2222-4222-8222-222222222222";
    const items = [
      makeAnalysis({ status: "completed" }),
      makeAnalysis({
        id: other,
        status: "completed",
        url: "https://otra.com/",
        normalizedUrl: "https://otra.com/",
      }),
      makeAnalysis({ id: older, status: "completed" }),
    ];
    stubFetch(() => ({ status: 200, body: { items, total: 3, limit: 20, offset: 0 } }));
    window.location.hash = "#/historial";
    render(<App />);

    const links = await screen.findAllByRole("link", { name: /Comparar .*anterior/ });
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      `#/comparar/${older}/${ANALYSIS_ID}`,
    ]);
  });

  it("muestra un estado vacío cuando no hay análisis", async () => {
    stubFetch(() => ({ status: 200, body: { items: [], total: 0, limit: 20, offset: 0 } }));
    window.location.hash = "#/historial";
    render(<App />);
    expect(await screen.findByText("Todavía no has revisado ninguna página.")).toBeTruthy();
  });
});

describe("Navegación", () => {
  it("muestra una página de no encontrada para rutas desconocidas", () => {
    window.location.hash = "#/no-existe";
    render(<App />);
    expect(
      screen.getByRole("heading", { level: 1, name: "No encontramos esta página" }),
    ).toBeTruthy();
  });

  it("reacciona al cambio de hash sin recargar", async () => {
    stubFetch(() => ({ status: 200, body: { items: [], total: 0, limit: 20, offset: 0 } }));
    render(<App />);
    window.location.hash = "#/historial";
    expect(await screen.findByRole("heading", { level: 1, name: "Revisiones" })).toBeTruthy();
  });
});

describe("Inicio: recorrido de sitio", () => {
  it("envía maxPages solo cuando el recorrido de sitio está activado", async () => {
    const mock = stubFetch(() => ({ status: 202, body: makeAnalysis({ id: ANALYSIS_ID }) }));
    render(<App />);

    fireEvent.change(screen.getByLabelText("Dirección de tu web"), {
      target: { value: "https://ejemplo.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Revisar" }));
    await waitFor(() => {
      expect(mock).toHaveBeenCalledTimes(1);
    });
    expect(JSON.parse(requestBody(mock.mock.calls[0])) as object).not.toHaveProperty("maxPages");
  });

  it("con el recorrido activo envía el número de páginas acotado entre 1 y 10", async () => {
    const mock = stubFetch(() => ({ status: 202, body: makeAnalysis({ id: ANALYSIS_ID }) }));
    render(<App />);

    fireEvent.click(screen.getByLabelText("Revisar también otras páginas"));
    const pages = screen.getByLabelText<HTMLInputElement>(/Número máximo de páginas/);
    fireEvent.change(pages, { target: { value: "99" } });
    expect(pages.value).toBe("10");
    fireEvent.change(pages, { target: { value: "0" } });
    expect(pages.value).toBe("1");

    fireEvent.change(pages, { target: { value: "4" } });
    fireEvent.change(screen.getByLabelText("Dirección de tu web"), {
      target: { value: "https://ejemplo.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Revisar" }));
    await waitFor(() => {
      expect(mock).toHaveBeenCalledTimes(1);
    });
    expect(JSON.parse(requestBody(mock.mock.calls[0]))).toMatchObject({ maxPages: 4 });
  });

  it("lanza el recorrido del demo de sitio con target demo-site", async () => {
    const mock = stubFetch(() => ({ status: 202, body: makeAnalysis({ source: "demo" }) }));
    render(<App />);
    fireEvent.click(screen.getByLabelText("Revisar también otras páginas"));
    fireEvent.click(screen.getByRole("button", { name: "Ver un ejemplo" }));
    await waitFor(() => {
      expect(mock).toHaveBeenCalledTimes(1);
    });
    expect(JSON.parse(requestBody(mock.mock.calls[0]))).toMatchObject({ target: "demo-site" });
  });
});
