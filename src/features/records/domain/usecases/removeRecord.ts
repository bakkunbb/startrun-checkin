// 내 기록 통째로 삭제 (사진 파일 포함)
import type { RecordRepository } from "../repository";

type Repo = Pick<RecordRepository, "findRecordId" | "listFiles" | "deleteRecord" | "removeStoredFiles">;

export async function removeRecord(repo: Repo, { sessionId, userId }: { sessionId: string; userId: string }): Promise<{ error?: string }> {
  const recordId = await repo.findRecordId(sessionId, userId);
  if (!recordId) return {};
  const files = await repo.listFiles(recordId);

  if (!(await repo.deleteRecord(recordId))) return { error: "기록을 지우지 못했어요. 다시 시도해 주세요." };
  if (files.length) await repo.removeStoredFiles(files.map((f) => f.path));
  return {};
}
