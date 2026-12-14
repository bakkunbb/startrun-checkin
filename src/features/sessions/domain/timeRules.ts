// 훈련 시작 시각 기준의 시간 규칙. 실제 차단은 DB(check_in, is_rsvp_open)가 하고, 여기는 화면에 맞춰 쓰는 사본이다

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

const startMs = (startsAt: string) => new Date(startsAt).getTime();

/** 체크인이 끝나는 시점(시작 1시간 후)까지는 "예정" */
export const isUpcoming = (startsAt: string, now: number) => startMs(startsAt) > now - HOUR;

/** 참석(RSVP)은 시작 전까지만 */
export const hasNotStarted = (startsAt: string, now: number) => startMs(startsAt) > now;

/** 체크인은 시작 1시간 전부터 */
export const checkinOpensAt = (startsAt: string) => new Date(startMs(startsAt) - HOUR).toISOString();
export const hasCheckinOpened = (startsAt: string, now: number) => startMs(startsAt) - HOUR <= now;

export const daysAgoIso = (now: number, days: number) => new Date(now - days * DAY).toISOString();

/** 시작 시각 오름차순 목록을 예정(가까운 순)과 지난 훈련(최근 순)으로 나눈다 */
export function splitByUpcoming<T extends { startsAt: string }>(items: T[], now: number) {
  return {
    upcoming: items.filter((s) => isUpcoming(s.startsAt, now)),
    past: items.filter((s) => !isUpcoming(s.startsAt, now)).reverse(),
  };
}
