# 인수인계 (v0.27.0 기준, 2026-12-26)

## 1. PC에서 시작하기

준비물: Node.js 20 이상, Git, 최신 크롬 또는 엣지.

```bash
cd moonfeather
npm run dev                       # 여기까지는 설치 없이 된다
```

브라우저에서 http://localhost:5173 을 연다. 자동 검사까지 쓰려면 한 번만 설치한다.

```bash
npm install
npx playwright install chromium
npm test
```

PC 조작: WASD·방향키 이동, 마우스 끌기로 시점, 휠로 확대, E 또는 스페이스로 대화, Esc로 메뉴.

## 2. 키우던 기록 옮기기

기록은 브라우저와 주소마다 따로 저장된다. 아티팩트에서 하던 기록은 localhost에 자동으로 나타나지 않는다.

1. 아티팩트 게임에서 메뉴 → 설정 → **코드 만들기**로 저장 코드를 복사한다.
2. localhost에서 새로 시작한 뒤 메뉴 → 설정에 붙여넣고 **불러오기**를 누른다.

v0.3을 처음 켤 때 이전 기록은 `moonfeather.save.v1.before03`에 한 번 백업된다.

## 3. 현재 상태

| 항목 | 내용 |
| --- | --- |
| 지역 | 우르하라 마을(상점 5곳, 촌장), 바람결 들판, 붉은턱 산지, 흰숨 설원 |
| 캐릭터 | 6명 (남: 마루 길벗, 솔개 돌팔매꾼, 바우 방패꾼 / 여: 소리 피리꾼, 다온 약초꾼, 나래 창잡이). 나 메뉴에서 언제든 바꾼다 |
| 공룡 | 31종(들판 11, 산지 10, 설원 10), 개체별 성장률 |
| 무기 | 10종 × 재료 5단계, 무기별 기술과 공격 동작 |
| 전투 | 순발력 순서제, 박자 공격·방어, 합동 공격, 길들이기, 자동·2배속 |
| 참여 옵션 | 공룡별 출전/대기, 마주치면 바로 전투·물어보기·지나치기 |
| 임무 | 8개, 우두머리 3마리 |

배포 중인 아티팩트: https://claude.ai/artifact/VKoHU7fyhYzs5YRu5Lfrak (v0.3, 소유자만 볼 수 있음)
v0.3.1은 개발 도구와 문서만 더한 것이며 게임 내용은 v0.3과 같다.

## 4. 파일 안내

