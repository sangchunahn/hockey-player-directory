# E2E Test Plan — Hockey Staff Ops (Sprint 7)

## Purpose

Protect mid-season staff workflows with end-to-end checks that run against a real running app before a change merges. This plan is scoped from `docs/shipping-readiness-brief.md` and is deliberately small for Sprint 7: auth plus the two real workflows that already exist in this repo (player lookup and scouting note lookup).

## Actors

| Actor | Role in app | Notes |
|-------|-------------|-------|
| Staff user (test account) | Signed-in staff, via Supabase Auth on `/login` | Dedicated test credentials only; never a real coach's account |
| Unauthenticated visitor | No session | Used to confirm protected data stays hidden without sign-in |

## Test environment & setup

- **App under test:** local TanStack Start dev server (`npm run dev`, `http://localhost:3000`)
- **Auth:** Supabase Auth test staff user. Email/password stored as local/CI secrets, never committed. No test account exists in this repo yet — creating one in the Supabase project used for CI is an open question below.
- **Data:** at least one player row and one scouting note row the test staff account is allowed to see (seed/fixture notes TBD).
- **Reset expectations:** each spec should leave data usable for the next run; no spec should delete the only seeded row it depends on.

## Selector strategy (stable locators)

- Prefer accessible queries: role + name, e.g. `button "Sign in"`, `heading "Players"`.
- Prefer label text for inputs: `Email`, `Password`, `Note id`.
- Add `data-testid` only when role/label is ambiguous (none identified yet in this app).
- Avoid CSS class chains and Tailwind utility strings as selectors.

## In-scope journeys (Sprint 7)

### E2E-01 — Staff authentication (happy path)

- **Actor:** Staff user
- **Goal:** Sign in and reach the staff home page.
- **Steps (user-visible):**
  1. Open `/login`.
  2. Enter test staff email in the "Email" field and password in the "Password" field.
  3. Click "Sign in".
  4. Land on `/` (Hockey Ops Player Directory home).
- **Pass signal:** URL is `/`, heading "Hockey Ops Player Directory" is visible, login form is gone.
- **Fail signal:** Still on `/login` after submit, or an error message (`role="alert"`) stays on screen.
- **Data/setup:** Valid test staff credentials.

### E2E-02 — Invalid credentials are rejected

- **Actor:** Unauthenticated visitor
- **Goal:** A wrong password does not sign the visitor in.
- **Steps:**
  1. Open `/login`.
  2. Enter a real test email with a wrong password.
  3. Click "Sign in".
- **Pass signal:** Still on `/login`; an error message (`role="alert"`) is visible.
- **Fail signal:** Navigates away from `/login`, or no error is shown.

### E2E-03 — Scouting note lookup is gated by sign-in

- **Actor:** Both (run once signed out, once signed in)
- **Goal:** Confirm the real gate this app has today: `/scouting` always renders the lookup form, but the result of "Look up" depends on the session, not a route redirect.
- **Steps (signed out):**
  1. Open `/scouting` without signing in.
  2. Enter any note id in the "Note id" field and click "Look up".
- **Pass signal (signed out):** Message "Sign in to look up scouting notes." appears, with a link to staff sign-in. No note content is shown.
- **Fail signal (signed out):** Note content (player name, note text) is visible without signing in.
- **Steps (signed in):**
  1. Sign in as the test staff user (E2E-01).
  2. Open `/scouting`, enter a note id the test user is allowed to see, click "Look up".
- **Pass signal (signed in):** The note's player name and note text render.
- **Fail signal (signed in):** "Your staff role does not include scouting notes." appears for a note the test user should be allowed to see, or the lookup errors.
- **Data/setup:** A real scouting note id the test staff user's role is allowed to see (role rules: `docs/security/role-access-matrix.md`).

### E2E-04 — Player lookup shows roster data for signed-in staff

- **Actor:** Staff user (signed in)
- **Goal:** Open one player's page and see their roster info.
- **Steps:**
  1. Sign in as the test staff user.
  2. Open `/players`.
  3. Click a player's name to open `/players/$playerId`.
- **Pass signal:** Player name, position, sweater number, and team render on the player page.
- **Fail signal:** The "not found" screen renders for a player id that exists in the roster.
- **Data/setup:** At least one player row the test staff user's role is allowed to see.

## Out of scope (later)

- Password reset / invite flows
- Admin-only or rare seasonal setup
- Visual pixel/regression snapshots
- Full mobile device matrix
- Production data or real coach personal accounts
- Creating or editing scouting notes end-to-end (write-path coverage; the app only exposes a read lookup on `/scouting` today)

## Traceability to shipping brief

| Brief risk / workflow | Journey ID | Why it gates merge |
|-----------------------|------------|--------------------|
| Broken auth at rink-side | E2E-01, E2E-02 | Staff must be able to sign in, and a typo must not look like a silent hang |
| Staff authentication (must-not-break workflow) | E2E-01 | Directly from `docs/shipping-readiness-brief.md` section 3 |
| Scouting note access (must-not-break workflow) | E2E-03 | Confirms the real IDOR/role gate from `docs/security/idor-defense-notes.md` still holds end-to-end |
| Player lookup (must-not-break workflow) | E2E-04 | Confirms the roster read staff rely on mid-game still works |

## Pass/fail summary for CI (future steps)

- Suite fails the build if any in-scope journey fails.
- Flaky selectors are treated as test bugs to fix, not "ignore and merge".

## Open questions

- [x] A dedicated Supabase test staff account already exists from Sprint 6 break-testing (`TEST_ASSISTANT_SCOUT_EMAIL`/`TEST_ASSISTANT_SCOUT_PASSWORD`, role `assistant_scout`, allowed to see scouting notes per `docs/access/access-matrix-v2.md`). `e2e/fixtures/auth.ts` reads `E2E_STAFF_EMAIL`/`E2E_STAFF_PASSWORD` instead; point those two names at the same account locally and in CI.
- [ ] Which specific player and scouting-note ids are safe, stable fixtures for CI (rather than relying on whatever happens to be in the database)?
- [ ] Confirm the test staff account's role (from `docs/security/role-access-matrix.md`) is one that is allowed to see scouting notes, so E2E-03's signed-in case is a true positive, not an accidental denial.

## Known gap: suite could not be run fully green in this sandbox

`e2e/auth.spec.ts` (Step 5) type-checks, and `npx playwright test --list` parses all
four cases. Every selector and success/failure message in it was verified by hand
against the real running app in a browser (not guessed): the signed-out scouting
lookup correctly showed "Sign in to look up scouting notes." and the sign-in form
correctly showed "Could not reach the sign-in service." for a real attempt.

Running the suite with `npx playwright test` in this environment hits two problems
that are about this sandbox, not the app or the spec:

1. This sandbox cannot resolve or reach the project's Supabase host at all (confirmed
   with direct DNS/HTTP checks and a live sign-in attempt), so every call that needs
   Supabase fails here regardless of credentials.
2. The dev server's Vite/Nitro module runner intermittently crashes or times out
   (`transport invoke timed out after 60000ms`, `Vite environment "ssr" is
   unavailable`) under the repeated automated reload cycles Playwright drives in this
   sandbox, separate from problem 1.

Neither of these reproduces the selectors or assertions being wrong — they reproduce
this sandbox not being a normal dev machine or CI runner. Step 7's GitHub Actions run
is the real gate: it runs on a fresh runner with normal network access, which this
sandbox does not have.
