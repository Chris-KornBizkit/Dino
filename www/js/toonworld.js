'use strict';
/* 만화풍 배경. 사진 질감 대신 몇 가지 색 면과 또렷한 경계로 땅·하늘·물·건물을 칠하고, 사물 테두리에는 가는 먹선을 긋는다.
   공룡과 같은 조건(Skin.toon)에서만 쓰며, 주소에 ?toon=0 을 붙이면 예전 배경과 비교할 수 있다. */
Object.assign(LAY, { leaf: -13, plank: -14, tile: -15 });
const TWorld = {
  /* ---- 셰이더 조각: skin.js 가 기본 셰이더에 끼워 넣는다 ---- */
  lib: `uniform vec3 GP,GS;
float st(float e,float v){float k=max(fwidth(v),.004);return smoothstep(e-k,e+k,v);}
float bx(vec2 f,vec2 b,float r){vec2 q=abs(f)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
/* 군데군데 드러난 벽돌. 모든 줄눈을 긋지 않고 몇 장만 그려 손그림처럼 보이게 한다 */
vec3 brk(vec3 a,vec2 p){vec2 q=p*vec2(1.45,3.2);q.x+=.5*mod(floor(q.y),2.);vec2 i=floor(q),f=fract(q)-.5;float r=h(i*.137+3.1),fa=smoothstep(.5,.12,fwidth(q.y));float d=bx(f*vec2(.69,.31),vec2(.3,.115),.05);
if(r<.34){a=mix(a,a*(r<.14?.8:r<.25?1.16:.9),st(0.,-d)*fa);a=mix(a,a*.6,(st(-.022,d)-st(.004,d))*fa*(r<.25?1.:.4));}return a;}
vec3 ston(vec3 a,vec2 p,float s){vec2 q=p*s;q.x+=.5*mod(floor(q.y),2.);vec2 i=floor(q),f=fract(q)-.5;float r=h(i*.171+1.7),fa=smoothstep(.6,.15,fwidth(q.y)),w=.03*(h(i+9.)-.5);float d=bx(f+w,vec2(.455,.44),.13);
a*=1.+(floor(r*4.)/4.-.38)*.2*fa;a=mix(a,a*.66,st(0.,d)*fa);return mix(a,a*1.13,(st(-.1,d)-st(-.05,d))*step(f.y,0.)*fa*.7);}
`,
  alb: `if(TN==0&&K<3){vec2 g=w.xz;float px=fwidth(g.x)+fwidth(g.y);
if(ly>=20){vec4 t=texture(LF,vec2((float((ly-20)%2)+uv.x*.98+.01)*.5,(float((ly-20)/2)+uv.y*.98+.01)*.5));if(t.a<.42)discard;a*=t.r>.46?1.1:.84;N=vec3(0.,1.,0.);ik=0.;}
else if(K==1){float dp=cc.r,q=ns(g*1.15+T*.16)-ns(g*1.05-T*.13+7.),q2=ns(g*.5-T*.07);N=vec3(0.,1.,0.);ik=0.;
if(cc.g>.5){a=mix(vec3(.3,.54,.72),vec3(.42,.64,.78),st(.5,ns(g*.35)));float cr=abs(ns(g*.55+3.)-.5);a=mix(a,vec3(.9,.97,1.),1.-st(.012,cr));a=mix(a,vec3(.86,.94,.98),1.-st(.35,dp+(ns(g*2.)-.5)*.3));}
else{a=mix(vec3(.2,.56,.6),vec3(.055,.33,.47),smoothstep(.1,1.1,dp));a=mix(a,a*1.22,st(.56,q2));a=mix(a,vec3(.62,.86,.86),(1.-st(.035,abs(q)))*st(.55,ns(g*.33+T*.04))*.75);
float fo=dp+(ns(g*2.2+T*.25)-.5)*.16;a=mix(a,vec3(.93,.98,.96),1.-st(.13+.04*sin(T*1.2),fo));a=mix(a,vec3(.8,.94,.93),(st(.27+.05*sin(T*1.2+1.),fo)-st(.31+.05*sin(T*1.2+1.),fo))*.8);}}
else if(K==2){float m=ns(g*.17)*.62+ns(g*.62)*.38,p=cc.a+(ns(g*1.3)-.5)*.34,near=smoothstep(.09,.03,px);vec3 b=a*(1.+.13*st(.56,m)-.12*(1.-st(.4,m)));
vec2 q=g*1.25,i=floor(q),f=fract(q)-.5;float r=h(i*.173);
if(GL.x<.5){/* 풀밭: 무더기로 난 풀잎 획. 빈 곳과 촘촘한 곳이 번갈아 나온다 */if(near>0.){float cl=st(.5,m);for(int z=0;z<2;z++){vec2 q2=g*(z==0?1.25:2.3)+float(z)*17.3,i2=floor(q2),f2=fract(q2)-.5;float r2=h(i2*.173);if(r2<(z==0?.3:.12+.5*cl)){vec2 e=f2-(vec2(h(i2+3.),h(i2+8.))-.5)*.5;float s=min(abs(abs(e.x)-.05-max(e.y,-.1)*.35),abs(e.x*1.4));s=max(s,abs(e.y)-.1-.05*h(i2+4.));float w2=z==0?.012:.022;b=mix(b,b*(fract(r2*31.)<.45?.8:1.17),(1.-smoothstep(w2,w2*2.5,s))*near);}}}}
else if(GL.x>2.5){/* 눈밭 */b=mix(b,b*vec3(1.08,1.06,1.03),st(.6,ns(g*vec2(.5,1.1)+4.)));if(r<.07)b=mix(b,vec3(1.),(1.-smoothstep(.02,.05,length(f)))*near*(.5+.5*sin(T*2.+r*90.)));}
else if(r<.2){float s=length((f-(vec2(h(i+3.),h(i+8.))-.5)*.4)*vec2(1.,1.5));float z=.06+.09*h(i+5.);b=mix(b,b*(r<.1?.78:1.16),(1.-st(z,s))*near);}
vec3 pa=GP*(1.+.09*st(.57,ns(g*.8+9.))-.08*(1.-st(.38,ns(g*.45))));if(GL.y>7.5)pa=ston(GP,g+(ns(g*.6)-.5)*.14,1.35);
else if(GL.y<2.5&&r>.8){float s=length((f-(vec2(h(i+2.),h(i+6.))-.5)*.4)*vec2(1.,1.4)),z=.05+.09*h(i+5.);pa=mix(pa,pa*(r>.9?.8:1.18),(1.-st(z,s))*near);}
b=mix(b,b*.74,st(.4,p));a=mix(b,pa,st(.5,p));
float sl=N.y+(ns(g*.7+w.y)-.5)*.1;if(sl<.84){float y=w.y*.9+ns(g*.35)*1.6;vec3 k=GS*(.9+.22*h(vec2(floor(y),3.)));k=mix(k,k*.74,1.-st(.1,fract(y)));a=mix(a,mix(a*.7,k,1.-st(.77,sl)),1.-st(.82,sl));}ik=smoothstep(.9,.7,N.y);}
else if(cc.a>0.){N=vec3(0.,1.,0.);ik=0.;}
else if(cc.a==0.){vec3 u=abs(ll);vec2 q=u.y>.62?lp.xz:u.x>u.z?lp.zy:lp.xy;float s=lp.x+lp.z;
if(ly==10){if(u.y<.62)a=brk(a,q);else a*=1.05;}
else if(ly==4){float n=ns(vec2(s*5.5,lp.y*.8+ns(lp.xy*2.)*.7));a=mix(a,a*.68,st(.63,n));a=mix(a,a*1.18,st(.62,1.-n)*.7);}
else if(ly==7){float n=ns(vec2(s*11.,lp.y*2.6));a=mix(a,a*.74,st(.62,n));a=mix(a,a*1.14,st(.66,1.-n));}
else if(ly==2){float n=ns(q*1.1+s*.3),lz=lp.y*1.35+ns(q*.7+4.)*1.1,lf=fract(lz);a*=.93+.14*h(vec2(floor(lz),7.));/* 켜켜이 쌓인 결 */a=mix(a,a*.74,(1.-st(.055,lf))*step(.35,h(vec2(floor(lz),2.)+floor(q.x*.6+ns(q)*1.5)))*smoothstep(.6,.15,fwidth(lz)));a=mix(a,a*1.12,st(.4,ll.y+(n-.5)*.35));a=mix(a,a*.86,st(.62,n));}
else if(ly==11){/* 잎 뭉치: 아래는 푸른 그늘, 위는 볕 든 잎. 경계를 잎사귀 모양으로 뜯어 그린다 */vec2 g2=q*2.7+vec2(q.y,-q.x)*.35,i=floor(g2-.5),e;float m=9.,id=0.,fa=smoothstep(.6,.16,fwidth(g2.x)+fwidth(g2.y));if(fa>0.)for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 b=i+vec2(x,y),o=vec2(h(b),h(b+7.3));e=b+.25+o*.5-g2;/* 칸마다 다른 쪽으로 눕힌 잎 */e=o.x<.5?vec2(e.x+e.y,(e.y-e.x)*1.5)*.75:vec2(e.x-e.y,(e.y+e.x)*1.5)*.75;float d2=length(e);if(d2<m){m=d2;id=o.y;}}float u2=ll.y+(id-.5)*1.1*fa;a=mix(a,a*vec3(1.24,1.2,1.02),st(.3,u2));a=mix(a,a*vec3(1.2,1.16,1.),st(.86,u2));a=mix(a,a*vec3(.72,.86,.94),1.-st(-.3,u2));a=mix(a,a*vec3(.8,.86,.9),st(.5,m)*fa*.8);}
else if(ly==12){vec2 k=lp.xz*vec2(1.9,.42);k.y+=h(vec2(floor(k.x),2.))*3.;vec2 i=floor(k),f=fract(k);a*=.93+.16*floor(h(i*.31)*3.)/2.;float e=min(min(f.x,1.-f.x)/1.9,min(f.y,1.-f.y)/.42);a=mix(a*.6,a,st(.014,e));a=mix(a,a*.88,st(.7,ns(vec2(lp.x*16.,lp.z*1.4))));}
else if(ly==13)a=ston(a,lp.xz,1.05);
else if(ly<2)a=mix(a,a*.88,st(.6,ns(q*1.6)));
else if(ly==9||ly==8)a*=1.02;}
}`,
  lit: `else if(K<3){float sh=smoothstep(.12,.88,s),li=smoothstep(-.04,.14,d)*sh,up=N.y*.5+.5;if(cc.a>0.&&K==0)li=sh;vec3 A=mix(SK*.5+GR*.75,SK*.95+GR*.35,up);if(K==0)a=min(a,vec3(.74,.71,.66))*(.9+.14*up);c=a*(A*1.08+LC*(li*.47+.08*max(d,0.)*sh));/* 그늘의 가장자리는 따뜻하게, 속은 서늘하게 */c*=mix(vec3(1.),vec3(1.08,1.,.9),li*(1.-li)*2.4);c*=mix(vec3(.94,.99,1.07),vec3(1.),li);if(ly==11)c+=a*LC*vec3(.16,.17,.05)*pow(max(dot(-V,L),0.),2.)*sh;if(K==0&&ly==8)c+=LC*.16*(a+.15)*smoothstep(.9,.93,dot(N,H))*sh;}`,
  sky: `#version 300 es
precision highp float;in vec2 u;uniform mat3 I;uniform vec2 A;uniform vec3 T0,H0,L,SC;uniform float T,CL;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
/* 뭉게구름: 칸마다 둥근 덩어리를 겹친다. 아래쪽은 평평하게 자른다 */
float puff(vec2 p,float n){vec2 i=floor(p);float D=9.;for(int a=-1;a<2;a++){vec2 b=i+vec2(a,0.),c=vec2(mod(b.x,n),b.y);float r=h(c*.37+2.);if(r>.62)continue;vec2 q=p-b-vec2(.3+.4*h(c+5.),.3+.2*h(c+9.));float s=.16+.14*h(c+1.),d;
d=length(q*vec2(1.,1.15))-s;d=min(d,length(q-vec2(s*1.15,-s*.25))-s*.72);d=min(d,length(q+vec2(s*1.2,s*.3))-s*.66);d=min(d,length(q-vec2(s*2.,-s*.5))-s*.42);d=min(d,length(q+vec2(s*1.95,s*.5))-s*.4);D=min(D,max(d,-(q.y+s*.72)));}return D;}
void main(){vec3 d=normalize(I*vec3(u*A,-1.));float y=max(d.y,0.),k=max(fwidth(d.y),.0008);vec3 c=mix(H0,T0,pow(clamp(y*2.1,0.,1.),.66));
float s=max(dot(d,L),0.);c+=SC*pow(s,9.)*.13;c=mix(c,vec3(1.6,1.5,1.2),smoothstep(.9966,.9972,s)*step(.01,CL));c+=SC*.1*smoothstep(.982,.984,s)*step(.01,CL);
if(CL>0.){float an=atan(d.x,d.z)*2.8648;for(int i=0;i<2;i++){float z=float(i);vec2 q=vec2(an*(1.+z*.5)+T*(.004+z*.003)+z*3.,(d.y-.075-z*.2)*(3.1-z*.5));if(q.y>0.&&q.y<1.){float n=18.+z*9.,e=puff(q,n),w=max(fwidth(q.y),.001);vec3 cl=mix(mix(H0,T0,.35)*.55+.42,vec3(1.2,1.19,1.15),smoothstep(-.03,-.03+w*2.,puff(q+vec2(.03,.06),n)+.06>0.?1.:-1.));c=mix(c,cl,smoothstep(w,-w,e)*CL);}}
float a=abs(atan(d.x,d.z)),r=.075+.075*ns(vec2(a*3.5,1.))+.03*ns(vec2(a*11.,3.));c=mix(c,mix(H0,T0,.46)*vec3(.9,.98,1.02),smoothstep(r+k,r-k,d.y));r=.03+.05*ns(vec2(a*6.+9.,4.));c=mix(c,mix(H0,T0,.24)*vec3(.9,1.,.94),smoothstep(r+k,r-k,d.y));}
c=c*(1.+c*.1)/(1.+c*.5);o=vec4(pow(c*1.1,vec3(1./2.2)),0.);}`,
  /* 먹선: 깊이 값은 평면에서 고르게 변하므로 이웃과의 차이로 윤곽과 모서리를 찾는다. 화면의 알파에는 먹선을 받을 사물만 1로 적어 둔다 */
  fin: `#version 300 es
precision highp float;in vec2 u;uniform sampler2D A,B;uniform highp sampler2D Z;uniform vec3 D;uniform float X;out vec4 o;
float iz(vec2 v){return (1.0007695-(textureLod(Z,v,0.).r*2.-1.))*4.998;}
void main(){vec2 v=u*.5+.5;vec4 t=texture(A,v);vec3 c=t.rgb;
if(D.z>.5&&t.a>.02){vec2 e=D.xy*max(1.,.0011/D.y);float z=iz(v),k=0.;/* 십자와 대각선을 함께 재어 계단 없이 고른 굵기로 긋는다 */for(int i=0;i<4;i++){vec2 q=i==0?vec2(e.x,0.):i==1?vec2(0.,e.y):i==2?e*.71:vec2(e.x,-e.y)*.71;k+=smoothstep(.02,.085,(2.*z-iz(v+q)-iz(v-q))/z);}k=smoothstep(.3,2.6,k);c=mix(c,c*c*.32+vec3(.03,.016,.02),k*t.a*.84);}
vec4 gb=texture(B,v);/* 맞닿은 구석을 가라앉혀 사물이 땅에 붙어 보이게 한다 */if(D.z>.5)c*=mix(vec3(1.),vec3(.52,.5,.58),(1.-gb.a)*.8);c+=gb.rgb*.34;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.06);c=mix(c,c*c*(3.-2.*c),.3);c*=mix(vec3(.975,.995,1.03),vec3(1.025,1.005,.97),smoothstep(.15,.75,l));c*=1.-.13*pow(length(u*vec2(.72,.78)),2.6);c+=X*vec3(1.,.93,.78);o=vec4(c,1.);}`,
  /* 빛 번짐과 구석 그늘을 한 장에 담는다. 그늘은 양쪽 이웃보다 움푹 들어간 정도로 구한다 */
  blur: `#version 300 es
precision highp float;in vec2 u;uniform sampler2D A;uniform highp sampler2D Z;uniform vec2 D;uniform vec3 G;uniform int K;out vec4 o;
float iz(vec2 v){return (1.0007695-(textureLod(Z,v,0.).r*2.-1.))*4.998;}
void main(){vec2 v=u*.5+.5;if(K==0){vec3 c=(texture(A,v+D).rgb+texture(A,v-D).rgb+texture(A,v+vec2(D.x,-D.y)).rgb+texture(A,v+vec2(-D.x,D.y)).rgb)*.25;float l=max(c.r,max(c.g,c.b)),ao=0.;
if(G.z>.5){float z=iz(v),d=1./max(z,1e-4);if(d<45.){float r0=G.x*D.y,n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*.8;for(int i=0;i<6;i++){float t=float(i)*.5236+n,r=(i%2==0?.3:.62)*r0*z;r=min(r,.09);vec2 e=vec2(cos(t)/G.y,sin(t))*r;float k=(iz(v+e)+iz(v-e)-2.*z)*.5*d*d;ao+=smoothstep(.012,.14,k)*smoothstep(1.3,.5,k);}ao=min(1.,ao/4.2)*smoothstep(45.,26.,d);}}
o=vec4(c*smoothstep(.8,1.,l),1.-ao);}
else{vec4 c=texture(A,v)*.227;c+=(texture(A,v+D*1.385)+texture(A,v-D*1.385))*.316;c+=(texture(A,v+D*3.231)+texture(A,v-D*3.231))*.0703;o=c;}}`,
  /** 물낯. 점의 색에는 깊이를 담아 물가의 거품을 그린다 */
  water(cx, cz, q, y, gh, n) { const g = new Geo(), s = q * 2 / n, P = (i, j) => { const x = cx - q + i * s, z = cz - q + j * s; return [[x, y, z], [0, 1, 0], [clamp(y - gh(x, z), 0, 2), World.Z.ice ? 1 : 0, 0]]; }; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = P(i, j), b = P(i, j + 1), c = P(i + 1, j + 1), d = P(i + 1, j); if (a[2][0] + b[2][0] + c[2][0] + d[2][0] > 0) for (const v of [a, b, c, a, c, d]) g.v(v[0], v[1], v[2], 0); } return g.mesh(); }
};
if (Skin.toon) {
  /* 지역마다 맑은 낮빛. 색은 원색보다 조금 가라앉힌다 */
  const set = (k, o) => { Object.assign(ZONES[k].env, o.env); delete o.env; Object.assign(ZONES[k], o); };
  set('village', { gc: ['#758d47', '#8a984e', '#c9a673', '#a07a50'], gp: '#cfa878', gs: '#b08358', env: { sun: [.6, .72, .42], lc: [1.85, 1.6, 1.2], sky: [.5, .56, .7], gr: [.32, .26, .2], fog: [.74, .9, .98], fr: [58, 152], top: [.16, .42, .74], cl: 1 } });
  set('field', { gc: ['#648a42', '#7f9a4c', '#c9a572', '#8d8368'], gp: '#c9a572', gs: '#948a78', sand: '#dcc48c', env: { sun: [.6, .74, .34], lc: [1.95, 1.72, 1.32], sky: [.48, .6, .76], gr: [.28, .32, .2], fog: [.66, .86, .98], fr: [54, 138], top: [.13, .4, .76], cl: 1 } });
  set('mount', { gc: ['#c08a5c', '#cf9c68', '#e0b887', '#9a5a3e'], gp: '#cb9a68', gs: '#a9654a', env: { sun: [-.5, .7, .45], lc: [1.82, 1.46, 1.08], sky: [.5, .52, .66], gr: [.34, .24, .17], fog: [.94, .82, .68], fr: [50, 132], top: [.17, .43, .76], cl: .95 } });
  set('snow', { gc: ['#b4c6d8', '#c6d4e2', '#a3b8cc', '#8398ad'], gp: '#a6bbd0', gs: '#8296ad', env: { sun: [-.45, .7, -.5], lc: [1.36, 1.27, 1.12], sky: [.5, .62, .84], gr: [.3, .37, .48], fog: [.7, .84, .98], fr: [46, 122], top: [.2, .46, .8], cl: 1 } });
  /* 셰이더와 화면 버퍼 바꿔 끼우기 */
  const prog = R.prog; R.prog = function (v, f, d) { return prog.call(this, v, f === SFS ? TWorld.sky : f === GFS ? TWorld.fin : f === QFS ? TWorld.blur : f, d); };
  R.ink = true; const tg = R.targets; R.targets = function (w, h) {
    tg.call(this, w, h); if (!this.post) return; const gl = this.gl, T = this.T, z = gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, z); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h); for (const [k, q] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, q); T.t.push(z); T.z = z; gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.f[0]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, z, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, null, 0); this.ink = false; } gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
}
