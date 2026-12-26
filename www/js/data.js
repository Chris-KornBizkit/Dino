'use strict';
/* 게임 데이터와 계산식. 밸런스는 이 파일만 고치면 바뀐다 */
const ELEM = { leaf: { n: '잎', c: '#5dbb35', beats: 'rock' }, rock: { n: '돌', c: '#b9813f', beats: 'fire' }, fire: { n: '불', c: '#f0592b', beats: 'ice' }, ice: { n: '눈', c: '#3ba4ee', beats: 'leaf' } };
const elemMul = (a, d) => ELEM[a].beats === d ? 1.3 : ELEM[d].beats === a ? .78 : 1;

/* 기술: pw 위력 · cost 기운 · t(대상) one/all/self/ally/party */
const SKILLS = {
  bite: { n: '깊이 물기', cost: 2, pw: 1.55, t: 'one', d: '한 마리를 강하게 문다' },
  ram: { n: '들이받기', cost: 2, pw: 1.4, t: 'one', stun: .3, d: '30% 확률로 기절' },
  tail: { n: '꼬리 휩쓸기', cost: 3, pw: .85, t: 'all', d: '적 전체 공격' },
  swift: { n: '연속 할퀴기', cost: 2, pw: .6, hits: 3, t: 'one', d: '세 번 빠르게 공격' },
  shell: { n: '단단해지기', cost: 2, t: 'self', buff: { def: 1.6 }, turns: 3, d: '방어력 상승 3턴' },
  roar: { n: '우렁찬 포효', cost: 3, t: 'party', buff: { atk: 1.3 }, turns: 3, d: '아군 공격력 상승 3턴' },
  gust: { n: '돌개바람', cost: 3, pw: .8, t: 'all', slow: .5, d: '적 전체 공격, 느려짐' },
  ember: { n: '불씨 뿜기', far: 'fire', cost: 3, pw: 1.35, t: 'one', burn: .7, d: '높은 확률로 화상' },
  frost: { n: '서리 숨결', cost: 3, pw: .75, t: 'all', stun: .18, d: '적 전체 공격, 얼어붙음' },
  quake: { n: '땅울림', cost: 4, pw: 1.15, t: 'all', stun: .15, d: '적 전체를 뒤흔든다' },
  sprout: { n: '새잎 노래', cost: 3, t: 'party', heal: .24, d: '아군 전체 회복' },
  crush: { n: '으스러뜨리기', cost: 4, pw: 2.3, t: 'one', d: '아주 강력한 일격' },
  /* 사람 전용 */
  h_wall: { n: '방패 세우기', cost: 2, t: 'party', buff: { def: 1.45 }, turns: 3, d: '아군 방어력 상승 3턴' },
  h_pierce: { n: '꿰뚫는 창', cost: 2, pw: 1.7, t: 'one', d: '한 마리에게 큰 피해' },
  h_lull: { n: '자장가', cost: 3, pw: .45, t: 'all', stun: .4, d: '적 전체를 재운다' },
  h_herb: { n: '약초 뿌리기', cost: 2, t: 'party', heal: .3, d: '아군 전체 회복' },
  /* 무기를 들면 쓸 수 있는 기술 */
  w_sword: { n: '반달 베기', cost: 2, pw: .95, t: 'all', d: '적 전체를 크게 베어 낸다' }, w_spear: { n: '바위 꿰뚫기', cost: 2, pw: 1.75, t: 'one', pierce: .5, d: '방어의 절반을 무시한다' }, w_axe: { n: '대지 가르기', cost: 3, pw: 2.25, t: 'one', stun: .25, d: '묵직한 일격, 25% 기절' }, w_bow: { n: '화살비', cost: 3, pw: 1, t: 'all', d: '하늘에서 화살이 쏟아진다' },
  w_boomerang: { n: '되돌이 회오리', cost: 3, pw: .62, hits: 2, t: 'all', d: '가면서 한 번, 오면서 한 번' }, w_club: { n: '땅 흔들기', cost: 3, pw: .8, t: 'all', stun: .3, d: '적 전체 공격, 30% 기절' }, w_twin: { n: '그림자 난무', cost: 3, pw: .52, hits: 5, t: 'one', d: '다섯 번 몰아친다' }, w_sling: { n: '연속 돌팔매', cost: 2, pw: .62, hits: 3, t: 'one', d: '돌 세 개를 잇달아 날린다' }, w_flute: { n: '치유의 가락', cost: 3, t: 'party', heal: .28, d: '아군 전체 회복' },
  m_fire: { n: '불기둥', cost: 3, pw: 1.75, t: 'one', el: 'fire', burn: .8, pierce: .4, d: '불 마법. 높은 확률로 화상' }, m_ice: { n: '얼음 폭풍', cost: 3, pw: .95, t: 'all', el: 'ice', slow: .6, pierce: .4, d: '눈 마법. 적 전체, 느려짐' }, m_bolt: { n: '벼락', cost: 4, pw: 2.2, t: 'one', el: 'rock', stun: .4, pierce: .6, bolt: 1, d: '하늘의 창. 40% 기절' },
  h_rain: { n: '돌팔매 소나기', cost: 3, pw: .95, t: 'all', d: '적 전체 공격' }
};

