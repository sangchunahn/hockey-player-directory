# Shipping Readiness Brief — Hockey Staff Ops

## 1. Context

App: TanStack Start (React + TypeScript + Vite) staff app with Supabase Auth.

Season reality: staff rely on this during live games and busy practice weeks.

Goal of this sprint: ship safely, fail loudly (E2E + CI gates + Vercel + ops logging).

## 2. Critical users (actors)

| Actor | Why they matter in-season | What "broken" looks like |
|-------|---------------------------|---------------------------|
| Coach / bench staff | Needs to sign in and reach the roster before/during games | Cannot sign in at rink-side; player page or roster will not load |
| Scout | Needs to read and write scouting notes between periods | Scouting note save fails silently or shows someone else's note |
| GM / ops lead | Needs a working deploy and a way to debug mid-game | No way to tell if the last deploy succeeded; no logs to check when staff report a problem |

## 3. Must-not-break workflows

**Staff authentication** — sign in with valid credentials at `/login`; invalid credentials show a clear rejection; a signed-in session can reach a protected page such as `/players`.

**Player lookup** — a signed-in staff member opens `/players/$playerId` and sees that player's roster info (name, position, sweater number, team).

**Scouting note access** — a signed-in staff member looks up a scouting note by id at `/scouting`; a note they are not authorized to see is denied, not shown.

Pass/fail signals (plain language):
Pass: user reaches the expected screen and sees the expected data or a clear rejection message.
Fail: unexpected error page, infinite spinner, wrong redirect, or silent no-op.

## 4. Current inventory (what we already have)

- Local app runs: yes (`npm run dev`)
- Supabase Auth wired: yes (`src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/routes/login.tsx`)
- Staff workflow screen(s) present: `/players`, `/players/$playerId`, `/scouting`, `/scouting/events`, `/scouting/players`, `/scouting/aggregates`, `/games`, `/directory`
- Unit tests (Vitest): partial — `src/lib/auth/require-session.test.ts`, `src/services/playerRosterService.test.ts`
- E2E tests (Playwright or similar): none
- GitHub repo with push/PR/merge: yes
- GitHub Actions workflows today: none (no `.github/workflows` folder)
- Vercel project: exists and deployed (see `docs/vercel-hobby-setup.md`); production URL is live
- Environment variables documented: yes, names only, in `.env.example` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`)
- Operational logging / runbook: none

## 5. Shipping risks (mid-season failure modes)

| Risk | Why it hurts hockey staff | Gap today |
|------|---------------------------|-----------|
| Broken auth at rink-side | Staff locked out before warmups | No E2E auth coverage |
| Merge without tests | Bad build reaches teammates | No CI gate on pull requests |
| Silent or misconfigured deploy | "It works on my machine" only, no way to confirm Vercel actually serves the new build | No deploy checklist tied to CI |
| No mid-game debug trail | Coach reports a bug at 7:40 p.m.; nobody knows where to look | No structured logging or runbook |

## 6. Success criteria for this sprint

- [ ] Playwright E2E covers auth plus at least one core staff workflow with clear pass/fail
- [ ] GitHub Actions runs unit tests and E2E tests and blocks merge on failure
- [ ] Vercel deploy configured with required env vars documented
- [ ] Basic operational logging and a short mid-game debug runbook exists
- [ ] Stakeholder handoff doc ties tests, CI, deploy, and ops back to this brief

## 7. Out of scope (for now)

- Full redesign of staff UI
- Non-critical nice-to-have screens
- Perfect coverage of every edge case (prefer critical paths first)

## 8. Open questions

- Which exact staff workflow is the single highest-priority E2E path in this repo: sign-in-then-view-player, or sign-in-then-look-up-scouting-note?
- Who can create/link the Vercel project and set secrets if the learner cannot? (Not applicable here — the Vercel project already exists and is linked.)
- Which Supabase env vars does local dev already use (names only, no secret values in this doc)? Answered above in section 4.
