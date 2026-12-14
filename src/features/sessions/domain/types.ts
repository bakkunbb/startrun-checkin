// 훈련 일정의 타입. domain은 Supabase·Next·React를 모른다

export type Named = { id: string; name: string };

export type Session = {
  id: string;
  startsAt: string;
  location: string;
  title: string;
  categoryName: string | null;
  cancelled: boolean;
};

/** 준회원이 보는 훈련: 날짜·시간·취소 여부, 지난 훈련만 장소 */
export type SessionSlot = {
  id: string;
  startsAt: string;
  location: string | null;
  cancelled: boolean;
};

export type Rsvp = { sessionId: string; memberId: string };
/** 정회원에게도 보이는 참석 정보 (이름·그룹만) */
export type NamedRsvp = Rsvp & { name: string; groupId: string | null };
export type Attendance = { sessionId: string; memberId: string };
export type SessionDetail = { sessionId: string; details: string };
export type GroupValue = { sessionId: string; groupId: string; value: string };
export type ActivityRecordRef = { id: string; sessionId: string; memberId: string };
export type Person = { id: string; name: string; groupId: string | null };
