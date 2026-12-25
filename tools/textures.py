"""질감 제작기. 이어 붙여도 티가 나지 않는 무늬를 수식으로 만든다.
기본 질감 9장: R,G = 요철 방향, B = 밝기 / 잎사귀 그림판: 투명도 포함"""
import numpy as np, base64, pathlib, io
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
N = 512; rng = np.random.default_rng(3); W = pathlib.Path(__file__).parent.parent / 'www/js'
Y, X = np.mgrid[0:N, 0:N]
g = lambda a, s: gaussian_filter(a, s, mode='wrap'); nm = lambda a: (a - a.min()) / (np.ptp(a) + 1e-9)
def fbm(s0, o=5, ax=1.):
    r = 0
    for i in range(o): r = r + nm(g(rng.normal(size=(N, N)), (s0 / 2 ** i * ax, s0 / 2 ** i))) * .5 ** i
    return nm(r)
def warp(a, k, s): dx = (fbm(s, 2) - .5) * k; dy = (fbm(s, 2) - .5) * k; return map_coordinates(a, [(Y + dy) % N, (X + dx) % N], order=1, mode='wrap')
def cells(n, jit=1., sx=1., grid=False):
    if grid: r = int(n ** .5); q = np.array([[(i + .5 * (j % 2)) % r, j] for j in range(r) for i in range(r)]) * N / r + rng.normal(size=(r * r, 2)) * jit
    else: q = rng.uniform(0, N, (n, 2))
    P = np.concatenate([q + [a * N, b * N] for a in (-1, 0, 1) for b in (-1, 0, 1)]); d, i = cKDTree(P * [sx, 1]).query(np.stack([X.ravel() * sx, Y.ravel()], 1), k=2); return d[:, 0].reshape(N, N), d[:, 1].reshape(N, N), (i[:, 0] % len(q)).reshape(N, N), len(q)
