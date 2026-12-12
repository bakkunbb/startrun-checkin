/** 목록 행 왼쪽의 날짜 칸. 예정은 초록, 지난·취소·출석 기록은 dim으로 회색 */
export function DayTile({ month, day, weekday, dim }: { month: number; day: number; weekday: string; dim?: boolean }) {
  return (
    <div className={`h-fit w-11 shrink-0 rounded-card py-1.5 text-center leading-tight ${dim ? "bg-neutral" : "bg-brand-soft"}`} aria-label={`${month}월 ${day}일 ${weekday}요일`}>
      <p className={`text-title font-strong ${dim ? "text-muted" : "text-brand"}`}>{day}</p>
      <p className={`text-caption ${dim ? "text-muted" : "text-brand"}`}>{weekday}</p>
    </div>
  );
}
