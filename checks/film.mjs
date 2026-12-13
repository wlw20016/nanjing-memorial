import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { memorial } from '../src/archive.js'

const url = new URL('#memorial', process.env.SITE_URL || 'http://localhost:4173')
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN,
  args: ['--enable-unsafe-swiftshader'],
})

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.url())
  })
  const film = page.locator('#film')
  const watch = page.locator('#watchFilm')
  const ambience = page.locator('#ambience')
  const time = (media) => media.evaluate((element) => element.currentTime)
  const paused = (media) => media.evaluate((element) => element.paused)
  async function advancing(media, from = 0) {
    await page.waitForFunction(
      ([element, start]) => !element.paused && element.currentTime > start + 0.15,
      [await media.elementHandle(), from],
    )
  }

  await page.goto(url.href, { waitUntil: 'networkidle' })
  await page.locator('#sectionName small').getByText('终章').waitFor()
  await watch.waitFor()
  assert(await film.evaluate((video) => video instanceof HTMLVideoElement && !video.autoplay))
  assert(await paused(film))
  assert.equal(await time(film), 0)
  assert(await paused(ambience))

  await page.locator('#audio').click()
  await advancing(ambience)
  await page.locator('#world').click({ position: { x: 885, y: 298 } })
  await advancing(film)
  // Browsers account for the source's non-square pixels when reporting display width.
  assert(
    await film.evaluate(
      (v) =>
        v.videoHeight === 480 &&
        Math.abs(v.videoWidth / v.videoHeight - 16 / 9) < 0.01 &&
        Math.round(v.duration) === 99,
    ),
  )
  assert(await paused(ambience))
  const alarmTime = await time(ambience)
  await watch.click()
  await advancing(ambience, alarmTime)
  assert(await paused(film))
  await page.locator('#audio').click()
  assert(await paused(ambience))

  const position = await time(film)
  await watch.click()
  await advancing(film, position)
  const beforeExpand = await time(film)
  await page.locator('#expandFilm').click()
  await page.locator('#filmDialog').waitFor()
  await advancing(film, beforeExpand)
  const beforeClose = await time(film)
  await page.locator('#closeFilm').click()
  await page.locator('#filmDialog').waitFor({ state: 'hidden' })
  await advancing(film, beforeClose)

  await page.locator('#inspect').click()
  await page.locator('article h2').getByText(memorial.title).waitFor()
  assert(await paused(film))
  await page.locator('#listen').click()
  const voice = page.locator('#voice')
  await advancing(voice)
  await page.locator('#filmInRecord').click()
  await advancing(film)
  assert(await paused(voice))
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => document.querySelector('#film').paused)
  assert(await page.locator('#modal').isVisible())
  await page.locator('#close').click()
  await page.locator('#modal').waitFor({ state: 'hidden' })
  assert(await paused(film))
  assert.equal(await time(film), 0)
  await page.keyboard.press('v')
  await advancing(film)
  await film.evaluate((v) => (v.currentTime = v.duration - 0.25))
  await page.getByRole('button', { name: '重播短片' }).waitFor()
  await watch.click()
  await advancing(film)

  // Keep a reference so a detached video cannot silently continue playing.
  const playingFilm = await film.elementHandle()
  await page.locator('#earlier').click()
  await page.locator('#sectionName small').getByText('11').waitFor()
  assert(await paused(playingFilm))
  assert.deepEqual(
    await page
      .locator('audio, video')
      .evaluateAll((media) => media.filter((m) => !m.paused).map((m) => m.id)),
    [],
  )
  assert.deepEqual(errors, [])
  console.log('Memorial film playback, alarm, enlarged view, exhibit and exit')
} finally {
  await browser.close()
}
