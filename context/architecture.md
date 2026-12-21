# Roadly — Architecture

## Repository Structure

Monorepo managed with **pnpm workspaces + Turborepo**.

```
roadly/
├── apps/
│   ├── widget/        # embeddable widget (self-mounting bundle)
│   ├── dashboard/     # admin dashboard (Vite SPA)
│   ├── demo-host/     # "Acme Notes", a fake customer app embedding the widget (Next.js)
│   └── api/           # NestJS backend
├── packages/
│   └── shared/        # shared types, API contracts, utilities
├── turbo.json
└── pnpm-workspace.yaml
```

- **Turborepo** orchestrates build/test/lint pipelines and caches task output, since the three apps build and test independently.
- **`packages/shared`** holds types shared between frontend and backend (request/vote shapes, API DTOs, enums like status columns) so the contract stays in one place.

> This file covers monorepo-level and cross-cutting architecture only. Each app documents its own internal folder structure and conventions in its own `README.md` (e.g. `apps/widget/README.md`), kept colocated with the code so it stays current as the app evolves.

## Stack

### Widget (`apps/widget`)

- React + TypeScript
- TanStack Query (see State Management below — no Redux, unlike the dashboard)
- Built with Vite in **library mode** to a single self-mounting bundle (IIFE/UMD)
- Ships its own React — cannot assume the host app has it
- Mounts into a host-provided container and renders inside a **Shadow DOM** for full style isolation from the host
- **Radix UI primitives (unstyled) + Tailwind CSS**, hand-styled — deliberately NOT shadcn/ui (shadcn assumes a global stylesheet and portals to `document.body`, which fights Shadow DOM)
- lucide-react icons
- react-hook-form + zod for the submit form
- Shares design tokens (colors, radius, spacing, Inter) with the dashboard via `packages/shared`, so it reads as the same product with a lighter, independent component layer
- Theme-overridable via the init `theme` option

### Admin Dashboard (`apps/dashboard`)

- React + TypeScript
- **Vite SPA** (client-side routing, no SSR)
- React Router (declarative routes via `createBrowserRouter`; guards are layout routes)
- Redux Toolkit + RTK Query
- shadcn/ui + Radix + Tailwind CSS, lucide-react icons
- dnd-kit for the drag-and-drop Roadmap Board
- @tanstack/react-table for request tables
- react-hook-form + zod for forms
- Framer Motion + tw-animate-css (the Tailwind v4 replacement for tailwindcss-animate) for motion, sonner for toasts
- react-i18next for UI text (`src/i18n/`), English and Hebrew; rules in `dashboard-pages.md` § Language

### Backend (`apps/api`)

- NestJS
- PostgreSQL + Prisma
- Modular structure: feature modules (requests, votes, auth, users) with services, controllers, DTOs, and guards

### Shared (`packages/shared`)

- TypeScript types and API contract definitions
- zod schemas reused across frontend validation and backend DTOs where practical

## State Management

Diverges by app: the widget ships its own React into host pages, where bundle size matters more than for the dashboard (precedent: widget already skips shadcn/ui too, see Stack above).

- **Dashboard:** RTK Query owns server state. Redux Toolkit slices own non-server client state (`workspaceSlice` — active workspace id, mirrored from the `/:slug` URL and sent as `x-workspace-id` by `prepareHeaders`). Roadmap sort, kanban/table view and the table's status filter live in URL search params, with the last-used values saved per workspace in `localStorage` (`useRoadmapSettings`). Drag state stays inside dnd-kit's `DndContext`, and column order is fixed by status.
- **Widget:** TanStack Query owns server state. No Redux — no non-server client state to justify it.
- Optimistic updates on upvote, so the count reflects immediately and rolls back on failure (both apps).

## Data Model

Multi-tenant: one shared deployment serves many customer businesses. See `docs/adr/0003-multi-tenant-workspace-model.md`.

