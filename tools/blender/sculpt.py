"""Blender 로 청록 공룡(메갈로사르)을 빚는다. 창 없이 돈다.

    blender -b --factory-startup --python tools/blender/sculpt.py -- <나올 폴더> [격자 크기] [단계]

좌표는 게임과 같다: x 옆, y 위, z 앞. Blender 로 넘길 때만 (x, -z, y) 로 바꾼다.
거리 식으로 살을 붙여 격자에 담고(openvdb) 껍질을 뽑은 뒤, 점마다 주름과 비늘을 밀어 넣고 색을 칠한다.
"""
import bpy, sys, time, math
import numpy as np
import openvdb as vdb

A = sys.argv[sys.argv.index('--') + 1:]
OUT, H = A[0], float(A[1]) if len(A) > 1 else .016
STEP = int(A[2]) if len(A) > 2 else 1  # 0 빠른 모양 확인, 1 세밀한 모양, 2 굽기까지
T0 = time.time()
def log(*a): print('##', round(time.time() - T0, 1), *a, flush=True)

LO, HI = np.array([-.86, -.06, -1.95]), np.array([.86, 2.55, 1.78])
N = np.ceil((HI - LO) / H).astype(int)
AX = [(LO[i] + H * np.arange(N[i])).astype(np.float32) for i in range(3)]
F = np.full(N, 1.0, np.float32)

def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * .25

def box(lo, hi, m):
    s = []
    for i in range(3):
        a = max(0, int((lo[i] - m - LO[i]) / H)); b = min(N[i], int((hi[i] + m - LO[i]) / H) + 2)
        s.append(slice(a, b))
    return tuple(s), np.meshgrid(*[AX[i][s[i]] for i in range(3)], indexing='ij', sparse=True)

def curve(P, sub=5):
    """캣멀롬 곡선으로 촘촘하게"""
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        for j in range(sub):
            t = j / sub; a, b, c, d = Q[i - 1:i + 3]
            o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    o.append(P[-1]); o = np.array(o); o[:, 3:] = np.maximum(o[:, 3:], .006); return o

def seg(X, a, b):
    """두 타원 단면 사이의 거리. 옆 두께 [3], 위아래 두께 [4]"""
    x, y, z = X; d = b[:3] - a[:3]; L = float(d @ d) or 1e-9
    t = np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / L, 0, 1)
    r, s = a[3] + (b[3] - a[3]) * t, a[4] + (b[4] - a[4]) * t
    px, py, pz = x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t
    q = np.sqrt((px / r) ** 2 + (py * py + pz * pz) / (s * s))
    return (q - 1) * np.minimum(r, s) * .5 + (q - 1) * (np.sqrt(px * px + py * py + pz * pz) / np.maximum(q, 1e-4)) * .5

PR = []  # 부위별 조각: 뼈 비율을 정할 때 다시 쓴다
FAT = 1.07  # 전체 살집
def chain(name, P, bones, k=.06, sub=5, mirror=False, op='add'):
    for s in ([1, -1] if mirror else [1]):
        Q = np.array(P, float); Q[:, 0] *= s; Q[:, 3:] *= FAT if op == 'add' and name != 'tongue' else 1; C = curve(Q, sub) if len(Q) > 1 else np.vstack([Q, Q + [0, 1e-4, 0, 0, 0]])
        R = [x.replace('?', 'R' if s > 0 else 'L') if isinstance(x, str) else {b.replace('?', 'R' if s > 0 else 'L'): v for b, v in x.items()} for x in (bones if isinstance(bones, list) else [bones] * len(Q))]
        # 한 줄기 안에서는 그냥 잇고, 다 만든 뒤 한 번만 부드럽게 붙인다. 조각마다 붙이면 살이 겹겹이 부푼다
        r = C[:, 3:].max(1)[:, None]; bs, _ = box((C[:, :3] - r).min(0), (C[:, :3] + r).max(0), k + H * 3); G = np.full([t.stop - t.start for t in bs], 9.0, np.float32)
        for i in range(len(C) - 1):
            a, b = C[i], C[i + 1]; q = max(a[3], a[4], b[3], b[4]); sl, X = box(np.minimum(a[:3], b[:3]) - q, np.maximum(a[:3], b[:3]) + q, k + H * 3)
            sl = tuple(slice(max(u.start, t.start) - t.start, min(u.stop, t.stop) - t.start) for u, t in zip(sl, bs)); d = seg(X, a, b).astype(np.float32)[tuple(slice(0, t.stop - t.start) for t in sl)]; G[sl] = np.minimum(G[sl], d)
        F[bs] = smin(F[bs], G, k) if op == 'add' else -smin(-F[bs], G, k)
        if op == 'add': PR.append((name, C, R, len(Q)))

