// SessionRepository의 Supabase 구현. DB 행 모양은 이 파일 밖으로 나가지 않는다.
// 연결은 로그인한 사용자별(RLS)이므로 요청마다 만든다
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { SessionRepository } from "../domain/repository";
import type { SessionFields } from "../domain/sessionInput";

const toRow = (f: SessionFields) => ({ title: f.title, location: f.location, starts_at: f.startsAt, category_id: f.categoryId });

export function makeSessionRepository(db: SupabaseClient<Database>): SessionRepository {
  return {
    async listSessionsSince(sinceIso) {
      const { data } = await db
        .from("training_sessions")
        .select("id, starts_at, location, title, cancelled_at, training_categories(name)")
        .gte("starts_at", sinceIso)
        .order("starts_at");
      return (data ?? []).map((s) => ({
        id: s.id,
        startsAt: s.starts_at,
        location: s.location,
        title: s.title,
        categoryName: s.training_categories?.name ?? null,
        cancelled: !!s.cancelled_at,
      }));
    },

    async listSlotsSince(sinceIso) {
      const { data } = await db.from("session_slots").select("id, starts_at, cancelled, location").gte("starts_at", sinceIso).order("starts_at");
      // 뷰의 컬럼은 타입상 모두 null 가능
      return (data ?? []).flatMap((s) =>
        s.id && s.starts_at ? [{ id: s.id, startsAt: s.starts_at, location: s.location, cancelled: !!s.cancelled }] : [],
      );
    },

    async listGroups() {
      const { data } = await db.from("groups").select("id, name").order("sort_order");
      return data ?? [];
    },

    async listPeople() {
      const { data } = await db.from("profiles").select("id, name, group_id");
      return (data ?? []).map((p) => ({ id: p.id, name: p.name, groupId: p.group_id }));
    },

    async listRsvps(sessionIds) {
      const { data } = await db.from("rsvps").select("session_id, member_id").in("session_id", sessionIds);
      return (data ?? []).map((r) => ({ sessionId: r.session_id, memberId: r.member_id }));
    },

    async listNamedRsvps(sessionIds) {
      const { data } = await db.from("rsvps").select("session_id, member_id, profiles(name, group_id)").in("session_id", sessionIds);
      return (data ?? []).map((r) => ({
        sessionId: r.session_id,
        memberId: r.member_id,
        name: r.profiles?.name ?? "",
        groupId: r.profiles?.group_id ?? null,
      }));
    },

    async listAttendances(sessionIds, memberId) {
      const query = db.from("attendances").select("session_id, member_id").in("session_id", sessionIds);
      const { data } = await (memberId ? query.eq("member_id", memberId) : query);
      return (data ?? []).map((a) => ({ sessionId: a.session_id, memberId: a.member_id }));
    },

    async listDetails(sessionIds) {
      const { data } = await db.from("session_details").select("session_id, details").in("session_id", sessionIds);
      return (data ?? []).map((d) => ({ sessionId: d.session_id, details: d.details }));
    },

    async listGroupValues(sessionIds) {
      const { data } = await db.from("session_group_values").select("session_id, group_id, value").in("session_id", sessionIds);
      return (data ?? []).map((v) => ({ sessionId: v.session_id, groupId: v.group_id, value: v.value }));
    },

    async listRecords(sessionIds, memberId) {
      const query = db.from("activity_records").select("id, session_id, member_id").in("session_id", sessionIds);
      const { data } = await (memberId ? query.eq("member_id", memberId) : query);
      return (data ?? []).map((r) => ({ id: r.id, sessionId: r.session_id, memberId: r.member_id }));
    },

    async listCategories() {
      const { data } = await db.from("training_categories").select("id, name, archived_at").order("sort_order");
      return (data ?? []).map((c) => ({ id: c.id, name: c.name, archived: !!c.archived_at }));
    },

    async findForEdit(id) {
      const [{ data: s }, { data: detail }, { data: values }] = await Promise.all([
        db.from("training_sessions").select("id, starts_at, location, title, category_id, cancelled_at").eq("id", id).maybeSingle(),
        db.from("session_details").select("details").eq("session_id", id).maybeSingle(),
        db.from("session_group_values").select("group_id, value").eq("session_id", id),
      ]);
      if (!s) return null;
      return {
        id: s.id,
        title: s.title,
        location: s.location,
        startsAt: s.starts_at,
        categoryId: s.category_id,
        cancelled: !!s.cancelled_at,
        details: detail?.details ?? "",
        groupValues: Object.fromEntries((values ?? []).map((v) => [v.group_id, v.value])),
      };
    },

    async findCheckinPoster(id) {
      const [{ data: s }, { data: tok }] = await Promise.all([
        db.from("training_sessions").select("starts_at, location, title, cancelled_at, training_categories(name)").eq("id", id).maybeSingle(),
        db.from("session_checkin_tokens").select("token").eq("session_id", id).maybeSingle(),
      ]);
      if (!s || !tok) return null;
      return {
        startsAt: s.starts_at,
        location: s.location,
        title: s.title,
        categoryName: s.training_categories?.name ?? null,
        cancelled: !!s.cancelled_at,
        token: tok.token,
      };
    },

    async getCancelledAt(id) {
      const { data } = await db.from("training_sessions").select("cancelled_at").eq("id", id).single();
      return data?.cancelled_at ?? null;
    },

    async create(fields, createdBy) {
      const { data, error } = await db
        .from("training_sessions")
        .insert({ ...toRow(fields), created_by: createdBy })
        .select("id")
        .single();
      return error || !data ? null : data.id;
    },

    async update(id, { cancelledAt, ...fields }) {
      const { error } = await db.from("training_sessions").update({ ...toRow(fields), cancelled_at: cancelledAt }).eq("id", id);
      return !error;
    },

    async saveDetails(sessionId, details) {
      const { error } = details
        ? await db.from("session_details").upsert({ session_id: sessionId, details })
        : await db.from("session_details").delete().eq("session_id", sessionId);
      return !error;
    },

    async replaceGroupValues(sessionId, values) {
      const deleted = await db.from("session_group_values").delete().eq("session_id", sessionId);
      const inserted = values.length
        ? await db.from("session_group_values").insert(values.map((v) => ({ session_id: sessionId, group_id: v.groupId, value: v.value })))
        : { error: null };
      return !deleted.error && !inserted.error;
    },

    async addRsvp(sessionId, memberId) {
      const { error } = await db.from("rsvps").insert({ session_id: sessionId, member_id: memberId });
      if (!error) return "ok";
      return error.code === "23505" ? "duplicate" : "failed";
    },

    async removeRsvp(sessionId, memberId) {
      const { error } = await db.from("rsvps").delete().eq("session_id", sessionId).eq("member_id", memberId);
      return !error;
    },
  };
}
