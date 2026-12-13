import * as T from 'three'
import { plaza } from './common.js'
import {
  basic,
  matte,
  box,
  mesh,
  texture,
  plane,
  canvasMap,
  gradient,
  label,
  stone,
  shadow,
} from './materials.js'
import { monument } from './sculpture.js'

export const doorAngle = -0.22
const { doorX, doorZ } = plaza
const rand = T.MathUtils.seededRandom
function inscription(facade) {
  const map = canvasMap(3072, 384, (ctx, w) => {
    ctx.textAlign = 'center'
    const title = '侵华日军南京大屠杀遇难同胞纪念馆'
    function draw(x, y, color) {
      ctx.fillStyle = color
      ctx.font = '179px Inscription, "Noto Serif CJK SC",serif'
      const step = (w - 140) / title.length
      Array.from(title).forEach((c, i) => ctx.fillText(c, x + 70 + step * (i + 0.5), y + 208))
      ctx.font = '47px Georgia,serif'
      const sub = 'THE MEMORIAL HALL OF THE VICTIMS IN NANJING MASSACRE BY JAPANESE INVADERS'
      const spacing = (w - 208 - ctx.measureText(sub).width) / (sub.length - 1)
      let p = x + 104
      for (const c of sub) {
        const cw = ctx.measureText(c).width
        ctx.fillText(c, p + cw / 2, 317 + y)
        p += cw + spacing
      }
    }
    draw(4, 5, '#f3ede2')
    draw(-3, -3, '#645f57')
    draw(0, 0, '#242321')
  })
  const title = label(facade, 11.57, 1.446, map, 0.14, 5.37, 1.618)
  function fit() {
    const scale = T.MathUtils.clamp((innerWidth / innerHeight - 0.5) * 0.36 + 0.73, 0.7, 1)
    title.scale.setScalar(scale)
    title.position.x = 0.14 - (1 - scale) * 5.8
  }
  fit()
  window.addEventListener('resize', fit)
}

