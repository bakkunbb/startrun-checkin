// 내 정보의 회비: 이번 분기는 항상, 다음 분기는 모집이 열렸거나 이미 요청한 게 있을 때 보여 준다
import type { DuesRepository } from "../repository";
import type { DuesStatus } from "../types";

export type MyDuesRow = { quarter: string; status: DuesStatus | null; note: string | null; canRequest: boolean };

export async function getMyDues(
  repo: Pick<DuesRepository, "listForMember">,
  { memberId, quarter, nextQuarter, canRequest }: {
    memberId: string;
    quarter: string;
    nextQuarter: string;
    canRequest: (quarter: string) => boolean;
  },
): Promise<{ rows: MyDuesRow[]; nextOpen: boolean }> {
  const payments = await repo.listForMember(memberId, [quarter, nextQuarter]);
  const nextOpen = canRequest(nextQuarter);
  const showNext = nextOpen || payments.some((p) => p.quarter === nextQuarter);

  const rows = (showNext ? [quarter, nextQuarter] : [quarter]).map((q) => {
    const payment = payments.find((p) => p.quarter === q);
    return { quarter: q, status: payment?.status ?? null, note: payment?.note ?? null, canRequest: canRequest(q) };
  });
  return { rows, nextOpen };
}
