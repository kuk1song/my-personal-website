import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export type Vec = [number, number, number]
export type Finish = [number, number, number, number?] // albedo, roughness, metalness, normal detail
export const ivory: Finish = [0xc8c6b7, 0.82, 0, 1]
export const webbing: Finish = [0x615e52, 0.86, 0, 0.9]
export const ceramic: Finish = [0xb6b8b9, 0.37, 0.22, 0.065]
export const nickel: Finish = [0xc1bfb5, 0.28, 0.81, 0.08]
export const alloy: Finish = [0x707781, 0.41, 0.67, 0.1]
export const seal: Finish = [0x171b21, 0.71, 0.05, 0.26]
export const sole: Finish = [0x434750, 0.73, 0.1, 0.52]
export const orange: Finish = [0xe45422, 0.53, 0.16, 0.32]
export const brass: Finish = [0xc29962, 0.32, 0.78, 0.12]
export const ice: Finish = [0xd3eefc, 0.2, 0, -6]
export const amber: Finish = [0xff7025, 0.29, 0, -3]
export const tau = 2 * Math.PI
export const point = (p: Vec) => new T.Vector3(...p)
export const X: Vec = [0, Math.PI / 2, 0]
export const Y: Vec = [Math.PI / 2, 0, 0]
export const Z: Vec = [0, 0, 0]

/** Tangent-space basket weave. One small texture for the entire suit, mip-filtered at distance. */
export function surface() {
  const size = 128
  const pixels = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const p = 4 * (j * size + i)
      const warp = ((i >> 2) + (j >> 2)) % 2
      const x =
        (warp ? 0.14 : 0.45) * Math.sin((i * Math.PI) / 2 + 0.75) + 0.13 * Math.sin(j * 3.2 + 5.57 * i)
      const y =
        (warp ? 0.45 : 0.14) * Math.sin((j * Math.PI) / 2 + 0.75) + 0.11 * Math.sin(i * 3.47 + 4.12 * j)
      pixels[p] = 128 + 126 * x
      pixels[p + 1] = 128 + 126 * y
      pixels[p + 2] = 128 + 126 * Math.sqrt(1 - x * x - y * y)
      pixels[p + 3] = 255
    }
  }
  const weave = new T.DataTexture(pixels, size, size)
  weave.wrapS = weave.wrapT = T.RepeatWrapping
  weave.magFilter = T.LinearFilter
  weave.generateMipmaps = true
  weave.minFilter = T.LinearMipmapLinearFilter
  weave.anisotropy = 4
  weave.needsUpdate = true
  const mat = new T.MeshStandardMaterial({ vertexColors: true, normalMap: weave })
  // Each rigid section shares a material. The packed channels keep trim and fabric in one draw.
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec3 finish; varying vec3 vFinish;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFinish = finish;')
    shader.fragmentShader =
      'varying vec3 vFinish;\n' +
      shader.fragmentShader
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFinish.x;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.y;')
        .replace(
          '#include <normal_fragment_maps>',
          `
        vec3 thread = texture2D(normalMap, vNormalMapUv).xyz * 2. - 1.;
        normal = normalize(normal + tbn * vec3(thread.xy * max(vFinish.z, 0.), 0.));
        diffuseColor.rgb *= 1. + thread.x * max(vFinish.z, 0.) * .16;
        totalEmissiveRadiance += diffuseColor.rgb * max(-vFinish.z, 0.);`,
        )
  }
  return mat
}

type Sample = (u: number, v: number) => Vec
export function grid(w: number, h: number, at: Sample, wrap = false, tile = 1) {
  const shape = new T.BufferGeometry()
  const xyz = new Float32Array((w + 1) * (h + 1) * 3)
  const uv = new Float32Array((w + 1) * (h + 1) * 2)
  const ix = []
  for (let y = 0; y <= h; y++) {
    for (let x = 0; x <= w; x++) {
      const i = y * (w + 1) + x
      xyz.set(at(x / w, y / h), 3 * i)
      uv[2 * i] = (x / w) * tile
      uv[2 * i + 1] = ((y / h) * tile * h) / w
      if (x < w && y < h) ix.push(i, i + 1, i + w + 1, i + 1, i + w + 2, i + w + 1)
    }
  }
  shape.setAttribute('position', new T.BufferAttribute(xyz, 3))
  shape.setAttribute('uv', new T.BufferAttribute(uv, 2))
  shape.setIndex(ix)
  shape.computeVertexNormals()
  if (wrap) {
    const n = shape.getAttribute('normal')
    const a = new T.Vector3(),
      b = new T.Vector3()
    for (let i = 0; i < n.count; i += w + 1) {
      a.fromBufferAttribute(n, i)
        .add(b.fromBufferAttribute(n, i + w))
        .normalize()
      n.setXYZ(i, a.x, a.y, a.z)
      n.setXYZ(i + w, a.x, a.y, a.z)
    }
  }
  return shape
}

