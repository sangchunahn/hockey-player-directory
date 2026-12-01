# Vercel environment variable checklist — Hockey Staff Ops

Keep real values out of git. Set secrets only in the Vercel project's
Settings → Environment Variables (and in a local, gitignored `.env.local`
for development). This file lists names, purposes, and placeholders only.

## Rule of thumb

| Layer | What belongs there |
| --- | --- |
| GitHub Actions secrets | Test-only values the CI quality gate needs (`.github/workflows/ci.yml`), e.g. `E2E_STAFF_EMAIL`/`E2E_STAFF_PASSWORD` |
| Vercel Preview | Non-production values, if this project ever uses Preview deploys |
| Vercel Production | The live values staff traffic actually runs on |

`.github/workflows/ci.yml` remains the merge quality gate. A successful Vercel
build does not replace red Vitest/Playwright on the PR.

## Required variables

These are the exact names `app/config/env.ts` and `src/server/csrf.ts` read —
the one place in this codebase that touches `import.meta.env`/`process.env`.
No other names are read anywhere in `src/`.

| Name | Purpose | Preview | Production | Example placeholder | Set by |
| --- | --- | --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | Supabase project API URL the browser client uses (`publicEnv.SUPABASE_URL`) | Yes | Yes | `https://YOUR_PROJECT.supabase.co` | Staff engineer / mentor |
| `VITE_SUPABASE_ANON_KEY` | Public anon key for Supabase Auth and RLS-scoped reads/writes (`publicEnv.SUPABASE_ANON_KEY`) | Yes | Yes | `eyJhbGciOi...REPLACE_ME` | Staff engineer / mentor |
| `SUPABASE_URL` | Same project URL, read server-side without the `VITE_` prefix (`serverEnv.SUPABASE_URL`) | Yes | Yes | `https://YOUR_PROJECT.supabase.co` | Staff engineer / mentor |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only** admin key, used only by trusted system jobs (`serverEnv.SUPABASE_SERVICE_ROLE_KEY`) | Maybe | Maybe | `eyJhbGciOi...SERVICE_ROLE_REPLACE` | Mentor only — never expose in the client bundle |
| `APP_ORIGIN` | Comma-separated allowlist of trusted origins for the CSRF gate (`readAllowedOrigins` in `src/server/csrf.ts`). **An empty or missing value blocks every write (POST/PUT/PATCH/DELETE) with 403** — it fails closed, not open. | Yes | Yes | `https://hockey-player-directory-wine.vercel.app` | Staff engineer, set to the real Production URL |

Rename rows to match exact `import.meta.env`/server env names in this repo.
If a doc elsewhere (e.g. the shipping brief) uses a different name, this
checklist wins only after the code is updated to match.

## Explicitly NOT in Vercel Production

| Name | Why |
| --- | --- |
| `E2E_STAFF_EMAIL` / `E2E_STAFF_PASSWORD` | Playwright test staff credentials; belong in GitHub Actions secrets for CI runs, not the production runtime |
| Personal access tokens, local-only debug flags | Laptop-only, never a deploy environment |

## Dashboard setup steps (human)

1. Confirm the GitHub repo is linked to the existing Hobby project from
   Sprint 1 (`hockey-player-directory` — see `docs/vercel-hobby-setup.md`).
   Do not create a second project.
2. For each row above, add the variable in Vercel for the environments
   checked.
3. Trigger a deploy from a commit that already passed `.github/workflows/ci.yml`
   on the default branch.
4. Smoke-check sign-in against the Production URL after deploy (a full ops
   runbook comes in the next step).

## Sign-off

- [ ] Every name in this table matches what `app/config/env.ts` and
  `src/server/csrf.ts` actually read.
- [ ] No real secret values appear in git history for this file or
  `vercel.json`.
- [ ] `APP_ORIGIN` is confirmed set in Vercel Production — without it every
  write API route (`/api/events`, `/api/evaluations`) returns 403 regardless
  of who is signed in.
- [ ] GitHub Actions CI (`.github/workflows/ci.yml`) is still required green
  before trusting Production traffic from a new commit.
