import { DatasetDocumentSchema } from "@travelmap/core";

/**
 * Serializes a JSON value with every object's keys sorted, so two documents
 * that differ only in key order produce the same text.
 * @param {unknown} value - A JSON-serializable value
 * @returns {string} The canonical text
 */
function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_key, nested: unknown) =>
    nested && typeof nested === "object" && !Array.isArray(nested)
      ? Object.fromEntries(
          Object.entries(nested).toSorted(([first], [second]) =>
            first.localeCompare(second),
          ),
        )
      : nested,
  );
}

/**
 * Reports whether two documents hold the same data. Key order is ignored on
 * purpose: the server writes keys in schema order and the editor builds them
 * in whatever order an edit produced, and treating that as a change made every
 * save look unsaved and saved it again, forever.
 * @param {unknown} first - One document
 * @param {unknown} second - The other document
 * @returns {boolean} Whether they serialize to the same data
 */
export function isSameJson(first: unknown, second: unknown): boolean {
  return canonicalJson(first) === canonicalJson(second);
}

/**
 * Reports whether a draft would change its document. The draft is read the way
 * the server stores it, so a trailing space still being typed is not a change
 * that can never be saved. A draft its schema rejects always counts as one.
 * @param {string} path - Dataset-relative JSON path, which selects the schema
 * @param {unknown} draft - The working copy
 * @param {unknown} saved - The document as last saved
 * @returns {boolean} Whether there is something to save
 */
export function isUnsaved(
  path: string,
  draft: unknown,
  saved: unknown,
): boolean {
  const parsed = DatasetDocumentSchema.safeParse({ path, value: draft });
  return !parsed.success || !isSameJson(parsed.data.value, saved);
}
