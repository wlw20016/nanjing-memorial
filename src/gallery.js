import * as T from 'three'
import { exhibits, memorial } from './archive.js'
import { hall } from './common.js'
import { basic, box, plane, canvasMap, gradient, label, stone, shadow, texture } from './materials.js'

const { halfWidth, front, rear, height, firstRow, spacing, panelHeight, panelWidth } = hall
const serif = '"Noto Serif CJK SC","Songti SC",serif'
const rows = Math.ceil(exhibits.length / 2)

export const boards = exhibits.map((exhibit, i) => ({
  x: i % 2 ? 4.76 : -4.76,
  z: firstRow - spacing * Math.floor(i / 2),
  angle: i % 2 ? -0.59 : 0.59,
  exhibit,
}))
// The memorial at the end has its own source notes, separate from the 12 exhibits.
export const stops = [...boards, { x: 0, z: rear + 0.22, angle: 0, exhibit: memorial }]
export const rowViews = Array.from({ length: rows }, (_, i) => ({
  z: firstRow - i * spacing + 7.1,
  title: exhibits[2 * i].section,
  label: exhibits[2 * i].id + ' – ' + exhibits[2 * i + 1].id,
}))
rowViews.push({ z: rear + 6.5, title: '遇难同胞纪念墙', label: '终章' })
export function rowAt(z) {
  return T.MathUtils.clamp(Math.round((rowViews[0].z - z) / spacing), 0, rows)
}

// Only the nearest displays need full-resolution GPU textures.
function infoPanel(item) {
  const map = canvasMap(360, 270, () => {})
  let loaded = false,
    large = false
  function paint(photo) {
    const ctx = map.image.getContext('2d')
    ctx.save()
    ctx.scale(map.image.width / 1600, map.image.height / 1200)
    ctx.fillStyle = '#24221f'
    ctx.fillRect(0, 0, 1600, 1200)
    ctx.textAlign = 'left'
    ctx.fillStyle = '#d6b580'
    ctx.font = '55px Georgia'
    ctx.fillText(item.id, 64, 119)
    ctx.fillRect(176, 64, 2, 62)
    ctx.fillStyle = '#fff2d9'
    ctx.font = '600 72px ' + serif
    ctx.fillText(item.title, 212, 125, 820)
    ctx.fillStyle = '#ddcbb1'
    ctx.textAlign = 'right'
    ctx.font = '42px ' + serif
    ctx.fillText(item.date, 1534, 118, 470)
    ctx.fillStyle = '#877053'
    ctx.fillRect(64, 162, 1472, 2)
    if (photo) {
      const scale = Math.min(1472 / photo.naturalWidth, 828 / photo.naturalHeight)
      const w = photo.naturalWidth * scale,
        h = photo.naturalHeight * scale
      ctx.drawImage(photo, (1600 - w) / 2, 618 - h / 2, w, h)
    }
    ctx.fillStyle = '#efe5d4'
    ctx.font = '40px ' + serif
    ctx.textAlign = 'center'
    ctx.fillText(item.caption, 800, 1121, 1490)
    const g = ctx.createRadialGradient(800, 0, 180, 800, 320, 1100)
    g.addColorStop(0, '#ffdb9c23')
    g.addColorStop(0.75, '#09070300')
    g.addColorStop(1, '#07050161')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 1600, 1200)
    ctx.restore()
    map.needsUpdate = true
  }
  paint()
  function update(near) {
    if (loaded && large === near) return
    loaded = true
    large = near
    const img = new Image()
    img.onload = () => {
      if (near !== large) return
      const w = near ? 1600 : 480
      if (map.image.width !== w) {
        map.dispose()
        map.image.width = w
        map.image.height = w * 0.75
      }
      paint(img)
    }
    img.src = item.image
  }
  return { map, update }
}
function wash() {
  return canvasMap(512, 512, (ctx) => {
    const glow = ctx.createRadialGradient(256, 0, 0, 256, 40, 420)
    glow.addColorStop(0, '#fff0cfd7')
    glow.addColorStop(0.2, '#ffe6bd65')
    glow.addColorStop(0.42, '#ffe6bd25')
    glow.addColorStop(0.75, '#eee7ca00')
    ctx.scale(1, 1.7)
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, 512, 512)
  })
}

