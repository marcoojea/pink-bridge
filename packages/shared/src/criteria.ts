import { z } from "zod";
import type { Finding } from "./analysis.js";
import { CRITERIA, type Criterion } from "./criteria-catalog.js";
import { SCREEN_READER_TESTS } from "./screen-reader.js";

export const CRITERION_STATUSES = ["pass", "fail", "not_applicable", "not_checked"] as const;
export const criterionStatusSchema = z.enum(CRITERION_STATUSES);
export type CriterionStatus = z.infer<typeof criterionStatusSchema>;

// Las pruebas con lector de pantalla se guardan igual que los criterios, con identificador propio.
const KNOWN_CRITERIA = new Set([...CRITERIA, ...SCREEN_READER_TESTS].map(({ id }) => id));
export const criterionIdSchema = z
  .string()
  .refine((id) => KNOWN_CRITERIA.has(id), "El criterio no existe en WCAG 2.2 A y AA.");

export const CRITERION_NOTE_MAX = 1000;

export const updateCriterionRequestSchema = z
  .object({
    status: criterionStatusSchema,
    note: z.string().trim().max(CRITERION_NOTE_MAX).optional(),
  })
  .strict();
export type UpdateCriterionRequest = z.infer<typeof updateCriterionRequestSchema>;

/** Lo que ha decidido una persona sobre un criterio. Se guarda aparte de los resultados automáticos. */
export const criterionReviewSchema = z
  .object({
    criterion: criterionIdSchema,
    status: criterionStatusSchema,
    note: z.string().nullable(),
    updatedAt: z.iso.datetime(),
  })
  .strict();
export type CriterionReview = z.infer<typeof criterionReviewSchema>;

export const criterionReviewsResponseSchema = z
  .object({ items: z.array(criterionReviewSchema) })
  .strict();
export type CriterionReviewsResponse = z.infer<typeof criterionReviewsResponseSchema>;

export interface CriterionResult {
  readonly criterion: Criterion;
  readonly status: CriterionStatus;
  /** Quién lo ha decidido. `null`: nadie, sigue sin comprobar. */
  readonly source: "person" | "automatic" | null;
  readonly review: CriterionReview | undefined;
  /** Problemas que la revisión automática da por seguros en este criterio. */
  readonly failures: readonly Finding[];
  /** Avisos que tiene que mirar una persona. */
  readonly doubts: readonly Finding[];
}

/**
 * Une la revisión automática con lo decidido por una persona. Que la revisión automática no encuentre
 * nada nunca da un criterio por cumplido: sin una persona, queda «sin comprobar».
 */
export function criterionResults(
  findings: readonly Finding[],
  reviews: readonly CriterionReview[],
): CriterionResult[] {
  const byCriterion = new Map(reviews.map((review) => [review.criterion, review]));
  return CRITERIA.map((criterion) => {
    const related = findings.filter((finding) => finding.wcagReferences.includes(criterion.id));
    const failures = related.filter((finding) => finding.kind === "automatic");
    const doubts = related.filter((finding) => finding.kind === "needs_review");
    const review = byCriterion.get(criterion.id);
    const base = { criterion, review, failures, doubts };
    if (review !== undefined && review.status !== "not_checked") {
      return { ...base, status: review.status, source: "person" };
    }
    return failures.length > 0
      ? { ...base, status: "fail", source: "automatic" }
      : { ...base, status: "not_checked", source: null };
  });
}

/**
 * Una decisión sin pruebas no sirve en un informe: hay que explicar un fallo que solo ha visto una
 * persona, y también por qué se descartan los problemas que encontró la revisión automática.
 */
export function criterionNeedsNote(status: CriterionStatus, automaticFailures: number): boolean {
  if (status === "fail") {
    return automaticFailures === 0;
  }
  return status !== "not_checked" && automaticFailures > 0;
}

export function countCriteria(
  results: readonly CriterionResult[],
): Readonly<Record<CriterionStatus, number>> {
  const counts = { pass: 0, fail: 0, not_applicable: 0, not_checked: 0 };
  for (const { status } of results) {
    counts[status] += 1;
  }
  return counts;
}
