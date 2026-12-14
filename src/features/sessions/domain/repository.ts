// 훈련 일정 저장소가 해야 하는 일. 구현은 ../data 에 있다
import type { SessionFields } from "./sessionInput";
import type {
  ActivityRecordRef,
  Attendance,
  GroupValue,
  Named,
  NamedRsvp,
  Person,
  Rsvp,
  Session,
  SessionDetail,
  SessionSlot,
} from "./types";

export type SessionForEdit = SessionFields & {
  id: string;
  cancelled: boolean;
  details: string;
  groupValues: Record<string, string>;
};

export type CheckinPoster = {
  startsAt: string;
  location: string;
  title: string;
  categoryName: string | null;
  cancelled: boolean;
  token: string;
};

export interface SessionRepository {
  /** 시작 시각 오름차순 */
  listSessionsSince(sinceIso: string): Promise<Session[]>;
  /** 시작 시각 오름차순 */
  listSlotsSince(sinceIso: string): Promise<SessionSlot[]>;
  /** 정렬 순서대로 */
  listGroups(): Promise<Named[]>;
  listPeople(): Promise<Person[]>;
  listRsvps(sessionIds: string[]): Promise<Rsvp[]>;
  listNamedRsvps(sessionIds: string[]): Promise<NamedRsvp[]>;
  /** memberId를 주면 그 사람 것만 */
  listAttendances(sessionIds: string[], memberId?: string): Promise<Attendance[]>;
  listDetails(sessionIds: string[]): Promise<SessionDetail[]>;
  listGroupValues(sessionIds: string[]): Promise<GroupValue[]>;
  /** memberId를 주면 그 사람 것만 */
  listRecords(sessionIds: string[], memberId?: string): Promise<ActivityRecordRef[]>;

  /** 정렬 순서대로, 보관된 분류 포함 */
  listCategories(): Promise<{ id: string; name: string; archived: boolean }[]>;
  findForEdit(id: string): Promise<SessionForEdit | null>;
  findCheckinPoster(id: string): Promise<CheckinPoster | null>;

  getCancelledAt(id: string): Promise<string | null>;
  /** 성공하면 새 id, 실패하면 null */
  create(fields: SessionFields, createdBy: string): Promise<string | null>;
  update(id: string, fields: SessionFields & { cancelledAt: string | null }): Promise<boolean>;
  /** null이면 지운다 */
  saveDetails(sessionId: string, details: string | null): Promise<boolean>;
  /** 통째로 다시 쓴다 */
  replaceGroupValues(sessionId: string, values: { groupId: string; value: string }[]): Promise<boolean>;

  addRsvp(sessionId: string, memberId: string): Promise<"ok" | "duplicate" | "failed">;
  removeRsvp(sessionId: string, memberId: string): Promise<boolean>;
}
