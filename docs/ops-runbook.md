# Mid-game ops runbook — Hockey Staff Ops

**When to use:** a coach, trainer, or other staff member reports the app is
broken during a live game or busy practice window.

**Goal:** stabilize staff work in minutes. Prefer restore-and-communicate
over a deep code dive between periods.

## 1. Capture the report (2 minutes)

- Who is affected (role: coach, trainer, scout)?
- What were they trying to do (sign in, roster lookup, scouting note lookup)?
- Exact time of the failure (local arena time).
- Screenshot or exact error text, if they have it.
- Browser/device if known (phone vs. laptop).

Write the answers down before changing anything.

## 2. Reproduce the staff path (2 minutes)

- Open the Production URL (the Vercel deployment staff use):
  `https://hockey-player-directory-wine.vercel.app` (see
  `docs/vercel-hobby-setup.md`).
- Try the same workflow the reporter described.
- Note: works for you / fails for you / intermittent.
- If auth is involved, use a known test staff account only — never ask
  staff to paste real passwords into chat.

## 3. Check "did we just ship something?" (2 minutes)

- Open the Vercel project → Deployments. Was there a deploy in the last
  hour?
- Open GitHub → Actions for this repo. Did the latest run on `main` (the
  `CI` workflow, `.github/workflows/ci.yml`) pass or fail?
- If a bad deploy is obvious and the previous deploy was healthy, roll back
  or redeploy the last known-good deployment per your team's Vercel
  practice.
- Deploy config reference: `vercel.json` at the repo root.

## 4. Check environment variables (2 minutes)

- Open `docs/vercel-env-checklist.md`.
- In the Vercel project → Settings → Environment Variables, confirm every
  required variable for Production is present (names only — do not paste
  values into Slack/Discord).
- If you changed an env var, trigger a redeploy so the new value is picked
  up.
- Common mid-game symptom: the app "loads" but sign-in or data calls fail
  after a missing or wrong Supabase URL/key, or every write (POST/PUT/
  PATCH/DELETE) is refused because `APP_ORIGIN` is empty or wrong (see
  `docs/vercel-env-checklist.md`).

## 5. Where logs live (2 minutes)

- Vercel project → Deployments → select the current production deployment
  → Logs / Runtime Logs.
- Filter around the failure time from step 1.
- Look for structured lines from `src/lib/logger.ts`: `level`, `message`,
  `timestamp`, `context`.
- Useful message patterns to search: `staff.auth`, `staff.roster`, `error`.
- Browser-side clue: ask the reporter (or yourself) to open DevTools →
  Console only if you need a client-side clue — still no secrets.

## 6. Quick decision table

| What you see | Likely next action |
| --- | --- |
| CI (`.github/workflows/ci.yml`) is red on the commit that deployed | Do not "hot fix blind"; fix forward or roll back to the last green deploy |
| Missing or empty Production env var | Set per `docs/vercel-env-checklist.md`, redeploy |
| Logger shows auth failures only | Check Supabase Auth config and the staff account's state |
| Logger shows data/API errors | Check Supabase project status and recent schema/RPC changes |
| Works for you, fails for one user | Clear their session/cookies, confirm role/permissions, capture their time and browser |
| Total outage (blank app) | Check Vercel status; rollback; communicate "use the paper backup" if needed |

## 7. Communicate with staff (always)

- One short update: what you know, what you are trying, and an ETA for
  the next update (even if "15 minutes").
- If the workflow is blocked, tell them the fallback (paper card, prior
  lineup, delay non-critical edits).
- After restore: confirm with the original reporter on the same workflow
  path.

## 8. After the period/practice (do not skip)

- Paste the timeline and root cause into a short incident note (link the
  deploy URL, the CI run, and whether an env var was wrong).
- If a gap in `docs/e2e-test-plan.md` or `.github/workflows/ci.yml` allowed
  this, add a follow-up item pointing at the E2E plan/CI gate — not a
  vague "be careful."
- Reference shipping context: `docs/shipping-readiness-brief.md`.

## Related repo docs (do not reinvent)

| Check | Where |
| --- | --- |
| Env checklist | `docs/vercel-env-checklist.md` |
| Deploy config | `vercel.json` |
| Why this app must fail loudly | `docs/shipping-readiness-brief.md` |
| CI gate design / pipeline | `docs/ci-gate-design.md`, `.github/workflows/ci.yml` |
| Logger helper | `src/lib/logger.ts` |
| Staff workflows under test | `docs/e2e-test-plan.md` |

## Owner cheat sheet

| Check | Where |
| --- | --- |
| Recent deploy | Vercel → Deployments |
| CI gate status | GitHub → Actions |
| Required secrets/vars | `docs/vercel-env-checklist.md` |
| App log lines | Vercel runtime logs (logger output) |
| Staff workflow intent | `docs/shipping-readiness-brief.md` |
