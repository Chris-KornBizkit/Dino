# 다이노 에이지 — Claude Code 작업 지침

오리지널 3D 턴제 공룡 육성 RPG. 순수 JavaScript + WebGL2로 직접 만든 엔진이며 실행용 외부 라이브러리는 없다.
처음이면 `docs/HANDOFF.md`를 먼저 읽는다.

## 명령

- `npm run dev` : http://localhost:5173 에서 실행 (포트를 바꾸면 저장 기록이 따로 생긴다)
- `npm run check` : 문법과 파일 목록 검사 (몇 초)
- `npm test` : 저장 호환, 플레이 흐름, 공룡 갇힘 검사 (몇 분)
- `npm run test:balance` : 무기별 우두머리 승률
- `npm run build` : `dist/`에 단일 HTML과 아티팩트용 파일 생성

## 반드시 지킬 것

1. **저장 기록 보호.** 사용자가 실제로 키우는 기록이 있다.
   - 저장 키 `moonfeather.save.v1`, 앱 ID `com.moonfeather.chronicle`, 공룡 번호(`SP` 배열 순서), 장비·아이템 번호, 임무 순서(`QUESTS`)와 부탁 번호(`REQ`)를 바꾸지 않는다. 새 공룡은 배열 맨 뒤에 추가한다.
   - 저장 항목을 늘리면 `Game.fresh`(기본값)와 `Game.sanitize`(검증)에 함께 넣는다. 빠뜨리면 불러올 때 사라진다.
   - 고친 뒤 `npm run test:save`를 통과해야 한다.
2. **오리지널 유지.** 이름, 캐릭터, 그림, 지역, 음악, 이야기를 모두 고유하게 만든다. 다른 게임의 것을 옮기거나 조금 바꿔 쓰지 않는다. 공룡 이름은 실제 학명의 변형이다. 욱일기를 떠올리게 하는 방사형 햇살 줄무늬는 배경, 그림, 효과 어디에도 쓰지 않는다.
3. **보안.** 사용자 입력은 `esc()`를 거쳐 화면에 넣는다. 불러온 데이터는 `sanitize`를 거친다.
4. **메모리.** 만든 GPU 메시는 `R.free`로 해제한다. 지역 이동 때 `World.dispose`가 정리한다.
5. **성능.** 매 프레임 코드에서 객체·배열 생성을 줄이고, 먼 물체는 간단한 모형(`lo`)을 쓴다.
6. `www/js/textures.js`, `www/audio/*.js`, `www/dino/*.js`는 자동 생성 파일이다. 직접 고치지 말고 `tools/`의 프로그램을 고쳐 다시 만든다. 용량이 크니 통째로 읽지 않는다.
7. 새 js 파일을 추가하면 `www/index.html`과 `www/sw.js` 목록에 함께 넣는다. 배포할 때는 `sw.js`의 버전 숫자와 `package.json`의 버전을 올린다. `main`에 올리면 웹 주소(GitHub Pages)와 APK가 자동으로 배포된다. 웹은 검사를 기다리지 않으므로 올리기 전에 시험을 마친다.

## 코드 규칙

- 모듈이 아닌 일반 스크립트다. 전역 이름을 공유하므로 읽는 순서가 중요하다: engine → textures → data → models → city → world → audio → battle → icons → ui → hq → skin → trike → toon → toonman → folk → toonworld → toonprop → toontown → room → story → nest → box → boss → cave → guide → hunt → daily → shell → main
- 주석과 화면 문구는 한국어. 밸런스 숫자는 `data.js`에 모은다.
- 성장률: 공·방·순 합 4.5~5.3, 체력 9.5~12.
- 커밋은 기능 단위로, 한국어 제목으로 쓴다.
