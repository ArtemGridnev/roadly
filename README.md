# Roadly

**Feature requests and a public roadmap, embedded right inside your product.**

Your users submit and vote on ideas through a widget that drops into any web app. You triage them on a drag-and-drop roadmap in a separate dashboard.

- Embeddable widget isolated in Shadow DOM, ships its own React, served from a CDN
- Two-step widget identity: works unsigned on paste, then upgrades to host-signed JWTs
- Multi-tenant: one deployment serves many isolated workspaces, and one account can run several
- NestJS on AWS Lambda + RDS, TypeScript end to end, one API contract shared by every app

![Submitting a request in the widget and moving it on the roadmap](docs/assets/demo.gif)

## Live demo

| | |
|---|---|
| **Acme Notes** (a fake customer app with the widget embedded) | https://d2szsppmfbziil.cloudfront.net |
| **Admin dashboard** | https://dxmgycutp1gv5.cloudfront.net |
| Demo login | `roadly@demo.com` / `mnE2zXXEuseq38T` |

1. Open Acme Notes, open the feedback widget, submit a request and vote on a few.
2. Sign in to the dashboard. Your request is in **Backlog**.
3. Drag it to **Planned**, then reopen the widget to see the new status.

_The demo account can't change workspace security settings. The first load can take a few seconds while the database wakes up._

_Not built yet: inviting teammates. Each workspace has one member for now, but the data model already supports several (`WorkspaceMember` is many-to-many)._

## What's interesting here

### Embedding in a page you don't control

The widget is a single `<script>` tag that runs on other companies' websites, so it can't assume anything about the host: no shared React, no predictable CSS, no `document.body` it owns.

- Built with Vite in library mode into one self-mounting bundle (~128 kB gzipped) that **ships its own React**
- Renders inside **Shadow DOM**, so host styles can't break it and its styles can't leak out
- TanStack Query instead of Redux to keep the bundle lean; the dashboard, which has no such limit, uses Redux Toolkit
- Themeable through `Roadly.init({ theme })`

### Trusting a user you never authenticated

The widget runs inside someone else's app, so Roadly never sees a login. The host just tells us who the user is. Trusting that blindly would let anyone holding the public widget key impersonate any user.

Roadly uses a **two-step install**:

1. **Paste and it works:** the host passes `{ id, name, email }` and gets a short-lived session token. This is fine for trying it out, but the identity is unverified and labeled that way in the dashboard.
2. **Secure step:** the host's backend signs a JWT with a per-workspace secret. Once a signed token has been seen, the workspace can **require** signed identity, and unsigned sessions end on their next request.

Details: HS256 pinned, `exp` at most 1h away, secrets AES-256-GCM encrypted at rest, rotation with a 24h grace period, bearer tokens kept in memory rather than cookies (browsers block third-party cookies).
→ [ADR 0004](docs/adr/0004-widget-identity.md)

## Architecture

```mermaid
flowchart LR
  subgraph Customer["Customer's product (e.g. Acme Notes)"]
    Host[Host app] -->|Roadly.init| Widget[Widget<br/>Shadow DOM]
    HostBE[Host backend] -.->|signs JWT| Host
  end
  CDN[CloudFront<br/>widget.js] --> Widget
  Agent[Product owner] --> Dash[Dashboard SPA]
  Widget -->|x-widget-key + session token| APIGW[API Gateway]
  Dash -->|cookie + x-workspace-id| APIGW
  APIGW --> API[NestJS API<br/>on Lambda]
  API --> DB[(PostgreSQL<br/>RDS)]
```

pnpm + Turborepo monorepo:

- `apps/widget`: the embeddable widget · `apps/dashboard`: the admin SPA · `apps/api`: NestJS + Prisma
- `apps/demo-host`: Acme Notes, a Next.js app that embeds the widget the way a customer would
- `packages/shared`: types and zod schemas used by all of the above

## Tech stack

| | Stack | Notable choice |
|---|---|---|
| **Widget** | React, TanStack Query, Radix (unstyled) + Tailwind, Vite library mode | Shadow DOM, ships its own React |
| **Dashboard** | React, Redux Toolkit + RTK Query, React Router, shadcn/ui, dnd-kit, TanStack Table, react-i18next (EN/HE, RTL) | |
| **API** | NestJS, Prisma, PostgreSQL | |
| **Shared** | TypeScript + zod | One API contract for every app |
| **Demo host** | Next.js | |
| **Infra** | AWS Lambda + API Gateway, RDS, CloudFront | |
| **Tooling** | pnpm workspaces, Turborepo, Jest (API e2e), Vitest, Playwright | |

## Run it locally

Requires Node 20+, pnpm and Docker.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env                 # then fill in the secrets
cp apps/dashboard/.env.example apps/dashboard/.env
cp apps/demo-host/.env.example apps/demo-host/.env.local
pnpm --filter @roadly/api db:up
pnpm --filter @roadly/api exec prisma migrate deploy
pnpm dev                                               # Postgres + every app
pnpm --filter widget build && pnpm --filter widget preview   # serves widget.js
```

| App | URL |
|---|---|
| API | http://localhost:3001 |
| Dashboard | http://localhost:5173 |
| Widget bundle | http://localhost:4173/widget.js |
| Widget playground | http://localhost:5175 |
| Acme Notes | http://localhost:3000 |

Then sign up in the dashboard, create a workspace, and fill in `apps/demo-host/.env.local`: the widget key from **Install → Connect**, and `http://localhost:4173/widget.js` as the widget URL.

Tests: `pnpm test` · `pnpm --filter @roadly/api test:e2e` (uses `apps/api/.env.test`) · `pnpm --filter widget test:e2e`
