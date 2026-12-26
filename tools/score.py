"""다이노 에이지 배경 음악. 소리는 모두 직접 합성하고 곡도 이 게임을 위해 새로 썼다.
사용: python tools/score.py [곡 이름 …]  →  www/audio/<곡>.js   (numpy, scipy 필요)
지역 곡(village field mount snow cave), 지역마다 다른 전투(b_*)와 우두머리(l_*) 곡, 제목 곡(title)
고대 악기(류트·산투르·대나무 피리·두둑·틀북)에 요즘 게임 음악의 저음·신스·드럼을 섞는다."""
import sys, os, wave, base64, pathlib, subprocess, tempfile, zlib
import numpy as np
from scipy.signal import fftconvolve
sys.path.insert(0, str(pathlib.Path(__file__).parent)); import music as M
from music import SR, T, hz, lp, hp, bp, env, pluck, harm, strings, stacc, flute, choir, horn, kal, bell, taiko, frame, clack, shaker, ir, name
rng = M.rng; TAU = 2 * np.pi; NZ = lambda n: rng.normal(0, 1, n); ch = lambda s: [name(x) for x in s.split()]
st = lambda y, p=0.: y if np.ndim(y) == 2 else np.stack([y * np.cos((p + 1) * np.pi / 4), y * np.sin((p + 1) * np.pi / 4)]) * 1.2

# ---------- 신스 ----------
def saw(f, n, ph=None):                                     # 계단 잡음을 줄인 톱니파
    dt = np.broadcast_to(np.asarray(f, float) / SR, (n,)); p = (np.cumsum(dt) + (rng.uniform() if ph is None else ph)) % 1; y = 2 * p - 1; a = p < dt; t = p[a] / dt[a]; y[a] -= t + t - t * t - 1; a = p > 1 - dt; t = (p[a] - 1) / dt[a]; y[a] -= t * t + t + t + 1; return y
def sweep(x, lo, hi, e):                                    # e(0~1)에 따라 열리는 저역 필터. 고정 필터 여섯 개를 이어 만든다
    c = np.geomspace(lo, hi, 6); k = np.clip(e, 0, 1) * 5; y = np.zeros_like(x)
    for i, f in enumerate(c): y += lp(x, f) * np.clip(1 - np.abs(k - i), 0, 1)
    return y
def pad(m, d, lo=500, hi=2600, a=.7, r=1.1, n=5, det=.13):  # 넓게 퍼지는 신스 패드
    N = int((d + r) * SR); L = np.zeros(N); R = np.zeros(N); f = hz(m)
    for k in range(n): y = saw(f * 2 ** ((k / (n - 1) - .5) * 2 * det / 12), N); p = k / (n - 1); (L, R) = (L + y * np.cos(p * np.pi / 2), R + y * np.sin(p * np.pi / 2))
    t = np.linspace(0, 1, N); e = .25 + .6 * np.sin(np.pi * t) ** 1.2; return np.stack([sweep(q, lo, hi, e) for q in (L, R)]) / n * 1.6 * env(N, a, r)
def syn(m, d, lo=350, hi=6500, k=9., res=.5):               # 짧게 튀는 신스
    N = int((d + .35) * SR); t = np.arange(N) / SR; f = hz(m); x = saw(f, N) + saw(f * 1.006, N) + .5 * np.sign(np.sin(TAU * f * .5 * t)); y = sweep(x, lo, hi, np.exp(-t * k)); return y * np.exp(-t * (1.2 + 2.2 / (d + .1))) * env(N, .002, .12) * .5
def reese(m, d, lo=140, hi=1100, rate=.5, drive=1.6):       # 두껍게 울리는 저음
    N = int((d + .12) * SR); t = np.arange(N) / SR; f = hz(m); x = sum(saw(f * q, N) for q in (.993, 1.0, 1.007)) / 3; y = sweep(x, lo, hi, .5 - .5 * np.cos(TAU * rate * t)); y = np.tanh((y + .9 * np.sin(TAU * f * t)) * drive) * .6; return y * env(N, .006, .09)
def sub(m, d, a=.008, r=.12): N = int((d + r) * SR); t = np.arange(N) / SR; f = hz(m); return np.tanh(1.5 * np.sin(TAU * f * t) + .25 * np.sin(TAU * 2 * f * t)) * env(N, a, r) * .8
def wob(m, d, rate):                                        # 박자에 맞춰 일렁이는 저음
    N = int((d + .05) * SR); t = np.arange(N) / SR; f = hz(m); x = saw(f, N) + saw(f * 1.01, N) + saw(f * 2.003, N) * .5; return np.tanh((sweep(x, 110, 2600, (.5 - .5 * np.cos(TAU * rate * t)) ** 1.6) + np.sin(TAU * f * t)) * 1.5) * env(N, .004, .05) * .55
def oud(m, d, v=.7): a = pluck(m, d, .32 * v + .12); b = pluck(m + rng.normal(0, .05), d, .3) ; n = min(len(a), len(b)); return (a[:n] + np.concatenate([np.zeros(180), b[:n - 180]]) * .6) * .7
def santur(m, d, v=.7): a = pluck(m, d, .9, .998); b = pluck(m + .06, d, .8, .998); n = min(len(a), len(b)); return (a[:n] + b[:n]) * .5
def duduk(m, d, v=.7): t = T(d + .25); y = harm(m, d, [1, .55, .75, .3, .32, .12, .1, .04], .12, .25, .006, 4.9, .35, scoop=.02); return (lp(y, 2600) + bp(NZ(len(t)), 700, 1800)[:len(y)] * .025 * env(len(y), .1, .2)) * .62
def keys(m, d, v=.6):                                       # 펠트를 댄 건반
    t = T(d + 1.6); f = hz(m); y = sum(a * np.sin(TAU * f * i * (1 + .0004 * i * i) * t) * np.exp(-t * (1.3 + i * .9 + f / 700)) for i, a in enumerate((1, .5, .22, .12, .05), 1)); return (y + bp(NZ(len(t)), 300, 1600) * np.exp(-t * 70) * .12) * env(len(t), .004, .4) * .62
def glass(m, d, v=.6): t = T(d + 1.2); f = hz(m); return (np.sin(TAU * f * t + 1.6 * np.exp(-t * 7) * np.sin(TAU * f * 3.01 * t)) * np.exp(-t * 2.4) + .2 * np.sin(TAU * f * 2 * t) * np.exp(-t * 4)) * env(len(t), .003, .5) * .55
def braam(m, d=2.4):
    N = int((d + .8) * SR); t = np.arange(N) / SR; f = hz(m); y = sum(saw(f * q * o, N) * g for o, g in ((1, 1), (2, .5), (.5, .7)) for q in (.994, 1, 1.006)) / 4; y = sweep(y, 180, 3200, np.exp(-t * 1.3) * np.clip(t * 14, 0, 1)); y = np.tanh(y * 2.4) * np.exp(-t * .9) * env(N, .02, .8); return st(y) * .7

