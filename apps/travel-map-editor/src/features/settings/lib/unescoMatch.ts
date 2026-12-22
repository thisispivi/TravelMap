/**
 * The form two spellings of a site share: no accents, punctuation, case or
 * trailing footnote number, as pasted lists carry them.
 * @param {string} name - A site name, catalogued or typed
 * @returns {string} The comparable form
 */
export function siteKey(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\s*\*?\s\d{1,2}$/, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
