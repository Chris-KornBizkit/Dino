// 자동 검사. 사용: node tests/run.mjs [save] [play] [stuck] [app] [ui] [sound] [town] [room] [story] [nest] [boss] [guide] [balance]
//   save    v0.2에서 만든 레벨 10 기록이 그대로 이어지는지
//   play    새 게임 → 촌장 → 전투 → 길들이기, 무기 10종
//   stuck   필드 공룡이 갇히지 않는지, 출입구까지 길이 있는지
//   app     휴대폰 앱의 뒤로 가기와 고화질 설정이 안전하게 켜지고 꺼지는지
//   ui      한 번 눌러 공격, 상대 바꾸기, 약으로 회복, 좋은 장비, 지도 이동
//   sound   지역·전투·우두머리마다 다른 곡이 실제로 재생되는지
//   town    우르하라에서 모든 사람과 출입구까지 실제로 걸어가는지, 건물에 끼지 않는지
//   room    건물 16곳에 걸어 들어가 말을 걸고 나오는지, 안에서 저장해도 마을에서 이어지는지
//   story   주민의 부탁 전부를 받고 해내고 보상받기, 저장, 길 안내, 결말
//   nest    알 품기와 깨우기, 짝짓기, 각성, 놓아주기와 그 저장
//   boss    큰 공격 예고와 끊기, 방어, 우두머리마다 다른 버릇, 난이도, 달그림자
//   guide   처음 안내가 알맞은 때 한 번씩 뜨고 저장되는지, 속도 표시
//   balance 무기별 승률 (오래 걸림)
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { serve } from '../scripts/serve.mjs';

const want = process.argv.slice(2).length ? process.argv.slice(2) : ['save', 'play', 'stuck', 'app', 'ui', 'sound', 'town', 'room', 'story', 'nest', 'boss', 'guide', 'skin'];
const srv = await serve(0), URL0 = `http://127.0.0.1:${srv.address().port}/`;
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0; const ok = (c, m, x = '') => { if (!c) bad++; console.log(c ? '  ✓' : '  ✗', m, x); };

/** 화면을 자동으로 돌리지 않는(__manual) 상태로 게임을 연다 */
async function open(save, init, guide) {
  const cx = await br.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true }), p = await cx.newPage(), err = [];
  p.on('pageerror', e => err.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('ERR_')) err.push(m.text()); });
  await p.route('**/fonts.googleapis.com/**', r => r.abort());
  if (!guide) await p.addInitScript(() => { window.__noguide = 1; }); await p.addInitScript(s => { window.__manual = 1; if (s && !localStorage.getItem('moonfeather.save.v1')) localStorage.setItem('moonfeather.save.v1', s); }, save || ''); if (init) await p.addInitScript(init);
  await p.goto(URL0); await p.waitForFunction(() => !document.querySelector('#title').hidden, null, { timeout: 60000 });
  /* 그리기를 건너뛰고 게임 시간만 흘려보낸다 */
  const step = (n = 1, dt = .04) => p.evaluate(async ([n, dt]) => { const o = R.render; R.render = function (c) { this.resize(); this.camera(c, this.W, this.H); }; try { for (let i = 0; i < n; i++) { R.time += dt; R.n = 0; Game.update(dt); for (let k = 0; k < 8; k++) await 0; if (i % 10 === 0) await new Promise(q => setTimeout(q)); } } finally { R.render = o; } }, [n, dt]);
  const until = async (f, m = 200) => { for (let i = 0; i < m; i++) { if (await p.evaluate(f)) return true; await step(3); } return false; };
  return { p, err, step, until, close: () => cx.close() };
}