# ---------------------------------------------------------------- 큰 모양
B = {'body': 1}; HD = {'head': 1}; JW = {'jaw': 1}; JA = .36
HP = np.array([0, 1.74, .82]); JP = np.array([0, 1.625, .839]); JF = np.array([0, -math.sin(JA), math.cos(JA)]); JU = np.array([0, math.cos(JA), math.sin(JA)])
SPINE = [[0, 1.56, -1.82, .02, .02], [0, 1.41, -1.58, .07, .075], [0, 1.26, -1.28, .145, .16], [0, 1.13, -.92, .25, .275], [0, 1.06, -.50, .365, .405], [0, 1.06, -.10, .43, .475], [0, 1.17, .23, .405, .44], [0, 1.37, .45, .345, .365], [0, 1.62, .57, .30, .305], [0, 1.86, .70, .285, .285]]
chain('body', SPINE, [B, B, B, B, B, B, B, B, {'body': .7, 'head': .3}, {'body': .15, 'head': .85}], .1)
# 다리: 허벅지 근육, 종아리, 발목, 넓은 발
chain('leg', [[.20, 1.16, -.17, .16, .25], [.34, .98, -.12, .20, .27], [.38, .78, -.06, .175, .21], [.37, .62, -.06, .135, .155], [.36, .50, -.15, .122, .138], [.355, .36, -.27, .10, .108], [.354, .24, -.29, .104, .108], [.355, .14, -.225, .122, .112]],
      [{'body': .75, 'b?': .25}, {'b?': 1}, {'b?': .85, 'b?k': .15}, {'b?': .4, 'b?k': .6}, {'b?k': 1}, {'b?k': .6, 'b?f': .4}, {'b?f': 1}, {'b?f': .6, 'b?t': .4}], .09, mirror=True)
for i in (-1, 0, 1):
    chain('toe', [[.355 + i * .035, .115, -.2, .09, .085], [.355 + i * .10, .088, -.08, .09, .08], [.355 + i * .142, .074, .05 - abs(i) * .03, .074, .068]], [{'b?f': .5, 'b?t': .5}, {'b?t': 1}, {'b?t': 1}], .04, mirror=True)
chain('toe', [[.355, .11, -.27, .07, .07], [.355, .07, -.36, .05, .055]], [{'b?f': .5, 'b?t': .5}, {'b?t': 1}], .05, mirror=True)
# 팔: 통통한 위팔과 손
chain('arm', [[.27, 1.30, .36, .13, .15], [.36, 1.19, .42, .10, .11], [.395, 1.07, .50, .083, .088], [.385, 1.02, .60, .07, .07], [.362, 1.01, .69, .069, .06]], [{'body': .85, 'a?': .15}, {'body': .35, 'a?': .65}, {'a?': 1}, {'a?': 1}, {'a?': 1}], .06, mirror=True)
for i in (-1, 1): chain('arm', [[.362 + i * .03, 1.005, .70, .038, .036], [.362 + i * .045, .975, .765, .03, .029]], {'a?': 1}, .03, mirror=True)
# 머리: 높은 정수리, 두툼하고 둥근 주둥이
chain('head', [[0, 1.90, .72, .27, .28], [0, 2.02, .90, .345, .335], [0, 2.045, 1.07, .335, .275], [0, 1.965, 1.22, .312, .215], [0, 1.945, 1.36, .315, .212], [0, 1.945, 1.47, .285, .198], [0, 1.94, 1.55, .195, .15]], HD, .05)
chain('head', [[.10, 2.105, 1.36, .08, .05], [.10, 2.09, 1.46, .075, .055]], HD, .08, mirror=True)           # 콧등
chain('head', [[.0, 2.13, .84, .25, .25], [.0, 2.15, .96, .26, .25]], HD, .10)  # 눈두덩
chain('head', [[.265, 1.935, 1.24, .06, .055], [.305, 1.95, 1.12, .07, .06], [.31, 1.99, .98, .07, .07]], HD, .06, mirror=True)  # 눈 아래 볼
J = lambda t, o, r, s, x=0: [x, *(JP + JF * t + JU * o)[1:], r, s]
chain('jaw', [[0, 1.66, .68, .275, .235], J(.10, -.03, .30, .215), J(.26, -.045, .292, .185), J(.40, -.015, .262, .15), J(.52, .02, .21, .12), J(.60, .05, .125, .08)], [{'body': .2, 'head': .5, 'jaw': .3}, {'head': .2, 'jaw': .8}, JW, JW, JW, JW], .04)
chain('jaw', [[.265, 1.85, .90, .07, .10], [.262, 1.76, 1.05, .04, .045]], {'head': .55, 'jaw': .45}, .09, mirror=True)  # 웃는 입꼬리 살
# 파내기: 입안, 눈구멍, 콧구멍
MOUTH = [[0, 1.915, .97, .24, .016], [0, 1.85, 1.07, .30, .034], [0, 1.745, 1.24, .27, .08], [0, 1.675, 1.42, .255, .10], [0, 1.645, 1.72, .26, .13]]
chain('m', MOUTH, {'x': 1}, .03, op='cut')
EYE = np.array([.208, 2.165, 1.085]); ER = .185
chain('m', [[*EYE, ER * .985, ER * .985]], {'x': 1}, .02, mirror=True, op='cut')
chain('m', [[.115, 2.095, 1.535, .021, .026], [.108, 2.085, 1.49, .018, .02]], {'x': 1}, .02, mirror=True, op='cut')

