'use strict';
/* 전투 고화질 시험판. 설정에서 켜거나 주소에 ?hq=1 을 붙이면 켜지고, 게임 중 H 키로 켜고 끄며 비교한다.
   켜지 않으면 아무것도 바꾸지 않는다.
   순서: 그림자 2장(가까이·멀리) → HDR 장면 → 가려짐·빛줄기(절반 크기) → 합치기 → 번짐 → 초점·색 보정 */
const HQ = {
  on: false, ready: false, bad: false, inst: false, fell: false, KEY: 'moonfeather.hq', phone: matchMedia('(pointer:coarse)').matches,
  /* 기기마다 다른 설정이라 저장 기록과 따로 둔다. 1 켬, 0 끔, try 켜는 중. 켜다가 앱이 죽으면 try 가 남으므로 다음에는 끄고 시작한다 */
  keep(v) { try { localStorage.setItem(this.KEY, v); } catch (e) { } },
  boot() { let v = null; try { v = localStorage.getItem(this.KEY); /* 고화질은 예전 사실풍으로 그린다. 만화풍으로 바뀐 뒤 처음 열 때 한 번만 꺼서 새 모습을 보게 한다 */ if (!localStorage.getItem('moonfeather.style')) { localStorage.setItem('moonfeather.style', 'toon'); if (v) { this.keep('0'); v = '0'; } } } catch (e) { } if (v === 'try') { this.fell = true; this.keep('0'); } this.saved = v === '1'; if (this.saved) this.keep('try'); this.inst = this.on = this.saved || /[?&]hq=1/.test(location.search); },
  /** 무사히 켜졌다 */
  fine() { if (this.saved) this.keep('1'); },
  off(msg) { this.on = false; this.saved = false; this.keep('0'); if (msg) UI.toast(msg); },
  /** 설정에서 켜고 끈다. 처음 켤 때는 다시 불러와야 한다 */
  toggle() {
    if (this.on) return this.off(); if (!R.gl.getExtension('EXT_color_buffer_float') || this.bad) return UI.toast('이 기기는 고화질 전투를 지원하지 않습니다');
    if (this.inst) { this.on = this.saved = true; this.keep('1'); return; }
    UI.ask('고화질 전투는 게임을 다시 열어야 켜집니다. 지금 다시 열까요?', '다시 열기', '취소', () => { Game.save(); this.keep('1'); location.reload(); });
  },
  /** 느릴 때 먼저 해상도를 낮추고, 그래도 느리면 끈다 */
  slower() { if (this.PXL > 5.5e5) this.PXL = 5e5; else this.off('화면이 끊겨 고화질 전투를 껐습니다'); }
};
HQ.boot();

