import { test, expect, type Page } from '@playwright/test'
import { createRequire } from 'node:module'

async function aligned(page: Page, id: string) {
  await expect
    .poll(async () => page.locator(id).evaluate((el) => Math.abs(el.getBoundingClientRect().top)))
    .toBeLessThan(2)
}

test('flybys, landing, resource loading, and return trip', async ({ page }) => {
  const errors: string[] = []
  const requests: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(res.url())
  })
  page.on('request', (req) => requests.push(req.url()))
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(requests.filter((r) => r.includes('/grove'))).toHaveLength(1)
  expect(requests.some((r) => r.includes('DigitalPet'))).toBe(false)
  expect(requests.filter((r) => !r.startsWith(page.url()) && !r.startsWith('data:'))).toEqual([])
  await expect(page.locator('#home .world a, #about .world a')).toHaveCount(0)
  const rocket = page.locator('.rocket')
  const launch = await rocket.getAttribute('style')
  await page.getByText('Start journey').click()
  await aligned(page, '#about')
  await expect(page.locator('nav [href="#about"]')).toHaveAttribute('aria-current', 'location')
  expect(await rocket.getAttribute('style')).not.toBe(launch)
  await page.getByText('Next planet').click()
  await aligned(page, '#station')
  await page.getByLabel('Land on the project planet').click()
  await aligned(page, '#projects')
  await expect(page.getByRole('article')).toHaveCount(3)
  for (const name of ['Tab-Mission', 'treesight', 'vibeone']) {
    await expect(page.locator('article a[href="https://github.com/kuk1song/' + name + '"]')).toBeVisible()
  }
  await page.getByText('Back to orbit').click()
  await aligned(page, '#home')
  expect(errors).toEqual([])
})

test('direct links, reduced motion and accessible essentials', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#projects')
  await aligned(page, '#projects')
  await expect(page.locator('.calm')).toBeVisible()
  await page.getByLabel('Kuki Song home').click()
  await aligned(page, '#home')
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  await page.addScriptTag({ path: createRequire(import.meta.url).resolve('axe-core/axe.min.js') })
  const issues = await page.evaluate(async () => {
    const result = await window['axe'].run()
    return result.violations
      .filter((v) => ['serious', 'critical'].includes(v.impact))
      .map((v) => [v.id, v.nodes.map((n) => n.target)])
  })
  expect(issues).toEqual([])
  await page.getByLabel('Enable motion').click()
  await page.getByLabel('Pause motion').click()
  await page.locator('nav [href="#projects"]').click()
  await aligned(page, '#projects')
  await page.goto('/#products')
  await aligned(page, '#projects')
})

test('companion, charging, keyboard dismissal and sound', async ({ page }) => {
  await page.goto('/')
  const sound = page.getByLabel('Ambient sound')
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  await sound.click()
  await page.getByLabel('Show pet').click()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await page.getByRole('button', { name: 'Laser' }).click()
  await expect(page.getByText('Zap!')).toBeVisible()
  await page.locator('.dock').click()
  await expect(page.locator('.dock')).toContainText('100%')
  await page.keyboard.press('Escape')
  await expect(page.locator('.minibot')).toHaveCount(0)
})

test('short, narrow and landscape layouts', async ({ page }) => {
  await page.goto('/')
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [568, 320],
    [844, 390],
    [768, 1024],
    [1024, 768],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => document.fonts.ready)
    await expect
      .poll(
        async () =>
          page.evaluate(() => {
            const outside = Array.from(
              document.querySelectorAll('nav a,.copy a,article a,footer a,h1,h2'),
            ).filter((el) => {
              const rect = el.getBoundingClientRect()
              return rect.left < -1 || rect.right > innerWidth + 1
            })
            return outside.map((el) => el.textContent)
          }),
        { message: width + ' × ' + height },
      )
      .toEqual([])
  }
})

test('unknown paths still offer a way home', async ({ page }) => {
  await page.goto('/missing-page')
  await page.getByRole('link', { name: 'RETURN TO HOME' }).click()
  await expect(page.locator('h1')).toContainText('Human')
})

test('keyboard navigation, focus and legacy links stay reachable', async ({ page, browserName }) => {
  // WebKit on macOS uses Option-Tab to include links in keyboard traversal.
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.keyboard.press(tab)
  await expect(page.getByText('Skip to projects')).toBeFocused()
  await page.keyboard.press('Enter')
  await aligned(page, '#projects')
  await page.keyboard.press(tab)
  await expect(page.locator('.preview').first()).toBeFocused()
  await expect(page.locator('a[href^="mailto:"]').first()).toBeVisible()
  await page.goto('/#about')
  await aligned(page, '#about')
  await page.locator('#about a[href="#station"]').click()
  await aligned(page, '#station')
  await page.locator('#station .primary').click()
  await aligned(page, '#projects')
})
