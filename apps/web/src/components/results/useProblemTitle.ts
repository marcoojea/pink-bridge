import { useLanguage, useTexts } from "../../i18n/index.js";
import { plainText } from "./plain.js";

/** Título llano del problema; si la regla no lo tiene, el nombre de siempre. */
export function useProblemTitle(): (group: { readonly ruleId: string }) => string {
  const t = useTexts();
  const language = useLanguage();
  return ({ ruleId }) => plainText(ruleId, language)?.title ?? t.ruleTitle(ruleId);
}
