// 기록 화면에 필요한 것. 들어올 수 없으면 null
import type { RecordRepository } from "../repository";
import type { SessionForRecord, SignedFile } from "../types";
import { listSignedFiles } from "./listSignedFiles";

export type RecordScreen = { session: SessionForRecord; recordId: string | null; files: SignedFile[] };

type Repo = Pick<RecordRepository, "findSession" | "hasAttended" | "findRecordId" | "listFiles" | "signUrls">;

export async function getRecordScreen(
  repo: Repo,
  { sessionId, userId, isActive }: { sessionId: string; userId: string; isActive: boolean },
): Promise<RecordScreen | null> {
  const [session, attended, recordId] = await Promise.all([
    repo.findSession(sessionId),
    repo.hasAttended(sessionId, userId),
    repo.findRecordId(sessionId, userId),
  ]);
  if (!session || !attended || session.cancelled) return null;
  // 새로 올리거나 고치는 건 정회원만. 정회원이 아니면 올려 둔 기록이 있을 때만 보기
  if (!isActive && !recordId) return null;
  return { session, recordId, files: recordId ? await listSignedFiles(repo, recordId) : [] };
}
