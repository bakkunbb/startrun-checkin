"use server";

import { revalidatePath } from "next/cache";
import { getMember } from "@/lib/member";

const BUCKET = "activity-screenshots";
const MAX_FILES = 5;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type CommitInput = {
  sessionId: string;
  /** 기록이 아직 없으면 브라우저가 만든 새 id (파일 경로에 먼저 쓰임) */
  recordId: string;
  add: { idx: number; path: string }[];
  removeIdx: number[];
};

/** 브라우저가 Storage에 올려 둔 사진들을 기록에 연결하고, 지운 사진을 정리한다 */
export async function commitScreenshots(input: CommitInput): Promise<{ error?: string }> {
  const member = await getMember();
  if (!member) return { error: "다시 로그인해 주세요." };
  if (!member.isActive) return { error: "정회원만 기록을 올릴 수 있어요." };
  const { supabase, userId } = member;
  const { sessionId, add, removeIdx } = input;
  if (!UUID.test(sessionId) || !UUID.test(input.recordId)) return { error: "잘못된 요청이에요." };

  const { data: attended } = await supabase
    .from("attendances")
    .select("session_id")
    .eq("session_id", sessionId)
    .eq("member_id", userId)
    .maybeSingle();
  if (!attended) return { error: "출석한 훈련에만 기록을 올릴 수 있어요." };

  const { data: existing } = await supabase
    .from("activity_records")
    .select("id")
    .eq("session_id", sessionId)
    .eq("member_id", userId)
    .maybeSingle();
  const recordId = existing?.id ?? input.recordId;

  // 내 폴더·이 기록의 경로만, 순번은 1~5
  const prefix = `${userId}/${recordId}/`;
  const badAdd = add.some((a) => !Number.isInteger(a.idx) || a.idx < 1 || a.idx > MAX_FILES || !a.path.startsWith(prefix) || a.path.includes(".."));
  if (badAdd) return { error: "잘못된 요청이에요." };

  const { data: files = [] } = existing
    ? await supabase.from("activity_record_files").select("idx, storage_path").eq("record_id", recordId)
    : { data: [] };
  const current = files ?? [];
  const removed = current.filter((f) => removeIdx.includes(f.idx));
  const kept = current.filter((f) => !removeIdx.includes(f.idx));
  const keptIdx = new Set(kept.map((f) => f.idx));
  if (add.some((a) => keptIdx.has(a.idx)) || new Set(add.map((a) => a.idx)).size !== add.length) {
    return { error: "사진 순번이 겹쳤어요. 다시 시도해 주세요." };
  }
  if (kept.length + add.length === 0) return { error: "사진을 한 장 이상 올려 주세요." };
  if (kept.length + add.length > MAX_FILES) return { error: `사진은 최대 ${MAX_FILES}장까지 올릴 수 있어요.` };

  if (!existing) {
    const { error } = await supabase.from("activity_records").insert({ id: recordId, session_id: sessionId, member_id: userId, source: "screenshot" });
    if (error) return { error: "기록을 저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요." };
  }

  if (removed.length) {
    const { error } = await supabase.from("activity_record_files").delete().eq("record_id", recordId).in("idx", removed.map((f) => f.idx));
    if (error) return { error: "사진을 지우지 못했어요. 다시 시도해 주세요." };
  }
  if (add.length) {
    const { error } = await supabase.from("activity_record_files").insert(add.map((a) => ({ record_id: recordId, idx: a.idx, storage_path: a.path })));
    if (error) return { error: "사진을 기록에 연결하지 못했어요. 다시 시도해 주세요." };
  }
  if (existing) await supabase.from("activity_records").update({ source: "screenshot" }).eq("id", recordId); // 수정 시각 갱신

  if (removed.length) await supabase.storage.from(BUCKET).remove(removed.map((f) => f.storage_path));

  revalidatePath("/sessions");
  return {};
}

/** 내 기록 통째로 삭제 (사진 파일 포함) */
export async function deleteRecord(sessionId: string): Promise<{ error?: string }> {
  const member = await getMember();
  if (!member) return { error: "다시 로그인해 주세요." };
  if (!member.isActive) return { error: "정회원만 기록을 지울 수 있어요." };
  const { supabase, userId } = member;

  const { data: record } = await supabase.from("activity_records").select("id").eq("session_id", sessionId).eq("member_id", userId).maybeSingle();
  if (!record) return {};
  const { data: files } = await supabase.from("activity_record_files").select("storage_path").eq("record_id", record.id);

  const { error } = await supabase.from("activity_records").delete().eq("id", record.id);
  if (error) return { error: "기록을 지우지 못했어요. 다시 시도해 주세요." };
  if (files?.length) await supabase.storage.from(BUCKET).remove(files.map((f) => f.storage_path));

  revalidatePath("/sessions");
  return {};
}
