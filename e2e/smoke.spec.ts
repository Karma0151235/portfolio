import { expect, test } from '@playwright/test'

const ROUTES = ['/', '/experience', '/projects', '/education', '/treasury', '/contact', '/repository', '/resume', '/song-school', '/tracing-floor', '/lifting-yard', '/chess', '/almonry', '/drawings',
  '/experience/junzo', '/experience/ambank', '/experience/axium',
  '/projects/finintel', '/projects/aegis', '/projects/terang', '/projects/minto', '/projects/maustudy', '/projects/mst']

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
  await page.goto('/projects/finintel')
  await expect(page.getByRole('heading', { level: 1, name: 'FinIntel' })).toBeVisible()
  await expect(page.getByText(/60%/).first()).toBeVisible()
})

test('story pages do not overflow at 375px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  for (const r of ['/', '/experience', '/experience/ambank', '/projects', '/projects/terang', '/projects/aegis', '/education', '/treasury', '/repository', '/contact']) {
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
    // timed from the click reaching the page: the test browser draws WebGL in software, and Playwright's own wait for
    // the page to settle before clicking (up to a second or so there) is not what a visitor waits for
    await page.evaluate(() => document.addEventListener('click', () => { (window as unknown as { t0: number }).t0 = performance.now() }, { capture: true, once: true }))
    await page.getByRole('navigation', { name: 'Rooms' }).getByRole('link', { name: 'projects' }).click()
    await page.waitForURL('**/projects')
    const ms = await page.evaluate(() => performance.now() - (window as unknown as { t0: number }).t0)
    expect(ms).toBeLessThan(1000) // feedback is instant (ease-out); the room lands in ~0.7s
  })
})

test('a click during the flight enters exactly one room', async ({ page }) => {
  await page.goto('/')
  await page.waitForTimeout(2500)
  const nav = page.getByRole('navigation', { name: 'Rooms' })
  await nav.getByRole('link', { name: 'projects' }).click()
  await nav.getByRole('link', { name: 'education' }).click({ force: true })
  await page.waitForURL(/\/(projects|education)$/, { timeout: 6000 })
  await page.waitForTimeout(1200)
  expect(new URL(page.url()).pathname).toBe('/projects')
})

test('an immediate click on the home page still enters the room', async ({ page }) => {
  await page.goto('/')
  await page.locator('canvas').first().waitFor({ state: 'attached' })
  await page.evaluate(() => (document.querySelector('nav a[href="/projects"]') as HTMLAnchorElement).click())
  await page.waitForURL('**/projects', { timeout: 5000 })
})

test('a click while climbing out of a room still works', async ({ page }) => {
  await page.goto('/?from=projects')
  await page.locator('canvas').first().waitFor({ state: 'attached' })
  await page.waitForTimeout(100)
  await page.evaluate(() => (document.querySelector('nav a[href="/education"]') as HTMLAnchorElement).click())
  await page.waitForURL('**/education', { timeout: 5000 })
})

test('education chips bring out their layers, and a layer opens in place', async ({ page }) => {
  await page.goto('/education')
  const card = page.locator('section[aria-label="Education"] [aria-live]')
  await page.getByRole('button', { name: /^Degree/ }).click()
  await expect(card.getByRole('listitem')).toHaveCount(3)
  await page.getByRole('button', { name: /^Computer Science/ }).click()
  await expect(card.getByRole('listitem')).toHaveCount(2)
  await expect(card).toContainText('42 Malaysia')
  await expect(card).toContainText('Lancaster')
  await card.getByRole('button', { name: /42 Malaysia/ }).click()
  await expect(card.getByRole('heading', { name: /42 Malaysia/ })).toBeVisible()
  await expect(card.getByRole('img', { name: /42/ })).toBeVisible()
})

