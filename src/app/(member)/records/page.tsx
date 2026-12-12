import { requireMember } from "@/lib/member";
import { kstParts } from "@/lib/format";
import Link from "next/link";
import { DayTile } from "@/components/DayTile";
import { MonthPager } from "@/components/MonthPager";
import { AttendanceSummary } from "@/components/AttendanceSummary";
import { monthLabel, monthRange, pickMonth, quarterOfMonth } from "@/lib/month";
import { PageTitle } from "../PageTitle";

// ───────── 화면 ─────────

export default async function RecordsPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const member = await requireMember();
  const { m } = await searchParams;

  const { month, prev, next } = pickMonth(m);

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
        <MonthPager basePath="/records" month={month} prev={prev} next={next} />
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
  const { data: records } = rows.length
    ? await member.supabase.from("activity_records").select("session_id").eq("member_id", member.userId).in("session_id", rows.map((r) => r.id))
    : { data: [] };
  const recordedSet = new Set((records ?? []).map((r) => r.session_id));

  return (
    <>
      <AttendanceSummary month={month} attended={rows.length} total={total} categories={rows.map((r) => r.training_categories?.name ?? "기타")} />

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
                  <DayTile month={p.m} day={p.d} weekday={p.weekday} dim />
                  <div className="min-w-0 flex-1">
                    <p className="font-strong">{r.title}</p>
                    <p className="text-caption text-muted">
                      {r.training_categories?.name && `${r.training_categories.name} · `}
                      {r.location}
                    </p>
                  </div>
                  {recordedSet.has(r.id) && (
                    <Link href={`/sessions/${r.id}/record?back=${encodeURIComponent(`/records?m=${month}`)}`} className="shrink-0 py-2.5 pl-2 text-caption text-muted">
                      기록 있음 ›
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