/* 공룡 31종. 새 공룡은 맨 뒤에만 더한다. g = [공격, 방어, 순발, 체력] 레벨당 성장률 (공·방·순 합 4.5~5.3, 체력 9.5~12) */
const SP = [
  { n: '프로토케라', z: 'field', e: 'leaf', g: [1.6, 1.7, 1.2, 10.4], sk: ['ram', 'sprout'], w: 10, b: 'quad', c: ['#7fae4c', '#e9e2b0', '#3e6d35'], pat: 'spot', s: .8, head: 'beak', frill: .55, d: '완두콩 냄새가 나는 온순한 초식 공룡. 겁이 나면 몸을 둥글게 만다.' },
  { n: '콤프소니쿠스', z: 'field', e: 'leaf', g: [1.5, .9, 2.1, 9.5], sk: ['swift', 'gust'], w: 10, b: 'biped', c: ['#e0b13c', '#fbf0c9', '#7a4a1e'], pat: 'stripe', s: .66, head: 'maw', hl: .75, neck: 1.15, leg: 1.1, d: '누구든 뒤를 졸졸 따라다닌다. 발이 빨라 먼저 도착해 기다리기도 한다.' },
  { n: '카마라돈', z: 'field', e: 'leaf', g: [1.3, 1.9, 1.3, 12], sk: ['tail', 'shell'], w: 9, b: 'quad', c: ['#6fa9a0', '#e5efd9', '#33665f'], pat: 'spot', s: .85, head: 'round', neckUp: .9, bulk: 1.05, d: '걸을 때마다 통통 소리가 난다. 체력 성장이 가장 뛰어난 종 가운데 하나.' },
  { n: '파키케팔론', z: 'field', e: 'rock', g: [2.3, 1.5, .9, 10.2], sk: ['ram', 'crush'], w: 8, b: 'biped', c: ['#b57a4a', '#f0dcb4', '#5d3a26'], pat: 'saddle', s: .85, head: 'dome', d: '바위만 보면 머리를 박는다. 마을 돌담이 자주 무너지는 이유.' },
  { n: '파라사우로프', z: 'field', e: 'fire', g: [1.5, 1.6, 1.5, 11], sk: ['ember', 'roar'], w: 8, b: 'biped', c: ['#d9734e', '#fbe0b8', '#8a2f3b'], pat: 'saddle', s: 1, head: 'duck', crest: 'tube', bulk: 1.1, d: '저녁이면 볏으로 나팔 소리를 낸다. 그 소리에 마을 등불이 켜진다.' },
  { n: '벨로카랍토르', z: 'field', e: 'leaf', g: [2.3, .8, 1.8, 9.6], sk: ['swift', 'bite'], w: 6, b: 'biped', c: ['#3f7f6a', '#efe6c4', '#f08a32'], pat: 'stripe', s: .85, head: 'maw', feather: 1, claw: 1, leg: 1.1, d: '화려한 팔깃을 펼쳐 춤추다 순식간에 달려든다.' },
  { n: '스테고사울', z: 'field', e: 'leaf', g: [1.7, 2.3, .7, 11.4], sk: ['tail', 'sprout'], w: 7, b: 'quad', c: ['#8a9a45', '#f1e8bd', '#4c8a38'], pat: 'none', s: 1, head: 'beak', small: 1, plates: 'leaf', arch: 1, tailSpike: 1, d: '등에 난 잎판으로 햇볕을 모은다. 봄이면 잎판에 꽃이 핀다.' },
  { n: '프테라노스', z: 'field', e: 'leaf', g: [1.7, .9, 2.2, 9.5], sk: ['gust', 'swift'], w: 6, b: 'flyer', c: ['#5b8fc0', '#f3eedb', '#f2c14e'], pat: 'none', s: .9, crest: 'fin', d: '바람을 타고 하루 종일 내려오지 않는다. 아이들이 연으로 착각한다.' },
  { n: '트리케라토스', z: 'field', e: 'rock', g: [2, 2.3, .7, 11.2], sk: ['ram', 'shell'], w: 4, b: 'quad', c: ['#7d6a8e', '#e9dccb', '#d95d4a'], pat: 'none', s: 1.1, head: 'beak', frill: 1, horns: 3, bulk: 1.12, d: '무리의 맨 앞에 서는 우직한 대장. 물러서는 법을 모른다.' },
  { n: '알로사우란', z: 'field', e: 'leaf', g: [2.5, 1.5, 1.1, 11], sk: ['bite', 'roar', 'crush'], w: 1.5, b: 'biped', c: ['#4c7a3a', '#dfe3a6', '#20402a'], pat: 'stripe', s: 1.25, head: 'maw', hl: 1.35, bulk: 1.25, big: 1, brow: 1, d: '들판의 주인. 웃는 얼굴처럼 보이지만 웃는 것이 아니다.' },
  { n: '사이카노스', z: 'mount', e: 'rock', g: [1.3, 2.7, .6, 11.6], sk: ['shell', 'ram'], w: 10, b: 'quad', c: ['#a08a72', '#e4d5bb', '#6b594a'], pat: 'none', s: .82, head: 'beak', armor: 1, low: 1, d: '등에 자갈을 붙여 갑옷으로 쓴다. 비 오는 날이면 반짝거린다.' },
  { n: '딜로포사르', z: 'mount', e: 'fire', g: [2.1, .9, 1.7, 9.6], sk: ['ember', 'swift'], w: 10, b: 'biped', c: ['#e4622c', '#ffe0a0', '#7b1f1a'], pat: 'stripe', s: .7, head: 'maw', hl: .8, spikes: 1, glow: 1, d: '재채기를 하면 불꽃이 튄다. 추운 밤에 인기가 많다.' },
  { n: '데이노니쿠아', z: 'mount', e: 'rock', g: [2.4, .9, 1.6, 9.8], sk: ['swift', 'crush'], w: 7, b: 'biped', c: ['#8d8a94', '#e8dfd2', '#c4452f'], pat: 'saddle', s: .92, head: 'maw', claw: 1, spikes: 1, leg: 1.12, d: '깎아지른 절벽을 평지처럼 뛰어다닌다.' },
  { n: '케찰코아토', z: 'mount', e: 'fire', g: [1.9, .9, 2.1, 9.7], sk: ['gust', 'ember'], w: 7, b: 'flyer', c: ['#b8473a', '#f7d9a8', '#3b2630'], pat: 'none', s: 1, crest: 'long', d: '뜨거운 상승 기류를 타고 협곡을 순찰한다.' },
  { n: '스티라코스', z: 'mount', e: 'rock', g: [2.2, 2, .7, 11], sk: ['ram', 'roar'], w: 7, b: 'quad', c: ['#c08a3e', '#f2e2b8', '#5a3b2a'], pat: 'saddle', s: 1.02, head: 'beak', frill: .85, horns: 1, frillSpike: 1, d: '콧등의 외뿔이 쇠처럼 단단하다. 해마다 바위에 갈아 날을 세운다.' },
  { n: '스피노사르', z: 'mount', e: 'rock', g: [2.4, 1.5, 1, 10.8], sk: ['bite', 'tail'], w: 5, b: 'biped', c: ['#5f7a86', '#e7dfca', '#d98a34'], pat: 'none', s: 1.12, head: 'maw', hl: 1.45, hh: .8, sail: 1, d: '등의 돛을 펼치면 멀리서는 바위산처럼 보인다.' },
  { n: '안킬로사울', z: 'mount', e: 'rock', g: [1.8, 2.7, .5, 12], sk: ['shell', 'quake'], w: 4, b: 'quad', c: ['#756b5c', '#cfc0a2', '#b6552f'], pat: 'none', s: 1.08, head: 'beak', armor: 1, low: 1, club: 1, d: '방어 성장의 정점. 꼬리 한 번에 바위가 가루가 된다.' },
  { n: '브라키오돈', z: 'mount', e: 'leaf', g: [1.6, 2.3, .9, 12], sk: ['quake', 'sprout'], w: 4, b: 'quad', c: ['#6d8b5e', '#e3dfba', '#3f5a48'], pat: 'spot', s: 1.2, head: 'round', neckUp: 1.7, bulk: 1.05, d: '한 걸음마다 메아리가 세 번 돌아온다.' },
  { n: '켄트로사울', z: 'mount', e: 'fire', g: [2.1, 2, .8, 11.1], sk: ['tail', 'ember'], w: 6, b: 'quad', c: ['#a8412f', '#f0c98c', '#3a2226'], pat: 'none', s: 1, head: 'beak', small: 1, plates: 'spike', arch: 1, tailSpike: 1, d: '화가 나면 등가시가 벌겋게 달아오른다.' },
  { n: '티라노사르', z: 'mount', e: 'fire', g: [2.7, 1.6, .9, 11.4], sk: ['ember', 'bite', 'crush'], w: 1.2, b: 'biped', c: ['#4a2f33', '#ff9a3c', '#ff5a1f'], pat: 'crack', s: 1.35, head: 'maw', hl: 1.4, bulk: 1.32, big: 1, brow: 1, horns: 2, glow: 1, d: '산지의 주인. 숨을 쉴 때마다 목 안쪽이 용암처럼 빛난다.' },
  { n: '렙토케라', z: 'snow', e: 'ice', g: [1.4, 1.6, 1.7, 10.5], sk: ['frost', 'sprout'], w: 10, b: 'quad', c: ['#eaf1f6', '#ffffff', '#8fb6d6'], pat: 'spot', s: .78, head: 'beak', frill: .5, wool: 1, d: '온몸이 솜털로 덮였다. 눈밭에 누우면 아무도 찾지 못한다.' },
  { n: '유타랍토라', z: 'snow', e: 'ice', g: [2.3, .9, 1.9, 9.8], sk: ['swift', 'frost'], w: 8, b: 'biped', c: ['#7fa8cf', '#f4f8fb', '#3b4f8f'], pat: 'stripe', s: .9, head: 'maw', feather: 1, claw: 1, leg: 1.1, d: '깃털 끝에 맺힌 서리가 달릴 때마다 방울 소리를 낸다.' },
  { n: '람베오사르', z: 'snow', e: 'ice', g: [1.6, 1.8, 1.6, 11.2], sk: ['gust', 'roar'], w: 8, b: 'biped', c: ['#5f8fa3', '#eef4ee', '#e88f6a'], pat: 'saddle', s: 1, head: 'duck', crest: 'fan', bulk: 1.12, d: '얼음 위에서 빙글빙글 도는 것이 취미. 어지러움을 모른다.' },
  { n: '화양고사르', z: 'snow', e: 'ice', g: [1.9, 2.4, .7, 11.5], sk: ['tail', 'frost'], w: 7, b: 'quad', c: ['#556b8c', '#d9e6ee', '#9fe0f2'], pat: 'none', s: 1.02, head: 'beak', small: 1, plates: 'ice', arch: 1, tailSpike: 1, d: '등의 고드름은 여름에도 녹지 않는다.' },
  { n: '파키리노스', z: 'snow', e: 'rock', g: [2.1, 2.3, .7, 11.7], sk: ['ram', 'shell'], w: 6, b: 'quad', c: ['#8a5f43', '#e9d3b4', '#4a3128'], pat: 'none', s: 1.1, head: 'beak', frill: .9, horns: 3, wool: 1, bulk: 1.12, d: '털이 눈을 가려 앞을 잘 못 본다. 그래서 일단 들이받는다.' },
  { n: '닉토사르', z: 'snow', e: 'ice', g: [1.9, 1, 2.3, 9.8], sk: ['gust', 'frost'], w: 6, b: 'flyer', c: ['#e6edf3', '#ffffff', '#5a78b8'], pat: 'none', s: 1.02, crest: 'fin', d: '눈보라 속을 소리 없이 난다. 순발력 성장이 가장 높다.' },
  { n: '에우오플론', z: 'snow', e: 'ice', g: [1.9, 2.8, .5, 12], sk: ['shell', 'quake'], w: 4, b: 'quad', c: ['#6b8fae', '#e3eef4', '#c9f0fa'], pat: 'none', s: 1.1, head: 'beak', armor: 1, low: 1, club: 1, d: '얼음 갑옷 안쪽은 의외로 따뜻해 작은 동물이 숨어 산다.' },
  { n: '마멘키사르', z: 'snow', e: 'ice', g: [1.7, 2.1, 1.3, 12], sk: ['frost', 'sprout'], w: 3.5, b: 'quad', c: ['#54609c', '#dfe0f5', '#f5e39a'], pat: 'spot', s: 1.22, head: 'round', neckUp: 1.8, glow: 1, d: '긴 목에 달빛 무늬가 새겨져 밤길을 밝힌다.' },
  { n: '유티라노스', z: 'snow', e: 'ice', g: [2.6, 1.3, 1.4, 11], sk: ['bite', 'frost'], w: 3, b: 'biped', c: ['#cfdbe4', '#ffffff', '#46587a'], pat: 'stripe', s: 1.2, head: 'maw', hl: 1.3, bulk: 1.2, big: 1, brow: 1, wool: 1, d: '눈보라를 등에 업고 사냥한다. 발자국이 눈에 곧 덮인다.' },
  { n: '아크로칸토스', z: 'snow', e: 'ice', g: [2.5, 1.6, 1.2, 12], sk: ['frost', 'roar', 'crush'], w: 1, b: 'biped', c: ['#2f3f78', '#b9f3e0', '#5fe0c0'], pat: 'crack', s: 1.4, head: 'maw', hl: 1.4, bulk: 1.28, big: 1, brow: 1, sail: 1, glow: 1, d: '설원의 주인. 등의 돛에 밤하늘의 오로라가 흐른다.' },
  { n: '메갈로사르', z: 'field', e: 'leaf', g: [2.2, 1.6, 1.4, 11.6], sk: ['bite', 'tail', 'roar'], w: 2, b: 'biped', c: ['#1f9f9a', '#f3e2b4', '#173f63'], acc: '#f27a2a', pat: 'stripe', s: 1.18, head: 'maw', hl: 1.3, bulk: 1.2, big: 1, grin: 1, plates: 'crest', d: '세상에서 가장 먼저 이름을 얻은 공룡. 강가에 서서 누가 불러 주기를 웃으며 기다린다.' }
].map((s, i) => ({ id: i, ...s }));