TONGUE = [J(.12, .115, .10, .03), J(.25, .135, .15, .042), J(.37, .145, .145, .04), J(.47, .15, .10, .032)]
chain('tongue', TONGUE, JW, .012)
for sx in (1, -1):  # 아래 눈두덩. 윗눈꺼풀은 게임에서 매끈하게 씌운다
    sl, X = box(EYE * [sx, 1, 1] - ER, EYE * [sx, 1, 1] + ER, .1); q = [X[0] * sx - EYE[0], X[1] - EYE[1], X[2] - EYE[2]]; d = np.sqrt(q[0] ** 2 + q[1] ** 2 + q[2] ** 2)
    F[sl] = smin(F[sl], np.maximum(np.abs(d - ER * 1.04) - .014, .138 + (q[1] * .97 + q[2] * .05 - q[0] * .1)).astype(np.float32), .03)

# ---------------------------------------------------------------- 등판: 잎처럼 넓적하고 가운데가 도톰하다
def spine_at(P):
    """등뼈에서의 위치: 길이 s, 위아래 a(-1 배 ~ 1 등), 그 자리의 두께"""
    C = SPC; E, V = [], []
    for i in range(len(C) - 1):
        u, v = C[i], C[i + 1]; d = v[1:3] - u[1:3]; L2 = float(d @ d); t = np.clip(((P[:, 1] - u[1]) * d[0] + (P[:, 2] - u[2]) * d[1]) / L2, 0, 1)
        qy, qz = P[:, 1] - u[1] - d[0] * t, P[:, 2] - u[2] - d[1] * t; ry = u[4] + (v[4] - u[4]) * t; e = np.hypot(qy, qz) / (ry + .1); L = math.sqrt(L2)
        E.append(e.astype(np.float32)); V.append(np.stack([SPL[i] + L * t, (qy * d[1] - qz * d[0]) / L / ry, ry]).astype(np.float32))
    # 가까운 마디들을 섞어 줄무늬가 마디마다 꺾이지 않게 한다
    E = np.stack(E); W = np.exp(-(E - E.min(0)) / .03); W /= W.sum(0); return tuple(sum(w * v[k] for w, v in zip(W, V)) for k in range(3))
SPC = curve(SPINE, 6); SPL = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(SPC[:, 1:3], axis=0).T))]); SLEN = SPL[-1]
def spot(s):
    i = int(np.clip(np.searchsorted(SPL, s) - 1, 0, len(SPC) - 2)); t = (s - SPL[i]) / (SPL[i + 1] - SPL[i]); d = SPC[i + 1] - SPC[i]; l = math.hypot(d[1], d[2]); T = np.array([0, d[1] / l, d[2] / l]); return SPC[i] + d * t, T, np.array([0, T[2], -T[1]])
PL = []  # 자리, 넓은 쪽, 자라는 쪽, 반폭, 길이
for i, s in enumerate(np.linspace(.42, SLEN - .16, 8)):
    c, T, U = spot(s); k = math.sin(.42 + 1.75 * i / 7); D = U - T * .5; D /= np.linalg.norm(D); W = np.array([0, D[2], -D[1]]); PL.append((c[:3] + U * (c[4] - .05), W, D, .03 + .165 * k, .09 + .36 * k))
D = np.array([0, .86, -.51]); PL.append((np.array([0, 2.27, .83]), np.array([0, D[2], -D[1]]), D, .125, .27))
def plate(P, q):
    """잎 모양 등판까지의 거리와 그 안의 자리(가로 u, 세로 v)"""
    c, W, D, w, L = q; x, y, z = P[0], P[1] - c[1], P[2] - c[2]; v = (y * D[1] + z * D[2]) / L; u = y * W[1] + z * W[2]; vv = np.clip(v, 0, 1)
    wd = w * np.sqrt(np.clip(1 - vv, 0, 1)) * (.86 + .75 * vv - .55 * vv * vv) + .004; e = np.clip(np.abs(u) / wd, 0, 1.2); th = .052 * (1 - .62 * vv) * (1 - .55 * e * e)
    d1 = np.maximum(np.abs(u) - wd, np.maximum(-.35 - v, v - 1) * L) * .75; return np.maximum(d1, np.abs(x) - th), u / wd, v
for q in PL:
    c, W, D, w, L = q; e = c + D * L; r = w + .05; sl, X = box(np.minimum(c, e) - [0, r, r], np.maximum(c, e) + [0, r, r], .08); sl = (slice(int((-.12 - LO[0]) / H), int((.12 - LO[0]) / H) + 1),) + sl[1:]; X = np.meshgrid(*[AX[i][sl[i]] for i in range(3)], indexing='ij', sparse=True); F[sl] = smin(F[sl], plate(X, q)[0].astype(np.float32), .035)
log('살 붙이기', N)

# ---------------------------------------------------------------- 껍질
g = vdb.FloatGrid(1.0); g.copyFromArray(F); g.transform = vdb.createLinearTransform(voxelSize=H)
P, Q = g.convertToQuads(isovalue=0.0); P = np.asarray(P) + LO; log('껍질', len(P), len(Q))
bpy.ops.wm.read_factory_settings(use_empty=True)
def obj(name, P, Q):
    m = bpy.data.meshes.new(name); P = np.asarray(P, np.float32); Q = np.asarray(Q); n = Q.shape[1]  # 도는 방향을 뒤집으면 안팎이 바뀌어 빛이 거꾸로 든다
    m.vertices.add(len(P)); m.vertices.foreach_set('co', np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).ravel()); m.loops.add(Q.size); m.loops.foreach_set('vertex_index', Q.astype(np.int32).ravel()); m.polygons.add(len(Q)); m.polygons.foreach_set('loop_start', np.arange(0, Q.size, n, dtype=np.int32)); m.polygons.foreach_set('use_smooth', np.ones(len(Q), bool)); m.update(calc_edges=True)
    o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o); return o
