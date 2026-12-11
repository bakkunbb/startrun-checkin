"use server";

import { revalidatePath } from "next/cache";
import { getMember } from "@/lib/member";

type Result = { error?: string };

/** 승인 / 반려(사유) / 대기로 되돌리기. 처리한 사람·시각은 DB 트리거가 기록 */
export async function reviewDues(id: string, status: "approved" | "rejected" | "pending", note?: string): Promise<Result> {
  const staff = await getMember();
  if (!staff?.isStaff) return { error: "운영진만 할 수 있어요." };
  const { error } = await staff.supabase
    .from("dues_payments")
    .update({ status, note: status === "rejected" ? note?.trim() || null : null })
    .eq("id", id);
  if (error) return { error: "처리하지 못했어요. 잠시 뒤에 다시 시도해 주세요." };
  revalidatePath("/admin/dues");
  revalidatePath("/admin/members");
  return {};
}
