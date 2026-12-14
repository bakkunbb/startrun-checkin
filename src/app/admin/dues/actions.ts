"use server";

import { revalidatePath } from "next/cache";
import { makeDuesRepository } from "@/features/dues/data/supabaseDuesRepository";
import { reviewDues as saveReview } from "@/features/dues/domain/usecases/reviewDues";
import { getMember } from "@/lib/member";

type Result = { error?: string };

/** 승인 / 반려(사유) / 대기로 되돌리기. 처리한 사람·시각은 DB 트리거가 기록 */
export async function reviewDues(id: string, status: "approved" | "rejected" | "pending", note?: string): Promise<Result> {
  const staff = await getMember();
  if (!staff?.isStaff) return { error: "운영진만 할 수 있어요." };
  const result = await saveReview(makeDuesRepository(staff.supabase), { id, status, note });
  if (result.error) return result;
  revalidatePath("/admin/dues");
  revalidatePath("/admin/members");
  return {};
}
