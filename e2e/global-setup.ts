// e2e/global-setup.ts — one-time warm-up for `vite dev`.
//
// The first time a server function (Supabase sign-in, or the scouting note
// lookup) runs in a dev session, Vite discovers new dependencies on demand
// and reloads the page to pick them up. That reload races whichever request
// triggered it, so the FIRST real test to touch /login or /scouting in a
// fresh dev server sees no result and looks like a product bug. It is not:
// it never happens against a production build, only against `vite dev`.
// Submitting both forms once here, before the real suite runs, forces that
// one-time discovery/reload to happen off the clock.
import { chromium, type FullConfig } from '@playwright/test'

export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use.baseURL ?? 'http://localhost:3000'
  const browser = await chromium.launch()
  const page = await browser.newPage()

  try {
    // First submit on a cold `vite dev` server discovers @supabase/supabase-js
    // as a new dependency mid-session: Vite re-optimizes it and force-reloads
    // the page, which races the in-flight click and silently drops it (no
    // request is ever sent — confirmed by tracing network events during that
    // first click). Submitting twice, with a pause for the reload to settle
    // in between, absorbs that one-time reload here instead of in a real test.
    for (let attempt = 0; attempt < 2; attempt++) {
      await page.goto(`${baseURL}/login`)
      await page.getByLabel('Email').fill('warmup@example.com')
      await page.getByLabel('Password').fill('warmup-only-not-a-real-account')
      await page.getByRole('button', { name: 'Sign in' }).click()
      await page.waitForTimeout(4000)
    }

    for (let attempt = 0; attempt < 2; attempt++) {
      await page.goto(`${baseURL}/scouting`)
      await page.getByLabel('Note id').fill('00000000-0000-4000-8000-000000000000')
      await page.getByRole('button', { name: 'Look up' }).click()
      await page.waitForTimeout(4000)
    }
  } catch {
    // Best-effort warm-up only; a real failure here still surfaces in the
    // actual tests below, with a clear assertion instead of a silent skip.
  } finally {
    await browser.close()
  }
}
