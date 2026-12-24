'use strict';
/* 화면 UI. 사용자 입력 문자열은 반드시 esc()를 거친다 */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Math.round(n).toLocaleString('ko-KR');
const thumbs = new Map();
/** 종별 초상화(최초 1회만 렌더링 후 캐시) */
function thumb(sp) {
  if (thumbs.has(sp)) return thumbs.get(sp); const m = newDino(sp); animate(m, .01); m.o.amp = .05; const s = SP[sp], fl = m.kind === 'flyer', h = fl ? 1.75 : m.h / m.size, long = s.neckUp > 1.2, d = fl ? 5.2 : long ? 5 : 3.5; const cam = { eye: [d * .62, h * .62 + .7, d], at: [.1, h * (long ? .5 : .52), .05], fov: .72 };
  const u = R.snapshot(160, cam, () => drawModel(m, 0, 0, 0, .15, 1)); thumbs.set(sp, u); return u;
}
function heroThumb(i) { const k = 'h' + i; if (thumbs.has(k)) return thumbs.get(k); const m = newHuman(HERO[i].look, null); animate(m, .01); const u = R.snapshot(160, { eye: [.28, 1.66, .92], at: [0, 1.56, 0], fov: .56 }, () => drawModel(m, 0, 0, 0, .1, 1)); thumbs.set(k, u); return u; }
const elemTag = e => `<i class="el" style="background:${ELEM[e].c}">${ELEM[e].n}</i>`;
const bar = (v, m, c = '') => `<span class="bar ${c}"><b style="width:${clamp(v / m * 100, 0, 100)}%"></b></span>`;
const NPCSAY = q => q >= QUESTS.length ? '세 달조각이 모두 돌아왔구나. 이제 네 이야기를 마음껏 써 내려가렴.' : ['어서 오렴! 네 손의 뼈피리, 드디어 주인을 찾았구나. 이 아이를 데려가거라.', '마을 입구를 나가면 바람결 들판이란다. 먼저 몸으로 배워 보렴.', '체력을 줄인 뒤 피리를 불면 마음이 열리기 쉽단다. 박자를 잘 맞추렴.', '들판 끝에 빛을 삼킨 초록턱이 있다. 겨루어 빛을 꺼내 주어야 해.', '산지의 공룡은 성질이 불같지. 두루 만나 보고 오너라.', '산지 깊은 곳, 용암턱이 괴로워하고 있어. 서두르되 준비는 단단히.', '친구가 많을수록 길이 넓어진단다. 열두 친구를 모아 보렴.', '마지막 조각은 설원 끝에 있다. 오로라왕을 부탁한다.'][q];

