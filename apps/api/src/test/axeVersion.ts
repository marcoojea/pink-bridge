import { createRequire } from "node:module";

/** Versión de axe-core instalada: las pruebas no se rompen al actualizarla. */
const fromPlaywright = createRequire(
  createRequire(import.meta.url).resolve("@axe-core/playwright"),
);
export const AXE_VERSION = (fromPlaywright("axe-core/package.json") as { version: string }).version;
