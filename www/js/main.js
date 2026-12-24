'use strict';
/* 게임 진행: 제목 → 이야기 → 캐릭터 선택 → 마을·필드 탐험 → 전투 */
const KEY = 'moonfeather.save.v1';
const Input = { x: 0, y: 0, keys: new Set(), stick: null, cam: null, pts: new Map(), pinch: 0 };
const Game = {
  st: 'title', p: null, wild: [], yaw: 0, pitch: .42, dist: 8.5, cam: { eye: [0, 6, 12], at: [0, 1, 0], fov: .9, shift: 0, sh: 24 }, safe: 0, busy: false, t: 0, sel: 0,
  fresh(hero, name) { return { v: 1, hero, name, lv: 1, exp: 0, hp: 999, pts: { atk: 0, def: 0, spd: 0, hp: 0 }, free: 0, gold: 60, bank: 0, eq: { w: null, a: null, c: null }, gear: [], bag: { berry: 3, reed: 2 }, team: [], ranch: [], dex: {}, quest: 0, stats: { win: 0, tame: 0, talk: 0 }, lords: [0, 0, 0], opt: { sound: true, music: true, auto: false, fast: false, easy: false, low: false }, zone: 'village', pos: [0, 24, PI] }; },
  /** 외부에서 들어온 저장 데이터를 허용된 값만 골라 다시 만든다 */
  sanitize(o) {
    try {
      const N = (v, a, b, d = a) => Number.isFinite(+v) ? clamp(+v, a, b) : d, I = (...a) => Math.round(N(...a)), p = this.fresh(I(o.hero, 0, 4), String(o.name || '달아이').slice(0, 8));
      p.lv = I(o.lv, 1, MAXLV); p.exp = I(o.exp, 0, 1e7); for (const k in p.pts) p.pts[k] = I(o.pts?.[k], 0, 200); p.free = I(o.free, 0, 200); p.gold = I(o.gold, 0, 1e9); p.bank = I(o.bank, 0, 1e9);
      for (const k in p.eq) if (Object.hasOwn(GEAR, o.eq?.[k] ?? '') && GEAR[o.eq[k]].t === k) p.eq[k] = o.eq[k]; p.gear = (o.gear || []).filter(g => Object.hasOwn(GEAR, g)).slice(0, 60); p.bag = {}; for (const k in ITEMS) p.bag[k] = I(o.bag?.[k], 0, 9999, 0);
      const D = d => { const x = { u: String(d.u).replace(/\W/g, '').slice(0, 24) || 'd' + Math.random().toString(36).slice(2), sp: I(d.sp, 0, SP.length - 1), lv: I(d.lv, 1, MAXLV), exp: I(d.exp, 0, 1e7), nick: String(d.nick || '').slice(0, 8), g: [0, 1, 2, 3].map(i => N(d.g?.[i], i === 3 ? 9.5 : .2, i === 3 ? 12 : 3.4)) }; x.hp = I(d.hp, 0, dinoStat(x).hp); return x; };
      p.team = (o.team || []).slice(0, 5).map(D); p.ranch = (o.ranch || []).slice(0, 60).map(D); for (const s of SP) { const v = I(o.dex?.[s.id], 0, 2, 0); if (v) p.dex[s.id] = v; } p.quest = I(o.quest, 0, QUESTS.length); for (const k in p.stats) p.stats[k] = I(o.stats?.[k], 0, 1e7, 0); p.lords = [0, 1, 2].map(i => o.lords?.[i] ? 1 : 0); for (const k in p.opt) p.opt[k] = typeof o.opt?.[k] === 'boolean' ? o.opt[k] : p.opt[k];
      p.zone = Object.hasOwn(ZONES, o.zone) ? o.zone : 'village'; p.pos = [N(o.pos?.[0], -70, 70, 0), N(o.pos?.[1], -70, 70, 24), N(o.pos?.[2], -9, 9, 0)]; p.hp = I(o.hp, 1, heroStat(p).hp); return p;
    } catch (e) { console.warn('[save] 손상된 데이터', e); return null; }
  },
  load() { try { const s = localStorage.getItem(KEY); return s ? this.sanitize(JSON.parse(s)) : null; } catch (e) { return null; } },
  save() { const p = this.p; if (!p || this.st !== 'play' || Battle.on) return; const h = this.pc; p.zone = World.id; p.pos = [h.x, h.z, h.ry].map(v => Math.round(v * 100) / 100); try { localStorage.setItem(KEY, JSON.stringify(p)); this.warned = false; } catch (e) { if (!this.warned) { this.warned = true; UI.toast('이 환경에서는 자동 저장이 되지 않습니다. 저장 코드를 이용하세요'); } } },
  wipe() { this.st = 'off'; try { localStorage.removeItem(KEY); } catch (e) { } },
  export() { this.save(); return 'MF1.' + btoa(unescape(encodeURIComponent(JSON.stringify(this.p)))); },
  import(c) { try { c = c.trim(); if (!c.startsWith('MF1.') || c.length > 200000) return null; return this.sanitize(JSON.parse(decodeURIComponent(escape(atob(c.slice(4)))))); } catch (e) { return null; } },
  applyOpt() { const o = this.p.opt; Snd.on = o.sound; Snd.music = o.music; R.scale = o.low ? .62 : 1; },

  /* ---- 시작 흐름 ---- */
  boot() { World.load('village'); this.saved = this.load(); $('#cont').hidden = !this.saved; $('#newG').className = this.saved ? 'gh' : 'pri'; this.st = 'title'; UI.show('#title', true); UI.show('#load', false); },
  intro() { const go = () => { UI.show('#title', false); this.st = 'intro'; Snd.mood = 'snow'; $('#storyT').innerHTML = STORY.map(s => `<p>${s}</p>`).join(''); UI.show('#story', true); const el = $('#storyT'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; el.onanimationend = () => this.select(); }; this.saved ? UI.ask('새로 시작하면 지금 기록이 지워집니다.', '새로 시작', '취소', go) : go(); },
  select() { if (this.st !== 'intro') return; UI.show('#story', false); this.st = 'select'; Snd.mood = 'village'; $('#heroes').innerHTML = HERO.map((h, i) => `<button data-a="pickHero" data-v="${i}"><img src="${heroThumb(i)}" alt=""><b>${h.n}</b></button>`).join(''); UI.show('#select', true); this.pickHero(0); },
  pickHero(i) { this.sel = i; const h = HERO[i], N = ['공격', '방어', '순발', '체력']; this.selM = newHuman(h.look, h.wp); this.selT = 0; document.querySelectorAll('#heroes button').forEach((b, j) => b.classList.toggle('on', j === i)); $('#heroI').innerHTML = `<h2>${h.n} <small>${h.job}</small></h2><p>${h.d}. ${h.perk}.</p><div class="gr">${h.g.map((v, k) => `<div><span>${N[k]}</span>${bar(k === 3 ? v - 8 : v, k === 3 ? 4 : 3, 'g' + k)}<b>${v.toFixed(1)}</b></div>`).join('')}</div>`; const n = $('#hname'); if (!n.dataset.t) n.value = h.n; },
  begin() { const n = $('#hname').value.trim().slice(0, 8) || HERO[this.sel].n; this.p = this.fresh(this.sel, n); this.p.hp = heroStat(this.p).hp; UI.show('#select', false); this.selM = null; this.applyOpt(); this.enter('village', [0, 24, PI]); UI.toast('왼쪽 아래를 끌면 움직입니다'); setTimeout(() => UI.toast('올빼미나무 앞의 촌장을 찾아가 보세요'), 2400); },
  resume() { this.p = this.saved; UI.show('#title', false); this.applyOpt(); this.enter(this.p.zone, this.p.pos); },
  enter(z, pos) {
    if (World.id !== z || !World.Z) World.load(z); const p = this.p; this.st = 'play'; this.pc = { x: pos[0], z: pos[1], y: 0, ry: pos[2], mv: 0 }; this.pc.y = groundH(World.Z, pos[0], pos[1]); this.hero = newHuman(HERO[p.hero].look, HERO[p.hero].wp); this.pet = null; this.yaw = pos[2] + PI; this.safe = 3; Snd.mood = z; this.wild = [];
    if (World.Z.town) this.npcs = [CHIEF, ...SHOPS].map(s => ({ s, m: newHuman(s.look), x: s.nx ?? s.x, z: s.nz ?? s.z, ry: s.a ?? 0 })).map(n => (n.y = groundH(World.Z, n.x, n.z), n)); else { this.npcs = []; for (let i = 0; i < 9; i++) this.spawn(true); const L = World.Z.lord, i = ['field', 'mount', 'snow'].indexOf(z); if (!p.lords[i]) { const m = newDino(L.sp); this.wild.push({ sp: L.sp, lv: L.lv, m, x: L.x, z: L.z, y: groundH(World.Z, L.x, L.z), ry: PI, home: 1, lord: { i, ...L }, s: m.size * 1.45, st: 0, t: 0 }); } }
    this.pens = World.Z.town ? [0, 2, 6].map((s, i) => ({ m: newDino(s), x: 25 + i * 1.6, z: -18.5 + (i % 2) * 1.6, ry: i * 2 })) : []; UI.show('#hud', true); UI.hud(); this.save();
  },
  /** 화면을 가린 뒤 구역을 바꾼다 */
  async go(z, pos) { if (this.busy) return; this.busy = true; const f = $('#fade'); f.classList.add('on'); $('#fadeT').textContent = ZONES[z].n; await new Promise(r => setTimeout(r, 380)); try { World.load(z); this.enter(z, pos); } catch (e) { console.error('[zone]', e); UI.toast('지역을 불러오지 못했습니다'); } await new Promise(r => setTimeout(r, 220)); f.classList.remove('on'); this.busy = false; },
  spawn(first) {
    const Z = World.Z, L = SP.filter(s => s.z === Z.id); let r = rand(L.reduce((a, s) => a + s.w, 0)), s = L[0]; for (const q of L) { r -= q.w; if (r <= 0) { s = q; break; } }
    for (let k = 0; k < 24; k++) { const a = rand(TAU), d = rand(first ? 10 : 20, 36), x = this.pc.x + Math.cos(a) * d, z = this.pc.z + Math.sin(a) * d; if (Math.max(Math.abs(x), Math.abs(z)) > Z.half - 12 || (Z.pond && !Z.ice && dist2(x, z, Z.pond[0], Z.pond[1]) < Z.pond[2] + 1) || World.cols.some(c => dist2(x, z, c.x, c.z) < c.r + 1.2) || Z.exits.some(e => dist2(x, z, e.x, e.z) < 11) || (Z.lord && dist2(x, z, Z.lord.x, Z.lord.z) < 11)) continue; const e = Z.spawn, t = clamp((dist2(x, z, e[0], e[1]) - 14) / 100, 0, 1), lv = clamp(Math.round(lerp(Z.lv[0], Z.lv[1], t) + rand(-1.2, 1.6)), Z.lv[0], Z.lv[1]), m = newDino(s.id); this.wild.push({ sp: s.id, lv, m, x, z, y: groundH(Z, x, z), ry: rand(TAU), t: rand(3), st: 0, s: s.s, agg: s.b === 'biped' && s.head === 'maw' }); return; }
  },
  startBattle(w) {
    if (Battle.on || this.busy || this.p.hp <= 0 && !this.p.team.some(d => d.hp > 0)) return; this.fw = w; const foes = [makeDino(w.sp, w.lv)], Z = World.Z; if (w.lord) for (let i = 0; i < 2; i++) foes.push(makeDino(SP.filter(s => s.z === Z.id)[i * 2].id, w.lv - 4)); else { const ally = 1 + Math.min(3, this.p.team.filter(d => d.hp > 0).length), mx = w.lv < 3 ? 1 : w.lv < 6 ? 2 : Math.min(4, ally); const n = 1 + (Math.random() * mx | 0); for (let i = 1; i < n; i++) { const c = SP.filter(s => s.z === Z.id && s.w > 3); foes.push(makeDino(Math.random() < .5 ? w.sp : pick(c).id, Math.max(1, w.lv + (rand(-2, 1) | 0)))); } }
    UI.hideTags(); UI.show('#talk', false); Battle.begin(foes, w.lord || null);
  },
  afterBattle(res, log) {
    this.wild = this.wild.filter(w => w !== this.fw || (res !== 'win' && w.lord)); this.fw = null; this.safe = 3; Snd.mood = World.id; this.pet = null; this.checkQuest();
    if (res === 'lose') { this.healAll(); UI.hud(); this.go('village', [9, 17, .6]); return; } if (log.lord) UI.talk('달조각', `${log.lord}의 눈에서 차가운 빛이 빠져나와 맑은 조각이 되었다. 기억을 되찾은 공룡이 당신 곁으로 다가온다.`); UI.hud(); this.save();
  },
  healAll() { const p = this.p; p.hp = heroStat(p).hp; for (const d of p.team) d.hp = dinoStat(d).hp; },
  qProg() { const p = this.p, q = QUESTS[p.quest]; if (!q) return 0; const k = q.k; if (k === 'mount') return SP.filter(s => s.z === 'mount' && p.dex[s.id]).length; if (k === 'kinds') return Object.values(p.dex).filter(v => v === 2).length; if (k.startsWith('lord')) return p.lords[+k[4]]; return p.stats[k]; },
  checkQuest() { const p = this.p; let q; while ((q = QUESTS[p.quest]) && this.qProg() >= q.n) { p.quest++; const t = []; for (const k in q.r) { if (k === 'gold') { p.gold += q.r[k]; t.push(`조개 ${num(q.r[k])}`); } else { p.bag[k] = (p.bag[k] || 0) + q.r[k]; t.push(`${ITEMS[k].n} ${q.r[k]}`); } } UI.toast(`임무 완료: ${q.t}`); UI.toast('보상 ' + t.join(', ')); Snd.play('up'); } if (p.quest >= QUESTS.length && !p.ended) { p.ended = true; UI.talk('올빼미나무', '세 조각이 하늘로 돌아가 다시 둥근 달이 되었다. 사람과 공룡이 같은 꿈을 꾸던 밤이, 마을에 돌아왔다.'); } },
  interact() { const n = this.near; if (!n) return; n.m.t += 1; if (n.s.id !== 'chief') return UI.shop(n.s); const p = this.p, q = p.quest; UI.talk(n.s.n, NPCSAY(q), () => { if (!p.stats.talk) { p.stats.talk = 1; const d = makeDino(0, 2); p.team.push(d); p.dex[0] = 2; Snd.play('tame'); UI.toast('풀콩이가 함께하게 되었습니다'); this.checkQuest(); UI.hud(); this.save(); } }); },

  /* ---- 매 프레임 ---- */
  update(dt) {
    this.t += dt; const c = this.cam, asp = R.W / R.H || .5; let foc = c.at;
    if (this.st === 'title' || this.st === 'intro') { const a = Math.sin(this.t * .06) * .5 + .12, d = asp < 1 ? 31 : 25; c.fov = asp < 1 ? .95 : .8; c.eye[0] = Math.sin(a) * d; c.eye[1] = 6.5 + Math.sin(this.t * .1); c.eye[2] = -6 + Math.cos(a) * d; c.at[0] = 0; c.at[1] = asp < 1 ? 5 : 5.5; c.at[2] = -8; c.shift = 0; c.sh = 30; }
    else if (this.st === 'select') { this.selT += dt; const m = this.selM; animate(m, dt); m.atk = this.selT < .5 ? this.selT / .5 : 0; const y = groundH(World.Z, 0, 17); drawModel(m, 0, y, 17, .25 + Math.sin(this.t * .5) * .35, 1); c.fov = .7; c.shift = asp < 1 ? -.42 : 0; c.eye[0] = asp < 1 ? 0 : 1; c.eye[1] = y + 1.7; c.eye[2] = 17 + (asp < 1 ? 5.4 : 4.6); c.at[0] = asp < 1 ? 0 : 1; c.at[1] = y + 1; c.at[2] = 17; c.sh = 16; }
    else if (this.st === 'play') { if (Battle.on) { const k = Battle.update(dt); FX.amb.at = k.at; UI.battleTags(); UI.updPops(dt); UI.tameT && UI.tameT(dt); World.draw(k); FX.update(dt); R.render(k, k.at); return; } foc = this.play(dt); }
    FX.amb.at = foc; World.draw(c); FX.update(dt); R.render(c, foc);
  },
  play(dt) {
    const P = this.pc, Z = World.Z, c = this.cam, lock = UI.sheetOn || this.busy || !$('#talk').hidden || !$('#ask').hidden, asp = R.W / R.H; let ix = Input.x, iy = Input.y; const K = Input.keys; if (K.size) { ix = (K.has('d') || K.has('arrowright') ? 1 : 0) - (K.has('a') || K.has('arrowleft') ? 1 : 0); iy = (K.has('s') || K.has('arrowdown') ? 1 : 0) - (K.has('w') || K.has('arrowup') ? 1 : 0); const l = Math.hypot(ix, iy) || 1; ix /= l; iy /= l; } if (lock) ix = iy = 0;
    let mv = Math.min(1, Math.hypot(ix, iy)); this.safe = Math.max(0, this.safe - dt);
    if (mv > .08) { const a = Math.atan2(ix, iy) + this.yaw, sp = 6.4 * mv * dt; const g = World.walk(P, Math.sin(a) * sp, Math.cos(a) * sp); P.ry += angDiff(P.ry, a) * Math.min(1, dt * 12); if (g < sp * .2) mv *= .3; if (!Input.cam) this.yaw += angDiff(this.yaw, a + PI) * dt * .55 * Math.abs(Math.sin(angDiff(this.yaw, a + PI))) * mv; this.stp = (this.stp || 0) + g; if (this.stp > 2) { this.stp = 0; Snd.play('step'); if (World.id !== 'village') FX.burst([P.x, P.y + .1, P.z], Z.gc[1], 3, .8, .16, -2); } } else mv = 0;
    P.mv = mv; P.sy = P.sy === undefined ? P.y : lerp(P.sy, P.y, Math.min(1, dt * 14)); animate(this.hero, dt, mv); drawModel(this.hero, P.x, P.sy, P.z, P.ry, 1);
    const f = this.p.team.find(d => d.hp > 0); if (f && (!this.pet || this.pet.u !== f.u)) this.pet = { u: f.u, m: newDino(f.sp), x: P.x + 1.6, z: P.z + 1, y: P.y, ry: 0, mv: 0 }; if (!f) this.pet = null;
    if (this.pet) { const e = this.pet, dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz), sz = e.m.size; if (d > 14) { e.x = P.x + 1; e.z = P.z + 1; } const g = 1.6 + sz * .7, sp = d > g ? Math.min(8.5, (d - g) * 3.2) : 0; e.mv = lerp(e.mv, Math.min(1, sp / 5), Math.min(1, dt * 8)); if (sp) { e.x += dx / d * sp * dt; e.z += dz / d * sp * dt; e.ry += angDiff(e.ry, Math.atan2(dx, dz)) * Math.min(1, dt * 9); } e.y = lerp(e.y, groundH(Z, e.x, e.z), Math.min(1, dt * 12)); animate(e.m, dt, e.mv); drawModel(e.m, e.x, e.y, e.z, e.ry, sz * .85); }
    let tag = 0; this.near = null; let nd = 3.1;
    for (const n of this.npcs) { const d = dist2(P.x, P.z, n.x, n.z); if (d < 5) n.look = Math.atan2(P.x - n.x, P.z - n.z); n.ry += angDiff(n.ry, d < 5 ? n.look : (n.s.a ?? 0)) * Math.min(1, dt * 5); animate(n.m, dt); if (d < 60) drawModel(n.m, n.x, n.y, n.z, n.ry, 1, d < 30); if (d < nd) { nd = d; this.near = n; } if (d < 24) UI.label(tag++, n.x, n.y + 2, n.z, `<em>${n.s.n}</em>`, n.s.id === 'chief' && !this.p.stats.talk ? 'npc hot' : 'npc'); }
    for (const e of this.pens) { animate(e.m, dt); drawModel(e.m, e.x, groundH(Z, e.x, e.z), e.z, e.ry + Math.sin(this.t * .3 + e.x) * .8, e.m.size * .7); }
    for (const e of Z.exits) { const d = dist2(P.x, P.z, e.x, e.z); if (d < 34) UI.label(tag++, e.x, groundH(Z, e.x, e.z) + (Z.town ? 2.6 : 3.7), e.z, `<em>${e.n}${e.lv ? ` <small>권장 Lv ${e.lv}</small>` : ''}</em>`, 'exit'); if (d < 2.3 && !lock) this.go(e.to, e.at); }
    for (let i = 0; i < this.wild.length; i++) {
      const w = this.wild[i], dx = P.x - w.x, dz = P.z - w.z, d = Math.hypot(dx, dz); if (d > 52 && !w.lord) { this.wild.splice(i--, 1); continue; } w.t -= dt; let sp = 0;
      if (!lock) { if (w.lord) { if (d < 14) w.ry += angDiff(w.ry, Math.atan2(dx, dz)) * dt * 3; } else if (w.agg && d < 7.5 && !this.safe) { w.ry += angDiff(w.ry, Math.atan2(dx, dz)) * Math.min(1, dt * 5); sp = 4.1; if (!w.al) { w.al = 1; } } else { w.al = 0; if (w.t <= 0) { w.t = rand(1.5, 4.5); w.st = Math.random() < .6 ? 1 : 0; w.to = rand(TAU); } if (w.st) { sp = 1.3; w.ry += angDiff(w.ry, w.to) * Math.min(1, dt * 2.5); } } }
      if (sp) { const g = World.walk(w, Math.sin(w.ry) * sp * dt, Math.cos(w.ry) * sp * dt, .5); if (g < sp * dt * .3) { w.to = rand(TAU); w.t = 1; if (Z.exits) sp = 0; } } w.mv = lerp(w.mv || 0, sp / 4, Math.min(1, dt * 6)); if (d < 58) { animate(w.m, dt, w.mv); drawModel(w.m, w.x, w.y, w.z, w.ry, w.s, d < 26); }
      if (w.lord && Math.random() < dt * 14) FX.emit(w.x + rand(-1.2, 1.2), w.y + .2, w.z + rand(-1.2, 1.2), 0, 1.4, 0, [1, .92, .6], .2, 1.2); if (d < (w.lord ? 26 : 13)) { const hh = w.m.h / w.m.size * w.s + (w.m.kind === 'flyer' ? .9 * w.s : 0); UI.label(tag++, w.x, w.y + hh + .35, w.z, `<em>${w.al ? '<strong>!</strong>' : ''}${SP[w.sp].n} <small>Lv ${w.lv}</small></em>`, w.lord ? 'wild lord' : w.lv > this.p.lv + 5 ? 'wild hard' : 'wild'); }
      if (d < .8 + w.s * .6 && !lock && (w.lord ? this.safe < 1 : !this.safe)) { this.startBattle(w); return c.at; }
    }
    UI.hideTags(tag); if (!Z.town && !lock && this.wild.length < 10 && (this.sp = (this.sp || 0) + dt) > 2.5) { this.sp = 0; this.spawn(); }
    const btn = $('#act'); if (btn.hidden === !!this.near) btn.hidden = !this.near; if (this.near && btn.textContent !== this.near.s.n) btn.textContent = this.near.s.n;
    const D = this.dist * (asp < 1 ? 1.12 : 1), cp = Math.cos(this.pitch); c.fov = asp < 1 ? 1 : .82; c.shift = 0; c.sh = 22; c.at[0] = P.x; c.at[1] = P.sy + 1.35; c.at[2] = P.z; c.eye[0] = P.x + Math.sin(this.yaw) * cp * D; c.eye[2] = P.z + Math.cos(this.yaw) * cp * D; c.eye[1] = Math.max(P.sy + 1.35 + Math.sin(this.pitch) * D, groundH(Z, c.eye[0], c.eye[2]) + .6);
    if ((this.mt = (this.mt || 0) + dt) > .15) { this.mt = 0; this.minimap(); } if ((this.sv = (this.sv || 0) + dt) > 20) { this.sv = 0; this.save(); } return c.at;
  },
  minimap() { const v = $('#map'), x = v.getContext('2d'), S = v.width, Z = World.Z, V = 30, P = this.pc, k = S / (V * 2), Q = (a, b) => [(a - P.x) * k + S / 2, (b - P.z) * k + S / 2]; x.fillStyle = '#24433f'; x.fillRect(0, 0, S, S); x.imageSmoothingEnabled = true; const [a, b] = Q(-Z.half, -Z.half); x.drawImage(World.map, a, b, Z.half * 2 * k, Z.half * 2 * k); const dot = (X, Y, r, c) => { const [m, n] = Q(X, Y); x.fillStyle = c; x.beginPath(); x.arc(clamp(m, 5, S - 5), clamp(n, 5, S - 5), r, 0, TAU); x.fill(); }; for (const e of Z.exits) dot(e.x, e.z, 6, e.c); for (const w of this.wild) if (w.lord || dist2(P.x, P.z, w.x, w.z) < V) dot(w.x, w.z, w.lord ? 7 : 3.5, w.lord ? '#fff0b0' : '#e2572b'); for (const n of this.npcs) if (dist2(P.x, P.z, n.x, n.z) < V || n.s.id === 'chief') dot(n.x, n.z, 4, n.s.id === 'chief' ? '#ffb938' : '#ffffff'); x.save(); x.translate(S / 2, S / 2); x.rotate(-P.ry + PI); x.fillStyle = '#fff'; x.strokeStyle = '#17302f'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -8); x.lineTo(6, 6); x.lineTo(-6, 6); x.closePath(); x.fill(); x.stroke(); x.restore(); }
};

