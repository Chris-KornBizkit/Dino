"""주인공 여섯 명의 몸집, 옷, 머리, 색.

윗몸 높이는 골반 .62, 어깨 K['sh'] 를 기준으로 적는다. 키에 맞춰 통째로 옮기는 일은 human.py 가 한다.
K: h 골반 높이, a·b·c 허벅지·정강이·발목, sh·sw 어깨 높이와 너비, ua·fa 위팔과 아래팔, hd 머리 자리, lx 다리 사이, nk 목 두께, cy·cz 망토 자리
"""
import math
import numpy as np
from kit import S, mix, C, tri, smin
PI = math.pi; TAU = 2 * PI; CR = '#f4e6c6'
def body(h, a, b, c, sh, sw, ua, fa, hd, lx, nk, cy=None, cz=-.085): return dict(h=h, a=a, b=b, c=c, sh=sh, sw=sw, ua=ua, fa=fa, hd=hd, lx=lx, nk=nk, cy=cy or sh + .05, cz=cz)
PEOPLE = {
    'boy': dict(h=1.58, top=1.76, head=1.1, knot=[.17, .29, -.1], face=dict(cheek=.176, chin=.046), K=body(.565, .258, .25, .058, .905, .155, .14, .165, .99, .092, .05), hand=1.18),
    'girl': dict(h=1.54, top=1.7, head=1.1, knot=[0, .3, -.17], face=dict(cheek=.176, chin=.034, ear=.88), K=body(.565, .258, .25, .058, .9, .135, .14, .16, .985, .082, .042), hand=1.05, line='#3a1420'),
    'strong': dict(h=1.76, top=1.9, head=1.02, knot=[0, .43, -.06], face=dict(cheek=.176, chin=.07), K=body(.72, .33, .328, .062, 1.05, .245, .2, .215, 1.15, .118, .078, 1.09, -.15), hand=1.5, line='#2a1410'),
    'mid': dict(h=1.68, top=1.82, head=1.0, knot=[.02, .2, -.2], face=dict(cheek=.166, chin=.044), K=body(.7, .322, .318, .06, 1.02, .172, .185, .2, 1.115, .09, .05, 1.06, -.09), hand=1.2, line='#2e1a12'),
    'lady': dict(h=1.74, top=1.86, head=.94, knot=[0, .36, -.16], face=dict(cheek=.158, chin=.03, ear=.85), K=body(.79, .365, .363, .062, 1.0, .128, .19, .195, 1.105, .074, .036, 1.03, -.075), hand=.98, line='#3a1418'),
    'maid': dict(h=1.64, top=1.78, head=1.0, knot=[.14, .07, .035], face=dict(cheek=.168, chin=.034, ear=.88), K=body(.68, .312, .308, .06, .985, .135, .17, .18, 1.075, .08, .04, 1.02, -.08), hand=1.02, line='#3a2214'),
}
NAMES = ('B', 'K', 'H', 'head', 'cap', 'scalp', 'lock', 'tuft', 'band', 'feather', 'ribbon', 'barrel', 'fur', 'fist', 'arm', 'leg', 'boot', 'tooth', 'cord', 'ell', 'rng', 'HC', 'HR', 'hs', 'bind', 'curve', 'seg', 'skull')
def dress(who, G): globals().update({k: G[k] for k in NAMES}); globals()['dress_' + who]()
legw = lambda p, y=.62: (lambda q, s: {'body': 1 - q, 'lR': q * s, 'lL': q * (1 - s)})(.6 * float(S(y, y - .13, p[1])), float(S(-.07, .07, p[0])))

# ---------------------------------------------------------------- 여럿이 함께 쓰는 조각
def cape(L, top, bot, col, n=9, fold=.014, jag=.035, back=.16, side=0, lift=.02, teeth=9, wrap=.075):
    """등에 두른 천. 끝은 뾰족뾰족하게 해졌다"""
    def fn(u, v):
        cy, cz = K['cy'] + K['h'] - .62, K['cz']; x = (u - .5) * 2; w = top + (bot - top) * v ** .8; y = cy + lift - L * v - .03 * x * x * (1 - v) - jag * np.where(v > .93, tri(u * teeth), 0) * v; z = cz - .02 - back * v ** .85 + (wrap + .05 * v) * np.abs(x) ** 2.2 + fold * np.sin(u * PI * 5.5 + .6) * (v ** .7); return np.stack([x * w + side * v * v, y, z], 1)
    B.sheet(fn, col, {'cape': 1}, .012, teeth * 2, n)
def capecol(a, b, c, y0=.7, y1=.9, n=12):
    def f(u, v): q = np.broadcast_to(C(a), (len(u), 3)) * (.78 + .32 * v)[:, None]; k = S(y0, y0 + .005, v) * S(y1, y1 - .005, v); z = tri(u * n) * .5 + .25; q = mix(q, C(b), k * S(.02, .06, np.abs((v - y0) / (y1 - y0) - z) - .1) * .95); q = mix(q, C(b), np.clip(S(.012, .006, np.abs(v - y0 + .015)) + S(.012, .006, np.abs(v - y1 - .015)), 0, 1)); return mix(q, C(c), S(.945, .97, v) * .8)
    return f
def ribcol(a, b): return lambda u, v: mix(np.broadcast_to(C(a), (len(u), 3)) * (.86 + .2 * u)[:, None], C(b), S(.44, .5, tri(v * 7 + .5 * tri(u))) * S(.42, .36, np.abs(u - .5)) * .92)
def spikes(rows, wind, seed=3, left=.35):
    """뻗친 머리: 줄마다 [개수, 머리 위에서의 각, 비워 둘 앞쪽 각, 길이, 굵기, 들림, 처짐]. 바람 반대쪽은 덜 날린다"""
    r = np.random.default_rng(seed)
    for n, th, a0, L, rr, lift, droop in rows:
        for i in range(n): az = a0 + (TAU - 2 * a0) * (i + .5) / n + r.uniform(-.09, .09); s = math.sin(az) * math.sin(th); k = left + (1 - left) * float(S(-.35, .35, s)); tuft(az, th + r.uniform(-.07, .07), L * r.uniform(.84, 1.2) * (.82 + .18 * k), rr * r.uniform(.86, 1.12), (wind[0] * (k if wind[0] * s < 0 else 1), wind[1], wind[2]), droop + (1 - k) * .3, lift)
def crown(n, end, r=.042, a0=.8, o=.03, dx=0, seed=6, flip=.0):
    """정수리에서 가지런히 빗어 내린 머리"""
    q = np.random.default_rng(seed); B.field('hair', 'head', lambda x, y, z: ell(HC + [0, .152, -.008], [.135, .09, .135])(x / hs, y / hs, z / hs) * hs, [-.15 * hs, .25 * hs, -.17 * hs], [.15 * hs, .5 * hs, .14 * hs], k=.012)
    for i in range(n): az = a0 + (TAU - 2 * a0) * i / (n - 1); u = q.uniform(-.06, .06); e = end + q.uniform(-.1, .1); lock([scalp(az, .1, .004), scalp(az + dx * .3, .45, o), scalp(az + dx * .6 + u, .9, o * 1.25), scalp(az + dx + u, 1.35, o * 1.1), scalp(az + dx * 1.2 + u * 2, e, o * .7 + flip)], r * q.uniform(.92, 1.12), prof=(.55, .95, 1.05, 1, .8), seg=1)