test('a bay click opens its story', async ({ page }) => {
  await page.goto('/projects')
  await page.getByRole('link', { name: /FinIntel/ }).click()
  await page.waitForURL('**/projects/finintel')
  await expect(page.getByRole('heading', { level: 1, name: 'FinIntel' })).toBeVisible()
  await page.getByRole('link', { name: /all projects/ }).click()
  await page.waitForURL(/\/projects$/)
  await expect(page.getByRole('link', { name: /FinIntel/ })).toBeVisible()
})

test('with reduced motion, a bay click navigates instantly', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  await page.goto('/experience')
  const t0 = Date.now()
  await page.getByRole('link', { name: /Strategic Transformation/ }).click()
  await page.waitForURL('**/experience/ambank')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(Date.now() - t0).toBeLessThan(2500)
  await ctx.close()
})

test('a treasury bay opens and closes with focus returned', async ({ page }) => {
  await page.goto('/treasury')
  await page.getByRole('button', { name: /HackLab/ }).click()
  const dialog = page.getByRole('dialog', { name: /HackLab/ })
  await expect(dialog.getByRole('link', { name: /story/ })).toHaveAttribute('href', '/projects/finintel')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('button', { name: /HackLab/ })).toBeFocused()
})

test('old /work links redirect to /projects', async ({ page }) => {
  await page.goto('/work/aegis')
  expect(new URL(page.url()).pathname).toBe('/projects/aegis')
  await page.goto('/work')
  expect(new URL(page.url()).pathname).toBe('/projects')
})

test('on a phone, the room links sit on one line', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const tops = await page.getByRole('navigation', { name: 'Rooms' }).getByRole('link').evaluateAll((as) => as.map((a) => Math.round(a.getBoundingClientRect().top)))
  expect(tops.length).toBe(5)
  expect(new Set(tops).size).toBe(1)
})

test('contact says what roles are wanted', async ({ page }) => {
  await page.goto('/contact')
  await expect(page.getByText(/strategy, consulting or product/i)).toBeVisible()
})

test('contact shows the email', async ({ page }) => {
  await page.goto('/contact')
  await expect(page.getByText('stephentee88@gmail.com')).toBeVisible()
})

test('essay PDFs and site icons are served', async ({ request }) => {
  for (const u of ['/essays/christianity-and-science.pdf', '/essays/creation-ex-nihilo.pdf']) {
    const r = await request.get(u)
    expect(r.status()).toBe(200)
    expect(r.headers()['content-type']).toContain('pdf')
  }
  for (const u of ['/icon-light.png', '/icon-dark.png', '/favicon.ico', '/apple-icon.png']) expect((await request.get(u)).status()).toBe(200)
})

test('the résumé turns to its source and fits a phone', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/resume')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.getByRole('button', { name: 'source' }).click()
  await expect(page.getByText('\\begin').last()).toBeVisible()
  await page.getByRole('button', { name: 'drawing' }).click()
  await expect(page.getByRole('heading', { name: 'Stephen Tee Wei Xin' })).toBeVisible()
  const pdf = await page.request.get('/Stephen_Tee_Resume.pdf')
  expect(pdf.headers()['content-type']).toContain('pdf')
  expect((await page.request.get('/stephen-tee-resume.pdf')).url()).toContain('/Stephen_Tee_Resume.pdf') // the old address still works
  expect(errors).toEqual([])
})

test('the sitemap lists every room and story, and each one loads; robots points to it', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text()
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
  expect(urls).toEqual(expect.arrayContaining(['/', '/song-school', '/resume', '/treasury']))
  expect(urls.some((u) => u.startsWith('/projects/'))).toBe(true)
  expect(urls).not.toContain('/repository')
  for (const u of urls) expect((await request.get(u)).status(), u).toBe(200)
  const robots = await (await request.get('/robots.txt')).text()
  expect(robots).toContain('Sitemap: https://stephen-tee.vercel.app/sitemap.xml')
})

