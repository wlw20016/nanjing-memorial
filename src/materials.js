import { hall } from './common.js'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

const loader = new T.TextureLoader()
const textures = new Map()
export function texture(file, srgb = true) {
  if (textures.has(file)) return textures.get(file)
  const map = loader.load(file)
  if (srgb) map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  textures.set(file, map)
  return map
}
export function canvasMap(w, h, draw) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  const context = el.getContext('2d')
  draw(context, w, h)
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export const basic = (color, extra) => new T.MeshBasicMaterial({ color, ...extra })
export const matte = (color, extra) => new T.MeshLambertMaterial({ color, ...extra })
export function mesh(root, shape, mat, x, y, z) {
  const m = new T.Mesh(shape, mat)
  root.add(m)
  m.position.set(x, y, z)
  return m
}
const cube = new T.BoxGeometry()
export function box(root, w, h, d, mat, x, y, z) {
  const m = mesh(root, cube, mat, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function plane(root, w, h, mat, x, y, z, angle = 0) {
  const m = mesh(root, new T.PlaneGeometry(w, h), mat, x, y, z)
  m.rotation.y = angle
  return m
}
export function label(root, w, h, map, x, y, z, angle) {
  return plane(root, w, h, basic(0xffffff, { map, transparent: true, depthWrite: false }), x, y, z, angle)
}
export function stone(color, scale = 6, facade = false) {
  const map = texture(facade ? 'art/stone.webp' : 'art/cement.webp')
  // World-scale UVs on every side of the stone blocks
  const material = matte(color, { map })
  map.wrapS = map.wrapT = T.RepeatWrapping
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      vec3 q = vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz))*position;
      vMapUv = (abs(normal.z)>.5 ? q.xy : abs(normal.y)>.5 ? q.xz : q.zy)/${scale.toFixed(3)};
    `,
    )
  }
  material.customProgramCacheKey = () => String(scale)
  return material
}

let roundShadow
export function shadow(root, x, z, width, depth, opacity = 0.7, y = 0.012) {
  roundShadow ??= canvasMap(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#080603')
    g.addColorStop(0.35, '#08060395')
    g.addColorStop(0.72, '#10090828')
    g.addColorStop(1, '#10090800')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  })
  const m = plane(
    root,
    width,
    depth,
    basic(0xffffff, { map: roundShadow, transparent: true, depthWrite: false, opacity }),
    x,
    y,
    z,
  )
  m.rotation.x = -Math.PI / 2
  return m
}

export function gradient(colors, horizontal = false) {
  return canvasMap(128, 128, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, horizontal ? 128 : 0, horizontal ? 0 : 128)
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  })
}

export function ground(root) {
  const paving = texture('art/paving.webp', false)
  paving.wrapT = paving.wrapS = T.RepeatWrapping
  paving.anisotropy = 8
  const mirror = new Reflector(new T.PlaneGeometry(90, (15 - hall.rear) * 2), {
    textureWidth: 512,
    textureHeight: 288,
    multisample: 0,
    clipBias: 0.001,
  })
  mirror.material.uniforms.paving = { value: paving }
  mirror.material.uniforms.indoor = { value: 0 }
  mirror.material.vertexShader = `
    uniform mat4 textureMatrix;
    varying vec4 projection;
    varying vec3 world;
    void main() {
      projection=textureMatrix*vec4(position,1.);
      world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`
  mirror.material.fragmentShader = `
    uniform sampler2D tDiffuse;
    uniform sampler2D paving;
    uniform float indoor;
    varying vec4 projection;
    varying vec3 world;
    void main(){
      vec2 uv=(world.xz+vec2(.66,0.)) / 6.4;
      vec2 stone=texture2D(paving,uv).rg;
      float surface=stone.r*stone.r;
      vec3 ray=normalize(cameraPosition-world);
      float grazing=pow(1.-abs(ray.y),3.);
      float rough=stone.g-.51;
      vec2 st=projection.xy/projection.w;
      st+=vec2(rough*.06,rough*.14);
      vec3 reflected=texture2D(tDiffuse,st).rgb*.30;
      reflected+=texture2D(tDiffuse,st+vec2(.008,.02)).rgb*.175;
      reflected+=texture2D(tDiffuse,st-vec2(.008,.02)).rgb*.175;
      reflected+=texture2D(tDiffuse,st+vec2(.004,-.01)).rgb*.175;
      reflected+=texture2D(tDiffuse,st-vec2(.004,-.01)).rgb*.175;
      float light=smoothstep(-14.,-5.,world.z-.22*world.x);
      float patio=0.36+light*.33;
      vec3 base=vec3(.89,.943,.985)*surface*patio;
      float wall=min(${hall.halfWidth}-abs(world.x),min(${hall.front}-world.z,world.z+${(-hall.rear).toFixed(1)}));
      vec3 inside=vec3(.35,.31,.28)*surface*(.4+.6*smoothstep(.0,3.,wall));
      base=mix(base,inside,indoor);
      float wet=clamp(.14+.48*grazing+rough*.69,.025,.52);
      gl_FragColor=vec4(mix(base,reflected,wet),1.);
      #include <colorspace_fragment>
    }`
  mirror.rotation.x = -Math.PI / 2
  // A static camera needs only occasional updates for the moving figures.
  const renderReflection = mirror.onBeforeRender.bind(mirror)
  const previous = new T.Matrix4()
  let refresh = 0
  mirror.onBeforeRender = function (renderer, scene, camera) {
    const now = performance.now()
    if (previous.equals(camera.matrixWorld) && now < refresh) return
    refresh = now + 480
    previous.copy(camera.matrixWorld)
    renderReflection(renderer, scene, camera)
  }
  root.add(mirror)
  return mirror
}
