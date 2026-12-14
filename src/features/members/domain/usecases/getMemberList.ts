// 운영진 멤버 관리: 정회원 여부(이번 분기 회비 승인)를 붙여 거르고 센다
import type { MemberRepository } from "../repository";
import type { DuesStatus, Group, Member } from "../types";

export type MemberFilter = "all" | "active" | "associate";

export type MemberListItem = Member & { active: boolean; nextStatus: DuesStatus | null };

export async function getMemberList(
  repo: Pick<MemberRepository, "listMembers" | "listGroups" | "listDues">,
  { quarter, nextQuarter, filter, query }: { quarter: string; nextQuarter: string; filter: MemberFilter; query: string },
): Promise<{ members: MemberListItem[]; counts: Record<MemberFilter, number>; groups: Group[] }> {
  const [members, groups, dues] = await Promise.all([repo.listMembers(), repo.listGroups(), repo.listDues([quarter, nextQuarter])]);
  const statusOf = (id: string, q: string) => dues.find((d) => d.memberId === id && d.quarter === q)?.status;

  const all = members.map((m) => ({
    ...m,
    active: statusOf(m.id, quarter) === "approved",
    nextStatus: statusOf(m.id, nextQuarter) ?? null,
  }));
  const active = all.filter((m) => m.active).length;
  const shown = all
    .filter((m) => (filter === "active" ? m.active : filter === "associate" ? !m.active : true))
    .filter((m) => !query || m.name.includes(query));

  return { members: shown, counts: { all: all.length, active, associate: all.length - active }, groups };
}
