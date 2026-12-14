# PLAYROOM · 게임 아카이브

`mathverse/src/playground`에서 옮긴 게임 13개에 코드네임과 좌표 야구를 추가하고 확률 시뮬레이션 3개를 모은 웹 오락실입니다. Node.js와 브라우저 기본 기능으로 실행하며, 외부 npm 런타임 패키지가 필요하지 않습니다.

공개 주소: **https://game-archive-three.vercel.app**

## 실행

Node.js 24 LTS를 권장합니다.

```powershell
npm run build
npm run dev
```

브라우저에서 http://127.0.0.1:3000 을 엽니다. `FIREBASE_DATABASE_URL`이 없으면 로컬 `.data/arcade.sqlite`를 사용합니다. 실제 배포용 `.env`가 있으면 로컬 서버도 Firebase에 연결되므로 개발용 DB는 `FIREBASE_NAMESPACE`로 분리하세요. `.env`, `.data`, `.vercel`, 테스트 결과는 Git과 배포 업로드에서 제외됩니다.

## 무료 배포: Vercel Hobby + Firebase Spark

- Firebase 프로젝트: `game-archive-wlog31` (결제 연결 없음)
- Realtime Database: `game-archive-wlog31-default-rtdb`, 싱가포르 `asia-southeast1`
- Vercel 프로젝트: `wlog31s-projects/game-archive`, Hobby
- Vercel 서버 위치: `sin1`, Framework: Other, Node.js 24.x, 빌드: `npm run build`, 결과: `public`

정적 화면과 서버리스 API는 Vercel, 계정·세션·방·전적은 Firebase Realtime Database를 사용합니다. Firebase Cloud Functions, App Hosting, 유료 게임 서버는 사용하지 않습니다. 닉네임·비밀번호 로그인은 서버에서 처리하며 Firebase Authentication 설정은 필요하지 않습니다.

Vercel Production Secret:

| 변수 | 값 |
| --- | --- |
| `FIREBASE_DATABASE_URL` | Realtime Database URL |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | 서버 전용 서비스 계정 JSON 전체 |
| `FIREBASE_NAMESPACE` | `arcade` |
| `SESSION_SECRET` | 무작위 서버 비밀값 |

Firebase 키는 RTDB 관리 권한만 가진 `vercel-game-server` 서비스 계정의 키입니다. 브라우저로 전달하거나 저장소에 넣지 않습니다. `database.rules.json`은 클라이언트의 직접 읽기·쓰기를 모두 차단하고 서버 쿼리의 인덱스만 정의합니다. 규칙 변경은 다음과 같이 배포합니다.

```powershell
npx -y firebase-tools@latest deploy --only database --project game-archive-wlog31
npx -y vercel@latest --prod --yes --scope wlog31s-projects
```

현재 배포는 로컬 소스를 공식 Vercel CLI로 업로드하는 방식입니다. GitHub 자동 배포 연결은 별도로 설정해야 합니다. 코드 수정 후 위 명령으로 다시 배포할 수 있습니다.

