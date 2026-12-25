"""구운 모델을 게임이 읽는 파일로 묶는다 (Python, Pillow, numpy).

    python tools/blender/pack.py <sculpt.py 가 만든 폴더> <공룡 번호>
"""
import base64, io, json, sys
from pathlib import Path
import numpy as np
from PIL import Image

src, no = Path(sys.argv[1]), sys.argv[2]
d = np.load(src / 'low.npz', allow_pickle=True)
b64 = lambda b: base64.b64encode(b).decode()
BV = np.vstack([d['V'], d['l_V']]); lo, hi = BV.min(0) - .001, BV.max(0) + .001  # 먼 모습의 점까지 담아야 넘친 점이 반대편으로 튀지 않는다

def part(p, off):
    """uv 가 갈리는 점은 나눠 담는다"""
    V, N, W, li, uv = (d[p + k] for k in ('V', 'N', 'W', 'li', 'uv'))
    key, idx = np.unique(np.concatenate([li[:, None], np.round(uv * 65535).astype(int)], 1), axis=0, return_inverse=True); idx = idx.ravel(); v = key[:, 0]
    a = np.zeros(len(key), np.dtype([('p', '<u2', 3), ('n', 'i1', 3), ('_', 'u1'), ('uv', '<u2', 2), ('b', 'u1', 3), ('w', 'u1', 3)])); assert a.dtype.itemsize == 20
    a['p'] = np.round((V[v] - lo) / (hi - lo) * 65535); a['n'] = np.round(N[v] * 127); a['uv'][:, 0] = np.clip(key[:, 1], 0, 65535); a['uv'][:, 1] = 65535 - np.clip(key[:, 2], 0, 65535)
    top = np.argsort(-W[v], 1)[:, :3]; w = np.take_along_axis(W[v], top, 1); w = w / w.sum(1, keepdims=True); q = np.round(w * 255).astype(int); q[:, 0] += 255 - q.sum(1); a['b'] = top; a['w'] = q
    vb, ib = a.tobytes(), idx.astype('<u2').tobytes(); assert len(key) < 65536
    pad = b'\0' * (-(off + len(vb)) % 4); return vb + pad + ib + b'\0' * (-len(ib) % 4), [off, len(key), off + len(vb) + len(pad), len(idx) // 3]

A, ha = part('', 0); L, hl = part('l_', len(A))
def webp(a, q): f = io.BytesIO(); Image.fromarray((np.clip(a, 0, 1) * 255).round().astype('uint8')).save(f, 'WEBP', quality=q, method=6, exact=True); return f.getvalue()
ao = np.clip(d['ao'][..., :1], 0, 1); col = np.clip(d['col'], 0, 1) * (.64 + .36 * ao ** .8) * np.array([1, 1, 1]); n = d['nrm'] * 2 - 1; n = np.stack([n[..., 0], n[..., 2], -n[..., 1]], -1); l = np.linalg.norm(n, axis=-1, keepdims=True); n = np.where(l > .2, n / np.maximum(l, .01), [0, 1, 0])
q = (86, 88) if 'meta' not in d else (82, 80); n = n * .5 + .5; g = d['glow'] if 'glow' in d else np.zeros(1)
if g.max() > .05: n = np.concatenate([n, 1 - .8 * np.clip(g, 0, 1)[..., None]], -1)  # 스스로 빛나는 정도는 결 그림의 투명도에 담는다
c, m = webp(col ** (1 / 2.2), q[0]), webp(n, q[1])
if 'meta' in d: M = json.loads(str(d['meta']))
else: hp, hs = np.array([0, 1.74, .82]), .94; M = dict(eye=[*((d['EYE'] - hp) / hs).round(4).tolist(), round(float(d['ER']) / hs, 4)], seat=1.56, line='#123c48', lid='#2fb3a4')  # sculpt.py 로 빚은 메갈로사르
out = dict(hi=ha, lo=hl, box=[lo.round(5).tolist(), hi.round(5).tolist()], bones=d['bones'].tolist(), **M, cones=json.loads(str(d['cones'])), bin=b64(A + L), col='data:image/webp;base64,' + b64(c), nrm='data:image/webp;base64,' + b64(m))
to = Path(__file__).resolve().parents[2] / 'www/dino'; to.mkdir(exist_ok=True)
(to / f'{no}.js').write_text(f'/* tools/blender 로 만든 파일. 직접 고치지 않는다 */(window.DINO=window.DINO||{{}})[{no}]=' + json.dumps(out, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
print('점', ha[1], '면', ha[3], '| 먼 모습 면', hl[3], '| KB: 모양', len(A + L) // 1024, '색', len(c) // 1024, '결', len(m) // 1024)
