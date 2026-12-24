'use strict';
/* 자체 제작 경량 3D 엔진 (WebGL2) : 수학 · 메시 생성 · 그림자 · 하늘 · 파티클 */
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
/** 시드 난수: 같은 지형이 항상 같은 모양으로 생성되도록 한다 */
function seeded(s) { return (a = 1, b) => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; const r = ((t ^ t >>> 14) >>> 0) / 4294967296; return b === undefined ? r * a : a + r * (b - a); }; }
function hash2(x, y) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v); }
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 9, y * 2.1) * .3 + noise(x * 4.3, y * 4.3 + 5) * .15;
const colCache = new Map();
/** 16진 색상 → 선형 색공간 */
function C(h) { if (typeof h !== 'string') return h; let c = colCache.get(h); if (!c) { const n = parseInt(h.length === 4 ? h.slice(1).replace(/./g, '$&$&') : h.slice(1), 16); c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2)); colCache.set(h, c); } return c; }
const mix = (a, b, t) => { a = C(a); b = C(b); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };

const M4 = {
  id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(o, a, b) { for (let c = 0; c < 16; c += 4) { const x = b[c], y = b[c + 1], z = b[c + 2], w = b[c + 3]; o[c] = a[0] * x + a[4] * y + a[8] * z + a[12] * w; o[c + 1] = a[1] * x + a[5] * y + a[9] * z + a[13] * w; o[c + 2] = a[2] * x + a[6] * y + a[10] * z + a[14] * w; o[c + 3] = a[3] * x + a[7] * y + a[11] * z + a[15] * w; } return o; },
  /** 회전 순서: Y * X * Z */
  compose(o, px, py, pz, rx, ry, rz, sx, sy, sz) {
    const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
    o[0] = (c * e + d * b * f) * sx; o[1] = a * f * sx; o[2] = (-d * e + c * b * f) * sx; o[3] = 0;
    o[4] = (-c * f + d * b * e) * sy; o[5] = a * e * sy; o[6] = (d * f + c * b * e) * sy; o[7] = 0;
    o[8] = d * a * sz; o[9] = -b * sz; o[10] = c * a * sz; o[11] = 0; o[12] = px; o[13] = py; o[14] = pz; o[15] = 1; return o;
  },
  persp(o, fov, asp, n, f) { o.fill(0); const t = 1 / Math.tan(fov / 2); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
  ortho(o, s, n, f) { o.fill(0); o[0] = 1 / s; o[5] = 1 / s; o[10] = -2 / (f - n); o[14] = -(f + n) / (f - n); o[15] = 1; return o; },
  look(o, e, a) {
    let zx = e[0] - a[0], zy = e[1] - a[1], zz = e[2] - a[2], l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
    let xx = zz, xz = -zx; l = Math.hypot(xx, xz) || 1; xx /= l; xz /= l;
    const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
    o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0; o[4] = 0; o[5] = yy; o[6] = zy; o[7] = 0; o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
    o[12] = -(xx * e[0] + xz * e[2]); o[13] = -(yx * e[0] + yy * e[1] + yz * e[2]); o[14] = -(zx * e[0] + zy * e[1] + zz * e[2]); o[15] = 1; return o;
  }
};
const vnorm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** 도형을 쌓아 하나의 정점 버퍼로 만드는 빌더. 정점 = 위치3 + 법선3 + 색3 + 특수1(양수: 바람 흔들림, 음수: 발광) */
class Geo {
  constructor() { this.d = []; this.m = null; this.k = 0; }
  at(x, y, z, ry, s, fn, rx = 0, rz = 0) { const old = this.m, n = M4.compose(M4.id(), x, y, z, rx, ry || 0, rz, s || 1, s || 1, s || 1); this.m = old ? M4.mul(M4.id(), old, n) : n; fn(this); this.m = old; return this; }
  v(p, n, c, k = this.k) {
    const m = this.m;
    if (m) {
      const x = p[0], y = p[1], z = p[2], a = n[0], b = n[1], e = n[2], nn = vnorm([m[0] * a + m[4] * b + m[8] * e, m[1] * a + m[5] * b + m[9] * e, m[2] * a + m[6] * b + m[10] * e]);
      this.d.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14], nn[0], nn[1], nn[2], c[0], c[1], c[2], k);
    } else this.d.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], k);
  }
  tri(a, b, c, col, k) { col = C(col); const n = vnorm(vcross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])); this.v(a, n, col, k); this.v(b, n, col, k); this.v(c, n, col, k); return this; }
  quad(a, b, c, d, col, k) { return this.tri(a, b, c, col, k).tri(a, c, d, col, k); }
  ball(p, r, col, seg = 10, k) {
    const f = typeof r === 'number' ? [r, r, r] : r, H = Math.max(4, seg * .6 | 0), cf = typeof col === 'function' ? col : null; col = cf ? null : C(col);
    const P = (i, j) => { const a = i / H * PI - PI / 2, b = j / seg * TAU, ca = Math.cos(a), n = [ca * Math.cos(b), Math.sin(a), ca * Math.sin(b)]; return [[p[0] + n[0] * f[0], p[1] + n[1] * f[1], p[2] + n[2] * f[2]], vnorm([n[0] / f[0], n[1] / f[1], n[2] / f[2]]), cf ? C(cf(n)) : col]; };
    for (let i = 0; i < H; i++) for (let j = 0; j < seg; j++) { const a = P(i, j), b = P(i, j + 1), c = P(i + 1, j + 1), d = P(i + 1, j); if (i) { this.v(...a, k); this.v(...b, k); this.v(...c, k); } if (i < H - 1 || !i) { this.v(...a, k); this.v(...c, k); this.v(...d, k); } }
    return this;
  }
  box(p, s, col, k) {
    const [x, y, z] = p, a = s[0] / 2, b = s[1] / 2, c = s[2] / 2, V = (i, j, l) => [x + i * a, y + j * b, z + l * c];
    this.quad(V(-1, -1, 1), V(1, -1, 1), V(1, 1, 1), V(-1, 1, 1), col, k); this.quad(V(1, -1, -1), V(-1, -1, -1), V(-1, 1, -1), V(1, 1, -1), col, k);
    this.quad(V(1, -1, 1), V(1, -1, -1), V(1, 1, -1), V(1, 1, 1), col, k); this.quad(V(-1, -1, -1), V(-1, -1, 1), V(-1, 1, 1), V(-1, 1, -1), col, k);
    this.quad(V(-1, 1, 1), V(1, 1, 1), V(1, 1, -1), V(-1, 1, -1), col, k); return this.quad(V(-1, -1, -1), V(1, -1, -1), V(1, -1, 1), V(-1, -1, 1), col, k);
  }
  /** 두 점을 잇는 원기둥·원뿔 */
  cyl(a, b, r0, r1, col, seg = 8, k) {
    col = C(col); const T = vnorm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), S = vnorm(vcross(Math.abs(T[1]) > .9 ? [1, 0, 0] : [0, 1, 0], T)), N = vcross(T, S), L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, sl = (r0 - r1) / L;
    const P = (c, r, i) => { const t = i / seg * TAU, x = Math.cos(t), y = Math.sin(t), n = [S[0] * x + N[0] * y, S[1] * x + N[1] * y, S[2] * x + N[2] * y]; return [[c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r], vnorm([n[0] + T[0] * sl, n[1] + T[1] * sl, n[2] + T[2] * sl])]; };
    const B = [-T[0], -T[1], -T[2]];
    for (let i = 0; i < seg; i++) {
      const p = P(a, r0, i), q = P(a, r0, i + 1), r = P(b, r1, i + 1), s = P(b, r1, i);
      this.v(p[0], p[1], col, k); this.v(q[0], q[1], col, k); this.v(r[0], r[1], col, k);
      if (r1 > 0) { this.v(p[0], p[1], col, k); this.v(r[0], r[1], col, k); this.v(s[0], s[1], col, k); this.v(b, T, col, k); this.v(s[0], T, col, k); this.v(r[0], T, col, k); }
      if (r0 > .05) { this.v(a, B, col, k); this.v(q[0], B, col, k); this.v(p[0], B, col, k); }
    } return this;
  }
  /** 뼈대 곡선을 따라 단면을 이어 유기적인 몸통을 만든다. pts: [x,y,z,반지름x,반지름y] */
  loft(pts, seg, col, sub = 4, side = [1, 0, 0]) {
    const cf = typeof col === 'function' ? col : null, cc = cf ? null : C(col), S = Geo.curve(pts, sub), rings = [];
    for (let i = 0; i < S.length; i++) {
      const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], p = S[i], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, T = [d[0] / L, d[1] / L, d[2] / L], dt = side[0] * T[0] + side[1] * T[1] + side[2] * T[2];
      const X = vnorm([side[0] - T[0] * dt, side[1] - T[1] * dt, side[2] - T[2] * dt]), Y = vcross(T, X), sl = clamp(((b[3] + b[4]) - (a[3] + a[4])) / 2 / L, -2, 2), ring = [];
      for (let j = 0; j <= seg; j++) { const t = j / seg * TAU, x = Math.cos(t), y = Math.sin(t), nx = x / Math.max(p[3], .001), ny = y / Math.max(p[4], .001), nl = Math.hypot(nx, ny), q = [p[0] + X[0] * x * p[3] + Y[0] * y * p[4], p[1] + X[1] * x * p[3] + Y[1] * y * p[4], p[2] + X[2] * x * p[3] + Y[2] * y * p[4]]; ring.push([q, vnorm([X[0] * nx / nl + Y[0] * ny / nl - T[0] * sl, X[1] * nx / nl + Y[1] * ny / nl - T[1] * sl, X[2] * nx / nl + Y[2] * ny / nl - T[2] * sl]), cf ? C(cf(i / (S.length - 1), y, q)) : cc]); }
      rings.push(ring);
    }
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) { const a = rings[i][j], b = rings[i][j + 1], c = rings[i + 1][j + 1], d = rings[i + 1][j]; this.v(...a); this.v(...b); this.v(...c); this.v(...a); this.v(...c); this.v(...d); }
    return this;
  }
  static curve(p, sub) { if (sub < 2) return p; const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let s = 0; s < sub; s++) { const t = s / sub, u = t * t, w = u * t; o.push(b.map((_, k) => { const v = .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * w); return k > 2 ? Math.max(.004, v) : v; })); } } o.push(p[p.length - 1]); return o; }
  mesh() { return R.mesh(new Float32Array(this.d)); }
}

