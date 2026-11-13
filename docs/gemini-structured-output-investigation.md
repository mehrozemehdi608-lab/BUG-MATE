# Structured-output isolation — November 13, 2026

**Historical schema experiment:** both raw and projected Stage B requests were rejected with HTTP 400. The production adapter now uses JSON MIME-only output with a prompt contract and unchanged strict server validation. It no longer sends either schema snapshot. The next prepared single-request procedure is [the MIME-only Python investigation](live-investigation-and-deployment.md), which requires separate approval. The older schema comparisons below remain a record, not the current production workflow.

## Current provider projection after live Stage B rejection

Recorded results: minimal text generation and Stage A's tiny structured schema succeeded with HTTP 200. Stage B using the complete 1,340-byte strict schema failed with HTTP 400 / INVALID_ARGUMENT, with no allowlisted provider reason. These comparisons implicate the schema-bearing request but do not identify a particular rejected keyword. No live requests were made while implementing this projection.

`geminiResponseJsonSchema()` in `src/services/ai/gemini-schema.ts` now deterministically projects the original strict schema. Gemini receives [gemini-provider-response-schema.json](gemini-provider-response-schema.json), 981 compact bytes (359 bytes / about 26.8% smaller). The original [gemini-response-schema.json](gemini-response-schema.json), 1,340 bytes, remains the application schema snapshot. Both have the same 19 schema nodes and depth 5. Reducing byte size does not establish a reduction in Google's compiled grammar states.

| Every emitted strict-schema keyword | Google documented handling                                              | Provider projection                                                        |
| ----------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `$schema`                           | JSON Schema dialect annotation; not an enumerated generation constraint | Omit metadata; no claim it caused rejection                                |
| `type`                              | Supported                                                               | Preserve                                                                   |
| `properties`                        | Supported                                                               | Preserve every name and recursive structure                                |
| `required`                          | Supported                                                               | Preserve every required field and order                                    |
| `additionalProperties`              | Supported                                                               | Preserve false for every report object                                     |
| `items`                             | Supported                                                               | Preserve every nested array item schema                                    |
| `minimum`                           | Supported inclusive bound                                               | Preserve 1 for line integers                                               |
| `maximum`                           | Supported inclusive bound                                               | Preserve MAX_SAFE_INTEGER for line integers                                |
| `minItems`                          | Supported/enforced                                                      | Preserve minimum limitations count                                         |
| `maxItems`                          | Supported/enforced                                                      | Preserve every existing array bound                                        |
| `minLength`                         | Documented unsupported/ignored during constrained decoding              | Omit only from provider view; original Zod still rejects empty strings     |
| `maxLength`                         | Documented unsupported/ignored during constrained decoding              | Omit only from provider view; original Zod still rejects oversized strings |

No exclusive bounds, optional fields, nullable types, enums, references, unions, patterns, uniqueItems or propertyOrdering are present in the current strict schema. No required fields, object nesting, types or semantic meaning are removed. Numeric/array bounds remain because they are supported; their complexity is an unproven hypothesis, not grounds for dropping them. The earlier exclusiveMinimum-to-minimum adjustment is retained unchanged. Unknown future keywords fail with UNSUPPORTED_PROVIDER_SCHEMA before SDK invocation instead of being silently discarded.

Google explicitly says string lengths are ignored rather than rejected, so removing them is not a proven fix for the observed 400. The projection gives a documented-keyword-only provider schema; only another authorized live comparison can establish acceptance. Strict aiReportSchema, exact replacement/path/diff checks and final report validation remain authoritative and unchanged. A JSON response that fits the provider schema but violates Zod is rejected, with no report or patch accepted.

### Smallest next comparison: Stage B-prime, not Stage C

With separate approval, repeat the previous Stage B exactly except use `geminiResponseJsonSchema()` instead of raw `z.toJSONSchema(aiReportSchema)`. Keep SDK 3.2.0, API v1, model gemini-3.5-flash-lite, private key and external runtime unchanged. Only JSON MIME type and the projected schema belong in generation configuration. No system instructions, investigation context, token override or other generation options.

Use the same prompt as the failed Stage B: `Generate a fictional debugging report about a Python function that divides by zero when averaging an empty list. Explain the suspected cause briefly. Use empty relatedFiles, changes, and warnings arrays. Include a limitation that no source was supplied and no code was executed. Include every required report field.`

Make at most one request with retries/continuation blocked by the transport guard, and validate successful JSON with the unchanged aiReportSchema. HTTP 200 plus Zod success establishes projected-schema acceptance at that moment, without proving any individual omitted keyword caused the old failure. Another 400 leaves supported numeric/array bounds, grammar complexity or a provider-side issue unresolved; authorize one isolated constraint comparison at a time before changing them. Do not run Stage C automatically.

## Earlier raw-schema audit and A/B/C design (historical)

No live request was made during this audit. Each proposed stage below requires separate explicit authorization. Keep the same private key, `gemini-3.5-flash-lite`, SDK 3.2.0, API v1, external execution environment, timeout, and one-request/no-retry transport protection. Do not automatically advance to another stage.

## Exact request and schema audit

