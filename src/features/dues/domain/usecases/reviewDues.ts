// 운영진의 승인 / 반려 / 대기로 되돌리기. 사유는 반려할 때만 남긴다
import type { DuesRepository } from "../repository";
import type { DuesStatus } from "../types";

export async function reviewDues(
  repo: Pick<DuesRepository, "setStatus">,
  { id, status, note }: { id: string; status: DuesStatus; note?: string },
): Promise<{ error?: string }> {
  const saved = await repo.setStatus(id, status, status === "rejected" ? note?.trim() || null : null);
  return saved ? {} : { error: "처리하지 못했어요. 잠시 뒤에 다시 시도해 주세요." };
}