const HQ_LIB = `
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 vd(int i,int n,float r){float a=float(i)*2.39996+r;return vec2(cos(a),sin(a))*sqrt((float(i)+.5)/float(n));}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;

const HQ_FS = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;precision highp sampler2DArray;
in vec3 w,nn,lp,ln;in vec4 cc;in vec2 uv;flat in int ly;
uniform mat4 M,LP,LQ;uniform vec3 E,L,LC,SK,GR,FC;uniform vec2 FR,GL;uniform vec4 F;uniform float T,BK,PX;uniform int K;
uniform sampler2DShadow S,S2;uniform sampler2D SD,LF,FT;uniform sampler2DArray U;out vec4 o;
${HQ_LIB}
/* 세 방향 질감: b=밝기, 법선도 함께 바꾼다 */
float tri(vec3 p,inout vec3 n,float l,float k){vec3 b=pow(abs(n),vec3(5.));b/=b.x+b.y+b.z;vec3 d=vec3(0.);float a=0.;
vec3 t=texture(U,vec3(p.zy,l)).rgb;a+=t.b*b.x;t.xy=t.xy*2.-1.;d+=vec3(0.,t.y,t.x)*b.x;
t=texture(U,vec3(p.xz,l)).rgb;a+=t.b*b.y;t.xy=t.xy*2.-1.;d+=vec3(t.x,0.,t.y)*b.y;
t=texture(U,vec3(p.xy,l)).rgb;a+=t.b*b.z;t.xy=t.xy*2.-1.;d+=vec3(t.xy,0.)*b.z;n=normalize(n+d*k);return a;}
/* 가까운 그림자는 가리는 물체와 멀수록 부드러워진다 */
float shadow(vec3 P,vec3 N,bool fast){float r=ign(gl_FragCoord.xy)*6.2832;vec4 a=LP*vec4(P+N*.025,1.);vec3 q=a.xyz*.5+.5;
if(fast&&max(abs(a.x),abs(a.y))<.95){float s=0.;for(int i=0;i<4;i++)s+=texture(S,vec3(q.xy+vd(i,4,r)*.003,q.z-.0008));return s*.25;}
if(max(abs(a.x),abs(a.y))<.95){float z=0.,n=0.;for(int i=0;i<7;i++){float d=texture(SD,q.xy+vd(i,7,r)*.011).r;if(d<q.z-.0011){z+=d;n+=1.;}}
if(n<.5)return 1.;float pen=clamp((q.z-z/n)*.42,.0007,.011),s=0.;for(int i=0;i<14;i++)s+=texture(S,vec3(q.xy+vd(i,14,r)*pen,q.z-.0005-pen*.06));return s/14.;}
a=LQ*vec4(P+N*.08,1.);q=a.xyz*.5+.5;if(max(abs(a.x),abs(a.y))>.99)return 1.;float s=0.;for(int i=0;i<6;i++)s+=texture(S2,vec3(q.xy+vd(i,6,r)*.0016,q.z-.0012));
return mix(s/6.,1.,smoothstep(.85,.99,max(abs(a.x),abs(a.y))));}
vec3 env(vec3 d,float ro){float y=d.y;vec3 c=mix(FC*.9,SK*1.5,smoothstep(-.05,.55,y));c=mix(GR*1.2,c,smoothstep(-.25-ro*.4,.12+ro*.4,y));return c+LC*.22*pow(max(dot(d,L),0.),mix(60.,3.,ro));}
void main(){
if(F.a<.99&&ign(gl_FragCoord.xy)>F.a)discard;
vec3 N=normalize(nn),V=normalize(E-w),a=cc.rgb,ll=normalize(ln);float D=distance(E,w),ro=.85,f0=.035,cav=1.,tr=0.,sk=0.,al=1.;bool leaf=ly>=20,blade=cc.a>0.&&K!=2&&!leaf;
if(leaf){vec2 q=vec2((float((ly-20)%2)+uv.x*.98+.01)*.5,(float((ly-20)/2)+uv.y*.98+.01)*.5);vec4 t=texture(LF,q);al=clamp((t.a-.42)/max(fwidth(t.a),.001)+.5,0.,1.);if(al<.04)discard;
float v=ns(w.xz*.7)*.5+ns(w.xz*3.1)*.5;a=mix(a,vec3(dot(a,vec3(.3,.6,.1))),.22)*(.3+1.15*t.r)*(.72+.5*v);cav=.4+.7*t.r;tr=.85;ro=.52;}
else if(blade){float v=ns(w.xz*.55)*.6+ns(w.xz*2.7)*.4;a*=.7+.6*v;tr=.75;ro=.5;cav=clamp(cc.a*1.7+.25,.25,1.);}
else if(K==2){vec2 g=w.xz;vec3 A=texture(U,vec3(g*.62,GL.x)).rgb,A2=texture(U,vec3(g*.17+.37,GL.x)).rgb,B1=texture(U,vec3(g*.9,GL.y)).rgb,B2=texture(U,vec3(g*3.1,GL.y)).rgb;
float m=ns(g*.23)*.55+ns(g*.95)*.3+ns(g*3.7)*.15,pw=smoothstep(.56,.8,m*.95+(B1.b-A.b)*.35+cc.a*.6);vec3 t=mix(A,mix(B1,B2,.4),pw);
vec3 ea=vec3(.115,.082,.05);a=mix(a*(.3+.75*t.b)*(.55+.7*m),ea*(.45+1.5*t.b),pw*(GL.x<.5?.85:.3));cav=.45+.75*t.b;ro=mix(.88,.8,pw);
vec3 q=N;float sl=smoothstep(.9,.74,N.y);N=normalize(N+vec3(t.x*2.-1.,0.,t.y*2.-1.)*mix(.22,.7,pw));if(sl>.01){vec3 n2=q;float r=tri(w*.3,n2,2.,.9);a=mix(a,vec3(.15,.135,.115)*(.4+1.3*r),sl);N=normalize(mix(N,n2,sl));}}
else if(K==1){float r=ns(g_dummy(w.xz));N=normalize(vec3(r-.5,3.,r-.5));ro=.12;f0=.05;}
else if(K==6){vec2 f=vec2(lp.x/.17+.5,1.-(lp.y+.002)/.2);float ms=smoothstep(.02,.05,lp.z)*step(0.,f.y)*step(f.y,1.);vec3 t=texture(FT,vec2(clamp(f.x,.004,.996)*.5+(BK>.5?.5:0.),f.y)).rgb;a=mix(a,pow(t,vec3(2.2)),ms);sk=1.;ro=.46;}
else if(K==7){float s=ns(vec2(atan(lp.x,lp.z+.02)*46.,lp.y*7.))*.5+ns(vec2(atan(lp.x,lp.z+.02)*150.,lp.y*13.))*.5;a*=.35+1.05*s;cav=.4+.7*s;ro=.4;}
else if(cc.a>=0.){int l=ly;if(l==9)l=K==4?5:K==0?2:9;
if(l<8||l==10){vec3 n=ll;float t;if(l==10)l=8;
if(l==5){/* 비늘: 큰 무늬와 잔 무늬를 겹치고, 색을 얼룩지게 한다 */t=tri(lp*2.5,n,5.,.8);float t2=tri(lp*6.3+.3,n,5.,.45);float t3=tri(lp*1.4+.7,n,2.,.35);
float bl=ns(lp.xz*3.1+lp.y*2.)*.6+ns(lp.zy*9.+lp.x*5.)*.4;t=t*.55+t2*.3+t3*.15;a=mix(vec3(dot(a,vec3(.3,.6,.1))),a,.88)*vec3(.98,.95,.88);a*=(.22+1.35*t)*(.68+.6*bl);a=mix(a,vec3(.1,.075,.05),smoothstep(.42,.02,w.y)*(.35+.4*bl));cav=.35+.95*t;ro=mix(.68,.42,t);f0=.045;}
else{float k=l==6?3.6:l==4?.7:l==7?.55:l==2?.5:.6;t=tri(lp*k,n,float(l),l==6?.6:1.1);float t2=tri(lp*k*(l==2?4.3:2.7)+.4,n,float(l),.55);t=t*.65+t2*.35;
if(l==2){a=mix(a,vec3(dot(a,vec3(.33))),.25);a*=.72+.55*ns(lp.xz*2.3+lp.y*3.);ro=.78;}a*=.3+1.25*t;cav=.4+.9*t;if(l==6)ro=.9;}
N=normalize(mat3(M)*n);}
else{ro=l==8?.3:.6;if(l==8){a*=.8+.3*ns(lp.xy*24.+lp.z*30.);}}
if(K==5&&l==9){sk=1.;ro=.48;}}
/* 몸통이 빈 관처럼 보이는 안쪽 면은 어둡게 눌러 관절 틈을 감춘다 */
if((K==4||K==5)&&cc.a<=0.&&ly!=8){float q=smoothstep(-.12,-.4,dot(normalize(nn),V));a*=mix(1.,.16,q);cav=mix(cav,.3,q);f0*=1.-q;}
if(leaf||blade){if(dot(N,V)<0.)N=normalize(N+V*.6);}
float s=shadow(w,normalize(nn),leaf||blade),d=dot(N,L),nl=max(d,0.),nv=max(dot(N,V),.04);vec3 H=normalize(L+V);float nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);
vec3 df=vec3(nl*s);if(sk>0.)df=vec3(smoothstep(-.32,1.,d),smoothstep(-.14,1.,d),smoothstep(-.08,1.,d))*mix(s,1.,.08);
if(tr>0.){float b=pow(max(dot(-V,L),0.),4.);df=vec3(mix(nl,.5+.5*nl,.55)*s*.8)+vec3(.95,1.1,.35)*(b*1.5+.12)*tr*s;}
vec3 am=mix(GR,SK,N.y*.5+.5)*cav;am+=GR*LC*.22*max(-N.y*.5+.5,0.)*cav;/* 땅에서 튕긴 햇빛 */if(K>=4)am+=(LC*.05+SK*.16)*max(dot(N,V),0.);
vec3 c=a*(am+LC*df*mix(1.,cav,.35));
float r2=ro*ro;r2*=r2;float q=nh*nh*(r2-1.)+1.,k=ro*ro*.5,G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);float fr=pow(1.-vh,5.);
c+=LC*s*nl*min(r2/(q*q)*G,14.)*(f0+(1.-f0)*fr)*cav;
float fe=pow(1.-nv,5.)*(1.-ro*.75);c+=env(reflect(-V,N),ro)*(f0+(1.-f0)*fe)*cav*(leaf||blade?.35:1.);
if(cc.a<0.)c=mix(c,a*(3.2+.3*sin(T*2.+w.x*3.)),-cc.a);
c=mix(c,F.rgb*1.6,clamp(F.r+F.g+F.b,0.,1.)*.3);
float f=1.-exp(-pow(max(D-9.,0.)/FR.y*1.5,1.35)),z=exp(-max(w.y,0.)*.075);f=clamp(f*(.28+.5*z),0.,.9);
c=mix(c,FC*vec3(.74,.84,.95)+LC*.26*pow(max(dot(-V,L),0.),6.),f);o=vec4(c,al);}`.replace('g_dummy(w.xz)', 'w.xz*1.7+T*.3');

