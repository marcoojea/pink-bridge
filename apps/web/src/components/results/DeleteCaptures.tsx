import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { deleteScreenshots } from "../../api/client.js";
import { messageOf } from "../../errors.js";
import { useTexts } from "../../i18n/index.js";

type Step = "idle" | "confirming" | "deleting" | "deleted";

/** Borra las capturas guardadas. No se pueden recuperar, así que pide confirmación. */
export function DeleteCaptures({
  analysisId,
  onDeleted,
}: {
  readonly analysisId: string;
  readonly onDeleted: () => void;
}) {
  const t = useTexts();
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState<unknown>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef<HTMLParagraphElement>(null);

  const confirm = async (): Promise<void> => {
    setStep("deleting");
    setError(null);
    try {
      await deleteScreenshots(analysisId);
      flushSync(() => {
        setStep("deleted");
      });
      doneRef.current?.focus();
      onDeleted();
    } catch (failure) {
      setError(failure);
      setStep("confirming");
    }
  };

  if (step === "deleted") {
    return (
      <p ref={doneRef} tabIndex={-1} role="status">
        {t.results.deleted}
      </p>
    );
  }

  return (
    <div className="stack">
      <p id="borrar-ayuda" className="hint">
        {t.results.deleteHint}
      </p>
      {step === "idle" ? (
        <button
          type="button"
          ref={startRef}
          className="secondary"
          aria-describedby="borrar-ayuda"
          onClick={() => {
            flushSync(() => {
              setStep("confirming");
            });
            cancelRef.current?.focus();
          }}
        >
          {t.results.deleteCaptures}
        </button>
      ) : (
        <div className="secondary-actions">
          <button
            type="button"
            aria-describedby="borrar-ayuda"
            disabled={step === "deleting"}
            onClick={() => {
              void confirm();
            }}
          >
            {step === "deleting" ? t.results.deleting : t.results.deleteConfirm}
          </button>
          <button
            type="button"
            ref={cancelRef}
            className="secondary"
            disabled={step === "deleting"}
            onClick={() => {
              flushSync(() => {
                setStep("idle");
                setError(null);
              });
              startRef.current?.focus();
            }}
          >
            {t.results.deleteCancel}
          </button>
        </div>
      )}
      {error !== null && (
        <p role="alert" className="notice notice-error">
          {messageOf(error, t)}
        </p>
      )}
    </div>
  );
}
