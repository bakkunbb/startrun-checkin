# StartRun Checkin

StartRun 러닝 크루의 **훈련 일정 공지·참석(RSVP), QR 체크인 출석, 훈련 기록 업로드, 운영 관리(회비·그룹·훈련 분류)**를 위한 웹 서비스. 멤버용 화면(모바일 전용)과 운영진용 화면(모바일·데스크톱)으로 나뉜다.

기존 개인용 러닝 기록 앱 [StartRun](https://github.com/bakkunbb/startrun) (로컬: `~/Documents/projects/startrun`)에서 출발했지만, 1차 범위에서는 앱과 연동하지 않고 웹에서 기록을 직접 올린다.

## 소통 규칙

- 사용자와는 **한국어**로 소통한다. 커밋 메시지·문서도 한국어 기본 (Conventional Commits + 한국어 본문, 예: `feat(db): ...`).
- **개발 방식**: 빠른 개발 우선. Claude가 구현하되 단위를 작게 쪼개고, 사용자가 단위마다 검수·이해한 뒤 다음으로 넘어간다. (기존 startrun의 "계약·테스트만 제공, 본문은 사용자가 작성" 방식은 이 프로젝트에서 쓰지 않음)
- 결정이 생기면 [docs/decisions.md](docs/decisions.md)에 이유와 함께 한 줄 추가한다.
- advisor 도구가 켜져 있으면(`/advisor`) 방향을 정하기 전, 같은 에러가 두 번 이상 날 때, 작업 완료를 보고하기 전에 호출한다.

## 코드 구조 (clean architecture)

- `src/app/`: 화면·라우팅·서버 액션. 액션은 로그인 확인 → 입력 읽기 → 유스케이스 호출 → `revalidatePath`/`redirect`만 한다.
- `src/features/<기능>/domain/`: 타입, 규칙, 저장소 인터페이스(`repository.ts`), `usecases/`. Supabase·Next·React·`data`를 가져오지 않는다(lint로 막음). 테스트는 `npm test`.
- `src/features/<기능>/data/`: Supabase 구현. DB 행 모양은 여기서 domain 타입으로 바꾼다. `make…Repository(supabase)`로 요청마다 만든다.
- 유스케이스는 규칙이 있거나 화면용으로 조합할 때만. 단순 조회는 저장소를 바로 부른다.
- **진행 상황**: `sessions` 완료(본보기, 로그인 화면 동작 확인함), `attendance`(체크인·월별 출석) 완료(화면 확인함). `records`(스크린샷) 완료. `members`(가입·최고 기록·운영진 멤버 관리) 완료(화면 확인함). `dues`(회비 요청·승인, 내 정보·내 기록의 회비 조회) 완료(화면 확인함). `settings`(그룹·훈련 분류 설정) 완료(화면 확인함). 기능 폴더로의 리팩터링은 끝났고, `app/`에 남은 DB·저장소 직접 호출은 스크린샷 파일 업로드(`RecordForm.tsx`, 브라우저에서 저장소로 바로 올림)뿐이다. 로그인·로그아웃·인증 콜백과 요청별 로그인 정보(`lib/member.ts`)는 기능 폴더 밖에 둔다.

## 화면 작업 순서

1. 새 화면이나 큰 UI 변경은 `frontend-design`으로 작성한다.
2. 작성한 뒤 `ui-ux-pro-max`로 접근성과 UX 불편이 없는지 확인한다.
2. 전체 화면이 끝나면 `web-design-guidelines`로 한 번에 검수한다.

디자인 기준은 정해져 있다. 새 색·글꼴을 만들지 않고 `src/app/globals.css`의 색과 토큰(글자 13/15/17/24px는 `text-caption/body/title/display`, 굵기 400·`font-strong`(600)·`font-num`(700), 모서리 `rounded-card`, 테두리 1px, 그림자 없음), 버튼 높이 48px(`h-12`), 회원 하단 탭 3개(56px + 안전영역) 안에서 작업한다. 회원 화면에는 상단 이름·등급 줄이 없다(화면 제목은 `sr-only`). 기준 시안: [docs/mockups/refine-all.html](docs/mockups/refine-all.html) 토큰 자체를 바꿔야 하는 문제(예: 대비 부족)는 사용자에게 먼저 묻는다.

## 현재 상태 (2026-12-12)

- **기획·화면 구성 완료** (Claude Artifacts 프로토타입): https://claude.ai/artifact/7s2FF1hQpCKPNr9swY1d1N — 페이지 3개(회원 / 운영진 모바일 / 운영진 데스크톱). 화면별 기능과 규칙은 [docs/project-brief.md](docs/project-brief.md).
- **코드**: Next.js(App Router) + TypeScript + Tailwind + Supabase. 프로토타입 기준으로 다시 구현한 로그인·가입, 회원 화면(훈련 탭·QR 체크인·내 정보), 운영진 화면(훈련 일정 등록·수정·취소·QR·참석 명단, 회원 관리, 회비 승인, 그룹·분류 설정)이 있음. 회원 `내 기록` 탭은 월별 출석 보기까지. 기록 올리기(스크린샷)는 훈련 탭에서 진입하는 전용 화면으로 구현(순토 json은 후순위). 운영진은 훈련 참석 명단과 멤버 상세(`/admin/members/<id>`)에서 멤버 기록을 본다.
- **DB**: 프로토타입 기준 스키마를 원격에 적용 완료(12/11, 마이그레이션 4개). 설계와 권한 표는 [docs/schema-plan.md](docs/schema-plan.md). `src/lib/supabase/database.types.ts`는 새 스키마로 재생성됨.
- **회원 화면 디자인 정리 (12/12 적용·검수 완료)**: 토큰 정리, 상단 줄 삭제, 훈련 탭(다음 훈련 크게 + 한 줄 목록 + 참석 명단), 내 기록 탭(월별 출석·분류별 횟수·출석 목록), 내 정보·로그인·가입·체크인. 운영진 화면(`admin/*`)도 같은 토큰으로 정리함(12/12). 시안: [docs/mockups/refine-all.html](docs/mockups/refine-all.html)
- GitHub private 저장소 `startrun-checkin`.
- **속도 개선**: 12/14 리팩터링과 함께 배포하고 배포 환경에서 측정 완료(수치는 [docs/decisions.md](docs/decisions.md)).
- **시연용 배포**: Vercel `bakkun` 팀의 `startrun-checkin` 프로젝트 → https://startrun-checkin.vercel.app (함수 리전은 DB와 같은 서울 `icn1`, `vercel.json`. 지금은 `vercel deploy --prod`로 수동 배포. GitHub 자동 배포는 Vercel GitHub 앱 권한 필요). 데모·시험 계정은 12/14에 모두 삭제함(원격 DB에는 실제 계정만 있음).

## 다음 단계

0. **운영진 계정** (결정은 [docs/decisions.md](docs/decisions.md)): ~~역할 잠금~~(완료) → ~~아이디 로그인 + 계정 생성·비밀번호 재발급 스크립트(`npm run staff`)~~(완료, 배포 전) → ~~비밀번호 변경 화면(`/password`)과 첫 로그인 강제 변경~~(완료, 배포 전) → 배포 후 실제 운영진 계정 생성(1개 만듦, 1개 남음)
- **배포 전 주의**: `20261214000400_profiles_private.sql`은 원격에 미적용. `supabase db push --remote` 직후 배포한다(이전 코드는 참석 명단 이름이 비어 보임). 적용 후 역할별로 읽히는 범위를 확인한다.
- **가입 메일**(진행 중): 배포 → Supabase 대시보드에 Gmail SMTP 설정 → `supabase/templates/confirmation.html`을 `Confirm signup` 양식에 붙여 넣기 → 실제 가입 시험. 그 뒤 회원 비밀번호 찾기.
1. 실서비스 공개 준비: GitHub 자동 배포 연결, ~~데모 계정 정리~~(완료), 환경 변수·도메인·가입 정책 점검
2. (후순위) 기록 올리기 2단계: Suunto `.json` 파싱, Garmin 연동

이전 주소 `startrun-admin.vercel.app`은 이미 공유한 링크를 위해 일부러 남겨 둔 별칭이다(지우지 않는다).

## 문서

- [docs/project-brief.md](docs/project-brief.md) — 현재 기준 기획: 목표, 프로토타입, 역할·권한, 화면별 기능, 규칙, 목표 데이터 모델, 열린 질문
- [docs/decisions.md](docs/decisions.md) — 결정 로그 (이유·번복 이력 포함)
- [docs/schema-plan.md](docs/schema-plan.md) — 스키마 설계: 테이블별 상세, 누가 무엇을 보는지(RLS) 표
- [docs/startrun-app-analysis.md](docs/startrun-app-analysis.md) — 기존 StartRun 앱 구조 분석 (앱 연동 시 참고)
