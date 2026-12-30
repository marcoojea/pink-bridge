import { useEffect, useRef, useState } from "react";
import type { Analysis } from "@pink-bridge/shared";
import { getAnalysis } from "../api/client.js";
import { downloadWithToken, getToken } from "../api/token.js";
import { AgentPromptPanel } from "../components/AgentPromptPanel.js";
import { FindingsPanel } from "../components/FindingsPanel.js";
import { Glossary } from "../components/Glossary.js";
import { SummaryCards } from "../components/SummaryCards.js";
import { messageOf } from "../errors.js";
import { useLanguage, useTexts, type Texts } from "../i18n/index.js";
import { formatDate, formatDuration, STAGE_ORDER } from "../labels.js";

import { useDocumentTitle, useViewHeading } from "../viewHeading.js";
import { apiHref } from "../demo.js";
const POLL_MS = 1000;
const POLL_MAX_MS = 5000;

function isActive(analysis: Analysis): boolean {
  return analysis.status === "queued" || analysis.status === "running";
}

/** Título de la pestaña según el momento de la revisión. */
function viewTitle(analysis: Analysis | null, loadError: unknown, t: Texts): string {
  if (loadError !== null) {
    return t.analysis.openErrorTitle;
  }
  if (analysis === null) {
    return t.analysis.openingTitle;
  }
  const state = isActive(analysis)
    ? t.analysis.progressTitle
    : analysis.status === "failed"
      ? t.analysis.failedTitle
      : t.analysis.resultsTitle;
  return `${state}: ${analysis.url}`;
}

export function AnalysisView({ id }: { readonly id: string }) {
  const language = useLanguage();
  const t = useTexts();
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useDocumentTitle(viewTitle(analysis, loadError, t));

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Espera creciente mientras la revisión está en curso: 1 s, 2 s, 4 s y, después, 5 s.
    let delay = POLL_MS;

    const tick = async (): Promise<void> => {
      try {
        const next = await getAnalysis(id, controller.signal);
        setAnalysis(next);
        setLoadError(null);
        if (isActive(next)) {
          timer = setTimeout(() => {
            void tick();
          }, delay);
          delay = Math.min(delay * 2, POLL_MAX_MS);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(error);
        }
      }
    };

    void tick();
    return () => {
      controller.abort();
      if (timer !== undefined) {
        clearTimeout(timer);
      }
    };
  }, [id]);

  const terminal = analysis !== null && !isActive(analysis) ? analysis.id : null;
  useEffect(() => {
    if (terminal !== null) {
      headingRef.current?.focus();
    }
  }, [terminal]);

  if (loadError !== null) {
    return (
      <section className="card">
        <h1 tabIndex={-1} ref={headingRef}>
          {t.analysis.openErrorTitle}
        </h1>
        <p role="alert" className="notice notice-error">
          {messageOf(loadError, t)}
        </p>
        <p>
          <a href="#/">{t.common.backHome}</a>
        </p>
      </section>
    );
  }

  if (analysis === null) {
    return (
      <section className="card">
        <h1 tabIndex={-1}>{t.analysis.openingTitle}</h1>
        <p role="status">{t.analysis.openingText}</p>
      </section>
    );
  }

  if (isActive(analysis)) {
    return <Progress analysis={analysis} />;
  }

  if (analysis.status === "failed") {
    return (
      <section aria-labelledby="titulo-fallo" className="card">
        <h1 id="titulo-fallo" tabIndex={-1} ref={headingRef}>
          {t.analysis.failedTitle}
        </h1>
        <Meta analysis={analysis} />
        <p role="alert" className="notice notice-error">
          {analysis.errorMessage === null
            ? t.analysis.failedUnknown
            : t.common.apiError(analysis.errorCode ?? "", analysis.errorMessage)}
        </p>
        <p className="hint">{t.analysis.failedHint}</p>
        {analysis.errorCode !== null && (
          <p className="hint">
            {t.analysis.errorCode} <code>{analysis.errorCode}</code>
          </p>
        )}
        <p>
          <a href="#/">{t.analysis.checkAnother}</a>
        </p>
      </section>
    );
  }

  return (
    <section aria-labelledby="titulo-resultados" className="stack-lg">
      <div className="card">
        <h1 id="titulo-resultados" tabIndex={-1} ref={headingRef}>
          {t.analysis.resultsTitle}
        </h1>
        <p className="lead">{t.analysis.summarySentence(analysis.summary)}</p>
        <Meta analysis={analysis} />
        <p className="notice">{t.analysis.disclaimer}</p>
      </div>

      <section aria-labelledby="titulo-pasos" className="card">
        <h2 id="titulo-pasos">{t.analysis.nextTitle}</h2>
        <ol className="steps">
          {t.analysis.nextSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="titulo-guardar" className="card">
        <h2 id="titulo-guardar">{t.analysis.saveTitle}</h2>
        <ul className="download-list">
          <li>
            <DownloadLink
              href={apiHref(`/api/analyses/${analysis.id}/report?format=html&lang=${language}`)}
              filename={`${t.analysis.reportHtmlFile}-${analysis.id}.html`}
            >
              {t.analysis.reportHtml}
            </DownloadLink>
            <span className="hint">{t.analysis.reportHtmlHint}</span>
          </li>
          <li>
            <DownloadLink
              href={apiHref(`/api/analyses/${analysis.id}/report?format=json&lang=${language}`)}
              filename={`${t.analysis.reportJsonFile}-${analysis.id}.json`}
            >
              {t.analysis.reportJson}
            </DownloadLink>
            <span className="hint">{t.analysis.reportJsonHint}</span>
          </li>
          <li>
            <DownloadLink
              href={apiHref(`/api/analyses/${analysis.id}/agent-prompts?lang=${language}`)}
              filename={`${t.analysis.promptsFile}-${analysis.id}.md`}
            >
              {t.analysis.prompts}
            </DownloadLink>
            <span className="hint">{t.analysis.promptsHint}</span>
          </li>
        </ul>
        <AgentPromptPanel analysisId={analysis.id} />
      </section>

      {analysis.summary !== null && <SummaryCards summary={analysis.summary} />}
      <FindingsPanel analysisId={analysis.id} />
      <Glossary />
    </section>
  );
}