def bangs(L, r=.035, t0=.22, base=.95, o=.052, end=.034, m='hair'):
    """앞머리: [옆 각, 내려오는 정도, 옆으로 쏠림, 굵기]"""
    for az, th, dx, l in L: lock([scalp(az * .5, t0, .02), scalp(az * .85, t0 + .4, .05), scalp(az, base, o), scalp(az + dx * 2, th + .12, end)], r * l, prof=(.7, 1.05, .9, .45), m=m)
def drape(L, r=.034, out=.03, th=.55, bone='head', curl=0, w=None):
    """늘어뜨린 머리: [옆 각, 길이, 굵기, 끝의 옆 흐름]"""
    for az, ln, q, dx in L:
        a, b, c = scalp(az, th, .012), scalp(az, 1.1, .03), scalp(az, 1.55, .032); d = np.array([math.sin(az), 0, math.cos(az)]); P = [a, b, c]
        for t in (.35, .7, 1): P.append(c + [dx * t * t, -ln * t, 0] + d * (out * math.sin(t * PI * .8) - curl * t * t))
        lock(P, r * q, bone, (.6, .9, 1, .95, .7), w=w)
def tail(L, w, r, up=.05, back=.12, n=7, wave=.03, side=0, seed=2):
    """뒤로 묶은 머리 (pony 뼈)"""
    q = np.random.default_rng(seed); k = np.array(H['knot'])
    for i in range(n):
        a = i / n * TAU + .3; dx, dz = math.cos(a), math.sin(a); l = L * q.uniform(.82, 1.05); P = [k, k + [dx * w * .5, up, -back * .5 + dz * w * .3]]
        for t in (.25, .5, .75, 1): P.append(k + [dx * w * (1 - t * .45) + side * t + math.sin(t * 5 + 1) * wave, up - l * t ** 1.15, -back * (1 + .45 * math.sin(t * 2.4)) + dz * w * (.8 - .4 * t)])
        lock(P, r * q.uniform(.88, 1.1), 'pony', (.55, .95, 1, .95, .7, .5))
def necklace(y, rx, rz, z0, drop, teeth, m='bone', big=.075, cordm='leather', bead='bead', step=.034):
    cord([[math.sin(a) * rx, y - drop * (.5 + .5 * math.cos(a)), z0 + math.cos(a) * rz] for a in np.linspace(-1.35, 1.35, 9)], .006, cordm); zf = z0 + rz + .002
    for i in range(-teeth, teeth + 1): L = big if i == 0 else big * (.62 - .06 * abs(i)); tooth([i * step, y - drop + abs(i) * .006, zf - abs(i) * .004], [i * .1, -1, .14], L, .0165 if i == 0 else .0115, m)
    for i in range(-teeth, teeth): B.add(bead, 'body', [[(i + .5) * step, y - drop + .004, zf - .002, .011, .011]], .002, None, 1)
def ring(y, R, r, m, bone='body', k=.003, w=None, mirror=False): B.add(m, bone, [[R[0] + math.sin(a) * R[2], y, R[1] + math.cos(a) * R[3], r, r] for a in np.linspace(0, TAU, 15)], k, w, 3, mirror)
def boxbag(c0, th, size, flap=True, m='bag', fl='flap', tuftn=10):
    """허리에 멘 가방"""
    c0 = np.array(c0, float); ct, sn = math.cos(th), math.sin(th); sx, sy, sz = size; BAG.clear(); BAG.update(c=c0, ct=ct, sn=sn)
    def loc(x, y, z): x, y, z = x - c0[0], y - c0[1], z - c0[2]; return x * ct + z * sn, y, -x * sn + z * ct
    def box(sx, sy, sz, r): return lambda x, y, z: (lambda q: (lambda a, b, c: np.sqrt(np.maximum(a, 0) ** 2 + np.maximum(b, 0) ** 2 + np.maximum(c, 0) ** 2) + np.minimum(np.maximum(a, np.maximum(b, c)), 0) - r)(np.abs(q[0]) - sx + r, np.abs(q[1]) - sy + r, np.abs(q[2]) - sz + r))(loc(x, y, z))
    lo, hi = c0 - .13, c0 + .13; B.field(m, 'body', box(sx, sy, sz, .024), lo, hi, k=.004)
    if flap: B.field(fl, 'body', lambda x, y, z: np.maximum(box(sx + .006, sy + .004, sz + .006, .022)(x, y, z), -(loc(x, y, z)[1] + .002 + .02 * np.cos(loc(x, y, z)[0] * 18))), lo, hi, k=.002)
    q = np.random.default_rng(9); ax, av = np.array([ct, 0, sn]), np.array([-sn, 0, ct]); g = 1 if (av @ [c0[0], 0, c0[2]]) > 0 else -1
    for i in range(tuftn): u = (i / (tuftn - 1) - .5) * 2 * (sx - .006); p = c0 + ax * u + av * sz * g + [0, -.004 - .02 * math.cos(u * 18), 0]; e = av * g * .012; B.add('fur', 'body', [[*p, .013, .013], [*(p + e + [0, -.014, 0]), .011, .011], [*(p + e + ax * q.uniform(-.01, .01) + [0, -.036, 0]), .0035, .0035]], .003, None, 2)
BAG = {}
def flower(p, n, r, m='petal', c='gold', bone='head'):
    """머리에 꽂는 꽃"""
    p, n = np.array(p, float), np.array(n, float); n /= np.linalg.norm(n); a = np.cross(n, [0, 1, .2]); a /= np.linalg.norm(a); b = np.cross(n, a)
    for i in range(5): t = i / 5 * TAU; d = a * math.cos(t) + b * math.sin(t); lock([p, p + d * r * .55 + n * r * .16, p + d * r + n * r * .3, p + d * r * 1.12 + n * r * .3], r * .42, bone, (.6, 1, .95, .6), m=m, k=.002)
    B.add(c, bone, [[*((p + n * r * .22) * hs), r * .26 * hs, r * .26 * hs]], .002, None, 1)
def leaf(p, d, L, wd, col='#5f9b45', bone='head', bend=.2): feather(p, d, L, wd, bend, (col, col, '#a7cc62', 3), bone, (.4, .5, .8))
def capelet(rows, m, w=None): barrel(m, 'body', rows, w, r=.012, k=.004)
def neckroll(y, rx, rz, z, r, m='scarf'):
    for dy, a, b, t, q, zz in ((.03, .82, .84, .035, 1, 0), (0, 1, 1, .05, .95, 0), (.04, .73, .75, -.02, .84, -.01)): cord([[math.sin(v) * rx * a, y + dy - t * math.cos(v) * .6 + .006 * math.sin(v * 3), z + zz + math.cos(v) * rz * b] for v in np.linspace(0, TAU, 17)], r * q, m, .008)
