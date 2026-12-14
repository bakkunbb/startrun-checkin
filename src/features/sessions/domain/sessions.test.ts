import { describe, expect, it, vi } from "vitest";
import type { SessionRepository } from "./repository";
import { buildAdminRoster, buildMemberRoster } from "./roster";
import { groupValuesToSave, nextCancelledAt, selectableCategories, validateSession, type SessionInput } from "./sessionInput";
import { hasCheckinOpened, hasNotStarted, isUpcoming } from "./timeRules";
import { getMemberSchedule } from "./usecases/getMemberSchedule";
import { saveSession } from "./usecases/saveSession";
import { setGoing } from "./usecases/setGoing";

const HOUR = 3600 * 1000;
const NOW = Date.parse("2026-12-13T12:00:00+09:00");
const at = (ms: number) => new Date(NOW + ms).toISOString();

describe("시간 규칙", () => {
  it("시작 1시간 후부터는 지난 훈련", () => {
    expect(isUpcoming(at(-HOUR + 1), NOW)).toBe(true);
    expect(isUpcoming(at(-HOUR), NOW)).toBe(false);
  });
  it("참석은 시작 전까지, 체크인은 1시간 전부터", () => {
    expect(hasNotStarted(at(0), NOW)).toBe(false);
    expect(hasCheckinOpened(at(HOUR), NOW)).toBe(true);
    expect(hasCheckinOpened(at(HOUR + 1), NOW)).toBe(false);
  });
});

const groups = [{ id: "a", name: "A" }, { id: "b", name: "B" }];

describe("참석 명단", () => {
  it("멤버용: 그룹 순서대로, 그룹 없는 사람은 미정", () => {
    const roster = buildMemberRoster("s", "me", groups, [
      { sessionId: "s", memberId: "me", name: "가", groupId: "b" },
      { sessionId: "s", memberId: "x", name: "나", groupId: null },
      { sessionId: "other", memberId: "y", name: "다", groupId: "a" },
    ]);
    expect(roster).toEqual({
      count: 2,
      going: true,
      groups: [{ name: "A", members: [] }, { name: "B", members: ["가"] }, { name: "미정", members: ["나"] }],
    });
  });
  it("운영진용: 신청 없이 체크인한 사람도 포함", () => {
    const roster = buildAdminRoster("s", {
      groups,
      people: [{ id: "x", name: "가", groupId: "a" }],
      rsvps: [],
      attendances: [{ sessionId: "s", memberId: "x" }],
      records: [{ id: "r", sessionId: "s", memberId: "x" }],
      groupValues: [{ sessionId: "s", groupId: "a", value: "95초" }],
    });
    expect(roster.going).toBe(0);
    expect(roster.checkedIn).toBe(1);
    expect(roster.groups[0]).toEqual({
      name: "A",
      value: "95초",
      people: [{ memberId: "x", recordId: "r", name: "가", groupId: "a", going: false, checkedIn: true }],
    });
  });
});

const input: SessionInput = {
  title: "400m 인터벌",
  categoryId: "c",
  details: "",
  location: "반포",
  date: "2026-12-20",
  time: "07:00",
  groupValues: { a: " 95초 ", b: "  " },
  useGroupValues: true,
  cancelled: false,
};

describe("입력 규칙", () => {
  it("빈 칸은 순서대로 알려준다", () => {
    expect(validateSession({ ...input, title: "", location: "" }).error).toBe("기본 타이틀을 입력해 주세요.");
    expect(validateSession({ ...input, time: "" }).error).toBe("날짜와 시간을 입력해 주세요.");
  });
  it("한국 시간을 ISO로 바꾼다", () => {
    expect(validateSession(input).fields?.startsAt).toBe("2026-12-19T22:00:00.000Z");
  });
  it("그룹별 값은 빈 칸을 빼고, 토글이 꺼지면 없음", () => {
    expect(groupValuesToSave(input)).toEqual([{ groupId: "a", value: "95초" }]);
    expect(groupValuesToSave({ ...input, useGroupValues: false })).toEqual([]);
  });
  it("처음 취소한 시각을 유지한다", () => {
    expect(nextCancelledAt("t0", true, "t1")).toBe("t0");
    expect(nextCancelledAt(null, true, "t1")).toBe("t1");
    expect(nextCancelledAt("t0", false, "t1")).toBeNull();
  });
  it("보관된 분류는 이미 쓰인 것만 남긴다", () => {
    const all = [{ id: "1", name: "a", archived: true }, { id: "2", name: "b", archived: true }];
    expect(selectableCategories(all, "2")).toEqual([{ id: "2", name: "b" }]);
  });
});

