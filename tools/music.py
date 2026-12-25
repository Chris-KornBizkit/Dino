"""다이노 에이지 악기 합성과 효과음 제작기. 모든 악기 소리를 직접 합성한다. 배경 음악은 score.py 에서 만든다.
사용: python tools/music.py  →  www/audio/sfx.js"""
import numpy as np, subprocess, base64, sys, pathlib, tempfile, os
from scipy.signal import lfilter, butter, fftconvolve, sosfilt
SR = 44100; rng = np.random.default_rng(7); OUT = pathlib.Path(__file__).parent.parent / 'www/audio'; OUT.mkdir(exist_ok=True)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR
bp = lambda x, a, b, o=2: sosfilt(butter(o, [a, min(b, SR * .45)], 'band', fs=SR, output='sos'), x)
lp = lambda x, f, o=2: sosfilt(butter(o, min(f, SR * .45), 'low', fs=SR, output='sos'), x)
hp = lambda x, f, o=2: sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def env(n, a, r, s=1.0):
    e = np.ones(n) * s; A = min(n, int(a * SR)); Rn = min(n, int(r * SR)); e[:A] *= np.sin(np.linspace(0, np.pi / 2, A)) ** 2; e[n - Rn:] *= np.cos(np.linspace(0, np.pi / 2, Rn)) ** 2; return e
def pluck(m, d, br=.5, damp=.9965):                       # 하프·류트: 현 진동 모델
    f = hz(m); P = SR / f; N = int(P); n = int((d + 1.4) * SR); ex = np.zeros(int(n * 1.02)); b = rng.uniform(-1, 1, N); b = lp(b, 900 + br * 7000, 1); b -= b.mean(); ex[:N] = b; k = int(N * .22); ex[k:k + N] -= b * .8
    g = damp ** (110 / f * 2 if f > 110 else 1); a = np.zeros(N + 2); a[0] = 1; a[N] = -g * .5; a[N + 1] = -g * .5; y = lfilter([1], a, ex)
    y = np.interp(np.arange(n) * f * (N + .5) / SR, np.arange(len(y)), y, right=0); body = bp(y, 180, 420) * .5 + bp(y, 700, 1300) * .25; y = y + body; y *= np.exp(-np.arange(n) / SR * (.5 + f / 900)); y[-2000:] *= np.linspace(1, 0, 2000); return y / (np.abs(y).max() + 1e-9)
def harm(m, d, amps, a, r, vib=.004, vf=5.2, dl=.3, det=0., scoop=0.):   # 배음 합성 기본
    t = T(d + r); v = vib * np.clip((t - dl) / .5, 0, 1) * np.sin(2 * np.pi * vf * t + rng.uniform(0, 6)); drift = np.interp(t, np.linspace(0, d + r, 9), rng.normal(0, .0012, 9)); f = hz(m) * (1 + v + drift + det - scoop * np.exp(-t * 18)); ph = 2 * np.pi * np.cumsum(f) / SR; y = np.zeros(len(t))
    for i, A in enumerate(amps, 1):
        if hz(m) * i > 15000: break
        y += (A(t) if callable(A) else A) * np.sin(i * ph + rng.uniform(0, 6))
    return y * env(len(t), a, r)
def strings(m, d, v=.6, a=.45, r=.9, n=6):                 # 현악 합주: 여러 연주자를 겹친다
    L = np.zeros(int((d + r) * SR)); Rr = L.copy(); f = hz(m); H = min(26, int(9000 / f)); w = [(1 / i ** 1.15) * (1 + .7 * np.exp(-((f * i - 550) / 300) ** 2) + .5 * np.exp(-((f * i - 1500) / 600) ** 2)) * np.exp(-f * i / (2400 + v * 3200)) for i in range(1, H + 1)]
    for k in range(n):
        y = harm(m, d, w, a * rng.uniform(.8, 1.25), r, .0035, rng.uniform(4.7, 6), .25, rng.normal(0, .0022))[:len(L)]; p = k / (n - 1); L[:len(y)] += y * (1 - p * .75); Rr[:len(y)] += y * (.25 + p * .75)
    nz = bp(rng.normal(0, 1, len(L)), 1800, 6000) * .012 * env(len(L), a, r); return np.stack([L + nz, Rr + nz]) / n * 1.1
