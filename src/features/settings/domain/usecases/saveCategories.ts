// 훈련 분류 전체 저장. 훈련에 쓰인 분류는 지우지 않고 숨긴다(지난 통계 보존)
import type { SettingsRepository } from "../repository";
import type { CategoryInput } from "../types";

export async function saveCategories(
  repo: Pick<
    SettingsRepository,
    "listCategories" | "countSessions" | "archiveCategory" | "deleteCategory" | "renameCategory" | "updateCategory" | "insertCategory"
  >,
  rows: CategoryInput[],
): Promise<{ error?: string }> {
  const parsed = rows.map((r) => ({ id: r.id, name: r.name.trim() }));
  if (parsed.length === 0) return { error: "분류가 하나는 있어야 해요." };
  if (parsed.some((p) => !p.name)) return { error: "분류 이름이 빈 줄이 있어요." };
  if (new Set(parsed.map((p) => p.name)).size !== parsed.length) return { error: "같은 이름의 분류가 있어요." };

  const all = await repo.listCategories();
  const keep = new Set(parsed.filter((p) => p.id).map((p) => p.id));

  // 목록에서 뺀 분류: 쓰인 적 없으면 삭제, 쓰였으면 숨김
  for (const c of all.filter((c) => !c.archivedAt && !keep.has(c.id))) {
    const used = await repo.countSessions(c.id);
    const done = used ? await repo.archiveCategory(c.id) : await repo.deleteCategory(c.id);
    if (!done) return { error: `${c.name} 분류를 정리하지 못했어요.` };
  }

  for (const p of parsed) {
    if (p.id) await repo.renameCategory(p.id, `__${p.id}`);
  }
  for (const [i, p] of parsed.entries()) {
    // 숨겨둔 분류와 같은 이름으로 추가하면 그 분류를 다시 꺼낸다
    const id = p.id ?? all.find((c) => c.archivedAt && c.name === p.name)?.id;
    const values = { name: p.name, order: i + 1 };
    const saved = id ? await repo.updateCategory(id, values) : await repo.insertCategory(values);
    if (!saved) return { error: `${p.name} 분류를 저장하지 못했어요.` };
  }
  return {};
}
