import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const url = process.env.SITE_URL || 'http://127.0.0.1:17425/nanjing-memorial/'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN,
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []

async function visit(options) {
  const page = await browser.newPage(options)
  page.setDefaultTimeout(20_000)
  page.on('websocket', (socket) => errors.push('Unexpected WebSocket ' + socket.url()))
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
  })
  page.on('requestfailed', (request) => {
    const reason = request.failure()?.errorText
    // Browsers cancel partial media downloads when playback stops or seeks.
    if (request.resourceType() === 'media' && reason === 'net::ERR_ABORTED') return
    errors.push(reason + ' ' + request.url())
  })
  await page.goto(url, { waitUntil: 'load', timeout: 45_000 })
  await page.locator('#enter').waitFor()
  for (const selector of ['.status', '#react']) assert(await page.locator(selector).isHidden(), selector)
  await page.keyboard.press('r')
  assert(await page.locator('.picker').isHidden())
  return page
}

try {
  const desktop = await visit({ viewport: { width: 1280, height: 800 } })
  await desktop.locator('#offer').click()
  await desktop.locator('#toast.visible').filter({ hasText: '敬献鲜花' }).waitFor()
  await desktop.locator('#enter').click()
  await desktop.locator('#inspect').click()
  await desktop.locator('article h2').getByText('淞沪战火').waitFor()
  await desktop.locator('article figure img').evaluate((image) => image.decode())
  await desktop.locator('#listen').click()
  await desktop.waitForFunction(() => document.querySelector('#voice').currentTime > 0.15)
  await desktop.locator('#close').click()
  await desktop.close()

  const phone = await visit({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  async function onScreen(selector) {
    const control = phone.locator(selector)
    await control.waitFor()
    const box = await control.boundingBox()
    const screen = phone.viewportSize()
    assert(box && box.x >= 0 && box.y >= 0, selector)
    assert(box.x + box.width <= screen.width && box.y + box.height <= screen.height, selector)
  }
  await onScreen('.joystick')
  await onScreen('#offer')
  await phone.goto(new URL('#memorial', phone.url()).href)
  await onScreen('#watchFilm')
  await phone.locator('#watchFilm').tap()
  await phone.waitForFunction(() => {
    const film = document.querySelector('#film')
    return film.videoWidth > 0 && !film.paused && film.currentTime > 0.15
  })
  assert.deepEqual(errors, [])
  console.log('Single-visitor Pages build, flowers, first exhibit, narration and mobile film playback')
} catch (error) {
  if (errors.length) console.error(errors)
  throw error
} finally {
  await browser.close()
}
