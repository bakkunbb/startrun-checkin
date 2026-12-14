// 회비 저장소가 해야 하는 일. 구현은 ../data 에 있다
import type { DuesPayment, DuesStatus, PendingDues, ReviewedDues } from "./types";

export interface DuesRepository {
  listForMember(memberId: string, quarters: string[]): Promise<DuesPayment[]>;
  isApproved(memberId: string, quarter: string): Promise<boolean>;

  /** 새 승인 요청(대기) */
  createRequest(memberId: string, quarter: string): Promise<boolean>;
  /** 이미 있는 행을 승인·반려·대기로. 처리자·시각은 DB가 채운다 */
  setStatus(id: string, status: DuesStatus, note: string | null): Promise<boolean>;
  /** 대기 중인 요청만 지운다 */
  cancelPending(memberId: string, quarter: string): Promise<boolean>;

  /** 승인 대기, 요청한 순 */
  listPending(): Promise<PendingDues[]>;
  /** 승인·반려한 것, 최근에 처리한 순 */
  listReviewed(quarters: string[], limit: number): Promise<ReviewedDues[]>;
}
