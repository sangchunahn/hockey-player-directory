// e2e/staff-workflows.spec.ts — core in-season staff workflow from
// docs/e2e-test-plan.md (E2E-03: scouting note lookup). Reuses the shared
// auth fixture's `staffPage` (e2e/fixtures/auth.ts) instead of re-logging in.
//
// This repo has no seeded, guaranteed-to-exist scouting note id to assert
// real note content against (no fixture row is committed anywhere, and this
// sandbox cannot reach the live Supabase project to look one up — see
// docs/e2e-test-plan.md's open questions). The honest, data-independent
// pass/fail signal is the one this workflow actually guarantees: a signed-in
// scout gets a real, role-aware answer from the lookup (found or not found)
// instead of the "please sign in" gate a signed-out visitor sees. That gate
// clearing is the real thing a scout would notice mid-game.
import { test, expect } from './fixtures/auth'

test.describe('Staff in-season workflows', () => {
  test('a signed-in scout can submit a scouting note lookup and get a real answer', async ({ staffPage: page }) => {
    // --- Arrange ---
    // staffPage is already signed in as the test staff account (fixture).
    await page.goto('/scouting')
    await expect(page.getByRole('heading', { name: 'Scouting notes' })).toBeVisible()

    // --- Act ---
    // Real control: the "Note id" field and "Look up" button from
    // src/routes/scouting/index.tsx.
    await page.getByLabel('Note id').fill('00000000-0000-4000-8000-000000000000')
    await page.getByRole('button', { name: 'Look up' }).click()

    // --- Assert ---
    // Fail loudly if the scout is still looking at the sign-in gate — that
    // would mean the session did not carry through to this workflow.
    const result = page.getByRole('alert')
    await expect(result).toBeVisible()
    await expect(result).not.toHaveText('Sign in to look up scouting notes.')
  })
})
