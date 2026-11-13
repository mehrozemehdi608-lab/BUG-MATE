# Tonight's release preparation — November 13, 2026

## Approved investigation completed — no repeat authorized

The prepared example succeeded in the preceding authorized test: exactly one real Google request, HTTP 200, valid JSON, strict Zod acceptance, submitted-path and patch checks, and a server-generated diff that applied exactly. The returned correction adds an empty-input ValueError guard. Python verification remained unavailable. This was the real backend pipeline with a one-request SDK transport guard, not a browser rendering check. No further AI request is authorized by this document.

The procedure below is retained for reference only. Do not repeat it without new explicit approval.

No live request is authorized by this document. Obtain separate explicit approval for exactly one request before clicking Analyze Bug or executing a diagnostic. Do not retry automatically.

Use the existing externally managed local server, confirm Settings shows gemini / gemini-3.5-flash-lite, and reload the workspace after it loads the current code. Do not start a duplicate server. Upload [average-live-test.py](average-live-test.py), select Python, and use this exact problem description:

```text
average([]) raises ZeroDivisionError. Required behavior: raise ValueError("empty input") for an empty list. Suggest the smallest justified fix and explain the evidence. No code has been executed by BUG MATE.
```

The uploaded source is a valid two-line function with four-space indentation. Enter the workspace token only if configured, review sharing consent, and after approval click Analyze Bug once. The existing pipeline sends JSON MIME-only generation with the report contract in system instructions. It sends no responseJsonSchema/responseSchema and has no alternate-model or automatic retry path.

Success requires HTTP 200, JSON parsing, original aiReportSchema acceptance, submitted-path and unique-replacement validation, server-generated diff/application checks, meaningful empty-input diagnosis and a patch raising ValueError("empty input"). Confirm the UI shows the real provider/model, correct comparison, copy/download content and Python VERIFICATION_UNAVAILABLE. AI suggestions are not runtime-tested fixes. A provider error, malformed JSON, missing fields, unsupported path or unsafe patch is failure; stop and inspect allowlisted diagnostics without another request. Do not invent or fill missing report fields.

## Deployment readiness findings

- Existing Node.js API routes declare maxDuration 60 seconds for analysis and 15 seconds for upload; the provider timeout is 45 seconds. ZIP/source processing is bounded and in memory. No uploaded code runs, and no persistent filesystem or database is required.
- Production requires a private BUG_MATE_ACCESS_TOKEN for both uploads and analysis. The checked local development file currently has no token; this is allowed only for local development. Configure a strong random token privately in Vercel before deploying. Never publish it or a provider key.
- Production Origin must exactly match the trusted request URL, with Host consistency; forwarded headers cannot grant access. The loopback authority correction is development-only. Production authentication/origin regressions pass offline; real hosting behavior needs deployment verification.
- History is temporary browser-session storage. Demo investigations remain separate illustrative results and do not invoke AI. No persistent accounts/database or isolated execution runner is claimed.
- Shared-token access and instance-local request budgets are suitable for a restricted MVP, not unrestricted public multi-user service. Keep Google billing disabled. Free quota and provider access must remain available. Deployment protection should remain enabled where supported.
- .env.local and other private environment files, node_modules, .next, generated Monaco assets and browser test artifacts are ignored. Postinstall recreates Monaco assets for the build. No recognizable literal secret was found among Git candidate files; this check is best-effort.

## Exact deployment sequence — prepared, not performed

1. Review the recorded successful local backend investigation above and final automated checks. Browser rendering of the live response was not independently checked; any new browser investigation or deployed AI smoke test needs its own approval. Do not repeat the completed request automatically.
2. Review the complete working tree in GitHub Desktop, including earlier origin/diagnostic work, the new JSON-mode change and documentation. Confirm no environment files or generated artifacts are selected. The owner commits/pushes after approval; no agent commit/push is authorized yet.
3. After separate deployment approval, import the updated GitHub repository into Vercel. Choose Next.js preset, root directory '.', Node.js 24.x, install command `npm ci`, build command `npm run build`, and default Next.js output settings. No custom start command, Edge runtime or Docker setup is needed.
4. Before the first deployment, set these server-only environment variables for Production and, if used, Preview:

   ```dotenv
   AI_PROVIDER=gemini
   GEMINI_MODEL=gemini-3.5-flash-lite
   GEMINI_API_KEY=<existing private key, enter only in Vercel>
   BUG_MATE_ACCESS_TOKEN=<new strong private workspace token>
   ```

   Do not use NEXT_PUBLIC_ for secrets. OPENAI_API_KEY is unnecessary; leave the legacy provider inactive. Optional upload limits may retain .env.example defaults. Do not enable Google billing or upgrade plans to bypass quotas. Choose a hosting plan for which this project is eligible; review free usage limits rather than assuming unlimited hosting.

5. Confirm the hosting plan supports the declared duration budgets and keep deployment protection enabled as appropriate. Deploy only after approval. Environment changes must be included in a new deployment.
6. First verify the deployed landing/dashboard/demo/history/settings and Monaco assets without AI calls. GET /api/status must expose only configuration metadata; unauthorized mutation requests must be rejected. Confirm valid origin behavior without changing production protections.
7. A deployed AI smoke test requires separate approval for its own single provider request. Check the real report and safe logs, then verify billing is still disabled. Until then, Vercel runtime/provider behavior remains unverified.

References checked for preparation: [Vercel Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), [function duration](https://vercel.com/docs/functions/configuring-functions/duration), [environment variables](https://vercel.com/docs/environment-variables), [deployment protection](https://vercel.com/docs/deployment-protection). No deployment action has been taken.
