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
  const listed = new Set(parsed.map((p) => p.id));
  // 새로 적은 줄이 목록 밖의 분류(숨김·이번에 뺀 것)와 이름이 같으면 그 분류를 이어 쓴다
  const next = parsed.map((p) => ({ name: p.name, id: p.id ?? all.find((c) => !listed.has(c.id) && c.name === p.name)?.id }));
  const keep = new Set(next.map((p) => p.id));

  // 목록에서 뺀 분류: 쓰인 적 없으면 삭제, 쓰였으면 숨김
  const removed = await Promise.all(
    all.filter((c) => !c.archivedAt && !keep.has(c.id)).map(async (c) => ({ ...c, used: (await repo.countSessions(c.id)) > 0 })),
  );

  // 숨겨지는 분류는 이름을 계속 갖는다. 다른 분류가 그 이름을 쓰면 저장 도중 실패하므로 쓰기 전에 막는다
  const hidden = [...all.filter((c) => c.archivedAt && !keep.has(c.id)), ...removed.filter((c) => c.used)];
  const clash = next.find((p) => hidden.some((c) => c.name === p.name));
  if (clash) {
    return { error: `'${clash.name}'은(는) 숨겨둔 분류의 이름이에요. 이름을 바꾸지 말고 '분류 추가'로 넣으면 다시 꺼내져요.` };
  }

  for (const c of removed) {
    const done = c.used ? await repo.archiveCategory(c.id) : await repo.deleteCategory(c.id);
    if (!done) return { error: `${c.name} 분류를 정리하지 못했어요.` };
  }

  for (const p of next) {
    if (p.id) await repo.renameCategory(p.id, `__${p.id}`);
  }
  for (const [i, p] of next.entries()) {
    const values = { name: p.name, order: i + 1 };
    const saved = p.id ? await repo.updateCategory(p.id, values) : await repo.insertCategory(values);
    if (!saved) return { error: `${p.name} 분류를 저장하지 못했어요.` };
  }
  return {};
}