function building(root) {
  const facade = new T.Group()
  root.add(facade)
  facade.position.set(doorX, 0, doorZ)
  facade.rotation.y = doorAngle
  const pale = stone(0xdedfe0, 10.8, true)
  const medium = stone(0xa5a3a0, 9.6, true)
  const cement = stone(0x85817c, 9)
  const steel = matte(0x373839),
    black = matte(0x171716)
  const glow = basic(0xffe3ad)
  box(facade, 25, 7.44, 10, medium, 4, 3.72, -6)
  box(facade, 25.4, 3.94, 3, pale, 4, 5.52, 0.1)
  box(facade, 25.44, 0.09, 3.04, steel, 4, 7.53, 0.1)
  box(facade, 25.44, 0.09, 3.04, cement, 4, 3.51, 0.1)
  box(facade, 25, 0.14, 3.02, black, 4, 3.4, 0.04)
  const occlusion = gradient(['#1917193d', '#00000000', '#19171712', '#04040350'])
  label(facade, 25.4, 3.94, occlusion, 4, 5.52, 1.61)
  document.fonts.load('160px Inscription', '南京').then(() => inscription(facade))
  const glass = basic(0xffffff, { map: gradient(['#08090a', '#1b1b1b', '#414242', '#272829']) })
  for (const side of [-1, 1]) {
    const w = side === 1 ? 13.45 : 5.45
    box(facade, w, 3.46, 1.44, glass, side * (3.05 + w / 2), 1.73, -0.39)
    box(facade, 1.35, 3.46, 1.9, medium, side * 3.46, 1.73, 0.004)
    for (let i = 0; i < Math.floor(w / 0.234) - 5; i++) {
      const x = side * (4.26 + i * 0.234)
      box(facade, 0.096, 3.43, 0.21, steel, x, 1.715, 0.505)
    }
    box(facade, 0.14, 3.42, 1.64, steel, side * 2.78, 1.71, 0.29)
    box(facade, 0.037, 3.03, 0.04, glow, side * 2.68, 1.68, 0.876)
    plane(
      facade,
      0.42,
      3.2,
      basic(0xffffff, { map: gradient(['#ffc46b00', '#ffc46b30', '#ffc46b00'], true), transparent: true }),
      side * 2.68,
      1.68,
      0.89,
    )
  }
  box(facade, 5.5, 3.43, 0.24, black, 0, 1.71, -0.91)
  const hall = gradient(['#191611', '#4b3929', '#ac8959', '#735539', '#201d1c'])
  plane(facade, 4.7, 2.94, basic(0xffffff, { map: hall }), 0, 1.66, -0.78)
  for (let i = -6; i <= 6; i++) {
    box(facade, 0.031, 3.16, 0.12, black, i * 0.426, 1.74, -0.68)
  }
  for (const x of [-2.13, -1.06, 1.06, 2.13]) {
    box(facade, 0.96, 2.89, 0.08, basic(0x191918, { transparent: true, opacity: 0.76 }), x, 1.68, 0.11)
    box(facade, 0.063, 2.9, 0.21, steel, x + Math.sign(x) * 0.48, 1.68, 0.21)
    box(facade, 0.035, 0.74, 0.09, basic(0x897960), x - Math.sign(x) * 0.38, 1.48, 0.23)
  }
  box(facade, 5.4, 0.15, 0.32, black, 0, 3.18, 0.28)
  box(facade, 5.14, 0.028, 0.1, glow, 0, 3.08, 0.32)
  box(facade, 7.12, 0.205, 2.3, cement, 0, 0.102, 1.21)
  box(facade, 7.58, 0.107, 2.68, cement, 0, 0.054, 1.38)
  shadow(facade, 0, 1.38, 24, 6, 0.86)
  // Low perimeter wall behind the memorial
  const wall = new T.Group()
  wall.position.set(-13, 0, -15.45)
  wall.rotation.y = 0.23
  root.add(wall)
  box(wall, 21, 3.45, 1, medium, 0, 1.725, 0)
  box(wall, 21.1, 0.105, 1.05, cement, 0, 3.445, 0)
  box(wall, 21, 0.42, 1.38, steel, 0, 0.21, 0)
  const date = canvasMap(1024, 256, (ctx, w) => {
    ctx.textAlign = 'center'
    ctx.fillStyle = '#c1bdb1'
    ctx.font = '140px Georgia'
    ctx.fillText('1937.12.13', w / 2 + 4, 184)
    ctx.fillStyle = '#292a29'
    ctx.fillText('1937.12.13', w / 2, 179)
  })
  label(wall, 6, 1.5, date, 1.1, 2.04, 0.505)
  shadow(wall, 0, 1, 30, 6, 0.75)
  for (const s of [-1, 1]) {
    box(root, 1, 1.88, 36, medium, s * 15.8, 0.94, 1)
    box(root, 2.3, 0.4, 32, medium, s * 12, 0.2, 1)
    box(root, 2.12, 0.41, 32, matte(0x393526), s * 12, 0.205, 1)
  }
  box(root, 31, 2.4, 1, medium, 0, 1.2, 19)
  box(root, 24, 0.4, 2, medium, 0, 0.2, 16.5)
}

