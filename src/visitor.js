import * as THREE from 'three'

const { PI, sin, cos } = Math
const TAU = 2 * PI
const vec = (x, y, z) => new THREE.Vector3(x, y, z)
const sides = [-1, 1]
const palettes = [
  { coat: 0x30363e, trim: 0x44474c, scarf: 0x9d9992, hair: 0x212022 },
  { coat: 0x514943, trim: 0x675c54, scarf: 0xb1a698, hair: 0x302722 },
  { coat: 0x303d45, trim: 0x45515c, scarf: 0x959eaa, hair: 0x201e1d },
  { coat: 0x484943, trim: 0x5f5d56, scarf: 0xa9a8a2, hair: 0x2a2421 },
]
const prototypes = new Map()
const material = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.88,
  side: THREE.DoubleSide,
})

// One indexed mesh per joint. All garment details share its draw call.
function part(parent, name, pivot, draw) {
  const position = [],
    colors = [],
    indices = []
  const tint = new THREE.Color()
  function vertex(p, color, shade = 1) {
    position.push(p.x - pivot.x, p.y - pivot.y, p.z - pivot.z)
    tint.setHex(color).multiplyScalar(shade)
    colors.push(tint.r, tint.g, tint.b)
  }
  function grid(cols, rows, closed, sample) {
    const stride = closed ? cols : cols + 1
    const start = position.length / 3
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i < stride; i++) {
        sample(i / cols, j / rows, j)
        if (i < cols && j < rows) {
          const a = start + j * stride + i
          const b = start + j * stride + ((i + 1) % stride)
          indices.push(a, b, b + stride, a, b + stride, a + stride)
        }
      }
    }
  }
  // Horizontal sections arranged from sole to crown, with an optional cloth deformation.
  function loft(color, rings, count = 20, deform) {
    grid(count, rings.length - 1, true, (u, v, i) => {
      const [y, rx, rz, x = 0, z = 0, shade = 1] = rings[i]
      const a = u * TAU
      const p = vec(x + rx * sin(a), y, z + rz * cos(a))
      vertex(p, color, shade * (deform?.(p, a, v, i) ?? 1))
    })
  }
  function oval(color, x, y, z, rx, ry, rz, n = 12) {
    grid(n, Math.ceil(n * 0.6), true, (u, v) => {
      const r = sin(v * PI)
      vertex(
        vec(x + rx * r * sin(u * TAU), y - ry * cos(PI * v), z + rz * r * cos(u * TAU)),
        color,
        0.75 + v * 0.32,
      )
    })
  }
  function line(color, radius, points, count = points.length * 2, width = 5) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => vec(...p)))
    const path = curve.getPoints(count)
    const frames = curve.computeFrenetFrames(count, false)
    grid(width, count, true, (u, v, i) => {
      const r = typeof radius === 'function' ? radius(v) : radius
      const p = path[i]
        .clone()
        .addScaledVector(frames.normals[i], cos(u * TAU) * r)
        .addScaledVector(frames.binormals[i], sin(u * TAU) * r)
      vertex(p, color)
    })
  }

  draw({ grid, loft, oval, line, vertex })
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const mesh = new THREE.Mesh(geo, material)
  mesh.name = name
  mesh.position.copy(pivot).sub(parent.userData.pivot ?? vec(0, 0, 0))
  mesh.userData.pivot = pivot
  mesh.castShadow = true
  parent.add(mesh)
  return mesh
}