# ---------- 드럼 ----------
def kick(v=1., lo=47, k=7.): t = T(.42); f = lo * (1 + 4.2 * np.exp(-t * 55) + .6 * np.exp(-t * 14)); return np.tanh(1.9 * np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t * k) + hp(NZ(len(t)), 2500) * np.exp(-t * 260) * .35) * v
def snare(v=1., tone=190, k=15.): t = T(.36); b = np.sin(TAU * np.cumsum(tone * (1 + .7 * np.exp(-t * 60))) / SR) * np.exp(-t * 24); return np.tanh((b * .9 + bp(NZ(len(t)), 1200, 9500) * np.exp(-t * k) * .85 + bp(NZ(len(t)), 350, 900) * np.exp(-t * 30) * .6) * 1.4) * v * .8
def clap(v=1.): t = T(.3); e = sum(np.exp(-np.clip(t - d, 0, 9) * 160) * (t >= d) for d in (0, .011, .021)) * .5 + np.exp(-np.clip(t - .03, 0, 9) * 17) * (t >= .03); return bp(NZ(len(t)), 900, 5200) * e * v * .75
def hat(v=1., d=.05): t = T(d * 4 + .03); return hp(NZ(len(t)), 7200) * np.exp(-t / d) * v * .5
def tom(v=1., f0=88, k=6.): t = T(.6); return np.tanh((np.sin(TAU * np.cumsum(f0 * (1 + .8 * np.exp(-t * 30))) / SR) * np.exp(-t * k) + bp(NZ(len(t)), 200, 2200) * np.exp(-t * 45) * .5) * 1.7) * v * .8
def dum(v=1.): t = T(.4); return (np.sin(TAU * np.cumsum(92 * (1 + .35 * np.exp(-t * 40))) / SR) * np.exp(-t * 10) + bp(NZ(len(t)), 300, 1500) * np.exp(-t * 70) * .3) * v
def tek(v=1.): t = T(.16); return (np.sin(TAU * 410 * t) * np.exp(-t * 60) * .5 + bp(NZ(len(t)), 1800, 6500) * np.exp(-t * 48)) * v * .7
def boom(v=1.): t = T(2.6); return np.tanh((np.sin(TAU * np.cumsum(33 + 42 * np.exp(-t * 6)) / SR) * np.exp(-t * 1.9) + lp(NZ(len(t)), 420) * np.exp(-t * 5) * 1.6) * 1.5) * v
def crash(v=1.): t = T(2.4); return st(hp(NZ(len(t)), 4200) * np.exp(-t * 2.1)) * v * .3 + np.stack([hp(NZ(len(t)), 6000), hp(NZ(len(t)), 6000)]) * np.exp(-t * 3) * v * .1
def rise(d, v=1.): t = T(d); q = t / d; return np.stack([sweep(NZ(len(t)), 300, 9000, q), sweep(NZ(len(t)), 300, 9000, q)]) * q ** 2.4 * env(len(t), .05, .03) * v * .5

