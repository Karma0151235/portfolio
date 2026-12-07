import { expect, test } from '@playwright/test'

const ROUTES = ['/', '/experience', '/work', '/education', '/contact', '/repository',
  '/experience/junzo', '/experience/ambank', '/experience/axium',
  '/work/finintel', '/work/aegis', '/work/terang', '/work/minto', '/work/maustudy', '/work/mst']

for (const r of ROUTES) {
  test(`${r} loads clean`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(String(e)))
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
    const res = await page.goto(r)
    expect(res?.status()).toBe(200)
    await page.waitForTimeout(800)
    expect(errors).toEqual([])
  })
}

test('a deep link renders the whole story', async ({ page }) => {
  await page.goto('/work/finintel')
  await expect(page.getByRole('heading', { level: 1, name: 'FinIntel' })).toBeVisible()
  await expect(page.getByText(/60%/).first()).toBeVisible()
})

test('story pages do not overflow at 375px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  for (const r of ['/', '/experience', '/experience/ambank', '/work', '/work/terang', '/education', '/repository', '/contact']) {
    await page.goto(r)
    await page.waitForTimeout(300)
    const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
    expect(sw, r).toBeLessThanOrEqual(iw)
  }
})

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })
  test('home links go straight to the room', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(500)
    const t0 = Date.now()
    await page.getByRole('navigation', { name: 'Rooms' }).getByRole('link', { name: 'work' }).click()
    await page.waitForURL('**/work')
    expect(Date.now() - t0).toBeLessThan(1000)
  })
})

test('a click during the flight enters exactly one room', async ({ page }) => {
  await page.goto('/')
  await page.waitForTimeout(2500)
  const nav = page.getByRole('navigation', { name: 'Rooms' })
  await nav.getByRole('link', { name: 'work' }).click()
  await nav.getByRole('link', { name: 'education' }).click({ force: true })
  await page.waitForURL(/\/(work|education)$/, { timeout: 6000 })
  await page.waitForTimeout(1200)
  expect(new URL(page.url()).pathname).toBe('/work')
})

test('an immediate click on the home page still enters the room', async ({ page }) => {
  await page.goto('/')
  await page.locator('canvas').first().waitFor({ state: 'attached' })
  await page.evaluate(() => (document.querySelector('nav a[href="/work"]') as HTMLAnchorElement).click())
  await page.waitForURL('**/work', { timeout: 5000 })
})

test('a click while climbing out of a room still works', async ({ page }) => {
  await page.goto('/?from=work')
  await page.locator('canvas').first().waitFor({ state: 'attached' })
  await page.waitForTimeout(100)
  await page.evaluate(() => (document.querySelector('nav a[href="/education"]') as HTMLAnchorElement).click())
  await page.waitForURL('**/education', { timeout: 5000 })
})

test('the foundations drawing finishes on a phone while in view', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/education')
  const fig = page.locator('figure').first()
  await fig.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(1200)
  const ops = await fig.locator('div[class*="chip"]').evaluateAll((els) => els.map((e) => +getComputedStyle(e).opacity))
  expect(Math.min(...ops)).toBeGreaterThan(0.95)
})
