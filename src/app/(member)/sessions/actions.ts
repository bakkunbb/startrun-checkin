"use server";

import { revalidatePath } from "next/cache";
import { getMember } from "@/lib/member";

/** 참석 표시하기 / 취소하기. 행이 있으면 참석 */
export async function setGoing(sessionId: string, going: boolean): Promise<{ error?: string }> {
  const member = await getMember();
  if (!member) return { error: "다시 로그인해 주세요." };
  const { supabase, userId } = member;

  const { error } = going
    ? await supabase.from("rsvps").insert({ session_id: sessionId, member_id: userId })
    : await supabase.from("rsvps").delete().eq("session_id", sessionId).eq("member_id", userId);

  // 이미 참석 중인데 또 누른 경우(중복)는 성공으로 본다
  if (error && error.code !== "23505") {
    return { error: going ? "참석할 수 없는 훈련이에요. (시작했거나 취소됨)" : "참석을 취소하지 못했어요." };
  }

  revalidatePath("/sessions");
  return {};
}
