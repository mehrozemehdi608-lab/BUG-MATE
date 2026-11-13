# Final pre-deployment review — November 13, 2026

Final fresh checks for this review: **60 unit/API tests passed; 11 Playwright tests passed; TypeScript, ESLint and production build passed.** Tests used mocked provider data or disabled provider keys; no new live request was made. The tree is **READY FOR COMMIT**, with 11 modified tracked files and 11 intentional untracked files, all unstaged. No source-code changes were needed during this review; release documentation was updated to record the successful live result.

The preceding separately authorized live investigation succeeded using the current JSON MIME-only Gemini adapter and existing analysis handler. Exactly one Google request returned HTTP 200; the handler returned 200, JSON and original strict Zod validation passed, and the server accepted one patch to the submitted Python fixture. The server-generated diff applied exactly to the original string. The proposed guard raises ValueError("empty input") for an empty collection. Python remained VERIFICATION_UNAVAILABLE; no uploaded source was executed and no patch was written to project source files.

The live diagnostic injected a real SDK transport only to observe Google status and enforce one outbound request; it did not replace validation or fabricate a provider response. It used the actual input/access checks, Gemini report validation and finalizeReport path/replacement/diff checks. Local development did not have a configured workspace token, so this does not establish live production-token enforcement. Production auth/origin behavior is covered by offline regressions and remains a hosting smoke-test item. Real live browser rendering was not checked in that run; browser report rendering is covered with test-only mocked data.

Working-tree security review: no staged files; no tracked private .env files; .env.local, environment variants, .next logs/build output, dependencies, generated Monaco assets, TypeScript build state and browser artifacts are ignored. All 74 Git candidate files were checked for exact currently configured private credential values and recognizable key patterns: zero matching files. No diagnostic runner script or local log is among candidates. The Python fixture, schema snapshots, diagnostic helpers/tests and investigation docs are intentional reviewable project files. AGENTS.md is Next's generated contributor guidance, not a secret or test artifact. Pattern checks are best-effort, not a claim of exhaustive secret detection.

The JSON MIME-only adapter is the active production path; the old projection helper is retained solely for historical diagnostics/tests. The build preserves Node routes and 60/15-second duration budgets. Vercel requires AI_PROVIDER=gemini, GEMINI_MODEL=gemini-3.5-flash-lite, private GEMINI_API_KEY and a strong private BUG_MATE_ACCESS_TOKEN. The local development token is currently unset. Node 24, npm ci and npm run build are the prepared settings. No new live provider request, commit, push or deployment was performed during this review. See [deployment checklist](docs/live-investigation-and-deployment.md).

## Historical JSON MIME-only finalization — November 13, 2026

The production Gemini adapter now sends responseMimeType application/json without responseJsonSchema or responseSchema. Original debugging/security system instructions are retained and extended by an explicit seven-field JSON report contract, limits, exact replacement rules and a prohibition on fabricated/defaulted fields. SDK 3.2.0, model gemini-3.5-flash-lite, existing API-version behavior, timeout, retry/continuation controls, consent, input bounds and access protections are unchanged.

The original aiReportSchema is still applied to parsed output before the unchanged server report/path/patch/diff checks. Malformed JSON, missing fields, extra fields, bad lengths/types, unsubmitted paths and unsafe replacements produce errors; the application never repairs or fills missing content. Uploaded code is not executed. The schema projection helper/snapshots and their tests remain historical diagnostics, not active provider configuration.

| Check                      | Final result                                                           |
| -------------------------- | ---------------------------------------------------------------------- |
| Unit/API tests             | 60 passed                                                              |
| Full Edge Playwright suite | 11 passed, with both provider keys disabled                            |
| TypeScript                 | Passed                                                                 |
| ESLint                     | Passed                                                                 |
| Production build           | Passed, all API/application routes generated                           |
| Git whitespace check       | Passed (normal Windows newline warnings only)                          |
| Git candidate secret scan  | No recognizable embedded credential matches; best-effort pattern check |

Actual installed SDK serialization is tested to contain only responseMimeType and maxOutputTokens in generationConfig, no schema parameters, no candidate count or sampling overrides, and the report contract in system instructions. Existing five-language, invalid output, strict-schema, path/patch, origin/token, upload and session regressions pass. Browser coverage includes clearly separated demo investigations, editor/uploads, mocked real-report UI, copy/downloads, history/isolation, settings and mobile layouts. No new live Gemini request was sent during this task; the full MIME-only investigation remains unverified.

