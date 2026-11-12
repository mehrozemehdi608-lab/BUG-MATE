# BUG MATE

**Stop Guessing. Start Debugging.**

BUG MATE is a five-language AI debugging workspace built with Next.js App Router, React, TypeScript, Tailwind CSS, Lucide, and Monaco. Phase 3 adds Gemini as the default server-side provider, preserving safe project inspection, validated targeted patches, syntax-check evidence, and temporary private browser-session history.

## What works

- Paste/edit source with Monaco, select a primary language, or detect it from code/error patterns. File extensions automatically identify each uploaded file's language.
- Upload an individual source file or a project ZIP. A Node.js route inspects it entirely in memory without writing files, executing code, or installing project dependencies.
- Keep mixed-language files and selected project configuration as context, with file tabs and per-file highlighting. Primary language uses source counts and configuration to break ties.
- Explicitly consent before sending validated/redacted code and errors to a real AI provider. Server credentials never reach the browser.
- Receive structured suspected causes, explanation, affected paths/lines, targeted changes, uncertainties, and warnings. Provider errors are displayed without fabricated analysis.
- Review read-only Monaco comparisons, copy corrected code, download corrected files and unified patches.
- JavaScript/TypeScript syntax-only diagnostics attach concrete evidence. Other languages show verification unavailable. No runtime tests or code execution occur.
- View up to five recent reports in tab-local `sessionStorage`; search/filter, reload results, and clear history. Hand-written Phase 1 sample reports remain separately labeled.
- Responsive landing/dashboard/history/settings and dark/light themes are preserved.

## Provider setup

Node.js 24 is recommended; the app requires Node >=22.15 for bounded ZIP checksum verification. Install and run:

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Development binds to loopback. Copy `.env.example` to `.env.local` and configure server-only values:

```dotenv
AI_PROVIDER=gemini
GEMINI_API_KEY=<add-your-key-privately-in-env-local>
GEMINI_MODEL=gemini-2.5-flash-lite
BUG_MATE_ACCESS_TOKEN=<long-random-private-workspace-token>
```

Do not paste credentials into source files or use `NEXT_PUBLIC_*` variables. Restart the server after configuration. Enter the workspace access token in the upload/editor panel; it is held only in component memory. Production (`npm start` and Vercel) refuses uploads and analysis until `BUG_MATE_ACCESS_TOKEN` is set. Local development can omit it, but setting it is recommended.

The existing provider interface now uses Google's official `@google/genai` SDK (3.2.0) and the Gemini Developer API by default. OpenAI remains available only when explicitly selected with `AI_PROVIDER=openai`, `OPENAI_API_KEY`, and `OPENAI_MODEL`; no paid OpenAI usage is authorized. There is no provider or model fallback.