const VS = `#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 c;
uniform mat4 M,VP,LP;uniform vec4 B;uniform float T;uniform int K;out vec3 w,nn,lp;out vec4 cc;out vec4 ls;
void main(){vec3 q=p;float k=max(0.,-q.z-.35);q.x+=sin(B.x-k*1.4)*B.y*k;q.y+=sin(B.x*.7-k)*B.y*.35*k;
vec4 W=M*vec4(q,1.);if(c.a>0.){float s=sin(T*1.6+W.x*.35+W.z*.25)+.5*sin(T*2.9+W.z*.8);W.x+=s*c.a*.12;W.z+=s*c.a*.06;}
if(K==1){W.y+=sin(T*1.3+W.x*.5)*.05+sin(T*1.7+W.z*.7)*.04;}
w=W.xyz;lp=p;nn=mat3(M)*n;cc=c;ls=LP*vec4(W.xyz+normalize(nn)*.05,1.);gl_Position=VP*W;}`;
const FS = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;in vec3 w,nn,lp;in vec4 cc,ls;uniform vec3 E,L,LC,SK,GR,FC;uniform vec2 FR;uniform vec4 F;uniform float T;uniform int K;uniform sampler2DShadow S;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 bump(vec3 N,float b,float k){vec3 dx=dFdx(w),dy=dFdy(w),a=cross(dy,N),c=cross(N,dx);float d=dot(dx,a);vec3 g=sign(d)*(dFdx(b)*a+dFdy(b)*c);return normalize(abs(d)*N-k*g+N*1e-9);}
float cell(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),q=g+vec2(h(i+g),h(i+g+7.3))*.7-f;float d=dot(q,q);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
void main(){if(F.a<.99&&h(floor(gl_FragCoord.xy/2.))>F.a)discard;
vec3 N=normalize(nn),V=normalize(E-w);vec3 a=cc.rgb;float D=distance(E,w),near=smoothstep(26.,9.,D),gl=0.;
if(K==1){float r=ns(w.xz*1.5+T*.35)-ns(w.xz*1.7-T*.3);N=normalize(vec3(r*.5,1.,r*.35));}
else if(K==2){float g=ns(w.xz*2.7)*.5+ns(w.xz*.45)*.65,f=ns(w.xz*13.);a*=.45+.42*g+.22*f*near;if(near>0.)N=bump(N,ns(w.xz*4.)*.05+f*.006,near);}
else if(K==4){vec2 u=vec2(lp.z,lp.y+abs(lp.x)*.75);float fw=length(fwidth(u))*17.;near=smoothstep(.55,.16,fw);float e=near>0.?cell(u*17.):.3,m=ns(u*4.5);a*=.72+.42*m;a*=mix(1.,.74+.34*smoothstep(0.,.32,e),near);if(near>0.)N=bump(N,smoothstep(0.,.4,e)*.007+m*.02,near);gl=.34;}
else if(cc.a==0.){vec2 u=lp.xz*1.3+lp.y*vec2(1.7,-1.1);float g=ns(u*2.1)*.6+ns(u*8.)*.4;a*=.68+.55*g;if(near>0.)N=bump(N,g*.045,near*(K==5?.25:1.));if(K==5)gl=.08;}
vec3 q=ls.xyz*.5+.5;float s=1.;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&q.z<1.){float e=.9/1400.;s=0.;q.z-=.0016;s+=texture(S,q+vec3(e,e,0));s+=texture(S,q+vec3(-e,e,0));s+=texture(S,q+vec3(e,-e,0));s+=texture(S,q+vec3(-e,-e,0));s*=.25;vec2 b=abs(ls.xy);s=mix(s,1.,smoothstep(.8,1.,max(b.x,b.y)));}
float d=dot(N,L),df=smoothstep(-.06,.9,d)*s;if(cc.a>0.)df=max(df,(.35+.5*pow(max(dot(-V,L),0.),3.))*s);
vec3 am=mix(GR,SK,N.y*.5+.5);vec3 c=a*(am+LC*df);vec3 H=normalize(L+V);
float rim=pow(1.-max(dot(N,V),0.),3.);if(K>=4){c+=(SK*.35+LC*.3*s*max(dot(-V,L)+.4,0.))*rim*.55;c+=LC*pow(max(dot(N,H),0.),26.)*gl*s*.55;}
if(K==1){c+=LC*pow(max(dot(N,H),0.),90.)*.9*s;c=mix(c,SK*1.1+FC*.2,rim*.7);}
if(cc.a<0.)c=mix(c,a*(1.7+.12*sin(T*2.+w.x*3.)),-cc.a);
c=mix(c,F.rgb,clamp(F.r+F.g+F.b,0.,1.)*.3);
float f=smoothstep(FR.x,FR.y,D),z=exp(-max(w.y-1.,0.)*.09);f=max(f,smoothstep(8.,FR.y,D)*.45*z);c=mix(c,FC+LC*.28*pow(max(dot(-V,L),0.),5.),f);
c=c*(1.+c*.1)/(1.+c*.5);o=vec4(pow(c*1.1,vec3(1./2.2)),1.);}`;
const DVS = VS.replace('w=W.xyz;', 'w=W.xyz;').replace('gl_Position=VP*W;', 'gl_Position=LP*W;');
const DFS = `#version 300 es
precision mediump float;void main(){}`;
const SVS = `#version 300 es
in vec2 p;out vec2 u;void main(){u=p;gl_Position=vec4(p,1.,1.);}`;
const SFS = `#version 300 es
precision highp float;in vec2 u;uniform mat3 I;uniform vec2 A;uniform vec3 T0,H0,L,SC;uniform float T,CL;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 d=normalize(I*vec3(u*A,-1.));float y=max(d.y,0.);vec3 c=mix(H0,T0,pow(clamp(y*1.7,0.,1.),.65));
float s=max(dot(d,L),0.);c+=SC*(pow(s,500.)*4.+pow(s,14.)*.28);
if(d.y>.02){vec2 q=d.xz/(d.y+.18)*1.3+T*.012;float n=ns(q)*.55+ns(q*2.3)*.3+ns(q*5.)*.15;c=mix(c,vec3(1.)*.9+SC*.15,smoothstep(.52,.78,n)*CL*smoothstep(.02,.22,d.y));}
float r=.055+.05*ns(vec2(atan(d.x,d.z)*5.,1.))+.02*ns(vec2(atan(d.x,d.z)*19.,3.));c=mix(c,mix(H0,T0,.42)*.72,smoothstep(r+.006,r-.006,d.y)*.55);
c=c*(1.+c*.1)/(1.+c*.5);o=vec4(pow(c*1.1,vec3(1./2.2)),1.);}`;
const PVS = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec4 c;layout(location=2)in float s;uniform mat4 VP;uniform float H;out vec4 k;void main(){gl_Position=VP*vec4(p,1.);gl_PointSize=clamp(s*H/gl_Position.w,1.,90.);k=c;}`;
const PFS = `#version 300 es
precision mediump float;in vec4 k;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.45,d)*k.a;if(a<.01)discard;o=vec4(k.rgb,a);}`;

