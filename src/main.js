import * as T from 'three'
import { ground, shadow } from './materials.js'
import { courtyard } from './plaza.js'
import { createVisitor } from './visitor.js'
import { gallery, boards, stops, rowViews, rowAt } from './gallery.js'
import { defaultPose, plaza, reactions } from './common.js'
import { setupUI, $, toast } from './ui.js'
import { connect } from './network.js'
import { move, clearance, doorDistance } from './walk.js'

const canvas = $('#world')
const film = $('#film')
const filmDialog = $('#filmDialog')
const filmTools = $('#filmTools')
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
const scene = new T.Scene()
scene.background = new T.Color(0xdde1e2)
scene.fog = new T.FogExp2(0xdde1e2, 0.014)
const camera = new T.PerspectiveCamera(54, 1, 0.04, 140)
camera.rotation.order = 'YXZ'
const hemi = new T.HemisphereLight(0xf3f6ff, 0xaba59c, 2.13)
const sun = new T.DirectionalLight(0xfff3de, 1.54)
sun.position.set(-7, 11, 3)
scene.add(hemi, sun)
const floor = ground(scene)
const outside = courtyard(scene)
let inside
const { sin, cos, abs, atan2, hypot } = Math
const { clamp, damp } = T.MathUtils
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
const wrap = (a) => atan2(sin(a), cos(a))
const blendAngle = (a, b, dt) => wrap(a + wrap(b - a) * (1 - Math.exp(-14 * dt)))
const player = { ...defaultPose }
let viewAngle = 0,
  pitch = 0,
  zoom = 1,
  dist = 5.06,
  transition = false,
  time = 0,
  bow = 0,
  lastAction = -2000
let width, height, aspect, pixelRatio, compactWall
// Keep the monument and the hall in view on portrait screens.
function startZ() {
  return clamp((0.71 - aspect) * 24, 0, 8.1)
}
let atStart = true
function resize() {
  width = innerWidth
  height = innerHeight
  aspect = width / height
  compactWall = aspect < 1.28
  inside?.end.layout(compactWall)
  if (atStart) player.z = startZ()
  pixelRatio = Math.min(devicePixelRatio, 1.65, Math.sqrt(3100000 / (width * height)))
  renderer.setPixelRatio(pixelRatio)
  renderer.setSize(width, height)
  camera.aspect = aspect
  camera.fov = T.MathUtils.radToDeg(
    2 * Math.atan(0.51 * Math.max(1, Math.min(Math.max(1.61, 0.686 / aspect), 1.425 / aspect))),
  )
  camera.updateProjectionMatrix()
}
resize()
addEventListener('resize', resize)
function character(variant) {
  const v = createVisitor(variant)
  scene.add(v.group)
  shadow(v.group, 0.025, 0, 1.68, 1.2, 0.8)
  shadow(v.group, 0, 0, 0.82, 0.49, 1)
  return v
}
const local = character(0)
const others = new Map()
const bubbles = new Set()
const scratch = new T.Vector3()
function project(el, x, y, z, margin = 30) {
  const s = scratch.set(x, y, z).project(camera)
  const left = (s.x * 0.5 + 0.5) * width,
    top = (0.5 - s.y * 0.5) * height
  el.hidden = s.z > 1 || s.z < 0 || left < margin || left > width - margin || top < 72 || top > height - 40
  if (!el.hidden) {
    el.style.left = Math.round(left) + 'px'
    el.style.top = Math.round(top) + 'px'
  }
  return !el.hidden
}
function bubble(user, index) {
  const el = document.createElement('div')
  el.className = 'bubble'
  const { emoji, label } = reactions[index] || { emoji: '💐', label: '献花' }
  el.innerHTML = '<span>' + emoji + '</span>' + label
  $('#bubbles').appendChild(el)
  const item = { user, el }
  bubbles.add(item)
  setTimeout(() => {
    el.remove()
    bubbles.delete(item)
  }, 3850)
}
function add(user) {
  if (others.has(user.id)) return
  const v = character((user.id % 3) + 1)
  v.group.position.set(user.x, 0, user.z)
  v.group.rotation.y = user.yaw
  others.set(user.id, { ...v, target: user })
}
function remove(id) {
  const v = others.get(id)
  if (v) {
    scene.remove(v.group)
    // Only foot shadows belong to this instance. Character meshes are shared.
    for (const m of v.group.children)
      if (!m.name && m.isMesh) {
        m.geometry.dispose()
        m.material.dispose()
      }
    for (const item of bubbles) if (item.user === v) item.el.remove()
  }
  others.delete(id)
}
let flowers = 0
function showFlowers(n) {
  flowers = n
  outside.offer(n)
}
const send = connect(player, {
  size: () => others.size,
  add,
  remove,
  flowers: showFlowers,
  clear: () => {
    for (const id of others.keys()) remove(id)
  },
  move: (user) => {
    if (!others.has(user.id)) add(user)
    const v = others.get(user.id)
    if (user.room !== v.target.room) v.group.position.set(user.x, 0, user.z)
    v.target = user
    refreshAt = 0
  },
  react: (id, action) => {
    const other = others.get(id)
    if (other?.target.room === player.room) {
      if (action === 'flower' && !reduced) other.bow = 1.4
      bubble(other, action)
    }
  },
})

