import { requireMember } from "@/lib/member";
import { logout } from "@/app/login/actions";
import { MemberHeader } from "../MemberHeader";

// 다음 단위에서 구현: 회비 승인 요청, 최고 기록 수정. 지금은 로그아웃만
export default async function MePage() {
  const member = await requireMember();
  return (
    <>
      <MemberHeader title="내 정보" member={member} />
      <main className="flex flex-col gap-4 px-6">
        <p className="rounded-[18px] border-[1.5px] border-dashed border-line p-6 text-center text-[16px] text-muted">
          회비 승인 요청과 기록 수정은 준비 중이에요.
        </p>
        <form action={logout}>
          <button type="submit" className="h-14 w-full rounded-2xl border-[1.5px] border-line bg-card text-[17px] font-bold text-sub">
            로그아웃
          </button>
        </form>
      </main>
    </>
  );
}