def bracers(y0, y1, r, m='bracer', cuff=True, n=2):
    barrel(m, 'eR', [[y0, 0, .005, r * .86, r * .92], [(y0 + y1) / 2, 0, .004, r * .95, r], [y1, 0, .003, r * 1.05, r * 1.1]], r=.006, mirror=True)
    if cuff: fur('eR', [0, .003, r, r * 1.05], y1 + .012, 14, .036 * r / .055, .0155 * r / .055, .75, None, True, seed=7)
    for i in range(n): ring(y0 + (y1 - y0) * (.25 + .42 * i), [0, .004, r * 1.02, r * 1.07], .006, 'lace', 'eR', .002, None, True)

# ---------------------------------------------------------------- 소년: 대표 그림의 주인공
def dress_boy():
    head(); cap(); spikes([(5, .25, 0, .22, .04, .95, 0), (9, .62, .3, .24, .042, .92, 0), (12, 1.0, .85, .245, .04, .88, 0), (12, 1.38, 1.25, .235, .037, .82, .1), (11, 1.75, 1.5, .21, .034, .76, .3), (9, 2.1, 1.85, .17, .03, .62, .55)], (.42, .16, -.5))
    bangs([(-.98, 1.12, -.07, 1), (-.7, 1.22, -.05, .9), (-.42, 1.06, .03, .95), (-.15, 1.24, .05, .95), (.1, 1.12, -.05, 1), (.36, 1.25, .04, .9), (.64, 1.12, .06, 1), (.95, 1.18, .09, 1)], .033)
    for s in (1, -1):
        for q, l in ((1.2, 0), (1.42, .035)): lock([scalp(s * q, .85, .012), scalp(s * q, 1.2, .024), scalp(s * q, 1.5, .02), scalp(s * (q + .04), 1.78 - l, .022)], .026)
    band(.292, .029, .1); k = H['knot']; B.add('band', 'head', [[*(np.array(k) * hs + [.006, 0, 0]), .03, .03]], .006, None, 1); zz = ribcol
    ribbon([k, [k[0] + .07, k[1] + .035, k[2] - .06], [k[0] + .15, k[1] - .01, k[2] - .13], [k[0] + .25, k[1] + .02, k[2] - .17], [k[0] + .36, k[1] - .02, k[2] - .22]], .027, zz('#e2702a', '#f6dcae')); ribbon([k, [k[0] + .05, k[1] - .03, k[2] - .06], [k[0] + .12, k[1] - .09, k[2] - .12], [k[0] + .2, k[1] - .09, k[2] - .18], [k[0] + .28, k[1] - .14, k[2] - .22]], .025, zz('#d4581f', '#f6dcae'))
    feather([.185, .3, -.02], [.62, 1, -.16], .34, .05, .16, ('#1f9fae', '#eef6ee', '#eef6ee', 4.5), side=(.6, -.3, .75)); feather([.195, .285, -.05], [1.05, .62, -.26], .33, .05, .16, ('#d8372c', '#f0623a', '#8e1f1c', 3), side=(.4, -.5, .8)); feather([.18, .305, .005], [.3, 1, -.2], .25, .042, .2, ('#f4ead2', '#e9d6b0', '#2b7f8c', 3), side=(.7, -.2, .7))
    arm(.057, .053, .047, .04); fist(H['hand']); leg(.072, .066, .057, .058); boot(-.1, .07, 1.12); fur('kR', [0, -.002, .068, .072], -.075, 15, .05, .021, .75, None, True, seed=1); fur('kR', [0, -.002, .073, .077], -.103, 16, .048, .019, .7, None, True, seed=2)
    barrel('tunic', 'body', [[.66, 0, .004, .158, .136], [.74, 0, .01, .16, .138], [.82, 0, .008, .157, .128], [.88, 0, 0, .146, .112], [.935, 0, -.004, .112, .09], [.965, 0, -.006, .075, .066]], r=.012); barrel('tunic', 'body', [[.545, 0, .004, .194, .17], [.6, 0, .004, .183, .16], [.66, 0, .004, .169, .147], [.7, 0, .006, .16, .139]], r=.01)
    fur('body', [0, .004, .188, .164], .548, 27, .042, .017, .55, legw, seed=3); fur('body', [0, .008, .161, .14], .7, 25, .036, .0155, .75, None, seed=4); fur('aR', [0, 0, .06, .066], -.012, 15, .04, .018, .85, lambda p: {'body': .35, 'aR': .65}, True, seed=5)
    shorts(.112, -.2); fur('lR', [.012, .003, .109, .11], -.197, 19, .042, .0175, .6, None, True, seed=6); bracers(-.142, -.045, .055); neckroll(.955, .112, .104, .012, .036); cape(.5, .15, .27, capecol('#cf2f28', '#f4e2bd', '#8e1c1a')); necklace(.925, .1, .126, .016, .068, 2)
    st = [[.075, .955, .06], [.055, .9, .115], [.0, .81, .147], [-.06, .72, .157], [-.13, .65, .133], [-.18, .6, .06]]; cord(st, .0155, 'leather'); cord([[a, b, -c] for a, b, c in st], .0145, 'leather'); B.add('gold', 'body', [[-.022, .768, .17, .022, .013]], .002, None, 1); boxbag([-.2, .59, .06], 1.0, (.078, .062, .036))
def shorts(r, end, m='pants', hip=None):
    q = hip or r * 1.32; barrel(m, 'body', [[.52, 0, 0, q * .9, q * .8], [.57, 0, 0, q, q * .86], [.64, 0, 0, q * .94, q * .8]], k=.02); barrel(m, 'lR', [[end, r * .11, .003, r, r], [end * .65, r * .09, .003, r * .95, r * .95], [0, 0, 0, r * .8, r * .85], [.04, 0, 0, r * .6, r * .68]], k=.02, r=.01, mirror=True)
def trousers(r0, r1, r2, m='pants', hip=None):
    a, b = K['a'], K['b']; q = hip or K['lx'] + r0 * .8; barrel(m, 'body', [[.53, 0, 0, q * .86, r0 * 1.3], [.58, 0, 0, q, r0 * 1.42], [.66, 0, 0, q * .95, r0 * 1.36]], k=.03)
    B.add(m, 'lR', [[0, .02, 0, r0, r0 * 1.08], [0, -a * .5, .004, (r0 + r1) / 2, (r0 + r1) / 2 * 1.06], [0, -a, .004, r1, r1 * 1.05], [0, -a - b * .35, -.004, r1 * .98, r1 * 1.08], [0, -a - b * .85, .002, r2, r2]], .02, [{'lR': 1}, {'lR': 1}, {'lR': .5, 'kR': .5}, {'kR': 1}, {'kR': 1}], 4, True)

