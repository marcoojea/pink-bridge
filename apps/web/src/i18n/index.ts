import { es, type Texts } from "./es.js";

export type { Texts } from "./es.js";

/** Textos de la interfaz en el idioma activo. */
export function useTexts(): Texts {
  return es;
}
