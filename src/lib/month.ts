import { kstToIso } from "@/lib/format";

// 월 계산 (한국 시간 기준, "2026-12" 형식). 월별 출석 보기에서 쓴다.

export const MAX_MONTHS_BACK = 24;

export function currentMonth() {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit" }).formatToParts(new Date());
  const v = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return `${v("year")}-${v("month")}`;
}
export const toIndex = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return y * 12 + (m - 1);
};
const fromIndex = (i: number) => `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
export const shift = (ym: string, delta: number) => fromIndex(toIndex(ym) + delta);
export const quarterOfMonth = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return `${y}-Q${Math.ceil(m / 3)}`;
};
export const monthLabel = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return `${y}년 ${m}월`;
};
/** 그 달 1일 0시(한국 시간) ~ 다음 달 1일 0시 */
export const monthRange = (ym: string) => ({
  from: kstToIso(`${ym}-01`, "00:00"),
  to: kstToIso(`${shift(ym, 1)}-01`, "00:00"),
});

/** ?m= 값을 검사해서, 형식이 틀리거나 범위 밖이면 이번 달을 돌려준다 */
export function pickMonth(m: string | undefined) {
  const now = currentMonth();
  const earliest = shift(now, -MAX_MONTHS_BACK);
  const ok = m && /^\d{4}-(0[1-9]|1[0-2])$/.test(m) && toIndex(m) <= toIndex(now) && toIndex(m) >= toIndex(earliest);
  const month = ok ? m : now;
  return {
    month,
    prev: toIndex(month) > toIndex(earliest) ? shift(month, -1) : null,
    next: toIndex(month) < toIndex(now) ? shift(month, 1) : null,
  };
}