const T = {
  async app() {
    const fake = () => { window.__x = 0; window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { addListener: (n, f) => { if (n === 'backButton') window.__back = f; }, getInfo: async () => ({ version: '9.9.9', build: '7' }), exitApp: () => { window.__x++; } } } }; };
    const fx = JSON.parse(readFileSync(new URL('./fixtures/save-v0.2-lv10.json', import.meta.url))), g = await open(JSON.stringify(fx.save), fake), key = () => g.p.evaluate(() => localStorage.getItem('moonfeather.hq'));
    ok(await g.p.evaluate(() => !HQ.on && !HQ.inst), '고화질은 처음에 꺼져 있음'); await g.p.click('#cont'); await g.step(10); await g.p.waitForFunction(() => !Game.busy && Game.st === 'play');
    const r = await g.p.evaluate(() => { const o = [], h = q => $(q).hidden; UI.menu('set'); o.push($('#sheetB').textContent.includes('9.9.9 (7)')); __back(); o.push(!UI.sheetOn && h('#ask')); __back(); o.push(!h('#ask')); __back(); o.push(h('#ask') && __x === 0); __back(); UI.acts.askY(); o.push(__x === 1); Battle.on = true; __back(); o.push(h('#ask')); Battle.on = false; return o; });
    ['설정에 버전 표시', '뒤로 가기로 메뉴 닫기', '닫을 것이 없으면 끝낼지 묻기', '다시 누르면 계속하기', '끝내기를 누르면 앱 종료', '전투 중에는 나가지 않음'].forEach((m, i) => ok(r[i], m));
    const again = async () => { await g.p.reload(); await g.p.waitForFunction(() => window.UI !== 0 && !document.querySelector('#title').hidden, null, { timeout: 60000 }); };
    await g.p.evaluate(() => { UI.menu('set'); UI.acts.hq(); }); ok(await g.p.evaluate(() => !$('#ask').hidden), '고화질을 켜면 다시 열지 묻기'); await Promise.all([g.p.waitForNavigation(), g.p.evaluate(() => { setTimeout(() => UI.acts.askY()); })]); await g.p.waitForFunction(() => !document.querySelector('#title').hidden, null, { timeout: 60000 });
    ok(await g.p.evaluate(() => HQ.on) && await key() === '1', '다시 열면 켜져 있음'); ok(await g.p.evaluate(() => Game.saved.lv) === 10, '다시 열어도 기록 유지');
    await g.p.evaluate(() => { HQ.PXL = 1e6; HQ.slower(); HQ.slower(); }); ok(await g.p.evaluate(() => !HQ.on) && await key() === '0', '느리면 해상도를 낮춘 뒤 끔');
    await g.p.evaluate(() => localStorage.setItem('moonfeather.hq', 'try')); await again(); ok(await g.p.evaluate(() => !HQ.on && HQ.fell) && await key() === '0', '켜다가 죽었으면 다음에는 끄고 시작'); ok(!g.err.length, '오류 없음', g.err.join(' | ')); await g.close();
  },
  async skin() {
    const g = await open(), { p } = g; ok(await p.waitForFunction(() => Skin.ready, null, { timeout: 60000 }).then(() => true, () => false), '새 몸 준비 끝남');
    ok(await p.evaluate(() => SP.every((_, i) => Skin.has(i))), '모든 종에 만화풍 몸이 있음'); const bad = [], big = { hi: 0, lo: 0 };
    for (let id = 0; id < await p.evaluate(() => SP.length); id++) {
      const r = await p.evaluate(id => {
        const S = {}, keep = Skin.mesh; Skin.mesh = function* (q, b) { if (!S.hi) S.hi = q; else S.lo = q; return yield* keep(q, b); }; let T; try { Skin.due = Infinity; const it = Skin.build(id); for (;;) { Skin.due = Infinity; const r = it.next(); if (r.done) { T = r.value; break; } } } finally { Skin.mesh = keep; } Skin.tpl.set(id, T);
        const shut = q => { const E = new Map(); for (const f of q.Q) for (let i = 0; i < 4; i++) { const a = f[i], b = f[(i + 1) % 4]; if (a !== b) { const k = a < b ? a * 1e6 + b : b * 1e6 + a; E.set(k, (E.get(k) || 0) + (a < b ? 1 : -1)); } } for (const v of E.values()) if (v) return false; return true; };
        const good = q => q.S.P.every((v, i) => v.every(Number.isFinite) && q.S.N[i].every(Number.isFinite) && q.S.C[i].every(Number.isFinite)) && Object.values(q.X).every(g => g.d.every(Number.isFinite));
        const m = newDino(id); let slip = 0; for (let i = 0; i < 90; i++) { m.vd = 1.6 / 60; m.atk = i > 50 ? (i - 50) / 40 : 0; animate(m, 1 / 60); R.n = 0; drawModel(m, 0, 0, 0, 0, 1); if (R.n !== 1 || !R.items[0].pal.every(Number.isFinite)) slip++; }
        return { n: SP[id].n, shut: shut(S.hi.S) && shut(S.lo.S), good: good(S.hi) && good(S.lo), slip, hi: T.hi.x / 3, lo: T.lo.x / 3, seat: m.seat, bones: T.bones.length, max: Skin.MAXB };
      }, id); big.hi = Math.max(big.hi, r.hi); big.lo = Math.max(big.lo, r.lo);
      if (!r.shut) bad.push(r.n + ' 껍질에 구멍'); if (!r.good) bad.push(r.n + ' 잘못된 값'); if (r.slip) bad.push(r.n + ' 움직임 오류'); if (r.hi > 64000 || r.lo > 21000) bad.push(`${r.n} 삼각형 ${r.hi | 0}/${r.lo | 0}`); if (!(r.seat > .6 && r.seat < 2.6)) bad.push(`${r.n} 타는 자리 ${r.seat}`); if (r.bones > r.max) bad.push(`${r.n} 뼈 ${r.bones}`);
    }
    ok(!bad.length, '30종 모두 구멍·잘못된 값·움직임 오류 없음', bad.join(' | ') || `가장 무거운 몸 ${big.hi | 0}/${big.lo | 0}`);
    ok(await p.evaluate(async () => { Skin.tpl.delete(3); thumbs.clear(); const a = new Image(); a.src = thumb(3); document.body.append(a); const o = a.src; for (let i = 0; i < 200 && !Skin.tpl.has(3); i++) await new Promise(r => setTimeout(r, 50)); await new Promise(r => setTimeout(r, 50)); const ok = Skin.tpl.has(3) && a.src !== o && a.src === thumbs.get(3); a.remove(); return ok; }), '몸이 다 되면 초상화도 새로 바뀜'); ok(!g.err.length, '오류 없음', g.err.join(' | ')); await g.close();
    const f = await open(null, () => { const s = WebGL2RenderingContext.prototype.shaderSource; WebGL2RenderingContext.prototype.shaderSource = function (h, t) { s.call(this, h, t.includes('mat4 J[') ? '새 몸을 못 쓰는 기기' : t); }; }); ok(await f.p.evaluate(() => { const m = newDino(8); animate(m, .01); R.n = 0; drawModel(m, 0, 0, 0, 0, 1); return !Skin.on && R.n > 1; }), '기기가 지원하지 않으면 옛 몸으로 그림'); await f.close();
  },
  async guide() {
    const g = await open(null, null, true), { p, step, until } = g, on = () => p.evaluate(() => Guide.on), ok_ = hit => p.evaluate(h => { Guide.t0 = 0; Guide.ok(h); }, hit); await p.evaluate(() => { Game.st = 'select'; UI.show('#title', false); Game.begin(); Game.p.opt.auto = false; }); await until(() => !!Guide.on);
    ok(await on() === 'move' && await p.evaluate(() => !$('#guide').hidden && $('#guideH').getBoundingClientRect().width > 100), '새 게임은 걷기 안내부터'); ok(await p.evaluate(() => { Guide.t0 = performance.now(); Guide.ok(); return Guide.on === 'move'; }), '뜨자마자 잘못 누른 것은 무시'); ok(await p.evaluate(async () => { const x = Game.pc.x, z = Game.pc.z; Input.x = 1; for (let i = 0; i < 20; i++) Game.update(.04); Input.x = 0; return dist2(x, z, Game.pc.x, Game.pc.z) < .01; }), '안내가 떠 있는 동안 멈춤');
    await ok_(); ok(!await on(), '누르면 닫힘'); await step(20); ok(!await on(), '연달아 띄우지 않음'); ok(await until(() => Guide.on === 'go', 90), '한참 서 있으면 임무 단추 안내'); await ok_(true); ok(await p.evaluate(() => !!Game.route), '밝힌 단추를 누르면 바로 움직임');
    await p.evaluate(() => { Game.route = null; Game.p.stats.talk = 1; Game.p.team = [makeDino(0, 2)]; UI.hud(); }); ok(await until(() => Guide.on === 'quest', 30), '촌장을 만난 뒤 임무 칸 안내'); await ok_();
    await p.evaluate(() => { World.load('field'); Game.enter('field', ZONES.field.spawn); Game.wild = []; Game.startBattle({ sp: 0, lv: 1 }); Battle.units.forEach(u => { u.ct = u.hero ? 0 : u.foe ? 9 : 9999; if (u.hero) u.st.spd = 1; if (u.foe) { u.hp = u.st.hp = 400; u.sk = []; /* 반드시 때리게 한다 */ } }); }); ok(await until(() => Guide.on === 'atk'), '첫 차례에 공격 안내'); await ok_(true); ok(await p.evaluate(() => !UI.cmdDone), '밝힌 공격을 누르면 공격');
    ok(await until(() => Guide.on === 'ring'), '첫 공격에서 박자 안내'); const hp = await foeHp(p); await step(60); ok(await foeHp(p) === hp && await p.evaluate(() => !UI.ringHit), '읽는 동안 전투가 기다림'); await ok_(); ok(await until(() => !!UI.ringHit, 20), '닫으면 고리가 시작'); ok(await until(() => Guide.on === 'block'), '첫 방어에서 막기 안내'); await ok_();
    await until(() => !!UI.cmdDone || !!Guide.on); if (await on()) await ok_(); await p.evaluate(() => { Game.p.bag.reed = 5; Battle.units.forEach(u => { if (u.foe) u.hp = 40; u.ct = u.hero ? 0 : 9999; }); UI.cmdDone({ k: 'guard' }); }); await p.evaluate(() => { Battle.units[0].ct = 0; }); ok(await until(() => Guide.on === 'tame'), '상대가 지치면 피리 안내'); await ok_(true); await p.evaluate(() => UI.acts.bi('reed')); ok(await until(() => Guide.on === 'bar', 20), '피리 막대 안내');
    ok(await p.evaluate(() => { const a = $('#cmd s').style.left; UI.tameT(.3); return $('#cmd s').style.left === a; }), '읽는 동안 막대가 멈춤'); await ok_(); ok(await p.evaluate(async () => { await 0; await 0; const a = $('#cmd s').style.left; UI.tameT(.3); return $('#cmd s').style.left !== a; }), '닫으면 막대가 움직임'); await quit(p);
    await p.evaluate(() => { Guide.on = ''; UI.show('#guide', false); Game.wild = []; World.id !== 'field' && World.load('field'); Game.healAll(); Game.startBattle({ sp: 0, lv: 5, lord: { i: 0, ...World.Z.lord } }); const B = Boss.of(Battle); B.charge = { need: 100, got: 0, t: null }; Battle.units.forEach(u => { u.ct = u.hero ? 0 : 9999; }); }); ok(await until(() => Guide.on === 'charge'), '우두머리의 첫 큰 공격 예고 안내'); await ok_(); await quit(p);
    await p.evaluate(() => { Game.wild = []; Game.p.eggs = [{ sp: 1, g: SP[1].g, w: 50 }]; Game.healAll(); Game.p.free = 0; UI.hud(); }); ok(await until(() => { Game.wild = []; return Guide.on === 'egg'; }, 40), '알을 얻으면 품는 법 안내'); await ok_(); await p.evaluate(() => { Game.p.eggs[0].w = 0; }); ok(await until(() => { Game.wild = []; return Guide.on === 'hatch'; }, 40), '깨어날 때 안내'); await ok_(true); ok(await on() === 'wake', '메뉴를 열면 깨우기 안내'); await ok_(true); ok(await p.evaluate(() => !Game.p.eggs.length && Game.p.team.length === 2 && $('#sheetT').textContent === '새 친구'), '밝힌 단추로 깨우기'); await p.evaluate(() => UI.close());
    await p.evaluate(() => { Game.p.free = 2; Game.p.hp = 5; }); ok(await until(() => { Game.wild = []; return Guide.on === 'pts'; }, 40), '능력 점수 안내'); await ok_(true); ok(await on() === 'split', '추천 나누기 안내'); await ok_(); await p.evaluate(() => UI.close());
    const r = await p.evaluate(() => { const o = [], s = JSON.parse(JSON.stringify(Game.p)); o.push(new Set(s.tips).size === s.tips.length && Game.sanitize(s).tips.join() === s.tips.join()); s.tips = ['atk', 'atk', 'zzz', 5, '__proto__']; o.push(Game.sanitize(s).tips.join() === 'atk'); delete s.tips; s.stats.win = 9; s.stats.tame = 2; const q = Game.sanitize(s); o.push(q.tips.includes('ring') && q.tips.includes('bar') && !q.tips.includes('charge') && !q.tips.includes('hatch')); Game.p.tips = []; Guide.show('pts'); Guide.off(); o.push(!Guide.on && !Guide.need('atk') && !Game.p.opt.tips); UI.acts.opt('tips'); o.push(Game.p.opt.tips && !Game.p.tips.length && Guide.need('atk')); UI.close(); return o; });
    ['본 안내가 저장됨', '잘못된 안내 기록은 버림', '예전 기록은 해 본 일의 안내를 건너뜀', '안내 끄기', '설정에서 다시 켜면 처음부터'].forEach((m, i) => ok(r[i], m));
    const m = await p.evaluate(() => { const o = []; o.push($('#fps').hidden); Meter.z = {}; Meter.n = Meter.s = Meter.low = 0; UI.acts.opt('fps'); for (let i = 0; i < 41; i++) Meter.tick(1 / 40); o.push(!$('#fps').hidden && $('#fps').textContent === '40장'); Meter.tick(3); Meter.low = 2; Meter.show(); o.push($('#fps').textContent.includes('화질 -2') && Object.values(Meter.z)[0].n < 42); UI.menu('set'); o.push($('#sheetB').textContent.includes('이 기기의 속도')); UI.acts.opt('fps'); o.push($('#fps').hidden); return o; });
    ['속도 표시는 처음에 꺼져 있음', '켜면 1초에 그리는 장 수', '멈춘 시간은 빼고, 낮춘 화질 단계를 알림', '설정에 곳마다의 평균', '다시 끄기'].forEach((x, i) => ok(m[i], x)); ok(!g.err.length, '오류 없음', g.err.join(' | ')); await g.close();
  },
  async ui() {
    const fx = JSON.parse(readFileSync(new URL('./fixtures/save-v0.2-lv10.json', import.meta.url))), g = await open(JSON.stringify(fx.save)), { p, step, until } = g; await p.click('#cont'); await step(10); await p.waitForFunction(() => !Game.busy && Game.st === 'play');
    const r = await p.evaluate(() => {
      const P = Game.p, o = []; P.meet = 2; P.bag = { berry: 5, honey: 1, revive: 1 }; Game.healAll(); P.hp = 5; P.team[0].hp = 0; const n = P.bag.berry + P.bag.honey; Game.quickHeal(); o.push(P.hp >= heroStat(P).hp * .85 && P.team[0].hp > 0 && P.bag.revive === 0 && P.bag.berry + P.bag.honey < n); const b = JSON.stringify(P.bag); Game.healAll(); Game.quickHeal(); o.push(JSON.stringify(P.bag) === b);
      P.lv = 10; P.eq = { w: 'w1-spear', a: 'a2', c: null }; P.gear = ['w2-axe', 'w2-spear', 'w3-spear', 'a1', 'c1']; const all = () => [...P.gear, ...Object.values(P.eq)].filter(Boolean).sort().join(); const a = all(); Game.equipBest(); o.push(P.eq.w === 'w2-spear' && P.eq.a === 'a2' && P.eq.c === 'c1' && !Game.better().length); o.push(all() !== a ? false : P.gear.length === 4);
      P.free = 9; const s = Object.values(P.pts).reduce((x, y) => x + y); Game.autoPts(); o.push(P.free === 0 && Object.values(P.pts).reduce((x, y) => x + y) === s + 9); return o;
    }); ['약으로 회복하고 쓰러진 공룡 일으키기', '다친 곳이 없으면 약을 쓰지 않음', '레벨에 맞고 같은 종류인 가장 좋은 장비 착용', '바꿔 낀 장비는 가방에 남음', '능력 점수 추천대로 나누기'].forEach((m, i) => ok(r[i], m));
    ok(await p.evaluate(() => { const at = () => { const q = R.project(Game.pc.x, Game.pc.y, Game.pc.z, {}); return q.x.toFixed(2) + ',' + q.y.toFixed(2); }, a = at(); R.snapshot(64, { eye: [3, 2, 5], at: [0, 1, 0], fov: .7 }, () => { }); return at() === a; }), '초상화를 그려도 화면 좌표가 그대로');
    await p.click('#mapW'); ok(await p.evaluate(() => UI.sheetOn && !!$('#bigMap')), '작은 지도를 누르면 큰 지도'); await p.click('.go [data-a=goto]'); ok(await p.evaluate(() => !UI.sheetOn && !!Game.route), '고른 곳으로 걸어감'); await step(2); await p.click('#act'); ok(await p.evaluate(() => !Game.route || !!UI.sheetOn || Battle.on), '큰 단추로 멈추기');
    await p.click('#gear'); ok(await p.evaluate(() => UI.tab === 'set' && UI.sheetOn && document.querySelectorAll('#tabs button').length === 5), '지도 옆 톱니로 설정 열기'); await p.click('#sheetX'); const over = await p.evaluate(() => [...document.querySelectorAll('#dock button,#pad button,#gear,#mapW,#me')].filter(b => { const r = b.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.width < 44 || r.height < 44); }).map(b => b.id || b.dataset.v)); ok(!over.length, '단추가 화면 안에 있고 누르기 넉넉함', over.join()); await p.click('#dock [data-v=bag]'); await p.click('#tabs [data-v=dex]'); await p.evaluate(() => UI.dexv(0)); if (await p.evaluate(() => !!UI.backTo)) await p.click('#sheetK'); ok(await p.evaluate(() => UI.tab === 'dex' && UI.sheetOn && !UI.backTo), '아래 메뉴로 오가고 뒤로 돌아오기'); await p.click('#sheetX');
    await p.evaluate(() => { Game.p.opt.auto = false; Game.p.opt.notime = true; Game.healAll(); World.id !== 'field' && World.load('field'); Game.startBattle({ sp: 0, lv: 9, lord: { i: 0, ...World.Z.lord } }); Battle.units.forEach(u => { u.ct = u.hero ? 0 : 9999; if (u.foe) u.hp = u.st.hp = 900; }); }); await until(() => !!UI.cmdDone);
    const q = await p.evaluate(() => { const t = Battle.E().find(u => u !== UI.sel), a = R.project(t.pos[0], t.pos[1] + .7 * t.sc, t.pos[2], {}); return { x: a.x, y: a.y, n: Battle.units.indexOf(t) }; }); await p.touchscreen.tap(q.x, q.y); ok(await p.evaluate(n => UI.sel === Battle.units[n], q.n), '적을 누르면 상대가 바뀜');
    /* 전투가 막 시작되면 카메라가 잠깐 움직이므로 자리를 잡은 뒤에 잰다. 명령을 기다리는 동안이라 전투는 나아가지 않는다 */ await step(60);
    ok(await p.evaluate(() => { const W = innerWidth; return Battle.E().concat(Battle.A()).every(u => { const a = R.project(u.pos[0], u.pos[1] + .5, u.pos[2], {}); return a.x > 0 && a.x < W; }); }), '싸우는 이들이 모두 화면 안에 있음');
    await p.click('#cmd .atk'); ok(await p.evaluate(() => !UI.cmdDone), '공격은 한 번만 누르면 됨'); await step(60); ok(await p.evaluate(n => Battle.units.filter(u => u.foe).every((u, i) => u === Battle.units[n] || u.hp === 900), q.n), '고른 상대만 맞음'); /* 이기든 물러나든 전투가 끝나면 쓰러진 공룡까지 모두 회복 */ const full = () => p.evaluate(() => { const P = Game.p; return !Battle.on && P.hp === heroStat(P).hp && P.team.every(d => d.hp === dinoStat(d).hp); });
    const end = async res => { await p.evaluate(() => { Game.wild = []; Game.st = 'play'; Battle.on || Game.startBattle({ sp: 0, lv: 3 }); }); await step(30); await p.evaluate(r => { Battle.A().forEach((u, i) => { u.hp = i ? 0 : 3; }); if (r === 'win') Battle.E().forEach(u => { u.hp = 0; }); Battle.finish(r); }, res); };
    await quit(p); await until(() => !Battle.on && !Game.busy); await end('win'); await step(50); const c = await p.evaluate(() => { const u = Battle.A()[0]; return { up: u.m.cheer > 0, face: Math.abs(angDiff(u.ry, Battle.ang)) < .3, arm: u.m.by.aR.r[0] < -2, good: Object.values(u.m.by).every(b => b.r.every(Number.isFinite)), tag: UI.tags.every(t => t.hidden) }; }); ok(c.up && c.face && c.arm && c.good && c.tag, '이기면 화면 쪽으로 돌아서서 무기를 치켜듦', JSON.stringify(c)); ok(await p.evaluate(() => $('#cmd').textContent.includes('회복')), '결과 창에 회복했다고 알림'); await p.evaluate(() => UI.acts.bok()); await until(() => !Battle.on); ok(await full(), '이긴 뒤 쓰러진 공룡까지 모두 회복'); await p.evaluate(() => { UI.show('#talk', false); Game.busy = false; });
    await end('flee'); await until(() => !Battle.on); ok(await full(), '물러난 뒤에도 회복'); ok(await p.evaluate(() => $('#healB').hidden), '다친 곳이 없으면 회복 단추를 감춤');
    /* 저장하기와 나가기 */ await p.evaluate(() => { Game.wild = []; UI.show('#talk', false); localStorage.removeItem(KEY); UI.menu('set'); }); await p.click('[data-a=saveNow]'); ok(await p.evaluate(() => !!localStorage.getItem(KEY) && /시 \d\d분/.test($('#savedT').textContent)), '저장하기를 누르면 저장하고 시각을 보여 줌'); const w = await p.evaluate(() => { Game.p.gold = 4321; return [World.id, Game.pc.x, Game.pc.z]; }); await p.click('[data-a=leave]'); ok(await p.evaluate(() => !$('#ask').hidden && Game.st === 'play'), '나가기는 먼저 물어봄'); await p.click('#askY'); await p.waitForFunction(() => Game.st === 'title' && !Game.busy);
    ok(await p.evaluate(() => !$('#title').hidden && $('#hud').hidden && $('#sheet').hidden && !$('#cont').hidden && !Game.wild.length), '나가면 제목 화면'); await step(5); await p.click('#cont'); await step(5); ok(await p.evaluate(w => Game.st === 'play' && Game.p.gold === 4321 && World.id === w[0] && dist2(Game.pc.x, Game.pc.z, w[1], w[2]) < 1.5, w), '이어하면 나간 자리에서 그대로'); ok(await p.evaluate(async () => { const o = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw 1; }; await Game.exit(); Storage.prototype.setItem = o; return Game.st === 'play'; }), '저장하지 못하면 나가지 않음');
    ok(!g.err.length, '오류 없음', g.err.join(' | ')); await g.close();
  },
  async sound() {
    const g = await open(), { p } = g, seen = new Set(), playing = async k => { const y = await p.waitForFunction(k => { const c = Snd.cur; return c && c.k === k && c.src.length && c.buf.duration >= c.len - .05 && c.len > 40; }, k, { timeout: 15000, polling: 100 }).then(() => true, () => false); if (y) seen.add(k); return y; };
    await p.mouse.click(200, 300); await p.evaluate(() => Snd.start()); ok(await playing('title'), '제목 곡'); await p.evaluate(() => { Game.p = Game.fresh(1, 't'); Game.p.lv = 40; Game.p.stats.talk = 1; UI.show('#title', false); });
    for (const [z, n] of [['village', '우르하라'], ['field', '들판'], ['mount', '산지'], ['snow', '설원']]) {
      await p.evaluate(z => { World.load(z); Game.enter(z, ZONES[z].spawn); }, z); ok(await playing(z), n + ' 곡'); if (z === 'village') continue;
      ok(await p.waitForFunction(z => Snd.bufs.has('b_' + z), z, { timeout: 15000 }).then(() => true, () => false), n + ' 전투 곡을 미리 읽어 둠'); for (const lord of [false, true]) { await p.evaluate(([z, lord]) => { Game.healAll(); Game.startBattle(lord ? { sp: World.Z.lord.sp, lv: 9, lord: { i: 0, ...World.Z.lord } } : { sp: SP.find(s => s.z === z).id, lv: 3 }); }, [z, lord]); ok(await playing((lord ? 'l_' : 'b_') + z), `${n} ${lord ? '우두머리' : '전투'} 곡`); await quit(p); await p.evaluate(() => { Snd.mood = World.id; }); }
    } ok(seen.size === 11, '모두 다른 곡', `(${seen.size}곡)`); ok(await p.evaluate(() => Snd.bufs.size <= 5), '읽어 둔 곡이 쌓이지 않음'); ok(!g.err.length, '오류 없음', g.err.join(' | ')); await g.close();
  },
  async save() {
    const fx = JSON.parse(readFileSync(new URL('./fixtures/save-v0.2-lv10.json', import.meta.url))), g = await open(JSON.stringify(fx.save));
    const r = await g.p.evaluate(() => ({ s: Game.saved, hero: heroStat(Game.saved), team: Game.saved.team.map(dinoStat), again: Game.sanitize(JSON.parse(JSON.stringify(Game.saved))) }));
    for (const k of ['hero', 'name', 'lv', 'exp', 'hp', 'pts', 'free', 'gold', 'bank', 'eq', 'gear', 'team', 'ranch', 'dex', 'quest', 'stats', 'lords', 'zone', 'pos']) ok(JSON.stringify(sort(r.s[k])) === JSON.stringify(sort(fx.save[k])), '저장 항목 ' + k);
    for (const k in fx.save.bag) ok(r.s.bag[k] === fx.save.bag[k], '가방 ' + k);
    ok(JSON.stringify(r.hero) === JSON.stringify(fx.hero), '주인공 능력치'); ok(JSON.stringify(r.team) === JSON.stringify(fx.team), '공룡 능력치'); ok(JSON.stringify(r.again) === JSON.stringify(r.s), '다시 저장해도 같음');
    await g.p.click('#cont'); await g.step(10); const c = await g.p.evaluate(() => { const c = Game.export(); return [Game.import(c)?.lv, Game.import('MF1.zzz'), World.id]; }); ok(c[0] === 10 && c[1] === null, '저장 코드 내보내기·불러오기'); ok(c[2] === 'field', '저장한 지역에서 이어하기');
    /* 많이 모은 공룡과 엔딩을 본 표시가 불러올 때 사라지지 않는지 */
    const k = await g.p.evaluate(() => { const s = JSON.parse(JSON.stringify(Game.p)); s.ranch = Array.from({ length: 150 }, (_, i) => makeDino(i % SP.length, 5)); s.ended = true; const r = Game.sanitize(JSON.parse(JSON.stringify(s))); return [r.ranch.length, r.ended]; }); ok(k[0] === 150, '우리의 공룡 150마리 유지', `(${k[0]})`); ok(k[1] === true, '엔딩을 본 표시 유지');
    /* 들판에서 산지 기록의 저장 코드를 불러온다. 화면이 가려지는 동안에도 게임은 계속 돈다 */
    await g.p.evaluate(() => { const s = JSON.parse(JSON.stringify(Game.p)); s.zone = 'mount'; s.pos = ZONES.mount.spawn; UI.menu('set'); $('#code').value = 'MF1.' + btoa(unescape(encodeURIComponent(JSON.stringify(s)))); UI.acts.imp(); UI.acts.askY(); });
    let run = true; try { await g.step(3); } catch (e) { run = false; } ok(run, '불러오는 동안 화면이 멈추지 않음'); await g.p.waitForFunction(() => !Game.busy); const z = await g.p.evaluate(() => World.id); ok(z === 'mount', '저장 코드의 지역에서 시작', `(${z})`);
    /* 마지막 우두머리를 이기면 달조각 대사 다음에 엔딩이 한 번 나온다 */
    const e = await g.p.evaluate(() => { Game.p.quest = MOON_Q - 1; Game.p.lords = [1, 1, 1]; Game.p.ended = false; const say = () => $('#talk').hidden ? '' : $('#talkN').textContent, o = []; Game.afterBattle('win', { lord: '아크로칸토스' }); for (let i = 0; i < 9; i++) { const s = say(); if (s !== o.at(-1)) o.push(s); if (s) UI.acts.talkOk(); } Game.p = Game.sanitize(JSON.parse(localStorage.getItem(KEY))); Game.afterBattle('win', {}); o.push(say()); return o.join('/'); }); ok(e === '달조각/아크로칸토스의 기억/달조각/달지기나무//', '엔딩은 달조각 대사 다음에 한 번만', `(${e})`);
    /* 여분 장비도 사라지지 않고, 가득 차면 돈을 내기 전에 막는다 */
    const q = await g.p.evaluate(() => { const s = JSON.parse(JSON.stringify(Game.p)); s.gear = Array(150).fill('a1'); return Game.sanitize(s).gear.length; }); ok(q === 150, '여분 장비 150개 유지', `(${q})`);
    const b = await g.p.evaluate(() => { const p = Game.p, o = []; UI.S = SHOPS[0]; p.eq.a = 'a1'; for (const n of [GEAR_MAX - 1, GEAR_MAX]) { p.gear = Array(n).fill('a1'); p.gold = 1000; UI.acts.buyg('a2'); o.push(p.gear.length - n, 1000 - p.gold); p.eq.a = 'a1'; } UI.close(); p.gear = []; return o.join('/'); }); ok(b === '1/350/0/0', '장비가 가득 차면 사지 않음', `(${b})`);
    /* 우리가 가득 차면 길들일 수 없다 */
    await g.p.evaluate(() => { const p = Game.p; p.opt.auto = false; p.team = Array.from({ length: 5 }, () => makeDino(0, 5)); p.ranch = Array.from({ length: RANCH_MAX }, () => makeDino(0, 5)); Game.healAll(); Game.startBattle({ sp: 0, lv: 2 }); Battle.units.forEach(u => { u.ct = u.hero ? 0 : 9999; }); }); ok(await g.until(() => !!UI.cmdDone) && await g.p.evaluate(() => $('#cmd [data-v=tame]').disabled), '우리가 가득 차면 피리 막힘');
    ok(!g.err.length, '오류 없음', g.err[0]); await g.close();
  },
  async play() {
    const g = await open(), { p, step, until } = g; await p.click('#newG'); await step(2); await p.click('[data-a=skip]'); await step(5); await p.click('[data-a=begin]'); await step(5); await p.click('#quest');
    ok(await until(() => !document.querySelector('#talk').hidden), '임무 칸으로 촌장까지 자동 이동'); await p.click('[data-a=talkOk]'); ok(await p.evaluate(() => Game.p.team.length === 1), '첫 공룡 받기');
    await p.evaluate(() => { World.load('field'); Game.enter('field', [0, -50, 0]); Game.p.lv = 16; Game.p.opt.notime = true; });
    for (const k of await p.evaluate(() => Object.keys(WTYPE))) {
      await p.evaluate(k => { Game.p.eq.w = 'w3-' + k; Game.dress(); Game.healAll(); Game.startBattle({ sp: 3, lv: 3 }); Battle.units.forEach(u => { if (u.foe) u.st.hp = u.hp = 900; u.ct = u.hero ? 0 : 9999; }); }, k);
      let hit = 0; const acts = ['atk', ...await p.evaluate(() => Battle.units[0].sk.filter(s => /^[wm]_/.test(s)))];
      for (const a of acts) { if (!await until(() => !!UI.cmdDone)) break; const b = await foeHp(p); await p.evaluate(a => { const u = Battle.act; u.en = 6; Battle.units.forEach(x => { if (x !== u) x.ct = 9999; }); UI.cmdDone({ k: a, tg: Battle.E()[0] }); }, a); await step(5); await until(() => !!UI.cmdDone); if (await foeHp(p) < b || a === 'w_flute') hit++; }
      ok(hit >= acts.length - 1, '무기 ' + k, `(${hit}/${acts.length} 적중)`); /* 빗나감 한 번은 허용 */ await quit(p);
    }
    await p.evaluate(() => { Game.healAll(); Game.p.bag.reed = 99; Game.startBattle({ sp: 0, lv: 2 }); Battle.E().forEach(u => { u.hp = 1; }); });
    for (let i = 0; i < 40 && !await p.evaluate(() => Game.p.stats.tame > 0); i++) { await until(() => !!UI.cmdDone); await p.evaluate(() => UI.cmdDone(Battle.act.hero ? { k: 'tame', it: 'reed', tg: Battle.E()[0] } : { k: 'guard' })); await step(3); if (await p.evaluate(() => !!UI.tameT)) await p.click('[data-a=blow]'); await step(35); } ok(await p.evaluate(() => Game.p.stats.tame > 0), '피리로 길들이기'); ok(!g.err.length, '오류 없음', g.err[0]); await g.close();
  },
  async stuck() {
    const g = await open(); const r = await g.p.evaluate(async () => {
      const out = [], rr = R.render, go = Game.go; Game.p = Game.fresh(1, 't'); Game.p.hp = 80; Game.p.meet = 2; Game.p.stats.talk = 1; Game.p.quest = 3; Game.p.team = [makeDino(8, 5)]; R.render = () => { }; Game.go = () => { };
      for (const z of ['field', 'mount', 'snow']) { World.load(z); Game.enter(z, ZONES[z].spawn); let seen = 0, stuck = 0; const S = ZONES[z].spawn, L = World.Z.lord;
        for (let k = 0; k < 4; k++) { const c = []; World.reach.forEach((v, i) => v && c.push(i)); const q = pick(c); Game.pc.x = World.navP(q % World.nn); Game.pc.z = World.navP(q / World.nn | 0); Game.pc.y = groundH(World.Z, Game.pc.x, Game.pc.z); Game.wild = Game.wild.filter(w => w.lord); for (let i = 0; i < 9; i++) Game.spawn(true); const M = Game.wild.filter(w => !w.lord).map(w => ({ w, x: w.x, z: w.z, far: 0 })); for (let t = 0; t < 1000; t++) { R.n = 0; Game.update(.05); for (const m of M) m.far = Math.max(m.far, dist2(m.w.x, m.w.z, m.x, m.z)); } for (const m of M) if (Game.wild.includes(m.w)) { seen++; if (m.far < 2.5) stuck++; } await new Promise(r => setTimeout(r)); }
        out.push({ z, seen, stuck, exits: World.Z.exits.every(e => World.path(S[0], S[1], e.x, e.z)) && !!World.path(S[0], S[1], L.x, L.z) }); }
      R.render = rr; Game.go = go; return out;
    }); for (const o of r) { ok(!o.stuck, `${o.z}: 갇힌 공룡 ${o.stuck} / ${o.seen}`); ok(o.exits, `${o.z}: 출입구와 우두머리까지 길 있음`); } ok(!g.err.length, '오류 없음', g.err[0]); await g.close();
  },
  async town() {
    console.log('마을 걷기'); const g = await open(); const r = await g.p.evaluate(() => {
      UI.show('#title', false); Game.p = Game.fresh(1, '나래'); Game.p.quest = 3; Game.p.stats.talk = 1; Game.p.team = [makeDino(12, 10)]; Game.healAll(); const draw = R.render; R.render = function (c) { this.resize(); this.camera(c, this.W, this.H); }; Game.enter('village', [0, 31, PI]);
      const out = [], go = (n, x, z) => { Game.walkTo(x, z); let t = 0; while (Game.route && t++ < 1500) { R.n = 0; Game.update(.05); } out.push([n, dist2(Game.pc.x, Game.pc.z, x, z), t * .05]); }; for (const n of Game.npcs) { go(n.s.n, n.x, n.z); go('큰길', 0, 24); }
      /* 예전 기록이 지금의 건물이나 성벽 자리에서 저장되어 있어도 걸을 수 있는 자리로 옮겨 준다 */
      let bad = 0; for (let x = -45; x <= 45; x += 5) for (let z = -45; z <= 45; z += 5) { Game.enter('village', [x, z, 0]); if (!World.reach[World.cell(Game.pc.x, Game.pc.z)]) bad++; }
      Game.enter('village', [0, 24, PI]); Game.walkTo(0, 39); let t = 0; while (World.id === 'village' && !Game.busy && t++ < 800) { R.n = 0; Game.update(.05); } R.render = draw; return { out, bad, left: t < 800 };
    }); for (const [n, d, t] of r.out) if (n !== '큰길' || d > 2.5) ok(d < 2.5, `${n}까지 걸어감`, `${t.toFixed(0)}초, 남은 거리 ${d.toFixed(1)}`); ok(!r.bad, '어디서 이어 해도 갇히지 않음', r.bad || ''); ok(r.left, '성문으로 나가 들판으로 이동'); ok(!g.err.length, '오류 없음', g.err[0]); await g.close();
  },
  async room() {
    console.log('건물 드나들기'); const g = await open(); const r = await g.p.evaluate(async () => {
      UI.show('#title', false); Game.p = Game.fresh(1, '나래'); Game.p.quest = 3; Game.p.stats.talk = 1; Game.p.team = [makeDino(12, 10)]; Game.healAll(); const draw = R.render; R.render = function (c) { this.resize(); this.camera(c, this.W, this.H); };
      const tick = n => { for (let i = 0; i < n; i++) { R.n = 0; Game.update(.05); } }, idle = async () => { for (let i = 0; i < 400 && Game.busy; i++) await new Promise(r => setTimeout(r, 25)); }, run = async (f, m = 900) => { let t = 0; while (!f() && t++ < m) { tick(1); if (Game.busy) await idle(); } return f(); }, out = [];
      Game.enter('village', [0, 24, PI]); const D = World.doors.map(d => ({ ...d })), gl = R.g || R.gl, base = [];
      for (const d of D) { const e = { n: d.n }; out.push(e);
        /* 지도에서 고르면 걸어가서 들어간다 */ Game.walkTo(d.x, d.z, { door: d.to }); e.go = await run(() => World.id === d.to); if (!e.go) { e.at = [Game.pc.x, Game.pc.z, d.x, d.z].map(v => +v.toFixed(1)); World.load('village'); Game.enter('village', [0, 24, PI]); continue; }
        e.mesh = World.chunks.length; Game.save(); const s = JSON.parse(localStorage.getItem('moonfeather.save.v1')), o = Room.out[d.to].at; e.save = s.zone === 'village' && dist2(s.pos[0], s.pos[1], o[0], o[1]) < .1 && Game.sanitize(s).zone === 'village';
        /* 주인에게 말을 건다 */ const n = Game.npcs[0]; UI.close(); Game.walkTo(n.x, n.z, { npc: n.s.id }); e.talk = await run(() => UI.sheetOn || !$('#talk').hidden, 400); if (UI.sheetOn) UI.close(); $('#talk').hidden = true; UI.talkCb = null; Game.route = null;
        /* 문으로 나간다 */ const x = World.Z.exits[0]; Game.walkTo(x.x, x.z); e.out = await run(() => World.id === 'village', 400); e.near = dist2(Game.pc.x, Game.pc.z, d.x, d.z) < 4; tick(30); await idle(); e.stay = World.id === 'village'; if (World.id !== 'village') Game.enter('village', [0, 24, PI]); }
      /* 손잡이로 문을 향해 걸으면 들어가고, 문 앞을 옆으로 지나가면 들어가지 않는다 */
      const w = D.find(d => d.to === 'in_h0'), walk = async a => { Game.enter('village', [w.x + Math.sin(w.a) * (a ? .3 : 2.5) + (a ? Math.cos(w.a) * -2.5 : 0), w.z + Math.cos(w.a) * (a ? .3 : 2.5) + (a ? Math.sin(w.a) * 2.5 : 0), w.a + PI]); Game.pc.ga = 0; const v = w.a + (a ? PI / 2 : PI); for (let i = 0; i < 40 && World.id === 'village'; i++) { const q = v - Game.yaw; Input.x = Math.sin(q); Input.y = Math.cos(q); tick(1); if (Game.busy) await idle(); } Input.x = Input.y = 0; return World.id; };
      const pass = await walk(1), into = await walk(0); if (World.id !== 'village') { Game.toggleRide(); } const ride = !Game.ride && !!Game.route && $('#ride').textContent === '밖으로'; Game.route = null; Game.goQuest(); const quest = await run(() => World.id === 'village', 400); R.render = draw; return { out, pass, into, ride, quest };
    }); ok(r.out.length === 16, '문이 있는 건물 16곳', r.out.length); for (const e of r.out) ok(e.go && e.save && e.talk && e.out && e.near && e.stay, `${e.n}: 들어가기·저장·말 걸기·나오기`, e.go && e.save && e.talk && e.out && e.near && e.stay ? '' : JSON.stringify(e)); ok(r.into === 'in_h0', '문으로 걸어 들어가면 안으로', r.into); ok(r.pass === 'village', '문 앞을 지나가면 그대로', r.pass); ok(r.ride, '건물 안에서는 탑승 단추가 밖으로 단추가 됨'); ok(r.quest, '안에서 임무 가기를 누르면 밖으로 나감'); ok(!g.err.length, '오류 없음', g.err[0]); await g.close();
  },
  async story() {
    const g = await open(); const r = await g.p.evaluate(async () => {
      UI.show('#title', false); const draw = R.render; R.render = function (c) { this.resize(); this.camera(c, this.W, this.H); };
      const tick = n => { for (let i = 0; i < n; i++) { R.n = 0; Game.update(.05); } }, idle = async () => { for (let i = 0; i < 400 && Game.busy; i++) await new Promise(r => setTimeout(r, 25)); }, bad = [], up = s => !$(s).hidden;
      const p = Game.p = Game.fresh(1, '나래'); p.stats.talk = 1; p.team = [makeDino(12, 20)]; Game.healAll(); p.meet = 2; p.quest = 1; Game.st = 'play';
      const pages = () => { let n = 0; while (up('#talk') && n++ < 20) UI.acts.talkOk(); return n; }, keep = id => { const s = Game.sanitize(JSON.parse(JSON.stringify(Game.p))); return JSON.stringify([s.req, s.rd, s.trk]) === JSON.stringify([p.req, p.rd, p.trk]) || bad.push(id + ' 저장'); };
      const meet = npc => { const z = Story.door(npc), out = ['chief', ...SHOPS.map(s => s.id)].includes(npc); if (out) { if (World.id !== 'village') World.load('village'); Game.enter('village', [0, 24, PI]); } else { World.load(z); Game.enter(z, Room.zone(z).spawn); } UI.close(); Game.door = null; Game.near = Game.npcs.find(n => n.s.id === npc); Game.interact(); };
      /* 때가 되어야 열린다 */ World.load('village'); Game.enter('village', [0, 24, PI]); const open = () => { const L = []; for (const id in REQ) if (Story.next(p, REQ[id].by) === id) L.push(id); return L.join(); }, first = open(); 
      /* 길 안내만 따라가서 부탁 하나를 끝까지 */
      meet('h0'); pages(); const ask = up('#ask'); UI.acts.askY(); const got = p.req.h0a === 0 && p.trk === 'h0a'; Game.goQuest(); let t = 0; while (!p.rd.includes('h0a') && t++ < 6000) { tick(1); if (Game.busy) await idle(); if (up('#talk')) pages(); if (!Game.route && !Game.guide && t % 20 === 0) { Game.p.hp = 999; Game.goQuest(); } if (t % 200 === 0) await new Promise(r => setTimeout(r, 560)); } const walked = p.rd.includes('h0a');
      p.quest = MOON_Q; p.ended = true; p.lords = [1, 1, 1]; let spots = 0;
      meet('priest'); pages(); const pr = p.quest === MOON_Q + 1;
      for (let round = 0; round < 40; round++) { const id = Object.keys(REQ).find(id => !p.rd.includes(id) && Story.next(p, REQ[id].by) === id); if (!id) break; const q = REQ[id], k = q.g;
        meet(q.by); pages(); if (!up('#ask')) { bad.push(id + ' 받기'); break; } UI.acts.askY(); if (p.req[id] === undefined) { bad.push(id + ' 받기'); break; } keep(id); const gold = p.gold;
        if (k.k !== 'with' && k.k !== 'bring') { meet(q.by); pages(); if (p.rd.includes(id)) bad.push(id + ' 하기 전에 끝남'); }
        if (k.k === 'talk') { meet(k.npc); pages(); } else if (k.k === 'bring') p.bag[k.it] = k.n + 2; else if (k.k === 'with') p.team.push(makeDino(k.sp, 20));
        else if (k.k === 'hatch') { p.eggs = [{ ...wildEgg('field'), w: 0 }]; Nest.hatch(0); } else if (k.k === 'breed') { const L = [makeDino(1, 12), makeDino(3, 12)]; p.gold += 5000; p.eggs = []; p.ranch.push(...L); Nest.pair = L.map(d => d.u); Nest.breed(); } else if (k.k === 'awake') { p.team[0].lv = 20; p.gold += 5000; p.bag.dust = 9; Nest.awake(p.team[0].u); }
        else { World.load(k.z); Game.enter(k.z, ZONES[k.z].spawn);
          if (k.k === 'find') { if (Story.spots.length !== k.n) bad.push(id + ' 물건 ' + Story.spots.length); const S = ZONES[k.z].spawn, L = [...Story.spots]; for (const s of L) { spots++; if (!World.path(S[0], S[1], s.x, s.z)) bad.push(id + ' 길 없음'); } for (let i = 0; i < L.length; i++) { Game.wild = []; Game.pc.x = L[i].x; Game.pc.z = L[i].z; Game.pc.y = L[i].y; tick(1); if (Story.have(p, id) !== i + 1) bad.push(id + ' 줍기'); keep(id); if (!i) { Game.enter(k.z, S); if (Story.spots.length !== k.n - 1) bad.push(id + ' 다시 와도 하나 줄어 있기'); } } }
          else if (k.k === 'jar') for (let i = 0; i < k.n; i++) Game.openJar({ x: 0, y: 0, z: 0 });
          else { const no = SP.find(s => s.z !== k.z).id, yes = SP.find(s => s.z === k.z && (!k.e || s.e === k.e)).id, wrong = k.e && SP.find(s => s.z === k.z && s.e !== k.e)?.id; if (wrong) { Game.afterBattle('win', { beat: [wrong], tamed: [wrong] }); if (p.req[id]) bad.push(id + ' 다른 기운도 셈'); } for (let i = 0; i < k.n; i++) Game.afterBattle('win', { beat: k.k === 'win' ? [yes] : [], tamed: k.k === 'tame' ? [yes] : [] }); void no; } pages(); }
        if (!Story.full(p, id)) { bad.push(id + ' 해도 안 끝남'); break; } keep(id); meet(q.by); pages(); if (!p.rd.includes(id) || p.req[id] !== undefined || p.gold < gold + (q.r.gold || 0)) { bad.push(id + ' 보상'); break; } if (k.k === 'bring' && p.bag[k.it] < 2) bad.push(id + ' 물건 셈'); p.team.length = 1; await new Promise(r => setTimeout(r)); }
      const all = p.rd.length === Object.keys(REQ).length, song = Story.doneN(p), q10 = p.quest; for (let i = 0; i < 20; i++) p.dex[i] = 2; Game.checkQuest(); const last = $('#talkN').textContent, end = pages(); Game.checkQuest(); const again = up('#talk'); const s = Game.sanitize(JSON.parse(JSON.stringify(p)));
      UI.menu('quest'); const html = $('#sheetB').textContent.includes(SONG[9]); UI.close(); const evil = Game.sanitize({ ...JSON.parse(JSON.stringify(p)), rd: ['x', '__proto__', 'h0a', 'h0a'], req: { constructor: 3, h1a: 1e9, h0a: 1 }, trk: '__proto__' });
      R.render = draw; return { want: Object.values(REQ).reduce((n, q) => n + (q.g.k === 'find' ? q.g.n : 0), 0), bad, first, ask, got, walked, t, spots, pr, all, song, q10, last, end, again, fin: p.fin && s.fin && s.quest === QUESTS.length, html, evil: JSON.stringify([evil.rd, evil.req, evil.trk]) };
    }); ok(r.first === 'h0a,h3a,h5a', '처음에는 가까운 부탁만 열림', r.first); ok(r.ask && r.got, '부탁을 들어주기로 하면 바로 따라감'); ok(r.walked, '길 안내만 따라가 부탁을 끝냄', `${(r.t * .05).toFixed(0)}초`); ok(r.pr, '신관을 만나면 새 임무가 이어짐');
    ok(!r.bad.length, '모든 부탁: 받기·해내기·저장·보상', r.bad.join(', ')); ok(r.all && r.song === 10, '부탁 전부와 자장가 열 줄', r.song); ok(r.spots === r.want, '찾을 물건은 모두 걸어갈 수 있는 곳', r.spots); ok(r.end === 6 && !r.again && r.fin, '결말은 한 번만', `${r.last} ${r.end}장`); ok(r.html, '임무 화면에 자장가가 보임'); ok(r.evil === '[["h0a"],{"h1a":4},""]', '이상한 기록은 걸러 냄', r.evil); ok(!g.err.length, '오류 없음', g.err[0]); await g.close();
  },
  async nest() {
    const g = await open(); const r = await g.p.evaluate(async () => {
      UI.show('#title', false); const p = Game.p = Game.fresh(1, '나래'), o = {}, copy = () => Game.sanitize(JSON.parse(JSON.stringify(p))), count = s => document.querySelectorAll(s).length; p.stats.talk = 1; p.quest = 5; p.team = [makeDino(12, 20)]; Game.healAll(); Game.enter('village', [0, 24, PI]);
      /* 짝짓기 2000번: 성장률 범위, 종, 물려받은 기술 */
      const a = makeDino(3, 12), b = makeDino(26, 12), sum = g => g[0] + g[1] + g[2]; let fine = true, xs = 0;
      for (let i = 0; i < 2000; i++) { const e = breedEgg(a, b), s = sum(e.g); if (![3, 26].includes(e.sp) || s < 4.47 || s > 5.33 || e.g[3] < 9.5 || e.g[3] > 12 || e.g.some(v => !(v > 0))) fine = false; if (e.x) { xs++; if (SP[e.sp].sk.includes(e.x) || !SKILLS[e.x]) fine = false; } } o.breed = fine && xs > 1000 && xs < 1800;
      /* 좋은 새끼끼리 여섯 세대: 조금씩 좋아지되 끝없이 세지지 않는다 */
      const q = d => sum(d.g) - sum(SP[0].g); let P = [makeDino(0, 12), makeDino(0, 12)]; const g0 = q(P[0]); for (let n = 0; n < 6; n++) P = Array.from({ length: 6 }, () => ({ sp: 0, g: breedEgg(P[0], P[1]).g, lv: 12 })).sort((x, y) => q(y) - q(x)).slice(0, 2); o.gen = q(P[0]) > g0 - .02 && q(P[0]) <= .92 && gradeOf(P[0]) === 'S';
      /* 화면을 눌러 짝짓기, 품기, 깨우기 */
      p.ranch = [a, b]; p.gold = 5000; UI.acts.ranchBack(); $('[data-a=nest]').click(); const card = u => $(`[data-a=mate][data-v="${u}"]`).click(); card(a.u); o.dis = !$('[data-a=breed]'); card(b.u); const gold = p.gold; $('[data-a=breed]').click(); o.paid = gold - p.gold === 150 + 25 * 24 && p.eggs.length === 1 && p.eggs[0].w === NEST.need;
      p.eggs[0].sp = 3; p.eggs[0].x = 'frost'; o.save = JSON.stringify(copy().eggs) === JSON.stringify(p.eggs); Nest.hatch(0); o.early = p.eggs.length === 1; let wins = 0; while (p.eggs[0].w > 0 && wins++ < 50) Game.afterBattle('win', { beat: [], tamed: [] }); o.wins = wins;
      UI.menu('team'); o.dot = !!$('#tabs [data-v=team] > i'); $('[data-a=hatch]').click(); const k = p.team.at(-1); o.hatch = !p.eggs.length && p.team.length === 2 && k.lv === 1 && k.sp === 3 && k.x === 'frost' && p.dex[3] === 2; k.lv = 5; o.skill = dinoSkills(k).includes('frost');
      /* 각성 */
      const d = p.team[0]; d.lv = 14; p.gold = 1e6; p.bag.dust = 100; Nest.awake(d.u); o.low = !d.aw; d.lv = 50; const before = dinoStat(d), g = p.gold; for (let i = 0; i < 5; i++) Nest.awake(d.u); const after = dinoStat(d); o.awake = d.aw === 3 && p.bag.dust === 59 && g - p.gold === 16100 && Math.abs(after.atk / before.atk - 1.24) < .02 && d.hp === after.hp; const s2 = copy(); o.save2 = s2.team[0].aw === 3 && s2.team[0].hp === after.hp && s2.team[1].x === 'frost';
      /* 놓아주기 */
      const dust = p.bag.dust; Nest.free(a.u); UI.acts.askN(); o.keep = p.ranch.includes(a); Nest.free(a.u); UI.acts.askY(); o.free = !p.ranch.includes(a) && p.bag.dust === dust + 2; Nest.free(d.u); o.mine = $('#ask').hidden && p.team.includes(d);
      /* 이상한 기록 */
      const e = Game.sanitize({ ...JSON.parse(JSON.stringify(p)), eggs: [{ sp: 999, g: ['x'], w: -5, x: 'constructor' }, null, 3, {}, {}], team: [{ ...d, aw: 99, x: 'm_fire' }, { ...k, x: 'ram' }] }); o.evil = !!e && e.eggs.length === 3 && e.eggs.every(x => SP[x.sp] && x.g.every(Number.isFinite) && x.w >= 0 && x.w <= 100 && !x.x) && e.team[0].aw === 3 && !e.team[0].x && !e.team[1].x;
      /* 달빛가루는 팔지 않는다 */
      UI.S = SHOPS[2]; UI.s_general(); const n = p.bag.dust; UI.buy('dust', 1); o.shop = !$('[data-a=buyi][data-v=dust]') && count('[data-a=buyi]') === 6 && p.bag.dust === n; UI.close();
      /* 전투에 나가면 각성한 만큼 기운을 더 갖고 시작한다 */
      Game.enter('field', ZONES.field.spawn); Game.startBattle({ sp: 0, lv: 3 }); const u = Battle.units.find(u => u.d === d); o.fight = u.en === 5 && u.aw === 3 && Battle.units.filter(u => u.foe).every(u => !u.aw && u.en === 2); return o;
    }); await quit(g.p); ok(r.breed, '짝짓기 2000번: 정해진 성장률과 기술만 나옴'); ok(r.gen, '세대를 거치면 좋아지되 한도가 있음'); ok(r.dis && r.paid, '두 마리를 골라야 짝지을 수 있고 값을 치름'); ok(r.early && r.wins > 5 && r.wins < 25, '이기면 알이 따뜻해짐', `${r.wins}번`); ok(r.dot && r.hatch && r.skill, '깨우면 물려받은 기술을 가진 새끼가 나옴', [r.dot, r.hatch, r.skill].join()); ok(r.low && r.awake, '각성 세 단계: 레벨·재료·능력치'); ok(r.save && r.save2, '알·각성·기술이 저장됨', [r.save, r.save2].join()); ok(r.keep && r.free && r.mine, '놓아주기는 물어본 뒤에만, 우리의 공룡만'); ok(r.evil, '이상한 기록은 걸러 냄'); ok(r.shop, '달빛가루는 팔지 않음'); ok(r.fight, '각성한 만큼 기운을 더 갖고 싸움'); ok(!g.err.length, '오류 없음', g.err[0]); await g.close();
  },
  async boss() {
    const g = await open(), { p, step, until } = g; const r = await p.evaluate(async () => {
      UI.show('#title', false); const o = {}, P = Game.p = Game.fresh(1, '나래'); P.stats.talk = 1; P.quest = 3; P.lv = 14; P.team = [makeDino(8, 13), makeDino(3, 13), makeDino(12, 13)]; Game.healAll(); P.opt.auto = true; P.opt.notime = true; const draw = R.render; R.render = () => { };
      const stop = () => { Battle.waits.length = 0; Battle.done = 'x'; Battle.close(); UI.cmdDone = null; Game.st = 'play'; }, pump = async n => { for (let i = 0; i < n && Battle.on; i++) { for (const w of Battle.waits.splice(0)) { w.fn && w.fn(1); w.r(); } for (let k = 0; k < 14; k++) await 0; if (i % 40 === 0) await new Promise(r => setTimeout(r)); } };
      const start = (i, lv) => { const z = ['field', 'mount', 'snow'][i]; if (World.id !== z) { World.load(z); Game.enter(z, ZONES[z].spawn); } Game.healAll(); P.hp = heroStat(P).hp; Game.startBattle({ sp: World.Z.lord.sp, lv: lv || World.Z.lord.lv, lord: { i, ...World.Z.lord } }); Battle.waits.length = 0; return Boss.of(Battle); };
      /* 세 우두머리 모두 큰 공격은 반드시 예고 다음 차례에만 나온다 */
      const ex = Boss.exec, seq = [[], [], []]; o.order = true; UI.battleResult = async () => { }; const keep = Game.afterBattle; Game.afterBattle = () => { };
      for (let i = 0; i < 3; i++) for (let n = 0; n < 3; n++) { let was = false; Boss.exec = function (b, u, a) { seq[i].push(a.k); if (a.k === 'big' && !was) o.order = false; if (a.k !== 'call') was = a.k === 'charge'; return ex.call(this, b, u, a).then(() => { if (!n && u.charge) u.charge.need = 1e9; /* 한 번은 끊지 못하게 해 큰 공격까지 본다 */ }); }; P.lords = [0, 0, 0]; Game.healAll(); start(i); for (const x of Battle.units) x.hp = x.st.hp = x.st.hp * (x.foe ? 1 : 3); Battle.fled = false; Battle.waits.push({ t: 0, r: () => { } }); Battle.run().catch(() => { }); await pump(500); if (Battle.on) stop(); }
      Boss.exec = ex; o.big = seq.every(s => s.includes('charge') && s.includes('big')); P.lords = [0, 0, 0]; P.team.length = 3; P.lv = 14;
      /* 끊기: 필요한 만큼 때리면 쉬고 약해진다 */
      let u = start(1); Boss.setHeat(u, 5); const hot = u.st.atk > u.atk0; u.charge = { need: 100, got: 0, t: null }; Boss.press(Battle, u, 60, 1); const still = !!u.charge; Boss.press(Battle, u, 30, 1.3); o.snap = hot && still && !u.charge && u.stun === 1 && u.buf.def.v < 1 && u.heat === 0 && u.st.atk === u.atk0; stop();
      /* 방어하면 큰 공격이 절반보다 덜 아프다 */
      const dmg = async guard => { let sum = 0; for (let n = 0; n < 24; n++) { const B = start(0), t = Battle.units[0]; t.hp = t.st.hp = 99999; t.guard = guard; B.charge = { need: 1e9, got: 0, t }; const e = Boss.exec(Battle, B, { k: 'big' }); await pump(12); await e; sum += 99999 - t.hp; stop(); } return sum / 24; }, open_ = await dmg(false), shut = await dmg(true); o.guard = shut < open_ * .45 && shut > 0; o.gv = [Math.round(open_), Math.round(shut)];
      /* 얼음 갑옷: 피해를 줄이고, 불에는 두 배로 깎이며, 깨진 뒤에는 그대로 맞는다 */
      u = start(2); const n0 = u.shell; const s1 = Boss.soak(Battle, u, 100, 'leaf'), n1 = u.shell; Boss.soak(Battle, u, 100, 'fire'); const n2 = u.shell; while (u.shell) Boss.soak(Battle, u, 1, 'leaf'); o.shell = n0 === LORDS[2].shell && s1 === 45 && n1 === n0 - 1 && n2 === n0 - 3 && Boss.soak(Battle, u, 100, 'leaf') === 100; stop();
      /* 무리를 다시 부른다 */
      u = start(0); const pals = Battle.units.filter(x => x.foe && !x.lord); for (const x of pals) { x.hp = 0; x.gone = true; } const c = Boss.exec(Battle, u, { k: 'call' }); await pump(12); await c; o.call = pals.length === 2 && pals.every(x => x.hp > 0 && !x.gone) && Battle.E().length === 3; stop();
      /* 난이도: 설정에서 바꾸면 상대만 달라지고 저장된다 */
      const hp = []; UI.menu('set'); for (let i = 0; i < 3; i++) { $('[data-a=hard]').click(); UI.close(); u = start(0); hp[P.hard] = [u.st.hp, Battle.units[0].st.hp]; stop(); UI.menu('set'); } UI.close(); o.hard = P.hard === 1 && hp[0][0] < hp[1][0] && hp[1][0] < hp[2][0] && hp[0][1] === hp[2][1]; P.hard = 2; o.save = Game.sanitize(JSON.parse(JSON.stringify(P))).hard === 2 && Game.sanitize({ ...JSON.parse(JSON.stringify(P)), hard: 'x' }).hard === 1 && Game.sanitize({ ...JSON.parse(JSON.stringify(P)), hard: undefined }).hard === 1; P.hard = 1;
      /* 달그림자: 달이 돌아온 뒤에만, 정해진 레벨로 나타나고 공룡을 또 주지 않는다 */
      const lord = () => { Game.enter('field', ZONES.field.spawn); return Game.wild.find(w => w.lord); }; World.load('field'); P.lords = [1, 0, 0]; P.quest = 5; o.none = !lord(); P.quest = MOON_Q; P.lords = [1, 1, 1]; const w = lord(); o.echo = !!w && w.lv === ECHO[0] && w.lord.echo === true; Game.startBattle(w); Battle.waits.length = 0; const have = P.team.length + P.ranch.length; for (const x of Battle.units) if (x.foe) x.hp = 0; const f = Battle.finish('win'); await pump(20); await f; o.once = P.team.length + P.ranch.length === have && (P.bag.dust || 0) >= DUST.lord; if (Battle.on) stop();
      Game.afterBattle = keep; R.render = draw; P.opt.auto = false; P.quest = 3; P.lords = [0, 0, 0]; Game.healAll(); World.load('field'); Game.enter('field', ZONES.field.spawn); Game.startBattle({ sp: 9, lv: 14, lord: { i: 0, ...World.Z.lord } }); Battle.units.forEach(u => { u.ct = u.hero ? 0 : 9999; }); return o;
    }); await until(() => !!UI.cmdDone); const ui = await p.evaluate(() => { const u = Boss.of(Battle), h = Battle.units[0]; u.charge = { need: 100, got: 40, t: h }; UI.battleTags(); const a = Boss.tip(Battle, h); UI.acts.bback(); return { tip: $('#cmd .tip.warn')?.textContent || '', bar: !!$('#cmd .tip.warn .bar'), tag: $('#tags').textContent.includes('위험') && $('#boss').textContent.includes('끊기 40%') && !$('#boss').hidden, a: !!a }; }); await quit(p);
    ok(r.order && r.big, '큰 공격은 언제나 예고한 다음에만 나옴'); ok(r.snap, '몰아치면 큰 공격이 끊기고 우두머리가 지침'); ok(r.guard, '방어하면 큰 공격을 버팀', r.gv.join(' → ')); ok(r.shell, '얼음 갑옷은 맞을수록, 불에는 더 빨리 깨짐'); ok(r.call, '알로사우란이 쓰러진 무리를 다시 부름'); ok(r.hard && r.save, '난이도를 바꾸면 상대만 달라지고 저장됨'); ok(r.none && r.echo && r.once, '달그림자는 달이 돌아온 뒤에만', [r.none, r.echo, r.once].join()); ok(ui.tip.includes('이쪽을') && ui.bar && ui.tag, '큰 공격 준비를 화면에서 알려 줌', ui.tip); ok(!g.err.length, '오류 없음', g.err[0]); await g.close(); void step;
  },
  async balance() {
    const g = await open(), r = await g.p.evaluate(async () => {
      UI.battleResult = async l => { window.LG = l; }; for (const k of ['battleTags', 'pop', 'banner', 'toast', 'battleOrder', 'talk', 'bond', 'rideBtn']) UI[k] = () => { }; drawModel = () => { }; animate = () => { }; Game.go = async () => { }; World.load('field'); World.load = id => { World.Z = ZONES[id]; World.Z.id = World.id = id; }; World.buildArena = () => { };
      const fight = async w => { Game.startBattle(w); let n = 0; while (Battle.on && n++ < 9000) { for (const w of Battle.waits.splice(0)) { w.fn && w.fn(1); w.r(); } for (let i = 0; i < 14; i++) await 0; if (n % 50 === 0) await new Promise(r => setTimeout(r)); } return LG.res === 'win'; }, out = [];
      for (const k in WTYPE) { const row = [WTYPE[k].n]; for (const [lv, z, sp, i, t] of [[13, 'field', 9, 0, 2], [25, 'mount', 19, 1, 4], [37, 'snow', 29, 2, 5]]) { World.load(z); let w = 0; for (let r = 0; r < 10; r++) { const p = Game.p = Game.fresh(1, 't'); Object.assign(p, { lv, quest: 8, ended: true, pts: { atk: lv, def: lv - 2, spd: 0, hp: 0 }, eq: { w: `w${t}-${k}`, a: 'a' + t, c: null } }); p.stats.talk = 1; p.opt.auto = true; p.team = [0, 1, 2].map(() => makeDino(pick(SP.filter(s => s.z === z && s.w > 4)).id, lv - 1)); Game.healAll(); Game.st = 'play'; Object.assign(Game, { pc: { x: 0, z: 0, y: 0, ry: 0 }, npcs: [], pens: [], wild: [] }); if (await fight({ sp, lv: World.Z.lord.lv, lord: { i, ...World.Z.lord } })) w++; } row.push(w); } out.push(row); } return out;
    }); for (const [n, ...w] of r) ok(w.every(x => x >= 2), `${n}: 우두머리 승률 ${w.map(x => x * 10 + '%').join(' / ')}`); /* 권장 레벨의 자동 전투는 이길 만하되 거저 이기지는 않아야 한다 */ for (let i = 1; i < 4; i++) { const a = r.reduce((s, x) => s + x[i], 0) / r.length * 10; ok(a >= 45 && a <= 93, `${['들판', '산지', '설원'][i - 1]} 우두머리 전체 승률`, Math.round(a) + '%'); } await g.close();
  }
};
const sort = o => o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map(k => [k, sort(o[k])])) : Array.isArray(o) ? o.map(sort) : o;
const foeHp = p => p.evaluate(() => Battle.units.filter(u => u.foe).reduce((a, u) => a + u.hp, 0));
const quit = p => p.evaluate(() => { Battle.waits.length = 0; Battle.done = 'x'; Battle.close(); UI.cmdDone = null; });
try { for (const k of want) { if (!T[k]) { console.error('없는 검사:', k); bad++; continue; } console.log(`[${k}]`); await T[k](); } } catch (e) { bad++; console.error(e); } finally { await br.close(); srv.close(); }
console.log(bad ? `\n실패 ${bad}건` : '\n모두 통과'); process.exit(bad ? 1 : 0);
