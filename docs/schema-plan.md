# 스키마 설계 (프로토타입 기준)

상태: **적용 완료** (2026-12-11). 방법 A로 진행 — 12/10 초안 마이그레이션 8개를 지우고 `supabase/migrations/`의 3개 파일로 다시 쓴 뒤 원격 DB를 초기화해 적용했다. 테스트 계정 3개로 49개 동작 항목을 확인했다.
근거: [project-brief.md](project-brief.md)의 화면·규칙, [decisions.md](decisions.md)의 결정.

## 한눈에 보기

| 테이블 | 지금 (12/10 초안) | 바뀌는 것 |
|---|---|---|
| `profiles` | 이름, 역할, 등급(`grade`), 그룹 | 최고 기록 3개 추가. **`grade` 컬럼 삭제** → 이번 분기 회비 승인 여부로 계산 |
| `groups` | 이름만 | 10km 기준 기록(상한), 정렬 순서 추가 |
| `dues_payments` | 운영진이 확인한 납부 기록만 | 멤버가 **요청** → 운영진 **승인/반려**. 상태·처리자·처리 시각 |
| `training_categories` | 없음 | **새로 만듦**. 이름, 순서, 보관 여부 |
| `training_sessions` | 일시, 장소, 타이틀 | 분류(필수), 취소 시각 추가. 추가 내용은 별도 테이블로 |
| `session_details` | 없음 | **새로 만듦**. 추가 내용(체크인 후 공개) |
| `session_group_plans` | 그룹별 긴 내용 | `session_group_values`로 이름 변경, 짧은 값 |
| `session_checkin_tokens` | 있음 | 그대로 |
| `rsvps` | 참석/불참 상태 | **상태 컬럼 삭제**. 행이 있으면 참석 |
| `attendances` | QR 체크인 | 취소된 훈련은 체크인 불가 추가 |
| `activities`, `activity_segments` | 앱 동기화용 | **삭제** (1차 범위 밖) |
| `activity_records` | 없음 | **새로 만듦**. 훈련별 내 기록 (스크린샷/Garmin/Suunto) |
| `activity_record_files` | 없음 | **새로 만듦**. 스크린샷 최대 5장 |
| Storage `activity-screenshots` | 없음 | **새로 만듦**. 비공개 버킷 |

## 테이블별 상세

### profiles
- 추가: `pb_10k_s`, `pb_half_s`, `pb_full_s` (초 단위 정수, 모두 nullable)
- 삭제: `grade` — 정회원 여부는 `dues_payments`에서 이번 분기 승인이 있는지로 계산한다. 운영진이 등급을 따로 맞출 필요가 없고, 분기가 바뀌면 자동으로 준회원이 된다.
- 가입 시(`handle_new_user`): 실명·최고 기록을 가입 정보에서 받아 저장하고, 10km 기록으로 **그룹 자동 배정**. 기록이 없으면 그룹 없음(운영진이 지정).
- 이후 본인이 최고 기록을 고쳐도 그룹은 바뀌지 않음. `group_id`는 운영진만 변경. `role`은 앱에서 바꿀 수 없고 개발자가 관리 키·DB 콘솔로만 지정.

### groups
- 추가: `max_10k_s` (이 시간 **미만**이면 이 그룹, null = 상한 없음), `sort_order`
- 자동 배정 규칙: `sort_order` 순으로 보며 `pb_10k_s < max_10k_s`인 첫 그룹. 해당 없으면 상한 없는 그룹.
- 그룹 삭제 시 소속 멤버는 그룹 없음으로(`on delete set null`).
- 초기 데이터: A(40분) B1(45) B2(50) C1(55) C2(60) D(65) E(70) F(상한 없음).

### dues_payments
- 컬럼: `member_id`, `quarter`(`2026-Q1` 형식), `status`(`pending`/`approved`/`rejected`), `requested_at`, `reviewed_by`, `reviewed_at`, `note`
- 멤버: 본인 것만 요청 가능. **분기 시작 1개월 전 ~ 분기 끝**까지만 요청 가능. 반려되면 다시 요청 가능(상태를 `pending`으로).
- 운영진: 승인/반려. 요청 없이 바로 승인 행을 만들 수도 있음(계좌만 확인하고 처리하는 경우).

### training_categories
- 컬럼: `name`, `sort_order`, `archived_at`
- 이미 훈련에 쓰인 분류는 **삭제 대신 보관**(선택 목록에서만 숨김) — 지난 통계가 깨지지 않게. 쓰인 적 없으면 실제 삭제.
- 초기 데이터: 인터벌, 지속주, 파틀렉, 오르막, 보강운동, 기타.

### training_sessions
- 추가: `category_id`(필수), `cancelled_at`(null이면 정상, 값이 있으면 취소. 지우면 복구)
- `ends_at`은 쓰지 않아서 삭제.

### session_details (새로)
- `session_id`(PK), `details`(추가 내용)
- `training_sessions`에서 분리한 이유: **Supabase의 접근 권한(RLS)은 행 단위**라서, 같은 행 안의 컬럼 하나만 숨길 수 없다. 공개 범위가 다른 정보는 테이블을 나눈다.

### session_group_values (session_group_plans 이름 변경)
- `session_id`, `group_id`, `value`(예: `95초`, `5'00"`)
- 행이 하나도 없으면 "그룹별 값 없음"(등록 화면의 토글 꺼짐).

