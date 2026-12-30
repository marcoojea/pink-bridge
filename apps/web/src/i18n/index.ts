import { useSyncExternalStore } from "react";
import { languageSchema, type Language } from "@pink-bridge/shared";
import { en } from "./en.js";
import { es, type Texts } from "./es.js";

export type { Texts } from "./es.js";

const TEXTS: Readonly<Record<Language, Texts>> = { es, en };
const STORAGE_KEY = "pink-bridge:idioma";
/** Quien navega en otra lengua de España entiende antes el español que el inglés. */
const SPANISH_READERS = /^(es|ca|gl|eu)\b/i;

function storedLanguage(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Orden: el enlace (?lang=en), lo que la persona eligió antes y el idioma de su navegador. */
export function detectLanguage(): Language {
  const linked = new URLSearchParams(window.location.search).get("lang");
  for (const candidate of [linked, storedLanguage()]) {
    const parsed = languageSchema.safeParse(candidate);
    if (parsed.success) {
      return parsed.data;
    }
  }
  return SPANISH_READERS.test(window.navigator.language) ? "es" : "en";
}

let current: Language = detectLanguage();
const listeners = new Set<() => void>();

/** Mantiene `lang` al día: sin él, un lector de pantalla leería el inglés con voz española. */
function applyToDocument(language: Language): void {
  document.documentElement.lang = language;
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute("content", TEXTS[language].app.description);
}
applyToDocument(current);

export function getLanguage(): Language {
  return current;
}

/** Cambia el idioma sin recargar: lo que la persona tenía escrito se conserva. */
export function setLanguage(language: Language): void {
  current = language;
  try {
    window.localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Sin almacenamiento, el idioma elegido dura hasta recargar.
  }
  const url = new URL(window.location.href);
  if (url.searchParams.has("lang")) {
    // El enlace manda al cargar: si no se actualiza, al recargar volvería el idioma anterior.
    url.searchParams.set("lang", language);
    window.history.replaceState(window.history.state, "", url);
  }
  applyToDocument(language);
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useLanguage(): Language {
  return useSyncExternalStore(subscribe, getLanguage);
}

/** Textos de la interfaz en el idioma activo. */
export function useTexts(): Texts {
  return TEXTS[useLanguage()];
}
