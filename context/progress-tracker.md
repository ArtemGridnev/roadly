# Progress Tracker

Update this file whenever the current phase, active feature, or implementation state changes.

## Current Phase

- Admin Dashboard, on `feat/dashboard-workspace-switcher`. Widget feature set is complete. Dashboard has routing, guards 1–4, the standalone shell, sign up, sign in, and onboarding with the create-workspace form; `/onboarding` has its own sign-out button. Workspace pages sit in the app shell (sidebar + top bar) and are still placeholders.

## Current Goal

- Widget identity in five PRs (`docs/adr/0004-widget-identity.md`): 1 rate limits (done), 2 session token (done), 3 signed identity API (done), 4 signed identity in the widget (done), 5 two-step Install page (done).

## Completed

- **Form length limits (`fix/monorepo-form-length-limits`)**:
  - `packages/shared` exports the limits (`FEATURE_REQUEST_TITLE_MAX`, `FEATURE_REQUEST_DESCRIPTION_MAX`, `NAME_MAX`, `EMAIL_MAX`, `PASSWORD_MAX`, `ID_MAX`) and the zod schemas use them in `.max()`. The API doesn't import `packages/shared`, so its `@MaxLength` values repeat the numbers.
  - Widget new-request form and dashboard request, signup and create-workspace forms show a "too long" message for `too_big` errors. Widget send errors are split: no response says check your connection, 429 says wait a minute, any other status says something went wrong on our side.
  - `PASSWORD_MIN` (8) replaces the `8` in the zod schemas, the signup password rules and the password copy (`{{min}}`). The workspace slug schema now matches the API (`SLUG_MIN` 3, `SLUG_MAX` 40, `SLUG_PATTERN`), the dashboard `slugify` cuts at `SLUG_MAX`, and the form shows the URL rules for a non-empty invalid slug without sending it. Reserved slugs are still checked only by the API.
  - Tests: widget 2 (too-long title, 429) and the 500 test now expects the server wording; dashboard 3 (too-long request title, too-long signup password, invalid slug not sent). Each failed with its check removed.

- **Input length limits (`fix/api-input-length-limits`)**:
  - `@MaxLength` on every user-typed string in the API DTOs: feature request `title` 200 and `description` 5000 (admin and widget), names 100 (Agent, Workspace), emails 254 (Agent, login, Contact), passwords 128 (signup, login), vote `contactId` 255. DTO layer only: no column limits in the schema.
  - Tests: 1 e2e (widget `POST /widget/feature-requests` rejects a 5001-character description). It failed with the limit removed.

- **Migration handler (`feat/api-migrate-lambda`)**:
  - `apps/api/src/migrate.ts` is a Lambda handler that runs `prisma migrate deploy` and fails the invocation if it fails. `dotenv` is now a production dependency because `prisma.config.ts` imports it.
  - Checked by hand on macOS from a `pnpm deploy --prod` output against a temporary in-process Postgres (PGlite) (all migrations applied, repeat run is a no-op, unreachable database rejects).
  - The API image sets `PRISMA_CLI_BINARY_TARGETS=linux-arm64-openssl-3.0.x`, because the Debian build stage otherwise installs an engine that can't run on Amazon Linux. ARM Lambdas only. Checked in the built ARM image with a read-only filesystem and a non-root user against Postgres 16. Not deployed.