# ---------- 믹서 ----------
class Song:
    """묶음: drum(드럼) low(저음) mus(반주) lead(선율). 킥이 칠 때마다 저음과 반주를 살짝 눌러 요즘 음악처럼 숨 쉬게 한다"""
    def __init__(s, bpm, beats, sw=0., duck=.5, rel=.16, rev=2.4, br=5200, dly=.75, lead=1.):
        s.b = 60 / bpm; s.beats = beats; s.len = beats * s.b; s.n = int((s.len + 3.5) * SR); s.bus = {k: np.zeros((2, s.n), np.float32) for k in ('drum', 'low', 'mus', 'lead')}; s.wet = np.zeros((2, s.n), np.float32); s.dl = np.zeros((2, s.n), np.float32); s.k = []; s.sw = sw; s.dk, s.rel, s.rv, s.br, s.dt = duck, rel, rev, br, dly
    def add(s, bus, y, beat, g=.3, p=0., rev=.25, dl=0., hum=.004):
        q = beat * 4; beat += s.sw / 4 if s.sw and abs(q % 2 - 1) < .01 else 0; i = int((beat * s.b + rng.uniform(-hum, hum)) * SR); i = max(0, i)
        if beat >= s.beats: return
        y = st(y, p); n = min(y.shape[1], s.n - i); y = y[:, :n] * g; s.bus[bus][:, i:i + n] += y
        if rev: s.wet[:, i:i + n] += y * rev
        if dl: s.dl[:, i:i + n] += y * dl
    def seq(s, inst, notes, at=0, tr=0, g=.3, p=0., rev=.35, dl=0., bus='lead', leg=.96, **k):
        b = at
        for tok in notes.replace('|', ' ').split():
            n, d = tok.split(':'); d = float(d)
            if n != 'r':
                for x in n.split('+'): s.add(bus, inst(name(x) + tr, d * s.b * leg, **k), b, g * rng.uniform(.92, 1.05), p, rev, dl)
            b += d
        return b
    def beat(s, inst, pat, at, bars=1, g=.6, p=0., rev=.12, step=.25, duck=False, **k):   # 'X'=세게 'x'=보통 'o'=여리게
        L = len(pat) * step
        for r in range(bars):
            for i, c in enumerate(pat):
                v = {'X': 1., 'x': .74, 'o': .42, '-': .2}.get(c, 0)
                if v:
                    b = at + r * L + i * step; s.add('drum', inst(v * rng.uniform(.93, 1.05), **k), b, g, p, rev, hum=.002)
                    if duck and b < s.beats: s.k.append(b)
    def chord(s, inst, cs, at, d, g=.2, bus='mus', rev=.4, **k):
        for i, c in enumerate(cs):
            for j, m in enumerate(c): s.add(bus, inst(m, d * s.b, **k), at + i * d, g, 0 if len(c) < 2 else (j / (len(c) - 1) - .5) * .8, rev)
    def arp(s, inst, cs, at, d, pat, step=.25, g=.2, bus='mus', rev=.25, dl=.3, tr=0, ln=1.5, **k):
        for i, c in enumerate(cs):
            for j in range(int(d / step)):
                q = pat[j % len(pat)]
                if q is not None: s.add(bus, inst(c[q % len(c)] + 12 * (q // len(c)) + tr, step * s.b * ln, **k), at + i * d + j * step, g * (1.1 if j % 4 == 0 else .85) * rng.uniform(.9, 1.05), .5 * np.sin(j * 2.1), rev, dl)
    def done(s, rms=.155, bright=.16, wet=1.):
        t = np.arange(s.n); du = np.ones(s.n)
        for b in s.k: i = int(b * s.b * SR); L = min(s.n - i, int(.6 * SR)); du[i:i + L] = np.minimum(du[i:i + L], 1 - s.dk * np.exp(-np.arange(L) / SR / s.rel))
        I = ir(s.rv, s.br); D = np.zeros_like(s.dl); x = s.dl
        for k in range(1, 6):
            o = int(k * s.dt * s.b * SR)
            if o < s.n: D[:, o:] += np.stack([hp(lp(c, 5200 / k ** .3), 350) for c in (x if k % 2 else x[::-1])])[:, :s.n - o] * .55 ** k
        W = np.stack([hp(fftconvolve(s.wet[c] + D[c] * .3, I[c])[:s.n], 180) for c in (0, 1)]) * 1.5 * wet
        y = s.bus['drum'] + (s.bus['low'] + s.bus['mus'] + W * .8) * du + s.bus['lead'] * (1 - (1 - du) * .35) + D
        mid, sd = (y[0] + y[1]) / 2, (y[0] - y[1]) / 2; sd = hp(sd, 140); mid = hp(mid, 30); y = np.stack([mid + sd, mid - sd]); y = y + np.stack([hp(c, 2200, 1) * bright * 7 + hp(c, 6000) * bright * 2.5 for c in y])   # 저음은 가운데로 모으고 위쪽을 조금 밝힌다
        e = np.sqrt(np.maximum(lp((y ** 2).mean(0), 5, 1), 1e-9)); th = np.percentile(e, 60); y = y * np.minimum(1, (th / np.maximum(e, th)) ** .45)                     # 소리 크기를 고르게
        for _ in range(3): y = y * rms * 1.35 / np.sqrt((y[:, :int(s.len * SR)] ** 2).mean()); y = np.tanh(y * 1.05) / 1.05
        y[:, -int(.6 * SR):] *= np.linspace(1, 0, int(.6 * SR)); return s, y / max(1, np.abs(y).max() / .96)

THEME = 'D5:1.5 E5:.5 F5:1 A5:1 | G5:1.5 F5:.5 D5:2 | C5:1.5 D5:.5 F5:1 G5:1 | E5:3.5 r:.5 | D5:1.5 E5:.5 F5:1 C6:1 | A5:1.5 G5:.5 F5:2 | G5:1 A5:1 Bb5:1 G5:1 | A5:4'
THC = [ch(x) for x in ('D3 A3 D4 F4', 'Bb2 F3 Bb3 D4', 'F3 A3 C4 F4', 'C3 G3 C4 E4', 'D3 A3 D4 F4', 'Bb2 F3 Bb3 D4', 'G2 D3 G3 Bb3', 'A2 E3 A3 C#4')]; ROOT = ['D2', 'Bb1', 'F2', 'C2', 'D2', 'Bb1', 'G1', 'A1']

def title():
    s = Song(76, 80, duck=.3, rev=3.4); s.chord(pad, THC[:4], 0, 4, .2, lo=300, hi=1500, a=1.4, r=1.8); s.chord(pad, THC, 16, 4, .21, lo=350, hi=2400, a=1., r=1.5); s.chord(pad, THC, 48, 4, .25, lo=500, hi=4200, a=.7, r=1.5)
    s.arp(keys, THC[:4] + THC, 0, 4, [0, 2, 3, 2, 5, 3, 2, 3], .5, .3, dl=.45, rev=.5, tr=12, ln=2); s.seq(duduk, THEME, 16, -12, .4, -.1, .6, .25); s.seq(flute, THEME, 48, 0, .3, .15, .6, .3); s.seq(strings, THEME, 48, 0, .24, 0, .5, bus='lead', a=.12)
    s.chord(choir, [[c[1], c[2], c[3]] for c in THC], 48, 4, .16, rev=.7); s.seq(sub, ' '.join(f'{r}:4' for r in ROOT[:4] + ROOT + ROOT), 0, 0, .34, 0, 0, bus='low')
    for b in (16, 48): s.add('drum', boom(.8), b, .6, 0, .4); s.add('drum', crash(.8), b, .6, 0, .4)
    s.add('drum', rise(4 * s.b * .98), 44, .35, 0, .3); s.beat(taiko, 'X.......o...x...', 48, 8, .5, rev=.4); s.beat(shaker, 'o.-.o.-.o.-.o.-.', 48, 8, .3, .4); s.beat(tom, '............o.xx', 60, 5, .3, -.3, .3); return s.done(.13)

def village():                                              # 노을 진 강가 장터: 느긋한 류트와 손북, 둥근 저음
    s = Song(88, 80, sw=.16, duck=.38, rev=1.8, dly=.75); C = [ch(x) for x in ('D3 A3 C4 E4', 'G3 B3 D4 F4', 'F3 A3 C4 E4', 'C3 G3 B3 E4')]; C2 = [ch(x) for x in ('Bb2 F3 A3 D4', 'C3 G3 Bb3 E4', 'D3 A3 C4 F4', 'A2 E3 G3 C4')]; P = C + C + C2 + C2 + C
    s.chord(pad, P, 0, 4, .13, lo=350, hi=1500, a=.5); s.arp(oud, P, 0, 4, [0, None, 2, 3, None, 2, 1, None, 0, 3, None, 2, 5, None, 3, 2], .25, .42, dl=.16, rev=.22, ln=2.2); s.chord(keys, [c[1:] for c in P], 0.5, 4, .16, rev=.4)
    R = {0: 'D2', 1: 'G1', 2: 'F2', 3: 'C2'}; B = ['D2', 'G1', 'F1', 'C2'] * 2 + ['Bb1', 'C2', 'D2', 'A1'] * 2 + ['D2', 'G1', 'F1', 'C2']; del R
    for i, r in enumerate(B): s.seq(sub, f'{r}:1.5 r:.25 {r}:.75 r:.5 {r}:.5 r:.5', i * 4, 0, .46, 0, 0, bus='low')
    s.beat(kick, 'x.....o...x.....', 16, 16, .55, duck=True, lo=45, k=9); s.beat(dum, 'X..o..x...X..o..', 0, 20, .42, -.15); s.beat(tek, '..o.x..o..o.x.oo', 0, 20, .34, .3, .25); s.beat(shaker, 'o-x-o-x-o-x-o-xo', 16, 16, .36, .45); s.beat(clap, '....o.......x...', 32, 12, .22, 0, .4)
    s.seq(flute, 'A4:1.5 C5:.5 D5:2 | E5:.75 D5:.25 B4:1 D5:2 | C5:1.5 A4:.5 E4:1 G4:1 | A4:3 r:1', 16, 0, .36, .12, .5, .3); s.seq(santur, 'D5:.5 F5:.5 A5:1 G5:.5 F5:.5 D5:1 | E5:1.5 G5:.5 F5:.5 E5:.5 C5:1 | D5:.5 E5:.5 F5:1 A5:1 C6:1 | B5:.5 A5:.5 G5:1 E5:2', 32, 0, .3, -.2, .4, .35)
    s.seq(flute, 'D5:1 F5:.5 A5:1.5 G5:.5 F5:.5 | G5:1.5 E5:.5 C5:2 | D5:.5 E5:.5 F5:1 A5:1.5 G5:.5 | A5:1.5 G5:.5 E5:2', 48, 0, .36, .12, .5, .3); s.seq(duduk, 'A4:2 G4:.5 F4:.5 E4:1 | D4:2 F4:1 G4:1 | A4:3 G4:1 | E4:4', 64, 0, .3, 0, .5, .25); return s.done(.13, .12)

def field():                                                # 바람 부는 들판: 밝고 앞으로 나아가는 산투르와 신스
    s = Song(112, 104, duck=.5, rev=2.2); A = [ch(x) for x in ('F3 C4 F4 A4', 'C3 G3 C4 E4', 'D3 A3 D4 F4', 'Bb2 F3 Bb3 D4')]; B = [ch(x) for x in ('G3 D4 G4 Bb4', 'F3 C4 F4 A4', 'Eb3 Bb3 Eb4 G4', 'C3 G3 C4 E4')]; P = A + A + A + A + B + A + A[:2]; P = P[:26]; RA = ['F1', 'C2', 'D2', 'Bb1']; RB = ['G1', 'F1', 'Eb2', 'C2']; R = (RA * 4 + RB + RA + RA[:2])[:26]
    s.chord(pad, P, 0, 4, .17, lo=450, hi=3200, a=.35); s.arp(santur, P, 0, 4, [0, 2, 3, 4, 2, 3, 5, 3, 0, 2, 3, 4, 6, 5, 3, 2], .25, .26, dl=.28, tr=12, ln=1.6); s.arp(syn, P[8:], 32, 4, [0, 0, 3, 0, 2, 0, 3, 2], .5, .16, dl=.35, tr=12, lo=500, hi=5200, k=11)
    for i, r in enumerate(R): s.seq(sub if i < 4 else reese, f'{r}:.75 {r}:.75 r:.5 {r}:.5 r:.5 {r}:1', i * 4, 0, .4 if i < 4 else .34, 0, 0, bus='low')
    s.beat(kick, 'X...x...X...x...', 16, 12, .68, duck=True); s.beat(kick, 'X...x...X...x.o.', 80, 6, .68, duck=True); s.beat(kick, 'X.........x.....', 64, 4, .6, duck=True); s.beat(clap, '....x.......X...', 32, 8, .34, 0, .35); s.beat(clap, '....x.......X...', 80, 6, .36, 0, .35); s.beat(hat, '..x...x...x...x.', 32, 18, .5, .2, d=.045); s.beat(shaker, 'o-x-o-x-o-x-o-x-', 0, 26, .36, -.4); s.beat(frame, 'x..o..x.o..x..o.', 0, 26, .3, .35, .25)
    s.seq(flute, 'C5:.5 F5:1 G5:.5 A5:1.5 G5:.5 | E5:1.5 C5:.5 G4:2 | A4:.5 D5:1 E5:.5 F5:1 A5:1 | G5:1.5 F5:.5 D5:2', 32, 0, .34, .1, .45, .3); s.seq(flute, 'C5:.5 F5:1 G5:.5 A5:1 C6:1 | B5:1 G5:1 E5:2 | D5:.5 E5:.5 F5:1 A5:1 D6:1 | C6:1 Bb5:1 F5:2', 48, 0, .34, .1, .45, .3); s.seq(strings, 'Bb4:2 D5:2 | C5:3 A4:1 | G4:2 Bb4:2 | C5:4', 64, 0, .5, 0, .5, a=.2); s.seq(duduk, 'G4:1 Bb4:1 D5:2 | C5:3 A4:1 | Bb4:1 G4:1 Eb5:2 | E5:4', 64, 0, .3, -.1, .5, .3)
    s.add('drum', rise(4 * s.b), 76, .5); s.add('drum', crash(), 80, .7); s.add('drum', crash(.8), 32, .6); s.seq(santur, 'C6:.5 A5:.5 G5:.5 F5:.5 A5:1 C6:1 | G5:.5 E5:.5 C5:1 E5:1 G5:1 | F5:.5 A5:.5 D6:1 C6:.5 A5:.5 F5:1 | D5:1 F5:1 Bb5:2 | A5:1.5 G5:.5 F5:1 C5:1 | E5:1 G5:1 C5:2', 80, 0, .36, .1, .35, .35); s.seq(strings, 'A4:4 | G4:4 | F4:4 | F4:4 | A4:4 | G4:4', 80, 12, .28, 0, .5, a=.2); return s.done(.14)

def mount():                                                # 붉은 산지: 낮게 울리는 저음과 무거운 북, 두둑 선율
    s = Song(92, 80, duck=.42, rev=3., br=3800); R = ['E2', 'E2', 'F2', 'E2', 'E2', 'D2', 'C2', 'B1'] * 3; C = [ch(x) for x in ('E3 B3 E4 G#4', 'E3 B3 E4 G#4', 'F3 C4 F4 A4', 'E3 B3 E4 G#4', 'E3 B3 E4 G4', 'D3 A3 D4 F4', 'C3 G3 C4 E4', 'B2 F#3 A3 D#4')]; P = (C * 3)[:20]
    for i, r in enumerate(R[:20]): s.add('low', reese(name(r), 4 * s.b, 110, 620, .5 / s.b / 2, 1.3), i * 4, .36, 0, 0)
    s.chord(pad, P[8:], 32, 4, .13, lo=260, hi=1500, a=.6); s.beat(tom, 'X.....x.o..x..o.', 0, 20, .52, -.15, .35, f0=70); s.beat(taiko, 'X.........x.....', 16, 16, .62, 0, .35, duck=True); s.beat(tek, '..o...o.x...o.xo', 16, 16, .28, .4, .3); s.beat(clack, '....o.....o.....', 0, 20, .16, -.45, .5); s.beat(snare, '........x.......', 32, 12, .36, 0, .5, tone=150, k=11); s.beat(shaker, 'x.o-x.o-x.o-x.oo', 32, 12, .34, .35)
    s.arp(oud, P, 0, 4, [0, 0, None, 3, 0, None, 2, None, 0, 0, None, 4, 3, None, 2, 1], .25, .34, dl=.2, ln=1.8); s.seq(duduk, 'B4:3 A4:.5 G#4:.5 | F4:1 G#4:1 A4:2 | C5:1.5 B4:.5 A4:1 G#4:1 | E4:4 | G4:1.5 A4:.5 B4:2 | D5:1.5 C5:.5 A4:2 | G4:1 A4:1 C5:1 E5:1 | D#5:4', 16, 0, .4, 0, .65, .35)
    s.seq(horn, 'E3:4 | B3:4 | C4:4 | B3:4 | E4:3 D4:1 | D4:2 A3:2 | C4:2 G3:2 | B3:4', 48, 0, .4, .1, .5); s.seq(strings, 'E5:2 F5:1 E5:1 | D5:1 C5:1 B4:2 | C5:1.5 D5:.5 F5:2 | E5:3 B4:1 | G5:2 F#5:1 E5:1 | F5:2 D5:2 | E5:1 C5:1 G4:2 | F#4:2 D#5:2', 48, 0, .46, 0, .5, a=.15); s.add('drum', boom(), 0, .55, 0, .3); s.add('drum', boom(), 48, .6, 0, .3); s.add('mus', braam(name('E2')), 48, .3, 0, .4); return s.done(.14, .14)

def snow():                                                 # 흰 숨 설원: 유리 같은 소리와 넓은 공간, 느린 반박자
    s = Song(76, 64, duck=.35, rev=4.2, br=7000, dly=.75); C = [ch(x) for x in ('G2 D3 F#4 B4', 'A2 E3 E4 C#5', 'B2 F#3 D4 A4', 'F#2 C#3 E4 A4', 'G2 D3 F#4 B4', 'E3 B3 G4 D5', 'D3 A3 F#4 C#5', 'A2 E3 D4 A4')]; P = C + C; R = ['G1', 'A1', 'B1', 'F#1', 'G1', 'E2', 'D2', 'A1'] * 2
    s.chord(pad, P, 0, 4, .19, lo=400, hi=2600, a=1.3, r=2.2); s.chord(choir, [[c[2], c[3]] for c in P[4:]], 16, 4, .15, rev=.8); s.arp(glass, P, 0, 4, [2, 3, 5, 3, 6, 3, 5, 7], .5, .2, dl=.5, rev=.6, tr=12, ln=2)
    for i, r in enumerate(R): s.add('low', sub(name(r), 3.4 * s.b, .03, .5), i * 4, .42, 0, 0)
    s.beat(kick, 'x.........o.....', 16, 12, .46, 0, .2, duck=True, lo=43, k=6); s.beat(snare, '........o.......', 16, 12, .3, 0, .8, tone=170, k=9); s.beat(hat, 'o.-.o.--o.-.o-o-', 32, 8, .34, .3, .3, d=.03); s.beat(clack, '...-......-.....', 0, 16, .3, -.5, .9)
    s.seq(flute, 'F#5:3 E5:1 | C#5:3 A4:1 | D5:2 F#5:1 A5:1 | G#5:1 E5:3', 16, 0, .27, .1, .8, .4); s.seq(strings, 'B4:2 D5:1 F#5:1 | G5:2 E5:2 | F#5:3 C#5:1 | D5:2 E5:2 | B5:3 A5:1 | A5:2 E5:2 | F#5:2 D5:1 A5:1 | A5:4', 32, 0, .4, -.1, .7, a=.4); s.seq(keys, 'B5:.5 F#5:1.5 D5:2 | C#5:.5 E5:1.5 A5:2 | F#5:.5 D5:1.5 A5:2 | E5:4', 32, 0, .34, .25, .6, .5); return s.done(.12, .2)

def cave():                                                 # 달그늘 굴: 물방울이 울리는 어둠, 멀리서 들리는 두둑과 낮은 합창
    s = Song(66, 72, duck=.2, rev=4.2, dly=1.5); C = [ch(x) for x in ('E3 B3 D4 G4', 'C3 G3 B3 F#4', 'A2 E3 G3 C4', 'F2 C3 E3 B3')]; P = (C * 5)[:18]
    s.chord(pad, P, 0, 4, .2, lo=220, hi=1300, a=1.6, r=2.); s.seq(sub, ' '.join(f'{r}:4' for r in (['E2', 'C2', 'A1', 'F1'] * 5)[:18]), 0, 0, .34, 0, 0, bus='low')
    s.arp(glass, P, 0, 4, [7, None, None, 5, None, 6, None, None, 9, None, None, None, 6, None, None, None], .25, .26, dl=.7, rev=.7, tr=12); s.arp(kal, [[m for m in c] for c in P[4:]], 16, 4, [0, None, 2, 3, None, 5, None, 2], .5, .22, dl=.5, rev=.5, tr=12)
    s.seq(duduk, 'B4:2 D5:1 E5:1 | F#5:3 D5:1 | C5:2 B4:1 G4:1 | A4:4 | r:4 | E5:2 G5:1 F#5:1 | E5:1.5 D5:.5 C5:2 | B4:4', 16, 0, .34, -.15, .8, .4); s.seq(flute, 'E5:1 G5:1 B5:2 | A5:1 F#5:1 D5:2 | E5:1 C5:1 G5:2 | F#5:4', 52, 0, .24, .2, .9, .5)
    s.seq(choir, 'E4:4 | G4:4 | C4:4 | B3:4 | E4:4 | D4:4 | C4:4 | B3:4', 36, 0, .3, 0, .8); s.beat(taiko, 'X...............', 16, 12, .42, 0, .7); s.beat(clack, '......o.......-.', 0, 18, .3, .5, .9); s.beat(dum, 'x.....o...x.....', 32, 9, .4, -.2, .5); return s.done(.115, .13)

# ---------- 전투 ----------
def kit(s, a, bars, k, sn, h, g=1., tone=190, lo=47): s.beat(kick, k, a, bars, .72 * g, duck=True, lo=lo, rev=.04); s.beat(snare, sn, a, bars, .55 * g, rev=.28, tone=tone); s.beat(hat, h, a, bars, .5 * g, .22)
def ost(s, cs, a, d, pat, g=.34, step=.25, tr=0):
    for i, c in enumerate(cs):
        for j in range(int(d / step)):
            q = pat[j % len(pat)]
            if q is not None: s.add('mus', stacc(c[q % len(c)] + 12 * (q // len(c)) + tr, step * s.b * .7, 1.), a + i * d + j * step, g * (1.25 if j % 4 == 0 else .85), .25 * (-1) ** j, .22)
def hit(s, b, m, g=1.): s.add('drum', boom(.9), b, .55 * g, 0, .25); s.add('drum', crash(), b, .7 * g, 0, .3); s.add('mus', braam(m), b, .38 * g, 0, .35)

def b_field():                                              # 들판 전투: 빠른 현악과 단단한 드럼
    s = Song(136, 128, duck=.55, rel=.12, rev=1.5); C = THC; R = [name(r) for r in ROOT]; S = [0, 0, 2, 0, 3, 0, 2, 0, 0, 0, 2, 3, 4, 3, 2, 0]; seq = [0, 1, 2, 3] + list(range(8)) + list(range(8)) + [6, 6, 7, 7] + list(range(8))
    for i, k in enumerate(seq): ost(s, [C[k]], i * 4, 4, S, .36, tr=12 if i > 11 else 0); [s.add('low', reese(R[k], .4 * s.b, 200, 1500, 1, 1.9), i * 4 + j * .5, .36 * (1 if j % 2 else 1.1), 0, 0) for j in range(8) if not 20 <= i < 24]
    hit(s, 0, 38, .8); kit(s, 0, 4, 'X.......x.....x.', '............o.oo', 'x.o.x.o.x.o.x.o.', .8); kit(s, 16, 16, 'X..x..x.X..x....', '....X.......X..o', 'x.ooX.oox.ooX.oo'); kit(s, 96, 8, 'X..x..x.X.x..x..', '....X..o.o..X.oo', 'xoxoXoxoxoxoXoxo'); s.beat(tom, 'X..x..x..x..x.xx', 80, 4, .6, -.1, .3, f0=80); s.beat(taiko, 'X.......X.......', 80, 4, .7, 0, .3, duck=True); s.add('drum', rise(8 * s.b), 88, .7)
    s.seq(horn, 'D4:1 r:.5 D4:.5 F4:1 A4:1 | Bb4:2 A4:1 F4:1 | C5:2 A4:1 G4:1 | G4:1 E4:1 C4:2 | D4:1 r:.5 F4:.5 A4:1 D5:1 | F5:2 D5:2 | Bb4:1 D5:1 G4:2 | A4:4', 16, 0, .52, 0, .35); s.arp(syn, [C[k] for k in range(8)], 16, 4, [0, 3, 5, 3], .25, .13, dl=.2, tr=12, k=16)
    s.seq(strings, THEME, 48, 0, .62, -.1, .4, a=.06, v=.9); s.seq(horn, THEME, 48, -12, .34, .15, .35); hit(s, 48, 38); hit(s, 96, 38); s.seq(strings, THEME, 96, 0, .6, -.1, .4, a=.06, v=.9); s.seq(choir, THEME, 96, 0, .3, 0, .5); s.chord(pad, [C[k] for k in range(8)], 96, 4, .16, lo=700, hi=5000, a=.05); return s.done(.17, .18)

def b_mount():                                              # 산지 전투: 셋잇단 북과 거친 저음 (12/8 느낌)
    s = Song(118, 112, duck=.5, rel=.12, rev=1.8, br=4200); t3 = 1 / 3; R = ['E2', 'E2', 'F2', 'E2', 'E2', 'G2', 'F2', 'D#2']; P = [ch(x) for x in ('E3 G#3 B3', 'E3 G#3 B3', 'F3 A3 C4', 'E3 G#3 B3', 'E3 G3 B3', 'G3 B3 D4', 'F3 A3 C4', 'D#3 F#3 A3')]
    for i in range(28):
        k = i % 8; r = name(R[k]); [s.add('low', wob(r, l * t3 * s.b * .92, 1 / (3 * t3 * s.b)), i * 4 + o * t3, .34, 0, 0) for o, l in ((0, 3), (3, 2), (5, 1), (6, 3), (9, 1), (10, 2))]
        if i >= 4: ost(s, [P[k]], i * 4, 4, [0, 1, 2, 3, 2, 1, 0, 2, 1, 3, 2, 1], .3, t3, 12 if i >= 16 else 0)
    s.beat(tom, 'X.xx.xX.xxox', 0, 28, .6, -.25, .22, t3, f0=74); s.beat(tom, '..o..o.xo.xx', 8, 26, .46, .35, .25, t3, f0=118); s.beat(taiko, 'X.....X.....', 0, 28, .78, 0, .25, t3, duck=True); s.beat(snare, '...X.....X.o', 16, 8, .5, 0, .3, t3, tone=165); s.beat(snare, '...X.....X.o', 64, 12, .55, 0, .3, t3, tone=165); s.beat(hat, 'x.ox.ox.ox.o', 16, 24, .42, .3, .1, t3); s.beat(clack, '..o..o..o..o', 32, 20, .2, -.5, .3, t3)
    hit(s, 0, 40); hit(s, 32, 40, .8); hit(s, 64, 40); s.add('drum', rise(4 * s.b), 60, .7)
    s.seq(duduk, f'B4:2 C5:{t3} B4:{t3} A4:{t3} G#4:1 | F4:1 G#4:1 B4:2 | C5:2 A4:1 F4:1 | G#4:3 r:1 | B4:2 E5:2 | D5:1 B4:1 G4:2 | A4:1 C5:1 F5:2 | D#5:4', 32, 0, .55, 0, .4, .2); s.seq(horn, 'E4:2 F4:1 G#4:1 | B4:3 G#4:1 | A4:2 C5:2 | B4:4 | E5:2 D5:1 B4:1 | D5:2 G4:2 | C5:2 A4:2 | B4:2 D#4:2 | E4:2 F4:1 G#4:1 | B4:3 G#4:1 | A4:2 C5:2 | E5:4', 64, 0, .55, 0, .35); s.seq(strings, 'E5:4 | G#5:4 | A5:4 | G#5:4 | G5:4 | D5:4 | F5:4 | F#5:4 | E5:4 | G#5:4 | A5:4 | B5:4', 64, 0, .34, 0, .4, a=.1); return s.done(.17, .17)

def b_snow():                                               # 설원 전투: 빠르게 쪼갠 드럼과 차가운 신스
    s = Song(172, 160, duck=.5, rel=.1, rev=2.6, br=7500); C = [ch(x) for x in ('F#3 C#4 E4 A4', 'D3 A3 C#4 F#4', 'A3 E4 G#4 C#5', 'E3 B3 E4 G#4')]; R = ['F#1', 'D2', 'A1', 'E2']
    for i in range(20): k = i % 4; s.add('mus', np.zeros(10), 0); s.chord(pad, [C[k]], i * 8, 8, .19 if i < 16 else .22, lo=500, hi=4200, a=.3); [s.add('low', reese(name(R[k]), l * s.b * .95, 170, 1300, 1 / (2 * s.b), 1.8), i * 8 + o, .4, 0, 0) for o, l in ((0, 1.5), (1.5, 1), (3, 1), (4, 1.5), (6, .75), (7, .75))] if i >= 2 else None
    s.arp(glass, [C[i % 4] for i in range(20)], 0, 8, [0, 2, 3, 5, 3, 2, 6, 3], .5, .24, dl=.3, rev=.4, tr=12); s.arp(syn, [C[i % 4] for i in range(12)], 64, 8, [0, 0, 3, 0, 4, 0, 3, 2], .25, .11, dl=.2, tr=12, k=18, hi=7500)
    for a, n in ((16, 20), (112, 12)): s.beat(kick, 'X.........x.....', a, n, .74, duck=True); s.beat(snare, '....X..o.o..X..-', a, n, .56, 0, .25, tone=205); s.beat(hat, 'x.o.x.oox.o.x.o-', a, n, .46, .25)
    s.beat(kick, 'X...............', 96, 4, .7, duck=True); s.beat(snare, '........X.......', 96, 4, .5, 0, .7); s.add('drum', rise(8 * s.b), 104, .7); hit(s, 0, 30, .7); hit(s, 48, 30, .7); hit(s, 112, 30)
    s.seq(strings, 'C#5:3 E5:1 F#5:4 | A5:3 G#5:1 F#5:4 | E5:3 C#5:1 A4:4 | B4:4 G#4:4', 48, 0, .6, -.1, .5, a=.08); s.seq(flute, 'C#5:3 E5:1 F#5:4 | A5:3 G#5:1 F#5:4 | E5:3 C#5:1 A4:4 | B4:4 E5:4', 80, 0, .36, .15, .6, .3); s.seq(strings, 'F#5:3 G#5:1 A5:2 C#6:2 | B5:3 A5:1 F#5:4 | E5:2 A5:2 C#6:4 | B5:4 G#5:4 | A5:3 G#5:1 F#5:4 | F#5:2 A5:2 D6:4', 112, 0, .6, -.1, .5, a=.08); s.seq(horn, 'F#4:8 | D4:8 | A4:8 | G#4:8 | F#4:8 | D4:8', 112, 0, .4, .1, .4); return s.done(.165, .2)

def l_field():                                              # 들판 우두머리: 합창과 주제 선율, 몰아치는 두 배 빠르기 드럼
    s = Song(148, 144, duck=.55, rel=.1, rev=2.); C = THC; R = [name(r) for r in ROOT]
    for i in range(36):
        k = i % 8 if i < 32 else [6, 6, 7, 7][i - 32]; [s.add('low', reese(R[k], .22 * s.b, 220, 1900, 1, 2.2), i * 4 + j * .5 + o, .36, 0, 0) for j in range(8) for o in ((0, .25) if j % 2 else (0,))]; ost(s, [C[k]], i * 4, 4, [0, 2, 3, 2, 4, 3, 2, 3], .34, tr=12 if i % 16 > 7 else 0)
    s.chord(choir, [[m + 12 for m in c[1:]] for c in C] * 4, 0, 4, .2, rev=.5); hit(s, 0, 38); hit(s, 32, 38); hit(s, 64, 38); hit(s, 96, 38); hit(s, 128, 45, .8); kit(s, 0, 8, 'X...x...X...x.x.', '....o.......x.oo', 'x.o.x.o.x.o.x.o.', .85); kit(s, 32, 8, 'X.xX..x.X.xX..x.', '....X..o....X.o.', 'xoxoXoxoxoxoXoxo'); kit(s, 96, 12, 'X.xXx.x.X.xXx.xx', '....X..o.o..X.oo', 'xoxoXoxoxoxoXoxo', 1.05); s.beat(taiko, 'X..X..X.X..X..X.', 64, 8, .8, 0, .3, duck=True); s.beat(tom, '..x..x.x..x..xxx', 64, 8, .55, .2, .3); s.add('drum', rise(8 * s.b), 88, .8)
    s.seq(horn, THEME, 32, -12, .62, 0, .35); s.seq(horn, THEME, 32, 0, .3, .2, .35); s.seq(choir, 'D5:4 | F5:2 D5:2 | C5:4 | E5:4 | F5:4 | D5:4 | Bb4:2 D5:2 | C#5:4', 64, 0, .5, 0, .6); s.seq(strings, THEME, 96, 0, .66, -.1, .4, a=.05, v=1.); s.seq(horn, THEME, 96, -12, .55, .1, .35); s.arp(syn, C * 2, 64, 4, [0, 3, 2, 5, 3, 4, 2, 3], .25, .13, tr=12, k=16); s.seq(strings, 'Bb5:2 A5:2 | G5:4 | A5:2 G5:2 | E5:2 C#5:2', 128, 0, .6, -.1, .4, a=.05); return s.done(.18, .18)

def l_mount():                                              # 산지 우두머리: 일곱 박으로 비틀거리는 거대한 발걸음
    s = Song(140, 126, duck=.5, rel=.13, rev=2.2, br=3600); B = 3.5; R = ['E1', 'E1', 'F1', 'E1', 'G1', 'F1', 'D#1', 'E1']; P = [ch(x) for x in ('E3 G#3 B3 E4', 'E3 G#3 B3 E4', 'F3 A3 C4 F4', 'E3 G#3 B3 E4', 'G3 B3 D4 G4', 'F3 A3 C4 F4', 'D#3 F#3 A3 C4', 'E3 G#3 B3 E4')]
    for i in range(36):
        k = i % 8; a = i * B; r = name(R[k]) + 12; [s.add('low', reese(r, l * s.b * .9, 160, 1500, .9, 2.4), a + o, .42, 0, 0) for o, l in ((0, .9), (1, .9), (2, .5), (2.5, .5), (3, .45))]
        if i >= 4: ost(s, [P[k]], a, B, [0, 2, 1, 2, 3, 2, 1, 0, 2, 3, 4, 3, 2, 1], .32, tr=12 if i >= 20 else 0)
        s.beat(kick, 'X...X...X.....', a, 1, .8, duck=True, lo=42, k=5.5); s.beat(tom, 'X...x...X.x.xo' if i % 2 else 'X...x...X...x.', a, 1, .6, -.2, .3, f0=66)
        if i >= 8: s.beat(snare, '....X.....X...', a, 1, .54, 0, .3, tone=150); s.beat(hat, 'x.o.x.o.x.o.oo', a, 1, .42, .3)
        if i % 8 == 0: hit(s, a, 40)
        if i >= 20: s.chord(choir, [[m + 12 for m in P[k][:3]]], a, B, .18, rev=.6)
    s.beat(clack, 'o...o...o.o.o.', 0, 36, .2, .5, .3)
    s.seq(horn, 'E3:2 F3:1.5 | G#3:3.5 | A3:2 C4:1.5 | B3:3.5 | D4:2 B3:1.5 | C4:2 A3:1.5 | F#3:2 A3:1.5 | G#3:3.5', 28, 0, .68, 0, .4); s.seq(duduk, 'B4:2 C5:.5 B4:1 | G#4:3.5 | A4:1 C5:1 F5:1.5 | E5:3.5 | D5:2 B4:1.5 | C5:1 A4:1 F4:1.5 | F#4:1 A4:1 C5:1.5 | B4:3.5', 56, 0, .6, 0, .45, .2); s.seq(strings, 'E5:2 F5:1.5 | G#5:3.5 | A5:2 F5:1.5 | G#5:2 E5:1.5 | G5:2 D5:1.5 | C6:2 A5:1.5 | A5:2 F#5:1.5 | G#5:3.5', 70, 0, .6, -.1, .4, a=.06); s.seq(horn, 'E4:2 F4:1.5 | G#4:3.5 | A4:2 C5:1.5 | B4:3.5 | D5:2 B4:1.5 | C5:2 A4:1.5 | F#4:2 A4:1.5 | G#4:3.5', 98, 0, .62, .1, .4); return s.done(.18, .16)

def l_snow():                                               # 설원 우두머리: 묵직한 반박자, 일렁이는 저음, 오로라 같은 합창
    s = Song(150, 144, duck=.55, rel=.14, rev=3.4, br=7000); C = [ch(x) for x in ('C#3 G#3 C#4 E4', 'A2 E3 A3 C#4', 'E3 B3 E4 G#4', 'B2 F#3 B3 D#4', 'C#3 G#3 C#4 E4', 'A2 E3 A3 C#4', 'F#3 C#4 F#4 A4', 'G#2 D#3 G#3 C4')]; R = ['C#2', 'A1', 'E2', 'B1', 'C#2', 'A1', 'F#1', 'G#1']
    for i in range(36):
        k = i % 8; a = i * 4; r = name(R[k])
        if 8 <= i < 16 or i >= 24: [s.add('low', wob(r, l * s.b * .95, q / s.b), a + o, .42, 0, 0) for o, l, q in ((0, 1.5, 1), (1.5, .5, 2), (2, 1, 3), (3, 1, 2))]
        else: s.add('low', sub(r, 3.6 * s.b, .02, .3), a, .46, 0, 0)
    s.chord(pad, C * 4 + C[:4], 0, 4, .19, lo=450, hi=4000, a=.4); s.arp(glass, C * 4 + C[:4], 0, 4, [0, 3, 5, 2, 4, 3, 6, 5], .5, .26, dl=.4, rev=.45, tr=12); s.arp(syn, C * 2 + C[:4], 64, 4, [0, 3, 2, 3, 5, 3, 2, 4], .25, .12, dl=.25, tr=12, k=17)
    for a, n in ((32, 8), (96, 12)): s.beat(kick, 'X.....x...x.....', a, n, .84, duck=True, lo=42, k=5.5); s.beat(snare, '........X.......', a, n, .7, 0, .5, tone=170, k=10); s.beat(hat, 'x.xox.xxx.xoxoxx', a, n, .44, .25)
    s.beat(taiko, 'X.....X...X.....', 0, 8, .66, 0, .4, duck=True); s.beat(taiko, 'X..x..X...X..x..', 64, 8, .8, 0, .35, duck=True); s.beat(tom, '..x..x..x..xx.xx', 80, 4, .55, -.2, .3); s.add('drum', rise(8 * s.b), 24, .7); s.add('drum', rise(8 * s.b), 88, .8); [hit(s, b, 37) for b in (0, 32, 64, 96)]
    M1 = 'G#4:2 C#5:2 | E5:3 D#5:1 | B4:2 E5:2 | F#5:4 | G#5:2 E5:2 | C#5:3 E5:1 | F#5:2 A5:2 | G#5:4'; s.seq(choir, M1, 32, 0, .5, 0, .6); s.seq(horn, M1, 32, -12, .46, .1, .4); s.seq(strings, 'C#5:4 | E5:4 | G#5:4 | F#5:4 | E5:4 | C#5:4 | A4:4 | C5:4', 64, 0, .5, 0, .6, a=.3); s.seq(strings, M1 + ' | G#5:2 C#6:2 | B5:2 A5:2 | G#5:2 E5:2 | D#5:4', 96, 0, .62, -.1, .45, a=.06); s.seq(choir, M1, 96, 0, .42, .1, .6); s.seq(horn, M1, 96, -12, .5, .1, .4); return s.done(.175, .2)

def b_cave():                                               # 굴 속 전투: 다섯 박으로 쫓기는 손북과 튕기는 저음
    s = Song(152, 160, duck=.5, rel=.11, rev=1.7); C = [ch(x) for x in ('E3 B3 E4 G4', 'F3 C4 E4 A4', 'D3 A3 D4 F4', 'E3 B3 D4 G#4')]; R = ['E2', 'F2', 'D2', 'E2']; P = [0, None, 3, 2, None, 4, 0, 3, None, 5]
    for i in range(32): c = C[i % 4]; a = i * 5; ost(s, [c], a, 5, [0, 0, 3, 0, 2, 0, 0, 4, 0, 3, 0, 0, 5, 0, 4, 0, 3, 0, 2, 0], .3 if i < 16 else .36); [s.add('low', reese(name(R[i % 4]), .42 * s.b, 180, 1500, 1, 1.8), a + o, .42, 0, 0) for o in (0, .75, 1.5, 3, 3.75, 4.5)]
    for a, n in ((0, 4), (20, 12), (100, 12)): s.beat(dum, 'X..x..x...X..x..o.x.', a, n, .62, -.15, .15, duck=True); s.beat(tek, '..o..x..o.o..x..x..o', a, n, .5, .25, .2)
    for a, n in ((20, 12), (100, 12)): s.beat(kick, 'X.....x.....X.......', a, n, .8, duck=True); s.beat(snare, '........X.......o.X.', a, n, .55, 0, .3, tone=210); s.beat(hat, 'x.o.x.o.x.o.x.o.x.oo', a, n, .42, .25)
    s.beat(taiko, 'X.....X.....X...x.x.', 80, 4, .75, 0, .4, duck=True); s.arp(santur, C * 2, 80, 5, P, .5, .26, dl=.35, tr=12); s.add('drum', rise(5 * s.b), 95, .7); [hit(s, b, 40, .8) for b in (0, 20, 100)]
    M1 = 'E5:1.5 G5:.5 F5:1 E5:2 | C5:1.5 E5:.5 A5:1 G5:2 | F5:1.5 E5:.5 D5:1 A4:2 | B4:2 D5:1 G#4:2 | E5:1.5 B5:.5 A5:1 G5:2 | A5:1.5 G5:.5 F5:1 C5:2 | D5:1 F5:1 A5:1 G5:1 F5:1 | E5:5'; s.seq(duduk, M1, 40, 0, .5, -.1, .4, .15); s.seq(strings, M1, 100, 0, .56, -.1, .45, a=.05, v=.9); s.seq(horn, M1, 100, -12, .36, .15, .4); s.arp(syn, C * 2, 40, 5, [0, 3, 2, 5, 4], .25, .12, dl=.2, tr=12, k=17); return s.done(.17, .17)

def l_cave():                                               # 굴지기: 세 박으로 내려찍는 무거운 춤, 아래에서 부르는 합창
    s = Song(118, 144, duck=.55, rev=2.6); C = [ch(x) for x in ('E3 B3 E4 G4', 'C3 G3 C4 E4', 'F3 C4 F4 A4', 'B2 F#3 B3 D#4', 'E3 B3 E4 G4', 'A2 E3 A3 C4', 'F3 C4 F4 A4', 'B2 F#3 A3 D#4')]; R = ['E2', 'C2', 'F1', 'B1', 'E2', 'A1', 'F1', 'B1']
    for i in range(24): k = i % 8; a = i * 6; ost(s, [C[k]], a, 6, [0, 0, 2, 3, 2, 0, 4, 3, 2, 3, 2, 0], .32, .5); [s.add('low', reese(name(R[k]), d * s.b * .95, 130, 1000, 1.5, 2.), a + o, .46, 0, 0) for o, d in ((0, 1.5), (2, 1), (3, 1.5), (5, 1))]
    s.chord(pad, C * 3, 0, 6, .16, lo=350, hi=3200, a=.4); s.beat(taiko, 'X.....x...X...X.....x.x.', 0, 24, .8, 0, .35, duck=True); s.beat(tom, '....x.......o...x.x.....', 24, 20, .5, -.25, .3)
    for a, n in ((48, 8), (96, 8)): s.beat(kick, 'X.....x.....X...x.......', a, n, .82, duck=True, lo=43, k=5.5); s.beat(snare, '........X...........X.o.', a, n, .66, 0, .4, tone=165, k=11); s.beat(hat, 'x.o.x.x.o.x.x.o.x.x.o.xx', a, n, .4, .25)
    [hit(s, b, 28) for b in (0, 48, 96)]; s.add('drum', rise(6 * s.b), 42, .8); s.add('drum', rise(6 * s.b), 90, .8); s.arp(glass, C, 48, 6, [5, None, 7, None, 6, None], .5, .22, dl=.4, tr=12)
    M1 = 'E5:2 B4:1 G5:3 | E5:2 C5:1 G5:3 | F5:2 A5:1 C6:3 | B5:4 F#5:2 | G5:2 E5:1 B5:3 | A5:2 E5:1 C5:3 | F5:1 G5:1 A5:1 C6:3 | B5:6'; s.seq(choir, M1, 48, -12, .56, 0, .6); s.seq(horn, M1, 48, -12, .42, .1, .4); s.seq(strings, M1, 96, 0, .58, -.1, .45, a=.06, v=.9); s.seq(choir, M1, 96, 0, .42, .1, .6); s.seq(horn, 'E4:3 G4:3 | C4:3 E4:3 | F4:3 A4:3 | F#4:3 D#4:3', 24, 0, .46, 0, .4); return s.done(.17, .17)

ALL = ['title', 'village', 'field', 'mount', 'snow', 'b_field', 'b_mount', 'b_snow', 'l_field', 'l_mount', 'l_snow', 'cave', 'b_cave', 'l_cave']
def enc(y, f, kbps):                                        # ffmpeg 이 있으면 쓰고, 없으면 Windows 에 들어 있는 변환기를 쓴다
    d = tempfile.gettempdir(); w = os.path.join(d, f'dinoage_{f}.wav'); o = os.path.join(d, f'dinoage_{f}.mp3')
    with wave.open(w, 'wb') as h: h.setnchannels(2); h.setsampwidth(2); h.setframerate(SR); h.writeframes((np.clip(y, -1, 1).T * 32767).astype('<i2').tobytes())
    try: r = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', o]).returncode
    except FileNotFoundError: r = subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', str(pathlib.Path(__file__).parent / 'mp3.ps1'), w, o, str(kbps)], stdout=subprocess.DEVNULL).returncode
    assert r == 0, f'{f} 변환 실패'; b = open(o, 'rb').read(); os.remove(o); return base64.b64encode(b).decode(), w
if __name__ == '__main__':
    for k in sys.argv[1:] or ALL:
        M.rng.bit_generator.state = np.random.default_rng(zlib.crc32(k.encode())).bit_generator.state; s, y = globals()[k](); e, w = enc(y, k, 128); f = M.OUT / f'{k}.js'; f.write_text(f"AUD.len_{k}={s.len:.6f};AUD.{k}='{e}';\n", newline='\n'); a = y[:, :int(s.len * SR)]
        if '--keep' not in os.environ.get('SCORE', ''): os.remove(w)
        print(k, f'{s.len:.1f}s rms {20 * np.log10(np.sqrt((a ** 2).mean())):.1f}dB peak {np.abs(y).max():.2f}', f.stat().st_size // 1024, 'KB', flush=True)
