// 설정 화면: 그룹별 회원 수와 분류별 훈련 수를 함께 보여 준다
import type { SettingsRepository } from "../repository";

const count = (ids: (string | null)[], id: string) => ids.filter((x) => x === id).length;

export async function getSettings(
  repo: Pick<SettingsRepository, "listGroups" | "listCategories" | "listMemberGroupIds" | "listSessionCategoryIds">,
) {
  const [groups, categories, memberGroupIds, sessionCategoryIds] = await Promise.all([
    repo.listGroups(),
    repo.listCategories(),
    repo.listMemberGroupIds(),
    repo.listSessionCategoryIds(),
  ]);
  return {
    groups: groups.map((g) => ({ ...g, members: count(memberGroupIds, g.id) })),
    categories: categories.filter((c) => !c.archivedAt).map((c) => ({ id: c.id, name: c.name, used: count(sessionCategoryIds, c.id) })),
  };
}
