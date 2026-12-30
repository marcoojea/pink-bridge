import { useEffect, useState } from "react";
import { screenshotHref } from "../../api/client.js";
import { authorizationHeaders, getToken } from "../../api/token.js";

/**
 * Dirección de una captura. Sin contraseña, el navegador la pide solo. Con ella hay que
 * descargarla con su cabecera, porque una imagen no puede enviarla.
 */
export function useCaptureSrc(
  analysisId: string,
  index: number,
): { readonly src: string | null; readonly failed: boolean; readonly onError: () => void } {
  const href = screenshotHref(analysisId, index);
  const needsToken = getToken() !== null;
  const [loaded, setLoaded] = useState<{ href: string; src: string } | null>(null);
  const [failedHref, setFailedHref] = useState<string | null>(null);

  useEffect(() => {
    if (!needsToken) {
      return;
    }
    const controller = new AbortController();
    let objectUrl: string | null = null;
    async function load(): Promise<void> {
      try {
        const response = await fetch(href, {
          headers: authorizationHeaders(),
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`HTTP ${String(response.status)}`);
        }
        const blob = await response.blob();
        if (!controller.signal.aborted) {
          objectUrl = URL.createObjectURL(blob);
          setLoaded({ href, src: objectUrl });
        }
      } catch {
        if (!controller.signal.aborted) {
          setFailedHref(href);
        }
      }
    }
    void load();
    return () => {
      controller.abort();
      if (objectUrl !== null) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [href, needsToken]);

  return {
    src: needsToken ? (loaded?.href === href ? loaded.src : null) : href,
    failed: failedHref === href,
    onError: () => {
      setFailedHref(href);
    },
  };
}
