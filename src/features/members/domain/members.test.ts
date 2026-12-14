import { describe, expect, it, vi } from "vitest";
import { getMemberDetail } from "./usecases/getMemberDetail";
import { getMemberList } from "./usecases/getMemberList";
import { signUp, type SignupInput } from "./usecases/signUp";
import type { Member, MemberDues } from "./types";

const member = (id: string, name: string): Member => ({ id, name, groupId: null, groupName: null, pb10kS: null });

describe("getMemberList", () => {
  const repo = {
    listMembers: async () => [member("1", "김민수"), member("2", "박지영"), member("3", "이민호")],
    listGroups: async () => [{ id: "g1", name: "A" }],
    listDues: async (): Promise<MemberDues[]> => [
      { memberId: "1", quarter: "2026-Q4", status: "approved" },
      { memberId: "2", quarter: "2026-Q4", status: "pending" },
      { memberId: "2", quarter: "2027-Q1", status: "approved" },
    ],
  };
  const base = { quarter: "2026-Q4", nextQuarter: "2027-Q1" };

  it("이번 분기 승인만 정회원이고, 다음 분기 상태를 따로 붙인다", async () => {
    const { members, counts } = await getMemberList(repo, { ...base, filter: "all", query: "" });
    expect(members.map((m) => [m.id, m.active, m.nextStatus])).toEqual([["1", true, null], ["2", false, "approved"], ["3", false, null]]);
    expect(counts).toEqual({ all: 3, active: 1, associate: 2 });
  });

  it("거르기와 이름 검색을 해도 숫자는 전체 기준", async () => {
    const { members, counts } = await getMemberList(repo, { ...base, filter: "associate", query: "민" });
    expect(members.map((m) => m.id)).toEqual(["3"]);
    expect(counts.all).toBe(3);
  });
});

describe("getMemberDetail", () => {
  const listDues = async (): Promise<MemberDues[]> => [{ memberId: "1", quarter: "2026-Q3", status: "approved" }];
  const input = { id: "1", quarter: "2026-Q4", viewedQuarter: "2026-Q3" };

  it("지금과 보는 달의 정회원 여부를 따로 판단한다", async () => {
    const detail = await getMemberDetail({ findMember: async () => member("1", "김민수"), listDues }, input);
    expect(detail).toMatchObject({ activeNow: false, activeThen: true });
  });

  it("회원이 아니면 null", async () => {
    expect(await getMemberDetail({ findMember: async () => null, listDues }, input)).toBeNull();
  });
});

describe("signUp", () => {
  const input: SignupInput = {
    name: "김민수",
    email: "a@example.com",
    password: "secret1",
    record: (k) => (k === "k10_m" ? "47" : ""),
    redirectTo: "http://localhost/auth/callback",
  };

  it("기록을 초로 바꿔 넘긴다", async () => {
    const create = vi.fn(async () => ({ ok: true as const, signedIn: false }));
    await signUp({ signUp: create }, input);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ bests: { k10: 2820, half: null, full: null } }));
  });

  it("입력이 틀리면 계정을 만들지 않는다", async () => {
    const create = vi.fn(async () => ({ ok: true as const, signedIn: true }));
    for (const bad of [{ name: "" }, { email: "" }, { password: "12345" }, { record: (k: string) => (k === "k10_m" ? "1" : "") }]) {
      expect((await signUp({ signUp: create }, { ...input, ...bad })).ok).toBe(false);
    }
    expect(create).not.toHaveBeenCalled();
  });
});
