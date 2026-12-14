// 그룹 전체 저장. 기준 기록이 빠른 순서로 순서를 다시 매긴다(자동 배정이 이 순서로 확인).
// 기준이 빈 그룹은 "상한 없음" — 하나만, 맨 뒤.
// 지운 그룹의 멤버는 미정이 된다(DB: on delete set null). 이미 배정된 멤버의 그룹은 바뀌지 않는다.
import type { SettingsRepository } from "../repository";
import type { GroupInput } from "../types";

type Parsed = { id?: string; name: string; max10kS: number | null };

function parse(rows: GroupInput[]): { groups: Parsed[] } | { error: string } {
  if (rows.length === 0) return { error: "그룹이 하나는 있어야 해요." };

  const groups: Parsed[] = [];
  for (const r of rows) {
    const name = r.name.trim();
    if (!name) return { error: "그룹 이름이 빈 줄이 있어요." };
    const blank = !r.min.trim() && !r.sec.trim();
    const min = Number(r.min || 0), sec = Number(r.sec || 0);
    if (!blank && (!Number.isInteger(min) || !Number.isInteger(sec) || sec > 59 || min < 0 || min * 60 + sec <= 0)) {
      return { error: `${name} 그룹의 기준 기록을 다시 확인해 주세요. (분, 초는 0~59)` };
    }
    groups.push({ id: r.id, name, max10kS: blank ? null : min * 60 + sec });
  }
  if (new Set(groups.map((g) => g.name)).size !== groups.length) return { error: "같은 이름의 그룹이 있어요." };
  if (groups.filter((g) => g.max10kS === null).length > 1) return { error: "기준 기록을 비울 수 있는 그룹(상한 없음)은 하나뿐이에요." };
  const maxes = groups.filter((g) => g.max10kS !== null).map((g) => g.max10kS);
  if (new Set(maxes).size !== maxes.length) return { error: "기준 기록이 같은 그룹이 있어요." };

  return { groups };
}

export async function saveGroups(
  repo: Pick<SettingsRepository, "listGroups" | "deleteGroups" | "renameGroup" | "updateGroup" | "insertGroup">,
  rows: GroupInput[],
): Promise<{ error?: string }> {
  const parsed = parse(rows);
  if ("error" in parsed) return parsed;
  const ordered = [...parsed.groups].sort((a, b) => (a.max10kS ?? Infinity) - (b.max10kS ?? Infinity));

  const keep = new Set(ordered.map((g) => g.id));
  const removed = (await repo.listGroups()).map((g) => g.id).filter((id) => !keep.has(id));
  if (removed.length && !(await repo.deleteGroups(removed))) return { error: "그룹을 지우지 못했어요." };

  // 이름을 서로 바꾸는 경우(A↔B) 겹치지 않게 먼저 임시 이름으로
  for (const g of ordered) {
    if (g.id) await repo.renameGroup(g.id, `__${g.id}`);
  }
  for (const [i, g] of ordered.entries()) {
    const values = { name: g.name, max10kS: g.max10kS, order: i + 1 };
    const saved = g.id ? await repo.updateGroup(g.id, values) : await repo.insertGroup(values);
    if (!saved) return { error: `${g.name} 그룹을 저장하지 못했어요.` };
  }
  return {};
}
