// AttendanceRepository의 Supabase 구현. DB 행 모양은 이 파일 밖으로 나가지 않는다.
// 연결은 로그인한 사용자별(RLS)이므로 요청마다 만든다
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { AttendanceRepository } from "../domain/repository";

export function makeAttendanceRepository(db: SupabaseClient<Database>): AttendanceRepository {
  return {
    async listAttendedBetween(memberId, fromIso, toIso) {
      // !inner가 있어야 훈련 시각 조건이 출석 행까지 거른다
      const { data } = await db
        .from("attendances")
        .select("session_id, training_sessions!inner(starts_at, location, title, cancelled_at, training_categories(name))")
        .eq("member_id", memberId)
        .gte("training_sessions.starts_at", fromIso)
        .lt("training_sessions.starts_at", toIso);
      return (data ?? []).map(({ session_id, training_sessions: s }) => ({
        sessionId: session_id,
        startsAt: s.starts_at,
        location: s.location,
        title: s.title,
        categoryName: s.training_categories?.name ?? null,
        cancelled: !!s.cancelled_at,
      }));
    },

    async countSessionsBetween(fromIso, toIso) {
      // training_sessions는 RLS 때문에 준회원에게 일부만 보여서 뷰를 센다
      const { data } = await db.from("session_slots").select("id").eq("cancelled", false).gte("starts_at", fromIso).lt("starts_at", toIso);
      return (data ?? []).length;
    },

    async listRecordIds(memberId, sessionIds) {
      const { data } = await db.from("activity_records").select("id, session_id").eq("member_id", memberId).in("session_id", sessionIds);
      return (data ?? []).map((r) => ({ sessionId: r.session_id, recordId: r.id }));
    },

    async checkIn(sessionId, token) {
      const { error } = await db.rpc("check_in", { p_session_id: sessionId, p_token: token });
      return error ? { ok: false, reason: error.message } : { ok: true };
    },

    async findCheckedInSession(sessionId) {
      const [{ data: s }, { data: detail }, { data: values }] = await Promise.all([
        db.from("training_sessions").select("starts_at, location, title, training_categories(name)").eq("id", sessionId).single(),
        db.from("session_details").select("details").eq("session_id", sessionId).maybeSingle(),
        db.from("session_group_values").select("group_id, value").eq("session_id", sessionId),
      ]);
      if (!s) return null;
      return {
        startsAt: s.starts_at,
        location: s.location,
        title: s.title,
        categoryName: s.training_categories?.name ?? null,
        details: detail?.details ?? null,
        groupValues: (values ?? []).map((v) => ({ groupId: v.group_id, value: v.value })),
      };
    },
  };
}
