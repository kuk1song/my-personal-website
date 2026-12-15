import { test, expect } from '@playwright/test'
const entry = '/studies/?view=flight'

test('the three paths switch in place, keep the stop and expose route-specific spacecraft', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(entry + '#about')
  const canvas = page.locator('canvas')
  await expect(canvas).toHaveAttribute('data-ready', 'true', { timeout: 12000 })
  const picker = page.getByLabel('Flight path')
  const scene = page.locator('#about .stage')
  await expect(scene).toHaveCSS('opacity', '1')
  for (const [i, id, visitor] of [
    [1, 'eclipse', ''],
    [2, 'polar', 'survey satellite'],
    [0, 'dawn', 'relay probe'],
  ] as const) {
    await picker.selectOption(String(i))
    await expect(canvas).toHaveAttribute('data-path', String(i))
    await expect(page).toHaveURL(new RegExp('route=' + id + '#about$'))
    if (visitor) {
      await page.getByLabel('Signal the ' + visitor).click()
      await expect(page.getByRole('status', { name: 'Signal received' })).toBeAttached()
    } else await expect(page.locator('.visitor')).not.toBeVisible()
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
    requests.filter((url) =>
      /\/(way|cloud|coast|bands|moon|night|earth|storms|mars|relay|survey)-/.test(url),
    ),
  ).toEqual([])
})

test('compare the three routes on desktop and phone, then open the eclipse directly', async ({ page }) => {
  await page.goto('/studies/')
  await page.locator('.gallery-switch').click()
  await expect(page.locator('.study-list a')).toHaveCount(3)
  for (const name of ['手机', '桌面']) {
    await page.getByText(name, { exact: true }).click()
    for (const [label, hash] of [
      ['作品', 'work'],
      ['起飞', 'home'],
      ['抵达', 'station'],
      ['星环', 'about'],
    ]) {
      await page.getByRole('button', { name: label, exact: true }).click()
      await expect
        .poll(() =>
          page.locator('.capture img').evaluateAll(async (images) => {
            await Promise.all(images.map((el: HTMLImageElement) => el.decode()))
            return images.every((el: HTMLImageElement) => el.naturalWidth > 0)
          }),
        )
        .toBe(true)
      if (hash !== 'home')
        await expect(page.getByRole('link', { name: /D2/ })).toHaveAttribute(
          'href',
          new RegExp('#' + hash + '$'),
        )
    }
  }
  await page.getByRole('link', { name: /D2/ }).click()
  await expect(page.getByLabel('Flight path')).toHaveValue('1')
  await expect(page.locator('h1')).toHaveText('Hey, Human.')
  await expect(page.locator('#about h2')).toBeInViewport()
})

test('all three titles fill the lens at the viewport center on departure', async ({ page }) => {
  await page.goto(entry)
  await expect(page.locator('canvas')).toHaveAttribute('data-ready', 'true', { timeout: 12000 })
  await page.evaluate(() => document.fonts.ready)
  for (const [index, id] of ['home', 'about', 'station'].entries()) {
    await page.evaluate(
      (i) =>
        scrollTo({
          top: ((i + 0.436) * document.querySelector('.track').getBoundingClientRect().height) / 3,
          behavior: 'instant',
        }),
      index,
    )
    await expect
      .poll(() =>
        page.locator('#' + id + ' .title').evaluate((el) => {
          const r = el.getBoundingClientRect()
          const a = Number(getComputedStyle(el.closest('.stage')).opacity)
          return (
            a > 0.1 &&
            a < 0.42 &&
            r.width > innerWidth &&
            Math.abs(r.x + r.width / 2 - innerWidth / 2) < 10 &&
            Math.abs(r.y + r.height / 2 - innerHeight / 2) < 10
          )
        }),
      )
      .toBe(true)
  }
})

test('titles and scenery are reversible with touch, keyboard and project arrival', async ({ page }) => {
  await page.goto(entry + '&route=eclipse#about')
  await expect(page.locator('#about h2')).toBeInViewport()
  await page.getByLabel('View options').click()
  await page.getByText('Titles only', { exact: true }).click()
  await expect(page.locator('#about h2')).toBeVisible()
  await expect(page.locator('#about .detail')).not.toBeVisible()
  await expect(page.locator('.chrome').first()).not.toBeVisible()
  await expect(page).toHaveURL(/mode=titles#about/)
  await page.keyboard.press('Escape')
  await expect(page.getByLabel('View options')).toBeFocused()
  await page.getByLabel('View options').click()
  await page.getByText('Scenery only', { exact: true }).click()
  await expect(page.locator('#about h2')).not.toBeVisible()
  await page.getByLabel('Restore interface').click()
  await expect(page.locator('#about h2')).toBeInViewport()
  await page.goto(entry + '&mode=scenery#station')
  await expect(page.getByLabel('Restore interface')).toBeVisible()
  await page.locator('#work').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await expect(page.getByLabel('Restore interface')).toHaveCount(0)
  await expect(page.locator('#work article').first()).toBeInViewport()
})

test('adaptive score shares one clock, crossfades in either direction and can be overridden', async ({
  page,
}) => {
  const assets: string[] = []
  page.on('request', (req) => {
    if (req.url().includes('.mp3')) assets.push(req.url())
  })
  await page.addInitScript(() => {
    const gains: GainNode[] = []
    const starts: number[][] = []
    const gain = AudioContext.prototype.createGain
    AudioContext.prototype.createGain = function () {
      const node = gain.call(this)
      gains.push(node)
      return node
    }
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      starts.push([args[0], args[1], this.loopEnd - this.loopStart])
      start.apply(this, args)
    }
    Object.assign(window, {
      mix: () => gains.slice(1).map((node) => Math.round(node.gain.value * 10)),
      starts,
    })
  })
  await page.goto(entry)
  const sound = page.getByRole('button', { name: 'Soundtrack', exact: true })
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  const cues = await page.evaluate(() => window['starts'] as number[][])
  expect(cues).toHaveLength(3)
  expect(new Set(cues.map((c) => c[0])).size).toBe(1)
  for (const cue of cues) expect(cue[2]).toBeCloseTo(32)
  const mix = () => page.evaluate(() => window['mix']())
  const move = async (t: number) => {
    await page.evaluate(
      (t) =>
        scrollTo({
          top: (t * document.querySelector('.track').getBoundingClientRect().height) / 3,
          behavior: 'instant',
        }),
      t,
    )
  }
  await expect.poll(mix).toEqual([10, 0, 0])
  await move(0.52)
  await expect.poll(mix).toEqual([7, 7, 0])
  await move(2)
  await expect.poll(mix).toEqual([0, 0, 10])
  await move(1)
  await expect.poll(mix).toEqual([0, 10, 0])
  await page.getByLabel('Choose soundtrack').click()
  await page.getByText('III Home', { exact: true }).click()
  await expect.poll(mix).toEqual([0, 0, 10])
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  expect(assets).toHaveLength(1)
})

test('music recovers from network failure and only resumes when the listener left it on', async ({
  page,
}) => {
  await page.route(/transit.*\.mp3/, (route) => route.abort(), { times: 1 })
  await page.goto(entry)
  const sound = page.getByRole('button', { name: 'Soundtrack', exact: true })
  const hidden = (value: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { value, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
    }, value)
  await sound.click()
  await expect(page.getByRole('alert')).toBeVisible()
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  await hidden(true)
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  await hidden(false)
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  await sound.click()
  await hidden(true)
  await hidden(false)
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  await expect(sound).toHaveAttribute('aria-busy', 'false')
})
