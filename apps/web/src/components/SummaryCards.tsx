import type { CSSProperties } from "react";
import type { AnalysisSummary, Impact } from "@pink-bridge/shared";
import { useTexts } from "../i18n/index.js";

const IMPACT_ORDER: readonly Impact[] = ["critical", "serious", "moderate", "minor", "unknown"];

export function SummaryCards({ summary }: { readonly summary: AnalysisSummary }) {
  const t = useTexts();
  const impacts = IMPACT_ORDER.filter((impact) => summary.byImpact[impact] > 0);

  return (
    <section aria-labelledby="titulo-resumen" className="card">
      <h2 id="titulo-resumen">{t.summary.title}</h2>
      <dl className="summary-grid">
        <div style={{ "--i": 0 } as CSSProperties}>
          <dt>{t.summary.automatic}</dt>
          <dd>{summary.automaticFindings}</dd>
        </div>
        <div style={{ "--i": 1 } as CSSProperties}>
          <dt>{t.summary.affected}</dt>
          <dd>{summary.affectedNodes}</dd>
        </div>
        <div style={{ "--i": 2 } as CSSProperties}>
          <dt>{t.summary.review}</dt>
          <dd>{summary.needsReview}</dd>
        </div>
        <div style={{ "--i": 3 } as CSSProperties}>
          <dt>{t.summary.passed}</dt>
          <dd>{summary.passedRules}</dd>
        </div>
      </dl>
      <p className="hint">{t.summary.hint}</p>
      {impacts.length > 0 ? (
        <>
          <h3>{t.summary.bySeverity}</h3>
          <ul className="impact-list">
            {impacts.map((impact) => (
              <li key={impact}>
                <span className={`badge badge-${impact}`}>{t.impacts[impact]}</span>{" "}
                {summary.byImpact[impact]}
                <span className="hint"> · {t.impactHelp[impact]}</span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="hint">{t.summary.none}</p>
      )}
    </section>
  );
}
