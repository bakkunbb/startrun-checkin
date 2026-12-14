// 그룹별 참석 명단
import type { ActivityRecordRef, Attendance, GroupValue, Named, NamedRsvp, Person, Rsvp } from "./types";

const NO_GROUP = "미정";

export type RosterGroup = { name: string; members: string[] };
export type MemberRoster = { count: number; going: boolean; groups: RosterGroup[] };

export type AdminRosterPerson = {
  memberId: string;
  recordId?: string;
  name: string;
  checkedIn: boolean;
  going: boolean;
};
export type AdminRosterGroup = { name: string; value?: string; people: AdminRosterPerson[] };
export type AdminRoster = { going: number; checkedIn: number; groups: AdminRosterGroup[] };

/** 멤버용 명단: 참석 신청한 사람의 이름만. 그룹 없는 사람은 있을 때만 "미정" 줄에 */
export function buildMemberRoster(sessionId: string, viewerId: string, groups: Named[], rsvps: NamedRsvp[]): MemberRoster {
  const rows = rsvps.filter((r) => r.sessionId === sessionId);
  const byGroup: RosterGroup[] = groups.map((g) => ({
    name: g.name,
    members: rows.filter((r) => r.groupId === g.id).map((r) => r.name),
  }));
  const noGroup = rows.filter((r) => !r.groupId).map((r) => r.name);
  if (noGroup.length) byGroup.push({ name: NO_GROUP, members: noGroup });
  return { count: rows.length, going: rows.some((r) => r.memberId === viewerId), groups: byGroup };
}

export type AdminRosterSource = {
  groups: Named[];
  people: Person[];
  rsvps: Rsvp[];
  attendances: Attendance[];
  records: ActivityRecordRef[];
  groupValues: GroupValue[];
};

/** 운영진용 명단: 신청했거나 체크인한 사람 모두, 그룹별 값과 올린 기록까지 */
export function buildAdminRoster(sessionId: string, source: AdminRosterSource): AdminRoster {
  const here = <T extends { sessionId: string }>(rows: T[]) => rows.filter((r) => r.sessionId === sessionId);
  const goingIds = new Set(here(source.rsvps).map((r) => r.memberId));
  const inIds = new Set(here(source.attendances).map((a) => a.memberId));
  const records = here(source.records);
  const personOf = new Map(source.people.map((p) => [p.id, p]));
  const valueOf = new Map(here(source.groupValues).map((v) => [v.groupId, v.value]));

  const people = [...new Set([...goingIds, ...inIds])].map((id) => ({
    memberId: id,
    recordId: records.find((x) => x.memberId === id)?.id,
    name: personOf.get(id)?.name ?? "(알 수 없음)",
    groupId: personOf.get(id)?.groupId ?? null,
    going: goingIds.has(id),
    checkedIn: inIds.has(id),
  }));

  const byGroup: AdminRosterGroup[] = source.groups.map((g) => ({
    name: g.name,
    value: valueOf.get(g.id),
    people: people.filter((p) => p.groupId === g.id),
  }));
  const noGroup = people.filter((p) => !p.groupId);
  if (noGroup.length) byGroup.push({ name: NO_GROUP, people: noGroup });
  return { going: goingIds.size, checkedIn: inIds.size, groups: byGroup };
}
