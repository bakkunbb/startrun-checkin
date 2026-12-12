import Link from "next/link";
import { monthLabel } from "@/lib/month";

/** ‹ 2026년 12월 › 월 이동. basePath 뒤에 ?m=YYYY-MM을 붙인다 */
export function MonthPager({ basePath, month, prev, next }: { basePath: string; month: string; prev: string | null; next: string | null }) {
  const btn = "flex h-10 w-10 items-center justify-center rounded-full border border-line bg-card text-[1.125rem] text-ink";
  const off = "flex h-10 w-10 items-center justify-center rounded-full border border-line-soft text-[1.125rem] text-faint";
  return (
    <nav aria-label="월 이동" className="flex items-center justify-between">
      {prev ? (
        <Link href={`${basePath}?m=${prev}`} className={btn} aria-label={`${monthLabel(prev)}로 이동`}>
          ‹
        </Link>
      ) : (
        <span className={off} aria-hidden>
          ‹
        </span>
      )}
      <h2 className="text-title font-strong">{monthLabel(month)}</h2>
      {next ? (
        <Link href={`${basePath}?m=${next}`} className={btn} aria-label={`${monthLabel(next)}로 이동`}>
          ›
        </Link>
      ) : (
        <span className={off} aria-hidden>
          ›
        </span>
      )}
    </nav>
  );
}