def verts(m):
    a = np.zeros(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', a); a = a.reshape(-1, 3); return np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
def norms(m):
    a = np.zeros(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('normal', a); a = a.reshape(-1, 3); return np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
def put(m, P): m.vertices.foreach_set('co', np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).astype(np.float32).ravel()); m.update()
def apply(o, kind, **k):
    bpy.context.view_layer.objects.active = o; o.select_set(True); d = o.modifiers.new('m', kind)
    for a, b in k.items(): setattr(d, a, b)
    bpy.ops.object.modifier_apply(modifier='m')
o = obj('body', P, Q); apply(o, 'SMOOTH', factor=.5, iterations=3)
o.data.materials.clear(); low = o.copy(); low.data = o.data.copy(); low.name = 'low'  # 가벼운 모델은 이 매끈한 껍질에서 줄인다
if STEP > 0: apply(o, 'SUBSURF', levels=1, render_levels=1)
P = verts(o.data).astype(np.float64); Nn = norms(o.data).astype(np.float64); log('촘촘한 껍질', len(P))

# ---------------------------------------------------------------- 세밀한 모양과 색
from mathutils import noise, Vector
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]
C = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]) ** 2.2
def fbm(P, f, n=2):
    o = np.zeros(len(P))
    for i in range(n): o += np.array([noise.noise(Vector(p)) for p in (P * f * 2 ** i + i * 7.3).tolist()]) * .5 ** i
    return o
def cells(P, f):
    a = np.array([noise.voronoi(Vector(p))[0][:2] for p in (P * f).tolist()]); return a[:, 0], a[:, 1] - a[:, 0]
def dist(P, name_or_chain):
    d = np.full(len(P), 9.0); X = P.T
    for C_ in name_or_chain:
        for i in range(len(C_) - 1): d = np.minimum(d, seg(X, C_[i], C_[i + 1]))
    return d
grp = lambda *n: [c for a, c, _, _ in PR if a in n]
s, a, ry = spine_at(P); x = np.abs(P[:, 0]); y, z = P[:, 1], P[:, 2]
dp = np.full(len(P), 9.0); pu = np.zeros(len(P)); pv = pu.copy()
for q in PL: d, u, v = plate(P.T, q); m = d < dp; dp = np.where(m, d, dp); pu = np.where(m, u, pu); pv = np.where(m, v, pv)
PM = S(.022, .004, dp) * S(-.02, .05, pv)                                   # 등판
dm = dist(P, [curve(MOUTH)]); head = S(.50, .92, z) * S(1.25, 1.75, y)
jl = (P - JP) @ JU; jf = (P - JP) @ JF                                        # 턱에서 본 높이와 앞뒤
n1 = fbm(P, 2.2); n2 = fbm(P, 9.0); log('무늬 재료')
c1, e1 = cells(P, 27.0); small = S(1.0, 1.25, z) * S(1.6, 1.8, y); sc = S(.02, .30, e1); log('비늘')
inm = np.maximum(np.maximum(S(.014, .002, dm), S(.05, .035, dm) * S(.20, .17, x) * S(1.42, 1.30, z)), S(.010, .002, dist(P, [curve(TONGUE)]))) * S(.95, 1.0, z) * S(.34, .30, x)                    # 입안
jw = np.interp(jf, [.0, .10, .26, .40, .52, .60], [.25, .27, .255, .22, .165, .05]); ju = Nn @ JU
inm = np.maximum(inm, S(.30, .55, ju) * S(jw + .03, jw - .01, x) * S(.02, .06, jl) * S(.30, .26, jl) * S(.05, .10, jf) * S(.49, .43, jf) * S(1.98, 1.90, y) * (y < 1.93))   # 입을 크게 벌리면 보이는 아래턱 안쪽
legd = dist(P, grp('leg', 'toe')); armd = dist(P, grp('arm'))
# 배와 턱의 크림색: 옆구리의 휘는 선, 턱은 아랫입술까지
be_b = (-.30 - a) * ry + .02 * np.sin(s * 5) + n2 * .012 - S(.12, -.02, legd - .02) * .14 * S(.35, .7, y) * 0
be_b = np.minimum(be_b, np.minimum(legd - .06, armd - .05))
lipl = np.interp(z, [.90, .97, 1.07, 1.24, 1.42, 1.7], [1.96, 1.935, 1.865, 1.765, 1.72, 1.735])                    # 입선의 높이
be_h = np.where(z > 1.0, lipl - y, (1.90 - y) * .8 - (1.0 - z) * .75) + n2 * .008
BE = S(-.014, .016, np.where(head > .5, be_h, be_b * (1 - head) + be_h * head)) * (1 - PM)
# 남색 줄무늬: 끝이 뾰족한 붓자국. 등에서 옆구리로 두 줄이 엇갈린다
st = np.full(len(P), -1.0); wob = n2 * .008 + n1 * .022
for i, b in enumerate(np.arange(.34, SLEN - .30, .33)):
    for lo_, hi_, off, w in ((.16, 1.25, 0, .088), (9, 10, 0, 0)):
        t = np.clip((a - lo_) / (hi_ - lo_), 0, 1); w0 = w * (.55 + .45 * math.sin(min(1, b / 1.1) * 1.57)) * (1 + .18 * math.sin(i * 5.1 + off * 40)); prof = np.sin(np.pi * np.clip(t * .86 + .07, 0, 1)) ** .7 * (.55 + .6 * t); out = np.maximum(lo_ - a, 0) * ry * 3
        st = np.maximum(st, w0 * prof - .008 - np.abs(s - b - off + (a - .5) * .11 + wob) - out)
