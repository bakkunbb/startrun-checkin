import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logout } from "../login/actions";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userData.user.id)
    .single();

  if (profile?.role !== "staff") {
    redirect("/sessions");
  }

  return (
    <div className="flex flex-1 flex-col">
      <nav className="border-b border-zinc-200 bg-white px-6 py-3">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between">
          <div className="flex items-center gap-4 text-sm font-medium">
            <Link href="/admin/sessions" className="text-zinc-900">
              훈련 일정
            </Link>
          </div>
          <div className="flex items-center gap-4 text-sm text-zinc-500">
            <Link href="/sessions" className="underline hover:text-zinc-700">
              멤버 화면으로
            </Link>
            <form action={logout}>
              <button type="submit" className="underline hover:text-zinc-700">
                로그아웃
              </button>
            </form>
          </div>
        </div>
      </nav>
      {children}
    </div>
  );
}
