import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import type { CreateAnalysisRequest } from "@pink-bridge/shared";
import { createAnalysis, listAnalyses } from "../api/client.js";
import { messageOf } from "../errors.js";
import { useTexts, type Texts } from "../i18n/index.js";
import { HomeIllustration } from "../components/HomeIllustration.js";
import {
  addressHref,
  analysisHref,
  hashParams,
  navigateTo,
  routeHref,
  setHashParams,
  SHARED_ADDRESS,
} from "../router.js";

import { useViewHeading } from "../viewHeading.js";
import { DEMO, SERVICE_URL } from "../demo.js";
import { MAX_PAGES, PUBLIC } from "../public.js";

const REPOSITORY_URL = "https://github.com/marcoojea/pink-bridge";
export type UrlProblem = keyof Texts["home"]["urlErrors"];

/** Quien escribe «miweb.com» no tiene por qué saber que falta https://. */
export function completeAddress(value: string): string {
  const trimmed = value.trim();
  return trimmed === "" || /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

/** Problema de la dirección que se puede detectar sin llamar a la API. */
export function localUrlError(value: string): UrlProblem | null {
  const trimmed = value.trim();
  if (trimmed === "") {
    return "empty";
  }
  const address = completeAddress(trimmed);
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return "invalid";
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return "protocol";
  }
  // Una palabra suelta o un correo no son una dirección, aunque con https:// delante lo parezcan.
  const completed = address !== trimmed;
  return completed && (!url.hostname.includes(".") || url.username !== "") ? "invalid" : null;
}

const DRAFT_KEY = "pink-bridge:borrador-url";

/** Recupera la dirección escrita antes de una recarga. Sin almacenamiento, empieza vacía. */
function readDraft(): string {
  try {
    return window.sessionStorage.getItem(DRAFT_KEY) ?? "";
  } catch {
    return "";
  }
}

function writeDraft(value: string): void {
  try {
    if (value === "") {
      window.sessionStorage.removeItem(DRAFT_KEY);
    } else {
      window.sessionStorage.setItem(DRAFT_KEY, value);
    }
  } catch {
    // Sin almacenamiento disponible el borrador simplemente no se guarda.
  }
}

