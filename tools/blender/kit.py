"""사람을 빚는 도구 모음 (Blender 안에서 돈다).

좌표는 게임과 같다: x 옆(+가 화면 오른쪽), y 위, z 앞. Blender 로 넘길 때만 (x, -z, y) 로 바꾼다.
거리 식으로 살을 붙여 격자에 담고 껍질을 뽑는다. 조각마다 재료 이름을 달아 두면, 점마다 가장 가까운 조각의 재료로 칠한다.
"""
import bpy, json, math, time
import numpy as np
import openvdb as vdb

T0 = time.time()
def log(*a): print('##', round(time.time() - T0, 1), *a, flush=True)
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
mix = lambda a, b, t: np.asarray(a) + (np.asarray(b) - np.asarray(a)) * np.asarray(t, float)[..., None]
C = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]) ** 2.2
tri = lambda x: np.abs((np.asarray(x) % 1) - .5) * 2
def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def curve(P, sub=5):
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        for j in range(sub):
            t = j / sub; a, b, c, d = Q[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    o.append(P[-1]); o = np.array(o); o[:, 3:] = np.maximum(o[:, 3:], .0025); return o
def seg(X, a, b):
    """타원 단면 막대까지의 거리와 막대 위의 자리 t"""
    x, y, z = X; d = b[:3] - a[:3]; L = float(d @ d) or 1e-12; t = np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / L, 0, 1)
    r, s = a[3] + (b[3] - a[3]) * t, a[4] + (b[4] - a[4]) * t; px, py, pz = x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t; q = np.sqrt((px / r) ** 2 + (py * py + pz * pz) / (s * s))
    return (q - 1) * np.minimum(r, s) * .5 + (q - 1) * (np.sqrt(px * px + py * py + pz * pz) / np.maximum(q, 1e-4)) * .5, t
def rot(ax, a):
    c, s = math.cos(a), math.sin(a); M = np.eye(4); i, j = {'x': (1, 2), 'y': (2, 0), 'z': (0, 1)}[ax]; M[i, i] = M[j, j] = c; M[i, j] = -s; M[j, i] = s; return M
def move(*p): M = np.eye(4); M[:3, 3] = p; return M

