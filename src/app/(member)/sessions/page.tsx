import { Fragment } from "react";
import Link from "next/link";
import { requireMember, type MemberContext } from "@/lib/member";
import { daysUntil, kstParts } from "@/lib/format";
import { PageTitle } from "../PageTitle";
import { CheckinGuide, GoingToggle, RosterButton, type RosterGroup } from "./SessionActions";

const HOUR = 3600 * 1000;
// 체크인이 끝나는 시점(시작 1시간 후)까지는 "예정"에 둔다
const isUpcoming = (startsAt: string) => new Date(startsAt).getTime() > Date.now() - HOUR;
// 참석(RSVP)은 시작 전까지만
const hasNotStarted = (startsAt: string) => new Date(startsAt).getTime() > Date.now();
// 체크인은 시작 1시간 전부터 (끝은 isUpcoming이 같이 처리)
const inCheckinWindow = (startsAt: string) => new Date(startsAt).getTime() - HOUR <= Date.now();
// 지난 훈련은 최근 45일만
const sinceIso = () => new Date(Date.now() - 45 * 24 * HOUR).toISOString();

export default async function SessionsPage() {
  const member = await requireMember();
  return (
    <>
      <PageTitle>훈련</PageTitle>
      <main className="flex flex-col gap-4 px-5 pt-6">
        {member.canTrain ? <FullSessions member={member} /> : <AssociateSessions member={member} />}
      </main>
    </>
  );
}

// ───────── 정회원·운영진 ─────────