# ---------------------------------------------------------------- 소녀: 소년의 짝. 옷 색이 소년과 서로 바뀌어 있다
def dress_girl():
    head(); cap(line=(.27, .06, .75, .66), th=.02); crown(17, 1.95, .045); drape([(s * a, l, 1, s * .01) for s in (1, -1) for a, l in ((1.22, .11), (1.5, .13), (1.8, .14), (2.1, .15), (2.4, .15), (2.7, .15), (2.98, .15))], .04, .03, 1.0, curl=.05)
    bangs([(-1.02, 1.34, -.05, 1), (-.72, 1.27, -.02, 1), (-.47, 1.23, .0, 1), (-.2, 1.21, .0, 1), (.07, 1.21, .0, 1), (.34, 1.22, .0, 1), (.62, 1.25, .02, 1), (.98, 1.34, .05, 1)], .036, end=.042)
    # 양갈래: 위로 묶은 통통한 두 다발. 머리에 붙어 함께 움직인다
    for s in (1, -1):
        p = np.array([s * .165, .37, -.06]); ring_ = np.array([s * .8, .62, -.1]); ring_ /= np.linalg.norm(ring_); B.add('band', 'head', [[*((p + ring_ * .004) * hs), .036, .036]], .003, None, 1)
        for i in range(7): a = i / 7 * TAU; d = np.array([0, math.cos(a), math.sin(a)]) * .035; q = p + ring_ * .03; lock([p, q + d * .9 + ring_ * .03, q + d * 1.5 + ring_ * .06 + [s * .02, -.035, 0], q + d * 1.2 + [s * .085, -.13, -.01], q + d * .5 + [s * .1, -.235 - .02 * math.cos(a), .0]], .031, prof=(.55, 1, 1, .7))
    band(.3, .021, .06, th=.017); flower([.222, .33, .115], [.8, .3, .75], .078); leaf([.235, .3, .08], [.5, -.75, .3], .1, .03)
    arm(.047, .044, .039, .034); fist(H['hand']); leg(.064, .058, .05, .053); boot(-.1, .064, 1.04); fur('kR', [0, -.002, .063, .067], -.078, 14, .05, .02, .75, None, True, seed=1); fur('kR', [0, -.002, .067, .071], -.105, 15, .046, .018, .7, None, True, seed=2)
    barrel('tunic', 'body', [[.66, 0, .004, .134, .116], [.74, 0, .006, .13, .115], [.82, 0, .008, .134, .116], [.88, 0, 0, .126, .1], [.935, 0, -.004, .098, .08], [.965, 0, -.006, .066, .06]], r=.012); barrel('tunic', 'body', [[.5, 0, .002, .222, .2], [.56, 0, .003, .2, .178], [.63, 0, .004, .165, .145], [.69, 0, .006, .137, .12]], r=.01)
    fur('body', [0, .002, .214, .19], .503, 30, .044, .018, .5, legw, seed=3); fur('aR', [0, 0, .052, .056], -.02, 14, .038, .016, .85, lambda p: {'body': .35, 'aR': .65}, True, seed=5); shorts(.085, -.1)
    barrel('belt', 'body', [[.672, 0, .006, .146, .129], [.7, 0, .006, .143, .127], [.728, 0, .006, .14, .125]], r=.006); B.add('gold', 'body', [[0, .7, .134, .03, .026]], .003, None, 1); B.add('bead', 'body', [[0, .7, .15, .015, .015]], .002, None, 1); bracers(-.135, -.05, .047)
    neckroll(.95, .1, .094, .01, .029); cape(.34, .14, .235, capecol('#1c919b', '#f6ecd0', '#0d5a68', .62, .86, 9)); necklace(.915, .088, .113, .014, .06, 2, 'shell', .045)
    st = [[-.07, .945, .055], [-.05, .89, .108], [0, .81, .132], [.06, .73, .135], [.12, .67, .11], [.17, .62, .05]]; cord(st, .013, 'leather'); cord([[a, b, -c] for a, b, c in st], .012, 'leather'); boxbag([.195, .6, .055], -1.0, (.062, .054, .032))

