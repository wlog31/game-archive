#if BODY==0
const vec3 skinC=HEX(eebd98),blush=HEX(e5796a),hairC=HEX(d3d5d6),coatC=HEX(e9dcc0),innerC=HEX(1f6f6a),trimC=HEX(b0433a),iris0=HEX(1d3a44),iris1=HEX(5fa3ac),browC=HEX(efeeea),coverC=HEX(7a4a34);
#elif BODY==1
const vec3 skinC=HEX(a3623f),blush=HEX(b8443a),hairC=HEX(3a2320),coatC=HEX(a32c40),innerC=HEX(f0b545),trimC=HEX(d1505c),iris0=HEX(301509),iris1=HEX(a9672c),browC=HEX(2a1917),coverC=HEX(3b5f58);
#elif BODY==2
const vec3 skinC=HEX(f9d3bb),blush=HEX(f0877f),hairC=HEX(242a41),coatC=HEX(2f4d8f),innerC=HEX(f4ead6),trimC=HEX(d8a64a),iris0=HEX(141a3a),iris1=HEX(5d74c4),browC=HEX(262b40),coverC=HEX(304a7c);
#elif BODY==3
const vec3 skinC=HEX(f8c8a4),blush=HEX(ee7a5e),hairC=HEX(b4491c),coatC=HEX(f3e8d1),innerC=HEX(f1e6d0),trimC=HEX(e8a92f),iris0=HEX(173a22),iris1=HEX(6fae55),browC=HEX(a4431c),coverC=HEX(7a4a34);
#elif BODY==4
const vec3 skinC=HEX(dea27a),blush=HEX(d8604c),hairC=HEX(3c241c),coatC=HEX(1f6b52),innerC=HEX(f1e3c6),trimC=HEX(a8323a),iris0=HEX(24120a),iris1=HEX(8a5a30),browC=HEX(38211a),coverC=HEX(9a3b34);
#else
const vec3 skinC=HEX(d39a78),blush=HEX(d3645a),hairC=HEX(262338),coatC=HEX(7a4f99),innerC=HEX(f3ead9),trimC=HEX(5d357a),iris0=HEX(2a1440),iris1=HEX(9a6ac4),browC=HEX(25202f),coverC=HEX(d08a3c);
#endif
float line2(float d,float w,float e){return 1.-smoothstep(w-e,w+e,abs(d));}
// Eyes, blush, freckles and small mouths are painted on the face in head space.
void paintFace(vec3 p,inout Surface s){
  if(p.z<.1)return;
  float side=sign(p.x);vec2 c=p.xy-vec2(side*eyeC.x,eyeC.y);vec2 o=vec2(c.x*side,c.y);
  s.color=mix(s.color,blush,.50*smoothstep(1.,.1,length((vec2(abs(p.x),p.y)-vec2(.60,-.455))/vec2(.235,.165))));
  s.color=mix(s.color,blush,.22*smoothstep(1.,.2,length((p.xy-vec2(0,-.37))/vec2(.14,.12)))*step(.8,p.z));
#if BODY==3
  for(int i=0;i<3;i++){vec2 f=vec2(.49+.095*float(i),-.40-.065*mod(float(i),2.));s.color=mix(s.color,HEX(c46a3c),.65*smoothstep(.023,.013,length(vec2(abs(p.x),p.y)-f)));}
#endif
#if BODY==0||BODY==4
  float crow=min(seg2(o,vec2(.205,.03),vec2(.265,.07)),seg2(o,vec2(.21,-.02),vec2(.28,-.02)));s.color=mix(s.color,s.color*vec3(.70,.55,.48),.6*smoothstep(.014,.004,crow));
#endif
  const vec3 ink=HEX(1d1216);vec2 e=c/eyeR;float r=length(e),aa=.035;
#if LAYER==4||BODY==4
#if BODY==4
  float arc=ell2(c-vec2(0,-.075),vec2(.165,.155)),fade=smoothstep(-.085,-.05,c.y);
#else
  float arc=ell2(c-vec2(0,.02),vec2(eyeR.x*1.02,.115)),fade=smoothstep(.03,-.01,c.y);
#endif
  s.color=mix(s.color,ink,line2(arc,.023*(.55+.45*fade),.006)*fade);return;
#endif
#if BODY==0
  float lid=o.y-(.125-.10*o.x);
#elif BODY==5
  float lid=o.y-(.115+.18*o.x);
#else
  float lid=-1.;
#endif
#if BODY==0
  const vec2 gaze=vec2(-.012,.004);
#elif BODY==2
  const vec2 gaze=vec2(.026,.026);
#elif BODY==3
  const vec2 gaze=vec2(.026,-.004);
#elif BODY==5
  const vec2 gaze=vec2(-.034,.0);
#else
  const vec2 gaze=vec2(0,.0);
#endif
  float open=smoothstep(1.+aa,1.-aa,r)*smoothstep(.006,-.006,lid);
  vec3 white=mix(HEX(fffaf3),HEX(b9a9b0),smoothstep(.1,1.,e.y+.15));
  vec2 ic=c-gaze-vec2(0,.012);vec2 q=ic/(eyeR*vec2(.83,.90));float ir=length(q);
  vec3 iris=mix(iris1*1.25,iris0,smoothstep(-.75,.55,q.y));iris=mix(iris,iris0*.45,smoothstep(.74,.98,ir));iris+=iris1*.55*smoothstep(.6,.0,length((q-vec2(0,-.58))/vec2(.75,.42)));
  iris=mix(iris,HEX(0c0708),smoothstep(.50,.44,ir));
  vec3 eye=mix(white,iris,smoothstep(1.05,.97,ir));
  float shine=smoothstep(.30,.25,length((q-vec2(-.34,.42))/vec2(1.,1.08))),tiny=smoothstep(.15,.11,length(q-vec2(.36,-.40)));
  eye=mix(eye,vec3(1),max(shine,tiny*.85));
  s.color=mix(s.color,eye,open);s.rough=mix(s.rough,.16,open);s.spec=mix(s.spec,.05,open);s.soft*=1.-open;s.emit=max(s.emit,open*max(shine*.75,tiny*.4));
  // Thick upper lash line, tapering toward the nose.
  float up=smoothstep(-.35,.55,e.y+.30*o.x/eyeR.x),lash=line2(r-1.02,.115*up,.04)*up;
#if BODY==0||BODY==5
  lash=max(lash*step(lid,.0),line2(lid,.017,.006)*smoothstep(1.12,1.04,r));
#endif
#if BODY==1||BODY==2||BODY==5
  vec2 k=eyeR*vec2(.90,.50);lash=max(lash,smoothstep(.022,.010,seg2(o,k,k+vec2(.060,.045))));lash=max(lash,smoothstep(.018,.008,seg2(o,k+vec2(.008,-.045),k+vec2(.062,-.022))));
#endif
  s.color=mix(s.color,ink,lash);s.soft*=1.-lash;
  s.color=mix(s.color,s.color*vec3(.62,.45,.42),.45*line2(r-1.03,.03,.03)*smoothstep(-.3,-.8,e.y));
#if BODY==2
  float m=min(length(vec2(p.x-.0,max(0.,abs(p.y+.555)-.0))),9.);vec2 u=p.xy-vec2(.0,-.50);float smile=line2(ell2(u,vec2(.095,.075)),.015,.005)*smoothstep(-.018,-.034,u.y);s.color=mix(s.color,HEX(a13c40),smile);
#elif BODY==5
  float smirk=abs(p.y-(-.575+.10*p.x+1.6*p.x*p.x*step(0.,p.x)+.5*p.x*p.x));s.color=mix(s.color,HEX(8a3032),smoothstep(.017,.008,smirk)*smoothstep(.145,.125,abs(p.x-.015)));
#endif
#if BODY==1
  float lip=mouthShape(p.xy);s.color=mix(s.color,HEX(b23c44),.75*smoothstep(.035,.01,lip)*step(p.y,-.56));
#endif
}
Surface surface(vec3 p,vec3 h){
  Surface s=Surface(vec3(.8),.6,0.,.035,0.,0.);float m=h.y;bool onHead=h.z==1.||h.z==3.;vec3 q=onHead?toHead(p):p;
  if(m==M_FACE||m==M_SKIN){s=Surface(skinC,.50,0.,.032,1.,0.);if(m==M_FACE)paintFace(q,s);else s.color=mix(s.color,blush,.12);}
  else if(m==M_HAIR||m==M_BEARD){s=Surface(hairC,.40,0.,.05,0.,0.);
#if BODY==0
    s.rough=.62;s.spec=.03;s.color*=.94+.10*smoothstep(-1.,1.,q.y);
#elif BODY==5
    float st=bez(q,S(.31,.78,1.2),vec3(-.22,.86,1.16),vec3(-.80,.0,.84)).x;if(m==M_HAIR)s.color=mix(s.color,HEX(bdbacb),smoothstep(.100,.080,st)*step(.2,q.z));
#else
    s.color*=.9+.35*smoothstep(-.6,1.2,q.y);
#endif
  }
  else if(m==M_BROW)s=Surface(browC,.6,0.,.03,0.,0.);
  else if(m==M_COAT)s=Surface(coatC,.82,0.,.025,0.,0.);
  else if(m==M_INNER)s=Surface(innerC,.80,0.,.025,0.,0.);
  else if(m==M_TRIM)s=Surface(trimC,.66,0.,.035,0.,0.);
  else if(m==M_GOLD)s=Surface(HEX(efbe62),.26,1.,1.,0.,0.);
  else if(m==M_PAPER){s=Surface(HEX(f6e9cb),.85,0.,.02,0.,0.);
#if BODY==1
    vec3 b=p-vec3(.10,-1.66,.70);b.yz*=rot(.62);b.xy*=rot(-.06);float row=abs(fract((b.y+.17)/.062)-.5);float ink=smoothstep(.14,.06,row)*step(abs(b.y),.16)*step(.06,abs(b.x))*step(abs(b.x),.40-.10*step(.5,fract(floor((b.y+.17)/.062)*.37)))*step(0.,b.z);s.color=mix(s.color,HEX(8a6a4c),ink*.75);
#endif
  }
  else if(m==M_PAPER+.5)s=Surface(innerC,.80,0.,.025,0.,0.);
  else if(m==M_COVER)s=Surface(coverC,.48,0.,.045,0.,0.);
  else if(m==M_LEATHER)s=Surface(HEX(a1602f),.50,0.,.045,0.,0.);
  else if(m==M_MOUTH)s=Surface(HEX(6e1f22),.5,0.,.03,0.,0.);
  else if(m==M_TEETH)s=Surface(HEX(fffaf0),.25,0.,.05,.3,0.);
  else if(m==M_TONGUE)s=Surface(HEX(e8746c),.4,0.,.04,.6,0.);
  else extraSurface(m,q,s);
  return s;
}
vec3 bump(vec3 p,vec3 h,vec3 n){
  float m=h.y,a=0.;vec3 q=h.z==1.?toHead(p):p;
  if(m==M_COAT||m==M_INNER||m==M_PAPER+.5){
#if BODY==5
    if(m==M_COAT){vec2 k=q.xy*vec2(26.,22.);vec3 g=vec3(cos(k.x*2.)*.22,sin(k.y*2.+abs(sin(k.x))*3.)*.22,0);return normalize(n+g*.8);}
#endif
    vec3 k=q*95.;return normalize(n+.10*vec3(sin(k.x)*cos(k.y*.5),sin(k.y)*cos(k.x*.5),sin(k.z)*.5)+.10*(vec3(noise(q*38.),noise(q*38.+7.),noise(q*38.+13.))-.5));
  }
  if(m==M_LEATHER||m==M_COVER)a=.16;else if(m==M_PAPER)a=.05;
  return a>0.?normalize(n+a*(vec3(noise(q*30.),noise(q*30.+7.),noise(q*30.+13.))-.5)):n;
}
//FINISH-BEGIN
vec4 finish(vec3 p,vec3 h,vec3 rd){
#if LAYER==0
  return vec4(shade(p,h,rd),1);
#elif LAYER==1
  return h.z==1.?vec4(shade(p,h,rd),1):vec4(0);
#elif LAYER==2
  return h.z==2.?vec4(shade(p,h,rd),1):vec4(0);
#elif LAYER==4
  // Closed lids: only the skin around each eye, faded at its border.
  vec3 q=toHead(p);if(h.y!=M_FACE)return vec4(0);float e=length((vec2(abs(q.x),q.y)-eyeC-vec2(.02,.01))/(eyeR+vec2(.115,.075)));float a=smoothstep(1.,.86,e);return a>0.?vec4(shade(p,h,rd)*a,a):vec4(0);
#else
  return glassesFinish(p,h,rd);
#endif
}
//FINISH-END
