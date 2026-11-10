# BUG MATE

**Stop Guessing. Start Debugging.**

BUG MATE is a developer-focused debugging workspace. This repository delivers Phase 1: a working Next.js foundation and a clearly labeled demonstration of the investigation workflow. It does not provide AI analysis or execute code.

## Implemented

- Responsive dark landing page, branded navigation, workflow and feature sections.
- Dashboard with sample investigations, language support, and honest capability status.
- Monaco editor for Python, C++, Java, JavaScript, and TypeScript; direct paste and language selection.
- Browser-local source-file opening and drag/drop, extension validation, 1 MB limit, empty/binary file checks.
- Error-context entry (20,000-character limit) and an Analyze Bug action explaining Phase 2 availability.
- Searchable, language-filtered sample history and sample result details with original/suggested code.
- Verification state designs, explicitly unverified examples, related files, and sample timelines.
- Dark/light appearance stored locally; provider status and future account information.
- Typed service boundaries for AI, debugging verification, and storage.

ZIP extraction, real AI, patch downloads, account authentication, persistent investigations, and execution/verification are **not implemented**. All history and results are hand-written demo data; sample patches are not verified.

## Stack and structure

Next.js App Router, React, TypeScript, Tailwind CSS v4, Lucide React, Monaco Editor, npm. Small accessible native UI primitives avoid an unnecessary component framework dependency; shadcn/ui can be added as more complex interactions are introduced.

```
src/app/                         Landing, shared layout, not-found
src/app/dashboard/               Overview and dashboard layout
src/app/dashboard/new/           Local editor and upload workspace
src/app/dashboard/history/       Searchable demo history
src/app/dashboard/investigations/[id]/  Sample results
src/app/dashboard/settings/      Preferences and configuration status
src/components/                  UI primitives and interactive modules
src/types/                       Investigation, language, patch, verification models
src/config/                      Languages and verification states
src/lib/                         Sample records and upload validation
src/services/{ai,debugging,storage}/  Future service interfaces
scripts/setup-monaco.mjs          Copies editor assets for same-origin loading
tests/                           Upload validation tests
```

## Install and run

Use Node.js 20.9 or newer (Node 24 recommended for the TypeScript test runner), and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Monaco assets are copied from the installed dependency during `postinstall`; code is never sent to an editor CDN. Production:

```sh
npm run build
npm start
```

## Environment and privacy

No environment variables or AI credentials are required. `.env.example` is a documentation template only. `.env*` is ignored except `.env.example`. Never put secret keys in `NEXT_PUBLIC_*` variables. Future provider integrations must use server-only environment variables.

Source code stays in memory in the current browser tab. Opening a file does not upload it. Leaving the editor or reloading clears its content. Theme preference is the only browser-local persisted setting. No code is executed, no uploaded dependencies are installed, and ZIPs are not extracted. Source contents must be treated as untrusted data, including any embedded instructions. A future analysis endpoint needs server-side limits, authentication, rate limits, and explicit provider data handling. Execution must use a separate isolated sandbox, not Vercel request handlers.

## Quality checks

```sh
npm run test
npm run typecheck
npm run lint
npm run build
```

`npm run test:smoke` runs Playwright against a production server at `http://localhost:3000` (start it first with `npm start`). Install Chromium once with `npx playwright install chromium`. Smoke coverage includes navigation, mobile overflow, editor input, local file validation, honest Phase 2 messaging, history filtering, sample reports, and theme preference.

## GitHub workflow

Work on a feature branch, run all checks, review `git diff`, and commit focused changes. Never commit `.env` or credentials. Open a pull request into `main`. No force-push is required. This workspace may need GitHub authentication and a private `bug-mate` remote before the first push; inspect `git remote -v` before connecting an existing repository.

## Vercel deployment

Deployment requires owner approval. Import the GitHub repository into Vercel, select the Next.js preset, keep the root at this project, use `npm ci` to install and `npm run build` to build. No external backend, Docker, or persistent filesystem is needed. The `postinstall` step packages local Monaco assets. No environment variables are needed in Phase 1. Validate preview deployment navigation and editor asset loading before promoting to production.

## Phase 2 priorities

1. Define structured analysis schemas, language-specific context and provider adapters on the server.
2. Add authenticated investigation persistence with deletion and retention controls.
3. Introduce minimal patch generation, reviewed downloadable diffs, and provenance.
4. Add secure ZIP inspection with path traversal, file-count, compression-ratio, and size limits.
5. Integrate isolated verification workers with explicit static-check/test evidence; never label an untested patch verified.
6. Add rate limiting, cost controls, provider failure handling, and language-specific evaluation fixtures.

Target project deadline: November 14, 2026. Phase 1 remains usable without a paid provider.

## Accessibility and local QA

Controls use native labels, visible focus outlines, status announcements, and reduced-motion support. History tables scroll inside their panels on small screens. The editor is keyboard-accessible through Monaco; use its accessibility help (Alt+F1) when focused. Local source files are read as text and never rendered as HTML.

For an installed Edge browser, smoke tests can use `PLAYWRIGHT_CHANNEL=msedge` instead of downloading Chromium (PowerShell: `$env:PLAYWRIGHT_CHANNEL='msedge'`).

## Dependency maintenance

A scoped npm override pins `@typescript-eslint/typescript-estree` to patched `minimatch` 11.x to address GHSA-g3hv-75wg-m249. This affects lint tooling. Keep lint validation when updating it, and remove the override once the upstream package ships a compatible patched dependency range. The installed ESLint 9 line is retained for Next.js configuration compatibility; review the next ESLint major with future toolchain updates.
