import { useEffect, useState } from "react";
import type { Analysis } from "@pink-bridge/shared";
import { createAnalysis, listAnalyses } from "../api/client.js";
import { CompareForm } from "../components/CompareForm.js";
import { analysisHref, compareHref, navigateTo, routeHref } from "../router.js";
import { messageOf } from "../errors.js";
import { useTexts } from "../i18n/index.js";
import { formatDate, formatDuration } from "../labels.js";

import { useViewHeading } from "../viewHeading.js";
import { DEMO } from "../demo.js";
import { PUBLIC } from "../public.js";
const PAGE_SIZE = 20;

export function HistoryView() {
  const t = useTexts();
  const [offset, setOffset] = useState(0);
  const [items, setItems] = useState<Analysis[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<unknown>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const headingRef = useViewHeading(t.history.title);

  useEffect(() => {
    const controller = new AbortController();
    listAnalyses(PAGE_SIZE, offset, controller.signal)
      .then((page) => {
        setItems(page.items);
        setTotal(page.total);
        setError(null);
      })
      .catch((caught: unknown) => {
        if (!controller.signal.aborted) {
          setError(caught);
        }
      });
    return () => {
      controller.abort();
    };
  }, [offset]);

  async function repeat(analysis: Analysis): Promise<void> {
    if (busyId !== null) {
      return;
    }
    setBusyId(analysis.id);
    setError(null);
    try {
      const request =
        analysis.source === "demo"
          ? { target: "demo" as const, submissionToken: crypto.randomUUID() }
          : { url: analysis.url, submissionToken: crypto.randomUUID() };
      const result = await createAnalysis(request);
      navigateTo(analysisHref(result.analysis.id));
    } catch (caught) {
      setError(caught);
    } finally {
      setBusyId(null);
    }
  }

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;

  return (
    <section aria-labelledby="titulo-historial" className="card stack">
      <h1 id="titulo-historial" tabIndex={-1} ref={headingRef}>
        {t.history.title}
      </h1>
      <p className="lead">{PUBLIC ? t.history.publicLead : t.history.lead}</p>
      <p className="hint">{t.history.hint}</p>

      {error !== null && (
        <p role="alert" className="notice notice-error">
          {messageOf(error, t)}
        </p>
      )}

      {items === null && error === null && (
        <>
          <p role="status">{t.history.loading}</p>
          <ul className="history-list" aria-hidden="true">
            {[0, 1, 2].map((row) => (
              <li key={row} className="skeleton-row" />
            ))}
          </ul>
        </>
      )}

      {items?.length === 0 && (
        <div className="empty">
          <p>{t.history.empty}</p>
          <p>
            <a href={routeHref("home")}>{t.history.first}</a>
          </p>
        </div>
      )}

      {items !== null && <CompareForm items={items} />}

      {items !== null && items.length > 0 && (
        <ul className="history-list">
          {items.map((analysis, index) => {
            // La lista va de la más reciente a la más antigua.
            const previous =
              analysis.status === "completed"
                ? items
                    .slice(index + 1)
                    .find(
                      (other) =>
                        other.status === "completed" &&
                        other.normalizedUrl === analysis.normalizedUrl,
                    )
                : undefined;
            return (
              <li key={analysis.id} className="history-item">
                <div>
                  <p>
                    <a href={analysisHref(analysis.id)}>{analysis.url}</a>
                  </p>
                  <p className="hint">
                    {formatDate(analysis.createdAt, t.locale)} · {t.statuses[analysis.status]} ·{" "}
                    {formatDuration(analysis.durationMs, t.locale)}
                    {analysis.summary !== null && (
                      <> · {t.history.automatic(analysis.summary.automaticFindings)}</>
                    )}
                  </p>
                </div>
                <div className="history-actions">
                  {previous !== undefined && (
                    <a
                      className="secondary-link"
                      href={compareHref(previous.id, analysis.id)}
                      aria-label={t.history.comparePreviousOf(
                        analysis.url,
                        formatDate(analysis.createdAt, t.locale),
                      )}
                    >
                      {t.history.comparePrevious}
                    </a>
                  )}
                  {!DEMO && (
                    <button
                      type="button"
                      className="secondary"
                      aria-disabled={busyId !== null}
                      aria-label={t.history.repeatOf(analysis.url)}
                      onClick={() => {
                        void repeat(analysis);
                      }}
                    >
                      {t.history.repeat}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {items !== null && total > PAGE_SIZE && (
        <nav aria-label={t.history.pages} className="pagination">
          <button
            type="button"
            className="secondary"
            aria-disabled={offset === 0}
            onClick={() => {
              setOffset(Math.max(0, offset - PAGE_SIZE));
            }}
          >
            {t.history.previous}
          </button>
          <span role="status">{t.history.position(currentPage, pageCount)}</span>
          <button
            type="button"
            className="secondary"
            aria-disabled={offset + PAGE_SIZE >= total}
            onClick={() => {
              if (offset + PAGE_SIZE < total) {
                setOffset(offset + PAGE_SIZE);
              }
            }}
          >
            {t.history.next}
          </button>
        </nav>
      )}
    </section>
  );
}
