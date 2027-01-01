import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runSite } from "./site.js";

// La portada exige la cookie de sesión y no enlaza a /oculta: solo la nombra el mapa del sitio.
const asked: string[] = [];
let server: Server;
let origin = "";

beforeAll(async () => {
  server = createServer((request, response) => {
    const path = request.url ?? "/";
    asked.push(path);
    const signedIn = request.headers.cookie?.includes("sesion=prueba") === true;
    if (path === "/sitemap.xml") {
      response.setHeader("content-type", "application/xml");
      response.end(
        `<urlset><url><loc>${origin}/oculta</loc></url><url><loc>${origin}/logout</loc></url><url><loc>https://example.com/fuera</loc></url></urlset>`,
      );
      return;
    }
    response.statusCode = signedIn ? 200 : 401;
    response.setHeader("content-type", "text/html; charset=utf-8");
    response.end(
      '<!doctype html><html lang="es"><title>Página</title><main><h1>Página</h1><a href="/logout">Salir</a></main></html>',
    );
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  origin = `http://127.0.0.1:${String(port)}`;
});

afterAll(() => {
  server.close();
});

describe("mapa del sitio y zonas con acceso (integración con Chromium)", () => {
  it("usa la sesión, llega a lo no enlazado y no pulsa «salir»", async () => {
    const site = await runSite({
      startUrl: `${origin}/`,
      maxPages: 5,
      viewports: ["desktop"],
      allowedPorts: [(server.address() as AddressInfo).port],
      testOnlyTrustedHosts: ["127.0.0.1"],
      storageState: {
        cookies: [
          {
            name: "sesion",
            value: "prueba",
            domain: "127.0.0.1",
            path: "/",
            expires: -1,
            httpOnly: true,
            secure: false,
            sameSite: "Lax",
          },
        ],
        origins: [],
      },
    });
    expect(site.pages.map((page) => [new URL(page.url).pathname, page.ok])).toEqual([
      ["/", true],
      ["/oculta", true],
    ]);
    expect(asked).not.toContain("/logout");
  }, 90_000);
});
