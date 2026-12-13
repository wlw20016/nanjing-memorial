import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const poses = [],
    errors = []
  p.on('websocket', (s) => {
    if (s.url().endsWith('/presence'))
      s.on('framesent', (f) => {
        const msg = JSON.parse(f.payload)
        if (msg.type === 'move') poses.push(msg)
      })
  })
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(process.env.SITE_URL || 'http://localhost:4173', { waitUntil: 'networkidle' })
  await p.locator('.connected').waitFor()
  const ambience = p.locator('#ambience')
  await p.getByRole('button', { name: '开启防空警报声' }).tap()
  await p.waitForFunction(() => document.querySelector('#ambience').currentTime > 0.1)
  await ambience.evaluate((a) => (a.currentTime = a.duration - 0.25))
  await p.waitForFunction(() => {
    const audio = document.querySelector('#ambience')
    return !audio.paused && audio.currentTime > 0.1 && audio.currentTime < 5
  })
  await p.getByRole('button', { name: '关闭防空警报声' }).tap()
  assert(await ambience.evaluate((a) => a.paused))
  console.log('Touch controls and ambience loop')
  const c = await p.context().newCDPSession(p)
  const touch = (type, x, y) =>
    c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 0 }] })
  const stick = await p.locator('.joystick').boundingBox()
  const cx = stick.x + stick.width / 2,
    cy = stick.y + stick.height / 2
  const before = poses.at(-1)
  await touch('touchStart', cx, cy)
  await touch('touchMove', cx, cy - 40)
  await p.waitForTimeout(950)
  await touch('touchEnd')
  await p.waitForTimeout(1100)
  assert(poses.at(-1).z < before.z - 0.1)
  assert.equal(poses.at(-1).speed, 0)
  const previous = (await p.locator('#enter').boundingBox()).x
  await touch('touchStart', 219, 501)
  await touch('touchMove', 260, 511)
  await touch('touchEnd')
  await p.waitForTimeout(950)
  const after = await p.locator('#enter').boundingBox()
  assert(!after || Math.abs(after.x - previous) > 12)
  await p.locator('#guide').tap()
  await p.locator('.route button').nth(1).tap()
  await p.locator('#inspect').tap()
  await p.locator('article h2').getByText('淞沪战火').waitFor()
  await p.locator('#close').tap()
  await p.locator('#back').tap()
  await p.locator('#offer').waitFor()
  await p.goto(new URL('#memorial', p.url()).href)
  const play = p.locator('#watchFilm')
  await play.waitFor()
  await play.tap()
  await p.waitForFunction(() => document.querySelector('#film').currentTime > 0.1)
  await p.locator('#expandFilm').tap()
  await p.locator('#closeFilm').tap()
  await play.tap()
  assert(await p.locator('#film').evaluate((a) => a.paused))
  console.log('Touch memorial film and enlarged view')
  assert.deepEqual(errors, [])
  console.log('Touch joystick, release, drag, guide, gallery, captions and return')
} finally {
  await browser.close()
}
