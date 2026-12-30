import { useEffect, useState, type ReactNode } from "react";
import type { Analysis } from "@pink-bridge/shared";
import { listAnalyses } from "../../api/client.js";
import { apiHref, DEMO } from "../../demo.js";
import { useLanguage, useTexts } from "../../i18n/index.js";
import { formatDate } from "../../labels.js";
import { compareHref } from "../../router.js";
import { AgentPromptPanel } from "../AgentPromptPanel.js";
import { Glossary } from "../Glossary.js";
import { SummaryCards } from "../SummaryCards.js";
import { AnalysisMeta } from "./AnalysisMeta.js";
import { DeleteCaptures } from "./DeleteCaptures.js";
import { DownloadLink } from "./DownloadLink.js";

/** Lo que no hace falta para entender el resultado; `children` son los filtros. */
export function MoreOptions({
  analysis,
  hasCaptures,
  onCapturesDeleted,
  children,
}: {
  readonly analysis: Analysis;
  readonly hasCaptures: boolean;
  readonly onCapturesDeleted: () => void;
  readonly children?: ReactNode;
}) {
  const language = useLanguage();
  const t = useTexts();
  const previous = usePrevious(analysis);
  // Se mantiene montado tras borrar para que se lea la confirmación.
  const [hadCaptures, setHadCaptures] = useState(hasCaptures);
  if (hasCaptures && !hadCaptures) {
    setHadCaptures(true);
  }

  return (
    <details className="more">
      <summary>{t.results.more}</summary>
      <div className="more-body">
        {previous !== undefined && (
          <p>
            <a
              className="button-link secondary-link"
              href={compareHref(previous.id, analysis.id)}
              aria-label={t.history.comparePreviousOf(
                analysis.url,
                formatDate(analysis.createdAt, t.locale),
              )}
            >
              {t.history.comparePrevious}
            </a>
          </p>
        )}

        {children}

        {analysis.summary !== null && <SummaryCards summary={analysis.summary} />}

        <section aria-labelledby="titulo-guardar">
          <h2 id="titulo-guardar">{t.analysis.saveTitle}</h2>
          <ul className="download-list">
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

        {hadCaptures && !DEMO && (
          <section aria-labelledby="titulo-borrar">
            <h2 id="titulo-borrar">{t.results.deleteCaptures}</h2>
            <DeleteCaptures analysisId={analysis.id} onDeleted={onCapturesDeleted} />
          </section>
        )}

        <section aria-labelledby="titulo-datos">
          <h2 id="titulo-datos">{t.results.dataTitle}</h2>
          <p>{t.analysis.summarySentence(analysis.summary)}</p>
          <AnalysisMeta analysis={analysis} />
        </section>

        <section aria-labelledby="titulo-pasos">
          <h2 id="titulo-pasos">{t.analysis.nextTitle}</h2>
          <ol className="steps">
            {t.analysis.nextSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>

        <Glossary />
      </div>
    </details>
  );
}

/** Revisión completada anterior de la misma dirección; sin ella no se ofrece comparar. */
function usePrevious({ id, normalizedUrl }: Analysis): Analysis | undefined {
  const [previous, setPrevious] = useState<Analysis>();
  useEffect(() => {
    const controller = new AbortController();
    // shortcut: solo busca en las 50 más recientes, como el historial; ampliar si la API filtra por dirección.
    listAnalyses(50, 0, controller.signal)
      .then(({ items }) => {
        const index = items.findIndex((item) => item.id === id);
        setPrevious(
          index === -1
            ? undefined
            : items
                .slice(index + 1)
                .find(
                  (item) => item.status === "completed" && item.normalizedUrl === normalizedUrl,
                ),
        );
      })
      .catch(() => {
        // Comparar es un extra: si el listado falla, los resultados siguen siendo válidos.
      });
    return () => {
      controller.abort();
    };
  }, [id, normalizedUrl]);
  return previous;
}