function memorialMap(compact) {
  return canvasMap(1440, compact ? 310 : 1100, (ctx, w) => {
    ctx.fillStyle = '#f2dfbb'
    ctx.textAlign = 'center'
    if (compact) {
      ctx.font = '600 70px ' + serif
      ctx.fillText('南 京 大 屠 杀 遇 难 同 胞', w / 2, 81)
      ctx.font = '600 160px ' + serif
      ctx.fillText(memorial.title, w / 2, 270)
      return
    }
    ctx.font = '600 81px ' + serif
    ctx.fillText('南 京 大 屠 杀 遇 难 同 胞', w / 2, 173)
    ctx.font = '600 181px ' + serif
    ctx.fillText(memorial.title, w / 2, 582)
    ctx.fillStyle = '#ae9069'
    ctx.fillRect((w - 1020) / 2, 700, 1020, 3)
    ctx.fillStyle = '#fff0d7'
    ctx.font = '60px ' + serif
    ctx.fillText('“被害总数达三十万人以上。”', w / 2, 851)
    ctx.font = '42px ' + serif
    ctx.fillText('1947 年 3 月 10 日　南京审判谷寿夫案判决书', w / 2, 964)
  })
}

function memorialWall(group, film, trim, metal) {
  const wide = memorialMap(false)
  const narrow = memorialMap(true)
  const inscription = label(group, 1, 1, wide, -3.43, 3.67, rear + 0.15)
  const divider = box(group, 0.014, 4.9, 0.025, trim, -0.22, 3.55, rear + 0.06)
  const frame = new T.Group()
  group.add(frame)
  const width = 6.48,
    height = (width * 9) / 16
  box(frame, width + 0.19, height + 0.19, 0.14, metal, 0, 0, -0.09)
  box(frame, width + 0.052, height + 0.052, 0.02, trim, 0, 0, -0.014)
  const cover = texture(film.poster)
  const movie = new T.VideoTexture(film)
  movie.colorSpace = T.SRGBColorSpace
  const screen = plane(frame, width, height, basic(0xffffff, { map: cover, fog: false }), 0, 0, 0)
  const title = label(
    frame,
    width,
    0.6,
    canvasMap(1620, 150, (ctx) => {
      ctx.fillStyle = '#f2dfbb'
      ctx.font = '600 94px ' + serif
      ctx.fillText('请 留 一 分 钟', 0, 111)
      ctx.fillStyle = '#fff0d7'
      ctx.shadowColor = '#130d07'
      ctx.shadowBlur = 10
      ctx.shadowOffsetY = 3
      ctx.textAlign = 'right'
      ctx.font = '600 57px ' + serif
      ctx.fillText('新华社  ·  国家公祭日纪念短片', 1620, 106)
      ctx.fillStyle = '#ae9069'
      ctx.fillRect(620, 78, 185, 3)
    }),
    0,
    2.31,
    0,
  )

  function layout(compact) {
    inscription.material.map = compact ? narrow : wide
    inscription.scale.set(7.02, compact ? 1.51 : 5.36, 1)
    inscription.position.set(compact ? 0 : -3.43, compact ? 5.86 : 3.67, rear + 0.15)
    divider.visible = title.visible = !compact
    frame.position.set(compact ? 0 : 3.36, compact ? 3.12 : 3.53, rear + 0.22)
  }
  function update() {
    // The wall and the enlarged player share a single decoder and playhead.
    const showFilm = film.readyState >= 2 && !film.ended && (!film.paused || film.currentTime > 0)
    screen.material.map = showFilm ? movie : cover
  }
  return { inscription, screen, frame, layout, update }
}

