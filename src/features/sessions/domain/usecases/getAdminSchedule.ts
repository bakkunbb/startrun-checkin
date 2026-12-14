// 운영진의 훈련 일정 목록
import type { SessionRepository } from "../repository";
import { buildAdminRoster, type AdminRoster } from "../roster";
import { daysAgoIso, splitByUpcoming } from "../timeRules";
import type { Session } from "../types";

/** 지난 훈련은 최근 30일만 */
export const ADMIN_PAST_DAYS = 30;

export type AdminSessionItem = Session & { details?: string; roster: AdminRoster };

type Repo = Pick<
  SessionRepository,
  "listSessionsSince" | "listRsvps" | "listAttendances" | "listDetails" | "listGroupValues" | "listGroups" | "listPeople" | "listRecords"
>;

export async function getAdminSchedule(repo: Repo, now: number) {
  const sessions = await repo.listSessionsSince(daysAgoIso(now, ADMIN_PAST_DAYS));
  const ids = sessions.map((s) => s.id);

  const [rsvps, attendances, details, groupValues, groups, people, records] = await Promise.all([
    repo.listRsvps(ids),
    repo.listAttendances(ids),
    repo.listDetails(ids),
    repo.listGroupValues(ids),
    repo.listGroups(),
    repo.listPeople(),
    repo.listRecords(ids),
  ]);
  const detailOf = new Map(details.map((d) => [d.sessionId, d.details]));
  const source = { rsvps, attendances, groupValues, groups, people, records };

  return splitByUpcoming(
    sessions.map((s): AdminSessionItem => ({ ...s, details: detailOf.get(s.id), roster: buildAdminRoster(s.id, source) })),
    now,
  );
}
