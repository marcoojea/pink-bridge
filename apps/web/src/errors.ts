import { ApiRequestError } from "./api/client.js";
import type { Texts } from "./i18n/index.js";

/** Mensaje de un error para la persona. Se guarda el error y no el texto, para poder cambiar de idioma. */
export function messageOf(error: unknown, t: Texts): string {
  return error instanceof ApiRequestError
    ? t.common.apiError(error.code, error.message)
    : t.common.unexpectedError;
}
