/**
 * Servicio público: cualquiera revisa su web desde un enlace, sin cuenta. El servidor no tiene
 * historial común, así que es este navegador quien recuerda qué revisiones ha pedido.
 * Solo se activa al construir con VITE_PUBLIC=1 (imagen `public` de Docker).
 */
export const PUBLIC = import.meta.env.VITE_PUBLIC === "1";

/** Páginas por revisión que admite el servicio (`PUBLIC_DEFAULTS.maxPages` en la API). */
export const MAX_PAGES = PUBLIC ? 3 : 50;

const KEY = "pink-bridge:mis-revisiones";
/** Lo que admite la API en una sola consulta. */
const MAX_KNOWN = 50;
const UUID = /^[0-9a-f-]{36}$/i;

/** Revisiones pedidas desde este navegador, de la más reciente a la más antigua. */
export function knownReviews(): string[] {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved)
      ? saved.filter((id): id is string => typeof id === "string" && UUID.test(id))
      : [];
  } catch {
    return [];
  }
}

export function rememberReview(id: string): void {
  const ids = [id, ...knownReviews().filter((known) => known !== id)].slice(0, MAX_KNOWN);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // Sin almacenamiento la revisión se abre igual; solo no aparecerá en la lista.
  }
}
