import Link from "next/link";
import { requireStaff } from "@/lib/member";
import { currentQuarter, nextQuarter, quarterLabel } from "@/lib/quarter";
import { formatDuration } from "@/lib/time";
import { AdminHeader } from "../AdminHeader";
import { GroupPicker } from "./GroupPicker";

type Filter = "all" | "active" | "associate";
const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "전체" },
  { key: "active", label: "정회원" },
  { key: "associate", label: "준회원" },
];

export default async function MembersPage({ searchParams }: PageProps<"/admin/members">) {
  const sp = await searchParams;
  const filter: Filter = sp.f === "active" || sp.f === "associate" ? sp.f : "all";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const { supabase } = await requireStaff();
  const cur = currentQuarter();
  const next = nextQuarter(cur);

  const [{ data: profiles }, { data: groups }, { data: dues }] = await Promise.all([
    supabase.from("profiles").select("id, name, group_id, pb_10k_s, created_at").eq("role", "member").order("name"),
    supabase.from("groups").select("id, name").order("sort_order"),
    supabase.from("dues_payments").select("member_id, quarter, status").in("quarter", [cur, next]),
  ]);
  const statusOf = (id: string, quarter: string) => dues?.find((d) => d.member_id === id && d.quarter === quarter)?.status;

  const all = (profiles ?? []).map((p) => ({ ...p, active: statusOf(p.id, cur) === "approved", nextStatus: statusOf(p.id, next) }));
  const counts = { all: all.length, active: all.filter((m) => m.active).length, associate: all.filter((m) => !m.active).length };
  const shown = all
    .filter((m) => (filter === "active" ? m.active : filter === "associate" ? !m.active : true))
    .filter((m) => !q || m.name.includes(q));

  const href = (f: Filter) => `/admin/members?${new URLSearchParams({ ...(f !== "all" && { f }), ...(q && { q }) })}`;

  return (
    <>
      <AdminHeader title="멤버 관리" />
      <main className="flex flex-col gap-4 px-6 lg:px-10">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <nav aria-label="등급으로 거르기" className="flex gap-2">
            {FILTERS.map((f) => (
              <Link
                key={f.key}
                href={href(f.key)}
                aria-current={filter === f.key ? "page" : undefined}
                className={`flex h-11 items-center rounded-full px-4 text-[15px] font-bold ${
                  filter === f.key ? "bg-brand text-white" : "border-[1.5px] border-line bg-card text-sub"
                }`}
              >
                {f.label} {counts[f.key]}
              </Link>
            ))}
          </nav>
          <form className="flex gap-2" action="/admin/members">
            {filter !== "all" && <input type="hidden" name="f" value={filter} />}
            <input
              name="q"
              defaultValue={q}
              placeholder="이름 검색"
              aria-label="이름 검색"
              className="h-11 w-full min-w-0 rounded-xl border-[1.5px] border-line bg-card px-4 text-[16px] outline-none focus:border-brand lg:w-56"
            />
            <button type="submit" className="h-11 shrink-0 rounded-xl bg-ink px-4 text-[15px] font-bold text-white">찾기</button>
          </form>
        </div>

        <p className="text-[14px] text-muted">
          정회원 = {quarterLabel(cur)} 회비 승인. 그룹 배지를 누르면 그룹을 바꿀 수 있어요.{" "}
          <Link href="/admin/settings" className="font-bold text-brand underline underline-offset-4 lg:hidden">그룹 · 분류 설정</Link>
        </p>

        {shown.length === 0 && (
          <p className="rounded-[18px] border-[1.5px] border-dashed border-line p-6 text-center text-[16px] text-muted">
            {q ? `"${q}"에 맞는 멤버가 없어요.` : "멤버가 없어요."}
          </p>
        )}

        <ul className="flex flex-col overflow-hidden rounded-[18px] border-[1.5px] border-line bg-card">
          {shown.map((m) => (
            <li key={m.id} className="flex items-center gap-3 border-b border-line-soft px-4 py-3 last:border-0 lg:px-5">
              <Link href={`/admin/members/${m.id}`} className="min-w-0 flex-1" aria-label={`${m.name} 기록 보기`}>
                <p className="flex flex-wrap items-center gap-x-2 text-[17px] font-bold">
                  {m.name}
                  <span className={`rounded-full px-2 py-0.5 text-[13px] font-bold ${m.active ? "bg-brand-soft text-brand" : "bg-neutral text-muted"}`}>
                    {m.active ? "정회원" : "준회원"}
                  </span>
                </p>
                <p className="mt-0.5 text-[14px] text-muted">
                  10km {m.pb_10k_s ? formatDuration(m.pb_10k_s) : "기록 없음"}
                  {m.nextStatus === "approved" && " · 다음 분기 승인됨"}
                  {m.nextStatus === "pending" && " · 다음 분기 승인 대기"}
                </p>
              </Link>
              <Link href={`/admin/members/${m.id}`} aria-hidden tabIndex={-1} className="-mr-1 flex h-11 w-7 shrink-0 items-center justify-center text-faint">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
              </Link>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <GroupPicker memberId={m.id} memberName={m.name} groupId={m.group_id} groups={groups ?? []} />
              </div>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
