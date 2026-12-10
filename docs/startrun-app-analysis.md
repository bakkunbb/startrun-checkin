# 기존 StartRun 앱 분석

- 저장소: https://github.com/bakkunbb/startrun (public)
- 로컬: `~/Documents/projects/startrun`
- 확인 시점: 2026-12-10 (최근 커밋: `chore(ios): Xcode 프로젝트 파일 재동기화`, 그 전에 PR #17 stats-and-sections 머지)

## 개요

여러 러닝 앱에 흩어진 기록을 **스크린샷 한 장으로 모으는** 개인용 러닝 기록 앱. 결과 화면 스크린샷을 Claude Vision으로 읽어 거리·시간·심박·구간을 추출하고, 사용자가 검토 후 저장한다.

## 스택

- React Native 0.86 (bare) + TypeScript, React 19
- React Navigation (native-stack, bottom-tabs)
- TanStack Query + Zustand
- op-sqlite (로컬 저장, 오프라인 조회)
- Supabase Edge Function (Deno) `extract-activity` → Claude API (스크린샷 추출 전용)
- Jest + ts-jest, 테스트는 better-sqlite3로 Node에서 실제 SQLite 검증

## 아키텍처

feature 단위 Clean Architecture. 의존 방향 `presentation → domain ← data`. `domain`은 SQLite도 Claude API도 모른다.

```text
src/
├─ app/        # navigation, theme, providers
├─ core/       # database(adapter·migrations), di, config, ui, utils, media
└─ features/
   ├─ activity/   # 기록 목록·상세·통계 (domain/data/presentation)
   └─ ai-import/  # 스크린샷 추출·검토
```

## 도메인 모델 (`src/features/activity/domain/entities`)

- `Activity`: `id, source('gps'|'strava'|'health'|'ai_import'), startedAt, distanceMeters, durationSeconds, heartRate?, calories?, note?, externalId?, laps?, splits?, splitUnitMeters?`
- `Segment`: `index(1-based), distanceMeters, durationSeconds, heartRate?`
- 구간은 `split`(거리 기준 자동 분할)과 `lap`(사용자가 끊은 랩)으로 구분. 랩이 있으면 랩 우선 표시.
- 파생 계산 함수: `paceSecPerKm`, `primarySegments`, `segmentSummary`, `isRemainder`(마지막 분할이 단위의 90% 미만이면 자투리), `inferSegmentKind`

## 로컬 DB 스키마 (`src/core/database/migrations.ts`, PRAGMA user_version 기반)

- `activities(id, source, started_at, distance_m, duration_s, calories, note, external_id, split_unit_m, avg_hr)`
- `activity_segments(activity_id, kind['split'|'lap'], idx, distance_m, duration_s, hr)` PK `(activity_id, kind, idx)`
- `(source, external_id)` 유니크 인덱스

## 설계 원칙 (어드민에서도 유지할 것)

- **페이스·자투리 여부는 저장하지 않고 항상 거리·시간에서 파생 계산.** 서버 스키마에서도 동일하게.
- 구간 종류를 판단 못하면 랩으로 폴백 + 경고.
- AI 추출 결과는 반드시 사용자 검토를 거친 뒤 저장.

## 어드민 연동 시 고려점

- **기록 업로드 경로가 없다.** 서버 테이블(Supabase Postgres) + 앱 쪽 동기화 기능이 필요.
  - 앱의 `activity` feature에 원격 datasource/repository를 추가하는 형태가 Clean Architecture 구조와 맞음.
  - 로컬 `id`(TEXT)를 그대로 서버 PK로 쓸 수 있으면 동기화가 단순해짐 (UUID 여부 확인 필요).
- 인증이 없다. 멤버 식별을 위해 Supabase Auth 등 로그인 도입 필요.
- 도메인 계산 함수(`segmentSummary` 등)를 웹에서도 쓰려면 공유 패키지(모노레포) 또는 복제가 필요 → 저장소 구조 결정에 영향.
- 기존 개발 방식: `.guide/GUIDE_*.md`에 계약·테스트를 주고 사용자가 구현.
