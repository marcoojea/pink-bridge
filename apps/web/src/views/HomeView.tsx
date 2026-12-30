import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import type { CreateAnalysisRequest } from "@pink-bridge/shared";
import { createAnalysis } from "../api/client.js";
import { messageOf } from "../errors.js";
import { useTexts, type Texts } from "../i18n/index.js";
import { Glossary } from "../components/Glossary.js";
import { analysisHref, navigateTo, routeHref } from "../router.js";

import { useViewHeading } from "../viewHeading.js";
import { DEMO } from "../demo.js";
export type UrlProblem = keyof Texts["home"]["urlErrors"];

/** Problema de la dirección que se puede detectar sin llamar a la API. */
export function localUrlError(value: string): UrlProblem | null {
  const trimmed = value.trim();
  if (trimmed === "") {
    return "empty";
  }
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return "invalid";
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return "protocol";
  }
  return null;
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
  const [url, setUrl] = useState(readDraft);
  const [fieldError, setFieldError] = useState<UrlProblem | null>(null);
  const [serverError, setServerError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);
  const [site, setSite] = useState(false);
  const [maxPages, setMaxPages] = useState(5);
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
    void launch({
      url: url.trim(),
      submissionToken: tokenRef.current,
      ...(site ? { maxPages } : {}),
    });
  }

  function onDemo(): void {
    if (submitting) {
      return;
    }
    void launch({ target: "demo", submissionToken: tokenRef.current });
  }

  function onDemoSite(): void {
    if (submitting) {
      return;
    }
    void launch({ target: "demo-site", maxPages, submissionToken: tokenRef.current });
  }

  return (
    <section aria-labelledby="titulo-inicio" className="card">
      <h1 id="titulo-inicio" tabIndex={-1} ref={headingRef}>
        {t.home.title}
      </h1>
      <p className="lead">{t.home.lead}</p>

      <ol className="steps">
        {t.home.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      <form onSubmit={onSubmit} noValidate className="stack">
        <div className="field">
          <label htmlFor="url-input">{t.home.urlLabel}</label>
          <p id="url-hint" className="hint">
            {t.home.urlHint}
          </p>
          <input
            id="url-input"
            ref={inputRef}
            type="url"
            inputMode="url"
            autoComplete="url"
            value={url}
            onChange={(event) => {
              setUrl(event.target.value);
            }}
            aria-invalid={fieldError !== null}
            aria-describedby={fieldError !== null ? "url-error url-hint" : "url-hint"}
            disabled={submitting || DEMO}
          />
          {fieldError !== null && (
            <p id="url-error" className="field-error">
              {t.home.urlErrors[fieldError]}
            </p>
          )}
        </div>

        <fieldset className="scope">
          <legend>{t.home.scope}</legend>
          <div className="option">
            <input
              id="alcance-pagina"
              type="radio"
              name="alcance"
              checked={!site}
              onChange={() => {
                setSite(false);
              }}
              disabled={submitting}
            />
            <label htmlFor="alcance-pagina">
              <strong>{t.home.onePage}</strong>
              <span className="hint">{t.home.onePageHint}</span>
            </label>
          </div>
          <div className="option">
            <input
              id="alcance-sitio"
              type="radio"
              name="alcance"
              checked={site}
              onChange={() => {
                setSite(true);
              }}
              disabled={submitting}
            />
            <label htmlFor="alcance-sitio">
              <strong>{t.home.site}</strong>
              <span className="hint">{t.home.siteHint}</span>
            </label>
          </div>
          {site && (
            <label className="check">
              {t.home.maxPages}
              <input
                type="number"
                min={1}
                max={10}
                value={maxPages}
                onChange={(event) => {
                  setMaxPages(Math.min(10, Math.max(1, Number(event.target.value) || 1)));
                }}
                disabled={submitting}
              />
            </label>
          )}
          <p className="hint">{t.home.formsHint}</p>
        </fieldset>

        <div className="actions">
          <button type="submit" aria-disabled={submitting} disabled={DEMO}>
            {submitting ? t.home.submitting : site ? t.home.submitSite : t.home.submitPage}
          </button>
        </div>
      </form>

      {serverError !== null && (
        <p role="alert" className="notice notice-error">
          {messageOf(serverError, t)}
        </p>
      )}

      <section aria-labelledby="titulo-ejemplo" className="example">
        <h2 id="titulo-ejemplo">{t.home.exampleTitle}</h2>
        <p className="hint">{t.home.exampleHint}</p>
        <div className="secondary-actions">
          <button
            type="button"
            className="secondary"
            onClick={onDemo}
            aria-disabled={submitting}
            disabled={DEMO}
          >
            {t.home.examplePage}
          </button>
          <button
            type="button"
            className="secondary"
            onClick={onDemoSite}
            aria-disabled={submitting}
            disabled={DEMO}
          >
            {t.home.exampleSite}
          </button>
        </div>
      </section>

      <p>
        <a href={routeHref("history")}>{t.home.seeHistory}</a>
      </p>

      <Glossary />
    </section>
  );
}
