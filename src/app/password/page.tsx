import Link from "next/link";
import { redirect } from "next/navigation";
import { logout } from "@/app/login/actions";
import { Notice } from "@/components/ui";
import { requireMember } from "@/lib/member";
import { PasswordForm } from "./PasswordForm";

// 임시 비밀번호인 동안에도 열려야 해서 운영진 레이아웃(requireStaff) 밖에 둔다
export default async function PasswordPage() {
  const member = await requireMember();
  if (!member.isStaff) redirect("/");

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col justify-center gap-6 px-6 py-12">
      <div>
        <h1 className="text-display font-strong">비밀번호 변경</h1>
        <p className="mt-1 text-body text-muted">{member.name}</p>
      </div>

      {member.mustChangePassword && (
        <Notice tone="warn">지금은 임시 비밀번호예요. 새 비밀번호로 바꾸면 운영 화면을 쓸 수 있어요.</Notice>
      )}

      <PasswordForm username={member.email.split("@")[0]} />

      {member.mustChangePassword ? (
        <form action={logout} className="flex justify-center">
          <button type="submit" className="h-11 rounded-card px-3 text-body font-strong text-muted">
            로그아웃
          </button>
        </form>
      ) : (
        <Link href="/admin/settings" className="flex h-11 items-center justify-center text-body font-strong text-brand underline underline-offset-4">
          설정으로 돌아가기
        </Link>
      )}
    </main>
  );
}