def pack(h, lum, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; l = np.sqrt(dx ** 2 + dy ** 2 + 1); return np.stack([-dx / l * .5 + .5, -dy / l * .5 + .5, np.clip(lum, 0, 1)], -1)
def blades():
    im = Image.new('F', (N, N), 0); d = ImageDraw.Draw(im); 
    for i in range(5200):
        x, y = rng.uniform(0, N, 2); a = rng.uniform(0, 6.28); l = rng.uniform(9, 24); v = .25 + .75 * i / 5200 * rng.uniform(.6, 1)
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                if -30 < x + ox < N + 30 and -30 < y + oy < N + 30: d.line([x + ox, y + oy, x + ox + np.cos(a) * l, y + oy + np.sin(a) * l], fill=float(v), width=2)
    return g(np.array(im), .7)
L = []
b = blades(); L.append(pack(b, .28 + .55 * b + .3 * (fbm(40) - .5), 3.2))
d1, d2, i, n = cells(420); peb = np.clip(1 - d1 / rng.uniform(5, 15, n)[i], 0, 1) ** .5; f = fbm(26, 6); h = f * .7 + peb * .35; L.append(pack(h, .3 + .4 * f + .22 * peb * rng.uniform(.4, 1, n)[i], 7))
r = warp(fbm(60, 6), 60, 40); st = nm(np.sin(warp(Y / N * 2 * np.pi * 7, 9, 50))); d1, d2, i, n = cells(60); cr = np.clip((d2 - d1) / 5, 0, 1); cr = warp(cr, 26, 18); h = r * 1.4 + st * .12 + cr * .16; L.append(pack(h, .22 + .5 * nm(r) + .2 * cr + .08 * st, 9))
s = fbm(34, 6); sp = (rng.random((N, N)) > .9975).astype(float); L.append(pack(s + g(rng.normal(size=(N, N)), 1.2) * .06, .62 + .2 * s + np.clip(g(sp, .6) * 3, 0, .3), 5))
v = warp(fbm(13, 5, 7.), 26, 40); ri = np.abs(np.sin(v * 22)); L.append(pack(ri * .5 + v * .8, .16 + .5 * ri + .3 * v, 4.5))
d1, d2, i, n = cells(1156, 1.9, grid=True); e = np.clip((d2 - d1) / 8, 0, 1); dome = e ** .55; tone = rng.uniform(.0, 1, n)[i]; big = fbm(60, 3); L.append(pack(dome + big * .5, .3 + .36 * dome + .14 * tone + .22 * (big - .5), 2.6))
wv = .5 + .25 * np.sin(X * 2 * np.pi * 64 / N) * np.sign(np.sin(Y * 2 * np.pi * 32 / N)) + .25 * np.sin(Y * 2 * np.pi * 64 / N); fl = fbm(50, 5); L.append(pack(wv * .22 + warp(fl, 40, 30) * 1.1, .4 + .18 * wv + .4 * (fl - .3), 4.5))
t = warp(fbm(2.6, 3, 16.), 7, 60); L.append(pack(t, .12 + .8 * t, 4.5))
# 벽돌: 가로 6장, 세로 16줄을 반 장씩 어긋나게 쌓는다. 다른 질감의 무늬가 바뀌지 않게 난수를 따로 쓴다
bk = np.random.default_rng(41); wob = lambda s, k: (nm(gaussian_filter(bk.normal(size=(N, N)), s, mode='wrap')) - .5) * k
yy = (Y + wob(9, 5)) % N; row = (yy / N * 16).astype(int) % 16; xx = (X + wob(9, 6) + (row % 2) * N / 12) % N; cx = xx / N * 6; col = cx.astype(int) % 6; fx = np.minimum(cx % 1, 1 - cx % 1) * N / 6; fy = yy / N * 16 % 1; fy = np.minimum(fy, 1 - fy) * N / 16
ed = np.clip((np.minimum(fx, fy) - 1.4) / 4.2, 0, 1) ** .6; ton = bk.uniform(0, 1, (16, 6))[row, col]; tilt = bk.uniform(-1, 1, (16, 6))[row, col] * (cx % 1 - .5); gr = nm(gaussian_filter(bk.normal(size=(N, N)), 1.3, mode='wrap')); wr = nm(gaussian_filter(bk.normal(size=(N, N)), 22, mode='wrap'))
L.append(pack(ed * .8 + tilt * .12 + gr * .28 + wr * .3, .16 + ed * (.22 + .2 * ton) + .12 * gr + .16 * wr, 3.4))
sheet = np.concatenate(L, 0); im = Image.fromarray((sheet * 255).astype('uint8')); bio = io.BytesIO(); im.save(bio, 'WEBP', quality=84, method=6); a = bio.getvalue()
# ---- 잎사귀 그림판 (2x2): 넓은잎, 침엽수 가지, 고사리, 풀포기 ----
S = 1024; Q = 2; sheet = Image.new('RGBA', (S * Q, S * Q), (0, 0, 0, 0)); H = S * Q // 2
def tile(ix, iy, fn): im = Image.new('RGBA', (H, H), (0, 0, 0, 0)); fn(ImageDraw.Draw(im)); sheet.paste(im, (ix * H, iy * H))
def leaf(d, x, y, a, l, w, v):
    u = np.array([np.cos(a), np.sin(a)]); p = np.array([-u[1], u[0]]); o = np.array([x, y]); ts = np.linspace(0, 1, 9); wd = np.sin(ts ** .8 * np.pi) * w; A = [tuple(o + u * l * q + p * k) for q, k in zip(ts, wd)]; B = [tuple(o + u * l * q - p * k) for q, k in zip(ts, wd)]; c = lambda z: (int(np.clip(z, 0, 1) * 255),) * 3 + (255,)
    d.polygon(A + B[::-1], fill=c(v)); d.polygon(A + [tuple(o + u * l), tuple(o)], fill=c(v * .82)); d.line([tuple(o), tuple(o + u * l * .95)], fill=c(v * 1.25), width=5)
def broad(d):
    c = H / 2
    for i in range(26): leaf(d, c + rng.normal(0, .03) * H, c + rng.normal(0, .03) * H, rng.uniform(0, 6.28), .2 * H, .05 * H, .3)
    for i in range(150): r = (1 - i / 150) ** .5 * H * .33; t = rng.uniform(0, 6.28); leaf(d, c + np.cos(t) * r, c + np.sin(t) * r, t + rng.normal(0, .6), rng.uniform(.1, .16) * H, .034 * H, .3 + .55 * i / 150 + rng.uniform(-.1, .1))
def pine(d):
    d.line([(H / 2, H * .02), (H / 2, H * .95)], fill=(70, 60, 50, 255), width=16)
    for i in range(330): y = rng.uniform(.03, .94); s = rng.choice([-1, 1]); l = H * (.44 * (1 - y) ** .75 + .07); a = rng.uniform(.25, .75); v = int(np.clip(.3 + .6 * i / 330, 0, 1) * 255); x0 = H / 2; d.line([(x0, y * H), (x0 + s * l * np.cos(a) * rng.uniform(.6, 1), y * H + l * np.sin(a) * .8)], fill=(v, v, v, 255), width=8)
def fern(d):
    d.line([(H / 2, H * .02), (H / 2, H * .98)], fill=(120, 110, 90, 255), width=12)
    for i in range(34):
        y = .04 + i / 34 * .92; l = H * .43 * np.sin(min(1, y * 1.05 + .1) * np.pi) ** .7 + 10
        for s in (-1, 1): leaf(d, H / 2, y * H, (np.pi / 2 - s * 1.05), l, H * .017, .45 + .3 * rng.random())
def grass(d):
    for i in range(62):
        x = rng.normal(.5, .17) * H; h = rng.uniform(.45, .97) * H; b = (rng.uniform(-.26, .26) + (x / H - .5) * .5) * H; w = rng.uniform(9, 17); P = []; R_ = []; ts = np.linspace(0, 1, 9)
        for q in ts: cx = x + b * q ** 2; cy = H - h * q; P.append((cx - w * (1 - q ** 1.6), cy)); R_.append((cx + w * (1 - q ** 1.6), cy))
        for k in range(8): v = int(255 * np.clip(.22 + .62 * ts[k] + .16 * i / 62, 0, 1)); d.polygon([P[k], P[k + 1], R_[k + 1], R_[k]], fill=(v, v, v, 255))
tile(0, 0, broad); tile(1, 0, pine); tile(0, 1, fern); tile(1, 1, grass); sheet = sheet.resize((S, S), Image.LANCZOS)
z = np.array(sheet).astype(float); al = z[..., 3:] / 255; acc = z[..., :3] * al; wt = al.copy()
bl = gaussian_filter(acc, (9, 9, 0)) / (gaussian_filter(wt, (9, 9, 0)) + 1e-4); z[..., :3] = np.where(al > .5, z[..., :3], np.where(gaussian_filter(wt, (9, 9, 0)) > .002, bl, 110)); sheet = Image.fromarray(z.clip(0, 255).astype('uint8'), 'RGBA'); bio = io.BytesIO(); sheet.save(bio, 'WEBP', quality=80, method=6, exact=True); f = bio.getvalue()
(W / 'textures.js').write_text("'use strict';\n/* tools/textures.py 가 만든 파일입니다. 직접 고치지 마세요 */\nconst TEX={base:'data:image/webp;base64," + base64.b64encode(a).decode() + "',leaf:'data:image/webp;base64," + base64.b64encode(f).decode() + "'};\n")
print(len(a) // 1024, len(f) // 1024, 'KB')
