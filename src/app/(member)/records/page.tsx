import Link from "next/link";
import { requireMember } from "@/lib/member";
import { kstParts, kstToIso } from "@/lib/format";
import { PageTitle } from "../PageTitle";

// ───────── 월 계산 (한국 시간 기준, "2026-12" 형식) ─────────

const MAX_MONTHS_BACK = 24;

function currentMonth() {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit" }).formatToParts(new Date());
  const v = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return `${v("year")}-${v("month")}`;
}
const toIndex = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return y * 12 + (m - 1);
};
const fromIndex = (i: number) => `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
const shift = (ym: string, delta: number) => fromIndex(toIndex(ym) + delta);
const quarterOfMonth = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return `${y}-Q${Math.ceil(m / 3)}`;
};
const monthLabel = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return `${y}년 ${m}월`;
};
/** 그 달 1일 0시(한국 시간) ~ 다음 달 1일 0시 */
const monthRange = (ym: string) => ({
  from: kstToIso(`${ym}-01`, "00:00"),
  to: kstToIso(`${shift(ym, 1)}-01`, "00:00"),
});

// ───────── 화면 ─────────

export default async function RecordsPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const member = await requireMember();
  const { m } = await searchParams;

  const now = currentMonth();
  const earliest = shift(now, -MAX_MONTHS_BACK);
  // 형식이 틀리거나 범위 밖이면 이번 달
  const valid = m && /^\d{4}-(0[1-9]|1[0-2])$/.test(m) && toIndex(m) <= toIndex(now) && toIndex(m) >= toIndex(earliest);
  const month = valid ? m : now;

  const quarter = quarterOfMonth(month);
  // 운영진은 항상, 그 외에는 정회원이었던(회비 승인된) 분기만
  let allowed = member.isStaff;
  if (!allowed) {
    const { data } = await member.supabase
      .from("dues_payments")
      .select("id")
      .eq("member_id", member.userId)
      .eq("quarter", quarter)
      .eq("status", "approved")
      .maybeSingle();
    allowed = !!data;
  }

  return (
    <>
      <PageTitle>내 기록</PageTitle>
      <main className="flex flex-col gap-4 px-5 pt-6">
        <MonthPager month={month} prev={toIndex(month) > toIndex(earliest) ? shift(month, -1) : null} next={toIndex(month) < toIndex(now) ? shift(month, 1) : null} />
        {allowed ? (
          <MonthRecords member={member} month={month} />
        ) : (
          <p className="rounded-card border border-dashed border-line p-6 text-center text-muted">
            {monthLabel(month)}은 정회원이 아니었어요.
            <br />
            정회원이었던 분기의 출석만 볼 수 있어요.
          </p>
        )}
      </main>
    </>
  );
}

async function MonthRecords({ member, month }: { member: NonNullable<Awaited<ReturnType<typeof requireMember>>>; month: string }) {
  const { from, to } = monthRange(month);

  const [{ data: attended }, { data: slots }] = await Promise.all([
    member.supabase
      .from("attendances")
      .select("session_id, training_sessions!inner(starts_at, location, title, cancelled_at, training_categories(name))")
      .eq("member_id", member.userId)
      .gte("training_sessions.starts_at", from)
      .lt("training_sessions.starts_at", to),
    // 그 달에 열린 훈련 수 (취소 제외)
    member.supabase.from("session_slots").select("id").eq("cancelled", false).gte("starts_at", from).lt("starts_at", to),
  ]);

  const rows = (attended ?? [])
    .filter((a) => a.training_sessions && !a.training_sessions.cancelled_at)
    .map((a) => ({ id: a.session_id, ...a.training_sessions! }))
    .sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  const total = (slots ?? []).length;
  const percent = total > 0 ? Math.min(100, Math.round((rows.length / total) * 100)) : 0;

  const byCategory = new Map<string, number>();
  for (const r of rows) {
    const name = r.training_categories?.name ?? "기타";
    byCategory.set(name, (byCategory.get(name) ?? 0) + 1);
  }

  return (
    <>
      <section className="rounded-card border border-line bg-card p-4">
        <p className="text-caption text-muted">{Number(month.slice(5))}월 출석</p>
        <p>
          <span className={`text-display font-num ${rows.length ? "text-brand" : "text-muted"}`}>{rows.length}</span>
          <span className="ml-1 font-strong">회</span>
          <span className="ml-1.5 text-caption text-muted">/ 훈련 {total}회</span>
        </p>
        <div
          role="progressbar"
          aria-label="출석률"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-neutral"
        >
          <div className="h-full rounded-full bg-brand" style={{ width: `${percent}%` }} />
        </div>
        {byCategory.size > 0 && (
          <ul className="mt-3.5 flex flex-wrap gap-2">
            {[...byCategory].map(([name, count]) => (
              <li key={name} className="rounded-full bg-brand-soft px-2.5 py-0.5 text-caption text-brand">
                {name} {count}회
              </li>
            ))}
          </ul>
        )}
      </section>

      {rows.length === 0 ? (
        <p className="rounded-card border border-dashed border-line p-6 text-center text-muted">이 달에 출석한 훈련이 없어요.</p>
      ) : (
        <>
          <h2 className="-mb-1 mt-2 text-caption text-muted">출석한 훈련</h2>
          <ul className="rounded-card border border-line bg-card px-4">
            {rows.map((r) => {
              const p = kstParts(r.starts_at);
              return (
                <li key={r.id} className="flex items-center gap-3 border-b border-line-soft py-3 last:border-0">
                  <div className="w-9 shrink-0 text-center leading-tight" aria-label={`${p.m}월 ${p.d}일 ${p.weekday}요일`}>
                    <p className="text-title font-strong">{p.d}</p>
                    <p className="text-caption text-muted">{p.weekday}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-strong">{r.title}</p>
                    <p className="text-caption text-muted">
                      {r.training_categories?.name && `${r.training_categories.name} · `}
                      {r.location}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}

function MonthPager({ month, prev, next }: { month: string; prev: string | null; next: string | null }) {
  const btn = "flex h-10 w-10 items-center justify-center rounded-full border border-line bg-card text-[1.125rem] text-ink";
  const off = "flex h-10 w-10 items-center justify-center rounded-full border border-line-soft text-[1.125rem] text-faint";
  return (
    <nav aria-label="월 이동" className="flex items-center justify-between">
      {prev ? (
        <Link href={`/records?m=${prev}`} className={btn} aria-label={`${monthLabel(prev)}로 이동`}>
          ‹
        </Link>
      ) : (
        <span className={off} aria-hidden>
          ‹
        </span>
      )}
      <h2 className="text-title font-strong">{monthLabel(month)}</h2>
      {next ? (
        <Link href={`/records?m=${next}`} className={btn} aria-label={`${monthLabel(next)}로 이동`}>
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
