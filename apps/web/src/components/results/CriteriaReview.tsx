import { useId, useState, type SyntheticEvent } from "react";
import {
  countCriteria,
  criterionNeedsNote,
  CRITERION_NOTE_MAX,
  CRITERION_STATUSES,
  criterionResults,
  screenReaderResults,
  problemTitle,
  type CriterionResult,
  type CriterionReview,
  type CriterionStatus,
  type Finding,
  type ProblemGroup,
} from "@pink-bridge/shared";
import { saveCriterion } from "../../api/client.js";
import { DEMO } from "../../demo.js";
import { messageOf } from "../../errors.js";
import { useLanguage, useTexts } from "../../i18n/index.js";
import { formatDate } from "../../labels.js";

const PRINCIPLES = ["1", "2", "3", "4"] as const;
const summaryId = (criterion: string): string => `criterio-${criterion}`;

/** Lleva hasta un criterio, abriendo también el grupo que lo contiene. */
function openCriterion(criterion: string): void {
  const summary = document.getElementById(summaryId(criterion));
  for (
    let details = summary?.closest("details");
    details;
    details = details.parentElement?.closest("details")
  ) {
    details.open = true;
  }
  summary?.focus();
}

/** Revisión guiada: una persona decide, uno a uno, si se cumplen los criterios de WCAG 2.2 A y AA. */
export function CriteriaReview({
  analysisId,
  findings,
  groups,
  initialReviews,
  onOpenProblem,
}: {
  readonly analysisId: string;
  readonly findings: readonly Finding[];
  readonly groups: readonly ProblemGroup[];
  readonly initialReviews: readonly CriterionReview[];
  readonly onOpenProblem: (group: ProblemGroup, openerId: string) => void;
}) {
  const t = useTexts();
  const [reviews, setReviews] = useState(initialReviews);
  const results = criterionResults(findings, reviews);
  const counts = countCriteria(results);
  const heard = screenReaderResults(reviews);
  const unheard = heard.filter(({ status }) => status === "not_checked").length;

  function save(review: CriterionReview): void {
    setReviews((current) => [
      ...current.filter(({ criterion }) => criterion !== review.criterion),
      review,
    ]);
  }

  /** El siguiente sin comprobar después del indicado; al llegar al final, vuelve a empezar. */
  function openNext(after?: string): void {
    const start = results.findIndex(({ criterion }) => criterion.id === after) + 1;
    const next = [...results.slice(start), ...results.slice(0, start)].find(
      ({ status, criterion }) => status === "not_checked" && criterion.id !== after,
    );
    if (next) {
      openCriterion(next.criterion.id);
    }
  }

  return (
    <section aria-labelledby="titulo-criterios" className="criteria">
      <h2 id="titulo-criterios">{t.criteria.title}</h2>
      <p>{t.criteria.lead}</p>
      <ul className="criteria-counts">
        {CRITERION_STATUSES.map((status) => (
          <li key={status} className="criterion-status" data-status={status}>
            {t.criteria.statuses[status]}: {counts[status]}
          </li>
        ))}
      </ul>
      {counts.not_checked > 0 ? (
        <div className="actions">
          <button
            type="button"
            onClick={() => {
              openNext();
            }}
          >
            {t.criteria.start}
          </button>
        </div>
      ) : (
        <p>{t.criteria.complete}</p>
      )}
      {PRINCIPLES.map((principle) => {
        const items = results.filter(({ criterion }) => criterion.id.startsWith(`${principle}.`));
        const left = items.filter(({ status }) => status === "not_checked").length;
        return (
          <details key={principle} className="more">
            <summary>
              {t.criteria.principles[principle]}{" "}
              <span className="hint">{t.criteria.left(left, items.length)}</span>
            </summary>
            <ul className="criteria-list">
              {items.map((result) => (
                <CriterionItem
                  key={result.criterion.id}
                  analysisId={analysisId}
                  result={result}
                  groups={groups}
                  onOpenProblem={onOpenProblem}
                  onSaved={save}
                  onNext={
                    results.some(
                      ({ status, criterion }) =>
                        status === "not_checked" && criterion.id !== result.criterion.id,
                    )
                      ? () => {
                          openNext(result.criterion.id);
                        }
                      : undefined
                  }
                />
              ))}
            </ul>
          </details>
        );
      })}
      <h3>{t.criteria.screenReader}</h3>
      <p>{t.criteria.screenReaderLead}</p>
      <details className="more">
        <summary>
          {t.criteria.screenReaderSummary}{" "}
          <span className="hint">{t.criteria.left(unheard, heard.length)}</span>
        </summary>
        <ul className="criteria-list">
          {heard.map((result) => (
            <CriterionItem
              key={result.criterion.id}
              analysisId={analysisId}
              result={{ ...result, source: null, failures: [], doubts: [] }}
              groups={groups}
              onOpenProblem={onOpenProblem}
              onSaved={save}
              onNext={undefined}
            />
          ))}
        </ul>
      </details>
    </section>
  );
}