const QFS = `#version 300 es
precision mediump float;in vec2 u;uniform sampler2D A;uniform vec2 D;uniform int K;out vec4 o;void main(){vec2 v=u*.5+.5;if(K==0){vec3 c=(texture(A,v+D).rgb+texture(A,v-D).rgb+texture(A,v+vec2(D.x,-D.y)).rgb+texture(A,v+vec2(-D.x,D.y)).rgb)*.25;float l=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(.8,1.,l),1.);}
else{vec3 c=texture(A,v).rgb*.227;c+=(texture(A,v+D*1.385).rgb+texture(A,v-D*1.385).rgb)*.316;c+=(texture(A,v+D*3.231).rgb+texture(A,v-D*3.231).rgb)*.0703;o=vec4(c,1.);}}`;
const GFS = `#version 300 es
precision mediump float;in vec2 u;uniform sampler2D A,B;uniform float X;out vec4 o;void main(){vec2 v=u*.5+.5;vec3 c=texture(A,v).rgb+texture(B,v).rgb*.55;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.9);c=mix(c,c*c*(3.-2.*c),.42);c*=mix(vec3(.93,1.,1.06),vec3(1.06,1.,.92),smoothstep(.15,.8,l));c*=1.-.3*pow(length(u*vec2(.72,.78)),2.6);c+=X*vec3(1.,.93,.78);o=vec4(c,1.);}`;
const R = {
  post: true, flash: 0,
  gl: null, items: [], n: 0, time: 0, scale: 1, live: 0,
  env: { sun: [.5, .8, .3], lc: [1.5, 1.35, 1.1], sky: [.5, .6, .75], gr: [.25, .22, .18], fog: [.7, .8, .9], fr: [40, 110], top: [.2, .45, .8], cl: 1 },
  init(cv) {
    const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2를 지원하지 않는 기기입니다.');
    this.cv = cv; this.setup();
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; window.dispatchEvent(new Event('gl-lost')); });
  },
  setup() {
    const gl = this.gl;
    this.main = this.prog(VS, FS); this.depth = this.prog(DVS, DFS); this.sky = this.prog(SVS, SFS); this.pt = this.prog(PVS, PFS); this.bl = this.prog(SVS, QFS); this.gr = this.prog(SVS, GFS);
    this.SM = 1400; this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.SM, this.SM);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tex, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.sq = gl.createVertexArray(); gl.bindVertexArray(this.sq); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(this.sky.p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    this.PN = 900; this.pd = new Float32Array(this.PN * 8); this.pv = gl.createVertexArray(); gl.bindVertexArray(this.pv); this.pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.pb); gl.bufferData(gl.ARRAY_BUFFER, this.pd.byteLength, gl.DYNAMIC_DRAW);
    [[0, 3, 0], [1, 4, 12], [2, 1, 28]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o); }); gl.bindVertexArray(null);
    this.V = M4.id(); this.P = M4.id(); this.VP = M4.id(); this.LV = M4.id(); this.LO = M4.id(); this.LP = M4.id(); this.I3 = new Float32Array(9);
  },
  prog(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error('셰이더 오류: ' + gl.getShaderInfoLog(h)); gl.attachShader(p, h); gl.deleteShader(h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('셰이더 연결 오류: ' + gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u };
  },
  mesh(d) {
    const gl = this.gl, a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 40, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 40, 24); gl.bindVertexArray(null); this.live++;
    return { a, b, n: d.length / 10 };
  },
  free(m) { if (!m || !m.a) return; this.gl.deleteVertexArray(m.a); this.gl.deleteBuffer(m.b); m.a = null; this.live--; },
  /** 그리기 목록에 추가. 배열 항목은 재사용해 가비지 생성을 줄인다 */
  draw(mesh, m, o, kind = 0, shadow = true) { if (!mesh || !mesh.a) return; let it = this.items[this.n]; if (!it) it = this.items[this.n] = {}; it.mesh = mesh; it.m = m; it.o = o || R.none; it.k = kind; it.s = shadow; this.n++; },
  none: { ph: 0, amp: 0, r: 0, g: 0, b: 0, a: 1 },
  resize() {
    const d = Math.min(window.devicePixelRatio || 1, 1.6) * this.scale, w = Math.max(2, Math.round(this.cv.clientWidth * d)), h = Math.max(2, Math.round(this.cv.clientHeight * d));
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } if (this.post && (this.W !== w || this.H !== h || !this.T)) this.targets(w, h); this.W = w; this.H = h;
  },
  /** 후처리용 화면 버퍼. 크기가 바뀌면 이전 것을 해제하고 새로 만든다 */
  targets(w, h) {
    const gl = this.gl, o = this.T; if (o) { o.t.forEach(t => gl.deleteTexture(t)); o.f.forEach(f => gl.deleteFramebuffer(f)); o.r.forEach(r => gl.deleteRenderbuffer(r)); }
    const T = this.T = { t: [], f: [], r: [], w: Math.max(2, w >> 2), h: Math.max(2, h >> 2) }, tex = (a, b) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, a, b); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); T.t.push(t); T.f.push(f); };
    gl.activeTexture(gl.TEXTURE0); tex(w, h); tex(T.w, T.h); tex(T.w, T.h); const f = gl.createFramebuffer(), n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); gl.bindFramebuffer(gl.FRAMEBUFFER, f); [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(([k, a]) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, k, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, r); T.r.push(r); }); T.f.push(f);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { console.warn('[gfx] 후처리를 끕니다'); this.post = false; } gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  },
  finish() {
    const gl = this.gl, T = this.T, W = this.W, H = this.H; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.f[3]); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.f[0]); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.sq); let u = this.bl.u; gl.useProgram(this.bl.p); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.A, 0); gl.viewport(0, 0, T.w, T.h);
    const go = (s, d, x, y, k) => { gl.bindFramebuffer(gl.FRAMEBUFFER, T.f[d]); gl.bindTexture(gl.TEXTURE_2D, T.t[s]); gl.uniform2f(u.D, x, y); gl.uniform1i(u.K, k); gl.drawArrays(gl.TRIANGLES, 0, 3); }; go(0, 1, 1 / W, 1 / H, 0); go(1, 2, 1.4 / T.w, 0, 1); go(2, 1, 0, 1.4 / T.h, 1); go(1, 2, 2.6 / T.w, 0, 1); go(2, 1, 0, 2.6 / T.h, 1);
    u = this.gr.u; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(this.gr.p); gl.uniform1i(u.A, 0); gl.uniform1i(u.B, 1); gl.uniform1f(u.X, this.flash); gl.bindTexture(gl.TEXTURE_2D, T.t[0]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.t[1]); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0); gl.enable(gl.DEPTH_TEST);
  },
  camera(c, w, h) {
    M4.look(this.V, c.eye, c.at); M4.persp(this.P, c.fov, w / h, .1, 260); if (c.shift) this.P[9] = c.shift; M4.mul(this.VP, this.P, this.V);
    const V = this.V; this.I3.set([V[0], V[4], V[8], V[1], V[5], V[9], V[2], V[6], V[10]]);
  },
  passes(cam, focus, w, h, target, sky) {
    const gl = this.gl, e = this.env, L = vnorm(e.sun), s = cam.sh || 26, f = [Math.round(focus[0]), focus[1], Math.round(focus[2])];
    /* 그림자는 두 프레임에 한 번만 갱신해 부하를 절반으로 줄인다 */ const redo = !sky || this.dirty || (this.fr = (this.fr || 0) + 1) % 2; this.dirty = !sky;
    if (redo) { M4.look(this.LV, [f[0] + L[0] * 50, f[1] + L[1] * 50, f[2] + L[2] * 50], f); M4.ortho(this.LO, s, 1, 110); M4.mul(this.LP, this.LO, this.LV); }
    this.camera(cam, w, h); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
    let p = this.depth, u = p.u; if (redo) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, this.SM, this.SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(p.p); gl.uniformMatrix4fv(u.LP, false, this.LP); gl.uniform1f(u.T, this.time); gl.uniform1i(u.K, 0);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); this.list(u, true); gl.disable(gl.POLYGON_OFFSET_FILL); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, sky ? 1 : 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    p = this.main; u = p.u; gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(u.S, 0);
    gl.uniformMatrix4fv(u.VP, false, this.VP); gl.uniformMatrix4fv(u.LP, false, this.LP); gl.uniform3fv(u.E, cam.eye); gl.uniform3fv(u.L, L); gl.uniform3fv(u.LC, e.lc); gl.uniform3fv(u.SK, e.sky); gl.uniform3fv(u.GR, e.gr); gl.uniform3fv(u.FC, e.fog); gl.uniform2fv(u.FR, sky ? e.fr : [900, 999]); gl.uniform1f(u.T, this.time);
    this.list(u, false);
    if (sky) {
      p = this.sky; u = p.u; gl.useProgram(p.p); gl.uniformMatrix3fv(u.I, false, this.I3); const t = Math.tan(cam.fov / 2); gl.uniform2f(u.A, t * w / h, t); gl.uniform3fv(u.T0, e.top); gl.uniform3fv(u.H0, e.fog); gl.uniform3fv(u.L, L); gl.uniform3fv(u.SC, e.lc); gl.uniform1f(u.T, this.time); gl.uniform1f(u.CL, e.cl);
      gl.bindVertexArray(this.sq); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  },
  list(u, depth) {
    const gl = this.gl; let lk = -1;
    for (let i = 0; i < this.n; i++) { const it = this.items[i], o = it.o; if (depth && !it.s) continue; if (it.k !== lk) { gl.uniform1i(u.K, lk = it.k); } gl.uniformMatrix4fv(u.M, false, it.m); gl.uniform4f(u.B, o.ph, it.bend ? o.amp : 0, 0, 0); if (!depth) gl.uniform4f(u.F, o.r, o.g, o.b, o.a); gl.bindVertexArray(it.mesh.a); gl.drawArrays(gl.TRIANGLES, 0, it.mesh.n); }
  },
  render(cam, focus) {
    this.resize(); const post = this.post && this.T; this.passes(cam, focus, this.W, this.H, post ? this.T.f[3] : null, true); const gl = this.gl;
    const n = FX.fill(this.pd, this.PN);
    if (n) { gl.useProgram(this.pt.p); gl.uniformMatrix4fv(this.pt.u.VP, false, this.VP); gl.uniform1f(this.pt.u.H, this.H / Math.tan(cam.fov / 2) / 2); gl.bindVertexArray(this.pv); gl.bindBuffer(gl.ARRAY_BUFFER, this.pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pd, 0, n * 8); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, FX.glow ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, n); gl.depthMask(true); gl.disable(gl.BLEND); }
    if (post) this.finish(); gl.bindVertexArray(null); this.n = 0; this.flash = Math.max(0, this.flash - .03);
  },
  /** 도감·목록용 초상화를 오프스크린으로 렌더링해 이미지로 돌려준다 */
  snapshot(size, cam, fn) {
    const gl = this.gl, S = size * 2, keep = this.items, kn = this.n, env = this.env; this.items = []; this.n = 0;
    this.env = { ...env, sun: [.5, .8, .7], lc: [1.5, 1.4, 1.25], sky: [.62, .66, .72], gr: [.34, .3, .26] };
    const fb = gl.createFramebuffer(), t = gl.createTexture(), rb = gl.createRenderbuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, S, S); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    fn(); this.passes({ ...cam, sh: 6 }, cam.at, S, S, fb, false);
    const px = new Uint8Array(S * S * 4); gl.readPixels(0, 0, S, S, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteTexture(t); gl.deleteRenderbuffer(rb); this.items = keep; this.n = kn; this.env = env;
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), im = x.createImageData(S, S); for (let y = 0; y < S; y++) im.data.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4); x.putImageData(im, 0, 0);
    const o = document.createElement('canvas'); o.width = o.height = size; const z = o.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(c, 0, 0, size, size); return o.toDataURL();
  },
  /** 월드 좌표 → 화면 CSS 픽셀 */
  project(x, y, z, o) { const m = this.VP, w = m[3] * x + m[7] * y + m[11] * z + m[15]; o.ok = w > .1; o.w = w; o.x = ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * this.cv.clientWidth; o.y = (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * this.cv.clientHeight; return o; }
};

