import { describe, expect, it, vi } from "vitest";
import { getSettings } from "./usecases/getSettings";
import { saveCategories } from "./usecases/saveCategories";
import { saveGroups } from "./usecases/saveGroups";
import type { Category, Group, GroupInput } from "./types";

const row = (name: string, min = "", sec = "", id?: string): GroupInput => ({ id, name, min, sec });

describe("saveGroups", () => {
  const repo = (existing: Group[] = []) => ({
    listGroups: async () => existing,
    deleteGroups: vi.fn(async () => true),
    renameGroup: vi.fn(async () => true),
    updateGroup: vi.fn(async () => true),
    insertGroup: vi.fn(async () => true),
  });

  it.each([
    [[], "그룹이 하나는 있어야 해요."],
    [[row(" ", "40")], "그룹 이름이 빈 줄이 있어요."],
    [[row("A", "40", "60")], "A 그룹의 기준 기록을 다시 확인해 주세요. (분, 초는 0~59)"],
    [[row("A", "0", "0")], "A 그룹의 기준 기록을 다시 확인해 주세요. (분, 초는 0~59)"],
    [[row("A", "4.5")], "A 그룹의 기준 기록을 다시 확인해 주세요. (분, 초는 0~59)"],
    [[row("A", "40"), row(" A ", "45")], "같은 이름의 그룹이 있어요."],
    [[row("A"), row("B")], "기준 기록을 비울 수 있는 그룹(상한 없음)은 하나뿐이에요."],
    [[row("A", "40"), row("B", "40", "0")], "기준 기록이 같은 그룹이 있어요."],
  ])("잘못된 입력은 아무것도 쓰지 않는다 %#", async (rows, error) => {
    const r = repo([{ id: "1", name: "A", max10kS: 2400 }]);
    expect(await saveGroups(r, rows)).toEqual({ error });
    expect(r.deleteGroups).not.toHaveBeenCalled();
    expect(r.insertGroup).not.toHaveBeenCalled();
  });

  it("빠른 기준부터, 상한 없음은 맨 뒤로 순서를 매긴다", async () => {
    const r = repo();
    await saveGroups(r, [row("F"), row("B", "45", "30"), row("A", "40")]);
    expect(r.insertGroup.mock.calls).toEqual([
      [{ name: "A", max10kS: 2400, order: 1 }],
      [{ name: "B", max10kS: 2730, order: 2 }],
      [{ name: "F", max10kS: null, order: 3 }],
    ]);
  });

  it("뺀 그룹은 지우고, 남은 그룹은 임시 이름을 거쳐 저장한다", async () => {
    const r = repo([
      { id: "1", name: "A", max10kS: 2400 },
      { id: "2", name: "B", max10kS: 2700 },
    ]);
    expect(await saveGroups(r, [row("B", "40", "", "1")])).toEqual({});
    expect(r.deleteGroups).toHaveBeenCalledWith(["2"]);
    expect(r.renameGroup).toHaveBeenCalledWith("1", "__1");
    expect(r.updateGroup).toHaveBeenCalledWith("1", { name: "B", max10kS: 2400, order: 1 });
  });
});

describe("saveCategories", () => {
  const category = (id: string, name: string, archivedAt: string | null = null): Category => ({ id, name, archivedAt });
  const repo = (existing: Category[], sessions: Record<string, number> = {}) => ({
    listCategories: async () => existing,
    countSessions: async (id: string) => sessions[id] ?? 0,
    archiveCategory: vi.fn(async () => true),
    deleteCategory: vi.fn(async () => true),
    renameCategory: vi.fn(async () => true),
    updateCategory: vi.fn(async () => true),
    insertCategory: vi.fn(async () => true),
  });

  it("같은 이름은 저장하지 않는다", async () => {
    const r = repo([]);
    expect(await saveCategories(r, [{ name: "지속주" }, { name: "지속주 " }])).toEqual({ error: "같은 이름의 분류가 있어요." });
    expect(r.insertCategory).not.toHaveBeenCalled();
  });

  it("뺀 분류는 훈련에 쓰였으면 숨기고 아니면 지운다", async () => {
    const r = repo([category("1", "인터벌"), category("2", "기타"), category("3", "옛것", "2026-01-01")], { "1": 2 });
    await saveCategories(r, [{ name: "지속주" }]);
    expect(r.archiveCategory.mock.calls).toEqual([["1"]]);
    expect(r.deleteCategory.mock.calls).toEqual([["2"]]);
  });

  it("숨긴 분류와 같은 이름을 추가하면 그 분류를 다시 꺼낸다", async () => {
    const r = repo([category("3", "오르막", "2026-01-01")]);
    await saveCategories(r, [{ name: "오르막" }]);
    expect(r.updateCategory).toHaveBeenCalledWith("3", { name: "오르막", order: 1 });
    expect(r.insertCategory).not.toHaveBeenCalled();
  });
});

describe("getSettings", () => {
  it("그룹별 회원 수와 분류별 훈련 수를 붙이고 숨긴 분류는 뺀다", async () => {
    const result = await getSettings({
      listGroups: async () => [{ id: "g", name: "A", max10kS: 2400 }],
      listCategories: async () => [
        { id: "c", name: "인터벌", archivedAt: null },
        { id: "h", name: "옛것", archivedAt: "2026-01-01" },
      ],
      listMemberGroupIds: async () => ["g", null, "g"],
      listSessionCategoryIds: async () => ["c", "h"],
    });
    expect(result.groups).toEqual([{ id: "g", name: "A", max10kS: 2400, members: 2 }]);
    expect(result.categories).toEqual([{ id: "c", name: "인터벌", used: 1 }]);
  });
});
