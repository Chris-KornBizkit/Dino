'use strict';
/* 오늘의 할 일: 날마다 셋을 골라 주고, 마치면 임무 화면에서 보상을 받는다. 셋을 모두 마친 날이 7일 모일 때마다 알을 준다
   날을 걸러도 잃는 것은 없다. 할 일의 종류와 보상은 data.js 의 DAILY 에 있다
   저장: p.day = { d 날짜, L: [{ i 번호, h 한 만큼, c 받음 }], a 오늘 다 마침, n 다 마친 날 수 } */
const Daily = {
  now: () => new Date(),
  key(t = this.now()) { return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; },
  Q: i => DAILY.L.find(q => q.i === i),
  full(o) { return o.h >= this.Q(o.i).n; },
  /** 받을 보상이 있는가. 아래 메뉴에 점을 띄운다 */
  ready() { return Game.p.day.L.some(o => !o.c && this.full(o)); },
  /** 촌장을 만난 뒤부터. 할 수 있는 것만 고르고, 비슷한 것끼리는 함께 나오지 않는다 */
  can(q) { const p = Game.p; return p.lv >= (q.lv || 1) && (q.i !== 'hatch' || p.eggs.length > 0); },
  pickList(key) { let s = 7; for (const c of key) s = Math.imul(s, 31) + c.charCodeAt(0) | 0; const P = DAILY.L.filter(q => q.i !== 'win' && this.can(q)).map((q, k) => [hash2(s, k + 1), q]).sort((a, b) => a[0] - b[0]).map(x => x[1]), L = [this.Q('win')]; for (const q of P) if (L.length < DAILY.n && !L.some(x => x.g === q.g)) L.push(q); return L.map(q => ({ i: q.i, h: 0, c: 0 })); },
  /** 날이 바뀌었으면 새로 고른다. 어제 마치고 받지 않은 보상은 저절로 준다 */
  check() {
    const p = Game.p; if (!p || p.quest < 1) return; const k = this.key(), D = p.day; if (D.d === k) return; const got = D.L.filter(o => !o.c && this.full(o)); if (got.length) { for (const o of got) this.pay(o); UI.toast('지난번에 마친 할 일의 보상을 받았습니다'); }
    D.d = k; D.a = 0; D.L = this.pickList(k); UI.toast('오늘의 할 일이 나왔습니다. 임무에서 볼 수 있습니다'); UI.hud(); Game.save();
  },
  /** 할 일이 진행됐을 때. list: 이기거나 길들인 공룡 번호 */
  on(k, list = [0]) {
    const p = Game.p; this.check(); let done = false, any = false;
    for (const o of p.day.L) { const q = this.Q(o.i); if (q.k !== k || this.full(o)) continue; const n = q.e ? list.filter(s => SP[s].e === q.e).length : k === 'win' ? 1 : k === 'walk' ? list[0] : list.length; if (!n) continue; any = true; o.h = Math.min(q.n, o.h + n); if (this.full(o)) { done = true; UI.toast(`오늘의 할 일을 마쳤습니다: ${q.t}`); } }
    if (done) { Snd.play('up'); UI.buzz(20); UI.hud(); } if (any && k !== 'walk' || done) Game.save();
  },
  walk(m) { if (Game.p.day.L.some(o => o.i === 'walk' && !this.full(o))) this.on('walk', [m]); },
  /* ---- 보상 ---- */
  prize(q) { return { gold: Math.round((DAILY.gold[0] + DAILY.gold[1] * Game.p.lv) / 10) * 10, ...q.r }; },
  /** 7일마다 주는 알. 지금 다닐 만한 지역의 드문 공룡 가운데 하나 */
  egg() { const p = Game.p, z = p.lv >= ZONES.snow.lv[0] ? 'snow' : p.lv >= ZONES.mount.lv[0] ? 'mount' : 'field', L = SP.filter(s => s.z === z && s.w > 1.5 && s.w <= 6); return L[(p.day.n / DAILY.week - 1) % L.length].id; },
  pay(o) { const p = Game.p, D = p.day; o.c = 1; const t = Game.give(this.prize(this.Q(o.i))); if (D.a || D.L.some(x => !x.c)) return { t }; D.a = 1; D.n++; const a = { ...DAILY.all }; if (D.n % DAILY.week === 0) a.egg = this.egg(); return { t, all: Game.give(a), egg: a.egg }; },
  take(i) {
    const o = Game.p.day.L.find(x => x.i === i); if (!o || o.c || !this.full(o)) return; const r = this.pay(o); Snd.play(r.all ? 'up' : 'buy'); UI.buzz(20); UI.hud(); Game.save(); if (!r.all) { UI.toast(`보상 ${r.t}`); return UI.menu('quest', true); }
    UI.sheet('오늘의 할 일 완료', `<p class="mid"><b>${r.egg === undefined ? '오늘 할 일을 모두 마쳤습니다' : '7일을 채웠습니다'}</b></p><h3>마지막 보상</h3><p class="hint">${r.t}</p><h3>모두 마친 보상</h3><p class="hint">${r.all}</p>${this.week()}<div class="btns"><button data-a="tab" data-v="quest">임무로</button><button data-a="closeSheet" class="pri">계속</button></div>`);
  },
  /* ---- 바로 가기 ---- */
  go(i) {
    const q = this.Q(i), Z = World.Z, k = q.k; UI.close(); if (k === 'hatch') return Story.goEgg(); if (Z.cave && k !== 'cave') return UI.toast('굴 밖으로 나가면 할 수 있습니다'); const z = q.z && !q.z.includes(World.id) ? q.z[0] : Z.town || Z.cave ? 'field' : World.id;
    if (k === 'cave') { if (Z.cave) return Cave.next(); if (World.id === 'field') { const e = World.doors.find(d => d.to === 'cave'); return Game.walkTo(e.x, e.z, { door: 'cave' }); } } if (k === 'walk') return UI.toast('걷거나 공룡을 타고 달리면 채워집니다');
    const to = k === 'cave' ? 'field' : z; if (World.id !== to) { Game.toZone(to); Game.guide = false; return UI.toast(`${ZONES[to].n}으로 가면 할 수 있습니다`); }
    if (k === 'win' || k === 'tame') return Story.hunt(World.id, s => !q.e || s.e === q.e); const P = Game.pc, l = (World.loot || []).filter(l => l.t <= 0).sort((a, b) => dist2(a.x, a.z, P.x, P.z) - dist2(b.x, b.z, P.x, P.z))[0]; if (l) Game.walkTo(l.x, l.z, { spot: 1 }); else UI.toast('조금 뒤에 다시 찾아보세요');
  },
  /* ---- 화면 ---- */
  week() { const n = Game.p.day.n, W = DAILY.week, k = n && n % W === 0 && Game.p.day.a ? W : n % W; return `<div class="wk" role="img" aria-label="7일 가운데 ${k}일"><span>${Array.from({ length: W }, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</span><small>모두 마친 날 ${k}/${W}, 7일마다 알</small></div>`; },
  html() {
    const p = Game.p; if (p.quest < 1) return ''; this.check(); const D = p.day, t = this.now(), left = 24 - t.getHours() - (t.getMinutes() ? 1 : 0);
    return `<h3>오늘의 할 일 <small>${D.L.filter(o => o.c).length}/${D.L.length}, ${left ? left + '시간 뒤' : '곧'} 바뀜</small></h3>` + D.L.map(o => { const q = this.Q(o.i), f = this.full(o); return `<div class="row ${o.c ? 'dim' : f ? 'ok' : ''}">${ic(o.c ? 'check' : q.ic)}<span><b>${q.t}${o.c || f ? '' : ` <em>${Math.floor(o.h)}/${q.n}</em>`}</b><small>${o.c ? '보상을 받았습니다' : Cave.what(this.prize(q))}</small>${o.c || f ? '' : bar(o.h, q.n, 'x')}</span>${o.c ? '' : f ? `<button data-a="dayGet" data-v="${q.i}" class="pri">받기</button>` : q.k === 'walk' ? '' : `<button data-a="dayGo" data-v="${q.i}">이동</button>`}</div>`; }).join('') + this.week();
  },
  /** 불러온 기록을 거른다 */
  clean(o) { const I = (v, a, b) => Number.isFinite(+v) ? clamp(Math.round(+v), a, b) : a, L = [], S = new Set(); for (const x of Array.isArray(o?.L) ? o.L : []) { const q = x && this.Q(x.i); if (!q || S.has(q.i) || L.length >= DAILY.n) continue; S.add(q.i); const h = I(x.h, 0, q.n); L.push({ i: q.i, h, c: x.c && h >= q.n ? 1 : 0 }); } const d = typeof o?.d === 'string' && /^\d{4}-\d\d-\d\d$/.test(o.d) && L.length === DAILY.n ? o.d : ''; return { d, L: d ? L : [], a: d && L.every(x => x.c) ? 1 : 0, n: I(o?.n, 0, 1e6) }; }
};
{
  /* 이미 있는 알림 자리에 이어 붙인다: 이기기, 길들이기, 항아리, 부화, 굴 */
  const on = Story.on, html = Story.html, after = Cave.after;
  Story.on = function (k, z, list) { on.call(this, k, z, list); Daily.on(k, list); };
  Story.html = function () { return Daily.html() + html.call(this); };
  Cave.after = function (res) { const was = this.open; after.call(this, res); if (this.open && !was && World.Z.cave) Daily.on('cave'); };
}
Object.assign(UI.acts, { dayGet: i => Daily.take(i), dayGo: i => Daily.go(i) });
