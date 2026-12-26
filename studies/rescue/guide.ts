import * as T from 'three'
import { surface } from './guide/workshop'
import { helmet } from './guide/helmet'
import { jacket, upperArm, forearm, leg } from './guide/suit'
import { glove, farGlove } from './guide/glove'

const ease = (t: number, a: number, b: number) => T.MathUtils.smoothstep(t, a, b)
const down = new T.Vector3(0, -1, 0)

export function createGuide() {
  const root = new T.Group()
  root.name = 'EVA / guide'
  const mat = surface()
  const { head, setReflection } = helmet(mat)
  head.scale.setScalar(1.075)
  const suit = jacket(mat)
  const left = [upperArm(mat, 1), forearm(mat, 1), farGlove(mat)]
  const legs = [leg(mat, -1), leg(mat, 1)]
  const upper = upperArm(mat, -1)
  const lower = forearm(mat, -1)
  const { palm, bend } = glove(mat)
  root.add(head, suit, upper, lower, palm, ...legs, left[0])
  left[0].add(left[1])
  left[1].add(left[2])
  left[0].position.set(0.289, -0.334, 0)
  left[1].position.y = -0.303
  left[2].position.y = -0.297
  upper.position.set(-0.289, -0.334, 0)
  legs[0].position.set(-0.1, -0.8, 0)
  legs[1].position.set(0.1, -0.8, 0)
  const axis = new T.Vector3(),
    pole = new T.Vector3()
  const bounds = new T.Box3()
  function poseArm() {
    // Solve the elbow on the intersection of two spheres. The pole keeps it outside the chest.
    const d = axis.subVectors(palm.position, upper.position).length()
    axis.normalize()
    pole.set(-1, -0.65, 0.24)
    pole.addScaledVector(axis, -pole.dot(axis)).normalize()
    const l = Math.min(d, 0.599)
    const projection = (l * l + 0.303 ** 2 - 0.297 ** 2) / (2 * l)
    const height = Math.sqrt(Math.max(0, 0.303 ** 2 - projection * projection))
    lower.position.copy(upper.position).addScaledVector(axis, projection).addScaledVector(pole, height)
    upper.quaternion.setFromUnitVectors(down, axis.subVectors(lower.position, upper.position).normalize())
    lower.quaternion.setFromUnitVectors(down, axis.subVectors(palm.position, lower.position).normalize())
  }

  function update(t: number, clock: number, aspect: number, variant: number) {
    const portrait = 1 - ease(aspect, 0.61, 1.36)
    const idle = Math.sin(clock * 1.26 + variant * 0.4)
    const tap = (beat: number) => ease(t, beat - 0.177, beat) * (1 - ease(t, beat, beat + 0.154))
    const contact = tap(1.2) + tap(1.53)
    const lift = ease(t, 0.18, 1.02)
    const invite = ease(t, 1.67, 2.25)
    const turn = ease(t, 3.04, 4.27)
    const pull = ease(t, 2.67, 3.67)
    const flight = Math.max(0, t - 3.23)
    const reach = 1 - pull
    const retreat = 1.65 * flight ** 2 + 1.39 * flight
    const drift = (idle * 0.008 + 0.018 * lift - 0.024 * invite) * reach
    root.position.set(
      aspect * (0.17 - 0.155 * portrait) + 0.043 * pull + retreat * 0.155 * aspect,
      0.05 + drift + retreat * 0.33 + 0.26 * turn,
      -1.24 + 0.043 * lift - 0.091 * invite - 0.21 * pull - retreat,
    )
    root.rotation.set(
      -0.87 * turn + 0.055 * reach,
      (-0.29 + 0.17 * portrait + 0.055 * idle) * reach + turn * 2.69,
      (0.245 - 0.108 * portrait - 0.13 * invite) * reach - 0.45 * turn,
      'YXZ',
    )
    head.rotation.set(
      0.018 + 0.035 * idle + 0.15 * Math.sin(Math.PI * ease(t, 2.05, 2.72)),
      -0.135 * (1 - portrait) + 0.045 * idle + 0.76 * ease(t, 2.76, 3.39) - 0.7 * turn,
      -0.095 + 0.045 * idle + 0.14 * invite,
      'YXZ',
    )
    left[0].rotation.set(0.14 + 0.08 * idle - 0.51 * turn, 0.08, 0.31 + 0.36 * turn)
    left[1].rotation.set(-0.58 + 0.22 * turn, -0.36, 0.1)
    left[2].rotation.set(0.21, 0, -0.18)
    legs[0].rotation.set(0.16 + 0.48 * turn, 0, -0.2 - 0.19 * turn)
    legs[1].rotation.set(0.03 + 0.16 * turn, 0, 0.146 + 0.12 * turn)
    const beckon = ease(t, 2.17, 2.58) * (1 - ease(t, 2.58, 2.93))
    bend(0.52 + 0.48 * lift - 0.98 * invite + 0.57 * beckon + 0.43 * pull)
    palm.rotation.set(
      0.34 + 0.36 * lift + 0.15 * contact - 0.7 * invite + 0.35 * beckon - 2.85 * pull,
      -0.18 - 2.18 * invite + 1.6 * pull,
      -0.18 + 0.16 * idle - 0.11 * lift + 0.49 * invite - 0.84 * pull,
      'YXZ',
    )
    palm.position.set(
      -0.318 + 0.029 * lift + (0.097 + 0.101 * lift + 0.033 * invite) * portrait - 0.047 * invite,
      -0.418 + (0.226 - 0.058 * portrait) * lift - 0.026 * invite,
      0.213,
    )
    palm.position.y += 0.013 * idle
    if (t < 3.04) {
      // Solve exact glass clearance from this frame's joint positions, including glove rotation.
      root.updateMatrixWorld(true)
      const clearance = 0.002 + 0.127 * (1 - lift) + 0.069 * (1 - contact) + 0.057 * invite
      const gap = -0.86 - clearance - bounds.setFromObject(palm, true).max.z
      palm.position.z += (gap * (1 - ease(t, 2.68, 3.04))) / root.matrix.elements[10]
    }
    palm.position.x += (-0.579 - palm.position.x) * pull
    palm.position.y += (-0.785 - palm.position.y) * pull
    palm.position.z += (0.148 - palm.position.z) * pull
    poseArm()
  }

  update(0, 0, 1.6, 0)
  return { root, update, setReflection }
}