/** 파티클: 고정 크기 풀을 재사용하므로 오래 켜 두어도 메모리가 늘지 않는다 */
const FX = {
  N: 520, a: [], i: 0, amb: null, ap: [],
  init() { for (let i = 0; i < this.N; i++) this.a.push({ t: 0, l: 0, p: [0, 0, 0], v: [0, 0, 0], c: [1, 1, 1], s: 1, g: 0 }); for (let i = 0; i < 260; i++) this.ap.push([rand(-20, 20), rand(0, 14), rand(-20, 20), rand(TAU), rand(.6, 1.4)]); },
  emit(x, y, z, vx, vy, vz, col, s, l, g = 0) { const q = this.a[this.i = (this.i + 1) % this.N]; q.t = 0; q.l = l; q.p[0] = x; q.p[1] = y; q.p[2] = z; q.v[0] = vx; q.v[1] = vy; q.v[2] = vz; q.c = col; q.s = s; q.g = g; },
  burst(p, col, n = 18, sp = 3, s = .22, g = -5) { col = C(col).map(v => Math.pow(v, 1 / 2.2)); for (let i = 0; i < n; i++) { const a = rand(TAU), e = rand(-.2, 1); this.emit(p[0], p[1], p[2], Math.cos(a) * sp * rand(.4, 1), e * sp, Math.sin(a) * sp * rand(.4, 1), col, s * rand(.6, 1.3), rand(.35, .75), g); } },
  rise(p, col, n = 20) { col = C(col).map(v => Math.pow(v, 1 / 2.2)); for (let i = 0; i < n; i++) { const a = rand(TAU), r = rand(.3, 1); this.emit(p[0] + Math.cos(a) * r, p[1] + rand(1), p[2] + Math.sin(a) * r, 0, rand(.8, 2.2), 0, col, rand(.1, .22), rand(.6, 1.1), 0); } },
  update(dt) { for (const q of this.a) if (q.l > 0) { q.t += dt; if (q.t >= q.l) { q.l = 0; continue; } q.v[1] += q.g * dt; q.p[0] += q.v[0] * dt; q.p[1] += q.v[1] * dt; q.p[2] += q.v[2] * dt; } this.dt = dt; },
  fill(d, max) {
    let n = 0; const put = (x, y, z, c, a, s) => { if (n >= max) return; const o = n++ * 8; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = c[0]; d[o + 4] = c[1]; d[o + 5] = c[2]; d[o + 6] = a; d[o + 7] = s; };
    const m = this.amb; if (m) { const c = m.at, dt = this.dt || 0; for (let i = 0; i < m.n; i++) { const p = this.ap[i]; p[3] += dt * p[4]; p[1] -= m.fall * p[4] * dt; p[0] += (m.wind + Math.sin(p[3]) * .6) * dt; p[2] += Math.cos(p[3] * .8) * .5 * dt; for (let k = 0; k < 3; k += 2) { if (p[k] < c[k] - 20) p[k] += 40; else if (p[k] > c[k] + 20) p[k] -= 40; } if (p[1] < c[1] - 1) p[1] += 14; else if (p[1] > c[1] + 13) p[1] -= 14; put(p[0], p[1], p[2], m.c, m.glow ? .5 + .5 * Math.sin(p[3] * 2) : m.al, m.s * p[4]); } }
    for (const q of this.a) if (q.l > 0) { const k = 1 - q.t / q.l; put(q.p[0], q.p[1], q.p[2], q.c, Math.min(1, k * 1.6), q.s * (.5 + .5 * k)); } return n;
  }
};

