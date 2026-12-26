import * as THREE from 'three'

// Bloom is local to the engines. No post-processing pass or render target is needed.
function falloff() {
  const size = 96
  const pixels = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const r = Math.hypot((x + 0.5) / size - 0.5, (y + 0.5) / size - 0.5) * 2
      const a = Math.max(0, 0.64 * Math.exp(-42 * r * r) + 0.36 * Math.exp(-6 * r * r) - 0.001)
      pixels.set([255, 255, 255, Math.round(a * 255)], (x + size * y) * 4)
    }
  const t = new THREE.DataTexture(pixels, size, size)
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}

export function createExhaust(
  root: THREE.Group,
  axis: number,
  hub: number,
  hot: THREE.MeshBasicMaterial,
  blue: THREE.MeshBasicMaterial,
) {
  const map = falloff()
  function glow(color: number) {
    return new THREE.SpriteMaterial({
      map,
      color,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
  }
  function lamp(material: THREE.SpriteMaterial, x: number, y: number, z: number, w: number, h = w) {
    const light = new THREE.Sprite(material)
    light.scale.set(w, h, 1)
    light.position.set(x, y, z)
    root.add(light)
  }
  const halo = glow(0x439cfc),
    streak = glow(0x8bcfff),
    port = glow(0xff402d),
    starboard = glow(0xbbf0ff),
    headlights = glow(0xffedd7)
  const jet = new THREE.ShaderMaterial({
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { clock: { value: 0 }, power: { value: 0 } },
    vertexShader: `
      uniform float power;
      varying vec2 coord;
      varying float radial;
      void main(){
        coord=uv;
        float t=uv.y;
        vec3 p=position;
        p.xy*=1.+.04*sin(30.*t)*(1.-t);
        p.z*=.32+1.47*power;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        vec3 N=normalize(normalMatrix*vec3(normal.xy,0.));
        radial=dot(N,normalize(-mv.xyz));
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader: `
      varying vec2 coord;
      varying float radial;
      uniform float power,clock;
      void main(){
        float t=coord.y;
        float ripple=.92+.08*sin(coord.x*125.6637+sin(t*17.)+t*5.-clock*4.);
        float core=smoothstep(.03,.93,abs(radial));
        float energy=(.22+power)*pow(max(1.-t,0.),3.5)*ripple*core;
        vec3 rgb=mix(vec3(.58,.88,1.),vec3(.135,.46,.99),smoothstep(0.,.39,t));
        gl_FragColor=vec4(rgb,energy*.68);
      }
    `,
  })
  jet.forceSinglePass = true
  const geometry = new THREE.CylinderGeometry(0.13, 0.592, 2.4, 32, 14, true)
  geometry.translate(0, 1.2, 0)
  geometry.rotateX(Math.PI * 0.5)
  for (const s of [-1, 1]) {
    const x = s * axis
    const plume = new THREE.Mesh(geometry, jet)
    plume.position.set(x, hub, 5.92)
    root.add(plume)
    lamp(halo, x, hub, 6.1, 5.76)
    lamp(streak, x, hub, 6.12, 8.52, 0.144)
    lamp(s < 0 ? port : starboard, s * 4.011, 0.777, 4.995, 0.93)
    lamp(headlights, s * 0.468, 0.198, -5.465, 0.915)
  }
  return (clock: number, throttle: number) => {
    const thrust = THREE.MathUtils.clamp(throttle, 0, 1)
    const power = thrust * (0.979 + 0.012 * Math.sin(17 * clock) + 0.009 * Math.sin(37 * clock))
    hot.color.setRGB(0.86 + power * 2.7, 3 + power * 7, 7 + power * 10)
    blue.color.setRGB(0.005 + power * 0.012, 0.055 + power * 0.161, 0.196 + power * 0.82)
    jet.uniforms.clock.value = clock
    jet.uniforms.power.value = power
    streak.opacity = 0.23 + power * 0.49
    halo.opacity = 0.34 + power * 0.41
    port.opacity = starboard.opacity = 0.45 + 0.55 * Math.pow(Math.max(Math.sin(clock * 4.2), 0), 8)
  }
}
