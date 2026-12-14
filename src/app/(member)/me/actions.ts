"use server";

import { revalidatePath } from "next/cache";
import { makeDuesRepository } from "@/features/dues/data/supabaseDuesRepository";
import { requestDues as sendDuesRequest } from "@/features/dues/domain/usecases/requestDues";
import { makeMemberRepository } from "@/features/members/data/supabaseMemberRepository";
import { getMember } from "@/lib/member";
import { canRequestQuarter } from "@/lib/quarter";
import { readRecords } from "@/lib/time";

function refresh() {
  revalidatePath("/me");
  revalidatePath("/sessions");
}

/** "입금했어요 · 승인 요청". 반려됐던 분기면 다시 대기 상태로 */
export async function requestDues(quarter: string): Promise<{ error?: string }> {
  const member = await getMember();
  if (!member) return { error: "다시 로그인해 주세요." };

  const result = await sendDuesRequest(makeDuesRepository(member.supabase), {
    memberId: member.userId,
    quarter,
    open: canRequestQuarter(quarter),
  });
  if (!result.error) refresh();
  return result;
}

/** 승인 전 요청 취소 */
export async function cancelDuesRequest(quarter: string): Promise<{ error?: string }> {
  const member = await getMember();
  if (!member) return { error: "다시 로그인해 주세요." };
  const cancelled = await makeDuesRepository(member.supabase).cancelPending(member.userId, quarter);
  if (!cancelled) return { error: "요청을 취소하지 못했어요." };
  refresh();
  return {};
}

export type RecordsState = { error?: string; saved?: boolean; fields?: Record<string, string> };

/** 최고 기록 수정. 그룹은 바뀌지 않는다(운영진만 변경) */
export async function saveRecords(_prev: RecordsState, formData: FormData): Promise<RecordsState> {
  const member = await getMember();
  if (!member) return { error: "다시 로그인해 주세요." };

  const get = (k: string) => String(formData.get(k) ?? "").trim();
  // 오류가 나도 입력한 값이 사라지지 않도록 그대로 돌려준다
  const fields = Object.fromEntries(["k10", "half", "full"].flatMap((p) => ["h", "m", "s"].map((u) => [`${p}_${u}`, get(`${p}_${u}`)])));
  const parsed = readRecords(get);
  if (!parsed.records) return { error: parsed.error, fields };

  const saved = await makeMemberRepository(member.supabase).updatePersonalBests(member.userId, parsed.records);
  if (!saved) return { error: "저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.", fields };

  revalidatePath("/me");
  return { saved: true };
}