function head({ oval, line, loft, grid, vertex }, { hair }) {
  const skin = 0xe1af90
  loft(
    skin,
    [
      [1.393, 0.014, 0.024, 0, -0.085],
      [1.406, 0.059, 0.072, 0, -0.065],
      [1.443, 0.102, 0.105, 0, -0.045],
      [1.487, 0.13, 0.128, 0, -0.029],
      [1.545, 0.135, 0.136, 0, -0.024],
      [1.615, 0.126, 0.132, 0, -0.021, 0.72],
      [1.67, 0.085, 0.079, 0, -0.012],
      [1.685, 0, 0],
    ],
    24,
  )
  for (const s of sides) {
    oval(0xd29a7d, s * 0.129, 1.499, -0.01, 0.025, 0.037, 0.022)
    oval(0x211e20, s * 0.06, 1.515, -0.146, 0.011, 0.015, 0.005)
    line(0x362b27, (t) => 0.001 + 0.004 * sin(PI * t), [
      [s * 0.034, 1.549, -0.158],
      [s * 0.058, 1.55, -0.149],
      [s * 0.087, 1.544, -0.129],
    ])
  }
  oval(0xdb9d7c, 0, 1.48, -0.155, 0.012, 0.009, 0.009, 8)
  line(0x975b52, 0.0019, [
    [-0.022, 1.443, -0.148],
    [0, 1.444, -0.152],
    [0.022, 1.443, -0.148],
  ])

  // The crown and overlapping tapered locks follow the same curved hairline.
  function scalp(a, t, lift = 0) {
    const end = 1.87 + 0.48 * cos(a) + 0.06 * sin(5 * a)
    const r = sin(t * end)
    return vec(
      (0.158 + lift) * r * sin(a) - 0.032 * (1 - t),
      1.559 + (0.166 + lift) * cos(t * end),
      (0.17 + lift) * r * cos(a) - 0.016,
    )
  }
  grid(28, 12, true, (u, v) => vertex(scalp(TAU * u, 1 - v), hair, 0.6))
  for (let layer = 0; layer < 2; layer++) {
    const n = layer ? 19 : 26
    for (let i = 0; i < n; i++) {
      const a = ((i + layer * 0.55) * TAU) / n
      const end = (layer ? 0.78 : 1.01) + 0.075 * sin(24 * i) + 0.032 * cos(i * 7)
      const shade = (layer ? 1.12 : 0.82) + 0.2 * cos(i * 22.8)
      grid(5, 9, false, (u, v) => {
        const t = end - v * (end - (layer ? 0.003 : 0.32))
        const w = Math.min(1.08, v * 5.5)
        const bend = 0.45 * sin(t * PI) - 0.25 * sin(a) * (1 - t)
        const angle = a + bend + (((u - 0.5) * TAU) / n) * 1.29 * w
        const h = (0.009 + layer * 0.01 + 0.004 * cos(i * 78)) * sin(PI * u) * sin(PI * v)
        const p = scalp(angle, t, h + 0.003 * layer)
        p.y -= 0.019 * (1 - w)
        vertex(p, hair, shade * (0.6 + 0.46 * sin(PI * u) + 0.12 * v + 0.25 * (u === 0.4 ? sin(PI * v) : 0)))
      })
    }
  }
}