export function gallery(scene, film) {
  const group = new T.Group()
  const displays = [],
    images = []
  scene.add(group)
  const wall = stone(0x635d57, 8, true)
  const metal = basic(0x171613)
  const strip = basic(0xfbe4bb)
  const trim = basic(0x9b825f)
  const washMap = wash()
  const shade = gradient(['#0c0907ce', '#13120f30', '#201b1600', '#100b098f'])
  const length = front - rear,
    mid = (front + rear) / 2,
    w = halfWidth * 2
  for (const side of [-1, 1]) {
    const x = side * halfWidth
    box(group, 0.2, height, length, wall, x + side * 0.1, height / 2, mid)
    label(group, length, height, shade, x - side * 0.01, height / 2, mid, (-side * Math.PI) / 2)
    box(group, 0.08, 0.03, length, strip, x - side * 0.05, 0.25, mid)
    box(group, 0.1, 0.25, length, metal, x - side * 0.055, 0.11, mid)
    box(group, 0.14, 0.12, length, metal, side * 3.35, height - 0.14, mid)
    box(group, 0.055, 0.033, length, strip, side * 3.35, height - 0.21, mid)
    box(group, 0.025, 0.005, length, trim, side * 1.89, 0.006, mid)
    for (let i = 0; i <= rows; i++) {
      const z = firstRow + spacing * (0.5 - i)
      box(group, 0.75, height, 0.7, metal, x - side * 0.32, height / 2, z)
      box(group, 0.028, height - 0.6, 0.07, strip, x - side * 0.705, height / 2, z)
    }
  }
  box(group, w, 0.23, length, stone(0x494641), 0, height + 0.1, mid)
  for (let i = -8; i <= 8; i++) box(group, 0.105, 0.24, length, metal, i * 0.293, height - 0.11, mid)

  // Brass-trimmed lintels mark the three chronological sections.
  for (let i = 0; i < rows; i += 2) {
    const z = firstRow - i * spacing - 2.6
    box(group, w, 1.15, 0.3, metal, 0, height - 0.58, z)
    box(group, w, 0.024, 0.06, trim, 0, height - 1.15, z + 0.16)
    label(
      group,
      6.7,
      0.9,
      canvasMap(1340, 180, (ctx) => {
        ctx.fillStyle = '#e2ceac'
        ctx.textAlign = 'center'
        ctx.font = '600 98px ' + serif
        ctx.fillText(['一', '二', '三'][i / 2] + '    ·    ' + rowViews[i].title, 670, 126)
      }),
      0,
      height - 0.58,
      z + 0.16,
    )
  }
  for (const { x, z, angle, exhibit } of boards) {
    const frame = new T.Group()
    frame.position.set(x, 0, z)
    frame.rotation.y = angle
    group.add(frame)
    const top = panelHeight + 0.56,
      center = 0.34 + panelHeight / 2
    box(frame, panelWidth, top, 0.38, metal, 0, top / 2, -0.14)
    box(frame, panelWidth - 0.22, panelHeight + 0.04, 0.08, trim, 0, center, 0.07)
    const panel = infoPanel(exhibit)
    images.push(panel)
    displays.push(
      plane(
        frame,
        panelWidth - 0.3,
        panelHeight - 0.045,
        basic(0xffffff, { map: panel.map }),
        0,
        center,
        0.12,
      ),
    )
    box(frame, panelWidth + 0.12, 0.14, 0.68, metal, 0, top, 0.12)
    box(frame, panelWidth - 0.94, 0.026, 0.065, strip, 0, top - 0.09, 0.327)
    box(frame, panelWidth - 0.48, 0.02, 0.08, strip, 0, 0.158, 0.079)
    label(frame, panelWidth - 0.1, panelHeight, washMap, 0, center, 0.127).material.opacity = 0.23
    shadow(frame, 0, 0.12, 8, 2.55, 0.95)
  }
  const endStone = stone(0x46413a, 14, true)
  box(group, w, height, 0.25, endStone, 0, height / 2, rear - 0.125)
  label(group, w, height, shade, 0, height / 2, rear + 0.01)
  for (const side of [-1, 1]) {
    label(group, 7, height, washMap, side * 3.45, height / 2, rear + 0.04).material.opacity = 0.67
    box(group, 0.04, height, 0.06, trim, side * 6.98, height / 2, rear + 0.05)
  }
  for (const side of [-1, 1]) {
    box(group, 1.27, 6.26, 0.13, metal, side * 7.72, 3.47, rear + 0.12)
    for (let i = 0; i < 7; i++)
      box(group, 0.052, 6.22, 0.05, trim, side * (7.17 + i * 0.18), 3.47, rear + 0.22)
  }
  const end = memorialWall(group, film, trim, metal)
  displays.push(end.inscription, end.screen)
  box(group, w, 0.45, 1.16, metal, 0, 0.225, rear + 0.58)
  box(group, w - 1.25, 0.025, 0.04, strip, 0, 0.3, rear + 1.16)
  box(group, w, height, 0.3, wall, 0, height / 2, front + 0.15)
  box(group, 4, 3.45, 0.08, metal, 0, 1.725, front - 0.06)
  box(group, 3.8, 0.025, 0.12, strip, 0, 3.39, front - 0.11)
  label(
    group,
    2.6,
    1,
    canvasMap(800, 308, (ctx) => {
      ctx.fillStyle = '#eee4d1'
      ctx.textAlign = 'center'
      ctx.font = '68px ' + serif
      ctx.fillText('返回纪念广场', 400, 139)
      ctx.font = '34px Georgia'
      ctx.fillText('E X I T', 400, 233)
    }),
    0,
    2,
    front - 0.13,
    Math.PI,
  )
  let lastRow = -1
  function update(z) {
    const row = rowAt(z)
    if (row === lastRow) return
    lastRow = row
    images.forEach((panel, i) => panel.update(Math.abs(Math.floor(i / 2) - row) <= 1))
  }
  return { group, displays, update, end }
}
