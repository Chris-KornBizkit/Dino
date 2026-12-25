'use strict';
/* 처음 안내와 속도 표시.
   안내는 그 일이 처음 생긴 순간에 하나씩, 누를 곳만 밝혀서 보여 준다. 본 것은 저장(p.tips)하고 다시 띄우지 않는다. 설정에서 끄거나 처음부터 다시 볼 수 있다
   at: 밝힐 곳, tap: 밝힌 곳을 누르면 그 단추도 함께 눌린다, m: 둘레에 더 비울 자리 */
const TOUCH = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0;
const GUIDE = {
  move: { t: '걸어 보기', s: TOUCH ? '왼쪽 아래를 끌면 걷고, 오른쪽을 끌면 둘러봅니다. 땅을 눌러도 그곳까지 걸어갑니다.' : '땅을 누르면 그곳까지 걸어갑니다. W A S D 키로도 걷고, 화면을 끌면 둘러봅니다.', at: TOUCH ? '#stick' : '' },
  go: { t: '어디로 갈지 모를 때', s: '이 단추를 누르면 지금 임무가 있는 곳까지 데려다줍니다.', at: '#act', tap: 1 },
  quest: { t: '다음 임무', s: '지금 할 일이 여기에 나옵니다. 누르면 그곳까지 데려다줍니다. 들판에서는 공룡에게 다가가면 싸움이 시작됩니다.', at: '#quest', tap: 1 },
  atk: { t: '내 차례', s: '공격을 누르면 상대를 때립니다.', at: '#cmd .atk', tap: 1 },
  skill: { t: '기술', s: '아래 점의 수만큼 기운을 씁니다. 기운은 차례마다 하나씩 찹니다. 길게 누르면 설명이 나옵니다.', at: '#cmd .sk' },
  ring: { t: '박자 맞추기', s: '흰 고리가 줄어 노란 원과 겹칠 때 화면을 누르세요. 잘 맞을수록 세게 때립니다.', at: '#ring i', m: 48 },
  block: { t: '막기', s: '흰 고리가 줄어 파란 원과 겹칠 때 화면을 누르세요. 상대의 공격이 훨씬 덜 아픕니다.', at: '#ring i', m: 48 },
  tame: { t: '친구로 만들기', s: '상대가 많이 지쳤습니다. 지금 피리를 불면 친구가 되기 쉽습니다.', at: '#cmd [data-v=tame]', tap: 1 },
  bar: { t: '피리 불기', s: '움직이는 막대가 밝은 곳에 들어올 때 불기를 누르세요. 가운데일수록 좋습니다.', at: '#cmd .tb' },
  union: { t: '합동 공격', s: '유대가 가득 찼습니다. 모두가 한꺼번에 달려듭니다.', at: '#cmd .un', tap: 1 },
  charge: { t: '큰 공격이 옵니다', s: '우두머리가 다음 차례에 크게 때립니다. 몰아쳐서 끊기를 100%까지 채우면 멈춥니다. 어려우면 방어를 누르세요.', at: '#boss' },
  heal: { t: '많이 다쳤어요', s: '회복을 누르면 가방의 약을 다친 순서대로 씁니다.', at: '#healB', tap: 1 },
  pts: { t: '레벨이 올랐어요', s: '능력 점수를 얻었습니다. 여기서 나눠 줄 수 있습니다.', at: '#dock [data-v=hero]', tap: 1 },
  split: { t: '능력 점수', s: '고르기 어려우면 추천대로 나누세요.', at: '#sheetB [data-a=ptAuto]', tap: 1 },
  egg: { t: '알을 얻었어요', s: '함께 걷거나 전투에서 이기면 알이 따뜻해집니다. 얼마나 따뜻한지는 공룡 메뉴에서 볼 수 있습니다.', at: '#dock [data-v=team]' },
  hatch: { t: '알이 깨어나려고 해요', s: '공룡 메뉴를 열어 만나 보세요.', at: '#dock [data-v=team]', tap: 1 },
  wake: { t: '알 깨우기', s: '깨우기를 누르면 새 친구가 태어납니다.', at: '#sheetB [data-a=hatch]', tap: 1 }
};
const Guide = {
  on: '', end: null, t0: 0, ck: 0, mv: 0, mute: !!window.__noguide,
  need(id) { const p = Game.p; return !this.mute && !this.on && !!p && p.opt.tips && !p.tips.includes(id); },
  /** 예전 기록에는 본 안내가 없으므로, 이미 해 본 일은 본 것으로 친다 */
  seen(o, p) { if (Array.isArray(o.tips)) return [...new Set(o.tips)].filter(k => typeof k === 'string' && Object.hasOwn(GUIDE, k)); const s = p.stats; return [...(s.win > 2 ? ['move', 'go', 'quest', 'atk', 'skill', 'ring', 'block', 'heal', 'pts', 'split'] : []), ...(s.tame ? ['tame', 'bar'] : []), ...(s.win > 19 ? ['union'] : [])]; },
  init() {
    const el = $('#guide'); el.addEventListener('click', e => { if (e.target.closest('[data-a]')) return; const G = GUIDE[this.on], r = $('#guideH').getBoundingClientRect(), hit = G && G.tap && r.width && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; this.ok(hit); });
  },
  /** 안내를 띄우고, 닫으면 끝나는 약속을 돌려준다 */
  show(id) {
    const G = GUIDE[id]; this.on = id; this.t0 = performance.now(); Game.p.tips.push(id); Game.route = null; Game.guide = false; $('#guideT').textContent = G.t; $('#guideS').textContent = G.s; const e = G.at && $(G.at); if (e && e.closest('#sheetB')) e.scrollIntoView({ block: 'center' });
    UI.show('#guide', true); this.place(); clearInterval(this.iv); this.iv = setInterval(() => this.place(), 90); Snd.play('chirp', .4); return new Promise(r => { this.end = r; });
  },
  ok(hit) {
    if (!this.on || performance.now() - this.t0 < 350) return; /* 뜨는 순간 잘못 누른 것은 무시한다 */ const G = GUIDE[this.on], r = this.end; this.on = ''; this.end = null; clearInterval(this.iv); UI.show('#guide', false); Game.save(); if (hit) { const e = $(G.at); if (e && !e.disabled) e.click(); } if (r) r();
  },
  /** 밝힐 곳에 구멍을 맞추고 설명은 가리지 않는 쪽에 둔다 */
  place() {
    const G = GUIDE[this.on]; if (!G) return; const h = $('#guideH'), b = $('#guideB'), e = G.at && $(G.at), W = innerWidth, H = innerHeight, r = e ? e.getBoundingClientRect() : null, on = !!r && r.width > 0, bw = b.offsetWidth, bh = b.offsetHeight; h.classList.toggle('no', !on);
    if (!on) { h.style.cssText = `left:${W / 2}px;top:${H / 2}px;width:0;height:0`; b.style.left = (W - bw) / 2 + 'px'; b.style.top = (H - bh) / 2 + 'px'; return; }
    const m = G.m || 7, x = r.left - m, y = r.top - m, w = r.width + m * 2, v = r.height + m * 2; h.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${v}px;border-radius:${getComputedStyle(e).borderRadius === '50%' ? '50%' : '22px'}`;
    let l = clamp(x + w / 2 - bw / 2, 10, W - bw - 10), t = y + v / 2 > H / 2 ? y - bh - 16 : y + v + 16; if (t < 10 || t + bh > H - 10) { t = clamp(y + v / 2 - bh / 2, 10, H - bh - 10); l = x + w / 2 > W / 2 ? Math.max(10, x - bw - 16) : Math.min(W - bw - 10, x + w + 16); } b.style.left = l + 'px'; b.style.top = t + 'px';
  },
  off() { Game.p.opt.tips = false; this.t0 = 0; this.ok(); UI.toast('설정에서 다시 켤 수 있습니다'); },
  /** 걸어 다니는 동안 새로 알려 줄 것이 있는지 가끔 본다 */
  tick(dt) {
    if (this.mute || !Game.p.opt.tips || (this.ck += dt) < .4) return; this.ck = 0; const p = Game.p, P = Game.pc, E = p.eggs;
    if (!p.stats.talk) { if (World.Z.room) return; if (this.need('move')) { this.mv = 0; this.at = [P.x, P.z]; return this.show('move'); } this.mv += .4; if (this.need('go') && (this.mv > 8 || !this.at || dist2(P.x, P.z, this.at[0], this.at[1]) > 5) && UI.ak === 'go') this.show('go'); return; } if (!p.stats.win && World.id === 'village' && this.need('quest')) return this.show('quest');
    if (E.length && this.need('hatch') && E.some(e => !e.w)) return this.show('hatch'); if (E.length && this.need('egg') && E.some(e => e.w > 0)) return this.show('egg');
    if (p.free > 0 && this.need('pts')) return this.show('pts'); if (this.need('heal') && (p.bag.berry > 0 || p.bag.honey > 0) && (p.hp < heroStat(p).hp * .5 || p.team.some(d => d.hp > 0 && d.hp < dinoStat(d).hp * .5))) this.show('heal');
  },
  /** 창을 열었을 때 */
  sheet(t) { if (t === 'hero' && Game.p.free > 0 && this.need('split')) this.show('split'); if (t === 'team' && Game.p.eggs.some(e => !e.w) && this.need('wake')) this.show('wake'); },
  /** 전투에서 명령을 고를 때. 한 차례에 하나만 알려 준다 */
  cmd(b, u) {
    const B = b.lord && Boss.of(b); if (B && B.charge && this.need('charge')) return this.show('charge'); if (b.bond >= 100 && this.need('union')) return this.show('union'); if (this.need('atk')) return this.show('atk');
    const T = UI.sel; if (u.hero && !b.lord && T.hp / T.st.hp < .45 && !UI.full() && Object.keys(ITEMS).some(k => ITEMS[k].tame && Game.p.bag[k] > 0) && this.need('tame')) return this.show('tame'); if (b.t > 6 && u.sk.some(k => SKILLS[k].cost <= u.en) && this.need('skill')) this.show('skill');
  },
  /** 박자 고리를 처음 만났을 때: 멈춘 채로 보여 준 뒤 천천히 한 번 해 본다 */
  async ring(b, id, t) {
    await b.wait(.5); const el = $('#ring'), q = R.project(t.pos[0], t.pos[1] + .75 * t.sc, t.pos[2], {}); el.className = 'demo' + (id === 'block' ? ' def' : ''); el.style.transform = `translate(${q.x}px,${q.y}px)`; $('#ringT').textContent = ''; el.hidden = false; await this.show(id); el.className = ''; el.hidden = true; await b.wait(.3);
  }
};
/** 1초에 몇 장을 그리는지 잰다. 표시는 설정에서 켜고, 곳마다 잰 평균은 설정 화면에서 본다 */
const Meter = {
  n: 0, s: 0, low: 0, z: {}, fps: 0,
  tick(raw) {
    if (raw > .5 || Game.st !== 'play' || Game.busy || !Game.p) { this.n = this.s = 0; return; } this.n++; if ((this.s += raw) < 1) return; const f = this.fps = this.n / this.s, k = Battle.on ? '전투' : World.Z.room ? '건물 안' : World.Z.n, a = this.z[k] ||= { n: 0, s: 0, m: 999 }; a.n += this.n; a.s += this.s; a.m = Math.min(a.m, f); this.n = this.s = 0; this.show();
  },
  show() { const el = $('#fps'), on = !!(Game.p && Game.p.opt.fps); el.hidden = !on; if (on) { el.textContent = `${Math.round(this.fps) || '–'}장${this.low ? ` 화질 -${this.low}` : ''}`; el.className = this.fps && this.fps < 25 ? 'bad' : this.fps && this.fps < 45 ? 'so' : ''; } },
  html() { const L = Object.keys(this.z); return `<div class="row"><span><b>이 기기의 속도</b><small>${L.map(k => `${k} ${Math.round(this.z[k].n / this.z[k].s)}장 (느릴 때 ${Math.round(this.z[k].m)}장)`).join('<br>') || '조금 돌아다니면 여기에 평균이 나옵니다'}<br>화면 ${R.cv.width}×${R.cv.height}, ${this.low ? `화질을 저절로 ${this.low}단계 낮춤` : '화질을 낮추지 않음'}</small></span></div>`; }
};