function overcoat({ loft, line, oval, grid, vertex }, { coat, trim, scarf }) {
  loft(
    coat,
    [
      [0.5, 0.244, 0.188, 0, 0.022, 0.61],
      [0.508, 0.249, 0.193, 0, 0.022, 0.93],
      [0.536, 0.249, 0.19, 0, 0.02],
      [0.686, 0.229, 0.16, 0, 0.013],
      [0.859, 0.197, 0.131, 0, 0.005, 0.86],
      [0.948, 0.172, 0.109, 0, 0, 0.8],
      [1.01, 0.162, 0.101, 0, 0, 0.64],
      [1.065, 0.174, 0.12, 0, 0, 0.84],
      [1.158, 0.193, 0.138],
      [1.264, 0.209, 0.127],
      [1.307, 0.198, 0.119],
      [1.34, 0.12, 0.09, 0, 0, 0.63],
      [1.353, 0, 0],
    ],
    40,
    (p, a, v) => {
      const folds = sin(a * 9 + v * 2) + 0.6 * cos(14 * a)
      const strength = 0.003 + 0.017 * Math.pow(1 - v, 3)
      p.x += sin(a) * strength * folds
      p.z += cos(a) * strength * folds
      p.y += (0.009 * cos(a * 4) - 0.013 * cos(a)) * (1 - v)
      return 1 + 0.065 * folds
    },
  )
  // Back yoke, centre seam, vent and a narrow waist belt.
  line(0x1d2128, 0.003, [
    [0, 0.513, 0.229],
    [0, 0.69, 0.188],
    [0, 0.863, 0.145],
    [0, 0.95, 0.115],
    [0, 0.986, 0.108],
    [0, 1.05, 0.122],
    [0, 1.16, 0.145],
    [0, 1.32, 0.113],
  ])
  line(0x191c22, 0.004, [
    [-0.181, 1.215, 0.068],
    [-0.1, 1.188, 0.121],
    [0, 1.174, 0.145],
    [0.1, 1.188, 0.121],
    [0.181, 1.215, 0.068],
  ])
  loft(
    trim,
    [
      [0.966, 0.175, 0.114, 0, 0, 0.55],
      [0.972, 0.18, 0.116],
      [1.011, 0.175, 0.113],
      [1.016, 0.17, 0.11, 0, 0, 0.64],
    ],
    32,
  )
  for (const s of sides) {
    line(coat, 0.012, [
      [s * 0.122, 0.957, 0.077],
      [s * 0.125, 0.975, 0.087],
      [s * 0.123, 1.008, 0.084],
      [s * 0.12, 1.023, 0.078],
    ])
    oval(0xb1a18c, s * 0.076, 0.993, 0.108, 0.008, 0.008, 0.005, 8)
    line(
      trim,
      0.009,
      [
        [s * 0.182, 0.762, -0.071],
        [s * 0.156, 0.87, -0.091],
      ],
      2,
    )
    for (let i = 0; i < 3; i++)
      oval(0x17191e, s * 0.058, 0.812 + i * 0.112, i === 1 ? -0.114 : -0.129, 0.012, 0.012, 0.008, 8)
    grid(3, 3, false, (u, v, j) => {
      const [x, y, z, width] = [
        [0.028, 1.103, -0.145, 0.004],
        [0.067, 1.212, -0.151, 0.067],
        [0.087, 1.274, -0.136, 0.047],
        [0.099, 1.332, -0.083, 0.035],
      ][j]
      vertex(vec(s * (x + (u - 0.5) * 2 * width), y, z + 0.026 * u * u), trim, 0.65 + u * 0.45)
    })
  }
  loft(0xc39073, [
    [1.312, 0.069, 0.06],
    [1.459, 0.071, 0.065],
  ])
  loft(
    trim,
    [
      [1.282, 0.134, 0.129],
      [1.317, 0.158, 0.144],
      [1.402, 0.143, 0.121],
      [1.398, 0.123, 0.111, 0, 0, 0.44],
    ],
    24,
  )
  // Knitted scarf with a folded, fringed end resting on one shoulder.
  for (let i = 0; i < 3; i++) {
    const y = 1.331 + i * 0.032,
      rx = 0.172 - i * 0.012,
      rz = 0.159 - i * 0.014
    loft(
      scarf,
      [
        [y - 0.032, rx - 0.015, rz - 0.01, 0, 0, 0.45],
        [y - 0.017, rx, rz],
        [y + 0.01, rx + 0.002, rz],
        [y + 0.032, rx - 0.012, rz - 0.018],
        [y + 0.047, 0.064, 0.065],
      ],
      32,
      (p, a) => {
        p.y += 0.012 * cos(a) + 0.011 * sin(a + i * 2.55) + 0.005 * sin(a * 4 - i)
        return 0.95 + 0.065 * sin(a * 7)
      },
    )
  }
  function tail(u, v) {
    return vec(
      -0.087 + 0.021 * cos(v * 4) + (u - 0.5) * 0.096,
      1.112 + v * 0.28 + 0.018 * (u - 0.5),
      0.175 + 0.006 * cos(11 * u) - 0.04 * (u - 1) ** 2 - 0.013 * sin(v * 4.15) - 0.119 * v ** 14,
    )
  }
  grid(13, 14, false, (u, v) => {
    const light = u === 0 || u === 1 || v < 0.08 ? 1.19 : 1
    vertex(tail(u, v), scarf, light * (0.84 + 0.14 * cos(11 * u)))
  })
  for (let i = 0; i < 12; i++) {
    const p = tail(i / 11, 0)
    line(scarf, 0.0027, [p.toArray(), [p.x - 0.005, p.y - 0.023 - 0.009 * cos(39 * i), p.z + 0.01]], 2, 4)
  }
}

