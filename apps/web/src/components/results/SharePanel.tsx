import { useEffect, useRef, useState } from "react";
import { apiHref } from "../../demo.js";
import { useLanguage, useTexts } from "../../i18n/index.js";
import { DownloadLink } from "./DownloadLink.js";

/** Botón «Compartir informe»: despliega la descarga y, si hay capturas, la opción de incluirlas. */
export function SharePanel({
  analysisId,
  hasCaptures,
}: {
  readonly analysisId: string;
  readonly hasCaptures: boolean;
}) {
  const language = useLanguage();
  const t = useTexts();
  const [open, setOpen] = useState(false);
  const [withCaptures, setWithCaptures] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Escape cierra solo este panel: el aviso no sube hasta la página, que cerraría también el problema.
  useEffect(() => {
    const root = rootRef.current;
    if (!open || root === null) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    root.addEventListener("keydown", onKeyDown);
    return () => {
      root.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const images = hasCaptures && withCaptures ? "&images=1" : "";

  return (
    <div className="share" ref={rootRef}>
      <button
        type="button"
        ref={buttonRef}
        aria-expanded={open}
        aria-controls="compartir-opciones"
        onClick={() => {
          setOpen(!open);
        }}
      >
        {t.results.share}
      </button>
      <div id="compartir-opciones" className="share-options" hidden={!open}>
        {hasCaptures && (
          <>
            <label className="share-check">
              <input
                type="checkbox"
                checked={withCaptures}
                aria-describedby="compartir-aviso"
                onChange={(event) => {
                  setWithCaptures(event.target.checked);
                }}
              />
              {t.results.includeCaptures}
            </label>
            <p id="compartir-aviso" className="hint">
              {t.results.capturesWarning}
            </p>
          </>
        )}
        <DownloadLink
          href={apiHref(`/api/analyses/${analysisId}/report?format=html&lang=${language}${images}`)}
          filename={`${t.analysis.reportHtmlFile}-${analysisId}.html`}
        >
          {t.results.downloadReport}
        </DownloadLink>
      </div>
    </div>
  );
}