const writer = () => ({
  getCancelledAt: vi.fn(async () => null),
  create: vi.fn(async (): Promise<string | null> => "new"),
  update: vi.fn(async () => true),
  saveDetails: vi.fn(async () => true),
  replaceGroupValues: vi.fn(async () => true),
});

describe("saveSession", () => {
  it("입력이 틀리면 저장하지 않는다", async () => {
    const repo = writer();
    const result = await saveSession(repo, { input: { ...input, title: "" }, userId: "u", now: NOW });
    expect(result.ok).toBe(false);
    expect(repo.create).not.toHaveBeenCalled();
  });
  it("새 훈련을 등록한다", async () => {
    const repo = writer();
    expect(await saveSession(repo, { input, userId: "u", now: NOW })).toEqual({ ok: true, id: "new", created: true });
    expect(repo.saveDetails).toHaveBeenCalledWith("new", null);
  });
  it("일부만 저장되면 만든 id를 돌려준다", async () => {
    const repo = writer();
    repo.saveDetails.mockResolvedValue(false);
    const result = await saveSession(repo, { input, userId: "u", now: NOW });
    expect(result).toMatchObject({ ok: false, savedId: "new" });
    expect(repo.replaceGroupValues).toHaveBeenCalled();
  });
});

describe("setGoing", () => {
  it("이미 참석 중이면 성공, 그 밖의 실패는 안내", async () => {
    const repo = { addRsvp: vi.fn(async (): Promise<"duplicate" | "failed"> => "duplicate"), removeRsvp: vi.fn(async () => true) };
    const args = { sessionId: "s", userId: "u", going: true };
    expect(await setGoing(repo, args)).toEqual({});
    repo.addRsvp.mockResolvedValue("failed");
    expect((await setGoing(repo, args)).error).toBeDefined();
  });
});

describe("getMemberSchedule", () => {
  const session = (id: string, ms: number, cancelled = false) => ({
    id, startsAt: at(ms), location: "", title: id, categoryName: null, cancelled,
  });
  const repo = {
    listSessionsSince: async () => [
      session("old", -48 * HOUR),
      session("today", -2 * HOUR),
      session("cancelled", 24 * HOUR, true),
      session("next", 48 * HOUR),
    ],
    listNamedRsvps: async () => [],
    listGroups: async () => groups,
    listAttendances: async () => [{ sessionId: "today", memberId: "me" }],
    listDetails: async () => [],
    listGroupValues: async () => [{ sessionId: "next", groupId: "b", value: "B값" }, { sessionId: "next", groupId: "a", value: "A값" }],
    listRecords: async () => [],
  } satisfies Partial<SessionRepository>;

  it("오늘 출석·다음·나머지·지난 훈련으로 나눈다", async () => {
    const s = await getMemberSchedule(repo, { userId: "me", groupId: "a", isActive: true }, NOW);
    expect(s.todayDone.map((x) => x.id)).toEqual(["today"]);
    expect(s.next?.id).toBe("next");
    expect(s.next?.myValue).toBe("A값");
    expect(s.others.map((x) => x.id)).toEqual(["cancelled"]);
    expect(s.past.map((x) => x.id)).toEqual(["old"]);
  });
  it("정회원이 아니면 오늘 훈련 카드를 만들지 않는다", async () => {
    const s = await getMemberSchedule(repo, { userId: "me", groupId: null, isActive: false }, NOW);
    expect(s.todayDone).toEqual([]);
    expect(s.past.map((x) => x.id)).toEqual(["today", "old"]);
  });
});
