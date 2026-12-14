import { requireMember } from "@/lib/member";
import { kstParts } from "@/lib/format";
import Link from "next/link";
import { DayTile } from "@/components/DayTile";
import { MonthPager } from "@/components/MonthPager";
import { AttendanceSummary } from "@/components/AttendanceSummary";
import { monthLabel, pickMonth, quarterOfMonth } from "@/lib/month";
import { makeAttendanceRepository } from "@/features/attendance/data/supabaseAttendanceRepository";
import { getMonthlyAttendance } from "@/features/attendance/domain/usecases/getMonthlyAttendance";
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
  const { sessions, total, categoryCounts } = await getMonthlyAttendance(makeAttendanceRepository(member.supabase), {
    memberId: member.userId,
    month,
  });

  return (
    <>
      <AttendanceSummary month={month} attended={sessions.length} total={total} categoryCounts={categoryCounts} />

      {sessions.length === 0 ? (
        <p className="rounded-card border border-dashed border-line p-6 text-center text-muted">이 달에 출석한 훈련이 없어요.</p>
      ) : (
        <>
          <h2 className="-mb-1 mt-2 text-caption text-muted">출석한 훈련</h2>
          <ul className="rounded-card border border-line bg-card px-4">
            {sessions.map((r) => {
              const p = kstParts(r.startsAt);
              return (
                <li key={r.sessionId} className="flex items-center gap-3 border-b border-line-soft py-3 last:border-0">
                  <DayTile month={p.m} day={p.d} weekday={p.weekday} dim />
                  <div className="min-w-0 flex-1">
                    <p className="font-strong">{r.title}</p>
                    <p className="text-caption text-muted">
                      {r.categoryName && `${r.categoryName} · `}
                      {r.location}
                    </p>
                  </div>
                  {r.recordId && (
                    <Link href={`/sessions/${r.sessionId}/record?back=${encodeURIComponent(`/records?m=${month}`)}`} className="shrink-0 py-2.5 pl-2 text-caption text-muted">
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