export class Part {
  private pieces: [T.BufferGeometry, Finish][] = []
  private vertices = 0
  private indices = 0

  add(shape: T.BufferGeometry, finish: Finish, p: Vec = Z, rot: Vec = Z) {
    if (rot !== Z) shape.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
    if (p !== Z) shape.translate(...p)
    this.vertices += shape.attributes.position.count
    this.indices += shape.index?.count ?? shape.attributes.position.count
    this.pieces.push([shape, finish])
  }
  ball(f: Finish, p: Vec, r: Vec, rot: Vec = Z, segments = 20) {
    this.add(new T.SphereGeometry(1, segments, segments / 2).scale(...r), f, p, rot)
  }
  box(f: Finish, p: Vec, size: Vec, round = 0, rot: Vec = Z) {
    this.add(round ? new RoundedBoxGeometry(...size, 1, round) : new T.BoxGeometry(...size), f, p, rot)
  }
  disc(f: Finish, p: Vec, r: number, depth: number, rot: Vec = Z, count = 24) {
    this.add(new T.CylinderGeometry(r, r, depth, count).rotateX(Math.PI / 2), f, p, rot)
  }
  ring(f: Finish, p: Vec, r: number, thickness: number, rot: Vec = Z, count = 48) {
    this.add(new T.TorusGeometry(r, thickness, 6, count), f, p, rot)
  }
  line(f: Finish, path: Vec[], thickness: number, closed = false, steps = 2) {
    const curve = new T.CatmullRomCurve3(path.map(point), closed)
    this.add(new T.TubeGeometry(curve, steps * path.length, thickness, 6, closed), f)
  }
  mesh(mat: T.Material, name: string) {
    const geo = new T.BufferGeometry()
    const pos = new Float32Array(3 * this.vertices)
    const normals = new Float32Array(3 * this.vertices)
    const uv = new Float32Array(2 * this.vertices)
    const colors = new Float32Array(3 * this.vertices)
    const finish = new Float32Array(3 * this.vertices)
    const indices = this.vertices > 65535 ? new Uint32Array(this.indices) : new Uint16Array(this.indices)
    const color = new T.Color()
    let v = 0,
      i = 0
    for (const [shape, [hex, roughness, metalness, relief = 0]] of this.pieces) {
      const size = shape.attributes.position.count
      color.setHex(hex)
      pos.set(shape.attributes.position.array, 3 * v)
      normals.set(shape.attributes.normal.array, 3 * v)
      uv.set(shape.attributes.uv.array, 2 * v)
      const weights = shape.getAttribute('shade')
      for (let n = 0; n < size; n++) {
        const j = 3 * (v + n)
        const light = weights?.getX(n) ?? 1
        colors[j] = color.r * light
        colors[j + 1] = color.g * light
        colors[j + 2] = color.b * light
        finish[j] = roughness
        finish[j + 1] = metalness
        finish[j + 2] = relief
      }
      if (shape.index) {
        for (const index of shape.index.array) indices[i++] = v + index
      } else {
        for (let j = 0; j < size; j++) indices[i++] = v + j
      }
      v += size
    }
    this.pieces = []
    geo.setIndex(new T.BufferAttribute(indices, 1))
    geo.setAttribute('position', new T.BufferAttribute(pos, 3))
    geo.setAttribute('normal', new T.BufferAttribute(normals, 3))
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    geo.setAttribute('finish', new T.BufferAttribute(finish, 3))
    const result = new T.Mesh(geo, mat)
    result.name = name
    return result
  }
}
