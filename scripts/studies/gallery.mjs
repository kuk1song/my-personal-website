// Run against a local build. Write WebP thumbnails and full-size review captures.
import { chromium, webkit } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
const origin = process.env.STUDIO_URL || 'http://127.0.0.1:8080'
const target = process.env.CAPTURE_DIR || 'renders/studies'
await mkdir(target, { recursive: true })
for (const mobile of [false, true]) {
  const browser = await (mobile
    ? webkit.launch()
    : chromium.launch({
        args: process.env.GPU
          ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']
          : ['--enable-unsafe-swiftshader'],
      }))
  try {
    const views = process.env.VIEWS?.split(',') || ['orbit', 'flight', 'folio', 'dusk']
    const shots = views.flatMap((view) =>
      view === 'flight' ? ['flight', 'flight-eclipse', 'flight-polar'] : [view],
    )
    for (const shot of shots) {
      const [view, route] = shot.split('-')
      const page = await browser.newPage({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
        deviceScaleFactor: mobile ? 2 : 1,
        isMobile: mobile,
        hasTouch: mobile,
      })
      const url = origin + (view === 'orbit' ? '/' : '/studies/?view=' + view)
      await page.goto(route ? url + '&route=' + route : url, { waitUntil: 'networkidle' })
      if (view === 'flight') await page.waitForSelector('canvas[data-ready]')
      await page.evaluate(() => document.fonts.ready)
      await page.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter((anim) => anim.effect.getComputedTiming().iterations !== Infinity)
            .map((anim) => anim.finished.catch(() => {})),
        ),
      )
      const stops = view === 'flight' ? ['', 'about', 'station', 'work'] : ['']
      for (const id of stops) {
        if (id) {
          await page.locator('#' + id).evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
          await page.waitForTimeout(720)
        }
        const name = shot + (id ? '-' + id : '') + (mobile ? '-phone' : '')
        const input = await page.screenshot({ path: target + '/' + name + '.png' })
        execFileSync(
          'cwebp',
          [
            '-quiet',
            '-q',
            '88',
            '-resize',
            mobile ? '390' : '900',
            '0',
            '-o',
            'studies/preview/' + name + '.webp',
            '--',
            '-',
          ],
          { input },
        )
      }
      await page.close()
    }
  } finally {
    await browser.close()
  }
}