async function FullSessions({ member }: { member: NonNullable<MemberContext> }) {
  const { supabase, userId } = member;

  const { data: sessions = [] } = await supabase
    .from("training_sessions")
    .select("id, starts_at, location, title, cancelled_at, training_categories(name)")
    .gte("starts_at", sinceIso())
    .order("starts_at");
  const all = sessions ?? [];
  const ids = all.map((s) => s.id);
  const upcoming = all.filter((s) => isUpcoming(s.starts_at));
  const pastAll = all.filter((s) => !isUpcoming(s.starts_at)).reverse();

  const [{ data: rsvps }, { data: groups }, { data: attended }, { data: details }, { data: values }, { data: records }] = await Promise.all([
    supabase.from("rsvps").select("session_id, member_id, profiles(name, group_id)").in("session_id", upcoming.map((s) => s.id)),
    supabase.from("groups").select("id, name").order("sort_order"),
    supabase.from("attendances").select("session_id").eq("member_id", userId).in("session_id", ids),
    supabase.from("session_details").select("session_id, details").in("session_id", ids),
    supabase.from("session_group_values").select("session_id, group_id, value").in("session_id", ids),
    supabase.from("activity_records").select("session_id").eq("member_id", userId).in("session_id", ids),
  ]);
  const recordedSet = new Set((records ?? []).map((r) => r.session_id));

  const attendedSet = new Set((attended ?? []).map((a) => a.session_id));
  const detailOf = new Map((details ?? []).map((d) => [d.session_id, d.details]));
  const myValueOf = new Map(
    (values ?? []).filter((v) => v.group_id === member.groupId).map((v) => [v.session_id, v.value])
  );

  function rosterOf(sessionId: string): { count: number; going: boolean; groups: RosterGroup[] } {
    const rows = (rsvps ?? []).filter((r) => r.session_id === sessionId);
    const byGroup: RosterGroup[] = (groups ?? []).map((g) => ({
      name: g.name,
      members: rows.filter((r) => r.profiles?.group_id === g.id).map((r) => r.profiles?.name ?? ""),
    }));
    const noGroup = rows.filter((r) => !r.profiles?.group_id).map((r) => r.profiles?.name ?? "");
    if (noGroup.length) byGroup.push({ name: "미정", members: noGroup });
    return { count: rows.length, going: rows.some((r) => r.member_id === userId), groups: byGroup };
  }

  // 오늘 출석한 훈련은 자정까지 맨 위에 두어 바로 기록을 올릴 수 있게 한다
  const todayKey = (iso: string) => {
    const k = kstParts(iso);
    return `${k.y}-${k.m}-${k.d}`;
  };
  const todayStr = todayKey(new Date().toISOString());
  const todayDone = member.isActive
    ? pastAll.filter((s) => !s.cancelled_at && attendedSet.has(s.id) && todayKey(s.starts_at) === todayStr).reverse()
    : [];
  const past = pastAll.filter((s) => !todayDone.includes(s));

  // 가장 가까운 취소되지 않은 훈련은 크게, 나머지는 한 줄 목록
  const next = upcoming.find((s) => !s.cancelled_at);
  const others = upcoming.filter((s) => s !== next);

  return (
    <>
      {upcoming.length === 0 && todayDone.length === 0 && <EmptyCard>예정된 훈련이 없어요.</EmptyCard>}

      {todayDone.map((s) => (
        <TodayDone key={s.id} session={s} recorded={recordedSet.has(s.id)} />
      ))}

      {next && todayDone.length > 0 && <SectionLabel>다음 훈련</SectionLabel>}
      {next && (
        <NextSession
          session={next}
          roster={rosterOf(next.id)}
          checkedIn={attendedSet.has(next.id)}
          details={detailOf.get(next.id)}
          groupName={member.groupName}
          myValue={myValueOf.get(next.id)}
        />
      )}

      {others.length > 0 && <SectionLabel>{next ? "그다음 훈련" : "예정"}</SectionLabel>}
      {others.length > 0 && (
        <MonthList items={others} startsAt={(s) => s.starts_at}>
          {(s) => {
            const cancelled = !!s.cancelled_at;
            const roster = rosterOf(s.id);
            const p = kstParts(s.starts_at);
            return (
              <li key={s.id} className={ROW}>
                <DayCell month={p.m} day={p.d} weekday={p.weekday} dim={cancelled} />
                <div className="min-w-0 flex-1">
                  <p className={`font-strong ${cancelled ? "text-muted line-through" : ""}`}>{s.title}</p>
                  <p className="text-caption text-muted">
                    {s.training_categories?.name && `${s.training_categories.name} · `}
                    {p.time} · {s.location}
                  </p>
                  {!cancelled && (
                    <RosterButton variant="link" count={roster.count} going={roster.going} groups={roster.groups} title={`${p.m}월 ${p.d}일`} />
                  )}
                </div>
                {cancelled ? (
                  <Tag tone="warn">취소됨</Tag>
                ) : (
                  hasNotStarted(s.starts_at) && <GoingToggle variant="mini" sessionId={s.id} going={roster.going} />
                )}
              </li>
            );
          }}
        </MonthList>
      )}

      {past.length > 0 && <SectionLabel>지난 훈련</SectionLabel>}
      {past.length > 0 && (
        <MonthList items={past} startsAt={(s) => s.starts_at}>
          {(s) => {
            const wasThere = attendedSet.has(s.id);
            const p = kstParts(s.starts_at);
            return (
              <li key={s.id} className={ROW}>
                <DayCell month={p.m} day={p.d} weekday={p.weekday} dim />
                <div className="min-w-0 flex-1">
                  <p className={`font-strong ${s.cancelled_at ? "text-muted line-through" : "text-sub"}`}>{s.title}</p>
                  <p className="text-caption text-muted">
                    {s.training_categories?.name && `${s.training_categories.name} · `}
                    {s.location}
                  </p>
                  {wasThere && (detailOf.get(s.id) || myValueOf.get(s.id)) && (
                    <div className="mt-1.5 text-caption text-sub">
                      {detailOf.get(s.id) && <p>{detailOf.get(s.id)}</p>}
                      {myValueOf.get(s.id) && (
                        <p className="font-strong">
                          내 그룹({member.groupName}) · {myValueOf.get(s.id)}
                        </p>
                      )}
                    </div>
                  )}
                </div>
                {s.cancelled_at ? (
                  <Tag tone="neutral">취소됨</Tag>
                ) : wasThere && member.isActive ? (
                  <RecordLink sessionId={s.id} recorded={recordedSet.has(s.id)} />
                ) : (
                  <Tag tone={wasThere ? "brand" : "neutral"}>{wasThere ? "출석" : "미출석"}</Tag>
                )}
              </li>
            );
          }}
        </MonthList>
      )}
    </>
  );
}