def stacc(m, d=.16, v=.8): return strings(m, d, v, .012, .14, 4)
def flute(m, d, v=.6):                                      # 대나무 피리: 숨소리와 음끝 떨림
    t = T(d + .16); f = hz(m); y = harm(m, d, [1, .34 + .1 * v, .2, .06, .035], .055, .16, .0065, 5.3, .22, scoop=.028); br = rng.normal(0, 1, len(t)); br = bp(br, f * .85, f * 1.2) * .55 + bp(br, f * 1.9, f * 2.3) * .3 + hp(br, 4500) * .035; ch = bp(rng.normal(0, 1, len(t)), f * 1.8, f * 4) * np.exp(-t * 38) * .8; y = y * (1 + .12 * np.sin(2 * np.pi * 5.3 * t) * np.clip((t - .25) * 3, 0, 1)); return (y + br * .5 * env(len(t), .03, .16) + ch) * .75
def choir(m, d, v=.5):
    f = hz(m); w = [(1 / i) * (np.exp(-((f * i - 480) / 170) ** 2) * 1.7 + np.exp(-((f * i - 900) / 220) ** 2) * .8 + .22 * np.exp(-((f * i - 2700) / 450) ** 2) + .16 / i) for i in range(1, 18)]; L = 0; Rr = 0
    for k in range(5): y = harm(m, d, w, .7, 1.2, .006, rng.uniform(4.6, 5.8), .3, rng.normal(0, .0035)); L = L + y * (1 - k * .16); Rr = Rr + y * (.36 + k * .16)
    return np.stack([L, Rr]) * .5
def horn(m, d, v=.7):
    f = hz(m); amps = [(lambda t, i=i: (1 / i ** (.75 + .5 * (1 - v))) * np.exp(-f * i / 2600) * (1 - np.exp(-t * (26 / i)))) for i in range(1, 15)]; y = sum(harm(m, d, amps, .05, .28, .003, 5, .5, x) for x in (-.0018, 0, .002)); return lp(y / 3, 3600)
def kal(m, d=1.6):                                          # 칼림바
    t = T(d); f = hz(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 3) + .3 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 16) + .12 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 6) + bp(rng.normal(0, 1, len(t)), 1500, 4000) * np.exp(-t * 130) * .4)
def bell(m, d=3.5):
    t = T(d); f = hz(m); return sum(a * np.sin(2 * np.pi * f * r * t + p) * np.exp(-t * k) for r, a, k, p in ((1, 1, 1.1, 0), (2.01, .5, 1.7, 1), (2.76, .35, 2.6, 2), (5.4, .2, 5, 1), (8.9, .09, 9, 0))) * .55 * np.clip(t * 400, 0, 1)
def taiko(v=1., lo=52, d=1.1):
    t = T(d); f = lo * (1 + 1.1 * np.exp(-t * 32)); y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5.2) + .45 * np.sin(2 * np.pi * np.cumsum(f * 1.59) / SR) * np.exp(-t * 9) + .25 * np.sin(2 * np.pi * np.cumsum(f * 2.3) / SR) * np.exp(-t * 14); y += lp(rng.normal(0, 1, len(t)), 1500) * np.exp(-t * 60) * 1.1 + bp(rng.normal(0, 1, len(t)), 200, 900) * np.exp(-t * 22) * .5; return np.tanh(y * 1.5 * v) * v
