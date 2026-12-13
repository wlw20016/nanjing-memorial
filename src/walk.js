import { MathUtils } from 'three'
import { boards } from './gallery.js'
import { plaza, hall } from './common.js'
import { doorAngle } from './plaza.js'

const { statueX, statueZ, doorX, doorZ } = plaza
const { sin, cos, abs, sign } = Math
const { clamp } = MathUtils
export function doorDistance(x, z) {
  return (x - doorX) * sin(doorAngle) + (z - doorZ) * cos(doorAngle)
}
function barrier(p, cx, cz, angle, w, d, r) {
  const c = cos(angle),
    s = sin(angle)
  const x = (p.x - cx) * c - (p.z - cz) * s,
    z = (p.x - cx) * s + (p.z - cz) * c
  const penX = w + r - abs(x),
    penZ = d + r - abs(z)
  if (penX <= 0 || penZ <= 0) return false
  if (penX < penZ) {
    p.x += penX * c * (sign(x) || 1)
    p.z -= penX * s * (sign(x) || 1)
  } else {
    p.x += penZ * s * (sign(z) || 1)
    p.z += penZ * c * (sign(z) || 1)
  }
  return true
}
function constrain(p, room, camera = false) {
  const r = camera ? 0.14 : 0.36
  if (room) {
    p.x = clamp(p.x, -hall.halfWidth + r, hall.halfWidth - r)
    p.z = clamp(p.z, hall.rear + 1.2 + r, hall.front - 0.15 - r)
    for (const display of boards)
      barrier(p, display.x, display.z, display.angle, hall.panelWidth / 2, 0.26, r)
  } else {
    p.x = clamp(p.x, -10.8 + r, 10.8 - r)
    p.z = clamp(p.z, -13.55 + r, 15.4 - r)
    const dist = doorDistance(p.x, p.z)
    const delta = (p.x - doorX) * cos(doorAngle) - (p.z - doorZ) * sin(doorAngle)
    if (dist < 1.12 + r && delta > -9.25) {
      p.x += (1.12 + r - dist) * sin(doorAngle)
      p.z += (1.12 + r - dist) * cos(doorAngle)
    }
    barrier(p, statueX, statueZ, 0.22, 2.38, 1.75, r)
  }
}
export function move(p, dx, dz) {
  p.x += dx
  p.z += dz
  constrain(p, p.room)
  if (!p.room && doorDistance(p.x, p.z) < 2.08 && abs(p.x - doorX) < 2.77) return 1
  if (p.room && p.z > 1.92 && abs(p.x) < 2.2) return 0
}
const check = { x: 0, z: 0 }
export function clearance(p, dx, dz, distance) {
  for (let d = 0.11; d <= distance + 0.085; d += 0.085) {
    const x = p.x + dx * d,
      z = p.z + dz * d
    check.x = x
    check.z = z
    constrain(check, p.room, true)
    if (abs(x - check.x) + abs(z - check.z) > 0.002) return Math.max(0.14, d - 0.12)
  }
  return distance
}
