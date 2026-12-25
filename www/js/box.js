'use strict';
/* 공룡 가방: 함께 다니지 않는 공룡을 모두 넣어 둔다 (저장은 p.ranch). 어디서나 열어 데려오고, 여러 마리를 골라 놓아주거나 마을 우리에서 판다
   d.lk = 1 이면 아끼는 공룡이라 놓아주거나 팔 수 없다. 값은 data.js 의 SELL 에 있다 */
const Box = {
  jo: (s, a, b) => (s.charCodeAt(s.length - 1) - 44032) % 28 ? a : b,
  STEP: 60, n: 60, g: '', by: 'lv', y: 0, pick: null, shop: false,
  SORT: { lv: '레벨', g: '등급', sp: '종류', new: '최근' }, GR: 'SABC',
  price: d => Math.round((SELL.base + d.lv * SELL.lv) * SELL.g[gradeOf(d)]),
  /** 모두 고르기에서 빼는 공룡: 다시 얻기 어렵거나 손이 많이 간 공룡. 하나씩 누르면 고를 수 있다 */
  dear: d => !!(d.aw || d.nick) || Object.values(ZONES).some(z => z.lord && z.lord.sp === d.sp),
  list() {
    const L = Game.p.ranch.map((d, i) => ({ d, i, g: gradeOf(d) })), G = this.GR, by = { lv: (a, b) => b.d.lv - a.d.lv || a.d.sp - b.d.sp, g: (a, b) => G.indexOf(a.g) - G.indexOf(b.g) || b.d.lv - a.d.lv, sp: (a, b) => a.d.sp - b.d.sp || G.indexOf(a.g) - G.indexOf(b.g) || b.d.lv - a.d.lv, new: (a, b) => b.i - a.i }[this.by];
    return (this.g ? L.filter(q => q.g === this.g) : L).sort((a, b) => by(a, b) || a.i - b.i);
  },
  cell(q) { const { d, g } = q, on = this.pick?.has(d.u); return `<button data-a="${this.pick ? 'bxP' : 'rdino'}" data-v="${d.u}" class="${on ? 'on' : ''} ${this.pick && d.lk ? 'dim' : ''}" ${this.pick ? `aria-pressed="${!!on}"` : ''}><img src="${thumb(d.sp)}" alt=""><i class="rk r${g}">${g}</i>${d.lk ? '<i class="hz">♥\uFE0E</i>' : ''}<b>${esc(dinoName(d))}</b><small>Lv ${d.lv}${d.aw ? ` <i class="aw">${'★'.repeat(d.aw)}</i>` : ''}</small></button>`; },
  seg(on) { const p = Game.p; return `<div class="seg"><button data-a="tab" data-v="team" class="${on ? '' : 'on'}">함께 다니기 <small>${p.team.length}/5</small></button><button data-a="box" class="${on ? 'on' : ''}">공룡 가방 <small>${num(p.ranch.length)}</small></button></div>`; },
  open(keep) {
    const p = Game.p, all = p.ranch.length, L = this.list(), S = this.shop, cnt = {}; for (const d of p.ranch) { const g = gradeOf(d); cnt[g] = (cnt[g] || 0) + 1; } if (this.pick) for (const u of this.pick) if (!p.ranch.some(d => d.u === u)) this.pick.delete(u);
    const chip = (a, v, on, t) => `<button data-a="${a}" data-v="${v}" class="${on ? 'on' : ''}">${t}</button>`;
    UI.sheet(S ? '공룡 팔기' : '공룡', (S ? UI.say('어디 보자, 내가 좋은 집을 찾아 주마. 보낼 아이들을 골라 봐.') : this.seg(1)) + (all ? `<div class="chips flat">${chip('bxG', '', !this.g, `전체 <small>${all}</small>`)}${[...this.GR].map(g => chip('bxG', g, this.g === g, `<i class="rk r${g}">${g}</i> <small>${cnt[g] || 0}</small>`)).join('')}</div><div class="chips flat">${Object.entries(this.SORT).map(([k, t]) => chip('bxS', k, this.by === k, t + '순')).join('')}</div>${this.pick ? '' : `<p class="hint">누르면 자세히 보고 데려올 수 있습니다. 최대 ${num(RANCH_MAX)}마리</p><div class="btns" style="margin:0 0 12px"><button data-a="bxM">골라서 정리하기</button></div>`}<div class="bx">${L.slice(0, this.n).map(q => this.cell(q)).join('')}</div>${L.length > this.n ? `<div class="btns"><button data-a="bxN">더 보기 (${num(L.length - this.n)}마리 남음)</button></div>` : ''}${L.length ? '' : '<p class="empty">이 등급의 공룡이 없습니다.</p>'}${this.pick ? `<div class="bxbar">${this.bar()}</div>` : ''}` : `<p class="empty">${S ? '팔 수 있는 공룡이 없습니다. 공룡 가방에 있는 공룡만 팔 수 있습니다.' : `다섯 마리가 넘으면 이곳으로 옵니다. ${num(RANCH_MAX)}마리까지 넣을 수 있습니다.`}</p>`), { keep, back: S ? ['ranchBack'] : null, tabs: S ? '' : UI.nav('team') });
    if (!S) UI.tab = 'team';
  },
  /** 고른 공룡과 받을 것 */
  sum() { const D = this.pick ? Game.p.ranch.filter(d => this.pick.has(d.u) && !d.lk) : []; return { D, gold: D.reduce((n, d) => n + this.price(d), 0), dust: D.reduce((n, d) => n + Nest.dustOf(d), 0) }; },
  bar() { const { D, gold, dust } = this.sum(), off = D.length ? '' : 'disabled'; return `<p><b>${num(D.length)}마리</b> 고름<button data-a="bxA">${this.g ? this.g + '등급 ' : ''}모두 고르기</button><button data-a="bxC" ${off}>비우기</button></p><div class="btns">${this.shop ? `<button data-a="bxSell" class="pri cost" ${off}>팔기 ${price(gold)}</button>` : ''}<button data-a="bxFree" class="${this.shop ? 'gh' : 'pri'}" ${off}>놓아주기 <small>달빛가루 ${num(dust)}</small></button>${this.shop ? '' : '<button data-a="bxM" class="gh">그만하기</button>'}</div>${this.shop ? '' : '<p class="hint">마을의 공룡 우리에서는 조개를 받고 팔 수 있습니다.</p>'}`; },
  /** 여러 마리를 떠나보낸다. sell 이면 조개를, 아니면 달빛가루를 받는다 */
  part(sell) {
    const { D, gold, dust } = this.sum(), p = Game.p; if (!D.length || sell && !this.shop) return; const c = {}; for (const d of D) { const g = gradeOf(d); c[g] = (c[g] || 0) + 1; } const dear = D.filter(this.dear).length;
    UI.ask(`${num(D.length)}마리를 ${sell ? '팔까요' : '놓아줄까요'}?\n${[...this.GR].filter(g => c[g]).map(g => `${g}등급 ${c[g]}`).join(', ')}\n${dear ? `각성했거나 애칭이 있거나 우두머리인 공룡 ${dear}마리가 들어 있습니다.\n` : ''}다시 돌아오지 않습니다. ${sell ? `조개 ${num(gold)}개` : `달빛가루 ${num(dust)}개`}를 받습니다.`, sell ? '팔기' : '놓아주기', '취소', () => {
      const go = new Set(D); p.ranch = p.ranch.filter(d => !go.has(d)); if (sell) p.gold += gold; else p.bag.dust = (p.bag.dust || 0) + dust; this.pick = this.shop ? new Set() : null; Snd.play(sell ? 'coin' : 'chirp'); UI.toast(sell ? `${num(D.length)}마리를 보내고 조개 ${num(gold)}개를 받았습니다` : `${num(D.length)}마리의 발소리가 멀어집니다. 달빛가루 ${num(dust)}개`); Game.save(); this.open();
    });
  },
  /** 다섯 마리가 차 있으면 누구와 바꿀지 묻는다 */
  take(u) {
    const p = Game.p, i = p.ranch.findIndex(d => d.u === u); if (i < 0) return; if (p.team.length >= 5) { this.come = u; return UI.sheet('바꾸기', `<p class="hint">누구와 바꿀까요? 고른 공룡이 가방으로 가고 ${esc(dinoName(p.ranch[i]))}${this.jo(dinoName(p.ranch[i]), '이', '가')} 그 자리에 옵니다.</p>${p.team.map(d => UI.card(d, 'bxW')).join('')}`, { back: ['rdino', u] }); }
    const d = p.ranch.splice(i, 1)[0]; delete d.rest; p.team.push(d); this.done(d);
  },
  swap(o) { const p = Game.p, i = p.team.findIndex(d => d.u === o), j = p.ranch.findIndex(d => d.u === this.come); if (i < 0 || j < 0) return; const d = p.ranch.splice(j, 1)[0], q = p.team[i]; delete d.rest; delete q.rest; p.team[i] = d; p.ranch.push(q); this.done(d); },
  done(d) { Game.pet = null; Snd.play('chirp'); UI.toast(`${dinoName(d)}${this.jo(dinoName(d), '이', '가')} 함께합니다`); Game.save(); UI.menu('team'); },
  stay(u) { const p = Game.p, i = p.team.findIndex(d => d.u === u); if (i < 0) return; if (p.team.length < 2) return UI.toast('한 마리는 곁에 있어야 합니다'); if (p.ranch.length >= RANCH_MAX) return UI.toast('공룡 가방이 가득 찼습니다'); const d = p.team.splice(i, 1)[0]; delete d.rest; p.ranch.push(d); Game.pet = null; UI.toast(`${dinoName(d)}${this.jo(dinoName(d), '은', '는')} 가방에서 쉽니다`); Game.save(); UI.menu('team'); },
  /** 공룡 정보 창 아래의 단추 */
  btns(d, i) { return `<div class="btns">${i < 0 ? `<button data-a="take" data-v="${d.u}" class="pri">데려가기</button>` : Game.p.team.length > 1 ? `<button data-a="stay" data-v="${d.u}">가방에 넣기</button>` : ''}<button data-a="bxL" data-v="${d.u}" class="${d.lk ? 'tq' : ''}">♥\uFE0E ${d.lk ? '아끼는 공룡' : '아끼기'}</button>${i < 0 && !d.lk ? `<button data-a="free" data-v="${d.u}" class="gh">놓아주기</button>` : ''}</div>${d.lk ? '<p class="hint">아끼는 공룡은 놓아주거나 팔 수 없습니다.</p>' : ''}`; },
  bar2() { const b = $('.bxbar'); if (b) b.innerHTML = this.bar(); }
};
Object.assign(UI.acts, {
  box: v => { if (v !== 'back') { Box.pick = null; Box.shop = false; Box.g = ''; Box.n = Box.STEP; } Box.open(); if (v === 'back') $('#sheetB').scrollTop = Box.y; },
  bxSh: () => { Box.shop = true; Box.g = ''; Box.pick = new Set(); Box.n = Box.STEP; Box.open(); },
  bxM: () => { Box.pick = Box.pick ? null : new Set(); Box.open(); }, bxG: g => { Box.g = g; Box.n = Box.STEP; Box.open(true); }, bxS: k => { Box.by = k; Box.n = Box.STEP; Box.open(true); }, bxN: () => { Box.n += Box.STEP; Box.open(true); },
  bxP: (u, b) => { const d = Nest.find(u), P = Box.pick; if (!d || !P) return; if (d.lk) return UI.toast('아끼는 공룡은 고를 수 없습니다'); const on = !P.has(u); on ? P.add(u) : P.delete(u); const e = b || $(`.bx [data-v="${u}"]`); if (e) { e.classList.toggle('on', on); e.setAttribute('aria-pressed', on); } Box.bar2(); },
  bxA: () => { const L = Box.list().filter(q => !q.d.lk), S = L.filter(q => !Box.dear(q.d)); for (const q of S) Box.pick.add(q.d.u); if (L.length > S.length) UI.toast('각성, 애칭, 우두머리 공룡은 빼고 골랐습니다'); Box.open(true); }, bxC: () => { Box.pick = new Set(); Box.open(true); },
  bxSell: () => Box.part(true), bxFree: () => Box.part(false), bxW: u => Box.swap(u), take: u => Box.take(u), stay: u => Box.stay(u),
  bxL: u => { const d = Nest.find(u); if (!d) return; if (d.lk) delete d.lk; else d.lk = 1; Game.save(); UI.dino(u, UI.backTo?.[0] === 'ranchBack', true); }
});
