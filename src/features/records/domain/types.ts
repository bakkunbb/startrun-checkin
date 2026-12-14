// 훈련 기록의 타입. domain은 Supabase·Next·React를 모른다

export type SessionForRecord = { startsAt: string; title: string; cancelled: boolean };

/** idx는 1~5, path는 저장소 안 경로 */
export type RecordFile = { idx: number; path: string };

/** url은 잠깐 쓰는 주소. 만들지 못하면 null */
export type SignedFile = { idx: number; url: string | null };

export type CommitInput = {
  sessionId: string;
  /** 기록이 아직 없으면 브라우저가 만든 새 id (파일 경로에 먼저 쓰임) */
  recordId: string;
  add: RecordFile[];
  removeIdx: number[];
};
