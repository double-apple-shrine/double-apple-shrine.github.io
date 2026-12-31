import { snowProps, snowKittens } from './snowplay.js';
import { makeMesh } from './mesh.js';

// Sound and rendering use the same metres in the shrine coordinate system.
export function catPlaces(distance) {
  return [[-.39,12.28],[.37,10.64+distance],[3.80,-2.84]];
}

// Original markings drawn onto the curved head, following the visiting
// ダブアポ in てつこといっしょ. No downloaded face texture. Coordinates are mm.
function tabbyFace() {
  const map=document.createElement('canvas');
  map.width=map.height=512;
  const ctx=map.getContext('2d');
  ctx.scale(1.28,1.28);
  const dark='#371d21',milk='#fff2df',berry='#ca404d';
  function path(data,c,w=0) {
    const p=new Path2D(data);
    if(w) {
      ctx.lineWidth=w;ctx.lineCap='round';ctx.strokeStyle=c;ctx.stroke(p);
    } else {ctx.fillStyle=c;ctx.fill(p)}
  }
  const spot=(x,y,rx,ry,c)=>{
    ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
  };
  ctx.fillStyle=milk;ctx.fillRect(0,0,400,400);
  path('M0 0H177 Q214 60 211 116 L197 98Q204 121 203 138L193 126 Q191 148 171 172 Q157 195 136 203 Q99 225 60 229 L84 232 Q56 238 20 241 L32 250 0 241Z',berry);
  path('M0 0H146Q184 49 181 109 Q170 86 154 84Q169 93 174 116Q141 89 104 117Q67 141 43 151L56 137L0 156Z','#a32538');
  path('M0 177Q47 175 112 128L102 143Q150 115 184 145 Q149 135 117 157L128 156Q44 221 0 208Z','#992639');
  path('M0 220Q27 225 68 207L59 218 Q107 188 121 189Q82 218 20 225Z','#921f2e');
  path('M0 154Q69 128 98 106Q62 151 0 166ZM70 194Q120 144 155 150Q121 157 70 194Z','#f67370');
  path('M221 0L230 68Q257 88 257 123L265 111Q275 136 310 144L300 132Q333 158 400 165V0Z','#a6b44c');
  path('M250 0Q282 48 289 101L293 89Q307 128 355 128L343 119L400 132V0Z','#708437');
  path('M284 30Q316 105 400 99V0Z','#b5c254');
  // Almond-shaped eyes with a dark upper rim, amber iris and two catchlights.
  for(const s of [-1,1]) {
    ctx.save();ctx.translate(200+72*s,186);ctx.scale(s,1);
    path('M-40 3 Q-12 -43 42 -20 L50 -23 Q47 -15 40 -11 Q28 32 -6 28 Q-26 27 -40 3Z',dark);
    const inner='M-34 4Q-8 -29 35 -15 Q25 25 -3 23 Q-21 23 -34 4Z';
    ctx.save();
    ctx.clip(new Path2D(inner));
    ctx.fillStyle='#fff6da';ctx.fillRect(-42,-32,86,70);
    const iris=ctx.createLinearGradient(0,-19,0,23);
    iris.addColorStop(0,'#814021');iris.addColorStop(.55,'#e29737');iris.addColorStop(.94,'#ffdf81');
    spot(-1,-5,28,30,'#51221a');spot(-1,-4,25,27,iris);
    for(let j=1;j<9;j++) {
      const a=j*.34;
      spot(-1+Math.cos(a)*20,Math.sin(a)*20-4,1.6,3,'#fff09685');
    }
    spot(-5,-8,14,22,'#2c171d');
    spot(-3-7*s,-8,5.3,5.1,'#fffef6');spot(6*s,7,2.6,2.9,'#fffada');
    ctx.restore();
    path('M-36 2Q-7 -31 38 -15',dark,4.5);

    path('M-34 15Q-19 26 -6 28L-32 28Z',s>0?'#dfb8ab':'#fa7671');
    ctx.restore();
  }
  // A scalloped cream blaze, tapering cheek stripes, muzzle and nose.
  path('M18 250Q52 242 118 211L108 220L156 206Q131 227 62 244L81 245Q40 252 20 268Z','#d34651');
  path('M44 270Q91 243 150 231L101 249L124 246L59 268L87 255Z','#d84e58');
  for(const s of [-1,1]) {
    ctx.save();ctx.translate(200,221);ctx.scale(s,1);
    path('M5 19Q38 -6 81 8L68 13L104 11Q83 48 53 52L11 44Z','#fff6e9');
    path('M0 15Q4 33 26 34Q42 35 54 22','#412025',2.85);
    for(const [x,y] of [[64,14],[76,20],[58,24]])spot(x,y,1.6,1.6,'#ba806b');
    ctx.restore();
  }
  path('M185 224Q198 218 215 224Q214 230 200 239Q186 232 185 224Z','#8b3f3e');
  path('M188 224Q200 219 212 224Q209 226 201 234L193 227Z','#ec9683');
  spot(196,224,5,1.7,'#ffddc6');
  return map;
}

