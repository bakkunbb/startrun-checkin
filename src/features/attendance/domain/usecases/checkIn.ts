// QR 체크인하고 훈련 내용 보여주기
import type { AttendanceRepository } from "../repository";
import type { CheckedInSession } from "../types";

export type CheckInResult =
  | { ok: false; message: string }
  | { ok: true; session: (Omit<CheckedInSession, "groupValues"> & { myValue: string | null }) | null };

type Repo = Pick<AttendanceRepository, "checkIn" | "findCheckedInSession">;

export async function checkIn(
  repo: Repo,
  { sessionId, token, groupId }: { sessionId: string; token: string; groupId: string | null },
): Promise<CheckInResult> {
  const result = await repo.checkIn(sessionId, token);
  if (!result.ok) {
    // DB 함수가 보내는 한국어 사유(정회원만 / 시간이 아님 / 취소됨 / 코드 틀림)만 그대로 보여준다
    const known = /[가-힣]/.test(result.reason);
    return { ok: false, message: known ? result.reason : "잠시 뒤에 다시 시도해 주세요." };
  }

  const found = await repo.findCheckedInSession(sessionId);
  if (!found) return { ok: true, session: null };
  const { groupValues, ...session } = found;
  return { ok: true, session: { ...session, myValue: groupValues.find((v) => v.groupId === groupId)?.value ?? null } };
}