/* 순서는 기록에 남는 번호라 바꾸지 않는다. 고르는 화면의 순서는 HERO_SHOW. look.bk 는 Blender 로 빚은 몸, look.face 는 얼굴(머리 가운데서 잰 눈·눈썹·입 자리와 크기) */
const HERO = [
  { id: 'bau', n: '바우', job: '방패꾼', g: [1.7, 2.3, .9, 12], sk: ['h_wall', 'ram'], wp: 'club', wn: '몽둥이', perk: '받는 피해 10% 감소', d: '산처럼 든든한 앞줄 지킴이', look: { skin: '#c98a5e', hair: '#2c2320', cloth: '#a5492f', fur: '#e8d9b8', trim: '#c9a050', iris: '#7a4a22', stub: 1, mark: '#d8c79a', mk: 2, hs: 'short', w: 1.13, cape: 1, bk: 'strong', face: { ex: .069, ey: .0, ew: .037, eh: .037, ir: .74, iris: '#6a3d1a', by: .062, bw: .047, bt: .021, br: -.1, my: -.07, mw: .044, mh: .03, ba: .3 } } },
  { id: 'narae', n: '나래', job: '창잡이', g: [2.5, 1.2, 1.4, 10.4], sk: ['h_pierce', 'bite'], wp: 'spear', wn: '창', perk: '치명타 확률 +10%', d: '한 점을 노리는 매서운 공격수', look: { skin: '#e8b48c', hair: '#8c3323', cloth: '#2f6f73', fur: '#f0e6d2', trim: '#e9a13a', iris: '#4f7f5a', f: 1, mark: '#c23f2c', mk: 0, hs: 'tail', w: .93, bk: 'lady', face: { ex: .068, ey: .004, ew: .042, eh: .044, ir: .74, tilt: .13, iris: '#2f8f74', lash: 1.5, wing: 1.4, by: .077, bw: .038, bt: .0085, br: -.06, lip: '#d8505a', my: -.074, mw: .029, mh: 0, ba: .36 } } },
  { id: 'sori', n: '소리', job: '피리꾼', g: [1.6, 1.4, 1.9, 10], sk: ['h_lull', 'roar'], wp: 'flute', wn: '피리봉', perk: '길들이기 성공률 +25%', d: '공룡의 마음을 여는 연주자', look: { skin: '#f0c7a0', hair: '#3b3560', cloth: '#7a5aa0', fur: '#f5efe4', trim: '#f2c94c', iris: '#6a4fa8', f: 1, mark: '#f2c94c', mk: 0, hs: 'bob', w: .9, bk: 'girl', face: { ex: .072, ey: .002, ew: .046, eh: .056, ir: .77, iris: '#8455cc', lash: 1.2, wing: 1, by: .087, bw: .034, bt: .0085, br: .04, my: -.079, mw: .039, mh: .042, ba: .6 } } },
  { id: 'daon', n: '다온', job: '약초꾼', g: [1.4, 1.8, 1.6, 11.2], sk: ['h_herb', 'sprout'], wp: 'staff', wn: '지팡이', perk: '회복 기술 효과 +25%', d: '오래 버티게 해 주는 치유사', look: { skin: '#a8714a', hair: '#e6d3a3', cloth: '#5f8f43', fur: '#efe3c6', trim: '#d8a24a', iris: '#a8742c', f: 1, mark: '#f4ead0', mk: 3, hs: 'braid', w: .92, bk: 'maid', face: { ex: .07, ey: .002, ew: .044, eh: .05, ir: .76, tilt: .04, iris: '#c0802a', lash: 1.25, wing: 1, by: .08, bw: .036, bt: .009, br: .05, brow: '#7a4c20', my: -.076, mw: .034, mh: .024, ba: .5 } } },
  { id: 'solgae', n: '솔개', job: '돌팔매꾼', g: [2, 1.1, 2.2, 9.6], sk: ['h_rain', 'swift'], wp: 'sling', wn: '돌팔매', perk: '회피 확률 +8%', d: '가장 먼저 움직이는 날쌘 사냥꾼', look: { skin: '#d79c6f', hair: '#4e3a2a', cloth: '#c98a2c', fur: '#d8c8a8', trim: '#4f7f9a', iris: '#3f6f94', mark: '#33485e', mk: 1, hs: 'spiky', w: 1.02, bk: 'mid', face: { ex: .069, ey: .002, ew: .04, eh: .043, ir: .74, tilt: .08, iris: '#2f7fc4', by: .071, bw: .042, bt: .0125, br: -.09, my: -.075, mw: .04, mh: .022, ba: .32 } } },
  { id: 'maru', n: '마루', job: '길벗', g: [1.9, 1.5, 1.7, 11], sk: ['h_wall', 'swift'], wp: 'spear', wn: '창', perk: '유대가 25% 빨리 참', d: '공룡과 가장 먼저 친구가 되는 소년', look: { bk: 'boy', skin: '#efad7c', hair: '#3b2316', cloth: '#1b8b95', fur: '#f0e6d2', trim: '#e2702a', iris: '#7a4a22', hs: 'spiky', w: 1, cape: 1, face: { ex: .071, ey: .004, ew: .043, eh: .053, ir: .76, iris: '#8a4a18', by: .083, bw: .042, bt: .0135, br: -.02, freck: 1, my: -.079, mw: .048, mh: .05 } } }
], HERO_SHOW = [5, 4, 0, 2, 3, 1];

