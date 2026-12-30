import type { Language } from "@pink-bridge/shared";
import { PLAIN_EN } from "./plain.en.js";
import { PLAIN_ES, type PlainText } from "./plain.es.js";

/** Texto llano de la regla; sin él se usa la explicación técnica de siempre. */
export function plainText(ruleId: string, language: Language): PlainText | undefined {
  return (language === "en" ? PLAIN_EN : PLAIN_ES)[ruleId];
}