/* ---- 입력: 화면 왼쪽 아래는 조이스틱, 나머지는 시점 회전 ---- */
function bindInput(cv) {
  const base = $('#stick'), knob = $('#stick i');
  cv.addEventListener('pointerdown', e => {
    Snd.start(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); if (Game.st !== 'play') return;
    if (Battle.on) { if (UI.pick) { let b = null, bd = 80; for (const u of UI.pick.list) { const q = R.project(u.pos[0], u.pos[1] + .7 * u.sc, u.pos[2], {}), d = Math.hypot(q.x - e.clientX, q.y - e.clientY); if (d < bd) { bd = d; b = u; } } if (b) { Snd.play('tap'); UI.pick.fn(b); } } return; }
    try { cv.setPointerCapture(e.pointerId); } catch (x) { } Input.pts.set(e.pointerId, [e.clientX, e.clientY]); if (e.pointerType !== 'mouse' && !Input.stick && e.clientX < innerWidth * .55 && e.clientY > innerHeight * .42) { Input.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; base.style.transform = `translate(${e.clientX - 60}px,${e.clientY - 60}px)`; base.classList.add('on'); } else if (!Input.cam) Input.cam = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  cv.addEventListener('pointermove', e => {
    const s = Input.stick, c = Input.cam; if (Input.pts.has(e.pointerId)) Input.pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (s && s.id === e.pointerId) { let x = e.clientX - s.x, y = e.clientY - s.y; const l = Math.hypot(x, y), m = 48; if (l > m) { x *= m / l; y *= m / l; } Input.x = x / m; Input.y = y / m; knob.style.transform = `translate(${x}px,${y}px)`; }
    else if (c && c.id === e.pointerId) { if (!s && Input.pts.size === 2) { const [a, b] = [...Input.pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (Input.pinch) Game.dist = clamp(Game.dist * Input.pinch / d, 4.5, 14); Input.pinch = d; } else { Game.yaw -= (e.clientX - c.x) * .0065; Game.pitch = clamp(Game.pitch + (e.clientY - c.y) * .005, .08, 1.25); } c.x = e.clientX; c.y = e.clientY; }
  });
  const up = e => { Input.pts.delete(e.pointerId); Input.pinch = 0; if (Input.stick && Input.stick.id === e.pointerId) { Input.stick = null; Input.x = Input.y = 0; knob.style.transform = ''; base.classList.remove('on'); base.style.transform = ''; } if (Input.cam && Input.cam.id === e.pointerId) Input.cam = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); Game.dist = clamp(Game.dist + e.deltaY * .008, 4.5, 14); }, { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if (/^(w|a|s|d|arrow\w+)$/.test(k)) { Input.keys.add(k); if (k.startsWith('arrow') && !UI.sheetOn) e.preventDefault(); } if (Game.st !== 'play' || Battle.on || e.repeat) return; if (k === 'escape') UI.sheetOn ? UI.close() : UI.menu(); if ((k === 'e' || k === ' ') && !UI.sheetOn && e.target === document.body) { e.preventDefault(); if (!$('#talk').hidden) UI.acts.talkOk(); else Game.interact(); } });
  addEventListener('keyup', e => Input.keys.delete(e.key.toLowerCase())); addEventListener('blur', () => Input.keys.clear()); $('#hname').addEventListener('input', e => e.target.dataset.t = 1); document.addEventListener('visibilitychange', () => { if (document.hidden) Game.save(); }); addEventListener('pagehide', () => Game.save()); addEventListener('gl-lost', () => { Game.save(); $('#fatal').hidden = false; $('#fatal p').textContent = '화면 연결이 끊겼습니다. 새로고침하면 저장된 곳에서 이어집니다.'; });
}
(function start() {
  try {
    const cv = $('#c'); R.init(cv); FX.init(); UI.init(); bindInput(cv); R.resize(); Game.boot(); let last = performance.now(), slow = 0, bad = 0;
    const loop = n => { if (R.lost) return; requestAnimationFrame(loop); if (document.hidden) { last = n; return; } const raw = (n - last) / 1000, dt = Math.min(.05, raw); last = n; R.time += dt; R.n = 0; try { Game.update(dt); bad = 0; } catch (e) { console.error('[frame]', e); if (++bad > 60) { R.lost = true; $('#fatal').hidden = false; } } /* 느린 기기에서는 해상도를 자동으로 낮춘다 */ if (raw < .2 && Game.p && !Game.p.opt.low) { slow = lerp(slow, raw, .03); if (slow > .03 && R.scale > .55) { R.scale -= .12; slow = .016; } } }; if (!window.__manual) requestAnimationFrame(loop);
  } catch (e) { console.error('[boot]', e); $('#load').hidden = true; $('#fatal').hidden = false; }
})();