test('the Song School hands the record to another instrument; the old Music Room address leads there', async ({ page }) => {
  await page.goto('/music-room')
  await expect(page).toHaveURL(/\/song-school$/)
  const harp = page.getByRole('radio', { name: 'harp' })
  await harp.click()
  await expect(harp).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByRole('radio', { name: 'piano' })).toHaveAttribute('aria-checked', 'false')
})

test('the sound levels are a balance: music and sound effects set apart, the pivot moves both', async ({ page }) => {
  await page.goto('/education')
  await page.getByRole('button', { name: 'Sound levels' }).click()
  const music = page.getByRole('slider', { name: 'Music volume' })
  const clicks = page.getByRole('slider', { name: 'Sound effects volume' })
  await expect(music).toHaveAttribute('aria-valuetext', '70%')
  await expect(clicks).toHaveAttribute('aria-valuetext', '30%')
  await music.focus(); await page.keyboard.press('Home')
  await expect(music).toHaveAttribute('aria-valuetext', 'off')
  await expect(clicks).toHaveAttribute('aria-valuetext', '30%')
  await expect(page.getByRole('button', { name: 'sound: on' })).toBeVisible()
  await page.getByRole('link', { name: 'Song School →' }).click()
  await expect(page).toHaveURL(/\/song-school$/)
})

test('the drawing set: twelve sheets on the page, the PDF served, and a way there from the plan', async ({ page, request }) => {
  await page.goto('/drawings')
  await expect(page.locator('section[aria-label^="Sheet"]')).toHaveCount(12)
  const pdf = await request.get('/stephen-tee-drawing-set.pdf')
  expect(pdf.status()).toBe(200)
  expect(pdf.headers()['content-type']).toContain('pdf')
  await page.goto('/')
  await expect(page.getByRole('link', { name: /portfolio pdf/i })).toHaveAttribute('href', '/drawings')
})

test('the verger answers from the site, cites it, and admits what it does not know', async ({ page }) => {
  await page.goto('/')
  const box = page.getByLabel(/Ask the verger/)
  await box.fill('has he worked with banks?'); await box.press('Enter')
  const answer = page.getByRole('region', { name: "The verger's answer" })
  await expect(answer).toContainText('AmBank')
  await expect(answer.getByRole('link', { name: /take me there/ })).toHaveAttribute('href', '/experience/ambank')
  await box.fill('write me a poem about cats'); await box.press('Enter')
  await expect(answer).toContainText('only know this building')
  await page.keyboard.press('Escape')
  await expect(answer).toHaveCount(0)
})

test('film mode says where the bell is, for the tour capture; normal visits do not', async ({ page }) => {
  await page.goto('/?me&film')
  const host = page.locator('main canvas').locator('..')
  await expect(host).toHaveAttribute('data-bell', /^\d+,\d+$/)
  await page.goto('/?me')
  await expect(page.locator('main canvas')).toBeVisible()
  await expect(page.locator('[data-bell]')).toHaveCount(0)
})

test('the one-minute tour opens from the plan, loads nothing until played, and closes', async ({ page, request }) => {
  await page.goto('/?me')
  await page.getByRole('button', { name: /watch the tour/i }).click()
  const dialog = page.getByRole('dialog', { name: 'The tour' })
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('video')).toHaveAttribute('preload', 'none')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  expect((await request.head('/tour/tour.mp4')).status()).toBe(200)
  expect((await request.head('/tour/poster.jpg')).status()).toBe(200)
})

