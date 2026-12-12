"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getMember } from "@/lib/member";
import { kstToIso } from "@/lib/format";

/** 입력값 되돌려주기: 오류가 나도 폼이 비워지지 않도록, 보낸 값을 그대로 돌려준다 */
export type SessionFormEcho = {
  title: string;
  categoryId: string;
  details: string;
  location: string;
  date: string;
  time: string;
  groupValues: Record<string, string>;
  useGroupValues: boolean;
  cancelled: boolean;
};
/** nonce: 응답마다 달라지는 값. 폼을 새 값으로 다시 그릴 때 key로 쓴다 */
export type SessionFormState = { error?: string; values?: SessionFormEcho; id?: string; nonce?: string };

/**
 * 훈련 일정 등록·수정 (id가 있으면 수정).
 * 기본 정보 → 추가 내용(session_details) → 그룹별 값(session_group_values) 순서로 저장.
 * 등록이 끝나면 체크인 QR 화면으로, 수정이 끝나면 목록으로.
 */
export async function saveSession(_prev: SessionFormState, formData: FormData): Promise<SessionFormState> {
  const member = await getMember();
  if (!member?.isStaff) return { error: "운영진만 할 수 있어요." };
  const { supabase, userId } = member;

  const get = (k: string) => String(formData.get(k) ?? "").trim();
  const id = get("id");
  const date = get("date");
  const time = get("time");
  const title = get("title");
  const location = get("location");
  const categoryId = get("category_id");
  const details = get("details");
  const useGroupValues = formData.get("use_group_values") === "on";

  const echo: SessionFormEcho = {
    title,
    categoryId,
    details,
    location,
    date,
    time,
    groupValues: Object.fromEntries([...formData.entries()].filter(([k]) => k.startsWith("gv_")).map(([k, v]) => [k.slice(3), String(v)])),
    useGroupValues,
    cancelled: formData.get("cancelled") === "on",
  };
  const fail = (error: string, savedId?: string): SessionFormState => ({ error, values: echo, id: savedId || undefined, nonce: String(Date.now()) });

  if (!title) return fail("기본 타이틀을 입력해 주세요.");
  if (!categoryId) return fail("훈련 분류를 골라주세요.");
  if (!date || !time) return fail("날짜와 시간을 입력해 주세요.");
  if (!location) return fail("장소를 입력해 주세요.");
  const startsAt = kstToIso(date, time);
  if (Number.isNaN(Date.parse(startsAt))) return fail("날짜와 시간을 다시 확인해 주세요.");

  const base = { title, location, starts_at: startsAt, category_id: categoryId };
  let sessionId = id;

  if (id) {
    // 취소 토글: 켜져 있으면 처음 취소한 시각을 유지, 꺼지면 복구
    const { data: cur } = await supabase.from("training_sessions").select("cancelled_at").eq("id", id).single();
    const cancelled = formData.get("cancelled") === "on";
    const { error } = await supabase
      .from("training_sessions")
      .update({ ...base, cancelled_at: cancelled ? (cur?.cancelled_at ?? new Date().toISOString()) : null })
      .eq("id", id);
    if (error) return fail("저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.", id);
  } else {
    const { data, error } = await supabase
      .from("training_sessions")
      .insert({ ...base, created_by: userId })
      .select("id")
      .single();
    if (error || !data) return fail("등록하지 못했어요. 잠시 뒤에 다시 시도해 주세요.");
    sessionId = data.id;
  }

  // 추가 내용: 비우면 지운다
  const detailRes = details
    ? await supabase.from("session_details").upsert({ session_id: sessionId, details })
    : await supabase.from("session_details").delete().eq("session_id", sessionId);

  // 그룹별 값: 통째로 다시 쓴다 (토글이 꺼져 있으면 모두 지움)
  const values = useGroupValues
    ? [...formData.entries()]
        .filter(([k, v]) => k.startsWith("gv_") && String(v).trim())
        .map(([k, v]) => ({ session_id: sessionId, group_id: k.slice(3), value: String(v).trim() }))
    : [];
  const delRes = await supabase.from("session_group_values").delete().eq("session_id", sessionId);
  const insRes = values.length ? await supabase.from("session_group_values").insert(values) : { error: null };

  if (detailRes.error || delRes.error || insRes.error) {
    // 새로 등록한 경우에도 id를 돌려줘서, 다시 저장하면 중복 등록이 아니라 수정으로 처리된다
    return fail("기본 정보는 저장됐지만 추가 내용이나 그룹별 값을 저장하지 못했어요. 다시 저장해 주세요.", sessionId);
  }

  revalidatePath("/admin/sessions");
  revalidatePath("/sessions");
  redirect(id ? "/admin/sessions" : `/admin/sessions/${sessionId}/qr`);
}
