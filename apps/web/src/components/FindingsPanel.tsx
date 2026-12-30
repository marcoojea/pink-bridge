import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  findingText,
  type Finding,
  type FindingKind,
  type Impact,
  type ReviewState,
} from "@pink-bridge/shared";
import { getFindings, getReviews } from "../api/client.js";
import { hashParams, setHashParams } from "../router.js";
import { messageOf } from "../errors.js";
import { useLanguage, useTexts } from "../i18n/index.js";
import { ReviewEditor } from "./ReviewEditor.js";

export interface FindingFilters {
  readonly kind: FindingKind | "";
  readonly impact: Impact | "";
  readonly ruleId: string;
  readonly viewport?: "mobile" | "tablet" | "desktop" | "";
}

export const NO_FILTERS: FindingFilters = { kind: "", impact: "", ruleId: "" };

/** Filtros combinables sobre el conjunto de incidencias de un análisis. */
export function filterFindings(findings: readonly Finding[], filters: FindingFilters): Finding[] {
  return findings.filter(
    (finding) =>
      (filters.kind === "" || finding.kind === filters.kind) &&
      (filters.impact === "" || finding.impact === filters.impact) &&
      (filters.ruleId === "" || finding.ruleId === filters.ruleId) &&
      (!filters.viewport || finding.viewport === filters.viewport),
  );
}

const DETAIL_ID = "detalle-incidencia";

const IMPACT_OPTIONS: readonly Impact[] = ["critical", "serious", "moderate", "minor", "unknown"];

/** Lee los filtros de la query del hash; los valores desconocidos se ignoran. */
function filtersFromParams(params: URLSearchParams): FindingFilters {
  const kind = params.get("tipo");
  const impact = params.get("gravedad");
  return {
    kind: kind === "automatic" || kind === "needs_review" ? kind : "",
    impact: IMPACT_OPTIONS.find((option) => option === impact) ?? "",
    ruleId: params.get("regla") ?? "",
  };
}

