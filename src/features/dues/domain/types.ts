export type DuesStatus = "approved" | "pending" | "rejected";

/** 분기 하나에 대한 내 회비 행 */
export type DuesPayment = { id: string; quarter: string; status: DuesStatus; note: string | null };

/** 운영진 화면에 함께 보여 줄 요청한 회원 */
type Requester = { memberName: string; groupName: string | null };

export type PendingDues = Requester & { id: string; quarter: string; requestedAt: string };

export type ReviewedDues = Requester & {
  id: string;
  quarter: string;
  status: Exclude<DuesStatus, "pending">;
  note: string | null;
  reviewedAt: string | null;
};
