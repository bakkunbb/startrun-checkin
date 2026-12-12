"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS = {
  sessions: <path d="M8 3v3M16 3v3M4 9h16M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z" />,
  members: <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21a7 7 0 0 1 14 0M17 4a3.5 3.5 0 0 1 0 7M22 21a6 6 0 0 0-4-5.6" />,
  dues: <path d="M3 7h18v12H3zM3 11h18M7 15h3" />,
  settings: <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4" />,
};

const ITEMS: { href: string; label: string; short?: string; icon: React.ReactNode; mobile: boolean }[] = [
  { href: "/admin/sessions", label: "훈련 일정", icon: ICONS.sessions, mobile: true },
  { href: "/admin/members", label: "멤버 관리", icon: ICONS.members, mobile: true },
  { href: "/admin/dues", label: "회비 승인", icon: ICONS.dues, mobile: true },
  { href: "/admin/settings", label: "그룹 · 분류 설정", short: "설정", icon: ICONS.settings, mobile: true },
];

const Icon = ({ d }: { d: React.ReactNode }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);

/** 데스크톱 사이드바 메뉴 (4개) */
export function SidebarNav() {
  const pathname = usePathname();
  return (
    <ul className="flex flex-col gap-1">
      {ITEMS.map((it) => {
        const active = pathname.startsWith(it.href);
        return (
          <li key={it.href}>
            <Link
              href={it.href}
              aria-current={active ? "page" : undefined}
              className={`flex h-12 items-center gap-3 rounded-card px-3 text-body font-strong ${
                active ? "bg-brand-soft text-brand" : "text-sub hover:bg-canvas"
              }`}
            >
              <Icon d={it.icon} />
              {it.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** 모바일 하단 탭 (4개). 라벨이 긴 항목은 짧은 이름(short)을 쓴다 */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="운영진 메뉴" className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
      <ul className="mx-auto flex max-w-[480px]">
        {ITEMS.filter((it) => it.mobile).map((it) => {
          const active = pathname.startsWith(it.href);
          return (
            <li key={it.href} className="flex-1">
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-14 flex-col items-center justify-center gap-0.5 text-[0.75rem] ${active ? "font-strong text-brand" : "text-muted"}`}
              >
                <Icon d={it.icon} />
                {it.short ?? it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
