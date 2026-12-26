#version 300 es
precision highp float;
uniform vec2 viewport;
uniform float time,seconds;
uniform vec2 pointer;
uniform int route;
uniform bool cinematic;
uniform float azimuth;
uniform sampler2D earth,galaxy,storms,night,cloud,bands,moon,coast,mars;
out vec4 color;

const float PI=3.14159265;
mat2 turn(float a){
  float c=cos(a), s=sin(a);
  return mat2(c,s,-s,c);
}
vec2 uv(vec3 n) {
  return vec2(atan(n.x,-n.z)*.15915494+.5, acos(clamp(n.y,-1.,1.))*.31830989);
}
float hash(vec2 p){
  vec3 p3=fract(p.xyx*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
// Subpixel, angularly fixed pinpoints. The large-scale structure comes from the panorama.
vec3 pinpoints(vec2 p,float scale,float density){
  vec2 q=p*scale;
  vec2 id=floor(q);
  float h=hash(id);
  vec2 v=fract(q)-.18-.64*vec2(hash(id+1.),hash(id-3.));
  float r=dot(v,v);
  float w=clamp(.89*scale/viewport.y,.042,.14);
  float energy=pow(max((h-density)/(1.-density),0.),4.);
  vec3 tint=mix(vec3(.57,.74,1.),vec3(1.,.89,.71),hash(id-.5));
  return tint*energy*(exp(-r/(w*w)*1.6)+.14*exp(-r*36.));
}
vec3 sky(vec3 d,float yaw,float pitch,float roll){
  d.xy=turn(roll)*d.xy;
  d.yz=turn(pitch)*d.yz;
  d.xz=turn(yaw)*d.xz;
  vec2 p=uv(d);
  vec2 st=(p-.5)*vec2(1.,2.73)+.5;
  float border=1.-smoothstep(.405,.50,abs(st.y-.5));
  vec3 photo=textureLod(galaxy,st,0.).rgb;
  vec3 tint=route==1?vec3(1.02,.76,.61):vec3(.71,.86,1.13);
  float v=max(photo.r,photo.b);
  vec3 rgb=vec3(.008,.015,.033)+photo*tint*border*smoothstep(.015,.43,v)*.83;
  vec2 angular=p*vec2(2.,1.)*PI;
  rgb+=pinpoints(angular,76.,.76)*1.18+pinpoints(angular,199.,.73)*.60;
  return rgb;
}
float noiseAt(vec2 xy){return textureLod(storms, xy,0.).r;}
vec3 flare(vec3 d,vec3 sun,float power) {
  vec2 v=d.xy-sun.xy;
  float r=length(d-sun);
  vec3 light=vec3(1.,.53,.21)*(.49*exp(-7.*r)+.77*exp(-31.*r));
  light+=vec3(1.,.84,.6)*(.015/(.002+r))*exp(-5.*r);
  light+=vec3(1.,.76,.49)*exp(-780.*abs(v.y))*exp(-4.6*abs(v.x))*.52;
  light+=vec3(1.,.82,.52)*.28*exp(-1800.*abs(v.y-v.x*.58))*exp(-19.*r);
  return light*power;
}
void rock(inout vec3 rgb,vec3 d,vec3 axis,float radius,vec3 light,float spin){
  float b=dot(axis,d);
  if(b<=0.)return;
  float h=length(d*b-axis)/radius;
  if(h>1.)return;
  vec3 n=normalize(d*(b-radius*sqrt(1.-h*h))-axis);
  float k=dot(light,n);
  n.xz=turn(spin)*n.xz;
  vec3 stone=textureLod(moon,uv(n),clamp(log2(211./(viewport.y*radius)),0.,6.)).rgb;
  rgb=vec3(.006,.009,.017)+stone*(.021+pow(max(k,0.),.65)*vec3(1.31,1.24,1.16));
}
float ringPattern(float t, float pixel){
  float dust=noiseAt(vec2(t*.35,.27));
  float fine=1.-smoothstep(.002,.013,pixel);
  float grains=.4+.2*sin(t*92.)+.12*sin(277.*t)+fine*(.14*sin(705.*t)+.19*sin(t*1591.));
  float a=mix(.72,.36,smoothstep(.43,.58,t))+.48*(dust-.4)+.48*grains;
  a*=smoothstep(0.,.20,t)*(1.-smoothstep(.93,1.,t));
  a*=1.-.94*(1.-smoothstep(.018,.027,abs(t-.64)));
  a*=1.-.72*(1.-smoothstep(.001,.006,abs(t-.837)));
  return clamp(a,0.,.97);
}
// Coordinates in the camera's orbital frame. Rings, planet and shadows share the same pole.
void giant(inout vec3 rgb,vec3 d,vec3 axis,float radius,float arc,float opening,float bank) {
  float b=dot(axis,d);
  if(b<=0.)return;
  vec3 side=normalize(cross(axis,vec3(0,1,0)));
  vec3 north=cross(side,axis);
  vec3 pole=(cos(bank)*north+sin(bank)*side)*cos(opening)-axis*sin(opening);
  vec3 east=normalize(cross(pole,-axis));
  vec3 face=cross(east,pole);
  vec3 sun=normalize(vec3(-.86,.46,.14+sin(arc)*.53));
  vec3 edge=b*d-axis;
  float h=length(edge)/radius;
  float hit=10.;
  if(h<1.){
    hit=b-radius*sqrt(1.-h*h);
    vec3 n=normalize(d*hit-axis);
    float a=dot(n,pole);
    vec3 q=vec3(dot(n,east),a,-dot(n,face));
    q.xz=turn(-.37+arc+seconds*.009)*q.xz;
    vec2 p=uv(q);
    p.x+=.003*sin(33.*a+seconds*.033)+.003*noiseAt(p*5.+seconds*.001);
    p.y=.063+.874*p.y;
    vec3 paint=textureLod(bands,p,0.).rgb;
    float u=-a/dot(sun,pole);
    float shadow=u>0.?ringPattern((length(n+u*sun)-1.21)/1.07,.008):0.;
    float light=dot(n,sun);
    paint=pow(paint,vec3(1.42))*vec3(1.45,1.12,.87);
    if(route==2)paint=paint.bgr*vec3(.92,1.14,1.08);
    rgb=vec3(.011,.012,.021)+paint*(.046+pow(max(light,0.),.55)*(1.-.74*shadow));
    rgb+=vec3(1.,.75,.56)*pow(1.+min(0.,dot(n,d)),3.)*max(light,0.)*.63;
  } else {
    rgb+=vec3(1.,.69,.36)*exp(-(h-1.)*73.)*.4*max(dot(normalize(edge),sun),0.);
  }
  float r=dot(axis,pole)/dot(d,pole);
  vec3 pos=(r*d-axis)/radius;
  float lengthR=length(pos);
  if(r>0. && r<hit && lengthR>1.21 && lengthR<2.28){
    float shadow=dot(pos,sun)<0.?smoothstep(.92,1.07,length(pos-sun*dot(pos,sun))):1.;
    float pixel=r/max(.01,abs(dot(d,pole)))/(radius*viewport.y);
    vec3 dust=(route==2?vec3(.64,.82,1.):vec3(1.,.84,.68))*(.45+.53*noiseAt(vec2(lengthR,.7)));
    float intensity=dot(-axis,pole)*dot(sun,pole)<0.?.49:1.;
    rgb=mix(rgb,dust*(.09+.91*shadow)*intensity,ringPattern((lengthR-1.21)/1.07,pixel));
  }
}
// A low, dusty atmosphere over the Viking mosaic. Surface brightness is
// independent of the Earth's cloud layer, coast lighting and specular response.
void destination(inout vec3 rgb,vec3 d,vec3 axis,float radius,vec3 sun,float longitude,float tilt){
  float b=dot(axis,d);
  if(b<=0.)return;
  vec3 edge=b*d-axis;
  float h=length(edge)/radius;
  float side=max(0.,dot(normalize(edge),sun));
  vec3 dust=route==2?vec3(.69,.82,1.):vec3(1.,.61,.39);
  if(h<1.){
    vec3 n=normalize(d*(b-radius*sqrt(1.-h*h))-axis);
    float mu=clamp(-dot(d,n),0.,1.);
    float diffuse=dot(n,sun);
    n.yz=turn(tilt)*n.yz;
    n.xz=turn(longitude+seconds*.004)*n.xz;
    vec2 p=uv(n);
    float lod=clamp(log2(220./(radius*viewport.y*max(.16,mu)))-.74,0.,5.);
    vec3 ground=textureLod(mars,p,lod).rgb;
    float ridges=noiseAt(p*vec2(4.,2.))-.5;
    float fine=noiseAt(p*vec2(13.,6.))-.5;
    ground*=1.+.21*ridges+.14*fine;
    ground=pow(ground,vec3(1.47))*vec3(1.18,1.19,1.38);
    if(route==2)ground=mix(ground,ground.bgr,.56)*vec3(.78,1.05,1.42);
    float horizon=pow(1.-mu,3.8)*side;
    float shade=pow(max(0.,diffuse+.016*ridges),.69);
    rgb=vec3(.005,.008,.015)+ground*(vec3(.021,.028,.05)+shade);
    rgb+=dust*horizon*.32;
    rgb+=vec3(.51,.68,.95)*pow(1.-mu,7.)*side*side*.42;
  }
  float gap=abs(h-1.);
  rgb+=(dust*.29*exp(-gap*78.)+vec3(.64,.77,1.)*.62*exp(-gap*291.))*side;
}
// Separate ground, night emission and moving weather. The limb is measured in projected radii.
void world(inout vec3 rgb,vec3 d,vec3 axis,float radius,vec3 sun,float longitude,float tilt,bool polar){
  float b=dot(axis,d);
  if(b<0.)return;
  vec3 edge=b*d-axis;
  float h=length(edge)/radius;
  float gap=h-1.;
  vec3 tangent=normalize(edge);
  float rim=polar?.40:.72;
  vec3 gas=vec3(.12,.48,1.);
  if(h<1.) {
    vec3 n=normalize(d*(b-radius*sqrt(1.-h*h))-axis);
    float mu=clamp(-dot(d,n),0.,1.);
    float sunDot=dot(n,sun);
    float day=smoothstep(-.19,.47,sunDot);
    float spec=pow(max(dot(reflect(d,n),sun),0.),70.);
    n.yz=turn(tilt)*n.yz;
    n.x=-n.x;
    n.xz=turn(longitude+seconds*.0038)*n.xz;
    vec2 p=uv(n);
    float lod=clamp(log2(490./(radius*viewport.y*max(.13,mu)))-.75,0.,4.);
    vec3 ground=textureLod(earth,p,lod).rgb;
    vec2 weather=p+vec2(.13+seconds*.00051,0.);
    float vapor=textureLod(cloud,weather,max(0.,lod-.6)).r;
    float wisps=textureLod(cloud,weather*vec2(3.,2.)+vec2(.07,seconds*.00017),0.).r;
    float shade=textureLod(cloud,weather+vec2(.0013,-.0012),lod).r;
    float cloudiness=min(.94,pow(vapor,.82)*(.91+.42*wisps));
    float land=smoothstep(-.13,.007,ground.r-ground.b);
    vec3 ocean=vec3(.009,.058,.17)+spec*vec3(.94,.77,.48);
    vec3 terrain=mix(ocean,ground*vec3(.92,1.04,1.13),land)*(1.-shade*.78);
    float emission=textureLod(night,p,lod).r;
    // A higher-resolution Black Marble crop keeps coastal lights legible in low orbit.
    vec2 local=(p*vec2(13500.,6750.)-vec2(4950.,1180.))/vec2(4096.,2048.);
    vec2 blend=smoothstep(vec2(0.),vec2(.045),min(local,1.-local));
    float highRes=textureLod(coast,local,max(0.,lod-.33)).r;
    emission=mix(emission,highRes+.067,blend.x*blend.y);
    vec3 cities=vec3(1.,.61,.3)*pow(smoothstep(.094,.93,emission),.66)*1.38;
    vec3 ice=vec3(.84,.9,1.)*(.92+.19*wisps);
    vec3 albedo=mix(terrain,ice,cloudiness);
    vec3 irradiance=vec3(.015,.035,.075)+vec3(.154,.19,.285)*(.69+.54*rim);
    irradiance+=mix(vec3(1.,.59,.39),vec3(.87,.92,1.),day)*smoothstep(-.16,.65,sunDot);
    rgb=albedo*irradiance+cities*(1.-day)*(1.-.68*cloudiness);
    rgb+=gas*vec3(.46,.79,1.)*pow(1.-mu,2.4)*(.12+rim*.88);
    if(polar){
      float a=sin(p.x*39.+.1*seconds)+.38*sin(p.x*91.);
      float stripe=abs(p.y-.21-a*.019);
      rgb+=vec3(.02,1.,.64)*exp(-stripe*93.)*(.45+.4*wisps)*(1.-day);
    }
  }
  float g=abs(gap);
  rgb+=gas*rim*(1.05*exp(-g*157.)+.25*exp(-g*24.));
  rgb+=vec3(.63,.86,1.)*exp(-g*495.)*rim;
  if(!polar)rgb+=vec3(1.,.48,.19)*exp(-abs(gap+.001)*370.)*pow(rim,5.);
  if(polar && gap>-.025 && gap<.19){
    float x=atan(tangent.x,tangent.y)+seconds*.009;
    float base=.012+.012*sin(9.*x)+.004*sin(38.*x+.34*seconds);
    float altitude=gap-base;
    float rays=noiseAt(vec2(x*.24,seconds*.002))+noiseAt(vec2(x*.9,seconds*.005))*.32;
    vec3 curtain=mix(vec3(.025,.87,.57),vec3(.31,.14,.56),smoothstep(.005,.084,altitude));
    rgb+=curtain*exp(-abs(altitude)*(altitude>0.?28.:224.))*smoothstep(.12,.76,rays)*1.35;
  }
}
void main() {
  vec2 screen=(gl_FragCoord.xy-.5*viewport)/viewport.y;
  float aspect=viewport.x/viewport.y;
  float narrow=1.-smoothstep(.60,1.33,aspect);
  if(cinematic && aspect<=1.2) narrow=max(narrow,1.-smoothstep(1.05,1.3,aspect));
  float a=smoothstep(.01,.99,time), b=smoothstep(1.,2.,time), c=smoothstep(2.,3.,time);
  float sweep=sin(PI*a);
  float launch=sin(PI*b);
  bool eclipse=route==1, polar=route==2;
  float direction=eclipse?-1.:1.;
  float roll=direction*((polar?.39:.205)*sweep-.245*launch+.095*c)+pointer.x*.012;
  // A continuous orbital frame for the stars, planet textures, terminator
  // and ring plane. Return to the original heading as we exit each encounter.
  float around=cinematic ? azimuth : 0.;
  float lap=cinematic ? direction*(1.34*a+1.79*b+.88*c)+around : 0.;
  if(cinematic) roll+=direction*(.135*sin(2.*PI*a)-.21*sin(2.*PI*b)+.28*sin(PI*c));
  vec3 d=normalize(vec3(screen,-1.11));
  d.xy=turn(roll)*d.xy;
  d.yz=turn(.018*pointer.y+.004*sin(.153*seconds))*d.yz;
  d.xz=turn(pointer.x*.034+.007*sin(.125*seconds))*d.xz;
  float yaw=direction*(-.39+1.04*a+1.24*b+.36*c)+seconds*.00078;
  float pitch=mix(polar?.11:-.048,.25,a)-.45*b+.37*c;
  vec3 rgb=sky(d,yaw+lap,pitch,direction*((polar?.46:-.65)+.26*a+.88*b));
  if(time>.63){
    float arrive=smoothstep(1.17,1.99,time);
    float size=mix(.0001,mix(.308,.147,narrow),arrive);
    float x=mix(-.245*aspect,-.196*aspect,arrive)*(1.-narrow);
    float y=mix(.035,.185*narrow,arrive)+.12*launch;
    vec3 axis=normalize(vec3(x*(1.-c),y*(1.-c)-.87*c,-1.));
    float orbit=(polar?-1.:1.)*(.93*arrive+1.18*c);
    if(cinematic){
      orbit+=lap-direction*3.13;
      axis.xy=turn(.39*sin(orbit)*launch+.5*sin(PI*c))*axis.xy;
    }
    vec3 source=normalize(vec3(.92,.44,-.29+(cinematic?sin(orbit)*.65:orbit*.36)));
    destination(rgb,d,axis,mix(size,.55,c),source,.47+orbit,.37+.31*c);
  }
  if(time<1.97){
    // Approach the illuminated face, pass below/above the ring plane and bank away.
    float enter=smoothstep(.019,.96,time);
    float outArc=smoothstep(1.06,1.87,time);
    float arc=direction*(-.89*(1.-enter)+outArc*1.41);
    float x=mix(.53*aspect,.228*aspect,enter)*(1.-narrow)+outArc*.39;
    float y=mix(-.28,.21*narrow,enter)+.145*sweep-.17*outArc;
    float size=mix(.003,mix(.25,.122,narrow),enter)+outArc*.38;
    vec3 axis=normalize(vec3(x,y,-1.));
    axis.xz=turn(2.04*outArc*outArc)*axis.xz;
    float opening=(polar?.56:.252)-.35*(1.-enter)+outArc*(polar?.38:-.66);
    float bank=(eclipse?.37:-.36)+arc*.59;
    if(cinematic){
      float follow=lap-direction*1.34;
      arc+=follow;
      bank+=.32*sin(follow);
      opening+=.28*(cos(follow)-1.);
      axis.xy=turn(.24*sin(arc)*sweep-.23*sin(PI*outArc))*axis.xy;
    }
    if(time>.03){
      giant(rgb,d,axis,size,arc,opening,bank);
      vec2 moonOffset=vec2(-1.35,1.04);
      if(cinematic) moonOffset=turn(.32*sin(arc))*moonOffset;
      vec3 sat=normalize(axis+vec3(size*moonOffset,0.));
      rock(rgb,d,sat,size*.094,normalize(vec3(-.94,.37,-.31)),arc);
    }
  }
  if(time<.84){
    // Limb-relative light keeps the sunrise attached as altitude and aspect change.
    float exitArc=smoothstep(.055,.91,time);
    float radius=(polar?.879:.78)+.066*sweep;
    float angle=asin(radius)+mix(eclipse?.296:.094,1.43,exitArc);
    vec3 axis=vec3(0.,-sin(angle),-cos(angle));
    axis.xy=turn((polar?-.21:.07)-.69*sweep)*axis.xy;
    vec3 side=normalize(cross(axis,vec3(0,1,0)));
    vec3 up=cross(side,axis);
    float bearing=mix(.292,.034,narrow)-.94*exitArc;
    float delta=asin(radius)+.004;
    vec3 sun=axis*cos(delta)+(up*cos(bearing)+side*sin(bearing))*sin(delta);
    if(eclipse) {
      vec3 disc=normalize(vec3(-.31*aspect*(1.-narrow)+2.35*exitArc,.19+.032*narrow+.87*exitArc,-1.));
      float rad=mix(.106,.066,narrow)+exitArc*.09;
      float gap=abs(length(cross(d,disc))-rad);
      rgb+=vec3(1.,.46,.17)*(.5*exp(-gap*41.)+.95*exp(-gap*207.)+.14*exp(-gap*9.));
      rock(rgb,d,disc,rad,disc,0.);
      vec3 off=vec3(.87,.48,0.);
      rgb+=flare(d,disc*sqrt(1.-rad*rad)+rad*normalize(off-disc*dot(off,disc)),.64);
    }else{
      vec3 m=normalize(vec3(-.261*aspect-.91*exitArc,.216+.047*narrow+.45*exitArc,-1.));
      rock(rgb,d,m,mix(.032,.023,narrow)+sweep*.068,normalize(vec3(.84,-.25,-.58)),.3+.38*exitArc);
    }
    vec3 light=polar?normalize(vec3(.36,-.37,-1.)):sun;
    world(rgb,d,axis,radius,light,(polar?-2.09:-2.92)+.98*exitArc+lap,.71+.22*sweep,polar);
    if(!polar&&!eclipse)rgb+=flare(d,sun,1.-smoothstep(.02,.51,exitArc));
  }
  rgb*=1.-.16*smoothstep(.21,1.,length(screen));
  rgb+=.009*(hash(gl_FragCoord.xy)-.5);
  color=vec4(rgb,1.);
}
