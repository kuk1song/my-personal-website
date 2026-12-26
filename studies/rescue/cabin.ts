import * as THREE from 'three'
import { hatch, slope } from './cabin/shell'
import { brushedAlloy, halo, markings, portGlass, randomStream } from './cabin/surfaces'

function sparkShower() {
  const count = 42
  const mesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(5, 1.1, 0.08),
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
    count,
  )
  const random = randomStream(938)
  const seeds = Array.from({ length: count }, () => ({
    delay: random() ** 2 * 0.19,
    x: 0.14 + random() * 0.62,
    y: -0.75 + random() * 1.15,
    z: 0.02 + random() * 0.31,
    life: 0.12 + random() * 0.42,
    size: 0.0004 + random() * 0.0013,
  }))
  const spark = new THREE.Object3D()
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  function animate(seconds: number, aspect: number) {
    mesh.visible = seconds >= 0 && seconds < 0.74
    if (!mesh.visible) return
    let n = 0
    for (const seed of seeds) {
      const dt = seconds - seed.delay
      if (dt <= 0 || dt > seed.life) continue
      const fade = 1 - dt / seed.life
      spark.position.set(seed.x * dt * Math.min(aspect, 1.25), seed.y * dt, seed.z * dt)
      spark.rotation.z = Math.atan2(seed.y, seed.x * Math.min(aspect, 1.25))
      spark.scale.set(0.001 + seed.size * 16 * fade, seed.size * fade, 1)
      spark.updateMatrix()
      mesh.setMatrixAt(n++, spark.matrix)
    }
    mesh.count = n
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, animate }
}

export function createCabin() {
  const root = new THREE.Group()
  root.name = 'Rescue capsule'
  const metal = brushedAlloy()
  const falloff = halo()
  const additive = {
    map: falloff,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }
  const surfaces = {
    structure: new THREE.MeshStandardMaterial({
      map: metal,
      roughness: 0.53,
      metalness: 0.51,
      vertexColors: true,
      bumpMap: metal,
      bumpScale: 0.00018,
    }),
    printing: new THREE.MeshBasicMaterial({
      map: markings(),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      opacity: 0.81,
    }),
    strip: new THREE.MeshBasicMaterial(),
    warning: new THREE.MeshBasicMaterial(),
    glow: new THREE.MeshBasicMaterial(additive),
    beacon: new THREE.MeshBasicMaterial(additive),
  }
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: portGlass(), transparent: true, depthWrite: false }),
  )
  const glassEdge = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 0.0028),
    new THREE.MeshBasicMaterial({ color: 0xc3eeff, opacity: 0.67, transparent: true, depthWrite: false }),
  )
  glassEdge.position.set(0, -0.5, 0.0001)
  glass.add(glassEdge)
  const sparks = sparkShower()
  const flash = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ ...additive, color: new THREE.Color(1.7, 0.45, 0.12) }),
  )
  const doors = [new THREE.Group(), new THREE.Group()]
  const shell = new THREE.Group()
  shell.add(...doors)
  root.add(shell, glass, sparks.mesh, flash)

  let shape = 0
  function reframe(aspect: number) {
    // Limit rebuilds during mobile address-bar motion. Small changes use a uniform X correction.
    if (!shape || Math.abs(aspect / shape - 1) > 0.18) {
      shape = aspect
      doors.forEach((door, i) => {
        door.children.forEach((item) => (item as THREE.Mesh).geometry.dispose())
        door.clear()
        const parts = hatch(shape, i === 0)
        door.scale.x = i === 0 ? -1 : 1
        for (const key of Object.keys(parts) as (keyof typeof parts)[]) {
          door.add(new THREE.Mesh(parts[key], surfaces[key]))
        }
      })
    }
    shell.scale.x = aspect / shape
    glass.scale.set(1.68 * slope * 0.86 * aspect, 1.6 * slope * 0.86, 1)
  }

  function update(t: number, clock: number, aspect: number, variant: number) {
    reframe(aspect)
    const impact = t - 0.35
    const shock = impact < 0 ? 0 : Math.exp(-7 * impact)
    const flicker = 0.45 + Math.sin(clock * 2.4 + variant) * 0.3 + Math.sin(clock * 4.8) * 0.16
    const blast = shock * (0.75 + Math.cos(impact * 49) * 0.25)
    const intensity = 0.36 + flicker * 0.37 + blast * 5
    surfaces.warning.color.setRGB(1.9, 0.12, 0.008).multiplyScalar(intensity)
    surfaces.beacon.color.setRGB(1.3, 0.043, 0.002).multiplyScalar(intensity)
    const power = 1 - 0.65 * shock * (0.5 + 0.5 * Math.sin(impact * 90))
    surfaces.strip.color.setRGB(1.85, 0.86, 0.25).multiplyScalar(power)
    surfaces.glow.color.setRGB(0.63, 0.21, 0.031).multiplyScalar(power)
    const sourceX = -0.655 * slope * (0.798 * aspect + Math.min(aspect, 1.4) * 0.115)
    const sourceY = 0.655 * slope * (0.825 - Math.min(0.167, aspect * 0.24))
    sparks.mesh.position.set(sourceX, sourceY, -0.655)
    sparks.animate(impact, aspect)
    flash.visible = blast > 0.01
    flash.position.copy(sparks.mesh.position).multiplyScalar(0.97)
    flash.scale.setScalar(0.12 + 0.18 * shock)
    flash.material.opacity = Math.min(1, blast * 2.4)

    // Unlock the pressure seal, lift the inner glazing, then slide the shutters apart.
    // These are analytic poses so dragging the playhead backwards also re-seals the cabin.
    const unlock = THREE.MathUtils.smoothstep(t, 3.2, 3.53)
    const lift = THREE.MathUtils.smootherstep(t, 3.2, 3.89)
    const travel = THREE.MathUtils.smootherstep(t, 3.53, 5.2)
    const stroke = travel * 0.56 * shape
    doors[0].position.x = -stroke
    doors[1].position.x = stroke
    shell.position.z = unlock * 0.018
    glass.visible = lift < 0.99
    glassEdge.visible = lift > 0
    glass.position.set(0, 0.86 * lift, -0.86)
  }
  return { root, update }
}