function action(value) {
  if (transition || (value === 'flower' && player.room)) return
  if (performance.now() - lastAction < 1100) return toast('请稍候再寄托心意')
  lastAction = performance.now()
  if (value === 'flower') {
    bow = reduced ? 0 : 1.4
    toast('已向南京大屠杀遇难同胞敬献鲜花')
    showFlowers(flowers + 1)
  } else bubble(local, value)
  send(value)
}
const keys = new Set(),
  stick = { x: 0, y: 0 }
let drag = null,
  joyID = null
function resetView() {
  viewAngle = 0
  pitch = player.room ? -0.012 : 0
  zoom = 1
}
function stop() {
  drag = null
  joyID = null
  keys.clear()
  stick.x = stick.y = 0
  $('.joystick span').style.transform = ''
  player.speed = 0
}
function go(room, reset = false, row = 0, side = 0) {
  if (transition) return
  stop()
  transition = true
  ui.closePicker()
  ui.stopFilm()
  filmTools.hidden = true
  $('#fade').classList.add('visible')
  if (room === 1 && !inside) {
    inside = gallery(scene, film)
    inside.end.layout(compactWall)
    inside.group.visible = false
  }
  if (room) inside.update(rowViews[row].z)
  setTimeout(
    () => {
      Object.assign(player, defaultPose, { room })
      atStart = !room && reset
      if (atStart) player.z = startZ()
      if (room) player.z = rowViews[row].z
      else if (!reset) Object.assign(player, { x: 2.96, z: -5.42 })
      resetView()
      if (room && aspect < 0.88 && row < rowViews.length - 1) {
        viewAngle = player.yaw = side ? -0.59 : 0.59
      }
      if (!room && !reset) {
        viewAngle = 0.44
        player.yaw = 0.44
        pitch = -0.085
      }
      $('#aisle').hidden = !room
      $('.controls').hidden = !!room
      $('#offer').hidden = !!room
      $('#back').hidden = !room
      $('#enter').hidden = !!room
      $('#inspect').hidden = true
      if (inside) inside.group.visible = !!room
      outside.group.visible = !room
      floor.material.uniforms.indoor.value = room
      hemi.intensity = room ? 1.4 : 2.13
      sun.intensity = room ? 1.08 : 1.54
      scene.fog.density = room ? 0.009 : 0.014
      scene.fog.color.set(room ? 0x3e352b : 0xdde1e2)
      bow = 0
      dist = room ? 4.82 : 5.06
      transition = false
      $('#fade').classList.remove('visible')
      canvas.focus({ preventScroll: true })
    },
    reduced ? 0 : 340,
  )
}

