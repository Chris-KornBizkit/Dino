# 다이노 에이지 (v0.27.1)

네 강이 만나는 도시 우르하라에서 시작하는 오리지널 3D 턴제 공룡 육성 RPG입니다. 외부 게임 엔진, 외부 그래픽, 외부 음원을 쓰지 않습니다. 음악도 직접 작곡하고 합성했습니다.

## 바로 실행

Node.js 20 이상에서 `npm run dev`를 실행하고 http://localhost:5173 을 엽니다. 설치할 패키지는 없습니다.

개발을 이어받는 경우 [인수인계 문서](docs/HANDOFF.md)를 먼저 읽으세요.

## 조작

| 동작 | 휴대폰 | PC |
| --- | --- | --- |
| 이동 | 왼쪽 아래 조이스틱, 또는 땅·공룡·사람 누르기 | WASD, 방향키, 클릭 |
| 자동 이동 | 임무 칸 누르기 | 임무 칸 클릭 |
| 탑승 | 탑승 버튼 | 탑승 버튼 |
| 전투 박자 | 고리가 겹칠 때 화면 누르기 | 클릭 |
| 시점 | 나머지 화면 끌기, 두 손가락 확대 | 마우스 끌기, 휠 |
| 대화 | 노란 버튼 | E, 스페이스 |
| 메뉴 | 메뉴 버튼 | Esc |

## 웹 주소

https://chris-kornbizkit.github.io/Dino/

`main`에 올리면 1~2분 뒤 저절로 바뀐다(GitHub Pages, Deploy from a branch → `main` / root). 첫 화면 `index.html`이 `www/`로 넘겨 준다. 검사를 기다리지 않고 바로 반영되므로 올리기 전에 `npm test`를 돌린다. 웹 기록은 앱 기록과 따로이며 설정의 저장 코드로 옮긴다.

## 안드로이드 앱(APK)

APK는 GitHub이 만든다. `main`에 코드를 올리면 `.github/workflows/apk.yml`이 자동 검사 → 서명 → 배포 페이지(Releases) 등록까지 한다. PC에 안드로이드 도구를 설치할 필요가 없다.

처음 한 번만 하는 일:

1. GitHub에서 저장소를 만든다.
2. `npm run key`로 서명 열쇠를 만든다. 저장소 밖 `moonfeather-key` 폴더에 생긴다. **다른 곳에도 꼭 복사해 둔다.** 잃어버리면 새 버전을 덮어 설치할 수 없다.
3. 저장소 Settings → Secrets and variables → Actions에 `KEYSTORE_BASE64`와 `KEYSTORE_PASSWORD`를 넣는다. 값은 같은 이름의 txt 파일 내용이다.
4. 코드를 올린다. 실패하면 Actions 화면에 이유가 나온다.

업데이트는 새 APK를 받아 **지우지 말고 덮어 설치**한다. 그래야 기록이 이어진다. 앱 ID `com.moonfeather.chronicle`과 서명 열쇠는 바꾸지 않는다.

## 구조

| 파일 | 역할 |
| --- | --- |
| `www/js/data.js` | 공룡 31종, 기술, 아이템, 임무, 성장·피해 계산식 |
| `www/js/models.js` | 공룡·사람·건물 3D 모델과 동작 |
| `www/js/world.js` | 마을과 세 필드의 지형, 충돌 |
| `www/js/battle.js` | 턴제 전투와 길들이기 |
| `www/js/ui.js` | 메뉴, 상점, 전투 명령 화면 |
| `www/js/main.js` | 진행, 이동, 저장 |
| `www/js/engine.js` | WebGL2 렌더러, 그림자, 파티클 |
| `www/js/hq.js` | 고화질 전투 (설정에서 켬, 시험 중) |
| `www/js/skin.js`, `www/js/trike.js` | 이음새 없는 공룡 몸을 만드는 도구, 예전 사실풍 트리케라토스 |
| `www/js/toon.js`, `www/js/toonman.js` | 만화풍 공룡, 만화풍 사람 |
| `www/dino/*.js`, `www/js/folk.js` | Blender로 빚은 주인공 여섯 명, 공룡 서른한 종 모두. `tools/blender/`로 다시 만든다 |
| `www/js/toonworld.js`, `www/js/toonprop.js`, `www/js/toontown.js` | 만화풍 배경 색과 테두리 선, 나무와 바위, 건물 |
| `www/js/room.js` | 들어갈 수 있는 건물 안 16곳과 주민 |
| `www/js/story.js` | 주민의 부탁, 자장가, 장면 대사, 임무 화면 |
| `www/js/nest.js` | 알, 짝짓기, 각성, 놓아주기 |
| `www/js/boss.js` | 우두머리의 큰 공격과 버릇 |
| `www/js/cave.js` | 달그늘 굴(층마다 강해지는 동굴) |
| `www/js/daily.js` | 오늘의 할 일 |
| `www/js/guide.js` | 처음 안내와 속도 표시 |
| `www/js/hunt.js` | 자동사냥 |
| `www/js/shell.js` | 휴대폰 앱의 뒤로 가기, 버전 표시 |
| `www/js/audio.js` | 음악·효과음 재생 |
| `www/js/textures.js` | 질감 그림 (자동 생성) |
| `www/js/city.js` | 우르하라 건물 |
| `www/js/icons.js` | 화면 그림 기호 |
| `www/audio/*.js` | 음악 11곡과 효과음 (자동 생성) |
| `tools/score.py`, `tools/music.py`, `tools/textures.py` | 음악, 효과음, 질감을 만드는 프로그램. Python, numpy, scipy, Pillow 필요. MP3 변환은 ffmpeg 또는 Windows 내장 기능 |

## 검사와 배포물

`npm test`로 검사하고 `npm run build`로 `dist/`에 배포물을 만듭니다.

## 무기 추가하기

`data.js`의 `WTYPE`에 종류를 더하고, `SKILLS`에 기술을, `models.js`의 `weaponGeo`에 모양을 넣습니다. 재료 5단계는 자동으로 만들어집니다.

## 공룡 추가하기

`data.js`의 `SP` 배열 **맨 뒤**에 한 줄을 추가합니다. 저장 데이터가 순서를 번호로 쓰므로 중간에 끼워 넣지 마세요.
`g`는 `[공격, 방어, 순발, 체력]` 성장률이며 공·방·순 합은 4.5~5.3, 체력은 9.5~12로 맞춥니다.

## 저장과 보안

- 기기 안에 자동 저장하며 서버로 보내는 정보가 없습니다. 앱을 지우면 기록도 사라지므로 설정에서 저장 코드를 만들어 보관하세요.
- 불러온 데이터는 허용된 값과 범위만 받아들이고, 이름은 HTML로 해석되지 않게 처리합니다.
- 혼자 하는 게임 기준입니다. 순위표나 거래를 넣으려면 서버에서 값을 검증해야 합니다.