### rsvps
- `status` 컬럼 삭제. 행이 있으면 참석, 취소하면 행 삭제.
- 정회원(또는 운영진)만, 시작 전이고 취소되지 않은 훈련에만.

### attendances / check_in()
- 체크인 규칙은 그대로(QR 토큰 + 시작 ±1시간 + 정회원). 취소된 훈련 거부만 추가.

### activity_records (새로)
- 컬럼: `session_id`, `member_id`, `source`(`screenshot`/`garmin`/`suunto`), `distance_m`, `duration_s`, `avg_hr`, `raw`(Garmin/Suunto 원본 JSON, 나중에 랩·심박 그래프용), `created_at`, `updated_at`
- 한 훈련에 내 기록 1개(`unique(session_id, member_id)`). 수정은 덮어쓰기.
- **출석한 훈련에만** 생성 가능. 스크린샷이면 숫자 컬럼은 비움.
- 기존 `activities`/`activity_segments`는 앱 동기화용으로 만든 것이라 삭제. 앱 연동을 하게 되면 그때 다시 설계.

### activity_record_files (새로)
- `record_id`, `idx`(1~5), `storage_path`
- 파일은 Storage 비공개 버킷 `activity-screenshots`에 `<member_id>/<record_id>/<idx>-<타임스탬프>.<확장자>`로 저장(같은 순번을 지우고 다시 올려도 경로가 겹치지 않게). 본인과 운영진만 열람.

## 누가 무엇을 볼 수 있나 (RLS)

| 정보 | 준회원 | 정회원 | 운영진 |
|---|---|---|---|
| 예정 훈련 날짜·시간, 취소 여부 | ✅ | ✅ | ✅ |
| 예정 훈련 장소·타이틀·분류 | ❌ | ✅ | ✅ |
| 지난 훈련 장소 | ✅ | ✅ | ✅ |
| 지난 훈련 타이틀·분류 | 출석한 훈련만 | ✅ | ✅ |
| 추가 내용 (`session_details`) | 출석한 훈련만 | 출석한 훈련만 | ✅ |
| 그룹별 값 | 출석한 훈련의 내 그룹만 | 출석한 훈련의 내 그룹만 | ✅ |
| 참석 명단 (`rsvps`) | ❌ | ✅ | ✅ |
| 내 출석·기록 | ✅ (보기만) | ✅ | ✅ |
| 다른 멤버의 기록 | ❌ | ❌ | ✅ |

- 준회원의 "날짜·시간만" 목록은 `training_sessions`를 직접 읽지 않고, 날짜·시간·취소 여부(+지난 훈련 장소)만 돌려주는 **뷰**(`session_slots`)로 읽는다.
- 준회원 표의 "출석한 훈련만"은 정회원이었던 분기에 출석한 경우다. 준회원은 체크인할 수 없으니 새로 생기지 않는다. 그래서 "정회원이었던 분기의 기록만 보기"가 따로 규칙 없이 성립한다.
- 정회원 여부는 `is_active_member()` 하나로 판단: 이번 분기(한국 시간 기준)에 승인된 회비가 있으면 정회원.

- 소유자 권한으로 실행되는 뷰(`security_invoker = false`)는 RLS를 건너뛰므로 **반드시 읽기 전용**으로 둔다. 새 객체에는 `authenticated`에 모든 권한이 기본으로 붙으니 `revoke all` 후 `grant select` 한다.

## 마이그레이션 파일

- `20261211100000_members_groups_dues.sql` — 분기 헬퍼, 그룹(기본 8개), 프로필, 회비
- `20261211100100_training_sessions.sql` — 훈련 분류(기본 6개), 훈련, 출석·체크인, 추가 내용·그룹별 값, QR 토큰, 참석, `session_slots` 뷰
- `20261211100200_activity_records.sql` — 기록, 스크린샷 파일, Storage 버킷과 정책
- `20261211100300_groups_public_read.sql` — 로그인 전 그룹 기준 읽기
- `20261214000000_session_slots_read_only.sql` — `session_slots` 쓰기 권한 회수
- `20261214000100_lock_profile_role.sql` — 역할 잠금
- `20261214000200_must_change_password.sql` — 임시 비밀번호 표시와 해제 트리거
- `20261214000300_rsvp_people.sql` — 참석 명단용 이름·그룹 뷰
- `20261214000400_profiles_private.sql` — 프로필 읽기를 본인·운영진으로 (**배포 직전 적용, 아직 미적용**)

## 기존 데이터 처리 (결정: A)

당시 원격 DB에 있던 건 테스트 데이터뿐이었다(테스트 계정, 테스트 훈련 1개). 방법은 두 가지였다:

- **A. 마이그레이션 정리 후 DB 초기화 (추천)**: 기존 8개 파일을 지우고 위 내용을 담은 깨끗한 마이그레이션으로 다시 쓴 뒤, 원격 DB를 초기화하고 새로 적용. 실제 멤버 데이터가 들어오기 전이라 지금이 마지막 기회이고, 나중에 스키마를 읽을 때 "만들었다가 바꾼" 흔적 없이 한 번에 이해된다. 테스트 계정은 다시 만들어야 함.
- **B. 변경 마이그레이션 추가**: 기존 8개는 두고 바꾸는 내용만 새 파일로 쌓는다. DB 초기화는 필요 없지만, 삭제·이름 변경이 많아 파일이 길고 읽기 어렵다.
