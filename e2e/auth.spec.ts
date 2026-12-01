// e2e/auth.spec.ts — authentication journeys from docs/e2e-test-plan.md
// (E2E-01, E2E-02, E2E-03). Selectors and routes match the real app:
// src/routes/login.tsx (labels "Email"/"Password", button "Sign in") and
// src/routes/scouting/index.tsx (the only screen with a distinct, assertable
// signed-out message). This app has no "/staff" route and no route-level
// redirect to /login for an unauthenticated visit — a signed-out staff
// member sees an inline denial instead (confirmed by reading the routes;
// there is no `redirect` call anywhere under src/routes or src/server). So
// "protected route" coverage here tests that real inline gate, not a
// redirect that does not exist in this app.
import { test, expect } from '@playwright/test'
import { loginAsStaff } from './fixtures/auth'

test.describe('Staff authentication', () => {
  test('staff can sign in with valid credentials and reach the home page', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Email').fill(process.env.E2E_STAFF_EMAIL ?? '')
    await page.getByLabel('Password').fill(process.env.E2E_STAFF_PASSWORD ?? '')
    await page.getByRole('button', { name: 'Sign in' }).click()

    await expect(page).not.toHaveURL(/\/login(\?.*)?$/)
    await expect(page.getByRole('heading', { name: 'Hockey Ops Player Directory' })).toBeVisible()
  })

  test('invalid password shows an error and stays on login', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Email').fill(process.env.E2E_STAFF_EMAIL ?? '')
    await page.getByLabel('Password').fill('definitely-wrong-password')
    await page.getByRole('button', { name: 'Sign in' }).click()

    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page).toHaveURL(/\/login(\?.*)?$/)
  })

  test('unauthenticated scouting note lookup is denied, not redirected', async ({ page }) => {
    await page.goto('/scouting')
    await page.getByLabel('Note id').fill('00000000-0000-4000-8000-000000000000')
    await page.getByRole('button', { name: 'Look up' }).click()

    // Still on /scouting — this app denies inline, it never redirects to /login.
    await expect(page).toHaveURL(/\/scouting\/?(\?.*)?$/)
    await expect(page.getByRole('alert')).toHaveText('Sign in to look up scouting notes.')
  })

  test('authenticated staff session clears the sign-in gate on scouting note lookup', async ({ page }) => {
    await loginAsStaff(page)
    await page.goto('/scouting')
    // A made-up id: this only proves the session is no longer the signed-out
    // case. A real note id is a data/setup question for Step 6's workflow
    // specs, tracked in docs/e2e-test-plan.md open questions.
    await page.getByLabel('Note id').fill('00000000-0000-4000-8000-000000000000')
    await page.getByRole('button', { name: 'Look up' }).click()

    await expect(page.getByRole('alert')).not.toHaveText('Sign in to look up scouting notes.')
  })
})