type NextSessionData = {
  id: string;
  starts_at: string;
  location: string;
  title: string;
  training_categories: { name: string } | null;
};

function TodayDone({ session: s, recorded }: { session: NextSessionData; recorded: boolean }) {
  const p = kstParts(s.starts_at);
  return (
    <article className="rounded-card border border-brand bg-brand-soft p-4">
      <p className="text-caption text-brand">오늘 훈련 · 출석 ✓</p>
      <p className="mt-0.5 text-title font-strong">{s.title}</p>
      <p className="text-caption text-muted">
        {p.time} · {s.location}
      </p>
      <Link
        href={`/sessions/${s.id}/record`}
        className={`mt-3 flex h-12 w-full items-center justify-center rounded-card font-strong ${recorded ? "border border-brand bg-card text-brand" : "bg-brand text-white"}`}
      >
        {recorded ? "올린 기록 보기" : "기록 올리기"}
      </Link>
    </article>
  );
}

function RecordLink({ sessionId, recorded }: { sessionId: string; recorded: boolean }) {
  return (
    <Link
      href={`/sessions/${sessionId}/record`}
      className={`shrink-0 py-2.5 pl-2 text-caption ${recorded ? "text-muted" : "font-strong text-brand"}`}
    >
      {recorded ? "기록 있음 ›" : "기록 올리기"}
    </Link>
  );
}

function NextSession({
  session: s,
  roster,
  checkedIn,
  details,
  groupName,
  myValue,
}: {
  session: NextSessionData;
  roster: { count: number; going: boolean; groups: RosterGroup[] };
  checkedIn: boolean;
  details?: string;
  groupName: string | null;
  myValue?: string;
}) {
  const p = kstParts(s.starts_at);
  const canCheckin = inCheckinWindow(s.starts_at);
  const days = daysUntil(s.starts_at);
  const opens = kstParts(new Date(new Date(s.starts_at).getTime() - HOUR).toISOString());

  const label = checkedIn
    ? "체크인 완료 ✓"
    : canCheckin
      ? "지금 체크인할 수 있어요"
      : days <= 0
        ? "오늘"
        : days === 1
          ? "내일"
          : `${days}일 뒤`;

  return (
    <article className="rounded-card border border-brand bg-brand-soft p-4">
      <p className="text-caption text-brand">{label}</p>
      <p className="text-display font-num leading-tight text-brand">
        {p.m}월 {p.d}일 {p.weekdayLong}
      </p>
      <p className="mt-0.5 text-title font-strong">
        {p.time} · {s.location}
      </p>
      <p className="mt-1.5">
        {s.training_categories?.name && (
          <span className="mr-2 rounded-full bg-card px-2.5 py-0.5 text-caption text-brand">{s.training_categories.name}</span>
        )}
        {s.title}
      </p>

      {checkedIn && (details || myValue) && (
        <div className="mt-3 rounded-card bg-card px-3 py-2.5">
          {details && <p>{details}</p>}
          {myValue && (
            <p className="font-strong text-brand">
              내 그룹({groupName}) · {myValue}
            </p>
          )}
        </div>
      )}

      <RosterButton variant="row" count={roster.count} groups={roster.groups} title={`${p.m}월 ${p.d}일`} />

      {!checkedIn &&
        (canCheckin ? (
          <CheckinGuide />
        ) : (
          <>
            <GoingToggle variant="full" sessionId={s.id} going={roster.going} />
            <p className="mt-2 text-caption text-muted">
              QR 체크인은 {opens.m}월 {opens.d}일 {opens.time}부터 할 수 있어요
            </p>
          </>
        ))}
    </article>
  );
}

// ───────── 준회원: 예정은 날짜·시간만, 지난 훈련은 장소까지 ─────────

