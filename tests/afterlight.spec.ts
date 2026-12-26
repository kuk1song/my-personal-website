import { expect, test, type Page } from '@playwright/test'

const entry = '/studies/?view=afterlight'

async function checkWork(page: Page) {
  const work = page.locator('#work')
  await expect(work.getByRole('heading', { name: 'Selected work' })).toBeInViewport()
  await work.getByRole('button', { name: 'Ritasto' }).click()
  await expect(work.locator('a[href="https://ritasto.com/"]')).toBeVisible()
  await expect(work.locator('a[href="https://preview.ritasto.com/"]')).toBeVisible()
}

test.use({ deviceScaleFactor: 1, reducedMotion: 'no-preference' })

test('Afterlight launches silently, pauses on edition change and replays from the portfolio', async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60000)
  if (!isMobile) await page.setViewportSize({ width: 960, height: 660 })
  const audio: string[] = []
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('request', (req) => {
    if (/\.(mp3|wav|m4a|ogg|aac|opus)([?#]|$)/i.test(req.url())) audio.push(req.url())
  })
  await page.goto(entry + '&edition=halo')
  const root = page.locator('main.afterlight')
  await expect(page.locator('main.afterlight.is-still, canvas[data-rendered=true]')).toBeVisible({
    timeout: 25000,
  })
  if (await page.locator('main.afterlight.is-still').count()) {
    const supported = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
    test.skip(!supported, 'No WebGL2 context. The static experience is tested separately.')
  }
  await expect(root.locator('canvas[data-rendered=true]')).toBeVisible()
  const button = (name: string) => root.getByRole('button', { name, exact: true })
  const edition = root.getByLabel('Flight edition')
  await expect(edition).toHaveValue('halo')
  await button('Mute sound').click()
  await button('Begin voyage').click()
  await expect(button('Pause voyage')).toBeInViewport({ timeout: 10000 })
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(10)
  await button('Pause voyage').click()
  await button('Resume voyage').click()
  await expect(button('Pause voyage')).toBeVisible()
  await edition.selectOption('veil')
  await expect(edition).toHaveValue('veil')
  await expect(page).toHaveURL(/[?&]edition=veil(?:[&#]|$)/)
  await expect(button('Resume voyage')).toBeInViewport()
  expect(audio).toEqual([])
  const timeline = page.getByLabel('Voyage time in seconds')
  for (const [seconds, action] of [
    [10, 'Follow the lights'],
    [23, 'Reveal the sun'],
    [39, 'Tilt the rings'],
  ] as const) {
    await timeline.evaluate((el: HTMLInputElement, time) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, String(time))
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, seconds)
    await expect(button(action)).toHaveAttribute('aria-pressed', 'false')
    await button(action).click()
    await expect(root.locator('.al-invitation button')).toHaveAttribute('aria-pressed', 'true')
  }
  await button('About').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await button('Close').click()

  // Return keyboard control to the page so End seeks the voyage, not the native select.
  await edition.focus()
  await edition.blur()
  await page.keyboard.press('End')
  await checkWork(page)
  await button('Replay voyage').click()
  await expect(button('Begin voyage')).toBeInViewport()
  expect(errors).toEqual([])
})

for (const mode of ['reduced motion', 'unavailable WebGL'] as const) {
  test('Afterlight shows a still and links to work with ' + mode, async ({ page }) => {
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
    await page.goto(entry + '&edition=veil')
    const still = page.locator('main.afterlight.is-still')
    await expect(still).toBeVisible({ timeout: 12000 })
    await expect(still.getByRole('button', { name: 'Begin voyage' })).toHaveCount(0)
    const poster = still.locator('img.al-plate')
    await expect(poster).toBeVisible()
    await expect.poll(() => poster.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
    await still.locator('a[href="#work"]:visible').first().click()
    await checkWork(page)
  })
}
