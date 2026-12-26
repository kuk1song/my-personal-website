import * as T from 'three'
import { sky, studio, bump, ramp } from './sky'
import { createGuide } from './guide'
import { createCabin } from './cabin'
import { createShip } from './ship'
import { createRocks } from './rocks'
import { createHarbor } from './harbor'
import { trail } from './trail'

function release(scene: T.Scene) {
  const owned = new Set<T.Material | T.Texture | T.BufferGeometry>()
  function collect(texture: unknown) {
    if (texture instanceof T.Texture) owned.add(texture)
  }
  scene.traverse((obj) => {
    if (obj instanceof T.InstancedMesh) obj.dispose()
    if (!(obj instanceof T.Mesh || obj instanceof T.Sprite)) return
    owned.add(obj.geometry)
    for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) {
      owned.add(mat)
      Object.values(mat).forEach(collect)
      if (mat instanceof T.ShaderMaterial)
        Object.values(mat.uniforms).forEach((uniform) => collect(uniform.value))
    }
  })
  owned.forEach((x) => x.dispose())
}

const Y = new T.Vector3(0, 1, 0)
const PI = Math.PI
const impact = (t: number, at: number, damping: number) =>
  t < at ? 0 : Math.exp(-(t - at) * damping) * Math.sin((t - at) * 47)
