#version 300 es
precision highp float;
uniform vec2 viewport,look;
uniform float time,clock,latitude;
uniform bool veil;
uniform sampler2D earth,galaxy,storms,night,cloud,bands,moon,coast;
out vec4 color;

const float PI=3.14159265;
mat2 turn(float a){ float c=cos(a), s=sin(a); return mat2(c,s,-s,c); }
vec2 uv(vec3 n){return vec2(atan(n.x,-n.z)*.15915494+.5, acos(clamp(n.y,-1.,1.))*.31830989);}
float grain(vec2 p){
 vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float noiseAt(vec2 xy){return textureLod(storms,xy,0.).r;}
float ease(float a,float b){return smoothstep(a,b,time);}
float pulse(float c,float w){float v=(time-c)/w;return exp(-v*v);}
float sat(float v){return clamp(v,0.,1.);}
float peak(float v){return exp(-v*v);}
vec3 ray(vec2 p){return normalize(vec3(p,-1.));}

// A second, much dimmer population of point sources occupies the gaps in the panorama.
vec3 stars(vec2 p, float rate){
 vec2 cell=floor(p*rate);
 float magnitude=grain(cell);
 vec2 d=fract(p*rate)-.24-.52*vec2(grain(cell+.74),grain(cell-1.6));
 float w=clamp(rate*.68/viewport.y,.023,.13);
 float sq=dot(d,d);
 float e=pow(sat((magnitude-.74)/.26),4.);
 return mix(vec3(.57,.74,1.),vec3(1.,.85,.64),grain(cell-4.))*e*
 (.52*exp(-sq/(w*w))+.038*exp(-sq*53.));
}
vec3 sky(vec3 d,float roll,float pan){
 d.xy=turn(roll)*d.xy;
 d.yz=turn(.067+.27*sin(pan*.76))*d.yz;
 d.xz=turn(pan+clock*.00055)*d.xz;
 vec2 p=uv(d);
 vec2 st=(p-.5)*vec2(1.,2.73)+.5;
 float v=1.-smoothstep(.405,.50,abs(st.y-.5));
 vec3 base=textureLod(galaxy,st,0.).rgb;
 float l=max(base.r,base.b);
 vec3 dust=base*smoothstep(.017,.33,l)*v;
 vec2 a=p*vec2(2.,1.)*PI;
 vec3 tint=veil?vec3(.62,.95,1.08):vec3(.9,.91,1.);
 return vec3(.005,.011,.021)+tint*dust*.64+stars(a,78.)+.49*stars(a,199.);
}
vec3 sunlight(vec3 d,vec3 sun,vec3 tint,float exposure){
 float r=length(d-sun);
 vec2 f=d.xy-sun.xy;
 float falloff=.32*exp(-8.*r)+.77*exp(-37.*r)+.015/(.001+r)*exp(-7.*r);
 float line=exp(-710.*abs(f.y)-5.8*abs(f.x));
 float star=exp(-1300.*abs(f.y-.47*f.x)-41.*r)+exp(-1400.*abs(f.y+.8*f.x)-54.*r);
 return exposure*(tint*falloff+mix(tint,vec3(.72,.86,1.),.65)*(.34*line+.31*star+.45*exp(-r*85.)));
}

// Multiple luminous sheets at different altitudes. Each footpoint follows the incidence angle
// of the sight line at the horizon, with folds advected along the local tangent.
vec3 aurora(float angle,float height,float drift){
 vec3 c=vec3(0.);
 float base=angle+clock*.0055+drift;
 for(int i=0;i<5;i++){
   float z=float(i)/4.;
   float x=base+.014*sin(3.*base+clock*.1)*z+.024*z+height*(.37-.52*base);
   float n=noiseAt(vec2(x*.34+z*.13,.47+.004*clock));
   float m=noiseAt(vec2(x*1.41,.84-.003*clock+z*.023));
   float f=noiseAt(vec2(x*3.1+z*.001,.31+.002*clock));
   float curl=.009*sin(x*31.+.21*clock)+.013*sin(11.*x-.18*clock)
             +.018*sin(5.*x+z)+.0035*sin(71.*x+.25*clock)+.002* sin(126.*x-.4*clock);
   float floorY=.023+.023*z+curl*(1.48-z*.54)+.013*(n-.5);
   float alt=height-floorY;
   float reach=.043+.124*n+.024*sin(7.*x+clock*.17);
   float density=exp(-abs(alt)*(alt>0.?2.4/reach:151.));
   float link=noiseAt(vec2(x*3.1+z*.01,clock*.00094+.16));
   float ribs=(.12+.91*m+.42*f)*smoothstep(.15,.71,n+.20*m)*(.62+.82*link);
   float gaps=.54+.38*cos(x*8.6+.23*clock+z*2.7);
   vec3 tint=mix(vec3(.15,.91,.61),vec3(.18,.56,.64),smoothstep(.002,.047,alt));
   tint=mix(tint,vec3(.61,.29,.68),smoothstep(.041,.125,alt));
   c+=tint*density*ribs*gaps*(.63-.27*z);
 }
 return c*smoothstep(-.032,.002,height)*(1.-smoothstep(.16,.27,height));
}

void home(inout vec3 rgb,vec3 d,vec3 axis,float radius,vec3 sun,float longitude,float tilt,float light,float curtains){
 float b=dot(axis,d);
 vec3 edge=b*d-axis;
 float h=length(edge)/radius;
 float gap=(acos(clamp(b,-1.,1.))-asin(radius))*.71;
 vec3 tangent=normalize(edge);
 float rim=.48+.51*sat(dot(tangent,sun));
 float px=1./viewport.y;
 vec3 gas=mix(vec3(.15,.43,1.),vec3(.12,.58,.9),curtains*.69);
 if(h<1.&&b>0.){
    vec3 n=normalize(d*(b-radius*sqrt(1.-h*h))-axis);
    float mu=clamp(-dot(d,n),0.,1.);
    float sunDot=dot(n,sun);
    float day=smoothstep(-.17,.37,sunDot);
    float spec=pow(max(dot(reflect(d,n),sun),0.),114.);
    n.yz=turn(tilt)*n.yz;
    n.x=-n.x;
    n.xz=turn(longitude+clock*.0016)*n.xz;
    vec2 p=uv(n);
    float lod=clamp(log2(385.*px/(radius*max(.13,mu)))-.72,0.,4.);
    vec3 ground=textureLod(earth,p,lod).rgb;
    vec2 weather=p+vec2(.13+clock*.00019,.0005/max(.18,mu));
    float vapor=textureLod(cloud,weather,max(0.,lod-.6)).r;
    float wisps=textureLod(cloud,weather*vec2(3.1,2.4)+vec2(.07,clock*.00012),0.).r;
    float shade=textureLod(cloud,weather+vec2(.0013,-.0012),lod).r;
    float cloudiness=min(.94,pow(vapor,.87)*(.78+.46*wisps));
    float land=smoothstep(-.13,.007,ground.r-ground.b);
    vec3 ocean=vec3(.017,.054,.107)+spec*vec3(.74,.67,.59);
    vec3 terrain=mix(ocean,ground*vec3(.76,.88,1.0),land)*(1.-shade*.81);
    float emission=textureLod(night,p,lod).r;
    vec2 local=(p*vec2(13500.,6750.)-vec2(4950.,1180.))/vec2(4096.,2048.);
    vec2 blend=smoothstep(vec2(0.),vec2(.045),min(local,1.-local));
    float fine=textureLod(coast,local,max(0.,lod-.33)).r;
    emission=mix(emission,fine+.045,blend.x*blend.y);
    // Street-level variations are locked to the ground, not the display.
    float cityDetail=noiseAt(p*vec2(23.,12.));
    float glint=noiseAt(p*vec2(57.,29.));
    float windows=grain(floor(p*vec2(73052.,36526.)));
    float lightMap=pow(smoothstep(.115,.99,emission),1.18);
    vec3 cities=vec3(1.,.701,.43)*lightMap*1.53*mix(.88,(.11+.9*windows)*(.19+cityDetail*glint*2.35),smoothstep(.07,.31,mu));
    vec3 ice=vec3(.83,.88,1.)*(.82+.31*wisps);
    vec3 albedo=mix(terrain,ice,cloudiness);
    vec3 irr=vec3(.052,.098,.179)+mix(vec3(1.,.68,.46),vec3(.93,.94,1.),day)*smoothstep(-.16,.65,sunDot);
    rgb=albedo*irr+cities*(1.-day)*(1.-.71*cloudiness);
    rgb+=gas*vec3(.45,.81,1.)*pow(1.-mu,3.8)*rim;
    rgb+=vec3(.12,.36,.53)*pow(1.-mu,2.)*.34*curtains;
 }
 float g=abs(gap);
 rgb+=gas*rim*(.81*exp(-g*195.)+.24*exp(-g*27.));
 rgb+=vec3(.71,.91,1.)*exp(-g*650.)*rim;
 rgb+=vec3(1.,.55,.29)*exp(-abs(gap+.001)*370.)*pow(rim,5.);
 if(gap>-.032&&gap<.27&&curtains>.002)
    rgb+=curtains*aurora(atan(tangent.x,tangent.y),gap,longitude*.4);
 rgb+=sunlight(d,sun,vec3(1.,.61,.32),light*smoothstep(.65,1.,light));
}

// Reveal the corona only on the far side of the silhouette. Tangential light on
// the last sliver of rock is antialiased in screen space, including during a pass.
void transit(inout vec3 rgb,vec3 d,vec3 axis,float r,float phase,float dir,float narrow){
 float b=dot(axis,d);
 if(b<=0.)return;
 vec3 n0=d*b-axis;
 float dist=length(n0);
 float gap=dist-r;
 vec3 east=normalize(cross(axis,vec3(0,1,0)));
 vec3 north=cross(east,axis);
 float theta=1.99-1.6*phase+.73*latitude+.21*look.x;
 vec3 v=cos(theta)*east*dir+sin(theta)*north;
 float sliver=.895-.14*pulse(24.,2.)+.205*pulse(26.9,1.3)+.28*latitude+.11*look.x*dir;
 vec3 sun=axis*sqrt(max(.01,1.-r*r*sliver*sliver))+v*(r*sliver);
 float eclipse=ease(13.,21.)*(1.-ease(29.,34.));
 float limb=max(0.,dot(normalize(n0),v));
 float px=.89/viewport.y;
 vec3 tint=veil?vec3(.64,.83,1.):vec3(1.,.68,.37);
 if(eclipse>.001){
   float width=r*.127;
   float halo=(.22+.78*limb)*exp(-abs(gap)/(width*1.78));
   float inner=.53*exp(-abs(gap)/(.016*r+.0004));
   float plumes=noiseAt(vec2(atan(n0.x,n0.y)*.53,gap*.12+clock*.0008));
   rgb+=tint*eclipse*((halo*(.48+.38*plumes)+inner)*(.23+.81*limb));
 }
 float fill=1.-smoothstep(-px,px,gap);
 if(fill>0.){
   vec3 n=normalize(d*(b-sqrt(max(0.,r*r-dist*dist)))-axis);
   vec3 lamp=normalize(mix(normalize(vec3(.84*dir,-.11,-.63)),sun,eclipse));
   float diffuse=max(0.,dot(n,lamp));
   n.yz=turn(.39)*n.yz;
   n.xz=turn(-.47+phase*.61+clock*.001)*n.xz;
   vec2 st=uv(n);
   vec3 stone=textureLod(moon,st,0.).rgb;
   float textureDetail=noiseAt(st*vec2(4.,2.));
   float spec=pow(diffuse,.7);
   vec3 shade=vec3(.005,.009,.014)+stone*(.014+1.5*spec*(.75+.53*textureDetail))*mix(vec3(1.),tint,.38);
   shade+=eclipse*tint*exp(-abs(gap)*300.)*.08;
   rgb=mix(rgb,shade,fill);
 }
 if(eclipse>.001){
   float strength=smoothstep(.886,1.027,sliver);
   rgb+=sunlight(d,sun,tint,eclipse*strength);
   rgb+=tint*(.48+limb*3.)*eclipse*exp(-abs(gap)*viewport.y*.97)*(.3+.7*limb);
 }
}

// Radial extinctions represent separate bands of orbiting dust. Limit the finer
// frequencies to the projected pixel footprint instead of flashing at grazing angles.
float lane(float r,float c,float width,float aa){
 return 1.-smoothstep(width-aa,width+aa,abs(r-c));
}
float ice(float r,float px){
 float a=max(.00031,px);
 float silk=1.-smoothstep(.0003,.003,a);
 float core=.31+.23*noiseAt(vec2(r*.71,.16))+.14*noiseAt(vec2(r*1.67,.51));
 float strands= (.12*sin(119.*r)+.08*sin(471.*r)+.046*sin(885.*r))*(1.-smoothstep(.002,.021,a));
 strands+=silk*(.082*sin(2022.*r)+.061*sin(3288.*r));
 float opacity=(core+strands)*smoothstep(.01,.27,r)*(1.-smoothstep(.74,.97,r));
 opacity*=1.-.86*lane(r,.62,.027,a);
 opacity*=1.-.71*lane(r,.41,.0036,a);
 opacity*=1.-.69*lane(r,.298,.012,a);
 opacity*=1.-.57*lane(r,.728,.0054,a);
 opacity+=.32*lane(r,.225,.0017,a)+.26*lane(r,.895,.001,a)+.35*lane(r,.976,.002,a);
 return sat(opacity);
}
void rings(inout vec3 rgb,vec3 d,vec3 axis,float r,float opening,float bank,float az){
 vec3 east=normalize(cross(axis,vec3(0,1,0)));
 vec3 north=cross(east,axis);
 vec3 pole=(cos(bank)*north+sin(bank)*east)*cos(opening)-axis*sin(opening);
 vec3 radial=normalize(cross(pole,-axis));
 vec3 front=cross(radial,pole);
 vec3 light=normalize(vec3(veil?.84-1.68*ease(46.,58.):- .84,.48+.4*pulse(52.,3.),-.41+.34*sin(az)));
 float b=dot(axis,d);
 vec3 edge=b*d-axis;
 float h=length(edge)/r;
 float hit=1000.;
 vec3 gold=veil?vec3(.77,.90,1.):vec3(1.,.81,.61);
 vec3 fog=veil?vec3(.11,.29,.45):vec3(.47,.238,.105);
 if(h<1.&&b>0.){
   hit=b-r*sqrt(1.-h*h);
   vec3 n=normalize(d*hit-axis);
   float mu=clamp(-dot(d,n),0.,1.);
   float lat=dot(n,pole);
   vec3 q=vec3(dot(n,radial),lat,-dot(n,front));
   q.xz=turn(-.37+az+.006*clock)*q.xz;
   vec2 st=uv(q);
   st.x+=.003*sin(33.*lat+clock*.036)+.004*noiseAt(st*4.+clock*.0009);
   st.y=.067+.865*st.y;
   vec3 map=textureLod(bands,st,0.).rgb;
   float albedo=dot(map,vec3(.31,.59,.1));
   float lanes=noiseAt(st*vec2(.52,3.8));
   vec3 paint=mix(vec3(.29,.206,.167),gold*1.07,albedo)+.35*(map-vec3(albedo));
   if(veil)paint=mix(vec3(.065,.13,.25),vec3(.55,.78,.9),albedo)+.51*(map.bgr-albedo);
   float density=noiseAt(st*vec2(1.5,9.3));
   paint*=.86+lanes*.21+density*.075;
   float denom=dot(light,pole);
   float offset=-lat/(denom+sign(denom)*.0001);
   float shadow=offset>0.?ice((length(n+light*offset)-1.19)/1.34,.009):0.;
   float day=smoothstep(-.16,.83,dot(n,light));
   float skim=pow(1.-mu,3.5);
   rgb=paint*(vec3(.024,.039,.059)+(.26+.78*sqrt(sat(dot(n,light))))*day*(1.-.93*shadow));
   rgb+=gold*skim*(day*.51+.018);
   rgb+=fog*.17*pow(1.-mu,1.8)*day;
 }else if(b>0.){
   float lit=max(.0,dot(normalize(edge),light));
   rgb+=fog*lit*exp(-abs(h-1.)*56.)*.63+gold*lit*exp(-abs(h-1.)*407.)*.56;
 }
 float cosine=dot(d,pole);
 float t=dot(axis,pole)/(cosine+.000001);
 if(t>0.&&t<hit){
   vec3 pos=(d*t-axis)/r;
   float distanceR=length(pos);
   if(distanceR>1.19&&distanceR<2.53){
     float x=(distanceR-1.19)/1.34;
     float width=t/(r*viewport.y*max(abs(cosine),.012));
     float alpha=ice(x,width*.63);
     float sun=dot(light,pos);
     float shadow=sun<0.?smoothstep(.973,1.033,length(pos-light*sun)):1.;
     float angle=atan(dot(pos,radial),dot(pos,front));
     float grainIce=(noiseAt(vec2(angle*.57+clock*.003,distanceR*2.7))-.44)*.14;
     vec3 dust=mix(gold,vec3(1.),.47)*(.82+.41*noiseAt(vec2(x*.34,.58))+grainIce);
     float trans=mix(.63,1.,smoothstep(-.12,.13,opening));
     rgb=mix(rgb,dust*(.046+shadow*trans*.94),alpha);
   }
 }
}

void main(){
 vec2 screen=(gl_FragCoord.xy-.5*viewport)/viewport.y;
 float aspect=viewport.x/viewport.y;
 float narrow=1.-smoothstep(.53,1.29,aspect);
 float dir=veil?-1.:1.;
 float s=ease(0.,19.),conjunction=ease(11.,31.),end=ease(45.,58.);
 float roll=dir*(.022+.197*sin(PI*s)-.34*ease(10.,23.)+.19*ease(21.,35.)+.18*pulse(44.,6.)) +look.x*.013+latitude*.2*(1.-ease(14.,19.));
 float pan=dir*(-.43+1.38*s+1.2*conjunction+1.12*ease(29.,54.))+latitude*.54;
 float focal=1.12-.094*pulse(10.,4.)-.09*pulse(32.,3.)-.18*pulse(47.,3.)+.09*end;
 float opening=1.-ease(.35,7.8);
 vec2 p=screen;
 // The two polished interfaces travel past the eye at different rates.
 // Sample the environment along the bent ray only once.
 vec2 pupil=screen-vec2(.024*look.x,.018*look.y);
 float aperture=mix(.661,.95,narrow)+ease(.45,8.)*.92;
 float lens=length(pupil*vec2(1.+2.34*narrow,1.14+.52*narrow))/aperture;
 float inside=1.-smoothstep(.999,1.001,lens);
 float coat=opening*(veil?.0:1.);
 float edge=pow(min(lens,1.),9.)*inside;
 p-=pupil*coat*(.010*pow(min(1.,lens),2.)+.047*edge);
 p+=look*vec2(.027,.016)+vec2(.0031*sin(clock*.32),.0025*cos(clock*.265));
 vec3 d=ray(p/focal);
 d.xy=turn(roll)*d.xy;
 vec3 rgb=sky(d,(veil?.36:-.76)+.49*s+conjunction*.49,pan);
 rgb*=.82+.18*ease(3.,16.);
 if(time>25.) {
   float enter=ease(25.,44.),crossing=ease(36.,52.),settle=ease(48.,58.);
   float scale=mix(1.,.45,narrow);
   float radius=(.003+.302*enter+.233*crossing-.268*settle)*scale;
   float x=(dir*(mix(.018,.19,enter)+.21*crossing)*(1.-settle)+.268*settle)*(1.-narrow)*min(aspect,2.1);
   float y=mix(-.045,(.15+.055*settle)*narrow,enter)+.03*sin(crossing*PI);
   vec3 center=ray(vec2(x,y));
   float inclination=mix(veil?-.37:.314,veil?.32:-.24,crossing)+.171*latitude;
   float bank=dir*(-.69+1.41*enter-.85*crossing-.46*settle+.27*latitude);
   rings(rgb,d,center,radius,inclination,bank,pan);
 }
 if(time<24.){
    float drop=ease(10.3,23.2);
    float radius=(veil?.88:.823)+.075*pulse(12.,6.4);
    float top=mix(veil?.163:.142,.006,ease(1.,11.))+1.64*drop;
    float a=asin(radius)+top;
    vec3 axis=vec3(0.,-sin(a),-cos(a));
    vec3 side=normalize(cross(axis,vec3(0,1,0)));
    vec3 up=cross(side,axis);
    float theta=dir*(mix(.36,.096,narrow)-.62*s);
    float delta=asin(radius)+.004+.028*sin(PI*s);
    vec3 sun=axis*cos(delta)+(up*cos(theta)+side*sin(theta))*sin(delta);
    float light=veil?.0:1.-ease(4.5,13.);
    float curtains=(veil?1.-ease(13.,21.):ease(5.,12.)*.75)*(1.-latitude*.44);
    home(rgb,d,axis,radius,mix(normalize(vec3(.21,-.37,-1.)),sun,light),
        (veil?-2.75:-2.92)+.48*s+latitude*.22,.71+.23*sin(s*PI),light,curtains);
 }
 if(time<36.){
    float e=ease(5.,24.),exitPass=ease(26.,35.);
    float phase=ease(8.,34.);
    float x=dir*((-.21*min(aspect,2.1)*(1.-.73*narrow))*(1.-e)-2.4*exitPass*exitPass);
    float y=(.207+.056*narrow)*(1.-e)+.065*e+.17*exitPass;
    float size=mix(.034+.135*e*e+.415*exitPass,.022+.096*e*e+.22*exitPass,narrow);
    transit(rgb,d,ray(vec2(x,y)),size,phase,dir,narrow);
 }
 if(coat>.001){
   vec2 norm=normalize(pupil*vec2(1.+2.34*narrow,1.14+.52*narrow)+.00001);
   float reflection=pow(max(.0,dot(norm,normalize(vec2(.73,-.69)))),5.);
   float reflection2=pow(max(.0,dot(norm,normalize(vec2(-.76,.66)))),7.);
   float w=max(.0008,1./viewport.y);
   rgb*=1.-coat*((1.-inside)*.72+.18*edge);
   float lip=abs(lens-1.);
   float rim=exp(-lip*27.)*.1+exp(-lip/w)*.65+exp(-abs(lens-1.012)*231.)*.16;
   float inner=abs(lens-.966+.02*dot(norm,look));
   vec3 warm=veil?vec3(.47,.99,.83):vec3(1.,.76,.48);
   vec3 tint=mix(vec3(.52,.72,.92),warm,reflection);
   float streak=(.116+.97*reflection+.62*reflection2);
   float polish=pow(max(0.,dot(norm,normalize(vec2(-.76-.12*look.x,-.56+.07*look.y)))),9.);
   vec3 tint2=vec3(.4,.6,.81);
   float glancing=pow(abs(norm.x),3.);
   rgb+=coat*(polish+.07*glancing)*tint2*(.68*exp(-lip/(1.6*w))+.24*exp(-abs(lens-1.026)*96.)+.15*exp(-abs(lens-.985)*155.));
   rgb+=coat*(reflection2+.23*glancing)*vec3(.64,.77,.94)*.14*exp(-abs(lens-1.043+.012*look.y)*142.);
   rgb+=coat*tint*peak((lens-.975)/.021)*.072*reflection;
   rgb+=coat*tint*streak*(rim+.15*exp(-inner/(2.*w))+.055*exp(-inner*50.));
 }
 // Soft shoulder rolls the broad highlights off without lifting black or blurring stars.
 rgb=max(rgb,vec3(0.));
 vec3 shoulder=1.-.23*exp(-max(rgb-.77,0.)/.23);
 rgb=mix(rgb,shoulder,step(vec3(.77),rgb));
 rgb*=1.-.18*smoothstep(.19,1.,length(screen));
 rgb+=.0028*(grain(gl_FragCoord.xy)-.5);
 color=vec4(rgb,1.);
}
