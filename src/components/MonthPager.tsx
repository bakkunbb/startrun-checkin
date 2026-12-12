import Link from "next/link";
import { monthLabel } from "@/lib/month";

const btn = "flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card text-ink";
const off = "flex h-11 w-11 items-center justify-center rounded-full border border-line-soft text-faint";

// 글자(‹ ›)는 폰트마다 중심이 어긋나서 SVG 선으로 그린다
function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={dir === "left" ? "M14.5 5.5L8 12l6.5 6.5" : "M9.5 5.5L16 12l-6.5 6.5"} />
    </svg>
  );
}

/** ‹ 2026년 12월 › 월 이동. basePath 뒤에 ?m=YYYY-MM을 붙인다 */
export function MonthPager({ basePath, month, prev, next }: { basePath: string; month: string; prev: string | null; next: string | null }) {
  return (
    <nav aria-label="월 이동" className="flex items-center justify-between">
      {prev ? (
        <Link href={`${basePath}?m=${prev}`} className={btn} aria-label={`${monthLabel(prev)}로 이동`}>
          <Chevron dir="left" />
        </Link>
      ) : (
        <span className={off} aria-hidden>
          <Chevron dir="left" />
        </span>
      )}
      <h2 className="text-title font-strong">{monthLabel(month)}</h2>
      {next ? (
        <Link href={`${basePath}?m=${next}`} className={btn} aria-label={`${monthLabel(next)}로 이동`}>
          <Chevron dir="right" />
        </Link>
      ) : (
        <span className={off} aria-hidden>
          <Chevron dir="right" />
        </span>
      )}
    </nav>
  );
}
