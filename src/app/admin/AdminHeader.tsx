import Link from "next/link";
import { logout } from "@/app/login/actions";
import { Logo } from "@/components/ui";

/** 운영진 화면 제목줄. 모바일에서는 로고와 로그아웃도 함께 (데스크톱은 사이드바에) */
export function AdminHeader({ title, back, action }: { title: string; back?: string; action?: React.ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-3 px-6 pb-4 pt-6 lg:px-10 lg:pt-10 print:hidden">
      <div className="flex min-w-0 items-center gap-3">
        {back ? (
          <Link href={back} aria-label="뒤로" className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sub hover:bg-card">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          </Link>
        ) : (
          <span className="lg:hidden"><Logo size={36} /></span>
        )}
        <h1 className="truncate text-[22px] font-black lg:text-[28px]">{title}</h1>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {action}
        {!back && (
          <form action={logout} className="lg:hidden">
            <button type="submit" className="h-11 rounded-xl px-3 text-[14px] font-bold text-muted">
              로그아웃
            </button>
          </form>
        )}
      </div>
    </header>
  );
}

/** 아직 만들지 않은 운영진 화면 */
export function ComingSoon() {
  return (
    <p className="mx-6 rounded-[18px] border-[1.5px] border-dashed border-line p-6 text-center text-[16px] text-muted lg:mx-10">
      다음 단계에서 만들어요.
    </p>
  );
}
