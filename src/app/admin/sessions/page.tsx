import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatSessionTime } from "@/lib/format";
import { createSession } from "./actions";

export default async function AdminSessionsPage() {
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

  const { data: sessions } = await supabase
    .from("training_sessions")
    .select("id, starts_at, location, title, rsvps(status, profiles(name))")
    .order("starts_at", { ascending: true });

  return (
    <div className="mx-auto w-full max-w-2xl flex-1 p-6">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold">운영진 - 훈련 일정</h1>
        <Link
          href="/sessions"
          className="text-sm text-zinc-500 underline hover:text-zinc-700"
        >
          멤버 화면으로
        </Link>
      </header>

      <form
        action={createSession}
        className="mb-6 space-y-2 rounded-lg border border-zinc-200 bg-white p-4"
      >
        <p className="mb-1 text-sm font-medium">새 훈련 일정 등록</p>
        <input
          name="title"
          type="text"
          required
          placeholder="타이틀 (예: 400m 인터벌)"
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
        />
        <input
          name="location"
          type="text"
          required
          placeholder="장소"
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
        />
        <input
          name="starts_at"
          type="datetime-local"
          required
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="w-full rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-700"
        >
          등록
        </button>
      </form>

      <ul className="space-y-3">
        {sessions?.map((session) => {
          const going = session.rsvps
            .filter((r) => r.status === "going")
            .map((r) => r.profiles?.name)
            .filter(Boolean);
          const notGoing = session.rsvps
            .filter((r) => r.status === "not_going")
            .map((r) => r.profiles?.name)
            .filter(Boolean);

          return (
            <li
              key={session.id}
              className="rounded-lg border border-zinc-200 bg-white p-4"
            >
              <p className="text-sm text-zinc-500">
                {formatSessionTime(session.starts_at)} · {session.location}
              </p>
              <p className="mt-0.5 font-medium">{session.title ?? "훈련"}</p>

              <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-medium text-emerald-700">
                    참석 ({going.length})
                  </p>
                  <p className="text-zinc-600">
                    {going.length > 0 ? going.join(", ") : "-"}
                  </p>
                </div>
                <div>
                  <p className="font-medium text-zinc-500">
                    불참 ({notGoing.length})
                  </p>
                  <p className="text-zinc-600">
                    {notGoing.length > 0 ? notGoing.join(", ") : "-"}
                  </p>
                </div>
              </div>
            </li>
          );
        })}
        {sessions?.length === 0 && (
          <li className="rounded-lg border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-500">
            등록된 훈련이 없어요
          </li>
        )}
      </ul>
    </div>
  );
}
