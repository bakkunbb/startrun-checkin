import { describe, expect, it, vi } from "vitest";
import { checkIn } from "./usecases/checkIn";
import { getMonthlyAttendance } from "./usecases/getMonthlyAttendance";
import type { AttendedSession, CheckedInSession } from "./types";

const attended = (sessionId: string, startsAt: string, over: Partial<AttendedSession> = {}): AttendedSession => ({
  sessionId,
  startsAt,
  location: "운동장",
  title: "훈련",
  categoryName: "인터벌",
  cancelled: false,
  ...over,
});

describe("getMonthlyAttendance", () => {
  it("취소된 훈련을 빼고 최근 순으로 놓고, 분류별 횟수와 기록을 붙인다", async () => {
    const listAttendedBetween = vi.fn(async () => [
      attended("a", "2026-12-01T10:00:00+00:00"),
      attended("c", "2026-12-08T10:00:00+00:00", { cancelled: true }),
      attended("b", "2026-12-05T10:00:00+00:00", { categoryName: null }),
    ]);
    const listRecordIds = vi.fn(async () => [{ sessionId: "a", recordId: "r1" }]);
    const result = await getMonthlyAttendance(
      { listAttendedBetween, countSessionsBetween: async () => 5, listRecordIds },
      { memberId: "me", month: "2026-12" },
    );

    expect(listAttendedBetween).toHaveBeenCalledWith("me", "2026-11-30T15:00:00.000Z", "2026-12-31T15:00:00.000Z");
    expect(listRecordIds).toHaveBeenCalledWith("me", ["b", "a"]);
    expect(result.sessions.map((s) => [s.sessionId, s.recordId])).toEqual([["b", null], ["a", "r1"]]);
    expect(result.total).toBe(5);
    expect(result.categoryCounts).toEqual([{ name: "기타", count: 1 }, { name: "인터벌", count: 1 }]);
  });

  it("출석이 없으면 기록을 조회하지 않는다", async () => {
    const listRecordIds = vi.fn(async () => []);
    await getMonthlyAttendance(
      { listAttendedBetween: async () => [], countSessionsBetween: async () => 0, listRecordIds },
      { memberId: "me", month: "2026-12" },
    );
    expect(listRecordIds).not.toHaveBeenCalled();
  });
});

describe("checkIn", () => {
  const session: CheckedInSession = {
    startsAt: "2026-12-14T10:00:00+00:00",
    location: "운동장",
    title: "훈련",
    categoryName: null,
    details: "10set",
    groupValues: [{ groupId: "g1", value: "4:30" }],
  };
  const input = { sessionId: "s", token: "t", groupId: "g1" };

  it("성공하면 내 그룹의 값만 고른다", async () => {
    const repo = { checkIn: async () => ({ ok: true as const }), findCheckedInSession: async () => session };
    const mine = await checkIn(repo, input);
    expect(mine.ok && mine.session?.myValue).toBe("4:30");
    const none = await checkIn(repo, { ...input, groupId: null });
    expect(none.ok && none.session?.myValue).toBeNull();
  });

  it("실패하면 한국어 사유만 그대로 보여주고 훈련은 읽지 않는다", async () => {
    const findCheckedInSession = vi.fn(async () => session);
    const fail = (reason: string) => checkIn({ checkIn: async () => ({ ok: false, reason }), findCheckedInSession }, input);
    expect(await fail("정회원만 체크인할 수 있습니다")).toEqual({ ok: false, message: "정회원만 체크인할 수 있습니다" });
    expect(await fail("invalid input syntax for type uuid")).toEqual({ ok: false, message: "잠시 뒤에 다시 시도해 주세요." });
    expect(findCheckedInSession).not.toHaveBeenCalled();
  });
});
