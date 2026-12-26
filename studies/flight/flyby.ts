import { buildGeometry } from './flyby/geometry'

const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in float kind;
uniform vec4 shift;
uniform vec3 angles;
uniform float aspect, nozzle, travel;
out vec3 local,world,n;
flat out highp int material;

mat2 rotation(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
vec3 turn(vec3 p){
  p.yz=rotation(angles.x)*p.yz;
  p.xz=rotation(angles.y)*p.xz;
  p.xy=rotation(angles.z)*p.xy;
  return p;
}
float random(float x){return fract(sin(x*42.13)*1254.946);}
void main(){
  // Project loose ice on straight paths parallel to the camera. Each flake is
  // a narrow triangle with a shutter-length tail, batched in one draw.
  if(travel>0.){
    float id=float(gl_VertexID / 3)+1.;
    int corner=gl_VertexID % 3;
    float depth=fract(random(id)-travel*1.86);
    float theta=6.283185*random(id+183.);
    vec2 dir=vec2(cos(theta),sin(theta));
    float size=.009+.29*random(id+571.);
    vec2 uv=dir*size/max(depth,.005);
    float shine=random(id+77.);
    vec2 width=vec2(-dir.y,dir.x)*(.00025+.00097*shine)/(.5+depth);
    vec2 samplePos=corner==2 ? uv*(1.-.023/(.20+depth)) : uv+(corner==0?width:-width);
    gl_Position=vec4(samplePos*vec2(2./aspect,2.),-1.,1.);
    local=vec3(corner==2 ? 0. : smoothstep(0.,.07,depth)*(1.-smoothstep(.42,.93,depth)),shine,0.);
    material=11;
    n=world=vec3(0.);
    return;
  }
  local=position;
  material=int(kind);
  vec3 p=material==10 ? turn(vec3(nozzle,0.,2.34))+position*1.35 : turn(position);
  world=shift.xyz+shift.w*p;
  n=turn(normal);
  gl_Position=vec4(2.22*world.x/aspect,2.22*world.y,-world.z*1.001-.15,-world.z);
}`

const fragment = `#version 300 es
precision highp float;
in vec3 local,world,n;
flat in highp int material;
uniform sampler2D storms;
uniform float alpha,route;
out vec4 color;

float noiseAt(vec2 uv){ return texture(storms,uv).r; }
void main(){
  int m=material;
  if(m==11){
    color=vec4(mix(vec3(.48,.73,1.),vec3(1.,.89,.71),local.y),alpha*local.x*(.2+.63*local.y));
    return;
  }
  if(m==10){
    float r=length(local.xy);
    float beam=exp(-abs(local.y)*60.-abs(local.x)*3.);
    color=vec4(.19,.62,1.,alpha*(exp(-r*4.8)+.57*beam)*(1.-smoothstep(.65,1.,r)));
    return;
  }
  vec3 V=normalize(-world);
  vec3 N=normalize(n);
  if(dot(N,V)<0.) N=-N;
  vec3 L=normalize(vec3(route==1.? .74:-.65,.83,route==2.? .08:-.19));
  vec3 sun=route==2.?vec3(.62,1.,.88):vec3(1.,.85,.68);
  vec3 sky=route==2.?vec3(.19,.51,.5):vec3(.26,.46,.74);
  vec3 albedo;
  float gloss=.24;
  if(m==9){
    // Isotropic rock relief from the existing turbulence map.
    vec3 q=local*.44;
    vec3 weights=abs(local); weights*=weights;
    weights/=dot(weights,vec3(1.));
    float stone=dot(vec3(noiseAt(q.yz),noiseAt(q.xz),noiseAt(q.xy)),weights);
    float fine=noiseAt(2.1*(q.xy+q.z*vec2(.65,.31)));
    float h=(.052*stone+.009*fine)/(1.+190.*length(fwidth(q)));
    vec3 dx=dFdx(world),dy=dFdy(world);
    vec3 a=cross(dy,N),b=cross(N,dx);
    float det=dot(dx,a);
    vec3 bump=(dFdx(h)*a+dFdy(h)*b)*sign(det)/max(abs(det),1e-10);
    N=normalize(N-bump/max(1.,length(bump)));
    albedo=vec3(.5,.46,.41)*clamp(1.99*stone+.41*fine-.54,.27,1.2);
    gloss=.02;
  } else {
    vec2 uv=vec2(local.x+.42*local.y,local.z-.7*local.y);
    vec2 grid=uv*(m==5?vec2(23.,12.):vec2(8.,4.));
    vec2 lines=abs(fract(grid+.5)-.5);
    vec2 fw=max(fwidth(grid),vec2(.004));
    vec2 seam=clamp((.015-lines)/fw+.5,0.,1.)*clamp(.17/fw,0.,1.);
    float plate=fract(sin(dot(floor(grid),vec2(17.2,33.8)))*391.);
    float grime=noiseAt(uv*.78);
    albedo=m==2?vec3(.82,.825,.81):m==3?vec3(.71,.275,.109):
      m==4?vec3(.75,.49,.21):m==5?vec3(.065,.14,.245):
      m==1?vec3(.36,.385,.425):vec3(.12,.128,.145);
    albedo*=.67+.26*grime+.2*plate;
    float weather=noiseAt(uv*3.1);
    float edge=max(seam.x,seam.y);
    float detail=1.-smoothstep(.045,.15,max(fw.x,fw.y));
    vec2 fastener=lines-vec2(.082,.053);
    float rivet=1.-smoothstep(.014,.028+fw.x,length(fastener));
    albedo*=1.-.55*edge-.29*detail*rivet;
    albedo*=.76+.4*weather+.15*smoothstep(.55,.75,grime)*detail;
    gloss+=.15*detail+.19*plate;
    // Contact shadows at the recessed cargo bays and nacelle roots.
    float cavity=(1.-smoothstep(.2,.41,abs(local.y)))*
      (1.-smoothstep(.28,.65,abs(abs(local.x)-.73)))*
      smoothstep(-1.6,-.95,local.z)*(1.-smoothstep(1.34,1.98,local.z));
    albedo*=1.-.52*cavity;
    if(m==5)gloss=.94;
  }
  float diffuse=max(0.,dot(N,L));
  float rim=pow(clamp(1.-dot(N,V),0.,1.),3.);
  vec3 R=reflect(-V,N);
  float spec=pow(max(0.,dot(R,L)),42.+92.*gloss);
  vec3 light=sun*diffuse+sky*(.086+.22*max(0.,-N.y));
  vec3 rgb=albedo*sqrt(light)+sky*rim*(.12+gloss*.43)+sun*spec*gloss*2.;
  if(m==5)rgb+=sky*pow(max(R.y,0.),4.)*.84;
  if(m==6)rgb=vec3(.21,.76,1.);
  if(m==7){
    float radius=length(vec2(abs(local.x)-1.2,local.y));
    rgb=mix(vec3(1.),vec3(.38,.72,1.),smoothstep(.06,.23,radius));
  }
  if(m==8)rgb=vec3(1.,.15,.05);
  color=vec4(rgb,alpha);
}`

type Mesh = { first: number; count: number }
const ramp = (t: number) => Math.min(1, Math.max(0, t))

/** Runs between the sky pass and the UI. The sky binds storms on unit 2. */
export function createFlyby(gl: WebGL2RenderingContext) {
  const program = gl.createProgram()
  const buffer = gl.createBuffer()
  const vao = gl.createVertexArray()
  function dispose() {
    gl.deleteBuffer(buffer)
    gl.deleteVertexArray(vao)
    gl.deleteProgram(program)
  }
  if (!program || !buffer || !vao) {
    dispose()
    throw new Error('Flyby WebGL resources unavailable')
  }
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) {
      dispose()
      throw new Error('Flyby shader unavailable')
    }
    gl.shaderSource(shader, src)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const why = gl.getProgramInfoLog(program)
    dispose()
    throw new Error('Flyby shader failed: ' + why)
  }
  const { ship, panel, shard, boulder, gravel, glow, vertices } = buildGeometry()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW)
  for (let i = 0; i < 3; i++) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, i === 2 ? 1 : 3, gl.FLOAT, false, 28, i * 12)
  }
  gl.bindVertexArray(null)
  gl.bindBuffer(gl.ARRAY_BUFFER, null)
  const [aspect, shift, angles, alpha, routeId, nozzle, storms] = [
    'aspect',
    'shift',
    'angles',
    'alpha',
    'route',
    'nozzle',
    'storms',
  ].map((key) => gl.getUniformLocation(program, key))
  const travel = gl.getUniformLocation(program, 'travel')
  const previous = gl.getParameter(gl.CURRENT_PROGRAM)
  function mesh(
    range: Mesh,
    x: number,
    y: number,
    d: number,
    size: number,
    pitch: number,
    yaw: number,
    roll: number,
    fade: number,
  ) {
    gl.uniform4f(shift, x, y, -d, size)
    gl.uniform3f(angles, pitch, yaw, roll)
    gl.uniform1f(alpha, ramp(fade))
    gl.drawArrays(gl.TRIANGLES, range.first, range.count)
  }
  function draw(time: number, seconds: number, route: number) {
    const tug = time > 0.18 && time < 0.77
    const belt = time > 1.16 && time < 1.86
    if (!tug && !belt && !(time > 2.15 && time < 2.64)) return
    const ar = gl.drawingBufferWidth / gl.drawingBufferHeight
    const size = Math.min(1, 0.33 + ar * 0.55)
    gl.useProgram(program)
    gl.bindVertexArray(vao)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    gl.uniform1i(storms, 2)
    gl.uniform1f(aspect, ar)
    gl.uniform1f(routeId, route)
    const s = route === 1 ? 1 : -1
    if (tug) {
      const d = (0.71 - time) * 50
      const x = s * (ar * 1.47 + 0.48 * size)
      const y = (route === 1 ? 1 : -1) * (1.19 * size + 0.062 * d)
      const roll = s * (route === 2 ? -0.16 : 0.25) + 0.28 * (time - 0.5)
      mesh(ship, x, y, d, size, route === 1 ? 0.63 : 0.26, -s * 0.43, roll, (time - 0.18) * 8)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
      gl.depthMask(false)
      gl.uniform1f(alpha, ramp((time - 0.18) * 8) * (0.89 + 0.08 * Math.sin(13 * seconds)))
      for (const side of [-1, 1]) {
        gl.uniform1f(nozzle, side * 1.2)
        gl.drawArrays(gl.TRIANGLES, glow.first, glow.count)
      }
      gl.depthMask(true)
    } else {
      const t = time - (belt ? 1.16 : 2.15)
      const distance = ((belt ? 0.53 : 0.39) - t) * 39
      const side = belt ? -s : s
      const y = route === 2 ? -1 : 1
      const fade = t * 9
      mesh(
        belt ? boulder : panel,
        side * (ar * (belt ? 1.51 : 1.24) + 0.29 * size),
        y * size * (belt ? 1.44 : 1.14),
        distance,
        size * (belt ? 1.48 : 1.55),
        0.55 + t * 1.6,
        0.57 - t * 2.7,
        0.18 + t,
        fade,
      )
      for (let i = 0; i < (belt ? 15 : 9); i++) {
        const d = distance + Math.sin(i * 12.93) * (belt ? 4.7 : 3.26)
        if (d < -0.45) continue
        const phase = 3.78 * i + route
        const x = (i % 2 === 0 ? -1 : 1) * ar * (0.95 + 1.6 * Math.abs(Math.sin(phase)))
        const radius = size * (0.075 + 0.27 * Math.pow(Math.sin(i * 31.21), 2))
        mesh(
          belt ? gravel : shard,
          x,
          Math.cos(phase) * 2.8,
          d,
          radius,
          phase + t * 2,
          t + phase * 0.18,
          -t * 3 + phase,
          fade,
        )
      }
    }
    gl.disable(gl.DEPTH_TEST)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
    const phase = tug ? (time - 0.18) / 0.59 : belt ? (time - 1.16) / 0.7 : (time - 2.15) / 0.49
    gl.uniform1f(travel, time)
    gl.uniform1f(alpha, Math.sin(phase * Math.PI) * 0.82)
    gl.drawArrays(gl.TRIANGLES, 0, 180 * 3)
    gl.uniform1f(travel, 0)
    gl.disable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ZERO)
    gl.bindVertexArray(null)
    gl.useProgram(previous)
  }
  return { draw, dispose }
}
