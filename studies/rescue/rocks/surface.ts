import * as THREE from 'three'
import regolith from './regolith.webp'

const vertexShader = `
  attribute float mineral;
  varying vec3 rockPosition, rockNormal, eye, key, bounce;
  varying float pigment;
  void main(){
    mat4 body=modelViewMatrix*instanceMatrix;
    vec4 p=body*vec4(position,1.);
    // Uniform instance scales. Work in body space so triplanar grain rotates
    // with the rock, while lighting stays fixed relative to the camera.
    mat3 basis=mat3(body)/length(body[0].xyz);
    rockPosition=position;
    rockNormal=normal;
    pigment=mineral;
    eye=-p.xyz*basis;
    key=vec3(-.726,.614,-.31)*basis;
    bounce=vec3(.72,-.54,.431)*basis;
    gl_Position=projectionMatrix*p;
  }
`
const fragmentShader = `
  uniform sampler2D rockMap;
  varying vec3 rockPosition, rockNormal, eye, key, bounce;
  varying float pigment;
  // RG store local slopes and B stores the weathered mineral albedo.
  vec4 relief(vec3 pos,vec3 w){
    vec3 a=texture2D(rockMap,pos.yz).rgb;
    vec3 b=texture2D(rockMap,pos.xz).rgb;
    vec3 c=texture2D(rockMap,pos.xy).rgb;
    vec3 da=vec3(0.,a.rg-.5),db=vec3(b.r-.5,0.,b.g-.5),dc=vec3(c.rg-.5,0.);
    return vec4(da*w.x+db*w.y+dc*w.z,dot(w,vec3(a.b,b.b,c.b)));
  }
  void main(){
    vec3 N=normalize(rockNormal);
    vec3 V=normalize(eye);
    vec3 weights=N*N;
    weights*=weights;
    weights/=dot(weights,vec3(1.));
    vec4 low=relief(rockPosition*.854,weights);
    vec4 high=relief(rockPosition*3.48+vec3(.15,.49,.33),weights);
    vec3 d=low.xyz*1.41+high.xyz*.72;
    vec3 normalDetail=normalize(N+d-N*dot(d,N));
    float brightness=clamp(low.w*1.19+high.w*.68-.26,.1,1.14);
    float occlusion=clamp(pigment*brightness,.08,1.08);
    vec3 stone=mix(vec3(.188,.17,.158),vec3(.36,.304,.251),smoothstep(.2,.94,low.w));
    vec3 albedo=stone*occlusion;
    float nl=max(0.,dot(normalDetail,key));
    float horizon=smoothstep(-.21,.17,dot(N,key));
    float wrap=max(0.,dot(normalDetail,bounce));
    float nv=clamp(dot(N,V),0.,1.);
    float limb=pow(1.-nv,3.);
    vec3 halfVector=normalize(key+V);
    float rough=mix(.82,.43,high.w);
    float m2=rough*rough*rough*rough;
    float nh=max(0.,dot(normalDetail,halfVector));
    float lobe=m2/pow(1.+nh*nh*(m2-1.),2.);
    vec3 direct=(albedo+.006*lobe)*vec3(1.21,.98,.79)*nl*horizon;
    vec3 planet=albedo*vec3(.076,.137,.216)*(.3+wrap*.97);
    vec3 rim=(vec3(.07,.12,.19)+vec3(.36,.24,.14)*horizon)*limb*brightness;
    gl_FragColor=vec4(direct+planet+rim,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function rockMaterial() {
  const map = new THREE.TextureLoader().load(regolith)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.anisotropy = 2
  return new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { rockMap: { value: map } } })
}
