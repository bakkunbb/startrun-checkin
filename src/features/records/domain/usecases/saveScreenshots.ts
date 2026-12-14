// 브라우저가 저장소에 올려 둔 사진들을 기록에 연결하고, 지운 사진을 정리한다
import type { RecordRepository } from "../repository";
import { planScreenshotChange } from "../screenshotRules";
import type { CommitInput } from "../types";

type Repo = Pick<
  RecordRepository,
  "hasAttended" | "findRecordId" | "listFiles" | "createRecord" | "deleteFiles" | "addFiles" | "touchRecord" | "removeStoredFiles"
>;

export async function saveScreenshots(repo: Repo, userId: string, input: CommitInput): Promise<{ error?: string }> {
  const { sessionId, add, removeIdx } = input;
  if (!(await repo.hasAttended(sessionId, userId))) return { error: "출석한 훈련에만 기록을 올릴 수 있어요." };

  const existing = await repo.findRecordId(sessionId, userId);
  const recordId = existing ?? input.recordId;
  const current = existing ? await repo.listFiles(recordId) : [];
  const plan = planScreenshotChange({ userId, recordId, current, add, removeIdx });
  if ("error" in plan) return plan;
  const { removed } = plan;

  if (!existing && !(await repo.createRecord({ id: recordId, sessionId, memberId: userId }))) {
    return { error: "기록을 저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요." };
  }
  if (removed.length && !(await repo.deleteFiles(recordId, removed.map((f) => f.idx)))) {
    return { error: "사진을 지우지 못했어요. 다시 시도해 주세요." };
  }
  if (add.length && !(await repo.addFiles(recordId, add))) {
    return { error: "사진을 기록에 연결하지 못했어요. 다시 시도해 주세요." };
  }
  if (existing) await repo.touchRecord(recordId);
  // 파일은 DB 정리가 끝난 뒤에 지운다
  if (removed.length) await repo.removeStoredFiles(removed.map((f) => f.path));
  return {};
}
