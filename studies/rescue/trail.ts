import * as T from 'three'
import { ramp } from './sky'

// Streaks span the open and close positions of a virtual shutter, not a screen overlay.
export function trail(count: number) {
  const geometry = new T.InstancedBufferGeometry()
  const seeds = new Float32Array(count * 4)
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.abs(Math.sin(i * 53.593 + 12.77) * 5241) % 1
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 0, 1, 0], 3))
  geometry.setAttribute('seed', new T.InstancedBufferAttribute(seeds, 4))
  geometry.instanceCount = count
  const u = { speed: { value: 0 }, distanceFlown: { value: 0 }, sunset: { value: 0 } }
  const mat = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `attribute vec4 seed;
    uniform float speed,distanceFlown;
    varying float alpha;
    void main(){
     float d=fract(seed.x-distanceFlown);
     vec2 radial=vec2(cos(seed.y*6.283),sin(seed.y*6.283));
     vec2 pos=radial*(.01+.31*seed.z);
     float blur=.002+speed*.014;
     pos+=vec2(radial.y,-radial.x)*(.00009+.00032*seed.w)*position.x;
     gl_Position=projectionMatrix*vec4(pos*52.,-52.*(d+blur*position.y),1.);
     alpha=(1.-position.y)*(.1+seed.w*seed.w)*speed*smoothstep(.0,.09,d)*(1.-smoothstep(.48,.98,d));
    }`,
    fragmentShader: `varying float alpha;uniform float sunset;
    void main(){gl_FragColor=vec4(mix(vec3(.64,.81,1.),vec3(1.,.75,.41),sunset),alpha);}`,
  })
  const root = new T.Mesh(geometry, mat)
  mat.forceSinglePass = true
  root.frustumCulled = false
  function update(t: number, course: number) {
    u.distanceFlown.value = t * 0.7 + 1.6 * ramp(t, 5.1, 7.3) + 1.4 * ramp(t, 14, 20)
    u.speed.value =
      (ramp(t, 4.85, 6.1) - ramp(t, 26, 29)) * (0.67 - 0.32 * (ramp(t, 9, 10) - ramp(t, 12.5, 14)))
    u.sunset.value = course ? 0 : ramp(t, 12, 22)
    root.visible = u.speed.value > 0.004
  }
  return { root, update }
}
