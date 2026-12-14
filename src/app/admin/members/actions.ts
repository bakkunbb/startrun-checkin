"use server";

import { revalidatePath } from "next/cache";
import { makeMemberRepository } from "@/features/members/data/supabaseMemberRepository";
import { getMember } from "@/lib/member";

/** 멤버 그룹 변경 (null = 미정) */
export async function setMemberGroup(memberId: string, groupId: string | null): Promise<{ error?: string }> {
  const staff = await getMember();
  if (!staff?.isStaff) return { error: "운영진만 할 수 있어요." };
  if (!(await makeMemberRepository(staff.supabase).setGroup(memberId, groupId))) return { error: "그룹을 바꾸지 못했어요." };
  revalidatePath("/admin/members");
  return {};
}
