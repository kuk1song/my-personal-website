import { expect, test } from '@playwright/test'

const film = (route: string) => '?view=flight&cut=film&route=' + route

test('cinema compares three routes at both sizes and opens the selected flight', async ({ page }) => {
  await page.goto('/studies/?view=cinema')
  const link = (route: string) => page.locator(`a[href$="${film(route)}"]`)
  for (const size of ['手机', '桌面']) {
    const option = page.getByRole('button', { name: size, exact: true })
    await option.click()
    await expect(option).toHaveAttribute('aria-pressed', 'true')
    for (const route of ['dawn', 'eclipse', 'polar']) {
      const card = link(route)
      await expect(card).toBeVisible()
      const image = card.locator('img')
      await image.scrollIntoViewIfNeeded()
      await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
    }
  }
  await link('eclipse').click()
  await expect(page.getByLabel('Flight path')).toHaveValue('1')
  const portrait = page.locator('.film .porthole img')
  await expect(portrait).toBeInViewport()
  await expect.poll(() => portrait.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  await expect(page.getByRole('button', { name: 'Start flight with sound', exact: true })).toBeInViewport()
  await expect(page.locator('.listen')).toHaveAttribute('aria-pressed', 'false')
})

test('flight moves on request, yields to manual input and respects mute on resume', async ({
  page,
  isMobile,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/studies/' + film('dawn'))
  await expect(page.locator('canvas')).toHaveAttribute('data-ready', 'true', { timeout: 12000 })
  const sound = page.locator('.listen')
  const pause = page.getByRole('button', { name: 'Pause flight' })
  const resume = page.getByRole('button', { name: 'Resume flight' })
  const position = () => page.evaluate(() => window.scrollY)
  await page.getByRole('button', { name: 'Start flight with sound', exact: true }).click()
  await expect(pause).toBeInViewport()
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(position).toBeGreaterThan(20)
  await page.keyboard.press('Escape')
  await expect(resume).toBeInViewport()
  const stopped = await position()
  expect(stopped).toBeGreaterThan(0)
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  expect(await position()).toBe(stopped)
  await resume.click()
  await expect(pause).toBeInViewport()
  await expect.poll(position).toBeGreaterThan(stopped + 10)
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  if (isMobile) {
    await pause.tap()
  } else {
    await page.mouse.wheel(0, 120)
    await expect.poll(position).toBeGreaterThan(stopped + 100)
  }
  await expect(resume).toBeInViewport()
  await page.getByRole('button', { name: 'Reduce motion' }).click()
  await expect(resume).toBeHidden()
  await expect(page.locator('.still-frame')).toBeVisible()
  expect(errors).toEqual([])
})

for (const fallback of ['reduced motion', 'unavailable WebGL']) {
  test('cinema keeps navigation and disables automatic flight with ' + fallback, async ({ page }) => {
    if (fallback === 'reduced motion') {
      await page.emulateMedia({ reducedMotion: 'reduce' })
    } else {
      await page.addInitScript(() => {
        HTMLCanvasElement.prototype.getContext = () => null
      })
    }
    await page.goto('/studies/' + film('polar'))
    const still = page.locator('.still-frame')
    await expect(still).toHaveCSS('background-image', /pass-0-polar/)
    await expect(page.getByRole('button', { name: /^(Start|Pause|Resume) flight/ })).toHaveCount(0)
    await page.locator('nav a[href="#about"]').click()
    await expect(page.locator('#about h2')).toBeInViewport()
    await expect(still).toHaveCSS('background-image', /pass-1-polar/)
  })
}

test('cinema shots support deep links and the portfolio links back to both Ritasto destinations', async ({
  page,
}) => {
  await page.goto('/studies/?view=cinema&at=rocks')
  const cards = page.locator('.study-list a')
  for (const name of ['开场', '飞船', '陨石', '星环']) {
    await page.getByRole('button', { name, exact: true }).click()
    await expect
      .poll(() =>
        cards
          .locator('img')
          .evaluateAll(
            (imgs) => imgs.filter((i: HTMLImageElement) => i.complete && i.naturalWidth > 0).length,
          ),
      )
      .toBe(3)
  }
  await cards.last().click()
  await expect(page).toHaveURL(/route=polar&shot=orbit/)
  await expect(page.locator('.track')).toHaveAttribute('data-orbit', '', { timeout: 12000 })
  const start = await page.evaluate(() => scrollY)
  await page.getByRole('button', { name: 'Orbit planet' }).click()
  await expect(page.locator('#about h2')).toBeInViewport()
  expect(await page.evaluate(() => scrollY)).toBe(start)
  await page.locator('nav [href="#work"]').click()
  await expect(page.locator('#work h2')).toBeInViewport()
  await expect(page.locator('#work article')).toHaveCount(3)
  await expect(page.locator('.ritasto h3 a')).toHaveAttribute('href', 'https://ritasto.com/')
  await expect(page.locator('.ritasto > a')).toHaveAttribute('href', 'https://preview.ritasto.com/')
})

test('the window is silent until contact and the crew can signal back', async ({ page, isMobile }) => {
  const covers: string[] = []
  const audio: string[] = []
  page.on('request', (req) => {
    if (/\/window[-.].*webp/.test(req.url())) covers.push(req.url())
    if (req.url().includes('.mp3')) audio.push(req.url())
  })
  await page.goto('/studies/' + film('dawn'))
  await expect(page.locator('canvas')).toHaveAttribute('data-ready', 'true', { timeout: 12000 })
  expect(covers).toHaveLength(1)
  expect(covers[0].includes('portrait')).toBe(isMobile)
  expect(audio).toEqual([])
  await page.locator('.handshake').click()
  await expect(page.locator('.frost').first()).toBeAttached()
  await expect(page.getByRole('button', { name: 'Pause flight' })).toBeInViewport()
  await expect.poll(() => audio.length).toBeGreaterThanOrEqual(4)
})

test('the journey reaches the portfolio without forcing audio when a sound request fails', async ({
  page,
}) => {
  await page.route(/\.mp3/, (route) => route.abort())
  test.setTimeout(80000)
  await page.goto('/studies/' + film('dawn'))
  await expect(page.locator('canvas')).toHaveAttribute('data-ready', 'true', { timeout: 12000 })
  await page.locator('.follow').click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Pause flight' })).toBeInViewport()
  await expect(page.locator('.transport')).toHaveCount(0, { timeout: 60000 })
  await expect(page.locator('#work h2')).toBeInViewport()
  await expect(page.locator('.listen')).toHaveAttribute('aria-pressed', 'false')
})
