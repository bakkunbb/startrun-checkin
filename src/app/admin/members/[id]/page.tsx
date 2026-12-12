import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/member";
import { kstParts } from "@/lib/format";
import { formatDuration } from "@/lib/time";
import { currentQuarter, quarterLabel } from "@/lib/quarter";
import { monthRange, pickMonth, quarterOfMonth } from "@/lib/month";
import { MonthPager } from "@/components/MonthPager";
import { AttendanceSummary } from "@/components/AttendanceSummary";
import { AdminHeader } from "../../AdminHeader";
import { RecordPhotosLink } from "../../RecordPhotosLink";

/** 멤버 상세: 기본 정보(보기만) + 월별 출석과 기록 */
export default async function MemberDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ m?: string }> }) {
  const { id } = await params;
  const { m } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const { supabase } = await requireStaff();
  const { month, prev, next } = pickMonth(m);
  const { from, to } = monthRange(month);
  const cur = currentQuarter();

  const { data: profile } = await supabase.from("profiles").select("id, name, role, group_id, pb_10k_s").eq("id", id).maybeSingle();
  if (!profile || profile.role !== "member") notFound();

  const [{ data: group }, { data: dues }, { data: attended }, { data: slots }] = await Promise.all([
    profile.group_id ? supabase.from("groups").select("name").eq("id", profile.group_id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("dues_payments").select("quarter, status").eq("member_id", id).in("quarter", [cur, quarterOfMonth(month)]),
    supabase
      .from("attendances")
      .select("session_id, training_sessions!inner(starts_at, location, title, cancelled_at, training_categories(name))")
      .eq("member_id", id)
      .gte("training_sessions.starts_at", from)
      .lt("training_sessions.starts_at", to),
    supabase.from("session_slots").select("id").eq("cancelled", false).gte("starts_at", from).lt("starts_at", to),
  ]);

  const rows = (attended ?? [])
    .filter((a) => a.training_sessions && !a.training_sessions.cancelled_at)
    .map((a) => ({ id: a.session_id, ...a.training_sessions! }))
    .sort((a, b) => b.starts_at.localeCompare(a.starts_at));

  const { data: records } = rows.length ? await supabase.from("activity_records").select("id, session_id").eq("member_id", id).in("session_id", rows.map((r) => r.id)) : { data: [] };
  const recordOf = new Map((records ?? []).map((r) => [r.session_id, r.id]));

  const approved = (q: string) => dues?.some((d) => d.quarter === q && d.status === "approved") ?? false;
  const activeNow = approved(cur);
  const activeThen = approved(quarterOfMonth(month));

  return (
    <>
      <AdminHeader title={profile.name} back="/admin/members" />
      <main className="flex max-w-2xl flex-col gap-4 px-6 lg:px-10">
        <section className="flex flex-col gap-1 rounded-card border border-line bg-card p-4">
          <p className="flex flex-wrap items-center gap-x-2">
            <span className={`rounded-full px-2 py-0.5 text-caption ${activeNow ? "bg-brand-soft text-brand" : "bg-neutral text-muted"}`}>{activeNow ? "정회원" : "준회원"}</span>
            <span className="text-caption text-muted">{quarterLabel(cur)} 기준</span>
          </p>
          <p className="text-body">
            그룹 {group?.name ?? "미정"} <span className="text-muted">·</span> 10km {profile.pb_10k_s ? formatDuration(profile.pb_10k_s) : "기록 없음"}
          </p>
        </section>

        <MonthPager basePath={`/admin/members/${id}`} month={month} prev={prev} next={next} />
        {!activeThen && (
          <p className="rounded-card bg-neutral px-4 py-3 text-caption text-muted">{quarterLabel(quarterOfMonth(month))}에는 준회원이었어요.</p>
        )}
        <AttendanceSummary month={month} attended={rows.length} total={(slots ?? []).length} categories={rows.map((r) => r.training_categories?.name ?? "기타")} />

        {rows.length === 0 ? (
          <p className="rounded-card border border-dashed border-line p-6 text-center text-muted">이 달에 출석한 훈련이 없어요.</p>
        ) : (
          <>
            <h2 className="-mb-1 mt-2 text-caption text-muted">출석한 훈련</h2>
            <ul className="rounded-card border border-line bg-card px-4">
              {rows.map((r) => {
                const p = kstParts(r.starts_at);
                const recordId = recordOf.get(r.id);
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
                    <div className="flex shrink-0 flex-col items-end">
                      {recordId ? <RecordPhotosLink recordId={recordId} /> : <span className="text-caption text-muted">기록 없음</span>}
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