/* ---- 뼈대(노드) 모델 ---- */
function node(name, g, p, kids = [], bend = false) { return { name, mesh: g ? (g.a ? g : g.mesh()) : null, p: p || [0, 0, 0], kids, bend }; }
/** 원본(template)의 메시를 공유하는 움직이는 인스턴스를 만든다 */
function spawnModel(t) {
  const by = {}, mk = t => { const n = { mesh: t.mesh, bend: t.bend, p: [...t.p], b: t.p, r: t.r ? [...t.r] : [0, 0, 0], s: [1, 1, 1], m: M4.id(), w: M4.id(), kids: t.kids.map(mk) }; if (t.name) by[t.name] = n; return n; };
  const root = mk(t); return { root, by, o: { ph: rand(TAU), amp: .12, r: 0, g: 0, b: 0, a: 1 }, t: rand(10), h: t.h || 1.7 };
}
const BASE = M4.id();
function drawModel(m, x, y, z, ry, s, shadow = true) {
  M4.compose(BASE, x, y, z, 0, ry, 0, s, s, s);
  const go = (n, pm) => { M4.compose(n.m, n.p[0], n.p[1], n.p[2], n.r[0], n.r[1], n.r[2], n.s[0], n.s[1], n.s[2]); M4.mul(n.w, pm, n.m); if (n.mesh) { R.draw(n.mesh, n.w, m.o, m.kind === 'human' ? 5 : 4, shadow); R.items[R.n - 1].bend = n.bend; } for (const k of n.kids) go(k, n.w); };
  go(m.root, BASE);
}
