// 한 사람의 월별 출석 (회원의 내 기록 탭, 운영진의 멤버 상세)
import { monthRange } from "@/lib/month";
import type { AttendanceRepository } from "../repository";
import type { AttendedSession } from "../types";

export type MonthlyAttendanceItem = AttendedSession & { recordId: string | null };

export type MonthlyAttendance = {
  /** 최근 훈련부터 */
  sessions: MonthlyAttendanceItem[];
  /** 그 달에 열린 훈련 수 (취소 제외) */
  total: number;
  categoryCounts: { name: string; count: number }[];
};

type Repo = Pick<AttendanceRepository, "listAttendedBetween" | "countSessionsBetween" | "listRecordIds">;

/** month는 "2026-12" 형식 */
export async function getMonthlyAttendance(repo: Repo, { memberId, month }: { memberId: string; month: string }): Promise<MonthlyAttendance> {
  const { from, to } = monthRange(month);
  const [attended, total] = await Promise.all([repo.listAttendedBetween(memberId, from, to), repo.countSessionsBetween(from, to)]);

  const held = attended.filter((s) => !s.cancelled).sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  const records = held.length ? await repo.listRecordIds(memberId, held.map((s) => s.sessionId)) : [];
  const recordOf = new Map(records.map((r) => [r.sessionId, r.recordId]));

  const counts = new Map<string, number>();
  for (const s of held) {
    const name = s.categoryName ?? "기타";
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }

  return {
    sessions: held.map((s) => ({ ...s, recordId: recordOf.get(s.sessionId) ?? null })),
    total,
    categoryCounts: [...counts].map(([name, count]) => ({ name, count })),
  };
}
