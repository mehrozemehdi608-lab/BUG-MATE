export type GeminiFailureStage =
  | "preflight"
  | "request_formatting"
  | "sdk_initialization"
  | "sdk_request"
  | "response_validation"
  | "json_parsing"
  | "schema_validation";
export interface GeminiDiagnostic {
  event: "gemini_provider_failure";
  stage: GeminiFailureStage;
  exceptionType: string;
  httpStatus: number | null;
  networkCode: string | null;
  sdkRequestInitiated: boolean;
  providerStatus: string | null;
  providerReason: string | null;
}
const providerStatuses = new Set([
  "INVALID_ARGUMENT",
  "FAILED_PRECONDITION",
  "UNAUTHENTICATED",
  "PERMISSION_DENIED",
  "NOT_FOUND",
  "RESOURCE_EXHAUSTED",
  "INTERNAL",
  "UNAVAILABLE",
  "DEADLINE_EXCEEDED",
]);
const providerReasons = new Set([
  "API_KEY_INVALID",
  "API_KEY_EXPIRED",
  "API_KEY_SERVICE_BLOCKED",
  "API_KEY_HTTP_REFERRER_BLOCKED",
  "API_KEY_IP_ADDRESS_BLOCKED",
  "SERVICE_DISABLED",
  "FREE_TIER_VERIFICATION_REQUIRED",
]);
const exceptionTypes = new Set([
  "Error",
  "TypeError",
  "RangeError",
  "SyntaxError",
  "ApiError",
  "AbortError",
  "TimeoutError",
  "DOMException",
]);
const statuses = new Set([
  400, 401, 403, 404, 408, 409, 413, 422, 429, 500, 502, 503, 504,
]);
const networkCodes = new Set([
  "EACCES",
  "EPERM",
  "ECONNREFUSED",
  "ECONNRESET",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ETIMEDOUT",
  "ENETUNREACH",
  "EHOSTUNREACH",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_HEADERS_TIMEOUT",
  "UND_ERR_BODY_TIMEOUT",
  "UND_ERR_SOCKET",
  "CERT_HAS_EXPIRED",
  "DEPTH_ZERO_SELF_SIGNED_CERT",
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
]);
// Never stringify an exception, its message, stack, request, or response.
function field(value: unknown, key: string): unknown {
  if (typeof value !== "object" || value === null) return undefined;
  try {
    return Reflect.get(value, key);
  } catch {
    return undefined;
  }
}
// SDK 3.2.0 stores the JSON error envelope in ApiError.message. Inspect a bounded
// copy in memory only; emit exact allowlisted codes, never text or metadata.
function providerCodes(error: unknown) {
  let providerStatus: string | null = null;
  let providerReason: string | null = null;
  const message = field(error, "message");
  if (
    field(error, "name") !== "ApiError" ||
    typeof message !== "string" ||
    message.length > 65536
  )
    return { providerStatus, providerReason };
  try {
    const envelope: unknown = JSON.parse(message);
    const body = field(envelope, "error");
    const status = field(body, "status");
    if (typeof status === "string" && providerStatuses.has(status))
      providerStatus = status;
    const details = field(body, "details");
    if (Array.isArray(details))
      for (const detail of details.slice(0, 20)) {
        const reason = field(detail, "reason");
        if (
          field(detail, "@type") ===
            "type.googleapis.com/google.rpc.ErrorInfo" &&
          typeof reason === "string" &&
          providerReasons.has(reason)
        ) {
          providerReason = reason;
          break;
        }
      }
  } catch {
    /* Unknown, non-JSON or oversized values remain unreported. */
  }
  return { providerStatus, providerReason };
}
export function geminiDiagnostic(
  error: unknown,
  stage: GeminiFailureStage,
  sdkRequestInitiated: boolean,
): GeminiDiagnostic {
  const name = field(error, "name");
  const status = field(error, "status");
  let networkCode: string | null = null;
  let current = error;
  for (let depth = 0; depth < 3; depth++) {
    const code = field(current, "code");
    if (typeof code === "string" && networkCodes.has(code)) {
      networkCode = code;
      break;
    }
    current = field(current, "cause");
  }
  return {
    event: "gemini_provider_failure",
    stage,
    exceptionType:
      typeof name === "string" && exceptionTypes.has(name)
        ? name
        : typeof error === "object" && error !== null
          ? "UnknownError"
          : "NonErrorException",
    httpStatus:
      typeof status === "number" && statuses.has(status) ? status : null,
    networkCode,
    sdkRequestInitiated,
    ...providerCodes(error),
  };
}
export function logGeminiDiagnostic(event: GeminiDiagnostic) {
  console.error(JSON.stringify(event));
}
