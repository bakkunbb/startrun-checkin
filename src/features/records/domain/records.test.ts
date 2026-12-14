import { describe, expect, it, vi } from "vitest";
import type { RecordRepository } from "./repository";
import { planScreenshotChange } from "./screenshotRules";
import type { RecordFile } from "./types";
import { getRecordScreen } from "./usecases/getRecordScreen";
import { removeRecord } from "./usecases/removeRecord";
import { saveScreenshots } from "./usecases/saveScreenshots";

const file = (idx: number, recordId = "r"): RecordFile => ({ idx, path: `me/${recordId}/${idx}.jpg` });

/** 쓰기 순서를 calls에 남기는 가짜 저장소 */
function fakeRepo(over: Partial<RecordRepository> = {}) {
  const calls: string[] = [];
  const log = <T,>(name: string, value: T) => vi.fn(async () => (calls.push(name), value));
  const repo: RecordRepository = {
    findSession: async () => ({ startsAt: "2026-12-14T10:00:00+00:00", title: "훈련", cancelled: false }),
    hasAttended: async () => true,
    findRecordId: async () => "r",
    listFiles: async () => [file(1), file(2)],
    signUrls: async (paths) => paths.map((_, i) => (i === 0 ? "url" : null)),
    createRecord: log("create", true),
    touchRecord: log("touch", undefined),
    deleteRecord: log("deleteRecord", true),
    addFiles: log("addFiles", true),
    deleteFiles: log("deleteFiles", true),
    removeStoredFiles: log("removeStored", undefined),
    ...over,
  };
  return { repo, calls };
}

describe("planScreenshotChange", () => {
  const plan = (current: RecordFile[], add: RecordFile[], removeIdx: number[] = []) =>
    planScreenshotChange({ userId: "me", recordId: "r", current, add, removeIdx });

  it("남의 경로, 범위 밖 순번, 상위 경로는 거절한다", () => {
    for (const bad of [{ idx: 1, path: "other/r/1.jpg" }, { idx: 1, path: "me/x/1.jpg" }, { idx: 1, path: "me/r/../1.jpg" }, file(0), file(6), file(1.5)]) {
      expect(plan([], [bad])).toEqual({ error: "잘못된 요청이에요." });
    }
  });

  it("순번이 겹치면 거절하고, 뺀 순번은 다시 쓸 수 있다", () => {
    expect(plan([file(1)], [file(1)])).toHaveProperty("error");
    expect(plan([], [file(2), file(2)])).toHaveProperty("error");
    expect(plan([file(1)], [file(1)], [1])).toEqual({ removed: [file(1)] });
  });

  it("남는 사진은 1장 이상 5장 이하", () => {
    expect(plan([file(1)], [], [1])).toEqual({ error: "사진을 한 장 이상 올려 주세요." });
    const six = [1, 2, 3, 4, 5].map((n) => file(n));
    expect(plan(six, [])).toEqual({ removed: [] });
    expect(plan([...six, file(5)], [])).toEqual({ error: "사진은 최대 5장까지 올릴 수 있어요." });
  });
});

describe("saveScreenshots", () => {
  const input = { sessionId: "s", recordId: "new", add: [file(3)], removeIdx: [1] };

  it("있는 기록은 그 id를 쓰고, 파일은 DB 정리 뒤에 지운다", async () => {
    const { repo, calls } = fakeRepo();
    expect(await saveScreenshots(repo, "me", input)).toEqual({});
    expect(calls).toEqual(["deleteFiles", "addFiles", "touch", "removeStored"]);
    expect(repo.removeStoredFiles).toHaveBeenCalledWith(["me/r/1.jpg"]);
  });

  it("새 기록은 만들고 갱신하지 않는다", async () => {
    const listFiles = vi.fn(async () => []);
    const { repo, calls } = fakeRepo({ findRecordId: async () => null, listFiles });
    expect(await saveScreenshots(repo, "me", { ...input, add: [file(1, "new")], removeIdx: [] })).toEqual({});
    expect(calls).toEqual(["create", "addFiles"]);
    expect(listFiles).not.toHaveBeenCalled();
  });

  it("출석하지 않았으면 아무것도 쓰지 않는다", async () => {
    const { repo, calls } = fakeRepo({ hasAttended: async () => false });
    expect(await saveScreenshots(repo, "me", input)).toEqual({ error: "출석한 훈련에만 기록을 올릴 수 있어요." });
    expect(calls).toEqual([]);
  });

  it("DB 저장이 실패하면 파일을 지우지 않는다", async () => {
    const { repo, calls } = fakeRepo({ addFiles: async () => false });
    expect(await saveScreenshots(repo, "me", input)).toHaveProperty("error");
    expect(calls).toEqual(["deleteFiles"]);
  });
});

describe("removeRecord", () => {
  it("행을 지운 뒤에 파일을 지운다", async () => {
    const { repo, calls } = fakeRepo();
    expect(await removeRecord(repo, { sessionId: "s", userId: "me" })).toEqual({});
    expect(calls).toEqual(["deleteRecord", "removeStored"]);
  });

  it("행 삭제가 실패하면 파일을 남기고, 기록이 없으면 성공으로 본다", async () => {
    const failed = fakeRepo({ deleteRecord: async () => false });
    expect(await removeRecord(failed.repo, { sessionId: "s", userId: "me" })).toHaveProperty("error");
    expect(failed.calls).toEqual([]);
    const none = fakeRepo({ findRecordId: async () => null });
    expect(await removeRecord(none.repo, { sessionId: "s", userId: "me" })).toEqual({});
    expect(none.calls).toEqual([]);
  });
});

describe("getRecordScreen", () => {
  const viewer = { sessionId: "s", userId: "me", isActive: true };

  it("주소를 못 만든 사진도 순번을 지키려고 남긴다", async () => {
    const screen = await getRecordScreen(fakeRepo().repo, viewer);
    expect(screen?.files).toEqual([{ idx: 1, url: "url" }, { idx: 2, url: null }]);
  });

  it("출석 안 함·취소·기록 없는 비정회원은 들어올 수 없다", async () => {
    expect(await getRecordScreen(fakeRepo({ hasAttended: async () => false }).repo, viewer)).toBeNull();
    const cancelled = async () => ({ startsAt: "", title: "", cancelled: true });
    expect(await getRecordScreen(fakeRepo({ findSession: cancelled }).repo, viewer)).toBeNull();
    const noRecord = fakeRepo({ findRecordId: async () => null }).repo;
    expect(await getRecordScreen(noRecord, { ...viewer, isActive: false })).toBeNull();
    expect(await getRecordScreen(noRecord, viewer)).toMatchObject({ recordId: null, files: [] });
  });
});
