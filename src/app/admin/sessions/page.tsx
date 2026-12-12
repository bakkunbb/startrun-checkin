import Link from "next/link";
import { requireStaff } from "@/lib/member";
import { formatSessionTime } from "@/lib/format";
import { AdminHeader } from "../AdminHeader";
import { AdminRoster, type AdminRosterGroup } from "./AdminRoster";

const HOUR = 3600 * 1000;
// 요청 시점의 시각 (렌더 함수 밖에서 읽는다)
const currentTime = () => Date.now();

export default async function AdminSessionsPage() {
  const { supabase } = await requireStaff();
  const now = currentTime();
  const since = new Date(now - 30 * 24 * HOUR).toISOString();

  const { data } = await supabase
    .from("training_sessions")
    .select("id, starts_at, location, title, cancelled_at, training_categories(name)")
    .gte("starts_at", since)
    .order("starts_at");
  const sessions = data ?? [];
  const ids = sessions.map((s) => s.id);

  const [{ data: rsvps }, { data: atts }, { data: details }, { data: values }, { data: groups }, { data: profiles }, { data: records }] = await Promise.all([
    supabase.from("rsvps").select("session_id, member_id").in("session_id", ids),
    supabase.from("attendances").select("session_id, member_id").in("session_id", ids),
    supabase.from("session_details").select("session_id, details").in("session_id", ids),
    supabase.from("session_group_values").select("session_id, group_id, value").in("session_id", ids),
    supabase.from("groups").select("id, name").order("sort_order"),
    supabase.from("profiles").select("id, name, group_id"),
    supabase.from("activity_records").select("id, session_id, member_id").in("session_id", ids),
  ]);
  const profileOf = new Map((profiles ?? []).map((p) => [p.id, p]));
  const detailOf = new Map((details ?? []).map((d) => [d.session_id, d.details]));

  function rosterOf(sessionId: string) {
    const goingIds = new Set((rsvps ?? []).filter((r) => r.session_id === sessionId).map((r) => r.member_id));
    const inIds = new Set((atts ?? []).filter((a) => a.session_id === sessionId).map((a) => a.member_id));
    const people = [...new Set([...goingIds, ...inIds])].map((id) => ({
      memberId: id,
      recordId: (records ?? []).find((x) => x.session_id === sessionId && x.member_id === id)?.id,
      name: profileOf.get(id)?.name ?? "(알 수 없음)",
      groupId: profileOf.get(id)?.group_id ?? null,
      going: goingIds.has(id),
      checkedIn: inIds.has(id),
    }));
    const valueOf = new Map((values ?? []).filter((v) => v.session_id === sessionId).map((v) => [v.group_id, v.value]));
    const byGroup: AdminRosterGroup[] = (groups ?? []).map((g) => ({
      name: g.name,
      value: valueOf.get(g.id),
      people: people.filter((p) => p.groupId === g.id),
    }));
    const noGroup = people.filter((p) => !p.groupId);
    if (noGroup.length) byGroup.push({ name: "미정", people: noGroup });
    return { going: goingIds.size, checkedIn: inIds.size, groups: byGroup };
  }

  const upcoming = sessions.filter((s) => new Date(s.starts_at).getTime() > now - HOUR);
  const past = sessions.filter((s) => new Date(s.starts_at).getTime() <= now - HOUR).reverse();

  const card = (s: (typeof sessions)[number], isPast: boolean) => {
    const cancelled = !!s.cancelled_at;
    const r = rosterOf(s.id);
    const detail = detailOf.get(s.id);
    return (
      <article
        key={s.id}
        className={`flex flex-col rounded-[18px] border-[1.5px] p-5 ${
          cancelled ? "border-dashed border-line bg-canvas" : isPast ? "border-line bg-[#fbfcfa]" : "border-line bg-card shadow-[0_2px_10px_rgba(28,36,32,0.05)]"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <p className={`text-[15px] ${cancelled || isPast ? "text-faint" : "text-muted"}`}>
            {formatSessionTime(s.starts_at)} · {s.location}
          </p>
          {cancelled && <span className="shrink-0 rounded-full bg-warn-bg px-2.5 py-0.5 text-[13px] font-bold text-warn-ink">취소됨</span>}
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          {s.training_categories?.name && (
            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[13px] font-bold ${cancelled || isPast ? "bg-neutral text-faint" : "bg-brand-soft text-brand"}`}>
              {s.training_categories.name}
            </span>
          )}
          <p className={`text-[18px] font-bold ${cancelled ? "text-muted line-through" : isPast ? "text-muted" : "text-ink"}`}>{s.title}</p>
        </div>
        {!cancelled && detail && <p className="mt-2 text-[16px] text-sub">{detail}</p>}

        <div className="mt-4 flex flex-wrap gap-2">
          {!cancelled && <AdminRoster going={r.going} checkedIn={r.checkedIn} groups={r.groups} />}
          {!cancelled && !isPast && (
            <Link href={`/admin/sessions/${s.id}/qr`} className="flex h-12 flex-1 items-center justify-center rounded-xl border-[1.5px] border-brand px-4 text-[15px] font-bold text-brand">
              QR 보기
            </Link>
          )}
          <Link href={`/admin/sessions/${s.id}/edit`} className="flex h-12 flex-1 items-center justify-center rounded-xl border-[1.5px] border-line bg-card px-4 text-[15px] font-bold text-sub">
            수정
          </Link>
        </div>
      </article>
    );
  };

  return (
    <>
      <AdminHeader
        title="훈련 일정"
        action={
          <Link href="/admin/sessions/new" className="flex h-11 items-center rounded-xl bg-brand px-4 text-[15px] font-bold text-white">
            + 새 일정
          </Link>
        }
      />
      <main className="flex flex-col gap-4 px-6 lg:px-10">
        {upcoming.length === 0 && (
          <p className="rounded-[18px] border-[1.5px] border-dashed border-line p-6 text-center text-[16px] text-muted">
            예정된 훈련이 없어요. &quot;+ 새 일정&quot;으로 등록해 주세요.
          </p>
        )}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">{upcoming.map((s) => card(s, false))}</div>

        {past.length > 0 && <h2 className="mt-4 text-[15px] font-bold text-faint">지난 훈련 (최근 30일)</h2>}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">{past.map((s) => card(s, true))}</div>
      </main>
    </>
  );
}