| 파일 | 역할 |
| --- | --- |
| `www/js/data.js` | 공룡, 기술, 무기, 아이템, 임무, 계산식 |
| `www/js/models.js` | 사람·공룡·무기·자연물 모델, 걸음걸이(`solveLeg`, `stride`, `footAt`) |
| (동작) | 걷기·뛰기는 `models.js`의 `stride`, `strideHuman`, 승리 동작은 `cheerHuman`, `cheerDino`(`m.cheer` 초, 음수는 기다림) |
| `www/js/world.js` | 지형, 배치, 충돌, 길찾기(`path`), 갇힘 방지(`reach`, `open`, `rescue`) |
| `www/js/battle.js` | 전투 진행(`run`, `exec`, `shoot`), 카메라 연출 |
| `www/js/ui.js` | 메뉴, 상점, 전투 명령 |
| `www/js/main.js` | 진행, 이동, 저장(`fresh`, `sanitize`, `save`), 입력 |
| `www/js/engine.js` | WebGL2 렌더러, 셰이더, 그림자, 후처리 |
| `www/js/audio.js` | 음악·효과음 재생 |
| `www/js/city.js` | 우르하라 건물. 벽돌 줄눈이 세상 좌표에 맞춰지므로 건물은 90도 단위로만 돌린다 |
| `www/js/skin.js` | 이음새 없는 몸: 거리 식(`Flesh`) → 껍질 → 뼈 비율. 종을 늘리려면 `Skin.make[종 번호]`를 더한다. 뼈는 몸통을 포함해 16개까지. 껍질 범위(`ticks`)는 몸보다 두 칸 이상 넉넉해야 구멍이 안 생긴다. 주소에 `?body=0`을 붙이면 옛 몸 |
| `www/js/toon.js` | 만화풍 공룡. 제작기 하나(`Toon.make`)가 `SP`의 값(몸집, 머리, 장식, 무늬)으로 모든 종을 빚는다. 머리 모양은 `Toon.head`. 껍질의 점에는 색 대신 무늬(배·줄무늬·입안)를 담고 색은 종마다 네 가지만 쓴다. 주소에 `?toon=0`을 붙이면 예전 사실풍 |
| `www/dino/번호.js` | Blender로 빚어 구운 몸(모양, 색 그림, 결 그림). `Skin.baked`에 번호를 넣은 종만 쓰며 지금은 서른한 종 모두다. 결 그림(nrm)의 투명도에는 스스로 빛나는 정도(용암, 오로라)가 담긴다. 받지 못하면 `Toon.make`가 빚은 몸이 대신 나온다. 다시 만들기: `blender -b --factory-startup --python tools/blender/dino.py -- 나올폴더 번호 2` 뒤에 `python tools/blender/pack.py 나올폴더 번호`(끝을 `1`로 주면 굽지 않고 모양만 찍는다). 종마다 다른 색과 손질은 `tools/blender/dinos.py`, 뼈 자리는 `tools/blender/bones/`에 있고 `node tools/blender/bones.mjs 번호,번호`로 게임에서 뽑는다. 갑옷(`armor`)은 몸 겉면을 찾아 돌과 뼈판을 붙이고, 가시(`flank`, `plates: spike`)와 곤봉 꼬리(`club`)도 있다. 털(`wool`)은 겉면에 겹친 결을 새기고 목, 등, 꼬리, 머리에 뭉치를 심는다. 얼음 결정(`plates: ice`, `iceclub`), 두 갈래 볏(`antler`), 달무늬(`moon`)도 있다. 메갈로사르(30)만 `sculpt.py -- 나올폴더 .014 2`로 따로 빚었다. 한 종에 메모리를 약 11MB 쓰므로 지역을 옮길 때 `Skin.trim`이 안 쓰는 종을 치운다. 새 종은 `sw.js` 목록에도 넣는다 |
| `www/js/toonman.js` | 만화풍 사람. `models.js`의 사람 만들기를 덮어쓴다. 팔다리 길이는 `HK` |
| `www/js/folk.js`, `www/dino/이름.js` | 주인공 여섯 명. Blender로 빚어 구운 몸에 뼈를 잇고, 눈·눈썹·입은 게임에서 그려 얼굴에 입힌다(`HERO[].look.face`). 몸짓은 `models.js`의 사람 동작을 쓴다. 받지 못하면 `toonman.js`의 옛 모습이 나온다. 다시 만들기: `blender -b --factory-startup --python tools/blender/human.py -- 결과폴더 이름 2` 뒤에 `python tools/blender/folk.py 결과폴더 이름`. 이름은 boy, mid, strong, girl, maid, lady이고 몸집·옷·머리·색은 `tools/blender/people.py`에 있다. 끝을 `1`로 주면 굽지 않고 모양만 찍는다 |
| `www/js/toonworld.js` | 만화풍 배경 색: 땅·풀·물·하늘의 셰이더와 테두리 선, 지역별 색(`gc`, `gp`, `gs`) |
| `www/js/toonprop.js` | 만화풍 나무·풀·꽃·바위. `Prop`을 덮어쓴다 |
| `www/js/toontown.js` | 만화풍 우르하라 건물. `City`를 덮어쓴다. 살림집 모양은 `City.home` |
| `www/js/room.js` | 건물 안 16곳. 문은 `World.village`에서 `Room.door`로 등록하고 방은 `Room.zone`과 `Room.build`가 만든다. 방은 `ZONES`에 넣지 않으며, 방에서 저장하면 마을의 문 앞으로 기록한다. 카메라 쪽 벽은 숨긴다(`chunk.w`) |
| `www/js/story.js` | 이야기. 부탁은 `REQ`에 적고 진행은 저장 항목 `req`(하는 중), `rd`(끝냄), `trk`(따라가는 부탁)에 남는다. 부탁 번호와 `QUESTS`의 순서는 바꾸지 않고 뒤에만 더한다. 새 할 일 종류는 `Story.have`, `on`, `go`에 넣는다 |
| `www/js/box.js` | 공룡 가방(저장은 `p.ranch`, 최대 `RANCH_MAX`), 데려오기·바꾸기, 여러 마리 놓아주기, 마을 우리에서 팔기(`SELL`). 공룡의 `lk`는 아끼는 표시 |
| `www/js/nest.js` | 육성. 숫자는 `data.js`의 `NEST`, `AWAKE`, `DUST`. 저장 항목은 `eggs`와 공룡의 `x`(물려받은 기술), `aw`(각성 단계) |
| `www/js/boss.js` | 우두머리 전투. 숫자는 `data.js`의 `LORDS`(우두머리), `FOE`(들판 공룡), `HARD`(난이도), `ECHO`(달그림자 레벨). 고치면 `npm run test:balance`로 승률을 다시 잰다 |
| `www/js/cave.js` | 달그늘 굴(`Cave`, `ZONES.cave`). 층마다 `Cave.set(n)`이 지형 씨앗·빛깔·레벨을 바꾸고 `World.load('cave')`로 다시 만든다. 들판의 입구와 갈림길도 여기서 덧붙인다. 상대는 `w.cv`, 굴지기는 `lord.cave`로 구분한다. 굴 안의 저장은 입구 앞으로 기록한다. 숫자는 `data.js`의 `CAVE` |
| `www/js/daily.js` | 오늘의 할 일(`Daily`, `p.day`). 날짜로 정한 순서대로 셋을 고르고 `Story.on`·`Cave.after`에 이어 붙여 진행을 센다. 종류와 보상은 `data.js`의 `DAILY`이며 `i`는 저장되므로 바꾸지 않는다. 날짜는 `Daily.now`로 읽어 시험에서 바꿀 수 있다 |
| `www/js/guide.js` | 처음 안내(`GUIDE`, `Guide`)와 속도 표시(`Meter`). 안내를 더하려면 `GUIDE`에 한 줄 적고, 뜰 때를 `Guide.tick`(걸어 다닐 때), `cmd`(전투 명령), `sheet`(창) 중 한 곳에 넣는다. 본 안내는 저장 항목 `tips`에 남는다. 자동 시험은 `__noguide`로 안내를 끄고 돌고, `guide` 시험만 켠다 |
| `www/js/hunt.js` | 자동사냥(`Hunt`). `Game.play`가 프레임마다 `Hunt.tick`을 부르고, 전투는 `Hunt.auto()`와 `Hunt.act`를 보고 저절로 싸운다. `Game.p.opt.auto`는 건드리지 않는다. 숫자는 `data.js`의 `HUNT` |
| `www/js/trike.js` | 예전 사실풍 트리케라토스 몸. `?toon=0`과 고화질 전투에서만 쓴다 |
| `www/js/icons.js` | 화면 그림 기호 (직접 그린 24×24 단색 SVG). 색은 글자색을 따르고 굵기는 `style.css`의 `.ic`가 정한다 |
| `tools/score.py` | 배경 음악 11곡 제작 (Python, numpy, scipy). ffmpeg 이 없으면 Windows 내장 변환기를 `tools/mp3.ps1`로 쓴다 |
| `tools/music.py` | 악기 합성과 효과음 제작 |
| `tools/icons.py` | 앱 아이콘과 파비콘 제작 (Python, Pillow). 원본 `tools/icon.webp`는 사용자가 준 대표 그림에서 잘라 낸 것. 그림을 바꾸면 웹 아이콘의 파일 이름도 바꿔야 이미 설치한 웹 앱에 반영된다 |
| `tools/title.py` | 제목 화면 그림 제작 (Python, Pillow, numpy). 원본 `tools/title.webp`는 사용자가 준 대표 그림. 결과는 `www/img/`의 세로용과 가로용 |
| `tools/textures.py` | 질감 제작 (Python, numpy, scipy, Pillow) |