const ITEMS = {
  berry: { n: '붉은열매', p: 25, heal: 90, d: '체력 90 회복' }, honey: { n: '꿀뭉치', p: 95, heal: 300, d: '체력 300 회복' }, revive: { n: '되살이풀', p: 130, rev: .5, d: '쓰러진 아군을 절반 체력으로 일으킨다' },
  reed: { n: '갈대피리', p: 18, tame: 1, d: '공룡을 길들인다' }, silver: { n: '은빛피리', p: 110, tame: 1.7, d: '길들이기 성공률 1.7배' }, feather: { n: '귀환깃털', p: 45, warp: 1, d: '우르하라로 돌아간다' },
  dust: { n: '달빛가루', d: '공룡을 각성시킨다' }
};
const GEAR = {
  w1: { t: 'w', n: '부싯돌', v: 6, p: 90, lv: 1 }, w2: { t: 'w', n: '뿔날', v: 14, p: 380, lv: 7 }, w3: { t: 'w', n: '불돌', v: 26, p: 1300, lv: 15 }, w4: { t: 'w', n: '서릿날', v: 42, p: 3600, lv: 24 }, w5: { t: 'w', n: '달조각', v: 62, p: 8800, lv: 34 },
  a1: { t: 'a', n: '가죽옷', v: 5, p: 80, lv: 1 }, a2: { t: 'a', n: '비늘조끼', v: 12, p: 350, lv: 7 }, a3: { t: 'a', n: '돌등갑옷', v: 23, p: 1200, lv: 15 }, a4: { t: 'a', n: '털보갑옷', v: 38, p: 3400, lv: 24 }, a5: { t: 'a', n: '달빛갑옷', v: 56, p: 8400, lv: 34 },
  c1: { t: 'c', n: '깃털발찌', v: 5, p: 240, lv: 4 }, c2: { t: 'c', n: '바람발찌', v: 13, p: 1500, lv: 16 }, c3: { t: 'c', n: '오로라발찌', v: 25, p: 6000, lv: 30 }
};
/* 무기 10종: 기본 공격 방식과 특징. far는 제자리에서 날려 보내는 무기 */
const WTYPE = {
  sword: { n: '칼', sk: ['w_sword'], pw: 1, crit: .06, d: '균형 잡힌 무기. 치명타 +6%' }, spear: { n: '창', sk: ['w_spear'], pw: 1, pierce: .2, d: '방어 20% 무시' }, axe: { n: '도끼', sk: ['w_axe'], pw: 1.28, spd: .92, d: '가장 강한 한 방. 순발 -8%' }, bow: { n: '활', sk: ['w_bow'], pw: .98, crit: .1, far: 'arrow', d: '멀리서 쏜다. 치명타 +10%' }, staff: { n: '마법 지팡이', sk: ['m_fire', 'm_ice', 'm_bolt'], pw: .95, pierce: .4, far: 'orb', d: '방어 40% 무시. 마법 3종' },
  boomerang: { n: '부메랑', sk: ['w_boomerang'], pw: .6, sweep: 1, far: 'boom', d: '기본 공격이 적 전체를 스친다' }, club: { n: '몽둥이', sk: ['w_club'], pw: 1.08, stun: .14, d: '14% 확률로 기절' }, twin: { n: '쌍단검', sk: ['w_twin'], pw: .56, hits: 2, spd: 1.08, d: '두 번 벤다. 순발 +8%' }, sling: { n: '돌팔매', sk: ['w_sling'], pw: 1, stun: .08, far: 'stone', d: '멀리서 던진다. 8% 기절' }, flute: { n: '피리봉', sk: ['w_flute'], pw: .9, tame: 1.15, d: '길들이기 성공률 +15%' }
};
/* 예전 무기 번호(w1~w5)는 그대로 두고 종류별 무기를 더한다. 예전 무기는 캐릭터의 처음 무기 종류로 취급 */
for (const k in WTYPE) for (let i = 1; i <= 5; i++) { const g = GEAR['w' + i]; GEAR[`w${i}-${k}`] = { ...g, k, p: Math.round(g.p * (k === 'staff' ? 1.15 : 1)) }; }
const weaponOf = p => { const g = GEAR[p.eq.w]; return { k: g?.k || HERO[p.hero].wp, tier: p.eq.w ? +p.eq.w[1] - 1 : 0 }; };
const gearName = (id, hero) => GEAR[id].t === 'w' ? GEAR[id].n + ' ' + WTYPE[GEAR[id].k || hero.wp].n : GEAR[id].n;
const GSTAT = { w: '공격', a: '방어', c: '순발' };

