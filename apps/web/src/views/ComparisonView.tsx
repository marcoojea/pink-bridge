import { useEffect, useRef, useState } from "react";
import type { ComparisonEntry, ComparisonResult } from "@pink-bridge/shared";
import { compareAnalyses } from "../api/client.js";
import { historyHref } from "../router.js";
import { messageOf } from "../errors.js";
import { useDocumentTitle } from "../viewHeading.js";
import { useTexts } from "../i18n/index.js";

function signed(value: number): string {
  return value > 0 ? `+${String(value)}` : String(value);
}

function EntryList({
  entries,
  empty,
}: {
  readonly entries: readonly ComparisonEntry[];
  readonly empty: string;
}) {
  const t = useTexts();
  if (entries.length === 0) {
    return <p className="hint">{empty}</p>;
  }
  return (
    <ul className="finding-list">
      {entries.map((entry, index) => (
        <li key={`${entry.ruleId}-${String(index)}`} className="finding-item">
          <div>
            <h3>{t.ruleTitle(entry.ruleId)}</h3>
            <p className="badges">
              <span className={`badge badge-${entry.impact}`}>{t.impacts[entry.impact]}</span>
              {entry.matchType !== null && (
                <span className="badge">{t.comparison.matches[entry.matchType]}</span>
              )}
            </p>
            <p className="hint">{t.comparison.affected(entry.affectedNodeCount)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ComparisonView({ from, to }: { readonly from: string; readonly to: string }) {
  const t = useTexts();
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [error, setError] = useState<unknown>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useDocumentTitle(error === null ? t.comparison.title : t.comparison.errorTitle);

  useEffect(() => {
    const controller = new AbortController();
    compareAnalyses(from, to, controller.signal)
      .then((value) => {
        setResult(value);
      })
      .catch((caught: unknown) => {
        if (!controller.signal.aborted) {
          setError(caught);
        }
      });
    return () => {
      controller.abort();
    };
  }, [from, to]);

  useEffect(() => {
    if (result !== null || error !== null) {
      headingRef.current?.focus();
    }
  }, [result, error]);

  if (error !== null) {
    return (
      <section className="card">
        <h1 tabIndex={-1} ref={headingRef}>
          {t.comparison.errorTitle}
        </h1>
        <p role="alert" className="notice notice-error">
          {messageOf(error, t)}
        </p>
        <p>
          <a href={historyHref()}>{t.comparison.backToHistory}</a>
        </p>
      </section>
    );
  }

  if (result === null) {
    return (
      <section className="card">
        <h1 tabIndex={-1}>{t.comparison.loadingTitle}</h1>
        <p role="status">{t.comparison.loading}</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="titulo-comparacion" className="stack-lg">
      <div className="card">
        <h1 id="titulo-comparacion" tabIndex={-1} ref={headingRef}>
          {t.comparison.title}
        </h1>
        <p>
          <span className="sr-only">{t.common.page}</span>
          <code>{result.normalizedUrl}</code>
        </p>
        <p className="notice">{t.comparison.notice}</p>
      </div>

      <section aria-labelledby="titulo-resumen-comparacion" className="card">
        <h2 id="titulo-resumen-comparacion">{t.comparison.summary}</h2>
        <dl className="comparison-summary">
          <div>
            <dt>{t.comparison.newTitle}</dt>
            <dd>{result.newFindings.length}</dd>
          </div>
          <div>
            <dt>{t.comparison.resolvedTitle}</dt>
            <dd>{result.resolvedFindings.length}</dd>
          </div>
          <div>
            <dt>{t.comparison.persistentTitle}</dt>
            <dd>{result.persistentFindings.length}</dd>
          </div>
          <div>
            <dt>{t.comparison.automaticDelta}</dt>
            <dd>{signed(result.summaryDelta.automaticFindings)}</dd>
          </div>
          <div>
            <dt>{t.comparison.affectedDelta}</dt>
            <dd>{signed(result.summaryDelta.affectedNodes)}</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="titulo-nuevas" className="card">
        <h2 id="titulo-nuevas">{t.comparison.newTitle}</h2>
        <p className="hint">{t.comparison.newHint}</p>
        <EntryList entries={result.newFindings} empty={t.comparison.newEmpty} />
      </section>

      <section aria-labelledby="titulo-resueltas" className="card">
        <h2 id="titulo-resueltas">{t.comparison.resolvedTitle}</h2>
        <p className="hint">{t.comparison.resolvedHint}</p>
        <EntryList entries={result.resolvedFindings} empty={t.comparison.resolvedEmpty} />
      </section>

      <section aria-labelledby="titulo-persistentes" className="card">
        <h2 id="titulo-persistentes">{t.comparison.persistentTitle}</h2>
        <p className="hint">{t.comparison.persistentHint}</p>
        <EntryList entries={result.persistentFindings} empty={t.comparison.persistentEmpty} />
      </section>

      <section aria-labelledby="titulo-limitaciones" className="card">
        <h2 id="titulo-limitaciones">{t.comparison.limits}</h2>
        <ul>
          {t.comparison.limitations(result.limitations).map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      </section>
    </section>
  );
}
