// 정회원·운영진의 훈련 탭
import { kstParts } from "@/lib/format";
import type { SessionRepository } from "../repository";
import { buildMemberRoster, type MemberRoster } from "../roster";
import { checkinOpensAt, daysAgoIso, hasCheckinOpened, hasNotStarted, splitByUpcoming } from "../timeRules";
import type { Session } from "../types";

/** 지난 훈련은 최근 45일만 */
const PAST_DAYS = 45;

export type MemberSessionItem = Session & {
  attended: boolean;
  recorded: boolean;
  details?: string;
  /** 내 그룹의 값 */
  myValue?: string;
  roster: MemberRoster;
  notStarted: boolean;
  checkinOpened: boolean;
  checkinOpensAt: string;
};

export type MemberSchedule = {
  /** 오늘 출석한 훈련. 자정까지 맨 위에 두어 바로 기록을 올릴 수 있게 한다 */
  todayDone: MemberSessionItem[];
  /** 가장 가까운 취소되지 않은 예정 훈련 */
  next: MemberSessionItem | null;
  /** 나머지 예정 훈련 */
  others: MemberSessionItem[];
  past: MemberSessionItem[];
};

export type ScheduleViewer = { userId: string; groupId: string | null; isActive: boolean };

type Repo = Pick<
  SessionRepository,
  "listSessionsSince" | "listNamedRsvps" | "listGroups" | "listAttendances" | "listDetails" | "listGroupValues" | "listRecords"
>;

const kstDay = (iso: string) => {
  const k = kstParts(iso);
  return `${k.y}-${k.m}-${k.d}`;
};

export async function getMemberSchedule(repo: Repo, viewer: ScheduleViewer, now: number): Promise<MemberSchedule> {
  const sessions = await repo.listSessionsSince(daysAgoIso(now, PAST_DAYS));
  const ids = sessions.map((s) => s.id);
  const split = splitByUpcoming(sessions, now);

  const [rsvps, groups, attendances, details, values, records] = await Promise.all([
    repo.listNamedRsvps(split.upcoming.map((s) => s.id)),
    repo.listGroups(),
    repo.listAttendances(ids, viewer.userId),
    repo.listDetails(ids),
    repo.listGroupValues(ids),
    repo.listRecords(ids, viewer.userId),
  ]);
  const attended = new Set(attendances.map((a) => a.sessionId));
  const recorded = new Set(records.map((r) => r.sessionId));
  const detailOf = new Map(details.map((d) => [d.sessionId, d.details]));
  const myValueOf = new Map(values.filter((v) => v.groupId === viewer.groupId).map((v) => [v.sessionId, v.value]));

  const toItem = (s: Session): MemberSessionItem => ({
    ...s,
    attended: attended.has(s.id),
    recorded: recorded.has(s.id),
    details: detailOf.get(s.id),
    myValue: myValueOf.get(s.id),
    roster: buildMemberRoster(s.id, viewer.userId, groups, rsvps),
    notStarted: hasNotStarted(s.startsAt, now),
    checkinOpened: hasCheckinOpened(s.startsAt, now),
    checkinOpensAt: checkinOpensAt(s.startsAt),
  });

  const upcoming = split.upcoming.map(toItem);
  const pastAll = split.past.map(toItem);

  const today = kstDay(new Date(now).toISOString());
  const todayDone = viewer.isActive
    ? pastAll.filter((s) => !s.cancelled && s.attended && kstDay(s.startsAt) === today).reverse()
    : [];
  const next = upcoming.find((s) => !s.cancelled) ?? null;

  return {
    todayDone,
    next,
    others: upcoming.filter((s) => s !== next),
    past: pastAll.filter((s) => !todayDone.includes(s)),
  };
}
