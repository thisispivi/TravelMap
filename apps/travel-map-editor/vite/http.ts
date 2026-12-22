import type { IncomingMessage, ServerResponse } from "node:http";

import { ZodError, type ZodType } from "zod";

const DEFAULT_BODY_LIMIT = 1_000_000;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * An expected request failure the author can be told about. The editor shows
 * the translation its `code` names; the English message is for logs and tests.
 * @property {string} code - The editor's `errors.*` translation key
 * @property {number} status - The HTTP status the failure is reported with
 */
export class RequestError extends Error {
  /**
   * Creates a failure that is the request's fault rather than the server's.
   * @param {string} code - The editor's `errors.*` translation key
   * @param {string} message - English explanation
   * @param {number} [status=400] - HTTP status to respond with
   */
  constructor(
    readonly code: string,
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

/**
 * Confirms that an editor request came through the loopback-bound Vite server
 * and from the editor itself. Browsers leave `Origin` out of a plain GET, so
 * `Sec-Fetch-Site` is what tells another website's request apart there.
 * @param {IncomingMessage} request - Incoming editor request
 * @returns {void}
 */
export function assertLocalRequest(request: IncomingMessage): void {
  const host = request.headers.host ?? "";
  const hostname = host.replace(/:\d+$/, "");
  const address = request.socket.remoteAddress;
  if (
    !LOCAL_HOSTS.has(hostname) ||
    !address ||
    !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(address)
  )
    throw new RequestError("localOnly", "Local requests only.", 403);

  const origin = request.headers.origin;
  const site = request.headers["sec-fetch-site"] ?? "same-origin";
  if (
    (origin && origin !== `http://${host}`) ||
    (site !== "same-origin" && site !== "none")
  )
    throw new RequestError(
      "crossOrigin",
      "Cross-origin editor requests are not allowed.",
      403,
    );
}

/**
 * Reads, size-limits, parses, and validates one JSON request body.
 * @param {IncomingMessage} request - Incoming editor request
 * @param {ZodType<T>} schema - Runtime contract for the parsed body
 * @param {number} [limit=DEFAULT_BODY_LIMIT] - Maximum encoded body size
 * @returns {Promise<T>} Validated request payload
 */
export async function readJsonBody<T>(
  request: IncomingMessage,
  schema: ZodType<T>,
  limit = DEFAULT_BODY_LIMIT,
): Promise<T> {
  if (
    request.headers["content-type"]?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    throw new RequestError(
      "badRequest",
      "Expected an application/json request.",
    );

  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.byteLength;
    if (size > limit)
      throw new RequestError("bodyTooLarge", "Request body is too large.");
    chunks.push(buffer);
  }

  let value: unknown;
  try {
    value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new RequestError("badRequest", "The request body is not valid JSON.");
  }
  return schema.parse(value);
}

/**
 * Sends a concise JSON response from the localhost-only editor middleware.
 * @param {ServerResponse} response - HTTP response
 * @param {number} status - HTTP status code
 * @param {object} body - JSON response body
 * @returns {void}
 */
export function sendJson(
  response: ServerResponse,
  status: number,
  body: object,
): void {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body));
}

/**
 * Reports a failed request in the shape the editor's fetch helpers read. An
 * expected failure keeps its own code and message; anything else is the server's fault,
 * so the browser gets only the fallback text and the real error goes to the
 * dev-server terminal, where the author can actually act on it.
 * @param {ServerResponse} response - HTTP response
 * @param {unknown} error - The thrown value
 * @param {string} fallback - Message shown for an unexpected failure
 * @returns {void}
 */
export function sendError(
  response: ServerResponse,
  error: unknown,
  fallback: string,
): void {
  if (error instanceof RequestError) {
    sendJson(response, error.status, {
      code: error.code,
      error: error.message,
    });
    return;
  }
  if (error instanceof ZodError) {
    sendJson(response, 400, {
      code: "invalidData",
      error:
        "The submitted data is invalid. Check the document fields and try again.",
    });
    return;
  }
  console.error(error);
  sendJson(response, 500, { code: "unexpected", error: fallback });
}