const QUESTS = [
  { t: '촌장 해오름을 만나자', d: '마을 한가운데 달지기나무 앞의 촌장에게 말을 건다.', k: 'talk', n: 1, r: { gold: 100, reed: 5, berry: 5 } },
  { t: '들판에서 세 번 이기기', d: '마을 입구를 나가 바람결 들판의 공룡과 겨룬다.', k: 'win', n: 3, r: { gold: 150, berry: 3 } },
  { t: '첫 친구 길들이기', d: '체력을 줄인 뒤 피리로 공룡을 길들인다.', k: 'tame', n: 1, r: { gold: 200, reed: 5 } },
  { t: '들판의 달조각', d: '들판 남쪽 끝에서 빛을 품은 알로사우란을 달랜다. 권장 Lv 12', k: 'lord0', n: 1, r: { gold: 800, silver: 3, honey: 3 } },
  { t: '산지의 식구들', d: '붉은턱 산지에서 공룡 5종을 만난다.', k: 'mount', n: 5, r: { gold: 900, honey: 4 } },
  { t: '산지의 달조각', d: '산지 깊은 곳의 티라노사르를 달랜다. 권장 Lv 24', k: 'lord1', n: 1, r: { gold: 2500, silver: 5, revive: 3 } },
  { t: '열두 친구', d: '서로 다른 공룡 12종을 길들인다.', k: 'kinds', n: 12, r: { gold: 2500, silver: 5 } },
  { t: '설원의 달조각', d: '흰숨 설원 끝의 아크로칸토스를 달랜다. 권장 Lv 36', k: 'lord2', n: 1, r: { gold: 8000, honey: 10 } },
  /* 달이 돌아온 뒤. 앞 임무의 순서는 저장 기록에 번호로 남으므로 새 임무는 뒤에만 붙인다 */
  { t: '눈을 뜨지 않는 나무', d: '달의 신전에서 신관 달무리에게 말을 건다.', k: 'priest', n: 1, r: { gold: 1500, silver: 3 } },
  { t: '흩어진 자장가', d: '주민의 부탁을 들어주고 자장가 7줄을 되찾는다.', k: 'song', n: 7, r: { gold: 6000, honey: 10 } },
  { t: '스무 친구의 합창', d: '서로 다른 공룡 20종을 길들인다.', k: 'kinds', n: 20, r: { gold: 10000, silver: 8 } },
  { t: '이름을 부르는 노래', d: '자장가 10줄을 모두 되찾는다.', k: 'song', n: 10, r: { gold: 20000, revive: 10 } }
];
/** 이 수만큼 임무를 마치면 달이 돌아온다 */
const MOON_Q = 8;
const STORY = ['달이 아직 하나의 커다란 알이던 때,', '달지기라 불리던 늙은 새가 밤마다 날개로 알을 덮어 주었습니다.', '사람과 공룡은 네 강가에 모여 살며 같은 꿈을 꾸고, 같은 말을 나누었지요.', '어느 겨울밤, 하늘이 길게 갈라졌습니다.', '달빛 세 조각이 떨어져 들판과 산과 설원에 박혔고,', '빛을 삼킨 공룡들은 친구의 얼굴을 잊어버렸습니다.', '달지기는 마지막 숨으로 나무가 되어, 네 강이 만나는 도시 우르하라를 품었습니다.', '그리고 가장 어린 아이의 손에 뼈피리 하나를 쥐여 주었지요.', '“노래가 닿으면, 잊은 마음도 돌아온단다.”', '그 아이가 바로 당신입니다.'];