st = np.where((head > .3) | (np.minimum(legd, armd) < -.01), -1, st)
for y0, w, zc in ((.72, .044, -.05), (.56, .038, -.09)):  # 다리 바깥쪽
    st = np.maximum(st, np.where(legd < .03, w * S(-.2, .75, Nn[:, 0] * np.sign(P[:, 0])) - .010 - np.abs(y - y0 - (z - zc) * .35 + wob), -1))
for zc, w, l in ((.93, .042, .20), (.80, .046, .24)):       # 콧등과 정수리
    st = np.maximum(st, np.where((y > 1.9) & (z > .7), w * np.sqrt(np.clip(1 - (x / l) ** 2, 0, 1)) - .006 - np.abs(z - zc + x * .35 + wob * .6), -1))
for i, (yy, zz, l) in enumerate(()):              # 목덜미 옆
    st = np.maximum(st, .036 - np.hypot((y - yy + (z - zz) * .25) * 1.0, (z - zz) * .3) + wob * .4 - np.where(x < .1, 1, 0))
ST = S(-.004, .008, st) * (1 - BE) * (1 - PM) * (1 - inm)
# 주름과 근육, 비늘
rib = np.where(head > .5, 0, 1) * BE * S(.25, .9, s) * S(-.25, -.6, a)
h = -.0022 * rib * S(.2, 1, np.cos(s * 2 * np.pi / .17))
smile = np.array([[.29, 1.86, 1.07, .008, .008], [.325, 1.92, .985, .008, .008], [.335, 1.975, .94, .006, .006], [.33, 2.01, .925, .003, .003]]); smd = np.minimum(dist(P, [curve(smile)]), dist(P, [curve(smile * [-1, 1, 1, 1, 1])])); SM = S(.022, .002, smd); h -= .006 * SM - .002 * S(.075, .03, smd) * S(.02, .04, smd)   # 볼까지 올라간 웃는 주름
neck = S(1.9, 2.3, s) * S(2.95, 2.5, s) * (1 - head); h -= .0 * neck * S(.55, 1, np.sin(s * 2 * np.pi / .135 + a * 1.2 + n1 * 1.5)) * S(-.9, -.1, a) * S(1.05, .5, a)
h -= .012 * S(.05, .0, np.abs(legd - .035)) * S(.6, .8, y) * S(1.15, .95, y) * 0
for r0 in (1.24, 1.42): h -= .0 * S(.014, .0, np.abs(np.hypot((y - EYE[1]) * 1.05, z - EYE[2]) - ER * r0)) * S(2.08, 1.98, y) * S(.15, .22, x)   # 눈 밑 주름
for i in range(3): h -= .0 * S(.012, 0, np.abs(z - 1.50 + i * .055 + (y - 2.05) * .3)) * S(2.02, 2.1, y) * S(.27, .1, x)              # 콧등 주름
h += (.0011 * (sc - .5) + .0003 * n2) * (1 - PM) * (1 - inm) * np.where(small > .5, .8, 1) * (1 - .55 * BE) + .002 * n1 * (1 - PM) * (1 - inm)
vein = np.abs(((pu * 2.3 + pv * 2.6 * np.sign(pu)) % 1) - .5) * 2; h += PM * (.006 * S(.0, .5, vein) - .006 + .012 * S(.16, .0, np.abs(pu)) + .003 * n2)
P2 = P + Nn * h[:, None]; put(o.data, P2); Nn = norms(o.data); log('밀어 넣기')
teal, deep, light, navy, cream, creamD = map(C, ('#2fb9a8', '#1c948f', '#74d8c2', '#1b4c72', '#fbe8c0', '#e8c48c'))
up = S(-.6, .8, Nn[:, 1] + n1 * .5); col = mix(mix(np.broadcast_to(deep, P.shape), teal, up), light, S(.3, 1.1, n1 * .45 + Nn[:, 1] * .4 + .25) * .5)
col = mix(col, cream * (1 + .1 * n1[:, None]), BE); col = mix(col, creamD, BE * S(.1, -.9, Nn[:, 1]) * .55 + BE * S(.45, 0, sc) * .04)
col = mix(col, mix(np.broadcast_to(navy, P.shape), C('#23627f'), S(-.2, .6, n1 + n2 * .6) * .6), ST * .93)
col = mix(col, col * .80, S(.4, .0, sc) * .38 * (1 - BE)); col = mix(col, col * 1.08 + .004, S(.55, 1, sc) * S(.1, .5, n2) * .5)
pc = mix(mix(np.broadcast_to(C('#f56a2a'), P.shape), C('#ffa04a'), S(.05, .75, pv + n2 * .1)), C('#ffc56a'), S(.62, 1.02, pv + np.abs(pu) * .22) * .8); pc = mix(pc, pc * .78, S(.35, 0, vein) * .5); col = mix(col, pc, PM)
tg = S(.02, .004, dist(P, [curve(TONGUE)])); gum = mix(mix(mix(np.broadcast_to(C('#7a2430'), P.shape), C('#b8434a'), S(1.08, 1.6, z)), C('#c2554c'), S(-.01, .03, dm) * .7), mix(np.broadcast_to(C('#ee7f7c'), P.shape), C('#ffa79b'), S(.3, 1, Nn[:, 1])) * (1 - .25 * S(.012, .0, x))[:, None] * (.7 + .3 * S(1.0, 1.35, z))[:, None], tg); col = mix(col, gum, inm)
nost = np.full(len(P), 9.0)
for sx in (1, -1): nost = np.minimum(nost, dist(P, [np.array([[sx * .115, 2.095, 1.535, .021, .026], [sx * .108, 2.085, 1.49, .018, .02]])]))
col = mix(col, C('#17596a'), S(.016, .002, nost) * .95); col = mix(col, C('#1c5560'), SM * .6 * (1 - BE))
lip = S(.02, .004, np.abs(dm - .034)) * S(1.02, 1.12, z) * (1 - inm) * S(.02, .10, dm + .07); col = mix(col, C('#12505a'), lip * np.where(BE > .3, 0, .7))
sock = np.linalg.norm(np.stack([x, y, z], 1) - EYE, axis=1); col = mix(col, C('#0f4450'), S(ER * 1.10, ER * 1.0, sock) * .8)
ac = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ac.data.foreach_set('color', np.concatenate([np.clip(col, 0, 1), np.ones((len(P), 1))], 1).astype(np.float32).ravel()); log('색')

