import type { Analysis } from "@pink-bridge/shared";
import { useTexts } from "../../i18n/index.js";
import { formatDate, formatDuration } from "../../labels.js";

/** Ficha de la revisión: dirección, estado, fecha, duración y motor. */
export function AnalysisMeta({ analysis }: { readonly analysis: Analysis }) {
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
