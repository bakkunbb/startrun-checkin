// RecordRepository의 Supabase 구현. DB 행 모양은 이 파일 밖으로 나가지 않는다.
// 연결은 로그인한 사용자별(RLS)이므로 요청마다 만든다
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { RecordRepository } from "../domain/repository";

const BUCKET = "activity-screenshots";

export function makeRecordRepository(db: SupabaseClient<Database>): RecordRepository {
  return {
    async findSession(sessionId) {
      const { data } = await db.from("training_sessions").select("starts_at, title, cancelled_at").eq("id", sessionId).maybeSingle();
      return data ? { startsAt: data.starts_at, title: data.title, cancelled: !!data.cancelled_at } : null;
    },

    async hasAttended(sessionId, memberId) {
      const { data } = await db.from("attendances").select("session_id").eq("session_id", sessionId).eq("member_id", memberId).maybeSingle();
      return !!data;
    },

    async findRecordId(sessionId, memberId) {
      const { data } = await db.from("activity_records").select("id").eq("session_id", sessionId).eq("member_id", memberId).maybeSingle();
      return data?.id ?? null;
    },

    async listFiles(recordId) {
      const { data } = await db.from("activity_record_files").select("idx, storage_path").eq("record_id", recordId).order("idx");
      return (data ?? []).map((f) => ({ idx: f.idx, path: f.storage_path }));
    },

    async signUrls(paths) {
      // 1시간짜리 주소
      const { data } = await db.storage.from(BUCKET).createSignedUrls(paths, 3600);
      return paths.map((_, i) => data?.[i]?.signedUrl || null);
    },

    async createRecord({ id, sessionId, memberId }) {
      const { error } = await db.from("activity_records").insert({ id, session_id: sessionId, member_id: memberId, source: "screenshot" });
      return !error;
    },

    async touchRecord(recordId) {
      // 값은 그대로지만 갱신하면 DB 트리거가 updated_at을 바꾼다
      await db.from("activity_records").update({ source: "screenshot" }).eq("id", recordId);
    },

    async deleteRecord(recordId) {
      const { error } = await db.from("activity_records").delete().eq("id", recordId);
      return !error;
    },

    async addFiles(recordId, files) {
      const { error } = await db.from("activity_record_files").insert(files.map((f) => ({ record_id: recordId, idx: f.idx, storage_path: f.path })));
      return !error;
    },

    async deleteFiles(recordId, idxs) {
      const { error } = await db.from("activity_record_files").delete().eq("record_id", recordId).in("idx", idxs);
      return !error;
    },

    async removeStoredFiles(paths) {
      await db.storage.from(BUCKET).remove(paths);
    },
  };
}