def frame(v=1.): t = T(.45); return (np.sin(2 * np.pi * np.cumsum(118 * (1 + .5 * np.exp(-t * 45))) / SR) * np.exp(-t * 13) + bp(rng.normal(0, 1, len(t)), 500, 3000) * np.exp(-t * 40) * .7) * v
def clack(v=1.): t = T(.2); return (np.sin(2 * np.pi * 880 * t) * np.exp(-t * 55) + np.sin(2 * np.pi * 1370 * t) * np.exp(-t * 70) * .6 + hp(rng.normal(0, 1, len(t)), 2000) * np.exp(-t * 220) * .5) * v
def shaker(v=1., d=.09): t = T(d + .05); return bp(rng.normal(0, 1, len(t)), 5000, 11000) * np.sin(np.clip(t / d, 0, 1) * np.pi) ** 1.5 * v * .5
def ir(sec=2.6, br=4500):
    t = T(sec); o = []
    for c in range(2):
        x = rng.normal(0, 1, len(t)); y = lp(x, br, 1) * np.exp(-t * 6.9 / sec) * .6 + lp(x, 1200, 1) * np.exp(-t * 5 / sec) * .6; y[:int(.018 * SR)] = 0
        for k in range(9): y[int(rng.uniform(.012, .09) * SR)] += rng.choice([-1, 1]) * rng.uniform(2, 5)
        o.append(y / np.sqrt((y ** 2).sum()))
    return o
class Mix:
    def __init__(s, bpm, beats, tail=3.5): s.b = 60 / bpm; s.len = beats * s.b; n = int((s.len + tail) * SR); s.dry = np.zeros((2, n)); s.wet = np.zeros((2, n))
    def add(s, y, beat, g=.3, pan=0., rev=.35, hum=.008):
        i = max(0, int((beat * s.b + rng.uniform(-hum, hum)) * SR)); y = np.asarray(y)
        if y.ndim == 1: y = np.stack([y * np.cos((pan + 1) * np.pi / 4), y * np.sin((pan + 1) * np.pi / 4)]) * 1.2
        n = min(y.shape[1], s.dry.shape[1] - i)
        if n > 0: s.dry[:, i:i + n] += y[:, :n] * g; s.wet[:, i:i + n] += y[:, :n] * g * rev
    def mel(s, inst, notes, at=0, tr=0, g=.3, pan=0., rev=.4, **k):
        b = at
        for tok in notes.split():
            n, d = tok.split(':'); d = float(d)
            if n != 'r': s.add(inst(name(n) + tr, d * s.b * .96, **k), b, g * rng.uniform(.9, 1.06), pan, rev)
            b += d
        return b
    def done(s, sec=2.6, rv=1., br=4500):
        I = ir(sec, br); w = np.stack([fftconvolve(s.wet[c], I[c])[:s.dry.shape[1]] for c in range(2)]); y = s.dry + w * rv * 1.5; y = np.stack([hp(c, 32) for c in y]); y /= np.percentile(np.abs(y), 99.7) * 1.25; y = np.tanh(y * .95); y[:, -int(.5 * SR):] *= np.linspace(1, 0, int(.5 * SR)); return y * .88
PC = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def name(n): p = PC[n[0]]; i = 1; 
def name(n):
    p = PC[n[0]]; i = 1
    while n[i] in '#b': p += 1 if n[i] == '#' else -1; i += 1
    return p + 12 * (int(n[i:]) + 1)
def ch(s): return [name(x) for x in s.split()]

def enc(y, br, f):
    f = os.path.join(tempfile.gettempdir(), 'moonfeather_' + os.path.basename(f))
    p = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', str(y.shape[0]), '-i', '-', '-c:a', 'libmp3lame', '-b:a', br, f], input=(np.clip(y, -1, 1).T * 32767).astype('<i2').tobytes()); assert p.returncode == 0; return base64.b64encode(open(f, 'rb').read()).decode()