function kitten(walking) {
  const g=makeMesh(141000);
  const cream='#fff0dc', red='#cf414d', green='#abb555';
  const head=walking?.366:.46, snout=walking?.221:.096;
  const circle=2*Math.PI;
  const cap=(y,z,w,d)=>[y,z,w,d];
  function stack(x,profile,col,id,steps=12,muzzle=false) {
    g.loft(profile.map(([y,z,rx,rz])=>Array.from({length:steps},(_,i)=>{
      const a=i*circle/steps,c=Math.cos(a),s=Math.sin(a),u=rx*s;
      const bulge=muzzle && c>0 ? .038*Math.exp(-(((y-head+.045)/.042)**2+(u/.081)**2)) : 0;
      return [x+u,y,z+rz*c+bulge*c];
    })),col,id);
  }
  // Flattened forehead, full cheeks, rounded lower jaw and a projecting nose.
  const shape=[[-139,11,.05,.05],[-132,17,67,75],[-111,15,109,101],[-83,8,148,127],
    [-49,0,174,138],[-33,0,179,142],[-11,-2,177,148],[12,-4,173,150],
    [40,-5,164,146],[75,-9,149,135],[109,-9,120,113],[132,-6,91,86],
    [148,-3,54,51],[155,0,.05,.05]];
  stack(0,shape.map(r=>r.map((v,i)=>v*.001+(i===0?head:i===1?snout:0))),cream,2,26,true);
  for(const s of [-1,1]) {
    const pt=(x,y,z)=>[s*x*.001,head+y*.001,snout+z*.001];
    const coat=s<0?red:green;
    // A single gently cupped ear, rounded all the way to its tip.
    // Paint the pink inner ear and cream tuft on this surface in the
    // shader so they cannot float off the head or cross it in profile.
    const shell=[0,.19,.36,.52,.66,.78,.87,.94,.982,.99999].map(t=>{
      const width=.074*(1-t)**.68,depth=.085*(1-t)**.82;
      const center=.103+.045*t;
      return Array.from({length:14},(_,i)=>{
        const a=circle*i/14;
        const fold=.014*(1-t)*Math.max(0,Math.cos(a))**6;
        return [s*center+width*Math.sin(a),head+.042+.176*t,
          snout-.006+.018*t+depth*Math.cos(a)-fold];
      });
    });
    g.loft(shell,coat,1);
    for(let j=-1;j<=1;j++) {
      // A swept, tapered whisker has a silhouette even from the side.
      const points=[pt(61,-42+j*8,154),pt(115,-40+j*12,168),
        pt(159,-42+j*18,164),pt(204-Math.abs(j)*8,-51+j*25,145),pt(226-Math.abs(j)*10,-61+j*31,133)];
      const strands=points.map(([x,y,z],i)=>{
        const radius=[.00145,.00127,.00116,.00078,.00019][i];
        return [[x,y-radius,z+radius],[x,y+radius,z+radius],[x,y+radius,z-radius],[x,y-radius,z-radius]];
      });
      g.loft(strands,'#955d50',3);
    }
  }

  const headCount=g.positions.length/12;
  // A single continuous, curved tail. The rings follow its tangent.
  const curve=walking ?
    [[0,.235,-.161],[.019,.312,-.259],[.04,.424,-.324],[.063,.544,-.333],
      [.121,.62,-.338],[.193,.619,-.332],[.227,.565,-.322]] :
    [[-.02,.103,-.109],[.116,.08,-.17],[.196,.062,-.134],[.217,.057,-.017],
      [.196,.051,.097],[.149,.047,.171],[.126,.046,.215]];
  const tail=[];
  for(let i=0;i<curve.length-1;i++)for(let j=0;j<4;j++){
    const t=j/4;
    tail.push(curve[i].map((_,k)=>{
      const at=n=>curve[Math.max(0,Math.min(curve.length-1,i+n))][k];
      const a=at(-1),b=at(0),c=at(1),d=at(2);
      return b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(-a+3*b-3*c+d)));
    }));
  }
  tail.push(curve.at(-1));
  const tube=tail.map(([x,y,z],i)=>{
    const d=tail[Math.min(i+1,tail.length-1)].map((c,j)=>c-tail[Math.max(0,i-1)][j]);
    const [a,b,c]=d.map(k=>k/Math.hypot(...d));
    const u=walking?[-b,a,0]:[-c,0,a], [l,m,n]=u.map(k=>k/Math.hypot(...u));
    const v=[b*n-c*m,c*l-a*n,a*m-b*l];
    const r=(walking && i<7?.057-.011*i/7:.046)*(i===24?.003:i===23?.62:i===22?.92:1);
    return Array.from({length:10},(_,idx)=>{
      const turn=idx*circle/10,co=Math.cos(turn),si=Math.sin(turn);
      return [x+r*(l*co+v[0]*si),y+r*(m*co+v[1]*si),z+r*(n*co+v[2]*si)];
    });
  });
  g.loft(tube,'#a7b652',9);
  // Draw the head, ears, whiskers and tail as one range while the cat rests.
  const movingCount=g.positions.length/12;
  // Chest, flanks and haunches taper into individual broad paws. Each pair of
  // diagonal feet shares a gait phase and the shoulders stay on the torso.
  if(walking) {
    stack(0,[[.146,0,.001,.02],[.149,.015,.078,.18],[.18,.012,.112,.243],
      [.246,.002,.133,.267],[.31,0,.116,.236],[.349,-.011,.078,.204],[.37,0,.004,.082]],cream,8,20);
    stack(0,[[.137,.158,.05,.075],[.21,.183,.118,.092],[.26,.173,.132,.113],[.339,.169,.105,.102],[.392,.178,.06,.058]],cream,11,14);
  } else {
    stack(0,[[.029,-.053,.064,.068],[.061,-.053,.128,.143],[.125,-.042,.152,.165],
      [.202,-.027,.147,.157],[.26,-.005,.14,.152],[.313,.027,.139,.146],
      [.378,.05,.126,.115],[.44,.06,.096,.096],[.48,.055,.061,.055]],cream,8,18);
  }
  for(const s of [-1,1]) {
    const fore=walking?(s<0?4:5):0, hind=walking?fore+2:0;
    const leg=(x,z,id,back)=>{
      const joint=back?-.035:0;
      stack(x,[
        cap(.031,z,.041,.037),cap(.073,z-.009,.036,.041),
        cap(.103,z+joint,.042,.048),cap(.146,z+(back?-.022:-.013),back?.053:.042,back?.066:.055),
        cap(.193,z+(back?.012:-.014),back?.067:.054,back?.086:.058),
        cap(walking?.263:.306,z-.021,.049,.056),cap(walking?.292:.338,z-.019,.017,.021),cap(walking?.296:.342,z-.019,.001,.001)
      ],cream,id,10);
      stack(x,[[.001,z+.013,.045,.057],[.014,z+.024,.055,.071],[.043,z+.021,.052,.063],
        [.065,z+.002,.037,.042],[.073,z,.022,.022]],cream,id,12);
      for(const t of [-1,1])g.ell(x+t*.028,.023,z+.061,.023,.022,.029,'#fff4df',id,8,4);
      g.ell(x,.025,z+.067,.023,.024,.031,'#fff4df',id,8,4);
    };
    leg(s*.053,walking?.189:.141,fore,false);
    if(walking) leg(s*.071,-.162,hind,true);
    else {
      g.ell(s*.102,.119,-.031,.079,.121,.125,cream,8,12,7);
      g.ell(s*.121,.043,.04,.052,.042,.083,cream,0,10,5);
    }
  }
  // The colour shader shades a soft contact patch; discard outside the ellipse.
  const w=.397,d=walking?.493:.397;
  g.patch([-w,.003,-d],[-w,.003,d],[w,.003,d],[w,.003,-d],'#312436',10);
  return {data:g.positions,movingCount,headCount};
}

