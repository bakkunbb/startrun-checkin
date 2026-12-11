import { requireMember } from "@/lib/member";
import { logout } from "@/app/login/actions";
import { canRequestQuarter, currentQuarter, nextQuarter, quarterLabel, requestOpensLabel } from "@/lib/quarter";
import { secondsToParts } from "@/lib/time";
import { MemberHeader } from "../MemberHeader";
import { DuesRow, RecordsForm } from "./MeForms";

export default async function MePage() {
  const member = await requireMember();
  const { supabase, userId } = member;

  const cur = currentQuarter();
  const next = nextQuarter(cur);
  const [{ data: profile }, { data: dues }] = await Promise.all([
    supabase.from("profiles").select("pb_10k_s, pb_half_s, pb_full_s").eq("id", userId).single(),
    supabase.from("dues_payments").select("quarter, status, note").eq("member_id", userId).in("quarter", [cur, next]),
  ]);
  const duesOf = (q: string) => dues?.find((d) => d.quarter === q);
  const nextOpen = canRequestQuarter(next);
  const quarters = nextOpen || duesOf(next) ? [cur, next] : [cur];

  return (
    <>
      <MemberHeader title="내 정보" member={member} />
      <main className="flex flex-col gap-4 px-6">
        <Card title="프로필">
          <dl className="grid grid-cols-[88px_1fr] gap-y-3 text-[16px]">
            <dt className="text-muted">이름</dt>
            <dd className="font-bold">{member.name}</dd>
            <dt className="text-muted">이메일</dt>
            <dd className="break-all">{member.email}</dd>
            <dt className="text-muted">그룹</dt>
            <dd className="font-bold">{member.groupName ?? "미정"}</dd>
            <dt className="text-muted">등급</dt>
            <dd className="font-bold">{member.gradeLabel}</dd>
          </dl>
        </Card>

        <Card title="회비">
          <p className="mb-4 text-[14px] text-muted">
            회비를 입금한 뒤 승인 요청을 눌러주세요. 운영진이 확인하면 정회원이 돼요.
          </p>
          {quarters.map((q) => (
            <DuesRow
              key={q}
              quarter={q}
              label={quarterLabel(q)}
              status={(duesOf(q)?.status as "approved" | "pending" | "rejected" | undefined) ?? null}
              note={duesOf(q)?.note ?? null}
              canRequest={canRequestQuarter(q)}
            />
          ))}
          {!nextOpen && (
            <p className="mt-3 text-[14px] text-faint">
              {quarterLabel(next)} 모집은 {requestOpensLabel(next)}부터예요.
            </p>
          )}
        </Card>

        <Card title="최고 기록">
          <RecordsForm
            initial={{
              k10: secondsToParts(profile?.pb_10k_s),
              half: secondsToParts(profile?.pb_half_s),
              full: secondsToParts(profile?.pb_full_s),
            }}
          />
        </Card>

        <form action={logout}>
          <button type="submit" className="h-14 w-full rounded-2xl border-[1.5px] border-line bg-card text-[17px] font-bold text-sub">
            로그아웃
          </button>
        </form>
      </main>
    </>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[18px] border-[1.5px] border-line bg-card p-5">
      <h2 className="mb-4 text-[18px] font-black">{title}</h2>
      {children}
    </section>
  );
}