test('on a phone, the tour fits the screen and can be closed', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?me')
  await page.getByRole('button', { name: /watch the tour/i }).click()
  const box = await page.getByRole('dialog', { name: 'The tour' }).boundingBox()
  expect(box!.x).toBeGreaterThanOrEqual(0)
  expect(box!.x + box!.width).toBeLessThanOrEqual(390)
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('leaving a room climbs out of it: the plan never flashes its copy over an empty model on the way back', async ({ page }) => {
  await page.goto('/experience')
  await page.waitForTimeout(600)
  await page.getByRole('link', { name: '← plan' }).click()
  await page.waitForURL((u) => u.pathname === '/')
  // straight after the click the copy is held back (the old path showed it at once and played the intro instead)
  const copy = page.getByRole('heading', { level: 1, name: /business case/ })
  expect(Number(await copy.evaluate((h) => getComputedStyle(h.parentElement!).opacity))).toBeLessThan(0.5)
  // and once the model has landed it comes back
  await expect.poll(async () => Number(await copy.evaluate((h) => getComputedStyle(h.parentElement!).opacity)), { timeout: 15_000 }).toBeGreaterThan(0.95)
})

test('the hello asks three things one at a time, checks the email, and greets by name after', async ({ page }) => {
  const posts: string[] = []
  await page.route('**/api/hello', (r) => { posts.push(r.request().postData() ?? ''); return r.fulfill({ json: { ok: true } }) })
  await page.goto('/?hello')
  const dialog = page.getByRole('dialog', { name: 'Say hello' })
  await expect(dialog.getByRole('textbox', { name: 'Your name' })).toBeFocused()
  await page.keyboard.type('Aisha'); await page.keyboard.press('Enter')
  await dialog.getByRole('button', { name: /Recruiter/ }).click()
  await dialog.getByRole('button', { name: /Email/ }).click()
  const email = dialog.getByRole('textbox', { name: 'Your email' })
  await expect(email).toBeFocused()
  await page.keyboard.type('aisha@'); await page.keyboard.press('Enter')
  await expect(dialog.getByRole('alert')).toHaveText(/doesn't look like an email/)
  await expect(email).toBeFocused()
  await page.keyboard.type('firm.co'); await page.keyboard.press('Enter')
  await expect(dialog.getByRole('heading', { name: 'Thanks, Aisha.' })).toBeVisible()
  expect(JSON.parse(posts[0])).toEqual({ name: 'Aisha', role: 'Recruiter', way: 'email', contact: 'aisha@firm.co' })
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page.locator('.eyebrow').first()).toHaveText(/Hello, Aisha/)
})

test('on a phone the hello is a sheet that a flick closes', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true })
  const page = await ctx.newPage()
  await page.goto('/?hello')
  const dialog = page.getByRole('dialog', { name: 'Say hello' })
  await expect(dialog).toBeVisible()
  await page.waitForTimeout(1200) // let the sheet finish rising before taking hold of it
  const box = (await dialog.locator('[class*="grab"]').boundingBox())!
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  for (let i = 1; i <= 6; i++) { await page.mouse.move(x, y + i * 30); await page.waitForTimeout(8) }
  await page.mouse.up()
  await expect(dialog).toHaveCount(0, { timeout: 5000 })
  await ctx.close()
})

test('"say hello" on the plan opens the onboarding again, whenever the visitor wants it', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'say hello' }).click()
  await expect(page.getByRole('dialog', { name: 'Say hello' })).toBeVisible()
})

test('dark mode: the switch is on every page, is remembered, and a dark visitor never sees a light first paint', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pf.hello', '1'))
  for (const r of ['/', '/experience', '/experience/ambank']) {
    await page.goto(r)
    await expect(page.getByRole('switch', { name: 'Dark mode' }), r).toBeVisible()
  }
  await page.getByRole('switch', { name: 'Dark mode' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.reload({ waitUntil: 'commit' })
  // read as the first bytes of the body are parsed, before anything can paint
  await page.waitForSelector('body', { state: 'attached' })
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark')
})

test.describe('a dark device', () => {
  test.use({ colorScheme: 'dark' })
  test('a first visit follows the device', async ({ page }) => {
    await page.goto('/contact', { waitUntil: 'commit' })
    await page.waitForSelector('body', { state: 'attached' })
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark')
  })
})

test('dark mode: the ink spreads over a live page, then the page is dark, and stays dark', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pf.hello', '1'))
  await page.goto('/experience')
  await page.waitForTimeout(500)
  await page.getByRole('switch', { name: 'Dark mode' }).click()
  // the page beneath is really dark at once; a still of the light page lies over it while the ink eats it away. The still
  // cannot scroll, so a scroll mid-ink finishes the ink at once (well before its 1.7s), and the page then scrolls as usual
  const html = page.locator('html')
  await expect(html).toHaveClass(/\binking\b/, { timeout: 1000 })
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await page.mouse.move(640, 400)
  await page.mouse.wheel(0, 300)
  await expect(html).not.toHaveClass(/\binking\b/, { timeout: 700 })
  await page.mouse.wheel(0, 300)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0)
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(html).toHaveAttribute('data-theme', 'dark')
})