def mat(emit=False):
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; out = t.nodes.new('ShaderNodeOutputMaterial'); b = t.nodes.new('ShaderNodeEmission' if emit else 'ShaderNodeBsdfPrincipled')
    t.links.new(a.outputs[0], b.inputs[0]);
    if not emit: b.inputs['Roughness'].default_value = .55
    t.links.new(b.outputs[0], out.inputs[0]); return m
o.data.materials.append(mat())
# 이빨과 발톱: 격자에서 잇몸 자리를 찾아 심는다
def val(p): i = np.clip(((p - LO) / H).round().astype(int), 0, N - 1); return F[tuple(i)]
def march(p, d, n=60, st=.006):
    p = np.array(p, float); d = np.array(d, float)
    for _ in range(n):
        if val(p) < 0: return p
        p = p + d * st
    return None
def cone(p, d, l, r, bend=(0, 0, 0), seg_=9):
    d = np.array(d, float); d /= np.linalg.norm(d); CONES.append([*np.round(p, 4).tolist(), *np.round(d, 3).tolist(), round(l, 4), round(r, 4), bend[1]]); u = np.cross(d, [0, .3, 1]); u /= np.linalg.norm(u); v = np.cross(d, u); V, Fc = [], []; R = [(-.35, .9), (0, 1), (.35, .84), (.68, .52), (.9, .22)]
    for t, k in R:
        for i in range(seg_): w = i / seg_ * 2 * math.pi; V.append(np.array(p) + d * l * t + np.array(bend) * l * max(0, t) ** 2 + (u * math.cos(w) + v * math.sin(w)) * r * k)
    V.append(np.array(p) + d * l + np.array(bend) * l); 
    for j in range(len(R) - 1):
        for i in range(seg_): a_, b_ = j * seg_ + i, j * seg_ + (i + 1) % seg_; Fc += [(a_, a_ + seg_, b_ + seg_), (a_, b_ + seg_, b_)]
    k = (len(R) - 1) * seg_
    for i in range(seg_): Fc.append((k + i, len(V) - 1, k + (i + 1) % seg_))
    return np.array(V), np.array(Fc)
CONES = []; HARD = []  # (점, 면, 뼈)
for sx in (1, -1):
    for q, l in ((.34, .046), (.86, .066), (1.40, .044)):
        g_ = np.array([sx * .25 * math.sin(min(q, 1.57)), 1.67, 1.345 + .165 * math.cos(q)]); p = march(g_, (0, 1, 0))
        if p is not None: HARD.append((*cone(p + [0, .012, 0], (sx * .06, -1, .05), l, .028 if l < .06 else .034), 'head'))
    for q, l in ((.75, .044),):
        g_ = JP + JF * (.40 + .15 * math.cos(q)) + JU * .32 + np.array([sx * .205 * math.sin(q), 0, 0]); p = march(g_, -JU)
        if p is not None: HARD.append((*cone(p - JU * .010, JU + [sx * .05, 0, 0], l, .027), 'jaw'))
    for i in (-1, 0, 1): HARD.append((*cone([sx * (.355 + i * .148), .062, .088 - abs(i) * .03], (sx * i * .3, -.16, 1), .088, .046, (0, -.10, 0)), 'b%st' % 'LR'[sx > 0]))
    for i in (-1, 1): HARD.append((*cone([sx * (.362 + i * .048), .965, .785], (sx * i * .2, -.5, .85), .06, .024, (0, -.2, 0)), 'a%s' % 'LR'[sx > 0]))