Deployment review: Node API routes use 60/15-second analysis/upload budgets and in-memory bounded processing; Node 24, npm ci, npm run build, and generated same-origin Monaco assets fit the existing Next.js/Vercel setup. Production requires BUG_MATE_ACCESS_TOKEN; the checked local development file currently has none. Set it privately in Vercel with AI_PROVIDER=gemini, GEMINI_MODEL=gemini-3.5-flash-lite and the existing private GEMINI_API_KEY. Production URL/Origin/Host checks and token regressions pass; actual hosting behavior still needs verification after separate deployment approval. Forwarded headers are not trusted to grant access. Session-only storage and instance-local rate limits are restricted-MVP limitations.

[The live-test and deployment runbook](docs/live-investigation-and-deployment.md) and [valid Python fixture](docs/average-live-test.py) are ready. Obtain approval for exactly one local investigation, stop after its outcome, then review GitHub Desktop changes and obtain separate commit/push/deployment authorization. No billing/model/key changes, commits, pushes or deployment were performed.

## Historical provider-facing schema projection — November 13, 2026

The separately authorized Stage B request rejected the exact strict report schema with HTTP 400 / INVALID_ARGUMENT. This task made no live provider requests. The recorded evidence still does not identify a specific rejected keyword.

Gemini now uses `geminiResponseJsonSchema()` from `src/services/ai/gemini-schema.ts`: a deterministic projection that omits only `$schema` dialect metadata and Google's documented ignored minLength/maxLength constraints. Numeric/array bounds, every field/type/required property, object/array structure and additionalProperties rules are preserved. Unknown future keywords fail closed before the SDK call. `aiReportSchema` was not changed in this task; it remains the strict validator for all generated values before patch processing. No security, path, patch or diff validation was weakened.

The strict schema remains 1,340 compact bytes; the provider view is 981 bytes (about 26.8% smaller), with unchanged 19 schema nodes/depth 5. Google's documentation says length constraints are ignored rather than rejected; omitting them and the annotation does not prove the historical failure is resolved. Supported numeric/array complexity remains an unproven hypothesis. The complete keyword compatibility table and next single-request Stage B-prime procedure are in [the investigation](docs/gemini-structured-output-investigation.md). Separate strict/provider snapshots make the distinction explicit.

| Check                      | Result                            |
| -------------------------- | --------------------------------- |
| Unit/API tests             | 59 passed                         |
| Full Edge Playwright suite | 11 passed, provider keys disabled |
| TypeScript                 | Passed                            |
| ESLint                     | Passed                            |
| Production build           | Passed                            |

Tests compare original/projected structure and bounds, verify nonmutation and the provider snapshot, reject unknown schema semantics, inspect actual installed SDK serialization, and ensure strict-invalid values create no report. Existing submitted-path, patch and diff regressions also pass. No key/model/API-version/billing changes, retries, commits, pushes or deployment occurred. Projected-schema acceptance, a successful full investigation and later Vercel validation remain outstanding.

## Historical structured-output schema isolation audit — November 13, 2026

No live Gemini request was made in this task. The earlier separately authorized minimal request succeeded with HTTP 200 and exactly OK; structured debugging remains unverified.

The generated positive-integer line-number rule used `exclusiveMinimum: 0`, outside Google's explicitly documented numeric subset. It now uses `.int().min(1)` and emits `minimum: 1`; this accepts exactly the same safe positive integers. No schema limits, strict-object rules, path restrictions, patch checks, model, API version, credentials or billing settings were relaxed or changed. This is a documented-subset normalization, not proof of the historical 400's cause.

The actual serialized SDK request is covered by offline HTTP mocking and recursively checked against a keyword allowlist (including documented ignored string-length constraints and the schema dialect annotation). Required properties, strict nested objects, array constraints, JSON MIME type, token cap and untrusted-input system instruction remain present. Regressions verify rejection of zero/negative/fractional/string/unsafe integers, invalid lengths, extra fields, empty limitations and excess changes.

The [audit and A/B/C plan](docs/gemini-structured-output-investigation.md) documents all findings and the exact proposed staged comparisons. The [schema snapshot](docs/gemini-response-schema.json) is 1,340 compact bytes with 19 schema nodes and depth 5. SDK 3.2.0's tJsonSchema returns this schema unchanged. These measurements do not establish live grammar compiler acceptance or excessive complexity. Exclusive maximum, unions, refs, enum and propertyOrdering are absent; no speculative schema reduction was made. Each live stage requires separate approval.

| Check                      | Result                            |
| -------------------------- | --------------------------------- |
| Unit/API tests             | 55 passed                         |
| Full Edge Playwright suite | 11 passed; provider keys disabled |
| TypeScript                 | Passed                            |
| ESLint                     | Passed                            |
| Production build           | Passed                            |

