import type { ZodType } from "zod";
import { z } from "zod";

/**
 * Parses an HTTP JSON response through its owning runtime contract.
 * @param {Response} response - Fetch response to decode
 * @param {ZodType<T>} schema - Runtime contract for the response body
 * @returns {Promise<T>} Validated response body
 */
export async function parseJsonResponse<T>(
  response: Response,
  schema: ZodType<T>,
): Promise<T> {
  return schema.parse(await response.json());
}

/**
 * A failure the author can be told about: its `code` names the `errors.*`
 * translation, and its message stays English for the console and tests.
 * @property {string} code - The translation key under `errors.`
 * @property {Record<string, string | number>} [params] - Values the translation interpolates
 */
export class EditorError extends Error {
  /**
   * Creates a failure with a translated explanation.
   * @param {string} code - The translation key under `errors.`
   * @param {string} message - English explanation for logs
   * @param {Record<string, string | number>} [params] - Values the translation interpolates
   * @param {unknown} [cause] - The failure this one explains
   */
  constructor(
    readonly code: string,
    message: string,
    readonly params?: Record<string, string | number>,
    cause?: unknown,
  ) {
    super(message, { cause });
  }
}

/** The body every editor endpoint answers a failure with. */
const ErrorResponseSchema = z.looseObject({
  code: z.string().min(1).optional(),
  error: z.string(),
  params: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
});

/**
 * Turns a failed endpoint answer into an `EditorError`. A body without a code,
 * or not the expected shape, still yields one under the generic
 * `requestFailed` code, keeping any message it carried for the console.
 * @param {number} status - The HTTP status
 * @param {unknown} body - The parsed response body
 * @returns {EditorError} The failure to throw
 */
export function errorFromResponse(status: number, body: unknown): EditorError {
  const parsed = ErrorResponseSchema.safeParse(body);
  if (!parsed.success)
    return new EditorError(
      "requestFailed",
      `Request failed with status ${status}.`,
      { status },
    );
  const { code, error, params } = parsed.data;
  return code
    ? new EditorError(code, error, params)
    : new EditorError("requestFailed", error, { status });
}

/**
 * Reads a failed fetch response into an `EditorError` without trusting its body.
 * @param {Response} response - The failed response
 * @returns {Promise<EditorError>} The failure to throw
 */
export async function responseError(response: Response): Promise<EditorError> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = undefined;
  }
  return errorFromResponse(response.status, body);
}
