import frag from './optics.frag?raw'
import earth from '../assets/earth.webp?url'
import night from '../assets/night.webp?url'
import way from '../flight/maps/way.webp?url'
import moon from '../flight/maps/moon.webp?url'
import bands from '../flight/maps/bands.webp?url'
import cloud from '../flight/maps/cloud.webp?url'
import coast from '../flight/maps/coast.webp?url'
import storms from '../assets/storms.webp?url'
import smallWay from '../flight/maps/way-small.webp?url'
import smallNoise from '../flight/maps/storms-small.webp?url'

const vert = `#version 300 es
void main(){
 vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
 gl_Position=vec4(p,0.,1.);
}`

// Analytic sphere intersections and glass optics in a single full-screen draw.
export function makeRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  })
  if (!gl) throw Error('WebGL2 unavailable')
  const textures: WebGLTexture[] = []
  const program = gl.createProgram()
  let dead = false
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const cpu =
    !!info &&
    /swiftshader|llvmpipe|softpipe|software rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  const small = canvas.clientWidth < 760 || matchMedia('(pointer:coarse)').matches
  const compact = cpu || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096
  const maps = {
    earth,
    night,
    galaxy: compact ? smallWay : way,
    moon,
    bands,
    cloud,
    coast,
    storms: small || cpu ? smallNoise : storms,
  }
  function shader(type: number, src: string) {
    const s = gl.createShader(type)
    gl.shaderSource(s, src)
    gl.compileShader(s)
    gl.attachShader(program, s)
    gl.deleteShader(s)
  }
  function dispose() {
    dead = true
    if (gl.isContextLost()) return
    textures.forEach((x) => gl.deleteTexture(x))
    gl.useProgram(null)
    gl.deleteProgram(program)
  }
  shader(gl.VERTEX_SHADER, vert)
  shader(gl.FRAGMENT_SHADER, frag)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const msg =
      gl.getProgramInfoLog(program) +
      (gl.getAttachedShaders(program) || []).map((s) => gl.getShaderInfoLog(s)).join(' ')
    dispose()
    throw Error(msg)
  }
  gl.useProgram(program)
  const location = (name: string) => gl.getUniformLocation(program, name)
  const u = {
    size: location('viewport'),
    clock: location('clock'),
    time: location('time'),
    look: location('look'),
    angle: location('latitude'),
    route: location('veil'),
  }
  const ready = Promise.all(
    Object.entries(maps).map(async ([name, url], i) => {
      const image = new Image()
      image.decoding = 'async'
      image.src = url
      await image.decode()
      if (dead || gl.isContextLost()) return
      const tex = gl.createTexture()
      textures.push(tex)
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.uniform1i(location(name), i)
    }),
  )
  let quality = 1
  const cap = cpu ? 262144 : small ? 1460000 : 3360000
  function resize(scale = quality) {
    quality = scale
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1
    const dpr = Math.min(devicePixelRatio, small ? 2.45 : 2, Math.sqrt((cap * quality) / (w * h)))
    const width = Math.round(w * dpr),
      height = Math.round(h * dpr)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    gl.viewport(0, 0, width, height)
    gl.uniform2f(u.size, width, height)
  }
  function draw(t: number, clock: number, veil: boolean, x: number, y: number, angle: number) {
    if (dead || gl.isContextLost()) return
    gl.uniform1f(u.time, t)
    gl.uniform1f(u.clock, clock)
    gl.uniform2f(u.look, x, y)
    gl.uniform1f(u.angle, angle)
    gl.uniform1i(u.route, Number(veil))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  resize()
  return { draw, ready, resize, dispose, cpu }
}