# ---------------------------------------------------------------- 장사: 떡 벌어진 어깨와 뿔 달린 어깨받이
def dress_strong():
    head(); cap(line=(.29, .06, .75, .66), th=.01); spikes([(6, .3, 0, .2, .042, .62, 0), (10, .7, .1, .21, .042, .6, 0), (13, 1.08, .3, .2, .04, .6, 0), (12, 1.45, 1.25, .17, .036, .55, .3), (10, 1.8, 1.5, .14, .032, .45, .6), (9, 2.1, 1.8, .11, .03, .38, .9)], (.03, .34, -.62), 6)
    for s in (1, -1): lock([scalp(s * 1.3, 1.0, .01), scalp(s * 1.3, 1.35, .018), scalp(s * 1.28, 1.7, .012), scalp(s * 1.18, 2.0, .008)], .03)
    # 짧고 굵은 턱수염
    def beard(x, y, z): X, Y, Z = x / hs, y / hs, z / hs; return np.maximum(skull(x, y, z) - .006, -np.minimum(np.maximum(.052 + .9 * np.maximum(np.abs(X) - .055, 0) - Y, -9), Z + .02) * hs)
    B.field('hair', 'head', beard, [-.2 * hs, -.03, -.05], [.2 * hs, .19 * hs, .2 * hs], k=.006)
    for row, (n, y0, l) in enumerate(((15, .1, .06), (13, .07, .065), (10, .045, .075))):
        for i in range(n):
            a = ((i + .5) / n - .5) * (3.5 - row * .55); g = abs(math.sin(a)); y = y0 * .55 + .075 * g ** 2.2 - .012 * (row == 0) * (g < .45); R = .163 - .035 * (1 - g) - .012 * row; p = np.array([math.sin(a) * R, y, .025 + math.cos(a) * (.132 - .012 * row)]); d = np.array([math.sin(a), 0, math.cos(a)]); lock([p - d * .006, p + d * .014 + [0, -l * .4, 0], p + d * .012 + [0, -l * .8, 0], p + d * .002 + [0, -l * 1.15, 0]], .024, prof=(.8, 1.05, .8))
    band(.3, .024, .08, m='band', th=.014); B.add('bone', 'head', [[0, .3 * hs, .213 * hs, .02, .02], [0, .272 * hs, .22 * hs, .004, .004]], .002, None, 3)
    arm(.092, .09, .068, .055); B.add('skin', 'aR', [[.012, -.085, .018, .052, .06]], .03, None, 1, True); fist(H['hand']); trousers(.108, .088, .078); boot(-.13, .096, 1.4, 4)
    for y, n, sd in ((-.1, 17, 1), (-.14, 18, 2)): fur('kR', [0, -.002, .093, .099], y, n, .062, .026, .75, None, True, seed=sd)
    T = [[.64, 0, 0, .178, .15], [.74, 0, .006, .188, .158], [.85, 0, .01, .222, .172], [.95, 0, .006, .245, .168], [1.03, 0, -.006, .215, .14], [1.08, 0, -.012, .13, .1], [1.11, 0, -.012, .085, .08]]; barrel('skin', 'body', T, r=.02)
    for s in (1, -1): B.field('skin', 'body', ell([s * .092, .945, .115], [.098, .07, .062]), [s * .092 - .1, .87, .04], [s * .092 + .1, 1.02, .19], k=.03)
    # 한쪽 어깨에 걸친 가죽옷
    f = barrel_fn([[a, b, c, d + .014, e + .014] for a, b, c, d, e in T]); B.field('hide', 'body', lambda x, y, z: np.maximum(np.maximum(f(x, y, z), y - .88 + .85 * x), .6 - y), [-.28, .59, -.2], [.28, 1.13, .22], k=.003)
    q = np.random.default_rng(4)
    for i in range(30):
        a = i / 30 * TAU + .1; sx = math.sin(a); y = .88 - .85 * sx * .215; rw = np.interp(y, [t[0] for t in T], [t[3] for t in T]); rz = np.interp(y, [t[0] for t in T], [t[4] for t in T]); x = sx * rw; y = min(.88 - .85 * x, 1.06); p = np.array([x, y, math.cos(a) * rz + .006]) * [1.05, 1, 1.05]; o = np.array([sx, 0, math.cos(a)]); B.add('fur', 'body', [[*p, .022, .022], [*(p + o * .02 + [0, -.022, 0]), .021, .021], [*(p + o * .024 + [q.uniform(-.015, .015), -.062, 0]), .0035, .0035]], .004, None, 2)
    barrel('tunic', 'body', [[.5, 0, 0, .232, .198], [.57, 0, 0, .218, .186], [.68, 0, 0, .19, .162]], r=.01); fur('body', [0, 0, .224, .19], .503, 28, .056, .023, .5, legw, seed=3)
    barrel('belt', 'body', [[.632, 0, .004, .21, .182], [.68, 0, .004, .206, .178], [.728, 0, .006, .204, .176]], r=.01); B.add('gold', 'body', [[0, .68, .182, .058, .05]], .004, None, 1); B.add('bone', 'body', [[0, .7, .222, .024, .026], [0, .665, .226, .016, .016]], .003, None, 2)
    # 뿔 달린 어깨받이
    aw = {'body': .4, 'aR': .6}; B.field('bracer', 'body', lambda x, y, z: np.maximum(ell([.262, 1.03, -.005], [.115, .098, .13])(x, y, z), 1.0 - y + .3 * (x - .26)), [.14, .95, -.15], [.4, 1.15, .14], w=aw, k=.004); fur('body', [.268, -.005, .1, .118], 1.0, 17, .05, .02, .7, aw, seed=9, tilt=0)
    for z, l in ((.05, .13), (-.055, .11)): B.add('bone', 'body', [[.29, 1.09, z, .03, .03], [.335, 1.15, z * 1.15, .023, .023], [.345, 1.09 + l, z * 1.25, .004, .004]], .004, [aw] * 3, 5)
    bracers(-.175, -.05, .074, n=3); necklace(1.06, .14, .175, .0, .07, 3, 'bone', .085, step=.044); cape(.62, .2, .33, capecol('#7a3324', '#e9cf9c', '#4a1c14', .72, .9, 11), back=.15, wrap=.05); fur('body', [0, -.03, .15, .11], 1.075, 22, .062, .028, .75, None, seed=8, tilt=-.02)
def barrel_fn(R):
    from __main__ import rows as rw
    ys = [q[0] for q in R]
    def f(x, y, z): a, b, c, d = rw(R, np.clip(y, min(ys), max(ys))); u, v = (x - a) / c, (z - b) / d; q = np.sqrt(u * u + v * v); return q * (q - 1) / np.maximum(np.sqrt((u / c) ** 2 + (v / d) ** 2), 1e-3)
    return f

# ---------------------------------------------------------------- 중간: 날렵한 돌팔매 사냥꾼
def dress_mid():
    head(); cap(); spikes([(5, .28, 0, .17, .04, .85, .1), (9, .66, .35, .19, .04, .8, .15), (11, 1.05, .9, .19, .038, .75, .25), (11, 1.42, 1.3, .18, .035, .7, .4), (9, 1.78, 1.55, .17, .032, .6, .7), (7, 2.1, 1.9, .15, .028, .5, .9)], (-.22, .06, -.4), 8)
    bangs([(-.98, 1.4, -.12, 1), (-.7, 1.36, -.13, 1.05), (-.4, 1.26, -.14, 1.05), (-.1, 1.2, -.14, 1), (.22, 1.12, -.12, 1), (.72, 1.12, .1, 1), (1.0, 1.32, .08, 1)], .037, t0=.2, end=.036)
    for s in (1, -1): lock([scalp(s * 1.25, .85, .012), scalp(s * 1.28, 1.25, .026), scalp(s * 1.3, 1.6, .024), scalp(s * 1.24, 1.98, .02)], .028)
    tail(.24, .03, .024, .01, .06, 5, .012); B.add('band', 'head', [[*(np.array(H['knot']) * hs), .03, .03]], .004, None, 1); feather([.18, .24, -.05], [.75, .8, -.35], .26, .042, .2, ('#3a6f96', '#e9e2cc', '#22405e', 4), side=(.5, -.4, .8)); band(.3, .016, .1, m='leather', th=.015)
    arm(.062, .056, .048, .041); fist(H['hand']); trousers(.08, .064, .06); boot(-.1, .073, 1.16); ring(-.15, [0, -.002, .076, .081], .009, 'lace', 'kR', .003, None, True); fur('kR', [0, -.002, .071, .076], -.075, 16, .048, .02, .75, None, True, seed=2)
    barrel('tunic', 'body', [[.66, 0, 0, .143, .118], [.75, 0, .004, .148, .122], [.85, 0, .008, .166, .13], [.95, 0, .004, .168, .124], [1.02, 0, -.006, .13, .096], [1.06, 0, -.01, .078, .07]], r=.012); barrel('tunic', 'body', [[.47, 0, .002, .186, .16], [.55, 0, .002, .172, .147], [.64, 0, .002, .155, .131], [.7, 0, .002, .146, .121]], r=.01); fur('body', [0, .002, .18, .154], .473, 25, .042, .0175, .5, legw, seed=3)
    barrel('sleeve', 'aR', [[-.09, .002, 0, .075, .079], [-.05, .001, 0, .073, .077], [.02, 0, 0, .062, .066], [.045, 0, 0, .05, .054]], {'body': .15, 'aR': .85}, r=.01, mirror=True); fur('aR', [.002, 0, .072, .076], -.09, 15, .036, .0155, .7, None, True, seed=5)
    barrel('sash', 'body', [[.63, 0, .002, .166, .142], [.67, 0, .002, .164, .14], [.715, 0, .002, .158, .134]], r=.014); ring(.673, [0, .002, .166, .142], .009, 'leather')
    for dx, l, sd in ((.05, .25, 0), (.09, .2, 1)): ribbon([[dx, .66, .145], [dx + .01, .6, .172], [dx + .02, .54, .18], [dx + .025, .66 - l, .186]], .026, ribcol('#2f6490', '#e9d9a8'), 'cape0' if False else 'body', (1, 0, 0), 5)
    neckroll(1.045, .112, .1, .008, .036); cape(.42, .16, .2, capecol('#2f6490', '#ecdcb0', '#1c3c5c', .66, .87, 9), side=-.05, back=.12); necklace(1.0, .1, .13, .0, .07, 1, 'bone', .07)
    st = [[-.09, 1.04, .06], [-.06, .96, .122], [0, .87, .142], [.06, .78, .135], [.115, .7, .11], [.16, .64, .05]]; cord(st, .0155, 'leather'); cord([[a, b, -c] for a, b, c in st], .0145, 'leather'); boxbag([.185, .585, .05], -1.0, (.058, .056, .034)); bracers(-.17, -.05, .057, n=3)

