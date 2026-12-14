// 준회원의 훈련 탭
import type { SessionRepository } from "../repository";
import { daysAgoIso, splitByUpcoming } from "../timeRules";

const PAST_DAYS = 45;

export async function getAssociateSchedule(repo: Pick<SessionRepository, "listSlotsSince">, now: number) {
  return splitByUpcoming(await repo.listSlotsSince(daysAgoIso(now, PAST_DAYS)), now);
}
