import type { FindingKind, Impact } from "@pink-bridge/shared";
import { useTexts } from "../../i18n/index.js";
import { IMPACT_ORDER, type FindingFilters } from "./groups.js";

const KINDS: readonly FindingKind[] = ["automatic", "needs_review"];

/** Filtros guardados en la dirección; un valor que no existe se ignora. */
export function filtersFromParams(params: URLSearchParams): FindingFilters {
  return {
    kind: KINDS.find((kind) => kind === params.get("tipo")) ?? "",
    impact: IMPACT_ORDER.find((impact) => impact === params.get("gravedad")) ?? "",
    ruleId: params.get("regla") ?? "",
  };
}

export function ProblemFilters({
  filters,
  rules,
  onChange,
}: {
  readonly filters: FindingFilters;
  readonly rules: readonly string[];
  readonly onChange: (filters: FindingFilters) => void;
}) {
  const t = useTexts();
  return (
    <fieldset className="filters">
      <legend>{t.findings.filters}</legend>
      <div className="filter-row">
        <div className="field">
          <label htmlFor="filtro-tipo">{t.findings.kind}</label>
          <select
            id="filtro-tipo"
            value={filters.kind}
            onChange={(event) => {
              onChange({ ...filters, kind: event.target.value as FindingKind | "" });
            }}
          >
            <option value="">{t.findings.allKinds}</option>
            {KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {t.kinds[kind]}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="filtro-gravedad">{t.findings.impact}</label>
          <select
            id="filtro-gravedad"
            value={filters.impact}
            onChange={(event) => {
              onChange({ ...filters, impact: event.target.value as Impact | "" });
            }}
          >
            <option value="">{t.findings.allImpacts}</option>
            {IMPACT_ORDER.map((impact) => (
              <option key={impact} value={impact}>
                {t.impacts[impact]}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="filtro-regla">{t.findings.rule}</label>
          <select
            id="filtro-regla"
            value={filters.ruleId}
            onChange={(event) => {
              onChange({ ...filters, ruleId: event.target.value });
            }}
          >
            <option value="">{t.findings.allRules}</option>
            {rules.map((rule) => (
              <option key={rule} value={rule}>
                {t.ruleTitle(rule)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <dl className="impact-help">
        {IMPACT_ORDER.map((impact) => (
          <div key={impact}>
            <dt>
              <span className={`badge badge-${impact}`}>{t.impacts[impact]}</span>
            </dt>
            <dd className="hint">{t.impactHelp[impact]}</dd>
          </div>
        ))}
      </dl>
    </fieldset>
  );
}