export const catVertex=`
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 color;
layout(location=3) in vec2 uv;
layout(location=4) in float perch;
uniform vec4 pet;
uniform vec2 gait;
uniform vec4 glance;
out vec3 fur;
out vec3 loc;
out vec3 norm;
out vec3 towards;
flat out int part;
flat out float walking;
void main(){
  part=int(color.a);
  walking=step(.5,glance.x);
  vec3 p=pos, N=normal;
  loc=pos;
  fur=color.rgb;
  if(part>=16) {
    norm=N;
    towards=eye-p;
    gl_Position=project(p);
    return;
  }
  // One pair, drawn together in the cat pass. A shadow stays on the snow.
  if(part>=12) {
    vec4 fruit=(part==12||part==14)?pet:glance;
    if(fruit.y<0.) {gl_Position=vec4(2.,2.,2.,1.);return;}
    if(part<14) {
      float c=cos(fruit.w), s=sin(fruit.w);
      mat2 turn=mat2(c,s,-s,c);
      p.xy=turn*p.xy;
      N.xy=turn*N.xy;
      p.y+=fruit.y;
    } else loc.y=fruit.y;
    p.xz+=fruit.xz;
    norm=N;
    towards=eye-p;
    gl_Position=project(p);
    return;
  }
  if(part>=1 && part<=3) {
    vec3 pivot=mix(vec3(0.,.460,.096),vec3(0.,.366,.221),walking);
    p-=pivot;
    loc=p;
    float s=sin(glance.y), c=cos(glance.y);
    mat2 yaw=mat2(c,-s,s,c);
    s=sin(glance.z); c=cos(glance.z);
    mat2 lift=mat2(c,-s,s,c);
    float tilt=.43*glance.y-.023;
    mat2 roll=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt));
    p.xy=roll*p.xy; N.xy=roll*N.xy;
    p.yz=lift*p.yz; N.yz=lift*N.yz;
    p.xz=yaw*p.xz; N.xz=yaw*N.xz;
    p+=pivot;
  }
  if(part>=4 && part<=7) {
    float t=gait.x + (part==4 || part==7 ? 0. : 3.14159);
    float w=gait.y*(1.-smoothstep(.035,.252,p.y));
    p.z+=w*sin(t)*.079;
    p.y+=w*max(0.,cos(t))*.046;
    p.x+=sign(p.x)*w*.008*cos(t);
  } else if(part==9) {
    float w=walking*smoothstep(.31,.63,p.y);
    p.x+=glance.w*w;
    p.y+=abs(glance.w)*(1.-walking)*smoothstep(.102,.243,p.z)*.83;
  } else if(part==10) fur=vec3(gait,step(.01,perch));
  else p.y+=.009*gait.y*sin(gait.x*2.);
  float a=pet.z;
  mat3 rot=mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a));
  norm=rot*N;
  vec3 world=rot*p*pet.w+vec3(pet.x,perch+.001,pet.y);
  towards=eye-world;
  gl_Position=project(world);
}`;

