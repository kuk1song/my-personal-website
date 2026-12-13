import fragment from './space.frag?raw'
import earth from '../assets/earth.webp'
import galaxy from '../assets/galaxy.webp'
import night from '../assets/night.webp'
import storms from '../assets/storms.webp'

const vertex = `#version 300 es
void main(){
  vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(p,0.,1.);
}`

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader))
  return shader
}

function load(url: string) {
  const image = new Image()
  image.src = url
  return image.decode().then(() => image)
}

// No animation loop at rest. Only render if the camera or viewport has changed.
export function launch(canvas: HTMLCanvasElement, track: HTMLElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  })
  if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 3072) return
  let program = gl.createProgram()
  const textures: WebGLTexture[] = []
  let frame = 0,
    ready = false,
    disposed = false,
    step = 1,
    x = 0,
    y = 0,
    last = -1,
    aspect = 1
  const uniforms: Record<string, WebGLUniformLocation> = {}
  function draw() {
    frame = 0
    if (!ready || disposed || document.hidden) return
    const t = Math.max(0, Math.min(scrollY / step, 2))
    if (t === last) return
    last = t
    gl.useProgram(program)
    gl.uniform2f(uniforms.viewport, canvas.width, canvas.height)
    gl.uniform2f(uniforms.pointer, x, y)
    gl.uniform1f(uniforms.time, t)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    canvas.dataset.ready = 'true'
  }
  function update() {
    if (!frame) frame = requestAnimationFrame(draw)
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    step = track.offsetHeight / 3
    if (!w || !h) return
    aspect = w / h
    const scale = Math.min(devicePixelRatio, 2, Math.sqrt((w < 850 ? 800000 : 2000000) / (w * h)))
    canvas.width = Math.round(w * scale)
    canvas.height = Math.round(h * scale)
    gl.viewport(0, 0, canvas.width, canvas.height)
    last = -1
    update()
  }
  function point(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || aspect < 1 || scrollY > step * 2.15) return
    x = e.clientX / innerWidth - 0.5
    y = 0.5 - e.clientY / innerHeight
    last = -1
    update()
  }
  function lose(e: Event) {
    e.preventDefault()
    ready = false
    canvas.removeAttribute('data-ready')
  }
  function restore() {
    if (disposed) return
    textures.length = 0
    program = gl.createProgram()
    start()
  }
  async function setup() {
    const currentProgram = program
    const vs = compile(gl, gl.VERTEX_SHADER, vertex),
      fs = compile(gl, gl.FRAGMENT_SHADER, fragment)
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
    const maps = await Promise.all([earth, galaxy, storms, night].map(load))
    if (disposed || gl.isContextLost() || currentProgram !== program) return
    gl.useProgram(program)
    for (const k of ['viewport', 'pointer', 'time']) uniforms[k] = gl.getUniformLocation(program, k)
    maps.forEach((image, i) => {
      const texture = gl.createTexture()
      textures.push(texture)
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.uniform1i(gl.getUniformLocation(program, ['earth', 'galaxy', 'storms', 'night'][i]), i)
    })
    if (gl.getError() !== gl.NO_ERROR) throw new Error('Could not allocate space textures')
    ready = true
    resize()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  observer.observe(track)
  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('pointermove', point)
  document.addEventListener('visibilitychange', update)
  canvas.addEventListener('webglcontextlost', lose)
  canvas.addEventListener('webglcontextrestored', restore)
  function start() {
    setup().catch((err) => {
      if (import.meta.env.DEV) console.warn('Space rendering unavailable', err)
    })
  }
  start()
  return () => {
    disposed = true
    canvas.removeAttribute('data-ready')
    cancelAnimationFrame(frame)
    observer.disconnect()
    window.removeEventListener('scroll', update)
    window.removeEventListener('pointermove', point)
    document.removeEventListener('visibilitychange', update)
    canvas.removeEventListener('webglcontextlost', lose)
    canvas.removeEventListener('webglcontextrestored', restore)
    textures.forEach((texture) => gl.deleteTexture(texture))
    gl.deleteProgram(program)
  }
}