무료 한도는 [Firebase 요금표](https://firebase.google.com/pricing)와 [Vercel Hobby](https://vercel.com/docs/plans/hobby)를 따릅니다. Spark Realtime Database의 동시 연결 100개, 저장 1GB, 월 다운로드 10GB 범위와 Vercel 함수·전송량 한도 안에서 운영합니다. 무료 사용량은 무제한이 아니며 Hobby는 개인·비상업 용도입니다. 결제 연결이나 유료 업그레이드는 필요하지 않습니다.

## 관리자와 가입 승인

최초 관리자 닉네임은 `관리자`입니다. 자동 생성된 비밀번호는 Git에서 제외된 `.data/initial-admin.txt`에만 저장됩니다. 배포 주소에서 로그인한 뒤 우측 상단 닉네임을 눌러 비밀번호를 변경하세요. 변경 시 모든 기기의 로그인 세션이 해제됩니다. 파일의 초기 비밀번호는 변경 후 다시 사용할 수 없습니다.

추가 환경의 첫 관리자는 다음처럼 생성합니다. 이미 관리자가 있으면 생성을 거부합니다.

```powershell
$secret = Read-Host '관리자 비밀번호 (8자 이상)' -AsSecureString
$env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', $secret).Password
npm run admin -- 관리자닉네임
Remove-Item Env:ADMIN_PASSWORD
```

관리자로 로그인해 **플레이어 관리**에서 가입 신청을 승인합니다. 일반 가입은 항상 승인 대기이며 승인 전·거절·정지 계정은 로그인과 경기 API를 사용할 수 없습니다. 이용 정지는 이미 로그인한 세션에도 적용됩니다. 공개 API로 관리자 권한을 만들 수 없습니다.

## 중계 전용 계정과 큰 화면 송출

중계실 주소: https://game-archive-three.vercel.app/#broadcast

최초 중계 계정은 `중계`이며 초기 비밀번호는 Git과 배포에서 제외된 `.data/initial-broadcast.txt`에 보관합니다. 로그인 후 우측 상단 닉네임을 눌러 변경할 수 있습니다. 추가 중계 계정은 일반 가입 신청 후 관리자가 **플레이어 관리 → 계정 역할 → 중계 전용**으로 지정하고 승인합니다. 역할 지정과 승인은 별도이며, 중계 역할을 지정해도 승인 전에는 로그인할 수 없습니다. 참가 중인 방이 있으면 나간 뒤 역할을 변경해야 합니다.

중계 계정으로 로그인하면 중계실이 열립니다. 대기·진행·종료된 방을 목록에서 선택하거나 6자리 코드를 입력합니다. 대기실에서 양측 준비 상태를 보여 주고 게임이 시작되면 자동으로 경기 화면으로 전환합니다. 별도의 참가자 슬롯이나 중계 계정의 전적은 만들지 않습니다. **전체 화면** 버튼 또는 F11로 프로젝터·TV에 송출합니다. 경기 선택으로 돌아가거나 다른 방을 선택해도 선수의 경기에는 영향을 주지 않습니다. 관리자도 중계실을 이용할 수 있습니다.

중계 화면은 큰 점수판·플레이어 이름·차례·제한 시간·승패와 공개된 게임판을 제공합니다. 흑과 백의 숫자와 손패, 해전의 미격침 함대와 개인 탐지 정보, 코드 브레이커의 진행 중 비밀 코드, 함수 블랙박스의 진행 중 질문·계수·비용은 **중계 API 응답에도 포함하지 않습니다.** 라운드 종료 때 규칙상 공개된 정답과 양측 풀이 종료 후 결과만 표시합니다. 연습 도우미나 조작 폼은 제공하지 않습니다.

중계 API는 `/api/broadcast/rooms`, `/api/broadcast/rooms/:code`의 GET만 허용하며, 승인된 `broadcast` 또는 `admin` 역할만 사용할 수 있습니다. 중계 계정은 방 생성·입장·레디·캐릭터 변경·착수·기권·재대결·전적 저장이 서버에서도 차단됩니다. 중계 조회도 기존 무료 API·Firebase 구성을 이용하며 별도 유료 서비스는 필요하지 않습니다. 중계 기기가 한 대 늘 때마다 해당 화면의 조회량도 추가됩니다.

검증 명령: `npm test` (중계 권한·정보 보호 포함). 실제 Firebase의 분리된 테스트 공간에서는 `ARCADE_FIREBASE_TEST=1`로 `tests/broadcast.test.mjs`를 실행합니다.

## 게임 흐름

- 라운지 → 게임 준비실 → 플레이 → 결과 → 다시 준비하기 순서입니다.
- 설명은 준비실에서만 봅니다. 캐릭터와 게임별 난이도·판 크기도 시작 전에 고릅니다.
- 계산 도우미, 확률·경우의 수·계차표·추론·무르기는 컴퓨터와 연습에서만 제공합니다. 컴퓨터 대결·온라인 대결·기록 경기에서는 제공하지 않습니다. 공격 결과와 코드 피드백 등 실제 규칙에 필요한 공개 정보는 유지합니다.
- 연습과 확률 실험은 전적에 포함하지 않습니다. 기록은 전체·게임별·모드별·상대별로 볼 수 있습니다.
- 순위는 승리 3점·무승부 1점, 동점은 승률 순입니다. 서로 다른 게임의 원점수를 합산하지 않습니다.

## 코드네임 · 한 기기 팀 대전

라운지의 **코드네임**에서 한 기기 팀 대전을 시작합니다. 레드·블루 팀에 팀장 한 명과 팀원을 정하고, 4명 이상이 한 화면을 번갈아 사용합니다. 선공은 무작위 또는 직접 선택할 수 있습니다.

자체 한국어 단어 목록에서 중복 없이 뽑은 25장을 사용합니다. 선공 팀 요원 9명, 후공 팀 요원 8명, 시민 7명, 암살자 1명입니다. 팀장이 정답표를 보고 한 단어와 숫자 힌트를 전달하면 정답표가 가려집니다. 팀원은 카드를 고른 뒤 확정하며, 맞히면 숫자 + 1장까지 추측하거나 차례를 마칠 수 있습니다. 숫자 0은 횟수 제한 없이 추측합니다. 시민·상대 요원은 차례 종료, 암살자는 즉시 패배, 자기 팀 요원을 모두 찾으면 승리합니다.

정답표는 팀장 확인 버튼을 누를 때만 표시하고, 힌트 전달·차례 전환·다른 창으로 이동할 때 가립니다. 같은 기기를 사용하는 방식이므로 팀원이 정답표를 보지 않도록 함께 지켜 주세요. 팀 대전은 개인 전적과 순위에 반영되지 않으며, 온라인 방이나 중계실에서는 제공하지 않습니다.

## 좌표 야구

숫자 야구 규칙을 좌표에 옮긴 1인 추리 게임입니다. 컴퓨터가 성분이 모두 다른 점을 평면 (x, y) 또는 공간 (x, y, z)에 숨기고, 부른 점마다 스트라이크(같은 축의 값 일치)·볼(값은 있지만 다른 축)·아웃으로 판정합니다. 평면의 2B는 y = x 대칭, 공간의 0S 3B는 x = y = z 축 회전, 1S 2B는 평면 x = y 등에 대한 대칭이동으로 읽을 수 있습니다.

성분 범위는 0~9, 1~9, −5~5, −9~9 중에서 고릅니다. 기본 기회는 미니맥스 풀이가 필요로 한 최대 추측 수에 2를 더한 값입니다. 연습에서는 남은 후보 점을 평면 격자나 돌려 볼 수 있는 3D 격자에 표시하고, 판정의 기하적 의미와 미니맥스 힌트를 제공합니다. 기록 경기에서는 부른 점과 판정만 표시합니다.

## 다른 기기에서 온라인 대전

흑과 백, 얼티밋 틱택토, 도트 앤 박스, 피타고라스 사각형 만들기, 캔트 스탑, 함수 그래프 땅따먹기, 좌표 해전, 코드 브레이커, 함수 블랙박스 총 9개를 지원합니다.

각자 **동일한 배포 주소**에서 승인된 자기 계정으로 로그인합니다. 온라인 대전에서 방을 만들고 6자리 코드 또는 초대 링크를 공유합니다. 두 사람이 각자 준비하기를 누르면 자동으로 시작합니다. 방장이 설정을 바꾸면 양측 준비가 해제됩니다. 상대방 비밀번호를 입력할 필요가 없습니다.

서버가 차례·규칙·주사위·숨은 정답·승패를 판정하고 참가자별로 공개 가능한 정보만 응답합니다. 상대 타일, 미격침 함대, 숨은 함수는 상대 기기로 보내지 않습니다. 온라인 전적을 일반 경기 저장 API로 덮어쓸 수 없습니다. 컴퓨터 대결과 개인 기록은 브라우저 판정 기반입니다.

방 버전과 해당 경기 전적은 **같은 Firebase 노드의 ETag 조건부 트랜잭션**으로 저장합니다. 여러 Vercel 인스턴스에서 동시에 요청해도 세 번째 참가자, 중복 수와 중복 결과가 생기지 않습니다. 온라인 경기 ID는 `online~방코드~UUID`이며 해당 방 아래 `matches`에 보관합니다. 사용자 레코드는 정규화된 닉네임의 해시를 키로 사용해 중복 가입도 원자적으로 차단합니다.

경기 중 새로고침하거나 탭을 닫아도 방 URL 또는 참여 방 목록으로 돌아갈 수 있습니다. 기권은 패배로 기록합니다. 차례 제한은 10분, 방 유효 기간은 24시간입니다. 무응답 판정은 다음 방 조회에서 반영됩니다. 다시 대결하면 준비 상태를 초기화하고 이전 전적은 유지합니다.

동기화는 경기 중 3초, 준비실 5초, 종료 후 10초 간격으로 조회합니다. 숨겨진 탭은 15초, 오류 시 최대 30초로 늘리고 방을 벗어나면 멈춥니다. 자기 수는 응답 즉시 반영합니다. 턴제 대전을 위한 구조이며 한 방에서 양측이 계속 접속하면 시간당 약 2,400회 조회와 실제 수 요청이 발생합니다.

**온라인 전적이 방 내부에 있으므로 만료된 방 노드 전체를 삭제하면 전적도 삭제됩니다.** 정리할 때는 `row.state` 등 진행 데이터만 비우고 `matches`는 보존하세요. 랭킹은 개인 경기와 방별 전적을 합산합니다. 오래된 세션·요청 제한 기록은 만료 기준으로 정리할 수 있습니다.

## 보안과 검증

비밀번호는 개별 salt를 적용한 scrypt 해시, 세션은 SHA-256 해시로 저장합니다. 로그인 쿠키는 HttpOnly·SameSite=Strict이며 배포에서는 Secure입니다. 승인·관리자 권한·방 참가 권한은 모든 API에서 서버가 확인합니다. 가입·로그인·비밀번호 변경·방 생성·입장은 DB 기반 요청 제한을 적용합니다.

```powershell
npm test
npm run build
```

실제 Firebase에 연결한 통합 검증:

```powershell
$env:ARCADE_FIREBASE_TEST='1'
node --env-file=.env --test tests/accounts.test.mjs tests/online-rooms.test.mjs tests/password-change.test.mjs
Remove-Item Env:ARCADE_FIREBASE_TEST
```

각 테스트 파일은 임시 SQLite 경로의 해시로 `test_...` 네임스페이스를 만들고 끝나면 해당 테스트 데이터만 정리합니다. 실제 계정의 `arcade` 경로를 사용하지 않습니다. 승인·세션·정지·CSRF·비밀번호 변경, 독립 로그인, 동시 입장·수 충돌, 양측 준비, 재접속, 기권·시간 초과, 결과 원자성·상대별 전적을 검증합니다.

## 주요 파일

- `public/app.js`, `app.css`: 라운지·계정·준비실·전적·관리자 화면
- `public/online.js`, `online.css`: 방과 9개 온라인 게임
- `public/games/items/`: 18개 콘텐츠의 엔진·AI·화면
- `public/games/frame.js`, `runtime.js`, `theme.css`: 공통 경기 흐름과 모드 정책
- `server/handler.js`, `security.js`: API·계정·세션
- `server/rooms.js`, `online-games.js`: 방 생명주기·서버 판정·정보 분리
- `server/store.js`, `firebase-store.js`: SQLite·Firebase 저장소
- `database.rules.json`, `firebase.json`, `.firebaserc`: Firebase 배포 설정
- `vercel.json`, `api/index.js`: Vercel API 라우팅과 서버 진입점

게임 소스: `D:/00_GitHub/mathverse/src/playground` (2026-12-10 복사). 원본 저장소는 수정하지 않았습니다.
