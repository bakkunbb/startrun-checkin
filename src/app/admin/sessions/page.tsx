import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatSessionTime } from "@/lib/format";

export default async function AdminSessionsPage() {
  const supabase = await createClient();

  const { data: sessions } = await supabase
    .from("training_sessions")
    .select("id, starts_at, location, title, rsvps(status, profiles(name))")
    .order("starts_at", { ascending: true });

  return (
    <div className="mx-auto w-full max-w-2xl flex-1 p-6">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold">훈련 일정</h1>
        <Link
          href="/admin/sessions/new"
          className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700"
        >
          새 일정 등록
        </Link>
      </header>

      <ul className="space-y-3">
        {sessions?.map((session) => {
          const going = session.rsvps
            .filter((r) => r.status === "going")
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

              <p className="mt-3 text-sm font-medium text-emerald-700">
                참석 ({going.length})
              </p>
              <p className="text-sm text-zinc-600">
                {going.length > 0 ? going.join(", ") : "-"}
              </p>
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
