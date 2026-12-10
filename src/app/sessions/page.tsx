import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatSessionTime } from "@/lib/format";
import { logout } from "../login/actions";
import { RsvpButton } from "./RsvpButton";

const GRADE_LABEL: Record<string, string> = {
  associate: "준회원",
  active: "정회원",
};

export default async function SessionsPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    redirect("/login");
  }
  const user = userData.user;

  const { data: profile } = await supabase
    .from("profiles")
    .select("name, role, grade")
    .eq("id", user.id)
    .single();

  const { data: sessions } = await supabase
    .from("training_sessions")
    .select("id, starts_at, location, title, rsvps(status, member_id)")
    .gte("starts_at", new Date().toISOString())
    .order("starts_at", { ascending: true });

  const canRsvp = profile?.grade === "active" || profile?.role === "staff";

  return (
    <div className="mx-auto w-full max-w-2xl flex-1 p-6">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">훈련 일정</h1>
          <p className="text-sm text-zinc-500">
            {profile?.name ?? user.email}
            {profile && (
              <span>
                {" · "}
                {profile.role === "staff" ? "운영진" : GRADE_LABEL[profile.grade]}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-4">
          {profile?.role === "staff" && (
            <Link
              href="/admin/sessions"
              className="text-sm text-zinc-500 underline hover:text-zinc-700"
            >
              운영진 화면
            </Link>
          )}
          <form action={logout}>
            <button
              type="submit"
              className="text-sm text-zinc-500 underline hover:text-zinc-700"
            >
              로그아웃
            </button>
          </form>
        </div>
      </header>

      {!canRsvp && (
        <p className="mb-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
          아직 준회원이에요. 운영진에게 분기 회비 납부를 확인받으면 훈련 참여를
          선택할 수 있어요.
        </p>
      )}

      <ul className="space-y-3">
        {sessions?.map((session) => {
          const going = session.rsvps.filter((r) => r.status === "going").length;
          const mine = session.rsvps.find((r) => r.member_id === user.id);

          return (
            <li
              key={session.id}
              className="rounded-lg border border-zinc-200 bg-white p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-zinc-500">
                    {formatSessionTime(session.starts_at)} · {session.location}
                  </p>
                  <p className="mt-0.5 font-medium">
                    {session.title ?? "훈련"}
                  </p>
                  <p className="mt-1 text-sm text-zinc-500">
                    참석 {going}명
                  </p>
                </div>
                <RsvpButton
                  sessionId={session.id}
                  initialStatus={
                    (mine?.status as "going" | "not_going" | undefined) ?? null
                  }
                  canRsvp={canRsvp}
                />
              </div>
            </li>
          );
        })}
        {sessions?.length === 0 && (
          <li className="rounded-lg border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-500">
            예정된 훈련이 없어요
          </li>
        )}
      </ul>
    </div>
  );
}
