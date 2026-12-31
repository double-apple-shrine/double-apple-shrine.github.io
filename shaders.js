// Perspective is shared by the solid scene, the lantern halos and the falling snow.
export const cameraGL = `
uniform vec3 eye;
uniform mat3 view;
uniform vec2 lens;
uniform float clock;
vec4 project(vec3 p) {
  vec3 d = view * (p-eye);
  return vec4(d.xy / lens, d.z * 1.002 - .14, d.z);
}
`;
export const skyVertex = `
out vec3 ray;
void main() {
  vec2 uv = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  ray = vec3(uv*lens,1.) * view;
  gl_Position = vec4(uv,1.,1.);
}`;
export const skyFragment = `
in vec3 ray;
uniform sampler2D surface;
out vec4 frag;
void main() {
  vec3 d=normalize(ray);
  float y=max(0.,d.y);
  vec3 sky=mix(vec3(.93,.348,.213),vec3(.105,.17,.392),smoothstep(.078,.418,y));
  sky=mix(sky,vec3(.016,.021,.099),smoothstep(.224,.797,y));
  // The celestial sphere is fixed to the world, including the southern
  // seam. Both the tapered clouds and the moon use the existing grain map.
  vec3 moon=normalize(vec3(.278,.546,-1.));
  float radius=length(d-moon);
  float a=atan(d.x,d.z);
  vec2 sweep=vec2(a*.63661977,y*2.86);
  float cloud=textureLod(surface,sweep,0.).a;
  float belt=textureLod(surface,vec2(1.5,1.9)*sweep-vec2(.25,.41),0.).a;
  cloud=smoothstep(.445,.774,cloud*.83+belt*.34)*(.98-smoothstep(.19,.95,y));
  sky+=cloud*mix(vec3(.194,.09,.136),vec3(.051,.123,.204),smoothstep(.19,.52,y));
  vec2 star=d.xz/max(.1,y+.4)*119.;
  vec2 p=floor(star);
  float value=fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
  float lum=1.-smoothstep(.0,.16,length(fract(star)-.5));
  sky+=lum*step(.957,value)*.68*smoothstep(.12,.34,y)*(1.-.76*cloud);
  sky+=vec3(1.,.716,.32)*(.22*exp(-radius*5.8)+.54*exp(-radius*21.));
  sky+=vec3(1.,.87,.57)*.29*exp(-60.*max(0.,radius-.059));
  if(radius<.065){
    vec2 sil=(d.xy-moon.xy)*vec2(4.3,5.)+.48;
    float maria=.74*textureLod(surface,sil,0.).a+.26*textureLod(surface,3.*sil,0.).b;
    vec3 disk=mix(vec3(.991,.846,.623),vec3(1.,.981,.827),smoothstep(.26,.57,maria+.038));
    sky=mix(sky,disk,1.-smoothstep(.060,.063,radius));
  }
  // Tint the wisps nearest the moon, tapering to the violet horizon.
  float haze=smoothstep(.49,.82,.61*belt+.56*cloud);
  sky+=vec3(.22,.097,.071)*haze*(1.-smoothstep(.1,.54,radius));
  if(y<.29){
    // Snow forms a bright lip on the far ridge. No time-varying samples.
    float h=.16+.063*sin(9.*a)+.027*sin(29.*a)+.012*sin(53.*a);
    h+=(belt-.48)*.023;
    vec3 mountain=mix(vec3(.226,.205,.397),vec3(.575,.493,.672),smoothstep(h-.017,h+.005,d.y+.009*(belt-.5)));
    sky=mix(sky,mountain,1.-smoothstep(h,h+.004,d.y));
    h=.127+.052*sin(13.*a+2.)+.014*sin(45.*a);
    sky=mix(sky,vec3(.121,.172,.308),1.-smoothstep(h,h+.003,d.y));
  }
  frag=vec4(sky,1.);
}`;
export const sceneVertex = `
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 color;
layout(location=3) in vec2 uv;
out vec3 point;
out vec3 n;
out vec3 base;
out vec2 st;
flat out int kind;
uniform float ring;
uniform vec4 stand;
void main() {
  point=pos;
  if(color.a==20.) {
    float wind=sin(2.7*clock+uv.x)+.37*sin(6.1*clock+1.3*uv.x);
    point+=uv.y*wind*vec3(.009,.014,.029);
  }
  if(color.a==9.) point.xz=stand.xy+(uv.x-.5)*stand.zw;
  // A narrow group of vertices belongs to the bell cord.
  if (abs(pos.x)<.105 && abs(pos.z+6.357)<.105 && pos.y>1.26 && pos.y<2.67)
    point.x+=ring*max(2.67-pos.y,0.)*.12;
  n=normal; base=color.rgb/255.; kind=int(color.a); st=uv;
  // Prisms mark faces with a constant outward normal. Clipping their
  // hidden surfaces here avoids a second draw call per cell. Cards, cloth
  // and hand-built roof surfaces remain double-sided.
  if(uv.x==-1. && color.a!=11. && dot(normal,eye-point)<0.) gl_Position=vec4(2.,2.,2.,1.);
  else gl_Position=project(point);
}`;
export const cutoutFragment = `
in vec3 point;
in vec3 base;
in vec2 st;
flat in int kind;
uniform sampler2D writing;
uniform sampler2D priest;
uniform sampler2D cedars;
uniform sampler2D botany;
uniform sampler2D field;
out vec4 frag;
void main() {
  if(kind==10) {
    vec4 branch=texture(cedars,st);
    if(branch.a<.41) discard;
    float mist=smoothstep(5.,30.,length(eye-point));
    vec3 pine=branch.rgb*base;
    frag=vec4(mix(pine,vec3(.199,.275,.486),mist*.89),1.);
  } else if(kind==19) {
    vec4 leaf=texture(botany,st,-.24);
    if(leaf.a<.425)discard;
    float pool=texture(field,point.xz/48.+.5).r;
    vec3 col=leaf.rgb*base*(vec3(.728,.773,.91)+pool*vec3(.48,.234,.105));
    frag=vec4(mix(col,vec3(.13,.185,.32),.63*smoothstep(8.,31.,length(eye-point))),1.);
  } else if(kind==9) {
    vec4 texel=texture(priest,st,-.62);
    if(texel.a<.04) discard;
    vec3 paint=gl_FrontFacing ? (texel.rgb-.42*texel.a)*vec3(1.085,1.074,1.068)+.416*texel.a : vec3(.15,.085,.16)*texel.a;
    paint*=1.-.24*smoothstep(.37,.53,st.y);
    frag=vec4(paint,texel.a);
  } else {
    if(!gl_FrontFacing) discard;
    vec2 footprint=fwidth(st)*1024.;
    // Never average the thin strokes out of existence at a distance.
    float level=clamp(log2(max(1.,length(footprint)))-.75,0.,3.05);
    float ink=textureLod(writing,st,level).a;
    if(ink < .25) discard;
    frag=vec4(base*mix(.45,1.,smoothstep(.24,.76,ink)),1.);
  }
}`;
const crestGL = `// A pair of apples inside a gold circle, woven into the sanctuary curtain.
float crest(vec2 q) {
  float outline=abs(length(q)-.89)-.049;
  vec2 a=vec2(abs(q.x)-.344,q.y-.055);
  float fruit=length(a*vec2(1.05-0.25*a.y,1.))-.345;
  fruit+=.071*max(0.,1.-abs(a.x)*7.);
  vec2 b=a-vec2(.076,-.437);
  float leaf=length(vec2(.68*b.x-.56*b.y,1.2*b.x+1.57*b.y))-.148;
  float d=min(outline,min(fruit,leaf));
  float edge=max(.008,fwidth(d)*.58);
  return 1.-smoothstep(-edge,edge,d);
}
`;
export const sceneFragment = `
in vec3 point;
in vec3 n;
in vec3 base;
in vec2 st;
flat in int kind;
uniform sampler2D surface;
uniform sampler2D field;
out vec4 frag;
${crestGL}
void main() {
  vec3 v=eye-point;
  float dist=length(v);
  v/=dist;
  vec3 N=normalize(n);
  if(dot(v,N)<0.) N=-N;
  vec3 p=point;
  vec3 sun=normalize(vec3(-.46,.83,.31));
  vec2 loc=p.xz/48.+.5;
  vec3 m=texture(field,loc).rgb;
  float warm=m.r*clamp(1.15-abs(p.y-1.45)*.23,0.,1.);
  float ao=m.g*(1.-smoothstep(.04,1.,p.y));
  vec2 plane=abs(N.y)>.65 ? p.xz : vec2(p.x+p.z,p.y);
  vec3 pattern=texture(surface,plane*1.14).rgb;
  float grain=pattern.r;
  // Moonlight follows the same azimuth as the disk in the sky. Frost
  // breaks up its reflection on individual slabs without another texture.
  vec3 halfRay=normalize(v+vec3(.237,.466,-.853));
  float moon=max(0.,halfRay.y);
  moon*=moon; moon*=moon; moon*=moon; moon*=moon;
  vec3 light=vec3(.32,.33,.49)+max(0.,dot(N,sun))*vec3(.32,.36,.47);
  light+=warm*vec3(.61,.302,.14)*(.77+.23*N.z);
  float rim=pow(clamp(1.-dot(N,v),0.,1.),3.);
  vec3 col=base*light;
  if(kind==2) {
    col*=.78+.19*grain+.245*pattern.b;
    col+=vec3(.092,.051,.016)*warm*(.63+.81*grain);
    if(p.y<.036 && N.y>.68) {
      float shift=.63*pattern.b+.41*grain-.504;
      vec2 hit=p.xz-v.xz*(1.36+shift*1.82)/max(.115,v.y);
      float reflection=textureLod(field,(hit+vec2(shift*.68,shift))/48.+.5,.14).b;
      float frost=smoothstep(.4,.88,pattern.b+.24*grain);
      col*=.875+.086*pattern.b;
      col+=vec3(.96,.47,.158)*(.76+.32*frost)*reflection*(.42+.62*rim);
      col+=vec3(.073,.095,.173)*rim*(.22+frost);
      col+=vec3(.105,.155,.224)*moon*moon*(.18+.81*frost)*(.54+.55*pattern.b);
    }
  }
#ifndef COURTYARD
  if(kind==6) {
    // Broad shoulder light, a small hard glint and reflected vermilion
    // from the offering trays. The second light is the warm paper lantern.
    float key=max(dot(N,normalize(v+vec3(-.69,.72,.18))),0.);
    float fill=max(dot(N,normalize(v+vec3(.82,.53,.24))),0.);
    float up=dot(N,sun);
    vec3 skin=mix(vec3(.31,.36,.48),vec3(1.23,1.14,.87),smoothstep(-.72,.86,up));
    float blush=smoothstep(-.28,.74,N.y);
    col=base*(skin+.11*warm+.084*(grain-.46));
    col+=vec3(.125,.032,.018)*blush+vec3(.34,.285,.45)*rim;
    col+=vec3(1.,.84,.56)*(.41*pow(key,32.)+.23*pow(fill,42.));
    col+=vec3(.92,.91,.83)*smoothstep(.987,.999,key);
    col+=vec3(.25,.106,.045)*smoothstep(.755,.905,pattern.b);
    col+=vec3(.23,.112,.042)*warm*smoothstep(.24,.8,-N.y);
    // Only the wish tree carries peel coordinates. Mip filtering blends
    // the lenticels back into the skin at a distance.
    if(st.x>0.) {
      vec3 peel=texture(surface,st*vec2(.35,.18)+p.xz*.09).rgb;
      float flecks=smoothstep(.79,.95,peel.r);
      col+=vec3(.28,.25,.142)*flecks+vec3(.16,.105,.03)*(peel.b-.5);
      col+=base*vec3(.045,.12,.05)*(1.-blush);
    }
  }
  if(kind==21) {
    // Cut green glass. A lit waterline and lantern reflections keep the
    // silhouette legible against the lacquer, even on a small screen.
    float h=st.y, facet=cos(150.796*st.x);
    float top=smoothstep(.133,.144,h);
    vec3 glass=mix(vec3(.014,.27,.25),base,.45+.24*cos((h-.043)*16.)+.082*facet);
    glass=mix(glass,vec3(.027,.199,.221),.58*top);
    float key=max(0.,dot(N,normalize(v+vec3(-.89,.48,.47))));
    float fill=max(0.,dot(N,normalize(v+vec3(.87,.37,.31))));
    col=glass*(.84+.18*warm+.19*N.y)+vec3(.23,.63,.62)*rim;
    col+=vec3(.27,.56,.48)*(1.-smoothstep(.001,.006,abs(h-.14)));
    col+=vec3(.82,1.,.97)*(.92*pow(key,59.)+.55*pow(fill,94.));
    vec2 mark=vec2((st.x-.5)*14.5,(.157-h)*13.6);
    col=mix(col,vec3(1.,.819,.4),crest(mark));
  }
  if(kind==16) {
    float bulb=clamp(dot(N,v),0.,1.);
    col=base*(.56+.52*bulb)+vec3(.38,.24,.095)*bulb*bulb;
  }
  if(kind==11) {
    // Twisted straw on the curved cylindrical surface, with a subdued
    // highlight where neighbouring strands meet.
    float weave=st.x+3.*st.y, blend=1.-smoothstep(.2,.88,fwidth(weave));
    float twist=cos(weave*6.28318);
    float ridges=.96+blend*(.19*twist-.15*pow(.5-.5*twist,4.));
    col=base*(light+.11)*ridges*(.87+grain*.23);
  }
  if(kind==12) {
    float fold=cos(25.133*st.x);
    float mark=crest((st-vec2(.5,.485))*vec2(3.12,3.13));
    float band=step(.927,st.y)*step(st.y,.948)+step(.967,st.y);
    col=mix(base,vec3(1.,.854,.59),max(mark,band));
    col*=vec3(.81,.89,1.)*(.78+.28*warm+.165*fold+.06*grain);
    col*=.72+.28*smoothstep(.0,.38,st.y);
  }
  if(kind==13) {
    float rib=st.y*17.;
    float line=(1.-smoothstep(.07,.13,abs(fract(rib)-.5)))*(1.-smoothstep(.16,.65,fwidth(rib)));
    float badge=crest(vec2((fract(st.x*2.+.5)-.5)*6.35,(st.y-.5)*4.73));
    col=base*(1.17-.48*pow(abs(st.y-.5)*2.,2.)+.033*grain);
    col=mix(col,vec3(.33,.095,.056),max(line*.35,badge*.91));
  }
#endif
  if(kind==5) {
    col=base*(vec3(.23,.31,.496)+max(dot(N,sun),0.)*vec3(.244,.256,.281));
    float dusk=warm*(.89+.27*pattern.b);
    col+=dusk*vec3(.52,.308,.118)+.031*grain+.041*pattern.b;
    col+=vec3(.092,.14,.187)*moon*(.42+.68*pattern.b)*max(0.,N.y);
    col+=vec3(.102,.114,.129)*smoothstep(.872,.987,grain);
    col+=vec3(.031,.049,.083)*rim;
  }
  if(kind==20) col=base*(.78+.16*warm+.08*grain+.08*N.y);
  if(kind==7) {
    float radius=length(p.xz-vec2(-4.,2.544));
    float wave=radius*39.-clock*3.9+.26*(grain-.5);
    float crest=pow(.5+.5*cos(wave),6.)*(1.-smoothstep(.25,.87,radius));
    float glint=.08*sin(p.y*52.+clock*8.)+.05*grain;
    if(p.y>.915) col=base*(.82+glint)+.25*rim;
    else {
      col=vec3(.055,.325,.413)*(.85+.12*sin(wave))+.12*grain;
      col+=vec3(.37,.54,.54)*(.68*rim+crest)+vec3(.2,.11,.05)*warm;
      col+=vec3(.43,.51,.53)*(1.-smoothstep(.016,.083,radius));
    }
  }
  col*=1.-.8*ao;
  if(kind!=13) col=col/(1.+max(col-.78,vec3(0.))*.76);
  float fog=smoothstep(9.5,39.,dist);
  col=mix(col,vec3(.169,.239,.427),fog*.86);
  frag=vec4(col,1.);
}`;
// Only used when the renderer has detected slow movement. Keep the same
// lighting map, geometry and text, but shade fruit and stone with fewer
// per-pixel operations. The full materials return with the settled frame.
export const motionFragment=`
in vec3 point;
in vec3 n;
in vec3 base;
in vec2 st;
flat in int kind;
uniform sampler2D field;
uniform sampler2D surface;
out vec4 frag;
${crestGL}
void main(){
  vec3 v=eye-point;
  float dist=length(v);
  vec3 N=(dot(v,n)<0.)?-n:n;
  vec3 sun=vec3(-.46,.83,.31);
  vec2 m=texture(field,point.xz/48.+.5).rg;
  float warm=m.r*clamp(1.15-abs(point.y-1.45)*.23,0.,1.);
  float shade=max(dot(N,sun),0.);
  vec3 col=base*(vec3(.32,.33,.49)+shade*vec3(.32,.36,.47)+warm*vec3(.61,.302,.14)*(.77+.23*N.z));
  if(kind==2) {
    col+=vec3(.087,.048,.014)*warm;
    if(point.y<.036 && N.y>.68) {
      vec2 hit=point.xz-v.xz*(1.36/max(.5,v.y));
      col=col*.94+vec3(.54,.245,.088)*textureLod(field,hit/48.+.5,2.).b;
    }
  }
  else if(kind==5) col=base*(vec3(.24,.33,.53)+shade*vec3(.24,.24,.23))+warm*vec3(.51,.30,.114)+.04;
  else if(kind==6) {
    float shine=max(dot(N,normalize(v/dist+sun)),0.);
    shine*=shine;shine*=shine;shine*=shine;shine*=shine;
    col=base*(vec3(.648,.599,.72)+.5*shade+vec3(.159,.102,.062)*warm);
    col+=vec3(1.,.83,.61)*shine*shine+.023;
  } else if(kind==21) col=base*(.51+.43*shade)+.024;
  else if(kind==7) col=base*.79+vec3(.12,.11,.12);
  else if(kind==11) col*=1.07+.18*cos(6.283*(st.x+3.*st.y));
  else if(kind==12) {
    float badge=crest((st-vec2(.5,.485))*vec2(3.12,3.13));
    col=mix(base,vec3(.94,.81,.57),max(badge,step(.936,st.y)*step(st.y,.962)))*(.68+.18*warm);
  } else if(kind==13) {
    float badge=crest(vec2((fract(st.x*2.+.5)-.5)*6.35,(st.y-.5)*4.73));
    col=mix(base*1.09,vec3(.33,.095,.056),badge*.91);
  }
  else if(kind==16) col=base+.1;
  col*=1.-.8*m.g*(1.-smoothstep(.04,1.,point.y));
  col=min(col,vec3(.83))+.54*max(col-.83,vec3(0.));
  frag=vec4(mix(col,vec3(.169,.239,.427),smoothstep(9.5,39.,dist)*.86),1.);
}`;
export const dustVertex = `
layout(location=0) in vec4 source;
layout(location=1) in float delay;
uniform float lotAge;
out float amount;
out float ember;
uniform float pointScale;
void main(){
  vec3 p=source.xyz;
  ember=step(0.,source.w);
  if(ember<.5){
    p.y=mod(p.y-clock*(.48+fract(source.w)*.54),10.);
    p.x+=.41*sin(clock*.66+p.z+p.x);
  } else {
    p+=normalize(eye-p)*.4;
  }
  vec4 projected=project(p);
  gl_Position=projected;
  float pulse=0.;
  if(delay>=0. && lotAge>=delay){
    float t=lotAge-delay;
    pulse=smoothstep(0.,.38,t)*(1.-.83*smoothstep(.41,1.24,t));
  }
  float size = ember>.5 ? 1.95+1.36*pulse : .041;
  gl_PointSize=clamp(abs(source.w)*size*pointScale/max(.5,projected.w),1.,ember>.5 ? 420.:5.);
  amount=(1.+1.65*pulse)*(1.-smoothstep(2.,22.,projected.w))*min(1.,projected.w*2.);
}`;
export const dustFragment = `
in float amount;
in float ember;
out vec4 frag;
void main(){
  float d=length(gl_PointCoord-.5)*2.;
  if(d>=1.)discard;
  if(ember>.5) frag=vec4(1.,.41,.08,.41*pow(1.-d,3.)*amount);
  else frag=vec4(.8,.89,1.,(.9-d*.85)*amount);
}`;