/* 풀잎 전용. 개수가 많아 정점에서 대부분 계산하고 화소에서는 그림자만 읽는다 */
const HQ_GV = `#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 c;uniform mat4 VP,LP,LQ;uniform vec3 E,L,LC,SK,GR,FC;uniform vec2 FR;uniform float T;out vec3 am,su,q1;out vec4 fo;out vec3 q2;${HQ_LIB}
void main(){vec3 w=p;float s=sin(T*1.6+w.x*.35+w.z*.25)+.5*sin(T*2.9+w.z*.8)+.35*sin(T*5.1+w.x*2.3);w.x+=s*c.a*.12;w.z+=s*c.a*.06;gl_Position=VP*vec4(w,1.);
vec3 V=normalize(E-w),N=n;if(dot(N,V)<0.)N=normalize(N+V*.6);float cav=clamp(c.a*1.7+.25,.25,1.),D=distance(E,w),nl=max(dot(N,L),0.),b=pow(max(dot(-V,L),0.),4.);
vec3 a=c.rgb,H=normalize(L+V);am=a*(mix(GR,SK,N.y*.5+.5)*cav);su=a*LC*(vec3(mix(nl,.5+.5*nl,.55)*.8)+vec3(.95,1.1,.35)*(b*1.5+.12)*.75)*mix(1.,cav,.35)+LC*pow(max(dot(N,H),0.),18.)*.035*cav;
float f=1.-exp(-pow(max(D-9.,0.)/FR.y*1.5,1.35));f*=.28+.5*exp(-max(w.y,0.)*.075);fo=vec4(FC*vec3(.74,.84,.95)+LC*.26*pow(max(dot(-V,L),0.),6.),f);q1=(LP*vec4(w+N*.025,1.)).xyz;q2=(LQ*vec4(w+N*.08,1.)).xyz;}`;
const HQ_GF = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 am,su,q1,q2;in vec4 fo;uniform sampler2DShadow S,S2;out vec4 o;${HQ_LIB}
void main(){float s=0.,r=ign(gl_FragCoord.xy)*6.2832;vec3 q=q1*.5+.5;if(max(abs(q1.x),abs(q1.y))<.95){for(int i=0;i<3;i++)s+=texture(S,vec3(q.xy+vd(i,3,r)*.003,q.z-.0008));s/=3.;}else{q=q2*.5+.5;s=texture(S2,vec3(q.xy,q.z-.0012));}o=vec4(mix(am+su*s,fo.rgb,fo.a),1.);}`;

const HQ_SKY = `#version 300 es
precision highp float;in vec2 u;uniform mat3 I;uniform vec3 A;uniform vec3 T0,H0,L,SC;uniform float T,CL;out vec4 o;${HQ_LIB}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*ns(p);p=p*2.07+vec2(3.1,1.7);a*=.5;}return s;}
void main(){vec3 d=normalize(I*vec3(u.x*A.x,(u.y+A.z)*A.y,-1.));float y=max(d.y,0.),s=max(dot(d,L),0.);
vec3 c=mix(H0*1.05,T0*1.35,1.-exp(-y*3.6));c+=SC*(pow(s,6.)*.1+pow(s,48.)*.35+smoothstep(.99965,.9999,s)*30.);
if(d.y>.01){vec2 q=d.xz/(d.y+.16)*.85+T*.006;float n=fb(q+fb(q*1.7)*.55),m=smoothstep(.46,.78,n)*CL,li=clamp((n-fb(q+L.xz*.16+.1))*2.6+.55,0.,1.);
vec3 cl=mix(H0*.62+T0*.35,vec3(.95)*.5+SC*.42,li)+SC*pow(s,10.)*.5*(1.-m*.6);c=mix(c,cl,m*smoothstep(.01,.2,d.y)*.9);}
float r=.05+.055*fb(vec2(atan(d.x,d.z)*4.,1.))+.012*ns(vec2(atan(d.x,d.z)*60.,3.));c=mix(c,mix(H0,T0,.35)*.62,smoothstep(r+.004,r-.004,d.y)*.4);o=vec4(c,1.);}`;

const HQ_PT = `#version 300 es
precision highp float;in vec4 k;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.,a=pow(max(1.-d,0.),1.6)*k.a;if(a<.004)discard;o=vec4(pow(k.rgb,vec3(2.2))*2.6,a);}`;

/* 절반 크기: r=가려짐, g=빛줄기, b=거리 */
const HQ_AO = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec2 u;uniform sampler2D Z;uniform sampler2DShadow S2;uniform vec4 J;uniform mat3 I;uniform mat4 LQ;uniform vec3 E,L;uniform vec2 D;out vec4 o;${HQ_LIB}
float lz(vec2 v){float d=texture(Z,v).r*2.-1.;return 2.*260.*.1/(260.1-d*259.9);}
/* 화소 경계에서 읽으면 줄마다 반올림이 달라져 가로 띠가 생긴다. 늘 화소 중심에서 읽는다 */
vec3 vp(vec2 v){v=(floor(v/D+.01)+.5)*D;float z=lz(v);vec2 n=v*2.-1.;return vec3(n.x*J.x*z,(n.y+J.z)*J.y*z,-z);}
void main(){vec2 v=u*.5+.5;vec3 p=vp(v);float z=-p.z,ao=0.,r0=h(gl_FragCoord.xy*.37+3.);/* 규칙적인 잡음은 흐리면 가로줄이 되므로 불규칙한 것을 쓴다 */
if(z<90.){vec3 a=vp(v+vec2(D.x,0.))-p,b=p-vp(v-vec2(D.x,0.)),c=vp(v+vec2(0.,D.y))-p,e=p-vp(v-vec2(0.,D.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
float R=.75,ra=clamp(R/z/J.y*.5,.004,.16);for(int i=0;i<12;i++){vec2 q=vd(i,12,r0*6.2832)*ra;q.x*=J.y/J.x;vec3 t=vp(v+q)-p;float l=dot(t,t);ao+=max(dot(t,n)-.02-.006*z,0.)/(l+.02)*step(l,R*R*2.2);}ao=clamp(1.-ao*.13,0.,1.);}else ao=1.;
/* 햇빛이 나무 사이로 드러나는 빛줄기 */
vec3 ry=I*p;float len=length(ry),mx=min(len,42.),g=0.;ry/=len;float st=mx/16.;for(int i=0;i<16;i++){vec3 q=E+ry*(float(i)+r0)*st;vec4 s=LQ*vec4(q,1.);float li=max(abs(s.x),abs(s.y))<.99?texture(S2,s.xyz*.5+.5-vec3(0.,0.,.001)):1.;g+=li*exp(-max(q.y,0.)*.16)*st;}
o=vec4(ao,g*(.25+1.6*pow(max(dot(ry,L),0.),5.)),z,1.);}`;
const HQ_BLUR = `#version 300 es
precision highp float;in vec2 u;uniform sampler2D A;uniform vec2 D;out vec4 o;void main(){vec2 v=u*.5+.5;vec4 c=texture(A,v);vec2 s=c.rg;float w=1.;for(int i=1;i<5;i++)for(int j=-1;j<2;j+=2){vec4 t=texture(A,v+D*float(i*j));float k=exp(-abs(t.b-c.b)/(c.b*.03+.05))*(1.-float(i)*.16);s+=t.rg*k;w+=k;}o=vec4(s/w,c.b,1.);}`;
const HQ_MIXS = `#version 300 es
precision highp float;in vec2 u;uniform sampler2D A,B,Z;uniform vec3 LC;uniform vec2 Q;uniform float X;out vec4 o;
float lz(vec2 v){float d=texture(Z,v).r*2.-1.;return 2.*260.*.1/(260.1-d*259.9);}
void main(){vec2 v=u*.5+.5;float z=lz(v);vec3 c=min(texture(A,v).rgb,vec3(40.));vec2 p=1./vec2(textureSize(B,0)),s=vec2(0.);float w=0.;for(int i=0;i<4;i++){vec4 t=texture(B,v+(vec2(i&1,i>>1)-.5)*p);float k=1./(.02+abs(t.b-z)/z);s+=t.rg*k;w+=k;}s/=w;
float ao=s.r;c*=mix(vec3(ao*ao),vec3(1.),.1+.3*smoothstep(.4,2.,dot(c,vec3(.33))))*mix(vec3(1.05,1.,.93),vec3(1.),ao);c+=LC*s.g*.0042*X;
o=vec4(c,clamp((z-Q.y)/z*1.5,0.,1.)*step(Q.y,z)-clamp((Q.x-z)/z*1.2,0.,1.)*step(z,Q.x));}`;
const HQ_DOWN = `#version 300 es
precision highp float;in vec2 u;uniform sampler2D A;uniform vec2 D;uniform float X;out vec4 o;void main(){vec2 v=u*.5+.5;vec3 c=vec3(0.);if(X<.5){float w=0.;for(int i=0;i<4;i++){vec3 t=texture(A,v+(vec2(i&1,i>>1)-.5)*2.*D).rgb;float k=1./(1.+max(t.r,max(t.g,t.b))*.35);c+=t*k;w+=k;}c/=w;}else{for(int i=0;i<9;i++){vec2 q=vec2(i%3-1,i/3-1);c+=texture(A,v+q*D*1.1).rgb*(2.-abs(q.x))*(2.-abs(q.y))/16.;}}o=vec4(c,1.);}`;
const HQ_FIN = `#version 300 es
precision highp float;in vec2 u;uniform sampler2D A,B;uniform vec2 D;uniform float X,T;out vec4 o;${HQ_LIB}
vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
void main(){vec2 v=u*.5+.5;vec4 p=texture(A,v);vec3 c=p.rgb;float b=abs(p.a)*4.6/900./D.y;
if(b>.6){float r=ign(gl_FragCoord.xy)*6.2832,w=1.;for(int i=0;i<18;i++){vec2 q=vd(i,18,r)*b;vec4 t=texture(A,v+q*D);float k=clamp(abs(t.a)*4.6/900./D.y-length(q)+1.5,0.,1.)*(sign(t.a)==sign(p.a)?1.:.0);c+=min(t.rgb,vec3(9.))*k;w+=k;}c/=w;}
else{vec3 n=texture(A,v+vec2(D.x,0.)).rgb+texture(A,v-vec2(D.x,0.)).rgb+texture(A,v+vec2(0.,D.y)).rgb+texture(A,v-vec2(0.,D.y)).rgb;c=max(c+clamp(c-n*.25,-.12,.12)*.45,0.);}
c=mix(c,texture(B,v).rgb,.075);c=aces(c*1.5);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.1);c*=mix(vec3(.95,1.,1.05),vec3(1.04,1.,.95),smoothstep(.1,.8,l));
c*=1.-.26*pow(length(u*vec2(.72,.78)),2.4);c+=X*vec3(1.,.93,.78)+(h(gl_FragCoord.xy+fract(T)*61.)-.5)*.018;o=vec4(c,1.);}`;

