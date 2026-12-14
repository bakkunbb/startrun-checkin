"use server";

import { revalidatePath } from "next/cache";
import { getMember } from "@/lib/member";
import { makeRecordRepository } from "@/features/records/data/supabaseRecordRepository";
import { removeRecord } from "@/features/records/domain/usecases/removeRecord";
import { saveScreenshots } from "@/features/records/domain/usecases/saveScreenshots";
import type { CommitInput } from "@/features/records/domain/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 브라우저가 Storage에 올려 둔 사진들을 기록에 연결하고, 지운 사진을 정리한다 */
export async function commitScreenshots(input: CommitInput): Promise<{ error?: string }> {
  const member = await getMember();
  if (!member) return { error: "다시 로그인해 주세요." };
  if (!member.isActive) return { error: "정회원만 기록을 올릴 수 있어요." };
  if (!UUID.test(input.sessionId) || !UUID.test(input.recordId)) return { error: "잘못된 요청이에요." };

  const result = await saveScreenshots(makeRecordRepository(member.supabase), member.userId, input);
  if (!result.error) revalidatePath("/sessions");
  return result;
}

/** 내 기록 통째로 삭제 (사진 파일 포함) */
export async function deleteRecord(sessionId: string): Promise<{ error?: string }> {
  const member = await getMember();
  if (!member) return { error: "다시 로그인해 주세요." };
  if (!member.isActive) return { error: "정회원만 기록을 지울 수 있어요." };

  const result = await removeRecord(makeRecordRepository(member.supabase), { sessionId, userId: member.userId });
  if (!result.error) revalidatePath("/sessions");
  return result;
}
