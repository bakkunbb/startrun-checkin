# StartRun Admin

StartRun 러닝 크루의 **훈련 일정 공지·참석(RSVP), QR 체크인 출석, 훈련 기록 업로드, 운영 관리(회비·그룹·훈련 분류)**를 위한 웹 서비스. 멤버용 화면(모바일 전용)과 운영진용 화면(모바일·데스크톱)으로 나뉜다.

기존 개인용 러닝 기록 앱 [StartRun](https://github.com/bakkunbb/startrun) (로컬: `~/Documents/projects/startrun`)에서 출발했지만, 1차 범위에서는 앱과 연동하지 않고 웹에서 기록을 직접 올린다.

## 소통 규칙

- 사용자와는 **한국어**로 소통한다. 커밋 메시지·문서도 한국어 기본 (Conventional Commits + 한국어 본문, 예: `feat(db): ...`).
- **개발 방식**: 빠른 개발 우선. Claude가 구현하되 단위를 작게 쪼개고, 사용자가 단위마다 검수·이해한 뒤 다음으로 넘어간다. (기존 startrun의 "계약·테스트만 제공, 본문은 사용자가 작성" 방식은 이 프로젝트에서 쓰지 않음)
- 결정이 생기면 [docs/decisions.md](docs/decisions.md)에 이유와 함께 한 줄 추가한다.

## 현재 상태 (2026-12-11)

- **기획·화면 구성 완료** (Claude Artifacts 프로토타입): https://claude.ai/artifact/7s2FF1hQpCKPNr9swY1d1N — 페이지 3개(회원 / 운영진 모바일 / 운영진 데스크톱). 화면별 기능과 규칙은 [docs/project-brief.md](docs/project-brief.md).
- **코드**: Next.js(App Router) + TypeScript + Tailwind + Supabase. 로그인·가입, 멤버 훈련 일정+RSVP, 운영진 일정 목록·등록·참석자 명단까지 12/10 초안 기준으로 구현되어 있음. **프로토타입 이전의 디자인·흐름이라 다시 맞춰야 함.**
- **DB**: Supabase 원격 프로젝트에 12/10 초안 마이그레이션(`supabase/migrations/`) 적용됨. 이후 결정(훈련 분류, 그룹 기준 기록, 회비 승인 상태, RSVP 단순화, 기록 업로드 구조 등)은 **아직 스키마 미반영**. 목표 상태는 project-brief의 "데이터 모델".
- GitHub private 저장소 `startrun-admin`.

## 다음 단계

1. 스키마 변경안을 사용자에게 보여주고 확인받은 뒤 마이그레이션 적용
2. Next.js 화면을 프로토타입에 맞춰 단위별로 다시 구현 (그린 톤, 큰 글씨, 회원 하단 탭)
3. 기록 업로드(스크린샷 Storage, Suunto JSON 파싱) → Garmin 연동은 그다음

## 문서

- [docs/project-brief.md](docs/project-brief.md) — 현재 기준 기획: 목표, 프로토타입, 역할·권한, 화면별 기능, 규칙, 목표 데이터 모델, 열린 질문
- [docs/decisions.md](docs/decisions.md) — 결정 로그 (이유·번복 이력 포함)
- [docs/startrun-app-analysis.md](docs/startrun-app-analysis.md) — 기존 StartRun 앱 구조 분석 (앱 연동 시 참고)
