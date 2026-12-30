import { useId, useState } from "react";
import { useTexts } from "../i18n/index.js";
import { getToken, setToken } from "../api/token.js";

/** Campo para el token de acceso. Solo aparece plegado en la cabecera; no hace falta si la API no lo pide. */
export function AccessForm() {
  const t = useTexts();
  const inputId = useId();
  const [value, setValue] = useState("");
  const [saved, setSaved] = useState(getToken() !== null);

  return (
    <details className="access">
      <summary>{saved ? t.access.saved : t.access.title}</summary>
      <form
        className="access-form"
        onSubmit={(event) => {
          event.preventDefault();
          setToken(value);
          setSaved(getToken() !== null);
          setValue("");
        }}
      >
        <label htmlFor={inputId}>{t.access.label}</label>
        <input
          id={inputId}
          type="password"
          autoComplete="off"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
          }}
        />
        <button type="submit">{t.access.save}</button>
      </form>
    </details>
  );
}
