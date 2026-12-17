// Single products share the scholars' materials, light and camera style.
#define FIELD_MARGIN .05
#define CAMERA_NEAR 5.
#define CAMERA_FAR 14.
#define M_STEEL 40.
#define M_WOOD 41.
#define M_LACQUER 42.
#define M_RED 43.
#define M_IVORY 44.
#define M_BLUE 45.
#define M_DARK 46.
#define M_COPPER 47.
#define M_JADE 48.
#define M_GOLD 7.
#define M_PAPER 8.
#define M_LEATHER 15.
float skull(vec3 p){return ell(p-vec3(0,.12,-.05),vec3(.98,.92,.93));}
vec3 toHead(vec3 p){return p;}
//HAIR
//HATS
//GLASSES
float tri(vec2 p,vec2 a,vec2 b,vec2 c){vec2 e0=b-a,e1=c-b,e2=a-c;vec2 n0=normalize(vec2(e0.y,-e0.x)),n1=normalize(vec2(e1.y,-e1.x)),n2=normalize(vec2(e2.y,-e2.x));return max(dot(p-a,n0),max(dot(p-b,n1),dot(p-c,n2)));}
vec3 item(vec3 p){
  vec3 r=vec3(9,M_GOLD,0);vec3 q=vec3(abs(p.x),p.yz);
#if ITEM==1
  r=U(r,vec3(cone(p,vec3(0,.72,.0),vec3(-.46,-.66,.02),.085,.050),M_GOLD,0));r=U(r,vec3(cone(p,vec3(0,.72,0),vec3(.36,-.28,.02),.085,.060),M_GOLD,0));
  r=U(r,vec3(cone(p,vec3(-.46,-.66,.02),vec3(-.54,-.95,.02),.040,.004),M_STEEL,0));
  r=U(r,vec3(cap(p,vec3(.37,-.30,.02),vec3(.52,-.76,.02),.072),M_RED,0));r=U(r,vec3(cone(p,vec3(.52,-.78,.02),vec3(.565,-.91,.02),.066,.022),M_IVORY,0));r=U(r,vec3(cone(p,vec3(.56,-.89,.02),vec3(.58,-.95,.02),.024,.004),M_DARK,0));
  r=U(r,vec3(cap(p,vec3(.33,-.19,.02),vec3(.385,-.36,.02),.095),M_GOLD,0));
  r=U(r,vec3(cyl((p-vec3(0,.72,0)).xzy,.165,.085,.03),M_GOLD,0));r=U(r,vec3(cyl((p-vec3(0,.72,.09)).xzy,.085,.03,.015),M_STEEL,0));r=U(r,vec3(cap(p,vec3(0,.85,0),vec3(0,1.0,0),.055),M_GOLD,0));
  r=U(r,vec3(cap(p,vec3(-.42,.06,.06),vec3(.42,.06,.06),.026),M_STEEL,0));vec3 k=p-vec3(0,.06,.06);r=U(r,vec3(cyl(k.yxz,.10+.008*sin(atan(k.y,k.z)*14.),.05,.02),M_GOLD,0));
#elif ITEM==2
  p.xz*=rot(-.28);vec2 a=vec2(-.86,-.78),b=vec2(.84,-.78),c=vec2(.84,.92);float o=tri(p.xy,a,b,c)+.05,h=tri(p.xy,vec2(-.14,-.48),vec2(.52,-.48),vec2(.52,.18))+.03;
  float d=max(o,-h+.0);vec2 w=vec2(d,abs(p.z)-.07);r=vec3(length(max(w,0.))+min(max(w.x,w.y),0.)-.045,M_WOOD,0);
  for(int i=0;i<12;i++){float f=float(i);r=U(r,vec3(box(p-vec3(-.50+f*.11,-.735+(mod(f,3.)<.5?.02:0.),.112),vec3(.011,mod(f,3.)<.5?.055:.032,.012),.005),M_GOLD,0));r=U(r,vec3(box(p-vec3(.795-(mod(f,3.)<.5?.02:0.),-.55+f*.11,.112),vec3(mod(f,3.)<.5?.055:.032,.011,.012),.005),M_GOLD,0));}
  r=U(r,vec3(cyl((p-vec3(.66,-.62,.11)).xzy,.06,.03,.015),M_GOLD,0));
#elif ITEM==3
  p.xz*=rot(-.22);vec3 k=p-vec3(0,.66,0);float l=length(k.xy),an=atan(k.x,-k.y);
  float arc=max(abs(l-1.36)-.10,abs(an)-.58);vec2 w=vec2(arc,abs(p.z)-.045);r=vec3((length(max(w,0.))+min(max(w.x,w.y),0.)-.025),M_GOLD,0);
  r=U(r,vec3(cap(q,vec3(0,.66,0),vec3(.70,-.50,0),.062),M_GOLD,0));r=U(r,vec3(cap(q,vec3(0,-.08,0),vec3(.36,-.08,0),.040),M_GOLD,0));
  float ar=atan(sin(an*26.))*.02;r=U(r,vec3(max(max(abs(l-1.40)-.035,abs(an)-.54),abs(p.z-.07)-.012+max(0.,-ar)),M_STEEL,0));
  r=U(r,vec3(cone(p,vec3(0,.66,.10),vec3(.26,-.80,.10),.075,.050),M_COPPER,0));r=U(r,vec3(cyl((p-vec3(0,.66,.08)).xzy,.15,.09,.03),M_GOLD,0));r=U(r,vec3(cyl((p-vec3(.265,-.82,.12)).xzy,.095,.05,.02),M_STEEL,0));
  vec3 t=p-vec3(-.02,.22,.26);t.xy*=rot(.12);r=U(r,vec3(cap(t,vec3(-.42,0,0),vec3(.30,0,0),.115),M_LACQUER,0));vec3 e=t.yxz;r=U(r,vec3(cyl(e-vec3(0,.36,0),.150,.10,.02),M_GOLD,0));r=U(r,vec3(cyl(e-vec3(0,-.46,0),.135,.05,.02),M_GOLD,0));r=U(r,vec3(cyl(e-vec3(0,-.05,0),.128,.03,.01),M_GOLD,0));
#elif ITEM==4
  p.xz*=rot(-.30);q=abs(p);float f=min(box(q-vec3(.92,0,0),vec3(.085,.80,.13),.04),box(q-vec3(0,.72,0),vec3(.98,.085,.13),.04));r=vec3(f,M_WOOD,0);r=U(r,vec3(box(p-vec3(0,.28,0),vec3(.88,.045,.10),.02),M_WOOD,0));
  r=U(r,vec3(length(vec3(q.x-.92,q.y-.72,max(0.,q.z-.12)))-.040,M_GOLD,0));
  for(int i=0;i<5;i++){float x=-.66+.33*float(i);r=U(r,vec3(cap(p,vec3(x,-.70,0),vec3(x,.70,0),.018),M_STEEL,0));
    for(int j=0;j<4;j++){float up=step(float(j),mod(float(i)*2.+1.,4.));float y=j==3?.49:-.56+.185*float(j)+up*.16;vec3 b=p-vec3(x,y,0);r=U(r,vec3(ell(b,vec3(.145,.092,.145)),j==3?M_RED:(mod(float(i),2.)<.5?M_JADE:M_IVORY),0));}}
#elif ITEM==5
  p.xy*=rot(-.46);float y=p.y;float bend=.10*(min(y,1.1)-.1)*(min(y,1.1)-.1);p.x-=bend;float t=clamp((y+.42)/1.42,0.,1.),w=.34*pow(max(0.,sin(PI*pow(t,.72))),.75)+.001;
  float side=p.x<0.?1.:-1.;float barb=sin((y-abs(p.x)*.9)*64.)*.010;float notch=.05*smoothstep(.80,1.,sin(y*8.5+side*1.3));
  vec3 e=vec3(max(0.,abs(p.x)-w+notch+.03),max(0.,abs(y-.29)-.70),p.z-.10*p.x*p.x*2.);r=vec3((length(e)-.034-barb*smoothstep(.02,.12,abs(p.x)))*.62,M_IVORY,0);
  r=U(r,vec3(cone(p,vec3(0,.92,.03),vec3(0,-.74,.0),.014,.036),M_PAPER,0));r=U(r,vec3(cone(p,vec3(0,-.70,0),vec3(0,-.80,0),.046,.056),M_GOLD,0));r=U(r,vec3(cone(p,vec3(0,-.80,0),vec3(0,-1.04,0),.054,.004),M_GOLD,0));
#elif ITEM==6
  p.xy*=rot(-.52);r=vec3(smax(cap(p,vec3(0,.78,0),vec3(0,-.34,0),.175),-p.y-.36,.02),M_LACQUER,0);
  r=U(r,vec3(cyl(p-vec3(0,.16,0),.190,.045,.02),M_GOLD,0));r=U(r,vec3(cyl(p-vec3(0,.04,0),.186,.018,.01),M_GOLD,0));r=U(r,vec3(cyl(p-vec3(0,.86,0),.130,.035,.02),M_GOLD,0));
  r=U(r,vec3(cone(p,vec3(0,-.36,0),vec3(0,-.60,0),.150,.105),M_DARK,0));r=U(r,vec3(cyl(p-vec3(0,-.37,0),.168,.022,.01),M_GOLD,0));
  vec3 n=p-vec3(0,-.62,.05);float nb=max(abs(n.x)-.125*(1.-smoothstep(-.05,-.44,n.y))-.002,max(n.y-.04,-n.y-.44));vec2 w=vec2(nb,abs(n.z+2.2*n.x*n.x)-.010);r=U(r,vec3((length(max(w,0.))+min(max(w.x,w.y),0.)-.012)*.8,M_GOLD,0));r=U(r,vec3(max(length(n.xy-vec2(0,-.16))-.022,abs(n.z)-.03),M_DARK,0));
  r=U(r,vec3(box(p-vec3(0,.50,.215),vec3(.034,.30,.016),.014),M_GOLD,0));r=U(r,vec3(length(p-vec3(0,.22,.215))-.050,M_GOLD,0));r=U(r,vec3(box(p-vec3(0,.79,.19),vec3(.034,.034,.05),.014),M_GOLD,0));
#elif ITEM==7
  p.xy*=rot(.10);p.xz*=rot(-.25);
  r=U(r,vec3(cyl(p-vec3(-.34,.18,0),.145,.70,.035),M_IVORY,0));r=U(r,vec3(cyl(p-vec3(.0,.30,.02),.145,.70,.035),M_IVORY,0));r=U(r,vec3(cyl(p-vec3(.34,.06,0),.145,.66,.035),M_JADE,0));
  r=U(r,vec3(box(p-vec3(0,-.44,0),vec3(.60,.42,.23),.10),M_LEATHER,0));r=U(r,vec3(box(p-vec3(0,-.06,0),vec3(.615,.055,.245),.04),M_LEATHER,0));
  vec3 k=vec3(abs(p.x),p.y+.46,p.z);r=U(r,vec3(box(p-vec3(0,-.34,.235),vec3(.12,.20,.025),.03),M_LEATHER,0));r=U(r,vec3(length(p-vec3(0,-.45,.27))-.058,M_GOLD,0));
  float st=abs(fract(p.x*7.)-.5);r=U(r,vec3(max(box(p-vec3(0,-.76,.232),vec3(.48,.011,.011),.005),.18-st),M_IVORY,0));
#elif ITEM==8
  p.xz*=rot(-.28);p.y+=.10;r=vec3(cyl(p.xzy,.86,.075,.03),M_GOLD,0);float l=length(p.xy),a=atan(p.y,p.x);
  r.x=smax(r.x,-max(abs(l-.37)-.355,-(p.z-.045)),.01);r=U(r,vec3(cyl((p-vec3(0,0,.030)).xzy,.73,.022,.005),M_LACQUER,0));
  float tick=max(abs(l-.795)-.035,abs(sin(a*18.))*l/18.-.010);r=U(r,vec3(max(tick,abs(p.z-.08)-.008),M_DARK,0));
  r=U(r,vec3(min(tor(p-vec3(0,0,.065),.58,.018),min(tor(p-vec3(.0,.17,.065),.36,.020),tor(p-vec3(0,0,.065),.22,.014))),M_GOLD,0));r=U(r,vec3(min(cap(p,vec3(-.72,0,.06),vec3(.72,0,.06),.013),cap(p,vec3(0,-.72,.06),vec3(0,.72,.06),.013)),M_GOLD,0));
  vec3 h=p-vec3(0,0,.13);h.xy*=rot(-.62);r=U(r,vec3(max(box(h,vec3(.80,.060,.022),.015),-9.),M_COPPER,0));r=U(r,vec3(box(vec3(abs(h.x)-.70,h.y,h.z-.05),vec3(.02,.06,.05),.01),M_COPPER,0));r=U(r,vec3(ell(p-vec3(0,0,.15),vec3(.10,.10,.07)),M_GOLD,0));
  r=U(r,vec3(box(p-vec3(0,.90,0),vec3(.13,.09,.06),.04),M_GOLD,0));r=U(r,vec3(tor(p-vec3(0,1.06,0),.115,.034),M_GOLD,0));
#elif ITEM==9
  r=vec3(cyl(p-vec3(0,-.88,0),.56,.075,.05),M_WOOD,0);r=U(r,vec3(cyl(p-vec3(0,-.77,0),.44,.05,.03),M_WOOD,0));r=U(r,vec3(cyl(p-vec3(0,-.70,0),.17,.05,.03),M_GOLD,0));r=U(r,vec3(cone(p,vec3(0,-.70,0),vec3(0,.10,0),.065,.045),M_GOLD,0));r=U(r,vec3(length(p-vec3(0,-.42,0))-.095,M_GOLD,0));
  r=U(r,vec3(length(p-vec3(0,.16,0))-.265,M_GOLD,0));
  for(int i=0;i<3;i++){float f=float(i),R=.48+.23*f;vec3 k=p-vec3(0,.16,0);k.xy*=rot(f==0.?.30:f==1.?-.22:.10);k.yz*=rot(-.42);r=U(r,vec3(length(vec2(length(k.xz)-R,k.y))-.019,M_GOLD,0));
    float a=f==0.?2.5:f==1.?.75:2.15;vec3 o=k-vec3(cos(a)*R,0,sin(a)*R);r=U(r,vec3(length(o)-(f==0.?.095:f==1.?.135:.155),f==0.?M_IVORY:f==1.?M_RED:M_BLUE,0));if(i==2){vec3 g=o;g.xy*=rot(.4);r=U(r,vec3(length(vec2(length(g.xz)-.235,g.y*2.2))-.022,M_IVORY,0));}
    if(i==1){vec3 o2=k-vec3(cos(3.6)*R,0,sin(3.6)*R);r=U(r,vec3(length(o2)-.10,M_JADE,0));}}
#elif ITEM==10
  p.xz*=rot(-.42);p.yz*=rot(.20);r=vec3(box(p-vec3(0,-.12,-.05),vec3(.84,.44,.40),.07),M_WOOD,0);
  vec3 k=p-vec3(0,.02,.36);r=U(r,vec3(box(k-vec3(0,.08,0),vec3(.76,.24,.03),.03),M_GOLD,0));r=U(r,vec3(box(p-vec3(0,-.58,-.05),vec3(.90,.05,.46),.03),M_WOOD,0));r=U(r,vec3(box(p-vec3(0,.34,-.05),vec3(.80,.04,.36),.03),M_GOLD,0));
  for(int i=0;i<5;i++){float x=-.58+.29*float(i);r=U(r,vec3(box(k-vec3(x,.19,.03),vec3(.095,.085,.02),.02),M_IVORY,0));
    vec3 d=k-vec3(x,-.04,.05);r=U(r,vec3(cyl(d.xzy,.105+.010*sin(atan(d.y,d.x)*10.),.035,.015),M_COPPER,0));float a=float(i)*1.3;r=U(r,vec3(cap(d,vec3(0,0,.04),vec3(cos(a)*.075,sin(a)*.075,.04),.018),M_DARK,0));
    vec2 g=d.xy-vec2(0,.23);float n;if(i==0)n=min(seg2(g,vec2(-.03,.05),vec2(.03,.05)),min(seg2(g,vec2(.03,.05),vec2(.03,-.05)),min(seg2(g,vec2(-.02,0),vec2(.03,0)),seg2(g,vec2(-.03,-.05),vec2(.03,-.05)))));else if(i==1||i==3)n=min(seg2(g,vec2(0,.05),vec2(0,-.05)),seg2(g,vec2(-.02,.035),vec2(0,.05)));else if(i==2)n=min(seg2(g,vec2(.015,.05),vec2(.015,-.05)),min(seg2(g,vec2(.015,.05),vec2(-.035,-.015)),seg2(g,vec2(-.035,-.015),vec2(.035,-.015))));else n=min(min(seg2(g,vec2(.03,.05),vec2(-.03,.05)),seg2(g,vec2(-.03,.05),vec2(-.03,.005))),min(min(seg2(g,vec2(-.03,.005),vec2(.03,.0)),seg2(g,vec2(.03,.0),vec2(.03,-.05))),seg2(g,vec2(.03,-.05),vec2(-.03,-.05))));
    r=U(r,vec3(max(n-.011,abs(d.z-.002)-.010),M_DARK,0));}
  r=U(r,vec3(cap(p,vec3(.84,-.10,.0),vec3(1.0,-.10,.0),.045),M_STEEL,0));r=U(r,vec3(cap(p,vec3(1.0,-.10,.0),vec3(1.0,.30,.08),.045),M_STEEL,0));r=U(r,vec3(cap(p,vec3(1.02,.32,.08),vec3(1.16,.32,.08),.080),M_RED,0));
#endif
  return r;
}
vec3 mapAll(vec3 p){
#if HAT>0
  p=p*1.28;if(HAT==5)p.yz*=rot(-.42);p.xz*=rot(-.28);p+=vec3(0,HAT==2?-.02:HAT==1?.12:HAT==4?.50:.55,0);
  vec3 r=hat(p);if(r.y<=M_WIG)r.x=smax(r.x,-skull(p),.03);r.x/=1.28;return r;
#elif FACE>0
  p=p*.80;p.xz*=rot(-.32);p+=vec3(0,-.22,.60);vec3 r=glasses(p);r.x/=.80;return r;
#else
  return item(p);
#endif
}
vec3 mapView(vec3 p){return mapAll(p);}
void camera(vec2 uv,out vec3 ro,out vec3 rd){ro=vec3(0,1.5,9.);vec3 f=normalize(-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);rd=normalize(f*9.12+(r*uv.x+u*uv.y)*2.56);}
