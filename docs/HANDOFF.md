# 인수인계 (v0.3.1 기준, 2026-12-25)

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
| 지역 | 올빼미 마을(상점 5곳, 촌장), 바람결 들판, 붉은턱 산지, 흰숨 설원 |
| 캐릭터 | 5명 (방패꾼, 창잡이, 피리꾼, 약초꾼, 돌팔매꾼) |
| 공룡 | 30종, 지역마다 10종, 개체별 성장률 |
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
| `www/js/world.js` | 지형, 배치, 충돌, 길찾기(`path`), 갇힘 방지(`reach`, `open`, `rescue`) |
| `www/js/battle.js` | 전투 진행(`run`, `exec`, `shoot`), 카메라 연출 |
| `www/js/ui.js` | 메뉴, 상점, 전투 명령 |
| `www/js/main.js` | 진행, 이동, 저장(`fresh`, `sanitize`, `save`), 입력 |
| `www/js/engine.js` | WebGL2 렌더러, 셰이더, 그림자, 후처리 |
| `www/js/audio.js` | 음악·효과음 재생 |
| `tools/music.py` | 음악·효과음 제작 (Python, numpy, scipy, ffmpeg) |
| `tools/textures.py` | 질감 제작 (Python, numpy, scipy, Pillow) |

## 5. 배포

- **단일 HTML**: `npm run build` → `dist/moonfeather.html`
- **아티팩트**: `npm run build` → `dist/artifact/` 안의 파일을 위 주소에 새 버전으로 올린다. 같은 주소를 유지해야 기존 저장 기록이 이어진다.
- **안드로이드·아이폰**: `README.md`의 "앱으로 만들기" 참고. 출시 전에 `capacitor.config.json`의 `appId`(`com.example.moonfeather`)를 반드시 바꾼다.

## 6. 확인하지 못한 것

- 실제 휴대폰에서의 속도와 터치 감각. 마을이 가장 무겁다(한 장면 약 23만 삼각형).
- 음악은 박자·음량·대역만 수치로 확인했고 사람이 들어 보고 조정한 적이 없다.
- 자동 검사는 그래픽 카드 없는 환경에서 돌렸다. 실제 GPU별 차이는 확인이 필요하다.
- 안드로이드·아이폰 빌드는 아직 한 번도 해보지 않았다.
- `npm run test:balance`로 보면 적정 레벨에서 승률이 거의 100%라 난이도가 쉬운 편이다.

## 7. 다음 할 일 후보

1. PC 화면에 맞춘 단축키(전투 명령 숫자키, 가방·도감 바로 열기)와 넓은 화면 배치
2. 난이도 조정 (우두머리 강화 또는 난이도 선택)
3. 알 부화와 교배
4. 동굴 던전
5. 실제 휴대폰 시험과 안드로이드 빌드
6. `models.js`가 크므로 사람·공룡·건물로 나누기