function sleeve({ loft, oval, line }, { coat, trim }, s) {
  const right = s === 1
  const x = s * (right ? 0.354 : 0.271),
    y = right ? 0.918 : 0.815
  loft(
    coat,
    [
      [y - 0.006, 0.027, 0.027, x, -0.096, 0.4],
      [y, 0.064, 0.07, x, -0.096, 0.74],
      [y + 0.022, 0.066, 0.068, x, -0.092],
      [y + 0.062, 0.064, 0.069, x * 0.952, -0.07],
      [0.994, 0.063, 0.069, s * (right ? 0.303 : 0.259), -0.034, 0.86],
      [1.013, 0.07, 0.074, s * (right ? 0.283 : 0.258), -0.02],
      [1.034, 0.067, 0.072, s * (right ? 0.265 : 0.256), 0.001, 0.89],
      [1.072, 0.076, 0.077, s * 0.254, 0.014],
      [1.233, 0.082, 0.087, s * 0.216, -0.002],
      [1.284, 0.075, 0.076, s * 0.205, -0.006],
      [1.316, 0.054, 0.06, s * 0.189, -0.006],
      [1.33, 0.004, 0.006, s * 0.172, 0],
    ],
    16,
    (p, a, v) => {
      const fold = sin(6 * a + v * 5)
      p.z += 0.004 * cos(a) * fold
      return 0.96 + 0.046 * fold
    },
  )
  loft(
    trim,
    [
      [y + 0.014, 0.068, 0.072, x, -0.092, 0.72],
      [y + 0.043, 0.068, 0.073, x * 0.992, -0.085],
    ],
    16,
  )
  oval(0xb29d81, x, y + 0.03, -0.015, 0.007, 0.007, 0.005, 8)
  const palm = 0xdba987
  oval(palm, x, y - 0.028, -0.103, 0.043, 0.06, 0.043)
  for (let i = 0; i < 4; i++) {
    if (right) {
      line(
        palm,
        0.011,
        [
          [x + 0.006, y - 0.044 + i * 0.014, -0.112],
          [x + 0.032, y - 0.069 + i * 0.013, -0.131],
          [x + 0.009, y - 0.068 + i * 0.012, -0.151],
        ],
        4,
      )
    } else {
      oval(palm, x - 0.005, y - 0.077 + (i - 1) ** 2 * 0.003, -0.082 - 0.016 * i, 0.023, 0.031, 0.013, 8)
    }
  }
  oval(palm, x - s * 0.025, y - 0.041, -0.143, 0.022, 0.036, 0.018, 8)
}

function bouquet({ grid, vertex, oval, line }) {
  const grip = vec(0.37, 0.87, -0.13)
  const axis = vec(0.54, 0.847, -0.064).normalize()
  const side = vec(axis.y, -axis.x, 0).normalize()
  const front = side.clone().cross(axis).normalize()
  function point(height, x, z) {
    return grip.clone().addScaledVector(axis, height).addScaledVector(side, x).addScaledVector(front, z)
  }
  // A folded paper cone and a muted, tied ribbon.
  grid(24, 5, true, (u, v, i) => {
    const [h, radius] = [
      [-0.119, 0.038],
      [-0.018, 0.018],
      [0.062, 0.023],
      [0.106, 0.035],
      [0.232, 0.106],
      [0.307, 0.176],
    ][i]
    const a = u * TAU
    const r = radius * (1 + 0.094 * cos(a * 7))
    const p = point(h - v ** 5 * (0.052 * cos(a) + 0.038 * sin(a * 3)), r * sin(a), r * cos(a))
    vertex(p, 0xe2d7be, 0.79 + 0.18 * sin(7 * a))
  })
  grid(16, 2, true, (u, v) => {
    const r = 0.029 + v * 0.007
    vertex(point(0.063 + v * 0.024, r * sin(TAU * u), r * cos(TAU * u)), 0x879080)
  })
  for (const s of sides) {
    grid(2, 6, false, (u, v) =>
      vertex(
        point(
          0.077 - 0.086 * v,
          s * (0.018 + 0.072 * sin(v * 1.84) + 0.018 * (u - 0.5)),
          s * (0.028 + 0.082 * v),
        ),
        0x7a846f,
      ),
    )
  }

  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      reach = 0.144 + 0.045 * sin(i * 78),
      rise = 0.366 + 0.069 * cos(i * 57)
    grid(2, 5, false, (u, v) => {
      const r = 0.044 + (reach - 0.044) * v
      const width = 0.028 * sin(PI * v) * (u * 2 - 1)
      const p = point(
        0.144 + v * (rise - 0.144) + 0.015 * sin(PI * v) - 0.01 * Math.abs(u - 0.5),
        r * sin(a) + width * cos(a),
        r * cos(a) - width * sin(a),
      )
      vertex(p, i % 2 ? 0x698052 : 0x495f39, 0.5 + v * 0.47 + u * 0.32)
    })
  }
  const flowers = [
    [0.453, 0, 0, 0.083],
    [0.409, -0.083, 0.074, 0.077],
    [0.397, 0.063, 0.09, 0.076],
    [0.363, 0.112, -0.037, 0.065],
    [0.39, 0.002, -0.107, 0.072],
    [0.371, -0.106, -0.052, 0.062],
    [0.342, -0.012, 0.127, 0.068],
  ]
  for (const [h, x, z, radius] of flowers) {
    const c = point(h, x, z)
    const normal = axis
      .clone()
      .addScaledVector(side, x * 10)
      .addScaledVector(front, z * 13)
      .normalize()
    const east = normal.clone().cross(front).normalize()
    const north = normal.clone().cross(east)
    line(0x49653d, 0.005, [point(0.073, x * 0.125, z * 0.125).toArray(), c.toArray()], 2)
    oval(0xdcbe5e, c.x, c.y, c.z, radius * 0.4, radius * 0.4, radius * 0.4, 9)
    grid(18, 3, true, (u, v) => {
      const reach = radius * (0.07 + 0.75 * v)
      const p = c
        .clone()
        .addScaledVector(east, reach * cos(u * TAU))
        .addScaledVector(north, reach * sin(u * TAU))
      p.addScaledVector(normal, radius * (-0.41 + v * 0.55 + 0.045 * sin(9 * TAU * u)))
      vertex(p, v < 0.3 ? 0x657c36 : 0xf9f4dd, 0.48 + 0.46 * v)
    })
    // Broad outer petals and progressively tighter, more upright central petals.
    for (let layer = 0; layer < 3; layer++) {
      const n = 16 - layer * 3
      for (let j = 0; j < n; j++) {
        const a = (TAU * j) / n + layer * 0.79
        const length = radius * (1 - 0.25 * layer + 0.056 * cos(j * 13 + layer))
        grid(2, 3, false, (u, v) => {
          const bend = a + (((u - 0.5) * TAU) / n) * 1.18
          const reach = length * (0.15 + 0.86 * v) * (0.95 + 0.05 * sin(u * PI))
          const p = c
            .clone()
            .addScaledVector(east, reach * cos(bend))
            .addScaledVector(north, reach * sin(bend))
          p.addScaledVector(
            normal,
            radius * (0.16 + 0.085 * layer + v * (0.58 - 0.47 * v + 0.085 * layer) - 0.052 * sin(u * PI)),
          )
          vertex(p, layer === 2 ? 0xfffce4 : 0xfffef5, 0.68 + 0.53 * v - 0.07 * sin(u * PI))
        })
      }
    }
  }
}

