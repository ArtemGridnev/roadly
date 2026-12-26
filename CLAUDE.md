## Branch names

**IMPORTANT:** every branch is named `<type>/<scope>-<topic>`. Check the name against this rule before creating a branch, including when a request only says "create a branch".

- `<type>`: `feat`, `fix`, `refactor` or `chore`.
- `<scope>`: the app or package the change is in: `api`, `dashboard`, `widget` or `shared`. When the change spans more than one of them, use `monorepo`. For work outside them, name the area instead (`context`, `db`).
- `<topic>`: a few kebab-case words.

One change is one branch, even when it touches several apps. Split it into commits per app (see Commits), not into branches per app.

Right: `feat/dashboard-roadmap-url-filters`, `fix/api-prod-start`, `refactor/monorepo-remove-request-category` (api, dashboard and widget). Wrong: `feat/roadmap-url-filters` (no scope); `feat/api-x` plus `feat/dashboard-x` for one change.

The scope describes the change as it ends up. If the name no longer fits, for example a `dashboard` branch that now also changes the API:

- No PR yet: rename the branch with `git branch -m`. If it was pushed, push the new name and delete the old remote branch.
- PR open: keep the branch and edit the PR title to the right scope.

## Commits

**IMPORTANT:** split commits by app, one commit per app or package. Check the split before committing, including when a change looks like one logical unit.

- Message: `<type>(<scope>): <subject>`, one short line, no body, no `Co-Authored-By`. `<scope>` is `api`, `dashboard` or `widget`. For work outside them, leave it out or name the area (`context`).
- `packages/shared` goes in the commit of the API change it belongs to.
- Context docs go in the commit of the app they describe.
- Order the commits so each one type-checks. When removing something, the apps that use it go first; when adding something, the API and `packages/shared` go first.
- Ask for approval before every commit (see `context/ai-workflow-rules.md`).

Right: `refactor(dashboard): remove request category`, then `refactor(widget): remove request category`. Wrong: one `refactor: remove request category` across all apps.

## Project context

Before implementing or making an architectural decision, read `context/CLAUDE.md` and follow it.
