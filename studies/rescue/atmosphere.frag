precision highp float;
varying vec3 ray;
uniform sampler2D milky,weather,surface,lights,storm,belts,volume;
uniform vec3 terra,giant,pole,sun;
uniform float time,clock,night,turn,haze,altitude,field,px;
uniform mat3 localView;
const float PI=3.14159265;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
vec2 uv(vec3 n){return vec2(atan(n.x,-n.z)/6.283185+.5,acos(clamp(n.y,-1.,1.))/PI);}
vec3 pin(vec2 p,float scale){
 vec2 cell=floor(p*scale);
 vec2 f=fract(p*scale)-.18-.64*vec2(hash(cell+2.),hash(cell-2.));
 float l=dot(f,f);
 float w=clamp(scale*px*.78,.038,.15);
 float e=pow(max(0.,(hash(cell)-.77)*4.3478),2.6);
 return e*mix(vec3(.43,.64,1.),vec3(1.,.84,.58),hash(cell+5.))*(exp(-l/(w*w))*1.6+.12*exp(-l*52.));
}
vec3 sky(vec3 d){
 vec3 v=d;
 v.xy=rot(.45)*v.xy;
 v.yz=rot(.12)*v.yz;
 vec2 p=uv(v);
 vec2 st=(p-.5)*vec2(1.,2.73)+.5;
 float border=1.-smoothstep(.38,.495,abs(st.y-.5));
 vec3 base=texture2D(milky,st).rgb;
 vec2 a=p*vec2(2.,1.)*PI;
 vec3 stars=pin(a,69.)+.36*pin(a,164.);
 vec3 dust=pow(max(base-.014,vec3(0.)),vec3(2.48))*border;
 return vec3(.0006,.0014,.0034)+.186*stars+dust*mix(vec3(.49,.65,1.1),vec3(.27,.73,.94),night);
}
vec3 starLight(vec3 d,vec3 source){
 vec2 diff=(localView*(d-source)).xy;
 float distance=length(d-source);
 vec3 core=vec3(1.,.81,.5)*min(48.,.00024/(.000001+distance*distance));
 float glow=.34*exp(-8.*distance)+1.6*exp(-57.*distance);
 float streak=exp(-710.*abs(diff.y)-6.*abs(diff.x));
 return (core+vec3(1.,.47,.15)*glow+vec3(.96,.67,.4)*streak*.6)*mix(vec3(1.),vec3(.28,.92,1.7),night);
}
// All planet intersections are in units of the corresponding body's radius.
// Separate cloud and surface coordinates give the weather layer real parallax.
void earth(inout vec3 rgb,vec3 d){
 float b=dot(d,terra);
 if(b<=0.) return;
 vec3 h=b*d-terra;
 float gap=length(h)-1.;
 vec3 L=normalize(vec3(-.44,.55,-.84));
 float rim=.33+.67*max(0.,dot(normalize(h),L));
 if(gap<0.){
   vec3 n=normalize(h-d*sqrt(max(0.,1.-dot(h,h))));
   vec3 q=n;
   q.yz=rot(.82)*q.yz;
   q.x=-q.x;
   q.xz=rot(-2.87+.00047*clock+.012*time)*q.xz;
   vec2 p=uv(q);
   vec3 albedo=texture2D(surface,p).rgb;
   float land=smoothstep(-.135,-.007,albedo.r-albedo.b);
   float emission=texture2D(lights,p).r;
   float mu=clamp(-dot(n,d),0.,1.);
   float k=dot(n,L);
   float day=smoothstep(-.13,.37,k);
   vec2 cloud=p+vec2(.13+clock*.00016,.00048/max(.15,mu));
   float v=texture2D(weather,cloud).r;
   float w=texture2D(weather,cloud*vec2(3.2,2.)).r;
   float shade=texture2D(weather,cloud+vec2(.0013,-.0012)).r;
   float water=pow(max(0.,dot(reflect(d,n),L)),54.);
   vec3 base=mix(vec3(.003,.022,.079)+water*vec3(.95,.62,.34),albedo*albedo,land);
   vec3 terrain=mix(base*(1.-shade*.68),vec3(.71,.81,1.)*(.72+.48*w),clamp(pow(v,.91)*(.91+.72*w),0.,1.));
   vec3 city=vec3(1.,.46,.11)*pow(smoothstep(.072,.91,emission),1.4)*1.32;
   rgb=terrain*(vec3(.049,.082,.146)+day*vec3(1.,.82,.67)*max(.23,k))+city*(1.-day)*(1.-v*.71);
   rgb+=vec3(.036,.16,.55)*pow(1.-mu,3.)*rim;
 }
 vec3 halo=mix(vec3(.025,.19,.99),vec3(.019,.55,.5),night);
 rgb+=halo*rim*(1.55*exp(-abs(gap)*155.)+.23*exp(-abs(gap)*32.));
 rgb+=vec3(.79,.89,1.)*exp(-abs(gap)*570.)*rim;
 if(night>.5&&gap>-.028&&gap<.17){
   float a=atan(h.x,h.z);
   float y=gap-.024-.016*sin(a*8.)-.006*sin(a*34.+clock*.34);
   vec2 s=vec2(a*.58,clock*.004);
   float curtain=smoothstep(.32,.68,texture2D(storm,s).r+.2*texture2D(storm,s*vec2(9.,2.)).g);
   rgb+=mix(vec3(.018,.83,.44),vec3(.087,.043,.66),smoothstep(.0,.072,y))*exp(-abs(y)*(y<0.?144.:34.))*curtain;
 }
}
float ring(float x,float fine){
 if(x<0.||x>1.)return 0.;
 float n=texture2D(storm,vec2(.39*x,.33)).r;
 float bands=.16*sin(x*85.)+.14*sin(x*264.)+fine*(.17*sin(1203.*x)+.09*sin(2068.*x));
 float y=(.42+.5*n+bands)*smoothstep(.0,.19,x)*(1.-smoothstep(.88,1.,x));
 y*=.055+.945*smoothstep(.017,.027,abs(x-.589));
 y*=.12+.88*smoothstep(.003,.008,abs(x-.834));
 return clamp(y,0.,.998);
}
void gas(inout vec3 rgb,vec3 d){
 float b=dot(d,giant);
 vec3 h=b*d-giant;
 float gap=length(h)-1.;
 vec3 base=mix(vec3(1.,.67,.39),vec3(.37,.84,1.),night);
 vec3 l=normalize(vec3(-.89,.43,.27));
 float hit=1000.;
 if(b>0. && gap<0.){
  hit=b-sqrt(max(0.,1.-dot(h,h)));
  vec3 n=normalize(hit*d-giant);
  float lat=dot(n,pole);
  vec3 east=normalize(cross(pole,vec3(1.,0.,0.)));
  vec3 q=vec3(dot(n,east),lat,dot(n,cross(east,pole)));
  q.xz=rot(.55+clock*.0036)*q.xz;
  vec2 p=uv(q);
  p.y=.071+.87*p.y;
  p.x+=.004*sin(lat*43.+clock*.021)+.0018*texture2D(storm,p*6.).r;
  vec3 paint=texture2D(belts,p).rgb;
  float turbulence=texture2D(storm,p*vec2(6.,12.)).r;
  paint=pow(paint,vec3(2.52))*(.74+.66*turbulence);
  paint=mix(paint*vec3(1.48,1.18,1.04),paint.bgr*vec3(.62,1.3,1.7),night);
  float shadowDistance=-lat/dot(l,pole);
  float shadow=shadowDistance>0.?ring((length(n+shadowDistance*l)-1.21)/1.17,.29):0.;
  float day=max(0.,dot(n,l));
  float rim=pow(1.-clamp(-dot(n,d),0.,1.),3.);
  rgb=paint*(vec3(.017,.025,.04)+day*(1.-.86*shadow))+base*day*rim*.31;
 }
 if(b>0.)rgb+=base*max(0.,dot(normalize(h),l))*.43*exp(-max(0.,gap)*88.)*smoothstep(-.04,.0,gap);
 float dist=dot(giant,pole)/dot(d,pole);
 if(dist>0.&&dist<hit) {
  vec3 g=dist*d-giant;
  float r=length(g);
  float f=1.-smoothstep(.0012,.012,dist*px/max(.01,abs(dot(d,pole))));
  float coverage=ring((r-1.21)/1.17,f);
  float side=dot(g,l);
  float shadow=side<0.?smoothstep(.92,1.07,length(g-l*side)):1.;
  float grit=.32+texture2D(storm,vec2(atan(g.z,g.x)*.02,r*1.35)).r*.54;
  float illumination=dot(-giant,pole)*dot(l,pole)<0.?.56:1.;
  rgb=mix(rgb,mix(base,vec3(.92,.9,.86),.47)*grit*(.029+shadow*illumination),coverage);
 }
}
// RG slices are one lattice step apart along Z, so the GPU interpolates XY.
float noise3(vec3 x){
 vec3 i=floor(x),u=fract(x);
 u=u*u*(3.-2.*u);
 vec2 p=i.xy+u.xy+vec2(37.,17.)*i.z;
 vec2 slices=texture2D(volume,(p+.5)/256.).rg;
 return mix(slices.r,slices.g,u.z);
}
float density(vec3 p){
 float shape=noise3(p*1.11)+.47*noise3(p*2.71)+.24*noise3(p*7.1)+.09*noise3(p*19.5);
 return clamp(shape-.64-.48*abs(p.y),0.,1.);
}
vec3 clouds(vec3 rayDir,vec3 rgb){
 vec3 d=localView*rayDir;
 vec3 light=normalize(vec3(-.165,.175,-1.));
 float beam=clamp(dot(d,light),.0,1.);
 vec3 cold=mix(vec3(.023,.081,.18),vec3(.008,.025,.086),night);
 vec3 warm=mix(vec3(1.,.55,.29),vec3(.25,.68,.85),night);
 vec3 background=mix(cold,warm*1.2,exp(-abs(d.y+.02)*6.)*.68);
 background+=warm*pow(beam,16.)*.31+warm*pow(beam,360.)*2.7;
 background+=starLight(d,light)*.53;
 vec3 scene=mix(rgb,background,haze);
 vec3 origin=vec3(clock*.028,altitude,field);
 float entry=max(0.,(altitude-2.)/max(-d.y,.001));
 if(altitude>2.&&d.y>0.)return scene;
 vec4 total=vec4(0.);
 float stepLength=.225;
 float pos=entry+.23*hash(gl_FragCoord.xy);
 for(int i=0;i<STEPS;i++){
    vec3 p=origin+d*pos;
    if(abs(p.y)<2.4){
      float rho=density(p);
      if(rho>.012){
        float scatter=clamp(2.7*(rho-density(p+light*.37)),.0,1.);
        vec3 col=mix(vec3(.012,.036,.086),warm*.93,clamp(.09+p.y*.22+.88*scatter,0.,1.));
        col+=warm*pow(beam,9.)*scatter*.95;
        col=mix(col,background,.5*smoothstep(3.,14.,pos));
        float a=(1.-exp(-rho*stepLength*2.3))*(1.-total.a);
        total+=a*vec4(col,1.);
        if(total.a>.988)break;
      }
    }
    pos+=stepLength;
    stepLength*=1.067;
 }
 return mix(scene,scene*(1.-total.a)+total.rgb,haze);
}
void main(){
 vec3 d=normalize(ray);
 vec3 rgb=sky(d);
 if(time<13.){
   earth(rgb,d);
   rgb+=starLight(d,sun);
 }
 if(time>4.) gas(rgb,d);
 if(haze>.001)rgb=clouds(d,rgb);
 rgb+=.00067*(hash(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(max(rgb,vec3(.0)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
