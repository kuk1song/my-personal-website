import { test, expect } from '@playwright/test'
const entry = '/studies/?view=flight'

test('the three paths switch in place, keep the stop and expose an accessible greeter', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(entry + '#about')
  const canvas = page.locator('canvas')
  await expect(canvas).toHaveAttribute('data-ready', 'true', { timeout: 12000 })
  const picker = page.getByLabel('Flight path')
  const scene = page.locator('#about .stage')
  await expect(scene).toHaveCSS('opacity', '1')
  for (const [i, id, visitor] of [
    [1, 'eclipse', 'astronaut'],
    [2, 'polar', 'robot'],
    [0, 'dawn', 'robot'],
  ] as const) {
    await picker.selectOption(String(i))
    await expect(canvas).toHaveAttribute('data-path', String(i))
    await expect(page).toHaveURL(new RegExp('route=' + id + '#about$'))
    await page.getByLabel('Wave to the ' + visitor).click()
    await expect(page.getByRole('status')).toContainText('Hello, Human!')
    await expect(scene).toHaveCSS('opacity', '1')
  }
  await page.getByRole('button', { name: 'Reduce motion' }).click()
  await expect(canvas).not.toHaveAttribute('data-ready', 'true')
  await expect(page.locator('#about h2')).toBeInViewport()
  await page.getByRole('button', { name: 'Enable motion' }).click()
  await expect(canvas).toHaveAttribute('data-ready', 'true')
  await expect(scene).toHaveCSS('opacity', '1')
  await expect(page.locator('#about h2')).toBeInViewport()
  expect(errors).toEqual([])
})

test('camera stops are stable after textures settle and the text flies through in both directions', async ({
  page,
}) => {
  await page.goto(entry + '&route=polar#station')
  await expect(page.locator('canvas')).toHaveAttribute('data-ready', 'true', { timeout: 12000 })
  await expect(page.locator('#station .stage')).toHaveCSS('opacity', '1')
  await expect(page.getByLabel('Land on project planet')).toBeInViewport()
  const fraction = (t: number) =>
    page.evaluate(
      (t) =>
        scrollTo({
          top: (document.querySelector('.track').getBoundingClientRect().height / 3) * t,
          behavior: 'instant',
        }),
      t,
    )
  await fraction(0.36)
  const intro = page.locator('#home .stage')
  await expect
    .poll(() =>
      intro.evaluate((el) => {
        const css = getComputedStyle(el)
        return Number(css.opacity) > 0.12 && Number(css.opacity) < 0.7 && new DOMMatrix(css.transform).a > 1.3
      }),
    )
    .toBe(true)
  await fraction(0)
  await expect(intro).toHaveCSS('opacity', '1')
  await page.locator('nav [href="#work"]').click()
  await expect(page.locator('#work h2')).toBeInViewport()
  await expect(page.locator('#work article')).toHaveCount(3)
  await expect(page.locator('#work .diagram')).toHaveCount(3)
})
test('reduced motion uses route-specific stills and skips shader texture requests', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (req) => requests.push(req.url()))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(entry + '&route=eclipse')
  const still = page.locator('.still-frame')
  await expect(still).toHaveCSS('background-image', /pass-0-eclipse/)
  await page.getByLabel('Flight path').selectOption('2')
  await expect(still).toHaveCSS('background-image', /pass-0-polar/)
  await page.locator('nav a[href="#about"]').click()
  await expect(still).toHaveCSS('background-image', /pass-1-polar/)
  await expect(page.locator('.visitor')).not.toBeVisible()
  expect(
    requests.filter((url) => /\/(way|cloud|coast|bands|moon|night|earth|storms|robot|eva)-/.test(url)),
  ).toEqual([])
})

test('compare the three routes on desktop and phone, then open the eclipse directly', async ({ page }) => {
  await page.goto('/studies/')
  await page.locator('.gallery-switch').click()
  await expect(page.locator('.study-list a')).toHaveCount(3)
  for (const name of ['手机', '桌面']) {
    await page.getByText(name, { exact: true }).click()
    await expect
      .poll(() =>
        page
          .locator('.capture img')
          .evaluateAll((imgs) => imgs.every((el) => (el as HTMLImageElement).naturalWidth > 0)),
      )
      .toBe(true)
  }
  await page.getByRole('link', { name: /D2/ }).click()
  await expect(page.getByLabel('Flight path')).toHaveValue('1')
  await expect(page.locator('h1')).toHaveText('Hey, Human.')
})
