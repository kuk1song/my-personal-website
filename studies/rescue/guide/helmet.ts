import * as T from 'three'
import {
  Part,
  X,
  Y,
  Z,
  alloy,
  amber,
  brass,
  ceramic,
  grid,
  ice,
  nickel,
  orange,
  seal,
  sole,
  tau,
  type Vec,
} from './workshop'

function optics() {
  // A thin gold film on a darker face shield. Sample the live cube directly so its mip chain
  // can be updated by the capsule without running the PMREM convolution on every capture.
  return new T.ShaderMaterial({
    uniforms: { reflection: { value: null }, hasCube: { value: false } },
    vertexShader: `
      varying vec3 eye, outward;
      varying vec2 aperture;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position,1.);
        outward = normalize(normalMatrix * normal);
        eye = -mv.xyz;
        aperture = position.xy;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 eye, outward;
      varying vec2 aperture;
      uniform samplerCube reflection;
      uniform bool hasCube;
      void main() {
        vec3 V = normalize(eye);
        vec3 N = normalize(outward);
        vec3 R = (vec4(reflect(-V, N), 0.) * viewMatrix).xyz;
        float grazing = 1. - max(dot(V, N),0.);
        float fresnel = pow(grazing, 4.);
        vec3 film = mix(vec3(1.,.56,.19),vec3(.98,.77,.50),grazing);
        vec3 scene = vec3(.005);
        if (hasCube) {
          scene = textureCube(reflection, R, .32).rgb;
        }
        // Broad sky bounce and a narrow two-layer glint along the sun-facing edge.
        float dome = pow(max(R.y, 0.), 2.);
        vec3 key = normalize(vec3(-.69,.55,-.46));
        float sun = max(0.,dot(key,R));
        vec3 reflected = scene * 2.92 + dome * .052 + .002;
        reflected += vec3(1.,.93,.8) * (pow(sun,26.)*.82 + pow(sun,800.)*10.);
        vec3 glint = (.025 + .13 * dome + pow(sun,100.)*1.1) * vec3(.55,.73,1.);
        vec3 col = reflected * film + fresnel * glint;
        col += vec3(.009,.0026,.0007) * pow(1.-grazing,6.);
        col *= 1. - smoothstep(.8, 1., length(aperture * vec2(3.54,4.4))) * .4;
        gl_FragColor = vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

function front(a: number, scale = 1, rise = 0): Vec {
  const x = Math.cos(a),
    y = Math.sin(a)
  const k = scale / Math.pow(x ** 4 + y ** 4, 0.25)
  const lon = 1.17 * x * k
  const lat = (0.72 - 0.05 * y) * y * k
  return [
    (0.223 + rise) * Math.sin(lon) * Math.cos(lat),
    0.005 + (0.222 + rise) * Math.sin(lat),
    0.014 + (0.231 + rise) * Math.cos(lon) * Math.cos(lat),
  ]
}

export function helmet(material: T.Material) {
  const part = new Part()
  part.ball(ceramic, [0, 0.002, -0.023], [0.223, 0.236, 0.229], Z, 64)
  const rim = (scale: number, rise: number) =>
    Array.from({ length: 76 }, (_, i) => front((i / 76) * tau, scale, rise))
  // Nested pressure seals share their boundary with the visor.
  part.add(
    grid(96, 7, (u, v) => front(tau * u, 1.145 - v * 0.16, -0.013 + v * 0.014), true),
    seal,
  )
  part.line(sole, rim(1.13, -0.009), 0.0105, true, 1)
  part.line(nickel, rim(1.1, -0.002), 0.004, true, 1)
  part.line(seal, rim(1.055, -0.001), 0.008, true, 1)
  part.line(brass, rim(1.01, 0.001), 0.0025, true, 1)
  part.line(ceramic, rim(1.18, -0.012), 0.011, true, 1)

  // Neck bearing and lock tabs.
  for (const [y, r, thickness, f] of [
    [-0.18, 0.156, 0.015, seal],
    [-0.196, 0.162, 0.01, nickel],
    [-0.208, 0.16, 0.01, seal],
    [-0.223, 0.166, 0.01, alloy],
    [-0.234, 0.158, 0.009, brass],
  ] as const)
    part.ring(f, [0, y, -0.015], r, thickness, Y, 60)
  part.disc(sole, [0, -0.207, -0.015], 0.165, 0.047, Y, 64)
  part.box(alloy, [0, -0.193, 0.154], [0.094, 0.046, 0.022], 0.007)
  part.box(seal, [0, -0.192, 0.169], [0.067, 0.031, 0.012], 0.004)
  part.box(nickel, [0, -0.185, 0.178], [0.049, 0.008, 0.01], 0.003)
  part.box(orange, [0, -0.199, 0.178], [0.033, 0.006, 0.01], 0.002)
  part.box(ceramic, [0, 0.212, -0.035], [0.091, 0.061, 0.138], 0.022)
  part.box(sole, [0, 0.225, 0.036], [0.069, 0.027, 0.031], 0.006, [-0.23, 0, 0])
  part.box(seal, [0, 0.223, 0.053], [0.057, 0.018, 0.013], 0.003)
  for (let i = -2; i <= 2; i++)
    part.disc(i === 0 ? ice : alloy, [i * 0.011, 0.223, 0.061], 0.0038, 0.003, Z, 8)
  for (const side of [-1, 1]) {
    const s = side
    const ear = (x: number): Vec => [x * s, 0.004, -0.026]
    part.disc(seal, ear(0.212), 0.094, 0.027, X, 40)
    part.disc(ceramic, ear(0.227), 0.085, 0.022, X, 40)
    part.disc(alloy, ear(0.239), 0.059, 0.008, X, 40)
    part.ring(nickel, ear(0.244), 0.049, 0.003, X, 32)
    part.disc(seal, ear(0.244), 0.037, 0.008, X)
    part.disc(brass, ear(0.248), 0.021, 0.004, X)
    part.disc(sole, ear(0.251), 0.013, 0.006, X, 6)
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8
      part.disc(
        sole,
        [0.239 * s, 0.004 + 0.069 * Math.sin(a), -0.026 + 0.069 * Math.cos(a)],
        0.0043,
        0.003,
        X,
        6,
      )
    }
    // Removable, dual-emitter work lights and the mounting channel below each.
    const pos = (x: number, y: number, z: number): Vec => [s * x, y, z]
    part.box(seal, pos(0.184, 0.119, 0.046), [0.076, 0.075, 0.132], 0.014, [0, 0, 0.39 * s])
    part.box(ceramic, pos(0.19, 0.125, 0.043), [0.078, 0.065, 0.132], 0.013, [0, 0, 0.39 * s])
    part.box(alloy, pos(0.187, 0.125, 0.112), [0.069, 0.056, 0.026], 0.008, [0, 0, 0.39 * s])
    for (const i of [-1, 1]) {
      const x = 0.187 + i * 0.014,
        y = 0.125 + i * 0.006
      part.disc(seal, pos(x, y, 0.128), 0.0145, 0.011)
      part.ring(nickel, pos(x, y, 0.134), 0.012, 0.002, Z, 20)
      part.disc(i === -1 ? ice : alloy, pos(x, y, 0.135), 0.01, 0.003)
      part.disc(i === -1 ? ice : amber, pos(x, y, 0.137), 0.005, 0.002)
    }
    part.line(
      alloy,
      [
        pos(0.192, 0.133, 0.003),
        pos(0.165, 0.151, -0.07),
        pos(0.12, 0.123, -0.164),
        pos(0.06, 0.046, -0.245),
      ],
      0.005,
    )
    part.box(orange, pos(0.184, -0.126, 0.065), [0.024, 0.038, 0.057], 0.005, [0, 0, -s * 0.55])
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.418
      const p = front(s === 1 ? a : Math.PI - a, 1.13, 0.001)
      part.ball(nickel, p, [0.0034, 0.0034, 0.0034], Z, 8)
    }
  }
  const head = part.mesh(material, 'EV helmet / latch, bearing and lights')
  const film = optics()
  const glass = new T.Mesh(
    grid(112, 36, (u, v) => front(u * tau, 1.004 * (1 - v)), true),
    film,
  )
  glass.name = 'Gold-coated face shield'
  head.add(glass)
  return {
    head,
    setReflection(texture: T.Texture) {
      film.uniforms.reflection.value = texture
      film.uniforms.hasCube.value = true
    },
  }
}