def sfx():
    N = lambda d: rng.normal(0, 1, int(d * SR)); S = {}; ex = lambda d, k: np.exp(-T(d) * k)
    def sweep(d, a, b): t = T(d); return np.sin(2 * np.pi * np.cumsum(a * (b / a) ** (t / d)) / SR)
    def wh(d, a, b, g=1.):
        x = N(d); o = np.zeros(len(x)); n = 24; w = len(x) // n + 1
        for i in range(n): f = a + (b - a) * np.sin(np.pi * i / n); seg = bp(x, f * .7, f * 1.4, 1); e = np.clip(1 - np.abs(np.arange(len(x)) - (i + .5) * w) / w, 0, 1); o += seg * e
        return o * np.sin(np.linspace(0, np.pi, len(x))) ** 1.6 * g
    def pad(*L): n = max(len(x) + int(o * SR) for x, o in L); y = np.zeros(n); [y.__setitem__(slice(int(o * SR), int(o * SR) + len(x)), y[int(o * SR):int(o * SR) + len(x)] + x) for x, o in L]; return y
    thud = lambda f, d, k: sweep(d, f * 2.4, f) * ex(d, k)
    S['tap'] = lp(clack(.5), 2600) * .5; S['hit'] = pad((thud(70, .3, 15) * 1.1 + lp(N(.3), 1800) * ex(.3, 32) * .9, 0), (bp(N(.12), 1500, 5000) * ex(.12, 45) * .4, .004)); S['crit'] = pad((thud(48, .6, 7) * 1.3 + lp(N(.6), 2400) * ex(.6, 14), 0), (bp(N(.4), 900, 7000) * ex(.4, 17) * .7, .01), (thud(60, .3, 12) * .7, .07)); S['miss'] = wh(.28, 500, 1900, .8); S['slash'] = pad((wh(.24, 900, 5200, .9), 0), (bell(94, .5) * ex(.5, 9) * .12, .1))
    S['shoot'] = pad((pluck(45, .2, .9, .9)[:9000] * .8, 0), (wh(.3, 1500, 3800, .7), .02)); S['boom'] = np.concatenate([wh(.13, 700, 2400, .6) for _ in range(5)]); S['cast'] = pad((sum(bell(x, 1.3) for x in (74, 81, 86)) * np.linspace(0, 1, int(1.3 * SR)) ** .4 * ex(1.3, 1.6) * .28, 0), (wh(.8, 400, 3600, .5), 0)); S['fire'] = (lp(N(1.), 1300) * (1 + .6 * np.sin(2 * np.pi * 17 * T(1.))) * np.clip(T(1.) * 14, 0, 1) * ex(1., 3.6) * 1.5 + thud(45, 1., 6) * .7); S['ice'] = pad(*[(bell(rng.integers(88, 104), .6) * ex(.6, 7) * .3, k * .035) for k in range(8)], (hp(N(.4), 4000) * ex(.4, 12) * .35, 0)); S['bolt'] = pad((hp(N(.12), 1500) * ex(.12, 30) * 1.2, 0), (lp(N(1.2), 700) * ex(1.2, 3.4) * 2.2, .04), (thud(38, 1., 5), .03))
    S['heal'] = pad(*[(bell(x, 1.4) * .3 + kal(x - 12, 1.4) * .3, i * .08) for i, x in enumerate((74, 78, 81, 86))]); S['buff'] = pad((taiko(.6, 60, .7) * .6, 0), (horn(57, .4) * .5 + horn(64, .4) * .5, .03)); mel = lambda inst, L, g=1.: pad(*[(inst(name(n), d) * g, o) for n, o, d in L])
    S['flute'] = mel(flute, [('A4', 0, .3), ('D5', .28, .28), ('F#5', .54, .3), ('E5', .82, .55)], .8); S['tame'] = pad((mel(flute, [('D5', 0, .14), ('F#5', .13, .14), ('A5', .26, .14), ('D6', .39, .8)], .5), 0), (mel(kal, [('D5', 0, 1), ('F#5', .13, 1), ('A5', .26, 1), ('D6', .39, 1.4)], .5), 0), (strings(62, 1, .4, .1, .6)[0] * .5, .36)); S['fail'] = mel(lambda x, d: horn(x, d) * .6, [('D4', 0, .22), ('C4', .22, .22), ('A3', .44, .5)])
    S['win'] = pad((mel(horn, [('D4', 0, .15), ('F#4', .16, .15), ('A4', .32, .15), ('D5', .48, 1.2), ('A4', .5, 1.2), ('F#4', .5, 1.2)], .45), 0), (taiko(.9, 52), .48), (strings(74, 1.2, .8, .05, .8)[0] * .5, .48), (frame(.6), 0), (frame(.6), .16), (frame(.7), .32)); S['up'] = pad((mel(kal, [(n, i * .075, 1.2) for i, n in enumerate(('D5', 'E5', 'F#5', 'A5', 'D6'))], .5), 0), (strings(69, .9, .5, .2, .7)[0] * .5, .15), (bell(86, 1.6) * .3, .36)); S['coin'] = pad((bell(96, .35) * ex(.35, 12) * .5, 0), (bell(101, .5) * ex(.5, 9) * .5, .06), (clack(.3), 0)); S['jar'] = pad(*[(bp(N(.09), 1200, 6500) * ex(.09, 40) * rng.uniform(.4, 1), rng.uniform(0, .13)) for _ in range(8)], (bell(98, .4) * .25, .12))
    def roar(f, d, r):
        t = T(d); w = 1 + .16 * np.sin(2 * np.pi * r * t + 2 * np.sin(2 * np.pi * 7 * t)); fr = f * (1.25 - .5 * (t / d) + .3 * np.sin(np.pi * t / d)) * w; ph = 2 * np.pi * np.cumsum(fr) / SR; s = np.tanh(3 * np.sin(ph) + 1.6 * np.sin(ph * .5) + N(d) * .9); y = bp(s, 120, 420) + bp(s, 500, 1100) * .8 + bp(s, 1700, 2900) * .25; return y * np.sin(np.pi * np.clip(t / d, 0, 1) ** .6) ** .9
    S['roar'] = roar(62, 1.25, 27); S['growl'] = roar(120, .5, 33) * .7; S['chirp'] = roar(330, .3, 24) * .6; S['start'] = pad((taiko(1., 44, 1.4), 0), (taiko(.8, 50), .13), (roar(75, .9, 25) * .5, .08), (wh(.5, 200, 1500, .6), 0)); S['step'] = lp(N(.09), 900) * ex(.09, 40) * .35; S['stomp'] = thud(42, .3, 13) * .55 + lp(N(.3), 500) * ex(.3, 22) * .5; S['guard'] = pad((bell(76, .6) * ex(.6, 7) * .35, 0), (thud(110, .2, 20), 0), (clack(.8) * .6, 0))
    I = ir(.8, 5000)[0]; out = []; idx = {}; pos = .05; out.append(np.zeros(int(.05 * SR)))
    for k, y in S.items():
        if k not in ('tap', 'step'): w = fftconvolve(y, I); y = np.concatenate([y, np.zeros(len(w) - len(y))]) + w * .22; y = y[:min(len(y), int((len(S[k]) / SR + .5) * SR))]
        y = y / (np.abs(y).max() + 1e-9) * {'tap': .3, 'step': .16, 'stomp': .4, 'growl': .5, 'chirp': .4}.get(k, .85); y[-800:] *= np.linspace(1, 0, 800); idx[k] = [round(pos, 4), round(len(y) / SR, 4)]; g = np.zeros(int(.08 * SR)); out += [y, g]; pos += (len(y) + len(g)) / SR
    return np.concatenate(out)[None], idx
if __name__ == '__main__':
    import json; y, idx = sfx(); (OUT / 'sfx.js').write_text(f"AUD.idx={json.dumps(idx)};AUD.sfx='{enc(y, '96k', 'sfx.mp3')}';\n"); print('sfx', f'{y.shape[1] / SR:.1f}s')