export function HomeView() {
  const t = useTexts();
  const headingRef = useViewHeading(t.home.title);
  const [shared] = useState(() => (PUBLIC ? hashParams().get(SHARED_ADDRESS) : null));
  const [url, setUrl] = useState(() => shared ?? readDraft());
  const [fieldError, setFieldError] = useState<UrlProblem | null>(() =>
    shared === null ? null : localUrlError(shared),
  );
  const [serverError, setServerError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);
  const [site, setSite] = useState(false);
  const [maxPages, setMaxPages] = useState(PUBLIC ? MAX_PAGES : 5);
  const [screenshots, setScreenshots] = useState(true);
  const tokenRef = useRef<string>(crypto.randomUUID());
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    writeDraft(url);
  }, [url]);

  async function launch(request: CreateAnalysisRequest): Promise<void> {
    setSubmitting(true);
    setServerError(null);
    try {
      const result = await createAnalysis(request);
      tokenRef.current = crypto.randomUUID();
      writeDraft("");
      navigateTo(analysisHref(result.analysis.id));
    } catch (error) {
      setServerError(error);
    } finally {
      setSubmitting(false);
    }
  }

  // Quien rellenó el campo en la demo llega aquí con la dirección puesta: se revisa sin pedirla otra vez.
  useEffect(() => {
    if (shared === null) {
      return;
    }
    // Fuera de la barra del navegador, para que recargar no lance otra revisión.
    setHashParams(new URLSearchParams());
    if (localUrlError(shared) === null) {
      void launch({ url: completeAddress(shared), submissionToken: tokenRef.current });
    }
  }, [shared]);

  function onSubmit(event: SyntheticEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (submitting) {
      return;
    }
    const problem = localUrlError(url);
    setFieldError(problem);
    if (problem !== null) {
      inputRef.current?.focus();
      return;
    }
    if (DEMO) {
      window.location.assign(`${SERVICE_URL}/${addressHref(completeAddress(url))}`);
      return;
    }
    void launch({
      url: completeAddress(url),
      submissionToken: tokenRef.current,
      ...(site ? { maxPages } : {}),
      ...(screenshots ? {} : { screenshots: false }),
    });
  }

  /** En la demo publicada no se puede analizar: se abre la revisión más reciente ya guardada. */
  async function openSavedExample(): Promise<void> {
    setSubmitting(true);
    setServerError(null);
    try {
      const example = (await listAnalyses(1)).items[0];
      if (example === undefined) {
        navigateTo(routeHref("history"));
        return;
      }
      navigateTo(analysisHref(example.id));
    } catch (error) {
      setServerError(error);
    } finally {
      setSubmitting(false);
    }
  }

  function onExample(): void {
    if (submitting) {
      return;
    }
    if (DEMO) {
      void openSavedExample();
      return;
    }
    void launch({
      ...(site ? { target: "demo-site", maxPages } : { target: "demo" }),
      submissionToken: tokenRef.current,
      ...(screenshots ? {} : { screenshots: false }),
    });
  }

  return (
    <>
      <section className="home-hero" aria-labelledby="titulo-inicio">
        <h1 id="titulo-inicio" tabIndex={-1} ref={headingRef}>
          {t.home.title}
        </h1>
        <p className="home-lead">{t.home.lead}</p>

        {DEMO && SERVICE_URL === "" ? (
          <div className="home-actions">
            <button
              type="button"
              className="button-pill"
              aria-disabled={submitting}
              onClick={onExample}
            >
              {submitting ? t.home.opening : t.home.example}
            </button>
            <a className="home-link" href={REPOSITORY_URL}>
              {t.home.useIt}
            </a>
          </div>
        ) : (
          <form className="home-form" onSubmit={onSubmit} noValidate>
            <label htmlFor="url-input">{t.home.urlLabel}</label>
            <div className="home-field">
              <input
                id="url-input"
                ref={inputRef}
                type="text"
                inputMode="url"
                autoComplete="url"
                placeholder={t.home.urlPlaceholder}
                value={url}
                aria-invalid={fieldError !== null}
                aria-describedby={fieldError !== null ? "url-error" : undefined}
                disabled={submitting}
                onChange={(event) => {
                  setUrl(event.target.value);
                }}
              />
              <button type="submit" className="button-pill" aria-disabled={submitting}>
                {submitting ? t.home.submitting : t.home.submit}
              </button>
            </div>
            {fieldError !== null && (
              <p id="url-error" className="field-error">
                {t.home.urlErrors[fieldError]}
              </p>
            )}
            <div className="home-options">
              {!DEMO && (
                <>
                  {" "}
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={site}
                      aria-describedby={site ? "site-hint" : undefined}
                      onChange={(event) => {
                        setSite(event.target.checked);
                      }}
                    />
                    {t.home.site}
                  </label>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={!screenshots}
                      aria-describedby="screenshots-hint"
                      onChange={(event) => {
                        setScreenshots(!event.target.checked);
                      }}
                    />
                    {t.home.noScreenshots}
                  </label>
                </>
              )}
              <button type="button" className="link-button" onClick={onExample}>
                {t.home.example}
              </button>
            </div>
            {site && (
              <div className="home-pages">
                <p id="site-hint" className="hint">
                  {t.home.siteHint}
                </p>
                <label htmlFor="max-pages">{t.home.maxPages(MAX_PAGES)}</label>
                <input
                  id="max-pages"
                  type="number"
                  min={1}
                  max={MAX_PAGES}
                  value={maxPages}
                  onChange={(event) => {
                    setMaxPages(Math.min(MAX_PAGES, Math.max(1, Number(event.target.value) || 1)));
                  }}
                />
              </div>
            )}
            <p id="screenshots-hint" className="hint">
              {PUBLIC || DEMO ? t.home.publicHint : t.home.screenshotsHint}
            </p>
          </form>
        )}

        {serverError !== null && (
          <p role="alert" className="notice notice-error">
            {messageOf(serverError, t)}
          </p>
        )}
      </section>

      <HomeIllustration />
    </>
  );
}
