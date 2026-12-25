'use strict';
/* 우두머리 전투. 숫자는 data.js 의 LORDS 에 있다
   큰 공격은 한 차례 앞서 예고한다(charge). 그 사이에 정해진 만큼 피해를 주거나 기절시키면 끊기고, 끊긴 우두머리는 한 차례 쉬며 방어가 약해진다.
   저마다 다른 버릇: 0 무리를 다시 부른다, 1 차례마다 달아오른다(heat), 2 얼음 갑옷을 두른다(shell) */
const Boss = {
  of: b => b.units.find(u => u.lord && u.hp > 0 && !u.gone),
  ready(u, i) { u.bi = i; u.turns = 0; u.next = 2; u.heat = 0; u.atk0 = u.st.atk; u.shell = LORDS[i].shell || 0; },
  /** 큰 공격이 노리는 이인지 */
  aimed(b, u) { const B = this.of(b), c = B && B.charge; return !!c && !u.foe && (!c.t || c.t === u); },
  setHeat(u, n) { u.heat = clamp(n, 0, LORDS[1].hot); u.st.atk = Math.round(u.atk0 * (1 + u.heat * LORDS[1].heat)); },
  /** 우두머리의 차례에 할 일을 정한다 */
  turn(b, u) {
    const L = LORDS[u.bi]; u.turns++; if (u.charge) return { k: 'big' }; if (L.heat) this.setHeat(u, u.heat + 1);
    if (!u.half && u.hp <= u.st.hp * .5) { u.half = 1; if (u.bi === 0) return { k: 'call' }; if (L.heat) this.setHeat(u, u.heat + 2); if (L.shell) { u.shell = L.shell; UI.pop(u, '얼음 갑옷', 'sub'); } return { k: 'charge' }; }
    return u.turns >= u.next ? { k: 'charge' } : b.ai(u);
  },
  async exec(b, u, a) {
    const L = LORDS[u.bi], P = b.A(); if (a.k === 'charge') {
      u.charge = { need: Math.round(u.st.hp * L.snap), got: 0, t: L.big.t === 'one' ? pick(P) : null }; UI.sel = u; UI.banner(L.cry, '#a8281e'); Snd.play('growl', 1.4); UI.buzz(60); b.shake = .4; FX.rise(u.pos, '#ff6a4a', 30);
      await b.tween(.9, q => { u.m.roar = Math.sin(q * PI); }); u.m.roar = 0; if (u.charge && u.charge.t) UI.pop(u.charge.t, '노리고 있다!', 'bad'); UI.battleTags(); await b.wait(.5); return;
    }
    if (a.k === 'call') {
      UI.banner('무리를 부르는 울음', '#8a3b2a'); Snd.play('growl', 1.4); await b.tween(.8, q => { u.m.roar = Math.sin(q * PI); }); u.m.roar = 0; let n = 0;
      for (const x of b.units) if (x.foe && !x.lord && x.hp <= 0 && !b.tamed.includes(x)) { n++; x.hp = Math.round(x.st.hp * .6); x.gone = false; x.burn = x.stun = 0; x.m.dead = 0; x.m.o.a = 1; x.ct = b.gap(x); FX.rise(x.pos, '#bfe07a', 24); UI.pop(x, '돌아왔다', 'heal'); }
      if (!n) for (const x of b.E()) { x.buf.atk = { v: 1.3, t: 3 }; UI.pop(x, '공격 상승', 'heal'); } UI.battleTags(); await b.wait(.6); return;
    }
    /* 큰 공격 */
    const c = u.charge, B = L.big; u.charge = null; u.next = u.turns + L.every; let T = B.t === 'one' ? [c && c.t && c.t.hp > 0 ? c.t : pick(P)] : P; UI.banner(B.n, '#c8281e'); Snd.play('cast'); b.foc = { u, t: T[T.length >> 1], w: 1 }; FX.rise(u.pos, ELEM[u.e].c, 40); const g = await b.timing(u, T[T.length >> 1]);
    b.shake = 1; R.flash = .45; Snd.play('stomp', 1.5); UI.buzz(80); const w = b.tween(.4, q => { u.m.atk = .3 + q * .7; }); await b.wait(.15); T = T.filter(t => t.hp > 0);
    for (const t of T) { b.effect(B.el || u.e, t.pos, 1.5, .8, rand(TAU), 0, true); b.effect('ring', [t.pos[0], .08, t.pos[2]], 2.6, .5); t.gd = g * (t.guard ? .5 : 1); await b.strike(u, t, B.pw, { far: 1, pw: 1, sure: 1, el: B.el, burn: B.burn, stun: t.guard ? 0 : B.stun, slow: B.slow }); t.gd = 0; } await w; u.m.atk = 0; await b.wait(.45); b.foc = null;
  },
  /** 얼음 갑옷이 피해를 덜어 준다. 불 기운에는 두 배로 깎인다 */
  soak(b, u, v, el) { if (!u.shell) return v; u.shell = Math.max(0, u.shell - (el === 'fire' ? 2 : 1)); if (!u.shell) { UI.pop(u, '얼음 갑옷이 깨졌다', 'sub', .4); Snd.play('ice'); FX.burst([u.pos[0], u.pos[1] + 1, u.pos[2]], '#dff6ff', 40, 5, .2); } return Math.max(1, Math.round(v * LORDS[u.bi].soak)); },
  /** 예고 중에 받은 피해를 모은다. 유리한 기운은 더 크게 친다 */
  press(b, u, v, e) { const c = u.charge; if (!c || u.hp <= 0) return; c.got += v * (e > 1 ? 1.4 : 1); if (c.got >= c.need) this.snap(b, u); },
  snap(b, u) { if (!u.charge) return; u.charge = null; u.next = u.turns + LORDS[u.bi].every; u.stun = 1; u.buf.def = { v: .7, t: 2 }; if (u.heat) this.setHeat(u, 0); UI.banner('큰 공격을 끊었다!', '#2f8f5a'); Snd.play('crit'); UI.buzz(50); b.gain(20); b.slow = .35; FX.burst([u.pos[0], u.pos[1] + 1, u.pos[2]], '#ffe08a', 46, 5.5, .22); UI.battleTags(); },
  /** 자동 전투의 대응: 끊을 수 있으면 몰아치고, 못 끊을 것 같으면 막는다 */
  counter(b, u) {
    const B = this.of(b), c = B && B.charge; if (!c) return null; const last = B.ct <= b.gap(u); if (last && this.aimed(b, u) && c.got < c.need * .6) return { k: 'guard' };
    let k = 'atk', m = 1; for (const s of u.sk) { const S = SKILLS[s]; if (S.pw && S.t === 'one' && S.cost <= u.en && S.pw * (S.hits || 1) > m) { k = s; m = S.pw * (S.hits || 1); } } return { k, tg: B };
  },
  /** 명령을 고를 때 보여 줄 안내 */
  tip(b, u) { const B = this.of(b); if (!B) return ''; const c = B.charge; if (c) return `<p class="tip warn"><b>${LORDS[B.bi].big.n}</b> 준비 중! ${c.t ? (c.t === u ? '이쪽을' : esc(c.t.n) + ' 쪽을') + ' 노립니다. ' : '모두를 노립니다. '}몰아쳐서 끊거나 방어하세요.${bar(c.got, c.need, 'x')}</p>`; if (B.shell) return `<p class="tip">얼음 갑옷이 피해를 줄입니다. ${B.shell}번 더 맞히면 깨집니다. 불 기운은 두 배로 깎습니다.</p>`; if (B.heat > 2) return '<p class="tip">점점 달아오르고 있습니다. 큰 공격을 끊으면 식습니다.</p>'; return ''; },
  tags: u => (u.charge ? `<i style="background:#c8281e">끊기 ${Math.min(99, Math.floor(u.charge.got / u.charge.need * 100))}%</i>` : '') + (u.heat ? `<i style="background:#e2572b">열 ${u.heat}</i>` : '') + (u.shell ? `<i style="background:#3b8fc8">갑옷 ${u.shell}</i>` : ''),
  /** 화면 위의 큰 체력 막대. 덩치가 커서 머리 위 표시가 화면 밖으로 나가기 때문이다 */
  panel(b) {
    const el = $('#boss'), u = b.lord && this.of(b); if (!u) { el.hidden = true; return; } const st = this.tags(u) + (u.burn ? '<i style="background:#e2572b">화상</i>' : '') + (u.stun ? '<i style="background:#6a5aa0">지침</i>' : '') + (u.buf.def && u.buf.def.v < 1 ? '<i style="background:#7a5560">방↓</i>' : '') + (u.buf.atk ? '<i style="background:#c98a2c">공↑</i>' : '');
    const h = `<b>${esc(u.n)}</b><small>Lv ${u.lv}</small>${elemTag(u.e)}<u>${st}</u>${bar(u.hp, u.st.hp, 'foe')}`; if (el._h !== h) { el.innerHTML = h; el._h = h; } el.hidden = false; el.classList.toggle('hot', !!u.charge);
  },
  /** 노려지는 자리에 붉은 빛을 피운다 */
  glow(b, dt) { const B = this.of(b), c = B && B.charge; if (!c) return; for (const u of b.units) if ((u === B || (!u.foe && u.hp > 0 && (!c.t || c.t === u))) && Math.random() < dt * 26) { const a = rand(TAU), r = u.sc * rand(.6, .95); FX.emit(u.pos[0] + Math.cos(a) * r, u.pos[1] + .08, u.pos[2] + Math.sin(a) * r, 0, rand(.7, 1.6), 0, Boss.red, rand(.1, .18), rand(.4, .7)); } },
  red: [1, .3, .18]
};