const ui = setupUI({ pose: player, action, go, stop })
let nearest = -1
let activeRow = -1
function updateAisle() {
  inside.update(player.z)
  const row = rowAt(player.z)
  if (row === activeRow) return
  activeRow = row
  $('#earlier').disabled = row === 0
  $('#later').disabled = row === rowViews.length - 1
  $('#sectionName small').textContent = rowViews[row].label
  $('#sectionName span').textContent = rowViews[row].title
}
$('#earlier').onclick = () => go(1, true, activeRow - 1)
$('#later').onclick = () => go(1, true, activeRow + 1)
$('#sectionName').onclick = ui.guide
const directions = {
  KeyW: 'w',
  KeyA: 'a',
  KeyS: 's',
  KeyD: 'd',
  ArrowLeft: 'a',
  ArrowRight: 'd',
  ArrowUp: 'w',
  ArrowDown: 's',
}
window.addEventListener('keydown', (e) => {
  if ($('#modal').open || filmDialog.open || transition || e.metaKey || e.altKey || e.ctrlKey) return
  if (directions[e.code]) {
    e.preventDefault()
    keys.add(e.code)
  } else if (!e.repeat) {
    switch (e.code) {
      case 'KeyV':
        if (!filmTools.hidden) ui.toggleFilm()
        break
      case 'KeyG':
        ui.guide()
        break
      case 'KeyE':
        if (!player.room) go(1)
        else if (nearest >= 0) ui.detail(nearest)
        else if (player.z > 0) go(0)
        else ui.guide()
        break
      case 'KeyF':
        action('flower')
        break
      case 'KeyR':
        if (!$('#react').hidden) $('#react').click()
        break
      case 'Space':
        if (e.target.tagName !== 'BUTTON') {
          e.preventDefault()
          resetView()
        }
        break
    }
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', stop)
document.addEventListener('visibilitychange', stop)

const joystick = $('.joystick')
function updateStick(e) {
  if (joyID !== e.pointerId) return
  const rect = joystick.getBoundingClientRect()
  const x = e.clientX - rect.left - rect.width / 2,
    y = e.clientY - rect.top - rect.height / 2
  const d = Math.max(hypot(x, y), 30)
  stick.x = x / d
  stick.y = y / d
  $('.joystick span').style.transform = 'translate(' + stick.x * 24 + 'px,' + stick.y * 24 + 'px)'
}
joystick.onpointerdown = (e) => {
  joyID = e.pointerId
  joystick.setPointerCapture(joyID)
  updateStick(e)
}
joystick.onpointermove = updateStick
joystick.onlostpointercapture = () => {
  joyID = null
  stick.x = stick.y = 0
  $('.joystick span').style.transform = ''
}
const ray = new T.Raycaster()
const monumentBounds = new T.Box3(
  new T.Vector3(plaza.statueX - 1.45, 0, plaza.statueZ - 0.85),
  new T.Vector3(plaza.statueX + 1.45, 7.1, plaza.statueZ + 0.85),
)
function hit(e) {
  ray.setFromCamera(new T.Vector2((e.clientX / width) * 2 - 1, 1 - (e.clientY / height) * 2), camera)
  if (!player.room) return ray.ray.intersectsBox(monumentBounds) ? -2 : -1
  const [clicked] = ray.intersectObjects(inside.displays, false)
  return clicked ? inside.displays.indexOf(clicked.object) : -1
}
canvas.onpointerdown = (e) => {
  if (drag || transition) return
  canvas.setPointerCapture(e.pointerId)
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId, rot: viewAngle, pitch, moved: false }
}
canvas.onpointermove = (e) => {
  if (!drag) {
    canvas.style.cursor = hit(e) !== -1 ? 'pointer' : 'grab'
    return
  }
  if (e.pointerId !== drag.id) return
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y
  if (abs(dx) + abs(dy) > 4) drag.moved = true
  if (drag.moved) {
    viewAngle = wrap(drag.rot - (dx * 3.8) / Math.min(1150, width))
    pitch = clamp(drag.pitch + (dy * 2.1) / height, -0.51, 0.77)
  }
}
canvas.onpointerup = (e) => {
  if (drag?.id !== e.pointerId) return
  if (!drag.moved) {
    const i = hit(e)
    if (i === -2) ui.sculpture()
    else if (i === stops.length) {
      if (filmTools.hidden) ui.expandFilm()
      else ui.toggleFilm()
    } else if (i >= 0) ui.detail(i)
  }
  drag = null
}
canvas.onlostpointercapture = (e) => {
  if (drag?.id === e.pointerId) drag = null
}
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    zoom = clamp(zoom + e.deltaY * 0.0007, 0.71, 1.32)
  },
  { passive: false },
)
function walk(dt) {
  const held = (dir) => Number([...keys].some((code) => directions[code] === dir))
  const side = held('d') - held('a') + stick.x
  const forward = held('w') - held('s') - stick.y
  const mag = hypot(side, forward)
  player.speed = 0
  if (mag > 0.04 && !transition && !$('#modal').open) {
    atStart = false
    const speed = (2.35 * dt) / Math.max(1, mag)
    const dx = (cos(viewAngle) * side - sin(viewAngle) * forward) * speed
    const dz = (-sin(viewAngle) * side - cos(viewAngle) * forward) * speed
    const x = player.x,
      z = player.z
    const entering = move(player, dx, dz)
    player.yaw = blendAngle(player.yaw, atan2(-dx, -dz), dt)
    player.speed = clamp(hypot(player.x - x, player.z - z) / (2.35 * dt), 0, 1)
    if (entering !== undefined) go(entering)
    bow = 0
  }
  local.group.position.set(player.x, 0, player.z)
  local.group.rotation.order = 'YXZ'
  local.group.rotation.y = player.yaw
  bow = Math.max(0, bow - dt)
  local.update(dt, player.speed, sin((bow / 1.4) * Math.PI))
}
function othersStep(dt) {
  for (const [id, v] of others) {
    const p = v.target
    v.group.visible = p.room === player.room
    if (!v.group.visible) continue
    const spot = v.group.position
    // Separate visitors sharing the exact spawn position in this view.
    const near = clamp((1.3 - hypot(player.x - p.x, player.z - p.z)) / 0.7, 0, 1)
    const offset = (id % 2 === 0 ? 1 : -1) * near * (1.3 + (id % 3) * 0.28)
    spot.x = damp(spot.x, p.x + offset, 13, dt)
    spot.z = damp(spot.z, p.z - near * 0.65, 13, dt)
    v.group.rotation.y = blendAngle(v.group.rotation.y, p.yaw, dt)
    v.bow = Math.max(0, (v.bow || 0) - dt)
    v.update(dt, p.speed, sin((v.bow / 1.4) * Math.PI))
  }
}
function follow(dt) {
  const x = sin(viewAngle),
    z = cos(viewAngle)
  const normal = player.room ? 4.82 : 5.06
  const requested = normal * zoom
  const safe = clearance(player, x, z, requested)
  dist = Math.min(safe, damp(dist, safe, 10, dt))
  // Lift and tilt down as the view backs against a wall, keeping the visitor in frame.
  const near = 1 - T.MathUtils.smoothstep(dist, 0.28, 3.55)
  const camY = T.MathUtils.lerp(2.065 + pitch * 2.66 + (1 - zoom) * -0.58, 3.52, near)
  const tilt = T.MathUtils.lerp(pitch, atan2(camY - 0.98, dist + 0.6), near)
  camera.position.set(player.x + x * dist, camY, player.z + z * dist)
  camera.rotation.set(-tilt, viewAngle, 0, 'YXZ')
  camera.updateMatrixWorld()
}
function markers() {
  const marker = $('#inspect')
  if (!player.room) {
    if (doorDistance(player.x, player.z) > 0)
      project($('#enter'), plaza.doorX, 1.05, plaza.doorZ + 0.64, aspect < 0.75 ? 52 : 65)
    else $('#enter').hidden = true
  } else {
    let best = 15
    nearest = -1
    updateAisle()
    stops.forEach(({ x, z, angle }, i) => {
      const dx = x - player.x,
        dz = z - player.z
      if (dx * sin(angle) + dz * cos(angle) > -0.1) return
      scratch.set(x, 2, z).project(camera)
      if (scratch.z > 1 || scratch.z < 0 || abs(scratch.x) > 0.94) return
      const score = hypot(dx, dz) + abs(scratch.x) * 2.2
      if (score < best) {
        best = score
        nearest = i
      }
    })
    const atWall = nearest === boards.length
    marker.classList.toggle('atWall', atWall)
    if (!atWall) {
      if (film.currentTime || !film.paused) ui.stopFilm()
      filmTools.hidden = true
    }
    if (nearest >= 0) {
      const b = stops[nearest]
      const caption = atWall
        ? '查阅人数依据'
        : aspect < 0.88
          ? '查看史料'
          : '查看史料 · ' + b.exhibit.id + '　E'
      if ($('#read').textContent !== caption) $('#read').textContent = caption
      if (atWall) {
        const { inscription, frame } = inside.end
        const y = compactWall ? 0.72 : 1.03
        project(marker, compactWall ? -2.18 : inscription.position.x, y, b.z, 55)
        project(filmTools, compactWall ? 2.18 : frame.position.x, y, b.z, width < 560 ? 65 : 89)
      } else if (aspect < 0.88) project(marker, b.x, 5.42, b.z, 49)
      else {
        // Place the prompt below the caption, clear of the photograph.
        if (project(marker, b.x, 0.08, b.z + 0.3, 79)) {
          const floorY = parseFloat(marker.style.top)
          marker.style.top = Math.round(Math.min(floorY + 85, height - 99)) + 'px'
          if (floorY > height - 145) marker.hidden = true
        }
      }
    } else marker.hidden = true
  }
  for (const { el, user } of bubbles) {
    const { x, z } = user.group.position
    if (!user.group.visible) el.hidden = true
    else project(el, x, 1.95, z)
  }
}
$('#inspect').onclick = () => {
  if (nearest >= 0) ui.detail(nearest)
}