The provider calls `models.generateContent` with JSON-encoded source/context as a user turn, existing untrusted-input system instructions, `responseMimeType: "application/json"`, `responseJsonSchema: z.toJSONSchema(aiReportSchema)`, and `maxOutputTokens: 8192`. SDK-only options disable automatic continuation and retries and impose a 45-second timeout/abort signal. The serialized request includes `contents`, `systemInstruction`, and `generationConfig`; the schema and MIME type are inside `generationConfig`. It does not send candidateCount, sampling overrides, responseSchema, tools, or prefilled model turns.

The exact post-fix schema is [gemini-response-schema.json](gemini-response-schema.json). It is 1,340 bytes compact, with 19 schema nodes and maximum schema-node depth 5 (root = 1). The previous compact schema was 1,349 bytes. Size and depth do not establish that Google's grammar compiler will accept or reject it.

| Item            | Finding                                                                                                                                                                                                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Numeric bounds  | `.int().positive()` emitted `exclusiveMinimum: 0`, outside Google's explicitly documented numeric subset. `.int().min(1)` now emits supported `minimum: 1` with identical accepted integer values. `exclusiveMaximum` was absent. Historical rejection of this keyword is not proven. |
| Required fields | All seven root fields are required: errorSummary, suspectedRootCause, explanation, relatedFiles, changes, warnings, limitations. Nested object fields are also required.                                                                                                              |
| Objects         | Three object schemas (root and two array-item objects), each with additionalProperties false; strict Zod checks retained.                                                                                                                                                             |
| Arrays          | Related files <=20; lines <=30 per file; changes <=5; warnings <=20; limitations 1–20. These documented bounds are retained. Their compiler-state cost is a hypothesis, not a proven failure.                                                                                         |
| Strings         | Existing minLength/maxLength are retained. Google documents these as ignored during request normalization/constrained decoding, not a reason to remove strict Zod checks.                                                                                                             |
| Other keywords  | $schema declares draft 2020-12; types, properties, required, items and additionalProperties remain. No refs, recursive definitions, anyOf, enum, pattern, uniqueItems, exclusiveMaximum, or propertyOrdering are emitted.                                                             |
| Ordering        | Stable property insertion order matches required order. No model-specific requirement for a propertyOrdering parameter was established. No speculative ordering field was added.                                                                                                      |
| Output tokens   | 8,192 is below the documented 65,536 model ceiling; exact output completeness still needs live evidence.                                                                                                                                                                              |
| Security        | Source consent/redaction, path restrictions, unique replacements, generated diff/application checks, strict runtime report validation, and honest verification remain intact.                                                                                                         |

Sources: [Google structured output subset and complexity](https://ai.google.dev/gemini-api/docs/structured-output#json-schema-support), [model capabilities](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite), [API versions](https://ai.google.dev/gemini-api/docs/api-versions), [Gemini 3 migration rules](https://aistudio.google.com/docs/whats-new-gemini-3.6#migrate-to-gemini-3-5-flash-lite). The numeric normalization removes a documented-subset gap without proving it caused the old 400. Do not call the full request fixed until a controlled live request succeeds.

## Stage A: tiny structured response (next proposed request)

Prompt: `Return a JSON object whose status is OK.`

Only add these generation settings to the previously successful minimal request:

```json
{
  "responseMimeType": "application/json",
  "responseJsonSchema": {
    "type": "object",
    "properties": { "status": { "type": "string", "enum": ["OK"] } },
    "required": ["status"],
    "additionalProperties": false
  }
}
```

No system instructions, source code, debugging context, explicit output cap or other generation controls. Require HTTP success, STOP, valid JSON, exactly one status property and value OK. This is a diagnostic response, never an investigation result.

- Success establishes basic JSON MIME/JSON Schema support for this key/model/version at that time.
- Failure reproduces the problem without the large report schema or debugging content. Inspect allowlisted provider codes; do not blame the full schema or retry.

## Stage B: actual report schema with short harmless prompt

Only if A succeeds and B receives separate authorization: use exactly the same two generation settings, replacing the tiny schema with the current `z.toJSONSchema(aiReportSchema)` snapshot. No system instructions or extra generation parameters.

Prompt: `Return a hypothetical debugging report about an empty-list average error. Describe the suspected division by zero briefly. Use empty relatedFiles, changes, and warnings arrays. Include a limitation that no source was supplied and no code was executed. Include all required report fields.`

Validate the resulting JSON with the existing aiReportSchema. No submitted paths or patches exist in this probe.

- A succeeds/B fails: report-schema shape or constraints become the primary differential; this does not identify one keyword.
- B succeeds: the exact schema is accepted in isolation, but source/path/patch correctness and full request compatibility are still unproven.
- HTTP 200 with invalid/incomplete JSON is not success: retain strict validation and inspect the safe failure stage.

## Stage C: full existing investigation

Only if B succeeds and C receives separate authorization: submit the harmless Python average example through BUG MATE's existing workflow, using the current schema, system instructions, 8,192-token cap, and safety checks.

- B succeeds/C fails: the remaining difference includes instructions, source/context and additional request controls. Isolate those individually only under further authorization; do not assume the schema or key is at fault.
- C succeeds: require report Zod acceptance, meaningful diagnosis, exact safe patch application, correct diff, UI display and Python verification unavailable. Only then is this controlled investigation complete.

Stop after each single authorized request. Do not switch model/version, enable billing, retry, or run the next stage automatically.
