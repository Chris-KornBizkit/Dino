'use strict';
/* 육성: 알 품기, 교배, 각성, 놓아주기. 숫자는 data.js 의 NEST·AWAKE 에 있다
   저장: p.eggs = [{ sp, g, x, w }] (w 는 남은 온기), 공룡의 x 는 물려받은 기술, aw 는 각성 단계 */
const Nest = {
  pair: [], n: 40,
  find: u => [...Game.p.team, ...Game.p.ranch].find(d => d.u === u),
  add(egg) { const p = Game.p; if (p.eggs.length >= NEST.max) return false; p.eggs.push(egg); return true; },
  /** 걷거나 이기면 품고 있는 알이 모두 따뜻해진다 */
  warm(v) { const p = Game.p; let up = false; for (const e of p.eggs) if (e.w > 0) { e.w = Math.max(0, e.w - v); if (!e.w) { up = true; UI.toast('알이 깨어나려고 합니다. 공룡 메뉴에서 만나 보세요'); Snd.play('chirp'); UI.buzz(30); } } if (up) { UI.hud(); Game.save(); } },
  hatch(i) {
    const p = Game.p, e = p.eggs[i]; if (!e || e.w > 0) return; if (p.team.length >= 5 && p.ranch.length >= RANCH_MAX) return UI.toast('공룡 가방이 가득 차서 알을 깨울 수 없습니다');
    p.eggs.splice(i, 1); const d = makeDino(e.sp, 1, { g: e.g }); if (e.x) d.x = e.x; const first = p.dex[e.sp] !== 2; p.dex[e.sp] = 2; (p.team.length < 5 ? p.team : p.ranch).push(d); Game.save(); const S = SP[d.sp], at = p.team.includes(d);
    UI.sheet('새 친구', `<div class="big hatch"><img src="${thumb(d.sp, 1)}" alt=""><i>${ic('egg')}</i></div><p class="mid"><b>${S.n}</b> ${elemTag(S.e)} Lv 1 <i class="rk r${gradeOf(d)}">${gradeOf(d)}</i></p><p class="hint">${at ? '함께 다니는 공룡이 되었습니다.' : '다섯 마리가 가득 차서 공룡 가방으로 갔습니다.'}</p><h3>레벨당 성장률</h3>${UI.growth(d)}${d.x ? `<h3>물려받은 기술</h3>${UI.skRow(d.x, '기운 ' + SKILLS[d.x].cost)}` : ''}<div class="btns"><button data-a="${at ? 'dino' : 'rdino'}" data-v="${d.u}" class="pri">자세히 보기</button></div>`, { back: ['tab', 'team'] });
    Snd.play('tame'); UI.buzz(40); if (first) setTimeout(() => UI.toast(`도감에 ${S.n} 등록`), 1800); Story.on('hatch', '', [d.sp]); Game.checkQuest();
  },
  /** 공룡 메뉴에 보이는 둥지 */
  html() { const L = Game.p.eggs; return `<h3>품고 있는 알 <small>${L.length}/${NEST.max}</small></h3>` + (L.map((e, i) => `<div class="row"><i class="im" style="--c:${ELEM[SP[e.sp].e].c}">${ic('egg')}</i><span><b>${e.w > 0 ? '따뜻해지는 알' : '깨어나려는 알'}</b><small>${e.w > 0 ? `${elemTag(SP[e.sp].e)} ${Math.floor(100 - e.w / NEST.need * 100)}%` : '껍질이 톡톡 울립니다'}</small>${bar(NEST.need - e.w, NEST.need, 'x')}</span>${e.w > 0 ? '' : `<button data-a="hatch" data-v="${i}" class="pri">깨우기</button>`}</div>`).join('') || '<p class="hint">알은 전투에서 드물게 얻거나, 공룡 우리에서 두 마리를 짝지어 얻습니다.</p>') + (L.length ? '<p class="hint">함께 걷거나 전투에서 이기면 따뜻해집니다.</p>' : ''); },
  /* ---- 짝짓기 ---- */
  cost: (a, b) => NEST.gold[0] + NEST.gold[1] * (a.lv + b.lv),
  breedSheet(keep) {
    const p = Game.p, P = this.pair = this.pair.filter(u => this.find(u)), [a, b] = P.map(u => this.find(u)), L = [...p.team, ...p.ranch].filter(d => d.lv >= NEST.lv).sort((x, y) => P.includes(y.u) - P.includes(x.u) || y.lv - x.lv), full = p.eggs.length >= NEST.max, slot = d => d ? `<div><img src="${thumb(d.sp)}" alt=""><b>${esc(dinoName(d))}</b></div>` : '<div class="no"><b>?</b></div>'; let info = '<p class="hint">짝지을 두 마리를 고르세요. Lv 10부터 할 수 있습니다.</p>';
    if (a && b) { const c = this.cost(a, b), S = [...new Set([a.sp, b.sp])], X = breedSkills(a, b); info = `<p class="hint">${S.map(s => `<b>${SP[s].n}</b>`).join(' 또는 ')}의 알을 얻습니다. 새끼는 부모의 더 좋은 성장률을 물려받기 쉽습니다.${X.length ? ` 물려받을 수 있는 기술: ${X.map(k => SKILLS[k].n).join(', ')}` : ''}</p><div class="btns"><button data-a="breed" class="pri cost" ${full || p.gold < c ? 'disabled' : ''}>${full ? '알을 더 품을 수 없습니다' : '짝짓기 ' + price(c)}</button></div>`; }
    UI.sheet('짝짓기', `<div class="pair">${slot(a)}<span>${ic('heal')}</span>${slot(b)}</div>${info}<h3>고를 수 있는 공룡 <small>${L.length}</small></h3>${L.slice(0, this.n).map(d => UI.card(d, 'mate', P.includes(d.u) ? '<em class="in">선택</em>' : '')).join('') || '<p class="empty">Lv 10이 넘은 공룡이 없습니다.</p>'}${L.length > this.n ? `<div class="btns"><button data-a="mateN">더 보기 (${num(L.length - this.n)}마리 남음)</button></div>` : ''}`, { keep, back: ['ranchBack'] });
  },
  mate(u) { const P = this.pair, i = P.indexOf(u); if (i >= 0) P.splice(i, 1); else { if (P.length > 1) P.shift(); P.push(u); } this.breedSheet(true); },
  breed() { const p = Game.p, [a, b] = this.pair.map(u => this.find(u)); if (!a || !b || a === b || a.lv < NEST.lv || b.lv < NEST.lv) return; const c = this.cost(a, b); if (p.gold < c || p.eggs.length >= NEST.max) return; p.gold -= c; this.add(breedEgg(a, b)); this.pair = []; Snd.play('buff'); UI.toast('알을 얻었습니다. 함께 걸으며 품어 주세요'); Game.save(); UI.menu('team'); Story.on('breed', '', [a.sp]); },
  /* ---- 각성 ---- */
  awakeHtml(d) {
    const n = d.aw || 0, A = AWAKE[n], p = Game.p, st = `<div class="stars">${AWAKE.map((_, i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('')}</div>`; if (!A) return `<h3>각성</h3>${st}<p class="hint">모든 각성을 마쳤습니다.</p>`; const ok = d.lv >= A.lv && (p.bag.dust || 0) >= A.dust && p.gold >= A.gold;
    return `<h3>각성 <small>${n}/${AWAKE.length}</small></h3>${st}<div class="row">${itemIc('dust')}<span><b>${n + 1}단계 각성</b><small>모든 능력 +${Math.round(AWK * 100)}%, 전투를 시작할 때 기운 +1</small><small class="${d.lv >= A.lv ? '' : 'need'}">Lv ${A.lv} 이상</small><small class="${(p.bag.dust || 0) >= A.dust ? '' : 'need'}">달빛가루 ${p.bag.dust || 0} / ${A.dust}</small></span><button data-a="awake" data-v="${d.u}" class="pri cost" ${ok ? '' : 'disabled'}>${price(A.gold)}</button></div>`;
  },
  awake(u) { const d = this.find(u), p = Game.p, A = d && AWAKE[d.aw || 0]; if (!A || d.lv < A.lv || !(p.bag.dust >= A.dust) || p.gold < A.gold) return; const b = dinoStat(d); p.bag.dust -= A.dust; p.gold -= A.gold; d.aw = (d.aw || 0) + 1; const s = dinoStat(d); if (d.hp > 0) d.hp = s.hp; Snd.play('up'); UI.buzz(50); UI.toast(`${dinoName(d)} ${d.aw}단계 각성! 공격 +${s.atk - b.atk}, 방어 +${s.def - b.def}, 순발 +${s.spd - b.spd}, 체력 +${s.hp - b.hp}`); Game.pet = null; Game.save(); UI.dino(u, !p.team.includes(d)); $('.stars')?.classList.add('go'); Story.on('awake', '', [d.sp]); },
  /** 각성한 공룡 둘레의 빛 */
  aura(aw, sp, x, y, z, s, dt) { if (aw && Math.random() < dt * (6 + aw * 8)) { const a = rand(TAU), r = s * rand(.5, .95), k = this.rgb[sp] ||= C(ELEM[SP[sp].e].c).map(v => Math.pow(v, 1 / 2.2)); FX.emit(x + Math.cos(a) * r, y + rand(.05, .5) * s, z + Math.sin(a) * r, 0, rand(.6, 1.3), 0, aw > 2 ? [1, .88, .45] : k, rand(.13, .22) * (1 + aw * .15), rand(.7, 1.2)); } }, rgb: {},
  /* ---- 놓아주기 ---- */
  dustOf: d => 1 + Math.floor(d.lv / 12) + (d.aw ? AWAKE.slice(0, d.aw).reduce((n, a) => n + Math.floor(a.dust * .6), 0) : 0),
  free(u) { const p = Game.p, d = p.ranch.find(x => x.u === u); if (!d) return; if (d.lk) return UI.toast('아끼는 공룡은 놓아줄 수 없습니다'); UI.ask(`${dinoName(d)} (Lv ${d.lv}, ${gradeOf(d)}등급)\n고향으로 놓아줄까요? 다시 돌아오지 않습니다.\n달빛가루 ${this.dustOf(d)}개를 남깁니다.`, '놓아주기', '취소', () => { const i = p.ranch.indexOf(d); if (i < 0) return; p.ranch.splice(i, 1); const n = this.dustOf(d); p.bag.dust = (p.bag.dust || 0) + n; Snd.play('chirp'); UI.toast(`${dinoName(d)}의 발소리가 멀어집니다. 달빛가루 ${n}개`); Game.save(); UI.acts.box('back'); }); }
};
