import { useId, useState, type SyntheticEvent } from "react";
import type { Finding, ReviewState, ReviewStatus } from "@pink-bridge/shared";
import { saveReview } from "../api/client.js";
import { messageOf } from "../errors.js";
import { useTexts } from "../i18n/index.js";
import { formatDate } from "../labels.js";

import { DEMO } from "../demo.js";
const STATUSES: readonly ReviewStatus[] = ["pending", "reviewed", "accepted", "fixed"];

/**
 * Seguimiento humano del problema, el mismo para todos sus sitios. Se guarda aparte de la revisión automática: cambiar el
 * estado nunca altera los resultados.
 */
export function ReviewEditor({
  findings,
  review,
  onSaved,
}: {
  readonly findings: readonly Finding[];
  readonly review: ReviewState | undefined;
  readonly onSaved: (review: ReviewState) => void;
}) {
  const t = useTexts();
  const statusId = useId();
  const noteId = useId();
  const [status, setStatus] = useState<ReviewStatus>(review?.status ?? "pending");
  const [note, setNote] = useState(review?.note ?? "");
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function onSubmit(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (saving) {
      return;
    }
    setSaving(true);
    setError(null);
    setJustSaved(false);
    try {
      const trimmed = note.trim();
      await Promise.all(
        findings.map(async (finding) => {
          onSaved(
            await saveReview(finding.id, { status, ...(trimmed === "" ? {} : { note: trimmed }) }),
          );
        }),
      );
      setJustSaved(true);
    } catch (caught) {
      setError(caught);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(event) => void onSubmit(event)}
      className="review-editor stack"
      aria-labelledby={`${statusId}-title`}
    >
      <h4 id={`${statusId}-title`}>{t.review.title}</h4>
      <p className="hint">{t.review.hint}</p>
      <div className="field">
        <label htmlFor={statusId}>{t.review.status}</label>
        <select
          id={statusId}
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as ReviewStatus);
          }}
          disabled={saving}
        >
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {t.review.options[value]}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor={noteId}>{t.review.note}</label>
        <textarea
          id={noteId}
          maxLength={500}
          rows={3}
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
          }}
          disabled={saving}
        />
      </div>
      {status === "fixed" && <p className="notice">{t.review.fixedNotice}</p>}
      <div className="actions">
        <button type="submit" aria-disabled={saving} disabled={DEMO}>
          {saving ? t.review.saving : t.review.save}
        </button>
        {review && (
          <span className="hint">
            {t.review.lastSaved} {formatDate(review.updatedAt, t.locale)}
          </span>
        )}
      </div>
      {justSaved && (
        <p role="status" className="hint">
          {t.review.saved}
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