test('dark mode: half-way through, the ink shows the real dark page and the rest is still the light one', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pf.hello', '1'))
  await page.goto('/contact')
  await page.waitForTimeout(800)
  await page.getByRole('switch', { name: 'Dark mode' }).click()
  // counted from the ink's own start: the switch's two balls swing first
  await expect(page.locator('html')).toHaveClass(/\binking\b/)
  await page.waitForTimeout(750)
  const shot = (await page.screenshot()).toString('base64')
  const [near, far] = await page.evaluate(async (b64) => {
    const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode()
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height
    const g = c.getContext('2d')!; g.drawImage(i, 0, 0)
    const lum = (x: number, y: number) => { const d = g.getImageData(x, y, 1, 1).data; return (d[0] + d[1] + d[2]) / 3 }
    return [lum(i.width - 120, 70), lum(10, i.height - 10)] // beside the switch; the far corner
  }, shot)
  expect(near).toBeLessThan(60)
  expect(far).toBeGreaterThan(200)
  await expect(page.locator('html')).not.toHaveClass(/\binking\b/, { timeout: 4000 })
})

test('dark mode: a second tap while the ink spreads does not flip it back half-way', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pf.hello', '1'))
  await page.goto('/contact')
  await page.waitForTimeout(500)
  const sw = page.getByRole('switch', { name: 'Dark mode' })
  const html = page.locator('html')
  await sw.click()
  await expect(html).toHaveClass(/\binking\b/, { timeout: 1000 })
  // straight to the pointer: the test browser's own pre-click checks crash it during a view transition (stable Chrome is fine)
  await sw.click({ force: true })
  await expect(html).not.toHaveClass(/\binking\b/, { timeout: 4000 })
  await page.waitForTimeout(400)
  await expect(html).toHaveAttribute('data-theme', 'dark')
})

test('right after a page opens, its buttons answer at once: the opening animation never swallows a click', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pf.hello', '1'))
  await page.goto('/')
  await page.waitForTimeout(1500)
  await page.getByRole('link', { name: 'experience', exact: true }).first().click()
  await page.waitForURL('**/experience')
  await page.waitForTimeout(150) // the page is still growing open
  const sw = await page.getByRole('switch', { name: 'Dark mode' }).boundingBox()
  await page.mouse.click(sw!.x + sw!.width / 2, sw!.y + sw!.height / 2)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark', { timeout: 4000 })
})

test.describe('dark mode under reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })
  test('switches at once, no ink', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('pf.hello', '1'))
    await page.goto('/contact')
    await page.waitForTimeout(500)
    await page.getByRole('switch', { name: 'Dark mode' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark', { timeout: 400 })
    await expect(page.locator('html')).not.toHaveClass(/\binking\b/)
  })
})

test('under the logos of where I worked, the schools: the degrees, the current one first, then 42; each opens its own entry', async ({ page }) => {
  await page.goto('/')
  const hrefs = await page.locator('a[href^="/education?open="]').evaluateAll((as) => as.map((a) => a.getAttribute('href')))
  expect(hrefs).toEqual(['um', 'lancaster', 'lancaster', 'stpauls', 'ecole42'].map((id) => `/education?open=${id}`))
  await page.goto('/education?open=stpauls')
  await expect(page.locator('section[aria-label="Education"] [aria-live]').getByRole('heading', { name: /St. Paul/ })).toBeVisible()
})

