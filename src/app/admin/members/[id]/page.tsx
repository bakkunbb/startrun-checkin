import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/member";
import { kstParts } from "@/lib/format";
import { formatDuration } from "@/lib/time";
import { currentQuarter, quarterLabel } from "@/lib/quarter";
import { pickMonth, quarterOfMonth } from "@/lib/month";
import { DayTile } from "@/components/DayTile";
import { MonthPager } from "@/components/MonthPager";
import { AttendanceSummary } from "@/components/AttendanceSummary";
import { makeAttendanceRepository } from "@/features/attendance/data/supabaseAttendanceRepository";
import { getMonthlyAttendance } from "@/features/attendance/domain/usecases/getMonthlyAttendance";
import { makeMemberRepository } from "@/features/members/data/supabaseMemberRepository";
import { getMemberDetail } from "@/features/members/domain/usecases/getMemberDetail";
import { AdminHeader } from "../../AdminHeader";
import { RecordPhotosLink } from "../../RecordPhotosLink";

/** 멤버 상세: 기본 정보(보기만) + 월별 출석과 기록 */
export default async function MemberDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ m?: string }> }) {
  const { id } = await params;
  const { m } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const { supabase } = await requireStaff();
  const { month, prev, next } = pickMonth(m);
  const cur = currentQuarter();

  const [detail, { sessions, total, categoryCounts }] = await Promise.all([
    getMemberDetail(makeMemberRepository(supabase), { id, quarter: cur, viewedQuarter: quarterOfMonth(month) }),
    getMonthlyAttendance(makeAttendanceRepository(supabase), { memberId: id, month }),
  ]);
  if (!detail) notFound();
  const { member, activeNow, activeThen } = detail;

  return (
    <>
      <AdminHeader title={member.name} back="/admin/members" />
      <main className="flex max-w-2xl flex-col gap-4 px-5 lg:px-10">
        <section className="flex flex-col gap-1 rounded-card border border-line bg-card p-4">
          <p className="flex flex-wrap items-center gap-x-2">
            <span className={`rounded-full px-2 py-0.5 text-caption ${activeNow ? "bg-brand-soft text-brand" : "bg-neutral text-muted"}`}>{activeNow ? "정회원" : "준회원"}</span>
            <span className="text-caption text-muted">{quarterLabel(cur)} 기준</span>
          </p>
          <p className="text-body">
            그룹 {member.groupName ?? "미정"} <span className="text-muted">·</span> 10km {member.pb10kS ? formatDuration(member.pb10kS) : "기록 없음"}
          </p>
        </section>

        <MonthPager basePath={`/admin/members/${id}`} month={month} prev={prev} next={next} />
        {!activeThen && (
          <p className="rounded-card bg-neutral px-4 py-3 text-caption text-muted">{quarterLabel(quarterOfMonth(month))}에는 준회원이었어요.</p>
        )}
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
                    <div className="flex shrink-0 flex-col items-end">
                      {r.recordId ? <RecordPhotosLink recordId={r.recordId} /> : <span className="text-caption text-muted">기록 없음</span>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </main>
    </>
  );
}