async function AssociateSessions({ member }: { member: NonNullable<MemberContext> }) {
  const { data: slots } = await member.supabase
    .from("session_slots")
    .select("id, starts_at, cancelled, location")
    .gte("starts_at", sinceIso())
    .order("starts_at");
  const all = (slots ?? []).filter((s) => s.id && s.starts_at);
  const upcoming = all.filter((s) => isUpcoming(s.starts_at!));
  const past = all.filter((s) => !isUpcoming(s.starts_at!)).reverse();

  return (
    <>
      <div className="flex items-center justify-between gap-3 rounded-card border border-warn-line bg-warn-bg px-3.5 py-2.5">
        <p className="text-caption text-warn-ink">정회원만 참석할 수 있어요</p>
        <Link href="/me" className="shrink-0 py-1 text-caption font-strong text-warn-ink">
          회비 승인 요청 ›
        </Link>
      </div>

      {upcoming.length === 0 && <EmptyCard>예정된 훈련이 없어요.</EmptyCard>}
      {upcoming.length > 0 && <SectionLabel>예정</SectionLabel>}
      {upcoming.length > 0 && (
        <MonthList items={upcoming} startsAt={(s) => s.starts_at}>
          {(s) => {
            const p = kstParts(s.starts_at!);
            return (
              <li key={s.id} className={ROW}>
                <DayCell month={p.m} day={p.d} weekday={p.weekday} dim={!!s.cancelled} />
                <p className={`flex-1 font-strong ${s.cancelled ? "text-muted line-through" : ""}`}>{p.time}</p>
                {s.cancelled && <Tag tone="warn">취소됨</Tag>}
              </li>
            );
          }}
        </MonthList>
      )}

      {past.length > 0 && <SectionLabel>지난 훈련</SectionLabel>}
      {past.length > 0 && (
        <MonthList items={past} startsAt={(s) => s.starts_at}>
          {(s) => {
            const p = kstParts(s.starts_at!);
            return (
              <li key={s.id} className={ROW}>
                <DayCell month={p.m} day={p.d} weekday={p.weekday} dim />
                <div className="flex-1">
                  <p className="text-sub">{p.time}</p>
                  {s.location && <p className="text-caption text-muted">{s.location}</p>}
                </div>
              </li>
            );
          }}
        </MonthList>
      )}
    </>
  );
}

// ───────── 작은 조각 ─────────

const LIST = "rounded-card border border-line bg-card px-4";
const ROW = "flex items-center gap-3 border-b border-line-soft py-3 last:border-0";

function DayCell({ month, day, weekday, dim }: { month: number; day: number; weekday: string; dim?: boolean }) {
  return (
    <div className={`h-fit w-11 shrink-0 rounded-card py-1.5 text-center leading-tight ${dim ? "bg-neutral" : "bg-brand-soft"}`} aria-label={`${month}월 ${day}일 ${weekday}요일`}>
      <p className={`text-title font-strong ${dim ? "text-muted" : "text-brand"}`}>{day}</p>
      <p className={`text-caption ${dim ? "text-muted" : "text-brand"}`}>{weekday}</p>
    </div>
  );
}

/** 목록 안에서 월이 바뀌는 지점마다 `12월` 머리글을 넣는다 */
function MonthList<T extends { id: string }>({ items, startsAt, children }: { items: T[]; startsAt: (item: T) => string | null; children: (item: T) => React.ReactNode }) {
  const monthOf = (item: T) => {
    const iso = startsAt(item);
    return iso ? kstParts(iso).m : null;
  };
  return (
    <ul className={LIST}>
      {items.map((item, i) => {
        const month = monthOf(item);
        const showMonth = month !== null && (i === 0 || month !== monthOf(items[i - 1]));
        return (
          <Fragment key={item.id}>
            {showMonth && <li className="border-b border-line-soft pb-1.5 pt-3 text-caption font-strong text-muted">{month}월</li>}
            {children(item)}
          </Fragment>
        );
      })}
    </ul>
  );
}

function Tag({ tone, children }: { tone: "brand" | "neutral" | "warn"; children: React.ReactNode }) {
  const style = { brand: "bg-brand-soft text-brand", neutral: "bg-neutral text-muted", warn: "bg-warn-bg text-warn-ink" }[tone];
  return <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-caption ${style}`}>{children}</span>;
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <h2 className="-mb-1 mt-2 text-caption text-muted">{children}</h2>;
}

function EmptyCard({ children }: { children: React.ReactNode }) {
  return <p className="rounded-card border border-dashed border-line p-6 text-center text-muted">{children}</p>;
}
