import { requireMember } from "@/lib/member";
import { logout } from "@/app/login/actions";
import { canRequestQuarter, currentQuarter, nextQuarter, quarterLabel, requestOpensLabel } from "@/lib/quarter";
import { secondsToParts } from "@/lib/time";
import { makeMemberRepository } from "@/features/members/data/supabaseMemberRepository";
import { PageTitle } from "../PageTitle";
import { DuesRow, RecordsForm } from "./MeForms";

export default async function MePage() {
  const member = await requireMember();
  const { supabase, userId } = member;

  const cur = currentQuarter();
  const next = nextQuarter(cur);
  const [bests, { data: dues }] = await Promise.all([
    makeMemberRepository(supabase).findPersonalBests(userId),
    supabase.from("dues_payments").select("quarter, status, note").eq("member_id", userId).in("quarter", [cur, next]),
  ]);
  const duesOf = (q: string) => dues?.find((d) => d.quarter === q);
  const nextOpen = canRequestQuarter(next);
  const quarters = nextOpen || duesOf(next) ? [cur, next] : [cur];

  return (
    <>
      <PageTitle>내 정보</PageTitle>
      <main className="flex flex-col gap-4 px-5 pt-6">
        <Card title="프로필">
          <dl className="grid grid-cols-[72px_1fr] gap-y-2.5">
            <dt className="text-muted">이름</dt>
            <dd className="font-strong">{member.name}</dd>
            <dt className="text-muted">이메일</dt>
            <dd className="break-all">{member.email}</dd>
            <dt className="text-muted">그룹</dt>
            <dd className="font-strong">{member.groupName ?? "미정"}</dd>
            <dt className="text-muted">등급</dt>
            <dd className="font-strong">{member.gradeLabel}</dd>
          </dl>
        </Card>

        <Card title="회비">
          <p className="mb-3 text-caption text-muted">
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
            <p className="mt-3 text-caption text-muted">
              {quarterLabel(next)} 모집은 {requestOpensLabel(next)}부터예요.
            </p>
          )}
        </Card>

        <Card title="최고 기록">
          <RecordsForm
            initial={{
              k10: secondsToParts(bests?.k10),
              half: secondsToParts(bests?.half),
              full: secondsToParts(bests?.full),
            }}
          />
        </Card>

        <form action={logout}>
          <button type="submit" className="h-12 w-full rounded-card border border-line bg-card text-body font-strong text-sub">
            로그아웃
          </button>
        </form>
      </main>
    </>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-caption text-muted">{title}</h2>
      <div className="rounded-card border border-line bg-card p-4">
      {children}
      </div>
    </section>
  );
}
