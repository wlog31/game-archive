//HATS-BEGIN
#define M_WIG 20.
#define M_VELVET 21.
#define M_RIBBON 22.
#if BODY==1
const float crown=1.10;
#else
const float crown=1.;
#endif
vec3 hat(vec3 p){
  vec3 r=vec3(9,M_WIG,1);vec3 q=vec3(abs(p.x),p.yz);
#if HAT==1
  // Powdered peruke: high combed front, three stacked side rolls, satin bow.
  float d=hairShell(p,.12,vec2(0,-.40),vec2(.84,.97),-.50,vec3(0,.93,.36),20.);
  d=smin(d,lock(q,vec3(.06,.78,.62),vec3(.30,1.34,.72),vec3(.86,.46,.46),.25,.10),.05);
  d=smin(d,lock(q,vec3(.06,.90,.40),vec3(.34,1.42,.34),vec3(.94,.62,.10),.27,.12),.06);
  d=smax(d,.035-abs(p.x)*1.4-max(0.,.45-p.y),.05);
  for(int i=0;i<3;i++){float y=.20-.31*float(i);vec3 c=q-vec3(1.07-.03*float(i),y,.14);float l=length(c.xy),sp=.020*sin(l*52.-atan(c.y,c.x))*smoothstep(.10,.30,c.z);
    float roll=max(l-.175,abs(c.z)-.34);roll=length(max(vec2(l-.105,abs(c.z)-.27),0.))+min(max(l-.105,abs(c.z)-.27),0.)-.07;d=smin(d,roll+sp-.005*sin(c.z*34.),.02);}
  r.x=d*.88;
  vec3 b=q-vec3(1.03,-.67,.22);r=U(r,vec3(smin(ell(b-vec3(.10,.03,0),vec3(.125,.075,.05)),ell(b-vec3(-.10,.03,0),vec3(.125,.075,.05)),.02),M_RIBBON,1));r=U(r,vec3(length(b-vec3(0,.03,.03))-.052,M_RIBBON,1));
#elif HAT==2
  // Full-bottomed wig: a waved crown over long corkscrew ringlets.
  float d=hairShell(p,.13,vec2(0,-.40),vec2(.82,.97),-.55,vec3(0,.93,.36),16.);
  d=smin(d,lock(q,vec3(.07,.80,.60),vec3(.34,1.42,.72),vec3(.92,.42,.48),.27,.14),.05);
  d=smin(d,lock(q,vec3(.06,.92,.35),vec3(.40,1.48,.30),vec3(1.02,.52,.10),.29,.16),.06);
  d=smax(d,.035-abs(p.x)*1.4-max(0.,.45-p.y),.05);
  for(int i=0;i<3;i++){float f=float(i);vec3 c=q-vec3(1.02+.10*f,0,.46-.33*f);float y=clamp(p.y,-1.22+.10*f,.22-.05*f);c.x-=.07*sin((p.y+.4)*2.2);
    float l=length(vec3(c.x,p.y-y,c.z)),a=atan(c.z,c.x);d=smin(d,l-.165-.030*sin(a*(p.x<0.?-1.:1.)+p.y*19.),.025);}
  r.x=d*.82;
  vec3 b=p-vec3(1.13,-1.02,.66);r=U(r,vec3(smin(ell(b-vec3(.13,.03,0),vec3(.15,.085,.055)),ell(b+vec3(.13,-.03,0),vec3(.15,.085,.055)),.02),M_RIBBON,1));r=U(r,vec3(length(b-vec3(0,.03,.03))-.062,M_RIBBON,1));
  r=U(r,vec3(smin(cone(b,vec3(0),vec3(-.10,-.24,.02),.03,.05),cone(b,vec3(0),vec3(.10,-.24,.02),.03,.05),.01),M_RIBBON,1));
#elif HAT==3
  // Velvet beret, slouched to one side with a small embroidered sprig.
  vec3 c=p-vec3(0,.50,-.04);c.xy*=rot(-.13);c.yz*=rot(.12);c/=crown;
  float puff=ell(c-vec3(.13,.28,-.08),vec3(1.28,.40,1.20));puff=smin(puff,ell(c-vec3(.50,.20,.10),vec3(.86,.34,.95)),.2);
  float a=atan(c.x,c.z);puff-=.016*sin(a*11.)*smoothstep(.45,1.1,length(c.xz))*smoothstep(.32,.0,c.y);
  r=vec3(puff*crown,M_VELVET,1);
  vec2 k=vec2(length(c.xz)-1.03,c.y+.02);r=U(r,vec3((length(max(abs(k)-vec2(.02,.065),0.))-.035)*crown,M_RIBBON,1));
  r=U(r,vec3(cap(c,vec3(.13,.60,-.08),vec3(.17,.78,-.10),.040)*crown,M_VELVET,1));
  for(int i=0;i<7;i++){float f=float(i),k=i==6?0.:mod(f,2.)*2.-1.,t=-.66+f*.062;vec3 o=vec3(sin(t)*1.20,.20+f*.030+k*.050,cos(t)*1.13+.015);vec3 e=c-o;e.xz*=rot(t);e.xy*=rot(-.42-k*.62);r=U(r,vec3(ell(e,vec3(.070,.029,.040))*crown,M_GOLD,1));}
  r=U(r,vec3(tube(c,vec3(sin(-.72)*1.20,.16,cos(-.72)*1.13+.02),vec3(sin(-.5)*1.25,.27,cos(-.5)*1.18+.02),vec3(sin(-.28)*1.20,.37,cos(-.28)*1.12+.02),.013,.013)*crown,M_GOLD,1));
#elif HAT==4
  vec3 c=p-vec3(0,.50,-.05);c.xy*=rot(.05);c.yz*=rot(-.05);c/=crown;
  float band=max(length(c.xz/vec2(1.06,1.03))-1.,abs(c.y-.22)-.30);band=smax(length(c.xz/vec2(1.07-.10*c.y,1.04-.10*c.y))-1.,abs(c.y-.22)-.30,.05);
  r=vec3(band*.9*crown,M_VELVET,1);
  vec3 b=c-vec3(0,.60,0);b.yz*=rot(-.13);b.xz*=rot(.62);r=U(r,vec3(box(b,vec3(1.06,.045,1.06),.035)*crown,M_VELVET,1));
  r=U(r,vec3(ell(b-vec3(0,.065,0),vec3(.10,.05,.10))*crown,M_GOLD,1));
  vec3 e=vec3(.98,.07,.62);r=U(r,vec3(tube(b,vec3(0,.07,0),vec3(.5,.10,.22),e,.022,.022)*crown,M_GOLD,1));
  // The tassel hangs straight down from the board's nearest corner.
  vec3 t=b-e;t.xz*=rot(-.62);t.yz*=rot(.13);r=U(r,vec3(cap(t,vec3(0),vec3(.05,-.34,.05),.022)*crown,M_GOLD,1));
  vec3 z=t-vec3(.05,-.36,.05);r=U(r,vec3((length(z)-.070)*crown,M_GOLD,1));float g=atan(z.x,z.z);r=U(r,vec3((cone(z,vec3(0,-.05,0),vec3(0,-.34,0),.060,.105)-.010*sin(g*9.))*.85*crown,M_GOLD,1));
#elif HAT==5
#if BODY==1
  const float R=1.37;
#elif BODY==3
  const float R=1.17;
#else
  const float R=1.11;
#endif
  vec3 c=p-vec3(0,.47,-.04);c.yz*=rot(.16);q=vec3(abs(c.x),c.yz);
  r=vec3(length(vec2(length(c.xz)-R,c.y))-.026,M_GOLD,1);
  for(int i=0;i<9;i++){float t=.17+float(i)*.235,k=mod(float(i),2.)*2.-1.;vec3 o=vec3(sin(t)*R,.055*k+.035,cos(t)*R);vec3 e=q-o;e.xz*=rot(t);e.xy*=rot(-.60*k-.10);e.z-=.04;
    float leaf=ell(e,vec3(.165,.075,.034));leaf=max(leaf,-(abs(e.y)-.004)*1.-.018*step(0.,-e.z)-.012);r=U(r,vec3(leaf*.9,M_GOLD,1));}
  vec3 g=c-vec3(0,.04,R+.04);g.xy*=rot(.7854);r=U(r,vec3(box(g,vec3(.085,.085,.045),.018),M_GOLD,1));r=U(r,vec3(box(g-vec3(0,0,.035),vec3(.052,.052,.03),.02),M_RIBBON,1));
#endif
  return r;
}
// Positive above the sweatband: hair is tucked smoothly below it.
float hatClear(vec3 p){
#if HAT==3
  vec3 c=p-vec3(0,.50,-.04);c.xy*=rot(-.13);c.yz*=rot(.12);return (c.y+.02)*.72+.80*max(0.,length(c.xz)-1.00*crown);
#elif HAT==4
  vec3 c=p-vec3(0,.50,-.05);return (c.y+.02)*.72+.80*max(0.,length(c.xz)-1.00*crown);
#else
  return -9.;
#endif
}
//HATS-END
//GLASSES-BEGIN
#define M_LENS 30.
#define M_HORN 31.
vec3 frames(vec3 p){
  vec3 r=vec3(9,M_GOLD,3);vec3 q=vec3(abs(p.x),p.yz);
#if FACE==1
  vec3 c=q-vec3(.375,-.205,1.005);c.xz*=rot(.20);r.x=tor(c,.275,.026);
  r.x=min(r.x,tube(q,vec3(0,-.135,1.075),vec3(.06,-.130,1.07),vec3(.115,-.19,1.05),.022,.022));
  r.x=min(r.x,tube(q,vec3(.640,-.17,.95),vec3(.90,-.15,.86),vec3(1.02,-.14,.10),.022,.022));
#elif FACE==2
  vec3 c=q-vec3(.375,-.285,1.02);c.xz*=rot(.20);float a=tor(c,.265,.034);a=smax(a,c.y-.02,.02);
  a=min(a,cap(c,vec3(-.262,.02,0),vec3(.262,.02,0),.034));r=vec3(a,M_HORN,3);
  r=U(r,vec3(tube(q,vec3(0,-.235,1.085),vec3(.06,-.235,1.08),vec3(.125,-.265,1.06),.024,.024),M_GOLD,3));
  r=U(r,vec3(tube(q,vec3(.632,-.265,.96),vec3(.90,-.20,.86),vec3(1.02,-.14,.10),.026,.022),M_HORN,3));r=U(r,vec3(length(q-vec3(.635,-.265,.985))-.034,M_GOLD,3));
#elif FACE==3
  vec3 c=p-vec3(.375,-.205,1.0);c.xz*=rot(.20);r.x=min(tor(c,.285,.034),tor(c-vec3(0,0,.012),.250,.012));
  r.x=min(r.x,tor(c-vec3(.235,-.235,0),.035,.013));
  // A chain of small links drapes past the cheek.
  vec2 h=bez(p,vec3(.63,-.45,.94),vec3(.92,-.86,.84),vec3(.80,-1.02,.52));r.x=min(r.x,(h.x-.015-.008*sin(h.y*88.))*.8);
#elif FACE==4
  vec3 c=q-vec3(.375,-.205,1.005);c.xz*=rot(.20);vec2 b=abs(c.xy)-vec2(.275,.215)+.09;float d=length(max(b,0.))+min(max(b.x,b.y),0.)-.09;
  r=vec3(length(max(vec2(abs(d)-.016,abs(c.z)-.016),0.))-.022,M_HORN,3);
  r=U(r,vec3(tube(q,vec3(0,-.150,1.080),vec3(.06,-.145,1.075),vec3(.110,-.175,1.055),.034,.034),M_HORN,3));
  r=U(r,vec3(tube(q,vec3(.645,-.12,.95),vec3(.90,-.12,.86),vec3(1.02,-.14,.10),.032,.026),M_HORN,3));r=U(r,vec3(length(q-vec3(.635,-.105,.985))-.024,M_GOLD,3));
#endif
  return r;
}
vec3 glasses(vec3 p){
  vec3 r=frames(p),q=vec3(abs(p.x),p.yz);float d=9.;
#if FACE==1
  vec3 c=q-vec3(.375,-.205,1.005);c.xz*=rot(.20);d=max(length(c.xy)-.27,abs(c.z)-.004);
#elif FACE==2
  vec3 c=q-vec3(.375,-.285,1.02);c.xz*=rot(.20);d=max(max(length(c.xy)-.26,c.y-.02),abs(c.z)-.004);
#elif FACE==3
  vec3 c=p-vec3(.375,-.205,1.0);c.xz*=rot(.20);d=max(length(c.xy)-.28,abs(c.z)-.004);
#elif FACE==4
  vec3 c=q-vec3(.375,-.205,1.005);c.xz*=rot(.20);d=max(max(abs(c.x)-.27,abs(c.y)-.21),abs(c.z)-.004);
#endif
  return U(r,vec3(d,M_LENS,3));
}
//GLASSES-END
//SURFACE-BEGIN
void extraSurface(float m,vec3 p,inout Surface s){
  if(m==20.){
#if HAT==2
    s=Surface(HEX(b4bcc6),.50,0.,.045,0.,0.);
#else
    s=Surface(HEX(efe3cb),.55,0.,.04,0.,0.);
#endif
  }
  else if(m==21.){
#if HAT==4
    s=Surface(HEX(27304a),.75,0.,.03,0.,0.);
#else
    s=Surface(HEX(43365c),.70,0.,.045,0.,0.);
#endif
  }
  else if(m==22.){
#if HAT==5
    s=Surface(HEX(1f8a6e),.15,0.,.07,0.,0.);
#elif HAT==3
    s=Surface(HEX(2b2340),.55,0.,.04,0.,0.);
#else
    s=Surface(HEX(2c3a63),.30,0.,.06,0.,0.);
#endif
  }
  else if(m==31.){float n=noise(p*vec3(13.,17.,13.));s=Surface(mix(HEX(3b1a0c),HEX(b5642a),smoothstep(.42,.68,n)),.18,0.,.055,0.,0.);}
  else if(m==40.)s=Surface(HEX(d5dde2),.22,1.,1.,0.,0.);
  else if(m==41.){float n=noise(vec3(p.x*3.,p.y*26.,p.z*26.))*.6+noise(p*vec3(6.,60.,60.))*.4;s=Surface(mix(HEX(7c4526),HEX(b97744),n),.42,0.,.045,0.,0.);
#if ITEM==2
    s.color=mix(HEX(2b1d1c),HEX(5a3a33),n);s.rough=.30;
#endif
  }
  else if(m==42.)s=Surface(HEX(17544f),.14,0.,.07,0.,0.);
  else if(m==43.)s=Surface(HEX(c8453a),.22,0.,.055,0.,0.);
  else if(m==44.)s=Surface(HEX(f5ead2),.55,0.,.04,0.,0.);
  else if(m==45.)s=Surface(HEX(3f78b5),.22,0.,.055,0.,0.);
  else if(m==46.)s=Surface(HEX(2a2732),.40,0.,.045,0.,0.);
  else if(m==47.)s=Surface(HEX(d98a5a),.28,1.,1.,0.,0.);
  else if(m==48.)s=Surface(HEX(4ba58a),.22,0.,.055,0.,0.);
}
//SURFACE-END
//LENS-BEGIN
vec4 lens(vec3 q){
  vec2 c=vec2(q.x-sign(q.x)*.375,q.y+.205);float s=c.x*.72+c.y*.70;
  float a=.07+.30*smoothstep(.035,.0,abs(s-.095)-.030)+.22*smoothstep(.02,.0,abs(s-.005)-.006);a*=.75+.5*smoothstep(-.2,.2,c.y);return vec4(vec3(1.02,1.07,1.10)*a,a);
}
vec4 glassesFinish(vec3 p,vec3 h,vec3 rd){
  if(h.z==3.)return h.y==30.?lens(toHead(p)):vec4(shade(p,h,rd),1);
  if(h.z!=1.)return vec4(0);
  // The frames leave a soft contact shadow on the face behind them.
  vec3 l=inCone(keyDir,.22);float t=.03;for(int i=0;i<20;i++){float d=frames(toHead(p+l*t)).x;if(d<.004)return vec4(0,0,0,.34);t+=max(d,.012);if(t>.6)break;}return vec4(0);
}
//LENS-END