The smallest next live probe is stage A: a tiny status=OK JSON schema with JSON MIME type and no system instruction/debugging source/extra generation controls. It has not been authorized or executed. Successful stages A, B, then C and separate deployment validation remain outstanding. No commits, pushes or deployment were performed.

## Historical Gemini HTTP 400 offline fix — November 13, 2026

Confirmed documented incompatibility: the adapter explicitly sent `candidateCount: 1`. [Google's Gemini 3 migration guide](https://aistudio.google.com/docs/whats-new-gemini-3.6#migrate-to-gemini-3-5-flash-lite) says to remove `candidate_count` for Gemini 3 and applies the same rule to 3.5 Flash-Lite. The adapter now omits this parameter. The historical 400's exact reason was not retained, so this is a supported likely explanation, not proof of that particular rejection.

Actual installed SDK serialization is tested with an offline HTTP transport: the body omits candidate count and deprecated sampling settings, uses JSON MIME/JSON Schema without a simultaneous responseSchema, and ends with a user turn. No model, API-version, system instruction, token limit, Zod schema or patch-validation change was made. Nested report objects/arrays and required properties align with documented structured output. Google ignores string-length constraints; Zod still enforces them. Full live schema acceptance/complexity cannot be established offline, including generated keywords outside the documented subset; no speculative schema simplification was made.

Diagnostics now add `providerStatus` and `providerReason`, restricted to fixed allowlists of structured Google codes. SDK ApiError JSON messages are parsed only in bounded memory; no raw message, body, metadata, source, key, URL or header is logged. Malformed, oversized and unrecognized payloads yield null codes. This can distinguish INVALID_ARGUMENT, FAILED_PRECONDITION and recognized key/verification reasons when present, but cannot reconstruct a missing historical response or identify arbitrary parameter text. HTTP 400 is now a safe PROVIDER_BAD_REQUEST / backend 502 rather than being assumed to be an authentication error. Existing 401/403, 404, quota, timeout, schema and patch handling remain intact.

| Check                      | Result                                                                                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Unit/API tests             | 54 passed; includes real SDK with mocked HTTP 400, secret-bearing envelope filtering, malformed/oversized payloads and request regression checks |
| Full Edge Playwright suite | 11 passed; provider keys disabled                                                                                                                |
| TypeScript                 | Passed                                                                                                                                           |
| ESLint                     | Passed                                                                                                                                           |
| Production build           | Passed                                                                                                                                           |

No live Gemini requests, credential/model/billing changes, commits, pushes or deployment were performed. One separately authorized controlled live test remains necessary to establish success. Deployment validation follows successful provider access and report/patch validation.

## Historical approved model switch — November 12, 2026

The owner approved replacing `gemini-2.5-flash-lite` with `gemini-3.5-flash-lite`. The ignored local `.env.local`, application fallback default, environment example, Playwright server configuration, provider-display assertions and offline SDK request tests now use `gemini-3.5-flash-lite`. The private API-key assignment was checked unchanged without displaying it. Local configuration confirms Gemini, the new model, and a present key; no process-level model override was present in the checking process.

| Check                      | Result                                                                                        |
| -------------------------- | --------------------------------------------------------------------------------------------- |
| Unit/API tests             | 52 passed; includes the new default assertion and mocked SDK serialization with the new model |
| Full Edge Playwright suite | 11 passed; confirms the new provider/model display, with both provider keys disabled          |
| TypeScript                 | Passed                                                                                        |
| ESLint                     | Passed                                                                                        |
| Production build           | Passed                                                                                        |

The adapter, SDK/API-version behavior, security controls, response schemas and patch validation were preserved. No live provider request, billing change, paid fallback, commit, push or deployment was performed. The externally managed development server was not restarted. Before the next separately authorized investigation, confirm its Settings panel shows the new model; restart that server manually only if it still has the old environment loaded. Actual access and report quality for this project's new model remain unverified.

## Historical Gemini 404 compatibility investigation — November 12, 2026

No live provider request was made during this investigation. No model, API-version, billing, provider runtime logic, schema validation or patch validation setting was changed. Existing origin and diagnostic changes were preserved.

The supplied live diagnostic reports `ApiError`, HTTP 404 at `sdk_request`; BUG MATE maps this to `PROVIDER_MODEL` with backend HTTP 503. It cannot distinguish unknown model, unsupported version/operation, and project access restrictions from the recorded fields alone.

Installed SDK 3.2.0 defaults to `v1`. [Google's API-version documentation](https://ai.google.dev/gemini-api/docs/api-versions) confirms all models and the structured-output/system-instruction features used here are supported in both `v1` and `v1beta`. No API-version incompatibility was established. A new test exercises the installed SDK's actual serialization with an entirely mocked HTTP transport: it constructs `/v1/models/gemini-2.5-flash-lite:generateContent`, includes the JSON schema and source-context envelope, and accepts a mocked structured response. A local unused-port base URL also prevents accidental external traffic if the transport override is ever ignored. This verifies local SDK behavior, not Google's live acceptance.

[Google's model page](https://ai.google.dev/gemini-api/docs/models/gemini-2.5-flash-lite), reviewed today, says Gemini 2.5 access is limited to prior active users. This is the strongest documented lead for this first-use 404; this project's eligibility remains unconfirmed. Quota-dashboard visibility alone is insufficient evidence of generation access. Confirm eligibility with Google AI Studio/support before another generation request. A model change requires owner approval and a fresh free-tier check; another live test requires explicit authorization.

| Current check              | Result                                                                                |
| -------------------------- | ------------------------------------------------------------------------------------- |
| Unit/API tests             | 52 passed, including offline SDK serialization and 404 diagnostic coverage            |
| Full Edge Playwright suite | 11 passed, both real provider keys disabled                                           |
| TypeScript                 | Passed after build; the first concurrent run raced with regeneration of `.next/types` |
| ESLint                     | Passed                                                                                |
| Production build           | Passed                                                                                |

README and environment-template comments now explain the access restriction and diagnostic limitations. Live success and Vercel deployment remain unverified. No commits, pushes or deployment were performed.

## Historical Phase 3 verification record — Gemini

Validated locally on November 12, 2026. The live Gemini test is deliberately pending explicit approval; no real AI request, billing change, deployment, commit, or push was performed.

| Check                                                                       | Result                                            |
| --------------------------------------------------------------------------- | ------------------------------------------------- |
| Unit/API tests (`npm test`)                                                 | 33 passed, including 11 new Gemini/security tests |
| Full Edge Playwright suite (`PLAYWRIGHT_CHANNEL=msedge npm run test:smoke`) | 11 passed against the current production build    |
| TypeScript (`npm run typecheck`)                                            | Passed                                            |
| ESLint (`npm run lint`)                                                     | Passed                                            |
| Production build (`npm run build`)                                          | Passed, including all API/application routes      |
| Dependency installation audit                                               | 0 vulnerabilities reported by npm                 |

Google's official `@google/genai` SDK 3.2.0 implements the default Gemini Developer API provider. The configurable default is `gemini-2.5-flash-lite`, listed with free standard input/output on Google's pricing page as checked today. The application cannot verify a Google project's billing tier. Before any approved live test, the owner must confirm Free tier, disabled billing, current model availability, and project quotas. No paid fallback, automatic continuation, SDK retry, tool, or grounding request is configured. OpenAI remains explicitly selectable but inactive by default.

Mocked Gemini coverage includes request parameters, JSON Schema/Zod validation, invalid JSON/schema and incomplete output, missing credentials, provider selection, auth/model/429/downtime/timeout errors, unsafe patch rejection, all five language paths through the API to server-validated patches, input-size limits, minute/day budgets, and Google-key pattern redaction. No automated test sends real provider requests. Playwright clears both provider keys and checks Gemini status/model plus the existing UI workflows. Analysis success in browser tests is intercepted only in tests, never fabricated by application code.

Existing path restrictions, exact replacement checks, generated diff/application validation, sharing consent, access-token protection and honest verification remain intact. JavaScript/TypeScript receive syntax diagnostics only; Python/C++/Java verification remains unavailable. Uploaded source is not executed. Google-key pattern redaction supplements existing best-effort secret handling. Provider imports are confined to server routes/services; browser status exposes only configuration metadata.

Gemini adds a 64 KiB serialized input ceiling, 8,192 output tokens, one candidate, 45-second timeout, and 2/minute plus 20/day per-instance safety budgets. These limits reset across instances/restarts and do not guarantee free usage if billing has been enabled. Google's free-tier privacy terms and quotas apply. The production build preserves Node.js routes and existing Vercel duration budgets; deployment itself remains untested.

An ignored `.env.local` was created with empty placeholders only. Populate `GEMINI_API_KEY` privately, never in chat. README contains the exact single-request Python example, expected request/response structure, troubleshooting and Vercel environment settings. Actual key access, model availability for the owner's project, diagnosis quality and live output compatibility remain unverified until the approved controlled test succeeds.

Suggested GitHub Desktop commit message: `feat: integrate Gemini AI debugging provider`.

## Historical Phase 2 verification record

Validated locally on November 12, 2026. This section supersedes the historical Phase 1 record below.

| Check                                                                  | Result                                                                  |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Unit/API tests (`npm test`)                                            | 22 passed                                                               |
| Full Playwright suite (`PLAYWRIGHT_CHANNEL=msedge npm run test:smoke`) | 11 passed against the production server                                 |
| TypeScript (`npm run typecheck`)                                       | Passed                                                                  |
| ESLint (`npm run lint`)                                                | Passed                                                                  |
| Production build (`npm run build`)                                     | Passed; all application and API routes generated                        |
| Git whitespace check (`git diff --check`)                              | Passed; Git reports normal LF/CRLF conversion warnings                  |
| Candidate-file review                                                  | No recognized embedded secrets or generated/environment artifacts found |

The interrupted clipboard assertion failed because Windows converts LF text to CRLF when reading back the native clipboard. A separate Edge clipboard probe reproduced this conversion. The test now waits for the copy-success status and normalizes only CRLF line endings on both sides, preserving all other content, indentation, blank lines, and final newlines. The application copy implementation did not need a change. Download tests additionally compare the complete patch and corrected-file contents with the report.

Browser coverage includes landing/dashboard navigation, Monaco editing, source and ZIP upload validation, language selection, mocked analysis results, corrected-code comparison, clipboard copying, patch and corrected-file downloads, history reload/clearing, session isolation, settings/theme persistence, access errors, and mobile layouts. Analysis success uses test-only mocked reports; the real upload endpoint and missing-provider error path are exercised. No live or paid AI request was made.

The Python, C++, Java, JavaScript, and TypeScript architecture remains intact. Server-generated patches require an exact unique source match and successful patch application. JavaScript/TypeScript verification is syntax/transpilation only; other languages report verification unavailable. Uploaded code is never executed by the Next.js server. Provider configuration and failures are handled without returning credentials. Secret redaction and pattern scanning are best-effort checks, not guarantees.

Node.js API routes use bounded in-memory processing with 15-second upload and 60-second analysis route budgets. The production build passes locally; Vercel deployment has not been performed or verified. Provider credentials and one explicitly approved real-provider end-to-end check remain necessary before claiming live AI functionality. History is session-local; persistent storage and isolated runtime verification are future work. Rate limits are instance-local, not distributed production quotas.

All existing Phase 2 changes remain uncommitted and unstaged for GitHub Desktop. Environment files, dependencies, build output, browser artifacts, TypeScript build information, and generated Monaco assets are ignored. No commit, push, deployment, or Phase 3 implementation was performed. Suggested commit message: `feat: complete BUG MATE multi-language debugging foundation`.

## Historical Phase 1 record (superseded)

Validated locally on November 10, 2026 with Node.js 24.19.0, npm 11.17.0, and Next.js 16.4.6.

| Check                                                       | Result                                                                        |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Upload validation unit tests                                | 3 passed                                                                      |
| TypeScript (`npm run typecheck`)                            | Passed                                                                        |
| ESLint (`npm run lint`)                                     | Passed, no warnings                                                           |
| Production build (`npm run build`)                          | Passed; all application routes generated                                      |
| Playwright (`PLAYWRIGHT_CHANNEL=msedge npm run test:smoke`) | 8 passed against the production server                                        |
| npm audit                                                   | Zero vulnerabilities after scoped lint-tool minimatch override                |
| Desktop visual review                                       | Landing and dashboard screenshots inspected                                   |
| Mobile layout                                               | Six routes checked at 390 × 844; no page-level horizontal overflow            |
| Environment exclusion                                       | `.env`, `.env.local`, `.env.production` confirmed ignored                     |
| Source security review                                      | No embedded credentials, unsafe HTML rendering, or code execution calls found |

Browser checks cover landing/dashboard navigation, history search and language filtering, sample details, theme persistence, local Monaco asset loading, source file reading, invalid-extension/ZIP rejection, and truthful disabled-AI messaging. The local-file flow makes no POST request. This is foundation verification, not proof of correctness for the sample patches. They remain **Not Tested**.

No AI provider, authentication, persistent history, ZIP extraction, patch download, or sandbox execution is connected. These are planned Phase 2 capabilities.

GitHub CLI is unavailable and no remote was configured. A private GitHub repository and authenticated remote are required to push. Vercel deployment was not attempted; owner approval is required.