- **Demo data reset (`feat/api-demo-reset`)**:
  - `apps/api/src/demo-seed/`: `seedDemo(prisma, slug)` replaces the Workspace's requests, contacts and votes with `demo-data.ts` (25 contacts incl. Alice/Bob/Carol, 21 requests, 234 votes), dates relative to the run, in one transaction. Refuses a Workspace with no `isDemo` member. Lambda handler and `seed:demo` script both read `SEED_WORKSPACE_SLUG`.
  - Tests: 3 e2e (replaces data and is repeatable, refuses a non-demo Workspace, leaves other Workspaces alone). The refusal test failed with the check removed.
  - Deployed as Lambda `roadly-demo-reset` (API image `roadly-api:demo-reset-20261216`, command `dist/demo-seed/lambda.handler`, `roadly-api`'s VPC). Run once on `acme-notes`; checked through the admin API and widget sessions for Alice and Bob. Steps in `apps/demo-host/README.md`. Not scheduled.
  - The widget votes rate-limit e2e test failed in 2 of 5 full-suite runs and passed alone; unrelated to this change (the seed spec sends no HTTP), still flaky.

- **Demo agent restrictions (`feat/api-demo-agent-restrictions`)**:
  - `Agent.isDemo` (default false, set only in the database) is in `AgentResponseDto`. `ForbidDemoAgentGuard` reads the Agent and returns 403 to a demo agent on `POST /workspace-identity/secret` and `PATCH /auth/me`. Creating Workspaces, the signed-identity switch and request/contact changes stay allowed; demo data isn't reset.
  - Dashboard: a demo agent's language choice stays in `localStorage` (no `PATCH /auth/me`), and the secret button is disabled with a note. The demo agent's saved `language` is set to null so the browser's choice wins on reload.
  - Tests: 3 API e2e (403 on both routes with nothing changed, `/auth/me` reports `isDemo`) and 2 dashboard (language not saved, secret button disabled). Each 403/UI test failed with its check removed.
  - Rollout (set the flag, clear the language) is in `apps/demo-host/README.md`.

- **Demo host app (`feat/demo-host-acme-notes`)**:
  - New `apps/demo-host` (Next.js 16, App Router): "Acme Notes" embeds the hosted widget through `<script src>` + `Roadly.init` with `getToken` only. Users Alice, Bob and Carol are hard-coded; the current one is an `acme_user` cookie set by a server action, with no cookie meaning Alice. Switching user remounts the widget component, which calls `Roadly.shutdown()` and `init` again.
  - `GET /api/roadly-token` returns a plain-text HS256 JWT signed with `jose` and `ROADLY_HOST_SECRET`: `{ user_id, name, email }`, 5 min expiry. The API reads `user_id`, not `sub`. A "Roadly demo" box at the top explains the page in three steps: open Feedback, switch user (the switcher lives here; the header shows the current user), and open the dashboard with its sign-in details (only when `DEMO_DASHBOARD_*` are set).
  - `turbo.json` build outputs include `.next/**` (minus cache). One Vitest test for the token claims, algorithm and expiry. Browser-checked against the deployed API: signed sessions created for Alice and, after switching, Bob.
  - Deployed like `roadly-api`: Docker image (Next.js standalone + Lambda Web Adapter) on Lambda behind an HTTP API Gateway, with CloudFront in front at https://d2szsppmfbziil.cloudfront.net. CloudFront sends `X-Forwarded-Host` so Next.js accepts server actions. Redeploy steps are in `apps/demo-host/README.md`. Browser-checked on the deployed URL.
- **Database warmup (`feat/dashboard-db-warmup`, stacked on `feat/api-lambda-deploy`)**:
  - The dashboard calls `GET /health/db` once on load, before the first render and on any page, to wake a scaled-to-zero database. Fire-and-forget: failures are ignored.

- **Health endpoints (`feat/api-lambda-deploy`)**:
  - Public `GET /health` (`{ status: 'ok' }`, no database) and `GET /health/db` (`SELECT 1`, 500 if the database is down), in a new `HealthModule`. The Nest boilerplate `AppController`/`AppService` (`/health` returning `Hello World!`) is removed.

- **Widget integration and browser tests (`chore/widget-tests`)**:
  - The widget gets a test stack: Vitest + Testing Library in a separate `vitest.config.ts` (the protected `vite.config.ts` is untouched), helpers in `src/test/` (`mockApi`, fixtures, `openWidget`), and a `test` script, so `pnpm test` runs it.
  - 15 tests: requests list (sort, empty, retry), My requests (shipped requests listed but not votable, empty), voting (optimistic count, un-vote, rollback on failure), new request (validation, trimmed send shown in My requests, send failure, identify failure), session (one new session and retry on 401, a fresh `getToken` call on each renewal), details (open, Escape returns focus).
  - Each test failed with the code it protects broken. `setActiveTab('mine')` after sending is a no-op today (the form opens only from My requests), so nothing tests it.
  - Playwright, the first browser e2e layer (`apps/widget/e2e/`), runs the built `widget.js` on a fake host page with the API faked through `page.route`. 3 tests: mounts styled in a shadow root with host rules kept out and widget CSS kept in (including the hoisted `@property` rules that borders depend on), `getToken` wins over `user`, and a second `init` is ignored while `init` after `shutdown` mounts again. Each failed with the code it protects broken. `pnpm test:e2e` now also runs them.

- **Trim low-value tests (`chore/trim-low-value-tests`)**:
  - Removed tests for removed routes, duplicate "rejects unknown fields" checks (kept in feature requests), most slug-format cases, the agents e2e file, and dashboard tests for styling, history, mobile sidebar, Hebrew plurals, URL-settings edge cases and four theme cases. No application code changed.
  - e2e 213 → 190, dashboard 114 → 98. `workspace-identity.e2e-spec.ts` (untouched) failed once in 2 of 10 full e2e runs and never on its own; not investigated yet.

- **Shared confirm dialog (`refactor/dashboard-confirm-dialog`, stacked on `feat/dashboard-install-secure-step`)**:
  - New `components/ConfirmDialog.tsx` (title, description, confirm label, optional cancel label and variant; opened by `trigger` or controlled with `open`/`onOpenChange`). Delete request, discard changes in `Drawer`, rotate secret and require signed identity use it; nothing outside it imports the alert dialog parts. No behavior change: dashboard 114/114, type-check and lint clean.

- **Two-step Install page (`feat/dashboard-install-secure-step`)**:
  - Install page is now 1. Connect and 2. Secure, each with sub-step headings and a status tag beside the title from `GET /workspace-identity`, refetched on tab focus (`setupListeners` added to the store; only endpoints that opt in refetch).
  - Secure: a warning alert on the risk; Generate secret shows it once in a dialog, Rotate asks first; a note that any language and JWT library works; the install command, a Node token-route sample and the `getToken` snippet each in their own block; Require signed identity switch, disabled until signed identity has worked (with an info alert saying why), and turning it on or off asks first.
  - New `CodeBlock`: Copy inside the block, syntax highlighting via `prism-react-renderer` (added) mapped to Tailwind classes for light and dark. shadcn `Switch` and `Alert` (with a `warning` variant) added. The snippet comments explain `theme` and `language` values.
  - Request drawer: "Unverified" badge and note for requests sent without a signed session; falls back to `externalId` without a name and drops the `mailto:` without an email (fixes `mailto:null`).
  - Dashboard 114/114 (14 Install tests, 1 new drawer test; five tests that waited for the old "Snippet" heading now wait for "1. Connect"). Removing the switch's disabled state, either confirmation, the verified check, or the empty-line fix in highlighting each fails a test. Browser-checked in headless Chromium against a real API: fresh state, secret dialog, signed and unsigned sessions flipping both tags, enforcing (unsigned route then 403), the drawer label, dark mode, Hebrew RTL on a phone. Type-check clean, lint shows only existing warnings.

- **Signed identity in the widget (`feat/widget-signed-identity`)**:
  - `RoadlyInitOptions` gains `getToken?: () => Promise<string>`, and `user` becomes optional; `init` needs one of them. `getToken` wins when both are given, so the Secure step is only "add `getToken`". The session client takes a signed or unsigned identity; a signed refresh calls `getToken` and then `/signed`, sharing one call across concurrent requests. No fallback to unsigned and no read-only mode: a failed sign-in shows the existing errors. The provider runs the first sign-in in a plain effect with `useState`; `useIdentify` (a mutation used only as a state holder) is gone.
  - `Roadly.shutdown()` unmounts, clears the query cache and empties the shadow root; `init` then works again in the same container. A second `init` without `shutdown` logs an error.
  - Dev harness takes `?token=` (and `?widgetKey=`) to sign in with a host JWT.
  - The widget has no test stack. Checked with throwaway scripts against a running API: the real session client (getToken on 401, one shared getToken call, sync and async throws, wrong secret 401, unsigned 403 under enforcement, signed request shows `verified`), and headless Chromium over CDP for init, shutdown, re-init, `getToken` winning over `user`, and the error state. Type-check, lint and build clean.

- **Signed identity API (`feat/api-signed-identity`)**:
  - `POST /widget/session/signed` takes a host JWT (HS256 only, `user_id` and `exp` required, valid for at most 1h, `name`/`email` optional) and returns a verified session. Missing claims never overwrite stored values. `Contact` gains `emailVerifiedAt`, and `name`/`email` become nullable. There's no per-Contact verified flag; `Workspace.signedIdentityConnectedAt` records that a token signed with the current secret has worked, and rotation clears it.
  - Agent routes: `GET /workspace-identity` (`widgetConnected`, `signedIdentityConnected`, `hasSecret`, `requireSignedIdentity`), `POST /workspace-identity/secret` (shown once, stored AES-256-GCM encrypted, previous secret valid for 24h), `PATCH /workspace-identity` (409 until `signedIdentityConnectedAt` is set). Admin feature-request authors carry `externalId` and `verified`, which comes from `FeatureRequest.authorVerified`, set from the session at creation, so a request sent unsigned as a Contact who has signed in before still shows as unverified.
  - Enforcement: the unsigned route returns 403 when the Workspace requires signed identity (any `externalId` still works unsigned until then), and unsigned sessions get a 401 on their next request. Session tokens carry `verified`; PR 2 tokens count as unverified.
  - Requires a new `IDENTITY_SECRET_ENCRYPTION_KEY` (32 bytes, base64) in every environment; the API won't boot without it.
  - Rotating twice within 24h drops the oldest secret. `user_id` must be a string, so numeric ids need converting by the host.
  - Dashboard still shows `mailto:null` for an author with no email until PR 5.
  - e2e 213/213. Disabling the HS256 pin, the 1h limit, the 24h secret expiry, the guard's verified check taking `authorVerified` from the session, clearing the connected state on rotation, or setting it only for the current secret each fails a test.

- **Widget session token (`feat/monorepo-widget-session`)**:
  - `POST /widget/session/unsigned` returns `{ sessionToken, contactId }` and no contact details. `POST /widget/contacts` and `x-contact-id` are gone, so a Contact id is no longer a credential. Requires a new `WIDGET_SESSION_SECRET` in every environment; the API won't boot without it.
  - Widget: `createSessionClient` holds the token in memory, and `apiRequest` refreshes once on a 401 and retries, with concurrent requests sharing one refresh.
  - Impersonation by `externalId` is still possible until signed identity lands.
  - e2e 172/172. The widget has no test stack, so the session client was checked with a throwaway script running the real code against a running API: bearer on votes, dead session refresh and retry, one shared refresh, one retry only. CORS preflight checked with curl. Widget type-check, lint and build clean. Not browser-checked: the Playwright browser was locked by another session.

- **Widget rate limits (`feat/api-widget-rate-limits`)**:
  - `WidgetThrottlerGuard` tracks by IP + resolved Workspace, and runs after the auth guard, so an invalid key gets a 401 without using up a limit. Per minute: `POST /widget/contacts` 60, `POST /widget/feature-requests` 10, each of `POST` and `DELETE` votes 60. Reads aren't limited.
  - `CreateContactDto` caps `externalId` at 255 characters. Contact `name` is cut to 100 (`CutToLength`) in `CreateContactDto` and the signed identity claims instead of rejected, because the host sends it and the user can't fix it. `createContactSchema` in `packages/shared` isn't used by any app and has no `name` cap.
  - Counters are in memory, so limits are per API instance. Scaling out would need shared storage.
  - e2e 160/160; each new test failed before the change. Type-check and build clean, changed files pass lint.

- **Widget translations and RTL (`feat/widget-i18n`)**:
  - Last step of i18n. New `language` option in `Roadly.init` (default English, anything else falls back to it), with no picker inside the widget and nothing saved. All widget text moved to `src/i18n/locales/en.ts` and `he.ts` (Hebrew is a draft awaiting review), through a small typed dictionary rather than i18next, to keep the bundle small. Dates follow the widget language instead of the browser's.
  - Hebrew mirrors the widget on its own root, and the launcher moves to the bottom left. Setting `dir` in English too keeps the widget LTR on an RTL host page. User content uses `dir="auto"`, Heebo is added to the Google Fonts link, and the Install snippet shows the new option. The build escapes non-ASCII in `widget.js`, because raw Hebrew was garbled on host pages that aren't UTF-8.

- **Dashboard translations, Settings menu and RTL (`feat/dashboard-i18n`)**:
  - Second step of i18n. react-i18next with typed keys; all dashboard text extracted to `src/i18n/locales/en.ts` and `he.ts` (Hebrew is a draft awaiting review). Dates and password-rule lists format in the current language.
  - `ThemeToggle` replaced by `SettingsMenu`: a Settings row in the sidebar and a gear on standalone pages, each with Theme and Language submenus. Language rules in `dashboard-pages.md`.
  - RTL: `dir` and `lang` on `<html>` before first paint, logical Tailwind classes throughout, `useInlineSides` for Radix and sidebar sides, Heebo for Hebrew text. User content uses `dir="auto"`, so a Hebrew request reads correctly in the English UI and the other way round.

- **Agent language on the server (`feat/api-agent-language`)**:
  - First step of i18n (English + Hebrew). Nullable `Agent.language` (`Language` enum, `en | he`), returned in the agent response from signup, login, refresh and `/auth/me`. Signup accepts an optional `language`; new `PATCH /auth/me` sets it and rejects any other field. Shared `languageSchema`, `Language`, `updateCurrentAgentSchema`.
  - Remaining steps: dashboard strings and Settings gear, dashboard RTL, widget `language` init option.

- **Feature request category removed (`refactor/monorepo-remove-request-category`)**:
  - Gone from the database (migration drops `FeatureRequest.category`; existing values deleted, not in production yet), API DTOs, shared schemas and types, the dashboard card, table and drawer form, and the widget form and request meta. Also removed what only category used: the widget `FormField` `optional` prop, `trimToOptional`, and the `code-standards.md` exception for fields cleared with `null`. Older entries below still mention category as history.
  - e2e 144/144, dashboard 84/84 (the two category-clearing tests removed; two drawer tests now edit Title instead), build and type-check clean, dashboard and widget lint report no errors. API lint unchanged (pre-existing errors in `feature-requests.e2e-spec.ts`). The widget has no tests. Not browser-checked.

- **Roadmap settings in the URL (`feat/dashboard-roadmap-url-filters`)**:
  - Sort, view and status filter moved from `roadmapSlice` (deleted) to URL search params through `useRoadmapSettings`, so a reload or a shared link keeps them. Last-used values are saved per workspace in `localStorage`, and a URL without settings restores them and writes them back. Rules in `dashboard-pages.md`.
  - 7 new tests in `RoadmapPage.test.tsx`; dashboard 85/85, lint and build pass. Not yet checked in a real browser.

- **Widget hides Shipped requests (`feat/widget-hide-shipped`)**:
  - `GET /widget/feature-requests` leaves out `SHIPPED` requests. New `GET /widget/feature-requests/mine` (`@RequireContact()`, same `sort`) returns the Contact's own requests in every status. `FeatureRequestsService.findAll` takes `{ authorId, excludeStatus }` options next to the query.
  - Widget: each view asks its own endpoint (`useFeatureRequests(..., scope)`, scope in the query key); "My requests" no longer fetches everything and filters on `isMine`. New rule in `code-standards.md`: the API decides which records a list returns.
  - Votes on a Shipped request are frozen: `VotesService` rejects both voting and un-voting with 409 (`assertVotingOpen`), and the widget's vote button is disabled for Shipped requests (they only appear in "My requests" now). Rule added to the Vote entry in `CONTEXT.md`.
  - Still open: how to show Shipped requests to Contacts.
  - e2e 145/145; switching off either list filter or the vote check fails its test. Widget type-check, lint, build clean. Not browser-checked.

- **API production start + proxy-aware rate limiting (`fix/api-prod-start`)**:
  - `start:prod` boots: `tsconfig.build.json` now includes only `src`, so `prisma.config.ts` no longer pushes the output to `dist/src/` and `node dist/main` finds the entry. The 11 absolute `src/...` imports in `auth` and `refresh-tokens` became relative — `nest start` and Jest resolve them, plain `node` doesn't.
  - `trust proxy` set from `TRUST_PROXY` (number of proxies in front of the API; unset = 0, trust none). A hop count, not `true`, so a client can't dodge the login limit by sending its own `X-Forwarded-For`.
  - Checked with `pnpm build && pnpm start:prod`: boots; with `TRUST_PROXY=1`, six failed logins from six forwarded IPs all get 401, the sixth from one IP gets 429. e2e 137/137, `tsc` clean; lint unchanged (pre-existing errors in `auth`).

- **Feature folders split by kind (`feat/dashboard-roadmap-board`)**:
  - Each `src/features/<feature>/` now has `api/`, `pages/`, `guards/`, `components/`, `hooks/`, `store/`, `utils/`, `constants/` as needed (table in the dashboard README). Files moved with `git mv`; imports rewritten, `@/` and relative style kept as they were. `current-workspace.ts` renamed `hooks/use-current-workspace.ts`.
  - No behaviour change; 58/58, type-check, lint and build clean.

- **Roadmap Board, step 4 — request drawer (`feat/dashboard-roadmap-board`)**:
  - `RequestDrawer` (shadcn `Sheet`, right, full width on phones) opens from a card click, Enter on a focused card, or a table row click (the row's title is a button for keyboard users). Open id is local `useState` in `RoadmapPage`; the drawer reads the request from the list, so optimistic updates show live, and keeps the last request rendered while it slides out.
  - Shows votes and author (name + mailto email, or "Added by your team"). Status `Select` applies at once through `useMoveRequest`. `RequestForm` (react-hook-form + shared `updateFeatureRequestSchema`): title, description, category; Save disabled until dirty; sends only dirty fields; empty category → `null`; failed save → inline error, edits kept. `DeleteRequestButton`: alert-dialog confirm with title and vote count, success toast + close, failure toast.
  - Unsaved edits: closing asks **Discard changes?** The drawer asks the form through a ref (`useImperativeHandle` → `formState.isDirty`) at close time — a first version mirrored `isDirty` up through an effect and lagged, so Escape right after undoing an edit still asked (seen in the browser, not in jsdom).
  - Keyboard: dnd-kit's keyboard sensor now starts/ends a drag on Space only; Enter opens the drawer and is `preventDefault`ed — without that the same key press landed on the drawer's first control, opened the Status select, and left the drawer `aria-hidden` (found in jsdom, confirmed in the browser).
  - shadcn `textarea`, `select`, `alert-dialog` added and edited to the hard rules (`rounded-lg`, `shadow-sm` on floating surfaces, pointer cursor on options). The CLI again added the npm `cn` package (removed) and prompted to overwrite `button.tsx` (declined). Test setup stubs `scrollIntoView` (Radix Select).
  - 13 tests in `RequestDrawer.test.tsx` (78/78): opening (click, Enter, table row), author/no author, save only changed fields trimmed, clear category, empty title, failed save, status change, delete + cancel, discard prompt, undone edit closes without asking. Checked that removing the Enter fix, sending all fields, and dropping the discard guard each fail a test. Browser-checked at 1440 and 390px: a drag doesn't also open the drawer; status change moves the card behind it. Bundle 851 kB (267 kB gzipped).

- **Feature-request author + clearable category (API + shared, `feat/dashboard-roadmap-board`)** — groundwork for the drawer:
  - Admin responses (`GET /feature-requests`, `/:id`, PATCH, POST) carry `author: { name, email } | null` via a Prisma `author` select. The widget no longer strips fields (a deny-list — how `authorId` once leaked): `WidgetFeatureRequestResponseDto` is now an allow-list class that copies each permitted field, used by list and create. Widget create now returns that same shape (`hasVoted`/`isMine: true`, no `authorId`); the widget client ignored the body anyway and is now typed `WidgetFeatureRequest`. Shared `FeatureRequestAuthor` added, `WidgetFeatureRequest` omits `authorId` and `author`.
  - Clearing a category already worked in the API (`@IsOptional` lets `null` through); only shared `updateFeatureRequestSchema` blocked it — now `category: string | null | undefined`.
  - 3 new e2e tests (137/137): author on list (incl. null for agent-created) and single GET, category cleared to null, and the widget list never containing any contact's name or email (+ no `author`/`authorId` on widget create).
  - Note: `pnpm lint` in `apps/api` runs `eslint --fix` and reformats ~16 unrelated files; reverted. Pre-existing lint errors remain (Prettier in `feature-requests.e2e-spec.ts`, `unbound-method` in the service, unsafe-any in several e2e specs).

- **Roadmap Board, step 3 — table view (`feat/dashboard-roadmap-board`)**:
  - `@tanstack/react-table` v9 (`useTable`, core features only — filtering and sorting happen before the table) and shadcn `table`. The CLI again added the npm `cn` package; removed, import pointed at `@/lib/utils`. Its `overflow-x-auto` wrapper dropped so the page card stays the only scroll area.
  - `RequestTable`: votes, title + one-line description (truncated), status pill (`STATUS_META.pillClassName` is back), category, created; category and date hidden below `md` so a phone shows votes / title / status without sideways scrolling.
  - Top bar, left to right: `StatusFilterMenu` (multi-select checkboxes, "All statuses" / one label / "N statuses") in table view only, `SortMenu` shared, `ViewToggle` (Board / Table) last so it never moves when the filter appears or its label changes. Below `sm` all three are icon-only. View and filter live in `roadmapSlice` next to sort. Filter hides everything → empty state with **Show all statuses**.
  - Board on narrow screens: body snaps column by column below `lg`; below `md` columns are `100vw - 5rem` so the next one peeks in. `data-dragging` on the board row turns snapping off during a drag (`has-[[data-dragging]]:snap-none`) so edge auto-scroll isn't pulled back.
  - 4 new tests (65/65): table rows and status, filtering, the clear-filter empty state, view kept across navigation. Checked that ignoring the filter fails two. Browser-checked at 390/954/1440px: table and header fit a phone, a swipe lands exactly on the next column, dragging at 954px auto-scrolls Planned → Shipped with snapping off and back on after.

- **Roadmap Board, step 2 — drag to change status (`feat/dashboard-roadmap-board`)**:
  - `@dnd-kit/core` added. `RoadmapBoard` owns the `DndContext`: columns are droppables (id = status, ring while hovered), cards are draggables via `DraggableCard`, and a `DragOverlay` copy follows the pointer so the horizontal scroll container doesn't clip it.
  - Sensors: mouse (5px), touch (250ms press so sideways scrolling still works), keyboard with a custom coordinate getter that jumps ←/→ a whole column. Collision: `pointerWithin`, falling back to `rectIntersection` for the keyboard. Announcements and instructions name the request and column instead of ids.
  - A drop calls the existing optimistic `updateFeatureRequest`; same-column drops send nothing. On failure the mutation's rollback returns the card and an inline alert names it; dismiss button, cleared by the next successful move.
  - `BoardCard` is now a plain card body (no `li`) so the overlay can reuse it.
  - Seen in a real browser (Playwright, bundled Chromium): the overlay's default drop animation flew back to the card's old slot after the optimistic move had already put it in the new column. Now skipped when the card lands in another column; kept for cancels and same-column drops. The hover ring is `ring-inset` — the scroll container clipped an outer ring top and bottom.
  - Status colors: `STATUS_LABELS` became `STATUS_META` (label + title, column and drop-ring classes per status, from the `ui-context.md` table). Columns tint with their status, the header title takes the status text color, and the drop ring is the status color. Columns now size to their content (`items-start`).
  - Fixed the whole page scrolling sideways on narrow screens (sort button cut off, two horizontal scrollbars): `SidebarInset` needed `min-w-0`, otherwise it never shrank below the board's ~1200px row. Checked at 390/600/954/1280px — page width = viewport, only the board scrolls.
  - Toasts: shadcn `sonner` added; its `next-themes` import swapped for our `useTheme` (dependency removed) and its `--popover`/`--radius` vars pointed at our `--color-*`/`--radius-lg` tokens. `<Toaster />` in `App` and `renderApp`. The inline move-failure alert became `toast.error('Couldn't move "<title>" to <column>')` (one toast per request; no retry button — a drag is cheap to redo, and a retry could resend a stale move). Test setup stubs `setPointerCapture` (sonner's swipe).
  - Scroll lives in the page card: the shell is `h-svh`, `SidebarInset` clips, `PageContent`'s body is `overflow-auto` — the page never scrolls, the top bar stays put, and the board's scrollbar sits on the card's bottom edge. The board row dropped its own `overflow-x-auto`; `min-w-max` below `lg` keeps the trailing padding when scrolled to the end. Browser-checked at 390/600/954/1100/1440px, the Install page included; dragging a card to the edge auto-scrolls the card (Backlog → Shipped at 954px).
  - `RoadmapBoard` only renders and wires drag events; dnd-kit setup (sensors, collision, keyboard steps, announcements) lives in `board-dnd.ts` (`useBoardDnd`), the move + failure state in `useMoveRequest`.
  - 3 new tests in `RoadmapPage.test.tsx` (61/61), driven through the keyboard sensor with a `getBoundingClientRect` stub laying out the columns. Checked that dropping the failure alert and dropping the same-column guard each fail a test. Mouse drag checked in the browser; touch still untested. Bundle 737 kB (236 kB gzipped).

- **Pages own their top bar (`feat/dashboard-roadmap-board`)**:
  - Replaced the layout-owned header (title from route `handle`, actions through a context + portal slot) with `PageContent` (`title`, optional `actions`, optional body `className`) rendered by each page. `AppLayout` is now only sidebar + inset; `PageHandle`, `PageActions` and `page-actions-context` are gone.
  - While `RequireActiveWorkspace` waits for the active workspace, the top bar no longer shows (it used to show the title over an empty body).
  - Tests unchanged (58/58). Checked that dropping `actions` in `PageContent` fails the sort test.

- **Roadmap Board, step 1 — read-only kanban (`feat/dashboard-roadmap-board`, stacked on `feat/dashboard-install`)**:
  - `/:slug/roadmap` → `features/roadmap/RoadmapPage`: one `GET /feature-requests?sort=` grouped client-side into Backlog / Planned / In progress / Shipped columns (count, "No requests" when empty). `BoardCard`: read-only votes, title, 2-line description, category, date — no status badge.
  - Sort (Most voted default / Newest) is a `SortMenu` dropdown in the top bar, state in `roadmapSlice`; the API sorts. Skeleton columns while loading, `LoadError` + retry on failure, empty board → "Install the widget".
  - Columns are fixed 18rem and scroll sideways below `lg`, share the width from `lg`.
  - `mockApi` handlers now also get the request `URL` (for query params); three tests asserting exact handler args take `expect.anything()` for it. The routing/switcher tests that waited for the roadmap placeholder now stub an empty list and wait for the empty state.
  - 4 new tests in `RoadmapPage.test.tsx` (58/58). Checked that dropping the sort arg and dropping the status filter each fail a test. Not visually verified. Bundle 692 kB (220 kB gzipped).

- **Dashboard Install page (`feat/dashboard-workspace-switcher`)**:
  - `/:slug/install` → `features/install/InstallPage`: a full HTML snippet (`#roadly` div, `<script src>`, `Roadly.init` with the real key and `currentUser.*` placeholders) with a `CopyButton` (clipboard, "Copied" / "Couldn't copy" for 2s, no toast), plus three steps ending in a Roadmap link. No separate widget key section — the snippet already carries it.
  - New required `VITE_WIDGET_URL` (the hosted `widget.js`); `install-snippet.ts` throws at startup without it, like `VITE_API_URL`. Dev default `http://localhost:4173/widget.js` = widget `pnpm build && pnpm preview`.
  - 3 new tests in `InstallPage.test.tsx` (54/54); placeholder assertions in the routing/onboarding/switcher tests now wait for the page heading. Checked that a hardcoded key in the snippet fails 2 tests.
  - Not visually verified. Bundle now 684 kB (218 kB gzipped).

- **Dashboard workspace switcher (`feat/dashboard-workspace-switcher`)**:
  - `WorkspaceSwitcher` in the sidebar header, in one row to the right of the Roadly mark: workspaces as checkbox items (checked = current), picking one navigates to its roadmap; **New workspace** opens a shadcn `Dialog` (added; `cn` package and styles fixed again) with `CreateWorkspaceForm`. Dialog state lives outside the dropdown (`modal={false}`) — the Radix dropdown→dialog combo otherwise leaves the page unclickable.
  - `CreateWorkspaceForm` no longer navigates; it takes `onCreated(workspace)`. Onboarding replaces history, the dialog closes and pushes.
  - Switching no longer blanks the app: the store listener still resets the API cache on a workspace change but re-seeds `getMe` and `getWorkspaces` with `upsertQueryEntries` (sync), so the guards keep rendering. `authApi` / `workspacesApi` are exported for it.
  - The "wait for the active workspace" gate moved from `WorkspaceRoute` to a new `RequireActiveWorkspace` layout below `AppLayout`, so the shell stays mounted and only the page area waits.
  - Fixed a race: after creating on onboarding, the workspace refetch made `RequireNoWorkspace` redirect to `/` (→ roadmap) while the form navigated to install. The guard now decides once, from the list on arrival.
  - 4 new tests in `WorkspaceSwitcher.test.tsx` (51/51). Checked that dropping the re-seed fails the no-remount test.

- **Dashboard app shell (`feat/dashboard-shell`)**:
  - shadcn `sidebar` (+ `sheet`, `tooltip`, `separator`, `skeleton`, `use-mobile`) and `dropdown-menu` added, edited to the `ui-context.md` hard rules (`rounded-lg`, `shadow-sm` on floating surfaces, 15rem sidebar, pointer cursor on menu items). The CLI again added an npm package named `cn` and imported from it — removed, imports pointed at `@/lib/utils`. Its hardcoded `--sidebar-*` colors replaced by `@theme inline` aliases onto the shared tokens in `index.css`.
  - Inset layout (`variant="inset"`): flat sidebar, main content as a bordered `bg-card` card — shadcn's inset shadow swapped for a border per the static-card rule.
  - `AppLayout` wraps the `/:slug` pages: `AppSidebar` (workspace name, Roadmap / Install nav, footer with a `ThemeToggle` row (light/dark/system) above `UserMenu` (name/email, sign out)) and a top bar with the page title from the route's `handle`. Below `md` the sidebar is a sheet behind an "Open menu" button and closes after navigating.
  - Logo (`RoadlyLogo.tsx`, theme-aware, `ui-context.md` §3a): full logo above standalone pages, mark in the sidebar header, `public/roadly-icon.svg` as favicon.
  - `WorkspaceRoute` passes the resolved workspace as outlet context (`useCurrentWorkspace()`). Routes split so the shell isn't inside the centered `StandaloneLayout`; `StandaloneLayout` takes optional children so `RequireAgent` / `WorkspaceRoute` keep their error and not-found states centered.
  - Tests: `matchMedia` stub in `test/setup.ts`, `renderApp` wraps `ThemeProvider`. 5 new tests in `AppLayout.test.tsx` (47/47). Checked that dropping the close-on-navigate fails the mobile test.
  - Not visually verified — Playwright's Chrome still crashes on launch. Bundle now 655 kB (207 kB gzipped).

- **Dashboard guards 3–4 (`feat/dashboard-workspaces`)**:
  - Guard 3: `WorkspaceRedirect` on `/` sends an Agent with workspaces to `/:slug/roadmap` of the last-used workspace (slug in `localStorage`, `last-workspace.ts`), falling back to the first. `/login` and `/signup` reach it through `GuestOnly`; `/onboarding` through the new `RequireNoWorkspace` layout guard.
  - Guard 4: `WorkspaceRoute` layout on `/:slug` resolves the slug against `GET /workspaces`. Unknown slug → "Workspace not found" with a link to `/`. Known slug → sets `activeWorkspaceId` (so `x-workspace-id` goes out) and remembers it as last used; children render only once the active id matches, so their first requests carry the right header.
  - `/:slug` redirects to `/:slug/roadmap`. `roadmap` and `install` are placeholders until the app shell and pages exist.
  - 8 new tests in `routes.test.tsx` (42/42). Checked that dropping the last-used write and the onboarding redirect each fails a test. The header gating has no test yet — nothing under `/:slug` calls a workspace-scoped endpoint until the board lands.

- **Dashboard onboarding + create-workspace form (`feat/dashboard-workspaces`)**:
  - `/onboarding` opens straight on `CreateWorkspaceForm` ("Create your first workspace") — no intro step. The form is standalone so the switcher's dialog can reuse it.
  - Name + URL (slug) over the shared `createWorkspaceSchema`. The slug follows the name (`slugify` in `features/workspaces/slug.ts`) until edited by hand. 409 → "That URL is taken. Try acme-2." (`nextSlug` — a guess, not checked for availability); 400 → slug rules message; other failures → generic form error. On success → `/:slug/install`, replacing the history entry so Back doesn't return to the form.
  - `/:slug/install` is a placeholder route until the Install page and app shell exist.
  - 9 new tests in `OnboardingPage.test.tsx` (34/34); sign-up/sign-in/routing tests now look for the form heading. Checked that dropping the hand-edit check fails a test. Not visually verified.

- **Dashboard session expiry + API URL check (`feat/dashboard-auth`)**:
  - When a refresh fails on any request except `/auth/me`, the base query dispatches `sessionExpired`; a store listener resets the RTK Query cache, so `RequireAgent` rechecks and lands on `/login`. Before, the cached agent kept the page up and the failed query showed "We couldn't reach Roadly" (also hit after signing out in another tab). `/auth/me` is excluded — its 401 already reaches the guards, and resetting on it would refetch forever. Regression test in `routes.test.tsx` (25/25).
  - `base-query.ts` throws at startup if `VITE_API_URL` is unset — without it, requests silently went to the dashboard's own origin and 404'd.

- **Dashboard sign-in + temporary sign-out (`feat/dashboard-auth`)**:
  - `/login`: email + password over the shared `agentLoginSchema`, link to sign up. 401 → "That email and password don't match"; 429 → rate-limit message (login is 5/min per IP+email); other failures → generic form error. The `login` mutation seeds `getMe`, so `GuestOnly` redirects on success, same as sign up.
  - `/onboarding` has a "Sign out" button calling `logout`, which resets the RTK Query cache; `RequireAgent` refetches `getMe`, gets a 401 and lands on `/login`. Kept for good — onboarding has no sidebar (`dashboard-pages.md`).
  - 5 new tests (24/24).

- **Dashboard sign-up flow (`feat/dashboard-auth`)**:
  - React Router 8 (`createBrowserRouter`, routes in `src/routes.tsx`), added to `architecture.md`. Redux `Provider` wired in `main.tsx`; `store.ts` now exports `makeStore()` so tests get a fresh store.
  - Guards as layout routes: `GuestOnly` (`/login`, `/signup` — signed in → `/`), `RequireAgent` (guard 1 — 401 from `getMe` after the refresh attempt → `/login`; any other failure → `LoadError` with retry), `WorkspaceRedirect` on `/` (guard 2 — zero workspaces → `/onboarding`). Guards 3–4 not built: `/` with ≥1 workspace shows a placeholder, and `/onboarding` doesn't redirect away yet.
  - `StandaloneLayout` (centered card). `/signup`: name, email, password over the shared `createAgentSchema`; password rule shown as a hint up front, error names what's still missing. 409 → email error with "Sign in instead" link; 429 → rate-limit message; other failures → generic form error.
  - `login`/`signup` mutations seed the `getMe` cache with the returned agent (and no longer invalidate `Agent`), so `GuestOnly` redirects on success and guard 2 lands the agent on `/onboarding` — no navigate in the page.
  - shadcn `button`, `input`, `label`, `card` added (`radix-ui` dep). Edited to the `ui-context.md` hard rules: `rounded-lg`, card has border not shadow. Root `tsconfig.json` got the `@/*` path — without it `shadcn add` writes to a literal `@/` folder and installs an npm package named `cn`.
  - 13 new tests (`routes.test.tsx`, `SignupPage.test.tsx`) over a `fetch` stub (`src/test/mock-api.ts`) and the real route tree (`src/test/render-app.tsx`); 19/19. Checked that breaking the 401 redirect, the 409 handling and input trimming each fails a test.
  - Not visually verified — Playwright's Chrome still crashes on launch here.

- **Widget API fixes (`fix/widget-contact-impersonation`)**:
  - `GET /widget/feature-requests` no longer returns `authorId` — it leaked every contact's id, and `x-contact-id` is the widget's only credential, so anyone could vote or submit as another user. Replaced with `isMine` (shared `WidgetFeatureRequest` omits `authorId`); "My requests" filters on it.
  - `POST /widget/contacts` is find-or-create: an existing contact's name/email are never overwritten, so the public widget key can't rename other users. Profile changes in the host app no longer sync — revisit with signed identity.
  - e2e: 134/134.

- **Dashboard prerequisite APIs (`feat/dashbaord-api-slice`)**:
  - API: `POST /auth/signup`, `GET /auth/me`, `POST /auth/logout` (see `dashboard-pages.md` § API work). New `@CurrentAgent()` param decorator.
  - `GET /workspaces` scoped to the Agent's memberships; `POST /workspaces` creates the creator's `WorkspaceMember` in the same nested create and validates the slug (kebab-case, 3–40, not reserved — `RESERVED_WORKSPACE_SLUGS` in the DTO).
  - Dashboard slice: `signup` → `/auth/signup`, new `getMe` and `logout` (logout resets the RTK Query cache).
  - Admin-side gap fixes: admin `POST /feature-requests` no longer takes `authorId` (column now nullable, migration `optional_feature_request_author`; shared `FeatureRequest.authorId` is `string | null`); admin votes controller removed; `/workspace-members` POST/DELETE removed; `Vote.request` cascades on delete (migration `cascade_votes_on_feature_request_delete`) — deleting any widget-submitted request used to 500.
  - Signup: strong password (8+, lower, upper, digit) in `CreateAgentDto` and shared `createAgentSchema`; `@nestjs/throttler` on login (5/min per IP+email, `LoginThrottlerGuard`) and signup (10/h per IP). Auth e2e spec builds a fresh app per test so throttle counters don't leak between tests.
  - Swagger removed from the API (`main.ts`, nest-cli plugin, `@nestjs/swagger` + `swagger-ui-express`).
  - e2e: 131/131.
  - Closed a cross-tenant hole: `GET/PATCH/DELETE /workspaces/:id` and every `/agents` route let any signed-in Agent read/change any workspace or agent. All removed (unused by the dashboard); `AgentsService` keeps only what auth needs. e2e asserts they 404.

- **Dashboard API slice (`feat/dashbaord-api-slice`)**:
  - `apps/dashboard/src/api/api.ts` holds the empty base `createApi` (base query, tag types); each feature injects its endpoints from its own folder (`src/features/<feature>/<feature>-api.ts`) via `injectEndpoints`. Layout documented in `apps/dashboard/README.md`. Store in `src/store.ts`.
  - `baseQueryWithReauth` sends cookies; on a 401 it calls `POST /auth/refresh` once (shared across concurrent 401s, since the refresh token rotates) and retries.
  - Active workspace id lives in `workspaceSlice` (mirrored from the URL); `prepareHeaders` sends it as `x-workspace-id`. Endpoints take no `workspaceId`, so switching workspace resets the RTK Query cache via a listener in `store.ts`.
  - Endpoints: login, signup, get/create workspaces, list/update/delete feature requests. `updateFeatureRequest` patches every cached list optimistically (dropping/inserting by status filter) and undoes on error.
  - No tests — rollback test lands with the dashboard test stack.

- **Dashboard scaffold + theme (`feat/dashboard-foundation`)**:
  - `apps/dashboard`: Vite 8 + React 19 (React Compiler) + TS, Tailwind v4 via `@tailwindcss/vite` importing `@roadly/shared/tokens.css`, `tw-animate-css`, Inter via `@fontsource/inter` (400/500/600). oxlint, Vitest + jsdom + RTL. shadcn configured by hand (`components.json`, `@/` alias, `cn` in `src/lib/utils.ts`) rather than `shadcn init`, which would have written its own token block over the shared one; no components added yet.
  - `ThemeProvider` / `useTheme` (`src/theme/`): light / dark / system, toggles `.dark` on `<html>`, persists explicit choices to `localStorage` (`roadly-theme`; system = key removed), follows `prefers-color-scheme` live via `useSyncExternalStore`. An inline script in `index.html` applies the theme before first paint and must stay in sync with `theme-storage.ts`. 6 tests.
  - Not visually verified in a browser — Playwright's Chrome crashed on launch in this environment; checked via build output and dev server instead.

- **Shared design tokens (`feat/dashboard-foundation`)**:
  - Color, radius and font tokens moved from `apps/widget/src/index.css` to `packages/shared/src/styles/tokens.css`, exported as `@roadly/shared/tokens.css` (new `exports` map on `@roadly/shared`). Light set in `@theme`; dark set under `.dark, [data-roadly-theme='dark']` so each app keeps its own toggle.
  - Brand, radius and font defaults are raw `--roadly-default-*` vars; the widget keeps its `--roadly-primary` / `--roadly-radius` / `--roadly-font-family` hooks in its own CSS, wrapping those defaults. Compiled widget tokens verified identical before/after against the built bundle.

- **Widget upvote (`feat/widget-upvote`)**:
  - API: `GET /widget/feature-requests` returns a widget-only `WidgetFeatureRequestResponseDto` (`FeatureRequestResponseDto & { hasVoted }`), mirrored in `packages/shared` as `WidgetFeatureRequest`. `hasVoted` comes from one `vote.findMany` over the listed ids (`VotesService.findVotedRequestIds`), so the shared feature-request query stays contact-agnostic.
  - `AccessTokenAuthGuard` now resolves `x-contact-id` on any `@WidgetAuth()` route when the header is present (an invalid id still 401s); `@RequireContact()` only makes it mandatory. New `@OptionalContact()` param decorator. 4 new e2e tests (130/130).
  - `DELETE /widget/feature-requests/:requestId/votes` removes the current contact's vote (204; 404 if they hadn't voted). `POST /widget/feature-requests` casts the author's vote in the same Prisma create, so a new request starts at 1. Admin-side create is unchanged. 7 new e2e tests (137/137).
  - Widget: `VoteCount` → `VoteButton` (`aria-pressed` toggle, filled primary state once voted). The list query key carries `contactId`, so the list loads before identify and refetches with vote state after it.
  - `useToggleVote` POSTs or DELETEs based on the current `hasVoted`, updates every cached sort list optimistically (count ±1, `hasVoted` flipped), rolls back on error, and refetches on settle — only when it is the last in-flight vote (shared `mutationKey`), so one vote's refetch can't clobber another's optimistic state. A 409/404 from a stale `hasVoted` resolves the same way: rollback, then the refetch shows the real state. Clicks are ignored while that card's vote is in flight.
  - No cap on how many requests a Contact can vote on (explicit decision). "Most voted" re-sorts on the refetch, not on click.
  - Rollback is not covered by a test yet — `code-standards.md` requires it, and it lands with the widget test stack below.

- **Widget UI shell — launcher, tab navigation, feature request list (`feat/widget-ui-base`)**:
  - Tailwind v4 (`@tailwindcss/vite`, CSS-first `@theme` in `src/index.css`) carrying the `ui-context.md` token set as OKLCH. Host apps can override `--roadly-primary`, `--roadly-radius`, `--roadly-font-family` on the container — the widget's documented reskin surface.
  - Shadow DOM: the compiled CSS is inlined into the shadow root, while `@font-face` (Inter) and Tailwind's `@property` rules are hoisted to `document.head` by `src/shadow/install-document-styles.ts`. Both at-rules only register document-wide; a browser ignores them inside a shadow root. For `@property` this is load-bearing, not cosmetic — Tailwind v4 compiles `.border` to `border-style: var(--tw-border-style)`, so without the hoist every border in the widget silently disappears. Verified against the built bundle.
  - Dark mode keys off `data-roadly-theme` stamped on the widget's own root (a `.dark` class on `<html>` cannot reach into the shadow tree), via `@custom-variant dark`. `theme: 'auto'` follows the host's `prefers-color-scheme` and tracks changes.
  - Information architecture diverges from the original sketch: two bottom tabs — **Requests** (`ArrowBigUp`, all feature requests, the landing tab since voting is the widget's main job) and **My requests** (`CircleUser`) — with submission kept as a CTA rather than a third tab, per `ui-context.md` §5 ("inline expand, no heavy modals").
  - `RequestList` establishes the list/loading/empty/error wrapper that `code-standards.md` left "to be established": skeleton while pending, `StateMessage` + retry on error, per-view empty copy.
  - `Roadly.init()` now validates host-supplied options at the boundary and threads `theme` into the tree.

- **Widget submit form**:
  - "New request" CTA floats above the tab bar (per the sketch) and opens `NewRequestOverlay`: a layer over the whole panel with a back arrow, not a tab and not a modal (`ui-context.md` §5). Background is `inert` while open; Escape closes; focus returns to the CTA. Title, description, optional category.
  - react-hook-form + `zodResolver` over the shared `createWidgetFeatureRequestSchema`; values are trimmed before validation so whitespace-only input is rejected. Error copy mapped per field in the component. Pattern recorded in `code-standards.md` § Forms.
  - Button reads "Send request" → "Sending…"; on success the panel switches to My requests (newest first, list invalidated by the existing mutation) and announces "Request sent" via a `role="status"` region. Submit is disabled until the Contact is identified; identify and send failures render inline.
  - New `destructive` color token added to both themes and to `ui-context.md`.
  - **Bundle cost:** 91.9 → 127.2 kB gzipped. ~23 kB of that is zod classic, which does not tree-shake (single deduped copy, verified); react-hook-form ~11 kB, resolver ~1 kB.

- **Sort by votes / newest**:
  - `GET /widget/feature-requests?sort=top|newest` (default `newest`). `top` orders by `_count.votes` with `createdAt desc` as the tie-break so equal-vote requests don't reshuffle between fetches. The widget route has its own query DTO exposing only `sort` — `status` stays admin-only and returns 400 on the widget. `sort` is also accepted on the admin `FindFeatureRequestsQueryDto`. Contract mirrored in `packages/shared` as `widgetFeatureRequestSortSchema`. 5 new e2e tests (126/126).
  - Widget: `SortToggle` ("Most voted" / "Newest") in both tabs via a `toolbar` slot on `RequestList`. Requests defaults to most voted, My requests to newest. Each sort caches under its own query key; `keepPreviousData` keeps the current list visible while the other sort loads.

- **Vote counts on the read path**:
  - `FeatureRequest.voteCount` added to `packages/shared`; `FeatureRequestResponseDto` derives it from a Prisma `_count.votes`, included on every feature-request query. Two e2e regression tests cover a counted and an uncounted request (full suite 121/121).

- **Widget-side access scoping (case 1: `widgetKey` only; case 2: `widgetKey` + `contactId`)**:
  - `@WidgetAuth()` / `@RequireContact()` decorators + extended `AccessTokenAuthGuard` (`apps/api/src/auth/guards/access-token-auth.guard.ts`) resolve `x-widget-key` → `Workspace` and `x-contact-id` → `Contact` (scoped to that workspace), attaching both to the request. `@CurrentWorkspace()` / `@CurrentContact()` param decorators expose them to controllers.
  - New `apps/api/src/widget/` module: `POST /widget/contacts` (identify/upsert), `GET /widget/feature-requests` (list), `POST /widget/feature-requests` (submit), `POST /widget/feature-requests/:requestId/votes` (vote) — all header-scoped, no `workspaceKey`/`contactId` in the URL or body.

- **Agent-side access scoping (case 3: `access-token` + `x-workspace-id` header; case 4: `access-token` only)**:
  - New `WorkspaceMembershipGuard` (`apps/api/src/auth/guards/workspace-membership.guard.ts`), applied via `@UseGuards()` — reads `x-workspace-id`, verifies a `WorkspaceMember` row exists for the authenticated Agent (`request.user.sub`, set by the existing Passport strategy), attaches `request.workspace`. 400 if the header is missing, 403 if the agent isn't a member — deliberately not 404, to avoid leaking workspace existence to a non-member.
  - Applied to `contacts`, `feature-requests`, `votes`, `workspace-members` controllers (all four now flat routes — `:workspaceId` path segments dropped in favor of the header, matching the widget pattern). `agents` and `workspaces` stay case 4 (access-token only, no workspace scoping) — later narrowed: `/agents` and `/workspaces/:id` removed, `/workspaces` filtered by membership.
  - `FeatureRequestsController`/`VotesController` now scope every by-id operation (`findOne`/`update`/`remove`/nested votes) through `FeatureRequestsService.findOneForWorkspace`, closing a real cross-tenant gap: previously an authenticated agent could read/mutate another workspace's feature requests or votes by guessing an id.
  - `CreateFeatureRequestDto`/`FindFeatureRequestsQueryDto` had `workspaceId` removed (guard-resolved now, not client-supplied); `FeatureRequestsService.create`/`findAll` take `workspaceId` as an explicit param instead.
  - Renamed `auth/types/widget-context.ts` → `auth/types/auth-context.ts`, `WidgetAuthenticatedRequest` → `AuthenticatedRequest` (now also carries `user?: AccessTokenPayload`) — one shared request-context type across both the widget and agent auth paths.
  - Rewrote all 6 previously-broken e2e suites (`agents`, `workspaces`, `contacts`, `feature-requests`, `votes`, `workspace-members` — they predated JWT auth and never sent a cookie) to authenticate via a new `test/utils/auth.ts` helper (`loginAsNewAgent`, `loginAsAgentInWorkspace`) and send the required headers.
  - **Full suite: 10/10 test files, 119/119 tests passing** (`npx dotenv -e .env.test -- npx jest --config ./test/jest-e2e.json --runInBand`), `tsc --noEmit` and `nest build` both clean.

## Next Up

- Roadmap Board is complete for the MVP. Candidates next: route-level code splitting (bundle 851 kB), applying the two pending dev-DB migrations. Active workspace comes from the `/:slug` URL into `workspaceSlice` (`dashboard-pages.md`).
- Testing, in this order (rules in `context/testing-strategy.md`):
  1. Missing API tests: cross-workspace PATCH and DELETE on Contacts, cross-workspace DELETE on Feature Requests, two votes from the same Contact sent at the same time.
  2. Widget test stack: Vitest + React Testing Library in `apps/widget`, with the dashboard's `mockApi` approach and a fresh `QueryClient` per test. First tests: vote toggle with optimistic update and rollback, submit form, sort, "mine" view, error state for a bad widget key.
  3. Playwright, 1 to 3 tests: widget submit and vote, then see it on the dashboard board; the widget bundle mounted on a plain page with hostile global CSS to prove Shadow DOM isolation.

## Open Questions

- Demo reset: run `roadly-demo-reset` daily (EventBridge Scheduler)? Should it also delete Workspaces visitors create as the demo agent, and reset the signed-identity switch?
- Customers using TypeScript have no published type for `window.Roadly` (the demo host declares its own in `roadly.d.ts`). Publish one: an npm types package, or a `.d.ts` hosted next to `widget.js`?
- Shared `createWorkspaceSchema` only requires a non-empty slug; format, length and reserved words live only in the API DTO, so the dashboard learns about a bad slug from a 400. Move the rules into the shared schema (protected) so the form checks them before sending?
- Dashboard bundle is one 521 kB chunk (165 kB gzipped) and Vite warns past 500 kB. Route-level code splitting once more pages land?
- Shared `findFeatureRequestsQuerySchema` lacks `sort`, though the admin API accepts it. The dashboard slice adds it locally for now; extend the shared schema (protected) to remove that.
- Zod costs the widget ~23 kB gzipped (a quarter of the bundle) because the shared schemas use zod classic, which doesn't tree-shake. Options: accept it; migrate `packages/shared` schemas to `zod/mini` (tree-shakeable, same runtime, different API — touches every consumer); or validate the widget form with react-hook-form's built-in rules instead of the shared schema (diverges from `architecture.md`).
- The launcher uses `rounded-full`, which breaks the `ui-context.md` hard rule (`rounded-lg` everywhere, except status badges). Either square it off or add launchers to the documented exceptions.
- The widget launcher is `position: fixed` bottom-right rather than flowing inside the host-provided container. That matches how the sketch and every comparable widget behaves, but it means a host container with a `transform`/`filter`/`contain` ancestor will re-parent the containing block and misplace the launcher. Worth deciding whether placement becomes an `init` option.
- `ui-context.md` §5 says the widget should inherit the host page font and fall back to Inter only if none is set. Implemented as an overridable `--roadly-font-family` defaulting to Inter, which inverts that default — the host opts in to its own font rather than the widget detecting one. Confirm this reading or change the default.
- A failed widget vote rolls the count back silently. `testing-strategy.md` says a failed optimistic change should also say so. Add a message (and where to show it, since the widget has no toasts)?
- Does `contacts` need any admin-facing route at all beyond the widget upsert, or should `ContactsController`'s full CRUD be trimmed?
- ~~Is `DELETE` on feature-requests in MVP scope~~ — resolved: yes, admin-only, from the dashboard drawer (`dashboard-pages.md`). Vote removal is in scope widget-side.

## Architecture Decisions

- Widget identity (`widgetKey`, `contactId`) and agent workspace-scoping (`x-workspace-id`) all travel via headers, never path params or body fields — one consistent mechanism across public and admin surfaces, and keeps a future signed-JWT widget-auth migration a one-place change (RTK Query `prepareHeaders`) instead of a route rewrite.
- Agent-side workspace scoping uses the internal `Workspace.id`, not `widgetKey` — the two identifiers serve different trust models (public/non-secret tenant key for the widget vs. an authorization lookup key for agents) and shouldn't be coupled.
- Widget-facing and admin-facing controllers are kept on separate route namespaces/modules (`apps/api/src/widget/*` vs. the existing per-resource controllers) rather than mixed on one controller with per-method guards — structurally prevents an admin capability leaking onto the public API.
- Membership-check failures return 403, not 404, so an agent probing workspace ids can't distinguish "doesn't exist" from "exists but I'm not a member."

## Session Notes

- None.
