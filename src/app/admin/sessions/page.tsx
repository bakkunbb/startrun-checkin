import { Fragment } from "react";
import Link from "next/link";
import { requireStaff } from "@/lib/member";
import { kstParts } from "@/lib/format";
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
    .select(
      "id, starts_at, location, title, cancelled_at, training_categories(name)",
    )
    .gte("starts_at", since)
    .order("starts_at");
  const sessions = data ?? [];
  const ids = sessions.map((s) => s.id);

  const [
    { data: rsvps },
    { data: atts },
    { data: details },
    { data: values },
    { data: groups },
    { data: profiles },
    { data: records },
  ] = await Promise.all([
    supabase
      .from("rsvps")
      .select("session_id, member_id")
      .in("session_id", ids),
    supabase
      .from("attendances")
      .select("session_id, member_id")
      .in("session_id", ids),
    supabase
      .from("session_details")
      .select("session_id, details")
      .in("session_id", ids),
    supabase
      .from("session_group_values")
      .select("session_id, group_id, value")
      .in("session_id", ids),
    supabase.from("groups").select("id, name").order("sort_order"),
    supabase.from("profiles").select("id, name, group_id"),
    supabase
      .from("activity_records")
      .select("id, session_id, member_id")
      .in("session_id", ids),
  ]);
  const profileOf = new Map((profiles ?? []).map((p) => [p.id, p]));
  const detailOf = new Map(
    (details ?? []).map((d) => [d.session_id, d.details]),
  );

  function rosterOf(sessionId: string) {
    const goingIds = new Set(
      (rsvps ?? [])
        .filter((r) => r.session_id === sessionId)
        .map((r) => r.member_id),
    );
    const inIds = new Set(
      (atts ?? [])
        .filter((a) => a.session_id === sessionId)
        .map((a) => a.member_id),
    );
    const people = [...new Set([...goingIds, ...inIds])].map((id) => ({
      memberId: id,
      recordId: (records ?? []).find(
        (x) => x.session_id === sessionId && x.member_id === id,
      )?.id,
      name: profileOf.get(id)?.name ?? "(알 수 없음)",
      groupId: profileOf.get(id)?.group_id ?? null,
      going: goingIds.has(id),
      checkedIn: inIds.has(id),
    }));
    const valueOf = new Map(
      (values ?? [])
        .filter((v) => v.session_id === sessionId)
        .map((v) => [v.group_id, v.value]),
    );
    const byGroup: AdminRosterGroup[] = (groups ?? []).map((g) => ({
      name: g.name,
      value: valueOf.get(g.id),
      people: people.filter((p) => p.groupId === g.id),
    }));
    const noGroup = people.filter((p) => !p.groupId);
    if (noGroup.length) byGroup.push({ name: "미정", people: noGroup });
    return { going: goingIds.size, checkedIn: inIds.size, groups: byGroup };
  }

  const upcoming = sessions.filter(
    (s) => new Date(s.starts_at).getTime() > now - HOUR,
  );
  const past = sessions
    .filter((s) => new Date(s.starts_at).getTime() <= now - HOUR)
    .reverse();

  const row = (s: (typeof sessions)[number], isPast: boolean) => {
    const cancelled = !!s.cancelled_at;
    const r = rosterOf(s.id);
    const detail = detailOf.get(s.id);
    const p = kstParts(s.starts_at);
    const dim = cancelled || isPast;
    const small =
      "flex h-11 items-center justify-center rounded-card border px-4 text-caption font-strong";
    return (
      <li
        className="flex gap-3 border-b border-line-soft py-3 last:border-0"
      >
        <div
          className={`h-fit w-11 shrink-0 rounded-card py-1.5 text-center leading-tight ${dim ? "bg-neutral" : "bg-brand-soft"}`}
          aria-label={`${p.m}월 ${p.d}일 ${p.weekday}요일`}
        >
          <p className={`text-title font-strong ${dim ? "text-muted" : "text-brand"}`}>{p.d}</p>
          <p className={`text-caption ${dim ? "text-muted" : "text-brand"}`}>{p.weekday}</p>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="flex flex-wrap items-center gap-x-2">
              <span
                className={`font-strong ${cancelled ? "text-muted line-through" : isPast ? "text-sub" : "text-ink"}`}
              >
                {s.title}
              </span>
              {cancelled && (
                <span className="rounded-full bg-warn-bg px-2 py-0.5 text-caption text-warn-ink">
                  취소됨
                </span>
              )}
            </p>
            <Link
              href={`/admin/sessions/${s.id}/edit`}
              className="-mr-2 -mt-2.5 flex h-11 shrink-0 items-center px-3 text-caption font-strong text-sub"
            >
              수정
            </Link>
          </div>
          <p className="text-caption text-muted">
            {s.training_categories?.name && `${s.training_categories.name} · `}
            {p.time} · {s.location}
          </p>
          {!cancelled && detail && (
            <p className="mt-0.5 text-caption text-sub">{detail}</p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            {!cancelled && (
              <AdminRoster
                going={r.going}
                checkedIn={r.checkedIn}
                groups={r.groups}
              />
            )}
            {!cancelled && !isPast && (
              <Link
                href={`/admin/sessions/${s.id}/qr`}
                className={`${small} border-brand text-brand`}
              >
                QR 보기
              </Link>
            )}
          </div>
        </div>
      </li>
    );
  };

  const list = (items: typeof sessions, isPast: boolean) => (
    <ul className="rounded-card border border-line bg-card px-4">
      {items.map((s, i) => {
        const month = kstParts(s.starts_at).m;
        const showMonth = i === 0 || month !== kstParts(items[i - 1].starts_at).m;
        return (
          <Fragment key={s.id}>
            {showMonth && <li className="border-b border-line-soft pb-1.5 pt-3 text-caption font-strong text-muted">{month}월</li>}
            {row(s, isPast)}
          </Fragment>
        );
      })}
    </ul>
  );

  return (
    <>
      <AdminHeader
        title="훈련 일정"
        action={
          <Link
            href="/admin/sessions/new"
            className="flex h-11 items-center rounded-card bg-brand px-4 text-body font-strong text-white"
          >
            + 새 일정
          </Link>
        }
      />
      <main className="flex max-w-3xl flex-col gap-3 px-5 lg:px-10">
        {upcoming.length === 0 ? (
          <p className="rounded-card border border-dashed border-line p-6 text-center text-muted">
            예정된 훈련이 없어요. &quot;+ 새 일정&quot;으로 등록해 주세요.
          </p>
        ) : (
          <>
            <h2 className="text-caption text-muted">예정</h2>
            {list(upcoming, false)}
          </>
        )}
        {past.length > 0 && (
          <>
            <h2 className="mt-3 text-caption text-muted">
              지난 훈련 (최근 30일)
            </h2>
            {list(past, true)}
          </>
        )}
      </main>
    </>
  );
}
