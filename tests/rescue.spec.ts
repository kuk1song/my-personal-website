import { expect, test, type Locator } from '@playwright/test'

const rescue = '/studies/?view=rescue'

async function checkWork(work: Locator) {
  await expect(work.getByRole('heading', { name: 'Selected work' })).toBeInViewport()
  await expect(work.getByRole('button', { name: 'Tab Mission' })).toHaveAttribute('aria-pressed', 'true')
  const ritasto = work.getByRole('button', { name: 'Ritasto' })
  await ritasto.click()
  await expect(ritasto).toHaveAttribute('aria-pressed', 'true')
  await expect(work.getByRole('link', { name: 'Studio' })).toHaveAttribute('href', 'https://ritasto.com/')
  await expect(work.getByRole('link', { name: 'Gift gallery' })).toHaveAttribute(
    'href',
    'https://preview.ritasto.com/',
  )
}

// Keep the full controls and both layout breakpoints, with a smaller framebuffer for software WebGL.
test.use({ deviceScaleFactor: 1, reducedMotion: 'no-preference' })

test('rescue respects silent launch, pauses on route changes and reaches the portfolio', async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60000)
  if (!isMobile) await page.setViewportSize({ width: 960, height: 660 })
  const errors: string[] = []
  const audio: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('request', (req) => {
    if (req.url().includes('.mp3')) audio.push(req.url())
  })
  await page.goto(rescue)
  await expect(page.locator('.rescue.no-motion, canvas[data-rendered=true]')).toBeVisible({ timeout: 25000 })
  if (await page.locator('.rescue.no-motion').count()) {
    const supported = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
    test.skip(!supported, 'The browser has no WebGL2 context. The static route is covered separately.')
  }
  await expect(page.locator('canvas')).toHaveAttribute('data-rendered', 'true')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const path = page.getByLabel('Flight route')
  const progress = () =>
    page.locator('.rescue').evaluate((el) => window.scrollY / (el.clientHeight - window.innerHeight))
  await expect(path).toHaveValue('0')
  await expect(button('Begin flight with sound')).toBeEnabled()
  await button('Mute sound').click()
  await button('Begin silent flight').click()
  await expect(button('Pause flight')).toBeInViewport({ timeout: 10000 })
  await button('Pause flight').click()
  await expect(button('Resume flight')).toBeInViewport()
  expect(await progress()).toBeGreaterThan(0)
  expect(audio).toEqual([])

  await button('Enable sound').click()
  await button('Resume flight').click()
  await expect.poll(() => audio.length).toBeGreaterThan(0)
  await expect(button('Mute sound')).toHaveAttribute('aria-pressed', 'true')
  await path.selectOption({ label: 'Umbra' })
  await expect(page).toHaveURL(/[?&]course=umbra/)
  await expect(page.locator('.rescue')).toHaveAttribute('data-course', '1')
  await expect(button('Resume flight')).toBeInViewport()

  // Jump directly to the chapters instead of playing the full soundtrack in real time.
  const seek = page.getByRole('group', { name: 'Jump to scene' })
  for (const [name, seconds] of [
    ['Intercept', 8.35],
    ['Debris', 17.4],
    ['Rings', 23.5],
    ['Arrival', 38],
  ] as const) {
    await seek.getByRole('button', { name }).click()
    await expect.poll(progress).toBeCloseTo(seconds / 38, 2)
  }
  await expect(seek).toBeHidden()
  await checkWork(page.locator('#work'))
  const size = page.viewportSize()
  await page.setViewportSize({ width: size.height, height: size.width })
  await expect.poll(progress).toBeCloseTo(1, 2)
  await page.setViewportSize(size)
  await expect.poll(progress).toBeCloseTo(1, 2)
  await expect(page.locator('.rescue')).toHaveAttribute('data-phase', '3')
  await button('Return to the capsule').click()
  await expect.poll(progress).toBe(0)
  await expect(button('Begin flight with sound')).toBeInViewport()
  await expect(path).toHaveValue('1')
  await button('Reduce motion').click()
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Discover my work' })).toBeInViewport()
  expect(errors).toEqual([])
})

for (const mode of ['reduced motion', 'unavailable WebGL'] as const) {
  test('rescue keeps the author and projects accessible with ' + mode, async ({ page }) => {
    if (mode === 'reduced motion') {
      await page.emulateMedia({ reducedMotion: 'reduce' })
    } else {
      await page.addInitScript(() => {
        const canvas = HTMLCanvasElement.prototype
        canvas.getContext = new Proxy(canvas.getContext, {
          apply: (original, target, args) =>
            /webgl/i.test(args[0]) ? null : Reflect.apply(original, target, args),
        })
      })
    }
    await page.goto(rescue + '&course=umbra')
    const start = page.getByRole('link', { name: 'Discover my work' })
    await expect(start).toBeInViewport({ timeout: 12000 })
    await expect(page.locator('canvas')).toHaveCount(0)
    await expect
      .poll(() => page.locator('.r-plate').evaluate((el: HTMLImageElement) => el.naturalWidth))
      .toBeGreaterThan(0)
    await expect(page.getByRole('button', { name: /Begin .*flight/ })).toHaveCount(0)
    await expect(page.getByLabel('Flight route')).toHaveCount(0)
    await page.getByRole('button', { name: 'About' }).click()
    const dialog = page.getByRole('dialog', { name: 'About' })
    await expect(dialog.getByRole('heading', { name: 'Haokun Song' })).toBeVisible()
    await dialog.getByRole('button', { name: 'Close' }).click()
    await start.click()
    await expect(page).toHaveURL(/#work$/)
    await checkWork(page.locator('#work'))
  })
}
