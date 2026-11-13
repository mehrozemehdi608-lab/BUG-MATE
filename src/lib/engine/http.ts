import { timingSafeEqual } from "node:crypto";
import { AppError } from "./security.ts";
function trustedRequestOrigin(
  request: Request,
  env: Record<string, string | undefined>,
) {
  const url = new URL(request.url);
  const host = request.headers.get("host");
  // Next dev can construct request.url with localhost even when Host is 127.0.0.1.
  // Only local development may recover the authority from an explicit loopback Host.
  // Forwarded headers never establish trust here; production keeps the URL origin.
  if (
    env.NODE_ENV === "development" &&
    url.protocol === "http:" &&
    ["localhost", "127.0.0.1"].includes(url.hostname) &&
    host
  ) {
    try {
      const local = new URL(`http://${host}`);
      if (
        ["localhost", "127.0.0.1"].includes(local.hostname) &&
        local.host === host &&
        local.port === url.port &&
        !local.username &&
        !local.password &&
        local.pathname === "/" &&
        !local.search &&
        !local.hash
      )
        return local.origin;
    } catch {
      /* Malformed Host fails closed below. */
    }
    return null;
  }
  if (host && host !== url.host) return null;
  return url.origin;
}
export function checkAccess(
  request: Request,
  env: Record<string, string | undefined> = process.env,
) {
  const origin = request.headers.get("origin");
  if (origin && origin !== trustedRequestOrigin(request, env))
    throw new AppError(
      "ORIGIN_DENIED",
      "Cross-origin requests are not allowed.",
      403,
    );
  if (env.NODE_ENV === "production" && !env.BUG_MATE_ACCESS_TOKEN)
    throw new AppError(
      "ACCESS_NOT_CONFIGURED",
      "The owner must configure BUG_MATE_ACCESS_TOKEN before enabling production uploads and analysis.",
      503,
    );
  const expected = env.BUG_MATE_ACCESS_TOKEN;
  if (expected) {
    const provided =
      request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
    const a = Buffer.from(expected);
    const b = Buffer.from(provided);
    if (a.length !== b.length || !timingSafeEqual(a, b))
      throw new AppError(
        "ACCESS_DENIED",
        "Enter a valid workspace access token.",
        401,
      );
  }
}
export async function readBoundedBody(
  request: Request,
  max: number,
): Promise<Uint8Array> {
  if (Number(request.headers.get("content-length")) > max)
    throw new AppError(
      "REQUEST_SIZE",
      "Request exceeds the configured limit.",
      413,
    );
  const reader = request.body?.getReader();
  if (!reader) throw new AppError("EMPTY_REQUEST", "Request body is required.");
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > max) {
        await reader.cancel();
        throw new AppError(
          "REQUEST_SIZE",
          "Request exceeds the configured limit.",
          413,
        );
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks);
}
export function jsonResponse(value: unknown, status = 200) {
  return Response.json(value, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
export function errorResponse(error: unknown) {
  const safe =
    error instanceof AppError
      ? error
      : new AppError(
          "INTERNAL_ERROR",
          "The request could not be processed safely.",
          500,
        );
  return jsonResponse(
    { error: { code: safe.code, message: safe.message } },
    safe.status,
  );
}
// Instance-local budget only; deployment protection and provider budgets remain required.
export function createLimiter(max = 10, windowMs = 60000) {
  let start = 0,
    count = 0;
  return () => {
    const now = Date.now();
    if (now - start >= windowMs) {
      start = now;
      count = 0;
    }
    if (++count > max)
      throw new AppError(
        "RATE_LIMIT",
        "This server instance is busy. Try again in a minute.",
        429,
      );
  };
}
