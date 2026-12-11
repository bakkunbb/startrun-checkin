import Link from "next/link";
import { Logo } from "@/components/ui";
import type { MemberContext } from "@/lib/member";

export function MemberHeader({ title, member }: { title: string; member: NonNullable<MemberContext> }) {
  return (
    <header className="flex items-center justify-between gap-3 px-6 pb-4 pt-6">
      <div className="flex items-center gap-3">
        <Logo size={36} />
        <div>
          <h1 className="text-[22px] font-black leading-tight">{title}</h1>
          <p className="text-[14px] text-muted">
            {member.name} · {member.gradeLabel}
            {member.groupName && ` · ${member.groupName}그룹`}
          </p>
        </div>
      </div>
      {member.isStaff && (
        <Link href="/admin/sessions" className="shrink-0 rounded-xl bg-brand-soft px-3 py-2 text-[14px] font-bold text-brand">
          운영진 화면
        </Link>
      )}
    </header>
  );
}
