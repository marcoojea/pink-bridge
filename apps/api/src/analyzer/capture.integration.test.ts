import { chromium, type Browser, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { capturePage, type CaptureResult } from "./capture.js";
import type { RawAxeResults } from "./normalize.js";

const VIEWPORT = { width: 1280, height: 800 };
const RED = [255, 0, 0];
const GREEN = [0, 160, 0];
const BLUE = [0, 0, 255];

let browser: Browser;

beforeAll(async () => {
  browser = await chromium.launch();
}, 60_000);

afterAll(async () => {
  await browser.close();
});

/** Resultados de axe con un único problema en el elemento indicado. */
function resultsFor(selector: string): RawAxeResults {
  return {
    testEngine: { name: "axe-core", version: "0" },
    violations: [{ id: "regla", nodes: [{ target: [selector], html: "" }] }],
    incomplete: [],
  } as unknown as RawAxeResults;
}

async function shoot(
  body: string,
  selector = "#ninguno",
  prepare?: (page: Page) => Promise<void>,
): Promise<CaptureResult> {
  const page = await browser.newPage({ viewport: VIEWPORT });
  try {
    await prepare?.(page);
    await page.setContent(
      `<!doctype html><html lang="es"><head><title>Inventada</title><style>body{margin:0}main{height:3000px;background:rgb(0,160,0)}</style></head><body>${body}</body></html>`,
      { waitUntil: "domcontentloaded" },
    );
    const result = await capturePage(page, resultsFor(selector), 10_000);
    if (result === null) {
      throw new Error("No se pudo hacer la captura");
    }
    return result;
  } finally {
    await page.close();
  }
}

/** Colores de la captura en los puntos pedidos, leídos con el propio navegador. */
async function colors(result: CaptureResult, points: [number, number][]): Promise<number[][]> {
  const page = await browser.newPage();
  try {
    return await page.evaluate<number[][]>(`(async () => {
      const image = new Image();
      image.src = "data:image/jpeg;base64,${result.capture.data.toString("base64")}";
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0);
      return ${JSON.stringify(points)}.map(([x, y]) => [...context.getImageData(x, y, 1, 1).data].slice(0, 3));
    })()`);
  } finally {
    await page.close();
  }
}

function expectColor(actual: number[] | undefined, expected: number[]): void {
  expected.forEach((channel, index) => {
    expect(Math.abs((actual?.[index] ?? -999) - channel)).toBeLessThan(25);
  });
}

describe("capturePage con elementos que flotan sobre la página", () => {
  it("quita el aviso de cookies y el fondo oscuro que tapan el contenido", async () => {
    const result = await shoot(`<main></main>
      <div style="position:fixed;inset:0;background:rgb(255,0,0);z-index:9"></div>
      <div style="position:fixed;left:200px;right:200px;top:200px;height:300px;background:rgb(255,0,0);z-index:10">Cookies</div>`);
    const [corner, center] = await colors(result, [
      [20, 700],
      [640, 350],
    ]);
    expectColor(corner, GREEN);
    expectColor(center, GREEN);
  }, 60_000);

  it("quita las barras pegadas abajo, también las escondidas bajo la ventana o en shadow DOM", async () => {
    const result = await shoot(`<main></main>
      <div style="position:fixed;left:0;right:0;bottom:0;height:100px;background:rgb(255,0,0)">Cookies</div>
      <div style="position:fixed;left:0;right:0;top:820px;height:100px;background:rgb(255,0,0)">Chat</div>
      <section id="raiz"></section>
      <script>
        document.getElementById("raiz").attachShadow({ mode: "open" }).innerHTML =
          '<div style="position:fixed;left:0;right:0;bottom:200px;height:100px;background:rgb(255,0,0)">Aviso</div>';
      </script>`);
    for (const color of await colors(result, [
      [640, 750],
      [640, 870],
      [640, 550],
    ])) {
      expectColor(color, GREEN);
    }
  }, 60_000);

  it("quita el aviso de cookies pegado arriba, pero no una cabecera con menú que las nombre", async () => {
    const notice = await shoot(`<main></main>
      <div style="position:fixed;inset:0 0 auto;height:117px;background:rgb(255,0,0)">Usamos Cookies <button>Aceptar</button></div>`);
    expectColor((await colors(notice, [[640, 100]]))[0], GREEN);

    const header = await shoot(`<main></main>
      <div style="position:fixed;inset:0 0 auto;height:117px;background:rgb(255,0,0)"><nav>Galletas y cookies</nav></div>`);
    expectColor((await colors(header, [[640, 100]]))[0], RED);
  }, 60_000);

  it("conserva la cabecera fija de arriba, los fondos fijos y una aplicación de pantalla completa", async () => {
    const header = await shoot(
      `<div style="position:fixed;inset:0 0 auto;height:80px;background:rgb(255,0,0)">Menú</div><main></main>`,
    );
    const [top, below] = await colors(header, [
      [640, 40],
      [640, 400],
    ]);
    expectColor(top, RED);
    expectColor(below, GREEN);

    const background = await shoot(
      `<div style="position:fixed;inset:0;z-index:-1;background:rgb(0,0,255)"></div><main style="background:none"></main>`,
    );
    expectColor((await colors(background, [[640, 400]]))[0], BLUE);

    const app = await shoot(
      `<div style="position:fixed;inset:0;overflow:auto"><main></main></div>`,
    );
    expectColor((await colors(app, [[640, 400]]))[0], GREEN);
  }, 60_000);
});

describe("capturePage con contenido que llega o se mueve al bajar", () => {
  it("mide el elemento donde queda al acabar su animación de entrada", async () => {
    const result = await shoot(
      `<style>
        #aparece{position:absolute;left:100px;top:1500px;width:200px;height:60px;background:rgb(255,0,0);transform:translateY(80px);transition:transform 2s}
        #aparece.visto{transform:none}
      </style>
      <main><div id="aparece"></div></main>
      <script>
        const element = document.getElementById("aparece");
        new IntersectionObserver(([entry]) => {
          if (entry.isIntersecting) element.classList.add("visto");
        }).observe(element);
      </script>`,
      "#aparece",
    );
    expect(result.raw.violations[0]?.nodes[0]?.box).toEqual({
      x: 100,
      y: 1500,
      width: 200,
      height: 60,
    });
    expectColor((await colors(result, [[200, 1510]]))[0], RED);
  }, 60_000);

  it("espera a las imágenes de carga diferida", async () => {
    const result = await shoot(
      `<main><img src="https://imagen.invalid/foto.svg" loading="lazy" width="400" height="200" style="position:absolute;top:2600px;left:0" alt=""></main>`,
      "#ninguno",
      async (page) => {
        await page.route("https://imagen.invalid/**", async (route) => {
          await new Promise((resolve) => setTimeout(resolve, 900));
          await route.fulfill({
            contentType: "image/svg+xml",
            body: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="rgb(255,0,0)"/></svg>',
          });
        });
      },
    );
    expectColor((await colors(result, [[200, 2700]]))[0], RED);
  }, 60_000);

  it("no se queda esperando a un marco incrustado que aún no ha cargado", async () => {
    const result = await shoot(
      `<main style="height:20000px"><iframe loading="lazy" src="https://marco.invalid/" title="Incrustado" style="position:absolute;top:19000px"></iframe></main>`,
    );
    expectColor((await colors(result, [[200, 2700]]))[0], GREEN);
  }, 60_000);
});
