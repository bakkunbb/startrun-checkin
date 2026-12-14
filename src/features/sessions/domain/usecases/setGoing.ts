// 참석 표시하기 / 취소하기
import type { SessionRepository } from "../repository";

export async function setGoing(
  repo: Pick<SessionRepository, "addRsvp" | "removeRsvp">,
  { sessionId, userId, going }: { sessionId: string; userId: string; going: boolean },
): Promise<{ error?: string }> {
  if (going) {
    // 이미 참석 중인데 또 누른 경우(중복)는 성공으로 본다
    const result = await repo.addRsvp(sessionId, userId);
    return result === "failed" ? { error: "참석할 수 없는 훈련이에요. (시작했거나 취소됨)" } : {};
  }
  return (await repo.removeRsvp(sessionId, userId)) ? {} : { error: "참석을 취소하지 못했어요." };
}