/** Enlace de descarga. Con token guardado descarga con la cabecera de autorización; sin él, es un enlace normal. */
function DownloadLink({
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

function Meta({ analysis }: { readonly analysis: Analysis }) {
  const t = useTexts();
  return (
    <dl className="meta">
      <div>
        <dt>{t.analysis.metaUrl}</dt>
        <dd>{analysis.url}</dd>
      </div>
      <div>
        <dt>{t.analysis.metaStatus}</dt>
        <dd>{t.statuses[analysis.status]}</dd>
      </div>
      <div>
        <dt>{t.analysis.metaDate}</dt>
        <dd>{formatDate(analysis.createdAt, t.locale)}</dd>
      </div>
      <div>
        <dt>{t.analysis.metaDuration}</dt>
        <dd>{formatDuration(analysis.durationMs, t.locale)}</dd>
      </div>
      {analysis.axeVersion !== null && (
        <div>
          <dt>{t.analysis.metaEngine}</dt>
          <dd>axe-core {analysis.axeVersion}</dd>
        </div>
      )}
    </dl>
  );
}

function Progress({ analysis }: { readonly analysis: Analysis }) {
  const t = useTexts();
  const headingRef = useViewHeading(`${t.analysis.progressTitle}: ${analysis.url}`);
  const current = analysis.stage;
  const currentIndex = current === null ? -1 : STAGE_ORDER.indexOf(current);
  const label = current === null ? t.analysis.queued : t.stages[current];

  const stateTexts = {
    done: t.analysis.stageDone,
    current: t.analysis.stageCurrent,
    pending: t.analysis.stagePending,
  };

  return (
    <section aria-labelledby="titulo-progreso" className="card">
      <h1 id="titulo-progreso" tabIndex={-1} ref={headingRef}>
        {t.analysis.progressTitle}
      </h1>
      <p className="lead">{t.analysis.progressLead}</p>
      <p>
        <span className="sr-only">{t.common.page}</span>
        <code>{analysis.url}</code>
      </p>
      <p role="status" aria-live="polite" className="progress-label">
        {label}
      </p>
      <ol className="stages">
        {STAGE_ORDER.map((stage, index) => {
          const state =
            index < currentIndex ? "done" : index === currentIndex ? "current" : "pending";
          return (
            <li
              key={stage}
              aria-current={index === currentIndex ? "step" : undefined}
              data-state={state}
            >
              <span>{t.stages[stage]}</span>
              <span className="sr-only"> ({stateTexts[state]})</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
