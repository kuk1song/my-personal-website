// Take stills from the actual shader so the reduced motion path matches the live sky.
// Use a production preview as STUDIO_URL to avoid reloads while replacing the files.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
const origin = process.env.STUDIO_URL || 'http://127.0.0.1:8080'
const target = process.env.POSTER_DIR || 'studies/assets'
await mkdir(target, { recursive: true })
const browser = await chromium.launch({
  args: process.env.GPU
    ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']
    : ['--enable-unsafe-swiftshader'],
})
try {
  for (const [width, height, suffix] of [
    [1440, 900, ''],
    [480, 980, '-small'],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } })
    for (const route of ['dawn', 'eclipse', 'polar']) {
      await page.goto(origin + '/studies/?view=flight&route=' + route)
      await page.waitForSelector('canvas[data-ready]')
      await page.addStyleTag({ content: '.flight > :not(canvas){visibility:hidden!important}' })
      for (const [i, id] of ['home', 'about', 'station'].entries()) {
        await page.locator('#' + id).evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
        await page.waitForFunction((id) => {
          const el = document.querySelector('#' + id + ' .stage')
          return el.style.opacity === '1' && !el.hidden && el.style.transform.endsWith('scale(1)')
        }, id)
        // Let the camera spring finish its remaining subpixel movement.
        await page.waitForTimeout(330)
        const input = await page.screenshot()
        const file = 'pass-' + i + (route === 'dawn' ? '' : '-' + route) + suffix + '.webp'
        execFileSync('cwebp', ['-quiet', '-q', '88', '-m', '5', '-o', target + '/' + file, '--', '-'], {
          input,
        })
        console.log(file)
      }
    }
    await page.close()
  }
} finally {
  await browser.close()
}
