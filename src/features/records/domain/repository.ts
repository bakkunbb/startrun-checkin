// 기록 저장소가 해야 하는 일. 구현은 ../data 에 있다
import type { RecordFile, SessionForRecord } from "./types";

export interface RecordRepository {
  findSession(sessionId: string): Promise<SessionForRecord | null>;
  hasAttended(sessionId: string, memberId: string): Promise<boolean>;
  findRecordId(sessionId: string, memberId: string): Promise<string | null>;
  /** idx 순 */
  listFiles(recordId: string): Promise<RecordFile[]>;
  /** paths와 같은 순서·길이 */
  signUrls(paths: string[]): Promise<(string | null)[]>;

  createRecord(record: { id: string; sessionId: string; memberId: string }): Promise<boolean>;
  /** 수정 시각을 갱신한다 */
  touchRecord(recordId: string): Promise<void>;
  /** 파일 행도 함께 지워진다 */
  deleteRecord(recordId: string): Promise<boolean>;
  addFiles(recordId: string, files: RecordFile[]): Promise<boolean>;
  deleteFiles(recordId: string, idxs: number[]): Promise<boolean>;
  /** 저장소의 사진 파일 자체를 지운다 */
  removeStoredFiles(paths: string[]): Promise<void>;
}
