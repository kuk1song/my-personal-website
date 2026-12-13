#version 300 es
precision highp float;
uniform vec2 viewport;
uniform float time;
uniform vec2 pointer;
uniform sampler2D earth,galaxy,storms,night;
out vec4 color;

mat2 turn(float a){
  float c=cos(a), s=sin(a);
  return mat2(c,s,-s,c);
}
vec2 uv(vec3 n){
  return vec2(atan(n.z,n.x)*.15915494+.5,acos(clamp(n.y,-1.,1.))*.31830989);
}
float noiseAt(vec2 xy){return textureLod(storms, xy,0.).r;}
float hash(vec2 p){
  vec3 p3=fract(p.xyx*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float stars(vec2 p,float scale){
  vec2 q=p*scale;
  vec2 cell=floor(q);
  float h=hash(cell);
  float d=length(fract(q)-.18-.64*vec2(hash(cell+15.),hash(cell-5.)));
  return smoothstep(.83,1.,h)*(.56*exp(-d*d*520.)+.08*exp(-d*d*40.));
}
float ringPattern(float r){
  float t=(r-1.23)/.99;
  float dust=noiseAt(vec2(t*.35,.27));
  float bands=.52+.19*sin(82.*t)+.07*sin(218.*t)+.13*sin(521.*t);
  float density=.21+.44*dust+.27*bands;
  density*=smoothstep(.0,.11,t)*(1.-smoothstep(.91,1.,t));
  density*=1.-.91*smoothstep(.01,.016,.03-abs(t-.64));
  density*=1.-.8*smoothstep(.0,.006,.009-abs(t-.84));
  return clamp(density,0.,1.);
}
// Analytic ray intersections. Distances are in scene units, not astronomical scale.
void body(inout vec3 rgb,vec3 d,vec3 c,float radius,int kind,float weight){
  if(weight<=.001) return;
  vec3 start=rgb;
  float b=dot(c,d);
  if(b<0.)return;
  float impact=length(c-b*d);
  float gap=impact/radius-1.;
  float t=1000.;
  vec3 l=normalize(vec3(-.84,.5,-.09));
  vec3 ringNormal=normalize(vec3(-.36,.91,.4));
  vec3 atm=vec3(.59,.72,1.);
  if(kind==0)l=normalize(vec3(.29,.065,-1.));
  if(kind==1) atm=vec3(1.,.61,.3);
  if(kind==2){atm=vec3(.58,.55,1.);l=normalize(vec3(.7,.5,-.32));}
  float day=clamp(dot(normalize(b*d-c),l)+.23,.02,1.);
  if(gap<0.){
    t=b-sqrt(max(0.,radius*radius-impact*impact));
    vec3 n=normalize(d*t-c);
    float face=clamp(-dot(n,d),0.,1.);
    float sun=dot(n,l);
    float f=pow(1.-face,3.);
    vec3 base=vec3(0.);
    if(kind==0 || kind==2) {
      vec3 v=n;
      v.yz=turn(kind==0?1.18:.21)*v.yz;
      vec2 p=uv(v)+vec2(-.18+.066*time,0.);
      vec3 tex=textureLod(earth,p,.1).rgb;
      float land=smoothstep(-.05,.14,tex.r-tex.b);
      float cloud=noiseAt(p*vec2(2.,2.)+.07);
      float swirl=noiseAt(p*vec2(5.,5.)+cloud*.012);
      float sky=smoothstep(.38,.93,cloud+.21*swirl-.11);
      float dusk=smoothstep(-.28,.6,sun);
      vec3 terrain=mix(vec3(.014,.064,.125),tex*.56,land);
      float cell=hash(floor(p*vec2(4800.,2400.)));
      float city=smoothstep(.74,.97,cell)*smoothstep(.58,.87,swirl)*land;
      float lamps=textureLod(night,p,.05).r;
      vec3 lights=vec3(1.,.58,.22)*smoothstep(.085,.55,lamps)*1.6;
      if(kind==2){
        terrain=vec3(.14,.08,.23)*(.35+tex.r*3.);
        lights=vec3(1.,.62,.76)*(city+2.*smoothstep(.095,.46,lamps));
      }
      vec3 cloudLight=kind==0?vec3(.76,.85,1.):vec3(.71,.55,.92);
      base=mix(terrain,cloudLight,sky*.83)*(.13+.85*dusk);
      base+=lights*(1.-dusk)*(1.-.6*sky);
      base+=atm*vec3(.33,.55,.96)*(.04+.65*dusk)*pow(1.-face,1.65);
      base+=atm*day*f*.46;
    } else if(kind==1){
      float a=dot(n,ringNormal);
      vec2 p=uv(n);
      float bands=a+.038*(noiseAt(p*1.3)-.5)+.008*(noiseAt(p*6.)-.5);
      float stripe=sin(24.*bands)+.26*sin(90.*bands)+.16*sin(212.*bands)+.14*sin(415.*bands);
      base=mix(vec3(.43,.2,.11),vec3(1.,.84,.61),.65+.21*stripe+.07*sin(767.*bands));
      float u=-a/dot(l,ringNormal);
      float shadow=u>0.?ringPattern(length(n+u*l)):0.;
      base*=.034+pow(max(0.,sun),.59)*(1.-.84*shadow);
      base+=atm*f*day*.4;
    } else {
      float crater=noiseAt(uv(n)*1.25);
      base=vec3(.78,.82,.86)*(.25+.68*crater)*(.028+max(0.,sun));
    }
    rgb=mix(rgb,base,smoothstep(0.,.002,-gap));
  }
  if(kind!=3) {
    float h=max(0.,gap);
    float glow=exp(-h*100.)*.38+exp(-h*19.)*.16;
    rgb+=atm*glow*day*smoothstep(-.012,0.,gap);
    if(kind==0){
      rgb+=vec3(.08,.33,1.)*day*exp(-abs(gap)*155.)*.96;
      rgb+=vec3(.2,.41,1.)*day*exp(-abs(gap)*11.)*.23;
      rgb+=vec3(.4,.52,.8)*smoothstep(-.002,0.,gap)*exp(-h*420.);
    }
  }
  if(kind==1) {
    float r=dot(c,ringNormal)/dot(d,ringNormal);
    vec3 h=r*d-c;
    float dist=length(h)/radius;
    if(r>0. && r<t && dist>1.23 && dist<2.22) {
      float shadow=dot(h,l)<0.?smoothstep(.96,1.04,length(h-l*dot(h,l))/radius):1.;
      vec3 dust=vec3(1.,.81,.61)*(.48+.6*noiseAt(vec2(dist,.7)))*(.17+.84*shadow);
      rgb=mix(rgb,dust,ringPattern(dist));
    }
  }
  rgb=mix(start,rgb,weight);
}
void main() {
  vec2 screen=(gl_FragCoord.xy-.5*viewport)/viewport.y;
  float aspect=viewport.x/viewport.y;
  float narrow=1.-smoothstep(.58,1.27,aspect);
  float a=smoothstep(0.,1.,time), b=smoothstep(1.,2.,time);
  vec3 camera=mix(vec3(0),vec3(0.,.1,-8.4),a);
  camera=mix(camera,vec3(3.2,.15,-21.),b);
  // Curve around the ring system instead of crossing the sphere on the way out.
  camera.x-=(3.32-1.6*narrow)*sin(b*3.14159265);
  float roll=.045-.15*sin(a*3.14159)+.14*sin(b*3.14159);
  float pitch=mix(-.335,.01,a)+pointer.y*.009;
  vec3 d=normalize(vec3(screen,-1.04));
  d.xy=turn(roll)*d.xy;
  d.xz=turn(pointer.x*.012-.19*sin(time*3.14159)+.14*sin(b*3.14159265))*d.xz;
  d.yz=turn(pitch)*d.yz;
  vec3 starDir=d;
  starDir.xy=turn(.46)*starDir.xy;
  starDir.yz=turn(.05)*starDir.yz;
  vec2 st=uv(starDir)+vec2(-.18,0.);
  vec3 sky=textureLod(galaxy,st,.1).rgb;
  vec3 rgb=vec3(.006,.011,.022)+sky*vec3(.35,.47,.74);
  rgb+=vec3(.9,.91,1.)*(1.24*stars(d.xy,55.)+.8*stars(d.xy,103.));
  vec3 origin=vec3(0.,-6.05,-4.4)-camera;
  vec3 sat=vec3(1.95-1.95*narrow,.13+1.17*narrow,-14.)-camera;
  vec3 port=vec3(1.61+1.59*narrow,-.15+1.18*narrow,-26.)-camera;
  body(rgb,d,port,mix(1.71,.89,narrow),2,smoothstep(1.,1.41,time));
  body(rgb,d,sat,mix(1.71,.73,narrow),1,smoothstep(.16,.57,time));
  body(rgb,d,sat+vec3(-2.2,1.03,-.31),.156,3,smoothstep(.4,.72,time)*(1.-narrow));
  body(rgb,d,vec3(-2.51+1.93*narrow,-.48,-4.9)-camera,.145,3,1.-a);
  body(rgb,d,origin,3.5,0,1.-smoothstep(.28,.65,time));
  // Solar disc at the tangent to the terrestrial limb, with atmospheric bloom.
  vec3 axis=normalize(origin);
  vec3 side=normalize(cross(axis,vec3(0,1,0)));
  vec3 up=cross(side,axis);
  float arc=mix(.53,.24,narrow);
  float delta=asin(3.5/length(origin))+.002;
  vec3 star=axis*cos(delta)+(up*cos(arc)+side*sin(arc))*sin(delta);
  float r=length(d-star);
  vec3 glow=vec3(1.,.61,.29)*(.48*exp(-9.*r)+.7*exp(-46.*r));
  glow+=vec3(1.,.87,.69)*(.014/(.005+r))*exp(-5.*r);
  glow+=vec3(1.,.64,.35)*.28*exp(-1100.*abs(d.y-star.y))*exp(-4.*r);
  rgb+=glow*(1.-smoothstep(.01,.29,time));
  rgb+=.014*(hash(gl_FragCoord.xy)-.5);
  color=vec4(rgb,1.);
}