class Body:
    def __init__(s, lo, hi, h, bind):
        s.H = h; s.LO, s.HI = np.array(lo, float), np.array(hi, float); s.N = np.ceil((s.HI - s.LO) / h).astype(int); s.AX = [(s.LO[i] + h * np.arange(s.N[i])).astype(np.float32) for i in range(3)]
        s.F = np.full(s.N, 1.0, np.float32); s.PR = []; s.bind = bind; s.SH = []; s.inv = {k: np.linalg.inv(m) for k, m in bind.items()}
    def box(s, lo, hi, m):
        o = []
        for i in range(3): a = max(0, int((lo[i] - m - s.LO[i]) / s.H)); o.append(slice(a, max(a + 1, min(s.N[i], int((hi[i] + m - s.LO[i]) / s.H) + 2))))
        return tuple(o), np.meshgrid(*[s.AX[i][o[i]] for i in range(3)], indexing='ij', sparse=True)
    def world(s, bone, P):
        P = np.array(P, float); M = s.bind[bone]; P[:, :3] = P[:, :3] @ M[:3, :3].T + M[:3, 3]; return P
    def add(s, mat, bone, P, k=.03, w=None, sub=5, mirror=False, op='add', **ex):
        """살 한 줄기. bone 의 자리에서 잰 좌표 [x, y, z, 옆 두께, 앞뒤 두께]. w 는 점마다의 뼈 비율. 거울이면 이름 끝의 R 을 L 로 바꿔 한 번 더"""
        for g in ((1, -1) if mirror else (1,)):
            Q = s.world(bone, P); Q[:, 0] *= g; fl = (lambda n: n) if g > 0 else (lambda n: n[:-1] + 'L' if n.endswith('R') else n); C_ = curve(Q, sub) if len(Q) > 1 else np.vstack([Q, Q + [0, 1e-4, 0, 0, 0]])
            W = [{fl(b): v for b, v in x.items()} for x in (w or [{bone: 1}] * len(Q))]; r = C_[:, 3:].max(1)[:, None]; bs, _ = s.box((C_[:, :3] - r).min(0), (C_[:, :3] + r).max(0), k + s.H * 3); G = np.full([t.stop - t.start for t in bs], 9.0, np.float32)
            for i in range(len(C_) - 1):
                a, b = C_[i], C_[i + 1]; q = max(a[3], a[4], b[3], b[4]); sl, X = s.box(np.minimum(a[:3], b[:3]) - q, np.maximum(a[:3], b[:3]) + q, k + s.H * 3); d = seg(X, a, b)[0].astype(np.float32)
                dst, src = [], []
                for u, t in zip(sl, bs): lo_, hi_ = max(u.start, t.start), min(u.stop, t.stop); dst.append(slice(lo_ - t.start, hi_ - t.start)); src.append(slice(lo_ - u.start, hi_ - u.start))
                G[tuple(dst)] = np.minimum(G[tuple(dst)], d[tuple(src)])
            s.F[bs] = smin(s.F[bs], G, k) if op == 'add' else -smin(-s.F[bs], G, k)
            if op == 'add': s.PR.append(dict(mat=mat, C=C_, W=W, n=len(Q), sub=sub if len(Q) > 1 else 1, bone=fl(bone), g=g, k=k, **ex))
    def field(s, mat, bone, fn, lo, hi, w=None, k=.008, mirror=False, op='add', **ex):
        """식으로 만든 조각. fn(x, y, z) 가 bone 의 자리에서 잰 거리를 준다. lo, hi 도 그 자리 기준"""
        I = s.inv[bone]; M = s.bind[bone]
        for g in ((1, -1) if mirror else (1,)):
            fl = (lambda n: n) if g > 0 else (lambda n: n[:-1] + 'L' if n.endswith('R') else n)
            def F(X, g=g): x, y, z = X[0] * g, X[1], X[2]; return fn(*[I[i, 0] * x + I[i, 1] * y + I[i, 2] * z + I[i, 3] for i in range(3)])
            K = np.array([[(lo, hi)[(n >> i) & 1][i] for i in range(3)] for n in range(8)]) @ M[:3, :3].T + M[:3, 3]; K[:, 0] *= g; l, h = K.min(0), K.max(0)
            sl, X = s.box(l, h, .02); G = np.broadcast_to(F(X), s.F[sl].shape).astype(np.float32); s.F[sl] = smin(s.F[sl], G, k) if op == 'add' else -smin(-s.F[sl], G, k)
            if op == 'add': s.PR.append(dict(mat=mat, fn=F, lo=l, hi=h, W=[{fl(b): v for b, v in (w or {bone: 1}).items()}], bone=fl(bone), g=g, k=k, **ex))
    def sheet(s, fn, col, w, th, nu, nv, up=5):
        """얇은 천이나 깃털. fn(u, v) 가 자리, col(u, v) 가 색. u, v 는 0~1"""
        s.SH.append(dict(fn=fn, col=col, w=w, th=th, nu=nu, nv=nv, up=up))
    def mesh(s):
        g = vdb.FloatGrid(1.0); g.copyFromArray(s.F); g.transform = vdb.createLinearTransform(voxelSize=s.H); P, Q = g.convertToQuads(isovalue=0.0); return np.asarray(P) + s.LO, np.asarray(Q)
    def owner(s, P, parts=10):
        """여러 토막으로 나눠 한꺼번에 찾는다"""
        from concurrent.futures import ThreadPoolExecutor as TP
        od = np.argsort(P[:, 0]); ch = np.array_split(od, parts if len(P) > 5e4 else 1)
        with TP(6) as t: R = list(t.map(lambda i: s._owner(P[i]), ch))
        o = [np.zeros(len(P), r.dtype) for r in R[0]]
        for i, r in zip(ch, R):
            for a, b in zip(o, r): a[i] = b
        return o
    def _owner(s, P):
        """점마다 가장 가까운 조각의 번호, 그 거리, 둘째와의 차이, 줄기 위의 자리(0~1)"""
        n = len(P); od = np.argsort(P[:, 0]); PX = P[od]; xs = PX[:, 0]; near = lambda lo, hi: (lambda i: od[i][((P[od[i]] > lo) & (P[od[i]] < hi)).all(1)])(slice(*np.searchsorted(xs, [lo[0], hi[0]]))); best = np.full(n, 9.0); sec = best.copy(); who = np.full(n, -1); tt = np.zeros(n)
        for i, q in enumerate(s.PR):
            if 'fn' in q: m = near(q['lo'] - .008, q['hi'] + .008); d, t = (q['fn'](P[m].T), np.zeros(len(m))) if len(m) else (np.zeros(0), np.zeros(0))
            else:
                C_ = q['C']; r = C_[:, 3:].max(1)[:, None]; lo, hi = (C_[:, :3] - r).min(0) - .01, (C_[:, :3] + r).max(0) + .01; m = near(lo, hi); X = P[m].T; d = np.full(len(m), 9.0); t = np.zeros(len(m))
                for j in range(len(C_) - 1): e, f = seg(X, C_[j], C_[j + 1]); c = e < d; d = np.where(c, e, d); t = np.where(c, (j + f) / (len(C_) - 1), t)
            if not len(m): continue
            d = d + q.get('bias', 0); b = d < best[m]; sec[m] = np.where(b, best[m], np.minimum(sec[m], d)); who[m] = np.where(b, i, who[m]); tt[m] = np.where(b, t, tt[m]); best[m] = np.where(b, d, best[m])
        return who, best, sec - best, tt
    def weights(s, P, order, E=None, soft=.012, it=2):
        D, W = [], []
        for q in s.PR:
            if 'fn' in q: D.append(np.maximum(q['fn'](P.T), 0)); w = np.zeros(len(order)); [w.__setitem__(order.index(b), v) for b, v in q['W'][0].items()]; W.append(w); continue
            C_, n, sub = q['C'], q['n'], q['sub']; stp = max(1, (len(C_) - 1) // 6)
            for i in range(0, len(C_) - 1, stp):
                e = min(i + stp, len(C_) - 1); f = min((i + e) / 2 / sub, n - 1) if n > 1 else 0; j = min(int(f), max(0, n - 2)); f -= j; w = np.zeros(len(order))
                for r_, g_ in ((q['W'][j], 1 - f), (q['W'][min(j + 1, n - 1)], f)):
                    for b_, v_ in r_.items(): w[order.index(b_)] += v_ * g_
                D.append(seg(P.T, C_[i], C_[e])[0]); W.append(w)
        D = np.stack(D); W = np.stack(W); m = D.min(0); K = np.exp(-(D - m) / soft); K /= K.sum(0); R = K.T @ W
        if E is not None:
            dg = np.ones(len(P)); np.add.at(dg, E.ravel(), 1)
            for _ in range(it): T_ = R.copy(); np.add.at(T_, E[:, 0], R[E[:, 1]]); np.add.at(T_, E[:, 1], R[E[:, 0]]); R = T_ / dg[:, None]
        return R

def slab(q, lod):
    """천 한 장의 점, 면, 색 자리(u, v)"""
    nu, nv = (q['nu'] * q['up'], q['nv'] * q['up']) if lod else (q['nu'], q['nv']); u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1), indexing='ij'); u, v = u.ravel(), v.ravel(); e = 1e-3; P = q['fn'](u, v)
    a = q['fn'](np.clip(u + e, 0, 1), v) - q['fn'](np.clip(u - e, 0, 1), v); b = q['fn'](u, np.clip(v + e, 0, 1)) - q['fn'](u, np.clip(v - e, 0, 1)); n = np.cross(a, b); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    ed = np.minimum(np.minimum(u, 1 - u) * nu / (q['up'] if lod else 1), np.minimum(v, 1 - v) * nv / (q['up'] if lod else 1)); h = (q['th'] / 2 * np.clip(ed + .25, 0, 1))[:, None]; I = lambda i, j: i * (nv + 1) + j; m = len(P); V = np.vstack([P + n * h, P - n * h]); Q = []
    for i in range(nu):
        for j in range(nv): f = (I(i, j), I(i + 1, j), I(i + 1, j + 1), I(i, j + 1)); Q.append(f); Q.append(tuple(m + k for k in f[::-1]))
    rim = [I(i, 0) for i in range(nu)] + [I(nu, j) for j in range(nv)] + [I(i, nv) for i in range(nu, 0, -1)] + [I(0, j) for j in range(nv, 0, -1)]
    for a_, b_ in zip(rim, rim[1:] + rim[:1]): Q.append((a_, a_ + m, b_ + m, b_))
    return V, np.array(Q), np.tile(u, 2), np.tile(v, 2), np.repeat([1, -1], m)

