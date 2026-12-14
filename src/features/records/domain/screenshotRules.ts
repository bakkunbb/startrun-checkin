// 스크린샷 기록의 사진 규칙
import type { RecordFile } from "./types";

export const MAX_FILES = 5;

/** 지금 파일에서 뺄 것을 빼고 새 것을 더해도 되는지 확인한다 */
export function planScreenshotChange({
  userId,
  recordId,
  current,
  add,
  removeIdx,
}: {
  userId: string;
  recordId: string;
  current: RecordFile[];
  add: RecordFile[];
  removeIdx: number[];
}): { error: string } | { removed: RecordFile[] } {
  // 내 폴더·이 기록의 경로만, 순번은 1~5
  const prefix = `${userId}/${recordId}/`;
  const badAdd = add.some((a) => !Number.isInteger(a.idx) || a.idx < 1 || a.idx > MAX_FILES || !a.path.startsWith(prefix) || a.path.includes(".."));
  if (badAdd) return { error: "잘못된 요청이에요." };

  const removed = current.filter((f) => removeIdx.includes(f.idx));
  const kept = current.filter((f) => !removeIdx.includes(f.idx));
  const keptIdx = new Set(kept.map((f) => f.idx));
  if (add.some((a) => keptIdx.has(a.idx)) || new Set(add.map((a) => a.idx)).size !== add.length) {
    return { error: "사진 순번이 겹쳤어요. 다시 시도해 주세요." };
  }
  if (kept.length + add.length === 0) return { error: "사진을 한 장 이상 올려 주세요." };
  if (kept.length + add.length > MAX_FILES) return { error: `사진은 최대 ${MAX_FILES}장까지 올릴 수 있어요.` };
  return { removed };
}
