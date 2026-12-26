'use strict';
/* 자동사냥: 알맞은 공룡을 찾아가 자동으로 싸우고, 이기면 다음 공룡으로 간다. 게임을 켜 둔 동안에만 돌아간다
   우두머리와 너무 강한 공룡은 피하고, 직접 움직이거나 지거나 알이 깨어나려 하면 멈춘 뒤 얻은 것을 알려 준다
   저장: p.hunt 상대의 세기(0~2), p.opt.hcatch 도감에 없는 공룡을 길들일지. 세기마다의 레벨 차이는 data.js 의 HUNT 에 있다 */
const Hunt = {
  on: false, log: null, tell: '', T: null, wait: 0, tries: 0, lock: null,
  LV: ['약한 상대', '비슷한 상대', '강한 상대'],
  max: () => Math.max(2, Game.p.lv + HUNT.gap[Game.p.hunt]),
  /** 걸어갈 쪽의 레벨. 너무 약한 공룡은 경험치가 거의 없으므로 이보다 많이 낮으면 찾아가지 않는다 */
  aim: () => clamp(Math.min(Hunt.max(), Game.p.lv), World.Z.lv[0], World.Z.lv[1]),
  fit(w) { return !w.lord && w.lv <= this.max() && !(w.skip > Game.t); },
  worth(w) { return w.lv >= this.aim() - HUNT.low || this.lost > 7 || this.want(w.sp); },
  can: () => Game.st === 'play' && !!World.Z && !World.Z.town && !World.Z.cave,
  /* ---- 시작과 멈춤 ---- */
  start() {
    const p = Game.p; if (this.on || !this.can() || Battle.on || Game.busy) return; if (World.Z.lv[0] > this.max()) return UI.toast(`이 지역은 Lv ${World.Z.lv[0]}부터라 아직 이릅니다. 더 가까운 지역에서 해 보세요`);
    UI.close(); this.on = true; this.quit = false; this.tell = ''; this.T = null; this.wait = this.lost = 0; Game.route = null; Game.guide = false; Game.dest = null; this.ready = p.eggs.filter(e => !e.w).length;
    this.log = { t: 0, t0: Game.t, win: 0, exp: 0, gold: 0, items: {}, lv: p.lv, tamed: [], egg: 0 }; Snd.play('buff'); UI.hud(); this.awake();
  },
  /** why 가 있으면 결과 창을 열고, 없으면(직접 움직였을 때) 한 줄로만 알린다 */
  stop(why) {
    if (!this.on) return; this.on = false; this.quit = false; this.T = null; Game.route = null; const L = this.log; L.t = Game.t - L.t0; if (this.lock) { this.lock.release().catch(() => { }); this.lock = null; }
    if (why && (L.win || why !== '직접 멈췄습니다')) this.tell = why; else UI.toast(L.win ? `자동사냥을 멈췄습니다. ${L.win}번 이기고 조개 ${num(L.gold)}개를 얻었습니다` : '자동사냥을 멈췄습니다'); UI.hud();
  },
  /** 자동사냥 동안에는 휴대폰 화면이 꺼지지 않게 한다. 지원하지 않으면 그냥 지나간다 */
  async awake() { try { if (this.on && !this.lock && navigator.wakeLock) { const l = await navigator.wakeLock.request('screen'); l.addEventListener('release', () => { if (this.lock === l) this.lock = null; }); if (this.on) this.lock = l; else l.release(); } } catch (e) { } },
  /** 전투를 저절로 할 때인가. 전투 중에 자동을 끄면 그 전투부터 직접 싸운다 */
  auto() { return Game.p.opt.auto || this.on && !this.quit; },
  /* ---- 걸어 다니는 동안 ---- */
  tick(dt) {
    const p = Game.p, P = Game.pc, L = this.log; L.t = Game.t - L.t0; if ((this.ht = (this.ht || 0) + dt) > 1) { this.ht = 0; this.card(); }
    if (p.eggs.filter(e => !e.w).length > this.ready) return this.stop('알이 깨어나려고 합니다'); const T = this.T;
    if (T) { T.t += dt; if (T.w && !Game.wild.includes(T.w)) this.T = null; else if (!Game.route || T.t > 28) { if (T.w) T.w.skip = Game.t + 20; this.T = null; Game.route = null; } else return; }
    if ((this.wait -= dt) > 0) return; this.wait = .25; let b = null, bs = 1e9; for (const w of Game.wild) if (this.fit(w) && this.worth(w)) { const s = dist2(w.x, w.z, P.x, P.z) + Math.abs(w.lv - p.lv) * 1.5 - (this.want(w.sp) ? 14 : 0); if (s < bs) { bs = s; b = w; } }
    if (b) { Game.walkTo(b.x, b.z, { w: b, quiet: 1 }); if (Game.route) this.T = { w: b, t: 0 }; else b.skip = Game.t + 20; this.lost = 0; return; } this.lost++; this.roam();
  },
  /** 알맞은 공룡이 없으면 그 레벨이 나오는 쪽으로 걸어 본다. 입구에서 멀수록 강한 공룡이 나온다 */
  roam() {
    const Z = World.Z, P = Game.pc, e = Z.spawn, d = 14 + 100 * (this.aim() - Z.lv[0]) / (Z.lv[1] - Z.lv[0]); let b = null, bs = 1e9;
    for (let i = 0; i < 24; i++) { const a = rand(TAU), r = rand(12, 26), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) > Z.half - 9 || !World.open(x, z) || Z.exits.some(q => dist2(q.x, q.z, x, z) < 9)) continue; const s = Math.abs(dist2(x, z, e[0], e[1]) - d); if (s < bs) { bs = s; b = [x, z]; } }
    if (b) { Game.walkTo(b[0], b[1], { quiet: 1 }); if (Game.route) this.T = { t: 14 }; } else this.wait = 1;
  },
  /* ---- 전투 ---- */
  flute: () => { const b = Game.p.bag; return b.reed > 0 ? 'reed' : b.silver > 0 ? 'silver' : ''; },
  want: sp => Game.p.opt.hcatch && Game.p.dex[sp] !== 2,
  /** 도감에 없는 공룡이 있으면 지치게 한 뒤 피리를 분다. 할 일이 없으면 null 을 돌려주어 보통대로 싸운다 */
  act(b, u) {
    if (!this.on || this.quit || b.lord || this.tries >= HUNT.tries || UI.full() || !this.flute()) return null; const hero = b.A().find(x => x.hero); if (!hero) return null;
    const E = b.E(), W = E.filter(x => this.want(x.sp)), O = E.filter(x => !W.includes(x)); if (!W.length) return null; const tired = W.find(x => x.hp / x.st.hp < .45);
    if (tired && u.hero) { this.tries++; return { k: 'tame', it: this.flute(), tg: tired }; } if (O.length) return { k: 'atk', tg: O.reduce((a, x) => a.hp < x.hp ? a : x) }; const t = W.find(x => x.hp / x.st.hp >= .45); return t ? { k: 'atk', tg: t } : { k: 'guard' };
  },
  begin() { this.tries = 0; },
  /** 전투가 끝날 때마다 얻은 것을 모은다 */
  note(res, log) {
    if (!this.on) return; const L = this.log; this.T = null; this.wait = .3; if (res === 'win') { L.win++; L.exp += log.exp; L.gold += log.gold; for (const i of log.items) L.items[i] = (L.items[i] || 0) + 1; if (log.egg) L.egg++; } L.tamed.push(...log.tamed); Game.safe = .5;
    if (res === 'lose') this.stop('모두 쓰러져 마을로 돌아왔습니다'); else if (this.quit) this.stop('직접 멈췄습니다');
  },
  /* ---- 화면 ---- */
  clock: s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`,
  btn() { const b = $('#huntB'); b.hidden = !this.can() || !Game.p.team.length; b.classList.toggle('on', this.on); b.setAttribute('aria-pressed', this.on); b.innerHTML = ic('auto') + '사냥'; },
  /** 자동사냥 중에는 임무 칸 자리에 진행을 보여 준다 */
  card() { const L = this.log; if (this.on) $('#quest').innerHTML = `${ic('auto')}<span><b>자동사냥 ${this.clock(L.t)}</b><small>${L.win}번 이김 · 경험치 ${num(L.exp)}</small></span>`; },
  got(L) { const S = {}; for (const s of L.tamed) S[s] = (S[s] || 0) + 1; const c = [['이긴 횟수', `${L.win}번`], ['사냥 시간', this.clock(L.t)], ['경험치', '+' + num(L.exp)], ['조개', '+' + num(L.gold)], ...Object.keys(L.items).map(k => [ITEMS[k].n, '+' + L.items[k]]), ...(L.egg ? [['알', '+' + L.egg]] : [])]; return `<div class="rw">${c.map(([a, b]) => `<span><small>${a}</small><b>${b}</b></span>`).join('')}</div>${Game.p.lv > L.lv ? `<p class="hint">레벨이 ${L.lv}에서 <b>${Game.p.lv}</b>로 올랐습니다.</p>` : ''}${L.tamed.length ? `<h3>새로 사귄 공룡</h3><div class="dex">${Object.keys(S).map(s => `<button data-a="dexv" data-v="${s}" class="got"><img src="${thumb(+s)}" alt=""><b>${SP[s].n}</b></button>`).join('')}</div>` : ''}`; },
  result(why) { UI.sheet('자동사냥 결과', `<p class="hint">${why}</p>${this.got(this.log)}<div class="btns">${this.can() ? '<button data-a="huGo" class="pri">다시 시작</button>' : ''}<button data-a="closeSheet">닫기</button></div>`); },
  sheet(keep) {
    const p = Game.p, Z = World.Z; if (!this.can()) return; UI.sheet('자동사냥', `${this.on ? this.got(this.log) : `<p class="hint">가까운 공룡을 찾아가 저절로 싸웁니다. 우두머리는 피하고, 직접 움직이면 멈춥니다. 게임을 켜 둔 동안에만 돌아갑니다.</p>`}<h3>찾을 상대 <small>${Z.n} Lv ${Z.lv[0]}~${Z.lv[1]}</small></h3><div class="seg">${this.LV.map((t, i) => `<button data-a="huLv" data-v="${i}" class="${i === p.hunt ? 'on' : ''}" aria-pressed="${i === p.hunt}">${t}</button>`).join('')}</div><p class="hint">Lv ${this.max()}까지 싸웁니다. 약한 상대만 고르면 경험치가 적습니다.</p><div class="row"><span><b>새 공룡 길들이기</b><small>도감에 없는 공룡을 만나면 피리를 붑니다<br>갈대피리 ${p.bag.reed || 0}개, 은빛피리 ${p.bag.silver || 0}개</small></span><button data-a="huC" class="sw ${p.opt.hcatch ? 'on' : ''}" role="switch" aria-checked="${p.opt.hcatch}" aria-label="새 공룡 길들이기"></button></div><div class="btns">${this.on ? '<button data-a="closeSheet" class="pri">계속하기</button><button data-a="huEnd">멈추기</button>' : '<button data-a="huGo" class="pri">시작하기</button>'}</div>`, { keep });
  }
};
Object.assign(UI.acts, {
  hunt: () => { if (Hunt.on) return Hunt.stop('직접 멈췄습니다'); Hunt.sheet(); }, huGo: () => Hunt.start(), huEnd: () => { UI.close(); Hunt.stop('직접 멈췄습니다'); },
  huLv: v => { Game.p.hunt = +v; Hunt.sheet(true); }, huC: () => { const o = Game.p.opt; o.hcatch = !o.hcatch; Hunt.sheet(true); }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) Hunt.awake(); });
