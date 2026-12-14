"use server";

import { revalidatePath } from "next/cache";
import { getMember } from "@/lib/member";
import { makeSessionRepository } from "@/features/sessions/data/supabaseSessionRepository";
import { setGoing as setGoingUseCase } from "@/features/sessions/domain/usecases/setGoing";

/** 참석 표시하기 / 취소하기. 행이 있으면 참석 */
export async function setGoing(sessionId: string, going: boolean): Promise<{ error?: string }> {
  const member = await getMember();
  if (!member) return { error: "다시 로그인해 주세요." };

  const result = await setGoingUseCase(makeSessionRepository(member.supabase), { sessionId, userId: member.userId, going });
  if (!result.error) revalidatePath("/sessions");
  return result;
}
