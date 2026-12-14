import { Fragment } from "react";
import { DayTile, MonthHeader } from "@/components/DayTile";
import Link from "next/link";
import { requireMember, type MemberContext } from "@/lib/member";
import { daysUntil, kstParts } from "@/lib/format";
import { makeSessionRepository } from "@/features/sessions/data/supabaseSessionRepository";
import { getAssociateSchedule } from "@/features/sessions/domain/usecases/getAssociateSchedule";
import { getMemberSchedule, type MemberSessionItem } from "@/features/sessions/domain/usecases/getMemberSchedule";
import { PageTitle } from "../PageTitle";
import { CheckinGuide, GoingToggle, RosterButton } from "./SessionActions";

// 요청 시점의 시각 (렌더 함수 밖에서 읽는다)
const currentTime = () => Date.now();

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
  const { todayDone, next, others, past } = await getMemberSchedule(makeSessionRepository(member.supabase), member, currentTime());

  return (
    <>
      {!next && others.length === 0 && todayDone.length === 0 && <EmptyCard>예정된 훈련이 없어요.</EmptyCard>}

      {todayDone.map((s) => (
        <TodayDone key={s.id} session={s} />
      ))}

      {next && todayDone.length > 0 && <SectionLabel>다음 훈련</SectionLabel>}
      {next && <NextSession session={next} groupName={member.groupName} />}

      {others.length > 0 && <SectionLabel>{next ? "그다음 훈련" : "예정"}</SectionLabel>}
      {others.length > 0 && (
        <MonthList items={others} startsAt={(s) => s.startsAt}>
          {(s) => {
            const { cancelled, roster } = s;
            const p = kstParts(s.startsAt);
            return (
              <li key={s.id} className={ROW}>
                <DayTile month={p.m} day={p.d} weekday={p.weekday} dim={cancelled} />
                <div className="min-w-0 flex-1">
                  <p className={`font-strong ${cancelled ? "text-muted line-through" : ""}`}>{s.title}</p>
                  <p className="text-caption text-muted">
                    {s.categoryName && `${s.categoryName} · `}
                    {p.time} · {s.location}
                  </p>
                  {!cancelled && (
                    <RosterButton variant="link" count={roster.count} going={roster.going} groups={roster.groups} title={`${p.m}월 ${p.d}일`} />
                  )}
                </div>
                {cancelled ? (
                  <Tag tone="warn">취소됨</Tag>
                ) : (
                  s.notStarted && <GoingToggle variant="mini" sessionId={s.id} going={roster.going} />
                )}
              </li>
            );
          }}
        </MonthList>
      )}

      {past.length > 0 && <SectionLabel>지난 훈련</SectionLabel>}
      {past.length > 0 && (
        <MonthList items={past} startsAt={(s) => s.startsAt}>
          {(s) => {
            const wasThere = s.attended;
            const p = kstParts(s.startsAt);
            return (
              <li key={s.id} className={ROW}>
                <DayTile month={p.m} day={p.d} weekday={p.weekday} dim />
                <div className="min-w-0 flex-1">
                  <p className={`font-strong ${s.cancelled ? "text-muted line-through" : "text-sub"}`}>{s.title}</p>
                  <p className="text-caption text-muted">
                    {s.categoryName && `${s.categoryName} · `}
                    {s.location}
                  </p>
                  {wasThere && (s.details || s.myValue) && (
                    <div className="mt-1.5 text-caption text-sub">
                      {s.details && <p>{s.details}</p>}
                      {s.myValue && (
                        <p className="font-strong">
                          내 그룹({member.groupName}) · {s.myValue}
                        </p>
                      )}
                    </div>
                  )}
                </div>
                {s.cancelled ? (
                  <Tag tone="neutral">취소됨</Tag>
                ) : wasThere && member.isActive ? (
                  <RecordLink sessionId={s.id} recorded={s.recorded} />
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

function TodayDone({ session: s }: { session: MemberSessionItem }) {
  const { recorded } = s;
  const p = kstParts(s.startsAt);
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

function NextSession({ session: s, groupName }: { session: MemberSessionItem; groupName: string | null }) {
  const { roster, attended: checkedIn, details, myValue, checkinOpened: canCheckin } = s;
  const p = kstParts(s.startsAt);
  const days = daysUntil(s.startsAt);
  const opens = kstParts(s.checkinOpensAt);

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
        {s.categoryName && (
          <span className="mr-2 rounded-full bg-card px-2.5 py-0.5 text-caption text-brand">{s.categoryName}</span>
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
  const { upcoming, past } = await getAssociateSchedule(makeSessionRepository(member.supabase), currentTime());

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
        <MonthList items={upcoming} startsAt={(s) => s.startsAt}>
          {(s) => {
            const p = kstParts(s.startsAt);
            return (
              <li key={s.id} className={ROW}>
                <DayTile month={p.m} day={p.d} weekday={p.weekday} dim={s.cancelled} />
                <p className={`flex-1 font-strong ${s.cancelled ? "text-muted line-through" : ""}`}>{p.time}</p>
                {s.cancelled && <Tag tone="warn">취소됨</Tag>}
              </li>
            );
          }}
        </MonthList>
      )}

      {past.length > 0 && <SectionLabel>지난 훈련</SectionLabel>}
      {past.length > 0 && (
        <MonthList items={past} startsAt={(s) => s.startsAt}>
          {(s) => {
            const p = kstParts(s.startsAt);
            return (
              <li key={s.id} className={ROW}>
                <DayTile month={p.m} day={p.d} weekday={p.weekday} dim />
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
            {showMonth && <MonthHeader month={month} first={i === 0} />}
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