/* ---- 성장·전투 계산 ---- */
const MAXLV = 60;
/** 공룡 가방에 넣을 수 있는 공룡 수. 우두머리 보상(지역마다 한 마리)은 가득 차도 받으므로 불러올 때는 그만큼 더 허용한다 */
const RANCH_MAX = 1000;
/** 공룡을 파는 값: (base + 레벨 × lv) × 등급. 짝지어 얻은 새끼를 팔아도 짝짓기 값보다 훨씬 싸야 한다 */
const SELL = { base: 15, lv: 4, g: { S: 3, A: 1.8, B: 1.2, C: 1 } };
/** 가방에 넣을 수 있는 여분 장비 수 */
const GEAR_MAX = 300;
const needExp = l => Math.round(20 + l * l * 3.2 + l * 12);
const baseStat = (g, l) => ({ atk: 6 + g[0] * 3 + g[0] * (l - 1), def: 5 + g[1] * 3 + g[1] * (l - 1), spd: 5 + g[2] * 3 + g[2] * (l - 1), hp: 36 + g[3] * 1.6 + g[3] * (l - 1) });
/** 개체마다 성장률이 다르다. 공·방·순 합은 4.5~5.3, 체력은 9.5~12 범위를 벗어나지 않는다 */
function rollGrowth(sp) {
  const v = () => (Math.random() + Math.random() - 1) * .16; let g = sp.g.map((x, i) => i === 3 ? clamp(x + v() * 3, 9.5, 12) : Math.max(.3, x + v()));
  return fitGrowth(g);
}
/** 공·방·순 합과 체력을 정해진 범위에 맞춘다 */
function fitGrowth(g) { const s = g[0] + g[1] + g[2], t = clamp(s, 4.5, 5.3), d = (t - s) / 3; return [...g.slice(0, 3).map(x => Math.max(.3, x + d)), clamp(g[3], 9.5, 12)].map(x => Math.round(x * 100) / 100); }
/* 우두머리: big 큰 공격, cry 예고 문구, every 다음 큰 공격까지의 차례, snap 끊는 데 필요한 피해(최대 체력 비율), hp·atk 배율 */
const LORDS = [
  { big: { n: '달빛 물기', t: 'one', pw: 2.7 }, cry: '숨을 깊이 들이마신다!', every: 2, snap: .17, hp: 5.6, atk: 2 },
  { big: { n: '불꽃 폭풍', t: 'all', pw: 1.45, el: 'fire', burn: .7 }, cry: '목구멍에서 불길이 끓는다!', every: 2, snap: .17, hp: 5, atk: 1.7, heat: .06, hot: 6 },
  { big: { n: '얼어붙는 밤', t: 'all', pw: 1.4, el: 'ice', stun: .3, slow: .6 }, cry: '온몸에 서리가 모여든다!', every: 2, snap: .16, hp: 3.9, atk: 1.06, shell: 4, soak: .45 }
];
/* 들판의 공룡: 처음에는 그대로, lv[0]부터 lv[1]까지 조금씩 세진다 */
const FOE = { lv: [5, 16], hp: 1.4, atk: 1.35 };
/* 달이 돌아온 뒤 다시 겨룰 수 있는 우두머리의 레벨 */
const ECHO = [52, 56, 60];
/* 난이도: 상대의 체력과 공격, 보상 배율 */
const HARD = [{ n: '편안하게', d: '상대가 약해집니다', hp: .82, atk: .8, r: 1 }, { n: '보통', d: '알맞은 난이도입니다', hp: 1, atk: 1, r: 1 }, { n: '도전', d: '상대가 강해지고 보상이 30% 늘어납니다', hp: 1.25, atk: 1.15, r: 1.3 }];
/* 알: 품을 수 있는 수, 필요한 온기, 이길 때와 1m 걸을 때 오르는 온기, 짝짓기 레벨과 값[기본, 두 마리 레벨 합마다], 전투에서 얻을 확률 */
const NEST = { max: 3, need: 100, win: 7, walk: .06, lv: 10, gold: [150, 25], drop: .035 };
/* 달그늘 굴: 1층 레벨과 층마다 오르는 레벨, 가장 깊은 층, 굴지기가 나오는 간격, 층 묶음마다의 기운, 기운마다 굴지기의 버릇(LORDS 번호), 레벨이 끝까지 오른 뒤 층마다 세지는 정도, 기운마다 굴지기의 힘을 고르는 값[배율, 깊어질 때 세지는 정도],
   처음 끝낸 층의 조개(보통, 굴지기. 레벨마다), 굴지기를 이겼을 때의 조개·경험치 배율과 달빛가루 */
