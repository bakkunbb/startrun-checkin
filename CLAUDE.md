# StartRun Admin

StartRun 단체(러닝 크루)의 훈련 스케줄을 관리하고, 멤버가 입력한 운동 기록으로 출석과 훈련 성과를 확인하는 **어드민 웹 애플리케이션**.

기존 개인용 러닝 기록 앱 [StartRun](https://github.com/bakkunbb/startrun) (로컬: `~/Documents/projects/startrun`)의 발전형이다. 기존 앱이 "개인의 운동 기록을 저장"했다면, 이 프로젝트는 "단체가 그 기록을 훈련 관리에 활용"하는 쪽이다.

## 소통 규칙

- 사용자와는 **한국어**로 소통한다. 커밋 메시지·문서도 한국어 기본 (기존 startrun은 `feat(stats): ...` 같은 Conventional Commits + 한국어 본문).
- 기존 startrun에서는 Claude가 `.guide/GUIDE_*.md`로 **계약(인터페이스·스키마·시그니처)과 테스트만 제공하고, 함수 본문은 사용자가 직접 작성**하는 방식으로 진행했다. 이 프로젝트도 같은 방식으로 할지 시작할 때 사용자에게 확인할 것.

## 현재 상태 (2026-12-10)

- 아이디어 단계. 코드 없음, 저장소 미생성.
- 세부 기획은 아직 미정이며 사용자가 고민 중.
- 이 폴더는 claude.ai 프로젝트에서 나눈 컨텍스트를 로컬 Claude Code CLI로 옮기기 위해 만들어졌다.

## 확정된 사실

- 기존 앱은 기록을 **기기 내 SQLite(op-sqlite)에만** 저장한다. Supabase는 스크린샷 AI 추출용 Edge Function에만 쓴다.
- 따라서 어드민에서 출석·성과를 보려면 **앱 → 서버로 기록을 업로드하는 경로가 새로 필요**하다. 어드민 웹만으로는 데이터가 없다.
- 기존 앱 상세 분석은 [docs/startrun-app-analysis.md](docs/startrun-app-analysis.md).

## 미정 사항 (사용자와 정해야 함)

1. **저장소 위치**: 새 저장소(`startrun-admin`) vs 기존 startrun을 모노레포(`apps/mobile`, `apps/admin`)로 전환.
   - 이전 대화에서 Claude 추천: **새 저장소 + Next.js + Supabase**. 기존 앱 포트폴리오 구조를 건드리지 않고 시작할 수 있고, Supabase를 이미 쓰고 있어서. (사용자 미확정)
2. **웹 스택**: 추천안은 Next.js(App Router) + TypeScript + Supabase(Auth/Postgres/RLS). 미확정.
3. **세부 기획**: 사용자 역할, 화면 목록, 데이터 모델, "훈련 성과"의 정의. 초안과 열린 질문은 [docs/project-brief.md](docs/project-brief.md).

## 다음 단계 (제안)

1. 사용자와 기획 정리: 역할·화면·출석 판정 규칙·성과 지표 → `docs/project-brief.md` 갱신
2. 저장소 위치·스택 결정 → `docs/decisions.md`에 기록
3. 서버 데이터 모델(단체·멤버·훈련 스케줄·기록·출석) 초안
4. 기존 앱에 기록 업로드(동기화) 기능 설계
5. 어드민 웹 뼈대 생성

## 문서

- [docs/project-brief.md](docs/project-brief.md) — 기획 초안, 역할·기능 후보, 열린 질문
- [docs/startrun-app-analysis.md](docs/startrun-app-analysis.md) — 기존 StartRun 앱 구조·데이터 모델 분석과 어드민 연동 시 고려점
- [docs/decisions.md](docs/decisions.md) — 결정 로그 (결정할 때마다 추가)