// The sides follow their knees, while the fabric between them spans the stride.
function fitHem(geometry, waist) {
  const points = geometry.attributes.position
  geometry.morphTargetsRelative = true
  geometry.morphAttributes.position = [-1, 1, -2, 2].map((s) => {
    const delta = new Float32Array(points.count * 3)
    for (let i = 0; i < points.count; i++) {
      const side = Math.min(1, Math.abs(points.getX(i)) / 0.143)
      const facing = THREE.MathUtils.clamp((points.getZ(i) - 0.01) * 8, -1, 1)
      const weight =
        Math.abs(s) === 1 ? (s * points.getX(i) > 0 ? side : 0) : (0.5 + s * 0.25 * facing) * (1 - side)
      delta[i * 3 + 2] = weight * Math.max(0, 0.869 - waist - points.getY(i))
    }
    return new THREE.BufferAttribute(delta, 3)
  })
}

function build(palette) {
  const root = new THREE.Group()
  const back = part(root, 'coat', vec(0, 0.849, 0), (g) => overcoat(g, palette))
  fitHem(back.geometry, back.position.y)
  back.updateMorphTargets()
  part(back, 'head', vec(0, 1.386, -0.01), (g) => head(g, palette))
  for (const s of sides) {
    part(back, 'arm' + s, vec(s * 0.208, 1.256, 0), (g) => {
      sleeve(g, palette, s)
      if (s === 1) bouquet(g)
    })
    const x = s * 0.098
    const thigh = part(root, 'thigh' + s, vec(x, 0.848, 0), ({ loft }) => {
      loft(
        0x252932,
        [
          [0.384, 0.059, 0.061, x],
          [0.413, 0.076, 0.078, x],
          [0.443, 0.077, 0.082, x],
          [0.471, 0.074, 0.078, x, 0, 0.76],
          [0.499, 0.084, 0.083, x],
          [0.618, 0.081, 0.089, x, 0, 0.57],
          [0.797, 0.068, 0.058, x, 0, 0.43],
        ],
        16,
      )
    })
    const calf = part(thigh, 'calf' + s, vec(x, 0.415, 0), ({ loft }) => {
      loft(
        0x282b32,
        [
          [0.102, 0.061, 0.064, x, 0, 0.55],
          [0.113, 0.067, 0.072, x],
          [0.139, 0.071, 0.068, x, 0, 0.93],
          [0.153, 0.064, 0.061, x, 0, 0.73],
          [0.18, 0.068, 0.066, x],
          [0.289, 0.073, 0.079, x, 0.008],
          [0.367, 0.072, 0.071, x, 0.006],
          [0.412, 0.077, 0.078, x],
          [0.444, 0.072, 0.069, x],
        ],
        16,
        (p, a, v) => {
          p.y += 0.009 * sin(a * 2 + 9 * v)
          return 0.95 + 0.062 * cos(6 * a + v * 3)
        },
      )
    })
    part(calf, 'shoe' + s, vec(x, 0.08, 0), ({ loft, line }) => {
      loft(
        0x19191b,
        [
          [0, 0.064, 0.125, x, -0.06],
          [0.009, 0.074, 0.139, x, -0.062],
          [0.031, 0.075, 0.14, x, -0.062],
          [0.036, 0.068, 0.134, x, -0.062],
        ],
        16,
      )
      loft(
        0x262425,
        [
          [0.032, 0.069, 0.134, x, -0.062],
          [0.057, 0.071, 0.134, x, -0.062],
          [0.083, 0.068, 0.116, x, -0.049],
          [0.116, 0.061, 0.069, x, -0.003],
          [0.15, 0.061, 0.065, x, 0],
          [0.159, 0, 0, x, 0],
        ],
        16,
      )
      line(
        0x574a39,
        0.006,
        [
          [x, 0.034, 0.068],
          [x, 0.071, 0.069],
          [x, 0.113, 0.063],
        ],
        4,
      )
    })
  }
  return root
}