## 5. 배포

- **웹 주소**: `main`에 올리면 https://chris-kornbizkit.github.io/Dino/ 가 1~2분 뒤 바뀐다. 루트의 `index.html`과 `.nojekyll`이 필요하다. 같은 주소(github.io)를 다른 게임과 나눠 쓰므로 저장 키와 캐시 이름은 `moonfeather`로 시작해야 한다
- **단일 HTML**: `npm run build` → `dist/moonfeather.html`
- **아티팩트**: `npm run build` → `dist/artifact/` 안의 파일을 위 주소에 새 버전으로 올린다. 같은 주소를 유지해야 기존 저장 기록이 이어진다.
- **안드로이드**: `main`에 올리면 GitHub이 APK를 만들어 배포 페이지에 둔다. `README.md`의 "안드로이드 앱(APK)" 참고. 앱의 기록은 브라우저 기록과 따로이므로 저장 코드로 옮긴다.

## 6. 확인하지 못한 것

- 그래픽 칩이 한 장을 그리는 시간은 v0.15.1에서 v0.15.0보다 25~30% 줄었다(PC, GTX 1630). 휴대폰에서는 재지 못했다. 느리면 `skin.js`의 그림자 표본 수(`SO`)와 `engine.js`의 `SM`부터 줄인다.
- 셰이더의 갈래(`if`) 안에서 `texture()`나 `fwidth()`를 쓰면 칩이 그 갈래를 건너뛰지 못하고 늘 계산한다. 깊이나 그림자처럼 단계가 하나뿐인 그림은 `textureLod(…, 0.)`로 읽는다. 만화풍은 `skin.js`의 `R.shades`가 종류(`K`)를 상수로 못박아 프로그램 여섯 개로 나눈다. 새 종류를 더하면 여기에도 더한다.
- 실제 휴대폰에서의 속도와 터치 감각. 마을이 가장 무겁다(한 장면 약 23만 삼각형). 트리케라토스 새 몸은 들판 27만, 전투 28만 삼각형까지 늘지만 그리기 횟수는 전투에서 절반 가까이 줄었다. 새 몸을 만드는 시간은 PC에서 0.7초이고 휴대폰에서는 재지 못했다.
- 화면 모양의 기준: 3D는 만화풍이지만 글자와 단추는 차분하게 둔다. 짙은 청록 바탕에 강조색은 호박색 하나, 테두리와 외곽선 글자는 쓰지 않는다. 글자는 11~24px이고 누르는 곳은 44px쯤을 지킨다. 색은 `style.css` 맨 위의 변수에 모아 두었다.
- 글꼴(Inter, Noto Sans KR, OFL)은 처음 켤 때 구글 글꼴 주소에서 받는다. 인터넷이 없으면 기기 기본 글꼴로 보인다.
- 음악은 박자·음량·대역만 수치로 확인했고 사람이 들어 보고 조정한 적이 없다.
- 자동 검사는 그래픽 카드 없는 환경에서 돌렸다. 실제 GPU별 차이는 확인이 필요하다.
- 아이폰 빌드는 해보지 않았다. 고화질 전투(`hq.js`)와 만화풍 공룡의 실제 휴대폰 속도도 재지 않았다. 고화질 전투는 예전 사실풍으로만 그린다.
- 난이도는 자동 전투 승률(권장 레벨에서 들판 74%, 산지 88%, 설원 52%)로만 맞췄다. 사람이 직접 싸웠을 때의 느낌은 확인하지 못했다.

## 7. 다음 할 일

사용자가 정한 고도화 순서: 이야기(v0.11.0) → 육성(v0.12.0) → 전투(v0.13.0). 셋 다 끝났다. 그다음 순서로 첫 30분 다듬기 → 매일 할 거리 → 동굴 던전 → 출시 준비를 추천했고, 첫 30분 다듬기(v0.14.0)를 마쳤다. 나머지 순서는 사용자가 아직 정하지 않았다. v0.15.0은 사용자의 요청으로 저장·나가기, 전투 뒤 회복, 걸음과 승리 동작, 화면을 다듬었다.

1. 그다음 후보: 매일 할 거리(날마다 바뀌는 부탁), 동굴 던전, 출시 준비(게임 이름, 기록 파일 저장, PC 단축키와 넓은 화면 배치)
2. 실제 휴대폰에서의 속도와 난이도: 설정의 속도 표시를 켜고 잰 값과 사용자의 느낌을 받아 조정한다
