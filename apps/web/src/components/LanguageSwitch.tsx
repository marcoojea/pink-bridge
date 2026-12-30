import type { Language } from "@pink-bridge/shared";
import { setLanguage, useLanguage } from "../i18n/index.js";

/** El otro idioma se nombra en ese idioma, y con su `lang`, para quien no entiende el actual. */
const OTHER: Readonly<Record<Language, { readonly language: Language; readonly name: string }>> = {
  es: { language: "en", name: "English" },
  en: { language: "es", name: "Español" },
};

export function LanguageSwitch() {
  const other = OTHER[useLanguage()];
  return (
    <button
      type="button"
      className="secondary language-switch"
      lang={other.language}
      onClick={() => {
        setLanguage(other.language);
      }}
    >
      {other.name}
    </button>
  );
}
