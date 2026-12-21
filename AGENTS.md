# Goldirham

Investment research demo built with Next.js 16 App Router, React 19,
strict TypeScript, Tailwind CSS 4, and lightweight-charts 5.

## Layout and conventions

- `app/` contains routes, including asset and category pages.
- `components/` contains reusable UI and charts; use PascalCase component names.
- `lib/assets.ts` and `lib/categories.ts` define the catalog; reuse their helpers.
  Scored assets and their theses live in `lib/research-assets.ts`.
- `lib/market.ts` provides simulated market data; keep simulated and live data
  clearly distinguished in the UI.
- Follow existing double quotes, semicolons, and the `@/*` root import alias.
- Tailwind 4 loads the existing theme via `@config` in `app/globals.css`.
  Keep element resets in `@layer base` so they do not override utility classes.
- The Next ESLint glob adapter is scoped to plugin 16.4.5. Recheck it when updating
  Next lint tooling; see `docs/security/dependency-advisory.md`.
- Read the relevant installed Next.js docs under `node_modules/next/dist/docs/`
  before changing framework behavior.

## Verified local checks

Run from this repository in PowerShell with dependencies installed:

```powershell
npm.cmd run lint
& '.\node_modules\.bin\tsc.cmd' --noEmit --incremental false
```

CI and this machine's system Node both run Node 22. Run `npm.cmd test` for the mocked market-data
regression suite, and `npm.cmd run build` for the production build.
After building, run `npm.cmd run test:smoke` for production routes and disclosures,
and `npm.cmd run test:browser` for the Playwright suite. On a new machine or after a
Playwright upgrade, install its browser with
`node node_modules/@playwright/test/cli.js install chromium`.
On Windows, npm links `node_modules/fast-glob` to `tools/next-eslint-glob` with an
absolute junction. After the checkout moves, lint fails with
`Cannot find module 'fast-glob'`; repoint the link from the repository root:

```powershell
cmd /c "rmdir node_modules\fast-glob && mklink /J node_modules\fast-glob %CD%\tools\next-eslint-glob"
```
On Windows, the smoke test skips the `/asset/nvda` 404 check because NTFS
serves the prerendered page case-insensitively; Linux CI runs it.
For UI changes, also exercise the affected page and interactions; lint and
TypeScript checks do not establish that the UI works.

## Research and diagnostics

- Omit `Asset.research` until the reviewer, actual review date, supporting sources,
  and all three score rationales are known. Missing metadata must remain visibly
  unreviewed; never invent editorial attribution or citations. Check a real entry with
  `npm.cmd run research:record -- entry.json` before adding it.
- Omit `Asset.revisions` until a real change has been recorded with its date, author,
  summary, and sources. See `docs/research-tools.md`.
- Market failure logs must contain only structured provider/operation/reason/status
  fields and rejected-record counts. Do not log raw errors, request URLs, credentials,
  or response bodies. See `docs/quality-and-provenance.md`.

## Shared agent workflow

Read `E:\workspace\agent-homebase\PROJECT-WORKFLOW.md` for the shared workflow.
Use the globally available skills that match the task and the project checks below or above.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
