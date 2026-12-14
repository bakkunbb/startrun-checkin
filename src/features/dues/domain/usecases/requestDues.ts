// "입금했어요 · 승인 요청": 요청이 없으면 새로 만들고, 반려됐으면 다시 대기로
import type { DuesRepository } from "../repository";

export async function requestDues(
  repo: Pick<DuesRepository, "listForMember" | "createRequest" | "setStatus">,
  { memberId, quarter, open }: { memberId: string; quarter: string; open: boolean },
): Promise<{ error?: string }> {
  if (!open) return { error: "지금은 이 분기 승인 요청 기간이 아니에요." };

  const [existing] = await repo.listForMember(memberId, [quarter]);
  // 이미 대기 중이거나 승인됐으면 바꿀 것이 없다 (화면을 새로 그리면 지금 상태가 보인다)
  if (existing && existing.status !== "rejected") return {};

  const sent = existing ? await repo.setStatus(existing.id, "pending", null) : await repo.createRequest(memberId, quarter);
  return sent ? {} : { error: "승인 요청을 보내지 못했어요. 잠시 뒤에 다시 시도해 주세요." };
}
