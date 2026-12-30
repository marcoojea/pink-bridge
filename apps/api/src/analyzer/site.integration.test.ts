import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, it } from "vitest";
import { runSite } from "./site.js";

/** Sitio inventado: 127.0.0.1 redirige a localhost, como un dominio sin www que lleva al que sí lo tiene. */
let server: Server;
let port: number;

const page = (title: string, body: string): string =>
  `<!doctype html><html lang="es"><head><title>${title}</title></head><body><main><h1>${title}</h1>${body}</main></body></html>`;

const PAGES: Readonly<Record<string, string>> = {
  "/": page(
    "Portada",
    '<a href="/">Inicio</a> <a href="/antigua">Uno</a> <a href="/nueva">Dos</a>',
  ),
  "/nueva": page("Nueva", '<a href="/">Inicio</a>'),
};

beforeAll(async () => {
  server = createServer((request, response) => {
    const path = request.url ?? "/";
    const canonical = `localhost:${String(port)}`;
    if (request.headers.host !== canonical) {
      response.writeHead(301, { location: `http://${canonical}${path}` }).end();
      return;
    }
    if (path === "/antigua") {
      response.writeHead(301, { location: "/nueva" }).end();
      return;
    }
    const body = PAGES[path];
    response.writeHead(body === undefined ? 404 : 200, { "content-type": "text/html" });
    response.end(body ?? "");
  });
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  port = (server.address() as AddressInfo).port;
});

afterAll(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

it("revisa una sola vez la página a la que llevan varias direcciones", async () => {
  const result = await runSite({
    startUrl: `http://127.0.0.1:${String(port)}/`,
    maxPages: 5,
    viewports: ["desktop"],
    allowedPorts: [port],
    testOnlyTrustedHosts: ["127.0.0.1", "localhost"],
    resolve: () => Promise.resolve(["127.0.0.1"]),
    probe: false,
  });

  const reviewed = result.pages.map((entry) => (entry.ok ? entry.run.finalUrl : entry.code));
  const site = `http://localhost:${String(port)}`;
  expect(reviewed).toEqual([`${site}/`, `${site}/nueva`]);
  expect(result.pagesVisited).toBe(2);
}, 90_000);