export function createScene(canvas: HTMLCanvasElement) {
  const compact = canvas.clientWidth < 850 || matchMedia('(pointer:coarse)').matches
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: !compact && devicePixelRatio < 1.6,
    stencil: false,
    powerPreference: 'high-performance',
  })
  // Some machines expose WebGL2 only via a CPU rasterizer. Do not spend a
  // full display's worth of pixels on every pointer event there.
  const gl = renderer.getContext()
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const software =
    !!info &&
    /swiftshader|llvmpipe|softpipe|software rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  const small = compact || software
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1
  const scene = new T.Scene()
  const env = studio(renderer)
  scene.environment = env.texture
  scene.environmentIntensity = 0.68
  const camera = new T.PerspectiveCamera(56, 1, 0.035, 550)
  const sun = new T.DirectionalLight(0xffe6bc, 3.8)
  const fill = new T.DirectionalLight(0xc0e2ff, 0.76)
  const bounce = new T.HemisphereLight(0xcde6ff, 0x596884, 0.64)
  const skybox = sky(small)
  const guide = createGuide(),
    cabin = createCabin(),
    ship = createShip()
  const asteroids = createRocks(),
    port = createHarbor(),
    ice = trail(small ? 195 : 361)
  const rubbleRig = new T.Group()
  rubbleRig.add(asteroids.root, ice.root)
  scene.add(camera, sun, fill, bounce, skybox.mesh, cabin.root, guide.root, ship.root, rubbleRig, port.root)
  // A short, close-range shadow frustum resolves the seams and the moving fingers.
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.type = T.PCFShadowMap
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(software ? 256 : small ? 512 : 1024)
  Object.assign(sun.shadow.camera, { left: -0.93, right: 0.93, top: 0.93, bottom: -0.93, near: 0.12, far: 7 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.0011
  sun.shadow.bias = -0.00015
  sun.shadow.radius = 1.6
  scene.add(sun.target)
  guide.root.traverse((object) => {
    if (object instanceof T.Mesh) object.castShadow = object.receiveShadow = true
  })
  const cube = new T.WebGLCubeRenderTarget(software ? 64 : small ? 128 : 256, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    generateMipmaps: true,
    minFilter: T.LinearMipMapLinearFilter,
  })
  const reflector = new T.CubeCamera(0.025, 450, cube)
  guide.setReflection(cube.texture)
  let aspect = 1,
    cached = -1,
    lastReflection = -1,
    resolution = 1
  const turn = new T.Quaternion(),
    tilt = new T.Quaternion(),
    aim = new T.Vector3()
  function resize(quality = resolution) {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight)
    resolution = quality
    const pixels = (software ? 154000 : small ? 745000 : 1820000) * quality
    const dpr = Math.min(devicePixelRatio, small ? 1.7 : 1.55, Math.sqrt(pixels / (w * h)))
    aspect = w / h
    camera.aspect = aspect
    const width = Math.round(w * dpr),
      height = Math.round(h * dpr)
    if (canvas.width === width && canvas.height === height) return
    renderer.setSize(width, height, false)
    cached = -1
  }
  function draw(t: number, clock: number, course: number, x: number, y: number, steer = 0) {
    const side = course ? -1 : 1,
      narrow = 1 - ramp(aspect, 0.58, 1.22)
    const hit = impact(t, 0.35, 5.75),
      tap = impact(t, 1.2, 9) + impact(t, 1.53, 9)
    const bank = ramp(t, 9.12, 12.33),
      chase = ramp(t, 11, 13.3)
    const dive = ramp(t, 23.5, 29.3),
      clear = ramp(t, 29.4, 33.8)
    const b1 = bump(t, 14.58, 0.85),
      b2 = bump(t, 17.42, 0.58),
      b3 = bump(t, 20.44, 0.75)
    const orbit = side * ((course ? 4.8 : 3.58) * ramp(t, 16.3, 28.9) + steer)
    const reach = ramp(t, 4.36, 5.95)
    const swing = side * (8.41 + narrow * 1.35) * (1 - bank)
    const bow =
      t < 8.5 ? (t - 8.5) * (22 + Math.max(0, 7.1 - t) * 5) : 23.8 * (1 - Math.exp(-(t - 8.5) * 0.945))
    const yaw = -side * Math.atan2(Math.abs(swing), -bow) * reach + side * 0.27 * bump(t, 8.52, 0.34) + orbit
    const pitch =
      -Math.atan2(3.2, Math.hypot(swing, bow)) * reach * (1 - bank) -
      0.105 * bump(t, 5.67, 1.16) +
      0.07 * bump(t, 7.36, 0.63) +
      0.079 * (b3 - b1) +
      0.055 * Math.sin((t - 11) * 0.9) * chase * (1 - dive) -
      0.32 * (dive - clear)
    const roll =
      side *
      (0.21 * bump(t, 6.65, 1.22) -
        0.6 * bump(t, 8.51, 0.79) +
        0.18 * bump(t, 10.06, 1.04) +
        (-0.39 * b1 + 0.49 * b2 + 0.34 * b3) * (1 - 0.3 * narrow) -
        0.41 * bump(t, 24.5, 2.4) +
        0.48 * bump(t, 27.28, 1.39) -
        0.09 * bump(t, 30.7, 1.5))
    const drift = 0.0032 * Math.sin(0.53 * clock)
    const movement = 0.2 + 0.8 * reach
    camera.fov =
      56 +
      8 * bump(t, 6.7, 0.96) +
      7 * bump(t, 8.54, 0.61) +
      4 * (b1 + b2 + b3) +
      10 * bump(t, 28.65, 1.75) -
      5 * clear
    camera.updateProjectionMatrix()
    camera.position.set(
      x * 0.023 + 0.009 * hit,
      y * 0.012 + hit * 0.027 + tap * 0.004,
      hit * 0.015 + tap * 0.006,
    )
    camera.rotation.set(
      pitch + drift + hit * 0.024 + y * movement * 0.064,
      yaw + drift - x * movement * 0.074,
      roll + hit * 0.049 - x * 0.016,
      'YXZ',
    )
    camera.updateMatrixWorld()
    turn.setFromAxisAngle(Y, orbit)
    skybox.update(t, clock, course, camera, orbit, canvas.height)
    const skylight = ramp(t, 3.33, 5.3)
    const visor = 1 - skylight
    scene.environmentIntensity = 0.164 + 0.516 * skylight
    bounce.intensity = 0.073 + 0.567 * skylight
    sun.target.position.set(0.13, -0.31, -1.25).multiplyScalar(visor)
    sun.position.set(-0.84, 0.58, -0.54).multiplyScalar(2.6).applyQuaternion(turn).add(sun.target.position)
    sun.position.z += visor * 0.78
    sun.color.setHex(course ? 0xc0ecff : 0xffe1b5)
    sun.intensity = 3.82 + 1.35 * visor + hit * 0.35 + clear * 0.58
    fill.position.set(0.66, 0.36, 1).applyQuaternion(turn)
    fill.intensity = 0.068 + 0.612 * skylight + 0.45 * clear - 0.31 * bump(t, 28.7, 0.9)
    fill.color.setHex(course ? 0x9bcbff : 0xcee4ff)
    if (t < 1.38 && t > 0.35) {
      const glow = Math.exp(-(t - 0.35) * 6)
      fill.color.lerp(new T.Color(0xff4711), glow)
      fill.intensity += glow * 4
    }
    scene.environmentRotation.y = orbit
    cabin.root.visible = t < 5.24
    guide.root.visible = t < 6.65
    if (cabin.root.visible) cabin.update(t, clock, aspect, course)
    if (guide.root.visible) {
      guide.update(t, clock, aspect, course)
      // Thrusters clear the capsule and leave the field above the camera.
      const depart = Math.max(0, t - 4.1)
      guide.root.position.y += depart * depart * 2.7
      guide.root.position.x += depart ** 2 * 0.79
    }

    const visible = t > 4.1 && t < 31.6
    ship.root.visible = visible
    if (visible) {
      const u = t - 11
      const follow = side * (0.091 * Math.sin(u * 1.1) + 0.14 * b1 - 0.14 * b3 + 0.08 * bump(t, 19, 0.76))
      const distance =
        (23.8 + 9 * Math.sin(u * 0.56) * ramp(t, 11, 14) + narrow * (8 + 5 * b3)) * (0.97 + 0.08 * b2) +
        dive * 19
      const bearing =
        (side * 0.225 * (1 - ramp(t, 11.4, 13.6)) + follow) * (0.11 + 0.68 * Math.min(aspect, 1.4))
      const up = -0.082 + 0.078 * Math.sin(u * 0.82) + b1 * 0.155 - b3 * 0.105
      const followY =
        distance * up * (1 - 0.41 * narrow) - dive * dive * 14 + Math.max(0, t - 28.68) ** 2 * 15
      // The intercept is a straight, head-on pass. The camera pivots with the
      // same relative bearing before the chase rig settles behind the engines.
      ship.root.position
        .set(
          swing * (1 - chase) - bearing * distance * chase,
          -3.22 * (1 - chase) + followY * chase,
          bow * (1 - chase) + distance * chase,
        )
        .applyQuaternion(turn)
      const vanish = 1 - ramp(t, 30.37, 31.59)
      ship.root.scale.setScalar(Math.max(0.005, vanish * ramp(t, 4.1, 5.3)))
      ship.root.rotation.set(
        0.105 * Math.sin(u * 1.31) - 0.2 * dive + clear * 0.46,
        PI + orbit - side * 0.06 * (1 - chase) - chase * 0.18 * Math.cos(u * 1.35),
        side *
          (0.13 +
            0.28 * bump(t, 8.63, 0.65) +
            chase * (0.28 * Math.sin(u * 1.46) + 0.64 * b1 - 0.87 * b2 - 0.33 * b3 + 0.42 * dive)),
        'YXZ',
      )
      ship.update(clock, 0.56 + 0.39 * bump(t, 9.28, 1.38) + 0.19 * chase + 0.17 * dive)
    }
    rubbleRig.quaternion.copy(camera.quaternion)
    rubbleRig.rotateZ(-0.71 * roll)
    rubbleRig.position.copy(camera.position)
    asteroids.root.visible = t > 11.1 && t < 24.1
    if (asteroids.root.visible) asteroids.update(t, clock, aspect, course)
    ice.update(t, course)

    port.root.visible = t >= 29.75
    if (port.root.visible) {
      const emerge = ramp(t, 29.78, 34.65)
      const shortPortrait = 1 - ramp(canvas.clientHeight, 560, 780)
      const dist = 89 - 56 * emerge + narrow * (16 + 36 * shortPortrait)
      aim.set(
        0.213 * dist * aspect * (1 - narrow),
        ((0.2 + 0.07 * shortPortrait) * narrow - 0.012) * dist - 17 * (1 - emerge),
        -dist,
      )
      tilt.setFromAxisAngle(Y, orbit - side * PI)
      port.root.position.copy(aim).applyQuaternion(tilt)
      port.root.rotation.set(0.48, -1.16 + orbit - side * PI + 0.17 * emerge, 0.23 - 0.68 * emerge, 'YXZ')
      port.root.scale.setScalar(Math.max(0.001, emerge))
      port.update(t, clock)
    }
    if (
      guide.root.visible &&
      (course !== cached || Math.abs(lastReflection - t) > (software ? 1.4 : small ? 0.5 : 0.23))
    ) {
      reflector.position.copy(guide.root.position)
      guide.root.visible = false
      reflector.update(renderer, scene)
      guide.root.visible = true
      lastReflection = t
      cached = course
    }
    renderer.shadowMap.needsUpdate = t < 5.3
    renderer.render(scene, camera)
  }
  resize()
  const ready = skybox.ready.then(() => {
    cached = -1
  })
  const raycaster = new T.Raycaster()
  const pointer = new T.Vector2()
  function pick(x: number, y: number) {
    const subject = guide.root.visible
      ? guide.root
      : ship.root.visible
        ? ship.root
        : port.root.visible
          ? port.root
          : null
    if (!subject) return
    raycaster.setFromCamera(
      pointer.set((2 * x) / canvas.clientWidth - 1, 1 - (2 * y) / canvas.clientHeight),
      camera,
    )
    if (raycaster.intersectObject(subject, true).length)
      return subject === guide.root ? 'launch' : subject === ship.root ? 'bio' : 'studio'
  }
  return {
    resize,
    software,
    draw,
    ready,
    pick,
    dispose() {
      // A lost context has already invalidated its GL objects. WebKit rejects deletes on a replacement context.
      if (renderer.getContext().isContextLost()) return
      release(scene)
      sun.shadow.dispose()
      cube.dispose()
      env.dispose()
      renderer.dispose()
    },
  }
}
