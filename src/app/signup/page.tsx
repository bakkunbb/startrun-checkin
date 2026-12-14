import Link from "next/link";
import { Logo } from "@/components/ui";
import { redirectIfSignedIn } from "@/lib/auth";
import { makeMemberRepository } from "@/features/members/data/supabaseMemberRepository";
import { SignupForm } from "./SignupForm";

export default async function SignupPage() {
  const groups = await makeMemberRepository(await redirectIfSignedIn()).listGroupThresholds();

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-8 px-6 py-10">
      <div className="flex flex-col items-center gap-4 text-center">
        <Logo size={88} />
        <h1 className="text-display font-strong">가입하기</h1>
      </div>

      <SignupForm groups={groups} />

      <p className="text-center text-body text-muted">
        이미 회원이신가요?{" "}
        <Link href="/login" className="font-strong text-brand underline underline-offset-4">
          로그인
        </Link>
      </p>
    </main>
  );
}
