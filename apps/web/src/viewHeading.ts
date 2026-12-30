import { useEffect, useRef, type RefObject } from "react";

/** Verdadero desde la primera navegación dentro de la aplicación. */
let navigated = false;

window.addEventListener("hashchange", () => {
  navigated = true;
});

/** Título de la pestaña: distingue las vistas en el historial, las pestañas y el lector de pantalla. */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} · Pink Bridge`;
  }, [title]);
}

/**
 * Encabezado de una vista. Al llegar navegando recibe el foco, porque el navegador no avisa del cambio
 * de página en una aplicación de una sola página. En la primera carga no lo toca: quien usa teclado
 * empieza por el enlace de salto.
 */
export function useViewHeading(title: string): RefObject<HTMLHeadingElement | null> {
  const ref = useRef<HTMLHeadingElement>(null);
  useDocumentTitle(title);
  useEffect(() => {
    if (navigated) {
      ref.current?.focus();
    }
  }, []);
  return ref;
}