// A thin translucent arc just in front of the omikuji eaves. World-space
// vertices let the player look away, with the same depth test as the snow.
export const bowVertex = `
out vec2 ribbon;
void main(){
  float u=float(gl_VertexID/2)/48.;
  float across=float(gl_VertexID%2)-.5;
  float a=(1.-u)*3.141593;
  vec2 pos=vec2(4.65,2.30)+vec2(cos(a),sin(a))*(vec2(1.34,1.16)+.35*across);
  gl_Position=project(vec3(pos,-2.61));
  ribbon=vec2(u,across);
}`;
export const bowFragment = `
in vec2 ribbon;
uniform float lotAge;
out vec4 frag;
void main(){
  float u=ribbon.x, v=ribbon.y;
  float reveal=smoothstep(-.28,.05,(lotAge-.56)*.86-u);
  float tail=1.-smoothstep(2.06,3.8,lotAge);
  float feather=1.-smoothstep(.11,.5,abs(v));
  vec3 band=.54+.46*cos(6.283*(1.08*v+vec3(-.37,-.043,.231)));
  float tips=smoothstep(0.,.09,min(u,1.-u));
  frag=vec4(band,reveal*tail*feather*tips*.62);
}`;

export const appleVertex = `
layout(location=0) in vec4 source;
uniform float pointScale;
out float opacity;
flat out int green;
void main() {
  vec3 p=source.xyz;
  p.y=mod(p.y-clock*(.29+fract(source.w)*.32),10.);
  p.x+=.42*sin(clock*.63+p.z+p.x);
  vec4 projected=project(p);
  gl_Position=projected;
  float depth=projected.w;
  float unit=clamp(pointScale*.024,5.,13.);
  gl_PointSize=clamp(.31*pointScale/max(1.,depth),unit,2.3*unit);
  opacity=.94*smoothstep(.8,2.4,depth)*(1.-smoothstep(12.,23.,depth));
  green=gl_VertexID & 1;
}`;
export const appleFragment = `
in float opacity;
flat in int green;
out vec4 frag;
void main() {
  vec2 p=gl_PointCoord*2.-1.;
  vec2 q=p-vec2(0.,.13);
  q.x*=1.+.14*q.y;
  q.y-=.11*exp(-26.*q.x*q.x);
  float r=length(q*vec2(1.28,1.43));
  vec3 c;
  if(r<1.) {
    c=green==1 ? vec3(.52,.94,.10) : vec3(1.,.125,.155);
    c*=1.-.23*q.y-.25*r*r;
    c+=vec3(.78,.76,.59)*(1.-smoothstep(.05,.25,length(q+vec2(.32,.23))));
  } else {
    vec2 l=p-vec2(.37,-.70);
    if(length(vec2(.89*l.x-.45*l.y,.45*l.x+.89*l.y)/vec2(.36,.16))<1.)
      c=vec3(.58,.88,.17);
    else if(abs(p.x+.19*p.y)<.086 && p.y<-.26 && p.y>-.97)
      c=vec3(.56,.29,.09);
    else discard;
  }
  frag=vec4(c,opacity);
}`;