interface ItemProps {
  readonly analysisId: string;
  /** Un criterio de WCAG o una prueba con lector de pantalla, que no tiene nivel. */
  readonly result: Omit<CriterionResult, "criterion"> & {
    readonly criterion: Pick<CriterionResult["criterion"], "id" | "text"> & {
      readonly level?: CriterionResult["criterion"]["level"];
    };
  };
  readonly groups: readonly ProblemGroup[];
  readonly onOpenProblem: (group: ProblemGroup, openerId: string) => void;
  readonly onSaved: (review: CriterionReview) => void;
  readonly onNext: (() => void) | undefined;
}

function CriterionItem(props: ItemProps) {
  const t = useTexts();
  const language = useLanguage();
  const { criterion, status, source } = props.result;
  // Una vez abierto se queda montado: al plegarlo no se pierde lo que esté a medio escribir.
  const [opened, setOpened] = useState(false);

  return (
    <li>
      <details
        className="criterion"
        onToggle={(event) => {
          if (event.currentTarget.open) {
            setOpened(true);
          }
        }}
      >
        <summary id={summaryId(criterion.id)}>
          <span>
            {criterion.level === undefined ? (
              criterion.text[language].name
            ) : (
              <>
                {criterion.id} {criterion.text[language].name}{" "}
                <span className="hint">{t.criteria.level(criterion.level)}</span>
              </>
            )}
          </span>{" "}
          <span className="criterion-status" data-status={status}>
            {t.criteria.statuses[status]}
            {source === "automatic" && ` · ${t.criteria.automatic}`}
          </span>
        </summary>
        {opened && <CriterionForm {...props} />}
      </details>
    </li>
  );
}

function CriterionForm({ analysisId, result, groups, onOpenProblem, onSaved, onNext }: ItemProps) {
  const t = useTexts();
  const language = useLanguage();
  const id = useId();
  const { criterion, review, failures } = result;
  const [status, setStatus] = useState<CriterionStatus>(result.status);
  const [note, setNote] = useState(review?.note ?? "");
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [missingNote, setMissingNote] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const needsNote = criterionNeedsNote(status, failures.length);

  async function onSubmit(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (saving) {
      return;
    }
    const trimmed = note.trim();
    setError(null);
    setJustSaved(false);
    setMissingNote(needsNote && trimmed === "");
    if (needsNote && trimmed === "") {
      document.getElementById(`${id}-note`)?.focus();
      return;
    }
    setSaving(true);
    try {
      onSaved(
        await saveCriterion(analysisId, criterion.id, {
          status,
          ...(trimmed === "" ? {} : { note: trimmed }),
        }),
      );
      setJustSaved(true);
    } catch (caught) {
      setError(caught);
    } finally {
      setSaving(false);
    }
  }

  function evidence(kind: Finding["kind"], title: string) {
    const related = groups.filter(
      (group) =>
        group.kind === kind &&
        group.findings.some((finding) => finding.wcagReferences.includes(criterion.id)),
    );
    return (
      related.length > 0 && (
        <div>
          <p>{title}</p>
          <ul>
            {related.map((group) => {
              const openerId = `${id}-${String(group.number)}`;
              return (
                <li key={group.key}>
                  <button
                    type="button"
                    id={openerId}
                    className="link-button"
                    onClick={() => {
                      onOpenProblem(group, openerId);
                    }}
                  >
                    {group.number}. {problemTitle(group.ruleId, language)}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void onSubmit(event)}
      className="stack criterion-form"
      aria-labelledby={summaryId(criterion.id)}
    >
      <p>{criterion.text[language].check}</p>
      {evidence("automatic", t.criteria.failures)}
      {evidence("needs_review", t.criteria.doubts)}
      <div className="field">
        <label htmlFor={`${id}-status`}>{t.criteria.result}</label>
        <select
          id={`${id}-status`}
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as CriterionStatus);
            setMissingNote(false);
          }}
          disabled={saving}
        >
          {CRITERION_STATUSES.map((value) => (
            <option key={value} value={value}>
              {t.criteria.statuses[value]}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor={`${id}-note`}>
          {needsNote ? t.criteria.noteRequired : t.criteria.note}
        </label>
        <textarea
          id={`${id}-note`}
          maxLength={CRITERION_NOTE_MAX}
          rows={3}
          value={note}
          required={needsNote}
          aria-invalid={missingNote}
          aria-describedby={`${id}-help`}
          onChange={(event) => {
            setNote(event.target.value);
            setMissingNote(false);
          }}
          disabled={saving}
        />
        <p id={`${id}-help`} className="hint">
          {needsNote
            ? failures.length > 0
              ? t.criteria.explainDiscard
              : t.criteria.explainFailure
            : t.criteria.noteHint}
        </p>
      </div>
      {missingNote && (
        <p role="alert" className="notice notice-error">
          {t.criteria.missingNote}
        </p>
      )}
      <div className="actions">
        <button type="submit" aria-disabled={saving} disabled={DEMO}>
          {saving ? t.review.saving : t.criteria.save}
        </button>
        {onNext && (
          <button type="button" className="link-button" onClick={onNext}>
            {t.criteria.next}
          </button>
        )}
        {review && (
          <span className="hint">
            {t.review.lastSaved} {formatDate(review.updatedAt, t.locale)}
          </span>
        )}
      </div>
      {justSaved && (
        <p role="status" className="hint">
          {t.criteria.saved}
        </p>
      )}
      {error !== null && (
        <p role="alert" className="notice notice-error">
          {messageOf(error, t)}
        </p>
      )}
    </form>
  );
}
