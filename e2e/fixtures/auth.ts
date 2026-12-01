// e2e/fixtures/auth.ts — reusable staff login helper. No committed secrets:
// credentials come from E2E_STAFF_EMAIL / E2E_STAFF_PASSWORD, set only in the
// local shell or CI secrets, never written to a file in this repo.
import { test as base, expect, type Page } from '@playwright/test'

type StaffAuthFixtures = {
  staffPage: Page
}

export async function loginAsStaff(page: Page): Promise<void> {
  const email = process.env.E2E_STAFF_EMAIL
  const password = process.env.E2E_STAFF_PASSWORD
  if (!email || !password) {
    throw new Error('Set E2E_STAFF_EMAIL and E2E_STAFF_PASSWORD before running staff E2E tests.')
  }

  // Route and labels match src/routes/login.tsx: "Email", "Password", button "Sign in".
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).not.toHaveURL(/\/login(\?.*)?$/)
}

export const test = base.extend<StaffAuthFixtures>({
  staffPage: async ({ page }, use) => {
    await loginAsStaff(page)
    await use(page)
  },
})

export { expect }
