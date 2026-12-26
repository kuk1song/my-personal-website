import * as T from 'three'
import fragmentShader from './atmosphere.frag?raw'
import earth from '../assets/earth.webp?url'
import smallEarth from '../flight/maps/earth-small.webp?url'
import night from '../assets/night.webp?url'
import smallNight from '../flight/maps/night-small.webp?url'
import milky from '../flight/maps/way.webp?url'
import smallMilky from '../flight/maps/way-small.webp?url'
import cloud from '../flight/maps/cloud.webp?url'
import belts from '../flight/maps/bands.webp?url'
import storms from '../flight/maps/storms-small.webp?url'

export const ramp = (t: number, a: number, b: number) => T.MathUtils.smoothstep(t, a, b)
export const bump = (t: number, center: number, width: number) => Math.exp(-(((t - center) / width) ** 2))

function lattice() {
  const pixels = new Uint8Array(256 * 256 * 2)
  let seed = 547
  for (let i = 0; i < 65536; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    pixels[i * 2] = seed >>> 24
  }
  for (let i = 0; i < 65536; i++) {
    const j = ((i + 37) & 255) + ((((i >> 8) + 17) & 255) << 8)
    pixels[i * 2 + 1] = pixels[j * 2]
  }
  const image = new T.DataTexture(pixels, 256, 256, T.RGFormat)
  image.magFilter = image.minFilter = T.LinearFilter
  image.wrapS = image.wrapT = T.RepeatWrapping
  image.needsUpdate = true
  return image
}

export function sky(small: boolean) {
  const loader = new T.TextureLoader()
  const pending: Promise<void>[] = []
  const map = (url: string) => {
    const tex = new T.Texture()
    pending.push(
      loader.loadAsync(url).then((source) => {
        tex.image = source.image
        tex.needsUpdate = true
      }),
    )
    tex.flipY = false
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    return { value: tex }
  }
  const uniforms = {
    milky: map(small ? smallMilky : milky),
    weather: map(cloud),
    surface: map(small ? smallEarth : earth),
    lights: map(small ? smallNight : night),
    storm: map(storms),
    belts: map(belts),
    volume: { value: lattice() },
    time: { value: 0 },
    clock: { value: 0 },
    night: { value: 0 },
    turn: { value: 0 },
    localView: { value: new T.Matrix3() },
    haze: { value: 0 },
    altitude: { value: 1 },
    field: { value: 0 },
    px: { value: 0.001 },
    terra: { value: new T.Vector3() },
    giant: { value: new T.Vector3() },
    sun: { value: new T.Vector3() },
    pole: { value: new T.Vector3() },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    fragmentShader,
    defines: { STEPS: small ? 15 : 23 },
    depthWrite: false,
    depthTest: false,
    vertexShader: `
    varying vec3 ray;
    void main(){
      ray=transpose(mat3(viewMatrix))*vec3(position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.);
      gl_Position=vec4(position.xy,1.,1.);
    }`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  mesh.frustumCulled = false
  mesh.renderOrder = -9999
  const axis = new T.Vector3(0, 1, 0)
  function update(
    t: number,
    clock: number,
    course: number,
    camera: T.PerspectiveCamera,
    orbit: number,
    height: number,
  ) {
    const u = uniforms
    u.time.value = t
    u.clock.value = clock
    u.night.value = course
    u.turn.value = orbit
    u.px.value = 1 / height
    u.localView.value.setFromMatrix4(camera.matrixWorldInverse)
    const escape = ramp(t, 4.7, 10)
    const sign = course ? -1 : 1
    const a = 1.007 + 0.15 * course + 0.33 * escape
    const b = 0.255 * (course ? -1 : 1) - 0.37 * escape
    u.terra.value
      .set(Math.sin(a) * Math.sin(b), -Math.sin(a) * Math.cos(b), -Math.cos(a))
      .multiplyScalar(1.307 + 0.05 * escape)
    u.sun.value.set(-0.105 + 0.06 * course, 0.093 - 0.128 * escape, -1).normalize()
    // The camera path in the outer system is an inward spiral measured in planet radii.
    const arrival = ramp(t, 9.5, 23)
    const down = ramp(t, 21.5, 29.3)
    const theta = sign * (0.21 + 0.28 * arrival - 0.66 * down) + orbit
    const latitude = 0.19 * (1 - arrival) - 0.12 * arrival - 0.78 * down
    u.giant.value
      .set(Math.sin(theta) * Math.cos(latitude), Math.sin(latitude), Math.cos(theta) * Math.cos(latitude))
      .multiplyScalar(1.029 + 7.5 * (1 - arrival) ** 2 + 0.84 * (1 - down))
    u.pole.value
      .set(0.31 * sign, 0.95, course ? -0.38 : -0.25)
      .normalize()
      .applyAxisAngle(axis, 0.07 * Math.sin(0.06 * clock))
    u.haze.value = ramp(t, 26.8, 29.75)
    u.altitude.value = 3.25 - 3.63 * ramp(t, 27.1, 29.74) + 2.19 * ramp(t, 30.1, 33.2)
    u.field.value = 8 - ramp(t, 27, 34) * 9.3 - 0.08 * clock
  }
  return { mesh, update, ready: Promise.all(pending) }
}

// Low frequency skylight for PBR, kept separate from the sharp reflected visor.
export function studio(renderer: T.WebGLRenderer) {
  const w = 256,
    h = 128
  const d = new Uint16Array(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const ny = Math.sin((y / h - 0.5) * Math.PI)
      const ridge = Math.exp(-((ny + 0.32) ** 2) / 0.085)
      const k = Math.pow(Math.max(0, ny), 3) * 0.65 + Math.max(0, 0.27 - ny) * 0.16
      const warm = bump(x / w, 0.094, 0.1) * bump(ny, 0.26, 0.4) * 2.1
      const lamp = bump(x / w, 0.72, 0.066) * bump(ny, 0.4, 0.32) * 1.6
      const i = (y * w + x) * 4
      for (const [j, v] of [
        0.34 * k + 0.08 * ridge + warm + 0.62 * lamp,
        0.59 * k + 0.34 * ridge + 0.62 * warm + 0.71 * lamp,
        k + 0.8 * ridge + 0.3 * warm + lamp,
        1,
      ].entries())
        d[i + j] = T.DataUtils.toHalfFloat(v)
    }
  const source = new T.DataTexture(d, w, h, T.RGBAFormat, T.HalfFloatType)
  source.mapping = T.EquirectangularReflectionMapping
  source.minFilter = source.magFilter = T.LinearFilter
  source.needsUpdate = true
  const pmrem = new T.PMREMGenerator(renderer)
  const env = pmrem.fromEquirectangular(source)
  pmrem.dispose()
  source.dispose()
  return env
}
