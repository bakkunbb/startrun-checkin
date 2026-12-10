import Link from "next/link";
import { login } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-semibold">StartRun</h1>
          <p className="mt-1 text-sm text-zinc-500">로그인</p>
        </div>

        {params.message && (
          <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            {params.message}
          </p>
        )}
        {params.error && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {params.error}
          </p>
        )}

        <form action={login} className="space-y-3">
          <input
            name="email"
            type="email"
            required
            placeholder="이메일"
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
          />
          <input
            name="password"
            type="password"
            required
            placeholder="비밀번호"
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="w-full rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-700"
          >
            로그인
          </button>
        </form>

        <p className="text-center text-sm text-zinc-500">
          아직 계정이 없으신가요?{" "}
          <Link href="/signup" className="font-medium text-zinc-900 underline">
            가입하기
          </Link>
        </p>
      </div>
    </div>
  );
}
