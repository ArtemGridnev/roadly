## Application Building Context

Read the following files in order before implementing or making any architectural decision:

1. `context/project-overview.md` — product definition, goals, features, and scope
2. `context/architecture.md` — system structure, boundaries, storage model, and invariants
3. `context/ui-context.md` — theme, colors, typography, canvas design, and component conventions
4. `context/dashboard-pages.md` — admin dashboard pages, routes, guards, and workspace model
5. `context/code-standards.md` — implementation rules and conventions
6. `context/testing-strategy.md` — what to test, at which layer, and what not to test
7. `context/ai-workflow-rules.md` — development workflow, scoping rules, and delivery approach
8. `context/progress-tracker.md` — current phase, completed work, open questions, and next steps

Update `context/progress-tracker.md` after each meaningful implementation change.

If implementation changes the architecture, scope, or standards documented in the context files, update the relevant file before continuing.

## Commands

Turborepo pipelines, run from the repo root:
```bash
pnpm dev          # run all apps in dev mode
pnpm build        # build all apps
pnpm lint
pnpm type-check
pnpm test
```

Run a single vitest test file:
```bash
npx vitest run src/path/to/file.test.ts
```

### Environment variables

`apps/api` requires a `.env` (see `.env.example`):
- `DATABASE_URL` — Postgres connection string
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` — admin dashboard auth tokens
- `WIDGET_SESSION_SECRET` — widget session tokens
- `IDENTITY_SECRET_ENCRYPTION_KEY` — 32 bytes, base64; encrypts each Workspace's identity secret (`openssl rand -base64 32`)

Dev ports: dashboard `5173` (the API's default `DASHBOARD_URL` for CORS), widget dev harness `5175` (`strictPort` — fails instead of taking another port), widget preview `4173` (the Install snippet's `VITE_WIDGET_URL`), API `3001`.

`apps/demo-host` needs a `.env.local` (see its `.env.example`): `NEXT_PUBLIC_ROADLY_WIDGET_URL`, `NEXT_PUBLIC_ROADLY_WIDGET_KEY`, server-only `ROADLY_HOST_SECRET` (the Workspace's identity secret), and optional `DEMO_DASHBOARD_URL` / `_EMAIL` / `_PASSWORD` for the dashboard step of the demo box. Dev port `3000`.

`apps/widget` and `apps/dashboard` require `VITE_API_URL` — base URL of the API service. `apps/dashboard` also requires `VITE_WIDGET_URL` — URL of the hosted `widget.js`, used in the Install page snippet.

> Env var names above are inferred from `architecture.md` and not yet confirmed against a real `.env.example` — correct once that file exists.