def obj(name, P, Q):
    m = bpy.data.meshes.new(name); P = np.asarray(P, np.float32); Q = np.asarray(Q); n = Q.shape[1]; m.vertices.add(len(P)); m.vertices.foreach_set('co', np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).ravel()); m.loops.add(Q.size); m.loops.foreach_set('vertex_index', Q.astype(np.int32).ravel()); m.polygons.add(len(Q)); m.polygons.foreach_set('loop_start', np.arange(0, Q.size, n, dtype=np.int32)); m.polygons.foreach_set('use_smooth', np.ones(len(Q), bool)); m.update(calc_edges=True); o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o); return o
def _g(m, k): a = np.zeros(len(m.vertices) * 3, np.float32); m.vertices.foreach_get(k, a); a = a.reshape(-1, 3); return np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1).astype(np.float64)
verts = lambda m: _g(m, 'co'); norms = lambda m: _g(m, 'normal')
def put(m, P): m.vertices.foreach_set('co', np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).astype(np.float32).ravel()); m.update()
def active(q): bpy.ops.object.select_all(action='DESELECT'); q.select_set(True); bpy.context.view_layer.objects.active = q
def apply(o, kind, **k):
    active(o); d = o.modifiers.new('m', kind)
    for a, b in k.items(): setattr(d, a, b)
    bpy.ops.object.modifier_apply(modifier='m')
