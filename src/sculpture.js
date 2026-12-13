import * as T from 'three'
import { texture, mesh, basic, box, shadow, stone, canvasMap, label } from './materials.js'
import { plaza } from './common.js'

// Front and rear depth fields are hand-shaped around the silhouette in the photograph.
function sculpt(root) {
  const surface = texture('art/family.webp')
  const form = new Image()
  form.onload = () => {
    const { width: w, height: h } = form
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    ctx.drawImage(form, 0, 0)
    const pixels = ctx.getImageData(0, 0, w, h).data
    const occupied = (i) => pixels[4 * i + 2] > 128
    const ids = new Map()
    const points = [],
      colors = [],
      uv = [],
      faces = []
    function vertex(i, back) {
      const id = i * 2 + back
      if (ids.has(id)) return ids.get(id)
      const index = points.length / 3
      ids.set(id, index)
      const u = (i % w) / w,
        v = 1 - Math.floor(i / w) / h
      const depth = pixels[4 * i + back] - 100
      points.push((u - 0.5) * 3.31, v * 6.25, depth * 0.0153)
      const light = back ? 0.46 : 1
      colors.push(light, light, light)
      uv.push(u, v)
      return index
    }
    for (let i = 0; i < w * (h - 1); i++) {
      if (i % w === w - 1 || !occupied(i)) continue
      const edges = [i, i + w, i + w + 1, i + 1]
      const [a, b, c, d] = edges.map((j) => vertex(j, 0))
      const [e, f, g, h2] = edges.map((j) => vertex(j, 1))
      faces.push(a, b, c, c, d, a, e, g, f, g, e, h2)
      for (const [n, l, r, s, t] of [
        [i - 1, a, b, e, f],
        [i + w, b, c, f, g],
        [i + 1, c, d, g, h2],
        [i - w, d, a, h2, e],
      ]) {
        if (!occupied(n)) faces.push(l, s, r, s, t, r)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(faces)
    mesh(root, geo, basic(0xffffff, { map: surface, vertexColors: true, side: T.DoubleSide }), 0, 0.89, 0)
  }
  form.src = 'art/form.png'
}

function flowers(root) {
  const count = 300
  const bloom = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.074, 1),
    new T.MeshLambertMaterial(),
    count * 6,
  )
  const leaves = new T.InstancedMesh(new T.OctahedronGeometry(0.082), new T.MeshLambertMaterial(), count * 4)
  const p = new T.Object3D()
  const color = new T.Color()
  const rand = T.MathUtils.seededRandom
  for (let i = 0; i < count; i++) {
    const pile = i < 240
    const side = rand() > 0.5 ? 1 : -1
    const x = pile ? side * (0.95 + rand() * 1.2) : ((i % 20) - 9.5) * 0.188
    const z = pile ? 1.17 + rand() * 0.45 : 1.64 + Math.floor((i - 240) / 20) * 0.13
    const y = 0.12 + (pile ? (0.08 + 0.22 * rand()) * (2.5 - z) : 0.014)
    const yellow = rand() < 0.13
    p.scale.set(1, 1, 1)
    for (let j = 0; j < 6; j++) {
      const a = j * 1.257
      p.position.set(x + Math.sin(a) * 0.043, y + rand() * 0.028, z + Math.cos(a) * 0.043)
      p.scale.set(j === 5 ? 0.49 : 0.78, 0.7, 0.79)
      p.rotation.set(rand(), rand(), rand())
      p.updateMatrix()
      bloom.setMatrixAt(i * 6 + j, p.matrix)
      bloom.setColorAt(
        i * 6 + j,
        color.set(yellow ? 0xdba541 : 0xfffbee).multiplyScalar(0.64 + rand() * 0.45),
      )
    }
    for (let j = 0; j < 4; j++) {
      p.position.set(x + rand() * 0.2 - 0.1, y - 0.078, z - 0.04)
      p.rotation.set((rand() - 0.6) * 1.3, rand() * 2, rand() * 2)
      p.scale.set(0.71, 0.48, 2.45)
      p.updateMatrix()
      leaves.setMatrixAt(i * 4 + j, p.matrix)
      leaves.setColorAt(i * 4 + j, color.set(0x444b28).multiplyScalar(0.45 + rand() * 0.6))
    }
  }
  root.add(bloom, leaves)
  return (n) => {
    bloom.count = 6 * (240 + Math.min(60, n))
    leaves.count = 4 * (240 + Math.min(60, n))
  }
}

export function monument(root) {
  const group = new T.Group()
  group.position.set(plaza.statueX, 0, plaza.statueZ)
  group.rotation.y = 0.22
  root.add(group)
  const granite = stone(0x4f4b47, 3)
  const dark = stone(0x343432, 4)
  box(group, 4.7, 0.14, 2.94, dark, 0, 0.07, 0)
  box(group, 4.46, 0.48, 2.67, granite, 0, 0.38, 0)
  box(group, 3.95, 0.282, 2.24, dark, 0, 0.759, 0)
  shadow(group, 0.18, 0.09, 8.3, 6.3, 0.92)
  shadow(group, 0.12, 1.32, 6.3, 1.94, 0.94)
  shadow(group, 0, 0, 3.9, 1.9, 0.9, 0.902)
  sculpt(group)
  label(
    group,
    1.75,
    0.437,
    canvasMap(1024, 256, (ctx, w) => {
      ctx.fillStyle = '#ede5d1'
      ctx.textAlign = 'center'
      ctx.font = '600 112px "Noto Serif CJK SC",serif'
      ctx.fillText('家 破 人 亡', w / 2, 132)
      ctx.font = '36px Georgia,serif'
      ctx.fillText('F A M I L Y    R U I N E D', w / 2, 206)
    }),
    0,
    0.392,
    1.34,
  )
  const update = flowers(group)
  update(0)
  return update
}
