// Fine architectural trim has much smaller triangles than the courtyard.
// Move the lamp and material response to corners and interpolate it.
export const lacquerVertex=`
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 color;
layout(location=3) in vec2 uv;
uniform float ring;
uniform float prayer;
out vec4 tint;
out vec2 st;
flat out int material;
void main() {
  vec3 base=color.rgb/255.;
  vec3 v=eye-pos;
  vec3 p=pos;
  vec3 N=normal;
  material=int(color.a);
  if(uv.x<0. && dot(N,v)<0.) {gl_Position=vec4(2.,2.,2.,1.);return;}
  if (abs(p.x)<.105 && abs(p.z+6.357)<.105 && p.y>1.26 && p.y<2.67)
    p.x+=ring*max(2.67-p.y,0.)*.12;
  gl_Position=project(p);
  int kind=material;
  if(kind==18 || kind==17) {
    st=uv;
    float illum=uv.x<.5 || kind==17 ? 1. : .79+.16*max(dot(N,vec3(-.23,.7,.6)),0.);
    // A completed prayer lights the paper windows behind the lattice.
    bool shoji=kind==18 && uv.x<.5 && p.z < -8. && p.y<3.2;
    tint=vec4(vec3(illum)+(shoji ? prayer*vec3(.21,.13,.045) : vec3(0.)),0.);return;
  }
  float dist=length(v);
  v/=dist;
  if(dot(v,N)<0.)N=-N;
  vec3 sun=vec3(-.461,.832,.31);
  vec2 pool=vec2(abs(uv.x)-1.,uv.y);
  float warm=pool.r*clamp(1.15-abs(p.y-1.45)*.23,0.,1.);
  float hearth=prayer*max(0.,1.-abs(p.x)*.158)*smoothstep(4.7,6.75,-p.z)*(1.-smoothstep(3.,4.85,p.y));
  warm+=.49*hearth;
  float ao=pool.g*(1.-smoothstep(.04,1.,p.y));
  vec2 plane=abs(N.y)>.65?p.xz:vec2(p.x+p.z,p.y);
  if(kind==15)plane=plane.yx;
  st=plane*((kind==1||kind==15)?vec2(.62,1.33):vec2(1.14));
  float shade=max(0.,dot(N,sun));
  vec3 light=vec3(.32,.33,.49)+shade*vec3(.32,.36,.47);
  light+=warm*vec3(.61,.302,.14)*(.77+.23*N.z);
  float rim=pow(clamp(1.-dot(N,v),0.,1.),3.);
  vec3 col=base*light;
  if(kind==1 || kind==15) col+=vec3(.073,.023,.004)*warm+vec3(.065,.03,.031)*rim;
  else if(kind==2)col+=vec3(.092,.051,.016)*warm;
  else if(kind==3) {
    float hl=max(dot(N,normalize(v+sun)),0.);
    float hl2=max(dot(N,normalize(v+vec3(.62,.69,.46))),0.);
    // Satin brass in recesses, narrower glints on exposed edges.
    col=mix(col,vec3(dot(col,vec3(.28,.57,.15))),.115)*.945;
    col+=vec3(1.,.81,.51)*(.68*pow(hl,21.)+.39*pow(hl2,39.)+.086*rim);
    col+=vec3(.104,.069,.047)*(1.+sin(N.y*14.));
  } else if(kind==4)col=base*1.04;
  else if(kind==5) {
    col=base*(vec3(.23,.31,.496)+shade*vec3(.244,.256,.281));
    col+=warm*vec3(.434,.23,.094)+.036+vec3(.031,.049,.083)*rim;
  } else if(kind==14)col=base*(.91+.13*warm);
  col*=1.-.8*ao;
  if(kind!=4)col=col/(1.+max(col-.78,vec3(0.))*.76);
  tint=vec4(mix(col,vec3(.169,.239,.427),smoothstep(9.5,39.,dist)*.86),1.);
}`;
export const lacquerFragment=`
in vec4 tint;
in vec2 st;
flat in int material;
uniform sampler2D ornaments;
uniform sampler2D byobu;
uniform sampler2D surface;
out vec4 frag;
void main(){
  vec3 col=tint.rgb;
  if(material==17)col=texture(byobu,st).rgb;
  if(material==18) {
    col*=texture(ornaments,st,-.35).rgb;
    if(st.x>=.5) col*=vec3(.935,.942,.975);
  }
  if(material==1||material==15||material==2){
    vec4 pattern=texture(surface,st);
    if(material==2) col*=.78+.19*pattern.r+.245*pattern.b;
    else {
      // Wear follows the timber grain. Reuse the cloud noise for long faded streaks.
      float worn=smoothstep(.50,.77,pattern.a*.78+pattern.g*.29);
      col*=.776+.305*pattern.g+.069*pattern.r;
      col=mix(col,vec3(.78,.545,.351)*(.41+.6*col.r),.19*worn);
    }
  }
  frag=vec4(col,1.);
}`;
