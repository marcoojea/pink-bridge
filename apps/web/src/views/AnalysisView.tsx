import { useEffect, useRef, useState } from "react";
import type { Analysis } from "@pink-bridge/shared";
import { getAnalysis } from "../api/client.js";
import { AnalysisMeta } from "../components/results/AnalysisMeta.js";
import { ResultsView } from "../components/results/ResultsView.js";
import { messageOf } from "../errors.js";
import { useTexts, type Texts } from "../i18n/index.js";
import { STAGE_ORDER } from "../labels.js";

import { useDocumentTitle, useViewHeading } from "../viewHeading.js";
import { PUBLIC } from "../public.js";
const POLL_MS = 1000;
const POLL_MAX_MS = 5000;
const WAIT_PAUSE_MS = 100;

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
    // El servicio público avisa él mismo cuando hay cambios: se le vuelve a preguntar enseguida.
    let wait = false;

    const tick = async (): Promise<void> => {
      try {
        const next = await getAnalysis(id, controller.signal, wait);
        setAnalysis(next);
        setLoadError(null);
        if (isActive(next)) {
          timer = setTimeout(
            () => {
              void tick();
            },
            PUBLIC ? WAIT_PAUSE_MS : delay,
          );
          wait = PUBLIC;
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
        <AnalysisMeta analysis={analysis} />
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

  return <ResultsView analysis={analysis} />;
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
