import { requireStaff } from "@/lib/member";
import { logout } from "@/app/login/actions";
import { Logo } from "@/components/ui";
import { BottomNav, SidebarNav } from "./AdminNav";

// 운영진 화면: 모바일은 하단 탭, 큰 화면(lg 이상)은 왼쪽 사이드바
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const staff = await requireStaff();

  return (
    <div className="flex flex-1">
      <a href="#admin-main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-card focus:bg-card focus:px-4 focus:py-3 focus:text-body focus:font-strong focus:text-brand">
        본문으로 건너뛰기
      </a>
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-card p-5 lg:flex print:hidden">
        <div className="mb-8 flex items-center gap-3 px-2">
          <Logo size={40} />
          <div>
            <p className="text-title font-strong leading-tight"><span translate="no">StartRun</span> 운영</p>
            <p className="text-caption text-muted">{staff.name}</p>
          </div>
        </div>
        <SidebarNav />
        <div className="mt-auto flex flex-col gap-1 border-t border-line-soft pt-4">
          <form action={logout}>
            <button type="submit" className="flex h-11 w-full items-center rounded-card px-3 text-body font-strong text-muted hover:bg-canvas">
              로그아웃
            </button>
          </form>
        </div>
      </aside>

      <div id="admin-main" tabIndex={-1} className="flex min-w-0 flex-1 flex-col pb-28 outline-none lg:pb-10 print:pb-0">{children}</div>
      <BottomNav />
    </div>
  );
}
