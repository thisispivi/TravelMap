import { getWithExpiry, setWithExpiry } from "@travelmap/ui/lib/storage";

const RETRY_KEY = "chunk_failed";
const CHUNK_LOAD_FAILURE =
  /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk \d+ failed/i;

/**
 * Allows one reload per ten seconds for stale modules. Without a persisted
 * cooldown a browser blocking storage could reload the same error forever.
 * @param error - The route failure after unwrapping router errors
 * @returns Whether this page should reload
 */
export function claimChunkRetry(error: unknown): boolean {
  if (!(error instanceof Error) || !CHUNK_LOAD_FAILURE.test(error.message))
    return false;
  if (getWithExpiry(RETRY_KEY)) return false;
  setWithExpiry(RETRY_KEY, true, 10_000);
  return getWithExpiry(RETRY_KEY) === true;
}