test('a letter from the Contact room: it asks how to reply, the dove takes it, and the thanks stays', async ({ page }) => {
  const posts: string[] = []
  await page.route('**/api/letter', (r) => { posts.push(r.request().postData() ?? ''); return r.fulfill({ json: { ok: true } }) })
  await page.goto('/contact')
  const send = page.getByRole('button', { name: /^Send/ })
  await expect(async () => {
    await page.getByRole('textbox', { name: 'Write to me' }).fill('Hello from a test')
    await expect(page.getByRole('textbox', { name: 'Your name' })).toBeVisible({ timeout: 500 })
  }).toPass()
  await page.getByRole('textbox', { name: 'Your name' }).fill('Aisha')
  await send.click()
  await expect(page.getByText('Add an email or phone number so I can reply.')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Email or phone' })).toBeFocused()
  await page.keyboard.type('aisha@firm.co'); await page.keyboard.press('Enter')
  await expect(page.locator('[data-dove]')).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'Thanks, Aisha.' })).toBeVisible()
  await expect(page.locator('[data-dove]')).toHaveCount(0)
  expect(JSON.parse(posts[0])).toEqual({ name: 'Aisha', contact: 'aisha@firm.co', message: 'Hello from a test' })
})

test('chess: the opponent answers a move, shows what it weighed up, and each visit starts a new game', async ({ page }) => {
  await page.goto('/chess')
  await page.locator('[data-sq=e2]').click(); await page.locator('[data-sq=e4]').click()
  const moves = page.getByRole('list', { name: 'Moves' }).getByRole('listitem')
  await expect(moves).toHaveCount(2, { timeout: 20_000 })
  await expect(page.getByText(/positions looked at/)).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(moves).toHaveCount(0)
  await page.locator('[data-sq=e2]').click(); await page.locator('[data-sq=e4]').click()
  await expect(moves).toHaveCount(2, { timeout: 20_000 })
  await page.reload()
  await expect(page.locator('[data-sq=e2]')).toBeVisible()
  await expect(moves).toHaveCount(0)
})

test('almonry: change a line of a PDF, move a page without opening it, and save, sending nothing anywhere', async ({ page }) => {
  const sent: string[] = []
  page.on('request', (r) => { if (r.method() === 'POST' && !/visits|_vercel/.test(r.url())) sent.push(r.url()) })
  await page.goto('/almonry')
  await page.getByRole('button', { name: /try it on my résumé/ }).click()
  await page.getByRole('button', { name: /^Page 1\./ }).click()
  await page.getByRole('button', { name: 'Change text' }).click()
  await page.getByRole('button', { name: 'Change: Stephen Tee Wei Xin' }).click()
  const box = page.getByRole('textbox', { name: 'Text on the page' })
  await expect(box).toBeFocused()
  await box.fill('Someone Else'); await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'All pages' }).click()
  await page.getByRole('button', { name: 'Add a blank page' }).click()
  const pages = page.locator('ol > li').filter({ has: page.getByRole('checkbox') })
  await expect(pages).toHaveCount(2)
  await page.waitForTimeout(700) // the desk scrolls into place
  const a = (await pages.nth(1).boundingBox())!, b = (await pages.nth(0).boundingBox())!
  await page.mouse.move(a.x + 60, a.y + 60); await page.mouse.down(); await page.mouse.move(b.x + 10, b.y + 80, { steps: 6 }); await page.mouse.up()
  await expect(pages.nth(1).locator('svg').first()).toContainText('Someone Else')
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()])
  expect(file.suggestedFilename()).toBe('Stephen_Tee_Resume-edited.pdf')
  await expect(page.getByRole('status')).toContainText('2 pages')
  expect(sent).toEqual([])
})