def paint(o, col, name='Col'): a = o.data.color_attributes.new(name, 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([np.clip(col, 0, 1), np.ones((len(col), 1))], 1).astype(np.float32).ravel())
def mat(emit=False):
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; out = t.nodes.new('ShaderNodeOutputMaterial'); b = t.nodes.new('ShaderNodeEmission' if emit else 'ShaderNodeBsdfPrincipled'); t.links.new(a.outputs[0], b.inputs[0]); t.links.new(b.outputs[0], out.inputs[0]); return m
from mathutils import noise, Vector
def fbm(P, f, n=2):
    o = np.zeros(len(P))
    for i in range(n): o += np.array([noise.noise(Vector(p)) for p in (P * f * 2 ** i + i * 7.3).tolist()]) * .5 ** i
    return o
def join(objs): active(objs[0]); [q.select_set(True) for q in objs]; bpy.ops.object.join() if len(objs) > 1 else None; return objs[0]

def unwrap_bake(o, low, big, TS=1024, cage=.012, ray=.03, group=None):
    """low 를 펴고 o 의 색, 결, 그늘을 그림으로 옮긴다. big(점들) 은 조각을 얼마나 크게 담을지.
    group(점들) 이 번호를 주면 번호마다 따로 편다. 손과 배처럼 앞뒤로 겹쳐 보이는 부위가 그림 한 자리를 나눠 쓰지 않게 한다"""
    active(low); bpy.ops.object.shade_smooth(); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT'); m = low.data; li = np.zeros(len(m.loops), np.int32); m.loops.foreach_get('vertex_index', li); V = verts(m); F3 = li.reshape(-1, 3); GR = np.zeros(len(F3), int) if group is None else group(V)[F3].max(1); UV = np.zeros((len(li), 2), np.float32)
    for g in np.unique(GR):
        k = GR == g; m.polygons.foreach_set('select', k); bpy.context.tool_settings.mesh_select_mode = (False, False, True); m.update(); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.002, area_weight=0); bpy.ops.object.mode_set(mode='OBJECT'); m = low.data; uv = np.zeros(len(li) * 2, np.float32); m.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); L_ = np.repeat(k, 3)
        if group is not None: t_ = uv.reshape(-1, 3, 2)[k]; p_ = V[F3[k]]; e1, e2 = t_[:, 1] - t_[:, 0], t_[:, 2] - t_[:, 0]; uv = uv * math.sqrt(np.linalg.norm(np.cross(p_[:, 1] - p_[:, 0], p_[:, 2] - p_[:, 0]), axis=1).sum() / max(1e-9, np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum())) * .1 + [g * 2, 0]  # 번호마다 다른 배율을 실제 크기에 맞춘다
        UV[L_] = uv[L_]
    uv = UV; T_ = np.arange(len(li)).reshape(-1, 3); key = {}; pid = [key.setdefault((v, *u), len(key)) for v, u in zip(li.tolist(), np.round(uv * 1e5).astype(int).tolist())]; root = list(range(len(key)))
    def find(a):
        while root[a] != a: root[a] = root[root[a]]; a = root[a]
        return a
    for t in T_: a, b, c = (find(pid[i]) for i in t); root[b] = a; root[find(c)] = a
    isl = np.array([find(p) for p in pid]); u_, iv = np.unique(isl, return_inverse=True); n = np.bincount(iv); cen = np.stack([np.bincount(iv, V[li][:, k]) for k in range(3)], 1) / n[:, None]; cu = np.stack([np.bincount(iv, uv[:, k]) for k in range(2)], 1) / n[:, None]; uv = (uv - cu[iv]) * big(cen)[iv][:, None] + cu[iv]
    m.uv_layers[0].data.foreach_set('uv', uv.astype(np.float32).ravel()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.003, rotate=True, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); log('펴기', len(u_))
    c = bpy.context.scene; c.render.engine = 'CYCLES'; c.cycles.device = 'CPU'
    try: pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'CUDA'; pr.get_devices(); [setattr(d, 'use', d.type == 'CUDA') for d in pr.devices]; c.cycles.device = 'GPU'
    except Exception as e: log('그래픽 칩 없이 굽기', e)
    lm = bpy.data.materials.new('low'); lm.use_nodes = True; tn = lm.node_tree.nodes.new('ShaderNodeTexImage'); lm.node_tree.nodes.active = tn; m.materials.clear(); m.materials.append(lm); m.polygons.foreach_set('material_index', np.zeros(len(m.polygons), np.int32)); o.data.materials.clear(); o.data.materials.append(mat(True)); o.data.polygons.foreach_set('material_index', np.zeros(len(o.data.polygons), np.int32))
    if not c.world: c.world = bpy.data.worlds.new('w')
    IM = {}
    EM = o.data.materials[0]
    for kind, smp in (('EMIT', 2), ('MASK', 1), ('NORMAL', 2), ('AO', 14)):
        if kind == 'MASK':
            for nd in EM.node_tree.nodes:
                if nd.type == 'VERTEX_COLOR': nd.layer_name = 'Msk'
        im = bpy.data.images.new(kind, TS, TS, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; tn.image = im; c.cycles.samples = smp; c.world.light_settings.distance = .16; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); low.select_set(True); bpy.context.view_layer.objects.active = low
        bpy.ops.object.bake(type='EMIT' if kind == 'MASK' else kind, use_selected_to_active=True, cage_extrusion=cage, max_ray_distance=ray, margin=8, normal_space='OBJECT'); a = np.zeros(TS * TS * 4, np.float32); im.pixels.foreach_get(a); IM[kind] = a.reshape(TS, TS, 4)[::-1, :, :3]
    log('굽기'); return IM