export const catFragment=`
in vec3 fur;
in vec3 loc;
in vec3 norm;
in vec3 towards;
flat in int part;
flat in float walking;
uniform sampler2D muzzle;
out vec4 frag;
// One translucent plane per animal. Move each soft patch with its paw
// and reduce the contact shadow as the foot lifts from the stone.
float pool(vec2 p,vec2 size){
  vec2 q=p/size;
  float k=max(0.,1.-dot(q,q));
  return k*k;
}
void main(){
  if(part>=16) {
    float light=max(0.,dot(normalize(norm),normalize(vec3(-.39,.75,.59))));
    frag=vec4(fur*(part==16?1.:.64+.46*light),1.);
    return;
  }
  if(part>=14) {
    float a=.76*pool(loc.xz,vec2(.19))*(1.-smoothstep(.08,.68,loc.y));
    if(a<.005) discard;
    frag=vec4(.08,.06,.15,a);
    return;
  }
  if(part>=12) {
    vec3 n=normalize(norm),L=normalize(vec3(-.39,.75,.59));
    float shine=pow(max(0.,dot(n,normalize(L+normalize(towards)))),32.);
    frag=vec4(fur*(.60+.48*max(0.,dot(n,L)))+vec3(.98,.9,.74)*shine,1.);
    return;
  }
  if(part==10){
    vec2 p=loc.xz;
    float pad=fur.z;
    vec2 shape=vec2(.352,mix(.346,.496,walking))*(1.-.289*pad);
    float shade=.62*pool(p-vec2(-.027,.021),shape);
    float contact=0.;
    for(int i=0;i<2;i++){
      float side=i==0?-1.:1.;
      float travel=-side*fur.y*sin(fur.x)*.079;
      float lift=fur.y*max(0.,-side*cos(fur.x));
      vec2 front=p-vec2(side*.053,mix(.172,.217,walking)+travel);
      vec2 rear=p-vec2(side*mix(.109,.07,walking),mix(.024,-.15,walking)-travel);
      float f1=pool(front,vec2(.105,.146))*(1.-.63*lift);
      float f2=pool(rear,vec2(.121,.158))*(1.-.63*fur.y*max(0.,side*cos(fur.x)));
      contact=max(contact,max(f1,f2));
    }
    contact=max(contact,(1.-walking)*pool(p-vec2(.154,.078),vec2(.127,.232)));
    float alpha=shade+(1.-shade)*contact*.85;
    if(pad>.5)alpha*=1.-smoothstep(.217,.25,length(p));
    if(alpha<.005) discard;
    frag=vec4(.042,.024,.09,alpha);
    return;
  }
  vec3 c=fur;
  vec3 N=normalize(norm);
  vec3 V=normalize(towards);
  float occl=1.;
  if(part==1) {
    float t=clamp((loc.y-.042)/.176,0.,1.);
    float dx=(abs(loc.x)-.103-.045*t)/(.074*pow(max(.0001,1.-t),.68));
    float mask=1.-smoothstep(.57,.76,abs(dx)+.08*t);
    mask*=smoothstep(.021,.035,loc.z+.015*t)*smoothstep(.109,.181,t)*(1.-smoothstep(.79,.88,t));
    float plume=.403-.24*dx+.145*abs(fract(dx*2.45)*2.-1.);
    vec3 pink=mix(vec3(1.,.664,.586),vec3(.661,.232,.244),.69*t+.14*dx);
    c=mix(c,mix(pink,vec3(.994,.891,.809),1.-smoothstep(plume,plume+.021,t)),mask);
    float band=.81+.19*smoothstep(-.44,-.31,sin((t+abs(dx)*.063)*19.));
    c*=mix(band,1.,smoothstep(-.025,.022,loc.z));
    occl=.73+.29*smoothstep(.14,.84,t);
  }
  if(part==2){
    vec2 face=vec2(.5)+loc.xy*vec2(2.5,-2.5);
    vec3 cheek=texture(muzzle,face).rgb;
    float comb=.004*cos(301.*loc.y)+.008*sin(122.*loc.y+loc.x*28.);
    float ridge=loc.x+.019*sin(26.*loc.y+14.*loc.z)+.037*loc.z+comb;
    vec3 back=mix(vec3(.805,.217,.262),vec3(.64,.71,.29),smoothstep(-.009,.012,ridge));
    float hair=sin(loc.y*85.+loc.z*20.-2.12*cos(loc.x*31.)+.28*sin(loc.x*266.));
    back*=.707+.293*smoothstep(-.51,.42,hair);
    float parting=.014+.021*smoothstep(-.041,.135,loc.y);
    float border=loc.y+.045*abs(loc.x)+.006*sin(loc.x*201.);
    back=mix(c,back,smoothstep(-.078,-.046,border)*smoothstep(.0,.005,abs(ridge)-parting));
    c=mix(back,cheek,smoothstep(-.075,.021,loc.z));
    occl=1.-.16*smoothstep(.05,.14,-loc.y);
  }
  if(part==8 || (part>=6 && part<=7 && loc.y>.118)){
    float h=loc.y, side=abs(loc.x);
    float stop=mix(-.005,.078,walking)+smoothstep(.18,.311,h)*.064;
    float edge=.008*sin(h*110.+loc.z*21.)+.0026*sin(365.*h);
    // The markings sit over the round shoulder and flank.
    float red=smoothstep(.19,.213,h+.184*side)*smoothstep(-.12,-.071,loc.z+edge)
         *(1.-smoothstep(stop,stop+.012,loc.z+edge));
    float green=1.-smoothstep(-.072,-.01,loc.z+edge+.014);
    float stripe=.71+.29*smoothstep(-.72,-.51,sin(86.*h-24.*loc.z+31.*side+1.72*sin(loc.z*28.)+.24*sin(h*376.+side*8.)));
    c=mix(c,vec3(.665,.71,.29)*stripe,green*smoothstep(.098,.145,h+.112*side));
    c=mix(c,vec3(.86,.248,.31)*stripe,red);
    float bib=loc.z-.10*side;
    float tuft=abs(fract(54.*loc.x+2.*h)-.5)*.044+abs(loc.x)*.33;
    float throat=.282-.085*walking+tuft;
    float collar=smoothstep(throat,throat+.009,h)*smoothstep(.072,.145,bib);
    c=mix(c,c*vec3(.89,.824,.824),collar);
  }
  if(part==9) {
    float d=mix(atan(loc.z,loc.x),loc.y*5.+loc.x*4.,walking);
    c*=.65+.35*smoothstep(-.61,.08,cos(d*10.+loc.x*11.+loc.y*10.));
  }
  if(part==0 || part>=4) {
    occl*=.67+.33*smoothstep(.0,.064,loc.y);
    occl*=1.-.29*smoothstep(.215,.342-.072*walking,loc.y)*smoothstep(.025,.12,loc.z);
    if(part==8 || part==11) occl*=1.-.21*smoothstep(.015,.094,loc.z)*smoothstep(.117,.291,loc.y);
    if(part==0||(part>=4&&part<=7))occl*=.81+.19*smoothstep(.0,.036,abs(loc.x));
  }
  float light=max(0.,dot(N,normalize(vec3(-.39,.75,.59))));
  float rim=abs(dot(N,V));
  vec3 lit=c*(vec3(.672,.61,.677)+vec3(.387,.406,.327)*light);
  lit+=vec3(.096,.052,.016)*max(0.,N.z);
  lit*=occl;
  if(part==3)lit=mix(lit,c,.79);
  if(part!=3) {
    // Soft ink at the outline, a cool edge on the moonlit side.
    lit+=vec3(.125,.142,.17)*(1.-smoothstep(.06,.51,rim))*smoothstep(.13,.55,N.y);
    lit*=.38+.62*smoothstep(.015,.278,rim);
  }
  frag=vec4(lit,1.);
}`;

