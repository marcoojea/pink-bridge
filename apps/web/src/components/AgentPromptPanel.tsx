import { useState } from "react";
import { getAgentPromptText } from "../api/client.js";
import { messageOf } from "../errors.js";
import { useLanguage, useTexts, type Texts } from "../i18n/index.js";

type ManualReason = keyof Pick<Texts["prompt"], "noClipboard" | "copyFailed">;

type CopyState =
  | { readonly kind: "idle" }
  | { readonly kind: "busy" }
  | { readonly kind: "done" }
  | { readonly kind: "error"; readonly cause: unknown }
  // Sin portapapeles: el texto queda visible y seleccionable para copiarlo a mano.
  | { readonly kind: "manual"; readonly text: string; readonly reason: ManualReason };

/** Copia el prompt para agentes y muestra los comandos para ejecutarlo en la terminal. */
export function AgentPromptPanel({ analysisId }: { readonly analysisId: string }) {
  const language = useLanguage();
  const t = useTexts();
  const [copy, setCopy] = useState<CopyState>({ kind: "idle" });
  const fileName = `pink-bridge-${analysisId}-${t.prompt.fileSuffix}.md`;

  async function copyPrompt(): Promise<void> {
    setCopy({ kind: "busy" });
    let text: string;
    try {
      text = await getAgentPromptText(analysisId, language);
    } catch (caught) {
      setCopy({ kind: "error", cause: caught });
      return;
    }
    const clipboard = navigator.clipboard as Clipboard | undefined;
    if (clipboard === undefined) {
      setCopy({ kind: "manual", text, reason: "noClipboard" });
      return;
    }
    try {
      await clipboard.writeText(text);
      setCopy({ kind: "done" });
    } catch {
      setCopy({ kind: "manual", text, reason: "copyFailed" });
    }
  }

  return (
    <div className="agent-panel">
      <div className="secondary-actions">
        <button
          type="button"
          className="secondary"
          aria-disabled={copy.kind === "busy"}
          onClick={() => {
            if (copy.kind !== "busy") {
              void copyPrompt();
            }
          }}
        >
          {t.prompt.copy}
        </button>
      </div>
      {copy.kind === "done" && (
        <p role="status" className="notice">
          {t.prompt.copied}
        </p>
      )}
      {copy.kind === "manual" && (
        <div className="notice">
          <p>
            {t.prompt[copy.reason]} {t.prompt.copyByHand}
          </p>
          <textarea
            className="prompt-text"
            readOnly
            rows={8}
            aria-label={t.prompt.textLabel}
            value={copy.text}
            onFocus={(event) => {
              event.currentTarget.select();
            }}
          />
        </div>
      )}
      {copy.kind === "error" && (
        <p role="alert" className="notice notice-error">
          {messageOf(copy.cause, t)} {t.prompt.downloadHint}
        </p>
      )}
      <details>
        <summary>{t.prompt.terminalTitle}</summary>
        <p className="hint">
          {t.prompt.terminalBefore} <code>{fileName}</code>. {t.prompt.terminalMiddle}{" "}
          <code>{t.prompt.file}</code> {t.prompt.terminalAfter}
        </p>
        <pre>
          <code>{`claude "$(cat ${t.prompt.file})"`}</code>
        </pre>
        <pre>
          <code>{`codex "$(cat ${t.prompt.file})"`}</code>
        </pre>
        <p className="hint">{t.prompt.warning}</p>
      </details>
    </div>
  );
}