log('이빨과 발톱', len(HARD))
hard = []
for V, Fc, b_ in HARD:
    q = obj('h', V, Fc); t = np.linalg.norm(V - V[:9].mean(0), axis=1); t /= t.max(); c = mix(np.broadcast_to(C('#caa062'), V.shape), C('#fdf3d8'), S(.1, .75, t)); k = q.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); k.data.foreach_set('color', np.concatenate([c, np.ones((len(V), 1))], 1).astype(np.float32).ravel()); q.data.materials.append(o.data.materials[0]); hard.append(q)
def eyes():
    for sx in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=160, ring_count=90, radius=ER, location=(sx * EYE[0], -EYE[2], EYE[1])); e = bpy.context.object; bpy.ops.object.shade_smooth(); p = verts(e.data) / ER; g = np.array([sx * .70, .10, .70]); g /= np.linalg.norm(g); q = np.arccos(np.clip(p @ g, -1, 1)); c = mix(np.broadcast_to(C('#fbf5e6'), p.shape), C('#4a1c08'), S(.70, .66, q)); c = mix(c, mix(np.broadcast_to(C('#e9851c'), p.shape), C('#ffd25a'), S(.1, -.5, p[:, 1])), S(.64, .60, q)); c = mix(c, C('#120a0a'), S(.36, .33, q)); hl = np.array([sx * .5, .48, .72]); hl /= np.linalg.norm(hl); c = mix(c, C('#ffffff'), S(.17, .13, np.arccos(np.clip(p @ hl, -1, 1))))
        k = e.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); k.data.foreach_set('color', np.concatenate([c, np.ones((len(p), 1))], 1).astype(np.float32).ravel()); e.data.materials.append(mat())

def shot(name, eye, at, fov=.7, size=600):
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); s.collection.objects.link(co); s.camera = co; c.angle = fov
    from mathutils import Vector
    e, t = Vector((eye[0], -eye[2], eye[1])), Vector((at[0], -at[2], at[1])); co.location = e; co.rotation_euler = (t - e).to_track_quat('-Z', 'Y').to_euler()
    s.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in ENG else 'BLENDER_EEVEE_NEXT'; s.view_settings.view_transform = 'Standard'
    s.render.resolution_x = s.render.resolution_y = size; s.render.film_transparent = True; s.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
ENG = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] or ['BLENDER_EEVEE']
def light():
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .75, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .75
    for e, c, r in ((3.6, (1, .9, .72), (.75, 0, -.7)), (1.0, (.6, .8, 1), (1.0, 0, 2.3))):
        l = bpy.data.lights.new('l', 'SUN'); l.energy = e; l.color = c; l.angle = .1; q = bpy.data.objects.new('l', l); q.rotation_euler = r; bpy.context.collection.objects.link(q)
if STEP < 2:
    eyes(); light(); shot('g-a', (-2.6, 2.1, 4.0), (0, 1.15, -.05)); shot('g-s', (-5, 1.7, .1), (0, 1.2, -.05), .8, 500); shot('g-f', (1.9, 2.05, 3.1), (0, 1.88, 1.1), .52)

