// 출석의 타입. domain은 Supabase·Next·React를 모른다

/** 출석한 훈련 하나 (취소 여부는 거를 때만 쓴다) */
export type AttendedSession = {
  sessionId: string;
  startsAt: string;
  location: string;
  title: string;
  categoryName: string | null;
  cancelled: boolean;
};

/** 체크인 직후 보여주는 훈련 내용 */
export type CheckedInSession = {
  startsAt: string;
  location: string;
  title: string;
  categoryName: string | null;
  details: string | null;
  groupValues: { groupId: string; value: string }[];
};
