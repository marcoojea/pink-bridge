import { useState } from "react";
import { downloadWithToken, getToken } from "../../api/token.js";
import { useTexts } from "../../i18n/index.js";

/** Enlace de descarga. Con token guardado descarga con la cabecera de autorización; sin él, es un enlace normal. */
export function DownloadLink({
  href,
  filename,
  children,
}: {
  readonly href: string;
  readonly filename: string;
  readonly children: string;
}) {
  const t = useTexts();
  const [failed, setFailed] = useState(false);
  return (
    <>
      <a
        className="button-link secondary-link"
        href={href}
        download={filename}
        onClick={(event) => {
          if (getToken() === null) {
            return;
          }
          event.preventDefault();
          setFailed(false);
          downloadWithToken(href, filename).catch(() => {
            setFailed(true);
          });
        }}
      >
        {children}
      </a>
      {failed && (
        <span role="alert" className="hint">
          {t.analysis.downloadFailed}
        </span>
      )}
    </>
  );
}