let last = 0,
  slowFrames = 0,
  activeUntil = 0,
  refreshAt = 0
let previousPose = ''
let slowDevice = false
T.DefaultLoadingManager.onLoad = () => {
  refreshAt = 0
}
function adapt(t, elapsed) {
  // Reduce the drawing buffer only during interaction on slow graphics devices.
  if (elapsed > 0.065) slowFrames = Math.min(slowFrames + 1, 12)
  else if (elapsed < 0.034) slowFrames = Math.max(0, slowFrames - 0.25)
  if (drag || keys.size || joyID != null) activeUntil = t + 450
  if (slowFrames > 3) slowDevice = true
  const target = slowDevice && activeUntil > t ? Math.min(0.86, pixelRatio * 0.69) : pixelRatio
  if (renderer.getPixelRatio() !== target) {
    renderer.setPixelRatio(target)
    refreshAt = 0
  }
}
renderer.setAnimationLoop((t) => {
  const dt = clamp((t - last) * 0.001, 0.001, 0.25)
  last = t
  if (document.hidden || $('#modal').open || filmDialog.open) return
  adapt(t, dt)
  time += dt
  walk(dt)
  othersStep(dt)
  if (!player.room && !reduced) outside.update(time)
  follow(dt)
  markers()
  if (player.room) inside.end.update()
  const current = [
    player.room,
    player.x,
    player.z,
    viewAngle,
    pitch,
    dist.toFixed(3),
    width,
    height,
    others.size,
    flowers,
    film.currentTime,
    film.ended,
    film.readyState,
  ].join()
  if (
    current !== previousPose ||
    bow > 0 ||
    [...others.values()].some((v) => v.target.speed > 0 || v.bow > 0)
  ) {
    refreshAt = 0
    previousPose = current
  }
  if (t < refreshAt) return
  renderer.render(scene, camera)
  // On limited devices keep the still scene sharp and avoid queuing idle frames.
  if ((slowDevice || reduced) && activeUntil < t && !bow) refreshAt = t + 1400
})

// Direct links open a composed view. Ordinary visits still begin in the plaza.
function openDestination() {
  if (location.hash === '#gallery') go(1, true)
  if (location.hash === '#memorial') go(1, true, rowViews.length - 1)
}
window.addEventListener('hashchange', openDestination)
openDestination()
