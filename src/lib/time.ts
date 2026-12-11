// 기록 시간(초) ↔ 입력·표시 변환, 10km 기록 → 그룹 계산

/** 시·분·초 입력값(문자열)을 초로. 모두 비어 있으면 null, 형식이 틀리면 NaN */
export function partsToSeconds(h: string, m: string, s: string): number | null {
  if (!h.trim() && !m.trim() && !s.trim()) return null;
  const nums = [h, m, s].map((v) => (v.trim() === "" ? 0 : Number(v)));
  if (nums.some((n) => !Number.isInteger(n) || n < 0)) return NaN;
  const [hh, mm, ss] = nums;
  if (mm > 59 || ss > 59) return NaN;
  return hh * 3600 + mm * 60 + ss;
}

/** 2820 → "47:00", 5025 → "1:23:45" */
export function formatDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export type GroupThreshold = { name: string; max_10k_s: number | null; sort_order: number };

/** DB의 group_for_10k()와 같은 규칙: 순서대로 보며 기록 < 기준인 첫 그룹, 없으면 상한 없는 그룹 */
export function groupFor10k(groups: GroupThreshold[], seconds: number | null): string | null {
  if (seconds == null || Number.isNaN(seconds) || seconds <= 0) return null;
  const sorted = [...groups].sort((a, b) => a.sort_order - b.sort_order);
  const hit = sorted.find((g) => g.max_10k_s != null && seconds < g.max_10k_s);
  return (hit ?? sorted.find((g) => g.max_10k_s == null))?.name ?? null;
}

/** 초 → 입력칸 값 { h, m, s } (빈 기록이면 빈 칸) */
export function secondsToParts(total: number | null | undefined) {
  if (total == null) return { h: "", m: "", s: "" };
  return {
    h: total >= 3600 ? String(Math.floor(total / 3600)) : "",
    m: String(Math.floor((total % 3600) / 60)),
    s: String(total % 60),
  };
}

// 사람이 낼 수 있는 기록 범위 (초). 오타 방지용
export const RECORD_KINDS = {
  k10: { label: "10km", min: 20 * 60, max: 3 * 3600 },
  half: { label: "하프", min: 50 * 60, max: 6 * 3600 },
  full: { label: "풀코스", min: 110 * 60, max: 8 * 3600 },
} as const;
export type RecordKind = keyof typeof RECORD_KINDS;

/**
 * 폼에서 10km·하프·풀코스 기록(`k10_h` 등)을 읽어 초로. 비어 있으면 null.
 * 형식·범위가 틀리면 error 문장을 돌려준다.
 */
export function readRecords(get: (key: string) => string):
  | { records: Record<RecordKind, number | null>; error?: undefined }
  | { error: string; records?: undefined } {
  const records = {} as Record<RecordKind, number | null>;
  for (const kind of Object.keys(RECORD_KINDS) as RecordKind[]) {
    const r = RECORD_KINDS[kind];
    const v = partsToSeconds(get(`${kind}_h`), get(`${kind}_m`), get(`${kind}_s`));
    if (v != null && Number.isNaN(v)) return { error: `${r.label} 기록의 숫자를 다시 확인해 주세요. (분·초는 0~59)` };
    if (v != null && (v < r.min || v > r.max)) return { error: `${r.label} 기록이 너무 빠르거나 느려요. 다시 확인해 주세요.` };
    records[kind] = v;
  }
  return { records };
}