The default configurable model is `gemini-2.5-flash-lite`. [Google's pricing page](https://ai.google.dev/gemini-api/docs/pricing#gemini-2.5-flash-lite) lists free input/output for its standard API tier as checked November 12, 2026. Availability, model lifecycle and project quotas can change. **Before any live call, confirm your API key's project is Free tier in Google AI Studio and has no linked billing account in Google Cloud Billing.** The application cannot determine billing status from an API key. Never enable billing or switch models to bypass quota. Review pricing again before changing `GEMINI_MODEL`; an arbitrary configured model is not guaranteed free.

An ignored `.env.local` with empty placeholders is prepared locally. Populate only its `GEMINI_API_KEY` value with your existing private key; do not paste it into chat. Keep `AI_PROVIDER=gemini` and the model above. Restart the server. Settings shows provider/model and configuration presence, not live availability. The code does not log credentials or raw provider errors. Google free-tier inputs may be used to improve its products: review [Google's terms](https://ai.google.dev/gemini-api/terms) and submit only non-sensitive code.

Gemini uses JSON Schema structured output followed by strict Zod validation and the unchanged patch-validation pipeline. Inputs include language, source/context files, and the error field containing stack traces and user debugging context. Supporting evidence belongs in the explanation; uncertainty and limitations are required. Corrected files and diffs are generated on the server from exact, unique replacements. No generated code is executed.

Each Gemini analysis is limited to 64 KiB of serialized input, one candidate, 8,192 output tokens and 45 seconds. SDK retries and automatic continuation are disabled; no tools, grounding, caching or paid fallback are configured. Additional local safeguards allow 2 requests/minute and 20/day per server instance (UTC day). These are application safeguards, not promises about Google's current free quotas, and reset across restarts/instances. Google project quotas remain authoritative. A timeout/cancel cannot guarantee Google has stopped processing the request.

Troubleshooting: missing keys return a configuration error; rejected keys/permissions return a safe authentication/configuration message; unavailable models return a model error; HTTP 429 means wait for rate/daily quota reset without upgrading; downtime/timeouts require a later manual retry. Invalid JSON, incomplete output, unsafe edits or schema violations create no report or patch. No repeated automatic requests are sent.

## One controlled live test (prepared, NOT executed)

1. Confirm the project is Free tier, billing is disabled, and the selected model still has a free tier. Add your key privately as above. Obtain explicit approval for this single request before proceeding.
2. Run `npm run dev`, open `http://localhost:3000/dashboard/new`, and enter the workspace token if configured. Upload a small `average.py` containing:

```python
def average(values):
    return sum(values) / len(values)
```

3. In **What went wrong?**, enter: `average([]) raises ZeroDivisionError. Intended behavior: raise ValueError("empty input") for an empty list. Suggest a minimal fix and explain the evidence.` Select Python, review the sharing consent, and click **Analyze Bug once**. Do not retry automatically.
4. Expected browser request: one authenticated `POST /api/analyze` with `{files:[{path:"average.py",content:...}], language:"python", error:..., consent:true}`. The server makes one Gemini `generateContent` request with the configured model, untrusted input JSON, system instructions and the report JSON schema. The key never goes to the browser.
5. Expected model structure: `errorSummary, suspectedRootCause, explanation, relatedFiles:[{path,lines}], changes:[{path,oldText,newText,explanation}], warnings, limitations`. The server validates this, derives corrected code/diffs, and returns `{report}` with provider/model, metadata, and **VERIFICATION_UNAVAILABLE** for Python. A plausible answer is not proof the fix works; inspect the evidence and minimal replacement.
6. Inspect the report, copy/download the proposed patch, and check Google AI Studio usage for the single request and unchanged Free tier. If quota/model access fails, stop and review configuration; do not enable billing. Live diagnosis quality and actual key/model access remain unverified until this procedure succeeds.

## Languages and verification

| Language   | Extensions                          | Verification in this phase                                  |
| ---------- | ----------------------------------- | ----------------------------------------------------------- |
| Python     | `.py`                               | Unavailable; isolated Python compiler/pytest runner planned |
| C++        | `.cpp`, `.cc`, `.cxx`, `.hpp`, `.h` | Unavailable; isolated compiler planned                      |
| Java       | `.java`                             | Unavailable; isolated javac/JUnit runner planned            |
| JavaScript | `.js`, `.jsx`, `.mjs`, `.cjs`       | TypeScript syntax/transpilation diagnostics only            |
| TypeScript | `.ts`, `.tsx`                       | TypeScript syntax/transpilation diagnostics only            |

Syntax checks do not perform type checking, resolve dependencies, execute code, establish security, or prove the bug is fixed. `NOT_TESTED`, `STATIC_CHECK_PASSED`, `STATIC_CHECK_FAILED`, `TEST_VERIFIED`, `TEST_FAILED`, and `VERIFICATION_UNAVAILABLE` are represented in the schema. The application cannot emit `TEST_VERIFIED` or `TEST_FAILED` from AI analysis. Those require future isolated test evidence. The server owns all verification statuses; the model response schema does not accept verification claims.

## Upload and patch security

Default hard ceilings (optional environment overrides can lower them):

| Variable                | Default / maximum                               |
| ----------------------- | ----------------------------------------------- |
| `BUG_MATE_UPLOAD_BYTES` | 1,048,576 compressed upload bytes               |
| `BUG_MATE_FILE_BYTES`   | 262,144 bytes per text file                     |
| `BUG_MATE_TOTAL_BYTES`  | 1,048,576 declared extracted/input bytes        |
| `BUG_MATE_MAX_FILES`    | 60 selected source/config files                 |
| `BUG_MATE_MAX_ENTRIES`  | 100 total ZIP entries, including excluded files |

Analysis JSON is bounded to 2 MiB; multipart uploads allow the compressed ceiling plus 16 KiB of framing. Error logs are limited to 20,000 characters. ZIP inspection has a five-second budget and a maximum declared compression ratio of 100:1. This intentionally rejects large repositories and archives containing oversized excluded assets; submit a small reproduction instead.

Archives reject traversal/absolute/Windows paths, duplicate case-insensitive paths, links/special entries, encryption, unsupported compression, excessive counts, and expansion limits. Accepted source entries are read with runtime byte limits, UTF-8/binary checks, and CRC verification. Hidden files, dependencies, build outputs, credential extensions, and unsupported files are excluded. Paths use a deliberately conservative ASCII allowlist; rename unsupported paths before submitting. Supported context includes package.json, tsconfig.json, pyproject.toml, requirements.txt, CMakeLists.txt, pom.xml, and build.gradle.

Known token patterns, private keys, sensitive assignments, authorization headers, and URL credentials are redacted best-effort on the server before provider calls. This is not a guarantee against secret disclosure: inspect source and logs before consenting. Redacted source files cannot receive patches, preventing downloads that accidentally replace real credentials with redaction markers.

Model edits must target distinct submitted source files and match one original text block exactly once. Unknown paths, ambiguous/no-op context, binary content, and potential secret-bearing corrections are rejected. Diffs are generated by the server, bounded by computation limits, and checked by applying them to the submitted text. No patch is applied to the local workspace or server filesystem. Model content is rendered as React text, never unsafe HTML. Prompt-injection instructions in comments/logs are data, and no model tools are enabled.

## API and deployment

- `GET /api/status`: non-secret provider configuration, upload ceilings, and capability status; uncached.
- `POST /api/upload`: one multipart `file`, source or ZIP; returns validated/redacted text and exclusions.
- `POST /api/analyze`: JSON `{files:[{path,content}], language?, error?, consent:true}`; returns `{report}` or a safe `{error:{code,message}}` envelope.
- Mutations require same-origin browser requests and the configured bearer access token. Server errors do not return provider bodies, keys, or complete submitted source. No source is logged by application code.

Vercel can use the Next.js preset with `npm ci` and `npm run build`. Set AI_PROVIDER, GEMINI_API_KEY, GEMINI_MODEL and BUG_MATE_ACCESS_TOKEN from the server variables above, keep the root at this repository, and use a current Node 22/24 runtime. API routes declare Node.js runtime and 15/60-second upload/analysis duration budgets. Choose a hosting plan supporting those budgets. Inputs remain below Vercel request ceilings. There is no persistent filesystem, Docker, or separate Phase 2 backend requirement. Monaco assets are copied to the same-origin public directory during postinstall.

The shared workspace token is an interim access gate, not multi-user authentication. Reports are never stored on the server or shared with other users by an API. Session storage is private to the browser context, but same-device users and browser session restoration remain under browser control. At most five reports are retained, trimmed around 1.5 million serialized characters; quota failures keep the report visible only in the current component. Clearing history removes stored code and reports. There is no PostgreSQL integration yet.

Analysis and uploads have instance-local request budgets (10 and 30 requests/minute). These are best-effort abuse protection only: serverless instances and restarts reset them. Before a public launch, enable deployment protection, keep Google billing disabled, and add and durable authenticated rate limiting. Do not expose the shared-token workspace as a public multi-tenant service.

No deployment is performed automatically. Owner approval is required.

## Architecture

```text
src/app/api/{analyze,upload,status}/    Lightweight server endpoints
src/app/dashboard/{new,history,results,settings}/
src/app/dashboard/investigations/[id]/ Preserved illustrative sample reports
src/components/                       Editor, results, history, provider status, UI
src/lib/engine/languages.ts            Extensible language registry and detection
src/lib/engine/{input,security,zip}.ts  Bounded validation, redaction and ZIP inspection
src/lib/engine/{schemas,report}.ts      Runtime schemas, patch validation and reports
src/lib/engine/http.ts                 Access gate, bounded request reads, error envelopes
src/services/ai/                       Provider factory, Gemini/OpenAI adapters, handler
src/services/debugging/                Syntax checks and future isolated-runner interface
src/services/storage/                 Session adapter and future owner-scoped DB interface
tests/fixtures/                        Five language examples and hostile ZIP builder
```

## Tests and local production

```sh
npm test
npm run typecheck
npm run lint
npm run build
npm run test:smoke
```

Use Node 24 for the built-in TypeScript test runner. Playwright starts a temporary production server on port 3100 with a **test-only** access token and an empty Gemini and OpenAI provider keys. Install Chromium (`npx playwright install chromium`), or select installed Edge in PowerShell with `$env:PLAYWRIGHT_CHANNEL='msedge'`. Browser tests cover real upload/API errors and test-only intercepted analysis for results, downloads, and session history. No mocked analysis handler exists in the application. Unit tests inject mocked HTTP/provider responses only in test code. These tests validate integration and safety, not real LLM accuracy.

For normal production locally, configure the environment, then run `npm run build` and `npm start` on port 3000. `npm run format` formats source. See VERIFICATION.md for the last checks actually run.

## GitHub workflow and next phase

Preserve the configured origin, run all checks, inspect staged paths, and commit focused changes; never force-push or stage `.env` files. Provider credentials are ignored by Git. Deployment is a separate approval step.

Next priorities: authenticated accounts, owner-scoped PostgreSQL storage with retention/deletion, durable rate limits and spending controls, a real-provider language evaluation suite, and independently isolated verification runners with resource/network restrictions and signed test evidence.

A scoped npm override keeps the TypeScript lint tooling on patched minimatch 11.x for GHSA-g3hv-75wg-m249. Remove it after upstream adopts a patched dependency range; recheck lint compatibility when updating the toolchain.
