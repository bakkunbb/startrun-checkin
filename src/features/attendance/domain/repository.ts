// 출석 저장소가 해야 하는 일. 구현은 ../data 에 있다
import type { AttendedSession, CheckedInSession } from "./types";

export interface AttendanceRepository {
  /** 시작 시각이 from 이상 to 미만인 훈련의 출석. 순서 없음, 취소된 훈련 포함 */
  listAttendedBetween(memberId: string, fromIso: string, toIso: string): Promise<AttendedSession[]>;
  /** 기간 안에 열린 훈련 수 (취소 제외). 정회원이 아니어도 같은 값 */
  countSessionsBetween(fromIso: string, toIso: string): Promise<number>;
  /** 그 사람이 올린 기록. 기록 기능을 분리하기 전까지 여기서 읽는다 */
  listRecordIds(memberId: string, sessionIds: string[]): Promise<{ sessionId: string; recordId: string }[]>;

  /** 시간·자격·코드 검사는 DB(check_in)가 한다. 실패하면 DB가 준 사유를 그대로 담는다 */
  checkIn(sessionId: string, token: string): Promise<{ ok: true } | { ok: false; reason: string }>;
  /** 체크인한 뒤에만 추가 내용과 그룹별 값이 읽힌다 */
  findCheckedInSession(sessionId: string): Promise<CheckedInSession | null>;
}
