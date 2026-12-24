# 달깃 연대기 (v0.3.1)

올빼미 마을에서 시작하는 오리지널 3D 턴제 공룡 육성 RPG입니다. 외부 게임 엔진, 외부 그래픽, 외부 음원을 쓰지 않습니다. 음악도 직접 작곡하고 합성했습니다.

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

## 앱으로 만들기

Node.js가 필요하고, 안드로이드는 Android Studio, 아이폰은 Mac과 Xcode가 필요합니다.

```bash
npm install @capacitor/core@latest @capacitor/android@latest @capacitor/ios@latest
npm install -D @capacitor/cli@latest
npx cap add android      # 아이폰은 npx cap add ios
npx cap sync
npx cap open android     # Android Studio에서 실행 또는 AAB 만들기
```

출시 전에 `capacitor.config.json`의 `appId`를 본인 것으로 바꾸세요. 출시 후에는 바꿀 수 없습니다. 앱 아이콘 원본은 `www/icons/icon-1024.png`입니다.

## 구조

| 파일 | 역할 |
| --- | --- |
| `www/js/data.js` | 공룡 30종, 기술, 아이템, 임무, 성장·피해 계산식 |
| `www/js/models.js` | 공룡·사람·건물 3D 모델과 동작 |
| `www/js/world.js` | 마을과 세 필드의 지형, 충돌 |
| `www/js/battle.js` | 턴제 전투와 길들이기 |
| `www/js/ui.js` | 메뉴, 상점, 전투 명령 화면 |
| `www/js/main.js` | 진행, 이동, 저장 |
| `www/js/engine.js` | WebGL2 렌더러, 그림자, 파티클 |
| `www/js/audio.js` | 음악·효과음 재생 |
| `www/js/textures.js` | 질감 그림 (자동 생성) |
| `www/audio/*.js` | 음악 5곡과 효과음 (자동 생성) |
| `tools/music.py`, `tools/textures.py` | 음악과 질감을 만드는 프로그램. Python, numpy, scipy, Pillow, ffmpeg 필요 |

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
