# Roadly — Code Standards

## General

- Keep modules small and single-purpose.
- Fix root causes — do not layer workarounds.
- Reuse existing shared components, hooks, and utilities before creating new ones.
- Do not add features, refactoring, or abstractions beyond what the task requires.
- Use shared types from `packages/shared` — never redefine a shape that already exists there.

## TypeScript

- Strict mode enabled throughout.
- Avoid `any`; use explicit interfaces or narrowly scoped types.
- Use `interface` for object contracts (API payloads, response shapes).
- Validate unknown external input at system boundaries (API responses, host-passed widget props) before trusting it.

## React

- Functional components with hooks only. No class components.
- Component files: PascalCase (`RequestList.tsx`). Hook files: camelCase prefixed with `use` (`useRequests.ts`).
- Split components by layer. A UI pattern used across the app (page frame, drawer: layout, scrolling, close/discard behavior) is a generic component in `src/components/` that takes content as `children` and knows nothing about the domain — `PageContent`, `Drawer`, `ConfirmDialog` (every "are you sure?" dialog goes through it, opened by its `trigger` or controlled with `open`). The feature component renders it and supplies only its own content (`RequestDrawer` = `Drawer` + request details). Small domain pieces shown in more than one place get their own component in the feature that owns the data (`StatusPill` in `feature-requests/`) instead of copied markup.

## State Management

- Server state goes through RTK Query. Do not duplicate server data into a slice.
- Page filters, sort and view go in URL search params, so they survive a reload and can be shared. Other client-only state goes in Redux slices, or local `useState` when truly local.
- Which records an endpoint returns is decided by the API (query params / service `where`), never by fetching everything and filtering in the client. Client-side filtering is only for view toggles over data the user already has full access to (e.g. the dashboard table's status filter).
- Define RTK Query endpoints in the API slice, never inline in components.
- Optimistic-update logic (upvote) stays in the API slice, not in components.
- Notify about an action's outcome with `toast` from `sonner` (see `ui-context.md` §3), called where the action runs (hook or handler) — no notification state in components or slices. Form and field errors stay inline.

## Styling

- Tailwind CSS for all styling. No CSS/SCSS files for application components, no inline `style={{}}`.
- Never hardcode hex values — use the shared token/theme layer.

### Dashboard (`apps/dashboard`)

- Build UI on shadcn/ui + Radix. Reuse existing shadcn components before hand-rolling new ones.
- Layout must work in both directions: use logical classes (`ms-`, `pe-`, `start-`, `text-start`, `border-s`), never `ml-`, `pr-`, `left-`, `text-left`. Radix `side` props and the sidebar and sheet variants are physical, so take them from `useInlineSides`. Show user content with `dir="auto"`, on the truncating element itself so long text is cut at its end, plus `w-fit max-w-full` where a block would otherwise stretch and misalign short text. Fields that only take Latin text (email, password, slug) and code are `dir="ltr"`.
- All UI text goes through `t()` with keys in `src/i18n/locales/`, including aria labels, toasts and screen reader announcements. `he.ts` is typed against `en.ts`, so a missing translation fails the build. Plural keys need `_one`/`_other` in English and also `_two` in Hebrew. Pass `t={t}` to `Trans` so it re-renders on a language change, and don't name a `Trans` tag after an HTML void element (`<link>`, `<img>`) — i18next drops its content.

### Widget (`apps/widget`)

- Use Radix primitives + Tailwind, hand-styled. Do not use shadcn here, and do not import dashboard components.
- Set the `container` prop on every Radix portalling component (dropdown, popover, tooltip) to an element inside the shadow root — the default body target loses styling.

## Backend / NestJS

- Controllers stay thin: validate input and delegate. Logic lives in services.
- Access the database through Prisma in services — never in controllers.
- Validate all incoming data at the boundary (DTOs). Never trust request input.
- Strings that are stored or costly to process (passwords, tokens) have a maximum length in the DTO. If a user types the value into a form, the shared zod schema has the same limit. IDs used only for lookup don't need one.
- Put auth/role checks in guards — no ad-hoc permission checks scattered through services.

## API Layer

- Never expose an admin capability on the public (widget) API.
- Anything sent to a Contact's email address must require `emailVerifiedAt`; a signed session alone doesn't verify the stored email.

## Testing

Full strategy in `context/testing-strategy.md`. Read it before writing or changing tests. In short:

- API: Jest + Supertest e2e against a real Postgres. Frontend: Vitest + React Testing Library, faking only `fetch`.
- Test behavior, not implementation. Query by role and text. Do not mock our own hooks or Prisma.
- Always cover the product promises listed there.
- Every new test must fail when the behavior it protects is broken.
- Every bug fix gets a regression test that fails before the fix and passes after.

## Git & Commits

- Conventional Commits: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`. Scope where useful: `feat(widget):`, `fix(api):`.
- Feature branches + PRs, even solo. No direct commits to `main`. Branch names: `feat/short-description`.
- Atomic commits — one logical change each; the message explains the *why*.
- Never commit secrets, `.env` files, debug logs, or commented-out code. Provide `.env.example`.

## Forms

- Schema-driven: react-hook-form + `zodResolver` over the shared zod schema from `packages/shared` — never a redeclared shape.
- User-facing error copy is mapped per field in the component, not via zod messages, so shared schemas stay copy-free.
- Normalize input with `setValueAs` (trim; empty optional → `undefined`) so validation sees what will be sent.
- A parent that needs a form's live state at a moment (e.g. "unsaved edits?" on close) asks the form through a ref (`useImperativeHandle` reading `formState`), not a copy pushed up through an effect — the copy lags and gives wrong answers.

## Comments

- Prefer self-documenting code.
- Keep comments only for: business rules, library workarounds, and non-obvious constraints that could cause regressions.

## Forbidden

- New state-management libraries (RTK is the stack).
- shadcn/ui inside the widget.
- Duplicating server state into Redux slices.
- Admin capabilities on the public widget API.
- Inline styles (`style={{}}`) or CSS/SCSS files for application components.
- Direct commits to `main`.

## To Be Established (fill in as patterns emerge)

Lock these down once the first implementation exists — do not invent them prematurely:

- List / loading / empty / error state wrappers.
- Query-key / cache-key conventions for RTK Query endpoints.
- Per-app folder structure — documented in each app's own `README.md`.