# ---------------------------------------------------------------- 굽기: 세밀한 모습을 가벼운 모델의 그림으로 옮긴다
if STEP >= 2:
    import json
    bpy.ops.object.select_all(action='DESELECT'); D = bpy.context
    def active(q): bpy.ops.object.select_all(action='DESELECT'); q.select_set(True); D.view_layer.objects.active = q
    D.collection.objects.link(low); active(low); apply(low, 'DECIMATE', ratio=13000 / (len(low.data.polygons) * 2), use_symmetry=False)
    active(low); nb = len(low.data.vertices)
    # 이빨과 발톱은 작고 매끈해서 굽지 않는다. 자리만 넘겨 게임에서 바로 만든다
    for q in hard: bpy.data.objects.remove(q)
    active(low); bpy.ops.object.shade_smooth(); log('줄이기', len(low.data.vertices), len(low.data.polygons))
    # 얼굴은 그림에서 넓게 차지하도록 펴기 전에 부풀리지 않고, 편 뒤 조각별로 키운다
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.uv.smart_project(angle_limit=math.radians(68), island_margin=.002, area_weight=0); bpy.ops.object.mode_set(mode='OBJECT')
    m = low.data; uv = np.zeros(len(m.loops) * 2, np.float32); m.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); li = np.zeros(len(m.loops), np.int32); m.loops.foreach_get('vertex_index', li); V = verts(m); tri = np.arange(len(li)).reshape(-1, 3)
    par = {}  # 이어진 조각 찾기: 같은 점, 같은 uv 면 한 조각
    key = {}; pid = np.zeros(len(li), np.int64)
    for i, (v, u) in enumerate(zip(li.tolist(), np.round(uv * 1e5).astype(int).tolist())): pid[i] = key.setdefault((v, *u), len(key))
    root = list(range(len(key)))
    def find(a):
        while root[a] != a: root[a] = root[root[a]]; a = root[a]
        return a
    for t in tri: a_, b_, c_ = (find(int(pid[i])) for i in t); root[b_] = a_; root[c_] = a_
    isl = np.array([find(int(p)) for p in pid])
    for k in np.unique(isl): w = isl == k; c = V[li[w]].mean(0); uv[w] = (uv[w] - uv[w].mean(0)) * (1.55 if c[2] > .82 and c[1] > 1.4 else 1) + uv[w].mean(0)
    m.uv_layers[0].data.foreach_set('uv', uv.ravel()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.004, rotate=True, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); log('펴기', len(np.unique(isl)))
    sc_ = D.scene; sc_.render.engine = 'CYCLES'; sc_.cycles.device = 'CPU'; TS = 1024
    try:
        pr = D.preferences.addons['cycles'].preferences; pr.compute_device_type = 'CUDA'; pr.get_devices(); [setattr(d_, 'use', d_.type == 'CUDA') for d_ in pr.devices]; sc_.cycles.device = 'GPU'
    except Exception as e: log('그래픽 칩 없이 굽기', e)
    lm = bpy.data.materials.new('low'); lm.use_nodes = True; tn = lm.node_tree.nodes.new('ShaderNodeTexImage'); lm.node_tree.nodes.active = tn; m.materials.clear(); m.materials.append(lm)
    m.polygons.foreach_set('material_index', np.zeros(len(m.polygons), np.int32))
    o.data.materials.clear(); o.data.materials.append(mat(True)); o.data.polygons.foreach_set('material_index', np.zeros(len(o.data.polygons), np.int32))
    if not D.scene.world: D.scene.world = bpy.data.worlds.new('w')
    IM = {}
    for kind, sp, smp in (('EMIT', 1, 2), ('NORMAL', 0, 2), ('AO', 0, 48)):
        im = bpy.data.images.new(kind, TS, TS, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; tn.image = im; sc_.cycles.samples = smp; sc_.world.light_settings.distance = .35
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); low.select_set(True); D.view_layer.objects.active = low
        bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=.03, max_ray_distance=.07, margin=10, normal_space='OBJECT'); a_ = np.zeros(TS * TS * 4, np.float32); im.pixels.foreach_get(a_); IM[kind] = a_.reshape(TS, TS, 4)[::-1, :, :3]; log('굽기', kind)
    # 뼈 비율: 가까운 살의 뼈를 섞는다
    WV = V; bones = json.load(open(__file__.replace('sculpt.py', 'bones30.json')))['order']; WT = np.zeros((len(V), len(bones))); DB = np.full(len(V), 9.0); acc = []
    for nm, C_, R_, n in PR:
        for i in range(len(C_) - 1):
            j = min(n - 2, i // 5) if n > 1 else 0; f = (i % 5 + .5) / 5; w = np.zeros(len(bones))
            for r_, g_ in ((R_[j], 1 - f), (R_[min(j + 1, n - 1)], f)):
                for b_, v_ in r_.items(): w[bones.index(b_)] += v_ * g_
            acc.append((seg(V.T, C_[i], C_[i + 1]), w))
    DM = np.stack([d for d, _ in acc]); BW = np.stack([w for _, w in acc]); mn = DM.min(0); E_ = np.exp(-(DM - mn) / .02); E_ /= E_.sum(0); WT = E_.T @ BW
    e = np.zeros(len(m.edges) * 2, np.int32); m.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); dg = np.ones(len(V)); np.add.at(dg, e.ravel(), 1)
    for _ in range(3): T_ = WT.copy(); np.add.at(T_, e[:, 0], WT[e[:, 1]]); np.add.at(T_, e[:, 1], WT[e[:, 0]]); WT = T_ / dg[:, None]
    pl = np.full(len(V), 9.0)
    for q in PL: pl = np.minimum(pl, plate(V.T, q)[0])
    m.uv_layers[0].data.foreach_get('uv', (u_ := np.zeros(len(m.loops) * 2, np.float32))); m.loops.foreach_get('vertex_index', li)
    # 멀리서 볼 때 쓰는 더 가벼운 모습. 뼈 비율은 가장 가까운 점에서 옮긴다
    far = low.copy(); far.data = low.data.copy(); D.collection.objects.link(far); active(far); apply(far, 'DECIMATE', ratio=.36); f = far.data; fv = verts(f); near = np.concatenate([np.linalg.norm(fv[i:i + 400, None] - V[None], axis=2).argmin(1) for i in range(0, len(fv), 400)])
    fi = np.zeros(len(f.loops), np.int32); f.loops.foreach_get('vertex_index', fi); fu = np.zeros(len(f.loops) * 2, np.float32); f.uv_layers[0].data.foreach_get('uv', fu); assert len(fi) == 3 * len(f.polygons)
    np.savez(OUT + '/low.npz', l_V=fv, l_N=norms(f), l_uv=fu.reshape(-1, 2), l_li=fi, l_W=WT[near], V=V, N=norms(m), uv=u_.reshape(-1, 2), li=li, W=WT, col=IM['EMIT'], nrm=IM['NORMAL'], ao=IM['AO'], bones=np.array(bones), cones=json.dumps([[b_, *c_] for (_, _, b_), c_ in zip(HARD, CONES)]), JA=JA, EYE=EYE, ER=ER)
log('끝')
