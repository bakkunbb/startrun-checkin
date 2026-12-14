// 기록의 사진과 보기 주소. 주소를 만들지 못한 것도 돌려준다 (순번은 계속 차 있으므로 거르는 건 화면마다)
import type { RecordRepository } from "../repository";
import type { SignedFile } from "../types";

export async function listSignedFiles(repo: Pick<RecordRepository, "listFiles" | "signUrls">, recordId: string): Promise<SignedFile[]> {
  const files = await repo.listFiles(recordId);
  const urls = files.length ? await repo.signUrls(files.map((f) => f.path)) : [];
  return files.map((f, i) => ({ idx: f.idx, url: urls[i] ?? null }));
}
