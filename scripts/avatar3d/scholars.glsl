// Six chibi scholars. Units: the head is about two units wide, centred on the origin.
// Every part returns vec3(distance, material, layer). Layers: 0 body, 1 head, 2 gesture arm, 3 glasses.
#if LAYER==3
#define FIELD_MARGIN .42
#else
#define FIELD_MARGIN .05
#endif
#define CAMERA_NEAR 9.2
#define CAMERA_FAR 13.2
#define M_FACE 1.
#define M_SKIN 2.
#define M_HAIR 3.
#define M_COAT 4.
#define M_INNER 5.
#define M_TRIM 6.
#define M_GOLD 7.
#define M_PAPER 8.
#define M_COVER 9.
#define M_MOUTH 10.
#define M_TEETH 11.
#define M_BROW 12.
#define M_TONGUE 13.
#define M_BEARD 14.
#define M_LEATHER 15.
const vec3 neck=vec3(0,-.78,0);
#if BODY==0
const vec3 turn=vec3(.16,.05,.05);
#elif BODY==1
const vec3 turn=vec3(-.17,.02,-.07);
#elif BODY==2
const vec3 turn=vec3(-.20,-.06,.06);
#elif BODY==3
const vec3 turn=vec3(-.20,.03,-.08);
#elif BODY==4
const vec3 turn=vec3(.15,.02,.06);
#else
const vec3 turn=vec3(.20,.05,-.06);
#endif
vec3 toHead(vec3 p){p-=neck;p.xz*=rot(turn.x);p.yz*=rot(turn.y);p.xy*=rot(turn.z);return p+neck;}
// A point on the skull, lifted by k. Hair roots use it to follow the scalp.
vec3 S(float x,float y,float k){vec2 e=vec2(x/.98,(y-.12)/.92);return vec3(0,.12,-.05)+k*vec3(x,y-.12,.93*sqrt(max(0.,1.-dot(e,e))));}
float skull(vec3 p){return ell(p-vec3(0,.12,-.05),vec3(.98,.92,.93));}
const vec2 eyeC=vec2(.375,-.20);
#if BODY==0
const vec2 eyeR=vec2(.135,.175);
#elif BODY==4
const vec2 eyeR=vec2(.15,.15);
#elif BODY==3
const vec2 eyeR=vec2(.165,.215);
#elif BODY==5
const vec2 eyeR=vec2(.17,.185);
#else
const vec2 eyeR=vec2(.17,.21);
#endif
float mouthShape(vec2 p){
#if BODY==1
  p-=vec2(0,-.535);return smax(ell2(p,vec2(.17,.155)),p.y-.012-p.x*p.x*1.1,.03);
#elif BODY==3
  p-=vec2(.02,-.525);p*=rot(-.06);return smax(ell2(p,vec2(.19,.18)),p.y-.012-p.x*p.x*1.1,.03);
#elif BODY==4
  p-=vec2(0,-.66);return smax(ell2(p,vec2(.15,.12)),p.y-.02,.03);
#else
  return 1.;
#endif
}
float face(vec3 p){
#if BODY==4
  float d=smin(skull(p),ell(p-vec3(0,-.37,.06),vec3(.97,.58,.80)),.34);
#elif BODY==0
  float d=smin(skull(p),ell(p-vec3(0,-.34,.07),vec3(.86,.55,.78)),.34);
#else
  float d=smin(skull(p),ell(p-vec3(0,-.34,.07),vec3(.88,.54,.78)),.34);
#endif
  d=smin(d,ell(p-vec3(0,-.68,.36),vec3(.27,.17,.22)),.36);
  vec3 q=vec3(abs(p.x),p.yz);
  d=smin(d,ell(q-vec3(.52,-.46,.50),vec3(.30,.26,.25)),.24);
#if BODY==0
  d=smin(d,ell(p-vec3(0,-.37,.91),vec3(.135,.12,.12)),.07);
#elif BODY==4
  d=smin(d,ell(p-vec3(0,-.37,.92),vec3(.15,.115,.12)),.07);
#else
  d=smin(d,ell(p-vec3(0,-.37,.885),vec3(.070,.060,.075)),.09);
#endif
  // Shallow sockets seat the painted eyes instead of leaving them on a bare sphere.
  d=smax(d,-ell(q-vec3(.375,-.20,1.00),vec3(.26,.28,.17)),.14);
  vec3 e=q-vec3(.99,-.24,-.06);e.xz*=rot(.35);
  float ear=smax(ell(e,vec3(.13,.205,.12)),-ell(e-vec3(.03,.01,.10),vec3(.075,.13,.07)),.04);
  return smin(d,ear,.05);
}
vec3 brows(vec3 p){
  vec3 q=vec3(abs(p.x),p.yz);float s=sign(p.x),d;
#if BODY==0
  float l=s<0.?0.:.03;d=tube(q,S(.19,.085+l,1.02),S(.36,.20+l,1.055),S(.60,.085+l,1.03),.062,.030);
#elif BODY==1
  d=tube(q,S(.20,.115,1.0),S(.37,.20,1.01),S(.55,.125,1.0),.030,.014);
#elif BODY==2
  d=tube(q,S(.22,.135,1.0),S(.37,.19,1.01),S(.54,.115,1.0),.025,.012);
#elif BODY==3
  float l=s>0.?.085:-.015;d=tube(q,S(.19,.135+l,1.0),S(.36,.23+l,1.015),S(.56,.14+l,1.0),.040,.018);
#elif BODY==4
  d=tube(q,S(.18,.09,1.0),S(.36,.235,1.02),S(.58,.10,1.0),.055,.026);
#else
  float l=s>0.?.085:-.025;d=tube(q,S(.19,.085+l,1.0),S(.36,.155+l*1.2,1.01),S(.55,.095+l,1.0),.031,.013);
#endif
  return vec3(d,M_BROW,1);
}
vec3 headSkin(vec3 p){
  float d=face(p);vec3 r=vec3(d,M_FACE,1);
  float m=mouthShape(p.xy);
  if(m<.2&&p.z>.4){
    float cut=max(m,-(p.z-.66));float c=smax(d,-cut,.025);r=vec3(c,c>d+.0006&&m<.004?M_MOUTH:M_FACE,1);
#if BODY==1||BODY==3
    float top=-.545;r=U(r,vec3(smax(max(m-.012,abs(p.z-.80)-.03),-(p.y-top+.030-p.x*p.x*.9),.02),M_TEETH,1));
    r=U(r,vec3(max(ell(p-vec3(.02,-.69,.74),vec3(.11,.075,.10)),m-.01),M_TONGUE,1));
#elif BODY==4
    r=U(r,vec3(max(ell(p-vec3(0,-.76,.74),vec3(.10,.06,.10)),m-.01),M_TONGUE,1));
#endif
  }
  return r;
}
// Hair cap: a shell around the skull with an opening for the face and combed grooves.
float hairShell(vec3 p,float grow,vec2 openC,vec2 openR,float low,vec3 part,float grooves){
  #if HAT==3||HAT==4
  openR.y-=.15;
#endif
  vec3 q=p-vec3(0,.12,-.05);
  vec3 d=normalize(q/vec3(.98,.92,.93)),P=normalize(part),a=normalize(cross(P,vec3(.1,.2,1))),b=cross(a,P);
  float ph=atan(dot(d,a),dot(d,b)),away=smoothstep(.1,.6,length(d-P));
  float g=(sin(ph*grooves+sin(d.y*4.)*.8)+.45*sin(ph*grooves*2.3+1.7))*.011*away;
  float shell=ell(q,vec3(.98,.92,.93)+grow)-g;
  float opening=max(ell2(p.xy-openC,openR),-(p.z+.02));
  shell=smax(shell,-opening,.10);return smax(shell,low-p.y,.12);
}
float curl(vec3 p,vec3 c,float r,float seed){
  vec3 q=p-c;float l=length(q);if(l>r+.25)return l-r-.05;
  vec3 n=normalize(c+vec3(0,0,.35)),a=normalize(cross(n,vec3(.13,.9,.2))),b=cross(n,a);vec2 w=vec2(dot(q,a),dot(q,b));
  return l-r+.022*sin(length(w)*(15.5/r*.28*1.3)-atan(w.y,w.x)+seed)*smoothstep(-.4,.5,dot(q,n)/r);
}
vec3 nativeHair(vec3 p){
  float d=9.;vec3 r=vec3(9.,M_HAIR,1);vec3 q=vec3(abs(p.x),p.yz);
#if BODY==0
  d=hairShell(p,.10,vec2(0,-.40),vec2(.86,.98),-.52,vec3(-.25,.75,.62),15.);
  // Wind-swept silver waves and two soft tufts beside the ears.
#if HAT<3||HAT==5
  d=smin(d,lock(p,S(-.28,.80,1.02),vec3(.15,1.22,.62),vec3(.68,.83,.60),.21,.06),.05);
  d=smin(d,lock(p,S(-.30,.72,1.04),vec3(.02,1.02,.95),vec3(.60,.50,.86),.20,.04),.04);
  d=smin(d,lock(p,S(-.30,.72,1.02),vec3(-.62,.98,.72),vec3(-.88,.40,.62),.20,.04),.04);
  d=smin(d,lock(p,vec3(-.1,1.0,.2),vec3(-.5,1.3,.1),vec3(-.88,.92,.05),.20,.04),.06);
  d=smin(d,lock(p,vec3(.2,1.0,.0),vec3(.6,1.22,.0),vec3(.98,.75,.05),.22,.04),.06);
#endif
  d=smin(d,lock(q,vec3(.90,.30,.20),vec3(1.20,.12,.22),vec3(1.22,-.22,.30),.17,.03),.05);
  d=smin(d,lock(q,vec3(.92,.12,.02),vec3(1.28,-.05,.02),vec3(1.27,-.48,.10),.20,.03),.05);
  d=smin(d,lock(q,vec3(.86,-.1,-.2),vec3(1.2,-.35,-.1),vec3(1.10,-.72,.04),.20,.03),.05);
#elif BODY==1
  // A full cloud of sculpted curls built from evenly distributed spirals.
  float core=ell(p-vec3(0,.22,-.18),vec3(1.16,1.04,1.00));
  core=smax(core,-max(ell2(p.xy-vec2(0,-.34),vec2(.80,.82)),-(p.z-.1)),.1);d=core;
  if(core<.5)for(int i=0;i<104;i++){
    float f=(float(i)+.5)/104.,y=1.-2.*f,a=float(i)*2.39996,s=sqrt(1.-y*y);vec3 c=vec3(cos(a)*s,y,sin(a)*s);
    if(c.y<-.86)continue;
    vec3 w=vec3(0,.22,-.16)+c*vec3(1.17,1.06,.98);
    if(w.z>.30&&length((w.xy-vec2(0,-.32))/vec2(.83,.83))<1.02)continue;
    float rr=.195+.045*sin(float(i)*4.7);d=smin(d,curl(p,w,rr,float(i)),.055);
  }
#elif BODY==2
  d=hairShell(p,.085,vec2(.02,-.36),vec2(.83,.96),-.60,vec3(.30,.80,.50),22.);
  // Swept fringe, side locks, a high bun and a long braid share one scalp.
  d=smin(d,lock(p,S(.26,.80,1.03),vec3(-.16,.80,.98),vec3(-.76,.10,.72),.20,.05),.03);
  d=smin(d,lock(p,S(.28,.82,1.02),vec3(-.36,.98,.80),vec3(-.95,.12,.50),.22,.06),.04);
  d=smin(d,lock(p,S(.24,.74,1.03),vec3(.05,.58,1.04),vec3(-.36,.23,.97),.15,.02),.03);
  d=smin(d,lock(p,S(.30,.80,1.02),vec3(.72,.72,.80),vec3(.88,.06,.60),.20,.05),.04);
  d=smin(d,lock(q,vec3(.90,.10,.48),vec3(1.02,-.30,.52),vec3(.90,-.72,.50),.095,.012),.03);
#elif BODY==3
  d=hairShell(p,.09,vec2(0,-.38),vec2(.86,.94),-.34,vec3(.1,.95,-.1),13.);
  const vec3 A[17]=vec3[17](vec3(-.15,.92,.35),vec3(.10,.95,.35),vec3(.35,.90,.30),vec3(-.40,.86,.30),vec3(.0,1.0,.0),vec3(-.45,.85,-.1),vec3(.45,.86,-.1),vec3(-.15,.76,.62),vec3(.10,.78,.62),vec3(.34,.72,.60),vec3(-.42,.70,.55),vec3(.62,.60,.40),vec3(-.66,.60,.35),vec3(.82,.35,.15),vec3(-.82,.35,.15),vec3(.85,.10,.0),vec3(-.85,.10,.0));
  const vec3 C[17]=vec3[17](vec3(-.40,1.42,.42),vec3(.06,1.52,.40),vec3(.56,1.36,.36),vec3(-.86,1.20,.40),vec3(.32,1.50,-.10),vec3(-1.02,1.10,-.05),vec3(1.00,1.14,-.10),vec3(-.36,.27,.93),vec3(-.02,.24,.97),vec3(.40,.33,.95),vec3(-.74,.26,.75),vec3(.86,.28,.70),vec3(-1.20,.58,.30),vec3(1.24,.56,.18),vec3(-1.20,.10,.18),vec3(1.20,.06,.10),vec3(-1.10,-.26,.14));
#if HAT==3||HAT==4
  for(int i=7;i<17;i++){vec3 a=i<12?S(C[i].x*.92,.56,1.06):A[i];float w=i<12?.21:.19;
#else
  for(int i=0;i<17;i++){vec3 a=A[i];float w=i<7?.24:.19;
#endif
    vec3 m=(a+C[i])*.5;m+=normalize(m-vec3(0,.1,0))*(i<7?.06:.22);d=smin(d,lock(p,a,m,C[i],w,.018),.035);}
  d=smin(d,lock(p,vec3(.84,-.02,0),vec3(1.12,-.1,.05),vec3(1.06,-.32,.16),.15,.02),.03);
#elif BODY==4
  d=hairShell(p,.085,vec2(.03,-.42),vec2(.90,1.02),-.36,vec3(-.42,.80,.45),18.);
  // A rounded side-parted quiff, combed back at the temples.
  d=smin(d,lock(p,vec3(-.46,.80,.50),vec3(-.16,1.34,.80),vec3(.74,.62,.60),.25,.10),.05);
  d=smin(d,lock(p,vec3(-.44,.74,.58),vec3(.05,1.06,1.02),vec3(.86,.30,.56),.20,.06),.04);
  d=smin(d,lock(p,vec3(-.46,.82,.25),vec3(.05,1.36,.30),vec3(.92,.52,.18),.27,.12),.06);
  d=smin(d,lock(p,vec3(-.50,.74,.52),vec3(-.84,.72,.55),vec3(-.96,.20,.34),.18,.06),.04);
  d=smin(d,lock(q,vec3(.92,.12,.28),vec3(1.04,-.10,.34),vec3(.94,-.40,.34),.10,.03),.04);
#else
  // Longer on one side; the silver streak follows the fringe from the same parting.
  d=hairShell(p,.11,vec2(.03,-.42),vec2(.80,.98),-.80,vec3(.36,.82,.44),24.);
  d=smin(d,smax(ell(p-vec3(-.02,-.30,-.22),vec3(1.08,.66,.82)),-max(ell2(p.xy-vec2(.03,-.42),vec2(.80,.98)),-(p.z-.02)),.08),.08);
  d=smax(d,-.86+.22*smoothstep(-.8,.9,p.x)-p.y,.07);
  d=smin(d,lock(p,S(.32,.80,1.03),vec3(-.28,.84,.98),vec3(-.84,-.02,.66),.23,.07),.03);
  d=smin(d,lock(p,S(.30,.82,1.04),vec3(-.62,1.02,.66),vec3(-1.02,.0,.46),.24,.10),.04);
  d=smin(d,lock(p,S(.34,.80,1.02),vec3(.80,.74,.74),vec3(.93,.02,.54),.21,.07),.04);
  d=smin(d,lock(p,vec3(-.96,.1,.46),vec3(-1.16,-.36,.54),vec3(-.84,-.93,.58),.21,.05),.04);
  d=smin(d,lock(p,vec3(.95,.1,.40),vec3(1.12,-.28,.46),vec3(.88,-.66,.50),.18,.04),.04);
#endif
  return vec3(d*.9,M_HAIR,1);
}
// Parts of a hairstyle that a hat would displace.
vec3 tiedHair(vec3 p){
  vec3 r=vec3(9,M_HAIR,1);
#if BODY==2
  vec3 b=p-vec3(.08,1.17,-.10);
  float swirl=sin(atan(b.x,b.y)*2.+length(b.xy)*24.)*.014;
  r.x=smin(ell(b,vec3(.38,.31,.36))-swirl,cap(p,vec3(.05,.85,-.1),vec3(.08,1.05,-.1),.24),.06);
  vec3 t=p-vec3(.07,.955,-.1);t.xy*=rot(-.10);t.yz*=rot(1.5708);r=U(r,vec3(tor(t,.30,.055),M_TRIM,1));
  vec3 g=p-vec3(.08,1.17,.0);g.xy*=rot(1.05);r=U(r,vec3(cap(g,vec3(-.56,0,.12),vec3(.52,0,.12),.022),M_GOLD,1));
  vec3 s=g-vec3(.60,0,.12);r=U(r,vec3(length(s)-.075,M_GOLD,1));
#endif
  return r;
}
vec3 looseHair(vec3 p){
  vec3 r=vec3(9,M_HAIR,1);
#if BODY==2
  float y=p.y;if(length(p-vec3(-.86,-1.1,.45))<1.1){
    for(int i=0;i<8;i++){float t=float(i)/7.;vec3 c=mix(mix(vec3(-.88,-.52,.22),vec3(-1.02,-1.0,.48),t),mix(vec3(-1.02,-1.0,.48),vec3(-.66,-1.66,.60),t),t);
      vec3 q=p-c;q.xy*=rot(-.18*(1.-t)+.35*t);float k=mod(float(i),2.)*2.-1.;q.x-=k*.060;q.xy*=rot(k*.58);
      float g=sin(q.x*52.+q.y*8.)*.006;r.x=smin(r.x,ell(q,vec3(.205,.150,.165)*(1.-.22*t))-g,.020);}
    vec3 e=p-vec3(-.64,-1.74,.60);r=U(r,vec3(tor(e.xzy,.065,.040),M_GOLD,1));
    r=U(r,vec3(lock(p,vec3(-.64,-1.74,.60),vec3(-.60,-1.86,.62),vec3(-.64,-1.98,.62),.095,.02),M_HAIR,1));
  }
#endif
  return r;
}
float whisker(vec3 q){
#if BODY==0
  return smin(lock(q,vec3(.03,-.505,.95),vec3(.28,-.50,1.03),vec3(.40,-.66,.88),.105,.085),lock(q,vec3(.36,-.645,.90),vec3(.50,-.72,.80),vec3(.60,-.555,.78),.085,.020),.05);
#else
  return smin(lock(q,vec3(.03,-.515,.97),vec3(.26,-.47,1.05),vec3(.42,-.62,.90),.125,.100),lock(q,vec3(.38,-.60,.92),vec3(.58,-.70,.80),vec3(.68,-.46,.76),.095,.018),.05);
#endif
}
vec3 beard(vec3 p){
  vec3 r=vec3(9,M_BEARD,1);vec3 q=vec3(abs(p.x),p.yz);
#if BODY==0
  float d=smin(ell(p-vec3(0,-.80,.42),vec3(.62,.40,.48)),ell(q-vec3(.60,-.50,.30),vec3(.25,.34,.36)),.16);
  d=smin(d,lock(q,vec3(.80,-.12,.30),vec3(.93,-.45,.40),vec3(.60,-.82,.60),.13,.15),.06);
  d=smax(d,-ell(p-vec3(0,-.34,1.0),vec3(.52,.22,.42)),.06);
  d=smin(d,lock(p,vec3(.0,-.70,.72),vec3(.05,-1.12,.96),vec3(-.06,-1.44,.70),.26,.03),.04);
  d=smin(d,lock(q,vec3(.22,-.70,.70),vec3(.34,-1.08,.86),vec3(.13,-1.30,.72),.23,.03),.035);
  d=smin(d,lock(q,vec3(.44,-.66,.60),vec3(.60,-.96,.72),vec3(.36,-1.16,.66),.21,.03),.035);
  d=smin(d,lock(q,vec3(.64,-.56,.44),vec3(.82,-.82,.52),vec3(.60,-1.00,.54),.17,.03),.035);
  // The moustache sits over the beard and curls away from the cheeks.
  float m=smin(whisker(p),whisker(vec3(-p.x,p.yz)),.075);
  r.x=min(d,m)*.92;
#elif BODY==4
  float m=smin(whisker(p),whisker(vec3(-p.x,p.yz)),.075);
  r.x=m*.92;
#endif
  return r;
}
#if HAT==1||HAT==2
#define WIG
#endif
//HATS
vec3 sHead(vec3 w){
  vec3 p=toHead(w);float bound=length(p-vec3(0,0,0))-2.05;if(bound>.3)return vec3(bound,0,1);
  vec3 r=headSkin(p);
#ifndef WIG
  vec3 h=nativeHair(p);
#if HAT>=3
  h.x=smax(h.x,hatClear(p),.05);
#endif
#if HAT<3||HAT==5
  h=U(h,tiedHair(p));
#endif
  r=U(r,U(h,looseHair(p)));
#endif
  r=U(r,brows(p));r=U(r,beard(p));
#if BODY==1
  vec3 q=vec3(abs(p.x),p.yz);r=U(r,vec3(tor(q-vec3(.97,-.60,.20),.085,.026),M_GOLD,1));
#elif BODY==5
  vec3 q=vec3(abs(p.x),p.yz);r=U(r,vec3(length(q-vec3(1.0,-.47,.04))-.055,M_GOLD,1));
#endif
#if HAT>0
  r=U(r,hat(p));
#endif
  return r;
}
// Chubby but anatomical hands: one palm, four fingers and an opposable thumb.
float hand(vec3 p,vec3 at,vec3 up,vec3 front,float side,int pose,float scale){
  p-=at;vec3 y=normalize(up),z=normalize(front-y*dot(front,y)),x=cross(y,z);p=vec3(dot(p,x)*side,dot(p,y),dot(p,z))/scale;
  float b=length(p-vec3(0,.2,0));if(b>.75)return (b-.45)*scale;
  float d=smin(ell(p-vec3(0,.125,0),vec3(.130,.145,.085)),cap(p,vec3(0,-.10,0),vec3(0,.06,0),.078),.07),f=9.;
  for(int i=0;i<4;i++){float t=float(i)-1.5,l=i==0?.165:i==1?.20:i==2?.185:.135,X=t*.066;
    float one;
    if(pose==0)one=cap(p,vec3(X,.20,.0),vec3(X*1.75,.23+l,.015),.040);
    else if(pose==1&&i==0)one=cap(p,vec3(X,.20,.0),vec3(X*.9,.49,.0),.041);
    else if(pose==3)one=tube(p,vec3(X,.19,.0),vec3(X*1.2,.22+l*.75,.00),vec3(X*1.15,.20+l*.8,.085),.042,.037);
    else one=tube(p,vec3(X,.18,.0),vec3(X,.36,.06),vec3(X*.95,.165,.145),.046,.040);
    f=smin(f,one,.010);
  }
  d=smin(d,f,.035);
  float th=pose==0?cap(p,vec3(-.085,.08,.01),vec3(-.205,.215,.035),.045):pose==3?cap(p,vec3(-.09,.07,.03),vec3(-.15,.235,.07),.044):tube(p,vec3(-.10,.07,.03),vec3(-.15,.19,.13),vec3(-.015,.20,.175),.046,.041);
  return smin(d,th,.035)*scale*.92;
}
float sleeve(vec3 p,vec3 s,vec3 e,vec3 w,float r0,float r1,float r2){return smin(cone(p,s,e,r0,r1),cone(p,e,w,r1,r2),.10);}
float torso(vec3 p,float g){return smin(ell(p-vec3(0,-2.02,-.02),vec3(.70+g,.95+g,.50+g)),ell(p-vec3(0,-1.28,-.02),vec3(.50+g,.28+g,.35+g)),.30);}
// Wrap-around folds read as cloth without drawn lines.
float folds(vec3 p){return .010*sin(p.x*15.+sin(p.y*5.)*1.4)*smoothstep(-1.2,-1.9,p.y);}
vec3 book(vec3 p,vec3 b){vec3 r=vec3(box(p,b,.02),M_COVER,0);r=U(r,vec3(box(p-vec3(.03,0,0),vec3(b.x,b.y-.035,b.z-.028),.008),M_PAPER,0));return r;}
float star(vec2 p,float r){
  const vec2 k=vec2(.809017,-.587785),l=vec2(-.809017,-.587785);p.x=abs(p.x);p-=2.*max(dot(k,p),0.)*k;p-=2.*max(dot(l,p),0.)*l;p.x=abs(p.x);p.y-=r;
  vec2 a=.48*vec2(-k.y,k.x)-vec2(0,1);float h=clamp(dot(p,a)/dot(a,a),0.,r);return length(p-a*h)*sign(p.y*a.x-p.x*a.y);
}
vec3 sBody(vec3 p){
  float bound=length(p-vec3(0,-1.75,.1))-1.45;if(bound>.3)return vec3(bound,0,0);
  vec3 r=vec3(cap(p,vec3(0,-.8,-.04),vec3(0,-1.2,-.04),.21),M_SKIN,0);float t=torso(p,0.),coat=torso(p,.055)-folds(p);
#if BODY==0
  r=U(r,vec3(t,M_INNER,0));
  float open=.13+.10*smoothstep(-1.1,-2.,p.y);coat=smax(coat,-max(abs(p.x)-open,-p.z),.05);r=U(r,vec3(coat,M_COAT,0));
  vec3 c=p-vec3(0,-1.10,.0);c.yz*=rot(1.32);r=U(r,vec3(smax(tor(c,.33,.085),-(max(abs(p.x)-.10,-p.z)),.04),M_COAT,0));
  r=U(r,vec3(sleeve(p,vec3(-.46,-1.32,0),vec3(-.80,-1.68,.16),vec3(-.60,-1.66,.50),.17,.185,.20),M_COAT,0));
  r=U(r,vec3(hand(p,vec3(-.57,-1.64,.60),vec3(.45,.25,.6),vec3(.9,.1,-.35),1.,2,1.12),M_SKIN,0));
  // A rolled scroll held upright.
  vec3 s=p-vec3(-.43,-1.50,.76);s.xy*=rot(.20);r=U(r,vec3(smax(cyl(s,.105,.40,.015),-cyl(s,.060,.5,.0),.01),M_PAPER,0));r=U(r,vec3(cyl(s,.045,.395,.01),M_PAPER,0));r=U(r,vec3(cyl(s-vec3(0,.13,0),.113,.028,.012),M_TRIM,0));
  r=U(r,vec3(cyl(p-vec3(0,-1.86,0),.70,.05,.03),M_LEATHER,0));
#elif BODY==1
  r=U(r,vec3(t,M_INNER,0));
  float open=.17+.06*smoothstep(-1.2,-2.,p.y);coat=smax(coat,-max(abs(p.x)-open,-p.z),.05);r=U(r,vec3(coat,M_COAT,0));
  vec3 q=vec3(abs(p.x),p.yz),l=q-vec3(.245,-1.30,.375);l.xy*=rot(.42);l.yz*=rot(-.30);l.xz*=rot(-.30);r=U(r,vec3(box(l,vec3(.095,.22,.035),.030),M_TRIM,0));
  r=U(r,vec3(tor((p-vec3(0,-1.12,.02)).xzy,.245,.060),M_INNER,0));
  r=U(r,vec3(sleeve(p,vec3(.46,-1.32,0),vec3(.82,-1.66,.12),vec3(.58,-1.74,.46),.17,.175,.165),M_COAT,0));
  // The open book tilts toward the reader but keeps its pages visible.
  vec3 b=p-vec3(.10,-1.66,.70);b.yz*=rot(.62);b.xy*=rot(-.06);float s=abs(b.x);vec3 k=vec3(s,b.yz);k.xz*=rot(-.20);
  r=U(r,vec3(box(k-vec3(.25,0,-.035),vec3(.27,.235,.018),.012),M_COVER,0));float pg=.035*sin(clamp(s/.5,0.,1.)*PI);
  r=U(r,vec3(box(k-vec3(.245,0,.005+pg*.6),vec3(.245,.212,.030),.016),M_PAPER,0));
  r=U(r,vec3(hand(p,vec3(.62,-1.80,.66),vec3(-.25,.8,.35),vec3(-.6,-.1,.8),-1.,3,1.10),M_SKIN,0));
#elif BODY==2
  r=U(r,vec3(t,M_INNER,0));
  // Crossed collar and a tied sash echo a scholar's robe.
  float f=p.x*.82+(p.y+1.45)*.57;float robe=smax(coat,-max(max(-(p.x*.9-(p.y+1.50)*.62),(p.x*-.9-(p.y+1.50)*.62))*-1.,-p.z),.04);
  r=U(r,vec3(coat+.0,M_COAT,0));
  vec3 a=vec3(abs(p.x),p.yz);float v=seg2(p.xy,vec2(.30,-1.02),vec2(-.16,-1.62)),u=seg2(p.xy,vec2(-.30,-1.02),vec2(.05,-1.46));
  r=U(r,vec3(smax(torso(p,.085),max(u-.075,-p.z),.03),M_INNER,0));r=U(r,vec3(smax(torso(p,.115),max(v-.080,-p.z),.03),M_INNER,0));
  r=U(r,vec3(smax(torso(p,.10),abs(p.y+1.74)-.085,.04),M_TRIM,0));
  r=U(r,vec3(smin(ell(p-vec3(.16,-1.73,.62),vec3(.13,.075,.06)),ell(p-vec3(-.07,-1.73,.64),vec3(.13,.075,.06)),.02),M_TRIM,0));
  r=U(r,vec3(sleeve(p,vec3(-.46,-1.32,0),vec3(-.80,-1.72,.12),vec3(-.44,-1.82,.50),.17,.20,.215),M_COAT,0));
  r=U(r,vec3(hand(p,vec3(-.36,-1.83,.60),vec3(.9,.15,.25),vec3(0,.3,1),1.,3,1.05),M_SKIN,0));
  vec3 st=p-vec3(.32,-1.37,.43);st.xz*=rot(-.35);st.yz*=rot(.12);r=U(r,vec3(max(star(st.xy,.115)-.012,abs(st.z)-.045+length(st.xy)*.24)*.7-.006,M_GOLD,0));
#elif BODY==3
  r=U(r,vec3(coat,M_INNER,0));
  float bib=smax(torso(p,.10)-folds(p),max(abs(p.x)-mix(.30,.60,smoothstep(-1.52,-1.75,p.y)),max(p.y+1.36,-p.z)),.05);r=U(r,vec3(bib,M_LEATHER,0));
  vec3 q=vec3(abs(p.x),p.yz);float st=seg2(q.xy,vec2(.25,-1.42),vec2(.31,-1.02));r=U(r,vec3(smax(torso(p,.11),max(st-.052,-p.z),.02),M_LEATHER,0));
  r=U(r,vec3(ell(q-vec3(.25,-1.43,.46),vec3(.050,.050,.028)),M_GOLD,0));
  vec3 k=p-vec3(0,-1.80,.60);r=U(r,vec3(box(k,vec3(.22,.14,.035),.03),M_LEATHER,0));
  vec3 c=q-vec3(.145,-1.13,.31);c.xy*=rot(.75);c.yz*=rot(-.45);r=U(r,vec3(box(c,vec3(.13,.085,.030),.028),M_PAPER,0));
  // Pencil and spanner in the pocket.
  r=U(r,vec3(cap(k,vec3(-.09,.05,0),vec3(-.12,.27,0),.028),M_TRIM,0));vec3 w=k-vec3(.09,.24,0);r=U(r,vec3(min(cap(w,vec3(0,-.2,0),vec3(0,-.03,0),.024),smax(length(w.xy)-.060,max(-(abs(w.x)-.024),-(w.y+.01))*1.,.01)+max(0.,abs(w.z)-.018)),M_GOLD,0));
  r=U(r,vec3(sleeve(p,vec3(-.46,-1.32,0),vec3(-.90,-1.62,.06),vec3(-.60,-1.84,.34),.17,.17,.155),M_INNER,0));
  r=U(r,vec3(hand(p,vec3(-.55,-1.88,.40),vec3(.85,-.12,.35),vec3(.1,.3,1),1.,3,1.10),M_SKIN,0));
#elif BODY==4
  float tum=ell(p-vec3(0,-1.92,.10),vec3(.66,.62,.60));t=smin(t,tum,.2);r=U(r,vec3(t,M_INNER,0));
  float jacket=smin(torso(p,.06),ell(p-vec3(0,-1.92,.06),vec3(.75,.68,.64)),.2)-folds(p);
  float open=.20+.10*smoothstep(-1.1,-1.5,p.y);jacket=smax(jacket,-max(abs(p.x)-open,-p.z),.05);r=U(r,vec3(jacket,M_COAT,0));
  vec3 q=vec3(abs(p.x),p.yz),l=q-vec3(.265,-1.26,.36);l.xy*=rot(.42);l.yz*=rot(-.30);l.xz*=rot(-.3);r=U(r,vec3(box(l,vec3(.10,.21,.035),.030),M_COAT,0));
  // Bow tie, brass buttons, and the watch chain.
  vec3 w=q-vec3(.135,-1.16,.43);w.xy*=rot(0.);r=U(r,vec3(smin(ell(w,vec3(.135,.055+.45*max(0.,q.x*.22),.055)),length(p-vec3(0,-1.16,.46))-.058,.015),M_TRIM,0));
  for(int i=0;i<3;i++){float y=-1.42-.19*float(i),z=i==0?.500:i==1?.640:.715;r=U(r,vec3(ell(p-vec3(0,y,z),vec3(.042,.042,.026)),M_GOLD,0));}
  vec2 h=bez(p,vec3(.02,-1.61,.66),vec3(.18,-1.86,.82),vec3(.38,-1.62,.64));r=U(r,vec3(h.x-.014-.006*sin(h.y*70.),M_GOLD,0));
  r=U(r,vec3(sleeve(p,vec3(-.48,-1.32,0),vec3(-.88,-1.62,.10),vec3(-.66,-1.78,.46),.18,.185,.175),M_COAT,0));
  vec3 b=p-vec3(-.58,-1.56,.60);b.xy*=rot(-.16);b.xz*=rot(.35);r=U(r,book(b,vec3(.20,.30,.075)));
  r=U(r,vec3(hand(p,vec3(-.66,-1.80,.64),vec3(.75,.25,.4),vec3(-.35,.2,.9),1.,3,1.12),M_SKIN,0));
#else
  r=U(r,vec3(coat,M_PAPER+.5,0));
  float vest=torso(p,.090)-folds(p);vest=smax(vest,-max(max((abs(p.x)-(p.y+1.56)*.60)*.85,-p.z),-9.),.04);vest=smax(vest,p.y+1.10,.05);r=U(r,vec3(vest,M_COAT,0));
  vec3 q=vec3(abs(p.x),p.yz),c=q-vec3(.145,-1.13,.31);c.xy*=rot(.75);c.yz*=rot(-.45);r=U(r,vec3(box(c,vec3(.135,.085,.030),.028),M_PAPER+.5,0));
  r=U(r,vec3(ell(p-vec3(0,-1.21,.41),vec3(.06,.07,.04)),M_TRIM,0));r=U(r,vec3(smin(cap(p,vec3(0,-1.22,.41),vec3(-.05,-1.42,.455),.034),cap(p,vec3(0,-1.22,.41),vec3(.06,-1.40,.455),.034),.02),M_TRIM,0));
  // Folded arms around a clasped notebook.
  vec3 b=p-vec3(.16,-1.62,.56);b.xy*=rot(-.16);r=U(r,book(b,vec3(.235,.30,.05)));
  r=U(r,vec3(sleeve(p,vec3(.46,-1.32,0),vec3(.82,-1.70,.16),vec3(.16,-1.82,.70),.165,.17,.14),M_PAPER+.5,0));
  r=U(r,vec3(sleeve(p,vec3(-.46,-1.32,0),vec3(-.82,-1.72,.16),vec3(-.22,-1.72,.62),.165,.17,.14),M_PAPER+.5,0));
  r=U(r,vec3(hand(p,vec3(-.16,-1.71,.66),vec3(.9,.28,.1),vec3(.1,0,1),1.,3,1.05),M_SKIN,0));
  r=U(r,vec3(hand(p,vec3(.10,-1.84,.74),vec3(-.95,.10,-.1),vec3(0,.1,1),-1.,3,1.05),M_SKIN,0));
#endif
  return r;
}
vec3 sArm(vec3 p){
  vec3 r=vec3(9,0,2);
#if BODY==0
  r=vec3(sleeve(p,vec3(.46,-1.34,.04),vec3(.84,-1.66,.30),vec3(.60,-1.42,.78),.17,.185,.19),M_COAT,2);
  r=U(r,vec3(hand(p,vec3(.54,-1.34,.87),vec3(-.62,.62,.10),vec3(-.25,.1,-1),1.,3,1.14),M_SKIN,2));
#elif BODY==1
  r=vec3(sleeve(p,vec3(-.46,-1.34,.04),vec3(-.94,-1.66,.16),vec3(-1.06,-1.26,.46),.17,.17,.165),M_COAT,2);
  r=U(r,vec3(cone(p,vec3(-1.055,-1.31,.43),vec3(-1.07,-1.22,.48),.178,.178),M_TRIM,2));
  r=U(r,vec3(hand(p,vec3(-1.08,-1.10,.53),vec3(-.12,1,.16),vec3(.15,-.1,1),-1.,0,1.22),M_SKIN,2));
#elif BODY==2
  r=vec3(sleeve(p,vec3(.46,-1.34,.04),vec3(.94,-1.68,.16),vec3(1.08,-1.30,.44),.17,.185,.205),M_COAT,2);
  r=U(r,vec3(cone(p,vec3(1.07,-1.33,.42),vec3(1.09,-1.25,.47),.212,.215),M_TRIM,2));
  r=U(r,vec3(hand(p,vec3(1.11,-1.13,.53),vec3(.10,1,.05),vec3(-.15,0,1),1.,1,1.22),M_SKIN,2));
#elif BODY==3
  r=vec3(sleeve(p,vec3(.46,-1.34,.04),vec3(.96,-1.66,.16),vec3(1.00,-1.42,.50),.17,.17,.155),M_INNER,2);
  r=U(r,vec3(hand(p,vec3(1.00,-1.34,.58),vec3(0,1,.10),vec3(-.2,0,1),1.,2,1.16),M_SKIN,2));
  vec3 g=p-vec3(1.0,-.90,.66);g.xz*=rot(.28);float a=atan(g.y,g.x),l=length(g.xy),teeth=.030*smoothstep(-.35,.35,cos(a*9.));
  float d=max(l-.215-teeth,abs(g.z)-.050);d=smax(d,-(l-.085),.02);d=smax(d,-max(abs(l-.150)-.026,-(abs(g.z)-.034)),.015);r=U(r,vec3(d*.8-.008,M_GOLD,2));
#elif BODY==4
  r=vec3(sleeve(p,vec3(.48,-1.34,.04),vec3(1.04,-1.66,.06),vec3(.80,-1.86,.40),.18,.185,.17),M_COAT,2);
  r=U(r,vec3(hand(p,vec3(.74,-1.90,.46),vec3(-.85,-.10,.35),vec3(.1,.3,1),-1.,3,1.14),M_SKIN,2));
#endif
  return r;
}
//GLASSES
vec3 mapAll(vec3 p){
  vec3 r=U(sBody(p),sHead(p));
#if BODY!=5
  r=U(r,sArm(p));
#endif
  return r;
}
// Each layer is drawn against everything behind it, so moving parts never reveal a hole.
vec3 mapView(vec3 p){
  vec3 r=sBody(p);
#if LAYER>=1
  r=U(r,sHead(p));
#endif
#if LAYER==2&&BODY!=5
  r=U(r,sArm(p));
#endif
#if LAYER==3
  r=U(r,glasses(toHead(p)));
#endif
  return r;
}
void camera(vec2 uv,out vec3 ro,out vec3 rd){
  vec3 at=vec3(0,-.13,0);ro=at+vec3(0,1.15,11.);vec3 f=normalize(at-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);rd=normalize(f*11.06+(r*uv.x+u*uv.y)*3.86);
}

