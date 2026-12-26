"""공룡을 빚고 굽는다 (Blender 안에서 돈다). 메갈로사르(30)만 sculpt.py 로 따로 빚었다.

    blender -b --factory-startup --python tools/blender/dino.py -- <나올 폴더> <공룡 번호> <1 모양만 찍기 | 2 굽기>

뼈 자리와 몸 수치는 bones/번호.json (bones.mjs 가 게임에서 뽑는다), 종마다 다른 손질은 dinos.py 에 있다.
좌표는 게임과 같다: x 옆, y 위, z 앞. 부위마다 거리 격자를 따로 만들어 붙이고, 점마다 가장 가까운 부위의 색을 칠한다.
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import dinos

A = sys.argv[sys.argv.index('--') + 1:]
OUT, ID, STEP = A[0], int(A[1]), int(A[2])
J = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), f'bones/{ID}.json'), encoding='utf-8'))
sp, HS, LEGS, ORDER = J['sp'], J['head'], J['legs'], J['order']; T = dinos.look(ID)
quad, fly = sp['b'] == 'quad', sp['b'] == 'flyer'; K = HS['K']; bk = sp.get('bulk', 1) ** .8; big = sp.get('big', 0)
lerp = lambda a, b, t: a + (b - a) * t
unit = lambda v: np.array(v, float) / np.linalg.norm(v)

# ---------------------------------------------------------------- 뼈
BM = {k: np.array(m).reshape(4, 4).T for k, m in J['B'].items()}
HB = BM['head']; hn = float(np.linalg.norm(HB[:3, 1])); hs = hn / .9; JA = .36
JB = np.eye(4); JB[:3, 3] = BM['jaw'][:3, 3]; JB[:3, :3] = np.array([[1, 0, 0], [0, math.cos(JA), -math.sin(JA)], [0, math.sin(JA), math.cos(JA)]]) * hn; BM['jaw'] = JB
IH, IJ = np.linalg.inv(HB), np.linalg.inv(JB); jp = (IH @ [*JB[:3, 3], 1])[:3]
def at(b, p): return [*(BM[b] @ [*p[:3], 1])[:3], *p[3:]]
def hd(p): return [*(HB @ [*(np.array(p[:3]) * K), 1])[:3], *[v * K * hs for v in p[3:]]]
def jw(p): return [*(JB @ [*(np.array(p[:3]) * K - jp), 1])[:3], *[v * K * hs for v in p[3:]]]
def hdir(d): return unit(HB[:3, :3] @ np.array(d, float))
def toH(P): return (P @ IH[:3, :3].T + IH[:3, 3]) / K
def toJ(P): return (P @ IJ[:3, :3].T + IJ[:3, 3] + jp) / K
KW = K * hn  # 머리 안의 길이 1 이 게임에서 얼마인가

# ---------------------------------------------------------------- 부위
class Part:
    def __init__(s, name, k, cut=None): s.name, s.k, s.cut, s.C, s.PL, s.D, s.fn = name, k, cut, [], [], [], []; PARTS.append(s)
    def add(s, P, W, k=.05, sub=5):
        """살 한 줄기. P 는 [x, y, z, 옆 두께, 위아래 두께], W 는 점마다의 뼈 비율"""
        P = np.array(P, float); C_ = curve(P, sub) if len(P) > 1 else np.vstack([P, P + [0, 1e-4, 0, 0, 0]]); s.C.append((C_, W if isinstance(W, list) else [W] * len(P), k, len(P), sub if len(P) > 1 else 1)); return s
    def dig(s, P, k=.02): s.D.append((curve(np.array(P, float), 4) if len(P) > 1 else np.vstack([P, np.array(P) + [0, 1e-4, 0, 0, 0]]), k)); return s
    def plate(s, c, D, Wd, w, L, th, bone, **e): D, Wd = unit(D), np.array(Wd, float); Wd = unit(Wd - D * (Wd @ D)); s.PL.append(dict(c=np.array(c, float), D=D, W=Wd, N=np.cross(Wd, D), w=w, L=L, th=th, bone=bone, **e)); return s
    def field(s, fn, lo, hi): s.fn.append((fn, np.array(lo, float), np.array(hi, float))); return s
PARTS = []; CONES = []
def pdist(X, q):
    """잎 모양 판까지의 거리와 그 안의 자리(가로 u, 세로 v)"""
    x, y, z = (X[i] - q['c'][i] for i in range(3)); dt = lambda n: x * n[0] + y * n[1] + z * n[2]; v = dt(q['D']) / q['L']; u = dt(q['W']); t = dt(q['N']); vv = np.clip(v, 0, 1); sh = q.get('sh', 0)
    if q.get('ice'): r = q['w'] * np.minimum(.72 + .5 * vv, (1 - vv) * q['ice']) + .003; t = np.abs(t) * q['w'] / q['th']; return np.maximum(np.maximum(np.abs(u) * .87 + t * .5, t) - r, np.maximum(-.3 - v, v - 1) * q['L']) * .7, u / r, v  # 여섯 모 결정
    if 'bend' in q: t = t - q['bend'] * q['L'] * vv * vv
    wd = q['w'] * np.sqrt(np.clip(1 - vv ** (1 + sh), 0, 1)) * (.86 + .75 * vv - .55 * vv * vv) + .004; e = np.clip(np.abs(u) / wd, 0, 1.2); th = q['th'] * (1 - .62 * vv) * (1 - q.get('lens', .5) * e * e)
    return np.maximum(np.maximum(np.abs(u) - wd, np.maximum(-.3 - v, v - 1) * q['L']) * .75, np.abs(t) - th), u / wd, v
def cone(b, p, d, l, r, k=0): CONES.append([b, *np.round(p, 4).tolist(), *np.round(unit(d), 3).tolist(), round(l, 4), round(r, 4), k])
b1, H_, J_ = {'body': 1}, {'head': 1}, {'jaw': 1}

# ---- 몸통 (toon.js 의 비례를 따른다. 그래야 걷기와 타기가 그대로 맞는다)
nk = HB[:3, 3]
if quad:
    y = .74 if sp.get('low') else .98; u = sp.get('neckUp', 0); w = (1.16 if sp.get('low') else 1) * bk * (.92 if u else 1) / 1.095; h = (.8 if sp.get('low') else 1) * bk / 1.095; ar = .13 if sp.get('arch') else 0
    SPINE = [[0, y - .05, -1.78, .035, .035], [0, y - .11, -1.56, .1, .105], [0, y - .1, -1.27, .19 * w, .2 * h], [0, y - .01 + ar * .4, -.92, .345 * w, .36 * h], [0, y + .06 + ar, -.5, .52 * w, .52 * h], [0, y + .04 + ar, -.04, .605 * w, .58 * h], [0, y + .02 + ar * .5, .36, .57 * w, .555 * h]]; SW = [b1] * 7
    if u: SPINE += [[0, y + .16, .72, .4 * w, .42 * h], [0, lerp(y, nk[1], .5), .98, .27, .28], [0, lerp(y, nk[1], .78), 1.12, .215, .22], [0, nk[1] + .03, nk[2] + .01, .2, .2]]; SW += [b1, b1, {'body': .85, 'head': .15}, {'body': .25, 'head': .75}]
    else: n = .82 if sp.get('small') else .8 if sp.get('armor') else 1; SPINE += [[0, y + .08, .68, .45 * w, .465 * h], [0, y + .15, .92, .36 * w * n, .38 * h * n], [0, y + .17, 1.1, .3 * n, .32 * n]]; SW += [{'body': .92, 'head': .08}, {'body': .5, 'head': .5}, H_]
elif fly:
    y = .95; SPINE = [[0, y + .17, -.94, .03, .03], [0, y + .1, -.74, .085, .08], [0, y + .02, -.46, .19, .19], [0, y, -.1, .27, .28], [0, y + .07, .24, .26, .27], [0, lerp(y, nk[1], .45), .5, .195, .2], [0, lerp(y, nk[1], .8), .7, .165, .165], [0, nk[1], .81, .155, .155]]; SW = [b1] * 6 + [{'body': .75, 'head': .25}, {'body': .2, 'head': .8}]
else:
    y = 1.12 * sp.get('leg', 1); w = bk; SPINE = [[0, y + .2, -1.74, .03, .03], [0, y + .1, -1.46, .085, .09], [0, y + .02, -1.12, .165 * w, .175 * w], [0, y - .03, -.74, .265 * w, .285 * w], [0, y - .05, -.3, .355 * w, .385 * w], [0, y, .08, .37 * w, .405 * w], [0, lerp(y, nk[1], .34), .4, .31 * w, .335 * w], [0, lerp(y, nk[1], .68), .62, .245 * w, .26 * w], [0, nk[1], nk[2] - .01, .215 * w, .22 * w]]; SW = [b1] * 7 + [{'body': .75, 'head': .25}, {'body': .2, 'head': .8}]
SPINE = T.get('spine', lambda s: s)(SPINE); Part('body', .02).add(SPINE, SW)
SPC = curve(SPINE, 6); SPL = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(SPC[:, 1:3], axis=0).T))]); SLEN = SPL[-1]
def spine_at(P):
    """등뼈에서의 자리: 길이 s, 위아래 a(-1 배 ~ 1 등), 그 자리의 두께"""
    E, V = [], []
    for i in range(len(SPC) - 1):
        u, v = SPC[i], SPC[i + 1]; d = v[1:3] - u[1:3]; L2 = float(d @ d); t = np.clip(((P[:, 1] - u[1]) * d[0] + (P[:, 2] - u[2]) * d[1]) / L2, 0, 1); qy, qz = P[:, 1] - u[1] - d[0] * t, P[:, 2] - u[2] - d[1] * t; ry = u[4] + (v[4] - u[4]) * t; L = math.sqrt(L2)
        E.append((np.hypot(qy, qz) / (ry + .1)).astype(np.float32)); V.append(np.stack([SPL[i] + L * t, (qy * d[1] - qz * d[0]) / L / ry, ry]).astype(np.float32))
    E = np.stack(E); W = np.exp(-(E - E.min(0)) / .03); W /= W.sum(0); return tuple(sum(w * v[k] for w, v in zip(W, V)) for k in range(3))
def spot(s):
    i = int(np.clip(np.searchsorted(SPL, s) - 1, 0, len(SPC) - 2)); t = (s - SPL[i]) / (SPL[i + 1] - SPL[i]); d = SPC[i + 1] - SPC[i]; l = math.hypot(d[1], d[2]); D = np.array([0, d[1] / l, d[2] / l]); return SPC[i] + d * t, D, np.array([0, D[2], -D[1]])
def top(s, sink=.05): c, D, U = spot(s); return c[:3] + U * (c[4] - sink), D, U
def side(s, th, k=1): c, D, U = spot(s); d = np.array([math.sin(th), *(U[1:] * math.cos(th))]); return c[:3] + np.array([d[0] * c[3], d[1] * c[4], d[2] * c[4]]) * k, d

# ---- 다리, 발가락, 발톱
leg, toe, nail = Part('leg', .13 if quad else .1), Part('toe', .05), Part('nail', .006); LEG = []
for l in LEGS:
    n, a, b, c = l['n'], l['a'], l['b'], l['c']; front = l['s'] < 0; sx = 1 if n[1] == 'R' else -1; k, f, t = n + 'k', n + 'f', n + 't'
    if quad:
        w = (.95 if front else 1.05) * bk / 1.095 * (.9 if u else 1); e = .8 if sp.get('low') else 1; foot = at(f, [0, -c, 0])[1] + .004
        leg.add([at(n, [0, .16 * e, 0, .2 * w, .27 * w]), at(n, [0, -a * .35, 0, .215 * w, .25 * w]), at(n, [0, -a, 0, .195 * w, .21 * w]), at(k, [0, -b * .5, 0, .185 * w, .19 * w]), at(k, [0, -b, 0, .2 * w, .207 * w]), at(f, [0, -c * .6, .025, .226 * w, .236 * w]), at(f, [0, -c * .98, .04, .235 * w, .25 * w])], [{'body': .5, n: .5}, {n: 1}, {n: .5, k: .5}, {k: 1}, {k: .5, f: .5}, {f: 1}, {f: 1}], .03)
        for i in (-1, 0, 1): q = i * .74; p = at(f, [math.sin(q) * .212 * w, -c + .068, .04 + math.cos(q) * .228 * w]); nail.add([[*p, .072 * w, .070 * w], [p[0] + math.sin(q) * .018, p[1] - .02, p[2] + math.cos(q) * .018, .07 * w, .058 * w]], {f: 1}, .004); toe.add([[*at(f, [math.sin(q) * .15 * w, -c + .075, .04 + math.cos(q) * .16 * w]), .095 * w, .085 * w]], {f: 1}, .03)
        LEG.append((at(n, [0, 0, 0])[0], l['z']))
    else:
        w = bk * T.get('legw', 1.08); cs, sn = math.cos(l['rest']) * c, math.sin(l['rest']) * c; foot = at(t, [0, 0, 0])[1] + .003
        leg.add([at(n, [-sx * .1, .12, -.03, .13 * w, .2 * w]), at(n, [-sx * .02, -a * .35, .03, .17 * w, .225 * w]), at(n, [0, -a * .85, .02, .125 * w, .15 * w]), at(k, [0, -b * .3, -.02, .102 * w, .117 * w]), at(k, [0, -b * .95, 0, .083 * w, .09 * w]), at(f, [0, -cs * .5, sn * .5, .085 * w, .09 * w]), at(f, [0, -cs * .86, sn * .86, .1 * w, .1 * w])], [{'body': .7, n: .3}, {n: 1}, {n: .7, k: .3}, {k: 1}, {k: .5, f: .5}, {f: 1}, {f: .6, t: .4}], .03)
        for i in (-1, 0, 1): toe.add([at(t, [v * w if j != 1 else v for j, v in enumerate(p)]) for p in ([i * .03, .078, -.05, .078, .072], [i * .064, .066, .06, .076, .064], [i * .096, .056, .165 - abs(i) * .02, .062, .054])], [{f: .4, t: .6}, {t: 1}, {t: 1}], .03); cone(t, at(t, [i * .098 * w, .052, (.195 - abs(i) * .02) * w]), [i * .3, -.18, 1], .1 * w, .042 * w)
        if sp.get('claw'): cone(t, at(t, [-sx * .08 * w, .12, .05 * w]), [-sx * .1, .75, .6], .15 * w, .036 * w, -.25)
        LEG.append((at(n, [0, 0, 0])[0], l['z']))
if LEGS: leg.cut = toe.cut = nail.cut = lambda X: foot - X[1]
# ---- 팔, 날개
arm = Part('arm', .06)
if fly:
    MEM = Part('wing', .012); claws = Part('foot', .02)
    for sx, n, t, bl in ((1, 'wR', 'tR', 'bR'), (-1, 'wL', 'tL', 'bL')):
        arm.add([at(n, [sx * p[0], *p[1:]]) for p in ([-.02, -.02, .02, .13, .11], [.25, .02, .1, .088, .083], [.6, .025, .15, .068, .064], [.93, .0, .13, .066, .06])], [{'body': .6, n: .4}, {n: 1}, {n: 1}, {n: .5, t: .5}], .03)
        arm.add([at(t, [sx * p[0], *p[1:]]) for p in ([0, 0, .01, .064, .058], [.5, .015, -.06, .049, .045], [1, .01, -.26, .036, .034], [1.3, 0, -.46, .02, .02])], [{n: .5, t: .5}, {t: 1}, {t: 1}, {t: 1}], .03)
        o0, o1 = BM[n][:3, 3], BM[t][:3, 3]
        G0 = np.array([[.0, .06, -.50], [.25, .12, -.60], [.42, .15, -.50], [.6, .155, -.42], [.8, .15, -.52], [.95, .13, -.62]]) + [0, o0[2], o0[2]]; G1 = np.array([[.0, .02, -.72], [.2, -.0, -.66], [.42, -.04, -.62], [.65, -.12, -.70], [.88, -.21, -.76], [1.08, -.32, -.70], [1.24, -.43, -.62], [1.31, -.47, -.52]]) + [0, o1[2], o1[2]]
        XX = np.concatenate([G0[:, 0] + abs(o0[0]), G1[:, 0] + abs(o1[0])]); Z0, Z1 = np.concatenate([G0[:, 1], G1[:, 1]]), np.concatenate([G0[:, 2], G1[:, 2]])
        def mem(X, sx=sx, y=o0[1]): x = X[0] * sx; a, b_ = np.interp(x, XX, Z0), np.interp(x, XX, Z1); sag = y - .035 * np.sin(np.clip((X[2] - b_) / (a - b_ + 1e-6), 0, 1) * math.pi); return np.maximum(np.maximum(np.maximum(X[2] - a, b_ - X[2]) * .7, np.maximum(XX[0] - x, x - XX[-1])), np.abs(X[1] - sag) - .017)
        MEM.field(mem, [min(sx * XX[0], sx * XX[-1]), o0[1] - .08, Z1.min()], [max(sx * XX[0], sx * XX[-1]), o0[1] + .05, Z0.max()]); MEM.XX, MEM.Z0, MEM.Z1 = XX, Z0, Z1
        for i in (0, 1): cone(t, at(t, [sx * .01, .01, .05 - i * .01]), [sx * (.15 + i * .4), -.1, .9], .13, .028)
        claws.add([at(bl, p) for p in ([0, .08, 0, .10, .115], [0, -.08, .03, .078, .09], [0, -.2, -.01, .05, .056], [0, -.31, 0, .056, .056])], [{'body': .5, bl: .5}, {bl: 1}, {bl: 1}, {bl: 1}], .03)
        for i in (-1, 0, 1): claws.add([at(bl, p) for p in ([0, -.31, 0, .045, .04], [i * .045, -.33, .06, .034, .03])], {bl: 1}, .02); cone(bl, at(bl, [i * .05, -.335, .07]), [i * .35, -.4, .85], .085, .028)
elif not quad:
    w = .95 if big else 1.2 if sp.get('claw') or sp.get('feather') else 1; w *= T.get('armw', 1.05); ao = T.get('armo', 0)  # armo: 손을 바깥으로 벌리는 정도
    for sx, n in ((1, 'aR'), (-1, 'aL')):
        arm.add([at(n, [sx * p[0], *[v * w for v in p[1:]]]) for p in ([-.1, .02, -.05, .085, .1], [ao * .4, -.05, -.02, .074, .082], [.03 + ao, -.13, .03, .06, .064], [.03 + ao, -.17, .11, .054, .054], [.02 + ao, -.18, .17, .05, .044])], [{'body': .8, n: .2}, {'body': .3, n: .7}, {n: 1}, {n: 1}, {n: 1}], .03)
        for i in (-1, 1): arm.add([at(n, p) for p in ([sx * (.02 + ao) + i * .024 * w, -.18 * w, .17 * w, .029 * w, .027 * w], [sx * (.02 + ao) + i * .034 * w, -.2 * w, .215 * w, .023 * w, .022 * w])], {n: 1}, .02); cone(n, at(n, [sx * (.02 + ao) + i * .036 * w, -.205 * w, .225 * w]), [i * .25, -.55, .8], .072 * w, .022 * w)

# ---- 머리: 입선은 뒤로 갈수록 올라가 웃는 입이 된다
zc = T.get('zc', .1); ly, lk, lf = HS['l']; line = lambda z: ly + lk * np.maximum(0, lf - z) ** 2; ramp = lambda z: S(zc - .04, zc + .03, z); PIN = .008
def loc(X, I, off=0): return [(I[i, 0] * X[0] + I[i, 1] * X[1] + I[i, 2] * X[2] + I[i, 3] + (off[i] if np.ndim(off) else 0)) / K for i in range(3)]
def up(X): h = loc(X, IH); return np.clip((lerp(-.6, line(h[2]), ramp(h[2])) - h[1]) * KW, -.12, .12)
def low_(X): h = loc(X, IJ, jp); return np.clip((h[1] - lerp(.6, line(h[2]) - .012, ramp(h[2]))) * KW, -.12, .12)
hS, hJ = [list(p) for p in HS['s']], [list(p) for p in HS['j']]; hS, hJ = T.get('head', lambda a, b: (a, b))(hS, hJ)
head = Part('head', .07 * KW, up); head.add([hd(p) for p in hS], [{'body': .15, 'head': .85}] + [H_] * (len(hS) - 1), .05)
jaw = Part('jaw', .02, low_); jaw.add([jw(p) for p in hJ], [{'head': .6, 'jaw': .4}, {'head': .1, 'jaw': .9}] + [J_] * (len(hJ) - 2), .035)
ex, ey, ez, er = HS['e']; er *= T.get('eye', 1.06); ey += T.get('eyey', 0); ez += T.get('eyez', 0); ex += T.get('eyex', 0); HN = sp.get('horns', 0)
for sx in (1, -1):
    head.add([hd(p) for p in ([sx * ex * .5, ey + er * .9, ez - er * .9, er * .65, er * .58], [sx * ex * .92, ey + er * 1.04, ez - er * .3, er * .5, er * .34], [sx * (ex + er * .34), ey + er * .9, ez + er * .1, er * .27, er * .2])], H_, .07 * KW)
    head.add([hd(p) for p in ([sx * (ex + er * .30), ey - er * 1.05, ez + er * .55, er * .40, er * .30], [sx * (ex + er * .62), ey - er * .95, ez - er * .15, er * .36, er * .34])], H_, .09 * KW)  # 볼
    if HN == 3: head.add([hd(p) for p in ([sx * .16, .24, .02, .11, .1], [sx * .165, .33, .07, .1, .1])], H_, .08)
    if HS.get('teeth'): head.add([hd(p) for p in ([sx * .06, HS['n'][1] - .05, HS['n'][2] - .1, .07, .05], [sx * .072, HS['n'][1] - .012, HS['n'][2] - .02, .05, .036])], H_, .06)
if sp.get('brow'):
    for sx in (1, -1):
        head.add([hd([sx * a, ey + er * b, ez + er * c, r1, r2]) for a, b, c, r1, r2 in ((ex * .62, .92, 1.25, .030, .026), (ex * .98, 1.12, .62, .046, .040), (ex + er * .40, 1.10, -.12, .042, .036), (ex + er * .30, .92, -.95, .034, .030))], H_, .05 * KW)
if HN in (1, 3): head.add([hd(p) for p in ([0, .13, .4, .1, .09], [0, .18, .45, .075, .07])], H_, .07)
# 입안: 입술만 남기고 안쪽을 판다
hw = lambda A_, z: float(np.interp(z, [p[2] for p in A_], [p[3] for p in A_])); zt = min(lf, hS[-1][2]) - (.19 if fly else .05); zz = np.linspace(zc + .05, zt, 5); IN = T.get('inner', .74)
head.dig([hd([0, float(line(z)) + .0, z, max(.02, hw(hS, z) * IN - .012), .05 * (1 - .35 * i / 4)]) for i, z in enumerate(zz)], .02); jaw.dig([jw([0, float(line(z)) - .012, z, max(.02, hw(hJ, min(z, hJ[-1][2])) * IN * .97 - .012), .052 * (1 - .35 * i / 4)]) for i, z in enumerate(zz * (1, 1, 1, 1, .97))], .02)
if HS.get('beak'): BD = jaw.D
TG = [jw([0, float(line(z)) - .052 + .02 * math.sin(i * .9), z, max(.015, hw(hJ, z) * .55), .026]) for i, z in enumerate(np.linspace(zc + .06, zt - (.10 if fly else .035), 4))]; Part('tongue', .008).add(TG, J_)
EYE = np.array(hd([ex, ey, ez])); ER = er * KW

# ---- 머리 장식
if HS.get('beak'):
    w = T.get('beakw', 1); Part('beak', .012).add([hd(p) for p in ([0, .0, .50, .145 * w, .125], [0, -.02, .565, .135 * w, .125], [0, -.075, .63, .10 * w, .105], [0, -.13, .668, .066 * w, .07], [0, -.178, .68, .036, .034])], H_, .02)
    Part('beak2', .012, low_).add([jw(p) for p in ([0, -.165, .43, .14 * w, .10], [0, -.165, .50, .115 * w, .088], [0, -.16, .555, .07 * w, .06])], J_, .02); PARTS[-1].D = BD
hcol = Part('horn', .004); HORN = []
def horn(P, W, conv=hd): HORN.append(len(hcol.C)); hcol.add([conv(p) for p in P], W, .003)
if HN == 3:
    for sx in (1, -1): horn([[sx * .165, .32, .05, .104, .104], [sx * .19, .44, .11, .095, .095], [sx * .215, .54, .19, .078, .078], [sx * .23, .625, .3, .056, .056], [sx * .232, .68, .41, .032, .032], [sx * .23, .70, .47, .012, .012]], H_)
    horn([[0, .15, .42, .084, .084], [0, .25, .45, .068, .068], [0, .315, .49, .043, .043], [0, .35, .53, .012, .012]], H_)
if HN == 1: horn([[0, .14, .41, .1, .1], [0, .29, .46, .085, .085], [0, .42, .5, .062, .062], [0, .52, .52, .036, .036], [0, .575, .525, .012, .012]], H_)
if HN == 2:
    for sx in (1, -1): horn([[sx * .13, .34, -.02, .064, .064], [sx * .19, .45, -.04, .053, .053], [sx * .235, .55, -.05, .038, .038], [sx * .243, .645, -.02, .012, .012]], H_)
if sp.get('head') == 'dome':
    Part('dome', .02).add([hd(p) for p in ([0, .22, -.06, .195, .175], [0, .315, .02, .195, .185], [0, .28, .11, .155, .125])], H_, .03); knob = Part('knob', .006)
fs = lerp(.58, 1, min(1, max(0, (sp['frill'] - .5) / .5))) if sp.get('frill') else 0; fy, fw, fh = lerp(.26, .4, fs), .6 * fs, .5 * fs; fz = lambda y: -.09 - (y - .1) * .34
def rim(q, k=1): y = fy + math.cos(q) * fh * k; return [math.sin(q) * fw * k, y, fz(y) + abs(math.sin(q)) * .05 * k]
plate = Part('plate', .02)
if fs:
    Part('frill', .06).add([hd([0, fy + fh * t, fz(fy + fh * t), fw * math.sqrt(max(.02, 1 - t * t)) * .97, r]) for t, r in zip((-.84, -.56, -.24, .08, .4, .68, .9), (.12, .085, .065, .06, .058, .056, .05))], H_, .02); PARTS[-1].add([hd([*rim(lerp(-2.45, 2.45, i / 16), .97), .070, .070]) for i in range(17)], H_, .10, 2)
    n = 9 if sp.get('frillSpike') else 11 if fs < .8 else 13
    for i in range(n):
        q = lerp(-2.15, 2.15, i / (n - 1)); p = rim(q); d = unit([math.sin(q) * fh, math.cos(q) * fw, -.12])
        if sp.get('frillSpike') and abs(q) < 1.7: horn([[p[0] + d[0] * (t - .06), p[1] + d[1] * (t - .06), p[2] + d[2] * t, r, r] for t, r in ((.035, .054), ((.3 - abs(q) * .06) * .5, .05), (.3 - abs(q) * .06, .012))], H_)
        else: plate.plate(hd([p[0] - d[0] * .02, p[1] - d[1] * .02, p[2]]), hdir(d), hdir([math.cos(q), -math.sin(q), 0]), .102 * fs * KW, .235 * fs * KW, .056 * KW, 'head')
if sp.get('crest') == 'tube': Part('crest', .03).add([hd(p) for p in ([0, .22, .17, .064, .075], [0, .36, .06, .074, .092], [0, .47, -.12, .073, .094], [0, .55, -.34, .062, .08], [0, .585, -.5, .045, .056], [0, .585, -.55, .02, .025])], H_, .02)
if sp.get('crest') == 'long': Part('crest', .03).add([hd(p) for p in ([0, .2, .1, .056, .078], [0, .33, -.06, .062, .092], [0, .43, -.28, .05, .075], [0, .49, -.48, .03, .04], [0, .5, -.55, .012, .012])], H_, .02)
if T.get('fan'):  # 도끼날처럼 넓고 둥근 볏과 뒤로 뻗은 가지 (람베오사우루스의 특징)
    plate.plate(hd([0, .20, .06]), hdir([0, 1, -.22]), hdir([0, .22, 1]), .235 * KW, .56 * KW, .060 * KW, 'head', sh=2.2); plate.plate(hd([0, .27, -.10]), hdir([0, .62, -1]), hdir([0, 1, .62]), .105 * KW, .46 * KW, .055 * KW, 'head', sh=.8)
elif not T.get('antler') and (sp.get('crest') == 'fan' or fly and sp.get('crest') != 'long'): plate.plate(hd([0, .22, .0]), hdir([0, 1, -.45]), hdir([0, .4, .9]), .17 * KW, .46 * KW, .05 * KW, 'head')
if sp.get('plates') == 'crest': plate.plate(hd([0, .33, -.02]), hdir([0, 1, -.35]), hdir([0, .35, 1]), .13 * KW, .29 * KW, .05 * KW, 'head')
if T.get('nasal'):  # 콧등의 결: ridge 는 두 줄로 뻗은 능선, bump 는 울퉁불퉁한 혹
    z0_, z1_ = ez + er * 1.1, HS['n'][2] - .05; tp = lambda z_: float(np.interp(z_, [p[2] for p in hS], [p[1] + p[4] for p in hS]))
    for sx in (1, -1):
        if T['nasal'] == 'ridge': head.add([hd([sx * lerp(ex * .78, .075, t), tp(lerp(z0_, z1_, t)) - .012 - .020 * (1 - t), lerp(z0_, z1_, t), .030, .038 * (1 - .40 * t)]) for t in (0, .3, .65, 1)], H_, .035 * KW)
        else: [head.add([hd([sx * lerp(.095, .06, t), tp(lerp(z0_, z1_, t)) - .004 - .012 * (1 - t), lerp(z0_, z1_, t), .050 - .014 * t, .046 - .012 * t])], H_, .022 * KW) for t in (.02, .34, .64, .92)]
if T.get('browp'):  # 눈앞에 선 뾰족한 볏 (알로사우루스의 특징)
    a, L = T['browp']
    for sx in (1, -1): plate.plate(hd([sx * ex * .84, ey + er * .95, ez + er * .55]), hdir([sx * .30, 1, -.42]), hdir([0, .42, 1]), a * KW, L * KW, .058 * KW, 'head')
if T.get('crest2'):  # 이마에 나란히 선 둥근 볏 두 장 (딜로포사우루스의 특징): (폭, 높이)
    a, L = T['crest2']
    for sx in (1, -1): plate.plate(hd([sx * .085, .215, .24]), hdir([sx * .20, 1, -.42]), hdir([sx * .06, .42, 1]), a * KW, L * KW, .050 * KW, 'head', sh=1.4)
if T.get('arch'): head.add([hd(p) for p in ([0, .26, .30, .070, .05], [0, .335, .20, .085, .075], [0, .33, .08, .10, .08])], H_, .10 * KW)  # 콧등이 둥글게 솟은 이마 (브라키오사우루스의 특징)
if T.get('antler'):  # 두 갈래로 길게 갈라진 볏 (닉토사우루스의 특징)
    Part('crest', .03).add([hd(p) for p in ([0, .20, .10, .058, .085], [0, .34, -.02, .054, .080], [0, .47, -.12, .044, .060], [0, .60, -.20, .036, .046])], H_, .02)
    PARTS[-1].add([hd(p) for p in ([0, .55, -.17, .036, .046], [0, .76, -.19, .032, .038], [0, .98, -.12, .025, .029], [0, 1.16, .0, .010, .010])], H_, .03); PARTS[-1].add([hd(p) for p in ([0, .53, -.16, .036, .046], [0, .64, -.38, .032, .038], [0, .70, -.64, .025, .029], [0, .72, -.88, .010, .010])], H_, .03)
if T.get('corner'):  # 머리 뒤 모서리의 뿔 (안킬로사우루스의 특징)
    for sx in (1, -1):
        horn([[sx * .20, .27, -.02, .075, .075], [sx * .30, .33, -.08, .060, .060], [sx * .385, .37, -.15, .036, .036], [sx * .44, .39, -.20, .012, .012]], H_); horn([[sx * .24, -.02, -.03, .065, .065], [sx * .33, -.05, -.06, .048, .048], [sx * .405, -.075, -.10, .012, .012]], H_)
# ---- 등 장식
if sp.get('sail'):  # 등의 돛: 등뼈를 따라 서는 얇은 막과 그 안의 뼈대
    SA, SB, SH = .55, SLEN - .40, T.get('sail', .6); RAY = (SB - SA) / 11
    def sail_h(s_): return SH * np.sin(np.clip((s_ - SA) / (SB - SA), 0, 1) ** 1.15 * math.pi) ** .85
    def sail_uv(P_):
        """돛 안의 자리: 등에서의 높이, 그 자리의 돛 높이, 가장 가까운 뼈대까지의 정도(1 = 뼈대 위)"""
        tp_ = lambda z_: np.interp(z_, SPC[:, 2], SPC[:, 1] + SPC[:, 4]); q_ = P_[:, 1] - tp_(P_[:, 2])
        for _ in range(4): z_ = P_[:, 2] + .30 * np.maximum(q_, 0); q_ = P_[:, 1] - tp_(z_)
        w_ = np.interp(z_, SPC[:, 2], SPL); ray_ = np.cos((w_ - SA) / RAY * 2 * math.pi) * .5 + .5; return q_, sail_h(w_), ray_, w_
    def sail_f(X):
        Y_, Z_ = np.meshgrid(X[1].ravel(), X[2].ravel(), indexing='ij'); q_, H1, ray_, w_ = (v_.reshape(Y_.shape) for v_ in sail_uv(np.stack([Y_.ravel() * 0, Y_.ravel(), Z_.ravel()], 1))); v_ = np.clip(q_ / (H1 + .02), 0, 1); d_ = np.maximum(q_ - H1 * (.90 + .10 * ray_ ** 2), -.13 - q_); d_ = np.where((w_ < SA) | (w_ > SB), np.maximum(d_, .02), d_)
        return np.maximum(d_ * .7, np.abs(X[0]) - (.021 + .019 * ray_ ** 5) * (1 - .35 * v_) - .05 * np.clip(.12 - q_, 0, .2))
    c0, c1_ = spot(SA)[0], spot(SB)[0]; Part('sail', .05).field(sail_f, [-.08, min(c0[1], c1_[1]) - .05, c0[2] - .7], [.08, max(c0[1], c1_[1]) + SH + .45, c1_[2] + .1])
def ice(c, D, W, w, L, bone, k=2.2, th=.8): plate.plate(c, D, W, w, L, w * th, bone, ice=k)
if sp.get('plates') == 'ice':  # 등에 두 줄로 돋은 고드름 결정과 곁가지
    for i in range(9):
        c, D, U = top(lerp(.40, SLEN - .30, i / 8), .07); k = math.sin(lerp(.36, 2.65, i / 8)); x = .085 if i % 2 else -.085; ice([x, c[1], c[2]], [x * 2.6, U[1], U[2] - .16], D, .105 * k + .030, .62 * k + .08, 'body')
        for q, r in ((.42, .56), (-.34, .44)): ice(np.array([x * 1.9, c[1] - .02, c[2]]) + D * q * .22 * k, [x * 6, U[1], U[2] + q * .9 - .1], D, (.105 * k + .030) * r, (.62 * k + .08) * r, 'body')
    for x in (-1, 1): p, d = side(SLEN - .74, x * 1.35, .88); ice(p, [x, .25, -.62], [0, .5, 1], .080, .46, 'body', 1.5)
if sp.get('plates') == 'leaf':
    for i in range(9): c, D, U = top(lerp(.36, SLEN - .28, i / 8), .06); k = math.sin(lerp(.28, 2.75, i / 8)); x = .075 if i % 2 else -.075; plate.plate([x, c[1], c[2]], [x * 1.9, U[1], U[2] - .12], D, .21 * k + .04, .56 * k + .06, .046, 'body', sh=.6)
if sp.get('plates') == 'crest':
    for i in range(9): c, D, U = top(lerp(.34, SLEN - .1, i / 8)); k = math.sin(lerp(.36, 2.2, i / 8)); plate.plate(c, [0, U[1], U[2] - .45], D, .165 * k + .015, .36 * k + .07, .05, 'body')
if sp.get('spikes') or big and not sp.get('sail') and not sp.get('plates') or T.get('ridge'):
    n = T.get('ridge', 9)
    for i in range(n): c, D, U = top(lerp(.3, SLEN - T.get('rend', .16), i / (n - 1)), .035); k = .55 + .45 * math.sin(lerp(.2, 2.7, i / (n - 1))); k *= T.get('rk', 1); plate.plate(c, [0, U[1], U[2] - .3], D, .1 * k * T.get('rw', 1), .21 * k, .036, 'body')
if sp.get('tailSpike'):
    for x in (-1, 1):
        for s_ in (.17, .43): p, _ = side(s_, x * .9, .6); d = unit([x * .85, .5, -.35]); horn([[*(p + d * t), r, r] for t, r in ((0, .055), (.13, .047), (.25, .03), (.34, .010))], b1, list)
def thorn(p, d, L, r, up=.25): p, d = np.array(p, float), unit(d); horn([[*(p + d * L * t + np.array([0, up * L * t * t, 0])), r * k_, r * k_] for t, k_ in ((-.12, 1), (.25, .80), (.55, .54), (.82, .27), (1, .09))], b1, list)
if sp.get('plates') == 'spike':  # 앞은 잎판, 뒤로 갈수록 긴 가시
    for i in range(4):
        for x in (-1, 1): p, d = side(lerp(SLEN - .34, SLEN - 1.12, i / 3), x * .20, .94); plate.plate(p, [d[0] * 1.5, d[1], d[2] - .15], [0, .15, 1], .115 + .012 * i, .25 + .055 * i, .046, 'body', sh=.6)
    for i in range(4):
        for x in (-1, 1): p, d = side(lerp(SLEN - 1.42, .74, i / 3), x * .30, .95); thorn(p, [d[0] * 1.35, d[1], -.38], .50 - .035 * i, .078 - .006 * i, .10)
    for x in (-1, 1): p, d = side(SLEN - .72, x * 1.45, .90); thorn(p, [x, .10, -.75], .46, .080, .30)
if T.get('flank'):  # 옆구리에 줄지어 선 가시: (개수, 길이, 굵기)
    n, L, r = T['flank']
    for i in range(n):
        k = math.sin(lerp(.55, 2.6, i / (n - 1)))
        for x in (-1, 1): p, d = side(lerp(SLEN - .52, .52, i / (n - 1)), x * 1.38, .93); thorn(p, [x, .16, -.42], L * (.55 + .45 * k), r * (.65 + .35 * k), .12)
if sp.get('club'):  # 꼬리 끝의 돌 곤봉
    c = spot(.10)[0]; Part('club', .022)
    for q in ([0, .02, -.17, .150, .125], [-.185, .01, -.05, .165, .150], [.185, .01, -.05, .165, .150], [0, .03, .06, .125, .115]): PARTS[-1].add([[q[0], c[1] + q[1], c[2] + q[2], q[3], q[4]]], b1, .045)
if T.get('iceclub'):  # 곤봉에 엉긴 얼음 결정
    for d, L, w in (([0, 1, .15], .30, .085), ([1, .35, -.1], .30, .085), ([-1, .35, -.1], .30, .085), ([.55, .6, -1], .28, .075), ([-.55, .6, -1], .28, .075), ([.7, .8, .5], .22, .06), ([-.7, .8, .5], .22, .06)): c = spot(.10)[0]; d = unit(d); ice([d[0] * .20, c[1] + d[1] * .08, c[2] - .05 + d[2] * .10], d, [d[2] + .3, 0, -d[0] + .1], w, L, 'body')
FE = Part('feather', .010)
if sp.get('feather'):
    for i, (d, L) in enumerate((([0, .8, -.6], .44), ([0, .5, -.87], .42), ([0, .97, -.2], .33))): FE.plate(hd([0, .30 - i * .01, (-.02, -.10, .05)[i]]), hdir(d), hdir([0, -d[2], d[1]]), .10 * KW, L * KW, .036, 'head', i=i)
    for sx, n in ((1, 'aR'), (-1, 'aL')):
        for i, L in enumerate((.50, .44, .34)): FE.plate(at(n, [sx * (.05 + i * .012), -.05 - i * .065, -.03 + i * .07]), BM[n][:3, :3] @ np.array([sx * (.95 - i * .08), -.16 - i * .2, -.72]), BM[n][:3, :3] @ np.array([0, .85, -.4]), .092, L, .034, n, i=i)
    for i, a_ in enumerate((-.55, 0, .55)): c = spot(.18)[0]; FE.plate([0, c[1], c[2]], [math.sin(a_), .14, -math.cos(a_)], [math.cos(a_), 0, math.sin(a_)], .10, .52, .032, 'body', i=i)
T.get('extra', lambda g: None)(globals())
PARTS[:] = [p for p in PARTS if p.C or p.PL or p.fn]; NM = [p.name for p in PARTS]

# ---------------------------------------------------------------- 격자에 담기
h_ = T.get('H', .0165); lo, hi = np.full(3, 9.0), np.full(3, -9.0)
for p in PARTS:
    L_ = [np.vstack([(c[:, :3] - c[:, 3:].max(1)[:, None]).min(0), (c[:, :3] + c[:, 3:].max(1)[:, None]).max(0)]) for c, *_ in p.C] + [np.vstack([np.minimum(q['c'], q['c'] + q['D'] * q['L']) - q['w'] - .02, np.maximum(q['c'], q['c'] + q['D'] * q['L']) + q['w'] + .02]) for q in p.PL] + [np.vstack([a, b]) for _, a, b in p.fn]
    p.lo, p.hi = np.min(L_, (0, 1)), np.max(L_, (0, 1)); lo, hi = np.minimum(lo, p.lo), np.maximum(hi, p.hi)
pad_ = .30 if T.get('wool', {}).get('locks') or T.get('wool', {}).get('hl') else .06; LO, HI = lo - pad_, hi + pad_; N = np.ceil((HI - LO) / h_).astype(int); AX = [(LO[i] + h_ * np.arange(N[i])).astype(np.float32) for i in range(3)]; F = np.full(N, 1.0, np.float32)
def box(a, b, m): o = [slice(max(0, int((a[i] - m - LO[i]) / h_)), min(N[i], int((b[i] + m - LO[i]) / h_) + 2)) for i in range(3)]; return tuple(o), np.meshgrid(*[AX[i][o[i]] for i in range(3)], indexing='ij', sparse=True)
def sweep(G, bs, C_, k, m):
    """줄기 하나를 부위 격자에 부드럽게 붙인다"""
    r = C_[:, 3:].max(1)[:, None]; sl, _ = box((C_[:, :3] - r).min(0), (C_[:, :3] + r).max(0), m); D = np.full([t.stop - t.start for t in sl], 9.0, np.float32)
    for a, b in zip(C_[:-1], C_[1:]):
        q = max(a[3], a[4], b[3], b[4]); s2, X = box(np.minimum(a[:3], b[:3]) - q, np.maximum(a[:3], b[:3]) + q, m); d = seg(X, a, b)[0].astype(np.float32); I = [(max(u_.start, v_.start), min(u_.stop, v_.stop)) for u_, v_ in zip(s2, sl)]; w_ = tuple(slice(i - v_.start, j - v_.start) for (i, j), v_ in zip(I, sl)); D[w_] = np.minimum(D[w_], d[tuple(slice(i - u_.start, j - u_.start) for (i, j), u_ in zip(I, s2))])
    I = [(max(u_.start, v_.start), min(u_.stop, v_.stop)) for u_, v_ in zip(sl, bs)]; return tuple(slice(i - v_.start, j - v_.start) for (i, j), v_ in zip(I, bs)), D[tuple(slice(i - u_.start, j - u_.start) for (i, j), u_ in zip(I, sl))]
for p in PARTS:
    m = .1 if p.k > .03 else .06; bs, X = box(p.lo, p.hi, m); G = np.full([t.stop - t.start for t in bs], 9.0, np.float32)
    for C_, _, k, *_ in p.C: w_, D = sweep(G, bs, C_, k, m); G[w_] = smin(G[w_], D, k)
    for q in p.PL: r = q['w'] * 1.1 + .02; e = q['c'] + q['D'] * q['L']; s2, X2 = box(np.minimum(q['c'], e) - r, np.maximum(q['c'], e) + r, .03); d = pdist(X2, q)[0].astype(np.float32); I = [(max(u_.start, v_.start), min(u_.stop, v_.stop)) for u_, v_ in zip(s2, bs)]; w_ = tuple(slice(i - v_.start, j - v_.start) for (i, j), v_ in zip(I, bs)); G[w_] = np.minimum(G[w_], d[tuple(slice(i - u_.start, j - u_.start) for (i, j), u_ in zip(I, s2))])
    for fn, *_ in p.fn: G = np.minimum(G, np.broadcast_to(fn(X), G.shape).astype(np.float32))
    if p.cut: G = np.maximum(G, np.broadcast_to(p.cut(X), G.shape)).astype(np.float32)
    for C_, k in p.D: w_, D = sweep(G, bs, C_, k, m); G[w_] = -smin(-G[w_], D, k)
    p.G, p.bs = G, bs; F[bs] = smin(F[bs], G, p.k)
def carve(C_, k): r = C_[:, 3:].max(1)[:, None]; sl, X = box((C_[:, :3] - r).min(0), (C_[:, :3] + r).max(0), k + .05); d = np.min([seg(X, a, b)[0] for a, b in zip(C_[:-1], C_[1:])], 0); F[sl] = -smin(-F[sl], d.astype(np.float32), k)
def val(p, X):
    """부위 격자에서 점마다의 거리"""
    G = p.G; q = (X - LO) / h_ - [b.start for b in p.bs]; ok = ((q >= 0) & (q < np.array(G.shape) - 1.001)).all(1); o = np.full(len(X), 9.0); q = q[ok]; i = q.astype(int); f = q - i; r = 0
    for a in range(8): e = [(a >> j) & 1 for j in range(3)]; r = r + G[i[:, 0] + e[0], i[:, 1] + e[1], i[:, 2] + e[2]] * np.prod([f[:, j] if e[j] else 1 - f[:, j] for j in range(3)], 0)
    o[ok] = r; return o
def exitp(p, a, b, n=160): t = np.linspace(0, 1, n)[:, None]; X = np.array(a)[:3] * (1 - t) + np.array(b)[:3] * t; i = np.flatnonzero(val(p, X) > 0); return X[max(0, i[0] - 1) if len(i) else -1]
part = dict(zip(NM, PARTS)); NO = []
for sx in (1, -1):
    e = EYE * [sx, 1, 1]; carve(np.array([[*e, ER * .985, ER * .985], [*(e + [0, 1e-4, 0]), ER * .985, ER * .985]]), .02); sl, X = box(e - ER, e + ER, .1); q = [(X[0] - e[0]) * sx, X[1] - e[1], X[2] - e[2]]; d = np.sqrt(q[0] ** 2 + q[1] ** 2 + q[2] ** 2); F[sl] = smin(F[sl], np.maximum(np.abs(d - ER * 1.04) - .013, ER * T.get('lid', .74) + (q[1] * .97 + q[2] * .05 - q[0] * .1)).astype(np.float32), .03)  # 눈구멍과 아래 눈두덩
    n = HS['n']; p = exitp(part['head'], hd([sx * n[0], n[1], .25]), hd([sx * n[0] * 1.5, n[1] + .02, 1.1])); NO.append(p); r = .017 * KW * T.get('nose', 1); carve(np.array([[*(p + [0, .3 * r, 0]), r, r * 1.35], [*(p - [0, .5 * r, 0]), r, r * 1.2]]), .012)
if sp.get('head') == 'dome':
    for i in range(11): q = lerp(-2.45, 2.45, i / 10) + math.pi; p = exitp(part['head'], hd([0, .19, -.04]), hd([math.sin(q) * .55, .17, -.04 + math.cos(q) * .55])); rr = .040 * KW * (1 - .22 * abs(math.cos(i * 1.57))); knob.add([[*p, rr, rr]], H_); sl, X = box(p - rr, p + rr, .04); d = np.sqrt(sum((X[k] - p[k]) ** 2 for k in range(3))) - rr; F[sl] = smin(F[sl], d.astype(np.float32), .006)
    knob.G, knob.bs = np.full([2, 2, 2], 9.0, np.float32), tuple(slice(0, 2) for _ in range(3)); PARTS.append(knob) if knob not in PARTS else 0; NM = [p.name for p in PARTS]
# 이빨: 입술 자리를 찾아 심는다
if HS.get('teeth'):
    TS_ = T.get('tooth', 1)
    for sx in (1, -1):
        for i, q in enumerate(T.get('teeth', (.2, .56, .95, 1.36))):
            a = np.array([0, line(.4) + .02, .22]); zf = lambda t: hd([math.sin(sx * q) * t * .5, float(line(.22 + math.cos(q) * t * .85)) + .014, .22 + math.cos(q) * t * .85]); ts = np.linspace(.05, 1, 200); X = np.array([zf(t)[:3] for t in ts]); o = np.flatnonzero(val(part['head'], X) < 0); p = X[max(0, (o[-1] if len(o) else 199) - 6)]; cone('head', p + [0, .010, 0], [sx * .05, -1, .06], (.066 if i == 1 else .05) * K * TS_, .0245 * K * TS_ ** .7)
            if i in T.get('teethlow', (1, 2)): zf = lambda t: jw([math.sin(sx * (q - .18)) * t * .5, float(line(.22 + math.cos(q - .18) * t * .85)) - .03, .22 + math.cos(q - .18) * t * .85]); X = np.array([zf(t)[:3] for t in ts]); o = np.flatnonzero(val(part['jaw'], X) < 0); p = X[max(0, (o[-1] if len(o) else 199) - 7)]; cone('jaw', p - JB[:3, 1] * .008, JB[:3, 1] / hn, .040 * K * TS_, .020 * K * TS_ ** .7)
# 갑옷: 몸 겉면을 찾아 뼈판과 조약돌을 붙인다. armor = dict(rows 큰 판의 줄, big (너비, 높이, 길이), fill 사이를 메우는 돌의 크기 범위, a·b 볼록한 모양, th 옆으로 내려오는 정도)
SCU = []
def scd(X, q):
    e = [X[i] - q['c'][i] for i in range(3)]; dt = lambda n: e[0] * n[0] + e[1] * n[1] + e[2] * n[2]; u, v_, h = dt(q['B']) / q['rx'], dt(q['T']) / q['rz'], dt(q['N']); ro = np.sqrt(u * u + v_ * v_); H1 = q['ry'] * np.clip(1 - np.clip(ro, 0, 1) ** q['a'], 0, 1) ** q['b']; m_ = min(q['rx'], q['rz'])
    return np.where(ro < 1, np.maximum((h - H1) * .75, -.05 - h), np.hypot(np.maximum(h, 0), (ro - 1) * m_)), ro, h / q['ry']
WL = T.get('wool')
if T.get('armor') or WL:
    from types import SimpleNamespace as NS
    FP = NS(G=np.full(F.shape, 9.0, np.float32), bs=tuple(slice(0, n) for n in F.shape))
    for p in PARTS:
        if p.name in ('body', 'leg') + (('head',) if WL else ()): FP.G[p.bs] = smin(FP.G[p.bs], p.G, .06)
    rg = np.random.default_rng(ID + 5)
    def surf(s_, th):
        c, D, U = spot(s_); d = unit([math.sin(th), *(U[1:] * math.cos(th))]); t_ = np.linspace(.3, 1.7, 90)[:, None] * max(c[3], c[4]); X = c[:3] + d * t_; o = val(FP, X); i = np.flatnonzero(o > 0); p = X[i[0] if len(i) else -1]
        g = np.array([val(FP, np.array([p + np.eye(3)[k] * .035]))[0] - val(FP, np.array([p - np.eye(3)[k] * .035]))[0] for k in range(3)]); return p, unit(g), D
# 털 뭉치: wool = dict(row·wid 겉에 새기는 결의 길이와 폭, amp 깊이, tip·root 끝과 뿌리 색, locks 몸에 돋는 뭉치, hl 머리에 돋는 뭉치)
if WL and (WL.get('locks') or WL.get('hl')):
    wool = Part('wool', .022)
    def lock(p, N_, d, L, w, lift, bend, bone='body'): d = unit(d); d = unit(d - N_ * (d @ N_)); d = unit(d + N_ * lift); wool.plate(p - N_ * w * .30 - d * L * .06, d, np.cross(d, N_), w, L, w * .50, bone, sh=.25, bend=bend, lens=.80)
    for s0, s1, rows, t0, t1, n, L, w, lift, droop in WL.get('locks', ()):  # 자리(음수면 앞에서부터), 줄 수, 등에서 내려오는 각도 범위, 한 줄의 수, 길이, 폭, 들림, 처짐
        for r_ in range(rows):
            sr_ = lerp(*[q + SLEN if q < 0 else q for q in (s0, s1)], r_ / max(1, rows - 1))
            for i in range(n):
                th = lerp(t0, t1, (i + (.5 if r_ % 2 else 0)) / max(1, n - (0 if t1 - t0 > 6 else .5))) + rg.uniform(-.06, .06); e = rg.uniform(.85, 1.15); p, N_, D = surf(sr_ + rg.uniform(-.02, .02), th); lock(p, N_, -D + np.array([N_[0] * .15, -droop, 0]) + np.array([rg.uniform(-.15, .15), 0, 0]), L * e, w * rg.uniform(.9, 1.1), lift, .10)
    for p, N0, d, L, w, lift, bend in WL.get('hl', ()):
        for sx in ((1, -1) if p[0] else (1,)): q = np.array([sx, 1, 1]); n0 = hdir(np.array(N0) * q); X_ = np.array(hd(np.array(p) * q)) + n0 * np.linspace(-.25, .35, 121)[:, None] * KW; i_ = np.flatnonzero(val(PARTS[NM.index('head')], X_) < 0); lock(X_[i_[-1]] if len(i_) else X_[50], n0, hdir(np.array(d) * q), L * KW, w * KW, lift, bend, 'head')
    r_ = max(q['w'] * 1.2 + q['L'] * .14 for q in wool.PL) + .06; e_ = np.array([q['c'] + q['D'] * q['L'] for q in wool.PL]); c_ = np.array([q['c'] for q in wool.PL]); sl_, X = box(np.minimum(e_, c_).min(0) - r_, np.maximum(e_, c_).max(0) + r_, 0); G = np.full([t.stop - t.start for t in sl_], 9.0, np.float32)
    for q in wool.PL: r = q['w'] * 1.2 + q['L'] * .14 + .02; e = q['c'] + q['D'] * q['L']; s2, X2 = box(np.minimum(q['c'], e) - r, np.maximum(q['c'], e) + r, 0); w_ = tuple(slice(u_.start - v_.start, u_.stop - v_.start) for u_, v_ in zip(s2, sl_)); G[w_] = np.minimum(G[w_], pdist(X2, q)[0].astype(np.float32))
    if LEGS: G = np.maximum(G, np.broadcast_to(foot - X[1], G.shape)).astype(np.float32)
    wool.G, wool.bs = G, sl_; F[sl_] = smin(F[sl_], G, wool.k); NM = [p.name for p in PARTS]; log('털 뭉치', len(wool.PL))
if T.get('armor'):
    q_ = T['armor']; TH = np.array([c[0, :3] for c, *_ in hcol.C]) if hcol.C else np.full((1, 3), 9.0)  # 가시가 박힌 자리는 비워 둔다
    def stick(s_, th, rx, ry, rz, a, b):
        p, N_, D = surf(s_, th); T1 = unit(D - N_ * (D @ N_)); SCU.append(dict(c=p - N_ * .006, N=N_, T=T1, B=np.cross(T1, N_), rx=rx, ry=ry, rz=rz, a=a, b=b, big=1 if q_.get('rows') and rx > q_['fill'][1] else 0, tn=float(rg.random())))
    s0, s1 = q_.get('from', .42), SLEN - q_.get('neck', .46)
    for i in range(q_.get('rows', 0)):
        sr_ = lerp(s0 + .06, s1 - .02, i / (q_['rows'] - 1)); k = .62 + .38 * math.sin(lerp(.35, 2.75, i / (q_['rows'] - 1))); bx, by_, bz = q_['big']
        for t_ in ((-1.08, -.38, .38, 1.08) if i % 2 else (-.74, 0, .74)): stick(sr_, t_, bx * k, by_ * k, bz * k, q_.get('a', 1.25), q_.get('b', 1))
    r0, r1 = q_['fill']; n_ = 0
    for _ in range(2600):
        s_, th = rg.uniform(s0, s1), rg.uniform(-1, 1) * q_.get('th', 1.5); r_ = lerp(r1, r0, min(1, n_ / q_.get('n', 60)) ** .7) * rg.uniform(.92, 1.08); p, N_, D = surf(s_, th)
        if all(np.linalg.norm(p - e['c']) > (r_ + (e['rx'] + e['rz']) / 2) * q_.get('gap', .97) for e in SCU) and np.linalg.norm(TH - p, axis=1).min() > r_ + q_.get('free', .075): stick(s_, th, r_ * rg.uniform(.86, 1.04), r_ * q_.get('fh', .62), r_ * rg.uniform(.96, 1.16), 2.2, .55); n_ += 1
        else: n_ += .035
    scu = Part('scute', .008); sl_, X = box(np.min([e['c'] for e in SCU], 0) - .25, np.max([e['c'] for e in SCU], 0) + .25, 0); G = np.full([t.stop - t.start for t in sl_], 9.0, np.float32)
    for e in SCU: r_ = max(e['rx'], e['rz'], e['ry']) + .03; s2, X2 = box(e['c'] - r_, e['c'] + r_, 0); w_ = tuple(slice(u_.start - v_.start, u_.stop - v_.start) for u_, v_ in zip(s2, sl_)); G[w_] = np.minimum(G[w_], scd(X2, e)[0].astype(np.float32))
    scu.G, scu.bs = G, sl_; F[sl_] = smin(F[sl_], G, .010); NM = [p.name for p in PARTS]; log('갑옷', len(SCU))
log('살 붙이기', sp['n'], N, len(PARTS))

# ---------------------------------------------------------------- 껍질
g = vdb.FloatGrid(1.0); g.copyFromArray(F); g.transform = vdb.createLinearTransform(voxelSize=h_); P, Q = g.convertToQuads(isovalue=0.0); P = np.asarray(P) + LO; Q = np.asarray(Q)
bpy.ops.wm.read_factory_settings(use_empty=True); o = obj('b', P, Q); apply(o, 'SMOOTH', factor=.5, iterations=T.get('smooth', 2)); vv, vn = verts(o.data), norms(o.data)
if ((vv - vv.mean(0)) * vn).sum(1).mean() < 0: raise SystemExit('겉과 속이 뒤집혔다')
low = o.copy(); low.data = o.data.copy(); low.name = 'low'; bpy.context.collection.objects.link(low); low.hide_render = True
if STEP > 1: active(o); apply(o, 'SUBSURF', levels=1, render_levels=1)
P = verts(o.data); Nn = norms(o.data); log('껍질', len(P))

# ---------------------------------------------------------------- 어느 부위인가, 그 안의 자리
GV = np.stack([val(p, P) for p in PARTS])
if 'knob' in NM: GV[NM.index('knob')] = np.min([np.linalg.norm(P - c[0, :3], axis=1) - c[0, 3] for c, *_ in knob.C], 0)
SI, SR, SHh = np.zeros(len(P), int), np.full(len(P), 9.0), np.zeros(len(P))
if SCU:
    g_ = np.full(len(P), 9.0)
    for i, e in enumerate(SCU): m = np.flatnonzero((np.abs(P - e['c']) < max(e['rx'], e['rz'], e['ry']) + .03).all(1)); d, ro, hh = scd(P[m].T, e); b = d < g_[m]; j_ = m[b]; g_[j_], SI[j_], SR[j_], SHh[j_] = d[b], i, ro[b], hh[b]
    GV[NM.index('scute')] = g_
own = GV.argmin(0); srt = np.sort(GV, 0); gap = srt[1] - srt[0]; IS = lambda *n: np.isin(own, [NM.index(k) for k in n if k in NM])
def cdist(p, X):
    """줄기까지의 거리와 줄기 위의 자리(0~1), 줄기 번호"""
    d = np.full(len(X), 9.0); t = np.zeros(len(X)); w = np.zeros(len(X), int)
    for n, (C_, *_) in enumerate(p.C):
        for i in range(len(C_) - 1): a, b = seg(X.T, C_[i], C_[i + 1]); m = a < d; d = np.where(m, a, d); t = np.where(m, (i + b) / (len(C_) - 1), t); w = np.where(m, n, w)
    return d, t, w
pd = np.full(len(P), 9.0); pu = np.zeros(len(P)); pv = pu.copy(); pi = np.zeros(len(P), int)
m_ = IS('plate', 'feather')
for i, q in enumerate(plate.PL + FE.PL): d, a, b = pdist(P[m_].T, q); c = d < pd[m_]; j = np.flatnonzero(m_)[c]; pd[j], pu[j], pv[j], pi[j] = d[c], a[c], b[c], i
s, a, ry = spine_at(P); x = np.abs(P[:, 0]); y, z = P[:, 1], P[:, 2]; h, j = toH(P), toJ(P); hx = np.abs(h[:, 0]); n1, n2 = fbm(P, 2.2), fbm(P, 9.0)
def cells(P, f): v = np.array([noise.voronoi(Vector(p))[0][:2] for p in (P * f).tolist()]); return v[:, 1] - v[:, 0]
def walls(P, f):
    """칸과 칸 사이 벽까지의 실제 거리"""
    v = [noise.voronoi(Vector(p)) for p in (P * f).tolist()]; d = np.array([q[0][:2] for q in v]); c = np.array([[*q[1][0], *q[1][1]] for q in v]); return (d[:, 1] ** 2 - d[:, 0] ** 2) / (2 * np.linalg.norm(c[:, :3] - c[:, 3:], axis=1) + 1e-6) / f
lu, lv = np.zeros(len(P)), np.zeros(len(P)); wm = IS('wool')
if 'wool' in NM:
    g_ = np.full(len(P), 9.0); X_ = P[wm]; ix = np.flatnonzero(wm)
    for q in part.setdefault('wool', PARTS[NM.index('wool')]).PL: r = q['L'] * 1.1 + q['w'] * 1.3; m = np.flatnonzero((np.abs(X_ - q['c']) < r).all(1)); d, a_, b_ = pdist(X_[m].T, q); k = d < g_[ix[m]]; j_ = ix[m[k]]; g_[j_], lu[j_], lv[j_] = d[k], a_[k], b_[k]
def shag(al, ac, R_, W_):
    """지붕널처럼 겹친 털 결: 끝에서 얼마나 들어왔는지(0 끝 ~ 2 다음 뭉치 밑)와 가로 자리"""
    b = al / R_ + n1 * .35; v = np.full(len(P), 2.0); u = np.zeros(len(P)); i0 = np.floor(b)
    for k in range(0, 4): i = i0 + k; uu = ((ac / W_ + .5 * (i % 2) + .35 * np.sin(i * 7.3) + n1 * .3) % 1 - .5) * 2; t = b - (i - 1.25 * (1 - np.abs(uu) ** 1.5)); q = t > 0; v = np.where(q, t, v); u = np.where(q, uu, u)
    return v, u
FU = np.zeros(len(P))
if WL:
    th_ = np.arctan2(P[:, 0], a * ry); vb, ub = shag(s + (1 - a) * .05, th_ * np.maximum(ry, .12), WL['row'], WL['wid']); lz = np.array([l[1] for l in LEG]); zc_ = lz[np.abs(z[:, None] - lz).argmin(1)]; vl, ul = shag(y, np.arctan2(x - abs(LEG[0][0]), z - zc_) * .2, WL['row'], WL['wid']); wl = IS('leg') * S(.0, .10, GV[NM.index('body')]); FV, FW = np.where(wl > .5, vl, vb), np.where(wl > .5, ul, ub)
    FU = (IS('body') + IS('leg') * S(.10, .20, y)) * 1.0 + IS('head') * S(WL.get('face', .02), WL.get('face', .02) - .12, h[:, 2]) * (np.hypot(hx - ex, h[:, 1] - ey) > er * 1.2); FU = np.clip(FU, 0, 1)
e1 = cells(P, T.get('scale', 25.0)); sc = S(.02, .30, e1); sc = lerp(sc, .5, np.maximum(FU, wm)); log('자리와 비늘')
fld = lambda d, w=.011: S(-w, w, d); smn = lambda a, b, k: smin(a, b, k)
# 배와 턱의 밝은색
zt_ = S(-.12, .16, h[:, 2]); db = np.minimum((T.get('belly', -.36) - a) * ry + np.sin(s * 9) * .012 + n2 * .008, y - (0 if fly else (.2 if sp.get('low') else .4) if quad else .6)); legR = .25 if quad else .215 * bk
for zl in dict.fromkeys(round(l[1], 3) for l in LEG): db = smn(db, np.hypot(np.minimum(0, x - abs(LEG[0][0])), z - zl) - legR + np.maximum(0, y - (1.3 if quad else 1.35)) * 2, .22)
isj = IS('jaw', 'tongue', 'beak2'); lh = np.where(h[:, 2] > zc, line(h[:, 2]), line(zc) - (zc - h[:, 2]) * .9) - .005 - np.where(isj, j[:, 1], h[:, 1])
dbl = lerp(db, lh * KW, zt_); BE = fld(dbl) * ~IS('arm', 'toe')
# 무늬
pat = sp['pat'] if sp['pat'] != 'none' else T.get('pat', 'none'); st = np.full(len(P), -1.0); wob = n2 * .008 + n1 * .02
trunk = IS('body', 'leg', 'wool') & ~((h[:, 2] > -.1) & ((h[:, 1] > -.25) | (not sp.get('neckUp')))); headm = IS('head')
if 'stripe' in pat:
    for i, b in enumerate(np.arange(.30, SLEN - .22, T.get('gap', .30))): w0 = T.get('sw', .082) * (.55 + .45 * math.sin(min(1, b / 1.1) * 1.57)) * (1 + .2 * math.sin(i * 5.1 + ID)); l0 = .12 if i % 2 else -.12; t = np.clip((a - l0) / (1.25 - l0), 0, 1); st = np.maximum(st, w0 * np.sin(np.pi * np.clip(t * .86 + .07, 0, 1)) ** .7 * (.55 + .6 * t) - .008 - np.abs(s - b + (a - .5) * .1 + wob) - np.maximum(l0 - a, 0) * ry * 3)
if 'spot' in pat:
    th = np.arctan2(P[:, 0], a * ry)
    for i in range(20):
        c = .36 + i * .225
        if c > SLEN - .15: break
        for q in ((-1.12, -.05, 1.0) if i % 2 else (-.56, .5, -1.62, 1.55)): r = (.066 + .034 * math.sin(i * 5 + q * 9)) * (.7 if i < 2 else 1) * T.get('dot', 1); st = np.maximum(st, r - np.hypot(s - c - .04 * math.sin(i * 7 + q * 3), (th - q) * ry * .9) * (1 + .12 * np.sin(th * 5 + i)) + wob * .5)
if 'saddle' in pat: st = np.maximum(st, (a - .40 - .15 * np.sin(s * 11 + ID) + wob * 2) * ry * .7)
st = np.where(trunk, st, -1)
if quad and 'saddle' not in pat:
    for y0, w in ((.44, .034), (.31, .029)): st = np.maximum(st, np.where(IS('leg') & (y < .6), w * S(-.2, .75, Nn[:, 0] * np.sign(P[:, 0])) - .010 - np.abs(y - y0 * (.75 if sp.get('low') else 1) - np.sin(z * 6 + y0 * 9) * .012 + wob), -1))
if not quad and not fly and 'saddle' not in pat and pat != 'crack':
    for y0, w in ((.62, .038), (.48, .032)): st = np.maximum(st, np.where(IS('leg'), w * S(-.2, .75, Nn[:, 0] * np.sign(P[:, 0])) - .010 - np.abs(y - y0 * sp.get('leg', 1) - (z + .1) * .3 + wob), -1))
bill = HS.get('bill', 0)
if bill: st = np.where(headm, (h[:, 2] - bill) * .8 + wob * .3, np.where(IS('jaw'), (j[:, 2] - bill) * .8, st))
if 'saddle' in pat: st = np.where(headm, np.maximum(st, np.minimum(h[:, 1] - ey - er * 1.0 + hx * .15, .28 - h[:, 2]) * KW), st)
elif not bill and T.get('snout', 1):
    z0 = ez + er * (1.5 if HS.get('teeth') else .95)
    for z_, w in ((z0, .115), (z0 - .085, .10)): st = np.where(headm & (h[:, 1] > .03), np.maximum(st, (.024 * np.sqrt(np.clip(1 - (hx / w) ** 2, 0, 1)) - np.abs(h[:, 2] - z_ + hx * .4) * .9) * KW - .003 + wob * .3), st)
if fs:
    fr = IS('frill'); uu = np.hypot(h[:, 0] / fw, (h[:, 1] - fy) / fh); oy = fy - fh * .56; gg = np.arctan2(h[:, 0], h[:, 1] - oy); R0 = np.hypot(h[:, 0], h[:, 1] - oy); vq = np.abs(((gg / .38 + 20.5) % 1) - .5) * .38 * R0; front = Nn[:, 2] > -.1; skull = (np.hypot(h[:, 0] / .4, (h[:, 1] - .08) / .4) - 1) * .4
    BE = np.where(fr, np.where(front, fld(np.minimum((.74 - uu) * .5 * fs, skull - .01) * KW + wob * .4), 0), BE); st = np.where(fr, np.minimum(np.minimum(.046 * fs * S(np.where(front, .60, .35), 1, uu) - vq, (1.75 - np.abs(gg)) * .3), skull - .05) * KW, st)
if 'dome' in NM: BE = np.where(IS('dome'), 0, BE)
ST = fld(st, .008)
MN = np.zeros(len(P)); MD = MN.copy()
if T.get('moon'):  # 목에 새긴 달: 차고 기우는 모습이 목을 따라 이어진다
    q = T['moon']; th = np.arctan2(P[:, 0], a * ry); si = np.where(th > 0, 1, -1); nq = q['n']
    for i in range(nq): c = lerp(SLEN - q['s'][0], SLEN - q['s'][1], i / (nq - 1)); r = q['r'] * (1 - .30 * i / (nq - 1)); du, dv = s - c, (np.abs(th) - q.get('th', 1.15)) * ry; ph = lerp(-1.0, 1.0, i / (nq - 1)); dd = np.hypot(du, dv); of = (2.1 - 2.1 * abs(ph) ** .8 if 0 else 2.0 * (1 - abs(ph)) + .42) * r; lit = S(r + .004, r - .004, dd) * (1 if abs(ph) < .01 else S(r * .98 - .004, r * .98 + .004, np.hypot(du + (1 if ph < 0 else -1) * of, dv + .25 * of))); MN = np.maximum(MN, lit); MD = np.maximum(MD, S(r + .004, r - .004, dd)); MD = np.maximum(MD, S(.008, .003, np.abs(dd - r * 1.28)) * .8)
    MN, MD = MN * trunk, MD * trunk; ST = ST * (1 - S(0, .2, np.minimum(1, MD)))
# 빛나는 금 (용암), 오로라, 별
GL = np.zeros(len(P)); CR = GL.copy(); HA = GL.copy(); AU = GL.copy(); AV = GL.copy(); STAR = GL.copy()
if T.get('lava'):
    q = T['lava']; wp = np.stack([fbm(P + k_, 3.2) for k_ in (0, 5.1, 9.7)], 1) * .10; e_ = walls(P + wp, q['f']); br = fbm(P + 3.3, 1.9) + fbm(P, 6.0) * .3; w_ = q['w'] * S(-.30, .40, br) * (1 - S(-.35, .1, dbl) * .999); ok_ = IS('body', 'leg', 'arm', 'head', 'toe') * (1 - headm * (h[:, 2] > .02)); CR = S(w_, w_ * .45, e_) * (w_ > .003) * ok_; HA = S(.075, .0, e_) * S(.002, .012, w_) * ok_
if T.get('aurora'):
    for a0, am, f_, ph, ht_ in ((.02, .20, 3.3, .4, .62), (.50, .16, 4.3, 2.1, .50)):
        t = a - a0 - am * np.sin(s * f_ + ph) - .05 * np.sin(s * 11 + ph) - n1 * .06; c = S(-.03, .05, t) * S(ht_, .02, t) ** 1.2 * (.62 + .38 * np.sin(s * 34 + n1 * 5 + ph)) * S(.25, .7, s) * S(SLEN - .1, SLEN - .5, s); AV = np.where(c > AU, np.clip(t / ht_, 0, 1), AV); AU = np.maximum(AU, c)
    AU = AU * IS('body', 'leg') * (x > .03) * S(.62, .80, y + IS('body') * .5)
if T.get('aurora') or T.get('stars'):
    v_ = [noise.voronoi(Vector(p_)) for p_ in (P * 8.5).tolist()]; c = np.array([q[1][0][:] for q in v_]); r_ = np.modf(np.abs(np.sin(c @ [12.9, 78.2, 37.7]) * 43758.5))[0]; STAR = S(1, .45, np.array([q[0][0] for q in v_]) / (.07 + .15 * r_ ** 4)) * (r_ > .30) * IS('body', 'leg', 'head', 'sail') * S(.0, .35, np.where(IS('head'), h[:, 1] - .1, np.where(IS('sail'), 1, a)))
# 입안
iu, il = h[:, 1] - line(h[:, 2]), line(j[:, 2]) - .012 - j[:, 1]; MO = np.zeros(len(P))
for p, ks in ((head, ('head', 'beak')), (jaw, ('jaw', 'beak2'))):  # 파낸 자리만 분홍으로 칠한다
    m = IS(*ks); d = np.min([seg(P[m].T, a_, b_)[0] for C_, _ in p.D for a_, b_ in zip(C_[:-1], C_[1:])], 0); MO[m] = S(.012, .003, d)
MO = np.where(IS('tongue'), 1, MO)
BE, ST = BE * (1 - MO), ST * (1 - MO); CR, HA, AU, STAR = (q * (1 - MO) * (1 - BE) for q in (CR, HA, AU, STAR)); STAR = STAR * (1 - np.clip(MD * 3, 0, 1))

# ---------------------------------------------------------------- 결
skin = IS('body', 'leg', 'arm', 'toe', 'head', 'jaw', 'foot', 'frill'); rib = BE * IS('body') * S(.25, .8, s) * S(-.3, -.65, a) * (1 - zt_); up_ = np.zeros(len(P))
up_ += -.0024 * rib * S(.2, 1, np.cos(s * 2 * np.pi / .17)) + (.0013 * (sc - .5) + .0003 * n2) * skin * (1 - MO) * (1 - .55 * BE) + .002 * n1 * skin
lipd = np.where(isj, il, iu); ln = np.where(isj, j[:, 2], h[:, 2]); LP = IS('head', 'jaw') * S(zc + .0, zc + .06, ln) * (1 - MO); up_ += .004 * KW * LP * S(.045, .012, lipd)                                     # 도톰한 입술
if quad: knee = S(.05, 0, np.abs(((y - .30) % .055) - .0275) - .014) * S(.36, .42, y) * S(.62, .5, y) * IS('leg'); up_ -= .0012 * knee; nc = S(SLEN - .50, SLEN - .36, s) * IS('body'); up_ -= .003 * nc * S(.55, 1, np.sin(s * 2 * np.pi / .10 + a * 1.2)) * S(1.1, .4, np.abs(a))
sm = np.array([[zc + .055, float(line(zc + .055)) + .004], [zc + .01, float(line(zc)) + .022], [zc - .035, float(line(zc)) + .062], [zc - .05, float(line(zc)) + .10]]); sd = np.full(len(P), 9.0)
for p0, p1 in zip(sm[:-1], sm[1:]): d_ = p1 - p0; t = np.clip(((h[:, 2] - p0[0]) * d_[0] + (h[:, 1] - p0[1]) * d_[1]) / (d_ @ d_), 0, 1); sd = np.minimum(sd, np.hypot(h[:, 2] - p0[0] - d_[0] * t, h[:, 1] - p0[1] - d_[1] * t))
SM = S(.018, .003, sd) * (hx > .10) * IS('head', 'jaw', 'body') * (np.abs(Nn[:, 0]) > .3); up_ -= .005 * SM - .002 * S(.07, .03, sd) * S(.015, .035, sd) * (hx > .10) * IS('head')          # 웃는 입꼬리 주름
IC = np.array([bool(q.get('ice')) for q in plate.PL + FE.PL] + [False])[pi] & IS('plate')
if WL: am = WL['amp']; up_ += FU * am * ((1 - np.clip(FV, 0, 2) * .55) * S(0, .10, FV) - .45 + .16 * np.cos(FW * 9 + n2 * 2)); up_ += wm * am * (.45 * np.cos(lu * 8 + n2 * 1.5) * S(1.05, .6, np.abs(lu)) - .1)
vein = np.abs(((pu * 2.3 + pv * 2.6 * np.sign(pu)) % 1) - .5) * 2; pm = IS('plate'); fm = IS('feather'); up_ += (pm & ~IC) * (.006 * S(0, .5, vein) - .006 + .011 * S(.16, 0, np.abs(pu)) + .002 * n2); barb = np.abs(((pv * 6 - np.abs(pu) * 1.6) % 1) - .5) * 2; up_ += fm * (.004 * S(0, .5, barb) - .003 + .010 * S(.14, 0, np.abs(pu)))
ht = np.zeros(len(P))
if 'horn' in NM: m = IS('horn'); _, t, w_ = cdist(hcol, P[m]); ht[m] = t; up_[m] += (-.004 * S(.5, 1, np.cos(t * 2 * np.pi * 6 + n2[m] * 2)) * S(.75, .5, t) + .0015 * n2[m])
if fs: up_ += fr * (-.005 * S(.03, 0, np.abs(vq - .19 * R0)) * S(.45, .8, uu) * S(.98, .9, uu)) * KW
if 'crest' in NM: m = IS('crest'); _, t, w_ = cdist(part['crest'], P[m]); ht[m] = np.where(w_ == 0, t * .4, .4 + t * .6) if T.get('antler') else t; up_[m] -= .003 * S(.6, 1, np.cos(ht[m] * 2 * np.pi * 7)) * S(.15, .25, ht[m])
up_ -= .012 * CR - .003 * S(.02, .4, HA) * (1 - CR) * (HA > 0)
if 'sail' in NM: sq, sH, sr, _ = sail_uv(P); sv = np.clip(sq / np.maximum(sH, .05), 0, 1); up_ -= IS('sail') * .0025 * S(.4, 1, np.cos(sv * 2 * np.pi * 9 + sr * 1.5)) * (1 - sr)
if 'wing' in NM:
    m = IS('wing'); wu = np.zeros(len(P)); za, zb = np.interp(x, MEM.XX, MEM.Z0), np.interp(x, MEM.XX, MEM.Z1); wu = np.clip((za - z) / (za - zb + 1e-6), 0, 1); up_ -= m * .004 * S(.5, 1, np.cos((x * 1.2 + wu * .55) * 2 * np.pi * 3.2)) * S(0, .2, wu)
if 'club' in NM: up_ -= IS('club') * .010 * S(.05, .0, cells(P + n1[:, None] * .02, 5.0))
T.get('bump', lambda g: 0)(globals()); put(o.data, P + Nn * up_[:, None]); Nn = norms(o.data); log('밀어 넣기')

# ---------------------------------------------------------------- 색
def tone(c, k=1.12): c = C(c) if isinstance(c, str) else c; l = c @ [.3, .59, .11]; return np.clip(l + (c - l) * k, 0, .92)
c1, c2, c3 = (tone(T.get('c', sp['c'])[i]) for i in range(3)); deep = T.get('deep', None); deep = tone(deep) if deep is not None else c1 * [.50, .54, .62]; light = tone(T['light']) if 'light' in T else mix(c1, C('#fff0b8'), .34); c2 = mix(c2, C('#fbe8c0'), .45); acc = tone(T['acc']) if 'acc' in T else mix(c3, C('#f0b060'), .25); tip = mix(acc, C('#ffe2a0'), .55); bone, boneD = C('#fbeccb'), C('#cf9f62'); B_ = lambda c: np.broadcast_to(c, P.shape)
col = mix(mix(B_(deep), c1, S(-.6, .75, Nn[:, 1] + n1 * .5)), light, S(.3, 1.1, n1 * .45 + Nn[:, 1] * .4 + .25) * .55)
col = mix(col, light, S(-.10, .02, dbl) * S(.10, -.0, np.abs(dbl)) * .45 * (1 - BE) * skin * ~IS('frill'))                                              # 배와 만나는 곳은 부드럽게 밝아진다
col = mix(col, c2 * (1 + .1 * n1[:, None]), BE); col = mix(col, c2 * [.86, .72, .52], BE * S(.1, -.9, Nn[:, 1]) * .5 + BE * S(.45, 0, sc) * .05)
sc3 = mix(B_(c3), c3 * 1.35 + .02, S(-.2, .6, n1 + n2 * .6) * .5); col = mix(col, sc3, ST * .92)
if WL:
    wt, wr = tone(WL['tip']), tone(WL['root']); q = FU * (1 - MO); col = mix(col, wr, q * S(.75, 1.9, FV) * .55 * (1 - BE * .5)); col = mix(col, wt, q * S(.55, .06, FV) * .42); col = mix(col, wr, wm * S(.55, .0, lv) * .45 * (1 - BE * .5)); col = mix(col, wt, wm * S(.45, 1.0, lv + n2 * .08) * .75); col = mix(col, col * .84, (wm * S(-.2, -1, np.cos(lu * 8 + n2 * 1.5)) + q * S(-.2, -1, np.cos(FW * 9 + n2 * 2)) * .6) * .5)
if T.get('ring'): col = mix(col, light, S(-.030, -.012, st) * S(.004, -.008, st) * trunk * (1 - BE) * T['ring'])                                   # 점무늬를 감싸는 밝은 테
col = mix(col, col * .80, S(.4, 0, sc) * .36 * (1 - BE) * skin); col = mix(col, col * 1.08 + .004, S(.55, 1, sc) * S(.1, .5, n2) * .5 * skin)
if fs: col = mix(col, mix(B_(acc), tip, S(.86, 1.02, uu)), fr * front * S(.72, .80, uu) * .85)
if 'dome' in NM: m = IS('dome'); dc = mix(mix(B_(tone(T.get('dome', '#e8c79a'))), C('#fff2d6'), S(.30, .46, h[:, 1]) * .8), C('#a86c40'), S(.012, 0, gap) * .6); col = mix(col, dc * (1 + .12 * n2[:, None]), m)
if SCU:
    m = IS('scute'); q_ = T['armor']; pal = [tone(k) for k in q_['c']]; bt_ = np.array([e['big'] for e in SCU])[SI]; tn = np.array([e['tn'] for e in SCU])[SI]; ci = (tn * len(pal)).astype(int) % len(pal); sc_ = np.array(pal)[ci] * (.90 + .24 * np.modf(tn * 7.3)[0])[:, None]
    sc_ = mix(sc_, C('#fff4dc'), S(.35, 1.0, Nn[:, 1] + n2 * .25) * q_.get('shine', .22)); sc_ = mix(sc_, sc_ * [.62, .56, .56], S(.62, 1.0, SR) * .75)
    if q_.get('cb'): k1, k2 = tone(q_['cb'][0]), tone(q_['cb'][1]); bc_ = mix(mix(B_(k1), k2, S(.25, .95, SHh + n2 * .10)), k1 * .62, S(.80, 1.0, SR) * .6); sc_ = mix(sc_, bc_, bt_)
    col = mix(col, sc_ * (1 + .10 * n2[:, None]), m); col = mix(col, tone(q_['base']), S(.09, .02, GV[NM.index('scute')]) * IS('body') * .75 * (1 - BE)) if 'base' in q_ else col; col = mix(col, col * .55, S(.014, 0, gap) * m * .7)
if 'club' in NM: m = IS('club'); col = mix(col, mix(mix(B_(tone(T.get('clubc', ('#8a7a66', '#e8d6b0'))[0])), tone(T.get('clubc', ('#8a7a66', '#e8d6b0'))[1]), S(-.3, .9, Nn[:, 1] + n1 * .5 + n2 * .3)), C('#332a30'), S(.035, .0, cells(P + n1[:, None] * .02, 5.0)) * .45), m)
if 'knob' in NM: col = mix(col, mix(B_(boneD), bone, S(-.3, .6, Nn[:, 1])), IS('knob'))
pc = mix(mix(mix(B_(acc * .82), acc, S(-.05, .35, pv)), tip, S(.35, 1.0, pv + n2 * .1 + np.abs(pu) * .15)), C('#fff3d0'), S(.80, 1.05, pv + np.abs(pu) * .2) * .45); pc = mix(pc, pc * .76, S(.35, 0, vein) * .5); col = mix(col, pc, pm)
if IC.any(): k1, k2, k3 = (C(q) for q in T['icec']); pq = np.abs(pu); ic = mix(mix(B_(k1), k2, S(.02, .50, pv + n1 * .08)), k3, S(.50, 1.0, pv + n2 * .05)); ic = mix(ic, ic * [.62, .76, .90], S(.52, .60, pq) * (pu > 0) * .75); ic = mix(ic, k3, S(.52, .60, pq) * (pu < 0) * .35); ic = mix(ic, C('#ffffff'), S(.07, .02, np.abs(pq - .57)) * .70); ic = mix(ic, k3, S(.10, .03, np.abs(((pv * 2.3 + pu * .35) % 1) - .5)) * .25); col = mix(col, ic, IC); GL = np.maximum(GL, IC * S(.15, 1, pv) * T.get('iceg', .30))
if T.get('moon'): mc = C(T['moon']['c']); col = mix(col, deep * .8, MD * .55); col = mix(col, mc * (1 + .06 * n2[:, None]), MN); GL = np.maximum(GL, MN * .85)
if T.get('stars'): col = mix(col, C(T['stars']), STAR * .9); GL = np.maximum(GL, STAR * .8)
if len(FE.PL):
    fi = np.array([q['i'] for q in plate.PL and [dict(i=0)] * len(plate.PL) + FE.PL or FE.PL])[pi]; fa, fb = tone(T.get('f1', sp['c'][2])), tone(T.get('f2', sp['c'][0])); fv_ = pv + np.abs(pu) * .12; fc = mix(mix(B_(fa * .85), fa, S(-.1, .4, pv)), C('#fff0cf'), S(.58, .62, fv_)); fc = mix(fc, fb, S(.68, .72, fv_)); fc = mix(fc, fc * .72, S(.4, 0, barb) * .55); fc = mix(fc, C('#fff3dc'), S(.13, .05, np.abs(pu)) * .8); col = mix(col, fc, fm)
if 'horn' in NM: m = IS('horn'); h1, h2, h3 = [C(q) for q in T['horn']] if 'horn' in T else (boneD * .8, bone, mix(bone, C('#fffaf0'), .5)); hc = mix(mix(B_(h1), h2, S(.02, .35, ht + n2 * .05)), h3, S(.55, 1, ht)); hc = mix(hc, hc * [.80, .70, .58], S(.5, 1, np.cos(ht * 2 * np.pi * 6 + n2 * 2)) * S(.75, .5, ht) * .55); col = mix(col, hc, m)
if 'crest' in NM: cc = mix(mix(B_(acc), tip, S(.55, .95, ht)), c3, S(.6, .9, np.cos(ht * 2 * np.pi * 3.5)) * S(.12, .2, ht) * .75); col = mix(col, cc, IS('crest') * S(.02, .10, ht))
if T.get('hot'): GL = np.maximum(GL, ((pm & ~IC) * S(.45, 1, pv) + IS('horn') * S(.50, .95, ht)) * T['hot'])
if 'sail' in NM and T.get('sailc'):  # 돛: 밑은 몸빛, 위로 갈수록 화려하고 뼈대 사이에 눈알 무늬
    k1, k2, k3 = (tone(q) for q in T['sailc']); m = IS('sail'); sc_ = mix(mix(B_(c1), k1, S(.02, .22, sv + n1 * .05)), k2, S(.50, .62, sv + n1 * .04)); sc_ = mix(sc_, k3, S(.80, .86, sv + n2 * .03)); w_ = (s - SA) / RAY; e_ = np.hypot(((w_ + .5) % 1 - .5) * RAY * .8, (sv - .40) * sH) / (.030 + .075 * sH / SH); sc_ = mix(sc_, k3, S(1.45, 1.25, e_) * (sH > .22)); sc_ = mix(sc_, tone(sp['c'][0]) * .45, S(1.0, .82, e_) * (sH > .22)); sc_ = mix(sc_, sc_ * .70, S(.80, 1, sr) * S(.03, .2, sv) * .55); col = mix(col, sc_, m * S(-.02, .05, sq))
if T.get('lava'):
    k1, k2, k3 = (C(q) for q in T['lava']['c']); col = mix(col, k3, HA ** 2 * .55); col = mix(col, mix(B_(k2), k1, S(.55, 1, CR)), S(0, .5, CR)); GL = np.maximum(GL, CR * .95 + HA ** 3 * .25)
    GL = np.maximum(GL, pm * S(.35, 1, pv) * .55); GL = np.maximum(GL, IS('horn') * S(.62, 1, ht) * .7); tb_ = BE * S(.75, 1.25, y) * (z > .1) * S(.30, .05, x); col = mix(col, mix(B_(k2), k1, .55), tb_ * .55 * S(-.2, 1, np.cos(s * 2 * np.pi / .17))); GL = np.maximum(GL, tb_ * .45)
if T.get('aurora'):
    q1, q2, q3 = (C(q) for q in T['aurora']); ac = lambda t: mix(mix(B_(q1), q2, S(.05, .45, t)), q3, S(.45, .95, t)); col = mix(col, ac(AV), AU * .92); GL = np.maximum(GL, AU * .55)
    if 'sail' in NM:
        m = IS('sail'); t = np.clip(1.06 - sv + .13 * np.sin(s * 9 + 1) + n1 * .10, 0, 1); wv = S(.42, .0, np.abs(((sv * 1.5 + .16 * np.sin(s * 7.5) + n1 * .08) % 1) - .5) * 2 - .15); sc_ = mix(mix(B_(c1 * .9), ac(t), S(.10, .55, sv + .10 * np.sin(s * 9))), ac(np.clip(t - .25, 0, 1)) * 1.12, wv * S(.2, .5, sv) * .6); sc_ = mix(sc_, C('#e6fff4'), S(.55, 1, sr ** 3) * S(.05, .3, sv) * .50); sc_ = mix(sc_, sc_ * .74, S(.45, .0, sr) * .55); col = mix(col, sc_, m * S(-.02, .05, sq)); GL = np.maximum(GL, m * (S(.35, 1, sv) * .45 + wv * S(.2, .5, sv) * .25))
    col = mix(col, C('#f4fff8'), STAR * .95); GL = np.maximum(GL, STAR * .9)
bm = IS('beak', 'beak2'); bt = np.where(IS('beak'), S(.47, .66, h[:, 2]), S(.42, .55, j[:, 2])); bc = mix(mix(B_(tone(T.get('beak', '#e3a95c'))), bone, bt * .75), C('#b87a3e'), S(.012, 0, gap) * .5); col = mix(col, bc * (1 + .10 * n2[:, None]), bm)
col = mix(col, mix(B_(boneD), bone, S(-.5, .5, Nn[:, 1] + .2)), IS('nail'))
if 'wing' in NM: m = IS('wing'); wc = mix(mix(B_(tone(T.get('wing', sp['c'][0]))), c2, S(.1, .65, wu) * .55), acc, S(.70, .74, wu + n2 * .02)); wc = mix(wc, tip, S(.86, .95, wu)); wc = mix(wc, C('#4a3148'), S(.012, .004, np.abs(wu - .715) * .5) * .7); wc = mix(wc, wc * .80, S(.5, 1, np.cos((x * 1.2 + wu * .55) * 2 * np.pi * 3.2)) * S(0, .2, wu) * .5); col = mix(col, wc, m)
# 입안, 입술, 콧구멍, 눈가, 볼
gum = mix(mix(B_(C('#7a2430')), C('#c4504e'), S(zc, zc + .28, np.where(isj, j[:, 2], h[:, 2]))), C('#e07a72'), S(.02, .0, np.abs(np.where(isj, il, iu))) * .5); tg = mix(B_(C('#ee7f7c')), C('#ffa79b'), S(.3, 1, Nn[:, 1])) * (1 - .22 * S(.012, 0, x) * 1.0)[:, None]; zi = np.where(isj, j[:, 2], h[:, 2])
if T.get('lava'): q = S(zc + .72, zc + .16, zi); gum = mix(gum, mix(B_(k2), k1, S(.35, 1, q)), q); tg = mix(tg, k2 * 1.05, q * .8); GL = np.maximum(GL, MO * q * .9)  # 목 안쪽이 용암처럼 빛난다
col = mix(col, np.where(IS('tongue')[:, None], tg, gum), MO)
line_c = T.get('line') and C(T['line']); line_c = line_c if line_c is not None and line_c is not False else mix(c1, C('#1a0c18'), .72); col = mix(col, line_c, LP * S(.016, .006, lipd) * np.where(BE > .4, .55, .75) * ~bm); col = mix(col, line_c, SM * .7)
nd = np.min([np.linalg.norm((P - p) * [1, .8, 1], axis=1) for p in NO], 0) / KW; col = mix(col, line_c * .8, S(.030, .018, nd) * .95)
sk = np.linalg.norm(np.stack([x, y, z], 1) - EYE, axis=1); col = mix(col, line_c, S(ER * 1.10, ER * 1.0, sk) * .8); ck = np.linalg.norm((h * [0, 1, 1] + np.stack([hx, h[:, 1] * 0, h[:, 1] * 0], 1)) - [ex + er * .75, ey - er * 1.35, ez + er * .35], axis=1); col = mix(col, col * [1.0, .72, .62] + [.10, .02, .015], S(er * .95, er * .2, ck) * .42 * IS('head', 'jaw') * (1 - MO))  # 발그레한 볼
col = mix(col, col * .62, S(.012, 0, gap) * (pm | fm | IS('horn', 'nail', 'crest', 'club')) * .7); col = T.get('paint', lambda g, c: c)(globals(), col)
paint(o, col); paint(o, np.repeat(np.clip(GL, 0, 1)[:, None], 3, 1), 'Msk'); o.data.materials.clear(); o.data.materials.append(mat()); log('칠하기')

if STEP == 1:  # 눈과 이빨은 게임에서 붙이므로 여기서는 비슷한 것을 세운다
    lidc = c1
    for sx in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=60, radius=ER, location=(sx * EYE[0], -EYE[2], EYE[1])); e = bpy.context.object; bpy.ops.object.shade_smooth(); p = verts(e.data) / ER; g_ = unit([sx * .66, .06, .76]); q = np.arccos(np.clip(p @ g_, -1, 1)); c = mix(np.broadcast_to(C('#fbf5e6'), p.shape), C('#4a1c08'), S(.80, .76, q)); c = mix(c, C('#e9851c'), S(.72, .68, q)); c = mix(c, C('#120a0a'), S(.46, .42, q)); c = mix(c, C('#ffffff'), S(.18, .14, np.arccos(np.clip(p @ unit([sx * .46, .44, .76]), -1, 1)))); c = mix(c, lidc, S(.62, .66, p @ unit([-sx * .2, .95, .1]))); paint(e, c); e.data.materials.append(mat())
    for c_ in CONES: p, d, l, r = np.array(c_[1:4]), np.array(c_[4:7]), c_[7], c_[8]; u_ = unit(np.cross(d, [.1, .3, 1])); v_ = np.cross(d, u_); w_ = np.linspace(0, 2 * math.pi, 10)[:-1]; V = np.vstack([p - d * l * .2 + (u_ * math.cos(q) + v_ * math.sin(q)) * r for q in w_] + [p + d * l]); q = obj('c', V, np.array([[i, (i + 1) % 9, 9] for i in range(9)])); paint(q, np.broadcast_to(bone, V.shape)); q.data.materials.append(mat())
    cy = .95 if not sp.get('neckUp') else .60 + sp['neckUp'] * .83; fr_ = .74 if not sp.get('neckUp') else .62 + sp['neckUp'] * .33; fr_ = .98 if fly else fr_; hc = HB[:3, 3] + [0, .12, .15]; shots(OUT, [('a', (2.9, 2.0, 4.2), (0, cy, -.1), fr_), ('s', (5.4, 1.5, .1), (0, cy, -.15), fr_), ('f', tuple(hc + [-1.35, .25, 2.2]), tuple(hc), .56 if not fs else .7), ('b', (-3.2, 2.6, -4.0), (0, cy, -.1), fr_)], 560); log('끝'); sys.exit(0)

# ---------------------------------------------------------------- 가볍게 줄이고 그림으로 굽는다
low.hide_render = False; active(low); apply(low, 'DECIMATE', ratio=T.get('tris', 13000) / (len(low.data.polygons) * 2)); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
IM = unwrap_bake(o, low, lambda c: np.where((np.linalg.norm(c - hc_, axis=1) < .55 * KW), 1.4, 1.0) if (hc_ := HB[:3, 3] + [0, .1, .2]) is not None else 1, 1024, .03, .07, lambda v: np.array([dict(arm=1, wing=1, foot=2, leg=3, toe=3, nail=3, feather=4, sail=4, plate=5, horn=5, crest=5, club=5, wool=9, frill=6, jaw=7, tongue=8, beak2=7).get(n, 0) for n in NM])[np.stack([val(p, v) for p in PARTS]).argmin(0)]); m = low.data; v, n, li, uv = tris(m)
def patch(names, NW=.035):
    """깃, 날개처럼 얇은 부위는 굽는 광선이 반대쪽을 집기 쉽다. 가장 가깝고 같은 쪽을 보는 점의 색과 결을 바로 옮긴다"""
    from mathutils import kdtree
    lv = np.stack([val(p, v) for p in PARTS]); lp = lv.argmin(0); ok = np.isin(lp, [i for i, p in enumerate(PARTS) if p.name in names])
    if 'arm' in NM and not fly: ok |= (lv[NM.index('arm')] < .07) & (lp == NM.index('body')) | (lp == NM.index('arm'))
    T_ = li.reshape(-1, 3); fs_ = np.flatnonzero(ok[T_].any(1))
    if not len(fs_): return
    c0, c1_ = v[T_[fs_]].min((0, 1)) - .06, v[T_[fs_]].max((0, 1)) + .06; hv = np.flatnonzero(((P > c0) & (P < c1_)).all(1)); kd = kdtree.KDTree(len(hv)); [kd.insert(q, i) for i, q in enumerate(P[hv].tolist())]; kd.balance(); TS = IM['EMIT'].shape[0]; Hn, Hc = Nn[hv], np.clip(col[hv], 0, 1); Hp = P[hv]; best = {}
    for f in fs_:
        t = uv[f * 3:f * 3 + 3] * TS; t = np.stack([t[:, 0], TS - t[:, 1]], 1) - .5; u0, u1 = np.maximum(np.floor(t.min(0)).astype(int) - 2, 0), np.minimum(np.ceil(t.max(0)).astype(int) + 3, TS); gx, gy = np.meshgrid(np.arange(u0[0], u1[0]), np.arange(u0[1], u1[1])); A_ = np.stack([t[1] - t[0], t[2] - t[0]], 1); dt = np.linalg.det(A_)
        if abs(dt) < 1e-6: continue
        q = np.stack([gx.ravel(), gy.ravel()], 1); b = (q - t[0]) @ np.linalg.inv(A_).T; b = np.stack([1 - b.sum(1), b[:, 0], b[:, 1]], 1); out_ = np.maximum(-b, 0).max(1) * math.sqrt(abs(dt)); k = out_ < 2.0; w_ = np.clip(b[k], 0, 1); w_ /= w_.sum(1, keepdims=True); pp, nn = w_ @ v[T_[f]], w_ @ n[T_[f]]
        for (x_, y_), o_, a_, b_ in zip(q[k].tolist(), out_[k].tolist(), pp, nn):
            if best.get((x_, y_), (9,))[0] > o_: best[(x_, y_)] = (o_, a_, b_)
    for (x_, y_), (_, a_, b_) in best.items():
        i = np.array([r[1] for r in kd.find_n(a_.tolist(), 14)]); e = ((Hp[i] - a_) ** 2).sum(1) + NW * NW * ((Hn[i] - b_) ** 2).sum(1); w_ = np.exp(-(e - e.min()) / 3e-5); w_ /= w_.sum(); m_n = w_ @ Hn[i]; IM['EMIT'][y_, x_] = w_ @ Hc[i]; IM['MASK'][y_, x_] = w_ @ GL[hv][i]; IM['NORMAL'][y_, x_] = np.array([m_n[0], -m_n[2], m_n[1]]) / max(1e-6, np.linalg.norm(m_n)) * .5 + .5
    log('얇은 부위 옮기기', len(best))
for k_ in IM: IM[k_] = np.array(IM[k_])
patch(('feather', 'wing', 'sail', 'wool'))
# 뼈 비율: 가까운 살의 뼈를 섞는다. 머리와 턱은 서로 섞이지 않게 부위를 가린다
lg = np.stack([val(p, v) for p in PARTS]).argmin(0); D_, W_ = [], []; vq = v.copy()
if 'sail' in NM: m_ = lg == NM.index('sail'); vq[m_] = np.array([spot(float(q))[0][:3] for q in sail_uv(v[m_])[3]])  # 돛은 바로 아래 등뼈를 따라간다
if SCU:  # 갑옷은 한 장이 통째로 바로 밑의 살을 따라간다
    m_ = np.flatnonzero(lg == NM.index('scute')); d_ = np.stack([scd(v[m_].T, e)[0] for e in SCU]); vq[m_] = np.array([e['c'] - e['N'] * .06 for e in SCU])[d_.argmin(0)]
if 'wool' in NM:  # 털 뭉치는 뿌리가 박힌 살을 따라간다
    m_ = np.flatnonzero(lg == NM.index('wool')); PL_ = part['wool'].PL; d_ = np.stack([pdist(v[m_].T, q)[0] for q in PL_]); vq[m_] = np.array([q['c'] - q['N'] * .05 for q in PL_])[d_.argmin(0)]
for pi_, p in enumerate(PARTS):
    if p.name == 'wool': continue
    away = .0 if p.name not in ('head', 'jaw', 'tongue', 'beak', 'beak2') else 1; pen = np.zeros(len(v))
    if p.name in ('jaw', 'tongue', 'beak2'): pen = np.where(np.isin(lg, [i for i, q in enumerate(PARTS) if q.name in ('head', 'beak', 'horn', 'plate')]), .25, 0)
    if p.name in ('head', 'beak'): pen = np.where(np.isin(lg, [i for i, q in enumerate(PARTS) if q.name in ('jaw', 'tongue', 'beak2')]), .25, 0)
    for C_, R_, _, cnt, sub in p.C:
        stp = max(1, (len(C_) - 1) // 8)
        for i in range(0, len(C_) - 1, stp):
            e = min(i + stp, len(C_) - 1); f = min((i + e) / 2 / sub, cnt - 1) if cnt > 1 else 0; k = min(int(f), max(0, cnt - 2)); f -= k; w = np.zeros(len(ORDER))
            for r_, g_ in ((R_[k], 1 - f), (R_[min(k + 1, cnt - 1)], f)):
                for b_, v_ in r_.items(): w[ORDER.index(b_)] += v_ * g_
            D_.append(seg(vq.T, C_[i], C_[e])[0] + pen); W_.append(w)
    for q in p.PL: w = np.zeros(len(ORDER)); w[ORDER.index(q['bone'])] = 1; D_.append(np.where(lg == pi_, pdist(v.T, q)[0] - .02, 9)); W_.append(w)
    if p.name == 'wing':
        for sx, a_, b_ in ((1, 'wR', 'tR'), (-1, 'wL', 'tL')):
            xe = abs(BM[b_][0, 3])
            for bn, q0, q1 in ((a_, .15, xe - .06), (b_, xe + .06, 9)): w = np.zeros(len(ORDER)); w[ORDER.index(bn)] = 1; t = v[:, 0] * sx; D_.append(np.where((lg == pi_) & (t > 0), np.maximum(q0 - t, t - q1), 9)); W_.append(w)
            w = np.zeros(len(ORDER)); w[0] = 1; D_.append(np.where(lg == pi_, np.abs(v[:, 0]) - .20, 9)); W_.append(w)
D_, W_ = np.stack(D_), np.stack(W_); E_ = np.exp(-(D_ - D_.min(0)) / .02); E_ /= E_.sum(0); W = E_.T @ W_; e = edges(m); dg = 1 + np.bincount(e.ravel(), minlength=len(v))
for _ in range(3): t = W.copy(); np.add.at(t, e[:, 0], W[e[:, 1]]); np.add.at(t, e[:, 1], W[e[:, 0]]); W = t / dg[:, None]
far = low.copy(); far.data = low.data.copy(); bpy.context.collection.objects.link(far); active(far); apply(far, 'DECIMATE', ratio=.34); fv, fn, fl, fu = tris(far.data); near = np.concatenate([np.linalg.norm(fv[i:i + 400, None] - v[None], axis=2).argmin(1) for i in range(0, len(fv), 400)])
hx_ = lambda c: '#%02x%02x%02x' % tuple(int(round(255 * float(np.clip(q, 0, 1)) ** (1 / 2.2))) for q in c)
IR = T.get('iris') or ('#e8b32c' if sp['e'] == 'leaf' and not quad else '#7fae3a' if sp['e'] == 'leaf' else '#4a9ec4' if sp['e'] == 'ice' else '#e8811c')
np.savez(OUT + '/low.npz', l_V=fv, l_N=fn, l_uv=fu, l_li=fl, l_W=W[near], V=v, N=n, uv=uv, li=li, W=W, col=IM['EMIT'], nrm=IM['NORMAL'], ao=IM['AO'], glow=IM['MASK'][..., 0], bones=np.array(ORDER), cones=json.dumps(CONES), EYE=EYE, ER=ER, meta=json.dumps(dict(eye=[round(q, 4) for q in ((IH @ [*EYE, 1])[:3]).tolist()] + [round(ER / hn, 4)], seat=round(J['seat'], 3), line=hx_(line_c), lid=hx_(mix(deep, c1, .8)), iris=IR, fierce=T.get('fierce', -.25), jo=T.get('jo', .15)))); log('끝', len(li) // 3, len(fl) // 3)
