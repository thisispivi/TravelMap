const VIDEO_ID = /^[\w-]{11}$/;
/* One slash after the scheme is tolerated because older manifests carry it. */
const VIDEO_URL =
  /^(?:https?:\/{1,2})?(?:(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:(?:embed|shorts|live|v)\/|watch\?(?:[^#]*&)?v=)|youtu\.be\/)([\w-]{11})(?![\w-])/i;

/**
 * Reads the id out of whatever YouTube gives an author to copy: the id itself,
 * or a watch, share, Shorts, live or embed address. Only the id can be
 * embedded, so it is the only form the editor stores.
 * @param {string} [value] - The pasted id or address
 * @returns {string | null} The video id, or null when there is none
 */
export function youtubeId(value = ""): string | null {
  const text = value.trim();
  return VIDEO_ID.test(text) ? text : (VIDEO_URL.exec(text)?.[1] ?? null);
}