- `Workspace` — id, name, slug, widgetKey (public key the widget sends at init to identify its tenant), requireSignedIdentity, identitySecret and previousIdentitySecret (encrypted) with previousIdentitySecretExpiresAt. One per customer business.
- `WorkspaceMember` — links an `Agent` to a `Workspace` it administers, `@@unique([workspaceId, agentId])`. A join table, not a direct FK, so one `Agent` can belong to multiple Workspaces.
- `Agent` — id, name, email (globally unique), password credential, language (`en | he`, null until first chosen; set at signup or via `PATCH /auth/me`), isDemo (default false, set only in the database). Admin dashboard-only; signs in; global identity, not scoped to a single Workspace.
- `Contact` — id, workspaceId, externalId (host-supplied id, found or created via `POST /widget/session/unsigned` at widget init (an existing Contact's name/email are never overwritten), unique per `(workspaceId, externalId)` — not globally, since two Workspaces' host apps can send the same externalId), name and email (nullable: a signed token may carry only `user_id`), emailVerifiedAt (set only when the token includes `email`). No per-Contact verified flag: whether something is verified depends on the session, see below. Widget-only; no credentials.
- `FeatureRequest` — id, workspaceId (denormalized for query/index simplicity), title, description, status, authorId (→ `Contact`; null when an Agent created it from the dashboard), createdAt
- `Vote` — contactId (→ `Contact`) + requestId (deleted with its `FeatureRequest`), with a **unique constraint on (contactId, requestId)** to enforce one vote per Contact per request at the database level. No `workspaceId` of its own — see ADR 0003 for why. The service-layer check ADR 0003 calls for is implemented: every vote operation first resolves the target `FeatureRequest` through `FeatureRequestsService.findOneForWorkspace`, so a vote can't be read/written against a feature request outside the caller's resolved Workspace.
- `Comment` — requestId, contactId (→ `Contact`), body, createdAt *(future — will need workspaceId too when built)*

Status is an enum: `BACKLOG | PLANNED | IN_PROGRESS | SHIPPED`.

## Auth

Four access modes, all resolved via guards on `apps/api/src/auth/guards/`, never via path/body params:

| Mode | Who | Mechanism | Guard |
|---|---|---|---|
| Public + workspace | Widget, read-only | `x-widget-key` header → `Workspace` | `AccessTokenAuthGuard` (`@WidgetAuth()` branch) |
| Public + workspace + contact | Widget, write | `x-widget-key` header + `Authorization: Bearer` session token → `Workspace` + `Contact` | same guard (`@WidgetAuth()` + `@RequireContact()`) |
| Agent + workspace | Dashboard, workspace-scoped resources | access-token cookie (`Agent`) + `x-workspace-id` header, checked against `WorkspaceMember` | `WorkspaceMembershipGuard`, applied via `@UseGuards()` per controller |
| Agent only | Dashboard, agent-scoped resources (`/auth/me`, `/workspaces` — results filtered by the Agent's memberships) | access-token cookie only | `AccessTokenAuthGuard` default path |

### Workspace resolution

- **Widget:** the `widgetKey` passed at `Roadly.init(...)` is sent as the `x-widget-key` header on every widget API call; the guard resolves it to a `Workspace` and attaches it to the request. Unknown/missing key → 401.
- **Dashboard:** the signed-in `Agent` sends the active `Workspace`'s `id` as the `x-workspace-id` header on every workspace-scoped call; `WorkspaceMembershipGuard` checks a `WorkspaceMember` row exists for that `(Agent, Workspace)` pair. Missing header → 400; agent not a member → 403 (not 404, so workspace existence isn't leaked to a non-member). If an `Agent` belongs to more than one `Workspace`, the dashboard sends whichever one is currently active in this header — the frontend UI for switching between them isn't built yet.
- Both guards attach the resolved `Workspace` to the request the same way (`request.workspace: { id }`), read via one shared `@CurrentWorkspace()` param decorator regardless of which path resolved it.
- Contact identity stays out of the widget: admin feature-request responses carry `author: { externalId, name, email, verified } | null`; widget responses are built by an allow-list DTO (`WidgetFeatureRequestResponseDto` copies each permitted field; list and create both use it), so no admin field — `authorId`, `author`, or anything added later — reaches the widget unless it's added there on purpose. The widget sees `isMine` / `hasVoted` instead. Shared `WidgetFeatureRequest` omits both, and widget e2e tests assert no author name or email ever appears.
- Widget lists: `GET /widget/feature-requests` leaves out Shipped requests (how to show them to Contacts is still open); `GET /widget/feature-requests/mine` (contact required) returns the Contact's own requests in every status for "My requests".
- Widget-facing and admin-facing routes live on separate controllers/route namespaces (`apps/api/src/widget/*` vs. the existing per-resource controllers, e.g. `contacts`, `feature-requests`) rather than mixed on one controller with per-method guards.

### Widget identity (Contact)

- **MVP:** the host app passes the current end user's id/name/email into `Roadly.init(...)`. The widget calls `POST /widget/session/unsigned` to find or create a `Contact` row keyed by that host-supplied id (stored as `externalId`, scoped to the resolved Workspace) and gets back `{ sessionToken, contactId }`, with no name, email or `externalId`. It holds the token in memory and sends it as a bearer token; on a 401 it refreshes once, sharing one refresh across concurrent requests, and retries. The token lasts 1h, is signed with `WIDGET_SESSION_SECRET` for its own audience, and is tied to one Workspace. The guard still looks up the Contact on each request, so deleting a Contact ends their session. `contactId` is only a cache key in the widget, not a credential. Identity is trusted as-is (identified but unverified), so in a Workspace that doesn't require signed identity, anyone who knows an `externalId` can act as that Contact unless that Contact has been verified. Documented as a deliberate trade-off.
- **Signed identity:** `POST /widget/session/signed` takes `{ token }`, a JWT the host's backend signs with the Workspace's identity secret. It's pinned to HS256 and needs `user_id` and `exp`, with at most 1h left; `name` and `email` are optional and a missing claim never overwrites a stored value. It finds or creates the Contact, sets `emailVerifiedAt` when `email` is present, marks the Workspace's `signedIdentityConnectedAt` if the current secret matched,, and returns the same session token with `verified: true`. The secret is generated by `POST /workspace-identity/secret`, shown once, and stored AES-256-GCM encrypted under `IDENTITY_SECRET_ENCRYPTION_KEY`; rotating keeps the previous one valid for 24h. Agents manage it through `GET`/`PATCH /workspace-identity` (`WorkspaceMembershipGuard`).
- **Enforcement:** with `requireSignedIdentity` on, the unsigned route returns 403 and the guard rejects any session token without `verified`, so unsigned sessions end on their next request. Reads that need no Contact still work. It can't be turned on until `signedIdentityConnectedAt` is set (409); rotating the secret clears it, so the new secret must work once first. Until it's on, any `externalId` still works on the unsigned route, including one that has signed in before. Admin feature-request authors carry `externalId` and `verified`. `verified` is `FeatureRequest.authorVerified`, set at creation from the session token, so it says whether this request was sent signed, not whether the Contact was ever verified.
- **Rate limits:** widget write routes use `WidgetThrottlerGuard`, tracking by IP + resolved Workspace. Per minute: `POST /widget/session/unsigned` and `/signed` 60 each, `POST /widget/feature-requests` 10, each of `POST` and `DELETE` votes 60. Counters are in memory, so limits are per API instance.
- **Widget side:** `Roadly.init` takes `getToken`, an async function returning a host JWT. When it's given, the widget always uses `/signed` and ignores `user`, and every refresh (on a 401) calls `getToken` again. If it throws or the token is rejected, the widget shows its usual errors and never falls back to `/unsigned`.
- **Dashboard:** the Install page's Secure step manages the secret and the requirement, and the request drawer labels requests sent without a signed session "Unverified" (see `dashboard-pages.md`).

### Admin dashboard auth (Agent)

- Self-built: JWT access tokens + refresh tokens, httpOnly cookies.
- **MVP:** a single role. Beyond authentication, `WorkspaceMembershipGuard` enforces workspace membership on workspace-scoped resources — an `Agent` can only view/change data within a `Workspace` they belong to. There are no global management routes: agents are created only via `POST /auth/signup`, and `/workspaces` only lists the Agent's own and creates new ones.
- **Demo agent:** the demo host shows the sign-in details of one Agent with `isDemo` set, so anyone can use it. `ForbidDemoAgentGuard` reads the Agent on each request and returns 403 when `isDemo` is set on the changes that would break the demo for the next visitor: `POST /workspace-identity/secret` (Acme Notes signs with that secret) and `PATCH /auth/me` (a saved language would carry over). Everything else, including creating Workspaces and editing requests, stays allowed. The dashboard keeps a demo agent's language in the browser only and disables the secret button with a note.
- **Demo reset:** `src/demo-seed/` replaces one Workspace's requests, contacts and votes with fixed demo data (`demo-data.ts`), dated relative to the run. It refuses a Workspace that has no `isDemo` member. Contacts in the data are updated in place, so demo-host sessions survive; the rest are deleted. It runs as its own Lambda, `roadly-demo-reset`, from the API image (`dist/demo-seed/lambda.handler`), and locally with `pnpm --filter @roadly/api seed:demo`. Both read `SEED_WORKSPACE_SLUG`.
- **Future:** role-based guards (admin vs. regular) restrict admin-only actions once multiple roles exist.

### Demo host (`apps/demo-host`)

- Next.js App Router. A fake customer SaaS ("Acme Notes") that embeds the widget the way a customer would: only through the hosted `widget.js` and `Roadly.init`, with signed identity from its own `/api/roadly-token` route. It imports nothing from `apps/widget` or `packages/shared`.
- Exempt from the Tailwind/no-CSS-files rule in `code-standards.md`: it's a stand-in for a customer's app, styled with one plain `globals.css`.

## Widget Embedding Model

- Host app includes the bundled script and calls `Roadly.init({ container, user, getToken, theme, language })`, with `user` or `getToken` or both.
- The widget self-mounts into the given container and renders inside a **Shadow DOM** for style isolation.
- `Roadly.shutdown()` unmounts the widget and drops its session and cache, for the host's sign-out. Calling `init` again before `shutdown` logs an error and does nothing; after it, `init` reuses the container's shadow root.
- `theme: 'light' | 'dark' | 'auto'` (default `'auto'`, follows host `prefers-color-scheme`). No in-widget theme toggle.
- `language: 'en' | 'he'` (default `'en'`). The host decides, with no in-widget picker and nothing saved. Hebrew mirrors the widget on its own root, not on the host's `<html>`.
- Backend exposes a public API surface for the widget (list requests, submit, vote) distinct from the authenticated admin API.

### Shadow DOM constraints (must design around from the start)

- **Tailwind CSS is injected into the shadow root**, not `document.head` — the build inlines the widget CSS and mounts it inside the shadow tree at init, or the classes won't apply.
- **Radix portalling components** (dropdowns, popovers, tooltips) must portal into a container *inside* the shadow root via Radix's `container` prop — the default `document.body` target sits outside the shadow tree and loses all styling. This is the main reason the widget can't reuse dashboard components as-is.
- **Fonts** (`@font-face` for Inter) must be made available to the shadow tree.
- Toasts/overlays, if used in the widget, follow the same in-shadow-root container rule.

## API Surface (high level)

- **Public (widget):** list requests, submit request (casts the author's vote), upvote / remove own vote — scoped to the identity passed by the host.
- **Admin (dashboard, authenticated):** manage requests, change status, (future) comments.
- **Health (public):** `GET /health` returns `{ status: 'ok' }` without touching the database; `GET /health/db` runs `SELECT 1` and returns the same, or a 500 if the database is unreachable. Used to wake a scaled-to-zero database.

## Build & Deploy (planned)

- Turborepo pipelines: `build`, `dev`, `lint`, `test`, `type-check`.
- Widget builds to a static bundle served from a CDN-friendly URL.
- Dashboard builds to static assets (Vite).
- API deployed as a Node service with a managed Postgres instance: `pnpm build`, then `pnpm start:prod` (`node dist/main`). Set `TRUST_PROXY` to the number of proxies in front of it (usually `1` on a PaaS) so rate limiting sees client IPs; unset trusts none.
- Database migrations: `src/migrate.ts` runs `prisma migrate deploy`. It is meant to run as its own Lambda from the API image (`dist/migrate.handler`) and reads `DATABASE_URL`.