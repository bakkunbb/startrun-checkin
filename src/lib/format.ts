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
