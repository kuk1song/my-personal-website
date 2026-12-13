// Capture the actual shader as a fallback for browsers without WebGL2.
// Run with the Vite dev server on STUDIO_URL or port 8080.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
const origin = process.env.STUDIO_URL || 'http://127.0.0.1:8080'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  for (const [width, height, suffix] of [
    [1440, 900, ''],
    [480, 980, '-small'],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } })
    await page.goto(origin + '/studies/?view=flight')
    await page.waitForSelector('canvas[data-ready]')
    await page.addStyleTag({ content: '.flight > :not(canvas){visibility:hidden!important}' })
    for (const [i, id] of ['home', 'about', 'station'].entries()) {
      await page.locator('#' + id).evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
      await page.waitForFunction(
        (id) => document.querySelector('#' + id).getBoundingClientRect().top === 0,
        id,
      )
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      )
      const input = await page.screenshot()
      execFileSync(
        'cwebp',
        ['-quiet', '-q', '90', '-o', 'studies/assets/pass-' + i + suffix + '.webp', '--', '-'],
        { input },
      )
    }
    await page.close()
  }
} finally {
  await browser.close()
}
