import type { Language } from "@pink-bridge/shared";

/** Error cuyo mensaje lee una persona en la terminal. `message` queda en español, como en el resto del código. */
export class LocalizedError extends Error {
  constructor(
    message: string,
    private readonly english: string,
  ) {
    super(message);
    this.name = "LocalizedError";
  }

  messageIn(language: Language): string {
    return language === "en" ? this.english : this.message;
  }
}