Object.assign(HQ, {
  N1: 2048, N2: 2048, AA: 4, PXL: 1.15e6,
  init() {
    const gl = R.gl; if (this.ready || this.bad) return; if (this.phone) { /* 휴대폰은 메모리와 속도를 아낀다 */ this.N1 = 1536; this.N2 = 1024; this.AA = 2; this.PXL = Math.min(this.PXL, 8e5); } if (!gl.getExtension('EXT_color_buffer_float')) { console.warn('[hq] 이 기기는 고화질 화면을 지원하지 않습니다'); this.bad = true; return; } gl.getExtension('OES_texture_float_linear');
    this.main = R.prog(VS, HQ_FS); this.gp = R.prog(HQ_GV, HQ_GF); this.sky = R.prog(SVS, HQ_SKY); this.pt = R.prog(PVS, HQ_PT); this.ao = R.prog(SVS, HQ_AO); this.bl = R.prog(SVS, HQ_BLUR); this.mx = R.prog(SVS, HQ_MIXS); this.dn = R.prog(SVS, HQ_DOWN); this.fin = R.prog(SVS, HQ_FIN);
    const sh = n => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); return { t, f, n }; }; this.s1 = sh(this.N1); this.s2 = sh(this.N2);
    const sm = (cmp, lin) => { const s = gl.createSampler(), F = lin ? gl.LINEAR : gl.NEAREST; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, F], [gl.TEXTURE_MAG_FILTER, F], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, cmp ? gl.COMPARE_REF_TO_TEXTURE : gl.NONE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.samplerParameteri(s, k, v); return s; }; this.smC = sm(true, true); this.smD = sm(false, false);
    this.V2 = M4.id(); this.O2 = M4.id(); this.L1 = M4.id(); this.L2 = M4.id(); this.ready = true;
  },
  size(w, h) {
    if (this.W === w && this.H === h) return; const gl = R.gl, o = this.tg; if (o) { o.t.forEach(t => gl.deleteTexture(t)); o.f.forEach(f => gl.deleteFramebuffer(f)); o.r.forEach(r => gl.deleteRenderbuffer(r)); } const g = this.tg = { t: [], f: [], r: [] }; this.W = w; this.H = h; gl.activeTexture(gl.TEXTURE0);
    const tex = (a, b, fmt = gl.RGBA16F, lin = true) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, a, b); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, lin ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); g.t.push(t); return t; }, fb = (t, d) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (d) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); g.f.push(f); return f; }, T = (a, b) => { const t = tex(a, b); return { t, f: fb(t), w: a, h: b }; };
    const c = tex(w, h), d = tex(w, h, gl.DEPTH_COMPONENT24, false); this.c0 = { t: c, d, f: fb(c, d), w, h }; const f = gl.createFramebuffer(), n = Math.min(this.AA, gl.getParameter(gl.MAX_SAMPLES)); g.f.push(f); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    for (const [k, a] of [[gl.RGBA16F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { const r = gl.createRenderbuffer(); g.r.push(r); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, k, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, r); } this.ms = f;
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { console.warn('[hq] 화면 버퍼를 만들 수 없습니다'); this.bad = true; }
    this.c1 = T(w, h); this.h1 = T(w >> 1, h >> 1); this.h2 = T(w >> 1, h >> 1); this.dns = []; for (let i = 0, a = w >> 1, b = h >> 1; i < 6 && b > 8; i++, a >>= 1, b >>= 1) this.dns.push(T(a, b)); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  },
  bind(u, t, s = null) { const gl = R.gl; gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.bindSampler(u, s); },
  use(p, f, w, h) { const gl = R.gl; gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); return p.u; },
  quad() { R.gl.drawArrays(R.gl.TRIANGLES, 0, 3); },
  /** 햇빛 쪽에서 본 깊이를 그린다. 격자에 맞춰 움직여 그림자가 떨리지 않게 한다 */
  cast(s, out, half, f, L) {
    const gl = R.gl, g = half * 2 / s.n, V = this.V2; M4.look(V, [L[0] * 50, L[1] * 50, L[2] * 50], [0, 0, 0]); const x = V[0] * f[0] + V[4] * f[1] + V[8] * f[2], y = V[1] * f[0] + V[5] * f[1] + V[9] * f[2]; V[12] = -Math.round(x / g) * g; V[13] = -Math.round(y / g) * g; V[14] = -50 - (V[2] * f[0] + V[6] * f[1] + V[10] * f[2]);
    M4.ortho(this.O2, half, 1, 110); M4.mul(out, this.O2, V); const u = this.use(R.depth, s.f, s.n, s.n); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(u.LP, false, out); gl.uniform1f(u.T, R.time); this.bind(3, R.TL); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.LF, 3); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.2, 2); R.list(u, true); gl.disable(gl.POLYGON_OFFSET_FILL);
  },
  render(cam, focus) {
    /* 큰 화면에서는 1430x805 정도로 그린 뒤 늘려 속도를 지킨다 */ const keep = R.scale, dp = Math.min(window.devicePixelRatio || 1, 1.6); R.scale = Math.min(keep, Math.sqrt(this.PXL / Math.max(1, R.cv.clientWidth * R.cv.clientHeight * dp * dp))); R.resize(); R.scale = keep; const gl = R.gl, e = R.env, w = R.W, h = R.H; this.size(w, h); if (this.bad) return false;
    const L = vnorm([e.sun[0], e.sun[1] * .8, e.sun[2]]), LC = [e.lc[0] * 1.75, e.lc[1] * 1.55, e.lc[2] * 1.4], SK = e.sky.map(v => v * 1.12), GR = e.gr.map(v => v * 1.05), tn = Math.tan(cam.fov / 2);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); this.cast(this.s1, this.L1, 8.5, [0, 1, 0], L); this.cast(this.s2, this.L2, 34, [0, 1, -4], L); R.camera(cam, w, h);
    /* 장면 */
    const lit = u => { gl.uniformMatrix4fv(u.VP, false, R.VP); gl.uniformMatrix4fv(u.LP, false, this.L1); gl.uniformMatrix4fv(u.LQ, false, this.L2); gl.uniform3fv(u.E, cam.eye); gl.uniform3fv(u.L, L); gl.uniform3fv(u.LC, LC); gl.uniform3fv(u.SK, SK); gl.uniform3fv(u.GR, GR); gl.uniform3fv(u.FC, e.fog); gl.uniform2fv(u.FR, e.fr); gl.uniform1f(u.T, R.time); };
    let u = this.use(this.main, this.ms, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.bind(0, this.s1.t, this.smC); this.bind(5, this.s1.t, this.smD); this.bind(6, this.s2.t, this.smC); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u.S, 0); gl.uniform1i(u.SD, 5); gl.uniform1i(u.S2, 6); gl.uniform1i(u.U, 2); gl.uniform1i(u.LF, 3); gl.uniform1i(u.FT, 4); gl.uniform2fv(u.GL, e.gl || [0, 1]); R.lf = null;
    if (this.gm) { const v = this.use(this.gp, this.ms, w, h); gl.uniform1i(v.S, 0); gl.uniform1i(v.S2, 6); lit(v); gl.bindVertexArray(this.gm.a); gl.drawArrays(gl.TRIANGLES, 0, this.gm.n); this.gm = null; gl.useProgram(this.main.p); } lit(u);
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); R.list(u, false); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    u = this.use(this.sky, this.ms, w, h); gl.uniformMatrix3fv(u.I, false, R.I3); gl.uniform3f(u.A, tn * w / h, tn, cam.shift || 0); gl.uniform3fv(u.T0, e.top); gl.uniform3fv(u.H0, e.fog); gl.uniform3fv(u.L, L); gl.uniform3fv(u.SC, LC); gl.uniform1f(u.T, R.time); gl.uniform1f(u.CL, e.cl); gl.bindVertexArray(R.sq); this.quad();
    const n = FX.fill(R.pd, R.PN); if (n) { u = this.use(this.pt, this.ms, w, h); gl.uniformMatrix4fv(u.VP, false, R.VP); gl.uniform1f(u.H, h / tn / 2); gl.bindVertexArray(R.pv); gl.bindBuffer(gl.ARRAY_BUFFER, R.pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, R.pd, 0, n * 8); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, FX.glow ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, n); gl.depthMask(true); gl.disable(gl.BLEND); }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.c0.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    /* 가려짐과 빛줄기 */
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(R.sq); const a = this.h1, b = this.h2; u = this.use(this.ao, a.f, a.w, a.h); this.bind(0, this.c0.d); gl.uniform1i(u.Z, 0); gl.uniform1i(u.S2, 6); gl.uniform4f(u.J, tn * w / h, tn, cam.shift || 0, 0); gl.uniformMatrix3fv(u.I, false, R.I3); gl.uniformMatrix4fv(u.LQ, false, this.L2); gl.uniform3fv(u.E, cam.eye); gl.uniform3fv(u.L, L); gl.uniform2f(u.D, 1 / w, 1 / h); this.quad();
    u = this.use(this.bl, b.f, b.w, b.h); this.bind(0, a.t); gl.uniform1i(u.A, 0); gl.uniform2f(u.D, 1 / a.w, 0); this.quad(); u = this.use(this.bl, a.f, a.w, a.h); this.bind(0, b.t); gl.uniform2f(u.D, 0, 1 / a.h); this.quad();
    /* 싸우는 이들이 서 있는 거리에는 초점을 맞추고 그 뒤만 흐린다 */
    let z0 = 1e9, z1 = 0; const V = R.V; for (const q of Battle.units) if (!q.gone && q.m.o.a > .3) { const z = -(V[2] * q.pos[0] + V[6] * (q.pos[1] + 1) + V[10] * q.pos[2] + V[14]); if (z > .5) { z0 = Math.min(z0, z); z1 = Math.max(z1, z); } } if (!z1) { z0 = 1; z1 = 14; }
    u = this.use(this.mx, this.c1.f, w, h); this.bind(0, this.c0.t); this.bind(1, a.t); this.bind(5, this.c0.d); gl.uniform1i(u.A, 0); gl.uniform1i(u.B, 1); gl.uniform1i(u.Z, 5); gl.uniform3fv(u.LC, LC); gl.uniform2f(u.Q, Math.max(.3, z0 - 3), z1 + 3); gl.uniform1f(u.X, 1); this.quad();
    /* 번짐 */
    const S = this.dns; let src = this.c1; gl.useProgram(this.dn.p); for (let i = 0; i < S.length; i++) { u = this.use(this.dn, S[i].f, S[i].w, S[i].h); this.bind(0, src.t); gl.uniform1i(u.A, 0); gl.uniform2f(u.D, .5 / src.w, .5 / src.h); gl.uniform1f(u.X, 0); this.quad(); src = S[i]; }
    gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, .6); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); for (let i = S.length - 1; i > 0; i--) { u = this.use(this.dn, S[i - 1].f, S[i - 1].w, S[i - 1].h); this.bind(0, S[i].t); gl.uniform2f(u.D, 1 / S[i].w, 1 / S[i].h); gl.uniform1f(u.X, 1); this.quad(); } gl.disable(gl.BLEND);
    u = this.use(this.fin, null, w, h); this.bind(0, this.c1.t); this.bind(1, S[0].t); gl.uniform1i(u.A, 0); gl.uniform1i(u.B, 1); gl.uniform2f(u.D, 1 / w, 1 / h); gl.uniform1f(u.X, R.flash); gl.uniform1f(u.T, R.time); this.quad();
    for (const i of [0, 1, 5, 6]) this.bind(i, null); gl.activeTexture(gl.TEXTURE0); gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(null); R.n = 0; R.flash = Math.max(0, R.flash - .03); R.dirty = true; return true;
  },
  /** 들판 전투장에 풀잎을 한 올씩 심는다 */
  grass() {
    const Z = World.Z, r = seeded(77), N = HQ.phone ? 42000 : 84000, d = new Float32Array(N * 90), c0 = C(Z.gc[0]), c1 = C(Z.gc[1]), dry = C('#a8a05c'); let o = 0;
    const put = (x, y, z, n, c, k, a) => { d[o++] = x; d[o++] = y; d[o++] = z; d[o++] = n[0]; d[o++] = n[1]; d[o++] = n[2]; d[o++] = c[0] * k; d[o++] = c[1] * k; d[o++] = c[2] * k; d[o++] = a; };
    for (let i = 0; i < N; i++) {
      const t = r(TAU), q = Math.pow(r(), .56) * 16, x = Math.cos(t) * q, z = Math.sin(t) * q, cl = noise(x * .9 + 40, z * .9) * .6 + noise(x * 3.1, z * 3.1 + 7) * .4, pa = noise(x * .23, z * .23); if (cl < .16 + r(.16)) continue;
      const y = arenaH(x, z) - .02, H = (.05 + .24 * cl * cl + r(.09)) * (pa > .6 ? 1.35 : 1), a = r(TAU), wx = Math.cos(a), wz = Math.sin(a), far = z < 1.5 || q > 10, W = far ? r(.013, .022) : r(.006, .012), b = r(.1, .75) * H, bx = -wz * b, bz = wx * b;
      const k = clamp(fbm(x * .11 + 3, z * .11) * 1.7 - .35 + r(-.3, .3), 0, 1), m = r() < .12 ? r(.5, .9) : r(.2), v = .7 + .6 * (noise(x * .55, z * .55) * .6 + noise(x * 2.7, z * 2.7) * .4), c = [0, 1, 2].map(j => lerp(lerp(c0[j], c1[j], k), dry[j], m) * v), n = vnorm([-wz * .4 + r(-.25, .25), 1, wx * .4 + r(-.25, .25)]);
      const A = [x - wx * W, y, z - wz * W], B = [x + wx * W, y, z + wz * W], F = [x + bx, y + H, z + bz]; if (far) { put(...A, n, c, .5, .05); put(...B, n, c, .5, .05); put(...F, n, c, 1.35, .6); continue; }
      const D = [x - wx * W * .75 + bx * .3, y + H * .6, z - wz * W * .75 + bz * .3], E = [x + wx * W * .75 + bx * .3, y + H * .6, z + wz * W * .75 + bz * .3];
      put(...A, n, c, .45, .05); put(...B, n, c, .45, .05); put(...E, n, c, .95, .3); put(...A, n, c, .45, .05); put(...E, n, c, .95, .3); put(...D, n, c, .95, .3); put(...D, n, c, .95, .3); put(...E, n, c, .95, .3); put(...F, n, c, 1.4, .6);
    } const m = R.mesh(d.subarray(0, o)); m.hq = true; return m;
  }
});

if (HQ.on) {
  const old = R.render, draw = R.draw, arena = World.buildArena;
  R.render = function (cam, focus) { if (HQ.on && World.battle && this.post) { if (!HQ.ready && !HQ.bad) { if (HQ.saved) HQ.keep('try'); HQ.init(); HQ.nf = 0; } if (HQ.ready && !HQ.bad && HQ.render(cam, focus)) { if (++HQ.nf === 60) HQ.fine(); return; } if (HQ.bad && HQ.nf === 0) { HQ.nf = 60; HQ.fine(); } } return old.call(this, cam, focus); };
  R.draw = function (mesh, m, o, kind, shadow) { if (mesh && mesh.hq) { HQ.gm = mesh; return; } return draw.call(this, mesh, m, o, kind, shadow); };
  World.buildArena = function () { const had = !!this.arena; arena.call(this); if (!had && this.id === 'field') this.arena.unshift({ m: HQ.grass(), k: 0, x: 0, z: 0, r: 999, s: false }); };
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 'h' && !/INPUT|TEXTAREA/.test(e.target.tagName)) { HQ.on = !HQ.on; UI.toast(HQ.on ? '고화질 켬' : '고화질 끔'); } });
}
