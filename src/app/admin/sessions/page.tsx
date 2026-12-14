import { Fragment } from "react";
import Link from "next/link";
import { requireStaff } from "@/lib/member";
import { kstParts } from "@/lib/format";
import { DayTile, MonthHeader } from "@/components/DayTile";
import { makeSessionRepository } from "@/features/sessions/data/supabaseSessionRepository";
import { ADMIN_PAST_DAYS, getAdminSchedule, type AdminSessionItem } from "@/features/sessions/domain/usecases/getAdminSchedule";
import { AdminHeader } from "../AdminHeader";
import { AdminRoster } from "./AdminRoster";

// 요청 시점의 시각 (렌더 함수 밖에서 읽는다)
const currentTime = () => Date.now();

export default async function AdminSessionsPage() {
  const { supabase } = await requireStaff();
  const { upcoming, past } = await getAdminSchedule(makeSessionRepository(supabase), currentTime());

  const row = (s: AdminSessionItem, isPast: boolean) => {
    const { cancelled, roster: r, details: detail } = s;
    const p = kstParts(s.startsAt);
    const dim = cancelled || isPast;
    const small =
      "flex h-11 items-center justify-center rounded-card border px-4 text-caption font-strong";
    return (
      <li
        className="flex gap-3 border-b border-line-soft py-3 last:border-0"
      >
        <DayTile month={p.m} day={p.d} weekday={p.weekday} dim={dim} />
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
            {s.categoryName && `${s.categoryName} · `}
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

  const list = (items: AdminSessionItem[], isPast: boolean) => (
    <ul className="rounded-card border border-line bg-card px-4">
      {items.map((s, i) => {
        const month = kstParts(s.startsAt).m;
        const showMonth = i === 0 || month !== kstParts(items[i - 1].startsAt).m;
        return (
          <Fragment key={s.id}>
            {showMonth && <MonthHeader month={month} first={i === 0} />}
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
              지난 훈련 (최근 {ADMIN_PAST_DAYS}일)
            </h2>
            {list(past, true)}
          </>
        )}
      </main>
    </>
  );
}
