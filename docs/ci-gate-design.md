# CI Gate Design — Hockey Staff Ops

## 1. Purpose (staff risk)

Hockey staff depend on login and in-season workflows during live games.
A merge that breaks auth or a core staff path is a mid-season outage, not a
cosmetic bug. CI must fail loudly on every pull request so broken changes
cannot reach `main` unnoticed.

**Plain-language CI definition:** continuous integration is an automated
checklist that runs on every proposed change; if any check is red, we do
not merge.

## 2. When the gate runs

| Event | Branches | Why |
| --- | --- | --- |
| `pull_request` | into `main` | Primary gate — review + automated checks before merge |
| `push` | `main` only | Catch direct pushes / confirm main stays green after merge |

Required GitHub setting (manual, outside YAML): enable **Require status
checks to pass before merging** for the CI job(s) named below once the
workflow exists.

## 3. Jobs and commands

Run on a clean Linux runner (`ubuntu-latest`). Order matters: fast unit
feedback first, then slower E2E.

### Job A — `unit` (Vitest)

- Checkout repo, setup Node (match the `engines`/local major version — this
  repo develops against Node 22), install deps with `npm ci`.
- Command: `npm test` (runs `vitest run`, the real script in `package.json`).
- Fail the job on any non-zero exit.

### Job B — `e2e` (Playwright)

- Same checkout/Node/install setup as Job A.
- Install Playwright browsers: `npx playwright install --with-deps chromium`
  (this project only configures the `chromium` project in
  `playwright.config.ts`, so only that browser needs installing).
- Start the app the way `playwright.config.ts` already expects: its
  `webServer` block runs `npm run dev` and waits on
  `http://localhost:3000`, so the job does not need a separate "start app"
  step — `npx playwright test` triggers it, with `reuseExistingServer`
  disabled on CI since `process.env.CI` is set.
- Command: `npm run test:e2e` (runs `playwright test`, the real script in
  `package.json`).
- Upload the Playwright HTML report and traces on failure (artifact
  retention >= 7 days) so a red run can be diagnosed without re-running
  locally first.
- Fail the job on any failed or timed-out spec.
- Specs in scope (from `docs/e2e-test-plan.md`):
  - `e2e/auth.spec.ts` — staff authentication
  - `e2e/staff-workflows.spec.ts` — core in-season staff workflows
- Out of scope for this gate: visual regression, full production smoke
  against Vercel (those can come later; do not block this design on them).

## 4. Secrets and environment variables for CI

List only what runners need. Never commit real values.

| Name | Used by | Notes |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | App under test | Same non-secret project URL used locally; public |
| `VITE_SUPABASE_ANON_KEY` | App under test | Anon key only — not the service-role key |
| `E2E_STAFF_EMAIL` | Playwright auth fixture (`e2e/fixtures/auth.ts`) | Dedicated test staff account, not a real coach account |
| `E2E_STAFF_PASSWORD` | Playwright auth fixture (`e2e/fixtures/auth.ts`) | Stored as a GitHub Actions secret |

Rules:
- Prefer GitHub **Secrets** for passwords and keys (`E2E_STAFF_EMAIL`,
  `E2E_STAFF_PASSWORD`, `VITE_SUPABASE_ANON_KEY`). `VITE_SUPABASE_URL` is
  not secret (it is already embedded in the browser bundle per
  `.env.example`) but still belongs in a repo variable, not hard-coded in
  the workflow file, so it stays in one place.
- E2E must not depend on a developer's laptop `.env.local` file; the
  runner gets these from GitHub Actions secrets/variables instead.

## 5. Pass / fail and blocked-merge policy

| Result | Meaning for hockey staff risk | Action |
| --- | --- | --- |
| All jobs green | No automated signal of auth/workflow breakage | Allowed to merge after human review |
| Vitest red | Logic regression; high chance of subtle staff bugs | **Do not merge** — fix or revert the change |
| Playwright red | User-path breakage (login or core workflow) | **Do not merge** — treat as release blocker |
| Job error / flake | Unknown risk | Re-run once; if still red, **do not merge** until root-caused |

"Blocked merge" means: GitHub branch protection prevents merging into
`main` while required checks are failing or pending. No "merge anyway" for
red E2E during season without an explicit incident owner decision
documented in the PR.

## 6. Time and reliability budgets

- Unit job target: under 5 minutes.
- E2E job target: under 15 minutes on CI.
- Flakes: quarantine only with a linked issue; never silently `test.skip`
  a critical auth path.

## 7. Implementation notes for the next step

- Workflow file path: `.github/workflows/ci.yml`.
- Name the workflow `CI` and the jobs `unit` and `e2e` so branch protection
  can require them by name.
- Reuse scripts from `package.json` (`npm test`, `npm run test:e2e`); do
  not hard-code one-off command strings that drift from local dev.
- Respect `playwright.config.ts`'s `baseURL` (`http://localhost:3000`) and
  its `webServer` block already scaffolded in Step 4 — the workflow should
  not duplicate starting the dev server itself.

## 8. Open questions

- [x] Exact package manager and script names in this repo: `npm`, with
  `npm test` (unit) and `npm run test:e2e` (E2E) — confirmed from
  `package.json`.
- [x] Whether E2E uses Playwright `webServer` or a separate start step:
  `webServer`, already configured in `playwright.config.ts`.
- [ ] CI Supabase project vs. shared dev project (prefer an isolated test
  project if available) — not decided yet; this design assumes CI points
  at the same project used locally until a dedicated one exists.
- [ ] Who has rights to add GitHub secrets and enable required checks for
  this repo.
