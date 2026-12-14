import { describe, expect, it, vi } from "vitest";
import { getMyDues } from "./usecases/getMyDues";
import { requestDues } from "./usecases/requestDues";
import { reviewDues } from "./usecases/reviewDues";
import type { DuesPayment, DuesStatus } from "./types";

const payment = (quarter: string, status: DuesStatus, note: string | null = null): DuesPayment => ({ id: quarter, quarter, status, note });

describe("getMyDues", () => {
  const input = { memberId: "1", quarter: "2026-Q4", nextQuarter: "2027-Q1" };
  const run = (payments: DuesPayment[], open: string[]) =>
    getMyDues({ listForMember: async () => payments }, { ...input, canRequest: (q) => open.includes(q) });

  it("다음 분기 모집 전이고 요청도 없으면 이번 분기만", async () => {
    const { rows, nextOpen } = await run([], ["2026-Q4"]);
    expect(rows).toEqual([{ quarter: "2026-Q4", status: null, note: null, canRequest: true }]);
    expect(nextOpen).toBe(false);
  });

  it("모집이 열리면 다음 분기도, 상태와 반려 사유를 붙여서", async () => {
    const { rows } = await run([payment("2027-Q1", "rejected", "입금 확인 안 됨")], ["2026-Q4", "2027-Q1"]);
    expect(rows[1]).toEqual({ quarter: "2027-Q1", status: "rejected", note: "입금 확인 안 됨", canRequest: true });
  });

  it("모집 전이어도 이미 행이 있으면 보여 준다", async () => {
    const { rows, nextOpen } = await run([payment("2027-Q1", "approved")], ["2026-Q4"]);
    expect(rows.map((r) => r.quarter)).toEqual(["2026-Q4", "2027-Q1"]);
    expect(nextOpen).toBe(false);
  });
});

describe("requestDues", () => {
  const input = { memberId: "1", quarter: "2027-Q1", open: true };
  const repo = (existing?: DuesPayment) => ({
    listForMember: async () => (existing ? [existing] : []),
    createRequest: vi.fn(async () => true),
    setStatus: vi.fn(async () => true),
  });

  it("요청 기간이 아니면 아무것도 쓰지 않는다", async () => {
    const r = repo();
    expect((await requestDues(r, { ...input, open: false })).error).toBeDefined();
    expect(r.createRequest).not.toHaveBeenCalled();
  });

  it("요청이 없으면 새로 만든다", async () => {
    const r = repo();
    expect(await requestDues(r, input)).toEqual({});
    expect(r.createRequest).toHaveBeenCalledWith("1", "2027-Q1");
  });

  it("반려됐던 요청은 다시 대기로", async () => {
    const r = repo(payment("2027-Q1", "rejected", "사유"));
    expect(await requestDues(r, input)).toEqual({});
    expect(r.setStatus).toHaveBeenCalledWith("2027-Q1", "pending", null);
    expect(r.createRequest).not.toHaveBeenCalled();
  });

  it.each(["pending", "approved"] as const)("%s 상태는 건드리지 않는다", async (status) => {
    const r = repo(payment("2027-Q1", status));
    expect(await requestDues(r, input)).toEqual({});
    expect(r.setStatus).not.toHaveBeenCalled();
    expect(r.createRequest).not.toHaveBeenCalled();
  });

  it("저장에 실패하면 알려 준다", async () => {
    const r = { ...repo(), createRequest: async () => false };
    expect((await requestDues(r, input)).error).toBeDefined();
  });
});

describe("reviewDues", () => {
  const run = async (status: DuesStatus, note?: string) => {
    const setStatus = vi.fn(async () => true);
    await reviewDues({ setStatus }, { id: "p1", status, note });
    return setStatus.mock.calls[0];
  };

  it("반려 사유는 앞뒤 공백을 지우고, 비었으면 남기지 않는다", async () => {
    expect(await run("rejected", "  확인 안 됨  ")).toEqual(["p1", "rejected", "확인 안 됨"]);
    expect(await run("rejected", "   ")).toEqual(["p1", "rejected", null]);
  });

  it("승인·되돌리기에는 사유를 남기지 않는다", async () => {
    expect(await run("approved", "메모")).toEqual(["p1", "approved", null]);
    expect(await run("pending", "메모")).toEqual(["p1", "pending", null]);
  });
});