def tris(m):
    li = np.zeros(len(m.loops), np.int32); m.loops.foreach_get('vertex_index', li); uv = np.zeros(len(m.loops) * 2, np.float32); m.uv_layers[0].data.foreach_get('uv', uv); assert len(li) == 3 * len(m.polygons); return verts(m), norms(m), li, uv.reshape(-1, 2)
def edges(m): e = np.zeros(len(m.edges) * 2, np.int32); m.edges.foreach_get('vertices', e); return e.reshape(-1, 2)

def shots(out, views, size=640):
    from mathutils import Vector as Vc
    c = bpy.context.scene; w = bpy.data.worlds.new('w'); c.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.7, .82, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8
    for e, k, r in ((3.0, (1, .92, .78), (.75, 0, -.6)), (.8, (.7, .85, 1), (1.0, 0, 2.3))): l = bpy.data.lights.new('l', 'SUN'); l.energy = e; l.color = k; l.angle = .1; q = bpy.data.objects.new('l', l); q.rotation_euler = r; bpy.context.collection.objects.link(q)
    E = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]; c.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in E or not E else 'BLENDER_EEVEE_NEXT'; c.view_settings.view_transform = 'Standard'; c.eevee.taa_render_samples = 12
    for name, eye, at, fov in views:
        k = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', k); c.collection.objects.link(co); c.camera = co; k.angle = fov; e, t = Vc((eye[0], -eye[2], eye[1])), Vc((at[0], -at[2], at[1])); co.location = e; co.rotation_euler = (t - e).to_track_quat('-Z', 'Y').to_euler(); c.render.resolution_x = c.render.resolution_y = size; c.render.film_transparent = True; c.render.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)
