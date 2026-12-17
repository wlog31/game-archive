// Shared SDF toolbox and path tracer. source.mjs inserts the scene and its materials.
precision highp float;precision highp int;
uniform vec2 uRes;uniform int uFrame;uniform float uSlice;uniform highp sampler3D uField;out vec4 outColor;
const float PI=3.14159265;
uint rngState;
float rnd(){rngState=rngState*747796405u+2891336453u;uint w=((rngState>>((rngState>>28u)+4u))^rngState)*277803737u;w=(w>>22u)^w;return float(w)/4294967295.;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}
float ell2(vec2 p,vec2 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/max(b,1e-4);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
float cone(vec3 p,vec3 a,vec3 b,float r0,float r1){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return (length(q-d*h)-mix(r0,r1,h))*.92;}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cyl(vec3 p,float r,float h,float e){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h)+e;return min(max(d.x,d.y),0.)+length(max(d,0.))-e;}
float tor(vec3 p,float R,float r){return length(vec2(length(p.xy)-R,p.z))-r;}
float seg2(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
// Quadratic Bezier distance: x=distance, y=curve parameter.
vec2 bez(vec3 p,vec3 A,vec3 B,vec3 C){
  vec3 a=B-A,b=A-2.*B+C,c=a*2.,d=A-p;if(dot(b,b)<1e-5){b+=vec3(.003,.002,.001);}
  float kk=1./dot(b,b),kx=kk*dot(a,b),ky=kk*(2.*dot(a,a)+dot(d,b))/3.,kz=kk*dot(d,a);
  float P=ky-kx*kx,P3=P*P*P,q=kx*(2.*kx*kx-3.*ky)+kz,h=q*q+4.*P3;
  if(h>=0.){h=sqrt(h);vec2 x=(vec2(h,-h)-q)*.5,uv=sign(x)*pow(abs(x),vec2(1./3.));float t=clamp(uv.x+uv.y-kx,0.,1.);return vec2(length(d+(c+b*t)*t),t);}
  float z=sqrt(-P),v=acos(clamp(q/(P*z*2.),-1.,1.))/3.,m=cos(v),n=sin(v)*1.732050808;
  vec2 t=clamp(vec2(m+m,-n-m)*z-kx,0.,1.);float d1=length(d+(c+b*t.x)*t.x),d2=length(d+(c+b*t.y)*t.y);return d1<d2?vec2(d1,t.x):vec2(d2,t.y);
}
float tube(vec3 p,vec3 a,vec3 b,vec3 c,float r0,float r1){vec2 h=bez(p,a,b,c);return (h.x-mix(r0,r1,h.y))*.92;}
// A sculpted lock of hair: full at the root, tapered at the tip, with soft ridges along its length.
float lock(vec3 p,vec3 a,vec3 b,vec3 c,float r0,float r1){
  vec2 h=bez(p,a,b,c);float t=h.y,r=mix(r0,r1,t*t);if(h.x>r+.15)return (h.x-r)*.9;
  vec3 q=p-mix(mix(a,b,t),mix(b,c,t),t),T=normalize(mix(b-a,c-b,t)+1e-4),s=normalize(cross(T,vec3(.31,.2,.93))),u=cross(s,T);
  return (h.x-r-.045*r*sin(atan(dot(q,s),dot(q,u))*6.+t*2.))*.86;
}
vec3 U(vec3 a,vec3 b){return a.x<b.x?a:b;}
//SCENE
// Indirect rays march a cached distance volume; only camera rays evaluate the exact surface.
const vec3 fieldMin=vec3(-1.75,-2.45,-1.60),fieldSize=vec3(3.5,4.4,3.2);
float field(vec3 p){vec3 q=(p-fieldMin)/fieldSize,c=clamp(q,.004,.996);return textureLod(uField,c,0.).r+length((q-c)*fieldSize);}
// One evaluation site inside a loop keeps the compiled scene small.
vec3 surfaceNormal(vec3 p,float e,bool view){
  vec3 n=vec3(0);for(int i=min(uFrame,0);i<4;i++){vec3 k=2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.;vec3 q=p+k*e;n+=k*(view?mapView(q).x:field(q));}
  return normalize(n);
}
const vec3 keyDir=normalize(vec3(-.62,.78,.86)),rimDir=normalize(vec3(.95,.55,-.62));
// A photo-studio sky: warm key card, cool fill, pale floor. Cards are visible to glossy rays only.
vec3 sky(vec3 d,float gloss){
  vec3 c=mix(vec3(.50,.45,.42),vec3(.80,.86,.95),smoothstep(-.7,.9,d.y));c+=vec3(.20,.16,.10)*max(0.,-d.x)*.7;
  c*=.84;
  if(gloss>0.){float k=dot(d,keyDir);c=mix(c*1.05,vec3(5.5,5.1,4.6),smoothstep(.86,.91,k)*gloss);c+=vec3(1.7,2.1,2.6)*smoothstep(.12,.0,abs(d.x-.82))*smoothstep(.75,.3,abs(d.y-.1))*step(-.2,d.z)*gloss;}
  return c;
}
bool marchView(vec3 ro,vec3 rd,out vec3 hit,out vec3 h){
  float t=CAMERA_NEAR;
  // Cross empty space on the cached field, then refine on the exact surface.
  for(int i=0;i<220;i++){hit=ro+rd*t;float f=field(hit)-FIELD_MARGIN;if(f>.02){t+=f*.85;if(t>CAMERA_FAR)break;continue;}h=mapView(hit);if(h.x<.0007)return true;t+=h.x*.82;if(t>CAMERA_FAR)break;}return false;
}
bool marchField(vec3 ro,vec3 rd,out vec3 hit){
  float t=.02;for(int i=0;i<72;i++){hit=ro+rd*t;float d=field(hit);if(d<.004)return true;t+=max(d,.008);if(t>5.)break;}return false;
}
float visible(vec3 ro,vec3 rd){float t=.022;for(int i=0;i<56;i++){float d=field(ro+rd*t);if(d<.002)return 0.;t+=max(d,.010);if(t>4.)break;}return 1.;}
vec3 inCone(vec3 d,float s){float a=rnd()*2.*PI,r=sqrt(rnd())*s;vec3 u=normalize(cross(d,vec3(.2,.9,.3))),v=cross(d,u);return normalize(d+(u*cos(a)+v*sin(a))*r);}
vec3 cosine(vec3 n){float z=rnd()*2.-1.,a=rnd()*2.*PI,r=sqrt(1.-z*z);return normalize(n*1.001+vec3(r*cos(a),r*sin(a),z));}
struct Surface{vec3 color;float rough;float metal;float spec;float soft;float emit;};
//MATERIALS
vec3 shade(vec3 p,vec3 h,vec3 rd){
  vec3 total=vec3(0),weight=vec3(1);bool glossy=false;
  for(int b=0;b<3;b++){
    Surface s=surface(p,h);
    vec3 n=surfaceNormal(p,b==0?.0012:.02,b==0);
    if(b==0)n=bump(p,h,n);
    if(dot(n,rd)>0.)n=normalize(n-rd*dot(n,rd)*1.02);
    vec3 nd=n;if(b==0&&s.soft>0.)nd=normalize(mix(n,surfaceNormal(p,.07,true),.55*s.soft));
    total+=weight*s.color*s.emit;
    vec3 origin=p+n*.006,l=inCone(keyDir,.30);float nl=dot(nd,l);
    vec3 wrap=mix(vec3(0),vec3(.34,.16,.10),s.soft),key=max(vec3(0),(vec3(nl)+wrap)/(1.+wrap));
    float v=key.x>0.?visible(origin+nd*.008,l):0.;
    vec3 diffuse=s.color*(1.-s.metal);
    total+=weight*diffuse*key*v*vec3(1.62,1.47,1.27);
    vec3 r=inCone(rimDir,.25);float rl=max(0.,dot(nd,r));if(rl>0.)total+=weight*diffuse*rl*visible(origin+nd*.008,r)*vec3(.85,1.0,1.2);
    float fres=pow(1.-max(0.,dot(n,-rd)),5.),f0=s.metal>.5?1.:s.spec;float F=s.metal>.5?1.:clamp(f0+(1.-f0)*fres*(1.-s.rough)*.8,0.,1.);
    float ps=s.metal>.5?1.:clamp(F*5.,.25,.7);
    if(rnd()<ps){
      float a=s.rough*s.rough,u=rnd(),ph=2.*PI*rnd(),ct=sqrt((1.-u)/(1.+(a*a-1.)*u)),st=sqrt(1.-ct*ct);
      vec3 t1=normalize(cross(n,abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0))),t2=cross(n,t1),m=normalize(t1*cos(ph)*st+t2*sin(ph)*st+n*ct);
      rd=reflect(rd,m);if(dot(rd,n)<0.)rd=reflect(rd,n);weight*=(s.metal>.5?mix(s.color,vec3(1),fres*.6):vec3(F))/ps;glossy=true;
    }else{rd=cosine(nd);if(dot(rd,n)<0.)rd=reflect(rd,n);weight*=diffuse*(1.-F)/(1.-ps);glossy=false;}
    if(b==2)break;
    vec3 q;if(!marchField(origin,rd,q)){total+=weight*sky(rd,glossy?1.:0.);break;}
    p=q;h=mapAll(p);
  }
  return min(total,vec3(6));
}
//FINISH
void main(){
  if(uSlice>=0.){vec3 q=vec3(gl_FragCoord.xy/uRes,uSlice);outColor=vec4(mapAll(fieldMin+q*fieldSize).x,0,0,1);return;}
  rngState=uint(gl_FragCoord.x)*1973u+uint(gl_FragCoord.y)*9277u+uint(uFrame)*26699u+1u;rnd();rnd();
  vec2 j=vec2(rnd()+rnd(),rnd()+rnd())-1.,uv=(gl_FragCoord.xy+j*.75-.5*uRes)/uRes.y;
  vec3 ro,rd;camera(uv,ro,rd);vec3 p,h;outColor=vec4(0);
  if(!marchView(ro,rd,p,h))return;
  outColor=finish(p,h,rd);
  if(any(isnan(outColor))||any(isinf(outColor)))outColor=vec4(0);
}