# ---------------------------------------------------------------- 늘씬한 창잡이: 길게 묶은 붉은 머리와 긴 겉옷
def dress_lady():
    head(); cap(th=.02); crown(17, 1.8, .044); crown(8, 2.15, .036, 1.7, .02)
    bangs([(-1.05, 1.62, -.07, 1), (-.78, 1.42, -.12, 1.05), (-.5, 1.28, -.13, 1.05), (-.22, 1.16, -.12, 1), (.12, 1.1, .13, 1), (.45, 1.24, .14, 1.05), (.78, 1.42, .12, 1.05), (1.05, 1.62, .07, 1)], .036, end=.036)
    drape([(s * 1.22, .2, .8, s * .02) for s in (1, -1)] + [(s * 1.42, .12, .75, s * .01) for s in (1, -1)], .03, .02, curl=.01)
    tail(.84, .12, .048, .1, .17, 12, .045, .07); B.add('gold', 'head', [[*(np.array(H['knot']) * hs + [0, .008, -.004]), .043, .04]], .004, None, 1); band(.295, .013, .06, m='gold', th=.016); B.add('bead', 'head', [[0, .298 * hs, .216 * hs, .017, .02]], .002, None, 1)
    feather([.15, .34, -.1], [.75, .9, -.42], .27, .042, .2, ('#1f8f8c', '#f2ecd6', '#e2902f', 3.5), side=(.5, -.4, .8)); feather([.15, .33, -.12], [1.0, .5, -.5], .24, .038, .2, ('#c23f2c', '#f0a04a', '#7c1f1a', 3), side=(.3, -.5, .8)); [B.add('gold', 'head', [[s * .205 * hs, .088 * hs, -.004, .012, .012], [s * .207 * hs, .05 * hs, -.004, .006, .006]], .002, None, 2) for s in (1, -1)]
    arm(.045, .04, .035, .029); fist(H['hand']); trousers(.068, .055, .05, hip=.108); boot(-.06, .062, 1.0, 7); barrel('boot', 'kR', [[-.09, 0, 0, .065, .069], [-.03, 0, 0, .069, .073]], r=.008, mirror=True); fur('kR', [0, 0, .064, .068], -.035, 15, .04, .017, .7, None, True, seed=2)
    barrel('tunic', 'body', [[.62, 0, 0, .138, .12], [.7, 0, .002, .112, .098], [.75, 0, .004, .106, .094], [.84, 0, .012, .124, .114], [.9, 0, .01, .127, .112], [.96, 0, 0, .118, .092], [1.01, 0, -.006, .085, .07], [1.05, 0, -.006, .05, .05]], r=.012)
    barrel('tunic', 'body', [[.38, 0, 0, .205, .19], [.46, 0, 0, .185, .17], [.56, 0, 0, .158, .143], [.66, 0, 0, .128, .112]], r=.01); fur('body', [0, 0, .198, .183], .383, 28, .042, .0175, .5, lambda p: legw(p, .6), seed=3)
    barrel('belt', 'body', [[.675, 0, .003, .128, .114], [.72, 0, .003, .118, .105], [.775, 0, .005, .12, .108]], r=.008); [ring(y, [0, .004, r, r * .9], .007, 'gold') for y, r in ((.685, .129), (.768, .122))]; B.add('gold', 'body', [[0, .725, .112, .024, .03]], .003, None, 1); B.add('bead', 'body', [[0, .725, .13, .012, .017]], .002, None, 1)
    capelet([[.9, 0, -.002, .172, .142], [.95, 0, -.002, .158, .128], [1.0, 0, -.004, .118, .098], [1.045, 0, -.006, .064, .06]], 'mantle', {'body': 1}); fur('body', [0, -.002, .167, .138], .9, 26, .036, .015, .55, None, seed=8); B.add('gold', 'body', [[0, .985, .108, .022, .022]], .003, None, 1); B.add('bead', 'body', [[0, .985, .124, .013, .013]], .002, None, 1); barrel('sleeve', 'aR', [[-.1, 0, 0, .053, .056], [0, 0, 0, .053, .056], [.03, 0, 0, .044, .048]], {'body': .1, 'aR': .9}, r=.008, mirror=True); bracers(-.168, -.02, .04, n=3)
    cape(.6, .1, .22, capecol('#efe2c4', '#1f7f80', '#c9a05a', .74, .9, 10), back=.13, wrap=.05, lift=-.03)

