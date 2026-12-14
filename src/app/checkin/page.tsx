// 훈련장 QR이 여는 주소: /checkin?s=<훈련 id>&t=<체크인 코드>
// 휴대폰 기본 카메라로 QR을 비추고 링크를 누르면 여기로 와서 바로 출석 처리한다
import Link from "next/link";
import { redirect } from "next/navigation";
import { getMember } from "@/lib/member";
import { formatSessionTime } from "@/lib/format";
import { Logo } from "@/components/ui";
import { makeAttendanceRepository } from "@/features/attendance/data/supabaseAttendanceRepository";
import { checkIn } from "@/features/attendance/domain/usecases/checkIn";

export default async function CheckinPage({ searchParams }: PageProps<"/checkin">) {
  const params = await searchParams;
  const sessionId = typeof params.s === "string" ? params.s : "";
  const token = typeof params.t === "string" ? params.t : "";

  const member = await getMember();
  if (!member) {
    const back = `/checkin?s=${encodeURIComponent(sessionId)}&t=${encodeURIComponent(token)}`;
    redirect(`/login?next=${encodeURIComponent(back)}`);
  }

  if (member.isStaff) {
    return <Result ok={false} title="운영진 계정은 체크인하지 않아요" message="훈련에 참여하려면 개인 회원 계정으로 로그인해 주세요." home="/admin/sessions" />;
  }

  if (!sessionId || !token) {
    return <Result ok={false} title="QR 코드를 다시 확인해 주세요" message="체크인 주소가 올바르지 않아요." />;
  }

  const result = await checkIn(makeAttendanceRepository(member.supabase), { sessionId, token, groupId: member.groupId });
  if (!result.ok) return <Result ok={false} title="체크인하지 못했어요" message={result.message} />;
  const { session } = result;

  return (
    <Result ok title="체크인 완료!" message="출석으로 기록됐어요.">
      {session && (
        <div className="mt-6 w-full rounded-card border border-line bg-card p-4 text-left">
          <p className="text-caption text-muted">
            {formatSessionTime(session.startsAt)} · {session.location}
          </p>
          <p className="mt-1 text-title font-strong">
            {session.categoryName && (
              <span className="mr-2 rounded-full bg-brand-soft px-2.5 py-0.5 align-middle text-caption text-brand">
                {session.categoryName}
              </span>
            )}
            {session.title}
          </p>
          {session.details && <p className="mt-3">{session.details}</p>}
          {session.myValue && (
            <p className="mt-2 font-strong text-brand">
              내 그룹({member.groupName}) · {session.myValue}
            </p>
          )}
        </div>
      )}
    </Result>
  );
}

function Result({ ok, title, message, children, home = "/sessions" }: { ok: boolean; title: string; message: string; children?: React.ReactNode; home?: string }) {
  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col items-center justify-center px-6 py-12 text-center">
      <Logo size={72} />
      <div className={`mt-8 flex h-16 w-16 items-center justify-center rounded-full ${ok ? "bg-brand text-white" : "bg-warn-bg text-warn-ink"}`}>
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {ok ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M12 7v6M12 17h.01" />}
        </svg>
      </div>
      <h1 className="mt-4 text-display font-strong">{title}</h1>
      <p className="mt-1 text-body text-muted">{message}</p>
      {children}
      <Link href={home} className="mt-8 flex h-12 w-full items-center justify-center rounded-card bg-brand text-body font-strong text-white">
        훈련 화면으로
      </Link>
    </main>
  );
}