const UI = {
  tags: [], pops: [], o: {}, sheetOn: false,
  init() {
    document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; Snd.start(); Snd.play('tap'); const f = this.acts[b.dataset.a]; if (f) f(b.dataset.v, b, e); });
    for (let i = 0; i < 16; i++) { const d = document.createElement('div'); d.className = 'tag'; d.hidden = true; $('#tags').append(d); this.tags.push(d); }
  },
  show(id, on) { $(id).hidden = !on; },
  toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; $('#toasts').append(d); while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove(); setTimeout(() => d.remove(), 2800); },
  banner(t, c) { const b = $('#banner'); b.textContent = t; b.style.background = c || '#1d3a38'; b.hidden = false; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); clearTimeout(this.bt); this.bt = setTimeout(() => b.hidden = true, 1300); },
  /** 하단에서 올라오는 창 */
  sheet(title, html, o = {}) { this.sheetOn = true; $('#sheetT').textContent = title; $('#gold').textContent = num(Game.p.gold) + ' 조개'; $('#tabs').innerHTML = o.tabs || ''; const y = o.keep ? $('#sheetB').scrollTop : 0; $('#sheetB').innerHTML = html; $('#sheetB').scrollTop = y; this.show('#sheet', true); },
  close() { if (!this.sheetOn) return; this.sheetOn = false; this.show('#sheet', false); $('#sheetB').innerHTML = ''; Game.save(); this.hud(); },
  ask(t, yes, no = '취소', fn) { this.askFn = fn; $('#askT').textContent = t; $('#askY').textContent = yes; $('#askN').textContent = no; this.show('#ask', true); },

  hud() {
    const p = Game.p; if (!p) return; const s = heroStat(p); $('#hName').textContent = p.name; $('#hLv').textContent = 'Lv ' + p.lv; $('#hHp').style.width = p.hp / s.hp * 100 + '%'; $('#hEx').style.width = p.exp / needExp(p.lv) * 100 + '%'; $('#hFace').src = heroThumb(p.hero);
    $('#hTeam').innerHTML = p.team.slice(0, 5).map((d, i) => `<span class="${i > 2 ? 'off' : ''} ${d.hp <= 0 ? 'ko' : ''}"><img src="${thumb(d.sp)}" alt="">${bar(d.hp, dinoStat(d).hp)}</span>`).join('');
    const q = QUESTS[p.quest]; this.rideBtn(); $('#quest').innerHTML = q ? `<b>${q.t}</b><small>${Math.min(q.n, Game.qProg())} / ${q.n}　눌러서 자동 이동</small>` : '<b>자유로운 여행</b><small>도감을 완성해 보세요</small>'; $('#menuDot').hidden = !p.free; $('#zone').textContent = World.Z ? World.Z.n : '';
  },
  label(i, x, y, z, html, cls = '') { const d = this.tags[i]; if (!d) return; const q = R.project(x, y, z, this.o); if (!q.ok || q.x < -40 || q.x > R.cv.clientWidth + 40 || q.y < 0) { d.hidden = true; return; } if (d._h !== html) { d.innerHTML = html; d._h = html; } if (d._c !== cls) { d.className = 'tag ' + cls; d._c = cls; } d.hidden = false; d.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-100%)`; },
  hideTags(from = 0) { for (let i = from; i < this.tags.length; i++) if (!this.tags[i].hidden) this.tags[i].hidden = true; },

  rideBtn() { const b = $('#ride'); b.hidden = !Game.p || !Game.p.team.some(d => d.hp > 0); b.classList.toggle('on', !!Game.ride); b.textContent = Game.ride ? '내리기' : '탑승'; },
  bond(v) { $('#bondB').style.width = v + '%'; $('#bond').classList.toggle('full', v >= 100); },
  /** 줄어드는 고리가 안쪽 원과 겹칠 때 누르면 2(완벽), 가까우면 1, 놓치면 0 */
  ring(t, foe) {
    return new Promise(res => { const el = $('#ring'), T = Game.p.opt.easy ? .95 : .68, W = Game.p.opt.easy ? 1.6 : 1; let k = 0, on = true; el.className = foe ? 'def' : ''; el.hidden = false; $('#ringT').textContent = foe ? '막기!' : '치기!';
      const end = q => { if (!on) return; on = false; this.ringHit = this.ringT = null; el.hidden = true; if (q) this.pop(t, foe ? (q > 1 ? '완벽한 방어' : '막았다') : (q > 1 ? '완벽!' : '좋아!'), 'sub'); if (q > 1) Snd.play(foe ? 'buff' : 'tap'); res(q); };
      this.ringT = dt => { k += dt / T; const q = R.project(t.pos[0], t.pos[1] + .75 * t.sc, t.pos[2], this.o), s = lerp(2.9, .75, k); el.style.transform = `translate(${q.x}px,${q.y}px)`; $('#ring b').style.transform = `scale(${s})`; if (k > 1.02) end(0); };
      this.ringHit = () => { const s = Math.abs(lerp(2.9, .75, k) - 1); end(s < .2 * W ? 2 : s < .48 * W ? 1 : 0); }; this.ringT(0); });
  },
  /* ---- 전투 ---- */
  battleOpen(b) { $('#toasts').innerHTML = ''; this.b = b; this.bond(0); this.show('#hud', false); this.show('#battle', true); $('#cmd').innerHTML = ''; this.battleToggles(); this.battleOrder(b.order()); },
  battleClose() { this.ringHit = this.ringT = null; $('#ring').hidden = true; this.b = null; this.pick = null; this.show('#battle', false); this.show('#hud', true); for (const p of this.pops) p.d.remove(); this.pops.length = 0; this.hideTags(); },
  battleToggles() { const o = Game.p.opt; $('#bAuto').classList.toggle('on', !!o.auto); $('#bFast').classList.toggle('on', !!o.fast); },
  battleOrder(a) { $('#order').innerHTML = a.map((u, i) => `<span class="${u.foe ? 'foe' : ''} ${i ? '' : 'now'}"><img alt="${esc(u.n)}" src="${u.hero ? heroThumb(Game.p.hero) : thumb(u.sp)}"></span>`).join(''); },
  battleTags() {
    if (!this.b) return; this.b.units.forEach((u, i) => { if (u.hp <= 0 || u.gone || (this.b.foc && !this.b.foc.w && u !== this.b.foc.u && u !== this.b.foc.t)) { this.tags[i].hidden = true; return; } const st = [u.burn && '<i style="background:#e2572b">화상</i>', u.stun && '<i style="background:#6a5aa0">기절</i>', u.buf.atk && '<i style="background:#c98a2c">공↑</i>', u.buf.def && '<i style="background:#4b6fa0">방↑</i>', u.guard && '<i style="background:#3f7a6a">방어</i>'].filter(Boolean).join(''); this.label(i, u.pos[0], u.pos[1] + u.m.h * u.sc / (u.m.size > 0 && !u.hero ? u.m.size : 1) * 1 + .3 + (u.m.kind === 'flyer' ? .55 : 0), u.pos[2], `<em>${u.foe ? elemTag(u.e) : ''}${esc(u.n)} <small>${u.lv}</small></em>${bar(u.hp, u.st.hp, u.foe ? 'foe' : '')}<u>${st}</u>`, 'bt ' + (this.b.act === u ? 'act ' : '') + (this.pick && this.pick.list.includes(u) ? 'pick' : '')); });
    this.hideTags(this.b.units.length);
  },
  pop(u, t, c = '', dl = 0) { setTimeout(() => { if (!this.b) return; const d = document.createElement('div'); d.className = 'pop ' + c; d.textContent = t; $('#pops').append(d); this.pops.push({ d, u, t: 0, x: rand(-14, 14) }); }, dl * 1000); },
  updPops(dt) { for (let i = 0; i < this.pops.length; i++) { const p = this.pops[i]; p.t += dt; if (p.t > 1) { p.d.remove(); this.pops.splice(i--, 1); continue; } const q = R.project(p.u.home[0], p.u.pos[1] + 1.1 * p.u.sc, p.u.pos[2], this.o); p.d.style.transform = `translate(${q.x + p.x}px,${q.y - 50 * (1 - Math.pow(1 - p.t, 3))}px) translate(-50%,-50%)`; p.d.style.opacity = p.t > .7 ? (1 - p.t) / .3 : 1; } },
  battleCommand(u) {
    return new Promise(res => {
      const done = a => { this.pick = null; this.cmdDone = null; $('#cmd').innerHTML = ''; this.battleTags(); res(a); }; this.cmdDone = done; const b = this.b;
      const main = () => { this.pick = null; this.battleTags(); $('#cmd').innerHTML = `<header><b>${esc(u.n)}</b><span class="en" aria-label="기운 ${u.en}">기운 ${'●'.repeat(u.en)}${'○'.repeat(5 - u.en)}</span></header><div class="grid">${b.bond >= 100 ? '<button data-a="bc" data-v="union" class="un">합동 공격<small>아군 모두가 함께</small></button>' : ''}<button data-a="bc" data-v="atk" class="pri">공격</button>${u.sk.map(k => `<button data-a="bc" data-v="${k}" ${SKILLS[k].cost > u.en ? 'disabled' : ''}>${SKILLS[k].n}<small>기운 ${SKILLS[k].cost}</small></button>`).join('')}<button data-a="bc" data-v="guard">방어<small>기운 +1</small></button>${u.hero ? `<button data-a="bc" data-v="tame" ${b.lord ? 'disabled' : ''}>피리<small>길들이기</small></button><button data-a="bc" data-v="item">도구</button><button data-a="bc" data-v="flee" ${b.lord ? 'disabled' : ''}>도망</button>` : ''}</div>`; };
      const target = (list, txt, fn) => { if (list.length === 1) return fn(list[0]); this.pick = { list, fn }; $('#cmd').innerHTML = `<header><b>${txt}</b></header><div class="grid">${list.map((t, i) => `<button data-a="bt" data-v="${i}">${esc(t.n)}<small>체력 ${t.hp} / ${t.st.hp}</small></button>`).join('')}<button data-a="bback" class="gh">뒤로</button></div>`; this.battleTags(); };
      const bag = (f, txt, fn) => { const l = Object.keys(ITEMS).filter(k => f(ITEMS[k]) && Game.p.bag[k] > 0); $('#cmd').innerHTML = `<header><b>${l.length ? txt : '가진 것이 없습니다'}</b></header><div class="grid">${l.map(k => `<button data-a="bi" data-v="${k}">${ITEMS[k].n}<small>${Game.p.bag[k]}개</small></button>`).join('')}<button data-a="bback" class="gh">뒤로</button></div>`; this.bagFn = fn; };
      this.acts.bback = main; this.acts.bi = k => this.bagFn(k); this.acts.bt = i => this.pick && this.pick.fn(this.pick.list[+i]);
      this.acts.bc = k => {
        const s = SKILLS[k]; if (k === 'atk' || k === 'union' || (s && s.t === 'one')) target(b.E(), '누구를 공격할까요?', t => done({ k, tg: t })); else if (k === 'tame') bag(i => i.tame, '어떤 피리를 불까요?', it => target(b.E(), '누구에게 불까요?', t => done({ k, it, tg: t })));
        else if (k === 'item') bag(i => i.heal || i.rev, '무엇을 쓸까요?', it => { const l = ITEMS[it].rev ? b.units.filter(x => !x.foe && x.hp <= 0) : b.A(); l.length ? target(l, '누구에게 쓸까요?', t => done({ k, it, tg: t })) : this.toast('쓰러진 아군이 없습니다'); }); else done({ k });
      }; this.autoNow = () => done(b.ai(u)); main();
    });
  },
  /** 길들이기 박자 맞추기: 가운데 밝은 구간에서 누를수록 성공률이 오른다 */
  tameBar(w) {
    return new Promise(res => {
      const reduce = Game.p.opt.easy; $('#cmd').innerHTML = `<div class="tame"><b>밝은 곳에서 피리를 부세요</b><div class="tb"><i style="left:${50 - w * 50}%;width:${w * 100}%"></i><i class="in" style="left:${50 - w * 17}%;width:${w * 34}%"></i><s></s></div><button data-a="blow" class="pri">불기!</button></div>`;
      const m = $('#cmd s'); let t = 0, on = true; this.tameT = dt => { if (!on) return; t += dt * (reduce ? .75 : 1.25); m.style.left = 50 + Math.sin(t * PI) * 49 + '%'; if (t > 12) fin(); };
      const fin = () => { if (!on) return; on = false; this.tameT = null; const d = Math.abs(Math.sin(t * PI)) * .98, r = d < w * .34 ? 1.5 : d < w ? 1.15 : .7; this.toast(r > 1.4 ? '완벽한 박자!' : r > 1 ? '좋은 소리!' : '박자가 어긋났다'); $('#cmd').innerHTML = ''; res(r); }; this.acts.blow = fin;
    });
  },
  battleResult(l) {
    return new Promise(res => { const T = { win: '승리!', lose: '모두 쓰러졌다…', flee: '물러났다' }[l.res]; if (l.res === 'flee') return res(); const it = {}; l.items.forEach(i => it[i] = (it[i] || 0) + 1);
      $('#cmd').innerHTML = `<div class="result"><h2>${T}</h2>${l.res === 'win' ? `<p>경험치 <b>+${num(l.exp)}</b>　조개 <b>+${num(l.gold)}</b>${Object.keys(it).map(k => `　${ITEMS[k].n} ${it[k]}개`).join('')}</p>${l.lord ? `<p class="lord">달조각을 되찾았다! ${l.lord}이(가) 동료가 되었다.</p>` : ''}${l.ups.map(u => `<div class="up"><b>${esc(u.n)}</b> Lv ${u.l} → <b>${u.to}</b><small>공격 +${u.a.atk - u.b.atk}　방어 +${u.a.def - u.b.def}　순발 +${u.a.spd - u.b.spd}　체력 +${u.a.hp - u.b.hp}</small></div>`).join('')}` : `<p>마을 병원으로 옮겨집니다.${l.lost ? ` 조개 ${num(l.lost)}개를 잃었습니다.` : ''}</p>`}<button data-a="bok" class="pri">계속</button></div>`;
      const go = () => { clearTimeout(tm); $('#cmd').innerHTML = ''; res(); }; this.acts.bok = go; const tm = setTimeout(go, Game.p.opt.auto ? 2600 : 60000); });
  },

  /* ---- 메뉴 ---- */
  tab: 'team',
  menu(t = this.tab, keep) { this.tab = t; const T = { team: '공룡', hero: '나', bag: '가방', dex: '도감', quest: '임무', set: '설정' }; this.sheet(T[t], this['v_' + t](), { keep, tabs: Object.keys(T).map(k => `<button data-a="tab" data-v="${k}" class="${k === t ? 'on' : ''}">${T[k]}</button>`).join('') }); },
  growth(d) { const N = ['공격', '방어', '순발', '체력']; return `<div class="gr">${d.g.map((v, i) => `<div><span>${N[i]}</span>${bar(i === 3 ? v - 8 : v, i === 3 ? 4 : 3, 'g' + i)}<b>${v.toFixed(2)}</b></div>`).join('')}</div>`; },
  card(d, act, extra = '') { const s = dinoStat(d); return `<button class="card" data-a="${act}" data-v="${d.u}"><img src="${thumb(d.sp)}" alt=""><span><b>${esc(dinoName(d))}</b> ${elemTag(SP[d.sp].e)}<i class="rk r${gradeOf(d)}">${gradeOf(d)}</i><small>Lv ${d.lv}　체력 ${d.hp} / ${s.hp}</small>${bar(d.hp, s.hp)}</span>${extra}</button>`; },
  v_team() { const p = Game.p; return `<p class="hint">위의 세 마리가 전투에 나섭니다. (${p.team.length}/5)</p>${p.team.map((d, i) => this.card(d, 'dino', i < 3 ? '<em class="in">출전</em>' : '')).join('') || '<p class="empty">아직 함께하는 공룡이 없습니다. 촌장을 만나 보세요.</p>'}`; },
  dino(id, ranch) {
    const p = Game.p, d = [...p.team, ...p.ranch].find(x => x.u === id); if (!d) return this.menu('team'); const s = dinoStat(d), S = SP[d.sp], i = p.team.indexOf(d); this.cur = d; const t = d.g[0] + d.g[1] + d.g[2];
    this.sheet(dinoName(d), `<div class="big" style="--c:${ELEM[S.e].c}"><img src="${thumb(d.sp)}" alt=""></div><p class="mid"><b>${S.n}</b> ${elemTag(S.e)} Lv ${d.lv} <i class="rk r${gradeOf(d)}">${gradeOf(d)}</i></p><p class="hint">${S.d}</p><div class="st"><div><small>체력</small><b>${s.hp}</b></div><div><small>공격</small><b>${s.atk}</b></div><div><small>방어</small><b>${s.def}</b></div><div><small>순발</small><b>${s.spd}</b></div></div><h3>레벨당 성장률 <small>공·방·순 합 ${t.toFixed(2)}</small></h3>${this.growth(d)}<h3>기술</h3>${S.sk.map((k, j) => `<div class="row ${d.lv >= [1, 8, 18][j] ? '' : 'dim'}"><span><b>${SKILLS[k].n}</b><small>${SKILLS[k].d}</small></span><small>${d.lv >= [1, 8, 18][j] ? '기운 ' + SKILLS[k].cost : 'Lv ' + [1, 8, 18][j]}</small></div>`).join('')}<h3>경험치 <small>${num(d.exp)} / ${num(needExp(d.lv))}</small></h3>${bar(d.exp, needExp(d.lv), 'x')}<label class="nick">애칭<input id="nick" maxlength="8" value="${esc(d.nick)}" placeholder="${S.n}" autocomplete="off"></label><div class="btns"><button data-a="nick">애칭 저장</button>${i > 0 ? '<button data-a="front" class="pri">맨 앞으로</button>' : ''}<button data-a="${ranch || i < 0 ? 'ranchBack' : 'tab'}" data-v="team" class="gh">뒤로</button></div>`);
  },
  v_hero() {
    const p = Game.p, h = HERO[p.hero], s = heroStat(p), E = { w: '무기', a: '옷', c: '발찌' }; return `<div class="big" style="--c:${h.look.cloth}"><img src="${heroThumb(p.hero)}" alt=""></div><p class="mid"><b>${esc(p.name)}</b> ${h.job} Lv ${p.lv}</p><p class="hint">${h.perk}</p><div class="st"><div><small>체력</small><b>${s.hp}</b></div><div><small>공격</small><b>${s.atk}</b></div><div><small>방어</small><b>${s.def}</b></div><div><small>순발</small><b>${s.spd}</b></div></div>
    <h3>능력 점수 <small>${p.free}점 남음</small></h3><div class="btns four">${[['hp', '체력 +5'], ['atk', '공격 +1'], ['def', '방어 +1'], ['spd', '순발 +1']].map(([k, n]) => `<button data-a="pt" data-v="${k}" ${p.free ? '' : 'disabled'}>${n}</button>`).join('')}</div><h3>장비</h3>${Object.keys(E).map(k => `<div class="row"><span><small>${E[k]}</small><b>${p.eq[k] ? gearName(p.eq[k], h) : '없음'}</b></span><small>${p.eq[k] ? `${GSTAT[k]} +${GEAR[p.eq[k]].v}` : ''}</small></div>`).join('')}
    <h3>경험치 <small>${num(p.exp)} / ${num(needExp(p.lv))}</small></h3>${bar(p.exp, needExp(p.lv), 'x')}<h3>기술</h3>${h.sk.map((k, i) => `<div class="row ${p.lv >= [1, 10][i] ? '' : 'dim'}"><span><b>${SKILLS[k].n}</b><small>${SKILLS[k].d}</small></span><small>${p.lv >= [1, 10][i] ? '기운 ' + SKILLS[k].cost : 'Lv ' + [1, 10][i]}</small></div>`).join('')}`;
  },
  v_bag() {
    const p = Game.p, h = HERO[p.hero], b = Object.keys(ITEMS).filter(k => p.bag[k] > 0); return `<h3>도구</h3>${b.map(k => `<div class="row"><span><b>${ITEMS[k].n}</b> × ${p.bag[k]}<small>${ITEMS[k].d}</small></span>${ITEMS[k].heal || ITEMS[k].rev || ITEMS[k].warp ? `<button data-a="use" data-v="${k}">쓰기</button>` : ''}</div>`).join('') || '<p class="empty">비어 있습니다.</p>'}<h3>장비</h3>${p.gear.map((g, i) => `<div class="row"><span><b>${gearName(g, h)}</b><small>${GSTAT[GEAR[g].t]} +${GEAR[g].v}　Lv ${GEAR[g].lv}부터</small></span><button data-a="equip" data-v="${i}" ${p.lv < GEAR[g].lv ? 'disabled' : ''}>착용</button></div>`).join('') || '<p class="empty">여분의 장비가 없습니다.</p>'}`;
  },
  v_dex() { const x = Game.p.dex, c = Object.values(x).filter(v => v === 2).length; return `<p class="hint">길들인 공룡 ${c} / ${SP.length}종</p>${['field', 'mount', 'snow'].map(z => `<h3>${ZONES[z].n}</h3><div class="dex">${SP.filter(s => s.z === z).map(s => `<button data-a="dexv" data-v="${s.id}" class="${x[s.id] === 2 ? 'got' : x[s.id] ? 'seen' : ''}"><img src="${thumb(s.id)}" alt=""><b>${x[s.id] ? s.n : '???'}</b></button>`).join('')}</div>`).join('')}`; },
  dexv(i) { const s = SP[i], st = Game.p.dex[i]; if (!st) return this.toast('아직 만나지 못한 공룡입니다'); const N = ['공격', '방어', '순발', '체력']; this.sheet(s.n, `<div class="big" style="--c:${ELEM[s.e].c}"><img src="${thumb(s.id)}" alt=""></div><p class="mid">${elemTag(s.e)} ${ZONES[s.z].n}　${s.w <= 1.5 ? '아주 드묾' : s.w <= 4 ? '드묾' : s.w <= 7 ? '보통' : '흔함'}</p><p class="hint">${s.d}</p><h3>평균 성장률 <small>공·방·순 합 ${(s.g[0] + s.g[1] + s.g[2]).toFixed(1)}</small></h3>${this.growth(s)}<h3>기술</h3>${s.sk.map(k => `<div class="row"><span><b>${SKILLS[k].n}</b><small>${SKILLS[k].d}</small></span></div>`).join('')}<div class="btns"><button data-a="tab" data-v="dex" class="gh">뒤로</button></div>`); void N; },
  v_quest() { const p = Game.p; return QUESTS.map((q, i) => `<div class="row ${i > p.quest ? 'dim' : ''} ${i < p.quest ? 'ok' : ''}"><span><b>${i > p.quest ? '???' : q.t}</b><small>${i > p.quest ? '앞선 임무를 마치면 열립니다' : q.d}</small></span><small>${i < p.quest ? '완료' : i === p.quest ? `${Math.min(q.n, Game.qProg())}/${q.n}` : ''}</small></div>`).join('') + `<h3>기운의 상성</h3><p class="hint">잎 → 돌 → 불 → 눈 → 잎. 앞의 기운이 뒤의 기운에게 1.3배 피해를 줍니다.</p>`; },
  v_set() { const o = Game.p.opt, T = (k, n, d) => `<div class="row"><span><b>${n}</b><small>${d}</small></span><button data-a="opt" data-v="${k}" class="${o[k] ? 'pri' : ''}">${o[k] ? '켜짐' : '꺼짐'}</button></div>`; return T('sound', '소리', '효과음') + T('music', '음악', '배경 음악') + T('easy', '느린 박자', '길들이기 막대가 천천히 움직입니다') + T('notime', '박자 없이 싸우기', '공격과 방어에서 고리를 누르지 않습니다') + T('low', '가벼운 그래픽', '화면이 끊길 때 켜 주세요') + `<h3>저장</h3><p class="hint">이 기기에 자동 저장됩니다. 기기를 바꾸거나 지우기 전에는 저장 코드를 복사해 두세요.</p><textarea id="code" rows="3" aria-label="저장 코드" placeholder="저장 코드를 붙여넣고 불러오기를 누르세요"></textarea><div class="btns"><button data-a="exp">코드 만들기</button><button data-a="imp">불러오기</button><button data-a="reset" class="gh">처음부터</button></div>`; },

  /* ---- 마을 시설 ---- */
  shop(s) { this.S = s; this['s_' + s.id](); },
  s_weapon(k) { const p = Game.p, h = HERO[p.hero]; this.sheet('무기 상점', `<p class="say"><b>${this.S.who}</b> ${this.S.say}</p>${Object.keys(GEAR).map(g => { const G = GEAR[g], c = p.eq[G.t], df = G.v - (c ? GEAR[c].v : 0); return `<div class="row ${p.lv < G.lv ? 'dim' : ''}"><span><b>${gearName(g, h)}</b><small>${GSTAT[G.t]} +${G.v}　Lv ${G.lv}　<i class="${df > 0 ? 'pl' : ''}">${p.eq[G.t] === g ? '착용 중' : (df > 0 ? '+' : '') + df}</i></small></span><button data-a="buyg" data-v="${g}" ${p.gold < G.p || p.lv < G.lv ? 'disabled' : ''}>${num(G.p)}</button></div>`; }).join('')}${p.gear.length ? '<h3>팔기</h3>' + p.gear.map((g, i) => `<div class="row"><span><b>${gearName(g, h)}</b></span><button data-a="sellg" data-v="${i}">+${num(GEAR[g].p * .4)}</button></div>`).join('') : ''}`, { keep: k }); },
  s_general(k) { const p = Game.p; this.sheet('잡화 상점', `<p class="say"><b>${this.S.who}</b> ${this.S.say}</p>${Object.keys(ITEMS).map(i => `<div class="row"><span><b>${ITEMS[i].n}</b> <small>가진 것 ${p.bag[i] || 0}　${ITEMS[i].d}</small></span><span class="two"><button data-a="buyi" data-v="${i}" ${p.gold < ITEMS[i].p ? 'disabled' : ''}>${num(ITEMS[i].p)}</button><button data-a="buy5" data-v="${i}" ${p.gold < ITEMS[i].p * 5 ? 'disabled' : ''}>5개</button></span></div>`).join('')}`, { keep: k }); },
  s_bank() { const p = Game.p; this.sheet('은행', `<p class="say"><b>${this.S.who}</b> ${this.S.say}</p><div class="st two2"><div><small>지갑</small><b>${num(p.gold)}</b></div><div><small>맡긴 조개</small><b>${num(p.bank)}</b></div></div><h3>맡기기</h3><div class="btns four">${[100, 1000, 10000].map(n => `<button data-a="dep" data-v="${n}" ${p.gold < n ? 'disabled' : ''}>${num(n)}</button>`).join('')}<button data-a="dep" data-v="all" ${p.gold ? '' : 'disabled'}>전부</button></div><h3>찾기</h3><div class="btns four">${[100, 1000, 10000].map(n => `<button data-a="wdr" data-v="${n}" ${p.bank < n ? 'disabled' : ''}>${num(n)}</button>`).join('')}<button data-a="wdr" data-v="all" ${p.bank ? '' : 'disabled'}>전부</button></div><p class="hint">전투에서 지면 지갑의 조개 10%를 잃지만 맡긴 조개는 안전합니다.</p>`); },
  s_hospital() { const p = Game.p, f = p.lv < 5 ? 0 : p.lv * 4, s = heroStat(p), hurt = p.hp < s.hp || p.team.some(d => d.hp < dinoStat(d).hp); this.sheet('병원', `<p class="say"><b>${this.S.who}</b> ${hurt ? this.S.say : '모두 아주 건강하네요!'}</p><div class="row"><span><b>${esc(p.name)}</b><small>${p.hp} / ${s.hp}</small>${bar(p.hp, s.hp)}</span></div>${p.team.map(d => `<div class="row"><span><b>${esc(dinoName(d))}</b><small>${d.hp} / ${dinoStat(d).hp}</small>${bar(d.hp, dinoStat(d).hp)}</span></div>`).join('')}<div class="btns"><button data-a="healall" data-v="${f}" class="pri" ${hurt && p.gold >= f ? '' : 'disabled'}>모두 치료 ${f ? num(f) + ' 조개' : '무료 (Lv 5까지)'}</button></div>`); },
  s_ranch(k) { const p = Game.p, sm = (d, a, t) => `<div class="rr">${this.card(d, 'rdino')}<button data-a="${a}" data-v="${d.u}">${t}</button></div>`; this.sheet('공룡 우리', `<p class="say"><b>${this.S.who}</b> ${this.S.say}</p><h3>함께 다니는 공룡 <small>${p.team.length}/5</small></h3>${p.team.map(d => sm(d, 'stay', '맡기기')).join('')}<h3>우리에 있는 공룡 <small>${p.ranch.length}/60</small></h3>${p.ranch.map(d => sm(d, 'take', '데려가기')).join('') || '<p class="empty">비어 있습니다.</p>'}${p.ranch.length ? '<p class="hint">공룡을 눌러 성장률을 비교해 보세요.</p>' : ''}`, { keep: k }); },
  talk(n, t, fn) { $('#talkN').textContent = n; $('#talkT').textContent = t; this.talkFn = fn; this.show('#talk', true); },

  acts: {
    tab: v => UI.menu(v), menu: () => UI.menu(), closeSheet: () => UI.close(), dino: v => UI.dino(v), rdino: v => UI.dino(v, true), ranchBack: () => UI.s_ranch(), dexv: v => UI.dexv(+v),
    act: () => Game.interact(), ride: () => Game.toggleRide(), quest: () => Game.goQuest(), talkOk: () => { UI.show('#talk', false); const f = UI.talkFn; UI.talkFn = null; f && f(); },
    askY: () => { UI.show('#ask', false); const f = UI.askFn; UI.askFn = null; f && f(); }, askN: () => { UI.show('#ask', false); UI.askFn = null; },
    nick: () => { UI.cur.nick = $('#nick').value.trim().slice(0, 8); UI.toast('저장했습니다'); UI.dino(UI.cur.u, !Game.p.team.includes(UI.cur)); },
    front: () => { const t = Game.p.team, i = t.indexOf(UI.cur); if (i > 0) t.unshift(...t.splice(i, 1)); Game.pet = null; UI.menu('team'); },
    pt: k => { const p = Game.p; if (p.free > 0) { p.free--; p.pts[k]++; if (k === 'hp') p.hp += 5; UI.menu('hero', true); } },
    equip: i => { const p = Game.p, g = p.gear[+i]; if (!g || p.lv < GEAR[g].lv) return; const t = GEAR[g].t; p.gear.splice(+i, 1); if (p.eq[t]) p.gear.push(p.eq[t]); p.eq[t] = g; UI.menu('bag', true); },
    use: k => { const p = Game.p, it = ITEMS[k]; if (!(p.bag[k] > 0)) return; if (it.warp) { if (World.id === 'village') return UI.toast('이미 마을입니다'); p.bag[k]--; UI.close(); return Game.go('village', [0, 24, PI]); } const L = [{ n: p.name, g: () => p.hp, m: heroStat(p).hp, s: v => p.hp = v }, ...p.team.map(d => ({ n: dinoName(d), g: () => d.hp, m: dinoStat(d).hp, s: v => d.hp = v }))].filter(o => it.rev ? o.g() <= 0 : o.g() > 0 && o.g() < o.m).sort((a, b) => a.g() / a.m - b.g() / b.m)[0]; if (!L) return UI.toast('쓸 대상이 없습니다'); p.bag[k]--; L.s(it.rev ? Math.round(L.m * it.rev) : Math.min(L.m, L.g() + it.heal)); Snd.play('heal'); UI.toast(`${L.n}에게 썼습니다`); UI.menu('bag', true); },
    opt: k => { const o = Game.p.opt; o[k] = !o[k]; Game.applyOpt(); UI.menu('set', true); },
    exp: () => { const c = Game.export(), t = $('#code'); t.value = c; t.select(); try { navigator.clipboard.writeText(c).then(() => UI.toast('복사했습니다'), () => UI.toast('코드를 직접 복사해 주세요')); } catch (e) { UI.toast('코드를 직접 복사해 주세요'); } },
    imp: () => { const s = Game.import($('#code').value); if (!s) return UI.toast('올바른 저장 코드가 아닙니다'); UI.ask('지금 기록을 덮어쓰고 불러올까요?', '불러오기', '취소', () => { Game.p = s; Game.pet = Game.hero = null; UI.close(); Game.applyOpt(); Game.go(s.zone, s.pos); }); },
    reset: () => UI.ask('모든 기록을 지우고 처음부터 시작할까요?', '지우고 시작', '취소', () => { Game.wipe(); location.reload(); }),
    buyg: g => { const p = Game.p, G = GEAR[g]; if (p.gold < G.p || p.lv < G.lv) return; p.gold -= G.p; const c = p.eq[G.t]; if (!c || GEAR[c].v < G.v) { if (c) p.gear.push(c); p.eq[G.t] = g; UI.toast('사서 바로 착용했습니다'); } else p.gear.push(g); Snd.play('coin'); UI.s_weapon(true); },
    sellg: i => { const p = Game.p, g = p.gear.splice(+i, 1)[0]; if (g) p.gold += Math.round(GEAR[g].p * .4); Snd.play('coin'); UI.s_weapon(true); },
    buyi: k => UI.buy(k, 1), buy5: k => UI.buy(k, 5),
    dep: v => { const p = Game.p, n = v === 'all' ? p.gold : Math.min(+v, p.gold); p.gold -= n; p.bank += n; Snd.play('coin'); UI.s_bank(); }, wdr: v => { const p = Game.p, n = v === 'all' ? p.bank : Math.min(+v, p.bank); p.bank -= n; p.gold += n; Snd.play('coin'); UI.s_bank(); },
    healall: v => { const p = Game.p; if (p.gold < +v) return; p.gold -= +v; Game.healAll(); Snd.play('heal'); UI.s_hospital(); },
    stay: u => { const p = Game.p, i = p.team.findIndex(d => d.u === u); if (p.team.length < 2) return UI.toast('한 마리는 곁에 있어야 합니다'); if (p.ranch.length >= 60) return UI.toast('우리가 가득 찼습니다'); p.ranch.push(...p.team.splice(i, 1)); Game.pet = null; UI.s_ranch(true); }, take: u => { const p = Game.p, i = p.ranch.findIndex(d => d.u === u); if (p.team.length >= 5) return UI.toast('다섯 마리까지만 함께할 수 있습니다'); p.team.push(...p.ranch.splice(i, 1)); Game.pet = null; UI.s_ranch(true); },
    auto: () => { const o = Game.p.opt; o.auto = !o.auto; UI.battleToggles(); if (o.auto && UI.ringHit) UI.ringHit(); if (o.auto && UI.cmdDone) UI.autoNow(); }, fast: () => { const o = Game.p.opt; o.fast = !o.fast; Battle.fast = o.fast; UI.battleToggles(); },
    newGame: () => Game.intro(), cont: () => Game.resume(), skip: () => Game.select(), pickHero: v => Game.pickHero(+v), begin: () => Game.begin()
  },
  buy(k, n) { const p = Game.p, c = ITEMS[k].p * n; if (p.gold < c) return; p.gold -= c; p.bag[k] = (p.bag[k] || 0) + n; Snd.play('coin'); this.s_general(true); }
};