export function createVisitor(variant = 0) {
  const palette = palettes[variant % palettes.length] || palettes[0]
  if (!prototypes.has(palette)) prototypes.set(palette, build(palette))
  const group = prototypes.get(palette).clone()
  const coat = group.getObjectByName('coat')
  const head = group.getObjectByName('head')
  const limbs = sides.map((s) => ({
    s,
    arm: group.getObjectByName('arm' + s),
    thigh: group.getObjectByName('thigh' + s),
    calf: group.getObjectByName('calf' + s),
    shoe: group.getObjectByName('shoe' + s),
  }))
  let time = 0,
    phase = 0,
    amount = 0
  function update(dt, speed = 0, bow = 0) {
    time += dt
    amount = THREE.MathUtils.damp(amount, THREE.MathUtils.clamp(speed, 0, 1), 13, dt)
    // A 0.75 m step at 2.35 m/s is just over three footfalls per second.
    phase += dt * 9.76 * amount
    const breath = sin(time * 1.81)
    const swing = (Math.asin(0.95 * sin(phase)) / Math.asin(0.95)) * amount
    const stance = 0.51 * swing
    const hipDrop = 0.768 * (1 - cos(stance))
    coat.position.y = 0.849 + breath * 0.0025 - hipDrop * 0.44
    coat.rotation.y = -0.063 * swing
    coat.rotation.x = -0.019 * amount - bow * 0.29
    head.rotation.x = -0.048 + breath * 0.011 - bow * 0.22
    head.rotation.y = 0.052 * swing + 0.026 * sin(time * 0.81)
    for (const { s, arm, thigh, calf, shoe } of limbs) {
      const lift = Math.max(0, s * cos(phase)) * amount
      thigh.position.y = 0.848 - hipDrop
      thigh.rotation.x = s * stance + 0.29 * lift
      calf.rotation.x = -0.718 * lift
      shoe.rotation.x = -calf.rotation.x - thigh.rotation.x + 0.125 * lift * (s * swing - 0.31)
      coat.morphTargetInfluences[s === 1 ? 1 : 0] = -Math.tan(thigh.rotation.x) * 0.94
      arm.rotation.x = -s * (s === 1 ? 0.111 : 0.283) * swing + 0.009 * breath
      arm.rotation.z = s * (0.017 + 0.007 * breath)
    }
    const hem = coat.morphTargetInfluences
    hem[2] = Math.min(0, hem[0], hem[1])
    hem[3] = Math.max(0, hem[0], hem[1])
  }
  update(0)
  return { group, update }
}
