import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { exhibits, memorial } from '../src/archive.js'

await mkdir('.work', { recursive: true })
const url = process.env.SITE_URL || 'http://localhost:4173'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN,
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
async function visit(width, height, received = []) {
  const page = await browser.newPage({ viewport: { width, height } })
  page.on('websocket', (ws) => {
    if (ws.url().endsWith('/presence'))
      ws.on('framereceived', ({ payload }) => received.push(JSON.parse(payload)))
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(res.url())
  })
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.locator('.connected').waitFor()
  return page
}
const snap = (page, name) => page.screenshot({ path: '.work/' + name + '.jpg', quality: 92 })
try {
  const first = await visit(1024, 650)
  const ambience = first.locator('#ambience')
  const audioButton = first.locator('#audio')
  assert.equal(await audioButton.getAttribute('aria-label'), '开启防空警报声')
  assert(await ambience.evaluate((a) => a.paused && a.currentTime === 0))
  const messages = []
  const second = await visit(800, 550, messages)
  await first.waitForFunction(() => document.querySelector('#online').textContent === '2 人在线')
  await first.locator('#world').click({ position: { x: 290, y: 195 } })
  await first.locator('article h2').getByText('家破人亡').waitFor()
  await first.locator('article img').evaluate((i) => i.decode())
  await first.keyboard.press('Escape')
  await first.locator('#react').click()
  await first.locator('.picker button').nth(1).click()
  await second.locator('.bubble').filter({ hasText: '和平' }).waitFor()
  console.log('Peer received the dove reaction')
  await snap(second, 'visitors')
  await second.locator('#offer').click()
  await first.locator('.bubble').filter({ hasText: '献花' }).waitFor()
  await first.bringToFront()
  await first.keyboard.down('w')
  const limit = Date.now() + 15000
  while (!messages.some((m) => m.type === 'move' && m.user.z < -0.65) && Date.now() < limit)
    await first.waitForTimeout(200)
  assert(
    messages.some((m) => m.type === 'move' && m.user.z < -0.65),
    JSON.stringify(messages),
  )
  await first.keyboard.up('w')
  await first.waitForTimeout(1150)
  await snap(second, 'movement')
  await second.close()
  await first.waitForFunction(() => document.querySelector('#online').textContent === '1 人在线')
  console.log('Flower, movement and departure')
  await first.locator('#enter').click()
  await first.locator('#inspect').waitFor()
  await first.waitForTimeout(800)
  await snap(first, 'inside')
  await audioButton.click()
  await first.waitForFunction(() => {
    const a = document.querySelector('#ambience')
    return !a.paused && a.currentTime > 0.15
  })
  assert.equal(await audioButton.getAttribute('aria-label'), '关闭防空警报声')
  await first.locator('#inspect').click()
  await first.locator('article').waitFor()
  await first.waitForTimeout(350)
  await snap(first, 'detail')
  await first.locator('#listen').click()
  await first.waitForFunction(() => document.querySelector('#voice').currentTime > 0.15)
  assert(await ambience.evaluate((a) => a.paused))
  await first.locator('#listen').click()
  assert(await first.locator('#voice').evaluate((a) => a.paused))
  await first.waitForFunction(
    (time) => {
      const a = document.querySelector('#ambience')
      return !a.paused && a.currentTime > time
    },
    await ambience.evaluate((a) => a.currentTime),
  )
  await first.locator('#close').click()
  await audioButton.click()
  assert.equal(await audioButton.getAttribute('aria-label'), '开启防空警报声')
  assert(await ambience.evaluate((a) => a.paused))
  await first.locator('#inspect').click()
  await first.locator('#listen').click()
  await first.waitForFunction(() => document.querySelector('#voice').currentTime > 0.15)
  await first.locator('#close').click()
  await first.locator('#modal').waitFor({ state: 'hidden' })
  assert(await ambience.evaluate((a) => a.paused))
  await first.locator('#inspect').click()
  await first.locator('.enlarge').click()
  await first.locator('[aria-label="放大"]').click()
  assert.equal(await first.locator('.scaler span').textContent(), '150%')
  await first.keyboard.press('Escape')
  await first.locator('.archiveZoom').waitFor({ state: 'detached' })
  await first.locator('#close').focus()
  for (const exhibit of [...exhibits, memorial]) {
    await first.waitForFunction(() => document.querySelector('#voice').duration > 10)
    assert.equal(await first.locator('article h2').textContent(), exhibit.title)
    await first.locator('figure img').evaluate((i) => i.decode())
    assert.equal(await first.locator('.source a').first().getAttribute('href'), exhibit.url)
    await first.keyboard.press('ArrowRight')
  }
  await first.keyboard.press('Escape')
  await first.locator('#world').click({ position: { x: 150, y: 280 } })
  assert.equal(await first.locator('article h2').textContent(), exhibits[0].title)
  await first.locator('#close').click()
  console.log('Exhibit picking, audio, magnification and all 13 sources')
  for (let row = 1; row <= 6; row++) {
    await first.locator('#later').click()
    const title = row === 6 ? '终章' : exhibits[row * 2].id
    await first.locator('#sectionName small').getByText(title, { exact: false }).waitFor()
  }
  await first.locator('#inspect').click()
  assert.equal(await first.locator('article h2').textContent(), memorial.title)
  await first.locator('#findPhrase').click()
  await first.locator('.readingGuide').waitFor()
  await first.waitForTimeout(350)
  await snap(first, 'ruling')
  await first.keyboard.press('Escape')
  await first.locator('.archiveZoom').waitFor({ state: 'detached' })
  await first.locator('#close').click()
  await first.locator('#earlier').click()
  await first.locator('#sectionName small').getByText('11').waitFor()
  console.log('Six display pairs and memorial wall')
  await first.locator('#back').click()
  await first.locator('#offer').waitFor()
  await first.keyboard.press('g')
  await snap(first, 'guide')
  await first.locator('.route button').first().click()
  await first.waitForTimeout(1000)
  assert(await ambience.evaluate((a) => a.paused))
  assert.equal(await audioButton.getAttribute('aria-label'), '开启防空警报声')
  await first.setViewportSize({ width: 390, height: 844 })
  await first.waitForTimeout(1200)
  await snap(first, 'portrait')
  await first.locator('#enter').click()
  await first.locator('#back').waitFor()
  await first.waitForTimeout(900)
  await snap(first, 'portrait-gallery')
  await first.keyboard.press('e')
  await first.locator('article').waitFor()
  await first.waitForTimeout(400)
  await snap(first, 'portrait-reader')
  assert.deepEqual(errors, [])
  console.log('Guide, room navigation, audio, portrait view and reader')
} finally {
  await browser.close()
}