# ---------------------------------------------------------------- 약초꾼: 땋은 금발과 풀빛 옷
def dress_maid():
    head(); cap(th=.02); crown(17, 1.85, .045, dx=-.12); crown(9, 2.2, .038, 1.6, .022)
    bangs([(-1.02, 1.45, -.05, 1), (-.74, 1.34, -.1, 1.05), (-.45, 1.24, -.12, 1.05), (-.16, 1.15, -.12, 1), (.18, 1.14, .1, 1), (.5, 1.24, .1, 1.05), (.8, 1.34, .08, 1.05), (1.05, 1.5, .04, 1)], .037, end=.034)
    drape([(-1.25, .1, .85, -.01), (-1.5, .07, .8, 0), (1.25, .05, .85, .01)], .032, .02, curl=.02)
    # 어깨 앞으로 넘긴 굵은 땋은 머리
    k = np.array(H['knot']); lock([scalp(1.75, 1.3, .02), scalp(1.6, 1.75, .035), k + [.012, .01, -.012], k + [.012, -.03, 0]], .05, prof=(.7, 1, .9, .8))
    for i in range(8): t = i / 7; p = k + [.03 + .012 * math.sin(t * 3) + (i % 2 - .5) * .026, -.035 - i * .046, .03 + .05 * math.sin(min(t * 1.6, 1.2)) + .01 * (i % 2)]; r = .043 * (1 - .3 * t); q = (i % 2 - .5) * 2; lock([p + [-q * r * .55, r * .75, 0], p, p + [q * r * .45, -r * .7, .004], p + [q * r * .5, -r * 1.1, 0]], r, 'pony', (.8, 1, .75, .5), k=.004)
    e = k + [.04, -.035 - 8 * .046, .072]; B.add('band', 'pony', [[*((e - k) * hs), .024, .02]], .003, None, 1); [lock([e, e + [dx * .4, -.04, .004], e + [dx, -.085, .002]], .02, 'pony', (.7, 1, .6)) for dx in (-.02, 0, .02)]
    for i in range(9): a = -1.25 + i * .31; p = scalp(a, 1.02 - .1 * math.cos(a), .03); d = np.array([math.sin(a) + (.8 if i % 2 else -.8) * math.cos(a), .75, math.cos(a) * .4]); leaf(p, d, .1, .026, ('#5f9b45', '#7bb04e', '#4d8440')[i % 3])
    flower(scalp(.95, .98, .045), [.8, .5, .7], .046); flower(scalp(1.35, 1.02, .045), [1, .35, .2], .036, 'petal2')
    arm(.048, .044, .038, .032); fist(H['hand']); leg(.066, .06, .052, .055); boot(-.085, .064, 1.04, 6); fur('kR', [0, -.002, .064, .068], -.06, 15, .042, .018, .75, None, True, seed=2); shorts(.088, -.12)
    barrel('tunic', 'body', [[.62, 0, 0, .14, .122], [.7, 0, .002, .124, .108], [.76, 0, .004, .12, .106], [.84, 0, .01, .133, .118], [.9, 0, .006, .132, .11], [.96, 0, -.002, .108, .086], [1.02, 0, -.006, .062, .056]], r=.012); barrel('tunic', 'body', [[.43, 0, 0, .222, .204], [.5, 0, 0, .2, .183], [.58, 0, 0, .168, .152], [.66, 0, 0, .138, .12]], r=.01); fur('body', [0, 0, .214, .196], .433, 29, .042, .0175, .5, lambda p: legw(p, .6), seed=3)
    f = barrel_fn([[.43, 0, 0, .222, .204], [.5, 0, 0, .2, .183], [.58, 0, 0, .168, .152], [.66, 0, 0, .138, .12], [.72, 0, 0, .126, .11]]); B.field('apron', 'body', lambda x, y, z: np.maximum(np.maximum(f(x, y, z) - .012, np.maximum(np.abs(x) - .085 - .12 * (.66 - y), -z)), np.maximum(y - .71, .475 + .25 * np.abs(x) - y)), [-.16, .45, .0], [.16, .72, .24], k=.002)
    barrel('belt', 'body', [[.675, 0, .003, .145, .128], [.7, 0, .003, .141, .124], [.725, 0, .003, .139, .122]], r=.007); B.add('gold', 'body', [[0, .7, .132, .022, .022]], .003, None, 1)
    barrel('sleeve', 'aR', [[-.11, 0, 0, .064, .067], [-.06, 0, 0, .069, .072], [.01, 0, 0, .058, .062], [.035, 0, 0, .046, .05]], {'body': .12, 'aR': .88}, r=.012, mirror=True); ring(-.108, [0, 0, .061, .064], .009, 'lace', 'aR', .003, None, True)
    capelet([[.865, 0, 0, .178, .15], [.92, 0, -.002, .162, .134], [.98, 0, -.006, .118, .096], [1.03, 0, -.008, .062, .058]], 'mantle', {'body': 1}); fur('body', [0, 0, .173, .146], .866, 26, .034, .0145, .55, None, seed=8); B.add('gold', 'body', [[0, .955, .135, .02, .02]], .003, None, 1); bracers(-.15, -.05, .042, cuff=False)
    st = [[-.075, .97, .05], [-.055, .9, .112], [0, .82, .14], [.06, .74, .13], [.12, .68, .1], [.165, .63, .05]]; cord(st, .013, 'leather'); cord([[a, b, -c] for a, b, c in st], .012, 'leather'); boxbag([.195, .585, .05], -1.0, (.066, .058, .036), tuftn=9)
    for i in range(6): leaf([(.165 + .012 * i - .02) / hs, (.63 - K['hd']) / hs + .02, (.09 - .02 * i) / hs], [.3 + .1 * (i % 3), 1, .35 - .14 * i], .1, .024, ('#6aa84a', '#86b850')[i % 2], 'body0' if False else 'head') if False else None
    cape(.4, .11, .2, capecol('#58863c', '#f0e4bc', '#38602a', .64, .86, 9), back=.12, wrap=.05, lift=-.03)

