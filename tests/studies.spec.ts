import { test, expect, type Page } from '@playwright/test'
import { createRequire } from 'node:module'

const path = (key: string) => '/studies/?view=' + key

async function show(page: Page, key: string) {
  await page.goto(path(key))
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

test('study gallery, phone toggle, isolated root and previews', async ({ page }) => {
  const assets: string[] = []
  page.on('request', (req) => assets.push(req.url()))
  await page.goto('/')
  await expect(page.locator('#home')).toBeVisible()
  expect(
    assets.filter((url) => /galaxy|beacon|night-|figure-|observatory|Flight-|Folio-|Dusk-/.test(url)),
  ).toEqual([])
  await page.goto('/studies/')
  await expect(page.locator('.study-list a')).toHaveCount(4)
  for (const name of ['手机', '桌面']) {
    await page.getByText(name).click()
    await expect
      .poll(() =>
        page
          .locator('.capture img')
          .evaluateAll((imgs) => imgs.every((el) => (el as HTMLImageElement).naturalWidth > 0)),
      )
      .toBe(true)
  }
  await page.locator('[href="?view=folio"]').click()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('space flight renders, lands and plays only on request', async ({ page }) => {
  const resources: string[] = []
  page.on('request', (r) => resources.push(r.url()))
  await show(page, 'flight')
  await expect(page.locator('canvas')).toHaveAttribute('data-ready', 'true', { timeout: 10000 })
  expect(resources.some((url) => url.includes('.mp3'))).toBe(false)
  const sound = page.getByRole('button', { name: 'Soundtrack', exact: true })
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  await page.getByLabel('Choose soundtrack').click()
  await page.locator('input[type=file]').setInputFiles('studies/assets/beacon.mp3')
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  expect(await page.locator('audio').evaluate((el: HTMLAudioElement) => el.src.startsWith('blob:'))).toBe(
    true,
  )
  await sound.click()
  await page.locator('.depart').click()
  await expect(page.locator('#about h2')).toBeInViewport()
  await page.getByText('Continue flight').click()
  await expect(page.locator('#station h2')).toBeInViewport()
  await page.getByLabel('Land on project planet').click()
  await expect(page.locator('article').first()).toBeInViewport()
  await expect(page.locator('article')).toHaveCount(3)
})

test('flight stills survive unavailable WebGL and reduced motion', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await show(page, 'flight')
  await expect(page.locator('.still')).toBeVisible()
  await page.getByLabel('Enable motion').click()
  await expect(page.locator('.still-frame')).toHaveCSS('background-image', /pass-0/)
  await page.locator('nav a[href="#work"]').click()
  await expect(page.locator('#work h2')).toBeInViewport()
  await expect(page.locator('.still-frame')).toHaveCSS('background-image', /pass-2/)
})

test('sculptures cycle in both directions and records expand', async ({ page }) => {
  await show(page, 'folio')
  const art = page.locator('.sculpture img')
  await expect(art).toHaveAttribute('alt', 'Continuum')
  await page.getByLabel('Previous figure').click()
  await expect(art).toHaveAttribute('alt', 'Bloom')
  await page.getByLabel('Show next sculpture').click()
  await expect(art).toHaveAttribute('alt', 'Continuum')
  await page.getByLabel('Next figure').click()
  await expect(art).toHaveAttribute('alt', 'Resonance')
  await page.getByRole('button', { name: /VibeOne/ }).click()
  await expect(page.getByText('Releases')).toBeVisible()
  await expect(page.getByText('Watch demo')).toBeHidden()
})

test('observatory with keyboard, touch targets, dialog navigation and deep links', async ({ page }) => {
  await show(page, 'dusk')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.locator('h3')).toHaveText('Haokun Song')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.locator('nav a').first().click()
  await expect(page.locator('h3')).toHaveText('Tab Mission')
  await page.getByLabel('Next project').click()
  await expect(page.locator('h3')).toHaveText('VibeOne')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('h3')).toHaveText('treesight')
  await page.getByLabel('Close').click()
  await page.goto(path('dusk') + '#contact')
  await expect(page.getByRole('link', { name: /gmail/ })).toBeVisible()
})

test('study pages have no critical or serious automatic accessibility findings', async ({ page }) => {
  for (const v of ['flight', 'folio', 'dusk']) {
    await show(page, v)
    await page.addScriptTag({ path: createRequire(import.meta.url).resolve('axe-core/axe.min.js') })
    const findings = await page.evaluate(async () => {
      const results = await window['axe'].run()
      return results.violations
        .filter((issue) => ['critical', 'serious'].includes(issue.impact))
        .map((issue) => [issue.id, issue.nodes.map((node) => node.target)])
    })
    expect.soft(findings, v).toEqual([])
  }
})

test('links and controls fit narrow and landscape displays', async ({ page }) => {
  for (const v of ['flight', 'folio', 'dusk']) {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await show(page, v)
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [844, 390],
      [768, 1024],
      [1024, 768],
    ]) {
      await page.setViewportSize({ width, height })
      await expect
        .poll(
          () =>
            page.evaluate(() =>
              Array.from(document.querySelectorAll('h1,h2,h3,a,button'))
                .filter((el) => {
                  const r = el.getBoundingClientRect()
                  return r.width > 0 && (r.left < -1 || r.right > innerWidth + 1)
                })
                .map((el) => el.textContent),
            ),
          { timeout: 1000, message: v + width },
        )
        .toEqual([])
    }
  }
})

test('shared study links reach the requested section on a fresh page', async ({ page }) => {
  for (const [view, id] of [
    ['flight', 'station'],
    ['folio', 'work'],
  ]) {
    await page.goto(path(view) + '#' + id)
    await expect(page.locator('#' + id + ' h2')).toBeInViewport()
    await page.getByRole('link', { name: 'All studies' }).first().click()
    await expect(page.locator('.study-list a')).toHaveCount(4)
  }
})
