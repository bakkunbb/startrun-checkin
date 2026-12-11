// 훈련장 QR이 여는 주소: /checkin?s=<훈련 id>&t=<체크인 코드>
// 휴대폰 기본 카메라로 QR을 비추고 링크를 누르면 여기로 와서 바로 출석 처리한다
import Link from "next/link";
import { redirect } from "next/navigation";
import { getMember } from "@/lib/member";
import { formatSessionTime } from "@/lib/format";
import { Logo } from "@/components/ui";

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

  const { supabase } = member;
  const { error } = await supabase.rpc("check_in", { p_session_id: sessionId, p_token: token });
  if (error) {
    // DB 함수가 보내는 한국어 사유(정회원만 / 시간이 아님 / 취소됨 / 코드 틀림)를 그대로 보여준다
    const known = /[가-힣]/.test(error.message);
    return (
      <Result
        ok={false}
        title="체크인하지 못했어요"
        message={known ? error.message : "잠시 뒤에 다시 시도해 주세요."}
      />
    );
  }

  const [{ data: session }, { data: detail }, { data: values }] = await Promise.all([
    supabase.from("training_sessions").select("starts_at, location, title, training_categories(name)").eq("id", sessionId).single(),
    supabase.from("session_details").select("details").eq("session_id", sessionId).maybeSingle(),
    supabase.from("session_group_values").select("group_id, value").eq("session_id", sessionId),
  ]);
  const myValue = values?.find((v) => v.group_id === member.groupId)?.value;

  return (
    <Result ok title="체크인 완료!" message="출석으로 기록됐어요.">
      {session && (
        <div className="mt-6 w-full rounded-[18px] border-[1.5px] border-line bg-card p-5 text-left">
          <p className="text-[15px] text-muted">
            {formatSessionTime(session.starts_at)} · {session.location}
          </p>
          <p className="mt-1 text-[19px] font-black">
            {session.training_categories?.name && (
              <span className="mr-2 rounded-full bg-brand-soft px-2.5 py-0.5 align-middle text-[13px] font-bold text-brand">
                {session.training_categories.name}
              </span>
            )}
            {session.title}
          </p>
          {detail?.details && <p className="mt-3 text-[17px]">{detail.details}</p>}
          {myValue && (
            <p className="mt-2 text-[17px] font-bold text-brand">
              내 그룹({member.groupName}) · {myValue}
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
      <h1 className="mt-4 text-[24px] font-black">{title}</h1>
      <p className="mt-1 text-[17px] text-muted">{message}</p>
      {children}
      <Link href={home} className="mt-8 flex h-14 w-full items-center justify-center rounded-2xl bg-brand text-[17px] font-bold text-white">
        훈련 화면으로
      </Link>
    </main>
  );
}
