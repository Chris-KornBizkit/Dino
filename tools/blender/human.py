"""다이노 에이지의 주인공을 빚는다. 대표 그림의 소년이 기준이다.

    blender -b --factory-startup --python tools/blender/human.py -- <결과 폴더> <boy|...> <1: 모양만 찍기 | 2: 굽기까지>
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
OUT, WHO, STEP = sys.argv[sys.argv.index('--') + 1:][:3]; STEP = int(STEP); os.makedirs(OUT, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True)
rng = np.random.default_rng(7); PI = math.pi; TAU = 2 * PI
from people import PEOPLE
H = PEOPLE[WHO]; K = H['K']; hs = H.get('head', 1.0)

# ---------------------------------------------------------------- 뼈의 자리 (빚을 때는 팔을 벌리고 선다)
AR, LG = .5, .07
DY = K['h'] - .62  # 윗몸은 골반 높이 .62 를 기준으로 적고, 키에 맞춰 통째로 옮긴다
bind = {'body': move(0, DY, 0)}; bind['head'] = move(0, K['hd'] + DY, .008); bind['aR'] = move(K['sw'], K['sh'] + DY, 0) @ rot('z', AR); bind['eR'] = bind['aR'] @ move(0, -K['ua'], 0)
bind['lR'] = move(K['lx'], K['h'], 0) @ rot('z', LG); bind['kR'] = bind['lR'] @ move(0, -K['a'], .002); bind['tR'] = bind['kR'] @ move(0, -K['b'], 0); FL = np.diag([-1., 1, 1, 1])
for n in ('a', 'e', 'l', 'k', 't'): bind[n + 'L'] = FL @ bind[n + 'R'] @ FL
bind['cape'] = move(0, K['cy'] + DY, K['cz']); bind['pony'] = bind['head'] @ move(*[v * hs for v in H['knot']])
ORDER = ['body', 'head', 'aL', 'eL', 'aR', 'eR', 'lL', 'kL', 'tL', 'lR', 'kR', 'tR', 'cape', 'pony']
B = Body([-.66, -.03, -.42], [.66, H['top'], .42], .0052, bind)

# ---------------------------------------------------------------- 모양 식
def ell(c, r):
    def f(x, y, z): a, b, d = (x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]; k = np.sqrt(a * a + b * b + d * d); return k * (k - 1) / np.maximum(np.sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (d / r[2]) ** 2), 1e-3)
    return f
def rows(R, y):
    """높이마다 정한 [y, x 자리, z 자리, x 두께, z 두께] 를 부드럽게 잇는다"""
    R = np.array(sorted(R)); return [np.interp(y, *(lambda t, v: (t, v))(*_dense(R[:, 0], R[:, i]))) for i in (1, 2, 3, 4)]
def _dense(t, v):
    from numpy import linspace, interp
    q = linspace(t[0], t[-1], 60); d = np.gradient(v, t) if len(t) > 2 else np.full(len(t), (v[-1] - v[0]) / (t[-1] - t[0])); i = np.clip(np.searchsorted(t, q) - 1, 0, len(t) - 2); h = t[i + 1] - t[i]; u = (q - t[i]) / h; return q, (2 * u ** 3 - 3 * u ** 2 + 1) * v[i] + (u ** 3 - 2 * u ** 2 + u) * h * d[i] + (-2 * u ** 3 + 3 * u ** 2) * v[i + 1] + (u ** 3 - u ** 2) * h * d[i + 1]
def barrel(m, bone, R, w=None, k=.006, r=.008, mirror=False, **ex):
    """세로로 선 통. 위아래가 평평하게 잘리고 모서리는 r 만큼 둥글다"""
    ys = [q[0] for q in R]; y0, y1 = min(ys), max(ys); mx = max(q[3] for q in R); mz = max(q[4] for q in R); cz = [q[2] for q in R]
    def f(x, y, z):
        cx_, cz_, rx, rz = rows(R, np.clip(y, y0, y1)); a, b = (x - cx_) / rx, (z - cz_) / rz; q = np.sqrt(a * a + b * b); d = q * (q - 1) / np.maximum(np.sqrt((a / rx) ** 2 + (b / rz) ** 2), 1e-3); e = np.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2; u, v = d + r, e + r; return np.minimum(np.maximum(u, v), 0) + np.sqrt(np.maximum(u, 0) ** 2 + np.maximum(v, 0) ** 2) - r
    B.field(m, bone, f, [-mx - .05, y0 - .01, min(cz) - mz - .02], [mx + .05, y1 + .01, max(cz) + mz + .02], w, k, mirror, **ex)
def fur(bone, R, y, n, L, r, out=.7, w=None, mirror=False, tilt=0, seed=0, mat='fur', up=0):
    """털 테: 끝이 뾰족한 털 뭉치를 고리로 두른다. R 은 [x 자리, z 자리, x 두께, z 두께]"""
    q = np.random.default_rng(seed + 5); cx, cz, rx, rz = R; at = lambda a, o=0: np.array([cx + math.sin(a) * (rx + o), y + tilt * math.cos(a), cz + math.cos(a) * (rz + o)])
    ring = [[*at(i / 16 * TAU, -.004), r * .95, r * .95] for i in range(17)]; ww = (lambda p: w(p) if callable(w) else w or {bone: 1})
    B.add(mat, bone, ring, .01, [ww(p) for p in ring], 2, mirror, ring=1)
    for lay in range(2):
        for i in range(n):
            a = (i + lay * .5 + q.uniform(-.2, .2)) / n * TAU; l = L * q.uniform(.8, 1.2) * (1 - .18 * lay); p = at(a, r * .2); nrm = np.array([math.sin(a), 0, math.cos(a)]); sd = np.array([math.cos(a), 0, -math.sin(a)]) * q.uniform(-.35, .35) * l; dn = np.array([0, -1 + 2 * up, 0]); yy = np.array([0, r * (.55 if lay else -.1), 0]) * (1 - 2 * up)
            B.add(mat, bone, [[*(p + yy), r * .75, r * .75], [*(p + yy + nrm * l * out * .55 + dn * l * .4 + sd * .4), r * .72, r * .72], [*(p + yy + nrm * l * out * .72 + dn * l * 1.05 + sd), .0035, .0035]], .004, [ww(p)] * 3, 2, mirror)

# ---------------------------------------------------------------- 머리
HC, HR = np.array([0, .235, -.012]), np.array([.196, .205, .192])
def skull(x, y, z):
    x, y, z = x / hs, y / hs, z / hs; f = H['face']; a = ell(HC, HR)(x, y, z); b = ell([0, .135, .032], [f['cheek'], .118, .145])(x, y, z); c = ell([0, .052, .085], [f['chin'], .04, .05])(x, y, z); d = smin(smin(a, b, .07), c, .07); return d * hs
def nose(x, y, z): x, y, z = x / hs, y / hs, z / hs; return ell([0, .128, .181], [.0125, .012, .014])(x, y, z) * hs
def head():
    B.field('skin', 'head', skull, [-.24 * hs, -.02, -.24 * hs], [.24 * hs, .46 * hs, .24 * hs], k=.02); B.field('skin', 'head', nose, [-.03 * hs, .1 * hs, .15 * hs], [.03 * hs, .16 * hs, .21 * hs], k=.018 * hs)
    e = H['face'].get('ear', 1); q = lambda *v: [a * hs for a in v]
    B.field('ear', 'head', lambda x, y, z: np.maximum(ell(q(.203, .15, -.012), q(.026 * e, .05 * e, .036 * e))(x, y, z), -ell(q(.23, .153, .012), q(.016 * e, .03 * e, .02 * e))(x, y, z)), q(.16, .08, -.07), q(.25, .22, .05), k=.012, mirror=True)
    B.add('skin', 'body', [[0, K['hd'] - .1, -.012, K['nk'], K['nk']], [0, K['hd'] + .05, .0, K['nk'] * .95, K['nk'] * .95]], .03, [{'body': 1}, {'head': 1}], 3)
def cap(line=(.27, .06, .75, .66), th=.014, m='hair'):
    y0, z0, a, b = line; R = HR + th; f = ell(HC, R)
    B.field(m, 'head', lambda x, y, z: np.maximum(f(x / hs, y / hs, z / hs), -((y / hs - y0) * a - (z / hs - z0) * b)) * hs, [-.24 * hs, -.02, -.25 * hs], [.24 * hs, .48 * hs, .24 * hs], k=.01)
def scalp(az, th, o=0): r = HR + o; return np.array([math.sin(az) * math.sin(th) * r[0], HC[1] + math.cos(th) * r[1], HC[2] + math.cos(az) * math.sin(th) * r[2]])
def lock(P, r, bone='head', prof=(.7, 1, .82, .5), k=.007, w=None, m='hair', z=1.0, seg=5):
    """머리카락 한 다발: 점들을 지나 끝이 뾰족해진다"""
    P = np.array(P, float); n = len(P); f = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(prof) + 1), [*prof, 0]); org = np.zeros(3) if bone == 'head' else np.array(H['knot'])
    B.add(m, bone, [[*((p - org) * hs), max(r * q * hs, .0035), max(r * q * z * hs, .0035)] for p, q in zip(P, f)], k, w, max(seg, 4))
def tuft(az, th, L, r, wind=(0, 0, 0), droop=0, lift=.75, jit=.12, **o):
    p = scalp(az, th, -.03); n = p - HC; n /= np.linalg.norm(n); W = np.array(wind) + rng.uniform(-jit, jit, 3); dn = np.array([0, -1, 0]); lock([p + L * (n * lift * a + W * b + dn * droop * b) for a, b in ((0, 0), (.3, .06), (.52, .28), (.66, .62), (.7, 1.05))], r, **o)

def band(y0, hw, tilt=.12, m='band', th=.016):
    f = ell(HC, HR + th); B.field(m, 'head', lambda x, y, z: (lambda d, e: np.minimum(np.maximum(d, e), 0) + np.sqrt(np.maximum(d, 0) ** 2 + np.maximum(e, 0) ** 2) - .005)(f(x / hs, y / hs, z / hs) * hs + .005, (np.abs(y / hs - y0 - tilt * (z / hs)) - hw) * hs + .005), [-.24 * hs, (y0 - hw - .05) * hs, -.24 * hs], [.24 * hs, (y0 + hw + .05) * hs, .24 * hs], k=.003)

def feather(root, d, L, wd, bend, cols, bone='head', side=(0, .55, .8)):
    """깃털 한 장: 색이 줄무늬로 갈린다"""
    root = np.array(root, float); d = np.array(d, float); d /= np.linalg.norm(d); s_ = np.array(side, float); s_ -= d * (s_ @ d); s_ /= np.linalg.norm(s_); n = np.cross(d, s_); M = bind[bone]
    def fn(u, v): p = root + np.outer(v * L, d) + np.outer((v ** 2) * L * bend, np.array([0, -1, -.35])) + s_ * ((u - .5) * 2 * wd * np.where(v < .16, .16, np.sin(np.clip((v - .1) / .9, 0, 1) ** .72 * PI) ** .62 * .98 + .04))[:, None] + n * (np.abs(u - .5) * wd * .5)[:, None]; return (p * hs) @ M[:3, :3].T + M[:3, 3]
    def col(u, v):
        a = np.abs(u - .5) * 2; q = v - a * .13; c = mix(np.array(C(cols[0])), C(cols[1]), S(.42, .47, tri(q * cols[3] + .1))[...]); c = mix(c, C(cols[2]), S(.78, .82, q)); c = mix(c, C('#fff3d8'), S(.13, .06, a)); c = mix(c, C('#e9dcc0'), S(.17, .13, v)); return c * (.88 + .16 * tri((v - a * .32) * 26))[:, None]
    B.sheet(fn, col, {bone: 1}, .008, 4, 9)
def ribbon(P, wd, col, bone='pony', side=(0, 1, 0), nv=9, th=.008):
    C_ = curve([[*p, .01, .01] for p in P], 12)[:, :3]; s_ = np.array(side, float); M = bind[bone]; org = np.array(H['knot']) if bone == 'pony' else np.zeros(3)
    def fn(u, v): i = np.clip(v, 0, 1) * (len(C_) - 1); p = np.stack([np.interp(i, np.arange(len(C_)), C_[:, k]) for k in range(3)], 1); e = 1 + (np.abs(u - .5) * 2 - .5) * .12 * S(.86, 1, v); q = (p - org) * 1.0; return (q + s_ * ((u - .5) * 2 * wd * (.75 + .5 * v))[:, None] + np.array([.3, 0, 1]) * (np.sin(v * 9 + 1) * wd * .35 * (u - .5) * 2)[:, None]) * hs @ M[:3, :3].T + M[:3, 3] + 0 * e[:, None]
    B.sheet(fn, col, {bone: 1}, th, 3, nv)

# ---------------------------------------------------------------- 몸 조각
def fist(q=1.0):
    """창을 쥘 수 있게 앞뒤로 구멍이 난 주먹"""
    y0 = -K['fa'] - .007; f = lambda x, y, z, r: [x * q, y0 + y * q, .008 + z * q, r * q, r * q]
    B.add('skin', 'eR', [[.004 * q, y0 + .012 * q, .008, .024 * q, .032 * q], [.004 * q, y0 - .028 * q, .01, .026 * q, .036 * q]], .02, None, 3, True)
    for i in range(4): z = -.029 + i * .0205; B.add('skin', 'eR', [f(.02, -.018, z, .0125), f(.021, -.047, z, .0125), f(-.004, -.06, z, .012), f(-.022, -.044, z, .011), f(-.02, -.028, z, .0105)], .005, None, 3, True)
    B.add('skin', 'eR', [f(-.008, -.003, .03, .014), f(-.022, -.024, .044, .0135), f(-.03, -.042, .039, .0115)], .008, None, 3, True)
def arm(r0, r1, r2, r3, m='skin'):
    ua, fa = K['ua'], K['fa']; B.add(m, 'aR', [[-.03, .0, 0, r0, r0 * 1.05], [0, -.03, 0, r0, r0 * 1.05], [0, -ua * .6, 0, r1, r1 * 1.05], [0, -ua, 0, r2, r2 * 1.03], [0, -ua - fa * .35, .002, r2 * 1.04, r2 * 1.06], [0, -ua - fa * .95, .006, r3, r3 * 1.08]], .02, [{'body': .55, 'aR': .45}, {'aR': 1}, {'aR': 1}, {'aR': .5, 'eR': .5}, {'eR': 1}, {'eR': 1}], 4, True)
def leg(r0, r1, r2, r3, m='skin'):
    a, b = K['a'], K['b']; B.add(m, 'lR', [[0, .02, 0, r0, r0 * 1.06], [0, -a * .55, .004, r1, r1 * 1.05], [0, -a, .004, r2, r2 * 1.05], [0, -a - b * .3, -.004, r3, r3 * 1.12], [0, -a - b * .9, .002, r3 * .75, r3 * .78]], .02, [{'lR': 1}, {'lR': 1}, {'lR': .5, 'kR': .5}, {'kR': 1}, {'kR': 1}], 4, True)
def boot(top, r, big=1.0, lace=5):
    b, c = K['b'], K['c']; barrel('boot', 'kR', [[-b - .012, 0, 0, .05 * big, .056 * big], [-b + .05, 0, .002, .05 * big, .054 * big], [(-b + top) / 2, 0, -.002, r * .96, r * 1.0], [top, 0, -.002, r * 1.06, r * 1.1]], k=.008, mirror=True)
    P = curve([[0, -.006, -.05, .046, .044], [0, -.008, 0, .052, .046], [.002, -.012, .055, .058, .043], [.003, -.02, .105, .053, .034], [.002, -.026, .128, .036, .024]], 4) * [big, 1, big, big, big]
    def ft(x, y, z, o=0):
        d = 9.0
        for i in range(len(P) - 1): d = np.minimum(d, seg((x, y, z), P[i] + [0, 0, 0, o, o], P[i + 1] + [0, 0, 0, o, o])[0])
        return d
    lo, hi = [-.09 * big, -c - .01, -.12 * big], [.09 * big, .06, .18 * big]
    B.field('boot', 'tR', lambda x, y, z: np.maximum(ft(x, y, z), -c + .012 - y), lo, hi, k=.014, mirror=True); B.field('sole', 'tR', lambda x, y, z: np.maximum(np.maximum(ft(x, y, z, .009), y + c - .02), -c + .002 - y), lo, hi, k=.003, mirror=True)
    # 끈: 앞에서 엇갈려 묶는다
    y0, y1 = -b + .035, top - .035
    for i in range(lace):
        a, e = y0 + (y1 - y0) * i / lace, y0 + (y1 - y0) * (i + 1) / lace; zf = lambda y: np.interp(y, [-b, top], [.058 * big, r * 1.1]) + .003
        for s in (1, -1): B.add('lace', 'kR', [[s * .033, a, zf(a) * .8, .0055, .0055], [0, (a + e) / 2, zf((a + e) / 2) + (.004 if s > 0 else .001), .0055, .0055], [-s * .033, e, zf(e) * .8, .0055, .0055]], .002, None, 3, True)
def tooth(p, d, L, r, m='bone', bone='body'):
    p, d = np.array(p, float), np.array(d, float); d /= np.linalg.norm(d); B.add(m, bone, [[*p, r, r], [*(p + d * L * .5), r * .82, r * .82], [*(p + d * L), .0035, .0035]], .003, None, 3)
def cord(P, r, m='leather', k=.003, bone='body', w=None): B.add(m, bone, [[*p, r, r] for p in P], k, w, 4)

import people; people.dress(WHO, globals()); log('살붙이기', len(B.PR), len(B.SH))

# ---------------------------------------------------------------- 껍질
P, Q = B.mesh(); o = obj('h', P, Q); apply(o, 'SMOOTH', factor=.5, iterations=3); vn = norms(o.data); vv = verts(o.data)
if ((vv - vv.mean(0)) * vn).sum(1).mean() < 0: raise SystemExit('겉과 속이 뒤집혔다')
low = o.copy(); low.data = o.data.copy(); low.name = 'low'; bpy.context.collection.objects.link(low); low.hide_render = True; log('껍질', len(P)); active(o); STEP > 1 and apply(o, 'SUBSURF', levels=1, render_levels=1)
V = verts(o.data); N = norms(o.data); who, dist, gap, tt = B.owner(V); MT = np.array([q['mat'] for q in B.PR])[who]; log('주인 찾기', len(V))
LC = np.zeros_like(V); TG = np.zeros_like(V); OF = V.copy()
for i, q in enumerate(B.PR):
    m = who == i
    if not m.any(): continue
    X = V[m] * [q['g'], 1, 1]; I = B.inv[q['bone'][:-1] + 'R' if q['g'] < 0 and q['bone'][-1] == 'L' else q['bone']]; LC[m] = X @ I[:3, :3].T + I[:3, 3]
    if 'C' in q: C_ = q['C'][:, :3]; j = np.clip((tt[m] * (len(C_) - 1)).astype(int), 0, len(C_) - 2); d = C_[j + 1] - C_[j]; d = d / np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); w_ = V[m] - C_[j]; OF[m] = w_ - d * (w_ * d).sum(1, keepdims=True); TG[m] = d
def strand(m, f, g=1.1): d = OF[m] / np.maximum(np.linalg.norm(OF[m], axis=1, keepdims=True), 1e-6); return fbm(d * f + (who[m] * 1.7 + tt[m] * g)[:, None], 1, 2)
STR = np.zeros(len(V)); BP = np.zeros(len(V))
for mm, f, h in (('hair', 2.6, .0032), ('fur', 1.8, .0014), ('scarf', 1.6, .003)):
    m = MT == mm
    if m.any(): STR[m] = strand(m, f)
# 다발의 마디에서 결이 계단처럼 끊기지 않게 이웃끼리 고르게 한다
e_ = edges(o.data); hm = np.isin(MT, ['hair', 'fur', 'scarf']); e_ = e_[hm[e_[:, 0]] & hm[e_[:, 1]]]; dg = 1 + np.bincount(e_.ravel(), minlength=len(V))
for _ in range(14 if STEP > 1 else 5):
    for A in (STR, tt): A[:] = (A + np.bincount(e_[:, 0], A[e_[:, 1]], len(V)) + np.bincount(e_[:, 1], A[e_[:, 0]], len(V))) / dg
for mm, h in (('hair', .0036), ('fur', .0014), ('scarf', .003)): BP[MT == mm] = STR[MT == mm] * h
for mm, f, h in (('tunic', 24, .0022), ('mantle', 24, .002), ('sleeve', 22, .003), ('sash', 26, .004), ('hide', 30, .003), ('apron', 24, .0016), ('belt', 44, .0014), ('pants', 22, .003), ('boot', 40, .0016), ('leather', 46, .0014), ('bracer', 40, .0016), ('band', 50, .001)):
    m = MT == mm
    if m.any(): BP[m] = fbm(V[m], f, 2) * h
seam = S(.006, .0, gap)  # 조각이 맞닿은 골
put(o.data, V + N * BP[:, None]); V = verts(o.data); N = norms(o.data); log('결')
col = people.paint(WHO, dict(V=V, N=N, L=LC, M=MT, t=tt, s=STR, who=who, gap=gap, fbm=fbm, PR=B.PR)); col = mix(col, col * np.array([.42, .3, .28]), S(.0045, .0, gap) * np.isin(MT, ['tunic', 'pants', 'mantle', 'sleeve', 'sash', 'hide', 'apron', 'belt', 'flap', 'band', 'leather', 'boot', 'bracer', 'scarf', 'lace', 'bag', 'sole']) * .6); paint(o, col); paint(o, np.repeat((np.isin(MT, ['skin']) & (N[:, 2] > -.1) & (np.array([q['bone'] == 'head' for q in B.PR])[who]))[:, None], 3, 1).astype(float), 'Msk'); log('칠하기')
SHI, SLO = [], []
for i, q in enumerate(B.SH):
    a, f, u, v, sd = slab(q, True); x = obj(f's{i}', a, f); paint(x, q['col'](u, v)); paint(x, np.zeros((len(a), 3)), 'Msk'); SHI.append(x); a, f, *_ = slab(q, False); SLO.append((obj(f'l{i}', a, f), q))
o = join([o, *SHI]); o.data.materials.clear(); o.data.materials.append(mat())
if STEP == 1:
    top = H['top']; at = (0, top * .47, 0); shots(OUT, [('f', (0, 1.0, 4.2), at, .44), ('a', (-2.6, 1.4, 3.2), at, .44), ('b', (2.2, 1.4, -3.5), at, .44), ('h', (-.75, K['hd'] + .35, 1.75), (0, K['hd'] + .2, 0), .42)], 620); log('끝'); sys.exit(0)

# ---------------------------------------------------------------- 가볍게 줄이고 그림으로 굽는다
bpy.data.objects.remove(o) if False else None
low.hide_render = False
for q, ratio, tag in ((low, H.get('tris', 13500), 'hi'),): active(q); apply(q, 'DECIMATE', ratio=ratio / (len(q.data.polygons) * 2)); active(q); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
nb = len(low.data.vertices); W0 = B.weights(verts(low.data), ORDER, edges(low.data)); W0 = people.fix(WHO, verts(low.data), W0, ORDER, K); ws = [W0]
for x, q in SLO: v = verts(x.data); w = np.zeros((len(v), len(ORDER))); [w.__setitem__((slice(None), ORDER.index(b)), g(v) if callable(g) else g) for b, g in q['w'].items()]; ws.append(w)
low = join([low, *[x for x, _ in SLO]]); W = np.vstack(ws); fc = np.array([0, K['hd'] + .2 * hs, .1])
IM = unwrap_bake(o, low, lambda c: np.where((np.linalg.norm(c - fc, axis=1) < .2 * hs), 1.25, 1.0), H.get('TS', 1024)); m = low.data; assert len(W) == len(m.vertices); v, n, li, uv = tris(m)
far = low.copy(); far.data = low.data.copy(); bpy.context.collection.objects.link(far); active(far); apply(far, 'DECIMATE', ratio=.33); fv, fn, fl, fu = tris(far.data); near = np.concatenate([np.linalg.norm(fv[i:i + 400, None] - v[None], axis=2).argmin(1) for i in range(0, len(fv), 400)])
bind['body'] = np.eye(4); inv = [np.linalg.inv(bind[b]).T.ravel().round(6).tolist() for b in ORDER]
np.savez(OUT + '/low.npz', l_V=fv, l_N=fn, l_uv=fu, l_li=fl, l_W=W[near], V=v, N=n, uv=uv, li=li, W=W, col=IM['EMIT'], nrm=IM['NORMAL'], ao=IM['AO'], mask=IM['MASK'], bones=np.array(ORDER), meta=json.dumps(dict(inv=inv, K=K, hs=hs, knot=H['knot'], h=H['h'], line=H.get('line', '#3a1c12')))); log('끝', len(li) // 3, len(fl) // 3)
