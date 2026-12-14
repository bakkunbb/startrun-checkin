// 훈련 일정 등록·수정
import type { SessionRepository } from "../repository";
import { groupValuesToSave, nextCancelledAt, validateSession, type SessionInput } from "../sessionInput";

export type SaveSessionResult =
  | { ok: true; id: string; created: boolean }
  /** savedId: 일부만 저장된 경우의 훈련 id. 다시 저장하면 중복 등록이 아니라 수정이 되게 한다 */
  | { ok: false; error: string; savedId?: string };

type Repo = Pick<SessionRepository, "getCancelledAt" | "create" | "update" | "saveDetails" | "replaceGroupValues">;

/** id가 있으면 수정. 기본 정보 → 추가 내용 → 그룹별 값 순서로 저장한다 */
export async function saveSession(
  repo: Repo,
  { id, input, userId, now }: { id?: string; input: SessionInput; userId: string; now: number },
): Promise<SaveSessionResult> {
  const { fields, error } = validateSession(input);
  if (!fields) return { ok: false, error };

  let sessionId: string;
  if (id) {
    const current = await repo.getCancelledAt(id);
    const cancelledAt = nextCancelledAt(current, input.cancelled, new Date(now).toISOString());
    if (!(await repo.update(id, { ...fields, cancelledAt }))) {
      return { ok: false, error: "저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.", savedId: id };
    }
    sessionId = id;
  } else {
    const newId = await repo.create(fields, userId);
    if (!newId) return { ok: false, error: "등록하지 못했어요. 잠시 뒤에 다시 시도해 주세요." };
    sessionId = newId;
  }

  const detailsOk = await repo.saveDetails(sessionId, input.details || null);
  const valuesOk = await repo.replaceGroupValues(sessionId, groupValuesToSave(input));
  if (!detailsOk || !valuesOk) {
    return { ok: false, error: "기본 정보는 저장됐지만 추가 내용이나 그룹별 값을 저장하지 못했어요. 다시 저장해 주세요.", savedId: sessionId };
  }
  return { ok: true, id: sessionId, created: !id };
}
