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