// The cushion is only as wide as the curled tail. Let the pair land
// beside the crate, clear of the paw prints and the stone path.
function windfalls(buffer) {
  const g=makeMesh(25000);
  for(let i=0;i<2;i++) {
    const start=g.positions.length;
    // Scale the existing medium-detail offering to a 12.3 cm radius.
    g.apple(0,0,0,.2,i===0);
    const points=g.positions;
    for(let j=start;j<points.length;j+=12) {
      for(let k=0;k<3;k++)points[j+k]*=.123/.2;
      points[j+9]=12+i;
    }
    g.patch([-.19,-.024,-.19],[-.19,-.024,.19],[.19,-.024,.19],[.19,-.024,-.19],'#000000',14+i);
  }
  return {vao:buffer(g.positions,[3,3,4,2]),count:g.positions.length/12};
}

function landing(gl,location,age,second) {
  // Drop under gravity, bounce once on soft snow, then roll to a stop.
  // The different delays leave room for the first fruit to roll ahead.
  const t=age-(second?.60:.25);
  if(t<0) return gl.uniform4f(location,0,-1,0,0);
  const fall=.61;
  const bounce=Math.max(0,t-fall);
  const lift=t<fall ? 4.9*(fall*fall-t*t) : Math.max(0,4.9*bounce*(.21-bounce));
  const remaining=Math.max(0,1-bounce/.61)**2;
  const x=(second?4.595:4.266)+.157*remaining;
  const angle=1.29*remaining;
  const height=.08+lift+.016*Math.sin(angle);
  gl.uniform4f(location,x,height,second?-2.531:-2.61,angle);
}