const CAVE = { lv: [6, 1.9], max: 60, boss: 5, el: ['leaf', 'rock', 'fire', 'ice'], lord: { leaf: 0, rock: 0, fire: 1, ice: 2 }, up: .025, ease: { fire: [.85, .35] }, gold: [14, 70], pay: { gold: 6, exp: 4, dust: 2 } };
/* 오늘의 할 일: 하루에 고르는 수, 하나마다 주는 조개[기본, 레벨마다], 셋을 다 마쳤을 때의 보상, 알을 받기까지 다 마칠 날 수.
   L: i 저장되는 번호(바꾸지 않는다), k 알림 종류, n 횟수, e 기운, z 할 수 있는 지역, lv 나오기 시작하는 레벨, g 같은 날 겹치지 않을 묶음 */
const DAILY = {
  n: 3, gold: [60, 18], all: { dust: 2, silver: 1 }, week: 7, L: [
    { i: 'win', k: 'win', n: 3, t: '세 번 이기기', ic: 'sword', g: 'win', r: { berry: 2 } },
    { i: 'tame', k: 'tame', n: 1, t: '공룡 한 마리 길들이기', ic: 'flute', g: 'tame', r: { reed: 3 } },
    { i: 'hatch', k: 'hatch', n: 1, t: '알 하나 깨우기', ic: 'egg', g: 'egg', r: { honey: 2 } },
    { i: 'jar', k: 'jar', n: 3, t: '항아리 세 개 열기', ic: 'bag', g: 'jar', r: { reed: 2 } },
    { i: 'walk', k: 'walk', n: 400, t: '400걸음 걷기', ic: 'go', g: 'walk', r: { berry: 3 } },
    { i: 'cave', k: 'cave', n: 1, lv: 6, t: '달그늘 굴 한 층 끝내기', ic: 'crown', g: 'cave', r: { dust: 1 } },
    { i: 'leaf', k: 'win', n: 4, e: 'leaf', z: ['field'], lv: 3, t: '잎 기운 공룡 넷 이기기', ic: 'sword', g: 'el', r: { honey: 1 } },
    { i: 'rock', k: 'win', n: 4, e: 'rock', z: ['mount', 'field'], lv: 14, t: '돌 기운 공룡 넷 이기기', ic: 'sword', g: 'el', r: { honey: 2 } },
    { i: 'fire', k: 'win', n: 4, e: 'fire', z: ['mount'], lv: 14, t: '불 기운 공룡 넷 이기기', ic: 'sword', g: 'el', r: { honey: 2 } },
    { i: 'ice', k: 'win', n: 4, e: 'ice', z: ['snow'], lv: 27, t: '눈 기운 공룡 넷 이기기', ic: 'sword', g: 'el', r: { honey: 2 } }]
};
/* 자동사냥: 상대로 삼을 레벨이 내 레벨보다 얼마나 높아도 되는지(약한·비슷한·강한), 얼마나 낮으면 지나칠지, 한 전투에 피리를 불어 볼 횟수 */
const HUNT = { gap: [-3, 1, 5], low: 4, tries: 3 };
/* 각성 단계마다 필요한 것. 한 단계에 모든 능력이 AWK 만큼 오른다 */
const AWAKE = [{ lv: 15, dust: 4, gold: 600 }, { lv: 30, dust: 12, gold: 3500 }, { lv: 45, dust: 25, gold: 12000 }], AWK = .08;
/** 이긴 공룡 하나마다 달빛가루를 얻을 확률과, 우두머리가 주는 수 */
const DUST = { field: .05, mount: .11, snow: .18, cave: .12, lord: 6 };
/** 새끼가 물려받을 수 있는 기술: 부모가 가졌지만 그 종은 모르는 것 */
const breedSkills = (a, b, sp) => [...new Set([a, b].flatMap(d => [...SP[d.sp].sk, d.x]))].filter(k => k && (sp === undefined ? !(SP[a.sp].sk.includes(k) && SP[b.sp].sk.includes(k)) : !SP[sp].sk.includes(k)));
function breedEgg(a, b) {
  const sp = Math.random() < .5 ? a.sp : b.sp, dev = d => d.g.map((v, i) => v - SP[d.sp].g[i]), A = dev(a), B = dev(b), g = SP[sp].g.map((v, i) => { const m = i === 3 ? 3 : 1, x = Math.random() < .68 ? Math.max(A[i], B[i]) : Math.min(A[i], B[i]); return v + clamp(x + rand(-.03, .06) * m, -.3 * m, .3 * m); }), X = breedSkills(a, b, sp), e = { sp, g: fitGrowth(g), w: NEST.need }; if (X.length && Math.random() < .7) e.x = pick(X); return e;
}
const wildEgg = z => { const L = SP.filter(s => s.z === z && s.w > 1.5); let r = rand(L.reduce((n, s) => n + s.w, 0)), s = L[0]; for (const q of L) { r -= q.w; if (r <= 0) { s = q; break; } } return { sp: s.id, g: rollGrowth(s), w: NEST.need }; };
function gradeOf(d) { const b = SP[d.sp].g, k = (d.g[0] + d.g[1] + d.g[2]) - (b[0] + b[1] + b[2]) + (d.g[3] - b[3]) * .3; return k > .16 ? 'S' : k > .05 ? 'A' : k > -.09 ? 'B' : 'C'; }
let uid = 1;
function makeDino(sp, lv, o = {}) { const d = { u: Date.now().toString(36) + (uid++).toString(36), sp, lv, exp: 0, g: rollGrowth(SP[sp]), nick: '', ...o }; d.hp = Math.round(baseStat(d.g, lv).hp); return d; }
const dinoStat = d => { const s = baseStat(d.g, d.lv), m = 1 + (d.aw || 0) * AWK; for (const k in s) s[k] = Math.round(s[k] * m); return s; };
const dinoSkills = d => { const L = SP[d.sp].sk.filter((_, i) => d.lv >= [1, 8, 18][i]); if (d.x && d.lv >= 5) L.push(d.x); return L; };
const dinoName = d => d.nick || SP[d.sp].n;
function heroStat(p) { const h = HERO[p.hero], s = baseStat(h.g, p.lv), q = p.pts; s.atk += q.atk + (GEAR[p.eq.w]?.v || 0); s.def += q.def + (GEAR[p.eq.a]?.v || 0); s.spd += q.spd + (GEAR[p.eq.c]?.v || 0); s.hp += q.hp * 5; s.spd *= WTYPE[weaponOf(p).k].spd || 1; for (const k in s) s[k] = Math.round(s[k]); return s; }
const heroSkills = p => [...HERO[p.hero].sk.filter((_, i) => p.lv >= [1, 10][i]), ...WTYPE[weaponOf(p).k].sk.filter((_, i) => p.lv >= [1, 6, 14][i])];
/** 경험치를 넣고 오른 레벨 수를 돌려준다 */
function gainExp(o, n) { let up = 0; o.exp += n; while (o.lv < MAXLV && o.exp >= needExp(o.lv)) { o.exp -= needExp(o.lv); o.lv++; up++; } if (o.lv >= MAXLV) o.exp = 0; return up; }
function calcDamage(a, d, pw, o = {}) {
  const A = a.st.atk * (a.buf.atk ? a.buf.atk.v : 1), D = d.st.def * (1 - (o.pierce || 0)) * (d.buf.def ? d.buf.def.v : 1) * (d.guard ? 2 : 1), e = o.sure1 ? Math.max(1, elemMul(a.e, d.e)) : elemMul(o.el || a.e, d.e), crit = Math.random() < .06 + clamp((a.st.spd - d.st.spd) / 600, 0, .12) + (a.crit || 0);
  if (Math.random() < .03 + clamp((d.st.spd - a.st.spd) / 500, 0, .12) + (d.eva || 0)) return { v: 0, miss: true };
  return { v: Math.max(1, Math.round(A * A / (A + D * .9) * 1.45 * pw * e * rand(.9, 1.1) * (crit ? 1.6 : 1) * (d.cut || 1))), crit, e };
}
/** 약초꾼 편의 회복 기술이 더 낫는 배수 */
const HERB = 1.25;
const tameChance = (sp, lv, hpr, myLv, item, timing, perk) => clamp((.28 + Math.min(SP[sp].w, 10) * .035) * (1.25 - hpr) * ITEMS[item].tame * timing * perk * clamp(1 + (myLv - lv) * .04, .35, 1.3), .02, .96);
const expFor = (lv, my) => Math.round((8 + lv * 6) * clamp(1 - (my - lv - 4) * .1, .15, 1));
