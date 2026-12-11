// 날짜·시간 표시. 서버가 어느 시간대에서 돌든(Vercel은 UTC) 한국 시간으로 보여준다
const TZ = "Asia/Seoul";

/** "12월 11일 (목) 오후 7:00" */
export function formatSessionTime(iso: string) {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat("ko-KR", { timeZone: TZ, month: "long", day: "numeric" }).format(d);
  const weekday = new Intl.DateTimeFormat("ko-KR", { timeZone: TZ, weekday: "short" }).format(d);
  const time = new Intl.DateTimeFormat("ko-KR", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(d);
  return `${date} (${weekday}) ${time}`;
}

/** 입력칸의 날짜("2026-12-11")와 시간("19:30")을 한국 시간으로 보고 ISO 문자열로 */
export function kstToIso(date: string, time: string) {
  return new Date(`${date}T${time}:00+09:00`).toISOString();
}

/** ISO → 입력칸 값 { date: "2026-12-11", time: "19:30" } (한국 시간) */
export function isoToKstInputs(iso: string) {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const v = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return { date: `${v("year")}-${v("month")}-${v("day")}`, time: `${v("hour")}:${v("minute")}` };
}
