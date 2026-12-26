import { createFlyby } from './flyby'
import { orbit } from './orbit'
import { passage } from './passage'
import fragment from './space.frag?raw'
import earth from '../assets/earth.webp'
import wide from './maps/way.webp'
import small from './maps/way-small.webp'
import moon from './maps/moon.webp'
import bands from './maps/bands.webp'
import cloud from './maps/cloud.webp'
import coast from './maps/coast.webp'
import mars from './maps/mars.webp'
import night from '../assets/night.webp'
import storms from '../assets/storms.webp'

import mobileGround from './maps/earth-small.webp'
import mobileLights from './maps/night-small.webp'
import mobileNoise from './maps/storms-small.webp'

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

// A slow clock for idle rotation. Input always cancels the timeout for the next display frame.
export function launch(canvas: HTMLCanvasElement, track: HTMLElement, onReady?: (ready: boolean) => void) {
  const film = !!onReady
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: film,
    powerPreference: 'low-power',
  })
  if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 3072) return
  let show: ReturnType<typeof passage> | undefined
  let flyby: ReturnType<typeof createFlyby>
  const camera = film ? orbit(track, update) : null
  let program = gl.createProgram()
  const textures: WebGLTexture[] = []
  let frame = 0,
    timer = 0,
    ready = false,
    disposed = false,
    step = 1,
    x = 0,
    y = 0,
    last = 0,
    aspect = 1
  let aimX = 0,
    aimY = 0,
    clock = 0,
    position = -1,
    slow = 0,
    quality = 1
  const uniforms: Record<string, WebGLUniformLocation> = {}
  function stop() {
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    frame = timer = last = 0
  }
  function update() {
    if (!ready || document.hidden || disposed) return
    clearTimeout(timer)
    if (!frame) frame = requestAnimationFrame(draw)
  }
  function draw(now: number) {
    frame = 0
    if (!ready || disposed || document.hidden) return
    const target = scrollY >= 3 * step - 1 ? 3 : Math.max(0, scrollY / step)
    const dt = last ? Math.max(1, Math.min(now - last, 90)) : 16
    last = now
    const moving = Math.abs(target - position) > 0.0001
    if (position < 0 || !moving || target >= 3) position = target
    else position += (target - position) * (1 - Math.exp(-dt / 63))
    clock += dt * 0.001
    x += (aimX - x) * (1 - Math.exp(-dt / 122))
    y += (aimY - y) * (1 - Math.exp(-dt / 122))
    // Persistently missed frames during flight reduce the pixel cost, never the scroll rate.
    if (moving && dt > 35) slow++
    else if (dt <= 31) slow = Math.max(slow - 1, 0)
    if (slow >= 9 && quality > 0.56) {
      quality *= 0.78
      slow = 0
      resize()
    }
    gl.useProgram(program)
    gl.uniform2f(uniforms.viewport, canvas.width, canvas.height)
    gl.uniform2f(uniforms.pointer, x, y)
    gl.uniform1f(uniforms.time, position)
    gl.uniform1f(uniforms.seconds, clock)
    gl.uniform1i(uniforms.route, Number(canvas.dataset.path))
    if (camera) gl.uniform1f(uniforms.azimuth, camera.move(dt, position))
    show.frame(position)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    flyby?.draw(position, clock, Number(canvas.dataset.path))
    if (!canvas.hasAttribute('data-ready')) {
      canvas.dataset.ready = 'true'
      onReady?.(true)
    }
    if (target >= 3 || (film && target === 0 && position === 0)) {
      last = 0
      return
    }
    if (moving || Math.abs(x - aimX) + Math.abs(y - aimY) > 0.001) update()
    else timer = window.setTimeout(update, quality < 0.8 ? 100 : 38)
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    const oldStep = step
    step = track.getBoundingClientRect().height / 3
    if (
      ready &&
      position > 0 &&
      position < 3 &&
      Math.abs(position - Math.round(position)) < 0.003 &&
      Math.abs(scrollY - oldStep * position) < 3 &&
      Math.abs(step - oldStep) > 1
    ) {
      scrollTo({ top: Math.round(position) * step, behavior: 'instant' })
    }
    if (!w || !h) return
    aspect = w / h
    const scale = quality * Math.min(devicePixelRatio, 2, Math.sqrt((w < 850 ? 800000 : 2100000) / (w * h)))
    const width = Math.round(w * scale),
      height = Math.round(h * scale)
    if (width !== canvas.width || height !== canvas.height) {
      canvas.width = width
      canvas.height = height
      gl.viewport(0, 0, width, height)
    }
    update()
  }
  function point(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || aspect < 1 || scrollY >= step * 3 || (film && !scrollY)) return
    aimX = e.clientX / innerWidth - 0.5
    aimY = 0.5 - e.clientY / innerHeight
    update()
  }
  function visibility() {
    if (document.hidden) stop()
    else update()
  }
  function lose(e: Event) {
    e.preventDefault()
    stop()
    show?.clear()
    ready = false
    onReady?.(false)
    flyby = undefined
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
    const mobile = matchMedia('(pointer:coarse)').matches || canvas.clientWidth < 850
    const galaxy = mobile || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096 ? small : wide
    const urls = {
      earth: mobile ? mobileGround : earth,
      galaxy,
      storms: mobile ? mobileNoise : storms,
      night: mobile ? mobileLights : night,
      cloud,
      bands,
      moon,
      coast,
      mars,
    }
    const maps = await Promise.all(Object.values(urls).map(load))
    if (disposed || gl.isContextLost() || currentProgram !== program) return
    gl.useProgram(program)
    for (const k of ['viewport', 'pointer', 'time', 'seconds', 'route', 'azimuth'])
      uniforms[k] = gl.getUniformLocation(program, k)
    maps.forEach((image, i) => {
      const texture = gl.createTexture()
      textures.push(texture)
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
      const name = Object.keys(urls)[i]
      const mip = name !== 'galaxy' && name !== 'storms'
      if (mip) gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
      gl.uniform1i(gl.getUniformLocation(program, name), i)
    })
    if (gl.getError() !== gl.NO_ERROR) throw new Error('Could not allocate space textures')
    if (film) {
      gl.uniform1i(gl.getUniformLocation(program, 'cinematic'), 1)
      try {
        flyby = createFlyby(gl)
      } catch (err) {
        if (import.meta.env.DEV) console.warn('Foreground unavailable', err)
      }
    }
    position = -1
    show = passage(track)
    ready = true
    resize()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  observer.observe(track)
  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('pointermove', point)
  document.addEventListener('visibilitychange', visibility)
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
    onReady?.(false)
    camera?.clear()
    flyby?.dispose()
    show?.clear()
    canvas.removeAttribute('data-ready')
    stop()
    observer.disconnect()
    window.removeEventListener('scroll', update)
    window.removeEventListener('pointermove', point)
    document.removeEventListener('visibilitychange', visibility)
    canvas.removeEventListener('webglcontextlost', lose)
    canvas.removeEventListener('webglcontextrestored', restore)
    textures.forEach((texture) => gl.deleteTexture(texture))
    gl.deleteProgram(program)
  }
}