export function FindingsPanel({ analysisId }: { readonly analysisId: string }) {
  const language = useLanguage();
  const t = useTexts();
  const [findings, setFindings] = useState<Finding[] | null>(null);
  const [reviews, setReviews] = useState<Record<string, ReviewState>>({});
  const [loadError, setLoadError] = useState<unknown>(null);
  const [filters, setFilters] = useState<FindingFilters>(() => filtersFromParams(hashParams()));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const detailRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getFindings(analysisId, {}, controller.signal),
      getReviews(analysisId, controller.signal),
    ])
      .then(([items, reviewList]) => {
        setFindings(items);
        setReviews(Object.fromEntries(reviewList.map((review) => [review.findingId, review])));
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(error);
        }
      });
    return () => {
      controller.abort();
    };
  }, [analysisId]);

  // Los filtros viajan en la dirección: se pueden compartir y sobreviven a una recarga.
  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.kind) {
      params.set("tipo", filters.kind);
    }
    if (filters.impact) {
      params.set("gravedad", filters.impact);
    }
    if (filters.ruleId) {
      params.set("regla", filters.ruleId);
    }
    setHashParams(params);
  }, [filters]);

  const rules = useMemo(
    () => [...new Set((findings ?? []).map((finding) => finding.ruleId))].sort(),
    [findings],
  );
  const visible = useMemo(() => filterFindings(findings ?? [], filters), [findings, filters]);
  const selected = findings?.find((finding) => finding.id === selectedId) ?? null;

  useEffect(() => {
    const detail = detailRef.current;
    if (selected !== null && detail !== null) {
      // El detalle puede ser más alto que la pantalla: se lee desde su título, no desde la mitad.
      detail.focus({ preventScroll: true });
      detail.scrollIntoView({ block: "start" });
    }
  }, [selected]);

  // Escape cierra el detalle y devuelve el foco al botón que lo abrió. En la nota y el desplegable no
  // hace nada: cerrar por error perdería lo escrito.
  useEffect(() => {
    if (selected === null) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      const editing = target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;
      if (event.key === "Escape" && !editing) {
        triggerRef.current?.focus();
        setSelectedId(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [selected]);

  if (loadError !== null) {
    return (
      <section className="card">
        <h2>{t.findings.title}</h2>
        <p role="alert" className="notice notice-error">
          {messageOf(loadError, t)}
        </p>
      </section>
    );
  }

  if (findings === null) {
    return (
      <section className="card">
        <h2>{t.findings.title}</h2>
        <p role="status">{t.findings.loading}</p>
        <ul className="finding-list" aria-hidden="true">
          {[0, 1, 2].map((row) => (
            <li key={row} className="skeleton-row" />
          ))}
        </ul>
      </section>
    );
  }

  const filtersActive = filters.kind !== "" || filters.impact !== "" || filters.ruleId !== "";

  return (
    <section aria-labelledby="titulo-incidencias" className="card stack">
      <h2 id="titulo-incidencias">{t.findings.title}</h2>

      {findings.length === 0 ? (
        <p>{t.findings.none}</p>
      ) : (
        <>
          <p>{t.findings.intro}</p>
          <fieldset className="filters">
            <legend>{t.findings.filters}</legend>
            <div className="filter-row">
              <div className="field">
                <label htmlFor="filtro-tipo">{t.findings.kind}</label>
                <select
                  id="filtro-tipo"
                  value={filters.kind}
                  onChange={(event) => {
                    setFilters({ ...filters, kind: event.target.value as FindingKind | "" });
                  }}
                >
                  <option value="">{t.findings.allKinds}</option>
                  <option value="automatic">{t.kinds.automatic}</option>
                  <option value="needs_review">{t.kinds.needs_review}</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="filtro-gravedad">{t.findings.impact}</label>
                <select
                  id="filtro-gravedad"
                  value={filters.impact}
                  onChange={(event) => {
                    setFilters({ ...filters, impact: event.target.value as Impact | "" });
                  }}
                >
                  <option value="">{t.findings.allImpacts}</option>
                  {IMPACT_OPTIONS.map((impact) => (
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
                    setFilters({ ...filters, ruleId: event.target.value });
                  }}
                >
                  <option value="">{t.findings.allImpacts}</option>
                  {rules.map((rule) => (
                    <option key={rule} value={rule}>
                      {t.ruleTitle(rule)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <dl className="impact-help">
              {IMPACT_OPTIONS.map((impact) => (
                <div key={impact}>
                  <dt>
                    <span className={`badge badge-${impact}`}>{t.impacts[impact]}</span>
                  </dt>
                  <dd className="hint">{t.impactHelp[impact]}</dd>
                </div>
              ))}
            </dl>
          </fieldset>

          <p className="hint" role="status" aria-live="polite">
            {t.findings.showing(visible.length, findings.length)}
          </p>

          {visible.length === 0 ? (
            <div className="empty">
              <p>{t.findings.noMatch}</p>
              {filtersActive && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setFilters(NO_FILTERS);
                  }}
                >
                  {t.findings.clear}
                </button>
              )}
            </div>
          ) : (
            <ul className="finding-list">
              {visible.map((finding) => (
                <li key={finding.id} className="finding-item">
                  <div>
                    <h3>{t.ruleTitle(finding.ruleId)}</h3>
                    <p className="badges">
                      <span className={`badge badge-${finding.impact}`}>
                        {t.impacts[finding.impact]}
                      </span>
                      <span className="badge badge-kind">{t.kinds[finding.kind]}</span>
                    </p>
                    <p>{findingText(finding, language).description}</p>
                    {finding.pageUrl !== undefined && (
                      <p className="hint">
                        {t.findings.where} {finding.pageUrl}
                        {finding.viewport !== undefined && ` (${t.viewports[finding.viewport]})`}
                      </p>
                    )}
                    <p className="hint">{t.findings.affected(finding.affectedNodeCount)}</p>
                  </div>
                  <button
                    type="button"
                    className="secondary"
                    aria-expanded={selectedId === finding.id}
                    aria-controls={selectedId === finding.id ? DETAIL_ID : undefined}
                    ref={selectedId === finding.id ? triggerRef : undefined}
                    aria-label={`${selectedId === finding.id ? t.findings.hide : t.findings.show}: ${t.ruleTitle(finding.ruleId)}`}
                    onClick={() => {
                      setSelectedId(selectedId === finding.id ? null : finding.id);
                    }}
                  >
                    {selectedId === finding.id ? t.findings.hide : t.findings.show}
                  </button>
                  {selectedId === finding.id && (
                    <FindingDetail
                      finding={finding}
                      detailRef={detailRef}
                      review={reviews[finding.id]}
                      onSaved={(saved) => {
                        setReviews((current) => ({ ...current, [saved.findingId]: saved }));
                      }}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

function FindingDetail({
  finding,
  detailRef,
  review,
  onSaved,
}: {
  readonly finding: Finding;
  readonly detailRef: RefObject<HTMLElement | null>;
  readonly review: ReviewState | undefined;
  readonly onSaved: (review: ReviewState) => void;
}) {
  const t = useTexts();
  const text = findingText(finding, useLanguage());
  const isReview = finding.kind === "needs_review";
  const title = t.ruleTitle(finding.ruleId);

  return (
    <section
      id={DETAIL_ID}
      aria-labelledby="titulo-detalle"
      className="detail"
      tabIndex={-1}
      ref={detailRef}
    >
      <h4 id="titulo-detalle">
        {t.findings.detailTitle} {title}
      </h4>
      <p className="badges">
        <span className={`badge badge-${finding.impact}`}>{t.impacts[finding.impact]}</span>
        <span className="badge badge-kind">{t.kinds[finding.kind]}</span>
        <span className="badge badge-pending">
          {t.findings.yourReview} {t.reviewStatuses[review?.status ?? "pending"]}
        </span>
      </p>

      {isReview && <p className="notice">{t.findings.needsReviewHelp}</p>}

      <h5>{t.findings.meaning}</h5>
      <p>{text.description}</p>

      <h5>{t.findings.wcagTitle}</h5>
      {finding.wcagReferences.length > 0 ? (
        <p>{t.findings.wcag(finding.wcagReferences.join(", "))}</p>
      ) : (
        <p>{t.findings.noWcag}</p>
      )}

      <h5>{t.findings.fix}</h5>
      <p>{text.recommendation}</p>

      {finding.helpUrl !== null && (
        <p>
          <a href={finding.helpUrl} target="_blank" rel="noopener noreferrer">
            {t.findings.helpLink}
          </a>
        </p>
      )}

      <h5>{t.findings.location}</h5>
      <p className="hint">{t.findings.locationHint}</p>
      {finding.nodes.length < finding.affectedNodeCount && (
        <p className="hint">
          {t.findings.truncated(finding.nodes.length, finding.affectedNodeCount)}
        </p>
      )}
      <ol className="node-list">
        {finding.nodes.map((node, index) => (
          <li key={node.id}>
            <p>
              {t.findings.element(index + 1)} <code>{node.selector}</code>
            </p>
            {node.evidence.map((item) => (
              <div key={`${node.id}-${item.type}`}>
                {item.type === "html_snippet" ? (
                  <pre>
                    <code>{item.content}</code>
                  </pre>
                ) : (
                  // axe-core solo da este resumen en inglés.
                  <p className="hint" lang="en">
                    {item.content}
                  </p>
                )}
                {item.redacted && <p className="hint">{t.findings.redacted}</p>}
              </div>
            ))}
          </li>
        ))}
      </ol>

      <ReviewEditor key={finding.id} findings={[finding]} review={review} onSaved={onSaved} />

      <p className="hint">{t.findings.footer}</p>
    </section>
  );
}
