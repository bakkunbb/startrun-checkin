"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getMember } from "@/lib/member";
import { makeSessionRepository } from "@/features/sessions/data/supabaseSessionRepository";
import type { SessionInput } from "@/features/sessions/domain/sessionInput";
import { saveSession as saveSessionUseCase } from "@/features/sessions/domain/usecases/saveSession";

/** 입력값 되돌려주기: 오류가 나도 폼이 비워지지 않도록, 보낸 값을 그대로 돌려준다 */
export type SessionFormEcho = SessionInput;
/** nonce: 응답마다 달라지는 값. 폼을 새 값으로 다시 그릴 때 key로 쓴다 */
export type SessionFormState = { error?: string; values?: SessionFormEcho; id?: string; nonce?: string };

/**
 * 훈련 일정 등록·수정 (id가 있으면 수정). 폼을 읽어 유스케이스에 넘긴다.
 * 등록이 끝나면 체크인 QR 화면으로, 수정이 끝나면 목록으로.
 */
export async function saveSession(_prev: SessionFormState, formData: FormData): Promise<SessionFormState> {
  const member = await getMember();
  if (!member?.isStaff) return { error: "운영진만 할 수 있어요." };

  const get = (k: string) => String(formData.get(k) ?? "").trim();
  const id = get("id") || undefined;
  const input: SessionInput = {
    title: get("title"),
    categoryId: get("category_id"),
    details: get("details"),
    location: get("location"),
    date: get("date"),
    time: get("time"),
    groupValues: Object.fromEntries([...formData.entries()].filter(([k]) => k.startsWith("gv_")).map(([k, v]) => [k.slice(3), String(v)])),
    useGroupValues: formData.get("use_group_values") === "on",
    cancelled: formData.get("cancelled") === "on",
  };

  const result = await saveSessionUseCase(makeSessionRepository(member.supabase), { id, input, userId: member.userId, now: Date.now() });
  if (!result.ok) return { error: result.error, values: input, id: result.savedId, nonce: String(Date.now()) };

  revalidatePath("/admin/sessions");
  revalidatePath("/sessions");
  redirect(result.created ? `/admin/sessions/${result.id}/qr` : "/admin/sessions");
}