function trees(root) {
  const mats = [
    null,
    ...[1, 2, 3].map((i) =>
      basic(i === 2 ? 0xc4bdb2 : 0xdad7d2, {
        map: texture('art/tree' + i + '.webp'),
        side: T.DoubleSide,
        transparent: true,
        alphaTest: 0.03,
        depthWrite: false,
      }),
    ),
  ]
  const tree = (kind, x, z, h, y = 0.02, angle = 0) => {
    const w = h * [0, 1, 0.75, 0.41667][kind]
    const m = plane(root, w, h, mats[kind], x, h / 2 + y, z, angle)
    if (rand() > 0.5) m.scale.x = -1
  }
  for (let i = 0; i < 28; i++) {
    const x = rand() * 64 - 32,
      z = -19 - rand() * 17
    tree(i % 4 === 0 ? 3 : 1, x, z, 7 + rand() * 8, 0)
    tree(i % 6 === 0 ? 2 : 1, x, -z - 2, 5 + rand() * 9, 0)
  }
  for (let i = 0; i < 10; i++) {
    tree(3, -13.8, 11 - i * 2.6, 4 + rand() * 2, 0.32, 1.17)
    tree(3, 13.8, 11 - i * 2.6, 5 + rand() * 2, 0.32, 1.57)
    tree(i === 4 ? 2 : 1, (i - 4.5) * 2.55, 16, 5 + rand() * 3, 0.4)
  }
  tree(2, -11, -10.1, 7.8, 0.4, 0.8)
  tree(1, -11.7, -6.8, 10.6, 0.4, 0.89)
  tree(1, -11.3, 2, 7.8, 0.4, 1.4)
  tree(2, 11.7, -4.7, 9, 0.4, -1.1)
  tree(1, 11.5, 5, 8, 0.4, -1.4)
  tree(1, -2, -17, 7.8)
  tree(3, -2.15, -13.8, 4.7)
  tree(3, -3.66, -14, 5.13)
  tree(3, -5.1, -14.2, 4.64)
}
function sky(root) {
  const skyTexture = texture('art/sky.webp')
  const sphere = new T.SphereGeometry(94, 64, 32, 0, Math.PI * 2, 0, Math.PI * 0.51)
  const dome = mesh(
    root,
    sphere,
    basic(0xffffff, { map: skyTexture, fog: false, side: T.BackSide }),
    0,
    -0.92,
    0,
  )
  dome.rotation.y = -0.915
  const flock = canvasMap(1152, 480, (ctx) => {
    ctx.fillStyle = '#47484a'
    for (const [x, y, s, a] of [
      [220, 260, 1.24, 0.21],
      [338, 187, 1, -0.38],
      [460, 221, 0.72, -0.23],
      [648, 110, 1.31, -0.25],
      [737, 190, 0.7, 0.14],
      [905, 115, 0.81, 0.2],
      [1001, 81, 0.55, -0.17],
      [797, 237, 0.82, 0.31],
      [574, 262, 0.74, -0.1],
    ]) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(a)
      ctx.scale(s, s)
      ctx.beginPath()
      ctx.moveTo(0, 3)
      ctx.quadraticCurveTo(-9, -6, -23, -10)
      ctx.quadraticCurveTo(-8, -10, 1, -2)
      ctx.quadraticCurveTo(9, -11, 26, -8)
      ctx.quadraticCurveTo(9, -7, 3, 2)
      ctx.lineTo(1, 7)
      ctx.fill()
      ctx.restore()
    }
  })
  const birds = label(root, 13, 5.42, flock, -3.5, 18.1, -40)
  birds.material.fog = false
  return birds
}
function leaves(root) {
  const amount = 590
  const geo = new T.CircleGeometry(0.053, 6)
  const leaf = new T.InstancedMesh(geo, matte(0xffffff, { side: T.DoubleSide }), amount)
  const temp = new T.Object3D(),
    color = new T.Color()
  root.add(leaf)
  for (let i = 0; i < amount; i++) {
    temp.scale.set(0.57 + rand() * 0.52, 1 + rand(), 1)
    const x = (rand() - 0.5) * 21
    const z = rand() * 20 - 10
    temp.position.set(i < 320 ? Math.sign(x) * (6.4 + Math.abs(x) * 0.4) : x, 0.016, z)
    temp.rotation.set(-Math.PI / 2 + rand() * 0.25, 0, rand() * 6.2)
    temp.updateMatrix()
    leaf.setMatrixAt(i, temp.matrix)
    leaf.setColorAt(
      i,
      color
        .set([0xb38747, 0xc5954e, 0x775233, 0x956536, 0xefba58][Math.floor(rand() * 5)])
        .multiplyScalar(0.65 + rand() * 0.45),
    )
  }
  return (t) => {
    for (let i = 0; i < 35; i++) {
      const a = i * 1223.57
      temp.position.set(
        Math.sin(a) * 11 + Math.sin(t * 0.75 + i) * 0.68,
        6.7 - ((i * 2.756 + t * 0.38) % 6.7),
        -13 + ((i * 9.813 + t * 0.18) % 19),
      )
      temp.rotation.set(i + t * 1.8, i + t * 0.37, t + i)
      temp.scale.set(0.68, 1.15, 1)
      temp.updateMatrix()
      leaf.setMatrixAt(i, temp.matrix)
    }
    leaf.instanceMatrix.needsUpdate = true
  }
}
export function courtyard(scene) {
  const group = new T.Group()
  scene.add(group)
  const birds = sky(group)
  const offer = monument(group)
  building(group)
  trees(group)
  const drift = leaves(group)
  return {
    group,
    offer,
    update(time) {
      birds.position.x = -3.5 + Math.sin(time * 0.06) * 3
      drift(time)
    },
  }
}