// The approach and sound still use the same path. The head and
// tail are posed separately and have a fixed resting pose in calm mode.
export function shrineCats(gl,pipeline,buffer,texture) {
  const program=pipeline(catVertex,catFragment);
  texture(6,0,tabbyFace());
  const models=[false,true].map(walking=>{
    const {data,movingCount,headCount}=kitten(walking);
    return {movingCount,headCount,vao:buffer(data,[3,3,4,2]),count:data.length/12};
  });
  let distance=0,lastTime=null;
  let fruit,props;
  // Measured in active seconds, per cat. Re-entering the view, resizing
  // and taking a photo must not restart the arrival.
  const ages=[-1,-1,-1,-1];
  function update(camera,time,reduce,basis,fov,apples) {
    const firstFrame=lastTime==null;
    const dt=firstFrame?0:Math.max(0,Math.min(.25,time-lastTime));
    lastTime=time;
    const close=Math.hypot(camera.x-.37,camera.z-12.14);
    const approaching=close<2.6 && camera.z>13.3;
    const old=distance;
    if(reduce) distance=1.47;
    else if(close>5.3) distance=0;
    else if(approaching) distance=Math.min(1.47,distance+dt*.78);
    const walking=!reduce && distance!==old && distance>0 && distance<1.47;
    if(!apples) ages.fill(-1);
    else if(reduce || firstFrame) ages.fill(3);
    else for(let i=0;i<ages.length;i++) if(ages[i]>=0) ages[i]=Math.min(3,ages[i]+dt);
    const stage=camera.snowStage??0;
    const visible=[];
    let live=false;
    function place(which,index,[x,z],yaw,size,walk=false,perch=0,peek=false) {
      const dx=x-camera.x,dz=z-camera.z;
      const height=perch+.37-camera.y;
      const depth=basis[2]*dx+basis[5]*height+basis[8]*dz;
      // Include the paired fruit and the pawprints near a frame edge.
      const margin=apples && which===2 ? 1.45 :
        which===3 && stage ? Math.hypot(1,fov[0])*1.16 : 0;
      if(depth<-.6-margin || depth>10+margin ||
         Math.abs(dx*basis[0]+dz*basis[6])>depth*fov[0]+.66+margin ||
         Math.abs(dx*basis[1]+height*basis[4]+dz*basis[7])>depth*fov[1]+.71+margin)return;
      // Store distant animals with the scenery. Only nearby, visible
      // cats need a moving head and tail, and a writable depth layer.
      const awake=!reduce && Math.hypot(dx,dz)<4.82;
      // The gate cats can look up from the entrance, then cache their pose.
      if(apples && ages[which]<0 && (which!==2 || awake)) ages[which]=0;
      const reacting=ages[which]>=0 && ages[which]<3;
      live=live || awake || reacting || (which===1 && walking);
      visible.push({which,index,x,z,yaw,size,walk,perch,awake,dx,dz,peek});
    }
    const [sitting,visitor,counter]=catPlaces(distance);
    place(0,0,sitting,.22,1.06);
    place(1,1,visitor,-.08,1,walking);
    place(2,0,counter,.34,.985,false,.586);
    const {x,z,yaw,size,perch,peek}=snowKittens[stage];
    place(3,0,[x,z],yaw,size,false,perch,peek);
    // With a fixed camera the only moving paws are the approaching visitor.
    // Do not store its start pose even if the first time step is zero.
    // Splitting a small, distant animal adds work for little saving.
    const cacheBody=live && (!approaching || distance===1.47) &&
      visible.some(({dx,dz})=>dx*dx+dz*dz<9);
    return {distance,visible,live,cacheBody,stage};
  }
  function draw(camera,basis,fov,time,state,layer='all') {
    if(!state.visible.length)return;
    program(camera,basis,fov,time,0);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    for(const {which,index,x,z,yaw,size,walk,perch,awake,dx,dz,peek} of state.visible) {
      if(peek && layer==='body') continue;
      const a=Math.atan2(-dx,-dz)-yaw,dist=Math.hypot(dx,dz);
      const facing=Math.atan2(Math.sin(a),Math.cos(a));
      const interest=Math.max(0,Math.min(1,2.55-Math.abs(facing)));
      const t=time+which*2.36;
      const glance=awake?.126*Math.sin(t*1.27)*Math.cos(.75*t):0;
      const angle=Math.min(.635,Math.max(-.635,facing*.76))*interest+glance;
      const tilt=Math.min(.51,Math.max(-.06,Math.atan2(camera.y-perch-(index?.37:.46)*size,dist)*.67));
      const flick=awake?.031*Math.sin(t*(walk?7:2.1)):0;
      gl.uniform4f(program.pet,x,z,yaw,size);
      gl.uniform2f(program.gait,state.distance*18,walk?1:0);
      const age=ages[which];
      const look=age<0 ? 0 : Math.min(1,age/.58);
      const lift=look*look*(3-2*look);
      const sky=.51+(awake?.09*Math.cos(t*1.35):0);
      gl.uniform4f(program.glance,index,angle,tilt+(sky-tilt)*lift,flick);
      gl.bindVertexArray(models[index].vao);
      gl.vertexAttrib1f(4,perch);
      const {movingCount,count,headCount}=models[index];
      const first=layer==='body'?movingCount:0;
      gl.drawArrays(gl.TRIANGLES,first,(peek?headCount:layer==='gesture'?movingCount:count)-first);
    }
    if(layer!=='gesture' && state.stage && state.visible.some(o=>o.which===3)) {
      if(!props) {
        const {data,counts}=snowProps(makeMesh(24000));
        props={vao:buffer(data,[3,3,4,2]),counts};
      }
      gl.bindVertexArray(props.vao);
      gl.drawArrays(gl.TRIANGLES,0,props.counts[state.stage]);
    }
    if(layer!=='body' && ages[2]>=0 && state.visible.some(o=>o.which===2)) {
      fruit??=windfalls(buffer);
      gl.bindVertexArray(fruit.vao);
      landing(gl,program.pet,ages[2],false);
      landing(gl,program.glance,ages[2],true);
      gl.drawArrays(gl.TRIANGLES,0,fruit.count);
    }
    gl.disable(gl.BLEND);
  }
  return {update,draw};
}
