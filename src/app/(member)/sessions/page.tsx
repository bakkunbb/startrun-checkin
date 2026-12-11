import Link from "next/link";
import { requireMember, type MemberContext } from "@/lib/member";
import { formatSessionTime } from "@/lib/format";
import { MemberHeader } from "../MemberHeader";
import { CheckinGuide, GoingToggle, RosterButton, type RosterGroup } from "./SessionActions";

const HOUR = 3600 * 1000;
// 체크인이 끝나는 시점(시작 1시간 후)까지는 "예정"에 둔다
const isUpcoming = (startsAt: string) => new Date(startsAt).getTime() > Date.now() - HOUR;
// 참석(RSVP)은 시작 전까지만
const hasNotStarted = (startsAt: string) => new Date(startsAt).getTime() > Date.now();
// 지난 훈련은 최근 45일만
const sinceIso = () => new Date(Date.now() - 45 * 24 * HOUR).toISOString();

export default async function SessionsPage() {
  const member = await requireMember();
  return (
    <>
      <MemberHeader title="훈련" member={member} />
      <main className="flex flex-col gap-4 px-6">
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
  const past = all.filter((s) => !isUpcoming(s.starts_at)).reverse();

  const [{ data: rsvps }, { data: groups }, { data: attended }, { data: details }, { data: values }] = await Promise.all([
    supabase.from("rsvps").select("session_id, member_id, profiles(name, group_id)").in("session_id", upcoming.map((s) => s.id)),
    supabase.from("groups").select("id, name").order("sort_order"),
    supabase.from("attendances").select("session_id").eq("member_id", userId).in("session_id", ids),
    supabase.from("session_details").select("session_id, details").in("session_id", ids),
    supabase.from("session_group_values").select("session_id, group_id, value").in("session_id", ids),
  ]);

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

  return (
    <>
      {upcoming.length === 0 && <EmptyCard>예정된 훈련이 없어요.</EmptyCard>}
      {upcoming.map((s) => {
        const cancelled = !!s.cancelled_at;
        const checkedIn = attendedSet.has(s.id);
        const roster = rosterOf(s.id);
        const rsvpOpen = !cancelled && hasNotStarted(s.starts_at);
        return (
          <article key={s.id} className={cancelled ? CARD_CANCELLED : CARD}>
            <p className={`text-[15px] ${cancelled ? "text-faint" : "text-muted"}`}>
              {formatSessionTime(s.starts_at)} · {s.location}
            </p>
            <TitleLine category={s.training_categories?.name} title={s.title} muted={cancelled} strike={cancelled} />
            {cancelled ? (
              <CancelledBadge />
            ) : (
              <div className="mt-4 flex flex-col gap-3">
                <RosterButton count={roster.count} groups={roster.groups} />
                {rsvpOpen && <GoingToggle sessionId={s.id} going={roster.going} />}
                {checkedIn ? (
                  <CheckedInPanel details={detailOf.get(s.id)} groupName={member.groupName} value={myValueOf.get(s.id)} />
                ) : (
                  <CheckinGuide />
                )}
              </div>
            )}
          </article>
        );
      })}

      {past.length > 0 && <SectionLabel>지난 훈련</SectionLabel>}
      {past.map((s) => {
        const wasThere = attendedSet.has(s.id);
        return (
          <article key={s.id} className={CARD_PAST}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[14px] text-faint">
                  {formatSessionTime(s.starts_at)} · {s.location}
                </p>
                <TitleLine category={s.training_categories?.name} title={s.title} muted strike={!!s.cancelled_at} />
              </div>
              {s.cancelled_at ? (
                <Badge tone="neutral">취소됨</Badge>
              ) : (
                <Badge tone={wasThere ? "brand" : "neutral"}>{wasThere ? "출석" : "미출석"}</Badge>
              )}
            </div>
            {wasThere && (detailOf.get(s.id) || myValueOf.get(s.id)) && (
              <div className="mt-3 border-t border-line-soft pt-3 text-[14px] text-muted">
                {detailOf.get(s.id) && <p>{detailOf.get(s.id)}</p>}
                {myValueOf.get(s.id) && (
                  <p className="mt-1 font-bold">
                    내 그룹({member.groupName}) · {myValueOf.get(s.id)}
                  </p>
                )}
              </div>
            )}
          </article>
        );
      })}
    </>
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
      <div className="flex items-center justify-between gap-3 rounded-2xl border-[1.5px] border-warn-line bg-warn-bg px-4 py-3">
        <p className="text-[15px] text-warn-ink">정회원만 참석할 수 있어요</p>
        <Link href="/me" className="shrink-0 rounded-xl bg-card px-3 py-2 text-[14px] font-bold text-warn-ink">
          회비 승인 요청 →
        </Link>
      </div>

      {upcoming.length === 0 && <EmptyCard>예정된 훈련이 없어요.</EmptyCard>}
      {upcoming.map((s) => (
        <article key={s.id} className={s.cancelled ? CARD_CANCELLED : CARD}>
          <p className={`text-[17px] font-bold ${s.cancelled ? "text-faint" : "text-ink"}`}>{formatSessionTime(s.starts_at!)}</p>
          {s.cancelled && <CancelledBadge />}
        </article>
      ))}

      {past.length > 0 && <SectionLabel>지난 훈련</SectionLabel>}
      {past.map((s) => (
        <article key={s.id} className={CARD_PAST}>
          <p className="text-[15px] text-muted">
            {formatSessionTime(s.starts_at!)}
            {s.location && ` · ${s.location}`}
          </p>
        </article>
      ))}
    </>
  );
}

// ───────── 작은 조각 ─────────

const CARD = "rounded-[18px] border-[1.5px] border-line bg-card p-5 shadow-[0_2px_10px_rgba(28,36,32,0.05)]";
const CARD_CANCELLED = "rounded-[18px] border-[1.5px] border-dashed border-line bg-canvas p-5";
const CARD_PAST = "rounded-[18px] border-[1.5px] border-line bg-[#fbfcfa] p-4";

function TitleLine({ category, title, muted, strike }: { category?: string; title: string; muted?: boolean; strike?: boolean }) {
  return (
    <div className="mt-1.5 flex items-center gap-2">
      {category && <Badge tone={muted ? "neutral" : "brand"}>{category}</Badge>}
      <p className={`text-[18px] font-bold ${muted ? "text-muted" : "text-ink"} ${strike ? "line-through" : ""}`}>{title}</p>
    </div>
  );
}

function Badge({ tone, children }: { tone: "brand" | "neutral"; children: React.ReactNode }) {
  const style = tone === "brand" ? "bg-brand-soft text-brand" : "bg-neutral text-faint";
  return <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[13px] font-bold ${style}`}>{children}</span>;
}

function CancelledBadge() {
  return (
    <span className="mt-3 inline-flex rounded-full bg-warn-bg px-3 py-1 text-[14px] font-bold text-warn-ink">
      이 훈련은 취소됐어요
    </span>
  );
}

function CheckedInPanel({ details, groupName, value }: { details?: string; groupName: string | null; value?: string }) {
  return (
    <div className="rounded-2xl bg-brand-soft px-4 py-3">
      <p className="text-[14px] font-bold text-brand">체크인 완료 · 출석으로 기록됐어요 ✓</p>
      {details && <p className="mt-1.5 text-[16px] text-ink">{details}</p>}
      {value && (
        <p className="mt-1 text-[16px] font-bold text-brand">
          내 그룹({groupName}) · {value}
        </p>
      )}
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-4 text-[15px] font-bold text-faint">{children}</h2>;
}

function EmptyCard({ children }: { children: React.ReactNode }) {
  return <p className="rounded-[18px] border-[1.5px] border-dashed border-line p-6 text-center text-[16px] text-muted">{children}</p>;
}
