import Link from "next/link";
import { Logo, Notice } from "@/components/ui";
import { LoginForm } from "./LoginForm";
import { redirectIfSignedIn } from "@/lib/auth";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  await redirectIfSignedIn();
  const params = await searchParams;
  const message = typeof params.message === "string" ? params.message : undefined;
  const error = typeof params.error === "string" ? params.error : undefined;
  const next = typeof params.next === "string" ? params.next : undefined;

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col justify-center gap-8 px-6 py-12">
      <div className="flex justify-center">
        <Logo size={128} />
      </div>

      {message && <Notice tone="success">{message}</Notice>}
      {error && <Notice tone="error">{error}</Notice>}

      <LoginForm next={next} />

      <p className="text-center text-[15px] text-muted">
        아직 회원이 아니신가요?{" "}
        <Link href="/signup" className="font-bold text-brand underline underline-offset-4">
          가입하기
        </Link>
      </p>
    </main>
  );
}
