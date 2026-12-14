/** 월 출석 요약: 출석 N회 / 훈련 M회, 출석률 막대, 분류별 횟수 */
export function AttendanceSummary({ month, attended, total, categoryCounts }: { month: string; attended: number; total: number; categoryCounts: { name: string; count: number }[] }) {
  const percent = total > 0 ? Math.min(100, Math.round((attended / total) * 100)) : 0;
  return (
    <section className="rounded-card border border-line bg-card p-4">
      <p className="text-caption text-muted">{Number(month.slice(5))}월 출석</p>
      <p>
        <span className={`text-display font-num tabular-nums ${attended ? "text-brand" : "text-muted"}`}>{attended}</span>
        <span className="ml-1 font-strong">회</span>
        <span className="ml-1.5 text-caption text-muted">/ 훈련 {total}회</span>
      </p>
      <div role="progressbar" aria-label="출석률" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="mt-3 h-1.5 overflow-hidden rounded-full bg-neutral">
        <div className="h-full rounded-full bg-brand" style={{ width: `${percent}%` }} />
      </div>
      {categoryCounts.length > 0 && (
        <ul className="mt-3.5 flex flex-wrap gap-2">
          {categoryCounts.map(({ name, count }) => (
            <li key={name} className="rounded-full bg-brand-soft px-2.5 py-0.5 text-caption text-brand">
              {name} {count}회
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
