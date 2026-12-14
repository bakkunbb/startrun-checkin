// 운영진 멤버 상세: 기본 정보와, 지금·보고 있는 달의 분기에 정회원인지
import type { MemberRepository } from "../repository";
import type { Member } from "../types";

export async function getMemberDetail(
  repo: Pick<MemberRepository, "findMember" | "listDues">,
  { id, quarter, viewedQuarter }: { id: string; quarter: string; viewedQuarter: string },
): Promise<{ member: Member; activeNow: boolean; activeThen: boolean } | null> {
  const [member, dues] = await Promise.all([repo.findMember(id), repo.listDues([quarter, viewedQuarter], id)]);
  if (!member) return null;
  const approved = (q: string) => dues.some((d) => d.quarter === q && d.status === "approved");
  return { member, activeNow: approved(quarter), activeThen: approved(viewedQuarter) };
}