# ---------------------------------------------------------------- 색
Z = lambda y, h, n, w, c=CR: (y, h, n, w, c)
PAL = {
    'boy': dict(skin='#efad7c', hair=('#33200f', '#9a5e33'), tunic=dict(c='#1b8b95', z=[Z(.605, .05, 11, .22), Z(.8, .06, 9, .24)], l=[(.645, '#0e5b68'), (.765, '#0e5b68')]), pants=dict(c='#b98f55', hem=(-.148, .026, '#d9692c', '#f6dcae')), band=dict(c='#e2702a', zc='#f8e2b6', e='#a8431a'), scarf='#cf2f28', bead='#3aa7a4', flapc='#b23423'),
    'girl': dict(skin='#f6c39a', hair=('#2f2350', '#8a6bc0'), tunic=dict(c='#e8743a', z=[Z(.565, .055, 14, .22), Z(.81, .05, 9, .24)], l=[(.525, '#a83c1c'), (.61, '#a83c1c')]), pants=dict(c='#f0e0bd'), band=dict(c='#1c919b', zc='#f6ecd0', e='#0d5a68'), scarf='#1c919b', bead='#e2503c', flapc='#1c919b', belt='#7a4526', petal='#f05a6a'),
    'strong': dict(skin='#c98553', hair=('#1d1411', '#6a4634'), tunic=dict(c='#a5492f', z=[Z(.56, .06, 12, .22)], l=[(.6, '#5e2114')]), hide=dict(c='#b07a45', spot='#5e3318'), pants=dict(c='#6b4c33'), band=dict(c='#a5492f', zc='#ecd2a0', e='#5e2114'), scarf='#a5492f', bead='#c9502f', belt='#5b3320', flapc='#a5492f', bracer='#6b3c22'),
    'mid': dict(skin='#e2a273', hair=('#40291a', '#b98250'), tunic=dict(c='#cf9434', z=[Z(.53, .055, 11, .22), Z(.92, .055, 10, .24)], l=[(.57, '#80511a'), (.885, '#80511a')]), sleeve=dict(c='#b87f28'), sash=dict(c='#2f6490'), pants=dict(c='#6f5a44'), band=dict(c='#2f6490', zc='#ecdcb0', e='#1c3c5c'), scarf='#2f6490', bead='#3a8fb0', flapc='#2f6490'),
    'lady': dict(skin='#f4c09a', hair=('#7a2418', '#e2683a'), tunic=dict(c='#237e80', z=[Z(.44, .055, 14, .2)], l=[(.4, '#e0b25a'), (.485, '#e0b25a')]), sleeve=dict(c='#efe2c4'), mantle=dict(c='#efe2c4', z=[Z(.935, .036, 13, .24, '#1f7f80')], l=[]), pants=dict(c='#4a3a44'), band=dict(c='#e0a03a', zc='#fff0c8', e='#8c5a1c'), scarf='#c23f2c', bead='#d8402f', belt='#6e3a24', flapc='#c23f2c'),
    'maid': dict(skin='#b97a4c', hair=('#b98a45', '#f6dfa0'), tunic=dict(c='#6a9a46', z=[Z(.49, .05, 14, .2)], l=[(.53, '#3c6428')]), sleeve=dict(c='#efe3c2'), mantle=dict(c='#4f7f38', z=[Z(.905, .04, 13, .24)], l=[]), apron=dict(c='#f0e4c4', z=[Z(.53, .03, 9, .28, '#c8702f')], l=[]), pants=dict(c='#efe3c2'), band=dict(c='#c8702f', zc='#fff0c8', e='#7c3c14'), scarf='#c8702f', bead='#d8802f', belt='#7a4c2a', flapc='#5b8a3c', petal='#f7f0e0'),
}
def zig(a, y, y0, h, n, w): return S(w, w * .72, np.abs((y - y0) / h - tri(a * n) + .5))
def paint(who, D):
    V, N, L, M, t, s, fbm = (D[k] for k in ('V', 'N', 'L', 'M', 't', 's', 'fbm')); c = np.zeros_like(V) + .5; p = PAL[who]; ang = np.arctan2(L[:, 0], L[:, 2]) / TAU
    def on(m, f):
        i = M == m
        if i.any(): c[i] = f(i)
    base = lambda i, h: np.broadcast_to(C(h), (i.sum(), 3)).copy(); up = lambda i: S(-.6, .9, N[i, 1])
    def skin(i): q = base(i, p['skin']); q = mix(q, q * np.array([.86, .58, .5]), S(.35, -.75, N[i, 1]) * .55); q = mix(q, q * np.array([1.0, .72, .66]), S(.02, .0, D['gap'][i]) * .35); return q * (1 + .03 * fbm(V[i], 9, 1))[:, None]
    on('skin', skin); on('ear', lambda i: mix(skin(i), C(p['skin']) * [.86, .5, .42], S(.216, .206, np.abs(L[i, 0]) / hs) * S(-.03, .01, L[i, 2]) * .7))
    def hair(i):
        a, b = C(p['hair'][0]), C(p['hair'][1]); q = np.broadcast_to(a, (i.sum(), 3)).copy(); k = np.clip(S(.02, .42, s[i]) * .5 + up(i) * .3 + S(.3, .9, t[i]) * .12, 0, 1) * S(.02, .3, t[i]); q = mix(q, b, k * .72); return mix(q, a * .5, np.clip(S(-.12, -.5, s[i]) * .5 + S(.3, .0, t[i]) * .45, 0, .8))
    on('hair', hair); on('fur', lambda i: mix(mix(base(i, '#c49a69'), C('#f6e8cb'), S(-.1, .4, t[i])), C('#fff8e6'), S(.0, .4, s[i]) * .5 * S(.2, .7, t[i])))
    def cloth(k):
        o = p.get(k) or dict(c='#888888'); leg = np.array([q['bone'][0] == 'l' for q in D['PR']])
        def f(i):
            y = L[i, 1]; q = base(i, o['c']) * (.8 + .3 * up(i) + .11 * fbm(V[i], 16, 2))[:, None]
            for y0, h, n, w, cc in o.get('z', []): q = mix(q, C(cc), zig(ang[i], y, y0, h, n, w) * .95)
            for y0, cc in o.get('l', []): q = mix(q, C(cc), S(.006, .003, np.abs(y - y0)) * .85)
            if 'hem' in o: y0, h, a, b = o['hem']; g = leg[D['who'][i]]; q = mix(q, C(a), S(h, h - .004, np.abs(y - y0)) * g); q = mix(q, C(b), zig(ang[i], y, y0, .032, 10, .26) * g)
            if 'spot' in o: q = mix(q, C(o['spot']), S(.16, .3, fbm(V[i] + 3, 17, 1)) * .8)
            return q
        return f
    for k in ('tunic', 'pants', 'sleeve', 'mantle', 'sash', 'apron', 'hide'): on(k, cloth(k))
    def bandc(i):
        b = p['band']; hd = np.array([q['bone'] == 'head' and 'fn' in q for q in D['PR']])[D['who'][i]]; y = L[i, 1] / hs - .1 * L[i, 2] / hs - .295; q = base(i, b['c']) * (.85 + .25 * up(i))[:, None]; q = mix(q, C(b['zc']), zig(ang[i], y, 0, .032, 15, .26) * hd); return mix(q, C(b['e']), S(.0205, .0235, np.abs(y)) * .8 * hd)
    on('band', bandc); lea = lambda h, k=1.0: (lambda i: base(i, h) * (.74 + .34 * up(i) + .2 * fbm(V[i], 26, 3) * k)[:, None])
    for k, h in (('boot', '#7d4a29'), ('sole', '#4b2c1a'), ('leather', '#8a532d'), ('bracer', '#6f4025'), ('lace', '#c79a62'), ('bag', '#7b4827'), ('belt', '#6b3f24')): on(k, lea(p.get(k, h)))
    def flap(i):
        q = lea('#c99a66')(i); b = BAG; w = L[i] - b['c']; u = w[:, 0] * b['ct'] + w[:, 2] * b['sn']; r = np.abs(u) + np.abs(w[:, 1] - .024) * 1.3; return mix(q, C(p['flapc']), np.maximum(S(.032, .028, r) * S(.012, .016, r), S(.007, .004, np.abs(np.abs(u) - .046)) * .8) * .9)
    if BAG: on('flap', flap)
    on('scarf', lambda i: base(i, p['scarf']) * (.68 + .42 * up(i) + .3 * s[i])[:, None]); on('bone', lambda i: mix(base(i, '#fbf1d6'), C('#c79b61'), S(.45, .0, t[i]) * .7)); on('shell', lambda i: mix(base(i, '#fdeee0'), C('#f0a08a'), S(.6, .0, t[i]) * .7)); on('bead', lambda i: base(i, p['bead'])); on('gold', lambda i: base(i, '#e0ae4c') * (.7 + .5 * up(i))[:, None])
    for k, h in (('petal', p.get('petal', '#f05a6a')), ('petal2', '#f2a03c')): on(k, lambda i, h=h: mix(base(i, h) * .8, C(h) * .6 + .4, S(.3, 1, t[i]) * .6))
    return np.clip(c, .004, 1)

def fix(who, V, W, order, K):
    """옷자락은 다리를 따라간다"""
    lo = {'lady': .34, 'maid': .39, 'girl': .46, 'strong': .44, 'mid': .42}.get(who, .49); y = V[:, 1] - K['h'] + .62; q = S(.62, .52, y) * S(lo - .03, lo + .02, y) * (np.abs(V[:, 0]) < .27) * .55; s = S(-.07, .07, V[:, 0]); w = W.copy(); w *= (1 - q)[:, None]; w[:, order.index('body')] += q * .4; w[:, order.index('lR')] += q * .6 * s; w[:, order.index('lL')] += q * .6 * (1 - s); return w / w.sum(1, keepdims=True)
